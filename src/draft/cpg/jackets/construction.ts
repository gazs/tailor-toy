import type { Path, Point, Segment } from '../../../geom/types';
import type { Piece } from '../../../model/types';
import { makePiece } from '../../../model/scene';
import { dist, lerp } from '../../../geom/vec';
import { runLength } from '../../../geom/arclen';
import { along, at, down, up, left, right, normalTo } from '../../bookGeometry';
import type { DraftedPoint } from '../../registry';
import type { JacketMeasures } from '../../jacketMeasures';
import { buildAnnotations } from '../../annotations';
import { flipOutline } from '../../pieces';
import { spline } from '../../plateTrace';

export interface Measures extends JacketMeasures {
  frontShoulder?: number;
  overShoulder?: number;
  forearm?: number;
  wedge?: number;
  elbow?: number;
  cuff?: number;
}

// Circle intersections. Choose the upper crossing for the neck, the left crossing
// for the shoulder. The back neck run is measured on the same curve as the outline.
function sweep(a: Point, b: Point, r: number, s: number) {
  const d = dist(a, b),
    x = (d * d + r * r - s * s) / (2 * d),
    h = Math.sqrt(r * r - x * x);
  if (!Number.isFinite(h) || r <= 0 || s <= 0) throw new Error('Unreachable shoulder sweep');
  const q = along(a, b, x);
  return at(q.x - ((b.y - a.y) * h) / d, q.y + ((b.x - a.x) * h) / d);
}
const line = (to: Point): Segment => ({ kind: 'line', to });
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });

