/**
 * **The drawer of shapers**: the tailor's rulers, placed the way a shaper is.
 *
 * The tailor, asked what the trouser leg seams should be drawn with: *"you can use
 * long curve 1 and long curve 2"* — the International School of Tailoring's ruler
 * templates. The house publishes twelve and `docs/sources/shapers/` holds them all,
 * each shaper's geometry in its `curve.json` and its provenance in its README;
 * `docs/sources/shapers/README.md` is the drawer's own index.
 *
 * The model is `armholeRuler.ts`'s, restated for a closed stick: a **portion** is an
 * arc-length interval of the loop, and laying it between two drafted points is a
 * similarity — slide, swing, one uniform scale — fixed entirely by the two points.
 * Nothing is solved. The interval (and which face of the shaper is up) is the declared
 * choice, made with the plate in front of you; the realised scale is the check, and
 * it should sit near 1: the shaper is printed 1:1 and used at hand.
 *
 * Unlike the armhole ruler both long sides of a stick are working edges, so an
 * interval may be taken anywhere that does not cross an end cap — each README names
 * the caps' arc positions.
 *
 * The armhole and the front edge are **not** here: their files hold the working edge
 * alone, where every other shaper's holds its whole closed outline, and `armholeRuler.ts`
 * owns the armhole. What is here is every shaper stored as one closed outline.
 */

import lc1 from '../../docs/sources/shapers/long-curve-1/curve.json';
import lc2 from '../../docs/sources/shapers/long-curve-2/curve.json';
import armCurve from '../../docs/sources/shapers/arm-curve/curve.json';
import collar1 from '../../docs/sources/shapers/collar-curve-1/curve.json';
import collar2 from '../../docs/sources/shapers/collar-curve-2/curve.json';
import peakLapel1 from '../../docs/sources/shapers/peak-lapel-1/curve.json';
import peakLapel2 from '../../docs/sources/shapers/peak-lapel-2/curve.json';
import squareLapel1 from '../../docs/sources/shapers/square-lapel-1/curve.json';
import squareLapel2 from '../../docs/sources/shapers/square-lapel-2/curve.json';
import frenchLapel from '../../docs/sources/shapers/french-lapel/curve.json';
import { evalCubic, splitCubic, type Cubic } from '../geom/bezier';
import type { Point, Segment } from '../geom/types';

export type StickId =
  | 'long-curve-1'
  | 'long-curve-2'
  | 'arm-curve'
  | 'collar-curve-1'
  | 'collar-curve-2'
  | 'peak-lapel-1'
  | 'peak-lapel-2'
  | 'square-lapel-1'
  | 'square-lapel-2'
  | 'french-lapel';

/**
 * A piece of shaper as an arc-length ruler: its working edge as cubics, with the arc
 * position of every cubic boundary. The two long curve sticks are `Stick`s, and so is
 * the armhole shaper (`armholeRuler.ts`), which is why this and the placement below are
 * exported — one placement for every shaper in `docs/sources/shapers/`.
 */
export interface Stick {
  readonly cubics: readonly Cubic[];
  /** Cumulative arc length at each cubic boundary, densely measured. */
  readonly at: readonly number[];
  readonly length: number;
}

/** A stored loop or run: where it starts and its cubics, each as `[x, y]` pairs. */
export interface StoredCubics {
  readonly start: readonly number[];
  readonly cubics: readonly { readonly c1: readonly number[]; readonly c2: readonly number[]; readonly to: readonly number[] }[];
}

export function loadStick(loop: StoredCubics): Stick {
  const cubics: Cubic[] = [];
  let p0: Point = { x: loop.start[0]!, y: loop.start[1]! };
  for (const c of loop.cubics) {
    const seg: Cubic = {
      p0,
      c1: { x: c.c1[0]!, y: c.c1[1]! },
      c2: { x: c.c2[0]!, y: c.c2[1]! },
      p3: { x: c.to[0]!, y: c.to[1]! },
    };
    cubics.push(seg);
    p0 = seg.p3;
  }
  return measured(cubics);
}

/**
 * A stick from a run already in memory, rather than off a stored file.
 *
 * What a shaper whose geometry is not a JSON of control points needs: `seatStick.ts` splines
 * a traced polyline into cubics and hands them here, so an arc position means the same
 * thing on it as on a shaper lifted from a PDF.
 */
