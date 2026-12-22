import type { Point } from '../geom/types';
import { hull } from './body';
import type { Surface } from './glView';
import type { DrapeMesh } from './mesh';

/** Diagram 25. Fit the belt like a tape around the dressed coat, bridging
 * folds and the front overlap. All lengths here are in inches. */
export function sportsBelt(mesh: DrapeMesh, positions: Float32Array, source: readonly number[],
  belt: readonly Point[], buckle: readonly Point[], colour: number[], thickness: number) {
  const waist = (belt[0]!.y + belt[2]!.y) / 2;
  const half = belt[0]!.y - waist;
  const body = mesh.panels.map(name => /^(back|forepart)( mirrored)?$/.test(name));
  const section: [number, number][] = [];
  let height = 0;
  source.forEach((v, i) => {
    const dy = mesh.rest[2*v+1]! - waist;
    if (!body[mesh.panelOf[v]!] || Math.abs(dy) > half + 0.25) return;
    section.push([positions[3*i]!, positions[3*i+2]!]);
    height += positions[3*i+1]! - dy;
  });
  if (section.length < 3) return;
  height /= section.length;
  const ring = hull(section).reverse();
  // Start the tape on centre front, going towards the buckle.
  const front = ring.findIndex(([x], i) => x <= 0 && ring[(i+1)%ring.length]![0] > 0);
  if (front < 0 || ring.length < 3) return;
  const walk = [...ring.slice(front), ...ring.slice(0, front+1)];
  const lengths = [0];
  for (let i = 1; i < walk.length; i++) {
    const [x,z] = walk[i-1]!, [u,w] = walk[i]!;
    lengths.push(lengths[i-1]! + Math.hypot(u-x, w-z));
  }
  const girth = lengths.at(-1)!;
  const zero = -walk[0]![0] * lengths[1]! / (walk[1]![0] - walk[0]![0]);
  function sample(s: number) {
    const d = (s + zero + girth) % girth;
    const i = lengths.findIndex(l => l > d);
    const t = (d - lengths[i-1]!) / (lengths[i]! - lengths[i-1]!);
    const [x,z] = walk[i-1]!, [u,w] = walk[i]!;
    return { x: x + t*(u-x), z: z + t*(w-z) };
  }
  function place(s: number, y: number, lift: number) {
    const a = sample(s-0.28), b = sample(s), c = sample(s+0.28);
    const dx = c.x-a.x, dz = c.z-a.z;
    const k = (0.07 + thickness + lift) / Math.hypot(dx,dz);
    return [(a.x+2*b.x+c.x)/4 - dz*k, height+y, (a.z+2*b.z+c.z)/4 + dx*k];
  }

  const width = buckle[1]!.x - buckle[0]!.x;
  const h = (buckle[0]!.y - buckle[2]!.y)/2;
  const start = 0.5, end = girth + 4.875;
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  // A second thickness of cloth under the free end. Close the top and
  // bottom edges and taper the last ⅞ inch to the point marked on p. 61.
  const count = Math.ceil((end-start)/0.16);
  for (let i = 0; i <= count; i++) {
    const s = start + (end-start)*i/count;
    const y = half * Math.min(1, Math.max(0.01, (end-s)/0.875));
    const lift = 0.085*Math.min(1, Math.max(0, s-girth+0.5));
    for (const [v, out] of [[-y,0],[y,0],[y,-0.055],[-y,-0.055]] as const) {
      xyz.push(...place(s,v,lift+out));
      uv.push(s,v);
    }
    if (i) for (let j = 0; j < 4; j++) {
      const a = 4*i+j, b = 4*i+(j+1)%4;
      faces.push(a-4,a,b, a-4,b,b-4);
    }
  }
  const last = 4*count;
  faces.push(0,1,2,0,2,3,last,last+2,last+1,last,last+3,last+2);
  const colours = new Float32Array(xyz.length);
  for (let i = 0; i < colours.length; i += 3) colours.set(colour,i);
  const strap: Surface = { positions: Float32Array.from(xyz), flat: Float32Array.from(uv),
    faces: Uint32Array.from(faces), colours, insideOut: new Uint8Array(xyz.length/3).fill(1) };

  // Round brass frame, centre bar and tongue.
  const metal: number[] = [], triangles: number[] = [];
  function rod(x: number, y: number, dx: number, dy: number, radius: number) {
    const base = metal.length/3;
    const len = Math.hypot(dx,dy);
    for (const t of [0,1]) for (let i = 0; i < 12; i++) {
      const angle = Math.PI*i/6, r = radius*Math.cos(angle)/len;
      metal.push(...place(start+x+t*dx-dy*r, y+t*dy+dx*r, 0.18+radius*Math.sin(angle)));
      if (t) continue;
      const a = base+i, b = base+(i+1)%12;
      triangles.push(a,b,a+12,b,b+12,a+12);
    }
  }
  for (const y of [-h,h]) rod(-0.055,y,width+0.11,0,0.082);
  for (const x of [0,width/2,width]) rod(x,-h,0,2*h,0.082);
  rod(width/2,0,width/2,0,0.045);
  const hardware: Surface = { positions: Float32Array.from(metal), faces: Uint32Array.from(triangles),
    colours: new Float32Array(metal.length) };
  return { strap, hardware };
}
