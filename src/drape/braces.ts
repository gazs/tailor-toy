import type { Vec3 } from './body';
import { IN } from './dress';
import type { DrapeGarment } from './garments';
import type { DrapeMesh } from './mesh';

export const move = (a: Vec3, b: Vec3, t: number): Vec3 =>
  ({ x: a.x+t*b.x, y: a.y+t*b.y, z: a.z+t*b.z });
export const delta = (a: Vec3, b: Vec3): Vec3 => ({ x:a.x-b.x, y:a.y-b.y, z:a.z-b.z });
export const mix = (a: Vec3, b: Vec3, t: number) => move(a, delta(b,a), t);
export const norm = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
export const button = (p: Float32Array, v: number) =>
  ({ x:p[3*v]!/IN, y:p[3*v+1]!/IN, z:p[3*v+2]!/IN });

const labelOf = (m: DrapeMesh, v: number) => m.panels[m.panelOf[v]!]!;

// Each front leather shares its shoulder web with the back. The
// provisional cuts can have two rear buttons per half instead of one.
export function bracePairs(m: DrapeMesh) {
  const pairs: [number, number][] = [];
  for (const suffix of ['', ' mirrored']) {
    const ends = (name: string) => m.braces.filter(v => labelOf(m,v) === name + suffix);
    const back = ends('underside');
    if (back.length) ends('topside').forEach((v,i) => pairs.push([v, back[i % back.length]!]));
  }
  return pairs;
}

export type Braces = NonNullable<ReturnType<typeof fitBraces>>;

/** Fit Y-back braces after sewing. In the wearer's frame, the part in
 * contact with the shoulder stays on its track. The free ends can swing
 * and stretch, exchanging tension along the web around the shoulder. */
export function fitBraces(mesh: DrapeMesh, garment: DrapeGarment, positions: Float32Array, overShirt = false) {
  const { braces, rest } = mesh;
  const { form } = garment;
  const { waist, nape, armpit } = form.levels;
  const front = braces.filter(v => labelOf(mesh,v).startsWith('topside'));
  const back = braces.filter(v => !front.includes(v));
  if (!front.length || !back.length || garment.waist === undefined) return;
  const lift = front.reduce((sum, v) => sum + waist.y + rest[2*v+1]! - garment.waist!
    - button(positions,v).y, 0) / front.length;
  const fitted = (v: number) => {
    const p = button(positions,v);
    return { ...p, y:p.y+lift };
  };
  // The web compresses loose shirting. Reserve a smooth channel over
  // the stand and seat the shirt inside it as the blousing guides drop.
  const ease = overShirt ? .18 : 0;
  const gap = (p: Vec3) => form.distance(p) - ease;
  const normal = (p: Vec3) => form.closest(p).normal;
  function outside(p: Vec3, clearance = .075) {
    for (let j = 0; j < 5; j++) {
      const d = gap(p);
      if (d >= clearance-.002) break;
      p = move(p,normal(p),clearance-d);
    }
    return p;
  }
  // Sweep a half-circle in a vertical plane through the shoulder.
  // Start inside the chest and find the skin in each direction. This
  // also locates the crest on sloped or asymmetric shoulders.
  function ray(x: number, y: number, angle: number) {
    const centre = { x, y, z:form.centres(y)[0]!.z };
    const direction = { x:0, y:Math.sin(angle), z:Math.cos(angle) };
    let lo = 0, hi = nape.y - waist.y + 6;
    for (let j = 0; j < 16; j++) {
      const r = (lo+hi)/2;
      if (gap(move(centre,direction,r)) < .085) lo = r;
      else hi = r;
    }
    return move(centre,direction,hi);
  }
  function taut(path: Vec3[]) {
    // Bridge hollows under tension. Relax only in the vertical plane
    // so the web cannot slip sideways down the deltoid.
    for (let pass = 0; pass < 24; pass++) {
      for (let j = 1; j < path.length-1; j++) {
        const i = pass%2 ? j : path.length-1-j;
        const mid = mix(path[i-1]!,path[i+1]!, .5);
        // Project within the track plane. A full 3D projection would
        // accumulate sideways drift at every pass over a sloped shoulder.
        let q = { ...mid, x:path[i]!.x };
        for (let k = 0; k < 5; k++) {
          const lift = .075-gap(q);
          if (lift < .002) break;
          const { y, z } = normal(q);
          const yz = y*y + z*z;
          if (yz < .05) { q = outside(q); break; }
          q = move(q, { x:0, y, z }, lift/yz);
        }
        path[i] = q;
      }
    }
    return path;
  }
  const rearY = Math.max(...back.map(v => fitted(v).y)) + 2.7;
  const tail = ray(0, rearY, Math.PI);
  const junction = ray(0, Math.max(rearY+2, armpit.y+1.6), Math.PI);
  const trunk = taut(Array.from({ length:13 }, (_,i) => mix(tail,junction,i/12)));
  const targets = new Float32Array(3*braces.length), lengths = new Float32Array(braces.length);
  const branches = [{ ids:back, path:trunk }];
  for (const suffix of ['', ' mirrored']) {
    const ids = front.filter(v => labelOf(mesh,v) === 'topside'+suffix);
    if (!ids.length) continue;
    const meanX = ids.reduce((s,v) => s + fitted(v).x,0)/ids.length;
    const side = Math.sign(meanX) || (suffix ? -1 : 1);
    const shoulder = side * Math.min(.76*armpit.a, Math.max(nape.a+1.25, .67*armpit.a));
    const lower = side * Math.min(.74*waist.a, Math.abs(meanX));
    const y = Math.max(...ids.map(v => fitted(v).y))+3.6;
    const path = Array.from({length:13}, (_,i) =>
      ray(lower+(shoulder-lower)*i/12, y+(armpit.y-y)*i/12, 0));
    for (let i=1; i<=64; i++) {
      // Descend diagonally from the shoulder blade to the common Y.
      const u = Math.max(0,(i-32)/32);
      const t = u*u*(1.6-.6*u);
      const p = ray(shoulder*(1-t), armpit.y, Math.PI*i/64);
      path.push({ ...p, y:p.y + t*(junction.y-armpit.y) });
    }
    path[path.length-1] = junction;
    branches.push({ids, path:taut(path)});
  }
  const length = (path: Vec3[]) => path.slice(1).reduce((s,p,i) => s+norm(delta(p,path[i]!)),0);
  let total = 0;
  for (const {ids,path} of branches) {
    const q = path[0]!;
    for (const v of ids) {
      const i = braces.indexOf(v);
      targets.set([q.x*IN,q.y*IN,q.z*IN],3*i);
      lengths[i] = norm(delta(q,fitted(v)))*IN;
    }
    total += length(path)*(ids === back ? 1 : .5);
  }
  // Trial axial rigidity, 300 N/m for a 32″ web.
  // The contact length is constant in the extension, but contributes
  // to compliance even where it is supported on the body.
  // High peaks need extra clearance where the leather crosses their edge.
  const highBack = back.every(v => rest[2*v+1]! - garment.waist! > 4);
  return { targets, lengths, branches, outside, normal, highBack, stiffness:300*32/total };
}