export function stickFromRun(start: Point, segments: readonly Segment[]): Stick {
  const cubics: Cubic[] = [];
  let p0 = start;
  for (const seg of segments) {
    if (seg.kind !== 'cubic') throw new Error('stickFromRun: a stick is cubics, and this run has a line in it');
    cubics.push({ p0, c1: seg.c1, c2: seg.c2, p3: seg.to });
    p0 = seg.to;
  }
  return measured(cubics);
}

/**
 * The cubics with the arc length at every boundary, densely measured.
 *
 * A 128-chord sum, not `geom/arclen.ts#cubicLength`'s quadrature, and `locate` inverts it
 * the same way: over a whole shaper the two differ by up to 9e-5in, which would shift
 * every arc position a placement has written down.
 */
function measured(cubics: readonly Cubic[]): Stick {
  const at = [0];
  for (const seg of cubics) {
    let len = 0;
    let prev = seg.p0;
    for (let i = 1; i <= 128; i++) {
      const q = evalCubic(seg, i / 128);
      len += Math.hypot(q.x - prev.x, q.y - prev.y);
      prev = q;
    }
    at.push(at[at.length - 1]! + len);
  }
  return { cubics, at, length: at[at.length - 1]! };
}

const STICKS: Record<StickId, Stick> = {
  'long-curve-1': loadStick(lc1.closedLoop),
  'long-curve-2': loadStick(lc2.closedLoop),
  'arm-curve': loadStick(armCurve.closedLoop),
  'collar-curve-1': loadStick(collar1.closedLoop),
  'collar-curve-2': loadStick(collar2.closedLoop),
  // The five lapel templates are whole-lapel outlines rather than curve rulers — three or
  // four edges, two of them dead straight, and a straight edge is stored as a cubic with
  // its handles at the thirds, which is that line exactly. So they load and place like any
  // other shaper, and which edge goes where is the open question their READMEs carry.
  'peak-lapel-1': loadStick(peakLapel1.closedLoop),
  'peak-lapel-2': loadStick(peakLapel2.closedLoop),
  'square-lapel-1': loadStick(squareLapel1.closedLoop),
  'square-lapel-2': loadStick(squareLapel2.closedLoop),
  'french-lapel': loadStick(frenchLapel.closedLoop),
};

export function stickLength(id: StickId): number {
  return STICKS[id].length;
}

/** The loaded shaper behind an id — what a tool needs to place one that no draft has chosen yet. */
export function stickFor(id: StickId): Stick {
  return STICKS[id];
}

/**
 * The point `s` along the shaper from its own start, in the shaper's own frame.
 *
 * The shaper as a ruler read directly, rather than through a placement: which is what a hand
 * placing one needs, because the two points a portion is laid between are the *output* of
 * moving the shaper about and not an input to it.
 */
export function stickPointAt(stick: Stick, s: number): Point {
  const { i, t } = locate(stick, s);
  return evalCubic(stick.cubics[i]!, t);
}

/**
 * The whole shaper walked at about `step` of arc, as arc position and point together.
 *
 * `stickPointAt` asked for one position at a time is an arc bisection each time, and a
 * caller that wants the outline — to draw it, or to ask what it is lying on — wants a
 * thousand of them: that is a million curve evaluations for a shape whose arc lengths were
 * measured once at load. This walks the cubics instead, in one pass.
 *
 * Each cubic's samples are stretched onto the arc range `at` already holds for it, so a
 * position that comes back here means the same thing as one handed to `stickPointAt` — the
 * arc positions written down in a `placeStick` call.
 */
export function stickSamples(stick: Stick, step: number): { arc: number; at: Point }[] {
  const out: { arc: number; at: Point }[] = [{ arc: 0, at: stick.cubics[0]!.p0 }];
  for (let i = 0; i < stick.cubics.length; i++) {
    const seg = stick.cubics[i]!;
    const from = stick.at[i]!;
    const span = stick.at[i + 1]! - from;
    const n = Math.max(4, Math.ceil(span / step));
    const pts: Point[] = [];
    const run = [0];
    let prev = seg.p0;
    for (let j = 1; j <= n; j++) {
      const q = evalCubic(seg, j / n);
      run.push(run[j - 1]! + Math.hypot(q.x - prev.x, q.y - prev.y));
      pts.push(q);
      prev = q;
    }
    const total = run[n]! || 1;
    for (let j = 1; j <= n; j++) out.push({ arc: from + (span * run[j]!) / total, at: pts[j - 1]! });
  }
  return out;
}

