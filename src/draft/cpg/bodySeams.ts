import type { Path, Point } from '../../geom/types';
import { lengthTo, splitCubicAtLength } from '../../geom/arclen';
import type { AllowedRing } from '../allowances';
import { englishSeams } from '../englishSeams';
import { flipRing } from '../pieces';

type Rings = Record<string, AllowedRing>;

/**
 * The seams of Diagrams 13, 16–31 and 60, in drawing order. The text of 60 states "⅜ in.
 * seams allowed", which takes in the turnings on the front and the centre back.
 */
export function jacketRings(n: number, paths: Record<string, Path>, waistCut?: Point): Rings {
  const side = n === 24 ? 'side:2 vent:3' : 'side:3';
  const drape = n === 60;
  const edges: Record<string, string> = n >= 28 && n <= 31 ? {
    back: 'neck shoulder scye side:4 hem vent:2 back*',
    sidebody: 'side:3 waist side:2 step scye step:2',
    forepart: 'shoulder scye:2 step side:2 waist front* gorge',
    skirt: 'waist front side:2',
  } : n === 26 ? {
    back: 'neck shoulder scye:2 side hem back',
    forepart: 'shoulder scye* side hem front:3 gorge',
    // The collar from O to 1 is the neck size plus ½″. No seam is stated.
    collar: 'finished*',
    // The wrist is gathered into the cuff. Band and cuff fold double along their depth.
    topsleeve: 'scye* hindarm:2 seam forearm:2',
    undersleeve: 'scye* hindarm:2 seam forearm:2',
    waistband: 'seam front seam fold',
    cuff: 'seam:4',
  } : {
    back: `neck shoulder scye:2 step ${side} hem ${drape ? 'seam' : 'back'}*`,
    // The fair scye subdivides with the measures. The step is the first flat after it.
    forepart: `shoulder scye:${paths.forepart!.segments.findIndex((s, i) => i > 1 && s.kind === 'line') - 1} step ${side} hem ${drape ? 'seam' : 'front'}* gorge`,
  };
  const rings: Rings = Object.fromEntries(Object.entries(edges).map(([piece, names]) =>
    [piece, flipRing(englishSeams(paths[piece]!, names, drape ? 0.375 : undefined))]));
  // On 28 and 29 the skirt ends at the first cut. The front runs free beyond it.
  if ((n === 28 || n === 29) && waistCut) {
    const forepart = paths.forepart!, edge = forepart.segments[6]!, start = forepart.segments[5]!.to;
    if (edge.kind !== 'cubic') throw Error('Expected a curved waist');
    const cuts = splitCubicAtLength({ p0: start, c1: edge.c1, c2: edge.c2, p3: edge.to },
      lengthTo({ start, segments: [edge] }, waistCut));
    const ring = flipRing(rings.forepart!);
    rings.forepart = flipRing({ ...ring, stretches: [
      ...ring.stretches.slice(0, 6),
      ...cuts.map(({ c1, c2, p3 }, i) => ({ by: i ? 0 : ring.stretches[6]!.by, segments: [{ kind: 'cubic' as const, c1, c2, to: p3 }] })),
      ...ring.stretches.slice(7),
    ] });
  }
  return rings;
}

const narrowBack = 'side step scye step side:2 waist side:2';
const stand = 'finished:4';
/** The uniforms and hunt coats, Diagrams 45–56, in the order each piece is drawn on screen. */
const UNIFORM: Record<number, Record<string, string>> = {
  45: {
    back: 'neck shoulder scye side:4 hem:2 vent back*', sidebody: narrowBack,
    // The separate lapel joins the front from 56 through 14 to 59.
    forepart: 'scye* shoulder neck gorge seam:2 waist side:2 step',
    lapel: 'front:4 seam:2', skirt: 'waist front hem front side:2',
  },
  46: {
    back: 'neck shoulder scye side:3 step side hem vent back*', sidebody: narrowBack,
    forepart: 'scye* shoulder neck gorge front:4 waist side:2 step', skirt: 'waist front:2 hem side:2',
  },
  47: {
    back: 'neck shoulder scye side:3 fold side hem vent back*', sidebody: narrowBack,
    forepart: 'scye* shoulder neck:2 front:3 waist side:2 step', skirt: 'waist front:2 hem:2 side:2 fold:3', collar: stand,
  },
  48: {
    back: 'neck shoulder scye side:3 hem back', sidebody: 'side step:2 scye step side:2 hem side:2',
    forepart: 'scye* shoulder neck gorge front:3 hem side:2 step',
  },
  49: {
    back: 'neck shoulder scye side:4 hem back*', sidebody: 'side scye step side:3 hem side:3',
    forepart: 'scye* shoulder neck front:3 hem side:3 step', collar: stand,
  },
  50: {
    back: 'neck shoulder scye:2 step side:2 vent:3 hem back*',
    forepart: 'scye* shoulder neck gorge front:3 hem vent:3 side:2 step',
  },
  51: {
    back: 'neck shoulder scye step side:3 hem fold* back',
    forepart: 'scye* shoulder neck gorge front:4 hem side:3 step', 'half-belt': 'finished*',
  },
  52: {
    back: 'neck shoulder scye side:4 hem fold*', sidebody: 'side scye step side:2 vent:2 hem side:2',
    forepart: 'scye* shoulder neck front:3 hem vent:2 side:2 step', collar: stand,
  },
  53: {
    back: 'neck shoulder scye step side:3 hem fold* back', forepart: 'scye* shoulder neck front:3 hem side:3 step',
    epaulette: 'finished*', 'turnback cuff': 'finished*', 'half-belt': 'finished*',
  },
  54: {
    back: 'neck shoulder scye:2 step side:3 hem:2 vent:2 back*',
    forepart: 'scye* shoulder neck gorge front:4 hem:2 side:3 step', 'belt loop': 'finished*', 'belt runner': 'finished*',
  },
  56: {
    back: 'neck shoulder scye side:5 hem fold* back', forepart: 'scye* shoulder neck front:4 hem side:5',
    'half-belt': 'finished*',
  },
};

export function uniformRings(n: number, pieces: readonly { readonly label?: string; readonly path: Path }[]): Rings {
  return Object.fromEntries(pieces.map(({ label, path }) => {
    const edges = UNIFORM[n]?.[label!];
    if (!edges) throw Error(`Diagram ${n} does not name the edges of its ${label}`);
    return [label!, englishSeams(path, edges)];
  }));
}
