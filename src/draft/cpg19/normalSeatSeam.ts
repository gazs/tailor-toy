/**
 * The 19th edition's Diagram 1 seat seam — its instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is one curve and not two, and the
 * machinery for opening the two pieces out flat. What is written down here is only
 * what Diagram 1 says: which points the run passes through, in what order, and
 * where it is straight.
 */

import { apply, applyToPath } from '../../geom/mat';
import { diagonalUpLeft, onLineAtY } from '../bookGeometry';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, rotate, sub } from '../../geom/vec';
import { BACK_HUMP_FIGURE, FLY_HUMP_FIGURE, hump } from '../seatRuler';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { Cpg19NormalPoints } from './normalTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **9, not D.** D is the *dress* variant — "D from 9 equals ½in. for dress" narrows
 * the topside to leave room, and it is an option rather than the default. The
 * construction gives it away: "Pivoting from 14, sweep from 9 to 16" is a
 * seam-length-matching device, and it only matches anything if 9 is the topside's
 * fork — the tailor confirms the two inseams must come out the same length in this
 * system, which is what the device is for.
 *
 * The equal radii from 14 do *not* finish the job, though: 16 sits at the topside's
 * radius from 14, but the underside's inseam walks from 17, so as drafted it comes
 * out about 3/16in short (0.21). See
 * point 16's `reading` in `normalTrousers.ts`, and `test/draft/inseams.test.ts`,
 * which pins both the rule and the gap.
 *
 * D is still computed and labelled, ready to become a "dress" toggle. Changing this
 * constant is all that switching to it should require.
 */
const TOPSIDE_FORK = '9' as const;

/**
 * How far below the seat line the back seam leaves its straight construction line
 * and begins to curve out to the fork. Negative: it leaves ABOVE the seat line.
 *
 * **Read off this edition's own engraving.** Scanning the solid seam's offset from
 * the 19–20 line by height: the seam IS the line down to y≈3.5, parts by 0.03in at
 * 3.0, 0.14 at 2.5, 0.44 at 2.0 — and a tangent departure growing like that leaves
 * the line at y≈3.4, about 0.3in ABOVE the seat line. A leave ½in below crams the
 * whole sweep to the fork into a run an inch shorter than the engraving gives it,
 * and the seam counter-bends just below the leave — the stumble the tailor caught
 * an inch along the curve.
 */
const SEAT_LINE_DROP = -0.3;

/**
 * The fork crossing, rotated off square — the tailor's loosening of the
 * machinery's rule, given on this draft: "maybe you need to loosen that angle from
 * being exactly 90 deg".
 *
 * Square to the sewn inseam, the seat seam leaves 16 at 19° and sags visibly
 * below its own 3⅜in chord for the first three inches — the dip the tailor
 * called. Both halves share the rotated tangent, so the sewn seam stays
 * continuous at any angle; what the rotation changes is the angle to the stitch.
 * At 2° off square the departure at 16 is 21.1°, inside the 20–26° the
 * engraving's own ink leaves 16 at, the emergent diagonal depth rises to 2.47 of
 * the drawn 2.56 — and 2° is as far as fairness allows: at 2.5° the sweep starts
 * to dip again. The skew is measured from the underside leg's arrival at the
 * fork, so it moves with the leg's shaper lay (mistakes.md §58).
 */
export const CPG19_FORK_SKEW: SeamFigure = {
  key: 'forkSkew',
  label: 'fork crossing: degrees off square, tipping the departure at 16 steeper',
  value: 2,
  min: -8,
  max: 8,
  step: 0.5,
  unit: 'deg',
  basis: 'read',
  why: 'The tailor loosened the square-crossing rule on this draft: square, the seam left 16 at 19° and sagged below its own 3⅜in chord. At 2° off square it departs at 21.1° — the engraving\'s cluttered ink at 16 reads 20–26° — and the diagonal depth rises to 2.47 of the drawn 2.56. Fairness caps it: at 2.5° the sweep dips again.',
};

