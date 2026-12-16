// One invocation per cloth vertex. Each sparse matrix entry is a 3x3
// block. The workgroup reductions keep the entire iteration on the GPU.
struct Scalars {
  rho: f32,
  alpha: f32,
  beta: f32,
  vertexStride: u32,
  fieldStride: u32,
}
@group(0) @binding(0) var<storage, read> offsets: array<u32>;
@group(0) @binding(1) var<storage, read> columns: array<u32>;
@group(0) @binding(2) var<storage, read> blocks: array<vec4f>;
@group(0) @binding(3) var<storage, read> inverse: array<mat3x3f>;
@group(0) @binding(4) var<storage, read_write> state: array<vec3f>;
@group(0) @binding(5) var<storage, read_write> x: array<vec3f>;
@group(0) @binding(6) var<storage, read_write> partial: array<f32>;
@group(0) @binding(7) var<storage, read_write> scalars: Scalars;

// Only the preconditioner dispatches visit vertices in patch order.
// A group divides the workgroup evenly, so a single barrier makes all
// neighbouring residuals visible without another global dispatch.
override width: u32 = 1u;
override multigrid: bool = false;
override rigid: bool = false;
override compact: bool = false;
override scheduled: bool = false;
override striped: bool = false;
override middleWeight: f32 = 0.0;

// Reassign only the sparse row products. Each 128-lane group still
// owns the same rows, including any inactive lanes of the last group.
fn sparseRow(index: u32) -> u32 {
  let n = arrayLength(&x);
  if (!scheduled || index >= n) { return index; }
  return columns[arrayLength(&columns) - n + index];
}


// SELL-style slices put the kth block of 32 rows side by side. Original
// offsets still give the true row lengths, so no padding is evaluated.
fn rowStart(index: u32, i: u32) -> u32 {
  if (!striped) { return offsets[i]; }
  return columns[arrayLength(&columns) - 2u * arrayLength(&x) + index];
}

fn neighbour(j: u32) -> u32 {
  if (!striped) { return columns[j]; }
  let n = arrayLength(&x);
  return columns[offsets[n] + 4u*n + j];
}

// PCG repeatedly gathers one field from neighbouring vertices. Separate
// planes reduce that stride from 64 to 16 bytes without changing the
// total buffer size. Each plane includes the coarse slots.
const R = 0u;
const Z = 1u;
const P = 2u;
const AP = 3u;
fn slot(i: u32, field: u32) -> u32 {
  return i * scalars.vertexStride + field * scalars.fieldStride;
}

// The padded path is the standard WGSL mat3x3f layout. In compact mode,
// keep two aligned vector loads per block and share the final vector of
// each four-block tile across its four remaining coefficients.
fn blockAt(j: u32) -> mat3x3f {
  if (striped) {
    let base = (j / 32u) * 96u + j % 32u;
    return mat3x3f(blocks[base].xyz, blocks[base+32u].xyz, blocks[base+64u].xyz);
  }
  if (!compact) {
    return mat3x3f(blocks[3u*j].xyz, blocks[3u*j+1u].xyz, blocks[3u*j+2u].xyz);
  }
  let tile = (j / 4u) * 9u;
  let lane = j % 4u;
  let a = blocks[tile + 2u*lane];
  let b = blocks[tile + 2u*lane + 1u];
  return mat3x3f(a.xyz, vec3f(a.w, b.xy), vec3f(b.zw, blocks[tile+8u][lane]));
}
override damping: f32 = 0.33;
override second: f32 = 0.0;
var<workgroup> residuals: array<vec3f, 128>;

fn vertex(index: u32) -> u32 {
  if (width == 1u || index >= arrayLength(&x)) { return index; }
  return columns[offsets[arrayLength(&x)] + index];
}

fn precondition(index: u32, lane: u32, r: vec3f) -> vec3f {
  var z = vec3f(0);
  if (width == 1u) {
    if (index < arrayLength(&x)) { z = inverse[index] * r; }
  } else {
    residuals[lane] = r;
    workgroupBarrier();
    if (index < arrayLength(&x)) {
      let start = lane - lane % width;
      for (var j = 0u; j < width; j++) {
        z += inverse[index * width + j] * residuals[start + j];
      }
    }
  }
  return z;
}

