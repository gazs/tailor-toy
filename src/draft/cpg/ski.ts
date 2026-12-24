import { forkControl } from './sportsSeams';
import { along, onHorizontal, onLineAtY } from '../bookGeometry';
import { offset } from './plusFours';
import { book, curve, dart, fields, guides, line, piece, pleat, pointTable, positive, seam, xy } from './sports';
import { buildAnnotations } from '../annotations';
import type { DraftModule } from '../registry';

const example = { waist: 32, seat: 38, sideseam: 42, leg: 30, knee: 23, ankle: 12 };
function ski(m: typeof example) {
  const { mark, table } = pointTable();
  const s = m.seat / 2;
  const a = (id: number | string, x: number, y: number, text: string, r: string) =>
    mark(id, xy(x, y), text, r, 'topside');
  a('O', 0, 0, 'Scale equals half seat 19.', 'Fork origin.');
  const rise = m.sideseam - m.leg - 1.5;
  a(1, 0, rise, '1 from O equals bodyrise less 1½ins. width of waistband.', 'Up from O.');
  const start = a(2, 0, rise - 0.5, '2 from 1 equals ½in.', 'Lower the front.');
  const side = a(3, s / 2 + 1.5, 0, '3 from O equals one-fourth of the hips plus 1½ins.', 'Use seat for hips.');
  const waist = a(
    4,
    m.waist / 4 + 2.5,
    rise,
    '4 from 2 equals one-fourth of the waist plus 2½in. for pleats.',
    'Take the width horizontally at 1 as drawn.',
  );
  const x = a(5, s / 6 + 0.75, 0, '5 from O equals one-sixth of scale plus ¾in.', 'Right to crease.').x;
  const y = a(6, x, -m.leg - 2 * seam, '6 from 5 equals inside leg plus two seams.', 'Down, taking ¼in seams.').y;
  const k = a(7, x, 2 - m.leg / 2, '7 is half leg less 2ins. from 5.', 'Down to knee.').y;
  const ankle = '8 and 9 from 6 are each one-fourth of the ankle measure.';
  const out = a(8, x + m.ankle / 4, y, ankle, 'Right.'),
    inside = a(9, x - m.ankle / 4, y, ankle, 'Left.');
  const knee = '10 and 11 are each one-fourth of the knee width.';
  const ko = a(10, x + m.knee / 4, k, knee, 'Right of 7.'),
    ki = a(11, x - m.knee / 4, k, knee, 'Left of 7.');
  const fly = a(12, 0, s / 6, '12 from O equals one-sixth of scale, 13 from 12 equals O to 3.', 'Up.');
  const hip = a(13, side.x, s / 6, '13 from 12 equals O to 3.', 'Above 3.');
  const fork = a(14, -s / 6, 0, '14 from O equals one-sixth of scale.', 'Left.');
  const f = s / 6 + 0.5;
  function fold(id: number, at: number, text: string) {
    a(id, at, start.y + (0.5 * at) / waist.x, text, 'Right along the sloping front, measured horizontally.');
  }
  fold(15, f, '15 from 2 equals one-sixth scale plus ½in.');
  fold(16, f + 1.5, '16 from 15 equals 1½in. pleat.');
  fold(17, f + 3.5, '17 from 16 equals 2ins.');
  fold(18, f + 4.5, '18 from 17 equals 1in. pleat.');
  const b = (id: number, at: ReturnType<typeof xy>, text: string, r: string) => mark(id, at, text, r, 'underside');
  const angle = b(19, xy(fork.x / 2), '19 is half O to 14.', 'On fork line.');
  const seat = b(
    20,
    xy(0, s / 3),
    '20 from 19 equals one-third of scale.',
    'Rise measured vertically to front line as drawn.',
  );
  const backHip = b(
    21,
    onHorizontal(seat, hip.y, s + 4 - hip.x),
    'Measure from 12 to 13 and apply from 20 to 21, the half seat measure plus 4ins.',
    'Apply the balance diagonally.',
  );
  const back = b(22, onLineAtY(angle, seat, rise + 2), '22 from the waistline is 2ins.', 'Extend seat angle.');
  const outer = b(
    23,
    onHorizontal(back, rise, m.waist / 4 + 2.5),
    'Measure from 24 to 4 less pleats and apply the half waist measure plus 2½ins. for ease and dart from 22 to 23.',
    'Read 24 as 2. Point 24 is a dart.',
  );
  const markings = [4, 7.5].flatMap((d, i) => {
    const at = b(
      24 + i,
      along(outer, back, d),
      'Take out two ¾in. darts at 24 and 25.',
      'Position guessed along waist.',
    );
    return dart(at, outer, offset(at, -0.3, -4), 0.75);
  });
  const rear = b(26, offset(fork, -2.5), '26 from 14 equals 2½ins.', 'Further left.');
  const widen = '27 and 28 are each 1in. from 11 and 9.';
  const bk = b(27, offset(ki, -1), widen, 'Left of knee.'),
    be = b(28, offset(inside, -1), widen, 'Left of ankle.');
  const bow = 'Hollow the topsides 1¼ins. and add ¾in. of round to the undersides at the ankle.';
  const hollow = a(29, x, y + 1.25, bow, 'Raise the centre.'),
    round = b(30, xy(x, y - 0.75), bow, 'Lower the centre.');
  const catchText = 'Allow 1in. catch on the underside leg seams, 3½ins. in length at 31 and 32.';
  const right = b(31, along(out, ko, 3.5), catchText, 'Up the outseam.'),
    left = b(32, along(be, bk, 3.5), catchText, 'Up the inseam.');
  markings.push([out, right], [be, left]);
  const front = piece(
    'topside',
    start,
    line(waist),
    curve(offset(waist, 0.25, -2), offset(hip, 0, 2), hip),
    line(side),
    line(ko),
    line(out),
    curve(offset(out, -1, 0), offset(hollow, 1, 0), hollow),
    curve(offset(hollow, -1, 0), offset(inside, 1, 0), inside),
    line(ki),
    line(fork),
    curve(forkControl(fork, ki, fly, 2), offset(fly, 0, -2), fly),
    line(start),
  );
  const under = piece(
    'underside',
    back,
    line(outer),
    curve(offset(outer, 0.4, -2), offset(backHip, 0, 2), backHip),
    line(ko),
    line(right),
    line(offset(right, 1)),
    line(offset(out, 1)),
    line(out),
    curve(offset(out, -1, -0.5), offset(round, 1, 0), round),
    curve(offset(round, -1, 0), offset(be, 1, -0.5), be),
    line(offset(be, -1)),
    line(offset(left, -1)),
    line(left),
    line(bk),
    line(rear),
    curve(forkControl(rear, bk, seat, 4), offset(seat, -0.5, -3), seat),
    line(back),
  );
  const points = Object.fromEntries(table.map((r) => [r.id, r.at]));
  const skeleton = guides(table, '1-O 14-3 12-13 5-6 11-10 9-8 19-22 20-21');
  return {
    table,
    skeleton,
    pieces: [front, under],
    annotations: [
      ...skeleton,
      ...buildAnnotations(points, {
        labelled: [],
        guides: [],
        markings,
        folds: [pleat('15', '16'), pleat('17', '18')],
      }),
    ],
  };
}
export const SKI: DraftModule<typeof example> = {
  key: 'cpg-ski-trousers',
  name: 'Ski-ing Trousers',
  source: { ...book, at: 'Diagram 7, pp. 24–25', plate: 'docs/sources/cpg/diagram-7-ski/diagram-7.jpg' },
  fields: fields(example),
  exampleMeasures: example,
  note: 'Pleated ski trousers with catches on both underside leg seams.',
  open: [
    'Guessed the shaping between numbered points, dart positions and lengths and pleat depths. The band, zip and pockets are finishing details outside the two outlines.',
  ],
  validate: (m) => [
    ...positive(m),
    ...(m.sideseam - m.leg <= m.seat / 6 + 1.5 || m.leg <= 5 || m.waist / 4 + 2.5 <= m.seat / 12 + 5
      ? ['Check rise, leg length and room for both pleats.']
      : []),
  ],
  points: (m) => ski(m).table,
  skeleton: (m) => ski(m).skeleton,
  draft: ski,
};