/**
 * Where the fall crosses the diagonal that halves the crotch corner, in inches
 * from O — a waypoint. The text prints no depth, so the plate's drawn crossing is
 * the target (the tailor's standing rule). It also trues the transition at A: as
 * ONE ruled span from the fork to A the hump profile has to satisfy both tangents
 * over seven inches and S-wobbles into the straight; with the waypoint as a middle
 * knot the hump rules only the fork side and the spline above it dies cleanly into
 * the fly line.
 */
export const CPG19_FLY_DIAGONAL: SeamFigure = {
  key: 'flyDiagonal',
  label: 'fly: waypoint out from O on the diagonal',
  value: 1.75,
  min: 1,
  max: 2.5,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'Three things bear on it and the tailor settled between them: Diagram 3 of this chapter prints "14 diagonally from O equals 1½ins." for the same construction, the engraving here draws its dashed fall crossing 1.84in out (±0.05 at 22 px/in), and the tailor\'s rule is that the crossing may sit further out than the printed figure so long as the run is roughly symmetrical either side of it. Swept, the run bends BOTH ways below 1¾ — 1½ turns 9.1° in the 0.4in before the crossing against 3.9° after — and at 1¾ it is one bend turning 3.7° against 3.0°, the most even it gets. So 1¾: the nearest to the chapter\'s figure at which the two sides balance.',
};
/**
 * Where the engraving's solid seat seam crosses the crotch-corner diagonal:
 * 2.56in out from O, read with `scripts/diagonal-ink.py`. NOT a waypoint: forced
 * through it, the ruled stretch goes flat at the knot — curvature falling to
 * nothing mid-curve between two bends — which the tailor rejects ("from 16 the
 * curve should be monotonously going upwards"). One fair sweep of the shaper
 * from the leave to the fork reaches 2.44 at its deepest, an eighth short of
 * the ink's centre — and the ink is 0.19in wide on a 22 px/in plate whose
 * frame rows carry 0.16in of residual, so the eighth is inside what the plate
 * can honestly claim. The sweep wins; the depth is checked as a drawn span in
 * `test/draft/cpg19Legs.test.ts` and the gap is on the module's open list.
 */
export const SEAT_DIAGONAL_DRAWN = 2.56;
/**
 * Where the drawn fall stands off the fly line at the seat line: 0.42in on the
 * engraving — nearly the 17th edition's figure at its own 3 (0.41). NOT a knot:
 * like the 17th's miss at 3, it EMERGES from the bearings, the diagonal
 * waypoint and the die-off into A, and is checked as a drawn span in
 * `test/draft/cpg19Legs.test.ts` rather than forced through.
 */
export const FALL_AT_SEAT_LINE_DRAWN = 0.42;

/**
 * This draft's own seat hump: 0, the plain clothoid — the first hump figure an
 * edition's own plate has judged, and it judged it to the floor.
 *
 * Two things decided it, both the tailor's rulings. The sweep from 16 must be
 * monotone AND fair — no flat spot mid-curve — which rules out every waypoint
 * build (the knot always leaves a curvature valley where the two spans meet).
 * And of the fair single sweeps, depth on the crotch-corner diagonal picks the
 * hump: the engraving crosses at 2.56, and the sweep's reach falls as the hump
 * rises (2.44 at 0, 2.30 at the shared 1) — the drawn seam carries its
 * fullness against the fork, which is exactly what hump 0 means.
 */
export const CPG19_BACK_HUMP: SeamFigure = {
  ...BACK_HUMP_FIGURE,
  value: 0,
  basis: 'read',
  why: 'How much of Müller p.19\'s drawn fullness the run behind the fork carries. The tailor\'s rule — from 16 the curve sweeps one way, fair, no flat spot — rules out forcing the drawn diagonal depth through a waypoint, and among fair sweeps the depth picks the hump: 2.44 of the engraving\'s 2.56 at 0, only 2.30 at the shared 1. This edition draws its seat fullness against the fork.',
};