export function construct(n: number, m: Measures) {
  const table: DraftedPoint[] = [],
    pieces: Piece[] = [],
    marks: [Point, Point][] = [];
  const buttons: Point[] = [];
  const darts: { tipUp: Point; tipDown: Point; belly: Point; width: number; underarm: boolean }[] = [];
  function record(id: number | string, point: Point, book: string, reading: string, part = 'back') {
    table.push({ id: String(id), at: point, book, reading, part });
    return point;
  }
  function front(id: number | string, p: Point, book: string, reading: string) {
    return record(id, p, book, reading, 'forepart');
  }
  const paths: Record<string, Path> = {};
  function piece(label: string, start: Point, ...segments: Segment[]) {
    paths[label] = { start, segments };
    pieces.push(makePiece(flipOutline({ start, segments }), { label }));
  }
  function mark(...ps: Point[]) {
    for (let i = 1; i < ps.length; i++) marks.push([ps[i - 1]!, ps[i]!]);
  }
  const scale = m.chest / 3 + 6,
    half = m.chest / 2;
  const tail = n >= 28 && n <= 31,
    dress = n === 28 || n === 29,
    corp = n === 17 || n === 29 || n === 31;
  const direct = n === 16 || n === 23,
    db = n === 18 || n === 20 || n === 21;
  const blouse = n === 26,
    drape = n === 60,
    basis = n === 13;
  const seam = drape ? 0.375 : 0.25;
  const O = record('O', at(0, 0), '(origin)', 'Nape at the top of the back.');
  const chest = record(
    drape ? 'A' : 1,
    down(O, scale / 2 + (drape ? 0.5 : 0)),
    drape ? 'A from O equals half scale plus ½in.' : '1 from O equals half scale.',
    'Square across here for the depth of scye.',
  );
  const waist = record(
    drape ? 1 : 2,
    down(O, m.naturalWaist + seam),
    drape ? '1 from O equals waist length plus a seam.' : '2 from O equals waist length plus a seam.',
    'Down the construction line.',
  );
  const hip = record(
    drape ? 2 : 3,
    down(waist, blouse ? 3 : tail ? (n === 31 ? 1 : 0.75) : 9),
    blouse
      ? '3 from 2 equals 3ins.'
      : tail
        ? n === 31
          ? '3 from 2 equals 1in.'
          : n === 28
            ? '3 from 2 equals ½in. to ¾in. for fashion waist.'
            : '3 from 2 equals ¾in.'
        : drape
          ? '2 from 1 equals 9ins.'
          : '3 from 2 equals 9ins.',
    tail
      ? 'Fashion waist, choosing the lower option on Diagram 28.'
      : blouse
        ? 'Blouse bottom below waist.'
        : 'Seat level below the natural waist.',
  );
  const hem = blouse
    ? hip
    : record(
        drape ? 3 : tail && n !== 28 ? 6 : 4,
        down(O, m.fullLength + seam),
        drape
          ? '3 from O equals full length plus a seam.'
          : tail && n !== 28
            ? '6 from O equals full length plus a seam.'
            : '4 from O equals full length plus a seam.',
        'Bottom line at the back.',
      );
  const straight = n === 22 || blouse;
  const backWaist = straight
    ? at(n === 22 ? (0.75 * m.naturalWaist) / (m.naturalWaist + 9) : 0, waist.y)
    : record(
        drape || (tail && n !== 28) ? 4 : n === 25 ? 6 : 5,
        right(waist, n === 25 ? 0.5 : tail || drape || n === 24 ? 0.75 : 1),
        n === 25
          ? '6 from 2 equals ½in.'
          : tail
            ? n === 28
              ? '5 from 2 and 6 from 3 are each ¾in.'
              : '4 and 5 from 2 and 3 are each ¾in.'
            : drape
              ? '4 from 1 equals ¾in.'
              : n === 24
                ? '5 from 2 equals ¾in.'
                : '5 from 2 equals 1in.',
        'Centre back at the natural waist.',
      );
  const backHip = blouse ? hip : right(hip, n === 23 || drape ? 0.5 : 0.75);
  const A = drape
    ? chest
    : at(
        straight ? (backWaist.x * chest.y) / waist.y : (backWaist.x * (chest.y / 2)) / (waist.y - chest.y / 2),
        chest.y,
      );
  if (!blouse) {
    record(
      n === 22 || n === 25 || drape || (tail && n !== 28) ? 5 : 6,
      backHip,
      n === 22 || n === 25
        ? '5 from 3 equals ¾in.'
        : drape
          ? '5 from 2 and 6 from 3 equals ½in.'
          : tail
            ? n === 28
              ? '5 from 2 and 6 from 3 are each ¾in.'
              : '4 and 5 from 2 and 3 are each ¾in.'
            : n === 23
              ? '6 from 3 equals ½in.'
              : '6 from 3 equals ¾in.',
      tail ? 'Centre back at fashion waist.' : 'Back seam at seat height.',
    );
    if (n === 22)
      record(
        6,
        backWaist,
        'Draw the back line through to 6 and 7.',
        'Intersect the whole back line with natural waist.',
      );
    if (!drape)
      record(
        basis ? 7 : 'A',
        A,
        basis ? '7 from 1 equals ⅜in. or where the centre back seam intersects the chest line.' : '(A)',
        'Intersection of the back seam with the chest line, estimated from the waist suppression.',
      );
  }
  const halfDepth = record(
    blouse ? 4 : basis ? 8 : 7,
    lerp(O, chest, 0.5),
    blouse ? '4 is half O to 1.' : basis ? '8 is half O to 1.' : drape ? '7 is half O to A.' : '7 is half O to 1.',
    'Level of the back armhole guide.',
  );
  const quarterDepth = record(
    blouse ? 5 : basis ? 9 : 8,
    lerp(O, halfDepth, 0.5),
    blouse
      ? '5 is half O to 4.'
      : basis
        ? '9 is half O to 8.'
        : n === 17
          ? '9 is half O to 7.'
          : '8 is half O to 7.',
    'Quarter depth for the shoulder guides. The duplicated 9 on Diagram 17 is read as 8.',
  );
  const neckExtra = n === 21 || n === 28 ? 0.5 : straight ? 0 : drape ? 0.375 : 0.25;
  const nine = record(
    basis ? 10 : blouse ? 6 : 9,
    at(scale / 6 + neckExtra, 0),
    basis
      ? '10 from O equals one-sixth scale plus ¼in.'
      : blouse
        ? '6 from O equals one-sixth scale.'
        : straight
          ? '9 from O equals one-sixth scale.'
          : drape
            ? '9 from O equals one-sixth scale plus ⅜in.'
            : neckExtra === 0.5
              ? '9 from O equals one-sixth scale plus ½in.'
              : '9 from O equals one-sixth scale plus ¼in.',
    'Across the top line to set the neck width.',
  );
  const neck = record(
    basis ? 11 : blouse ? 7 : 10,
    up(nine, neckExtra === 0.5 ? 1.125 : 0.75),
    basis
      ? '11 from 10 equals ¾in.'
      : blouse
        ? '7 from 6 equals ¾in.'
        : neckExtra === 0.5
          ? '10 from 9 equals 1⅛ins.'
          : '10 from 9 equals ¾in.',
    'Raise to the back neck point.',
  );
  const neckCurve = curve(right(O, neck.x * 0.6), down(left(neck, 0.5), 0.55), neck);
  // The garment chapters alternate between the working scale and half chest.
  const base = n === 18 ? scale : half;
  const thirteen = basis ? 14 : blouse ? 10 : drape ? 11 : 13;
  const widthAdd = n === 18 ? 2 : n === 22 ? 2.75 : n === 25 ? 2.5 : 3;
  if (!drape) {
    const third = record(
      thirteen - 2,
      right(A, base / 3),
      basis
        ? '12 from 7 equals one-third of half chest.'
        : blouse
          ? '8 from 1 equals one-third of half chest.'
          : n === 18
            ? '11 from A equals one-third scale.'
            : '11 from A equals one-third of half chest.',
      'First division along the chest line.',
    );
    record(
      thirteen - 1,
      right(third, base / 4),
      basis
        ? '13 from 12 equals one-fourth of half chest.'
        : blouse
          ? '9 from 8 equals one-fourth of half chest.'
          : n === 18
            ? '12 from 11 equals one-fourth scale.'
            : n === 22
              ? '12 from A equals one-fourth of half chest.'
              : n === 25
                ? '12 from 1 equals one-fourth of half chest.'
                : '12 from 11 equals one-fourth of half chest.',
      'Continue from the preceding division, as drawn on the plate.',
    );
  }
  const scye = front(
    thirteen,
    right(A, drape ? (scale * 2) / 3 + 2.25 : base / 3 + base / 4 + widthAdd),
    drape
      ? '11 from A equals two-thirds scale plus 2¼ins.'
      : basis
        ? '14 from 13 equals 3ins.'
        : blouse
          ? '10 from 9 equals 3ins.'
          : n === 18
            ? '13 from 12 equals 2ins.'
            : n === 22
              ? '13 from 12 equals 2¾ins.'
              : n === 25
                ? '13 from 12 equals 2½ins.'
                : '13 from 12 equals 3ins.',
    'One third and one quarter from the back, then the printed extension. Read the repeated A on 22 and 1 on 25 as 11 by the order on the plate.',
  );
  const centre = front(
    thirteen + 1,
    right(A, half + (drape ? 4.75 : n === 22 ? 3.25 : n === 25 ? 3 : 3.5)),
    drape
      ? '12 from A equals half chest plus 4¾ins.'
      : basis
        ? '15 from 7 equals half chest plus 3½ins.'
        : blouse
          ? '11 from 1 equals half chest plus 3½ins.'
          : n === 22
            ? '14 from A equals half chest plus 3¼ins.'
            : n === 25
              ? '14 from A equals half chest plus 3ins.'
              : '14 from A equals half chest plus 3½ins.',
    'Front construction line at chest.',
  );
  const square = basis
    ? 'Square from 15 to 16, 17 and 18.'
    : drape
      ? 'Square down to 13, 14 and 15.'
      : blouse
        ? 'Square down to 12 and 13.'
        : tail
          ? 'Square down to 15 and 16.'
          : n === 17
            ? 'Square down from 14 to 15.'
            : 'Square down to 15, 16 and 17.';
  front(thirteen + 2, at(centre.x, waist.y), square, 'Centre line at natural waist.');
  if (n !== 17) {
    front(
      thirteen + 3,
      at(centre.x, blouse ? waist.y - 2.5 : hip.y),
      blouse ? '13 from 12 equals 2½ins.' : square,
      blouse ? 'Front blouse bottom below the waist.' : 'Second intersection on the front vertical.',
    );
    if (!tail && !blouse) {
      const basePoint = front(
        thirteen + 4,
        at(centre.x, hem.y),
        square,
        'Centre line at the level of the back hem.',
      );
      if (n !== 16)
        front(
          thirteen + 5,
          down(basePoint, 0.75),
          basis ? '19 from 18 equals ¾in.' : drape ? '16 from 15 equals ¾in.' : '18 from 17 equals ¾in.',
          'Drop below the level of the back hem.',
        );
    }
  }
  const rearId =
    basis || n === 21
      ? 22
      : n === 16 || n === 17
        ? 18
        : n === 23 || n === 28
          ? 20
          : tail || drape
            ? 19
            : blouse
              ? 16
              : 21;
  const rear = record(
    rearId,
    left(scye, half / 4 + (drape ? 1 : n === 25 ? 0.5 : 0.75)),
    rearId +
      ' from ' +
      thirteen +
      ' equals one-fourth of half chest plus ' +
      (drape ? '1' : n === 25 ? '½' : '¾') +
      'in.',
    'Back of scye, left on chest line.',
  );
  const shoulderId =
    basis || n === 21
      ? 27
      : n === 16 || n === 17
        ? 23
        : n === 23 || n === 28
          ? 25
          : tail || drape
            ? 24
            : blouse
              ? 21
              : 26;
  const guideBook =
    n === 17
      ? '19 and 20 are squared from 7 and 8.'
      : 'Square up to ' + (rearId + 1) + ' and ' + (rearId + 2) + '.';
  record(rearId + 1, at(rear.x, halfDepth.y), guideBook, 'Half-depth guide meets the back of the scye.');
  const station = record(
    rearId + 2,
    at(rear.x, quarterDepth.y),
    guideBook,
    'Quarter-depth guide meets the back of the scye.',
  );
  const upperFirst = [16, 17, 20, 23, 24, 26, 28, 29, 30, 31].includes(n);
  const pair = rearId + 3 + ' and ' + (rearId + 4) + ' are each ¾in. from ' + (rearId + 2) + '.';
  record(rearId + (upperFirst ? 3 : 4), up(station, 0.75), pair, 'Upper mark for the back shoulder.');
  record(rearId + (upperFirst ? 4 : 3), down(station, 0.75), pair, 'Lower guide towards the forepart shoulder.');
  const shoulder = record(
    shoulderId,
    at(rear.x + (blouse || drape || n === 25 ? 0.75 : 1), chest.y / 4 + 0.75),
    basis
      ? '27 from 26 equals ¾in. to 1in. for the shoulder end, depending on the width of shoulder required.'
      : blouse
        ? '21 from 19 equals ¾in.'
        : drape
          ? '24 from 23 equals ¾in.'
          : n === 25
            ? '26 from 25 equals ¾in.'
            : n === 16 || n === 17
              ? '23 from 21 equals 1in.'
              : n === 23 || n === 28
                ? '25 from 23 equals 1in.'
                : tail
                  ? '24 from 22 equals 1in.'
                  : n === 21
                    ? '27 from 26 equals 1in.'
                    : n === 20 || n === 24
                      ? '26 from 24 equals 1in.'
                      : '26 from 25 equals 1in.',
    'Above the quarter-depth guide by ¾in, then extend outwards. Use the upper of the two marks on the engraving.',
  );
  const neckId =
    basis || n === 21
      ? 21
      : n === 16
        ? 25
        : n === 17
          ? 17
          : n === 23 || n === 28
            ? 19
            : tail || drape
              ? 18
              : blouse
                ? 15
                : 20;
  const neckBase = right(scye, scale / 6 + (tail ? 0.25 : n === 25 || blouse ? 1 : drape ? 0.75 : 0.5));
  if (!direct) {
    const id = n === 28 || n === 21 ? neckId - 2 : neckId - 1;
    front(
      id,
      neckBase,
      id +
        ' from ' +
        thirteen +
        ' equals one-sixth scale plus ' +
        (tail ? '¼in.' : drape ? '¾in.' : blouse || n === 25 ? '1in.' : '½in.'),
      'Station on the chest line for the front neck.',
    );
    if (n === 28 || n === 21)
      front(
        id + 1,
        up(neckBase, half / 2),
        n === 28
          ? '18 from 17 equals one-fourth of chest.'
          : '20 from 19 equals one-fourth of half chest less ⅜in. to 21.',
        'Quarter chest up before lowering the shoulder as drawn. Diagram 21 prints half chest, inconsistent with its own shoulder position.',
      );
  }
  const radius = (m.frontShoulder ?? 0) - runLength(O, [neckCurve]);
  const high = front(
    neckId,
    direct
      ? sweep(scye, centre, radius, radius + 0.75)
      : up(neckBase, half / 2 + (drape ? 0.5 : n === 21 || n === 28 ? -0.375 : 0)),
    n === 16
      ? 'Sweep the same quantity from 14 to 25 plus ¾in.'
      : n === 23
        ? 'Take the quantity 13 to 19 and sweep from 14 to 19 plus ¾in.'
        : n === 28
          ? '19 from 18 equals ⅜in.'
          : n === 21
            ? '20 from 19 equals one-fourth of half chest less ⅜in. to 21.'
            : drape
              ? '18 from 17 equals one-fourth chest plus ½in.'
              : neckId + ' from ' + (neckId - 1) + ' equals one-fourth of chest.',
    direct
      ? 'Sweep the front shoulder less the measured back neck from 13, then add ¾in from 14.'
      : 'Quarter chest up, using the lower point for the high back shoulder where shown.',
  );
  const shoulderSpan = dist(neck, shoulder) - 0.375;
  const guide = at(rear.x, chest.y / 4 - 0.75);
  const slope = along(high, guide, shoulderSpan),
    normal = normalTo(high, guide, slope, scye);
  const tipId =
    basis || n === 21
      ? 29
      : n === 16 || drape || (tail && n !== 28)
        ? 26
        : n === 17
          ? 25
          : n === 23 || n === 28
            ? 27
            : blouse
              ? 23
              : 28;
  const backCrossing = lerp(neck, shoulder, 0.5);
  const tip = front(
    tipId,
    direct
      ? sweep(scye, high, (m.overShoulder ?? 0) - dist(A, backCrossing) - 0.5, shoulderSpan)
      : at(slope.x + normal.x / 2, slope.y + normal.y / 2),
    n === 16
      ? '26 from 25 is ⅜in less than from 10 to 23.'
      : n === 23
        ? 'Measure from A to B and sweep the overshoulder measure from 13 to 27 less ½in.'
        : tipId + ' from ' + (tipId - 1) + ' equals ½in.',
    direct
      ? 'Intersect the shoulder length with the overshoulder less A to B and half an inch. B estimated halfway along the back shoulder.'
      : 'Half an inch down square to the shoulder guide.',
  );
  if (!direct)
    front(
      tipId - 1,
      slope,
      tipId -
        1 +
        ' from ' +
        neckId +
        ' equals ' +
        (basis ? 11 : blouse ? 7 : 10) +
        ' to ' +
        shoulderId +
        ' less ⅜in.',
      'Back shoulder less the allowance for ease, applied on the front shoulder guide.',
    );
  if (direct)
    record(
      'B',
      backCrossing,
      n === 16
        ? 'Measure from A to B on the back and apply the overshoulder measure from 13 to 26 less ½in.'
        : 'Measure from A to B and sweep the overshoulder measure from 13 to 27 less ½in.',
      'Guessed halfway along the back shoulder.',
    );
  const pitch = up(scye, 1.5);
  if (n !== 31)
    front(
      tipId + 1,
      pitch,
      tipId + 1 + ' from ' + thirteen + ' equals 1½ins.',
      'Raise the front pitch on the scye line.',
    );
  const side = up(rear, n === 25 ? 1 : n === 17 || n === 19 || n === 20 || n === 21 || n === 23 ? 2.25 : 2);
  const y = waist.y,
    x = centre.x;
  const pocketY =
    n === 25
      ? waist.y - 4
      : n === 22
        ? waist.y - 3.5
        : n === 23 || n === 24
          ? chest.y - 11.75
          : (chest.y - 12 + hem.y + 10) / 2;
  // As in Diagram 14, follow the sloping guide towards centre front.
  // The sports and blouse fronts instead square down to a level extension.
  const neckGuide = right(high, scale / 6 + 0.5);
  const gorgeDrop = scale / 6 + ([17, 19, 20, 29, 30].includes(n) ? 0.5 : n === 28 ? 0.25 : 0);
  const squareNeck = n === 25 || blouse;
  const frontNeck = squareNeck ? down(neckGuide, gorgeDrop) : along(neckGuide, centre, gorgeDrop);
  const gorgeIds: Record<number, number> = {
    13: 42,
    16: 36,
    17: 44,
    18: 40,
    19: 40,
    20: 40,
    21: 41,
    22: 39,
    23: 39,
    24: 40,
    25: 38,
    26: 27,
    28: 47,
    29: 55,
    30: 52,
    31: 53,
    60: 39,
  };
  const gorgeId = gorgeIds[n]!;
  front(
    gorgeId,
    neckGuide,
    gorgeId + ' from ' + neckId + ' equals one-sixth scale plus ½in.',
    'Forward on the neck line to locate the gorge.',
  );
  front(
    gorgeId + 1,
    frontNeck,
    gorgeId +
      1 +
      ' from ' +
      gorgeId +
      ' equals one-sixth scale' +
      ([17, 19, 20, 29, 30].includes(n) ? ' plus ½in.' : n === 28 ? ' plus ¼in.' : '.'),
    squareNeck
      ? 'Square down to the level front extension.'
      : 'Measure along the sloping guide towards centre front at chest.',
  );
  // The numbered point beneath the high shoulder sets the direction
  // of the straight part of the gorge, not a point on the cut edge.
  const depth = basis || n === 20 || drape ? 1.75 : n === 18 ? 1.5 : 2;
  const gorgeGuide = down(high, depth);
  const guideId: Record<number, number> = {
    13: 44,
    16: 39,
    17: 46,
    18: 42,
    19: 42,
    20: 42,
    21: 46,
    22: 41,
    23: 41,
    24: 43,
    28: 49,
    29: 60,
    30: 54,
    31: 55,
    60: 42,
  };
  if (guideId[n])
    front(
      guideId[n]!,
      gorgeGuide,
      guideId[n] + ' from ' + neckId + ' equals ' + (depth === 1.75 ? '1¾' : depth === 1.5 ? '1½' : '2') + 'ins.',
      'Square down for the direction of the gorge.',
    );
  // Estimated handles. Leave the shoulder nearly plumb, ease into
  // the gorge direction and keep the last stretch nearly straight.
  const first = right(down(high, squareNeck ? 1.35 : depth * 0.77), 0.09);
  const last = squareNeck ? left(up(frontNeck, 0.32), 1.55) : lerp(frontNeck, gorgeGuide, 0.64);
  const top = curve(first, last, frontNeck);
  const neckReturn = curve(last, first, high);
  const peaked = db || n === 19 || tail || n === 16 || n === 17;
  const lapel =
    n === 21
      ? front(
          47,
          along(frontNeck, gorgeGuide, -2.5),
          '47 from 42 equals 2½ins.',
          'Continue along the gorge line to the roll collar corner.',
        )
      : n === 25
        ? front(42, right(frontNeck, 2), '42 from 39 equals 2ins.', 'Extend horizontally at the front neck.')
        : right(
            up(frontNeck, peaked ? 2 : -0.7),
            n === 18 || n === 20 ? 2.65 : n === 19 ? 1.55 : peaked ? 1.8 : 2.2,
          );
  const arm = curve(right(down(tip, 1), 0.9), up(pitch, 1.1), pitch);
  const backArm = at(rear.x, chest.y / 2);
  const backHead = [neckCurve, line(shoulder), curve(left(down(shoulder, 1), 0.6), up(backArm, 1), backArm)];
  const backEnd = [line(backWaist), line(A), curve(left(up(A, 2), A.x * 0.65), down(O, 1.5), O)];
  const fromWaist = corp ? scye.x + m.waist / 4 : x;
  const intake = fromWaist - backWaist.x - m.waist / 2 - (tail ? 2.5 : drape ? 3.75 : 3);
  if (!blouse && n !== 25) {
    const waistIds: Record<number, number> = {
      13: 32,
      16: 28,
      17: 34,
      18: 31,
      19: 31,
      20: 31,
      21: 32,
      22: 31,
      23: 30,
      24: 31,
      28: 36,
      29: 34,
      30: 28,
      31: 34,
      60: 29,
    };
    const id = waistIds[n]!;
    if (corp) {
      const projection = n === 17 ? 28 : n === 29 ? 32 : 31;
      front(
        projection,
        at(scye.x, y),
        n === 17
          ? 'Square from 13 to 28 on the waistline'
          : n === 29
            ? '32 is squared from 13.'
            : 'Square from 13 to 31.',
        'Square down from the front of the armhole.',
      );
      front(
        projection + 1,
        at(fromWaist, y),
        n === 17
          ? '29 from 28 equals one-fourth of the waist measure.'
          : n === 29
            ? '33 from 32 equals one-fourth of waist.'
            : '32 from 31 equals one-fourth of waist.',
        'Carry a quarter waist forward for the larger figure.',
      );
    }
    const quote =
      n === 16
        ? 'Measure the waist from 5 to 28, half waist plus 3ins.'
        : n === 17
          ? 'Measure up the waist from 29 to 34 and apply half waist plus 3ins.'
          : drape
            ? '29 from 4 equals half waist plus 3¾ins.'
            : id +
              ' from ' +
              (tail && n !== 28 ? 4 : n === 22 ? 6 : 5) +
              ' equals half waist plus ' +
              (tail ? '2½' : '3') +
              'ins.';
    front(
      id,
      at(n === 17 ? fromWaist - m.waist / 2 - 3 : fromWaist - intake, y),
      quote,
      n === 17
        ? 'Measure back from the extended front waist.'
        : 'Apply the waist and allowance from the centre back.',
    );
  }
  const guidePairs: [Point, Point][] = [
    [high, neckGuide],
    [neckGuide, frontNeck],
    ...(!squareNeck ? [[gorgeGuide, frontNeck] as [Point, Point]] : []),
    [O, hem],
    [chest, centre],
    [waist, at(x, y)],
    [rear, up(rear, -chest.y * 0.75)],
    [centre, at(x, hem.y)],
    [hip, at(x, hip.y)],
  ];
  if (tail) {
    // The back runs to the floor of the tail. The sidebody and the forepart
    // finish at the fashion waist and receive the separately cut skirt.
    const back = record(
      n === 29 || n === 31 ? 35 : 33,
      right(backWaist, scale / 8),
      n === 29
        ? '35 from 4 equals one-eighth of scale.'
        : n === 31
          ? '35 and 36 are each one-eighth scale from 4 and 5.'
          : n === 28
            ? '33 and 35 from 5 and 6 are each one-eighth scale.'
            : '33 and 34 from 4 and 5 equals one-eighth scale.',
      'Back width at natural waist.',
    );
    const backBase = at(back.x, hip.y);
    const style = at(A.x + scale / 8 + 1.75, chest.y);
    const division = right(rear, n === 28 ? 1.5 : 1.25);
    const split = up(division, 1);
    const sideTop = up(backArm, 0.25);
    const backTip = right(sideTop, 0.5);
    const sideWaist = right(back, intake * (n === 28 ? 0.5 : 2 / 3));
    const join = down(sideWaist, waist.y - hip.y + 0.5);
    const inner = right(sideWaist, division.x - style.x - (corp ? 0 : 0.75));
    const outer = right(inner, intake * (n === 28 ? 0.5 : 1 / 3));
    const lower = down(inner, 0.75),
      upper = down(outer, 0.75);
    const backId = n === 28 ? 35 : n === 30 ? 34 : 36;
    record(
      backId,
      backBase,
      n === 28
        ? '33 and 35 from 5 and 6 are each one-eighth scale.'
        : n === 29
          ? '36 from 5 equals 35 to 4.'
          : n === 30
            ? '33 and 34 from 4 and 5 equals one-eighth scale.'
            : '35 and 36 are each one-eighth scale from 4 and 5.',
      'Repeat the back width at fashion waist.',
    );
    record(
      n === 28 ? 34 : n === 30 ? 35 : 37,
      style,
      n === 28
        ? '34 from A equals 1¾in. more than 33 to 5.'
        : n === 29
          ? '37 from A is 1¾ins. more than 35 to 4.'
          : n === 30
            ? '35 from A equals 4 to 33 plus 1¾ins.'
            : '37 from A equals 4 to 35 plus 1¾ins.',
      'Width of the narrow back at chest level.',
    );
    const joinId = n === 28 ? 38 : n === 30 ? 37 : 39;
    record(
      joinId - 1,
      sideWaist,
      n === 28
        ? '37 from 33 equals half 36 to 15.'
        : n === 29
          ? '38 from 35 equals two-thirds of 33 to 34.'
          : n === 30
            ? '36 from 33 equals two-thirds of 28 to 15.'
            : '38 from 35 equals two-thirds of 34 to 32.',
      'Take the first part of the waist reduction between back and sidebody.',
      'sidebody',
    );
    record(
      joinId,
      join,
      n === 28
        ? '38 from 37 equals ½in. more than 33 to 35.'
        : n === 29
          ? '39 from 38 is ½in. more than 35 to 36.'
          : n === 30
            ? '36 to 37 is ½in. more than 33 to 34.'
            : '39 from 38 equals 35 to 36 plus ½in.',
      'Drop the sidebody half an inch below the fashion waist.',
      'sidebody',
    );
    const length = hip.y - hem.y + 0.5;
    const tailRoot = down(join, 9);
    const swing = left(tailRoot, (m.seat - m.chest) / 2);
    const seatId = n === 28 ? 54 : n === 29 ? 50 : n === 30 ? 47 : 48;
    record(
      seatId,
      tailRoot,
      n === 28 ? '54 from 38 square equals 9ins.' : seatId + ' from ' + joinId + ' equals 9ins.',
      'Seat line nine inches below skirt waist.',
      'skirt',
    );
    record(
      seatId + 1,
      swing,
      seatId + 1 + ' from ' + seatId + ' equals half the difference between chest and seat.',
      'Move towards the back by the seat increment.',
      'skirt',
    );
    const tailFoot = front(
      n === 28 ? 57 : n === 29 ? 53 : n === 30 ? 50 : 51,
      along(join, swing, length),
      n === 28
        ? 'Measure from 35 to the bottom edge of tail and apply from 38 to 57 plus ½in.'
        : n === 29
          ? '53 from 39 equals 5 to 6 plus ½in.'
          : n === 30
            ? '50 from 37 equals 3 to 6 plus ½in.'
            : '51 from 39 equals 5 to 6 plus ½in.',
      'Along the line through the seat opening.',
    );
    const sweepWidth = n === 31 ? 12 : dress ? scale / 3 : scale / 2 + 0.75;
    const sweepPoint = front(
      n === 28 ? 58 : n === 29 ? 54 : n === 30 ? 51 : 52,
      right(tailFoot, sweepWidth),
      n === 28
        ? '58 from 57 equals one-third scale.'
        : n === 29
          ? '54 from 53 equals one-third of scale.'
          : n === 30
            ? '51 from 50 equals half scale plus ¾in.'
            : '52 from 51 equals 12ins. for a guide.',
      'Tangent guide for the bottom edge.',
    );
    const extension = n === 31 ? 1.5 : n === 30 ? 0.5 : n === 29 ? 3.25 : 2.5;
    const corner = at(fromWaist + (dress ? -0.9 : 0.5), hip.y - extension);
    const closing = at(fromWaist + (dress ? 0.5 : 1.25), y + (n === 28 ? 2 : 1.5));
    const skirtStart = left(corner, dress ? (n === 28 ? scale / 3 - 0.25 : 7.5) : 0);
    const waistMid = lerp(lower, upper, 0.5);
    const dart = at(scye.x + 2.5, lerp(upper, corner, 0.6).y);
    mark(dart, up(right(dart, 0.75), 5), right(dart, n === 29 ? 0.5 : 0.25));
    piece(
      'back',
      O,
      ...backHead.slice(0, 2),
      curve(left(down(shoulder, 1), 0.55), up(backTip, 1), backTip),
      curve(left(backTip, 2.25), up(right(style, 0.5), 1), style),
      curve(down(left(style, 0.9), 2), up(back, 2), back),
      line(backBase),
      line(at(back.x, hem.y)),
      line(at(-0.75, hem.y)),
      line(at(-0.75, hip.y)),
      line(backHip),
      ...backEnd,
    );
    piece(
      'sidebody',
      sideTop,
      curve(left(sideTop, 2.25), up(style, 2), style),
      curve(down(style, 2), up(sideWaist, 2), sideWaist),
      line(join),
      line(lower),
      line(inner),
      line(right(split, 0.25)),
      curve(left(split, 1), down(sideTop, 2), sideTop),
    );
    piece(
      'forepart',
      high,
      line(tip),
      arm,
      curve(down(pitch, 2.4), down(split, 1.8), left(split, 0.25)),
      line(outer),
      line(upper),
      curve(right(upper, 3), up(left(corner, 4), 0.8), corner),
      line(closing),
      curve(right(up(closing, 5), 1.5), right(down(lapel, 2), 0.5), lapel),
      line(frontNeck),
      neckReturn,
    );
    const tailWidth = dress ? 1.75 : 0.25;
    const foot = right(tailFoot, tailWidth);
    piece(
      'skirt',
      join,
      curve(right(join, 3), up(waistMid, 0.25), down(skirtStart, 0.5)),
      curve(left(down(skirtStart, length * 0.48), dress ? 4 : 6), sweepPoint, foot),
      line(tailFoot),
      line(left(swing, 0.5)),
      line(join),
    );
    mark(join, swing, tailFoot, sweepPoint);
    mark(right(high, 1), closing);
    const count = dress ? 3 : 1;
    for (let i = 0; i < count; i++) buttons.push(at(fromWaist - (dress ? 2 : 0.125), closing.y - i * 2.25));
  } else if (blouse) {
    const pivot = front(
      32,
      down(right(chest, half / 3 + half / 4), 2.5),
      '32 from 9 equals 2½ins. for pivot scye.',
      'Underarm pivot on the vertical side line.',
    );
    const base = at(pivot.x, hem.y + 0.5);
    const lower = at(x, waist.y - 2.5);
    const edge = front(
      30,
      right(lower, 1.25),
      'Add 1¼ins. at 29 and 30 for the front edge.',
      'Extend the blouse front.',
    );
    piece(
      'back',
      O,
      ...backHead,
      curve(down(backArm, 3), left(up(pivot, 1.5), 1.5), pivot),
      line(base),
      line(hem),
      line(O),
    );
    piece(
      'forepart',
      high,
      line(tip),
      arm,
      curve(down(pitch, 2), right(up(pivot, 1.5), 1), pivot),
      line(base),
      line(edge),
      line(at(edge.x, frontNeck.y)),
      line(frontNeck),
      neckReturn,
    );
    const rect = (label: string, o: Point, w: number, h: number) =>
      piece(label, o, line(right(o, w)), line(down(right(o, w), h)), line(down(o, h)), line(o));
    const band = down(hem, 13);
    rect('waistband', band, m.waist / 2 + 0.5 + 1.25, 4.5);
    mark(right(band, m.waist / 2 + 0.5), down(right(band, m.waist / 2 + 0.5), 4.5));
    rect('cuff', down(band, 5.5), scale / 2 + 1.75, 4.5);
    const collar = right(high, 10),
      neckRun = runLength(O, [neckCurve]) + runLength(high, [top]) + 0.5;
    const end = down(collar, neckRun);
    piece(
      'collar',
      collar,
      line(right(collar, 3.5)),
      curve(right(down(collar, 3), 3.5), right(up(end, 1), 3.5), right(down(end, 1), 4)),
      line(end),
      line(collar),
    );
    // Diagram 26 sleeve is laid horizontally below the body. Distances toward the
    // cuff run to the left. The pivot is swept from both underside endpoints.
    const origin = at(x, hem.y - 10);
    const depth = dist(backArm, rear);
    const four = down(left(origin, depth + 0.25), 0.875);
    const five = up(four, 1.75);
    const six = up(origin, Math.sqrt(runLength(tip, [arm]) ** 2 - (depth - 1.5) ** 2));
    const seven = up(six, runLength(shoulder, [backHead[2]!]) + 0.25);
    const cuff = left(four, m.forearm! - 1);
    const eleven = up(cuff, 1);
    const thirteen = up(lerp(four, eleven, 0.5), 1);
    const fourteen = up(thirteen, 1.5),
      fifteen = up(eleven, 1.5);
    const eighteen = up(lerp(eleven, fifteen, 0.5), scale / 3 + 0.5);
    const nineteen = up(lerp(thirteen, fourteen, 0.5), scale / 3 + 2);
    const under = dist(backArm, rear) + dist(rear, scye) - 0.625;
    const twenty = up(five, Math.sqrt(under ** 2 - depth ** 2));
    const underTip = right(twenty, depth);
    const gusset = sweep(five, underTip, dist(left(scye, 0.625), pivot), dist(backArm, pivot));
    const crown = right(six, (runLength(tip, [arm]) + dist(shoulder, backArm) + under + 1.5) / 12);
    piece(
      'topsleeve',
      four,
      ...spline([four, left(origin, depth - 1.5), crown, seven]),
      ...spline([seven, nineteen, eighteen]),
      line(eleven),
      ...spline([eleven, thirteen, four]),
    );
    piece(
      'undersleeve',
      five,
      line(gusset),
      line(underTip),
      ...spline([underTip, nineteen, eighteen]),
      line(fifteen),
      ...spline([fifteen, fourteen, five]),
    );
    mark(
      at(scye.x, waist.y),
      up(at(scye.x, waist.y), 6),
      at(centre.x - 2, waist.y + 6),
      at(centre.x - 2, waist.y),
      at(scye.x, waist.y),
    );
  } else {
    const sw = backWaist.x + scale / 3 + (n === 25 ? 2 : n === 22 || drape ? 1 : 0.75);
    const sh = drape
      ? backHip.x + scale / 3 + 1.5
      : backHip.x +
        sw -
        backWaist.x +
        (n === 23 ? 1.5 : n === 24 ? 1 : n === 25 || n === 22 || drape ? 0.5 : 0.75);
    const take = n === 25 ? 0.75 : corp ? intake : (2 * intake) / 3;
    const overlap =
      n === 23 ? 2.25 : (m.seat - m.chest) / 2 + (n === 24 ? 0.5 : n === 25 ? 0 : drape ? -0.5 : -0.25);
    const backSide = at(sw, y),
      foreSide = at(sw + take, y);
    const bh = at(sh, hip.y),
      fh = left(bh, overlap);
    const swId: Record<number, number> = {
      13: 34,
      16: 29,
      17: 35,
      18: 32,
      19: 32,
      20: 32,
      21: 33,
      22: 32,
      23: 31,
      24: 32,
      25: 32,
      60: 31,
    };
    const id = swId[n]!;
    if (n !== 18)
      record(
        id,
        backSide,
        n === 25
          ? '32 from 6 equals one-third scale plus 2ins.'
          : n === 22
            ? '32 from 6 equals one-third scale plus 1in.'
            : drape
              ? '31 from 4 equals one-third scale plus 1in.'
              : id + ' from 5 equals one-third scale plus ¾in.',
        'Locate the side seam at the natural waist.',
      );
    if (!basis) {
      const extra = n === 23 ? '1½' : n === 24 ? '1' : n === 25 || n === 22 ? '½' : '¾';
      if (n !== 18)
        record(
          id + 1,
          bh,
          drape
            ? '32 from 5 equals one-third scale plus 1½ins.'
            : n === 25
              ? '33 from 5 equals 6 to 32 plus ½in.'
              : n === 22
                ? '33 from 5 equals 6 to 32 plus ½in.'
                : n === 19
                  ? '33 from 6 equals 5 to 32 plus ¾in.'
                  : id + 1 + ' from 6 is ' + extra + 'in. more than 5 to ' + id + '.',
          'Seat width of the back measured from centre back.',
        );
      front(
        id + 2,
        foreSide,
        n === 25
          ? '34 from 32 equals ¾in.'
          : drape
            ? '33 from 31 equals 29 to 30.'
            : n === 17
              ? 'Reduce the quantity shown at 5 to 34 from the sideseam at 35 to 37.'
              : n === 16
                ? '31 from 29 equals two-thirds of the quantity shown from 15 to 28.'
                : n === 23
                  ? '33 from 31 equals two-thirds of the quantity shown from 30 to 15.'
                  : n === 21
                    ? '35 from 33 equals two-thirds of 32 to 15.'
                    : n === 24
                      ? '34 from 32 equals two-thirds of the quantity shown from 31 to 5.'
                      : '34 from 32 equals two-thirds of the quantity shown from 31 to 15.',
        n === 24 ? 'Read 5 as 15 from the final third at 38.' : 'Locate the forepart side seam after suppression.',
      );
      front(
        id + 3,
        fh,
        n === 23
          ? '34 from 32 equals 2¼ins.'
          : n === 25
            ? '35 from 33 equals half the difference between chest and seat.'
            : drape
              ? 'Overlap at 32-34 half difference between chest and seat less ½in.'
              : n === 17
                ? 'Overlap at 38, half the difference between chest and seat less ¼in.'
                : id +
                  3 +
                  ' from ' +
                  (id + 1) +
                  ' equals half the difference between chest and seat ' +
                  (n === 24 ? 'plus ½in.' : 'less ¼in.'),
        'Move back from the side seam for the seat overlap.',
      );
    }
    const bb = at(sh, hem.y),
      fb = at(fh.x, hem.y);
    const centreHem = at(straight ? (backWaist.x * hem.y) / y : backHip.x, hem.y);
    const b = right(side, 0.25),
      f = left(side, 0.25);
    const backSlit =
      n === 24
        ? [line(up(bb, 6.5)), line(right(up(bb, 6.5), 1.25)), line(right(bb, 1.25)), line(bb)]
        : [line(bh), line(bb)];
    const vent =
      n === 23 ? [line(left(centreHem, 1.5)), line(left(up(centreHem, 12), 1.5)), line(up(centreHem, 12))] : [];
    piece(
      'back',
      O,
      ...backHead,
      line(side),
      line(b),
      curve(down(b, 4), up(backSide, 3), backSide),
      ...backSlit,
      line(centreHem),
      ...vent,
      ...(straight ? [line(O)] : [...(n === 23 ? [] : [line(backHip)]), ...backEnd]),
    );
    const slit =
      n === 24
        ? [line(up(fb, 6.5)), line(left(up(fb, 6.5), 1.25)), line(left(fb, 1.25)), line(fb)]
        : [line(fh), line(fb)];
    const stand = db ? 4 : n === 19 ? 0.5 : n === 25 ? 1.5 : basis ? 0 : 1.25;
    const rollHeight = n === 16 || n === 22 || n === 23 || n === 24 || drape ? 4 : 0;
    const breakPoint = at(fromWaist + stand, y + rollHeight);
    const bottom = at((corp ? fromWaist : x) + (db || n === 25 ? stand : 0), hem.y - 0.75);
    const square = db || n === 25 || basis;
    const edgeId: Record<number, number> = {
      16: 38,
      17: 48,
      18: 43,
      19: 43,
      20: 44,
      21: 43,
      22: 42,
      23: 42,
      24: 42,
      25: 40,
      60: 44,
    };
    if (!basis)
      front(
        edgeId[n]!,
        breakPoint,
        n === 18
          ? 'Add 4ins. at 43 and 44 for the front edge.'
          : n === 20
            ? 'Add 4ins. for the front edge at 44 and 45.'
            : n === 21
              ? 'Add 4ins. at 43 and 44 for front edge.'
              : n === 25
                ? 'Add 1½ins. for the front edge at 40 and 41.'
                : n === 19
                  ? 'Add ½in. for the front edge at 43.'
                  : 'Add 1¼ins. for the front edge at ' + edgeId[n]!,
        'Front extension at the lapel break. Break height is estimated from the plate.',
      );

    const edge = square
      ? [line(breakPoint)]
      : [curve(right(bottom, 1.5), at(breakPoint.x + 1, hip.y), breakPoint)];
    const frontRun = basis
      ? [line(at(x, frontNeck.y)), line(frontNeck)]
      : n === 21 || n === 25
        ? [
            curve(lerp(breakPoint, lapel, 0.35), down(right(lapel, n === 21 ? 1 : 0.2), 2.5), lapel),
            line(frontNeck),
          ]
        : [curve(right(up(breakPoint, 4), 0.75), right(down(lapel, 2), 0.75), lapel), line(frontNeck)];
    piece(
      'forepart',
      high,
      line(tip),
      arm,
      curve(down(pitch, 2.6), right(down(f, 2.5), 1.5), f),
      curve(down(f, 4), up(foreSide, 3), foreSide),
      ...slit,
      line(bottom),
      ...edge,
      ...frontRun,
      neckReturn,
    );
    if (!basis) mark(right(high, 1), breakPoint);
    const pocket = at(scye.x + 0.5, pocketY);
    const width = n === 22 || corp ? 7 : n === 25 ? 8 : 6.5;
    const slope = n === 23 || n === 24 ? 1 : 0;
    const a = down(left(pocket, width / 2), slope),
      z = up(right(pocket, width / 2), slope);
    if (!basis) {
      mark(a, z);
      const depth = n === 22 || n === 25 ? 8.5 : slope ? 2.25 : 0;
      if (depth) mark(a, down(a, depth), down(z, depth), z);
      if (n === 25 || n === 22) {
        const patch = right(scye, 1);
        mark(
          patch,
          right(patch, 5),
          down(right(patch, 5), n === 25 ? 5 : 3.5),
          down(patch, n === 25 ? 5 : 3.5),
          patch,
        );
      }
    }
    if (n !== 25) {
      const cut = left(scye, 2);
      const end = at(cut.x + 0.5, pocketY);
      if (intake > take)
        darts.push({
          tipUp: cut,
          tipDown: end,
          belly: at(cut.x + (intake - take) / 2, y),
          width: intake - take,
          underarm: true,
        });
      mark(cut, at(cut.x, y), end, at(cut.x + intake - take, y), cut);
    }
    if (!corp && n !== 22) {
      const dart = at(scye.x + (n === 25 ? 0 : 2.25), y);
      const depth = n === 25 ? 0.75 : n === 19 || n === 20 ? 0.5 : 0.25;
      const bottomTip = at(dart.x, drape ? hem.y - 0.5 : pocketY);
      darts.push({ tipUp: up(dart, 4), tipDown: bottomTip, belly: dart, width: depth, underarm: false });
      mark(up(dart, 4), left(dart, depth / 2), bottomTip, right(dart, depth / 2), up(dart, 4));
    }
    if (corp) {
      const slit = at(scye.x + 2.5, pocketY);
      mark(slit, at(slit.x, hem.y - 0.4), at(slit.x + Math.abs(fromWaist - x), hem.y - 0.4), slit);
    }
    if (!basis && n !== 25) {
      const count = n === 19 || n === 20 || n === 21 ? 1 : corp ? 2 : 3;
      for (let i = 0; i < count; i++) {
        buttons.push(at(fromWaist + (db ? 3 : 0), breakPoint.y - i * 4));
        if (db) buttons.push(at(fromWaist - 3, breakPoint.y - i * 4));
      }
    }
  }
  const points = Object.fromEntries(table.map((t) => [t.id, t.at]));
  const annotations = buildAnnotations(points, {
    labelled: Object.keys(points),
    guides: [],
    markings: marks,
    buttons,
    buttonDiameter: 0.7,
  });
  for (const [a, b] of guidePairs)
    annotations.push({ kind: 'guide', a: at(a.x, -a.y), b: at(b.x, -b.y), role: 'construction' });
  return {
    pieces,
    table,
    annotations,
    paths,
    buttons,
    darts,
    frontX: fromWaist,
    waistY: y,
    chestY: chest.y,
    pitch,
    backArm,
    high,
  };
}
