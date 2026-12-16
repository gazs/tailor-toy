/**
 * The hacking jacket's own shaped edges — the four the flare and the slits change, and
 * nothing else.
 *
 * Everything above the seat is the lounge's: `backNeck`, `backShoulder`, `backScye`,
 * `centreBackSeam`, `forepartShoulder`, `frontScye`, `gorge` and `lapelTop` are
 * imported by `hackingJacketPieces.ts` from `loungeJacketSeams.ts` and drawn
 * unchanged. What is here is what the book alters:
 *
 * - the **back's side seam** now stops at 19, the tack, and a straight vent-edge carries
 *   on to C — the lounge runs one edge from 18 all the way down;
 * - the **forepart's side seam** likewise stops at 34 and its vent-edge runs to F. It is
 *   also *constructed* here rather than traced: Diagram 15's drawn side seam is the
 *   lounge's own flare and putting it on these points would be borrowing a line, not
 *   reading one;
 * - the **lapel edge** is the lounge's bow with this draft's longer roll under it;
 * - the **bottom edge and the front edge below 41 are one drawn line**, followed off
 *   Diagram 19 — `hackingJacketFromPlate.ts`, which says why they are not two.
 *
 * ---------------------------------------------------------------------------
 * THE SLIT IS A SEAM THAT STOPS, SO IT IS TWO EDGES AND NOT ONE
 * ---------------------------------------------------------------------------
 * *"The side slits, indicated by the shaded portions, are made 5½″ to 6¼″ long. They are
 * tacked at 19 and 34. Inlays are left on both back and forepart, as shown."*
 *
 * Above the tack the two pieces are sewn to each other and the edge carries the ¼in
 * seam; below it they are not sewn at all and each edge carries an inlay to turn back.
 * One stretch cannot carry two allowances, so the seam is split at the tack — which is
 * also the honest drawing of it, since the tack is a real point on the finished garment
 * and the book names it.
 *
 * The slit's *length* is then a consequence rather than a figure: 19 to C is the seat
 * line down to the hem, which on the book's own measures is 5.8in — inside the stated
 * 5½ to 6¼. The draft table prints it, which is the check.
 */

import { buildRun, type SeamRun } from '../seams';
import { lapelEdgeStretches } from './loungeJacketSeams';
import type { Point } from '../../geom/types';
import type { SeamFigure } from '../figures';
import { INLAY, type HackingPointId, type HackingPoints } from './hackingJacket';

/**
 * How far the lapel's outer edge bows out between the peak and the top button:
 * **0.89in**, measured off this plate.
 *
 * It is the **making-up round**, and this house says what it is for on the very next
 * draft — p. 98, on the reefer: *"The finished edge of the lapel should be almost dead
 * straight; this could not be accomplished if the round were not added."* The cut edge
 * bows out so that the finished one, once the lapel is padded and shaped, does not fall
 * away.
 *
 * It is not carried from the lounge, and the reason is the length of the roll rather
 * than any difference of style. Diagram 15 rolls to a button 3in below the chest line
 * and rounds its 5in of edge by 0.26in; this front rolls to the waist, 13⅓in of edge,
 * and the engraving rounds it by 0.89 — measured off the chord LP→41 at 0.46 a quarter
 * of the way down, 0.80 at a third, 0.89 at its deepest just below the middle, 0.67 at
 * two-thirds. The reefer's own is 0.7 over a similar length. The lounge's figure here
 * would leave the drafted edge **0.6in inside the drawn one** through the chest.
 *
 * The belly sitting **below** the middle of the run is the rule the edge is drawn by,
 * `lapel.ts#LAPEL_EDGE_CURVATURE`, and this plate is where it shows most. Against the
 * drawn line at ten heights the drafted edge is +0.03in in the upper half and +0.05 in
 * the lower, worst 0.07in — a quarter of this plate's own worst landmark residual.
 * Without the curvature run out at the lapel point it stands 0.21in full in the upper half
 * and 0.13in shy in the lower.
 *
 * Declared rather than left as a literal, for `figures.ts`'s reasons: the book states no
 * number for it, it is a big round, and how much of it a maker can
 * shrink away is the tailor's judgement and not this repo's.
 */
const FRONT_EDGE_ROUND = 0.89;

/**
 * How hollow the gorge runs between 24 and the notch: **0.43in** off that chord, toward 40.
 *
 * The lounge's construction, this draft's own number — the recipe is shared
 * (`loungeJacketSeams.ts#gorge`) and the figure is not, because this coat's notch sits
 * further back and lower and the same shaping hollows it more. Committed at what the old
 * flat start at 24 drew here, 0.426in, so declaring it moved nothing.
 */
const GORGE_HOLLOW = 0.43;

/** The shapes this draft decided — everything above the seat it draws is the lounge's. */
export const HACKING_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    // Below 0.27 the square at H cannot be held with a hollow this shallow — the same
    // floor the lounge has, a little higher because this notch is further round.
    min: 0.28,
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'What a gorge leaving 24 flat draws on this draft: 0.426in off the 24→LN chord, against the lounge\'s 0.376 from the same construction. p. 109 gives the gorge its direction and nothing else',
  },
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: FRONT_EDGE_ROUND,
    // The stretch builds at any depth asked of it, so the ceiling is a judgement rather
    // than a limit: 1.4in is half as much round again as the drawing carries.
    min: 0,
    max: 1.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Traced against the drawn LP→41 chord: 0.46 a quarter of the way down, 0.80 at a third, 0.89 at its deepest, 0.67 at two-thirds. Carrying the lounge’s 0.26 instead left the drafted edge 0.6in inside the drawn one',
  },
];