/**
 * The figures this seam leaves adjustable: the shaper's two humps (the fly's a
 * guess), the fork skew, the fly's diagonal waypoint and where the back seam leaves
 * the seat angle line. The Compare page builds a slider from each; everything else
 * is printed in Diagram 1.
 */
export const CPG19_NORMAL_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  CPG19_BACK_HUMP,
  FLY_HUMP_FIGURE,
  CPG19_FORK_SKEW,
  CPG19_FLY_DIAGONAL,
  {
    key: 'seatLineDrop',
    label: 'leaves the line below the seat line (negative: above)',
    value: SEAT_LINE_DROP,
    min: -1,
    max: 2,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: 'The engraving\'s solid seam sits on the 19–20 line down to about 0.3in ABOVE the seat line and curves out tangentially from there — read off the ink by its offsets at five heights. Lowering it crams the sweep to the fork and puts a counter-bend below the leave.',
  },
];

/** Straight up, for pinning the topside's arrival at 3. */
const UP: Point = { x: 0, y: 1 };

/**
 * One cubic from `from` to `to`, leaving along `tIn` and arriving along `up`
 * with ZERO curvature — the arrival is a tangent point on the straight line
 * through `to`, not a junction with a bend left in it.
 *
 * The construction is exact, not fitted: the end tangent pins c2 onto the line
 * below `to`, and zero end curvature requires c1 to sit ON that line as well
 * (the end second derivative must be parallel to `up`). c1 is then where the
 * departure ray from `from` meets the line, which spends the whole remaining
 * turn early and lets the curve hug the line in, the way the engraving draws
 * the fall closing on the front edge. c2's depth is the one freedom left; a
 * third of the way from `to` back toward c1 keeps the curvature handover at
 * `from` gentle without another solve.
 */
function dieIntoTheLine(from: Point, tIn: Point, to: Point, up: Point): Segment {
  // c1 = from + g·tIn with c1 on the line x = to.x (up is vertical here; the
  // construction assumes it, and A's front edge is drawn dead vertical).
  const g = (to.x - from.x) / tIn.x;
  const c1: Point = { x: to.x, y: from.y + g * tIn.y };
  const h = (to.y - c1.y) / 3;
  const c2: Point = { x: to.x, y: to.y - h };
  return { kind: 'cubic', c1, c2, to: copy(to) };
}

