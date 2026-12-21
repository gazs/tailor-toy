import type { Point } from '../../geom/types';
import { add, dist, lerp, normalize, scale, sub } from '../../geom/vec';
import { resolvePoints, type PointDef } from '../engine';
import { tuned, type SeamFigure, type SeamTuning } from '../figures';

export const capeExample = { chest: 36, acrossBack: 7.75, waistLength: 17, fullLength: 40 };
export type CapeMeasures = typeof capeExample;
type Id =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | '17'
  | '18'
  | '19'
  | '20'
  | '21'
  | '22'
  | '23'
  | '24'
  | '25'
  | '26'
  | '27'
  | '28'
  | '29'
  | '30'
  | '31'
  | '32'
  | '33'
  | '34'
  | '35'
  | 'A0'
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'A5'
  | 'A6'
  | 'S'
  | 'T';
type Rule = PointDef<Id, CapeMeasures, number>;
const point = (id: Id, book: string, reading: string, resolve: Rule['resolve']): Rule => ({
  id,
  book,
  reading,
  resolve,
  part: id.startsWith('A') ? 'Section A' : 'cape',
});
export const move = (p: Point, x: number, y = 0) => add(p, { x, y });
const normal = (v: Point) => ({ x: -v.y, y: v.x });
const sides = '19 and 20 are ⅙ scale less ¼″ from 17';
const mids =
  '23 and 24 are located on lines drawn from 19 to 15 and 20 to 8 and are positioned half-way 19 to 15 and 20 to 8.';
