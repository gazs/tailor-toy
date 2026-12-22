import { jacketBackHead, jacketFrontScye, jacketPitch, STEP } from '../../cpg18/sbJacketSeams';
import type { Path, Point, Segment } from '../../../geom/types';
import type { Piece } from '../../../model/types';
import { makePiece } from '../../../model/scene';
import { evalCubic } from '../../../geom/bezier';
import { dist, lerp } from '../../../geom/vec';
import { crossingY, splitRunAt } from '../../../geom/split';
import { BREAST_WELT_HEIGHT, flapRun, jettedRun } from '../../pockets';
import { runLength, lengthTo, runPointAtLength } from '../../../geom/arclen';
import { along, at, down, up, left, right, normalTo } from '../../bookGeometry';
import type { DraftedPoint } from '../../registry';
import type { JacketMeasures } from '../../jacketMeasures';
import { buildAnnotations } from '../../annotations';
import { flipOutline } from '../../pieces';
import { spline } from '../../plateTrace';

export interface Measures extends JacketMeasures {
  scyeExtension?: number;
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
  let backFold: Point | undefined;
  let collarRoll: [Point, Point] | undefined;
  let patch:
    | {
        outline: Point[];
        flap?: Point[];
        breast?: Point[];
        breastFlap?: Point[];
        belt?: Point[];
        buckle?: Point[];
      }
    | undefined;
  let weltPockets: { hip: ReturnType<typeof jettedRun>; breast: Point[]; breastFlap?: boolean } | undefined;
  let gorgeDart: { mouthA: Point; mouthB: Point; tip: Point } | undefined;
  let showButton: Point | undefined;
  const buttons: Point[] = [];
  const darts: { tipUp: Point; tipDown: Point; belly: Point; width: number; underarm: boolean; legs?: [Point, Point] }[] = [];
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
  const hacking = n === 23, sideSlits = n === 24;
  const direct = n === 16 || hacking,
    peakedDb = n === 18 || n === 20,
    db = peakedDb || n === 21;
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
    ? at(n === 22 ? 0.75 * waist.y / hip.y : 0, waist.y)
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
        straight
          ? (backWaist.x * chest.y) / waist.y
          : (backWaist.x * (chest.y / 2)) / (waist.y - chest.y / 2),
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
      n === 22 ? 'Cut one whole back on the fold through O and 5.' : tail ? 'Centre back at fashion waist.' : 'Back seam at seat height.',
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
        n === 22 ? 'Centre back fold at chest height.' : 'Intersection of the back seam with the chest line, estimated from the waist suppression.',
      );
  }
  const halfDepth = record(
    blouse ? 4 : basis ? 8 : 7,
    lerp(O, chest, 0.5),
    blouse
      ? '4 is half O to 1.'
      : basis
        ? '8 is half O to 1.'
        : drape
          ? '7 is half O to A.'
          : '7 is half O to 1.',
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
  const widthAdd = n === 18 ? (m.scyeExtension ?? 3) : n === 22 ? 2.75 : n === 25 ? 2.5 : 3;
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
    n === 18
      ? `Using ${widthAdd}″. Page 46 prints 2″, giving A–21 of 7¼″ at 36 chest. The engraving and Diagrams 13, 14 and 20 support 3″, giving 8¼″.`
      : 'One third and one quarter from the back, then the printed extension. Read the repeated A on 22 and 1 on 25 as 11 by the order on the plate.',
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
  record(
    rearId + (upperFirst ? 4 : 3),
    down(station, 0.75),
    pair,
    'Lower guide towards the forepart shoulder.',
  );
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
  // On p. 57 B lies about 35% across 10–25, on the hollow of the shoulder.
  const backShoulder = hacking
    ? { p0: neck, c1: down(lerp(neck, shoulder, 1 / 3), 0.625),
        c2: down(lerp(neck, shoulder, 2 / 3), 0.25), p3: shoulder }
    : undefined;
  const backCrossing = backShoulder ? evalCubic(backShoulder, 0.35) : lerp(neck, shoulder, 0.5);
  const shoulderGuide = hacking ? down(station, 0.75) : guide;
  if (hacking)
    front(26, along(high, shoulderGuide, shoulderSpan), '26 from 19 equals 10 to 25 less ⅜in.',
      'Measure along the guide from 19 towards 24. Swing this radius to 27.');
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
    hacking ? 'Intersect the arc through 26 from 19 with the remaining overshoulder from 13.' : direct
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
      hacking ? 'Estimate 35% across the curved shoulder from 10 towards 25 on p. 57.' : 'Guessed halfway along the back shoulder.',
    );
  const pitch = up(scye, 1.5);
  if (n !== 31)
    front(
      tipId + 1,
      pitch,
      tipId + 1 + ' from ' + thirteen + ' equals 1½ins.',
      'Raise the turning point on the front scye line.',
    );
  // On 25 the seam itself is at 31. Share the net step about it.
  const sportsSeam =
    n === 25
      ? front(
          31,
          up(front(30, right(rear, 1), '30 from 21 equals 1in.', 'Forward on the breast line.'), 1.5),
          '31 from 30 equals 1½ins.',
          'Raise the side seam head.',
        )
      : undefined;
  const side = sportsSeam
    ? left(sportsSeam, STEP)
    : up(rear, n === 17 || n === 19 || n === 20 || n === 21 || n === 23 ? 2.25 : 2);
  const y = waist.y,
    x = centre.x;
  const pocketY =
    n === 25
      ? waist.y - 3.75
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
      guideId[n] +
        ' from ' +
        neckId +
        ' equals ' +
        (depth === 1.75 ? '1¾' : depth === 1.5 ? '1½' : '2') +
        'ins.',
      'Square down for the direction of the gorge.',
    );
  // Estimated handles. Leave the shoulder nearly plumb, ease into
  // the gorge direction and keep the last stretch nearly straight.
  let first = right(down(high, squareNeck ? 1.35 : depth * 0.77), 0.09);
  let last = squareNeck ? left(up(frontNeck, 0.32), 1.55) : lerp(frontNeck, gorgeGuide, 0.64);
  const sportsNeck =
    n === 25
      ? front(
          43,
          along(neckGuide, scye, 3),
          '43 from 38 equals 3ins.',
          'Measure towards 13 on the engraved diagonal.',
        )
      : undefined;
  if (sportsNeck) {
    // Pass through 43 halfway round to leave a longer sweep into 39. Adjust only
    // the length of the vertical and horizontal tangent handles.
    const t = 0.5;
    first = down(high, 1.5);
    last = left(frontNeck, 1.5);
    const q = evalCubic({ p0: high, c1: first, c2: last, p3: frontNeck }, t);
    first = up(first, (sportsNeck.y - q.y) / (3 * t * (1 - t) ** 2));
    last = right(last, (sportsNeck.x - q.x) / (3 * t ** 2 * (1 - t)));
  }
  // 41 sets the gorge direction. Carry it another ¾″ to the peak notch.
  const peakId = n === 20 ? 43 : 45;
  const notch = peakedDb
    ? front(peakId, along(frontNeck, gorgeGuide, -0.75), peakId + ' from 41 equals ¾in.', 'Continue the gorge to the notch.')
    : frontNeck;
  const top = curve(first, last, notch);
  const neckReturn = curve(last, first, high);
  if (db || n === 19 || n === 22 || hacking || sideSlits) {
    // Walk back from the notch on the actual neckline.
    const onNeck = (d: number) => runPointAtLength(notch, [neckReturn], d);
    const distance = hacking || sideSlits ? 1 : n === 19 ? 2 : n === 18 ? 1.75 : 1.5;
    const mouth = sideSlits
      ? front(45, onNeck(distance), '45 from 41 equals 1in.', 'Walk back along the gorge. Estimate a ¼″ mouth and 3″ length from p. 59.')
      : hacking
      ? front(44, onNeck(distance), '44 from 40 equals 1in.', 'Walk back along the gorge. Estimate a ¼″ mouth and 3¼″ length.')
      : n === 22
      ? front(44, onNeck(distance), '44 from 40 equals 1½ins.', 'Walk back along the gorge. Estimate a ¼″ mouth and 2½″ depth from p. 55.')
      : n === 19
      ? front(45, onNeck(distance), '45 from 41 equals 2ins.', 'Walk back along the gorge. Estimate a ¼″ mouth and 2¾″ depth from p. 49.')
      : n === 21
        ? front(48, onNeck(distance), '48 from 42 equals 1½ins.', 'Walk back along the gorge. Estimate a ¼″ mouth and 1½″ depth on p. 53.')
        : front(47, onNeck(distance), n === 20 ? '47 from 41 equals ¾in.' : '47 from 41 equals 1in. for the gorge cut.',
          'Back along the gorge. Estimate a ¼″ mouth and 3¼″ length from the plate.');
    const a = onNeck(distance + 0.125), b = onNeck(distance - 0.125);
    const inward = normalTo(a, b, mouth, scye);
    const length = sideSlits ? 3 : n === 22 ? 2.5 : n === 19 ? 2.75 : n === 21 ? 1.5 : 3.25;
    gorgeDart = { mouthA: a, mouthB: b, tip: at(mouth.x + length * inward.x, mouth.y + length * inward.y) };
    mark(a, gorgeDart.tip, b);
  }
  const peaked = (db && n !== 21) || n === 19 || tail || n === 16 || n === 17;
  const lapel =
    sideSlits ? along(frontNeck, gorgeGuide, -2.375) : n === 22 || hacking ? along(frontNeck, gorgeGuide, -2.125) : n === 21
      ? front(
          47,
          along(frontNeck, gorgeGuide, -2.5),
          '47 from 42 equals 2½ins.',
          'Continue along the gorge line to the roll collar corner.',
        )
      : n === 25
        ? front(42, along(frontNeck, up(right(frontNeck, 2), 0.125), 2), '42 from 39 equals 2ins.', 'Estimate the slight rise to 42 from p. 61.')
        : right(
            up(frontNeck, peaked ? 2 : -0.7),
            peakedDb ? 2.65 : peaked ? 1.8 : 2.2,
          );
  let armEnd = 3;
  const arm = curve(right(down(tip, 1), 0.9), up(pitch, 1.1), pitch);
  const backArm = at(rear.x, chest.y / 2);
  const backHead = [neckCurve, backShoulder ? curve(backShoulder.c1, backShoulder.c2, shoulder) : line(shoulder), jacketBackHead(shoulder, backArm)];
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
  if (hacking) guidePairs.push([high, shoulderGuide], [A, backCrossing]);
  if (sportsNeck) guidePairs.push([neckGuide, scye]);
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
    const nine = at(pivot.x, chest.y);
    // D26 shows the ordinary round through 9 above the pivot. Keep that
    // round down to P, then extend the cut to 32 for the pivot sleeve.
    const normalScye = jacketFrontScye(tip, pitch, nine, right(side, 2 * STEP));
    const P = front(
      'P',
      jacketPitch(normalScye, pitch),
      'Start of the underscye.',
      'Use the Diagram 15 pitch on the round through 9, above the pivot.',
    );
    const upperArm = splitRunAt(normalScye, crossingY(normalScye, P.y)!).before;
    armEnd = 2 + upperArm.length;
    front(25, at(nine.x, waist.y), 'Square from 9 to 25 and 26.', 'Carry the side line through the waist.');
    const base = front(
      26,
      at(nine.x, hem.y + 0.5),
      'Square from 9 to 25 and 26.',
      'Meet the level front hem at the side.',
    );
    const extension = 'Add 1¼ins. at 29 and 30 for the front edge.';
    const stand = front(29, right(centre, 1.25), extension, 'Extend from centre front at chest level.');
    const edge = front(30, at(stand.x, base.y), extension, 'Extend the blouse front at the hem.');
    const corner = front(
      31,
      right(frontNeck, 1.5),
      '31 from 28 equals 1½ins.',
      'Join the neck extension to 29.',
    );
    front(
      33,
      along(neckGuide, nine, scale / 6),
      '33 from 27 equals one-sixth scale.',
      'Measure on the diagonal towards point 9.',
    );
    guidePairs.push([nine, base], [neckGuide, nine], [neckBase, high], [scye, pitch], [centre, stand]);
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
      ...upperArm,
      line(pivot),
      line(base),
      line(edge),
      line(stand),
      line(corner),
      line(frontNeck),
      neckReturn,
    );
    const rect = (label: string, o: Point, w: number, h: number) =>
      piece(label, o, line(right(o, w)), line(down(right(o, w), h)), line(down(o, h)), line(o));
    // The small pieces and sleeve each restart the numbering on p.63.
    const station = (prefix: string, part: string) => (id: string | number, point: Point, rule: string) =>
      record(prefix + id, point, rule, 'Diagram 26, ' + part + '. ' + rule, part);
    const c = station('C', 'collar');
    const collar = c('O', down(right(O, 5.5), 6.5), 'Centre back of collar.');
    const neckRun = runLength(O, [neckCurve]) + runLength(high, [top]) + 0.5;
    const end = c(1, down(collar, neckRun), 'Half neckline plus ½in.');
    const inset = c(2, left(end, 0.5), 'Set back ½in. from 1.');
    const roll = c(3, left(collar, 1.5), 'Stand 1½ins. from O.');
    const fall = c(4, left(roll, 2), 'Fall 2ins. from 3.');
    const point = c(
      5,
      along(inset, down(left(inset, 3), 1), 3.5),
      'Measure 3½ins. from 2 towards the collar point.',
    );
    // The small V just inside C2 is drawn but not dimensioned on p.63.
    // End the roll at its apex so the short return to C2 stays free.
    const notch = up(left(inset, 0.375), 0.125);
    collarRoll = [roll, notch];
    guidePairs.push(collarRoll, [collar, end], [end, inset]);
    piece(
      'collar',
      collar,
      line(fall),
      curve(down(fall, 3), up(point, 2), point),
      line(notch),
      line(inset),
      curve(right(up(inset, 2), 0.5), down(collar, 3), collar),
    );

    const sleeve = station('S', 'topsleeve');
    const underside = station('S', 'undersleeve');
    const origin = sleeve('O', at(x + 0.75, hem.y - 9.5), 'Square the sleeve below the blouse.');
    const depth = dist(backArm, rear);
    const one = sleeve(1, left(origin, depth), 'Transfer the depth from 17 to 16.');
    const two = sleeve(2, right(one, 1.5), 'Move 1½ins. towards O from 1.');
    const three = sleeve(3, left(one, 0.25), 'Extend ¼in. beyond 1.');
    const four = sleeve(4, down(three, 0.875), 'Drop ⅞in. from 3.');
    const five = underside(5, up(four, 1.75), 'Raise 1¾ins. from 4.');
    const frontRun = lengthTo(normalScye, pitch);
    const backRun = runLength(shoulder, [backHead[2]!]);
    const six = sleeve(
      6,
      up(origin, Math.sqrt(frontRun ** 2 - dist(two, origin) ** 2)),
      'Swing the front scye 24–23 from 2 to the upright.',
    );
    const seven = sleeve(7, up(six, backRun + 0.25), 'Back scye 21–17 plus ¼in. above 6.');

    const under = runLength(backArm, [
      curve(down(backArm, 3), left(nine, 1.5), nine),
      curve(right(nine, 1), left(down(P, 0.5), 0.35), P),
    ]);
    const radius = (frontRun + backRun + under + dist(P, pitch)) / 12;
    const eight = sleeve(8, up(origin, radius), 'One-twelfth of the scye above O.');
    const crown = sleeve(9, right(six, radius), 'Transfer O–8 to the right of 6.');
    const cuff = sleeve(10, left(four, m.forearm! - 1), 'Forearm less 1in. from 4.');
    const eleven = sleeve(11, down(cuff, 1), 'Drop 1in. from 10.');
    const twelve = sleeve(12, lerp(four, eleven, 0.5), 'Bisect 4–11.');
    const thirteen = sleeve(13, up(twelve, 1), 'Raise 1in. from 12.');
    const fourteen = underside(14, up(thirteen, 1.5), 'Raise 1½ins. from 13.');
    // The engraving has one straight wrist edge. Its slope is estimated.
    const wrist = left(up(eleven, 6), 1.5);
    const fifteen = underside(15, along(eleven, wrist, 1.5), 'Measure 1½ins. along the wrist from 11.');
    const sixteen = sleeve(16, lerp(eleven, fifteen, 0.5), 'Bisect 11–15.');
    const seventeen = sleeve(17, lerp(thirteen, fourteen, 0.5), 'Bisect 13–14.');
    const eighteen = sleeve(
      18,
      along(sixteen, fifteen, scale / 3 + 0.5),
      'One-third scale plus ½in. on the slanted wrist.',
    );
    const nineteen = sleeve(19, up(seventeen, scale / 3 + 2), 'One-third scale plus 2ins. from 17.');
    const twenty = underside(
      20,
      up(origin, five.y - origin.y + Math.sqrt(under ** 2 - (origin.x - five.x) ** 2)),
      'Swing the underscye P–17 from 5 to the upright.',
    );
    // Order the centres so the crossing falls outside the sleeve.
    const gusset = underside(
      21,
      sweep(twenty, five, dist(backArm, pivot), dist(P, pivot)),
      'Intersect the sweeps from 20 and 5 using 17–32 and P–32.',
    );
    const outer = underside(22, along(gusset, five, -0.25), 'Extend the seam by ¼in. at 21.');
    const inner = underside(23, along(gusset, twenty, -0.25), 'Extend the other seam by ¼in. at 21.');
    guidePairs.push(
      [origin, seven],
      [origin, three],
      [four, five],
      [two, six],
      [six, crown],
      [four, cuff],
      [twelve, nineteen],
      [cuff, eleven],
      [eleven, eighteen],
      [five, twenty],
      [twenty, gusset],
      [five, gusset],
    );
    piece(
      'topsleeve',
      four,
      ...spline([four, two, eight, crown, seven]),
      ...spline([seven, nineteen, eighteen]),
      line(eleven),
      ...spline([eleven, thirteen, four]),
    );
    piece(
      'undersleeve',
      five,
      line(inner),
      line(outer),
      line(twenty),
      ...spline([twenty, nineteen, eighteen]),
      line(fifteen),
      ...spline([fifteen, fourteen, five]),
    );

    const w = station('W', 'waistband');
    const fold = w('O', down(right(hem, 2), 16.25), 'Centre back fold at the bottom of the band.');
    const button = w(1, right(fold, m.waist / 2 + 0.5), 'Half waist plus ½in. from O.');
    const endBand = w(2, right(button, 1.25), 'Extend the stand by 1¼ins.');
    const upper = w(3, up(endBand, 4.5), 'Cut the band 4½ins. wide.');
    const band = w(4, up(fold, 4.5), 'Cut the fold 4½ins. wide.');
    piece('waistband', band, line(upper), line(endBand), line(fold), line(band));
    mark(button, up(button, 4.5));
    rect('cuff', at(nineteen.x - 4, origin.y + 6.25), (m.cuff ?? 9) + 1.75, 4.5);
    // The plate gives no dimensions for the patch or its double scallop.
    const l = scye.x + 0.25,
      r = centre.x - 2,
      bottom = waist.y;
    const mouth = bottom + 6.5;
    const outline = [
      at(l, mouth),
      at(r, mouth),
      at(r, bottom + 0.5),
      at(r - 0.15, bottom + 0.15),
      at(r - 0.5, bottom),
      at(l + 0.5, bottom),
      at(l + 0.15, bottom + 0.15),
      at(l, bottom + 0.5),
    ];
    const flap = outline.slice(0, 2);
    for (let i = 0; i <= 20; i++)
      flap.push(at(r - ((r - l) * i) / 20, mouth - 2 + 0.35 * Math.abs(Math.sin((i * Math.PI) / 10))));
    patch = { outline, flap };
    mark(...outline, outline[0]!);
    mark(...flap.slice(2));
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
    if (n === 18) {
      record(32, backSide, '(Diagram 18)', 'Use one-third scale plus ¾″ from 5 as in Diagram 20.');
      record(33, bh, '(Diagram 18)', 'Allow ¾″ more than 5–32 from 6 as in Diagram 20.');
    } else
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
        n === 24
          ? 'Read 5 as 15 from the final third at 38.'
          : n === 19
            ? 'Use the printed two-thirds (about ⅞″ at the example size). The engraving shows about ⅝″ between 32 and 34.'
            : 'Locate the forepart side seam after suppression.',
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
    // On p. 59 the folds run through 33 and 35, widening another
    // ¼″ and ½″ respectively over the example's last 4½″.
    const drop = hip.y - hem.y, backSlope = 1 / 18, foreSlope = -1 / 9;
    const bb = at(sh + (sideSlits ? drop * backSlope : hacking ? 0.375 : 0), hem.y),
      fb = at(fh.x + (sideSlits ? drop * foreSlope : hacking ? -0.75 : 0), hem.y);
    if (sideSlits) {
      record(30, side, '30 from 21 equals 2ins.', 'Raise the back end of the half-inch step.');
      front(36, fb, 'Shape the bottom edge run from 36 to 18.', 'Continue the slit fold through 35.');
      front(44, right(high, 1), '44 from 20 equals 1in.', 'Draw the crease from 44 to 42.');
    }
    if (hacking) record(29, side, '29 from 20 equals 2¼ins.', 'Raise the back end of the half-inch step.');
    if (hacking) front(35, fb, 'Shape the bottom edge run from 35 to 18.', 'Continue the flare below 34.');
    const centreHem = hacking ? hem : at(straight ? (backWaist.x * hem.y) / y : backHip.x, hem.y);
    if (n === 22) backFold = centreHem;
    // The half-inch flat is divided between the two pieces at the side seam.
    const seamHead = right(side, STEP);
    const cut = left(scye, n === 25 ? 2.5 : 2);
    const round = jacketFrontScye(tip, pitch, cut, right(seamHead, STEP));
    armEnd = 1 + round.segments.length;
    front(
      'P',
      jacketPitch(round, pitch),
      'Diagram 15, pitch P.',
      '⅝in. behind the upright on the lower armhole.',
    );
    // Use the same tangent either side of the seat, easing out of the waist.
    function skirtSide(w: Point, seat: Point, foot: Point) {
      return [curve(down(w, 2.5), along(seat, foot, -3), seat), line(foot)];
    }
    function slitAllowance(w: Point, foot: Point, slope: number) {
      const tack = right(up(foot, 6.5), -6.5 * slope);
      const width = Math.sign(slope) * 1.25;
      mark(tack, foot);
      return [curve(down(w, 2), along(tack, foot, -2), tack),
        line(right(tack, width)), line(right(foot, width)), line(foot)];
    }
    const backSlit = hacking ? skirtSide(backSide, bh, bb) :
      n === 24
        ? slitAllowance(backSide, bb, backSlope)
        : [line(bh), line(bb)];
    const vent: Segment[] = [];
    if (hacking) {
      const tack = record(45, lerp(backWaist, backHip, 2 / 9), '(Diagram 23)',
        'Estimate 2″ below 5 on the centre seam. Raise the outer corner ⅜″.');
      vent.push(line(left(centreHem, 1.5)), line(up(left(tack, 1.5), 0.375)), line(tack));
    }
    piece(
      'back',
      O,
      ...backHead,
      sportsSeam ? curve(down(backArm, 1.5), left(up(side, 0.25), 0.5), side) : line(side),
      line(seamHead),
      curve(down(seamHead, 4), up(backSide, 3), backSide),
      ...backSlit,
      line(centreHem),
      ...vent,
      ...(straight ? [line(O)] : [...(n === 23 ? [] : [line(backHip)]), ...backEnd]),
    );
    const slit = hacking ? skirtSide(foreSide, fh, fb) :
      n === 24
        ? slitAllowance(foreSide, fb, foreSlope)
        : [line(fh), line(fb)];
    const stand = db ? 4 : n === 19 ? 0.5 : n === 25 ? 1.5 : basis ? 0 : 1.25;
    const highBreak = n === 16 || n === 22 || drape;
    const rollHeight = sideSlits ? 1.25 : hacking ? 1.875 : n === 21 ? -1.25 : n === 20 ? -0.75 : highBreak ? 4 : 0;
    const breakPoint = n === 25 ? right(centre, stand) : at(fromWaist + stand, y + rollHeight);
    // The blazer quarter turns 2″ short of 18 on the 36–18 hem line.
    const hemGuide = at(x, hem.y - 0.75);
    const bottom = sideSlits ? along(hemGuide, fb, 1.5) : hacking ? along(hemGuide, fb, 2.375) : n === 22 ? along(hemGuide, fb, 2) : n === 19 ? at(x - 2.25, hem.y - 0.75) : at((corp ? fromWaist : x) + (db || n === 25 ? stand : 0), hem.y - 0.75);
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
        n === 25
          ? 'Forward from 14 on the breast line.'
          : 'Front extension at the lapel break. Break height is estimated from the plate.',
      );

    if (n === 25) {
      front(36, fb, 'Shape the bottom edge run from 36 to 18.', 'Drop from 35 to the bottom line.');
      front(41, bottom, 'Add 1½ins. for the front edge at 40 and 41.', 'Carry the stand forward from 18.');
    }
    if (n === 18) {
      front(44, bottom, 'Add 4ins. at 43 and 44 for the front edge.', 'Carry the front edge forward from 18.');
      front(46, right(high, 1), '46 from 20 equals 1in.', 'Draw the roll line down to 43.');
    }
    if (n === 20) {
      record(30, side, '30 from 21 equals 2¼ins.', 'Raise the back end of the half-inch step.');
      front(36, fb, 'Shape the bottom edge run from 18 to 36.', 'Square down from 35 to the bottom line.');
      front(45, bottom, 'Add 4ins. for the front edge at 44 and 45.', 'Carry the stand forward from 18.');
      front(46, right(high, 1), '46 from 20 equals 1in.', 'Draw the crease from 46 to 44.');
    }
    if (n === 21) {
      record(31, side, '31 from 22 equals 2¼ins.', 'Raise the back end of the half-inch step.');
      front(37, fb, 'Shape the bottom edge run from 37 to 18.', 'Square down from 36 to the hem.');
      front(44, bottom, 'Add 4ins. at 43 and 44 for front edge.', 'Extend the level hem from 18.');
      front(45, right(high, 1), '45 from 21 equals 1in.', 'Draw the crease from 45 to 43.');
    }
    // On p. 49 the quarter turns well before 18 and runs plumb into 43.
    if (n === 19) front(44, right(high, 1), '44 from 20 equals 1in.', 'Draw the crease from 44 to 43.');
    if (hacking) front(43, right(high, 1), '43 from 19 equals 1in.', 'Draw the crease from 43 to 42.');
    if (n === 22) {
      front(36, fb, 'Mark the bottom edge run from 36 to 18.', 'Square down from 35 to the bottom line.');
      front(43, right(high, 1), '43 from 20 equals 1in.', 'Draw the crease from 43 to 42.');
    }
    // The quarter just clears 17. Turn tightly at the hem and ease
    // into the straight stand at the upper button.
    const edge = sideSlits
      ? [curve(along(bottom, hemGuide, 1.625), down(breakPoint, 10), breakPoint)]
      : hacking
      ? [curve(along(bottom, hemGuide, 1.5), at(breakPoint.x, hip.y + 0.5), breakPoint)]
      : n === 22
      ? [curve(along(bottom, hemGuide, 2.5), at(breakPoint.x, hip.y), at(breakPoint.x, y)), line(breakPoint)]
      : n === 19
      ? [curve(at(breakPoint.x, bottom.y), at(breakPoint.x, hip.y), breakPoint)]
      : square
        ? [line(breakPoint)]
        : [curve(right(bottom, 1.5), at(breakPoint.x + 1, hip.y), breakPoint)];
    // Round just the last ⅛″ of each edge, retaining the straight peak-to-notch line.
    function tuxedoPeak() {
      const handle = right(down(lapel, 2), 0.625);
      const outer = along(lapel, handle, 0.125);
      const inner = along(lapel, notch, 0.125);
      return [
        curve(up(breakPoint, 5), handle, outer),
        curve(lerp(outer, lapel, 2 / 3), lerp(inner, lapel, 2 / 3), inner),
        line(notch),
      ];
    }
    const frontRun = sideSlits
      ? [curve(right(up(breakPoint, 4), 0.5), right(down(lapel, 2.75), 0.5), lapel), line(notch)]
      : hacking
      ? [curve(up(breakPoint, 4), right(down(lapel, 4), 0.25), lapel), line(notch)]
      : n === 22
      ? [curve(right(up(breakPoint, 3.5), 0.5), down(lapel, 3), lapel), line(notch)]
      : n === 20 ? tuxedoPeak() : basis
      ? [line(at(x, frontNeck.y)), line(frontNeck)]
      : n === 19
        ? [curve(right(up(breakPoint, 4), 0.875), right(down(lapel, 2), 0.375), lapel), line(notch)]
        : n === 25
          ? [
              // Leave 40 plumb and ease out over the chest. Continue the
              // neck tangent through 39 into the slight rise at 42.
              curve(up(breakPoint, 2.25), right(down(lapel, 2.25), 0.25), lapel),
              curve(down(left(lapel, 2 / 3), 0.08), right(frontNeck, 2 / 3), frontNeck),
            ]
          : n === 21
            ? [curve(right(up(breakPoint, 3.5), 2.75), right(down(lapel, 6), 2.5), lapel), line(frontNeck)]
            : [curve(n === 18 ? up(breakPoint, 5) : right(up(breakPoint, 4), 0.75), right(down(lapel, 2), 0.75), lapel), line(notch)];
    const centreBottom = left(bottom, stand);
    piece(
      'forepart',
      high,
      line(tip),
      ...round.segments,
      line(seamHead),
      curve(down(seamHead, 4), up(foreSide, 3), foreSide),
      ...slit,
      // Ease the drop between 36 and 18, then run level across the stand.
      ...(n === 20 || n === 21
        ? [curve(right(fb, 4), left(centreBottom, 4), centreBottom)]
        : n === 25 ? [line(centreBottom)] : []),
      line(bottom),
      ...edge,
      ...frontRun,
      neckReturn,
    );
    if (!basis && n !== 25) mark(right(high, 1), breakPoint);
    // p. 58 says ½″ forward, but the engraved mouth centres directly
    // below 13. Keep the printed drop and measure 6½″ along the slope.
    const pocket = at(scye.x + (sideSlits ? 0 : hacking ? -0.25 : 0.5), pocketY);
    const width = corp ? 7 : 6.5;
    const slope = hacking ? 0.625 : sideSlits ? 1 : 0;
    const halfRun = sideSlits ? Math.sqrt((width / 2) ** 2 - slope ** 2) : width / 2;
    // Parallel to 36–18, with the front jet end ½″ beyond the chest dart.
    const tuxedo = n === 20 || n === 21;
    const dartX = scye.x + (n === 25 ? 0 : n === 21 ? 2.75 : 2.25);
    const z = tuxedo ? at(dartX + 0.5, pocketY) : up(right(pocket, halfRun), slope);
    const a = tuxedo
      ? along(z, at(z.x + fb.x - centreBottom.x, z.y + fb.y - centreBottom.y), width)
      : down(left(pocket, halfRun), slope);
    let underarmEnd = at(cut.x + 0.5, pocketY);
    if (n === 22) {
      // Keep the mouth as the first edge for the pocket texture. Round
      // the two lower corners on both the paper and the fitted patch.
      function roundedPatch(back: Point, fore: Point, l: Point, r: Point) {
        const ring = [back, fore];
        for (const [from, corner, to] of [[fore, r, l], [r, l, back]] as const) {
          const start = along(corner, from, 0.875), end = along(corner, to, 0.875);
          for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            ring.push(lerp(lerp(start, corner, t), lerp(corner, end, t), t));
          }
        }
        mark(...ring, back);
        return ring;
      }
      const mid = at(scye.x, pocketY);
      const rear = up(left(mid, 3.5), 0.125), forward = down(right(mid, 3.5), 0.125);
      const outline = roundedPatch(rear, forward, left(down(rear, 8.5), 0.5), left(down(forward, 8.5), 0.5));
      // Scale the p. 55 silhouette to its 5″ mouth. The foot drops only
      // ⅛″ across the patch, while the opening drops a full inch.
      const breastBack = up(left(neckBase, 2), 0.5);
      const breastFront = down(right(neckBase, 3), 0.5);
      const foot = left(down(breastBack, 6), 0.375);
      const breast = roundedPatch(breastBack, breastFront, foot, down(right(foot, 5), 0.125));
      patch = { outline, breast };
      underarmEnd = lerp(rear, forward, (underarmEnd.x - rear.x) / (forward.x - rear.x));
    } else if (hacking || sideSlits) {
      const hip = flapRun({ back: a, front: z }, { depth: 2.25, sides: 'plumb', backKick: 0.25, frontRound: 0 });
      // D24 shows a 40-pixel flap at 23 pixels/inch, its upper
      // forward corner level with the breast line.
      const height = sideSlits ? 1.75 : BREAST_WELT_HEIGHT;
      const back = sideSlits ? down(right(scye, 1.5), 1) : right(scye, 1.5);
      const fore = down(right(back, 4.25), 0.75);
      const breast = [back, fore, up(fore, height), up(back, height)];
      weltPockets = { hip, breast, breastFlap: sideSlits };
      for (const [from, to] of hip) mark(from, to);
      mark(...breast, back);
    } else if (!basis && n !== 25) {
      mark(a, z);
      if (db || n === 19) {
        const back = n === 19 ? down(left(neckBase, 2), 0.25) : left(neckBase, 2);
        const fore = down(right(neckBase, 2), n === 19 ? 1.125 : 0.625);
        const breast = [back, fore, up(fore, BREAST_WELT_HEIGHT), up(back, BREAST_WELT_HEIGHT)];
        weltPockets = { hip: jettedRun({ back: a, front: z }, tuxedo ? 0.5 : 0.25), breast };
        if (tuxedo) for (const [start, end] of weltPockets.hip.slice(0, -1)) mark(start, end);
        mark(...breast, back);
      }
      if (slope) mark(a, down(a, 2.25), down(z, 2.25), z);
    }
    if (n === 25) {
      // The hip patch is dimensioned. Estimate the two scallops, breast
      // patch, belt and button stations from the engraving on page 61.
      function scallops(a: Point, b: Point, depth: number, flare = 0) {
        const flap = [a, b];
        for (let i = 0; i <= 32; i++)
          flap.push(
            down(
              lerp(right(b, flare), left(a, flare), i / 32),
              depth - 0.5 * Math.abs(Math.sin((i * Math.PI) / 16)),
            ),
          );
        return flap;
      }
      const mid = right(pocket, 0.5);
      const base = down(mid, 8.5);
      const outline = [left(mid, 3.5), right(mid, 3.5), right(base, 4), left(base, 4)];
      const flap = scallops(outline[0]!, outline[1]!, 2.75, (0.5 * 2.75) / 8.5);
      const l = right(scye, 1.25),
        r = right(l, 5);
      const breast = [up(l, 0.75), r, down(r, 5), down(l, 5)];
      const breastFlap = scallops(breast[0]!, r, 2);
      const belt = [
        up(backWaist, 0.875),
        at(bottom.x, y + 0.875),
        at(bottom.x, y - 0.875),
        down(backWaist, 0.875),
      ];
      const buckle = [at(x - 1.875, y + 1), at(x - 0.5, y + 1), at(x - 0.5, y - 1), at(x - 1.875, y - 1)];
      patch = { outline, flap, breast, breastFlap, belt, buckle };
      for (const ring of [outline, breast, belt, buckle]) mark(...ring, ring[0]!);
      for (const edge of [flap, breastFlap]) mark(...edge.slice(2));
      mark(at(x - 4, y + 0.875), at(x - 4.875, y), at(x - 4, y - 0.875));
      for (const offset of [7, 2.5, -2.25, -6.5]) buttons.push(at(x, y + offset));
    }
    if (hacking || sideSlits) {
      // The two cuts lean towards each other and stop short of the sloping flap.
      const aboveFlap = (x: number) => up(lerp(a, z, (x - a.x) / (z.x - a.x)), 0.5);
      const leg = at(cut.x + (sideSlits ? -0.125 : 0.125), y);
      const start = sideSlits ? 37 : 36;
      front(start, cut, start + ' from 13 equals 2ins.', 'Back along the breast line.');
      const other = front(start + 1, right(leg, intake - take),
        sideSlits ? 'Shape out the remaining one-third of 31 to 15 from the dart at 38.'
          : 'Shape the remainder of 30 to 15 from the dart at 37.', 'Lean forward towards the pocket.');
      const fish = front(start + 2, at(dartX, y), 'Shape out a ¼in. from the dart at ' + (start + 2) + '.',
        'Estimate 2¼″ forward of 13 at the waist. Lean back towards the pocket.');
      if (intake > take) darts.push({ tipUp: cut, tipDown: aboveFlap(cut.x + (sideSlits ? 0.5 : 0.75)),
        belly: lerp(leg, other, 0.5), legs: [leg, other], width: intake - take, underarm: true });
      darts.push({ tipUp: right(up(fish, 4), sideSlits ? 0.625 : 0.75),
        tipDown: aboveFlap(fish.x - (sideSlits ? 0.25 : 0.125)),
        belly: fish, legs: [left(fish, 0.125), right(fish, 0.125)], width: 0.25, underarm: false });
      for (const { tipUp, tipDown, legs } of darts) mark(tipUp, legs![0], tipDown, legs![1], tipUp);
    } else if (n !== 25) {
      const end = db ? at(cut.x, pocketY + 1) : underarmEnd;
      const leg = at(cut.x, y);
      const other = db ? left(leg, intake - take) : right(leg, intake - take);
      if (peakedDb) {
        front(37, cut, '37 from 13 equals 2ins.', 'Back on the chest line for the underarm cut.');
        front(38, other, 'Suppress the remaining one-third of 31 to 15 at 38.', 'Finish 1″ above the pocket.');
      }
      if (n === 21) {
        front(38, cut, '38 from 13 equals 2ins.', 'Back on the chest line for the underarm cut.');
        front(39, other, 'Shape out the remaining one-third of 32 to 15 from the dart at 39.', 'End the dart above the jets.');
      }
      if (intake > take)
        darts.push({
          tipUp: cut,
          tipDown: end,
          belly: lerp(leg, other, 0.5),
          width: intake - take,
          underarm: true,
        });
      mark(cut, leg, end, other, cut);
    }
    if (!corp && n !== 22 && !hacking && !sideSlits) {
      const dart = n === 18
        ? front(39, at(lerp(scye, neckBase, 0.75).x, y), 'Mark the front cut at 39, suppressing ¼in.',
            'Estimate three quarters of the way from 13 to 19, squared down to the waist.')
        : at(dartX, y);
      if (n === 21) front(40, dart, 'Shape ¼in. from the cut at 40.', 'Estimate 2¾″ forward of 13 at the waist.');
      if (n === 20) front(39, dart, 'Shape ½in. from the dart at 39.', 'Estimate 2¼″ forward of 13 at the waist.');
      if (n === 25)
        front(
          37,
          dart,
          'Shape out ¾in. from the dart at 37.',
          'Centre the dart below 13 and finish at the patch mouth.',
        );
      const depth = n === 25 ? 0.75 : n === 19 || n === 20 ? 0.5 : 0.25;
      const bottomTip = at(dart.x, drape ? hem.y - 0.5 : db ? pocketY + 1 : pocketY);
      darts.push({ tipUp: up(dart, 4), tipDown: bottomTip, belly: dart, width: depth, underarm: false });
      mark(up(dart, 4), left(dart, depth / 2), bottomTip, right(dart, depth / 2), up(dart, 4));
    }
    if (corp) {
      const slit = at(scye.x + 2.5, pocketY);
      mark(slit, at(slit.x, hem.y - 0.4), at(slit.x + Math.abs(fromWaist - x), hem.y - 0.4), slit);
    }
    if (peakedDb) {
      // The higher show button has no hole. Only D18 has a second working row.
      const levels = n === 20 ? [breakPoint.y] : [y + 0.625, y - 4.875];
      const halfSpacing = n === 20 ? 3.375 : 3;
      for (const level of levels) {
        const hole = at(fromWaist + halfSpacing, level);
        buttons.push(hole, at(fromWaist - halfSpacing, level));
        mark(left(hole, 0.75), right(hole, 0.25));
      }
      showButton = at(fromWaist - 4.25, n === 20 ? breakPoint.y + 5 : y + 6.125);
    } else if (n === 21) {
      const hole = left(breakPoint, 1);
      buttons.push(hole, at(fromWaist - 3, hole.y));
      mark(left(hole, 0.75), right(hole, 0.25));
    } else if (!basis && n !== 25) {
      const count = n === 19 ? 1 : corp || hacking || sideSlits ? 2 : 3;
      for (let i = 0; i < count; i++) {
        buttons.push(at(fromWaist, breakPoint.y - i * (sideSlits ? 4.25 : 4)));
      }
    }
  }
  const points = Object.fromEntries(table.map((t) => [t.id, t.at]));
  const annotations = buildAnnotations(points, {
    labelled: Object.keys(points),
    guides: [],
    folds: backFold ? [{ kind: 'between', from: O, to: backFold }] : [],
    markings: marks,
    buttons: showButton ? [showButton, ...buttons.filter((_, i) => i % 2 === 1)] : n === 21 ? buttons.slice(1) : buttons,
    buttonDiameter: n === 20 ? 0.8 : 0.7,
  });
  for (const [a, b] of guidePairs)
    annotations.push({ kind: 'guide', a: at(a.x, -a.y), b: at(b.x, -b.y), role: 'construction' });
  return {
    pieces,
    table,
    annotations,
    paths,
    buttons,
    showButton,
    gorgeDart,
    darts,
    frontX: fromWaist,
    collarRoll,
    peaked,
    patch,
    weltPockets,
    waistY: y,
    chestY: chest.y,
    armEnd,
    pitchMark: points.P,
    pitch,
    backArm,
    high,
  };
}
