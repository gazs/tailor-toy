/**
 * Collar Cutting — MTOC Vol. I, Diagram 25, pp. 126–128. Transcribed in
 * `docs/sources/mtoc/collar/README.md`.
 *
 * Section A, the step collar, and Section B, the shawl. Both are drafted on *"the upper part
 * of the coat pattern"*, off the coat's own 24, N, crease line and gorge, so one table serves
 * every Ch X and Ch XI coat: the page says Section A applies *"in principle"* to the reefer's
 * peaked lapel and to *"overcoats in which the gorge shape is similar"*. The coat answers with
 * its `CollarCoat`; the numerals here are the plate's (4 and 5 the back neck, 1 the crease
 * foot) and are not the coat's.
 *
 * The plate is not to scale where it matters (the README), so it is read for directions only:
 * 6 square off the crease at 2 on the shoulder side; the spring as 8 and 9 each lifted square
 * off the line 6–2, away from N; 10 on 24's vertical where the run of the gorge produced
 * meets it; the roll line 6 → 7 drawn through N.
 *
 * Drafting space, inches, y up, the front toward +x. Cut net: the page gives the collar no
 * turnings.
 */

import { type DraftPoints, type PointDef, resolvePoints } from '../engine';
import { peakReach, FREE_TIP, TIP_CLEARANCE } from '../peakMouth';
import { along, halfway } from '../bookGeometry';
import type { AllowedRing } from '../allowances';
import { NOTCH_FROM_LAPEL_EDGE, type Lapel } from '../lapel';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { runLength, runPointAtLength, trimRun } from '../../geom/arclen';
import { lineRun } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';

/** What the collar takes from the coat it is drafted on. */
export interface CollarCoat {
  /** The forepart's neck point, where its gorge starts. */
  readonly neck: Point;
  /** The coat's lapel: its crease (1 → N), its point and its notch. */
  readonly lapel: Lapel;
  /** The forepart's gorge from 24, on along the lapel's top edge where the notch lies on it. */
  readonly gorge: Path;
  /** The back's neck edge, centre back to the neck point: 4 to 5 on the plate. */
  readonly backNeck: number;
  /** Fitting adaptation for a sewn stand. Omit for the book draft. */
  readonly sewnNeckline?: number;
  /** Corner after removing the gorge allowance, where the rising seam begins. */
  readonly sewnPeakBase?: Point;
  /** Follow the exposed peak in the flat draft or with seams aligned. */
  readonly followPeak?: 'flat' | 'sewn';
}

export type CollarSection = 'A' | 'B';

type Id = 'N' | '1' | '2' | '6' | '7' | '8' | '9' | '10' | 'S' | '11' | '12' | '13';
type Def = PointDef<Id, CollarCoat, Derived>;

/** The crease's direction up toward the neck, and the square to it on the shoulder side. */
interface Derived {
  readonly up: Point;
  readonly back: Point;
}

export const COLLAR_FIGURES: readonly SeamFigure[] = [
  {
    key: 'collarFallHollow',
    label: 'collar fall edge hollow, 9 → 12',
    value: 0.25,
    min: 0,
    max: 0.5,
    step: 0.0625,
    unit: 'in',
    basis: 'guessed',
    why: '"Shape the outer edge of fall as from 9 to 12, hollowing slightly." No figure; Section A\'s plate hollows about ⅓in off the chord, on a plate whose 6→2 is drawn 1.07 for ⅝',
  },
  {
    key: 'shawlStandTaper',
    label: 'shawl collar stand, where its ⅜in inside the gorge runs out before 13',
    value: 1.5,
    min: 0.5,
    max: 3,
    step: 0.25,
    unit: 'in',
    basis: 'guessed',
    why: '"continue to 13, keeping about ⅜″ inside the gorge contour": 13 is on the gorge, so the ⅜ has to come to nothing somewhere; Section B\'s plate closes it over the last inch or two',
  },
];

