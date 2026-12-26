/** The stand-collar magyaros zakó behind the `DraftModule` interface. Pure composition. */

import { edgeLength } from '../../geom/arclen';
import { dist } from '../../geom/vec';
import { sewingLinesOf } from '../allowances';
import { grainlinesToWorld } from '../annotations';
import { halfway } from '../bookGeometry';
import { describePoints } from '../engine';
import type { DraftModule } from '../registry';
import { MAGYAROS_FIGURES, MAGYAROS_POINTS, draftMagyarosPoints, type MagyarosPointId } from './magyarosZako';
import { draftMagyarosPieces, finishedWaist, magyarosJoins } from './magyarosZakoPieces';
import { MAGYAROS_EXAMPLE_MEASURES, validateMagyaros, type MagyarosMeasures } from './measures';

const span = (a: MagyarosPointId, b: MagyarosPointId) => (m: MagyarosMeasures): number => {
  const p = draftMagyarosPoints(m);
  return dist(p[a], p[b]);
};
const length = (name: string) => (m: MagyarosMeasures): number => edgeLength(draftMagyarosPieces(m).edges[name]!);

export const MAGYAROS_FIELDS: DraftModule<MagyarosMeasures>['fields'] = [
  { key: 'chest', label: 'Chest (mellbőség)', hint: 'cm. 96' },
  { key: 'belly', label: 'Belly (hasbőség)', hint: 'cm. 86. The page’s only measure at the waist' },
  { key: 'waistLength', label: 'Waist length (derékhosszúság)', hint: 'Nape to waist' },
  { key: 'fullLength', label: 'Full length (egészhosszúság)', hint: 'Nape to hem' },
  { key: 'backHeight', label: 'Back height (hátmagasság)', hint: 'Nape to the level of the armpit' },
  { key: 'scyeDepth', label: 'Depth of scye (hónaljmélység)', hint: 'From the top line down to the chest line' },
  { key: 'acrossBack', label: 'Across back (hátszélesség)', hint: 'Half, with its seam' },
  { key: 'neck', label: 'Neck (nyakbőség)', hint: 'Both necks are sixths of it' },
  { key: 'sleeveLength', label: 'Sleeve length (ujjahosszúság)', hint: 'From the centre back, across the back. The sleeve’s only' },
  { key: 'hand', label: 'Hand (kézfej)', hint: 'Girth at the cuff. The sleeve’s only' },
];

