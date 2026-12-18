/**
 * MTOC Diagram 29's construction lines, points and markings, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a reading
 * against the engraving on p. 142, and it is where a misread instruction shows up as a dot
 * in the wrong place. Three things to know before laying it over the plate:
 *
 * - **The chest line is squared from 2, not from 1.** Everything across the chest — 16, 20,
 *   21, 22, 23, 35 and both shoulder points' verticals — hangs half an inch lower than the
 *   depth of scye, and that half inch is the overcoat's extra back balance.
 * - **The across-back is applied on the 10 line**, not on the chest line as the lounge's is,
 *   so 11 stands above 12 rather than beside it.
 * - **The two side seams cross twice**, and the skeleton shows it: 33 is in front of B, 34
 *   is behind 19, and at the hem E is four inches *behind* D.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import {
  POCKET_FLAP,
  frontDart,
  gorgeDart,
  pocketMouth,
  underArmDart,
  type OvercoatPointId,
  type OvercoatPoints,
} from './overcoat';

/** Every point the draft names — the book's forty-one numbers and six letters, and the eleven this repo mints. */
const OVERCOAT_LABELLED: readonly OvercoatPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'N',
  'BS', 'SB', 'SC', 'SE', 'SS', 'BM', 'DP', 'WD', 'FH', 'LP', 'LB', 'GD',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The horizontals run to their full working length, from the back construction line right
 * across to the centre line, because that is how the draft uses them: 16, 20, 21, 22, 23 and
 * 35 are all stepped off along the chest line from 2, and the waist is applied from 6 across
 * to 32.
 */
const OVERCOAT_GUIDES: readonly (readonly [OvercoatPointId, OvercoatPointId])[] = [
  ['0', '5'], // the back construction line, 0-9-10-1-2-3-4-5
  ['0', '7'], // the top line
  ['9', '13'], // the 9 line, which carries 13 and so both shoulder constructions
  ['10', '11'], // the across-back line, on which 11 is applied
  ['2', '22'], // the chest line — squared from 2, half an inch below 1
  ['3', '32'], // the waist line, level, before it is lowered in front
  ['4', '29'], // the seat line
  ['5', '30'], // the bottom line
  ['12', '13'], // squared up and down from 11
  ['A', 'C'], // squared down from A, locating B and C
  ['23', '24'], // squared up from 23, carrying 40 below it
  ['22', '30'], // the centre line, 28-29-30-31
  ['35', '36'], // squared down 11½in from 35 to the pocket's centre
];

/**
 * Working lines: the shoulder guide, the scye's chord, the waist tape, the lowered front
 * waist, the crease line, the square's first arm and the side seams' shared line.
 *
 * Drawn as sweeps because they are guides in the book's own sense and none is an edge of
 * anything. The distinction matters here for the same reason it does on the lounge: **25
 * and 27 both lie on a guide**, 25 dropped ⅜in off the 24–13 line and 27 the midpoint of
 * the 26–25 chord. A point on a guide mistaken for a point on an edge is
 * `docs/mistakes.md` §3 — except that 27 is BOTH here, because this draft runs its scye
 * through the midpoint rather than bowing off it.
 */
const OVERCOAT_SWEEPS: readonly (readonly [OvercoatPointId, OvercoatPointId])[] = [
  ['24', '13'], // the forepart shoulder guide, on which 25 is stepped off and then dropped
  ['26', '25'], // the front scye's chord, with 27 midway ON the run
  ['6', '32'], // the waist tape: half the increased waist plus 3¾in, across both pieces
  ['WD', '28'], // the front waist line, lowered ½in from 2½in in front of B
  ['39', 'N'], // the crease line, from the break at the waist to the collar stand
  ['40', '24'], // the square's first arm; the gorge is shaped on the arm square to it
  ['18', 'B'], // the side seams' shared line, carrying SC and the balance mark
];

/**
 * The **vent**, marked on the back: p. 144, *"The vent marked on the draft is about 17½″ in
 * length; this is average for a coat of these dimensions."*
 *
 * The engraving draws it as an extension **1.45in wide** to the left of the centre back
 * seam, its top cut diagonally, meeting the seam 17.6in above the hem. Here it is drawn as
 * a **marking and not part of the cut back**: taking it into the ring would put cloth on the
 * far side of a mirror join and change what the centre back seam is. Whether it is cut or
 * inlaid on the cloth is on the module's open list.
 */
export const VENT_LENGTH = 17.5;
export const VENT_WIDTH = 1.45;

function vent(p: OvercoatPoints): readonly (readonly [Point, Point])[] {
  const foot = p['5'];
  const along = { x: p['6'].x - foot.x, y: p['6'].y - foot.y };
  const n = Math.hypot(along.x, along.y);
  const top = { x: foot.x + (along.x / n) * VENT_LENGTH, y: foot.y + (along.y / n) * VENT_LENGTH };
  const back = (q: Point): Point => ({ x: q.x - VENT_WIDTH, y: q.y });
  return [
    // The seam itself, up to where the vent begins — the length p. 144 states.
    [foot, top],
    // The extension: its diagonal top, its outer edge, and the hem it stands on.
    [top, back({ x: top.x, y: top.y + 1 })],
    [back({ x: top.x, y: top.y + 1 }), back(foot)],
    [back(foot), foot],
  ];
}

/**
 * The three darts, **marked on the piece rather than cut out of it** — see
 * `overcoatPieces.ts`. The two body darts are FISHES and the gorge dart is a WEDGE, and the
 * difference is what each is taken out of.
 *
 * The under-arm and front darts float: neither touches an edge, so each is widest in the
 * middle and closes at both ends, and is drawn as its lens — point, mouth corner, point,
 * mouth corner, the corners spread square to the dart's own axis.
 *
 * The gorge dart is taken out of the **gorge**, so it is full width where it meets that
 * edge and closes to nothing at its point: two legs and no lens. Drawn as a fish it took
 * nothing out of the edge it is named for, which is what the engraving at ×5 says it does.
 */
function darts(p: OvercoatPoints): FoldSpec<OvercoatPointId>[] {
  const out: FoldSpec<OvercoatPointId>[] = [];
  for (const dart of [underArmDart(p), frontDart(p)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['E']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  const gorge = gorgeDart(p);
  out.push({ kind: 'between', from: gorge.back, to: gorge.tip });
  out.push({ kind: 'between', from: gorge.front, to: gorge.tip });
  return out;
}

/**
 * The pocket, as this plate draws it: a **flap** hanging off a 7in mouth.
 *
 * The engraving draws it as a plain rectangle 7.40in across and 2.40in deep with square
 * corners; the depth is taken from it and the two corner figures are the tailor's rule —
 * the back end kicked out a quarter inch, the front corner squarer than a single-breasted
 * coat's because this is the double-breasted one. `overcoat.ts#POCKET_FLAP`.
 */
export function pocket(p: OvercoatPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), POCKET_FLAP);
}

export function draftOvercoatAnnotations(points: OvercoatPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: OVERCOAT_LABELLED,
    guides: OVERCOAT_GUIDES,
    sweeps: OVERCOAT_SWEEPS,
    folds: darts(points),
    markings: [...pocket(points), ...vent(points)],
    // The NOTCH, ticked into the gorge — a mark on that edge rather than a corner of it.
    // Toward 24, so the tick runs back along the edge the collar is sewn to.
    notches: [['41', '24']],
    notchLength: 0.25,
    // No buttons. The page says the coat is "usually made to button two, or
    // button-two-show-three" and the engraving draws none, so neither does this.
    buttons: [],
  });
}