/** The two sections' figures, as the page prints them. */
const SECTION = {
  A: { stand: 1, fall: 1.625, plus: 0.5, sixFromTwo: 0.625, sevenFromN: 1 },
  B: { stand: 1.125, fall: 2, plus: 0.75, sixFromTwo: 0.5, sevenFromN: 1.25 },
} as const;
const SPRING = 0.25;
/** Section A: *"The last point is ¼″ below the run of the gorge."* */
const BELOW_GORGE = 0.25;
/** Section A: *"12 is 1½″ from 11 and 13 is 1½″ from the line 11–12."* */
const STEP_END = 1.5;
const STEP_OPEN = 1.5;
/** Section B: *"a point ¾″ behind 24"*, *"about ⅜″ inside the gorge contour"*. */
const SHAWL_BEHIND_24 = 0.75;
const SHAWL_INSIDE_GORGE = 0.375;
/** How much of the gorge, coming into the notch, gives its run. GUESSED: the plate's straight. */
const GORGE_RUN = 0.5;

const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const plus = (a: Point, b: Point, k = 1): Point => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
const unit = (a: Point): Point => {
  const l = Math.hypot(a.x, a.y);
  return { x: a.x / l, y: a.y / l };
};

/** The nearest point of `run` to `at`, as a length along it. */
function lengthAt(run: Path, at: Point): number {
  const total = runLength(run.start, run.segments);
  let [best, s] = [Infinity, 0];
  for (let i = 0; i <= 400; i += 1) {
    const q = runPointAtLength(run.start, run.segments, (total * i) / 400);
    const d = Math.hypot(q.x - at.x, q.y - at.y);
    if (d < best) [best, s] = [d, (total * i) / 400];
  }
  return s;
}

/** `run`'s direction at `at`, forward. */
function directionAt(run: Path, at: Point): Point {
  const total = runLength(run.start, run.segments);
  const s = lengthAt(run, at);
  const a = runPointAtLength(run.start, run.segments, Math.max(0, s - 0.05));
  const b = runPointAtLength(run.start, run.segments, Math.min(total, s + 0.05));
  return unit(sub(b, a));
}

/**
 * The run of the gorge at the notch: its chord over the last ½in coming into it, forward. Read
 * from the gorge side only, so a peak's top edge leaving the notch does not turn it.
 */
function gorgeRunAt(gorge: Path, notch: Point): Point {
  const s = lengthAt(gorge, notch);
  const a = runPointAtLength(gorge.start, gorge.segments, Math.max(0, s - GORGE_RUN));
  return unit(sub(runPointAtLength(gorge.start, gorge.segments, s), a));
}

/** Of the two squares to `d`, the one on `toward`'s side of the line through `at`. */
function squareToward(d: Point, at: Point, toward: Point): Point {
  const n = { x: -d.y, y: d.x };
  return dot(n, sub(toward, at)) >= 0 ? n : { x: -n.x, y: -n.y };
}

const COMMON: readonly Def[] = [
  {
    id: 'N',
    part: 'collar',
    book: 'N is immediately opposite point 24.',
    reading: 'The coat\'s own N, the head of its crease line: every coat here places it level with 24, one collar-stand in front of it. Section B puts it ¼in above 24\'s level; the shawl\'s own table (Diagram 22) puts it level, and the coat\'s is taken so the crease runs on into the collar unbroken.',
    resolve: (c) => c.m.lapel.crease[1],
  },
  {
    id: '1',
    part: 'collar',
    book: 'Extend the crease line, 1–N–2.',
    reading: 'The foot of the coat\'s own crease line: 41 on the lounge, 39 on the overcoat. The plate\'s 1 is not the coat\'s 1.',
    resolve: (c) => c.m.lapel.crease[0],
  },
];

