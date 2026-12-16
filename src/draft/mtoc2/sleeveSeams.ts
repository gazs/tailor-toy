/**
 * The ladies' sleeve's shaped edges — the two the plate draws and the page does not
 * describe, and the four it does.
 *
 * ---------------------------------------------------------------------------
 * THE CURVES THAT ARE THE ENGRAVING'S OWN
 * ---------------------------------------------------------------------------
 * *"Complete the draft, as indicated"* is the whole of what p. 133 says about the shape
 * of the **top sleeve's head** and the **under-half's scye**. Both are read the way this
 * repo reads "as shown" — traced off the plate by `scripts/mtoc2-sleeve-trace.py` and
 * deformed onto the drafted points (`plateTrace.ts`), so the drawing is the shaper and the
 * page's figures are the points it is stretched between:
 *
 * - the head is registered on **5, 9, 1 and 10** — 9 the crown the page places, 1 on the
 *   drawn line to a twentieth of an inch, 10 on the drawn tail;
 * - the forearm on **5, 12 and 7x**, and the under-half's forearm the same line ½in inside.
 *
 * The **under scye is not traced**: it is a fair curve between its two steps through 8 and
 * its bulge, with both ends the top head's carried across the seams (`underScye`), and the
 * plate's own line is on file only as the record its 0.4in bulge was read from.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE INK SAYS ABOUT THE OTHER FOUR
 * ---------------------------------------------------------------------------
 * - **the hindarm, 10 → 3 → 11**: *"Shape the hindarm and cuff, as shown."* Measured off
 *   its own chords through the frame, the stretch above the elbow stands 0.07in outside
 *   its chord over eleven inches — a ruler's width — and the stretch below stands 0.3in
 *   outside its chord at its fullest, the elbow's round. One fair run, no corner at 3: the
 *   round below the elbow is the figure, and the stretch above it is what that round
 *   runs out into, arriving at 10 straight.
 * - **the cuff, 11 → 7x**: ruled; the plate draws one straight line.
 * - **the forearm, 5 → 12 → 7x**: through 12, which is 2.17in inside the forearm line as
 *   drafted and 1.3in as the plate draws it —
 *   the hollow at the elbow. The THIRD traced line: level at 12 and standing only 0.31in
 *   and 0.25in inside its two chords, it bends at the elbow more tightly than a fair
 *   curve can, so it is the plate's own too (`topForearm`), and the under-half's is the
 *   same line ½in inside.
 * - **the under-half's edges**: its forearm the top's carried ½in inside (5U → 12U →
 *   7xU); its hindarm the top's shape through 11U, 3x and UT — the plate rules it, the
 *   tailor curves it, because it is sewn to the top's.
 */

import type { Path, Point } from '../../geom/types';
import { deviationFromChord } from '../../geom/path';
import headTrace from '../../../docs/sources/mtoc2/sb-panel-jacket/sleeve-head-trace.json';
import forearmTrace from '../../../docs/sources/mtoc2/sb-panel-jacket/sleeve-forearm-trace.json';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { leaves, onDraft, plateTrace, type PointsAt } from '../plateTrace';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { endTangent, startTangent } from '../../geom/path';
import { carriedAcross, leavesAlong } from '../joins';
import type { LadiesSleevePointId, LadiesSleevePoints } from './sleeve';

const HEAD = plateTrace<LadiesSleevePointId>(headTrace, ['5', '9', '1', '10']);
const FOREARM = plateTrace<LadiesSleevePointId>(forearmTrace, ['5', '12', '7X']);

export const LADIES_SLEEVE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'hindarmBelowElbow',
    label: 'Hindarm below the elbow, bow off its chord 3 → 11',
    value: 0.3,
    min: 0,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Shape the hindarm … as shown": the drawn line from 3 to 11 stands 0.3in outside its chord at its fullest, two inches below the elbow — the elbow\'s round — and closes on the chord by 11',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(LADIES_SLEEVE_FIGURES, key, t);