/**
 * Build both halves of Diagram 1's seat seam.
 *
 * The run is ordered from the underside waist, down through the fork, and up to the
 * topside waist:
 *
 *     22 → 23 → 20 → (straight) → (16 ≡ 9) → 3 → 1
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildCpg19NormalSeatSeam(
  p: Cpg19NormalPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const seatLineDrop = tuning['seatLineDrop'] ?? SEAT_LINE_DROP;
  const ruler = hump({ backHump: CPG19_BACK_HUMP.value, ...tuning });
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['16']), by construction

  // Square across the inseam, on the side 5 lies — then rotated off square by
  // the tailor's declared skew (`CPG19_FORK_SKEW`). Both halves share the
  // rotated tangent, so the fork stays smooth; only the angle to the stitch
  // moves. See `seatSeam.ts#forkTangent` for the square default every other
  // draft keeps.
  const skew = tuning['forkSkew'] ?? CPG19_FORK_SKEW.value;
  const acrossTheFork = rotate(forkTangent(inseams.onto, fork, p['5']), (-skew * Math.PI) / 180);

  // Where the back seam leaves its straight construction line and starts to curve
  // out to the fork: on the 19-20 line, a little below the seat line.
  const leave = onLineAtY(p['19'], p['20'], p['3'].y - seatLineDrop);

  const p22 = apply(sewn, p['22']);
  const p23 = apply(sewn, p['23']);
  const p20 = apply(sewn, p['20']);
  const pLeave = apply(sewn, leave);
  const downTheLine = normalize(sub(pLeave, p20));

  // The back seam is not one long curve. It runs:
  //
  //   22 -> 23 -> 20   hollowed ⅜in at 23, arriving tangent to the line
  //   20 -> leave      DEAD STRAIGHT down the 19-20 line, through the seat line
  //   leave -> fork    curving out to the fork
  //
  // Fairing the whole thing as one spline bows the straight stretch, which is the
  // part the cutter draws against a straight edge.
  //
  // 23 is in the run because "Hollow ⅜in. at 23" is what shapes the seam; leaving it
  // out would compute the hollow and then throw it away.
  //
  // **The 22-to-20 stretch inflects, and has to.** 22 sits on the 19-20 line
  // extended, so both ends of this stretch are ON that line while 23 is ⅜in off it —
  // and it must arrive at 20 tangent to the line, because below 20 it runs straight
  // down it. A bump that leaves a line and returns to it tangentially reverses which
  // way it bends on the way back; there is no way to draw it that does not. Sweeping
  // every possible tangent at 22 confirms it — none removes the inflection. So this
  // one is not the misreading signal an unexpected inflection usually is: it is what
  // the book's own construction asks for, and a test pins it as such.
  // The fly passes through the plate's own crossing on the crotch-corner
  // diagonal (`CPG19_FLY_DIAGONAL`); the seat run is ONE fair sweep of the
  // shaper from the leave to the fork, its depth on that diagonal EMERGING at
  // 2.44 against the ink's 2.56-wide-centre — see `SEAT_DIAGONAL_DRAWN` for
  // why the sweep is not forced the last eighth.
  const flyCrossing = diagonalUpLeft(p['O'], tuning['flyDiagonal'] ?? CPG19_FLY_DIAGONAL.value);

  const undersideSegments: Segment[] = [
    ...faired([p22, p23, p20], { end: downTheLine }),
    { kind: 'line', to: copy(pLeave) },
    ...ruledAtTheFork([pLeave, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // **A is where the straight stretch begins, and this edition says so.** "A from O,
  // 5¼ins." names a point on the fly line 2 1/12in above the seat line, and the
  // engraving draws 1-2-A as one straight edge that turns out of itself at A. So the
  // curve ends at A, the run from A to 1 is a line, and pinning the end tangent
  // vertical keeps the two continuous there.
  //
  // The 17th edition's page names no such point, and its draft ends the curve at 3 —
  // which is this same run stopped 2in early, with everything above 3 ruled straight.
  // Whether 3 itself is on the run is then a consequence rather than a choice: it
  // comes out on the drawn curve to within the plate's own line width.
  // The run to A, then the die-off: `ruledAtTheFork` shapes the fork side with
  // the hump and fairs on toward A; its LAST span is then rebuilt by
  // `dieIntoTheLine`, because A is a stated tangent point on the straight front
  // edge — the curve must arrive there with its bend spent, not carry it into
  // the junction. The spline's own last cubic ends at curvature 0.27 (a 3.7in
  // radius slamming into a dead-straight line); the die-off ends at zero by
  // construction.
  const guided = ruledAtTheFork([fork, flyCrossing, p['A']], { start: acrossTheFork, end: UP }, 'start', ruler.fly);
  const last = guided[guided.length - 1]!;
  const lastFrom = guided.length > 1 ? guided[guided.length - 2]!.to : copy(fork);
  const tIn =
    last.kind === 'cubic'
      ? sub(last.c1, lastFrom)
      : sub(last.to, lastFrom);
  const topsideSegments: Segment[] = [
    ...guided.slice(0, -1),
    dieIntoTheLine(lastFrom, tIn, p['A'], UP),
    { kind: 'line', to: copy(p['1']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 22 → 23 → 20 → 16.
    underside: applyToPath(unsewn, { start: copy(p22), segments: undersideSegments }),
    sewn,
  };
}
