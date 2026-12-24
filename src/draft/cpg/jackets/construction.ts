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
  type EdgeDart = { mouthA: Point; mouthB: Point; tip: Point };
  let hemWedge: EdgeDart | undefined;
  let gorgeDart: EdgeDart | undefined;
  let waistCuts: { forepart: EdgeDart; skirt?: EdgeDart; second?: EdgeDart } | undefined;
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
  const morning = n === 30;
  const hacking = n === 23, sideSlits = n === 24;
  const direct = n === 16 || hacking,
    peakedDb = n === 18 || n === 20,
    db = peakedDb || n === 21;
  const blouse = n === 26,
    drape = n === 60,
    basis = n === 13;
  const seam = drape ? 0.375 : 0.25;
  const O = record('O', at(0, 0), drape ? 'A from O equals half scale plus ½in.' : '1 from O equals half scale.', 'Nape at the top of the back.');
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
          : n === 16 || n === 18 ? '3 from 2 equals 9ins. for hip level.' : '3 from 2 equals 9ins.',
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
              : n === 31 ? '4 and 5 are each ¾in. from 2 and 3.' : '4 and 5 from 2 and 3 are each ¾in.'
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
        n === 28 ? 0.375 : straight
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
              : n === 31 ? '4 and 5 are each ¾in. from 2 and 3.' : '4 and 5 from 2 and 3 are each ¾in.'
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
        basis ? '7 from 1 equals ⅜in. or where the centre back seam intersects the chest line.' : 'A',
        n === 28 ? 'Estimate ⅜″ at the back seam from p. 67, as on the basis.' : n === 22 ? 'Centre back fold at chest height.' : 'Intersection of the back seam with the chest line, estimated from the waist suppression.',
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
                : n === 29 ? '12 from 11 equals one-fourth of half-chest.'
                : n === 30 ? '11 to 12 equals one-fourth of half chest.' : '12 from 11 equals one-fourth of half chest.',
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
      : drape ? 'Measure two-thirds scale plus the extension along the breast line.'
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
              : n === 16 ? '14 from A equals half chest measure plus 3½ins.' : '14 from A equals half chest plus 3½ins.',
    'Front construction line at chest.',
  );
  const square = n === 16 || n === 18 ? 'Square from 14 to 15, 16 and 17.'
    : n === 20 ? 'Square down from 14 to 15, 16, 17 and 18 from 17 equals ¾in.'
    : n === 21 || n === 22 ? 'Square down from 14 to 15, 16 and 17.'
    : n === 29 ? '15 is squared from 14. 16 is squared from 15.'
    : n === 30 ? 'Square down from 14 to 15 and 16.'
    : basis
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
    n === 18 ? '21 from 13 for scye width equals one-fourth of half chest plus ¾in.' : rearId +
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
      : n === 19 ? 'Square up to 23 and 22.'
      : 'Square up to ' + (rearId + 1) + ' and ' + (rearId + 2) + '.';
  record(rearId + 1, at(rear.x, halfDepth.y), guideBook, 'Half-depth guide meets the back of the scye.');
  const station = record(
    rearId + 2,
    at(rear.x, quarterDepth.y),
    guideBook,
    'Quarter-depth guide meets the back of the scye.',
  );
  const upperFirst = [16, 17, 20, 23, 24, 26, 28, 29, 30, 31].includes(n);
  const pair = n === 17 ? '21 and 22 from 20 are each ¾in.' : rearId + 3 + ' and ' + (rearId + 4) + ' are each ¾in. from ' + (rearId + 2) + '.';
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
                      : n === 18 ? '26 from 25 equals 1in. for present day styling.' : '26 from 25 equals 1in.',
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
              : n === 17 ? '17 from 16 equals one-fourth of the chest for the increase length necessary in the front shoulder length.'
              : n === 19 ? '20 from 19 equals one-fourth of the chest.'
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
        (n === 21 ? 20 : neckId) +
        ' equals ' +
        (basis ? 11 : blouse ? 7 : 10) +
        ' to ' +
        shoulderId +
        ' less ⅜in.',
      n === 21 ? 'The text says 20. Use the lowered shoulder at 21 for the run to 28 as drawn.' : 'Back shoulder less the allowance for ease, applied on the front shoulder guide.',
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
    : up(rear, n === 16 ? 2.5 : n === 17 || n === 19 || n === 20 || n === 21 || n === 23 ? 2.25 : 2);
  if (n === 16) record(24, side, '24 for the top of sideseam 2½ins.', 'Raise the seam head above the breast line.');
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
  const notch = n === 16
    ? front(40, along(frontNeck, gorgeGuide, -0.75), '40 from 37 equals ¾in.', 'Extend the gorge to the notch.')
    : n === 17
    ? front(47, along(frontNeck, gorgeGuide, -0.75), '47 from 45 equals ¾in.', 'Extend the gorge towards the peak.')
    : tail && corp
    ? front(57, along(frontNeck, gorgeGuide, -0.75), dress ? '57 from 56 equals ¾in.' : '57 from 54 equals ¾in.', 'Continue the gorge to the foot of the peak.')
    : morning
    ? front(55, along(frontNeck, gorgeGuide, -0.75), '55 from 53 equals ¾in.', 'Extend the gorge towards the peak.')
    : n === 28
    ? front(50, along(frontNeck, gorgeGuide, -0.75), '50 from 48 equals ¾in.', 'Continue the gorge to the foot of the peak.')
    : peakedDb
    ? front(peakId, along(frontNeck, gorgeGuide, -0.75), peakId + ' from 41 equals ¾in.', 'Continue the gorge to the notch.')
    : frontNeck;
  const top = curve(first, last, notch);
  const neckReturn = curve(last, first, high);
  const dressBreak = right(up(at(x, y), 2), 0.5);
  const morningBreak = right(up(at(x, y), 2), 1.25);
  const fullWaist = scye.x + m.waist / 4;
  const fullBreak = dress ? at(fullWaist + 0.5, y + 1.75)
    : at(lerp(centre, at(fullWaist, y), (centre.y - y - 1.5) / (centre.y - y)).x + 1.25, y + 1.5);
  if (tail && corp) {
    const roll = front(dress ? 59 : 56, right(high, 1), (dress ? 59 : 56) + ' from 18 equals 1in.', 'Top of the roll guide.');
    if (dress) front(58, fullBreak, 'Add ½in. for front edge at 58.', 'Estimate the break 1¾″ above 33.');
    const cut = lengthTo({ start: notch, segments: [neckReturn] }, frontNeck) + 1.5;
    const mouthA = front(dress ? 61 : 58, runPointAtLength(notch, [neckReturn], cut),
      dress ? '61 from 56 equals 1½ins.' : '58 from 54 equals 1½ins.', 'Walk back along the gorge. Estimate a ¼″ mouth.');
    const mouthB = runPointAtLength(notch, [neckReturn], cut - STEP);
    const tip = down(left(mouthA, dress ? 0.75 : 1), dress ? 2.5 : 3);
    gorgeDart = { mouthA, mouthB, tip };
    mark(mouthA, tip, mouthB);
    mark(roll, fullBreak);
  } else if (morning) {
    const roll = front(56, right(high, 1), '56 from 18 equals 1in.', 'Draw the roll from 56 to the break at 44.');
    front(44, morningBreak, 'Add 1¼ins. for the front edge at 44.', 'Estimate the break 2″ above 15 from p. 71.');
    const cut = lengthTo({ start: notch, segments: [neckReturn] }, frontNeck) + 1;
    const mouthA = front(57, runPointAtLength(notch, [neckReturn], cut),
      '57 from 53 equals 1in. for position of gorge dart.', 'Walk back on the gorge. Estimate a ¼″ mouth and 2¾″ depth.');
    const mouthB = runPointAtLength(notch, [neckReturn], cut - STEP);
    const tip = lerp(roll, morningBreak, (roll.y - mouthA.y + 2.75) / (roll.y - morningBreak.y));
    gorgeDart = { mouthA, mouthB, tip };
    mark(mouthA, tip, mouthB);
    mark(roll, morningBreak);
  } else if (n === 17) {
    front(49, right(high, 1), '49 from 17 equals 1in.', 'Upper roll guide to 48.');
    const cut = lengthTo({ start: notch, segments: [neckReturn] }, frontNeck) + 1;
    const mouthA = front(50, runPointAtLength(notch, [neckReturn], cut),
      'Mark the gorge cut at 50, 1in. from 45.', 'Walk back on the neckline. Estimate a ¼″ mouth and 3″ depth.');
    const mouthB = runPointAtLength(notch, [neckReturn], cut - STEP);
    const tip = left(down(mouthA, 2.875), 0.75);
    gorgeDart = { mouthA, mouthB, tip };
    mark(mouthA, tip, mouthB);
  } else if (n === 28) {
    const roll = front(51, right(high, 1), '51 from 19 equals 1in.', 'Upper guide for the roll to 53.');
    const opening = front(53, dressBreak, '53 is 2ins. above 15 and ½in. out.', 'Break at the front edge.');
    const cut = lengthTo({ start: notch, segments: [neckReturn] }, frontNeck) + 1;
    const mouthA = front(52, runPointAtLength(notch, [neckReturn], cut),
      '52 from 48 equals 1in. Mark out ½in. dart at 52.', 'Walk back along the gorge and take the mouth towards 48. End on the roll near 28.');
    const mouthB = runPointAtLength(notch, [neckReturn], cut - 0.5);
    gorgeDart = { mouthA, mouthB, tip: lerp(roll, opening, (roll.y - pitch.y) / (roll.y - opening.y)) };
    mark(mouthA, gorgeDart.tip, mouthB);
    mark(roll, opening);
  } else if (drape) {
    front(41, right(high, 1), '41 from 18 equals 1in.', 'Top of the roll line to 44.');
    const onGorge = (d: number) => runPointAtLength(notch, [neckReturn], d);
    const mouth = front(43, onGorge(2), '43 from 40 equals 2ins.',
      'Walk back along the gorge. Estimate a ¼″ mouth and 2″ depth from p. 131.');
    const mouthA = onGorge(2.125), mouthB = onGorge(1.875);
    const inward = normalTo(mouthA, mouthB, mouth, scye);
    const tip = at(mouth.x + 2 * inward.x, mouth.y + 2 * inward.y);
    gorgeDart = { mouthA, mouthB, tip };
    mark(mouthA, tip, mouthB);
  } else if (n === 16) {
    front(41, right(high, 1), '41 from 25 equals 1in.', 'Roll guide above the neckline.');
    const walk = lengthTo({ start: notch, segments: [neckReturn] }, frontNeck) + 1;
    const mouthA = front(42, runPointAtLength(notch, [neckReturn], walk),
      '42 from 37 equals 1in., shape the gorge and cut.', 'Walk back on the gorge. Estimate a ¼″ opening towards 37.');
    const mouthB = runPointAtLength(notch, [neckReturn], walk - 0.25);
    const inward = normalTo(mouthA, mouthB, mouthA, scye);
    const tip = at(mouthA.x + 2.75 * inward.x, mouthA.y + 2.75 * inward.y);
    gorgeDart = { mouthA, mouthB, tip };
    mark(mouthA, tip, mouthB);
  } else if (db || n === 19 || n === 22 || hacking || sideSlits) {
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
  const lapel = n === 17 ? up(right(notch, 2), 2.125) : tail && corp ? up(right(notch, dress ? 1.625 : 1.5), 2) : morning ? up(right(notch, 2), 1.875) : n === 28 ? up(right(notch, 1.875), 1.625) :
    drape ? along(frontNeck, gorgeGuide, -2) : sideSlits ? along(frontNeck, gorgeGuide, -2.375) : n === 22 || hacking ? along(frontNeck, gorgeGuide, -2.125) : n === 21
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
  const fromWaist = corp ? fullWaist : x;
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
            : n === 18 ? '31 from 5 equals half waist measure plus 3ins.'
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
    [centre, at(x, n === 28 ? hip.y - 2.5 : morning ? hip.y - 0.5 : tail ? hip.y : hem.y)],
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
    const sideTop = down(backArm, STEP);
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
    const skirtPoint = (id: number, p: Point, book: string, reading: string) => record(id, p, book, reading, 'skirt');
    const tailFoot = skirtPoint(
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
    const sweepPoint = skirtPoint(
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
    const sidePoint = (id: number, p: Point, book: string, reading: string) => record(id, p, book, reading, 'sidebody');
    const id = n === 29 ? 28 : n === 31 ? 27 : 29;
    sidePoint(id, division, id + ' from ' + rearId + (n === 28 ? ' equals 1½ins.' : ' equals 1¼ins.'), 'Forward along the breast line.');
    sidePoint(id + 1, split, (id + 1) + ' from ' + id + ' equals 1in.', 'Share the two seams equally between sidebody and forepart.');
    record(id + 2, sideTop, (id + 2) + ' from ' + (rearId + 1) + ' equals ¼in.', 'Below the half-depth line.');
    const stepCorner = sidePoint(id + 3, backTip, (id + 3) + ' from ' + (id + 2) + ' equals ½in.',
      'Extend the sidebody then turn into the scye. Estimate the diagonal at 3⁄16″ across and ¼″ down.');
    const scyeHead = down(right(stepCorner, 0.1875), STEP);
    const opening = corp ? fullBreak : morning ? morningBreak : dressBreak;
    const sideEdge = curve(right(up(join, 1 / 3), 1.5), left(lower, 1.5), lower);
    let waistEdge: Segment, skirtSegments: Segment[];
    if (corp) {
      const rearDivision = dress ? 28 : 27;
      sidePoint(40, inner, '40 from 38 equals 37 to ' + rearDivision + '.', 'Transfer the full chest division to the sidebody waist.');
      front(41, outer, dress ? '41 from 40 equals the remaining one-third from 33 to 34.' : '41 from 40 equals one-third of 32 to 34.', 'Remaining waist suppression.');
      sidePoint(42, lower, dress ? '42 and 43 from 40 and 41 are each ¾in.' : '42 and 43 are each ¾in. below.', 'Foot of the sidebody.');
      front(43, upper, dress ? '42 and 43 from 40 and 41 are each ¾in.' : '42 and 43 are each ¾in. below.', 'Start of the curved front waist.');
      const waistCentre = at(fromWaist, y);
      const seat = skirtPoint(seatId + 2, left(swing, 0.5), (seatId + 2) + ' from ' + (seatId + 1) + ' equals ½in.', 'Round the skirt through this seat point.');
      guidePairs.push([division, split], [join, tailRoot], [tailRoot, seat], [join, tailFoot],
        [tailFoot, sweepPoint], [neckBase, high], [high, guide], [scye, at(scye.x, y)], [at(x, y), waistCentre]);
      if (dress) {
        const p34 = at(fromWaist - intake, y);
        const p44 = front(44, along(p34, centre, -3.75), 'Line down 3¾ins. from 34 to 44.', 'Extend the sloping guide from 14 through 34.');
        const p45 = front(45, down(waistCentre, 3.75), 'Square from 33 to 45 the same quantity.', 'Square down from the quarter-waist station.');
        const p46 = front(46, left(p45, 0.75), '46 from 45 equals ¾in.', 'Back from the vertical to the bottom corner.');
        guidePairs.push([centre, p44], [waistCentre, p45], [p45, p46]);
        waistEdge = curve(right(upper, 4), up(left(p46, 5), 2.1), p46);
        const run = runLength(upper, [waistEdge]);
        const backFromCorner = (distance: number) => runPointAtLength(upper, [waistEdge], run - distance);
        const p47 = front(47, backFromCorner(1.5), '47 from 46 equals 1½ins. Take ½in. from the cut at 47.', 'Walk back to the front cut. Its tip follows the button row.');
        // 48 is measured direct, not along the shaped waist.
        let lo = 0, hi = run;
        for (let i = 0; i < 32; i++) {
          const mid = (lo + hi) / 2;
          if (dist(p46, backFromCorner(mid)) < 7.5) lo = mid;
          else hi = mid;
        }
        const p48 = front(48, backFromCorner(hi), '48 from 46 direct equals 7½in. Mark out ¼in. cut at 48.', 'Intersect the 7½″ radius with the waist edge.');
        const row = up(left(p47, 2), 6.75);
        const innerCut = { mouthA: backFromCorner(hi + STEP), mouthB: p48, tip: up(right(p48, 0.625), 2.75) };
        const outerCut = { mouthA: backFromCorner(2), mouthB: p47, tip: row };
        for (const cut of [innerCut, outerCut]) mark(cut.mouthA, cut.tip, cut.mouthB);
        waistCuts = { forepart: innerCut, second: outerCut };
        // Anchor the buttons on the sewn leg. The open wedge has no cloth.
        for (let i = 0; i < 3; i++) buttons.push(lerp(row, p47, i * 0.4));
        const target = runLength(join, [sideEdge]) + run - hi;
        const skirtTop = (width: number) => curve(right(up(join, 0.65), 4), up(left(p48, 4), 1.25), at(join.x + width, p48.y - 0.5));
        let width = target;
        for (let i = 0; i < 6; i++) width += target - runLength(join, [skirtTop(width)]);
        const edge = skirtTop(width);
        const start = skirtPoint(49, edge.to, 'Measure from 39 to 42, 43 to 48 and make 49 from 39 the same quantity, which allows for ½in. of ease in the skirt seam.',
          'Drop ½″ from 48 and true the width by walking the body waist before closing the cuts.');
        skirtSegments = [edge, curve(lerp(start, sweepPoint, 0.54), right(tailFoot, 5.5), tailFoot)];
      } else {
        const p33 = front(33, along(centre, waistCentre, dist(centre, waistCentre) * (hip.y - centre.y) / (y - centre.y)),
          'Line from 14 through 32 to 33.', 'Intersect the extended centre with the fashion waist.');
        const p44 = front(44, along(p33, centre, -1.5), '44 from 33 equals 1½ins. for lowered waistline.', 'Continue the sloping centre front.');
        const p45 = front(45, right(p44, 0.5), '45 from 44 equals ½in.', 'Extend to the front corner.');
        const start = skirtPoint(47, along(p45, down(left(p45, 0.4), 1), 0.75), '47 from 45 equals ¾in.', 'Drop towards the cutaway as shown on p. 73.');
        guidePairs.push([centre, p44], [sweepPoint, start]);
        waistEdge = curve(right(upper, 3.75), up(left(p45, 6), 0.5), p45);
        const atCut = lengthTo({ start: upper, segments: [waistEdge] }, at(neckBase.x, y));
        const mouthA = front(46, runPointAtLength(upper, [waistEdge], atCut), 'Mark out ¼in. cut at 46.', 'Estimate below 17, leaning slightly forwards.');
        const mouthB = runPointAtLength(upper, [waistEdge], atCut + STEP);
        const tip = up(right(mouthA, 0.375), 2.75);
        mark(mouthA, tip, mouthB);
        waistCuts = { forepart: { mouthA, mouthB, tip } };
        skirtSegments = [
          curve(right(up(join, 0.625), 5), up(left(start, 7), 1.75), start),
          curve(left(down(start, length * 0.47), 4.25), right(tailFoot, 11), tailFoot),
        ];
        const button = lerp(centre, waistCentre, (centre.y - opening.y) / (centre.y - y));
        buttons.push(button);
        mark(left(button, 0.75), right(button, STEP));
      }
      skirtSegments.push(curve(up(tailFoot, length * 0.2), down(left(seat, 0.55), 4), seat), line(join));
    } else if (morning) {
      sidePoint(38, inner, '36 to 38 is ¾in. less than 29 to 35.', 'Sidebody width on the waist line.');
      front(39, outer, '39 from 38 equals one-third of 28 to 15.', 'Remaining waist suppression.');
      sidePoint(40, lower, '40 and 41 are each ¾in. down.', 'Foot of the sidebody.');
      front(41, upper, '40 and 41 are each ¾in. down.', 'Start of the forepart waist seam.');
      const p43 = front(43, at(x, hip.y - 0.5), '43 from 16 equals ½in.', 'Drop below the fashion waist.');
      const p45 = front(45, right(p43, 0.75), '45 from 43 equals ¾in.', 'End of the front waist seam.');
      const p46 = skirtPoint(46, down(p45, 0.5), '46 from 45 equals ½in.', 'Start of the cutaway.');
      waistEdge = curve(right(upper, 4), up(left(p45, 4), 0.375), p45);
      const axis = front(42, at(neckBase.x - 1.75, y), 'Mark ¼in. from the dart at 42.',
        'Estimate 1¾″ behind 17 at waist level. Slope towards 17 and finish 4¼″ above the waist.');
      const cut = lengthTo({ start: upper, segments: [waistEdge] }, axis);
      const mouthA = runPointAtLength(upper, [waistEdge], cut - STEP / 2);
      const mouthB = runPointAtLength(upper, [waistEdge], cut + STEP / 2);
      const dartTip = up(right(axis, 0.75), 4.25);
      waistCuts = { forepart: { mouthA, mouthB, tip: dartTip } };
      mark(mouthA, dartTip, mouthB);
      const seat = skirtPoint(49, left(swing, 0.5), '49 from 48 equals ½in.', 'Hollow the skirt seam through 49.');
      guidePairs.push([division, split], [join, tailRoot], [tailRoot, seat], [join, tailFoot],
        [tailFoot, sweepPoint], [sweepPoint, p46], [neckBase, high], [high, guide]);
      // The tangent guide 51 sets the sweep, not the hem corner.
      // The engraved cutaway leaves 46 steeply and runs level into 50.
      skirtSegments = [
        curve(right(up(join, 0.375), 5), up(left(p46, 6), 1.125), p46),
        curve(left(down(p46, length * 0.43), 4.25), lerp(tailFoot, sweepPoint, 0.9), tailFoot),
        curve(up(tailFoot, length * 0.18), down(left(seat, 0.5), 4), seat),
        line(join),
      ];
      const button = at(x, opening.y - 0.5);
      buttons.push(button);
      mark(left(button, 0.75), right(button, STEP));
    } else {
      sidePoint(39, inner, '39 from 37 equals ¾in. less than 34 to 29.', 'Sidebody width at waist.');
      front(40, outer, '40 from 39 equals half 36 to 15.', 'Remaining waist suppression.');
      front(42, upper, '41 and 42 are each ¾in. below 39 and 40.', 'Start of the front waist seam.');
      const B = front('B', at(x, hip.y - 2.5), 'Square down 2½ins. from 16 to B.', 'Drop below the hip line for the lower front.');
      const C = front('C', left(B, 1), 'C from B equals 1in.', 'Back towards the skirt.');
      waistEdge = curve(right(upper, 3), up(left(C, 4), 1.65), C);
      const waistRun = runLength(upper, [waistEdge]);
      const fromC = (d: number) => runPointAtLength(upper, [waistEdge], waistRun - d);
      const d = scale / 3 - 0.25;
      const p43 = front(43, fromC(d), '43 from C equals one-third of scale less ¼in.', 'Walk back along the curved waist.');
      const p44 = front(44, fromC(d + 0.5), '44 from 43 equals ½in.', 'Take the mouth towards 42. Estimate a 5¼″ rise towards 17.');
      const foreTip = up(right(lerp(p44, p43, 0.5), 1.5), 5.25);
      mark(p44, foreTip, p43);

      // Set the level from 44, then true the width by walking both waist runs.
      const sideRun = runLength(join, [sideEdge]);
      const frontRun = waistRun - d - 0.5; // 42–44, stopping short of the dart
      const target = sideRun + frontRun - 2 * STEP + 0.75;
      // Equal horizontal thirds make x linear in t, so 42 can be
      // projected onto the actual curve after truing the skirt width.
      const skirtEdge = (width: number) => ({
        kind: 'cubic' as const, c1: right(up(join, 1 / 3), width / 3),
        c2: at(join.x + width * 2 / 3, lower.y + 0.125), to: at(join.x + width, p44.y - 0.5),
      });
      let width = target;
      for (let i = 0; i < 5; i++) width += target - runLength(join, [skirtEdge(width)]);
      const edge = skirtEdge(width);
      const start = skirtPoint(45, edge.to, '45 from 44 equals ½in.',
        'Drop ½″ then set the width by the walk from 38, allowing ½″ for seams and ¾″ for the hip dart.');
      const below42 = evalCubic({ p0: join, c1: edge.c1, c2: edge.c2, p3: edge.to }, (upper.x - join.x) / width);
      const to46 = lengthTo({ start: join, segments: [edge] }, below42);
      const hipA = skirtPoint(41, runPointAtLength(join, [edge], to46 - 0.75),
        '41 and 42 are each ¾in. below 39 and 40.',
        'Use the ¾″ drop for the body waist. The engraving labels the skirt dart leg 41, walked back ¾″ from 46.');
      const hipB = skirtPoint(46, below42,
        'Measure from 38 to 41, 42 to 44 less ½in. and make 45 from 38 the same quantity plus ¾in.',
        'Project 42 down to the skirt edge. Take the ¾″ towards 41. Estimate 2¼″ depth.');
      const hipTip = down(lerp(hipA, hipB, 0.5), 2.25);
      mark(hipA, hipTip, hipB);
      waistCuts = { forepart: { mouthA: p44, mouthB: p43, tip: foreTip }, skirt: { mouthA: hipA, mouthB: hipB, tip: hipTip } };
      const seat = skirtPoint(56, left(swing, 0.5), '56 from 55 equals ½in.', 'Shape the skirt through this point.');
      const foot = skirtPoint(59, right(tailFoot, 1), '59 from 57 equals 1in.', 'Finish the tail here.');
      guidePairs.push([B, C], [division, split], [join, tailRoot], [tailRoot, seat], [join, tailFoot],
        [tailFoot, sweepPoint], [sweepPoint, start], [neckBase, high], [high, guide]);

      skirtSegments = [edge,
        curve(lerp(start, sweepPoint, 0.47), right(foot, 5), foot),
        curve(left(up(foot, length * 0.3), 0.3), down(left(seat, 0.6), 4), seat),
        line(join)];
    }

    // Share the blade curve. Only the sidebody steps into the scye.
    const blade = curve(left(sideTop, 2.25), up(right(style, 0.65), 2.25), style);
    piece('back', O, ...backHead.slice(0, 2), jacketBackHead(shoulder, sideTop), blade,
      curve(down(left(style, 0.9), 3), up(back, 2), back), line(backBase),
      line(at(back.x, hem.y)), line(at(-0.75, hem.y)), line(at(-0.75, hip.y)), line(backHip), ...backEnd);
    // At the underarm the seams diverge from one vertex. The
    // quarter-inch flats run away from it into their respective scyes.
    const sideRound = left(split, STEP), frontRound = right(split, STEP);
    // Continue the blade tangent into the upper hollow, then ease
    // back into the vertical at 37 (Diagram 28) or 36 (Diagram 30).
    const hollow = curve(down(left(style, 0.65), 2.25), up(sideWaist, (style.y - sideWaist.y) * 0.6), sideWaist);
    piece('sidebody', sideTop, blade, hollow, line(join),
      sideEdge, line(inner), line(split), line(sideRound),
      curve(left(up(sideRound, 1), 0.5), left(down(scyeHead, 1), 0.125), scyeHead),
      line(stepCorner), line(sideTop));
    piece('forepart', high, line(tip), arm,
      curve(down(pitch, 1.9), down(right(frontRound, 1.25), 1.5), frontRound),
      line(split), line(outer), line(upper), waistEdge, line(opening),
      curve(right(up(opening, 5), corp ? 0.75 : morning ? 0.9 : 1.2), right(down(lapel, 3), corp ? 1.2 : morning ? 0.25 : 0.65), lapel),
      line(notch), neckReturn);
    piece('skirt', join, ...skirtSegments);

    const weltBack = down(right(scye, 1.375), 0.25), weltFront = down(right(weltBack, morning || corp ? 4.25 : 3.75), 0.75);
    const breast = [weltBack, weltFront, up(weltFront, BREAST_WELT_HEIGHT), up(weltBack, BREAST_WELT_HEIGHT)];
    weltPockets = { hip: [], breast };
    mark(...breast, weltBack);
    if (n === 28) for (let i = 0; i < 3; i++) buttons.push(at(x - 3.75 + i * 0.8125, y + 4 - i * 3));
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
      'Measure round the underscye from P to 17 and apply from 5 to 20.',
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
    const station = (prefix: string, part: string) => (id: string | number, point: Point, book: string, reading: string) =>
      record(prefix + id, point, book, 'Diagram 26, ' + part + '. ' + reading, part);
    const c = station('C', 'collar');
    const collar = c('O', down(right(O, 5.5), 6.5), 'Measure round the neck of the coat and make collar length from O to 1, the neck size plus ½in.', 'Centre back of collar.');
    const neckRun = runLength(O, [neckCurve]) + runLength(high, [top]) + 0.5;
    const end = c(1, down(collar, neckRun), 'Measure round the neck of the coat and make collar length from O to 1, the neck size plus ½in.', 'Half neckline plus ½in.');
    const inset = c(2, left(end, 0.5), '2 from 1 equals ½in.', 'Set back ½in. from 1.');
    const roll = c(3, left(collar, 1.5), '3 from O equals 1½ins.', 'Stand 1½ins. from O.');
    const fall = c(4, left(roll, 2), '4 from 3 equals 2ins.', 'Fall 2ins. from 3.');
    const point = c(
      5,
      along(inset, down(left(inset, 3), 1), 3.5),
      '5 from 2 equals 3½ins.', 'Measure 3½ins. from 2 towards the collar point.',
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
    const origin = sleeve('O', at(x + 0.75, hem.y - 9.5), '1 from O equals 17 to 16 on the scye.', 'Square the sleeve below the blouse.');
    const depth = dist(backArm, rear);
    const one = sleeve(1, left(origin, depth), '1 from O equals 17 to 16 on the scye.', 'Transfer the depth from 17 to 16.');
    const two = sleeve(2, right(one, 1.5), '2 from 1 equals 1½ins.', 'Move 1½ins. towards O from 1.');
    const three = sleeve(3, left(one, 0.25), '3 from 1 equals ¼in.', 'Extend ¼in. beyond 1.');
    const four = sleeve(4, down(three, 0.875), '4 from 3 equals ⅞in.', 'Drop ⅞in. from 3.');
    const five = underside(5, up(four, 1.75), '5 from 4 equals 1¾ins.', 'Raise 1¾ins. from 4.');
    const frontRun = lengthTo(normalScye, pitch);
    const backRun = runLength(shoulder, [backHead[2]!]);
    const six = sleeve(
      6,
      up(origin, Math.sqrt(frontRun ** 2 - dist(two, origin) ** 2)),
      '6 from 2 diagonally equals from 24 to 23 on the front scye.', 'Swing the front scye 24–23 from 2 to the upright.',
    );
    const seven = sleeve(7, up(six, backRun + 0.25), '7 from 6 equals from 21 to 17 plus ¼in.', 'Back scye 21–17 plus ¼in. above 6.');

    const under = runLength(backArm, [
      curve(down(backArm, 3), left(nine, 1.5), nine),
      curve(right(nine, 1), left(down(P, 0.5), 0.35), P),
    ]);
    const radius = (frontRun + backRun + under + dist(P, pitch)) / 12;
    const eight = sleeve(8, up(origin, radius), '8 from O equals one-twelfth of scye circumference.', 'One-twelfth of the scye above O.');
    const crown = sleeve(9, right(six, radius), '9 from 6 equals O to 8.', 'Transfer O–8 to the right of 6.');
    const cuff = sleeve(10, left(four, m.forearm! - 1), '10 from 4 equals forearm length less 1in.', 'Forearm less 1in. from 4.');
    const eleven = sleeve(11, down(cuff, 1), '11 from 10 equals 1in.', 'Drop 1in. from 10.');
    const twelve = sleeve(12, lerp(four, eleven, 0.5), '12 is midway.', 'Bisect 4–11.');
    const thirteen = sleeve(13, up(twelve, 1), '13 from 12 equals 1in.', 'Raise 1in. from 12.');
    const fourteen = underside(14, up(thirteen, 1.5), '14 from 13 equals 1½ins.', 'Raise 1½ins. from 13.');
    // The engraving has one straight wrist edge. Its slope is estimated.
    const wrist = left(up(eleven, 6), 1.5);
    const fifteen = underside(15, along(eleven, wrist, 1.5), '15 from 11 equals 1½ins.', 'Measure 1½ins. along the wrist from 11.');
    const sixteen = sleeve(16, lerp(eleven, fifteen, 0.5), '16 and 17 are each midway.', 'Bisect 11–15.');
    const seventeen = sleeve(17, lerp(thirteen, fourteen, 0.5), '16 and 17 are each midway.', 'Bisect 13–14.');
    const eighteen = sleeve(
      18,
      along(sixteen, fifteen, scale / 3 + 0.5),
      '18 from 16 equals one-third scale plus ½in.', 'One-third scale plus ½in. on the slanted wrist.',
    );
    const nineteen = sleeve(19, up(seventeen, scale / 3 + 2), '19 from 17 equals one-third scale plus 2ins.', 'One-third scale plus 2ins. from 17.');
    const twenty = underside(
      20,
      up(origin, five.y - origin.y + Math.sqrt(under ** 2 - (origin.x - five.x) ** 2)),
      'Measure round the underscye from P to 17 and apply from 5 to 20.', 'Swing the underscye P–17 from 5 to the upright.',
    );
    // Order the centres so the crossing falls outside the sleeve.
    const gusset = underside(
      21,
      sweep(twenty, five, dist(backArm, pivot), dist(P, pivot)),
      'Measure from 17 to 32 and sweep from 20 to 21. Measure from P to 32 and sweep from 5 to 21.', 'Intersect the sweeps from 20 and 5 using 17–32 and P–32.',
    );
    const outer = underside(22, along(gusset, five, -0.25), 'Mark a seam each way to 22 and 23.', 'Extend the seam by ¼in. at 21.');
    const inner = underside(23, along(gusset, twenty, -0.25), 'Mark a seam each way to 22 and 23.', 'Extend the other seam by ¼in. at 21.');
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
    const fold = w('O', down(right(hem, 2), 16.25), 'The waistband is cut half waist plus ½in. from O to 1.', 'Centre back fold at the bottom of the band.');
    const button = w(1, right(fold, m.waist / 2 + 0.5), 'The waistband is cut half waist plus ½in. from O to 1.', 'Half waist plus ½in. from O.');
    const endBand = w(2, right(button, 1.25), '2 from 1 equals 1¼ins.', 'Extend the stand by 1¼ins.');
    const upper = w(3, up(endBand, 4.5), '3 from 2 and 4 from O are the width of the waistband, 4½ins.', 'Cut the band 4½ins. wide.');
    const band = w(4, up(fold, 4.5), '3 from 2 and 4 from O are the width of the waistband, 4½ins.', 'Cut the fold 4½ins. wide.');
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
      record(32, backSide, 'Diagram 18', 'Use one-third scale plus ¾″ from 5 as in Diagram 20.');
      record(33, bh, 'Diagram 18', 'Allow ¾″ more than 5–32 from 6 as in Diagram 20.');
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
                  : n === 20 ? '33 from 6 equals ¾in. more than 5 to 32.'
                  : n === 21 ? '34 from 6 equals ¾in. more than 5 to 33.'
                  : n === 23 ? '32 from 6 is 1½ins. more than 5 to 31.'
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
                      : n === 19 ? '34 from 32 equals two-thirds of the difference shown from 31 to 15.'
                      : n === 20 || n === 22 ? '34 from 32 equals two-thirds of 31 to 15.'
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
                  ' equals half the difference between chest and seat' +
                  ([16, 18, 19, 22, 24].includes(n) ? ' measures ' : ' ') +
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
    if (drape) {
      record(6, centreHem, '5 from 2 and 6 from 3 equals ½in.', 'Centre back at the hem.');
      record(28, side, '28 is 2ins. from 19.', 'Raise the back end of the scye step.');
      front(30, at(x - intake + take, y), '30 is two-thirds of 29 to 13 from 29.',
        'Transfer 29–30 to the side seam and take 30–13 under the arm.');
    }
    if (n === 22) backFold = centreHem;
    // The half-inch flat is divided between the two pieces at the side seam.
    const seamHead = right(side, STEP);
    const cut = left(scye, n === 25 ? 2.5 : 2);
    const round = jacketFrontScye(tip, pitch, cut, right(seamHead, STEP));
    armEnd = 1 + round.segments.length;
    front(
      'P',
      jacketPitch(round, pitch),
      '4 from 3 equals the distance P is from the front of scye line plus ¼in., ⅞in. in all.',
      'Use Diagram 15 to locate P ⅝in. behind the upright on the lower armhole.',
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
      const tack = record(45, lerp(backWaist, backHip, 2 / 9), 'Diagram 23',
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
    const rollHeight = n === 17 ? 1 : sideSlits ? 1.25 : hacking ? 1.875 : n === 21 ? -1.25 : n === 20 ? -0.75 : highBreak ? 4 : 0;
    const onFront = (level: number) => lerp(centre, at(fullWaist, y), (level - centre.y) / (y - centre.y));
    const breakPoint = n === 17 ? right(onFront(y + rollHeight), stand)
      : n === 25 ? right(centre, stand) : at(fromWaist + stand, y + rollHeight);
    // The blazer quarter turns 2″ short of 18 on the 36–18 hem line.
    const hemGuide = at(x, hem.y - 0.75);
    const bottom = n === 17 ? at(fullWaist - 2.5, hem.y - 1) : sideSlits ? along(hemGuide, fb, 1.5) : hacking ? along(hemGuide, fb, 2.375) : n === 22 ? along(hemGuide, fb, 2) : n === 19 ? at(x - 2.25, hem.y - 0.75) : at((corp ? fromWaist : x) + (db || n === 25 ? stand : 0), hem.y - 0.75);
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
    const edge = n === 17
      ? [curve(along(bottom, fb, -3), right(down(breakPoint, 8), 0.5), breakPoint)]
      : drape
      ? [curve(right(bottom, 1), at(breakPoint.x, hip.y - 2), at(breakPoint.x, hip.y)), line(breakPoint)]
      : sideSlits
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
    const frontRun = n === 17
      ? [curve(up(breakPoint, 5), right(down(lapel, 3), 0.75), lapel), line(notch)]
      : drape
      ? [curve(up(breakPoint, 4), right(down(lapel, 3), 0.25), lapel), line(notch)]
      : sideSlits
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
    const pocketX = scye.x + (sideSlits ? 0 : hacking ? -0.25 : 0.5);
    const hemAt = (x: number) => lerp(fb, bottom, (x - fb.x) / (bottom.x - fb.x));
    const pocket = at(pocketX, n === 16 || n === 17 ? (chest.y - 12 + hemAt(pocketX).y + 10) / 2 : pocketY);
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
    let underarmEnd = at(cut.x + 0.5, pocket.y);
    if (n === 16) {
      const axis = at(pocketX, chest.y);
      const B = front('pocket B', down(axis, 12), '12ins. down to B', 'Pocket guide, distinct from shoulder B.');
      const C = front('C', up(hemAt(pocketX), 10), '10ins. up to C.', 'Rise from the sloping hem.');
      front('D', pocket, 'The pocket line is ½in. in front of 13 and pocket located at D', 'Midway between B and C.');
      guidePairs.push([axis, B], [C, hemAt(pocketX)]);
      weltPockets = { hip: jettedRun({ back: a, front: z }, 0.25), breast: [] };
    }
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
      const fish = front(start + 2, at(dartX, y), sideSlits ? 'Shape out ¼in. from the dart at 39.' : 'Shape out a ¼in. from the dart at 38.',
        'Estimate 2¼″ forward of 13 at the waist. Lean back towards the pocket.');
      if (intake > take) darts.push({ tipUp: cut, tipDown: aboveFlap(cut.x + (sideSlits ? 0.5 : 0.75)),
        belly: lerp(leg, other, 0.5), legs: [leg, other], width: intake - take, underarm: true });
      darts.push({ tipUp: right(up(fish, 4), sideSlits ? 0.625 : 0.75),
        tipDown: aboveFlap(fish.x - (sideSlits ? 0.25 : 0.125)),
        belly: fish, legs: [left(fish, 0.125), right(fish, 0.125)], width: 0.25, underarm: false });
      for (const { tipUp, tipDown, legs } of darts) mark(tipUp, legs![0], tipDown, legs![1], tipUp);
    } else if (n === 17) {
      record(27, side, '27 from 18 equals 2¼ins.', 'Raise the back end of the scye step.');
      const waistFront = at(fullWaist, y);
      const p30 = front(30, at(fullWaist, hem.y), 'Square down from 29 to 30.', 'Meet the back hem level.');
      const p31 = front(31, down(p30, 1), '31 from 30 equals 1in.', 'Drop for the front balance.');
      const p32 = front(32, onFront(p31.y),
        'Line through from 14, 29 to 32.', 'Continue to the level of 31.');
      const p33 = front(33, lerp(p31, p32, 0.5), '33 is midway 31 to 32.', 'Use 31–33 for the hem wedge.');
      guidePairs.push([centre, p32], [waistFront, p31], [p31, p32], [bottom, p31]);
      front(39, fb, 'Shape the sideseam down to 39.', 'Continue vertically below 38 to the hem.');
      front(40, cut, '40 from 13 equals 2ins.', 'Back along the chest line.');
      const axis = at(pocketX, chest.y);
      const B = front('B', down(axis, 12), 'Mark down 12ins. to B.', 'Start ½″ forward of 13.');
      const C = front('C', up(hemAt(pocketX), 10), 'C is 10ins. up from the bottom edge.', 'Measure vertically from the sloping hem.');
      front('D', pocket, 'D is midway for the pocket mouth.', 'Centre the pocket at the midpoint of B–C.');
      guidePairs.push([axis, B], [C, hemAt(pocketX)]);
      const p41 = front(41, right(a, 1.625), 'Mark the underarm cut through from 40 to 41.', 'Estimate 1⅝″ from the rear pocket end.');
      front(42, z, 'Across the pocket mouth to 42.', 'Forward end of the 7″ pocket.');
      mark(cut, p41);
      const mouthA = front(43, hemAt(z.x - 0.75), 'Mark up from 43 at the bottom edge to 42.',
        'Estimate ¾″ behind 42 at the hem. Take 31–33 forwards along the hem.');
      const mouthB = along(mouthA, bottom, dist(p31, p33));
      if (dist(p31, p33) > 1e-6) {
        hemWedge = { mouthA, mouthB, tip: z };
        mark(mouthA, z, mouthB);
      }
      const back = right(scye, 1.5), fore = down(right(back, 4.5), 0.75);
      const breast = [back, fore, up(fore, BREAST_WELT_HEIGHT), up(back, BREAST_WELT_HEIGHT)];
      weltPockets = { hip: jettedRun({ back: a, front: z }, 0.25), breast };
      mark(...breast, back);
    } else if (n !== 25) {
      const end = db ? at(cut.x, pocketY + 1) : underarmEnd;
      const leg = at(cut.x, y);
      const other = db ? left(leg, intake - take) : right(leg, intake - take);
      if (drape) {
        front(35, cut, '35 from 11 equals 2ins.', 'Back along the breast line.');
        front(36, other, 'Shape out at 36, the quantity 30 to 13.', 'Remaining third at the waist.');
      }
      if (n === 16) {
        front(33, cut, '33 from 13 equals 2ins.', 'Back on the breast line.');
        front(34, other, 'Shape the remaining one-third of 15 to 28 out of the dart at 34.', 'Finish on the pocket mouth.');
      }
      if (peakedDb) {
        front(37, cut, n === 18 ? '37 from 13 equals 2ins. for the position of the underarm cut.' : '37 from 13 equals 2ins.', 'Back on the chest line for the underarm cut.');
        front(38, other, n === 18 ? 'Suppress the remaining one-third of 31 to 15 at 38, marking the cut to finish 1in. above the pocket line.' : 'Shape one-third of 31 to 15 from the dart at 38.', 'Finish 1″ above the pocket.');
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
          ...(drape && { legs: [leg, other] as [Point, Point] }),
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
      if (n === 16) front(35, dart, 'Suppress ¼in. in the front cut at 35.', 'Estimate 2¼″ forward of 13.');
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
      const bottomTip = at(dart.x, db ? pocketY + 1 : pocket.y);
      if (drape) {
        front(37, right(dart, depth / 2), 'Mark ¼in. from the cut at 37.', 'Width across the waist dart.');
        const foot = front(38, lerp(fb, bottom, (dart.x - fb.x) / (bottom.x - fb.x)),
          'Continue the line through to the bottom edge at 38.', 'Close at pocket level and continue the single cut.');
        mark(bottomTip, foot);
      }
      darts.push({ tipUp: up(dart, 4), tipDown: bottomTip, belly: dart, width: depth, underarm: false });
      mark(up(dart, 4), left(dart, depth / 2), bottomTip, right(dart, depth / 2), up(dart, 4));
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
        // Keep the upper button on 14–29 at the break, the lower below 29.
        const buttonX = n === 17 && i === 0 ? breakPoint.x - stand : fromWaist;
        buttons.push(at(buttonX, breakPoint.y - i * (sideSlits ? 4.25 : 4)));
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
    waistCuts,
    hemWedge,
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
    backArm: tail ? paths.back!.segments[2]!.to : backArm,
    high,
  };
}