type Run = SeamRun<LadiesSleevePointId>;
type At = PointsAt<LadiesSleevePointId>;

// -- the two traced curves, and the two points that hang off them -------------------------

/**
 * **10**, on the drawn head's tail: `from` 1, `by` the page's figure, on the direction the
 * plate draws the head leaving 1 for 10 — its own anchors 1 and 10, in the plate's frame.
 * The deform between 1 and 10 then scales the tail onto exactly this point.
 */
export function headTail(one: Point, by: number): Point {
  const a = HEAD.onPlate('1');
  const b = HEAD.onPlate('10');
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: one.x + ((b.x - a.x) / len) * by, y: one.y + ((b.y - a.y) / len) * by };
}

/**
 * A traced line **faired**: a few of its knots, joined by clothoid spans with no curvature
 * step between them (`fairThrough`), leaving and arriving on the trace's own directions.
 *
 * Not a Catmull-Rom through every knot. That is tangent-continuous and nothing more, and
 * on an engraving's line it puts a curvature step at every knot and a spike wherever two
 * knots sit close — the comb on the first pass of this head stepped 1.0/in at its worst
 * and changed sign six times, the worst of it between 1 and 10. The tailor: *"use the comb
 * overlay to check any curves you make. there is strong correlation between the curve
 * needing more polish and lots of jagged spikes showing up."* So the drawing supplies the
 * points and the two end bearings, and the run between is fair.
 *
 * `keep` names which of the trace's knots the run is faired through, by index; the ends
 * are always kept.
 */
function fairedTrace(trace: typeof HEAD, at: At, keep: readonly number[]): Path {
  const drawn = onDraft(trace, at);
  const last = drawn.length - 1;
  const idx = [0, ...keep.filter((i) => i > 0 && i < last), last];
  const knots = idx.map((i) => ({ ...drawn[i]! }));
  const end = leaves(trace, at, 'end');
  return {
    start: knots[0]!,
    segments: fairThrough(knots, { start: leaves(trace, at, 'start'), end: { x: -end.x, y: -end.y } }),
  };
}

/**
 * The top sleeve's head, 5 → 9 → 1 → 10: the drawn line on the drafted points, faired
 * through its four anchors and one knot midway up the run from 5 to the crown, which holds
 * the bow the drawing has there.
 */
export function topHead(at: At): Path {
  return fairedTrace(HEAD, at, [HEAD.atKnot[1]! >> 1, ...HEAD.atKnot]);
}

/**
 * The under-half's scye, UTS → 8 → BG → 5US — **one fair curve between the two steps,
 * with both of its ends the top head's own, carried across the seams.**
 *
 * The armhole is one line on the finished sleeve and two runs on the paper: where the top
 * head arrives at 10 the under scye has to leave UTS on the same direction read in the
 * under-half's frame, and where the head leaves 5 the under scye has to arrive at 5US on
 * it — `carriedAcross`, over the chords the joins are laid on. Between them the run is
 * faired through 8, which the plate draws it through, and through BG, its bulge; the
 * directions at the two inner knots are solved so the curvature does not step
 * (`fairThrough`). The tailor, on Vol. I's under-half and again here: *"it should be a
 * continous shape when sewn up"*, *"a much smoother curve, not wobbly"*.
 *
 * What the page says about its length — the coat's under scye plus ¾ — is a check on
 * this run, printed by the module, not a thing that places a point.
 */
export function underScye(p: LadiesSleevePoints, t?: SeamTuning): Path {
  const knots = [{ ...p['UTS'] }, { ...p['8'] }, { ...p['BG'] }, { ...p['5US'] }];
  const ends = underScyeEnds(asAt(p), t);
  return { start: knots[0]!, segments: fairThrough(knots, ends) };
}

