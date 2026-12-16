/**
 * Sweep the long curve sticks over a drawn side seam, REGISTERED on its own ends.
 *
 *   npx vite-node scripts/side-seam-sweep.ts <drawn.json> <stretches.json> <piece>
 *
 * `drawn.json` is `trace-side-seam.py`'s output. `stretches.json` lists, per piece,
 * the stretches to lay a shaper on: `{ "name", "drawnY": [yTop, yBottom], "a": [x,y], "b": [x,y] }` —
 * the drawn rows the stretch runs between (where the plate draws its two stations)
 * and the DRAFTED points it must join. The drawn samples between those rows are
 * mapped onto a→b by a similarity, so what is scored is the drawn stretch's SHAPE
 * about its own chord and never where the plate happened to engrave its dots —
 * an English plate draws the points off, and a fit against the raw ink reaches for
 * them (docs/mistakes.md §58). Prints, per stretch, the rms of the straight chord
 * and the best lays of each shaper at hand size (scale 0.9–1.1), with each lay's
 * arriving and leaving bearings so a chain can be checked for corners.
 */
import { readFileSync } from 'node:fs';
declare const process: { argv: readonly string[] };
import { placeStick, stickLength, type StickId } from '../src/draft/curveStick';
import type { Point } from '../src/geom/types';

const drawn = JSON.parse(readFileSync(process.argv[2]!, 'utf8')).run as [number, number][];
const stretches = JSON.parse(readFileSync(process.argv[3]!, 'utf8'))[process.argv[4]!] as { name: string; drawnY: [number, number]; a: [number, number]; b: [number, number]; leaveDir?: [number, number] }[];
const RULE_DEG = 4;

// Only the two shapers this script sweeps (line 77): the rest of the drawer is not leg-seam
// sticks. A shaper with no row here is swept without a cap check.
const CAPS: Partial<Record<StickId, [number, number][]>> = { 'long-curve-1': [[0.9, 2.5], [29, 33]], 'long-curve-2': [[53, 100], [0, 1.7], [26.2, 28]] };
const clear = (id: StickId, s: number, e: number) => !(CAPS[id] ?? []).some(([c0, c1]) => Math.max(s, c0) < Math.min(e, c1));

function similarity(s0: Point, s1: Point, a: Point, b: Point): (p: Point) => Point {
  const dx = s1.x - s0.x, dy = s1.y - s0.y, ex = b.x - a.x, ey = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const cr = (dx * ex + dy * ey) / d2, ci = (dx * ey - dy * ex) / d2; // complex (b-a)/(s1-s0)
  return (p) => ({ x: a.x + cr * (p.x - s0.x) - ci * (p.y - s0.y), y: a.y + ci * (p.x - s0.x) + cr * (p.y - s0.y) });
}
function rms(curve: Point[], target: Point[]): number {
  let s = 0;
  for (const q of curve) {
    let best = Infinity;
    for (let i = 1; i < target.length; i++) {
      const a = target[i - 1]!, b = target[i]!;
      const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1e-9;
      const t = Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / L2));
      best = Math.min(best, Math.hypot(q.x - a.x - t * vx, q.y - a.y - t * vy));
    }
    s += best * best;
  }
  return Math.sqrt(s / curve.length);
}
function sample(start: Point, segs: readonly any[]): Point[] {
  const out: Point[] = [start];
  let p0 = start;
  for (const g of segs) {
    if (g.kind === 'cubic') {
      for (let i = 1; i <= 40; i++) {
        const t = i / 40, mt = 1 - t;
        out.push({ x: mt ** 3 * p0.x + 3 * mt * mt * t * g.c1.x + 3 * mt * t * t * g.c2.x + t ** 3 * g.to.x, y: mt ** 3 * p0.y + 3 * mt * mt * t * g.c1.y + 3 * mt * t * t * g.c2.y + t ** 3 * g.to.y });
      }
    } else out.push(g.to);
    p0 = g.to;
  }
  return out;
}
const deg = (v: Point) => (Math.atan2(v.y, v.x) * 180) / Math.PI;

for (const st of stretches) {
  const [yT, yB] = st.drawnY;
  let seg = drawn.filter(([, y]) => y <= Math.max(yT, yB) && y >= Math.min(yT, yB)).map(([x, y]) => ({ x, y }));
  const a = { x: st.a[0], y: st.a[1] }, b = { x: st.b[0], y: st.b[1] };
  if (Math.abs(seg[0]!.y - a.y) > Math.abs(seg.at(-1)!.y - a.y)) seg = seg.reverse();
  // `leaveDir`: a direction the lay must set off from `a` along — the below-knee rule
  // for an inseam read knee-to-fork. Lays more than RULE_DEG off it are dropped.
  const rule = st.leaveDir ? deg({ x: st.leaveDir[0], y: st.leaveDir[1] }) : undefined;
  const target = seg.map(similarity(seg[0]!, seg.at(-1)!, a, b));
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  console.log(`\n== ${st.name}:${rule !== undefined ? ` rule ${rule.toFixed(1)}°,` : ''} chord ${chord.toFixed(2)}in, drawn stretch ${seg.length} samples; straight chord rms ${rms([a, b, ...Array.from({ length: 20 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 19, y: a.y + ((b.y - a.y) * i) / 19 }))], target).toFixed(3)}`);
  const out: { id: StickId; from: number; to: number; flip: boolean; scale: number; rms: number; start: number; end: number }[] = [];
  for (const id of ['long-curve-1', 'long-curve-2'] as StickId[]) {
    const L = stickLength(id);
    for (const flip of [false, true])
      for (let s = 0; s < L; s += 0.25)
        for (const len of [chord / 1.1, chord / 1.05, chord, chord * 1.05, chord * 1.1]) {
          for (const dir of [1, -1]) {
            const from = dir > 0 ? s : s + len, to = dir > 0 ? s + len : s;
            if (s + len > L || !clear(id, s, s + len)) continue;
            let placed;
            try { placed = placeStick(id, from, to, a, b, flip); } catch { continue; }
            if (placed.scale < 0.9 || placed.scale > 1.1) continue;
            const pts = sample(a, placed.segments);
            const s0 = pts[1]!, e1 = pts.at(-2)!;
            const leave = deg({ x: s0.x - a.x, y: s0.y - a.y });
            if (rule !== undefined && Math.abs(((leave - rule + 540) % 360) - 180) > RULE_DEG) continue;
            out.push({ id, from, to, flip, scale: placed.scale, rms: rms(pts, target), start: deg({ x: s0.x - a.x, y: s0.y - a.y }), end: deg({ x: b.x - e1.x, y: b.y - e1.y }) });
          }
        }
  }
  out.sort((p, q) => p.rms - q.rms);
  for (const r of out.slice(0, 8)) console.log(`  ${r.id} from ${r.from.toFixed(2)} to ${r.to.toFixed(2)} flip=${r.flip} scale ${r.scale.toFixed(2)} rms ${r.rms.toFixed(3)} leaves ${r.start.toFixed(1)}° arrives ${r.end.toFixed(1)}°`);
}
