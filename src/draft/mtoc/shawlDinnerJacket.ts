/**
 * The Shawl-Collar Dinner Jacket — MTOC Vol. I, Diagram 22, Section B, pp. 116–117 — as a
 * table of points **derived from the S.B. dinner jacket's**, with the double-breasted
 * front of Section A.
 *
 * p. 117: *"Here is the shawl-collar style of front; details of its formation are set out
 * below."* Four sentences with a figure in them, two of them *"in the same way as in
 * Section A"*, and a NOTE: *"The button-one-show-two style depicted in Section A can be
 * adopted for the shawl model. It is the most generally favoured style of front for
 * double-breasted dinner jackets."* So this table is `DINNER_POINTS` with Section A's
 * front records (`dbDinnerJacket.ts#SECTION_A_*`) and Section B's own 40 and L, and the
 * Section A buttons are drawn. What differs from the D.B. dinner jacket:
 *
 * | | Section A | Section B |
 * | --- | --- | --- |
 * | 40 from 24 | ⅙ working + 1 | **⅓ working − ½** — 5½″, so the gorge starts an inch and a half lower |
 * | L from 40 | ⅓ working − 1 | **⅓ working + 1½** — 7½″: L lands ON X's vertical at this size |
 * | the gorge | shaped to L | *"Curve the gorge down from 24 to L, as shown"* |
 * | the lapel | peaked, a top edge L → LP | **no top edge**: the front edge is one round from L to 41, and the collar (Diagram 25, Sect. B) is sewn to the gorge |
 * | the lapel's width | — | *"at the chest line is 4″, and at the waist line 3¼″"* |
 *
 * ---------------------------------------------------------------------------
 * THE WIDTHS, AND WHAT THE PLATE DRAWS
 * ---------------------------------------------------------------------------
 * The page states the width of the shawl lapel at two levels, and the plate — framed off
 * its own construction lines, 74.98 × 78.36 px/in, worst station 0.12in — draws **4.57in
 * at the chest line and 1.97in at the waist line**, level from the crease. The chest
 * figure is an agreement of the usual kind; the waist figure is not. A width of 3¼ at the
 * waist line, with 41 where the page puts it (2½ below the waist and 3½ in front of the
 * centre), would stand the edge 2½in in front of X's vertical at the waist and bring it
 * back onto 41 at 45° over the next two and a half inches. The drawn edge is one round
 * from L to 41, fullest at the chest, and stands 1.1in in front of the vertical at the
 * waist. **This draft draws the plate's shape** (`shawlDinnerJacketSeams.ts`) and prints
 * both widths in the module's `drawn` table; the 3¼ is on the tailor's list.
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { down, right } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import { figureIn, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { SHAWL_DINNER_JACKET_FIGURES } from './shawlDinnerJacketSeams';
import { DINNER_EXAMPLE_MEASURES, DINNER_POINTS, type DinnerPointId } from './dinnerJacket';
import { SECTION_A_41, SECTION_A_N, SECTION_A_X, SECTION_A_Y, SECTION_A_Z } from './dbDinnerJacket';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

/** The D.B. dinner jacket's ids less the peak: a shawl lapel has no top edge and no point above L. */
export type ShawlPointId = Exclude<DinnerPointId, 'FR' | 'RD' | 'LP'> | 'X' | 'Y' | 'Z';

export type DraftCtx = GenericDraftCtx<ShawlPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<ShawlPointId, JacketMeasures, JacketDerived>;
export type ShawlPoints = GenericDraftPoints<ShawlPointId>;

/** *"In this case the width at the chest line is 4″, and at the waist line 3¼″."* Stated; see the header. */
export const STATED_WIDTH_AT_CHEST = 4;
export const STATED_WIDTH_AT_WAIST = 3.25;

/** Diagram 22B places the mouth about ⅞in along the gorge beyond the
 * crease, roughly 3in forward of 24 and 3½in down on the plate. */
export const SHAWL_DART_ALONG = 0.47;