/**
 * A **step**, the notch's first leg: from where a seam ends to where the scye starts —
 * `UT → UTS` at the hindarm, `5US → 5U` at the forearm. Vol. I's 19 → S19 and S16 → 16,
 * and one leg of the V the plate draws at UT. Carries no allowance of its own.
 */
export function step(p: LadiesSleevePoints, at: 'hindarm' | 'forearm'): Run {
  return at === 'hindarm'
    ? buildRun(p, 'UT', [{ kind: 'line', to: 'UTS' }])
    : buildRun(p, '5US', [{ kind: 'line', to: '5U' }]);
}

/**
 * The two bearings the under scye is held to: leaving UT, and arriving at 5U — the top
 * head's own at 10 and at 5, carried across the two seams. Built from the points alone,
 * because the notch marks at both corners are laid along them.
 */
export function underScyeEnds(at: At, t?: SeamTuning): { start: Point; end: Point } {
  const head = topHead(at);
  const p = {
    '11': at('11'), '3': at('3'), '10': at('10'), '11U': at('11U'), '3X': at('3X'), UT: at('UT'),
  } as LadiesSleevePoints;
  const topHindarm = asPathOf(hindarm(p, t), p['11']);
  const underHindarm = asPathOf(underHindarmRun(p, t), p['11U']);
  // Round the armhole the way the head is walked, 5 → 10, and on across the hindarm seam.
  const start = carriedAcross(
    endTangent(head.start, head.segments),
    leavesAlong(topHindarm, 'end'),
    leavesAlong(underHindarm, 'end'),
  );
  // ...and arriving at 5U, where the head, walked backwards, arrives at 5.
  const end = carriedAcross(
    negated(startTangent(head.start, head.segments)),
    leavesAlong(topForearm(at), 'start'),
    leavesAlong(underForearm(at), 'start'),
  );
  return { start: unit(start), end: unit(negated(end)) };
}

function unit(d: Point): Point {
  const n = Math.hypot(d.x, d.y);
  return { x: d.x / n, y: d.y / n };
}

function negated(d: Point): Point {
  return { x: -d.x, y: -d.y };
}

function asPathOf(run: Run, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}

// -- the edges ---------------------------------------------------------------------------

const asAt = (p: LadiesSleevePoints): At => (id) => p[id];

/**
 * The hindarm, 11 → 3 → 10, walked from the cuff: one run, bowing outside its chord below
 * the elbow by `hindarmBelowElbow`, smooth through 3, and running out straight to 10.
 */
export function hindarm(p: LadiesSleevePoints, t?: SeamTuning): Run {
  return hindarmShaped(p, '11', '3', '10', t);
}

/**
 * The under-half's hindarm, 11U → 3x → UT: **the top's own shape**, the same round below
 * the elbow and the same straight run above it, because the two are sewn to each other —
 * the tailor: *"undersleeve hind seam is curved. remember that it will be sewed together
 * with the topsleeve hindarm"*, and on Vol. I's *"make 15–12 the same shape for both"*. The
 * page's *"3x from 3 = 1″; continue to ½″ inside 11"* places its points; the plate rules it
 * between them, and the ruling is what a seam sewn to a curve cannot be.
 */
export function underHindarmRun(p: LadiesSleevePoints, t?: SeamTuning): Run {
  return hindarmShaped(p, '11U', '3X', 'UT', t);
}

