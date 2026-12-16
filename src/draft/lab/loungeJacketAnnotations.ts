/**
 * The LAB lounge jacket's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to see whether a step
 * has been read the way the notes meant it, and here it carries more weight than usual:
 * **there is no plate overlay for this draft**, because the only drawing of it is a
 * photograph taken at an angle of a hand-worked paper draft and no honest frame can be
 * written for that. So the skeleton is checked against the photograph by eye, and the
 * things it is checked *for* are directions and orderings rather than distances.
 *
 * The photograph is on the bench for exactly that: `npm run dev`, press P, and it is
 * there beside the draft, with the Overlay box greyed out and the reason on it.
 *
 * Two things to know before laying it beside `docs/sources/lab/lounge-jacket/diagram.jpg`:
 *
 * - **All three pieces share every horizontal.** They are drafted on one set of
 *   construction lines and overlap, so the chest line runs unbroken from 1 across to 23
 *   and the waist line from 2 across to 24X.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative — and 8 is the one point above it.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { flapRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  LAB_POCKET_FLAP,
  frontButtons,
  frontDartRing,
  pocketMouth,
  type LabJacketPointId,
  type LabJacketPoints,
} from './loungeJacket';

/** Every point the draft names — the source's own numbers and letters, and the eight this repo mints. */
const LAB_JACKET_LABELLED: readonly LabJacketPointId[] = [
  '0', '1', '2', '3', '4', '5', '6',
  '1X', '2X', '3X', '4X',
  '7', '8', '9', '10', '11', '12', '13',
  '14', '15', 'S', '16', '17', '18', '18X', '19', 'BB',
  '20', '21', '22', '23', '24', '25', '26', '27',
  '28', '29', '30', '31', '32', '33',
  '34', '35', '36', '37', '38', 'G', 'P', '24X', '34X', '35X', 'NP', 'RH', 'RS', 'RD',
  'A', 'B', 'C',
  '39', '40', '41', '41X', '42', '43', '44', '45', 'US', 'FB',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The four numbered **axes** run their full working length, from the back construction
 * line right across to the front edge, because that is how the draft uses them: 20, 22 and
 * 23 are all stepped off along the chest line, and the waist check is run along `axis 2`
 * from 2X all the way to 24X.
 */
const LAB_JACKET_GUIDES: readonly (readonly [LabJacketPointId, LabJacketPointId])[] = [
  ['0', '4'], // axis 0, the back construction line, carrying 5, 6, 1, 2 and 3
  ['0', '33'], // the top line, carrying 7, 28 and 33 — P stands 1¼in ABOVE it, off 28
  ['5', '10'], // the 5 line
  ['6', '11'], // the 6 line — ABOVE the 5 line
  ['1', '23'], // axis 1, the chest line
  ['2', '24X'], // axis 2, the waist line
  ['3', '25'], // axis 3, the seat line
  ['4', '26'], // axis 4, the hem line
  // Verticals squared up and down.
  ['12', '9'], // the across-back vertical, carrying 11, 10 and 14, and ENDING at 9
  ['16', '19'], // 16's own vertical, ¾in behind it, carrying 17 and 18
  ['22', '28'], // the forepart's own vertical, carrying 36 — and the line the neck leaves 28 along
  ['23', '26'], // the centre line, carrying 24, 25, 34 and 35
  ['24X', 'RH'], // the wrap line, carrying 34X and 35X
  ['20', '40'], // squared down from 20 to the hem — how 40 is found
];

/**
 * Working lines: the shoulder guide, the scye guide, the under-arm cut's own line, the
 * front edge's line, the gorge line, the break, and the front dart's axis.
 *
 * Drawn as sweeps rather than as construction because none of them is an edge of anything,
 * and because **three points here lie on a guide and not on the seam they shape** — 29 is
 * the length mark the shoulder point 30 is stepped down from, 41 and 41X are on the
 * 39 → 40 line that neither piece is cut on, and 37 is on the front edge's line where the
 * gorge merely crosses it. A point on a guide mistaken for a point on an edge is
 * `docs/mistakes.md` §3, and so is the reverse: 30 is on the edge, not the guide — the
 * tailor, *"the front shoulder seam is 30-28."*
 */
const LAB_JACKET_SWEEPS: readonly (readonly [LabJacketPointId, LabJacketPointId])[] = [
  ['28', '11'], // "connect 28 to 11" — the shoulder guide, on which 29 is stepped off
  ['29', '30'], // "connect 29-21", of which only 29 → 30 is guide: 30 is the shoulder point
  ['39', '40'], // the under-arm cut's line, carrying 41, 41X and 44
  ['23', '33'], // "connect 23-33" — the front edge's construction line, carrying 37
  ['36', '38'], // "connect 36 → 37", continued to the lapel point — G is on it, 36 is not on any edge
  ['P', '34X'], // "connect P → 34X" — the lapel's break
  ['22', 'C'], // the front dart's own axis, 22 → A → B → C
  ['31', '9'], // "draw line from 31 → 9. sidebody!"
  ['28', 'P'], // "continue line 30 → 28 to add collar stand" — the shoulder seam produced
];

/**
 * The **front dart**, marked on the piece rather than cut out of it, and the pocket it
 * dies into.
 *
 * Its lens is drawn from the source's own four figures: a point at A, ¼in either side of B
 * on the waist line, ¼in either side of C on the pocket line. Nothing is derived — its width
 * is given at *both* stations, which is also why it is parallel-sided between them
 * rather than tapering.
 */
function darts(p: LabJacketPoints): FoldSpec<LabJacketPointId>[] {
  const ring = frontDartRing(p);
  const out: FoldSpec<LabJacketPointId>[] = [];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

/**
 * The pocket, drawn as a **flap**.
 *
 * Neither the flap nor the mouth's length is in these notes: they draw a pocket *line*
 * through C, parallel to the hem, and mark 44 where the under-arm cut crosses it. The
 * mouth runs back 6½in from ½in in front of C — the tailor's house rule — and the flap's
 * three figures are MTOC's Diagram 15's. The mouth is on the tailor's list; see
 * `loungeJacket.ts#POCKET_MOUTH`.
 */
function pocket(p: LabJacketPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), LAB_POCKET_FLAP);
}

export function draftLabJacketAnnotations(points: LabJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LAB_JACKET_LABELLED,
    guides: LAB_JACKET_GUIDES,
    sweeps: LAB_JACKET_SWEEPS,
    folds: darts(points),
    markings: pocket(points),
    // The NOTCH, ticked into the gorge, toward 36 — back along the edge the collar is sewn
    // to. The notes draw none; it is the tailor's rule (`LAB_LOUNGE_LAPEL_FIGURES`).
    notches: [['NP', '36']],
    notchLength: 0.25,
    // "BUTTON 3" — three, 4in apart, the middle one on the waist line at 24.
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
