/**
 * Diagram 1's seat seam — the Normal Trousers draft's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is one curve and not two, and the
 * machinery for opening the two pieces out flat. What is written down here is only
 * what Diagram 1 says: which points the run passes through, in what order, and
 * where it is straight.
 */

import { apply, applyToPath } from '../../geom/mat';
import { flatten } from '../../geom/path';
import { onLineAtY } from '../bookGeometry';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { BACK_HUMP_FIGURE, FLY_HUMP_FIGURE, hump } from '../seatRuler';
import { diagonalUpLeft } from '../bookGeometry';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { NormalTrouserPoints } from './normalTrousers';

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
 * On this draft 16 is not swept: it is the tailor's placement (`FORK_FROM_O` in
 * `normalTrousers.ts`), just inside the sweep's arc, and the underside comes out
 * about ⅜in short. Swept, the equal radii from 14 still would not finish the job —
 * the underside's inseam walks from 17, not 14. See point 16's `reading`, and
 * `test/draft/inseams.test.ts`, which pins the rule.
 *
 * D is still computed and labelled, ready to become a "dress" toggle. Changing this
 * constant is all that switching to it should require.
 */
const TOPSIDE_FORK = '9' as const;

/**
 * How far below the seat line the back seam leaves its straight construction line
 * and begins to curve out to the fork.
 *
 * **The tailor's figure, set by where the seat curve is fullest.** The text says
 * nothing — Diagram 1 gives this seam points and a cue to draw, nothing about where
 * it leaves the line. With 16 placed by the tailor (`FORK_FROM_O`) and the fly a
 * plain clothoid, the leave is the one lever that moves the fullest point of the
 * seat curve along it — a quarter inch of leave is about a fifth of an inch of
 * belly — and the tailor wants that belly a quarter inch nearer 9 than a leave 0.3in
 * above the seat line puts it (where the 19th edition's plate reads its own). 0.3in
 * below does it: 1.29in from 9 against 1.54. The seat side still bends one way into
 * the fork (a 0.03/in counter-bend in the last inch, a 30in radius, is the price).
 * Still a slider. The straightness itself is read off the engraving, which lays the
 * seam on the 19-20 line through the seat line and only curves it out below that.
 * Raising it starts the fork curve sooner and makes it shallower.
 *
 * The siblings sharpen the question rather than settling it: Diagram 2 hands its fork
 * curve over at 20 itself, tangent along the line with no ruled stretch below it, and
 * has text for that ("Shape the fork run from 31 to 20"); Diagram 3 rules the seam
 * down to its seat line and curves out from there. Listed in the reading doc's §8.
 */
const SEAT_LINE_DROP = 0.3;

/**
 * Where the 45° diagonal up from O — the crotch-corner, the origin the fly line
 * rises from — meets the FALL, the topside's fork curve, in inches from O.
 *
 * The tailor's figure, 1 9/16in: 1⅜, set against the sibling's printed one
 * (Diagram 3 states "14 diagonally from O equals 1½ins." for the same crossing),
 * eased 3/16 because "the fly seam should be 3/16 LESS hollow at its curviest" —
 * with 16 placed and the fly a plain clothoid this crossing IS the curviest point
 * of the fall, so the ease goes here. The engraving's own dashed
 * 3-to-9 curve crosses at 1.83in under the committed frame, but an engraving is
 * not evidence for an absolute distance. The waypoint is built into the run; 3
 * stays a stated point on it.
 */
export const NORMAL_FLY_DIAGONAL: SeamFigure = {
  key: 'flyDiagonal',
  label: 'fly: waypoint out from O on the diagonal',
  value: 1.5625,
  min: 1,
  max: 2.25,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'The tailor: 1⅜ — about where Diagram 3 prints its own crossing ("14 diagonally from O equals 1½ins.") — plus 3/16, "3/16 LESS hollow at its curviest", which this crossing is. This plate\'s dashed fall crosses at 1.83in, but an engraving-read distance does not vote.',
};

/**
 * Where the fall rejoins the fly line, in inches above 3.
 *
 * The tailor: *"the fly misses 3 by about 3/8, consistent with some other drafts"* —
 * and the plate agrees, its dashed fall standing 0.41in off the fly line at 3's own
 * height. So 3 joins Diagram 3's 2 and Diagram 2's C and F as *a point the edge bows
 * toward, not one it passes through* — it stays the seat line's marker. Unlike
 * Diagram 3, whose front edge leans from its miss point, this plate keeps the front
 * edge **on the fly line**: the fall converges on the drawn vertical (0.17 out at 2⅜
 * above 3, merged about 4 up) and the straight from there to 1 is the fly line
 * itself, which keeps the top edge level and the fly's waist crossing square for
 * nothing. With the run's two bearings and the diagonal waypoint spent, the ⅜ miss
 * at 3 **emerges** (0.38 drafted) rather than being forced — the module's `drawn`
 * span checks it — and only the rejoin height, the engraving's alone, is a figure.
 */
