/** The zakó's two-piece sleeve behind the `DraftModule` interface: its pieces, marks and joins. */

import { edgeLength, runPointAtLength } from '../../geom/arclen';
import type { Point } from '../../geom/types';
import { reverseRun } from '../../geom/path';
import { dist } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { cutLine, sewingLinesOf } from '../allowances';
import { buildAnnotations, grainlinesToWorld } from '../annotations';
import { at } from '../bookGeometry';
import { describePoints } from '../engine';
import type { SeamTuning } from '../figures';
import { joinSides, type Joins } from '../joins';
import type { DraftModule } from '../registry';
import { MAGYAROS_FIELDS } from './magyarosZakoModule';
import { joinDefs, sewnCorner, type MagyarosJoin } from './magyarosZakoPieces';
import { MAGYAROS_EXAMPLE_MEASURES, validateMagyaros, type MagyarosMeasures } from './measures';
import { SLEEVE_FIGURES, SLEEVE_POINTS, SLEEVE_SEAM, coatArmhole, draftZakoSleeve, tableArmhole, type SleevePointId } from './zakoSleeve';

const A = SLEEVE_SEAM;

export function sleeveJoinSet(m: MagyarosMeasures): Record<'forearmSeam' | 'hindarmSeam', MagyarosJoin> {
  const { points: p, edges } = draftZakoSleeve(m);
  const e = (n: string) => edges[n]!;
  const middle = at(p.k3.x, p.e.y);
  const top = e('top sleeve cap'), low = e('under sleeve cap');
  const fore = joinSides({ onto: e('top sleeve forearm'), moving: e('under sleeve forearm') });
  const hind = joinSides({ onto: e('top sleeve hindarm'), moving: e('under sleeve hindarm') });
  const both = { onto: 'topsleeve', moving: 'undersleeve', crossingEdge: 'the sleeve head crosses here', toward: middle, lap: { by: 2 * A, ontoAllowance: A } };
  return {
    forearmSeam: { ...both, sides: { onto: sewnCorner(fore.onto, middle, top, A), moving: sewnCorner(fore.moving, middle, low, A) },
      crossing: { arriving: reverseRun(top), leaving: low } },
    hindarmSeam: { ...both, sides: { onto: sewnCorner(hind.onto, middle, reverseRun(top), A), moving: sewnCorner(hind.moving, middle, reverseRun(low), A) },
      crossing: { arriving: top, leaving: reverseRun(low) } },
  };
}

/**
 * For the Viewer. **The hindarm is withheld**: the head falls at some 50° there, so the two
 * halves slide further along the seam than they lap across it, and `allowances.test.ts`
 * reads that as sliding apart. The Drape page sews it.
 */
function sleeveJoins(m: MagyarosMeasures): Joins {
  const { forearmSeam } = sleeveJoinSet(m);
  return joinDefs({ forearmSeam });
}

function marks(m: MagyarosMeasures, t?: SeamTuning) {
  const { points: p, edges } = draftZakoSleeve(m, t);
  // "A jelzéseket leghelyesebben a felső és alsó egynegyed távolságoknál jelöljük ki."
  const ticks = ['top sleeve forearm', 'under sleeve forearm'].flatMap((n) => [0.25, 0.75].map((f): [Point, Point] => {
    const e = edges[n]!, q = runPointAtLength(e.start, e.segments, f * edgeLength(e));
    return [q, { x: q.x + 1, y: q.y }];
  }));
  return buildAnnotations(p, {
    labelled: Object.keys(p) as SleevePointId[],
    guides: [['A', 'L1'], ['A', 'k7'], ['k1', 'k2'], ['k3', 'k8'], ['k4', 'k7'], ['k', 'k2'], ['k2', 'L'], ['k6', 'u3'], ['u', 'u1'], ['u1', 'u3'], ['L', 'L1'], ['E', 'E1'], ['k', 'e'], ['e', 'L2'], ['L2', 'L3'], ['L3', 'E1'], ['L3', 'e1'], ['e1', 'u2']],
    markings: ticks,
  });
}

const span = (a: SleevePointId, b: SleevePointId) => (m: MagyarosMeasures): number => {
  const { points: p } = draftZakoSleeve(m);
  return dist(p[a], p[b]);
};

export const ZAKO_SLEEVE_MODULE: DraftModule<MagyarosMeasures> = {
  key: 'szaboszaklap-zako-sleeve',
  name: 'Modern Two-Piece Jacket Sleeve (zakóujja)',
  units: 'cm',
  source: {
    book: 'szaboszaklap',
    bookTitle: 'Szabószaklap, 1941',
    at: '1 July 1941, pp. 8–10, after Der Schneidermeister, Hannover',
    plate: 'docs/sources/szaboszaklap/zakoujja/abra-3.png',
  },
  note: 'The magyaros zakó’s sleeve: drafted off that coat’s armhole, or the page’s table where the coat’s is smaller. 1¼ cm to two seams, in the pattern',
  fields: MAGYAROS_FIELDS,
  chartSuggestions: false,
  exampleMeasures: MAGYAROS_EXAMPLE_MEASURES,
  validate: validateMagyaros,
  figures: SLEEVE_FIGURES,
  drawn: [
    { label: 'the coat’s armhole, against the page’s table', drafted: (m) => coatArmhole(m), plate: () => tableArmhole(MAGYAROS_EXAMPLE_MEASURES) },
    { label: 'a–u, the height of the head (table 15.2)', drafted: span('a', 'u'), plate: 15.2 },
    { label: 'k–k2, the width (table 23.5)', drafted: span('k', 'k2'), plate: 23.5 },
    { label: 'L2–L3', drafted: span('L2', 'L3'), plate: 14.5 },
  ],
  open: [
    'WHICH ARMHOLE. The coat’s own armhole is 46.2 cm; the page’s table gives 47 for a 48 half-chest and says to take the table’s where the measured one is smaller, since a sleeve is more easily made smaller later. So this pattern is on 47 and would carry about 1 cm more fullness into the coat than the page means. The Drape page cuts it on the coat’s own 46.2. Which do you cut?',
    'THE FULLNESS. "a betartásra szánt mennyiség a karlyukkerület egytizede és még 1—2 cm", about 6 cm on 47: more than most sleeves here. The page says to take it down to taste.',
    'k5 is half of k1–k3 as every figure draws it; the text says half of k4–k3, which would put k9 behind the top of the head. Taken as a misprint.',
    'THE HEAD’S BOWS are the page’s ½, 1 and ¼ off its guide lines. Taken exactly they leave the head flatter between k8 and k7 than either side of it.',
    'THE HEM is "kevés mélyítéssel", with a little hollow, and has no figure: the slider "Hem hollowed off L2–L3" is a guess. There is no cuff vent on the page.',
  ],
  draft: (m, t) => {
    const { rings } = draftZakoSleeve(m, t);
    return { pieces: Object.entries(rings).map(([label, r]) => makePiece(cutLine(r), { label })), annotations: marks(m, t), sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => marks(m),
  points: (m) => describePoints(SLEEVE_POINTS, draftZakoSleeve(m).points),
  joins: sleeveJoins,
  grainlines: (m) => {
    const { points: p } = draftZakoSleeve(m);
    const x = p.k3.x;
    return grainlinesToWorld({ topsleeve: [at(x, p.L2.y + 2), at(x, p.k3.y - 2)], undersleeve: [at(x, p.L2.y + 2), at(x, p.u.y - 2)] });
  },
};
