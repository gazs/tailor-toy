/** Dellafera, Diagram 24. As printed, the waist is at the right and the front below. */
import type { Point } from '../../geom/types';
import { add, dist, lerp, normalize, scale, sub } from '../../geom/vec';
import { rayMeetsLine, tapeMeetsArc, tapeMeetsLine } from '../bookGeometry';
import { resolvePoints, type PointDef } from '../engine';

export const skirtExample = { waist: 28, hip: 40, frontLength: 26, backLength: 26 };
export type SkirtMeasures = typeof skirtExample;
type Id = '0'|'1'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'H'|'9'|'10'|'11'|'12'|'11a'|'12a';
type Rule = PointDef<Id, SkirtMeasures, null>;

export const square = (v: Point) => ({ x: -v.y, y: v.x });
export const unit = (a: Point, b: Point) => normalize(sub(b, a));
const forwardHalf = (a: Point, b: Point) => sub(lerp(a, b, 0.5), scale(unit(a, b), 0.5));
function mark(id: Id, part: string, book: string, reading: string, resolve: Rule['resolve']): Rule {
  return { id, part, book, reading, resolve };
}
const spacing = '11 and 12 are equally spaced between 10 and 2.';
const depth = 'The angle of each dart is squared from line 2–10 and the length is 6″.';
export const skirtRules: Rule[] = [
  mark('0', 'frame', 'Square construction lines 0–2–5', 'Origin at the square above the front waist.', () => ({ x: 0, y: 0 })),
  mark('1', 'front', '1 from 0 = 1½″.', 'Drop along centre front towards the hem.', () => ({ x: -1.5, y: 0 })),
  mark('2', 'back', '2 from 0 = ½ hip measure less ½″', 'Across the square to the back waist.', ({ m }) => ({ x: 0, y: m.hip / 2 - 0.5 })),
  mark('3', 'front', '3 from 1 = 8″ for normal hip line.', 'Eight inches down centre front.', ({ p }) => add(p('1'), { x: -8, y: 0 })),
  mark('4', 'back', '4 from 2 = 8″ and from 3 = ½ hip measure plus 1″.',
    'Intersect both tapes on the flared side of the centre back.', ({ p, m }) => {
      const through = add(p('2'), { x: -8, y: 0 });
      return tapeMeetsArc(p('3'), m.hip / 2 + 1, p('2'), through, through);
    }),
  mark('5', 'front', '5 from 1 = front length', 'Measure down the straight front fold.', ({ p, m }) => sub(p('1'), { x: m.frontLength, y: 0 })),
  mark('6', 'back', '6 is drawn straight through from 2 and 4 to hem, marking off the required length.',
    'Lay the back length along the sloping fold.', ({ p, m }) => add(p('2'), scale(unit(p('2'), p('4')), m.backLength))),
  mark('7', 'side', '7 is located by halving 1–2 and going forward ½″.', 'Move half an inch towards centre front.', ({ p }) => forwardHalf(p('1'), p('2'))),
  mark('8', 'side', '8 is fixed by halving 5–6 and is also ½″ forward.',
    'Take the forward half inch on the chord, then add the hem round towards the bottom.', ({ p }) =>
      add(forwardHalf(p('5'), p('6')), scale(square(unit(p('5'), p('6'))), 0.75))),
  mark('H', 'side', 'Draw side seam from 7 to 8', 'The unnamed sweep pivot where 7–8 crosses 3–4.', ({ p }) =>
    rayMeetsLine(p('7'), sub(p('8'), p('7')), p('3'), p('4'))),
  mark('9', 'front', '9 is ¼″ above the waist construction line and from 1 = ¼ waist plus ¼″.',
    'Hold the front waist tape at 1 and strike the raised parallel.', ({ p, m }) => {
      const rise = scale(square(unit(p('1'), p('2'))), -0.25);
      return tapeMeetsLine(p('1'), m.waist / 4 + 0.25, add(p('1'), rise), add(p('2'), rise), p('2'));
    }),
  mark('10', 'back', '10 is 1″ from 7, the exact height being fixed by sweeping from 9, making the pivot at hip line.',
    'Swing the front side length about H to the station one inch behind 7.', ({ p }) => {
      const a = add(p('7'), unit(p('1'), p('2')));
      return tapeMeetsLine(p('H'), dist(p('H'), p('9')), a, add(a, square(unit(p('1'), p('2')))), p('7'));
    }),
  mark('11', 'back', spacing, 'First third from centre back.', ({ p }) => lerp(p('2'), p('10'), 1/3)),
  mark('12', 'back', spacing, 'Second third from centre back.', ({ p }) => lerp(p('2'), p('10'), 2/3)),
  ...(['11','12'] as const).map(id => mark(`${id}a`, 'back', depth, `Six inches square down from ${id} towards the hem.`,
    ({ p }) => add(p(id), scale(square(unit(p('10'), p('2'))), 6)))),
];

export function skirtPoints(m: SkirtMeasures) {
  return resolvePoints(skirtRules, m, null, 'basic skirt');
}

export function validateSkirt(m: SkirtMeasures) {
  if (Object.keys(skirtExample).some(k => !Number.isFinite(m[k as keyof SkirtMeasures]) || m[k as keyof SkirtMeasures] <= 0))
    return ['Enter positive lengths in inches for all four measures.'];
  if (Math.min(m.frontLength, m.backLength) <= 8) return ['Both hems must fall below the 8″ hip line.'];
  if (m.waist >= m.hip || m.hip <= 4) return ['The foundation requires a waist smaller than the hip.'];
  let p: ReturnType<typeof skirtPoints>;
  try {
    p = skirtPoints(m);
  } catch (error) {
    if (error instanceof Error && /^(tapeMeets|rayMeets)/.test(error.message))
      return ['Check the lengths and girths. The side seam sweep cannot reach the back waist.'];
    throw error;
  }
  const span = dist(p[2], p[10]);
  const intake = (span - m.waist / 4 - 0.25) / 2;
  if (!Number.isFinite(span) || intake <= 0 || p[9].y >= p[7].y || intake >= span / 3)
    return ['Check waist against hip. The side shaping and both back darts need room.'];
  return [];
}