var<workgroup> scratch: array<f32, 128>;

fn sum(value: f32, lane: u32) -> f32 {
  return sumAt(value, lane, lane);
}

// Scatter into the original lanes before the first barrier to preserve
// the exact reduction tree even when the row evaluation order changes.
fn sumAt(value: f32, lane: u32, original: u32) -> f32 {
  scratch[original] = value;
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    workgroupBarrier();
    if (lane < stride) { scratch[lane] += scratch[lane + stride]; }
  }
  workgroupBarrier();
  return scratch[0];
}

fn reduce(lane: u32) -> f32 {
  var value = 0.0;
  for (var i = lane; i < arrayLength(&partial); i += 128u) {
    value += partial[i];
  }
  return sum(value, lane);
}

// x holds b on entry, then becomes the solution.
@compute @workgroup_size(128)
fn initialise(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  let i = vertex(id.x);
  var r = vec3f(0);
  if (i < arrayLength(&x)) {
    r = x[i];
  }
  let z = precondition(id.x, lane, r);
  var value = 0.0;
  if (i < arrayLength(&x)) {
    state[slot(i, R)] = r;
    if (multigrid) { state[slot(i, Z)] = z; } else { state[slot(i, P)] = z; }
    x[i] = vec3f(0);
    value = dot(r, z);
  }
  if (multigrid) { return; } // Compute rho after the coarse correction.
  let total = sum(value, lane);
  if (lane == 0u) { partial[id.x / 128u] = total; }
}

@compute @workgroup_size(128)
fn initialRho(@builtin(local_invocation_index) lane: u32) {
  let rho = reduce(lane);
  if (lane == 0u) { scalars.rho = rho; }
}

@compute @workgroup_size(128)
fn multiply(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  let i = sparseRow(id.x);
  var value = 0.0;
  if (i < arrayLength(&x)) {
    var ap = vec3f(0);
    let start = rowStart(id.x, i);
    let stride = select(1u, 32u, striped);
    let end = start + stride * (offsets[i + 1u] - offsets[i]);
    for (var j = start; j < end; j += stride) {
      ap += blockAt(j) * state[slot(neighbour(j), P)];
    }
    state[slot(i, AP)] = ap;
    value = dot(state[slot(i, P)], ap);
  }
  let total = sumAt(value, lane, i % 128u);
  if (lane == 0u) { partial[id.x / 128u] = total; }
}

@compute @workgroup_size(128)
fn stepSize(@builtin(local_invocation_index) lane: u32) {
  let pap = reduce(lane);
  if (lane == 0u) { scalars.alpha = select(0.0, scalars.rho / pap, pap > 0.0); }
}

@compute @workgroup_size(128)
fn update(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  let i = vertex(id.x);
  var r = vec3f(0);
  if (i < arrayLength(&x)) {
    x[i] += scalars.alpha * state[slot(i, P)];
    r = state[slot(i, R)] - scalars.alpha * state[slot(i, AP)];
  }
  let z = precondition(id.x, lane, r);
  var value = 0.0;
  if (i < arrayLength(&x)) {
    state[slot(i, R)] = r;
    state[slot(i, Z)] = z;
    value = dot(r, z);
  }
  if (multigrid) { return; } // Compute rho after the coarse correction.
  let total = sum(value, lane);
  if (lane == 0u) { partial[id.x / 128u] = total; }
}

@compute @workgroup_size(128)
fn ratio(@builtin(local_invocation_index) lane: u32) {
  let rho = reduce(lane);
  if (lane == 0u) {
    scalars.beta = select(0.0, rho / scalars.rho, scalars.rho > 0.0);
    scalars.rho = rho;
  }
}

@compute @workgroup_size(128)
fn direction(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i < arrayLength(&x)) { state[slot(i, P)] = state[slot(i, Z)] + scalars.beta * state[slot(i, P)]; }
}

