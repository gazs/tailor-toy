/** MTOC I, Diagram 28, pp. 137–139. "The Scales are exactly as before." */
import type { Path, Point } from '../../geom/types';
import { edgeLength, runPointAtLength } from '../../geom/arclen';
import { offsetRun } from '../../geom/offset';
import { add, lerp, scale, sub } from '../../geom/vec';
import { buildAnnotations, type FoldSpec } from '../annotations';
import { along, at, down, left, onLineAtY, right, up } from '../bookGeometry';
import { resolvePoints, type PointDef } from '../engine';
import { type SeamFigure, type SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { dartMouth } from '../pieces';
import { MORNING_POINTS, MORNING_LAPEL_FIGURES, type MorningPointId, type MorningPoints } from './morningCoat';
import { MORNING_GUIDES, MORNING_LABELLED, MORNING_SWEEPS } from './morningCoatAnnotations';
import { bodyCoatPieces } from './morningCoatPieces';
import { MORNING_COAT_FIGURES } from './morningCoatSeams';

export const EVENING_DRESS_COAT_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5, fullLength: 42, xBack: 7.75, toElbow: 20.5, toCuff: 32,
  chest: 36, waist: 32, seat: 38.5,
};

type Id = MorningPointId | 'P' | 'J';
type Def = PointDef<Id, JacketMeasures, JacketDerived>;
type Points = Record<Id, Point>;

// The shared point recipes read tuning by key. Supply the evening defaults to
// those recipes as well as to the sliders, without changing Diagram 27.
const style: Record<string, [number, string]> = {
  skirtCornerBearing: [51, 'The line from 39 to 40 rises 243 pixels in 198 across on p. 138.'],
  peakUp: [11.8, 'Estimated along C–42 from the height of the peak on Diagram 28.'],
  lapelWidth: [4.05, 'Estimate at the peak to give about 4¼ inches just below D.'],
  lapelEdgeRound: [1.37, 'Estimated round to put the widest part just below D at the printed 4¼ inches.'],
  lapelBellyAt: [0.35, 'Estimated from the upper third of the drawn edge.'],
  chestDartDepth: [1.85, 'Estimate to keep the point of the chest dart clear of the lapel roll.'],
  gorgeEndRun: [2.55, 'Estimated from the first leg of the open V on p. 138.'],
  gorgeEndDrop: [3.3, 'Estimated drop from 23 to the open V on p. 138.'],
};
export const EVENING_FIGURES: SeamFigure[] = [
  ...MORNING_COAT_FIGURES, ...MORNING_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES,
].filter(f => !['waistSeamDip', 'dOffTheSquare'].includes(f.key)).map(f => {
  if (f.key === 'gorgeHollow') return { ...f, max: 0.85 };
  const max = f.key === 'lapelEdgeRound' ? 1.5 : f.max;
  const estimate = style[f.key];
  return estimate ? { ...f, max, value: estimate[0], why: estimate[1], basis: 'guessed' } : f;
});
const defaults = Object.fromEntries(EVENING_FIGURES.map(f => [f.key, f.value]));

