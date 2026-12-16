/**
 * **Roll Lapel Collar** — Müller (Fundamentals Menswear), pp. 129–130 — on the two-button
 * jacket's collar (pp. 101–102), as that jacket's table with the collar's development
 * appended.
 *
 * The page cuts into the pattern what the iron otherwise does to a one-piece collar: *"The
 * upper collar is developed from the basic collar pattern and cut into shape, eliminating
 * the steam shaping process."* The fall's outer edge is turned down and lengthened, its
 * stand is cut off a centimetre below the break and seamed back on, and the seam is cut
 * short to be stretched. The under collar is the basic collar in felt.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE FIGURES ARE EVIDENCE FOR
 * ---------------------------------------------------------------------------
 * Vector, at 9.52 pt/cm (1:3, 0.8 % over), proven from fig. 2's own stated spans —
 * `docs/sources/muller/roll-lapel-collar/README.md`. But the page develops **its own**
 * basic collar, a 2.5 cm stand under a 4 cm fall, where pp. 101–102 draft a 3.8 cm collar
 * back; so the drawn lines are shapes and constructions, never positions. Every run the
 * text leaves to *"as shown"* is the drawn one laid on the draft by one similarity between
 * its two drafted ends (`onTheCollar`), and every point is built from the text's figures.
 *
 * The stand's two edges were settled by the tailor: the one drawn from the upper collar's
 * centre-back seam corner, at the seamline's length, is sewn to the upper collar; the one
 * 1.5 cm from it is the neck edge.
 */

import { trimRun } from '../../geom/arclen';
import { endTangent, reverseRun } from '../../geom/path';
import { applyToPath, fromRotateAbout } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import { along, dist } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';
import { spline } from '../plateTrace';
import { deriveMullerJacket, type MullerJacketDerived, type MullerJacketMeasures } from './basicJacket';
import {
  COLLAR_BACK,
  COLLAR_STAND,
  MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  MULLER_TWO_BUTTON_POINTS,
  validateMullerJacket,
  type MullerTwoButtonPointId,
  type MullerTwoButtonPoints,
} from './twoButtonJacket';
import { collarOuterEdge } from './twoButtonJacketSeams';
import traces from '../../../docs/sources/muller/roll-lapel-collar/fig3-traces.json';

export type MullerRollCollarPointId =
  | MullerTwoButtonPointId
  // step 1 — the edge notch
  | 'collarEdgeNotch'
  // step 2 — the outer edge turned down and lengthened, the new centre back, the seamline
  | 'upperCollarDrop' | 'upperCollarTurned' | 'upperCollarOuter' | 'upperCollarSeamCB' | 'upperCollarSeamFront'
  // step 3 — the roll width at the tip, and the stand
  | 'upperCollarTip' | 'upperCollarFoldCB' | 'standNeckCB' | 'standFront' | 'standNeckFront';

export type DraftCtx = GenericDraftCtx<MullerRollCollarPointId, MullerJacketMeasures, MullerJacketDerived>;
export type PointDef = GenericPointDef<MullerRollCollarPointId, MullerJacketMeasures, MullerJacketDerived>;
export type MullerRollCollarPoints = GenericDraftPoints<MullerRollCollarPointId>;

// ---------------------------------------------------------------------------
// THE PAGE'S FIGURES
// ---------------------------------------------------------------------------

/** Fig. 1's *"approx. 5"*: the edge notch, along the outer edge from the collar's outer corner. Drawn 5.0. */
export const EDGE_NOTCH = 5;
/** *"Rotate the upper collar edge 1.8 cm downward at the centre back."* */
export const OUTER_EDGE_DROP = 1.8;
/** *"Measure the collar length plus 0.8 cm and draw the new collar edge."* */
export const OUTER_EDGE_STRETCH = 0.8;
/** *"1 cm for relocating the collar stand to the inside"*. */
export const STAND_RELOCATION = 1;
/** *"and 0.5 cm roll width"*. */
export const ROLL_WIDTH = 0.5;
/** *"Draw the seamline to 1 cm below the break line"*. */
export const SEAM_BELOW_BREAK = 1;
/** *"Add 0.3 cm roll width to the collar tip."* */
export const TIP_ROLL_WIDTH = 0.3;
/** *"2.5 cm collar stand minus 1 cm for seam relocation = 1.5 cm"*. */
export const STAND_AT_CB = COLLAR_STAND - STAND_RELOCATION;

