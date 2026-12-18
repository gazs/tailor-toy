/**
 * MTOC Diagram 15's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a
 * reading against the engraving on p. 96, and it is where a misread instruction shows up
 * as a dot in the wrong place. On this plate that comparison is worth more than usual:
 * the drawing measures true (see `loungeJacket.ts`'s header), so a dot half an inch out
 * is a finding rather than the engraver's hand.
 *
 * Three things to know before laying this over the plate:
 *
 * - **The back and the forepart share every horizontal.** They are drafted on one set of
 *   construction lines and overlap, so the chest line runs unbroken from 1 across to 22
 *   and the waist line from 2 across to 30.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative.
 * - **The two side seams cross** between the waist and the seat, and the skeleton shows
 *   it: 33 is in front of B and 34 is *behind* 19.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import { figureIn, type SeamTuning } from '../figures';
import { flatten } from '../../geom/path';
import { ERECT_FIGURES } from './figureVariations';
import { LOUNGE_JACKET_FIGURES, gorge } from './loungeJacketSeams';
import type { Marks } from '../oneOff/base';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  CHEST_DART_DROP,
  CHEST_DART_LEAN,
  chestDart,
  POCKET_FLAP,
  frontButtons,
  frontDart,
  pocketMouth,
  underArmDart,
  type JacketPointId,
  type JacketPoints,
} from './loungeJacket';

/** Every point the draft names — the book's forty-one numbers and nine letters, and the nine this repo mints. */
const JACKET_LABELLED: readonly JacketPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'H', 'M', 'N',
  'FW', 'FR', 'LN', 'LP', 'NP', 'RD', 'SB', 'SE', 'SS', 'BM',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The four horizontals run to their **full working length**, from the back construction
 * line right across to the centre line, because that is how the draft uses them: 11, 12,
 * 20, 21, 22, 23 and 36 are all stepped off along the chest line from 1, and the waist is
 * applied from 5 across to 32.
 */
const JACKET_GUIDES: readonly (readonly [JacketPointId, JacketPointId])[] = [
  // The back construction line, 0-9-10-1-2-3-4, and the horizontals squared from it.
  ['0', '4'],
  ['0', '7'], // the top line
  ['9', '14'], // the 9 line, which carries 14 and so the forepart shoulder's target
  ['10', '13'], // the across-back line
  ['1', '22'], // the chest line
  ['2', '30'], // the waist line
  ['3', '19'], // the seat line
  ['4', '31'], // the bottom line
  // Verticals squared up and down.
  ['12', '14'], // squared up from 12 to locate 13 and 14
  ['A', 'D'], // squared down from A, which locates B and D
  ['23', '24'], // squared up from 23 to the front neck point, carrying 40 and H
  ['22', '31'], // the centre line, 22-30-31
  ['36', 'M'], // squared down from 36 to 37 and to M
  ['19', 'C'], // C is immediately below 19
];

/**
 * Working lines: the two shoulder guides, the scye's chord, the waist tape, the crease
 * line and the hem line.
 *
 * Drawn as sweeps rather than as construction because they are guides in the book's own
 * sense and none of them is an edge of anything. That distinction matters here for the
 * same reason it did on the waistcoat: **25, 28 and 35 all lie on a guide and not on the
 * seam they shape** — 26 is ½in off the 24–14 line, 29 is ½in off the 27–26 chord, and
 * the front edge rounds away well inside 35. A point on a guide mistaken for a point on
 * an edge is `docs/mistakes.md` §3.
 */
const JACKET_SWEEPS: readonly (readonly [JacketPointId, JacketPointId])[] = [
  ['16', '8'], // the back shoulder's own guide, drawn from 16 to midway between 7 and 8
  ['24', '14'], // the forepart shoulder slope guide, on which 25 is stepped off
  ['27', '26'], // the front scye's chord, with the 1/2in bow at 29
  ['5', '32'], // the waist tape: half the waist plus 2 1/2in, across both pieces
  ['41', 'N'], // the crease line, from the top button to the collar stand
  ['H', '24'], // the line the square sits on at H, guiding the gorge
  ['F', '35'], // the hem line, which the front edge rounds into at RD
  ['18', 'B'], // the side seams' shared line, carrying the balance mark
];

/**
 * The two darts, **marked on the piece rather than cut out of it**. The pocket they die
 * on is drawn beside them, in `pocket` below.
 *
 * A dart on a pattern is a set of lines you sew to, not a hole you cut. Routing them into
 * the outline ring — which is what the waistcoat's single fish does, on a zero-width bridge
 * up from the hem — draws a line from each dart down to the bottom edge, and the tailor
 * read the rendered piece exactly as drawn: *"the darts do not go all the way to the bottom
 * hem on this draft."* They do not. `loungeJacketPieces.ts#forepartOutline` carries the
 * argument; this is where they went instead.
 *
 * Each is drawn as its lens: point, mouth corner, point, mouth corner. The mouth corners
 * are spread **square to the dart's own axis**, which is the tailor's general rule.
 */