function sectionDefs(s: CollarSection): readonly Def[] {
  const f = SECTION[s];
  const A = s === 'A';
  return [
    ...COMMON,
    {
      id: '2',
      part: 'collar',
      book: A
        ? '2 from N is the same as the distance between 4 and 5 on the back neck, plus ½″.'
        : '2 from N is the same as the distance between 4 and 5 on the back neck, plus ¾″.',
      reading: `Up the crease line produced past N, the back's neck edge plus ${A ? '½' : '¾'}in. 4 and 5 are the plate's centre back and neck point; the coat's \`back neck\` edge is measured along its curve.`,
      resolve: (c) => plus(c.p('N'), c.d.up, c.m.backNeck + f.plus),
    },
    {
      id: '6',
      part: 'collar',
      book: A ? '6 from 2 is ⅝″; 7 from N is 1″.' : '6 from 2 is ½″; 7 from N is 1¼″.',
      reading: 'Square off the crease line at 2, toward the shoulder (away from the lapel). Direction from the plate, which draws 6 square off the dash-dot crease at 2.',
      resolve: (c) => plus(c.p('2'), c.d.back, f.sixFromTwo),
    },
    {
      id: '7',
      part: 'collar',
      book: A ? '6 from 2 is ⅝″; 7 from N is 1″.' : '6 from 2 is ½″; 7 from N is 1¼″.',
      reading: 'Down the crease line from N toward 1. "Curve gradually from 6 to 7, as shown": the plate draws that curve through N, and it is the collar\'s roll line.',
      resolve: (c) => along(c.p('N'), c.p('1'), f.sevenFromN),
    },
    {
      id: '8',
      part: 'collar',
      book: `Draw a line through 6 and 2, locating 8 and 9. 8 from 6 is the stand width (${A ? '1″' : '1⅛″'}); 9 from 6 is the fall width (${A ? '1⅝″' : '2″'}). There is a "spring" of ¼″ at 8 and 9.`,
      reading: 'On the line 2–6 produced past 6, the stand width from 6; then the spring, ¼in square off that line away from N — up the crease\'s direction. The plate draws 8 and 9 each about ¼in off the line 6–2 on that side, 6 on it, so the centre back is a curve through 6.',
      resolve: (c) => plus(plus(c.p('6'), c.d.back, f.stand), c.d.up, SPRING),
    },
    {
      id: '9',
      part: 'collar',
      book: `Draw a line through 6 and 2, locating 8 and 9. 8 from 6 is the stand width (${A ? '1″' : '1⅛″'}); 9 from 6 is the fall width (${A ? '1⅝″' : '2″'}). There is a "spring" of ¼″ at 8 and 9.`,
      reading: 'On the line 6–2 produced past 2, the fall width from 6, then the spring as at 8.',
      resolve: (c) => plus(plus(c.p('6'), c.d.back, -f.fall), c.d.up, SPRING),
    },
    ...(A ? STEP : SHAWL),
  ];
}

function peakEnd(coat: CollarCoat, start: Point, shoulder: Point, notch: Point): Point {
  const edge = sub(coat.lapel.point, coat.sewnPeakBase ?? coat.lapel.notch);
  const peak = unit(edge);
  let end = peak;
  if (coat.followPeak !== 'flat') {
    // Transfer the opening into the stand's frame at 11.
    const stand = { start, segments: [through(start, shoulder, notch)] };
    const from = gorgeRunAt(coat.gorge, coat.lapel.notch);
    const to = gorgeRunAt(stand, notch);
    const cos = dot(from, to), sin = from.x * to.y - from.y * to.x;
    end = { x: cos * end.x - sin * end.y, y: sin * end.x + cos * end.y };
  }
  const length = peakReach(Math.hypot(edge.x, edge.y)) + FREE_TIP;
  return plus(notch, end, length);
}