const front = '37 from P is ¾"; draw the bottom of forepart in a straight line from 37 to the point below 29 on the fashion waist line, but with a very slight curve from about 2½" before it.';
const skirt = '38 from 37 is 6", and the point is dropped ¼" below the bottom of forepart.';
const width = 'Width of lapel is again a matter of taste; the present example is about 4¼" at its widest part just below D.';
const changes: Def[] = [
  { id: 'FG', part: 'forepart', book: front, reading: 'Square 29 down to the fashion waist at 3.',
    resolve: c => at(c.p('29').x, c.p('3').y) },
  { id: '33', part: 'skirt', book: 'Square down from 32 to 33—8", for the seat position.',
    reading: 'Eight inches vertically below 32.', resolve: c => down(c.p('32'), 8) },
  { id: '34', part: 'skirt', book: '34 from 33 and 35 from 34 are each ½".',
    reading: 'Half the morning coat spring, towards centre back.', resolve: c => left(c.p('33'), 0.5) },
  { id: '35', part: 'skirt', book: 'Shape the back of skirt, 32–35–36.',
    reading: 'A further half inch back. Shape through 35, keeping 34 for the guide.', resolve: c => left(c.p('34'), 0.5) },
  { id: '36', part: 'skirt', book: 'Draw a line from 32 through 34 to establish 36, ½" below the level of 6.',
    reading: 'Produce the guide half an inch below the hem.', resolve: c => onLineAtY(c.p('32'), c.p('34'), c.p('6').y - 0.5) },
  { id: 'P', part: 'forepart', book: 'P from 27, on the centre line, is 2½".',
    reading: 'Continue down the centre line.', resolve: c => down(c.p('27'), 2.5) },
  { id: '37', part: 'forepart', book: front, reading: 'Three quarters behind P, leaving the fronts open.',
    resolve: c => left(c.p('P'), 0.75) },
  { id: 'J', part: 'forepart', book: skirt, reading: 'Our mark for the end of the waist seam, six inches along the sloping bottom from 37.',
    resolve: c => along(c.p('37'), c.p('FG'), 6) },
  { id: '38', part: 'skirt', book: skirt, reading: 'Drop a quarter vertically from J.', resolve: c => down(c.p('J'), 0.25) },
  { id: '39', part: 'skirt', book: '39 from 36 is 6"; draw a straight line from 38 to 39, as a guide for shaping the run of skirt.',
    reading: 'Level with 36, towards the front.', resolve: c => right(c.p('36'), 6) },
  { id: '40', part: 'skirt', book: '40 from 39, on a slanting line, is 4".',
    reading: 'Four inches back and up, bearing estimated from Diagram 28.', resolve: c => {
      const a = (c.t?.skirtCornerBearing ?? defaults.skirtCornerBearing!) * Math.PI / 180;
      return up(left(c.p('39'), 4 * Math.cos(a)), 4 * Math.sin(a));
    } },
  { id: 'D', part: 'forepart', book: 'D from H is 5½".',
    reading: 'Square to H–23, carrying the longer arm forward and down.', resolve: c => {
      const v = sub(c.p('23'), c.p('H'));
      return along(c.p('H'), add(c.p('H'), at(v.y, -v.x)), 5.5);
    } },
  { id: 'CD', part: 'forepart', book: width,
    reading: 'Estimated chest dart point under the mouth. The morning coat lean would carry the point through C–42.',
    resolve: c => down(lerp(c.p('GE'), c.p('LC'), 0.5), c.t?.chestDartDepth ?? defaults.chestDartDepth!) },
  { id: '42', part: 'forepart', book: '42 from 37 is 4¾" and is ¾" in front of the centre line.',
    reading: 'Measure along the straight front edge, with 1½ inches between its ends horizontally.',
    resolve: c => up(right(c.p('37'), 1.5), Math.sqrt(4.75 ** 2 - 1.5 ** 2)) },
  { id: 'R', part: 'forepart', book: 'Again, the dart at R is sewn in the marks.',
    reading: 'Keep the morning coat position under the scye, using the two-dart arrangement of ¼ inch at R and ¼ inch at S.',
    resolve: MORNING_POINTS.find(d => d.id === 'R')!.resolve },
  { id: 'S', part: 'forepart', book: 'Of these, the latter should run in line with the front of the skirt, as indicated here.',
    reading: 'Produce the straight top of the skirt front to the natural waist.',
    resolve: c => onLineAtY(c.p('39'), c.p('38'), c.p('2').y) },
  { id: 'SP', part: 'forepart', book: 'It can be located and shaped in the manner already described (see dot-dash lines).',
    reading: 'Continue the guide from S to the height of the morning coat cut line.',
    resolve: c => onLineAtY(c.p('39'), c.p('38'), c.p('1').y - 0.73) },
];

// Insert P and J at the steps which use them. Keep the shared resolvers in
// book order so the derived lapel and skirt always use the new points.
export const EVENING_POINTS: Def[] = MORNING_POINTS.flatMap<Def>(base => {
  const id = base.id;
  const replacement = changes.find(d => d.id === id);
  const def = replacement ?? (['GE', 'LC', 'CD', 'LP', 'LB'].includes(id)
    ? { ...base, book: width, reading: 'Use the peaked lapel construction of Diagram 27 with Diagram 28’s style figures.' }
    : base);
  const before = id === '37' ? 'P' : id === '38' ? 'J' : undefined;
  return before ? [changes.find(d => d.id === before)!, def] : [def];
});

export function draftEveningDressCoat(m = EVENING_DRESS_COAT_EXAMPLE_MEASURES, t?: SeamTuning) {
  const d = deriveJacket(m);
  const tuning = t ? { ...defaults, ...t } : defaults;
  return { points: resolvePoints(EVENING_POINTS, m, d, 'draftEveningDressCoat', tuning), d, tuning };
}

// p. 139. After the straight 3½ inches, use a quadratic tangent to the
// guide. Perpendicular distance to that guide grows as t², so passing
// through 40 fixes t and hence the one control point. Split there to
// keep 40 an explicit seam landmark.
function skirtFront(p: Points): Path {
  const a = along(p['38'], p['39'], 3.5), b = p['40'], c = p['36'];
  const v = sub(p['39'], a);
  const offset = (q: Point) => v.x * (q.y - a.y) - v.y * (q.x - a.x);
  const t = Math.sqrt(offset(b) / offset(c));
  const control = scale(sub(sub(b, scale(a, (1 - t) ** 2)), scale(c, t * t)), 1 / (2 * t * (1 - t)));
  const arc = (from: Point, via: Point, to: Point) => ({
    kind: 'cubic' as const, c1: lerp(from, via, 2 / 3), c2: lerp(to, via, 2 / 3), to,
  });
  return { start: p['38'], segments: [
    { kind: 'line', to: a }, arc(a, lerp(a, control, t), b), arc(b, lerp(control, c, t), c),
  ] };
}