/** A hindarm's shape, whichever half: one run from the cuff corner, round below the elbow, straight out above it. */
function hindarmShaped(
  p: LadiesSleevePoints,
  cuff: LadiesSleevePointId,
  elbow: LadiesSleevePointId,
  top: LadiesSleevePointId,
  t: SeamTuning | undefined,
): Run {
  const outward = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 5 });
  return buildRun(p, cuff, [
    {
      kind: 'curve',
      to: elbow,
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('hindarmBelowElbow', t), toward: outward(p[cuff], p[elbow]) },
      ],
    },
    // Above the elbow the bow runs out: continuing from the elbow and arriving at the top
    // with its curvature gone, which leaves the stretch standing a little outside its
    // chord — the plate draws 0.07in on the top's; the module's drawn table prints it.
    {
      kind: 'curve',
      to: top,
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The direction the under hindarm arrives at UT on — what the notch there is laid along.
 * Built from the points alone so the point table can ask for it before the seams exist.
 */
export function underHindarmArrival(at: At, t?: SeamTuning): Point {
  const p = { '11U': at('11U'), '3X': at('3X'), UT: at('UT') } as LadiesSleevePoints;
  const run = underHindarmRun(p, t);
  return endTangent(p['11U'], run.segments);
}

/** The direction the under forearm leaves 5U on, toward the cuff — the notch there runs the other way along it. */
export function underForearmDeparture(at: At): Point {
  const run = underForearm(at);
  return startTangent(run.start, run.segments);
}

/**
 * The top sleeve's forearm, 5 → 12 → 7x: the drawn line on the drafted points, faired
 * through 12 and one knot either side of it.
 *
 * Traced rather than built, because the shaper cannot draw it: the ink stands 0.31in
 * inside its chord from 5 to 12 and 0.25 inside its chord from 12 to 7x, level at 12,
 * and a fair curve level at 12 cannot stand less than 0.42 off either chord — the drawn
 * elbow is a tighter round with straighter arms than one clothoid span a side allows.
 */
export function topForearm(at: At): Path {
  const [, elbow, cuff] = FOREARM.atKnot as readonly [number, number, number];
  return fairedTrace(FOREARM, at, [elbow >> 1, elbow, (elbow + cuff) >> 1]);
}

/**
 * The under-half's forearm, 5U → 12U → 7xU: the SAME drawn line carried ½in inside —
 * *"measure back ½″ from 5, and continue right down forearm to the cuff"* — which is
 * what the plate draws, two lines the same half inch apart the whole way.
 */
export function underForearm(at: At): Path {
  const inside: At = (id) => (id === '5' ? at('5U') : id === '12' ? at('12U') : id === '7X' ? at('7XU') : at(id));
  return topForearm(inside);
}

/** The cuff, 7x → 11 on the top sleeve and 7xU → 11U on the under. Ruled. */
export function cuff(p: LadiesSleevePoints, half: 'top' | 'under'): Run {
  return half === 'top'
    ? buildRun(p, '7X', [{ kind: 'line', to: '11' }])
    : buildRun(p, '7XU', [{ kind: 'line', to: '11U' }]);
}

/** How far the hindarm's stretch above the elbow, 3 → 10, stands off its chord — for the drawn table. */
export function hindarmAboveElbowSag(p: LadiesSleevePoints, t?: SeamTuning): number {
  const run = hindarm(p, t);
  return deviationFromChord(p['3'], run.stretches[1]!.segments);
}

/** Every edge, both halves, by the name the pieces walk them under — each in its ring direction. */
export function ladiesSleeveEdges(p: LadiesSleevePoints, t?: SeamTuning): Readonly<Record<string, Path>> {
  const at = asAt(p);
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  return {
    'top sleeve head': topHead(at),
    'top sleeve forearm': topForearm(at),
    'top sleeve cuff': asPath(cuff(p, 'top'), p['7X']),
    'top sleeve hindarm': asPath(hindarm(p, t), p['11']),
    'under sleeve step at the hindarm': asPath(step(p, 'hindarm'), p['UT']),
    'under sleeve scye': underScye(p, t),
    'under sleeve step at the forearm': asPath(step(p, 'forearm'), p['5US']),
    'under sleeve forearm': underForearm(at),
    'under sleeve cuff': asPath(cuff(p, 'under'), p['7XU']),
    'under sleeve hindarm': asPath(underHindarmRun(p, t), p['11U']),
  };
}