function darts(p: JacketPoints, vee: FoldSpec<JacketPointId>[] | null = null, drop?: number): FoldSpec<JacketPointId>[] {
  // The chest dart at the gorge, drawn as the plate draws it: one line from LN down into
  // the forepart, taking nothing out. *"It is not opened—seamed only."*
  // ...and not drawn at all on a one-off that has dropped LN, as the dinner jacket does.
  const out: FoldSpec<JacketPointId>[] = [];
  if (vee !== null) out.push(...vee);
  else if ('LN' in p) {
    const chest = chestDart(p, CHEST_DART_DROP, CHEST_DART_LEAN);
    out.push({ kind: 'between', from: chest.from, to: chest.to });
  }
  for (const dart of [underArmDart(p), frontDart(p, drop === undefined ? undefined : p['1'].y - drop)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  return out;
}

/**
 * The pocket, as this plate draws it: a **flap**, hanging off the mouth.
 *
 * Diagram 15 draws the flap and not the mouth alone — 6.46in of it, 2in deep, its front
 * bottom corner rounded away and its back one standing a fifth of an inch out past the
 * mouth's end. The dinner jacket's own page says the same from the other side: *"The
 * most usual side-pocket style is the jetted"*, offered as the difference from this
 * draft, which is only a difference if this one is flapped.
 *
 * A marking rather than a fold: the piece is not folded along any of it, and the mouth
 * itself is the flap's top edge, so it is drawn once.
 */
export function pocket(p: JacketPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), POCKET_FLAP);
}

/**
 * The chest dart at LN, opened for Ch. XIV Section C's erect figure: *"take out a small vee
 * in the neck and through the crease line as shown"*. Diagram 48 draws its vee where the
 * neck curve meets the lapel's top edge, which is Diagram 15's LN and its seamed-only dart
 * (the tailor: the existing dart's placement). The vee keeps that dart's line and point;
 * its mouth spreads along the neck edge either side of LN by the `erectVee` figure, a
 * multiple of the erect amount. Marked, not cut, like the others.
 */
function erectVee(p: JacketPoints, erect: number, t: SeamTuning | undefined): FoldSpec<JacketPointId>[] | null {
  const width = figureIn(ERECT_FIGURES, 'erectVee', t) * erect;
  if (width <= 0 || !('LN' in p) || !('LP' in p)) return null;
  const chest = chestDart(p, CHEST_DART_DROP, CHEST_DART_LEAN);
  // Behind LN along the gorge, walked back toward 24; in front along the lapel's top edge.
  const neck = flatten({ start: p['24'], segments: gorge(p, figureIn(LOUNGE_JACKET_FIGURES, 'gorgeHollow', t)).segments }).reverse();
  let behind = neck[0]!;
  for (let i = 1, run = 0; i < neck.length; i++) {
    const step = Math.hypot(neck[i]!.x - neck[i - 1]!.x, neck[i]!.y - neck[i - 1]!.y);
    if (run + step >= width / 2) {
      const k = (width / 2 - run) / step;
      behind = { x: neck[i - 1]!.x + (neck[i]!.x - neck[i - 1]!.x) * k, y: neck[i - 1]!.y + (neck[i]!.y - neck[i - 1]!.y) * k };
      break;
    }
    run += step;
  }
  const lapelTop = Math.hypot(p['LP'].x - p['LN'].x, p['LP'].y - p['LN'].y);
  const ahead = { x: p['LN'].x + ((p['LP'].x - p['LN'].x) * width) / 2 / lapelTop, y: p['LN'].y + ((p['LP'].y - p['LN'].y) * width) / 2 / lapelTop };
  return [
    { kind: 'between', from: behind, to: chest.to },
    { kind: 'between', from: ahead, to: chest.to },
  ];
}

/**
 * `marks` is a one-off's override — its buttons where the document puts them. The
 * labelled points and the notch are filtered to the points the table actually has, so
 * that a one-off which drops NP still gets the lounge's guides under it.
 */
export function draftJacketAnnotations(
  points: JacketPoints,
  marks?: Marks,
  figure?: { readonly erect: number; readonly t: SeamTuning | undefined },
): Annotation[] {
  const has = (id: JacketPointId): boolean => id in points;
  return buildAnnotations(points, {
    labelled: JACKET_LABELLED.filter(has),
    guides: JACKET_GUIDES.filter(([a, b]) => has(a) && has(b)),
    sweeps: JACKET_SWEEPS.filter(([a, b]) => has(a) && has(b)),
    folds: darts(points, figure ? erectVee(points, figure.erect, figure.t) : null, marks?.frontDartTopBelowChest),
    markings: pocket(points),
    // The NOTCH, ticked into the gorge — it is a mark on that edge and not a corner of
    // it, which is what `notches` draws. Toward 24, so the tick runs back along the edge
    // the collar is sewn to.
    notches: has('NP') ? [['NP', '24']] : [],
    notchLength: 0.25,
    // The three buttons of the model the plate draws, down the centre line — see
    // `loungeJacket.ts#BUTTON_PITCH`. Style, and the tailor's to move.
    buttons: marks?.buttons ? [...marks.buttons] : frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