/**
 * The new centre back: *"Mark the new centre back 5.5 cm wide. This corresponds to 4 cm
 * collar width, 1 cm for relocating the collar stand to the inside and 0.5 cm roll width."*
 * The page's 4 cm is its own basic collar's fall (fig. 1 draws it 4.0); this collar's is
 * pp. 101–102's 3.8, so the sum is 5.3. On the tailor's list.
 */
export const NEW_CENTRE_BACK = COLLAR_BACK + STAND_RELOCATION + ROLL_WIDTH;

// ---------------------------------------------------------------------------
// THE CONSTRUCTIONS THE TABLE AND THE EDGES SHARE
// ---------------------------------------------------------------------------

type At = (id: MullerRollCollarPointId) => Point;

/** The resolved points so far, as the record the two-button jacket's edge recipes read. */
function record(at: At): MullerTwoButtonPoints {
  return new Proxy({} as MullerTwoButtonPoints, { get: (_, id) => at(id as MullerRollCollarPointId) });
}

/** The basic collar's outer edge from the edge notch to its centre-back corner. */
export function outerFromNotch(at: At): Path {
  const edge = collarOuterEdge(record(at));
  const run = trimRun(edge.start, edge.segments, 0, EDGE_NOTCH);
  return reverseRun(run);
}

/** The notch → centre-back stretch of the outer edge, turned about the notch (step 2). */
export function turnedOuter(at: At): Path {
  const run = outerFromNotch(at);
  const notch = run.start;
  const from = Math.atan2(at('collarOuter').y - notch.y, at('collarOuter').x - notch.x);
  const to = Math.atan2(at('upperCollarDrop').y - notch.y, at('upperCollarDrop').x - notch.x);
  return applyToPath(fromRotateAbout(notch, to - from), run);
}

/**
 * A run drawn on fig. 3, laid on the collar by the one similarity that carries its two ends
 * onto `from` and `to`. The figure has the centre back on the right and the outer edge up;
 * where this collar is drafted the other way round, the figure is mirrored first.
 */
export function onTheCollar(at: At, run: keyof Omit<typeof traces, 'from'>, from: Point, to: Point): Path {
  const knots = traces[run].knots.map(([x, y]) => ({ x: x!, y: y! }));
  // Handedness: the centre back's run up from the collar line, against the way to the front.
  const up = { x: at('collarOuter').x - at('collarStand').x, y: at('collarOuter').y - at('collarStand').y };
  const front = { x: at('gorgeNeck').x - at('collarStand').x, y: at('gorgeNeck').y - at('collarStand').y };
  const mirror = up.x * front.y - up.y * front.x < 0;
  const k = mirror ? knots.map((q) => ({ x: -q.x, y: q.y })) : knots;
  const [a, b] = [k[0]!, k[k.length - 1]!];
  // z → s·z + t in complex numbers, s = (to − from)/(b − a).
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ex = to.x - from.x;
  const ey = to.y - from.y;
  const n = dx * dx + dy * dy;
  const s = { re: (ex * dx + ey * dy) / n, im: (ey * dx - ex * dy) / n };
  const placed = k.map((q) => ({
    x: from.x + s.re * (q.x - a.x) - s.im * (q.y - a.y),
    y: from.y + s.im * (q.x - a.x) + s.re * (q.y - a.y),
  }));
  placed[0] = { ...from };
  placed[placed.length - 1] = { ...to };
  return { start: { ...from }, segments: spline(placed) };
}