/** Section A's front end: 10, the stand's passing point, 11 at the step, 12, and 13 the lapel point. */
const STEP: readonly Def[] = [
  {
    id: '13',
    part: 'collar',
    book: 'At the step, 12 is 1½″ from 11 and 13 is 1½″ from the line 11–12.',
    reading: 'The coat\'s own lapel point on a step lapel. On a peak, GUESSED: the page says the reefer\'s collar is the step\'s, *"the design at the lapel peak only being different"*, so the collar is drafted as if the lapel were a step: 13 on the run of the gorge carried on past the notch by the S.B. notch\'s distance from its point (NOTCH_FROM_LAPEL_EDGE). A peak is told by its point standing on the collar side of that run.',
    resolve: (c) => {
      const { notch, point } = c.m.lapel;
      const d = gorgeRunAt(c.m.gorge, notch);
      const peak = dot(sub(point, notch), squareToward(d, notch, c.m.neck)) > BELOW_GORGE;
      return peak ? plus(notch, d, NOTCH_FROM_LAPEL_EDGE) : point;
    },
  },
  {
    id: '10',
    part: 'collar',
    book: 'Curve the stand from 8, through a point about half-way between 10 and 24, down to 11.',
    reading: 'Not placed by the text. The plate draws 10 on the vertical below 24 at the end of a dashed line run back from 13 through 11 — the run of the gorge, produced. Taken as the line through the coat\'s notch along the gorge\'s direction there, met with 24\'s vertical.',
    resolve: (c) => {
      const notch = c.m.lapel.notch;
      const d = gorgeRunAt(c.m.gorge, notch);
      return { x: c.m.neck.x, y: notch.y + (d.y / d.x) * (c.m.neck.x - notch.x) };
    },
  },
  {
    id: 'S',
    part: 'collar',
    book: 'Curve the stand from 8, through a point about half-way between 10 and 24, down to 11.',
    reading: '**This repo\'s id:** the point the stand passes, half-way between 10 and 24.',
    resolve: (c) => halfway(c.p('10'), c.m.neck),
  },
  {
    id: '11',
    part: 'collar',
    book: 'The last point is ¼″ below the run of the gorge.',
    reading: 'GUESSED where along the gorge: at the coat\'s own notch, dropped ¼in square below the run of the gorge there. The page says only how far below; the plate draws 11 under the straight of the gorge, about 1.7in from 13, where every S.B. notch here is 1⅝in from the lapel point.',
    resolve: (c) => {
      const notch = c.m.lapel.notch;
      const d = gorgeRunAt(c.m.gorge, notch);
      return plus(notch, squareToward(d, notch, c.p('N')), -BELOW_GORGE);
    },
  },
  {
    id: '12',
    part: 'collar',
    book: 'At the step, 12 is 1½″ from 11 and 13 is 1½″ from the line 11–12.',
    reading: '1½in from 11, turned off the line 11–13 toward the collar until 13 stands 1½in square off the line 11–12. Where 13 is nearer 11 than that, 12 stands square above the gorge. On a peaked lapel, set the end beside the actual peak.',
    resolve: (c) => {
      const [a, b] = [c.p('11'), c.p('13')];
      if (c.m.followPeak) return peakEnd(c.m, c.p('8'), c.p('S'), a);
      const v = sub(b, a);
      const D = Math.hypot(v.x, v.y);
      const d = gorgeRunAt(c.m.gorge, c.m.lapel.notch);
      const collarSide = squareToward(d, a, c.p('N'));
      if (D <= STEP_OPEN) return plus(a, collarSide, STEP_END);
      const t = Math.asin(STEP_OPEN / D);
      const u = unit(v);
      const turn = (k: number): Point => ({ x: u.x * Math.cos(k) - u.y * Math.sin(k), y: u.x * Math.sin(k) + u.y * Math.cos(k) });
      const e = [turn(t), turn(-t)].reduce((p, q) => (dot(q, collarSide) > dot(p, collarSide) ? q : p));
      return plus(a, e, STEP_END);
    },
  },
];