export const SHAWL_POINTS: readonly PointDef[] = variantDefs<ShawlPointId, DinnerPointId, JacketMeasures, JacketDerived>(
  DINNER_POINTS,
  {
    drop: ['FR', 'RD', 'LP'],
    insertAfter: {
      '30': [SECTION_A_X],
      '35': [SECTION_A_Y, SECTION_A_Z],
    },
    replace: [
      {
        id: '40',
        part: 'forepart',
        book: '40 from 24 is ⅓ working scale less ½".',
        reading:
          'Down 23\'s vertical from 24 — 5½in on the book\'s figures, a third of the working scale where every other lounge front here takes a sixth: an inch and a half lower than Section A\'s 40, two lower than the S.B. dinner jacket\'s. The fraction is a ⅓ at 7× in the 338-page scan, and the plate agrees: drawn 5.43in below 24, where ⅙ working − ½ would be 2½. It carries L, level.',
        resolve: (c) => down(c.p('24'), c.d.workingScale / 3 - 0.5),
      },
      {
        id: 'L',
        part: 'forepart',
        book: 'L from 40 is ⅓ working scale plus 1½". Curve the gorge down from 24 to L, as shown.',
        reading:
          'The **end of the gorge**, where the collar seam meets the front edge — 7½in in front of 40, level with it. **Working** scale. On the book\'s 36in chest that is 24¼in from the back line, which is X\'s vertical exactly: L stands plumb above 41, 13¾in up. Drawn 7.81in in front of 40 (0.28 in front of the X vertical). There is no lapel point above it: the front edge leaves L in one round down to 41, and the gorge from 24 arrives at L as the other side of that corner.',
        resolve: (c) => right(c.p('40'), c.d.workingScale / 3 + 1.5),
      },
      SECTION_A_41,
      SECTION_A_N,
      {
        id: 'LB',
        part: 'forepart',
        book: 'The width of the shawl lapel should be such as will give it, when turned back, a bold appearance—but not too heavy. In this case the width at the chest line is 4", and at the waist line 3¼".',
        reading:
          '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY**, the fullest point of the round from L to 41 — on the L→41 chord at the shared station (`lapel.ts#LAPEL_EDGE_FIGURES`), standing `lapelEdgeRound` off it (read off Section B at 1.40in, fullest at 0.58 of the way down). The page\'s two widths are what the round is FOR; what the draft makes of them is printed in the module\'s drawn table, and the header says why the waist one cannot be drawn as printed.',
        resolve: (c) =>
          lapelEdgeBelly(c.p('L'), c.p('41'), c.p('30'), figureIn(SHAWL_DINNER_JACKET_FIGURES, 'lapelEdgeRound', c.t), c.t),
      },
    ],
  },
  'SHAWL_POINTS',
);

export interface DraftedShawl {
  readonly points: ShawlPoints;
  readonly d: JacketDerived;
}

export function draftShawl(m: JacketMeasures = DINNER_EXAMPLE_MEASURES, t?: SeamTuning): DraftedShawl {
  const d = deriveJacket(m);
  return { points: resolvePoints(SHAWL_POINTS, m, d, 'draftShawl', t), d };
}

/**
 * The lapel's width the way the page states it — a tape held **level** from the crease
 * line to the front edge, at the chest line and at the waist line — measured on the
 * drafted edge, for the module's drawn table.
 */
export function shawlWidths(p: ShawlPoints, edge: readonly Point[]): { atChest: number; atWaist: number } {
  const creaseAt = (y: number): number => p['N'].x + ((p['41'].x - p['N'].x) * (y - p['N'].y)) / (p['41'].y - p['N'].y);
  const edgeAt = (y: number): number => {
    let best = -Infinity;
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1]!;
      const b = edge[i]!;
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) best = Math.max(best, a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));
    }
    return best;
  };
  return { atChest: edgeAt(p['1'].y) - creaseAt(p['1'].y), atWaist: edgeAt(p['2'].y) - creaseAt(p['2'].y) };
}
