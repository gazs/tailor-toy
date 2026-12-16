import type { Form, Vec3 } from './body';

export type ShoulderMeasure = 'width' | 'front' | 'over';
export interface ShoulderTape {
  path: Vec3[];
  length: number; // inches
  start: string;
  end: string;
}

const cache = new WeakMap<Form, Record<ShoulderMeasure, ShoulderTape>>();
const distance = (a: Vec3, b: Vec3) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/** The two legs of a taut tape can bridge a hollow. Keep their ends on
 * the skin and relax intermediate points subject to the bare surface. */
function leg(form: Form, a: Vec3, b: Vec3) {
  const n = Math.ceil(distance(a, b) * 5);
  const path = Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0) return a;
    if (i === n) return b;
    const p = mix(a, b, i / n);
    const arc = Math.sin((Math.PI * i) / n);
    return { ...p, y: p.y + arc * 1.2, z: p.z + arc * (a.y < b.y ? -2 : 2) };
  });
  for (let pass = 0; pass < 160; pass++) {
    for (let i = 1; i < n; i++) {
      const j = pass % 2 ? n - i : i;
      const p = mix(path[j - 1]!, path[j + 1]!, 0.5);
      path[j] = form.distance(p) < 0 ? form.closest(p).point : p;
    }
  }
  return path;
}

/** Measure the armless form directly. The high lateral rim of the cut
 * stands in for the shoulder tip. No coat or pad thickness. */
export function shoulderMeasures(padded: Form) {
  const form = padded.unpadded ?? padded;
  const found = cache.get(form);
  if (found) return found;
  const { nape, armpit, neckTop } = form.levels;
  const depth = nape.y - armpit.y;
  function edge(y: number, angle: number) {
    const centre = form.centres(y)[0]!;
    const at = (r: number) => ({ x: centre.x + r * Math.sin(angle), y, z: centre.z + r * Math.cos(angle) });
    let lo = 0,
      hi = 2 * armpit.a + 4;
    for (let i = 0; i < 16; i++) {
      const r = (lo + hi) / 2;
      if (form.distance(at(r)) < 0) lo = r;
      else hi = r;
    }
    return at(lo);
  }
  function tip(side: number) {
    // At the upper arm cut, 2½″ down for a 9″ scye. The maximum
    // farther down the cut can be the deltoid rather than the tip.
    const y = form.shoulderLevel?.(side) ?? nape.y - (depth * 2.5) / 9;
    let best = edge(y, (side * Math.PI) / 2);
    for (let j = -25; j <= 25; j++) {
      const p = edge(y, side * (Math.PI / 2 + j * 0.02));
      if (side * (p.x - best.x) > 0) best = p;
    }
    return best;
  }
  const left = tip(1),
    right = tip(-1);
  const width = { path: [right, left], length: distance(left, right), start: 'Tip', end: 'Tip' };
  // MTOC vol. 1 pp. 45, 48, figs. 5–6. A and D lie on the same
  // underarm level. On the cut stand the hollow above the chest is
  // visible in the side profile. Keep the chart depth as a fallback
  // for a stand with no discernible hollow.
  const sideAt = (i: number) => edge(armpit.y + (depth * i) / 100, Math.PI / 2);
  let saddle = sideAt(0);
  const upper = sideAt(45);
  for (let i = 1; i < 45; i++) {
    const p = sideAt(i);
    if (p.x < saddle.x) saddle = p;
  }
  const underarm = saddle.x < upper.x ? saddle.y : armpit.y;
  // D is on the front rim of the cut. Estimate it 18° forward of
  // the side. Neither the angle nor the crown fraction is a book value.
  const scye = edge(underarm, (2 * Math.PI) / 5);
  function sweep(start: string, from: Vec3, x: number): ShoulderTape {
    // Cross the crown at the neck base or near the outer shoulder (B).
    let top = { x, y: armpit.y, z: nape.z };
    for (let i = -40; i <= 40; i++) {
      const z = nape.z + (i * armpit.b) / 40;
      let y = neckTop.y;
      while (y > top.y && form.distance({ x, y, z }) > 0) y -= 0.02;
      if (y > top.y) top = { x, y, z };
    }
    const crest = form.closest(top).point;
    const path = [...leg(form, from, crest), ...leg(form, crest, scye).slice(1)];
    return { start, end: 'Front scye', path, length: path.slice(1).reduce((s, p, i) => s + distance(p, path[i]!), 0) };
  }
  const base = neckTop.a + 0.25;
  const tapes = {
    width,
    front: sweep('Nape', edge(nape.y, Math.PI), base),
    over: sweep('Back underarm level', edge(underarm, Math.PI), left.x * 0.875),
  };
  cache.set(form, tapes);
  return tapes;
}
