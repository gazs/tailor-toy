/**
 * MTOC Diagram 27's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a reading
 * against the engraving on p. 134, and it is where a misread instruction shows up as a dot
 * in the wrong place. On this plate that comparison is worth more than usual: the drawing
 * measures true, so a dot half an inch out is a finding rather than the engraver's hand.
 *
 * Four things to know before laying it over the plate:
 *
 * - **All four pieces share every horizontal.** They are drafted on one set of
 *   construction lines and overlap, so the chest line runs unbroken from 1 across to 21
 *   and the natural waist line from 2 across to 27.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative.
 * - **There are two waist lines**, ¾in apart: the natural one through 2 and 5, and the
 *   **fashion** one through 3, which is the coat's own and which 32, SG and 37 are all
 *   measured from. Confusing them is the easiest mistake this page offers.
 * - **The blade seam and the sidebody's rear seam cross at M**, which is not a drafting
 *   error: they are ⅝in apart at the scye, touch at the blade, and open again to the
 *   waist suppression below it.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import {
  BUTTON_DIAMETER,
  frontButton,
  rDart,
  type MorningPointId,
  type MorningPoints,
} from './morningCoat';

/** Every point the draft names — the book's forty-three numbers and nine letters, and the thirteen this repo mints. */
export const MORNING_LABELLED: readonly MorningPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
  '41', '42', '5X',
  'A', 'B', 'C', 'D', 'H', 'M', 'N', 'R', 'S',
  'NX', 'SB', 'SF', 'SG', 'FG', 'SH', 'SP', 'BT', 'GE', 'CD', 'LC', 'LP', 'LB',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The horizontals run to their **full working length**, from the back construction line
 * right across to the centre line, because that is how the draft uses them: 11, 12, 18,
 * 19, 20, 21 and 22 are all stepped off along the chest line, and the waist is applied
 * from 5 across to 28.
 */
export const MORNING_GUIDES: readonly (readonly [MorningPointId, MorningPointId])[] = [
  // The back construction line, 0-9-10-1-2-3-4, and the horizontals squared from it.
  ['0', '4'],
  ['0', '7'], // the top line
  ['9', '13'], // the 9 line, which carries 13 and so the forepart shoulder's target
  ['10', '11'], // the across-back line
  ['1', '21'], // the chest line
  ['2', '27'], // the NATURAL waist line
  ['3', '37'], // the FASHION waist line — the coat's own
  ['33', '35'], // the seat line, on the skirt
  ['4', '6'], // the bottom line
  // Verticals squared up and down.
  ['14', '12'], // the line 10-11 squared up and down to locate 12, 13 and 14
  ['16', '12'], // 16 above 12, and 17 above 18
  ['26', '20'], // 26 squared up from 20
  ['23', '22'], // the front neck point squared up from 22, carrying 41
  ['21', '27'], // the centre line, squared down from 21
  ['32', '33'], // squared down from 32 to the seat position
];

/**
 * Working lines: the two shoulder guides, the scye's chord, the waist tape, the crease
 * line, the square at H and the skirt's two guides.
 *
 * Drawn as sweeps rather than as construction because they are guides in the book's own
 * sense and none of them is an edge of anything. That distinction matters here at five
 * points: **24, 34, 39, A and 28 all lie on a guide and not on a seam** — 24 is where the
 * shoulder guide stops and 25 is the shoulder point, 34 places 36 and 35 is what the edge
 * runs through, 39 is a corner the contour rounds inside, A places M, and 28 is where the
 * tape reaches rather than where any edge goes. A point on a guide mistaken for a point on
 * an edge is `docs/mistakes.md` §3.
 */
export const MORNING_SWEEPS: readonly (readonly [MorningPointId, MorningPointId])[] = [
  ['15', '8'], // the back shoulder's own guide, struck from midway between 7 and 8 to 15
  ['23', '13'], // the forepart shoulder guide, on which 24 is stepped off
  ['25', '26'], // the front scye's chord, with the book's own 1/2in hollow
  ['N', '2'], // the line from N to 2, which locates A
  ['5', '28'], // the waist tape: half the waist plus 2 1/2in, across all four pieces
  ['42', 'C'], // the crease line, C-42, which the lapel width is stated against
  ['H', '23'], // one arm of the square at H
  ['H', 'D'], // and the other, 5in long, which the lapel's outer edge is drawn on
  ['32', '34'], // the line from 32 through 34 to 36
  ['38', '39'], // the skirt's two guide lines
  ['39', '36'],
];

/**
 * The dart at **R**, marked on the forepart rather than cut out of it, and the cut line
 * from **S** that the alternative arrangement would use.
 *
 * R touches no edge — it runs from 3½in above the natural waist line down to the waist
 * seam and stops there — so it cannot be routed into the ring without drawing a line that
 * is not there. p. 136: *"The dart at R should be seamed in the marks."* The chest dart is
 * not here; it is cut into the gorge and is part of the forepart's outline.
 *
 * S's line is drawn because the book draws it — *"as indicated by the dot-dash lines"* —
 * and because a reader should be able to see where the ¼in-and-¼in alternative goes
 * without reading the paragraph. It is drawn as the engraving draws it: **up from S to SP
 * almost plumb, and only then back into the scye**, where a single straight line from S to
 * the armhole leans the other way for its whole length. Nothing here performs it: cutting
 * along it and pleating the scye over is `slashRotate.ts`'s manipulation, which no MTOC
 * draft in this repo does.
 */
function darts(p: MorningPoints): FoldSpec<MorningPointId>[] {
  const out: FoldSpec<MorningPointId>[] = [];
  const dart = rDart(p);
  const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['21']);
  const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  // The alternative dart's cut line: S up to the corner at SP, then on into the scye,
  // which the plate closes at 26 — the front of scye, and the top of the "between 20 and
  // 26" the book names.
  out.push({ kind: 'between', from: p['S'], to: p['SP'] });
  out.push({ kind: 'between', from: p['SP'], to: p['26'] });
  return out;
}

export function draftMorningCoatAnnotations(points: MorningPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: MORNING_LABELLED,
    guides: MORNING_GUIDES,
    sweeps: MORNING_SWEEPS,
    folds: darts(points),
    // No notch mark: GE is now a CORNER of the forepart's outline — the chest dart's back
    // leg stands there — and a tick across a corner marks nothing the cut edge does not.
    // "Button-one": the single button, on the centre line level with the break at 42.
    buttons: frontButton(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
