// One invocation per lower-triangle block. The first destination is
// the block itself, the second its transpose (same slot on the diagonal).
@group(0) @binding(0) var<storage, read> values: array<f32>;
@group(0) @binding(1) var<storage, read> targets: array<u32>;
@group(0) @binding(2) var<storage, read_write> stripes: array<vec4f>;

fn storeBlock(j: u32, m: mat3x3f) {
  let base = (j / 32u) * 96u + j % 32u;
  stripes[base] = vec4f(m[0], 0.0);
  stripes[base + 32u] = vec4f(m[1], 0.0);
  stripes[base + 64u] = vec4f(m[2], 0.0);
}

@compute @workgroup_size(128)
fn expand(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= targets[0]) { return; }
  let b = 9u * i;
  let m = mat3x3f(values[b], values[b+3u], values[b+6u],
                  values[b+1u], values[b+4u], values[b+7u],
                  values[b+2u], values[b+5u], values[b+8u]);
  let lower = targets[1u + 2u*i];
  let upper = targets[2u + 2u*i];
  storeBlock(lower, m);
  if (upper != lower) { storeBlock(upper, transpose(m)); }
}
