/**
 * The First Course lounge jacket's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a reading
 * against the engravings on pp. 70 and 72, and it is where a misread instruction shows up
 * as a dot in the wrong place. Two things to know before laying it over the plate:
 *
 * - **The back and the forepart share every horizontal.** They are drafted on one set of
 *   construction lines and overlap, so the chest line runs unbroken from 1 across to 23
 *   and the waist line from 2 across to C.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative — and 9 is the one point above it.
 *
 * The plate itself is loose in two places and the overlay shows both: the **seat line is
 * drawn 1.15in low** — the whole row 3, 7, 7X, 15, 27 floats clear of its ink — and **18 is
 * drawn ⅜in too far forward**. Neither is a reading; see `loungeJacket.ts`'s header for the
 * spans that pin the frame, and p. 70's own drawing for what settles the first.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  FC_POCKET_FLAP,
  frontButtons,
  frontDart,
  pocketMouth,
  underArmDart,
  type FcJacketPointId,
  type FcJacketPoints,
} from './loungeJacket';

/** Every point the draft names — the book's own numbers and letters, and the nine this repo mints. */
const FC_JACKET_LABELLED: readonly FcJacketPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '10', '10X', '11', '12', '13', '14', '6X', '7X', '15',
  '16', '17', '18', '19', '20', '21', '22', '23', '24', '25',
  '26', '27', '28', '29', '30', '31', '32', '33', '34', '35',
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M',
  'SS', 'SE', 'CB', 'BB', 'K', 'R', 'RH', 'NP', 'LB',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The horizontals run to their **full working length**, from the back construction line
 * right across to the front edge, because that is how the draft uses them: 16 to 23 are
 * all stepped off along the chest line from 1, and the waist is applied from B back to A.
 */
const FC_JACKET_GUIDES: readonly (readonly [FcJacketPointId, FcJacketPointId])[] = [
  // The back construction line, 0-5-1-2-3-4, and the horizontals squared from it.
  ['0', '4'],
  ['0', '33'], // the top line, carrying 8, 21 and 33
  ['5', '10'], // the 5 line — where THIS book measures the across-back
  ['1', '23'], // the chest line
  ['2', 'C'], // the waist line
  ['3', '15'], // the seat line
  ['4', '29'], // the bottom line
  // Verticals squared up and down.
  ['11', '10X'], // squared down from 10 to 10X and up to 11
  ['13', '10X'], // 13 is 2in above 10X
  ['14', '28'], // squared down from 14, which locates 6X and 7X
  ['19', '21'], // the line of the front neck point, carrying 31
  ['20', '29'], // the centre line, 20-B-29
  ['23', 'C'], // the front edge's own vertical, carrying D
  ['L', 'M'], // squared down from L to M on the bottom edge
  ['15', 'BB'], // the back's side seam runs plumb below 15
];

/**
 * Working lines: the shoulder slope guide, the scye guide, the waist tape, the crease
 * line, the square's arm at 31 and the hem guide.
 *
 * Drawn as sweeps rather than as construction because they are guides in the book's own
 * sense and none of them is an edge of anything. That distinction matters here for the
 * same reason it did on the waistcoat: **24, 30 and 31 all lie on a guide and not on the
 * seam they shape** — 25 is ⅜in off the 21–10 line, the front edge rounds away well inside
 * 30, and 31 is up on the gorge's square where no dart reaches. A point on a guide
 * mistaken for a point on an edge is `docs/mistakes.md` §3.
 */
const FC_JACKET_SWEEPS: readonly (readonly [FcJacketPointId, FcJacketPointId])[] = [
  ['21', '10'], // "the slope line of the forepart shoulder seam", on which 24 is stepped off
  ['25', '22'], // "draw a line from 25 to 22" — the scye's own guide
  ['B', 'A'], // the waist tape: half the waist plus 2½in, measured back across both pieces
  ['33', 'D'], // the crease line of the lapel
  ['31', 'H'], // the square's second arm at 31, through 32 to the lapel point
  ['31', 'G'], // "draw a line from G to 31; this is the line for the front dart"
  ['28', '30'], // the guide for the bottom edge
];

/**
 * The two darts, **marked on the piece rather than cut out of it**, and the pocket they
 * die on.
 *
 * Each is drawn as its lens: point, mouth corner, point, mouth corner, with the mouth
 * corners spread square to the dart's own axis. This book letters both feet — F and G on
 * the pocket mouth — which MTOC does not, so neither dart has to be dropped onto the mouth
 * from an axis fixed somewhere else.
 */
function darts(p: FcJacketPoints): FoldSpec<FcJacketPointId>[] {
  const out: FoldSpec<FcJacketPointId>[] = [];
  for (const dart of [underArmDart(p), frontDart(p)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['28']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  return out;
}

/**
 * The pocket, drawn as a **flap** — the tailor's standard for this pocket on a
 * single-breasted coat, and what MTOC's own plate draws on the same garment.
 *
 * The mouth's length and its centre are this book's (6¼in, 9¼in up from M); the flap's
 * three figures are Diagram 15's, because this page draws the mouth only. See
 * `loungeJacket.ts#FC_POCKET_FLAP`.
 */
function pocket(p: FcJacketPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), FC_POCKET_FLAP);
}

export function draftFcJacketAnnotations(points: FcJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: FC_JACKET_LABELLED,
    guides: FC_JACKET_GUIDES,
    sweeps: FC_JACKET_SWEEPS,
    folds: darts(points),
    markings: pocket(points),
    // The NOTCH, ticked into the gorge — a mark on that edge and not a corner of it.
    // Toward 32, so the tick runs back along the edge the collar is sewn to.
    notches: [['NP', '32']],
    notchLength: 0.25,
    // "The style of this jacket is button-three and the button-holes are placed 4¼in.
    // apart; the centre hole is placed just above the waist line." — the book's own, which
    // MTOC's three are not.
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