const CURVE_LENGTH = 2.5;
function frontBottom(p: Points): Path {
  const a = p.FG, b = along(a, p['37'], CURVE_LENGTH);
  return { start: a, segments: [
    { kind: 'cubic', c1: right(a, CURVE_LENGTH / 3), c2: lerp(a, b, 2 / 3), to: b },
    { kind: 'line', to: p.J },
  ] };
}

// The two quarter-inch darts of pp. 135 and 139. Stop just inside the
// sewing line so each fish ends in cloth. S follows the 38–39 guide.
export function eveningBodyDarts(p: MorningPoints) {
  const height = 3.5; // Estimate from the morning R dart.
  const endY = (x: number) => lerp(p.FG, p['37'], (x - p.FG.x) / (p['37'].x - p.FG.x)).y;
  const aboveCut = JACKET_SEAM_ALLOWANCE + 0.125;
  return [
    { belly: p.R, width: 0.25, tipUp: up(p.R, height), tipDown: at(p.R.x, endY(p.R.x) + aboveCut) },
    { belly: p.S, width: 0.25, tipUp: onLineAtY(p.S, p.SP, p.S.y + height),
      tipDown: onLineAtY(p.S, p.SP, endY(p['38'].x) + aboveCut) },
  ];
}

function skirtWaist(p: Points): Path {
  // "Curve the top of skirt from 38 to 32, as shown." Estimate the rise
  // over the hip in Diagram 28 before the waist drops to the front.
  const span = (p['38'].x - p['32'].x) / 3;
  return { start: p['32'], segments: [{
    kind: 'cubic', c1: up(right(p['32'], span), 0.65), c2: up(add(p['38'], sub(along(p.J, p.FG, span), p.J)), 0.5), to: p['38'],
  }] };
}

// pp. 135–136 and 139. Match the dart mouth to the sidebody seam.
// The book gives the intake only. Estimate a three-inch run towards
// the seat, square to the waist so both legs sew to the same length.
export function eveningSkirtDart(p: MorningPoints, waist: Path) {
  const net = offsetRun(waist.start, waist.segments, JACKET_SEAM_ALLOWANCE, 'right');
  // The sewn sidebody finishes behind SG by one seam. Share the
  // remaining ease between the two runs instead of gathering it at SG.
  const centre = edgeLength(net) * (p.SG.x - p['32'].x) / (p['38'].x - p['32'].x) + JACKET_SEAM_ALLOWANCE / 2;
  const l = runPointAtLength(net.start, net.segments, centre - 0.25);
  const r = runPointAtLength(net.start, net.segments, centre + 0.25);
  const v = sub(r, l);
  const depth = 3;
  const tip = add(lerp(l, r, 0.5), scale(at(v.y, -v.x), depth / Math.hypot(v.x, v.y)));
  // Carry each leg through the turning. Insetting the cut waist
  // brings its two mitres back to the full half-inch mouth.
  const cut = (q: Point) => add(q, scale(sub(q, tip), JACKET_SEAM_ALLOWANCE / depth));
  return { l, r, tip, cutL: cut(l), cutR: cut(r) };
}

export function eveningAnnotations(p: Points) {
  const folds: FoldSpec<Id>[] = [];
  for (const { tipUp, tipDown, belly, width } of eveningBodyDarts(p)) {
    const legs = dartMouth({ from: tipDown, to: tipUp }, belly, width, p['21']);
    for (const side of legs) folds.push({ kind: 'between', from: tipUp, to: side }, { kind: 'between', from: side, to: tipDown });
  }
  const { l, r, tip } = eveningSkirtDart(p, skirtWaist(p));
  folds.push({ kind: 'between', from: l, to: tip }, { kind: 'between', from: r, to: tip });
  return buildAnnotations<Id>(p, {
    labelled: [...MORNING_LABELLED, 'P', 'J'],
    guides: [...MORNING_GUIDES.filter(([a]) => a !== '3'), ['3', 'FG'], ['27', 'P'], ['P', '37']],
    sweeps: [...MORNING_SWEEPS, ['39', '40'], ['S', 'SP'], ['SP', '26']], folds,
  });
}

export function draftEveningDressCoatPieces(m = EVENING_DRESS_COAT_EXAMPLE_MEASURES, t?: SeamTuning) {
  const { points: p, tuning } = draftEveningDressCoat(m, t);
  return bodyCoatPieces(p, eveningAnnotations(p), tuning, {
    bottom: frontBottom(p), free: { start: p.J, segments: [{ kind: 'line', to: p['37'] }] },
    skirtFront: skirtFront(p), skirtWaist: skirtWaist(p),
  });
}