// Two-level aggregation. P repeats a region's displacement at its vertices.
// The tail of offsets stores the region of each vertex followed by the
// starts of the region lists in the tail of columns. Coarse vectors live
// after the fine states, and the dense coarse inverse after the fine blocks.
fn region(i: u32) -> u32 {
  return offsets[arrayLength(&x) + 1u + i];
}

fn regionCount() -> u32 {
  return arrayLength(&offsets) - 2u * arrayLength(&x) - 2u;
}

// The packed moment arms follow the region lists in columns.
fn arm(i: u32) -> vec3f {
  let n = arrayLength(&x);
  let j = offsets[n] + n + 3u * i;
  return bitcast<vec3f>(vec3u(columns[j], columns[j+1u], columns[j+2u]));
}

fn prolong(i: u32) -> vec3f {
  let g = arrayLength(&x) + region(i);
  var e = state[slot(g, Z)];
  if (rigid) { e += cross(state[slot(g + regionCount(), Z)], arm(i)); }
  if (middleWeight > 0.0) { e += state[slot(i, 4u)]; }
  return e;
}

fn sparseProduct(index: u32, i: u32, field: u32) -> vec3f {
  var product = vec3f(0);
  let start = rowStart(index, i);
  let stride = select(1u, 32u, striped);
  let end = start + stride * (offsets[i + 1u] - offsets[i]);
  for (var j = start; j < end; j += stride) {
    product += blockAt(j) * state[slot(neighbour(j), field)];
  }
  return product;
}

// Two weighted Jacobi sweeps. Alternate AP and Z to avoid reading a
// neighbour being updated in this dispatch. PCG has finished using Ap.
@compute @workgroup_size(128)
fn extraSweep(@builtin(global_invocation_id) id: vec3u) {
  let i = sparseRow(id.x);
  if (i >= arrayLength(&x)) { return; }
  let r = state[slot(i, R)] - damping * sparseProduct(id.x, i, Z);
  state[slot(i, AP)] = damping * state[slot(i, Z)] + second * (inverse[i] * r);
}

@compute @workgroup_size(128)
fn smoothResidual(@builtin(global_invocation_id) id: vec3u) {
  let i = sparseRow(id.x);
  if (i >= arrayLength(&x)) { return; }
  let r = state[slot(i, R)];
  if (second > 0.0) {
    state[slot(i, Z)] = r - sparseProduct(id.x, i, AP);
  } else {
    state[slot(i, AP)] = r - damping * sparseProduct(id.x, i, Z);
  }
}

var<workgroup> vectors: array<vec3f, 128>;
fn sumVectors(v: vec3f, lane: u32) -> vec3f {
  vectors[lane] = v;
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    workgroupBarrier();
    if (lane < stride) { vectors[lane] += vectors[lane + stride]; }
  }
  workgroupBarrier();
  return vectors[0];
}

// Additive intermediate level. Each connected patch has at most 32
// vertices and translates as a unit. Apply one block Jacobi correction
// to its restricted residual in parallel with the coarsest correction.
@compute @workgroup_size(32)
fn middleSolve(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let n = arrayLength(&x);
  let count = select(1u, 2u, rigid) * regionCount();
  // Patch members, patch starts, slice starts and scheduling permutation.
  let base = arrayLength(&columns) - 4u*n - 1u;
  let first = base + n + group.x;
  let j = columns[first] + lane;
  let activeLane = j < columns[first+1u];
  var i = 0u;
  var v = vec3f(0);
  if (activeLane) {
    i = columns[base+j];
    v = state[slot(i, AP)];
  }
  vectors[lane] = v;
  for (var stride = 16u; stride > 0u; stride >>= 1u) {
    workgroupBarrier();
    if (lane < stride) { vectors[lane] += vectors[lane+stride]; }
  }
  workgroupBarrier();
  if (activeLane) {
    let d = inverse[n + count*count + group.x];
    state[slot(i, 4u)] = middleWeight * (d * vectors[0]);
  }
}

