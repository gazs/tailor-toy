/**
 * The Pleated Trousers draft's construction lines and numbered points, as scene
 * annotations. Same approach as `normalTrouserAnnotations.ts` — see that file.
 *
 * Plus one thing that draft has none of: the pleats themselves, as fold lines
 * marked on the topside (`PLEATED_TROUSER_FOLDS`). Those are not working lines —
 * they stay on the cloth — so they are drawn as such and are not hidden with the
 * construction lines.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import type { PleatedTrouserPointId, PleatedTrouserPoints } from './pleatedTrousers';

/** Which points get a labelled dot. Every one the book names. */
const PLEATED_TROUSER_LABELLED: readonly PleatedTrouserPointId[] = [
  'O', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
  '14', '15', '16', '17', '18',
  '19', '20', '21', '22', '23', '24', '25', '26', '27', '28',
];

/**
 * Construction lines a cutter would actually square on the cloth: the
 * horizontals (top, seat/waist, fork, knee, bottom), the leg centre and
 * seat-seam verticals, and the back-seam's own construction line.
 */
const PLEATED_TROUSER_GUIDES: readonly (readonly [PleatedTrouserPointId, PleatedTrouserPointId])[] = [
  ['1', '5'], // top edge
  ['2', '4'], // seat line
  ['13', '3'], // fork line
  ['11', '12'], // knee line
  ['9', '10'], // bottom line
  ['6', '7'], // leg centre line
  ['O', '1'], // seat-seam vertical, through the origin
  // The seat angle line, drawn explicitly per the book's own instruction: "draw the
  // seat angle line from 19, 20 to 21" — one line through all three, so the guide
  // runs the full length of it rather than stopping at 20.
  ['19', '21'],
];

/**
 * Guides drawn with role 'sweep': the arc that finds 26 (the one construction
 * in this draft that is an arc rather than a square, same role as Normal
 * Trousers' point 16), the tape from 20 to 22 that sets the underside seat
 * width, and the dart line.
 */
const PLEATED_TROUSER_SWEEP_GUIDES: readonly (readonly [PleatedTrouserPointId, PleatedTrouserPointId])[] = [
  ['11', '13'],
  ['11', '26'],
  ['20', '22'],
  ['24', '25'],
];

/**
 * The two pleats, in the project's pleat notation (`FoldSpec`'s `pleat` kind):
 * the mouth's beginning and end, the halfway fold line, and the chevrons.
 * 15–16 is the front pleat's mouth, 17–18 the back one's.
 *
 * The text names only the widths — "16 from 15 for the front pleat is 1½ins.",
 * "18 from 17 for the back pleat equals 1in." — and says nothing about how far
 * down the creases run, so the lengths are read off the diagram, to the nearest
 * half inch: 6in for the front pleat, 5in for the back. Both stop well clear of
 * the seat line (7⅓in below the top edge here).
 *
 * **Straight down, where the diagram's own lines taper.** Drawn, each pair
 * closes as it descends — the front pair from 1½in at the top edge to about
 * 1⅛in, the back pair from 1in to nearly nothing — which is the pleat being
 * pressed to run out rather than any drafted direction: no point fixes where
 * those lines end, and the engraving's four lines have four different lengths and
 * four different leans. Straight down is the honest reading of a crease the book
 * gives one figure for, and it keeps the two lines of a pleat the pair of
 * parallels that a fold along one onto the other requires. The chevron marking
 * itself is not Diagram 3's (it draws bare lines) — it is the notation the
 * project draws every pleat with; the widths and depths are this diagram's own.
 */
const PLEATED_TROUSER_FOLDS: readonly FoldSpec<PleatedTrouserPointId>[] = [
  { kind: 'pleat', from: '15', to: '16', depth: 6 },
  { kind: 'pleat', from: '17', to: '18', depth: 5 },
];

/**
 * The draft's annotations, plus the turn-up's creases if the caller has them.
 *
 * `creases` are the horizontal fold lines across each turn-up — three per piece,
 * at depths 0, 1¾ and 3½ below the bottom line. They are not `FoldSpec`s of the
 * `squared` kind because no rule names their ends: they run between the two
 * folded leg edges and fall out of the outline, so only whoever built the outline
 * has them.
 *
 * Hence the default. `skeleton` is the points-and-guides view and deliberately
 * builds no outlines, so it has no creases to give and draws none — which is the
 * honest answer rather than a shortcut.
 *
 * The crease at depth 0 is the bottom line itself, already drawn as the guide
 * 9-10. Drawn again as a fold because that is what it is on the finished
 * trouser, and because on the underside it is not the same line — that piece's
 * bottom edge runs 28 to 10, an inch wider.
 */
export function draftPleatedTrouserAnnotations(
  points: PleatedTrouserPoints,
  creases: readonly (readonly [Point, Point])[] = [],
): Annotation[] {
  return buildAnnotations(points, {
    labelled: PLEATED_TROUSER_LABELLED,
    guides: PLEATED_TROUSER_GUIDES,
    sweeps: PLEATED_TROUSER_SWEEP_GUIDES,
    folds: [
      ...PLEATED_TROUSER_FOLDS,
      ...creases.map(([from, to]) => ({ kind: 'between' as const, from, to })),
    ],
  });
}