/** Section B's front end: the stand's passing point ¾in behind 24, and 13 the gorge's end. */
const SHAWL: readonly Def[] = [
  {
    id: '13',
    part: 'collar',
    book: 'Curve the stand from 8 through a point ¾″ behind 24 and continue to 13, keeping about ⅜″ inside the gorge contour, as indicated.',
    reading: 'Where the gorge meets the front edge: the shawl\'s L, which its lapel names as both point and notch.',
    resolve: (c) => c.m.lapel.point,
  },
  {
    id: 'S',
    part: 'collar',
    book: 'Curve the stand from 8 through a point ¾″ behind 24 and continue to 13, keeping about ⅜″ inside the gorge contour, as indicated.',
    reading: '**This repo\'s id:** ¾in behind 24, level with it.',
    resolve: (c) => ({ x: c.m.neck.x - SHAWL_BEHIND_24, y: c.m.neck.y }),
  },
];

const DEFS: Record<CollarSection, readonly Def[]> = { A: sectionDefs('A'), B: sectionDefs('B') };

export type CollarPoints = DraftPoints<Id>;

export interface DraftedCollar {
  readonly points: CollarPoints;
  /** Net all round: the stand to the neck, 8 → 11 (Section B: 8 → 13), and the rest. */
  readonly ring: AllowedRing;
  readonly edges: {
    /** 8 → 6 → 9, sewn to its own reflection. */
    readonly 'collar centre back': Path;
    /** 8 → 11 (B: 8 → 13): sewn to the back neck and the gorge. */
    readonly 'collar stand': Path;
    readonly revers?: Path;
    /** 6 → N → 7, then on down the crease to the stand: where the fall turns. */
    readonly 'collar roll line': Point[];
  };
  readonly defs: readonly PointDef<Id, CollarCoat, Derived>[];
}

/** A quadratic through `a`, `m` and `b`, `m` at its chord-length parameter, as one cubic. */
function through(a: Point, m: Point, b: Point): Segment {
  const [la, lb] = [Math.hypot(m.x - a.x, m.y - a.y), Math.hypot(b.x - m.x, b.y - m.y)];
  const t = la / (la + lb);
  const k = 2 * t * (1 - t);
  const q = { x: (m.x - (1 - t) ** 2 * a.x - t * t * b.x) / k, y: (m.y - (1 - t) ** 2 * a.y - t * t * b.y) / k };
  return { kind: 'cubic', c1: plus(a, sub(q, a), 2 / 3), c2: plus(b, sub(q, b), 2 / 3), to: b };
}

/** A cubic from `a` to `b` bowed `depth` off its chord toward `toward`'s side. */
function bowed(a: Point, b: Point, depth: number, toward: Point): Segment {
  const n = squareToward(unit(sub(b, a)), a, toward);
  const h = (4 / 3) * depth;
  return { kind: 'cubic', c1: plus(plus(a, sub(b, a), 1 / 3), n, h), c2: plus(plus(a, sub(b, a), 2 / 3), n, h), to: b };
}

/** A cubic leaving `a` along `da` and arriving at `b` along `db`, a third of the chord each. */
function tangents(a: Point, da: Point, b: Point, db: Point): Segment {
  const k = Math.hypot(b.x - a.x, b.y - a.y) / 3;
  return { kind: 'cubic', c1: plus(a, unit(da), k), c2: plus(b, unit(db), -k), to: b };
}

function sample(start: Point, seg: Segment, n = 12): Point[] {
  const run = { start, segments: [seg] };
  const L = runLength(start, [seg]);
  return Array.from({ length: n + 1 }, (_, i) => runPointAtLength(run.start, run.segments, (L * i) / n));
}

