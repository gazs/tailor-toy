// Cloth Hessian only. A per-element pass computes derivatives, then each
// lower block gathers its incident elements in WASM assembly order.
@group(0) @binding(0) var<storage, read> mesh: array<u32>;
@group(0) @binding(1) var<storage, read> rest: array<f32>;
@group(0) @binding(2) var<storage, read> frame: array<f32>;
@group(0) @binding(3) var<storage, read_write> results: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> lower: array<f32>;

fn edge(a: u32, b: u32) -> vec3f {
  let i = 4u + 6u*a;
  let j = 4u + 6u*b;
  let hi = vec3f(frame[i],frame[i+1],frame[i+2]) - vec3f(frame[j],frame[j+1],frame[j+2]);
  let lo = vec3f(frame[i+3],frame[i+4],frame[i+5]) - vec3f(frame[j+3],frame[j+4],frame[j+5]);
  return hi + lo;
}

fn eye(s: f32) -> mat3x3f {
  return mat3x3f(s,0,0, 0,s,0, 0,0,s);
}

fn outer(a: vec3f, b: vec3f) -> mat3x3f {
  return mat3x3f(a*b.x, a*b.y, a*b.z);
}

fn stiffness(f: vec3f, z: f32) -> mat3x3f {
  let l = max(length(f), 1e-10);
  let onset = frame[3];
  let a = frame[2] * min(z/onset, 1.0);
  let b = 0.5 * frame[2] * select(2.0*z-onset, z*z/onset, z<onset) / l;
  return eye(b) + (a-b)*outer(f/l, f/l);
}

@compute @workgroup_size(128)
fn elements(@builtin(global_invocation_id) id: vec3u) {
  let t = id.x;
  let nf = mesh[0];
  if (t < nf) {
    let i = 4u + 3u*t;
    let a = edge(mesh[i+1],mesh[i]);
    let b = edge(mesh[i+2],mesh[i]);
    let k = 5u*t;
    let f = a*rest[k] + b*rest[k+2];
    let g = a*rest[k+1] + b*rest[k+3];
    let normal = cross(f,g);
    let h = normal / max(length(normal),1e-10);
    let u = cross(g,h);
    let v = cross(h,f);
    let p = 9u*t;
    let lengths = 4u + 15u*mesh[3] + mesh[1] + mesh[2] + 2u*t;
    let k0 = stiffness(f,frame[lengths]);
    let k1 = stiffness(g,frame[lengths+1]);
    for (var j=0u; j<3u; j++) {
      let idx = k + select(0u,2u,j==2u);
      let x = select(rest[idx], -rest[k]-rest[k+2], j==0u);
      let y = select(rest[idx+1], -rest[k+1]-rest[k+3], j==0u);
      results[p+j] = vec4f(x*u+y*v,0);
      results[p+3+j] = vec4f(k0[j], x);
      results[p+6+j] = vec4f(k1[j], y);
    }
    return;
  }
  let h = t-nf;
  if (h >= mesh[1]) { return; }
  let i = 4u + 3u*nf + 4u*h;
  let a = mesh[i];
  let b = mesh[i+1];
  let c = mesh[i+2];
  let d = mesh[i+3];
  let e = edge(d,c);
  let p = cross(edge(c,a),edge(d,a));
  let q = cross(edge(d,b),edge(c,b));
  let len = length(e);
  let u = p/max(dot(p,p),1e-30);
  let v = q/max(dot(q,q),1e-30);
  let axis = e/max(len,1e-20);
  let k = 9u*nf + 4u*h;
  results[k] = vec4f(-len*u,0);
  results[k+1] = vec4f(-len*v,0);
  results[k+2] = vec4f(-dot(edge(a,d),axis)*u-dot(edge(b,d),axis)*v,0);
  results[k+3] = vec4f(dot(edge(a,c),axis)*u+dot(edge(b,c),axis)*v,0);
}

@compute @workgroup_size(128)
fn assemble(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= mesh[2]) { return; }
  let nf = mesh[0];
  let nh = mesh[1];
  let n = mesh[3];
  let start = 4u + 3u*nf + 4u*nh;
  let ext = 4u + 6u*n + nh;
  let diag = mesh[start+i];
  var m = eye(frame[ext+i]);
  if (diag < n) {
    let j = ext + mesh[2] + 9u*diag;
    m = mat3x3f(frame[j],frame[j+3],frame[j+6],
                frame[j+1],frame[j+4],frame[j+7],
                frame[j+2],frame[j+5],frame[j+8]);
  }
  let row = start + mesh[2] + i;
  for (var j = mesh[row]; j < mesh[row+1]; j++) {
    let term = mesh[j];
    let a = term & 3u;
    let b = (term>>2u) & 3u;
    let kind = (term>>4u) & 3u;
    let t = term>>6u;
    if (kind == 0u) {
      let k = t*9u;
      let x = results[k+3+a].w * results[k+3+b].w;
      let y = results[k+6+a].w * results[k+6+b].w;
      let k0 = mat3x3f(results[k+3].xyz,results[k+4].xyz,results[k+5].xyz);
      let k1 = mat3x3f(results[k+6].xyz,results[k+7].xyz,results[k+8].xyz);
      let area = outer(results[k+a].xyz,results[k+b].xyz);
      m += rest[5u*t+4] * (eye(frame[0]*(x+y)) + frame[1]*area + x*k0 + y*k1);
    } else {
      let k = nf*9u + t*4u;
      let w = frame[4u + 6u*n + t] * select(select(1.0,-1.0,kind==2u),2.0,kind==3u);
      m += w * outer(results[k+a].xyz,results[k+b].xyz);
    }
  }
  for (var c = 0u; c < 3u; c++) {
    for (var r = 0u; r < 3u; r++) { lower[9u*i+3u*r+c] = m[c][r]; }
  }
}