/** Where braces grip the shirt, keep it under the web and leather.
 * Find the track in the tangent plane so even loose folds can be
 * caught. Leave the rest of the blouse free to drop. */
export function shirtUnderBraces(fit: Braces, trousers: Float32Array, shirt: Float32Array,
  form: DrapeGarment['form'], tucked: readonly number[]) {
  // Include a row beyond each edge. Coarse shirt triangles otherwise
  // bridge from an unconstrained fold through the side of the ribbon.
  const track = fit.branches.flatMap(({path,ids}) => {
    const web = path.map(p => ({p,width:1.55}));
    const tabs = ids.flatMap(v => Array.from({length:14}, (_,i) =>
      ({p:mix(button(trousers,v),path[0]!,i/14),width:1.12})));
    return [...web,...tabs];
  }).map(({p,width}) => ({p,width,normal:fit.normal(p)}));
  // Tangent-plane distance to the nearer edge of either strap or tab.
  function margin(p: Vec3) {
    let best = -Infinity;
    for (const {p:q,width,normal:n} of track) {
      const dx=p.x-q.x, dy=p.y-q.y, dz=p.z-q.z;
      const h=dx*n.x+dy*n.y+dz*n.z;
      if (h < -1 || h > 2.5) continue;
      best = Math.max(best,width-Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-h*h)));
    }
    return best;
  }
  const held = new Set(tucked);
  const vertices: number[] = [], targets: number[] = [];
  for (let v=0; v<shirt.length/3; v++) {
    if (held.has(v)) continue;
    const p = button(shirt,v);
    if (p.y < form.levels.waist.y - 1) continue;
    if (margin(p) <= 0) continue;
    const {point,normal,distance} = form.closest(p);
    const t = move(point,normal,Math.min(.085,Math.max(.03,distance)));
    vertices.push(v);
    targets.push(t.x*IN,t.y*IN,t.z*IN);
  }
  return {
    vertices, targets:Float32Array.from(targets),
    // A soft pin can yield to a sharp fold. Project residual protrusions
    // into the channel on the frozen shirt, including folds that moved
    // into the web after the initial grip was fitted.
    seat(positions: Float32Array) {
      for (let v=0; v<positions.length/3; v++) {
        const p = button(positions,v);
        if (p.y < form.levels.waist.y - 1) continue;
        const d = form.distance(p);
        if (d <= .1) continue;
        const amount = Math.min(1,(margin(p)+.35)/.55);
        if (amount <= 0) continue;
        const {point,normal} = form.closest(p);
        const t = mix(p,move(point,normal,.1),amount);
        positions.set([t.x*IN,t.y*IN,t.z*IN],3*v);
      }
    },
  };
}
