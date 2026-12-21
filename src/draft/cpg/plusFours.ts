import { along, onHorizontal, onLineAtY } from '../bookGeometry';
import { describePoints, resolvePoints, type PointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { BreechesMeasures as M } from '../breechesMeasures';
import type { Point } from '../../geom/types';

export const figures: SeamFigure[] = [
  {
    key: 'fall',
    label: 'Fall',
    min: 10,
    max: 12,
    step: 0.25,
    value: 10,
    unit: 'in',
    basis: 'read',
    why: 'The instructions give 10–12 in from 8 to 9 according to style. Default to the minimum.',
  },
  {
    key: 'dartSpacing',
    label: 'Hem dart spacing',
    min: 1.5,
    max: 2.5,
    step: 0.125,
    value: 2.125,
    unit: 'in',
    basis: 'guessed',
    why: '33 and 35 flank 34 by roughly a third of the six inches from 8 to 12.',
  },
  {
    key: 'seatTurn',
    label: 'Seat curve junction above fork',
    min: 2.5,
    max: 4,
    step: 0.125,
    value: 3,
    unit: 'in',
    basis: 'guessed',
    why: 'The solid fork reaches the seat angle just below the level of 2.',
  },
  {
    key: 'hemSweep',
    label: 'Lower side sweep',
    min: 0.5,
    max: 2,
    step: 0.125,
    value: 1.5,
    unit: 'in',
    basis: 'guessed',
    why: 'The outer leg hangs nearly vertical under the knee, then sweeps back towards the strap.',
  },
];

type Rule = PointDef<string, M, number>;
function rule(id: string, book: string, reading: string, resolve: Rule['resolve']): Rule {
  return { id, book, reading, resolve, part: Number(id) >= 20 ? 'underside' : 'topside' };
}
const xy = (x: number, y = 0) => ({ x, y });
export const offset = (p: Point, x: number, y = 0) => xy(p.x + x, p.y + y);
const bottom =
  '10 and 11 from 9 are each one-fourth of the small measure plus 2½ins. for the darts. Hollow the bottom edge ½in. between 10 and 11 and shape out three darts to the quantity of 2½ins. that has been allowed.';
const knee = '12 and 13 from 8 are each 6ins.';
const ends = '29 and 30 are each ½in. from 10 and 11.';
const dart = '25 from 24 equals 3½ins., shape out 1in. dart down to 26, 4ins. down from the waistline.';
const lower =
  'Shape the underside bottom edge from 29 to 30, adding ¼in. of round and shape out the darts to 33, 34 and 35, 2ins. above.';
// The closing instruction gives the total removed across 10–11. Sharing it
// leaves the measured small after the back extensions supply four seams.
export const hemIntake = 2.5;
const widthReading =
  'Share the 2½in intake across 10–11. Adding it twice would leave the leg 5in too large after sewing both halves.';
const rules: Rule[] = [
  rule('O', 'Scale equals half seat 19.', 'Origin at the fork on the front line.', () => xy(0)),
  rule(
    '1',
    '1 from O equals the bodyrise 12ins. less 1½ins. width of waistband.',
    'Rise above O less the band.',
    ({ m }) => xy(0, m.sideseam - m.leg - 1.5),
  ),
  rule('2', '2 from O equals one-sixth of scale.', 'Above O.', ({ d }) => xy(0, d / 6)),
  rule('3', '3 from O equals one-fourth seat plus ½in.', 'Right on the fork line.', ({ m }) =>
    xy(m.seat / 4 + 0.5),
  ),
  rule('4', '4 from 3 equals 1in.', 'Extend to the right.', ({ p }) => offset(p('3'), 1)),
  rule('5', '5 from 2 equals O to 4.', 'Square up from 4.', ({ p }) => xy(p('4').x, p('2').y)),
  rule(
    '6',
    '6 from 1 equals one-fourth of waist plus 2½ins. for the pleats.',
    'Right along the waist.',
    ({ m, p }) => offset(p('1'), m.waist / 4 + 2.5),
  ),
  rule('7', '7 from O equals one-sixth of scale plus ¾in.', 'Right to the leg centre.', ({ d }) =>
    xy(d / 6 + 0.75),
  ),
  rule('8', '8 from 7 equals half leg length.', 'Straight down.', ({ m, p }) => offset(p('7'), 0, -m.leg / 2)),
  rule(
    '9',
    '9 from 8 equals 10 to 12ins. for fall, depending on the style required.',
    'Down. Default to the printed minimum, 10in.',
    ({ p, t }) => offset(p('8'), 0, -figureIn(figures, 'fall', t)),
  ),
  rule('10', bottom, 'Right to the outside. ' + widthReading, ({ m, p }) =>
    offset(p('9'), m.small / 4 + hemIntake / 2),
  ),
  rule('11', bottom, 'Left to the inside. ' + widthReading, ({ m, p }) =>
    offset(p('9'), -m.small / 4 - hemIntake / 2),
  ),
  rule('12', knee, 'Right from the centre.', ({ p }) => offset(p('8'), 6)),
  rule('13', knee, 'Left from the centre.', ({ p }) => offset(p('8'), -6)),
  rule('14', '14 from 12 equals ¾in.', 'Extend outwards.', ({ p }) => offset(p('12'), 0.75)),
  rule(
    '15',
    '15 from O equals one-sixth of scale, shape fork seam run up to 1.',
    'Left along the fork.',
    ({ d }) => xy(-d / 6),
  ),
  rule(
    '16',
    '16 from 1 equals one-sixth scale plus ½in. for the position of the first pleat.',
    'Right along waist.',
    ({ p, d }) => offset(p('1'), d / 6 + 0.5),
  ),
  rule('17', '17 from 16 equals 1½ins.', 'End of first pleat.', ({ p }) => offset(p('16'), 1.5)),
  rule('18', '18 from 17 equals 2½ins.', 'Start of second pleat.', ({ p }) => offset(p('17'), 2.5)),
  rule('19', '19 from 18 equals 1 in. for the second pleat.', 'End of second pleat.', ({ p }) =>
    offset(p('18'), 1),
  ),
  rule('20', '20 from O equals ¾in.', 'Left on the fork line.', () => xy(-0.75)),
  rule('21', '21 from O equals one third scale plus 1in.', 'Above O.', ({ d }) => xy(0, d / 3 + 1)),
  rule('22', '22 from 21 equals 1in.', 'Right towards the side seam.', ({ p }) => offset(p('21'), 1)),
  rule(
    '23',
    'draw the seat angle line through 20, 22 to 23. 23 from the waistline equals 2ins.',
    'Extend to two inches above 1.',
    ({ p }) => onLineAtY(p('20'), p('22'), p('1').y + 2),
  ),
  rule(
    '24',
    'Measure from 1 to 6 less the pleat allowance of 2½ins. and apply the half waist measure from 23 to 24 plus 2ins. for seams and dart at back waist.',
    'Remaining quarter waist plus two, measured on the sloping back waist.',
    ({ p, m }) => onHorizontal(p('23'), p('1').y, m.waist / 4 + 2),
  ),
  rule('25', dart, 'Along the back waist towards 23.', ({ p }) => along(p('24'), p('23'), 3.5)),
  rule('26', dart, 'Down from 25, guessed square to the back waist.', ({ p }) => {
    const a = along(p('25'), p('23'), 4);
    return offset(p('25'), p('25').y - a.y, a.x - p('25').x);
  }),
  rule('27', '27 from 4 equals 1in.', 'Right.', ({ p }) => offset(p('4'), 1)),
  rule('28', '28 from 14 equals ¾in.', 'Right.', ({ p }) => offset(p('14'), 0.75)),
  rule('29', ends, 'Right.', ({ p }) => offset(p('10'), 0.5)),
  rule('30', ends, 'Left.', ({ p }) => offset(p('11'), -0.5)),
  rule('31', '31 from 13 equals ¾in.', 'Left.', ({ p }) => offset(p('13'), -0.75)),
  rule('32', '32 from 15 equals 2ins.', 'Left to back fork.', ({ p }) => offset(p('15'), -2)),
  ...['33', '34', '35'].map((id, i) =>
    rule(id, lower, 'Two above the baseline, spacing guessed.', ({ p, t }) =>
      offset(p('9'), (i - 1) * figureIn(figures, 'dartSpacing', t), 2),
    ),
  ),
];

export function construct(m: M, t?: SeamTuning) {
  const points = resolvePoints(rules, m, m.seat / 2, 'CPG Plus Fours', t);
  return {
    points,
    seatTurn: onLineAtY(points['20']!, points['22']!, figureIn(figures, 'seatTurn', t)),
    hemSweep: figureIn(figures, 'hemSweep', t),
    table: describePoints(rules, points).map((row) => ({
      ...row,
      reading: row.reading + ' From O: ' + row.at.x.toFixed(2) + 'in across, ' + row.at.y.toFixed(2) + 'in up.',
    })),
  };
}