const shape = '25 and 26 are 1″ from 23 and 24';
const edge = '32, 33, and 34 are 1½″ from 11, 30, and 31 respectively.';
const extra = 'Add 1½″ at S and T for button-stand on right forepart.';
export const pitch: SeamFigure = {
  key: 'capePitch',
  label: 'Collar point angle',
  unit: 'deg',
  value: 36,
  min: 20,
  max: 45,
  step: 1,
  basis: 'read',
  why: 'Section A, 3 to the projected corner at 6 inclines about 36° after allowing for the unequal axes.',
};
export const capeRules: Rule[] = [
  point('0', 'Square lines from 0.', 'Set the nape on the folded centre back.', () => ({ x: 0, y: 0 })),
  point('1', '1 from 0 = ½ scale plus ½″.', 'Square across at chest depth.', ({ d }) => ({ x: 0, y: -d / 2 - 0.5 })),
  point('2', '2 from 0 = waist length plus ½″.', 'Square across at waist level.', ({ m }) => ({
    x: 0,
    y: -m.waistLength - 0.5,
  })),
  point('3', '3 from 0 = full length, plus ½″.', 'Measure down the centre back to hem.', ({ m }) => ({
    x: 0,
    y: -m.fullLength - 0.5,
  })),
  point('4', '4 from 0 = ⅙ scale plus ⅜″.', 'Set the neck width along the top square.', ({ d }) => ({
    x: d / 6 + 0.375,
    y: 0,
  })),
  point('5', '5 from 4 = 1″.', 'Raise the back neck one inch.', ({ p }) => move(p('4'), 0, 1)),
  point('6', '6 from 0 = ⅛ scale.', 'Drop to the across-back level.', ({ d }) => ({ x: 0, y: -d / 8 })),
  point('7', '7 from 6 = across-back measure plus 1″.', 'Half back with an extra inch of ease.', ({ m, p }) =>
    move(p('6'), m.acrossBack + 1),
  ),
  point('8', '8 is ½″ above 7.', 'Raise the shoulder above the back width.', ({ p }) => move(p('7'), 0, 0.5)),
  point('9', '9 from 1 = ⅓ of ½ chest.', 'Measure along the chest line.', ({ m, p }) => move(p('1'), m.chest / 6)),
  point('10', '10 from 9 = ¼ of ½ chest plus 3″.', 'Continue forward along chest line.', ({ p, m }) =>
    move(p('9'), m.chest / 8 + 3),
  ),
  point('11', '11 from 1 = ½ chest plus 4″.', 'Centre front at chest level.', ({ m, p }) =>
    move(p('1'), m.chest / 2 + 4),
  ),
  point('12', '12 from 10 = ⅙ scale plus 1¼″.', 'Base of the front neck vertical.', ({ p, d }) =>
    move(p('10'), d / 6 + 1.25),
  ),
  point('13', '13 from 12 = ½ scale plus ½″.', 'Square up to nape level.', ({ p }) => ({ x: p('12').x, y: 0 })),
  point('14', '14 below 13 = ¼″.', 'Lower the front neck from the square.', ({ p }) => move(p('13'), 0, -0.25)),
  point(
    '15',
    '15 is found on a line squared from 8 and from 14 distance of 8 from 5.',
    'Strike the back shoulder chord to the left.',
    ({ p }) => ({ x: p('14').x - Math.sqrt(dist(p('5'), p('8')) ** 2 - (p('14').y - p('8').y) ** 2), y: p('8').y }),
  ),
  point('16', '16 is midway between 8 and 15', 'Bisect the two shoulder stations.', ({ p }) =>
    lerp(p('8'), p('15'), 0.5),
  ),
  point('17', 'square down to 17 on line 1.', 'Drop vertically to the chest line.', ({ p }) => ({
    x: p('16').x,
    y: p('1').y,
  })),
  point('18', '18 below 17 = ½″.', 'Pivot of both squares.', ({ p }) => move(p('17'), 0, -0.5)),
  point('19', sides, 'Measure towards centre back.', ({ p, d }) => move(p('17'), 0.25 - d / 6)),
  point('20', sides, 'Measure towards centre front.', ({ p, d }) => move(p('17'), d / 6 - 0.25)),
  ...(['19', '20'] as const).map((id, i) =>
    point(
      i ? '22' : '21',
      i
        ? 'Treat 20 and 22 in like manner.'
        : 'place the arm of the square on points 18 and 19 and draw line to locate 21.',
      'Intersect perpendicular with hem.',
      ({ p }) => {
        const v = normal(sub(p(id), p('18')));
        return add(p(id), scale(v, (p('3').y - p(id).y) / v.y));
      },
    ),
  ),
  point('23', mids, 'Bisect the front diagonal.', ({ p }) => lerp(p('19'), p('15'), 0.5)),
  point('24', mids, 'Bisect the back diagonal.', ({ p }) => lerp(p('20'), p('8'), 0.5)),
  point('25', shape, 'Offset on the outward normal.', ({ p }) =>
    add(p('23'), normalize(normal(sub(p('15'), p('19'))))),
  ),
  point('26', shape, 'Offset on the outward normal.', ({ p }) => add(p('24'), normalize(normal(sub(p('20'), p('8')))))),
  point('27', '27 from 13 = ⅙ scale', 'Towards front, rule to 11.', ({ p, d }) => move(p('13'), d / 6)),
  point('28', '28 below 27 = ⅙ scale.', 'Measure down the inclined line 27–11.', ({ p, d }) =>
    add(p('27'), scale(normalize(sub(p('11'), p('27'))), d / 6)),
  ),
  point('29', '29 is squared by 11', 'Drop vertically to the waist.', ({ p }) => ({ x: p('11').x, y: p('2').y })),
  point('30', '30 from 29 = ⅜″.', 'Advance from the waist square.', ({ p }) => move(p('29'), 0.375)),
  point('31', '31 is found at the juncture of lines 3 and 30.', 'Continue 11–30 down to the hem.', ({ p }) =>
    lerp(p('11'), p('30'), (p('3').y - p('11').y) / (p('2').y - p('11').y)),
  ),
  ...(['11', '30', '31'] as const).map((id, i) =>
    point((['32', '33', '34'] as const)[i]!, edge, 'Extend to the left front edge.', ({ p }) => move(p(id), 1.5)),
  ),
  point('35', '35 below 31 = 1″', 'Drop the hem at centre front.', ({ p }) => move(p('31'), 0, -1)),
  point('S', extra, 'Project the outer stand up to neck level before rounding.', ({ p }) =>
    move(lerp(p('32'), p('33'), (p('28').y - p('32').y) / (p('33').y - p('32').y)), 1.5),
  ),
  point('T', extra, 'Continue the right extension at hem.', ({ p }) => move(p('35'), 3)),
  point('A0', 'Square from 0.', 'Place inside the plate.', ({ p }) => move(p('3'), 5, 5.5)),
  point(
    'A1',
    '1 from 0 = combined amounts of 5 from 0 and 28 from 14, on the cape.',
    'Sum the two neck chords.',
    ({ p }) => move(p('A0'), dist(p('0'), p('5')) + dist(p('14'), p('28'))),
  ),
  point('A2', '2 from 1 = difference between stand and fall of collar, less ¼″.', 'Drop 3¼ minus 1¼ less ¼.', ({ p }) =>
    move(p('A1'), 0, -1.75),
  ),
  point('A3', '3 from 2 = ¾″', 'Front end of the collar break.', ({ p }) => move(p('A2'), 0, 0.75)),
  point('A4', '4 from 0 = 1¼″.', 'Stand height on the back fold.', ({ p }) => move(p('A0'), 0, 1.25)),
  point('A5', '5 from 4 = 3¼″.', 'Add the fall above the stand.', ({ p }) => move(p('A4'), 0, 3.25)),
  point('A6', '6 from 3 = 3¼″', 'Project the corner forward from the break. Round the edge inside this point.', ({ p, t }) => {
    const a = (tuned(pitch, t) * Math.PI) / 180;
    return move(p('A3'), 3.25 * Math.sin(a), 3.25 * Math.cos(a));
  }),
];
export const capePoints = (m: CapeMeasures, t?: SeamTuning) =>
  resolvePoints(capeRules, m, m.chest / 3 + 6, 'naval cape', t);