export const FRONT_REJOIN_FIGURE: SeamFigure = {
  key: 'frontRejoin',
  label: 'fly: where the fall rejoins the line, above 3',
  value: 4,
  min: 2,
  max: 6,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The plate: the dashed fall stands 0.41in off the fly line at 3\'s height, 0.17in at 2⅜ above it, and merges with the drawn vertical about 4in up. Above the rejoin the front edge is the fly line itself, dead vertical to 1.',
};

/**
 * This draft's fly hump: 0, the plain clothoid. With the drawing's hump on, the fly
 * leaves the fork bending the WRONG way — curvature −0.08 at the fork, −0.28 a third
 * of an inch up, before swinging to +0.83 — and the sewn seam is an S through the
 * fork, dipping 0.36in below it. The tailor's rule: sewn up, the seat seam is one
 * smooth U. At 0 every curvature on the run is positive and the two
 * halves meet at the fork at 0.05 and 0.07 — as near continuous as the shaper gets.
 */
export const NORMAL_FLY_HUMP: SeamFigure = {
  ...FLY_HUMP_FIGURE,
  value: 0,
  basis: 'read',
  why: 'How much of Müller p.19\'s drawn fullness the fly carries. With any of it, this fly leaves the fork bending the wrong way (−0.28 a third of an inch up) and the sewn seam is an S; at 0 every curvature is positive and the fork is continuous, which is the tailor\'s rule for the sewn seam.',
};

export const NORMAL_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  BACK_HUMP_FIGURE,
  NORMAL_FLY_HUMP,
  NORMAL_FLY_DIAGONAL,
  FRONT_REJOIN_FIGURE,
  {
    key: 'seatLineDrop',
    label: 'leaves the line below the seat line (negative: above)',
    value: SEAT_LINE_DROP,
    min: -1,
    max: 2,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: 'The tailor\'s: the fullest point of the seat curve a quarter inch nearer 9 than a leave 0.3in above the seat line (the 19th edition\'s plate) puts it, which 0.3in below does (1.29in from 9 against 1.54). The leave is the one lever that moves that belly along the curve. Raising it starts the fork curve sooner and makes it shallower. At 0 it leaves at the seat line, as Diagram 3 does; Diagram 2 hands over at 20 itself.',
  },
];

/** Straight up, for pinning the fall's arrival on the fly line at the rejoin. */
const UP: Point = { x: 0, y: 1 };

/**
 * How far the built fall stands off the fly line at 3's own height — the module's
 * `drawn` span, checked against the plate's 0.41 and the tailor's ⅜. Emergent, not
 * forced: see `FRONT_REJOIN_FIGURE`.
 */
export function fallClearanceAt3(p: NormalTrouserPoints, inseams: JoinEdges): number {
  const pts = flatten(buildNormalSeatSeam(p, inseams).topside);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.y <= p['3'].y && b.y > p['3'].y) || (b.y <= p['3'].y && a.y > p['3'].y)) {
      return Math.abs(a.x + ((p['3'].y - a.y) / (b.y - a.y)) * (b.x - a.x) - p['3'].x);
    }
  }
  return Number.NaN;
}

/**
 * Build both halves of Diagram 1's seat seam.
 *
 * The run is ordered from the underside waist, down through the fork, and up to the
 * topside waist:
 *
 *     22 → 23 → 20 → (straight) → (16 ≡ 9) → (beside 3) → (rejoin) → 1
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildNormalSeatSeam(
  p: NormalTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const seatLineDrop = tuning['seatLineDrop'] ?? SEAT_LINE_DROP;
  const ruler = hump({ flyHump: NORMAL_FLY_HUMP.value, ...tuning });
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['16']), by construction

  // Square across the inseam, on the side 5 lies — i.e. pointing into the topside.
  // Left to itself the fitter chose about -20° here, which tipped the topside seam
  // below the fork line and hollowed it into the piece. See `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['5']);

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
  const undersideSegments: Segment[] = [
    ...faired([p22, p23, p20], { end: downTheLine }),
    { kind: 'line', to: copy(pLeave) },
    ...ruledAtTheFork([pLeave, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // The topside seam is the fly line itself from 1 down to the rejoin point — dead
  // vertical, which is what keeps the fly's waist crossing square for nothing — and
  // below that the fall: clearing 3 by about ⅜ on the fly side (emergent — see
  // `FRONT_REJOIN_FIGURE`), through the diagonal waypoint from O
  // (the tailor's 1 9/16 — `NORMAL_FLY_DIAGONAL`), into the fork. The curve arrives at
  // the rejoin travelling straight up, so line and curve stay continuous.
  const fallCrossing = diagonalUpLeft(p['O'], tuning['flyDiagonal'] ?? NORMAL_FLY_DIAGONAL.value);
  const rejoin: Point = { x: p['3'].x, y: p['3'].y + (tuning['frontRejoin'] ?? FRONT_REJOIN_FIGURE.value) };

  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, fallCrossing, rejoin], { start: acrossTheFork, end: UP }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['1']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 22 → 23 → 20 → 16.
    underside: applyToPath(unsewn, { start: copy(p22), segments: undersideSegments }),
    sewn,
  };
}