/** Where the line through `a` along `d` first crosses the polyline. */
function meets(a: Point, d: Point, line: readonly Point[]): Point {
  for (let i = 1; i < line.length; i += 1) {
    const [p, q] = [line[i - 1]!, line[i]!];
    const e = sub(q, p);
    const den = d.x * e.y - d.y * e.x;
    if (Math.abs(den) < 1e-12) continue;
    const w = sub(p, a);
    const s = (w.x * d.y - w.y * d.x) / den;
    if (s >= 0 && s <= 1) return plus(p, e, s);
  }
  throw new Error('mtoc collar: the crease line does not cross the stand');
}

/** Diagram 25's collar on a coat. */
export function draftCollar(coat: CollarCoat, section: CollarSection, t?: SeamTuning): DraftedCollar {
  const up = unit(sub(coat.lapel.crease[1], coat.lapel.crease[0]));
  const square = { x: -up.y, y: up.x };
  const back = dot(square, sub(coat.lapel.point, coat.lapel.crease[1])) < 0 ? square : { x: -square.x, y: -square.y };
  const defs = DEFS[section];
  let p = resolvePoints<Id, CollarCoat, Derived>(defs, coat, { up, back }, `mtoc collar, Section ${section}`);

  // Walk the stand onto the sewn neckline by moving the centre back
  // group together, preserving the spring and the stand and fall widths.
  function fitBack(end: Point, shift: number, remaining = 0) {
    if (coat.sewnNeckline === undefined) return;
    const target = coat.sewnNeckline - remaining;
    const start = plus(p['8'], back, shift);
    let advance = 0;
    for (let i = 0; i < 8; i++) {
      const a = plus(start, up, advance);
      const error = target - runLength(a, [through(a, p.S, end)]);
      if (Math.abs(error) < 0.0001) break;
      if (i === 7) throw new Error('Collar could not be matched to the sewn neckline');
      advance += error;
    }
    const move = (q: Point) => plus(plus(q, back, shift), up, advance);
    p = { ...p, '2': plus(p['2'], up, advance), '6': move(p['6']), '8': move(p['8']), '9': move(p['9']) };
  }
  let stand: Segment[];
  let front: Segment[];
  let revers: Path | undefined;
  if (section === 'A') {
    fitBack(p['11'], 0.25 - SECTION.A.sixFromTwo);
    // Moving 8 changes the tangent at 11. Walk the peak on the fitted stand.
    if (coat.sewnNeckline !== undefined && coat.followPeak) p = { ...p, '12': peakEnd(coat, p['8'], p.S, p['11']) };
    stand = [through(p['8'], p['S'], p['11'])];
    if (coat.followPeak) {
      // Sew the rising revers up to the last eighth, as on the CPG body coats.
      // Only the short free tip opens away from the lapel.
      const base = p['11'], end = p['12'];
      const rise = unit(sub(end, base));
      const stop = plus(end, rise, -FREE_TIP);
      const inside = squareToward(rise, base, p['9']);
      const tip = plus(stop, unit(plus(rise, inside, Math.tan(TIP_CLEARANCE))), FREE_TIP);
      revers = { start: base, segments: lineRun([base, stop]) };
      p = { ...p, '12': tip };
      // Sweep the fall back from the point, then return square to centre back.
      const back = p['9'];
      const atBack = squareToward(unit(sub(back, p['6'])), back, tip);
      const hollow = figureIn(COLLAR_FIGURES, 'collarFallHollow', t);
      front = [...revers.segments, { kind: 'line', to: tip }, {
        kind: 'cubic', c1: plus(plus(tip, inside, 1.25), rise, -0.5 - hollow),
        c2: plus(back, atBack, 2), to: back,
      }];
    } else {
      front = [{ kind: 'line', to: p['12'] }, bowed(p['12'], p['9'], figureIn(COLLAR_FIGURES, 'collarFallHollow', t), p['6'])];
    }
  } else {
    // 8 → S, then ⅜in inside the gorge from 24 on to 13, the ⅜ run out over the last stretch.
    const gorge = coat.gorge;
    const total = runLength(gorge.start, gorge.segments);
    const taper = figureIn(COLLAR_FIGURES, 'shawlStandTaper', t);
    const inside = Array.from({ length: 41 }, (_, i) => {
      const s = (total * i) / 40;
      const q = runPointAtLength(gorge.start, gorge.segments, s);
      const d = directionAt(gorge, q);
      const off = SHAWL_INSIDE_GORGE * Math.min(1, (total - s) / taper);
      return plus(q, squareToward(d, q, p['N']), -off);
    });
    // One curve from 8 through S onto the line a quarter of the way along the gorge, then that line.
    const join = 10;
    const tail = lineRun([...inside.slice(join, -1), p['13']]);
    // Fit the back of the shawl to the closed neckline. Keep the rounded
    // front fixed at 13 so the topcollar flows into the lapel edge.
    fitBack(inside[join]!, 0, runLength(inside[join]!, tail));
    stand = [through(p['8'], p.S, inside[join]!), ...tail];
    // The fall from 9 along its chord, rounding into 13 down the lapel's edge there: one round, as the plate draws it.
    const dir = directionAt(coat.lapel.edges[0]!, p['13']);
    const down = dot(dir, up) > 0 ? { x: -dir.x, y: -dir.y } : dir;
    front = [reverseSeg(p['9'], tangents(p['9'], sub(p['13'], p['9']), p['13'], down))];
  }
  const centreBack = through(p['8'], p['6'], p['9']);
  const standPath: Path = { start: p['8'], segments: stand };
  // The ring: 8 → stand → 11 (13) → the front end and the fall → 9 → centre back → 8.
  const ring: AllowedRing = {
    start: p['8'],
    stretches: [
      { segments: stand, by: 0 },
      // Keep 12 as a sample so the mesh cannot clip the peak collar tip.
      ...(coat.followPeak && section === 'A'
        ? front.map(segment => ({ segments: [segment], by: 0 }))
        : [{ segments: front, by: 0 }]),
      { segments: [reverseSeg(p['8'], centreBack)], by: 0 },
    ],
  };
  // Run into the straight lapel crease tangentially at 7.
  const curve = coat.sewnNeckline !== undefined
    ? tangents(p['6'], sub(p['7'], p['6']), p['7'], sub(p['1'], p.N))
    : through(p['6'], p['N'], p['7']);
  const roll = [...sample(p['6'], curve), meets(p['7'], { x: -up.x, y: -up.y }, flattenRun(standPath))];
  return {
    points: p,
    ring,
    edges: {
      'collar centre back': { start: p['8'], segments: [centreBack] },
      'collar stand': standPath,
      ...(revers && { revers }),
      'collar roll line': roll,
    },
    defs,
  };
}

/** A segment walked the other way, given where it starts. Its new end is `start`. */
function reverseSeg(start: Point, seg: Segment): Segment {
  return seg.kind === 'line' ? { kind: 'line', to: start } : { kind: 'cubic', c1: seg.c2, c2: seg.c1, to: start };
}

function flattenRun(run: Path): Point[] {
  const L = runLength(run.start, run.segments);
  return Array.from({ length: 101 }, (_, i) => runPointAtLength(run.start, run.segments, (L * i) / 100));
}

/** The forepart's run the collar's stand is sewn to: the gorge from 24 to `to`. */
export function gorgeTo(gorge: Path, to: Point): Path {
  const total = runLength(gorge.start, gorge.segments);
  let [best, at] = [Infinity, total];
  for (let i = 0; i <= 800; i += 1) {
    const q = runPointAtLength(gorge.start, gorge.segments, (total * i) / 800);
    const d = Math.hypot(q.x - to.x, q.y - to.y);
    if (d < best) [best, at] = [d, (total * i) / 800];
  }
  return trimRun(gorge.start, gorge.segments, 0, total - at);
}