/** The unit vector from `a` toward `b`. */
function unit(a: Point, b: Point): Point {
  const d = dist(a, b);
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

/** Turn `v` by `rad`, counter-clockwise. */
function turn(v: Point, rad: number): Point {
  return { x: v.x * Math.cos(rad) - v.y * Math.sin(rad), y: v.x * Math.sin(rad) + v.y * Math.cos(rad) };
}

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

// ---------------------------------------------------------------------------
// THE TABLE
// ---------------------------------------------------------------------------

export const MULLER_ROLL_COLLAR_POINTS: readonly PointDef[] = variantDefs<
  MullerRollCollarPointId,
  MullerTwoButtonPointId,
  MullerJacketMeasures,
  MullerJacketDerived
>(
  MULLER_TWO_BUTTON_POINTS,
  {
    insertAfter: {
      collarOuter: [
        {
          id: 'collarEdgeNotch',
          part: 'upper collar',
          book: 'Mark the notches at the shoulder point and at the upper collar edge as shown in the illustration.',
          reading:
            'The **edge notch**, on the basic collar\'s outer edge 5 cm from its outer corner — fig. 1\'s *"approx. 5"*, drawn 5.0. The pivot step 2 turns the outer edge about. The shoulder-point notch is on the collar line and places nothing here.',
          resolve: (c) => outerFromNotch(c.p).start,
        },
        {
          id: 'upperCollarDrop',
          part: 'upper collar',
          book: 'Rotate the upper collar edge 1.8 cm downward at the centre back.',
          reading:
            '1.8 cm down the basic collar\'s centre back from its outer corner, toward the collar line: where the turned outer edge crosses the old centre back. Fig. 2 draws the crossing 1.79 below the corner.',
          resolve: (c) => along(c.p('collarOuter'), c.p('collarStand'), OUTER_EDGE_DROP),
        },
        {
          id: 'upperCollarTurned',
          part: 'upper collar',
          book: 'Rotate the upper collar edge 1.8 cm downward at the centre back.',
          reading:
            'The basic collar\'s outer corner, carried round with the outer edge as it turns about the edge notch until it lies on the line from the notch through the 1.8 cm drop. Fig. 2 turns it 7.66° on its own collar. The edge between the notch and here keeps its length and its shape.',
          resolve: (c) => {
            const run = turnedOuter(c.p);
            return run.segments[run.segments.length - 1]!.to;
          },
        },
        {
          id: 'upperCollarOuter',
          part: 'upper collar',
          book: 'Measure the collar length plus 0.8 cm and draw the new collar edge. The addition of 0.8 cm is the amount that the under collar has to be stretched when sewing the collar pieces together.',
          reading:
            'The **new outer corner at the centre back**: the turned edge run on 0.8 cm past the turned corner, straight on its own end direction, so the edge from the notch is the old one\'s length and 0.8 more. Fig. 2: 13.55 cm turned, 14.36 drawn.',
          resolve: (c) => {
            const run = turnedOuter(c.p);
            const end = endTangent(run.start, run.segments);
            const l = Math.hypot(end.x, end.y);
            const corner = c.p('upperCollarTurned');
            return { x: corner.x + (end.x / l) * OUTER_EDGE_STRETCH, y: corner.y + (end.y / l) * OUTER_EDGE_STRETCH };
          },
        },
        {
          id: 'upperCollarSeamCB',
          part: 'upper collar',
          book: 'Square down from this line for the new centre back line. Mark the new centre back 5.5 cm wide. This corresponds to 4 cm collar width, 1 cm for relocating the collar stand to the inside and 0.5 cm roll width.',
          reading:
            'The **new centre back**, squared off the new outer edge at its end and run toward the collar line: `NEW_CENTRE_BACK`, 3.8 + 1 + 0.5 = 5.3, where the page\'s own collar makes 5.5 of a 4 cm fall. Where the upper collar\'s seamline starts. Fig. 2 draws it 12.8° off the old centre back.',
          resolve: (c) => {
            const run = turnedOuter(c.p);
            const end = endTangent(run.start, run.segments);
            const corner = c.p('upperCollarOuter');
            const sq = { x: -end.y, y: end.x };
            // Toward the collar line.
            const toLine = unit(corner, c.p('collarStand'));
            const sign = sq.x * toLine.x + sq.y * toLine.y > 0 ? 1 : -1;
            const l = Math.hypot(sq.x, sq.y);
            return { x: corner.x + (sign * sq.x * NEW_CENTRE_BACK) / l, y: corner.y + (sign * sq.y * NEW_CENTRE_BACK) / l };
          },
        },
        {
          id: 'upperCollarSeamFront',
          part: 'upper collar',
          book: 'Draw the seamline to 1 cm below the break line as shown.',
          reading:
            'Where the **seamline** ends: on the gorge, 1 cm below where the break line crosses it (`gorgePoint`), toward the neck. Fig. 2 ends it 1.1 below. The seamline between here and the new centre back is the drawn one.',
          resolve: (c) => along(c.p('gorgePoint'), c.p('gorgeNeck'), SEAM_BELOW_BREAK),
        },
        {
          id: 'upperCollarTip',
          part: 'upper collar',
          book: 'Add 0.3 cm roll width to the collar tip.',
          reading:
            'The collar\'s **outer corner**, 0.3 cm out along the bisector of its outside angle, between the collar edge and the outer edge. Fig. 3 moves it 0.33 that way; the two edges are redrawn to it from the tip and from the edge notch.',
          resolve: (c) => {
            const corner = c.p('collarTipOut');
            const toTip = unit(corner, c.p('lapelNotchOut'));
            const toNotch = unit(corner, c.p('collarEdgeNotch'));
            const out = { x: -(toTip.x + toNotch.x), y: -(toTip.y + toNotch.y) };
            const l = Math.hypot(out.x, out.y);
            return { x: corner.x + (out.x / l) * TIP_ROLL_WIDTH, y: corner.y + (out.y / l) * TIP_ROLL_WIDTH };
          },
        },
        {
          id: 'upperCollarFoldCB',
          part: 'upper collar',
          book: 'This corresponds to 4 cm collar width, 1 cm for relocating the collar stand to the inside and 0.5 cm roll width.',
          reading:
            'Where the upper collar **folds** at the centre back: up the new centre back from the seamline by the relocated centimetre and the roll width, 1.5 cm. The fold runs from here to `gorgePoint`, where the break meets the gorge.',
          resolve: (c) => along(c.p('upperCollarSeamCB'), c.p('upperCollarOuter'), STAND_RELOCATION + ROLL_WIDTH),
        },
        {
          id: 'standNeckCB',
          part: 'collar stand',
          book: 'Draw the collar stand onto the collar pattern. Mark the collar stand 1.5 cm wide at the centre back (1 cm relocated to the inside).',
          reading:
            'The stand\'s **neck edge at the centre back**, 1.5 cm up the new centre back from the upper collar\'s seam corner: fig. 3 draws the stand on the upper collar, hung off its centre back, its edge sewn to the upper collar starting at that corner. Per the tailor the edge from here is the neck edge.',
          resolve: (c) => along(c.p('upperCollarSeamCB'), c.p('upperCollarOuter'), STAND_AT_CB),
        },
        {
          id: 'standFront',
          part: 'collar stand',
          book: 'Measure the collar seam and draw the collar stand the same length.',
          reading:
            'Where the stand\'s edge sewn to the upper collar ends: 1.5 cm from the seamline\'s front end, parallel to the basic collar\'s centre back — fig. 3\'s `1.5` at the front. The edge from the seam corner to here is the drawn one; on the page it is 15.60 cm against the seamline\'s 15.60, *"the same length"*, and `mullerRollCollarStandCheck` reports the two here.',
          resolve: (c) => {
            const d = unit(c.p('collarStand'), c.p('collarOuter'));
            const s = c.p('upperCollarSeamFront');
            return { x: s.x + d.x * STAND_AT_CB, y: s.y + d.y * STAND_AT_CB };
          },
        },
        {
          id: 'standNeckFront',
          part: 'collar stand',
          book: 'Trace a copy of the front corner (marked in grey) and transfer the shape to the new collar stand.',
          reading:
            'The stand\'s **front corner**: the basic collar\'s gorge from the seamline down to the neck, the same length, turned off the stand\'s seam edge at the angle the gorge makes with the seamline, mirrored — the stand is drawn folded up onto the collar. Fig. 3: 10.4 pt copied as 10.5, the angle 62.1° copied as 62.7°.',
          resolve: (c) => {
            const seam = onTheCollar(c.p, 'upperCollarSeam', c.p('upperCollarSeamCB'), c.p('upperCollarSeamFront'));
            const stand = onTheCollar(c.p, 'standToCollar', c.p('upperCollarSeamCB'), c.p('standFront'));
            const seamBack = endTangent(seam.start, seam.segments); // arriving at the front
            const standBack = endTangent(stand.start, stand.segments);
            const gorge = unit(c.p('upperCollarSeamFront'), c.p('gorgeNeck'));
            // The angle from the seamline (pointing back to the centre back) to the gorge...
            const back = { x: -seamBack.x, y: -seamBack.y };
            const a = angleOf(gorge) - angleOf(back);
            // ...mirrored, off the stand's seam edge pointing back.
            const out = turn(unit({ x: 0, y: 0 }, { x: -standBack.x, y: -standBack.y }), -a);
            const length = dist(c.p('upperCollarSeamFront'), c.p('gorgeNeck'));
            const f = c.p('standFront');
            return { x: f.x + out.x * length, y: f.y + out.y * length };
          },
        },
      ],
    },
  },
  'MULLER_ROLL_COLLAR_POINTS',
);

export const MULLER_ROLL_COLLAR_EXAMPLE_MEASURES = MULLER_TWO_BUTTON_EXAMPLE_MEASURES;

export function draftMullerRollCollar(
  m: MullerJacketMeasures = MULLER_ROLL_COLLAR_EXAMPLE_MEASURES,
): { points: MullerRollCollarPoints; d: MullerJacketDerived } {
  const problems = validateMullerJacket(m);
  if (problems.length > 0) throw new Error(`draftMullerRollCollar: ${problems.join('; ')}`);
  const d = deriveMullerJacket(m);
  return { points: resolvePoints(MULLER_ROLL_COLLAR_POINTS, m, d, 'draftMullerRollCollar'), d };
}