/**
 * The back's side seam, 18 → BM → B → 19 — the lounge's run, **stopping at the tack**.
 *
 * The stretches are the lounge's and their reasoning is in `loungeJacketSeams.ts`:
 * straight through 12 to the balance mark, an S in to B (plumb at B, its narrowest),
 * and back out to 19. The one change is at 19: the lounge's seam is at its widest there
 * and runs plumb down to a C squared below it, so its tangent is vertical. **Here it is
 * not** — C is another half inch further forward, so the seam is still flaring when it
 * reaches the tack, and the run arrives leaning along 19→C instead. Pinning it plumb
 * would put a visible corner at the top of the slit.
 */
export function backSideSeam(p: HackingPoints): SeamRun<HackingPointId> {
  return buildRun(p, '18', [
    { kind: 'line', to: 'BM' },
    {
      kind: 'curve',
      to: 'B',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: '19',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: toward(p['19'], p['C']) },
      ],
      opts: { allowInflection: true },
    },
  ]);
}

/**
 * The back's **slit**: the book's own edge 19 → C, and the **inlay outside it**.
 *
 * Which side the inlay goes is not a detail. Everywhere else in this chapter the drafted
 * line IS the cut line — Ch X, p. 94: *"allowance is made for ¼″ seams"* — and the seam
 * is sewn a quarter inch inside it. An inlay is the other case, the one
 * `waistcoatPieces.ts#CENTRE_BACK_NET` sets out: cloth *"only added when cutting the
 * pattern out of the cloth"*, outside the drafted line. The plate draws it that way — the
 * shaded strips lie outside the two side seams, starting at the tacks with a visible step.
 *
 * So the piece is cut to `inlayEdge` and folds back to the book's line, and the ring says
 * that by carrying `INLAY` on this stretch: `sewingLine` takes it back in to 19 → C.
 *
 * `ventFold` is the book's line itself, for the annotations — it is where the cloth is
 * turned, and on the finished coat it is the edge of the slit.
 */
export function backVent(p: HackingPoints): { step: Point[]; inlayEdge: Point[]; fold: Point[] } {
  return vent(p['19'], p['C'], +1);
}

/**
 * The forepart's side seam, SS → BM → 33 → 34 — flush with the back to the balance
 * mark, straight on to 33, then back across the D vertical to the tack at 34.
 *
 * The first two stretches are the lounge's exactly, and its own header carries the
 * argument for both (*"flush is the same line, not the same direction"*, and why the
 * turn at 33 is a corner rather than a curve).
 *
 * Below 33 the lounge follows the engraving; this draft **constructs** the stretch. Two
 * reasons: Diagram 19's own drawn side seam runs through the shaded slit inlay for its
 * whole length, which is the one thing `plate-follow.py` cannot walk; and the run is
 * fully determined without it — 33 is the seam's frontmost point, so it leaves plumb on
 * the extremum rule, and it has to arrive at 34 heading for F, which the book places.
 */
export function forepartSideSeam(p: HackingPoints): SeamRun<HackingPointId> {
  return buildRun(p, 'SS', [
    { kind: 'line', to: 'BM' },
    { kind: 'line', to: '33' },
    {
      kind: 'curve',
      to: '34',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 0, y: -1 } },
        { kind: 'tangent', end: 'end', dir: toward(p['34'], p['F']) },
      ],
      opts: { allowInflection: true },
    },
  ]);
}

/** The forepart's **slit**, 34 → F with its inlay behind it — the mirror of the back's. */
export function forepartVent(p: HackingPoints): { step: Point[]; inlayEdge: Point[]; fold: Point[] } {
  return vent(p['34'], p['F'], -1);
}

/**
 * A slit, as the three lines it takes: the **step** out from the tack to the inlay's
 * outer edge, the **inlay edge** parallel to the seam, and the **fold** — the book's own
 * line, which the cloth is turned back on.
 *
 * `side` is +1 where the inlay lies toward the front (the back piece, whose body is
 * behind its side seam) and −1 where it lies toward the back (the forepart).
 */
function vent(tack: Point, hem: Point, side: 1 | -1): { step: Point[]; inlayEdge: Point[]; fold: Point[] } {
  const d = toward(tack, hem);
  // Square to the seam, pointing away from the piece's own body.
  const n = { x: -d.y * side, y: d.x * side };
  const out = (q: Point): Point => ({ x: q.x + n.x * INLAY, y: q.y + n.y * INLAY });
  return { step: [tack, out(tack)], inlayEdge: [out(tack), out(hem)], fold: [tack, hem] };
}

/** The back's bottom edge, along the bottom line from the inlay's foot to 6. */
export function backHem(p: HackingPoints): Point[] {
  return [backVent(p).inlayEdge[1]!, p['6']];
}

/** The forepart's bottom edge under the inlay, from its foot back to F, where the traced edge starts. */
export function forepartHemUnderInlay(p: HackingPoints): Point[] {
  return [forepartVent(p).inlayEdge[1]!, p['F']];
}

/**
 * The **lapel's outer edge**, LP → 41: rounded `FRONT_EDGE_ROUND` toward the front, with
 * the curvature run out at 41 so the traced edge below it takes over without a corner.
 *
 * The lounge's construction, with this draft's own round in it — see the constant. The
 * run is two and a half times as long here, because 41 is at the waist on a button-two
 * front.
 */
export function lapelEdge(p: HackingPoints): SeamRun<HackingPointId> {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', '41'));
}

/** The unit direction from `a` to `b`, for pinning a run's tangent at a point it heads on from. */
function toward(a: Point, b: Point): Point {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