// One workgroup per region. Restriction is exactly the transpose of P.
@compute @workgroup_size(128)
fn restrictResidual(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let n = arrayLength(&x);
  let first = 2u * n + 1u + group.x % regionCount();
  var v = vec3f(0);
  for (var j = offsets[first] + lane; j < offsets[first + 1u]; j += 128u) {
    let i = columns[offsets[n] + j];
    let r = state[slot(i, select(AP, Z, second > 0.0))];
    if (rigid && group.x >= regionCount()) { v += cross(arm(i), r); }
    else { v += r; }
  }
  let total = sumVectors(v, lane);
  if (lane == 0u) { state[slot(n + group.x, R)] = total; }
}

@compute @workgroup_size(128)
fn coarseSolve(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let n = arrayLength(&x);
  let count = select(1u, 2u, rigid) * regionCount();
  var v = vec3f(0);
  for (var j = lane; j < count; j += 128u) {
    v += inverse[n + group.x * count + j] * state[slot(n + j, R)];
  }
  let total = sumVectors(v, lane);
  if (lane == 0u) { state[slot(n + group.x, Z)] = total; }
}

// Prolong the coarse correction and apply the matching post-sweep.
// Recompute the dot product for PCG using the complete V-cycle.
fn coarseUpdate(index: u32, i: u32) -> vec3f {
  let e = prolong(i);
  var ae = vec3f(0);
  let start = rowStart(index, i);
  let stride = select(1u, 32u, striped);
  let end = start + stride * (offsets[i + 1u] - offsets[i]);
  for (var j = start; j < end; j += stride) {
    ae += blockAt(j) * prolong(neighbour(j));
  }
  if (second > 0.0) {
    return state[slot(i, AP)] + e + second * (inverse[i] * (state[slot(i, Z)] - ae));
  }
  return damping * state[slot(i, Z)] + e + damping * (inverse[i] * (state[slot(i, AP)] - ae));
}

// Reverse the weights after prolongation for a symmetric preconditioner.
@compute @workgroup_size(128)
fn extraCorrection(@builtin(global_invocation_id) id: vec3u) {
  let i = sparseRow(id.x);
  if (i < arrayLength(&x)) { state[slot(i, AP)] = coarseUpdate(id.x, i); }
}

fn finish(index: u32, lane: u32, first: bool) {
  let i = sparseRow(index);
  var value = 0.0;
  if (i < arrayLength(&x)) {
    var z: vec3f;
    if (second > 0.0) {
      let r = state[slot(i, R)] - sparseProduct(index, i, AP);
      z = state[slot(i, AP)] + damping * (inverse[i] * r);
    } else {
      z = coarseUpdate(index, i);
    }
    if (first) { state[slot(i, P)] = z; } else { state[slot(i, Z)] = z; }
    value = dot(state[slot(i, R)], z);
  }
  let total = sumAt(value, lane, i % 128u);
  if (lane == 0u) { partial[i / 128u] = total; }
}

@compute @workgroup_size(128)
fn initialCorrection(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  finish(id.x, lane, true);
}

@compute @workgroup_size(128)
fn correction(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  finish(id.x, lane, false);
}

// Multigrid only. Repeating the small final reduction in every workgroup
// removes a dispatch barrier. partial stays read-only until correction.
// Alternate rho slots so no invocation overwrites another group's input.
@compute @workgroup_size(128)
fn fusedUpdate(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  let pap = reduce(lane);
  let rho = scalars.rho;
  let alpha = select(0.0, rho / pap, pap > 0.0);
  let i = id.x;
  if (i == 0u) { scalars.beta = rho; }
  if (i < arrayLength(&x)) {
    x[i] += alpha * state[slot(i, P)];
    let r = state[slot(i, R)] - alpha * state[slot(i, AP)];
    state[slot(i, R)] = r;
    state[slot(i, Z)] = inverse[i] * r;
  }
}

@compute @workgroup_size(128)
fn fusedDirection(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32) {
  let rho = reduce(lane);
  let previous = scalars.beta;
  let beta = select(0.0, rho / previous, previous > 0.0);
  let i = id.x;
  if (i == 0u) { scalars.rho = rho; }
  if (i < arrayLength(&x)) { state[slot(i, P)] = state[slot(i, Z)] + beta * state[slot(i, P)]; }
}