export const MAGYAROS_ZAKO_MODULE: DraftModule<MagyarosMeasures> = {
  key: 'szaboszaklap-magyaros-zako',
  name: 'Stand-Collar Hungarian Jacket (magyaros zakó)',
  units: 'cm',
  source: {
    book: 'szaboszaklap',
    bookTitle: 'Szabószaklap, 1941',
    at: '1 January 1941, pp. 2–3, Hegedűs Lajos',
    plate: 'docs/sources/szaboszaklap/magyaros-zako/diagram.png',
  },
  note: 'A frogged jacket closing to the neck: the back on the fold, a blade seam from the scye, a side piece, a waist seam that stops at the front dart, and a vent at each blade seam. Net: no seams in the pattern',
  fields: MAGYAROS_FIELDS,
  chartSuggestions: false,
  exampleMeasures: MAGYAROS_EXAMPLE_MEASURES,
  validate: validateMagyaros,
  figures: MAGYAROS_FIGURES,
  drawn: [
    { label: 'Ob–Rb', drafted: span('Ob', 'Rb'), plate: 30.0 },
    { label: 'R–A (½ chest ÷ 4 + 4; the text prints + 7)', drafted: span('R', 'A'), plate: 16.0 },
    { label: 'back shoulder', drafted: length('back shoulder'), plate: 15.07 },
    { label: 'forepart shoulder', drafted: length('forepart shoulder'), plate: 14.59 },
    { label: 'R–r1', drafted: span('R', 'r1'), plate: 9.7 },
    { label: 'r1–r3', drafted: span('r1', 'r3'), plate: 14.29 },
    { label: 't–t1', drafted: span('t', 't1'), plate: 7.1 },
    { label: 'the front dart, i to its rear leg', drafted: span('i', 'ib'), plate: 0.51 },
    { label: 'L1–L2', drafted: span('L1', 'L2'), plate: 7.95 },
    { label: 'L4–L5', drafted: span('L4', 'L5'), plate: 3.66 },
    { label: 'waist, finished', drafted: (m) => finishedWaist(m), plate: () => finishedWaist(MAGYAROS_EXAMPLE_MEASURES) },
  ],
  open: [
    'THE SHOULDER HEIGHT, R–A. The text prints "a félmellbőség egynegyedét plusz 7 cm-t", 19 cm. The plate draws 16, + 4, in a frame whose other spans are true, and three jackets on the same system in the volume print + 4 to + 4½ with the same 3 cm above. Drafted at + 4, on the slider "Shoulder height R–A, over ¼ half-chest". Is 7 a misprint, or is it meant for a heavily padded shoulder?',
    'THE FRONT DART. The 6 cm over at the waist less 2 at the blade and 2 at the side leaves 2, which is drafted. The plate draws the dart 0.5 wide and does not say where the other 1.5 went. Is 2 cm right on this front?',
    'THE DASHED DART under the arm is for a bigger surplus or a closer waist, and is marked, not cut. The page gives it no figures; it is drawn 1.1 cm wide, as on the plate.',
    'T2 stands 2 cm over the waist line by the text and 1 cm on the plate. At 2 the skirt swings further over the back at the hem. Which do you cut?',
    'THE NECK. The neck drafted from m round to m is about 41 cm, and the neck measure is 45; the plate draws the same. Is the 45 taken low, over the collar?',
    'THE STAND COLLAR is not drafted by the page: "A gallér magassága ízlés szerint." It says only that it opens 2 cm behind m. The shape is the MTOC Vol. II stand (3/4 in of spring at the front), cut to this neck, at the Stand collar height slider. Is it the right stand for this coat?',
    'THE VENTS. The draft swings the skirt 5.2 cm behind the back at the hem and does not say which lies on top. The Drape page lays the back over the skirt. Is that how you would make it?',
    'THE CENTRE BACK has no seam and is drawn bent at t, 1 cm in at the waist. It is drafted as drawn. The Drape page straightens the fold and keeps each level as wide as drafted, so the blade edge moves in by up to 1 cm. Do you straighten it so, or press the 1 cm out?',
    'THE UNDERLAP. The text widens the under front by 4, 6 or 8 cm to taste ("Szélesítsük az alámenet elejét"). Both fronts are drafted alike, at the 1½ of the overlap. Do you want it cut on?',
    'THE WAIST. SEAMS INSIDE THE WAIST’S 7 CM: "még 7 cm varrásokra és kényelemre" does not say how much is seams, and the pattern is net. Drafted at 3, as the July number splits the same 7, for a sewn waist of 94 cm on a belly of 86; at 0 it is 100. The page’s own way to a closer waist is the dashed dart, which is marked and not cut.',
    'THE IRONWORK is done on the Drape page only, and by guessed amounts, as the page says no more than "kissé": the front edge 1% and the front scye 1½% worked in; the front shoulder 1½%, the rear of the front dart 2% and the side piece’s long edges at the waist 2% stretched.',
    'THE FROGS are off the cover: seven, evenly spaced, the first at the collar’s foot (2 cm below m, by eye) and the last below the waist (5 cm, by eye). The Drape page lays the cords, shorter towards the waist, each with a trefoil at its end, by eye, and fastens them with corded knots. It also lays a doubled cord over each back seam, from the knot at the vent to a trefoil below the armhole, at the tailor’s request: the magazine’s back view draws none. The text leaves the braiding to the customer. THE POCKET MOUTH, 15 cm on a slant from the front dart, is on the plate and not in the text.',
  ],
  draft: (m, t) => {
    const { pieces, annotations, rings } = draftMagyarosPieces(m, t);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMagyarosPieces(m).annotations,
  points: (m) => describePoints(MAGYAROS_POINTS, draftMagyarosPoints(m)),
  joins: magyarosJoins,
  grainlines: (m) => {
    const p = draftMagyarosPoints(m);
    return grainlinesToWorld({ back: [p.L, p.Hb], sidebody: [{ x: p.r1.x - 5, y: p.t2.y + 2 }, { x: p.r1.x - 5, y: p.r1.y - 2 }], forepart: [{ x: halfway(p.i, p.U).x, y: p.L4.y }, { x: halfway(p.i, p.U).x, y: p.M.y }] });
  },
};