/** Arc position → (cubic index, parameter t), t found by arc bisection inside the cubic. */
function locate(stick: Stick, s: number): { i: number; t: number } {
  const L = stick.length;
  const q = ((s % L) + L) % L;
  let i = 0;
  while (i < stick.cubics.length - 1 && stick.at[i + 1]! < q) i++;
  const want = q - stick.at[i]!;
  const seg = stick.cubics[i]!;
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    let len = 0;
    let prev = seg.p0;
    for (let j = 1; j <= 64; j++) {
      const p = evalCubic(seg, (mid * j) / 64);
      len += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    if (len < want) lo = mid;
    else hi = mid;
  }
  return { i, t: (lo + hi) / 2 };
}

/** De Casteljau: the [t0, t1] sub-span of a cubic, as a cubic. */
function subCubic(c: Cubic, t0: number, t1: number): Cubic {
  const [, tail] = splitCubic(c, t0);
  return splitCubic(tail, (t1 - t0) / (1 - t0 + 1e-12))[0];
}

/**
 * A portion of the stick laid between two drafted points, as the shaper's own cubics
 * carried through the similarity — exact, and a handful of smooth segments rather
 * than a polyline, which is what the allowance and join machinery want.
 *
 * `flip` is the shaper turned over — a real thing to do with a piece of shaper, and a
 * different placement from swinging it round. The interval may wrap the loop's own
 * start; it must not cross an end cap, which is the caller's declared choice to get
 * right (the READMEs name the caps). The similarity — slide, swing, one uniform
 * scale — is fixed entirely by the two points; the realised `scale` is the check
 * and should sit near 1, the shaper being printed 1:1 and used at hand.
 */
export function placeStick(
  id: StickId,
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
): { segments: Segment[]; scale: number } {
  return placeOnStick(STICKS[id], from, to, a, b, flip, 'placeStick');
}

/** `placeStick` for any shaper — the armhole shaper places its portions through this. */
export function placeOnStick(
  stick: Stick,
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
  who = 'placeOnStick',
): { segments: Segment[]; scale: number } {
  if (to === from) throw new Error(`${who}: the interval has no length`);
  // `from > to` walks the shaper the other way — which end of the stick lies at `a`
  // is a real choice with a real shaper: build the forward portion and reverse it.
  if (to < from) {
    const fwd = placedCubics(stick, to, from);
    const rev = fwd
      .map((c): Cubic => ({ p0: c.p3, c1: c.c2, c2: c.c1, p3: c.p0 }))
      .reverse();
    return placedFrom(rev, a, b, flip, who);
  }
  return placedFrom(placedCubics(stick, from, to), a, b, flip, who);
}

/** The forward interval [from, to] as shaper-space cubics, ends split exactly. */
function placedCubics(stick: Stick, from: number, to: number): Cubic[] {
  const s0 = locate(stick, from);
  const s1 = locate(stick, to);
  const n = stick.cubics.length;
  const parts: Cubic[] = [];
  let i = s0.i;
  let t = s0.t;
  for (;;) {
    if (i === s1.i && s1.t > t) {
      parts.push(subCubic(stick.cubics[i]!, t, s1.t));
      break;
    }
    parts.push(subCubic(stick.cubics[i]!, t, 1));
    i = (i + 1) % n;
    t = 0;
    if (parts.length > n + 1) throw new Error('placedCubics: interval never closed');
  }
  return parts;
}

/** The similarity that lays a shaper-space run head-on-`a`, tail-on-`b`. */
function placedFrom(parts: readonly Cubic[], a: Point, b: Point, flip: boolean, who: string): { segments: Segment[]; scale: number } {
  const head = parts[0]!.p0;
  const tail = parts[parts.length - 1]!.p3;
  const rx = tail.x - head.x;
  const ry = (flip ? -1 : 1) * (tail.y - head.y);
  const rlen = Math.hypot(rx, ry);
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  if (rlen < 1e-9 || span < 1e-9) throw new Error(`${who}: no chord to place along`);
  const scale = span / rlen;
  const rot = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(ry, rx);
  const cs = Math.cos(rot) * scale;
  const sn = Math.sin(rot) * scale;
  const map = (p: Point): Point => {
    const dx = p.x - head.x;
    const dy = (flip ? -1 : 1) * (p.y - head.y);
    return { x: a.x + cs * dx - sn * dy, y: a.y + sn * dx + cs * dy };
  };
  const segments: Segment[] = parts.map((c, k) => ({
    kind: 'cubic',
    c1: map(c.c1),
    c2: map(c.c2),
    // The far end lands on `b` exactly — the similarity puts it there up to float error.
    to: k === parts.length - 1 ? { x: b.x, y: b.y } : map(c.p3),
  }));
  return { segments, scale };
}

