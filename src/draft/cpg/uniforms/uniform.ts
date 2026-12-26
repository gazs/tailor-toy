import { standCollarPaper } from '../../mtoc2/standCollarPaper';
import { runLength } from '../../../geom/arclen';
import { draftStandCollar } from '../../mtoc2/standCollar';
import { armyPleat, navalPleat, rafPleat, tailInlay, skirtInlay, pleatDepth } from './backPleat';
import { overcoatFront } from '../overcoats/scye';
import { jacketBackHead, jacketFrontScye, jacketPitch, STEP } from '../../cpg18/sbJacketSeams';
import { reverseRun } from '../../../geom/path';
import { applyToPath, fromScale } from '../../../geom/mat';
import type { Point, Segment } from '../../../geom/types';
import { dist, lerp, add, scale } from '../../../geom/vec';
import { signedArea, reverse } from '../../../geom/path';
import { makePiece } from '../../../model/scene';
import type { Piece } from '../../../model/types';
import { uniformRings } from '../bodySeams';
import { OPTIONAL_DART } from '../jackets/sbCollar';
import { OVERCOAT_BUTTON_DIAMETER } from '../overcoats/drawing';
import { along, normalTo } from '../../bookGeometry';
import { buildAnnotations, type FoldSpec } from '../../annotations';
import { evalCubic, flattenCubic } from '../../../geom/bezier';
import { polylineCrossesX, segmentIntersect } from '../../../geom/intersect';
import { dartMouth, flipPoint, mouthOnEdge } from '../../pieces';
import type { DraftedPoint } from '../../registry';

export interface Measures {
  chest: number;
  waist: number;
  naturalWaist: number;
  seat?: number;
  fullLength?: number;
  xBack?: number;
  collar?: number;
  standHeight?: number;
}

// Construction distances on the page run downwards from O. Convert the inspection
// table and the annotation inputs to the engine's y-up frame at their boundaries.
const p = (x: number, y: number): Point => ({ x, y });
const move = (a: Point, dx: number, dy = 0) => p(a.x + dx, a.y + dy);
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
type Step = Point | Segment;

// These are the same strokes as the paper marks. Keep their tips and
// intake in drafting space so the tailor and the sewing plan see one cut.
export interface UniformDart {
  readonly kind: 'waist' | 'gorge' | 'underarm' | 'front' | 'back';
  readonly tipUp: Point;
  readonly tipDown: Point;
  readonly belly: Point;
  readonly width: number;
}

// In the open fronts, the drop below the shoulder is the intercept
// of the sloping gorge line. The engraved neckline rounds into that
// line before the cut. Estimated contact fractions follow each plate.
function openNeck(top: Point, intercept: Point, end: Point, fraction: number): Step[] {
  const contact = lerp(intercept, end, fraction);
  const depth = intercept.y - top.y;
  return [curve(move(top, depth * 0.13, depth * 0.55), lerp(intercept, contact, 0.45), contact), end];
}

// Intersect a monotone cubic with a horizontal construction line.
function atLevel(p0: Point, edge: Segment, y: number) {
  if (edge.kind !== 'cubic') throw Error('Expected a curved front edge');
  const c = { p0, c1: edge.c1, c2: edge.c2, p3: edge.to };
  let lo = 0, hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if ((evalCubic(c, mid).y < y) === (p0.y < edge.to.y)) lo = mid;
    else hi = mid;
  }
  return evalCubic(c, hi);
}

export function uniform(n: number, m: Measures) {
  const darts: UniformDart[] = [];
  let patches: { hip: Point[]; breast: Point[]; hipFlap: Point[]; breastFlap: Point[]; pleat?: Point[]; flapButtons?: Point[] } | undefined;
  const table: DraftedPoint[] = [];
  const pieces: Piece[] = [];
  const markings: [Point, Point][] = [];
  const optionals: [Point, Point][] = [];
  const guides: [string, string][] = [];
  const buttons: Point[] = [];
  const rows: Point[] = [];
  const folds: FoldSpec<string>[] = [];
  const notches: [string, Point][] = [];
  const fold = (a: Point, b: Point) => folds.push({ kind: 'between', from: flipPoint(a), to: flipPoint(b) });
  function hole(at: Point, dx: number) {
    draw(at, move(at, dx));
    draw(move(at, 0, -0.075), move(at, 0, 0.075));
  }
  let part = 'back';
  function mark(id: string | number, at: Point, book: string, reading: string) {
    table.push({ id: String(id), book, reading, part, at: flipPoint(at) });
    return at;
  }
  function draw(...points: Point[]) {
    for (let i = 1; i < points.length; i++) markings.push([flipPoint(points[i - 1]!), flipPoint(points[i]!)]);
  }
  function cut(label: string, start: Point, ...steps: Step[]) {
    const segments: Segment[] = [];
    let here = start;
    for (const step of [...steps, start]) {
      const segment: Segment = 'kind' in step ? step : { kind: 'line', to: step };
      if (dist(here, segment.to) > 1e-8) segments.push(segment);
      here = segment.to;
    }
    const path = { start, segments };
    pieces.push(makePiece(signedArea(path) > 0 ? path : reverse(path), { label }));
  }
  // The overcoats and Diagrams 46–47 have three fixed scye stretches. The fair
  // jacket curve subdivides adaptively, so keep its sewing stations.
  let armEnd = 3, turnIndex = 2, backEndIndex = 3;
  let hipWelt: Point[] | undefined;
  let breastWelt: Point[] | undefined;
  function finish() {
    const points = Object.fromEntries(table.map((t) => [t.id, t.at]));
    const annotations = buildAnnotations(points, {
      // BP almost coincides with 17 on paper. Show its notch beside the printed number.
      labelled: table.map((t) => t.id).filter(id => id !== 'BP'),
      guides,
      markings, optionals, folds, notchLength: 0.375,
      notches: notches.map(([id, target]) => [id, flipPoint(target)] as const),
      buttons,
      buttonDiameter: great ? OVERCOAT_BUTTON_DIAMETER : 0.75,
    });
    if (clerical || patrol || army) {
      const collar = standCollarPaper(m.collar ?? 15, m.standHeight);
      pieces.push(collar.piece);
      table.push(...collar.table);
      annotations.push(...collar.annotations);
    }
    return { pieces, rings: uniformRings(n, pieces), table, annotations, darts, buttons, rows, patches, hipWelt, breastWelt, armEnd, turnIndex, backEndIndex };
  }
  function gorgeDart(first: Point, tip: Point, last: Point, width: number) {
    const belly = flipPoint(lerp(first, last, 0.5));
    darts.push({ kind: 'gorge', tipUp: belly, tipDown: flipPoint(tip), belly, width });
    draw(first, tip, last);
  }
  function dart(at: Point, width: number, above: number, below: number, kind: UniformDart['kind'] = 'front') {
    const top = move(at, 0, -above);
    const foot = move(at, 0, below);
    darts.push({ kind, tipUp: flipPoint(top), tipDown: flipPoint(foot), belly: flipPoint(at), width });
    draw(top, move(at, width / 2), foot, move(at, -width / 2), top);
  }
  function pocket(a: Point, width: number, height: number, rise = 0) {
    const b = move(a, width, -rise);
    draw(a, b, move(b, 0, height), move(a, 0, height), a);
  }
  const hunt = n === 45,
    frock = n <= 47,
    clerical = n === 47,
    mess = n === 48,
    patrol = n === 49,
    reefer = n === 50,
    naval = n === 51,
    army = n === 52,
    longArmy = n === 53,
    service = n === 54,
    raf = n === 56;
  const great = naval || longArmy || raf;
  const direct = army || longArmy || raf;
  const panel = frock || mess || patrol || army;
  const s = m.chest / 3 + 6;
  const half = m.chest / 2;
  const diff = ((m.seat ?? m.chest) - m.chest) / 2;
  const depth = s / 2 + (great ? 0.5 : 0);
  const waist = m.naturalWaist + 0.25;
  const hip = waist + (army || raf ? 8 : longArmy ? 8.5 : 9);
  const length = mess ? waist + 3.5 : m.fullLength! + (longArmy || raf ? 0.5 : 0.25);
  const breastRule = '1 from O equals half scale' + (great ? ' plus ½in.' : '.');
  const O = mark('O', p(0, 0), breastRule, 'Origin at the centre back nape.');
  const one = mark(1, p(0, depth), breastRule, 'Down to the breast construction line.');
  mark(
    2,
    p(raf ? 0.5 : 0, waist),
    direct ? '2 from O equals waist length plus ¼in.' : '2 from O equals waist length plus a seam.',
    raf ? 'Suppress centre back ½in. at the waist.' : 'Down to the natural waist, allowing a quarter inch.',
  );
  const three = mark(
    3,
    p(0, frock ? waist + 1 : mess ? length : hip),
    frock
      ? '3 from 2 equals 1in.'
      : mess
        ? '3 from 2 equals 3½ins.'
        : army || raf
          ? '3 from 2 equals 8ins.'
          : longArmy
            ? '3 from 2 equals 8½ins.'
            : '3 from 2 equals 9ins.',
    frock
      ? 'Lower waist seam at the back.'
      : mess
        ? 'Bottom of the mess jacket back.'
        : 'Down to the hip construction line.',
  );
  const bottomId = mess ? 3 : n <= 46 ? 6 : 4;
  if (!mess)
    mark(
      bottomId,
      p(0, length),
      bottomId + ' from O equals full length plus ' + (longArmy || raf ? '½in.' : army ? '¼in.' : 'a seam.'),
      'Bottom of the centre back line.',
    );
  guides.push(['O', String(bottomId)]);
  const suppress = frock ? 0.75 : mess || naval || army ? 0 : reefer ? 0.625 : service ? 1 : 0.5;
  const base = p(suppress, waist);
  if (army) mark('A', base, '14 from A (on 2) equals one-ninth scale.', 'Use point 2 as the waist origin on the fold.');
  const origin =
    direct || mess
      ? 0
      : naval
        ? 0.375
        : patrol
          ? (suppress * depth) / waist
          : (suppress * (depth / 2)) / (waist - depth / 2);
  if (!direct) {
    const midId = mess ? 4 : naval ? 5 : service ? 8 : 7;
    mark(midId, p(0, depth / 2), midId + ' is half O to 1.', 'Halfway down the nape to breast line.');
    mark(
      midId + 1,
      p(0, depth / 4),
      `${midId + 1} is half O to ${midId}.`,
      'Quarter depth for the back shoulder.',
    );
  } else if (army)
    mark(5, p(0, depth / 4), '5 from O equals one-quarter of O-1.', 'Quarter depth for the across-back.');
  else if (raf) {
    mark(5, p(0, depth / 4), '5 from O equals quarter of O to 1.,', 'Quarter depth for the across-back.');
    mark('5X', p(0, depth / 4 + 2.5), '5X from 5 equals 2½ins.', 'Lower 5 for the measured back width.');
  } else {
    mark(5, p(0, depth / 2), '5 is midway O-1.', 'Halfway between the nape and breast.');
    mark(
      6,
      p(0, depth / 4 - 0.5),
      '6 from O equals half O-5 less ½in.',
      'Lift the upper quarter line half an inch.',
    );
  }
  if (!mess && !direct) {
    mark(
      'A',
      p(origin, depth),
      naval
        ? 'A from 1 equals ⅜in.'
        : patrol
          ? 'Line from O through 5 to 6 and the bottom edge.'
          : service
            ? '12 from A equals one-third of half chest.'
            : '11 from A equals one-third of half chest.',
      'Intersection of the back seam and breast line.',
    );
  }
  if (frock) {
    const book = n === 47 ? '5 from 2 and 6 from 3 are each ¾in.' : '4 and 5 are each ¾in.';
    mark(5, base, book, 'Back waist seam suppression to the right.');
    mark(n === 47 ? 6 : 4, move(base, 0, 1), book, 'Repeat on the lower waist line.');
  } else if (patrol || reefer || service || longArmy) {
    const id = longArmy ? 7 : 5;
    mark(
      id,
      base,
      `${id} from 2 equals ${reefer ? '⅝' : service ? '1' : '½'}in.`,
      'Right to suppress the back waist.',
    );
    if (!longArmy)
      mark(
        6,
        p(patrol ? (hip * suppress) / waist : service ? 0.5 : 0.25, hip),
        patrol
          ? 'Line from O through 5 to 6 and the bottom edge.'
          : service
            ? '6 from 3 equals ½in.'
            : '6 from 3 equals ¼in.',
        'Centre back seam on the seat line.',
      );
    if (service) mark(7, p(0.5, length), '7 from 4 equals ½in.', 'Back seam at the lower edge.');
  }
  const neckId = mess || army || raf ? 6 : naval ? 7 : longArmy ? 8 : service ? 10 : 9;
  const neckExtra = frock || reefer ? 0.25 : naval ? 0.375 : longArmy || raf ? 0.5 : 0;
  const neck = mark(
    neckId,
    p(s / 6 + neckExtra, 0),
    neckId +
      ' from O equals one-sixth scale' +
      (neckExtra
        ? ' plus ' +
          (neckExtra === 0.25 ? '¼' : neckExtra === 0.375 ? '⅜' : '½') +
          'in.'
        : '.'),
    'Across the top line to the back neck station.',
  );
  const high = mark(
    neckId + 1,
    move(neck, 0, army ? -1 : -0.75),
    `${neckId + 1} from ${neckId} equals ${army ? '1' : '¾'}in.`,
    'Raise the neck point above the top line.',
  );
  if (army) part = 'forepart';
  const frontId = mess ? 11 : naval ? 12 : army ? 28 : longArmy ? 21 : service ? 15 : raf ? 18 : 14;
  const ease = naval ? 5 : longArmy || raf ? 4.5 : patrol || mess ? 3.25 : army ? 2.75 : 3.5;
  const front = origin + half + ease;
  const chestStart = mess || direct ? '1' : 'A';
  const centre = mark(
    frontId,
    p(front, depth),
    `${frontId} from ${chestStart} equals half chest plus ${naval ? '5' : longArmy || raf ? '4½' : patrol || mess ? '3¼' : army ? '2¾' : '3½'}ins.`,
    'Right to the centre front on the breast line.',
  );
  guides.push(['1', String(frontId)]);
  const armyEdge = move(centre, 0.75);
  const waistId = raf ? 23 : longArmy ? 29 : army ? 'E' : frontId + 1;
  const frontWaist = mark(
    waistId,
    p(front, waist),
    raf
      ? 'Square down from 18 to 23 and 24.'
      : army
        ? 'D from C equals one-third of B to E.'
        : longArmy
          ? '28 is squared from 21, 29 and 30 also.'
          : patrol
            ? '15, 16 and 17 are squared from 14.'
            : frock
              ? 'Square down to 15 and 16.'
              : mess
                ? 'Square down to 12.'
                : `Square down to ${frontId + 1}, ${frontId + 2} and ${frontId + 3}.`,
    'Centre front squared down to the waist.',
  );
  guides.push(['2', String(waistId)], [String(frontId), String(waistId)]);
  if (frock) {
    mark(16, p(front, waist + 1), 'Square down to 15 and 16.', 'Project the front to the lower waist line.');
    if (!hunt)
      mark(
        17,
        p(front, waist + (n === 46 ? 2 : 1.5)),
        n === 46 ? '17 from 16 equals 1in.' : '17 from 16 equals ½in.',
        'Below 16 for the waist seam drop.',
      );
  } else if (mess) {
    mark(13, p(front, waist + 4), '13 from 12 equals 4ins.', 'Four inches below the front waist.');
  } else if (army) {
    // Unlike the other jackets, 29 is on the hem line.
    mark(29, p(front, length), '29 is squared from 28.', 'Drop the centre front to the bottom line.');
    mark(30, armyEdge, '30 from 28 equals ¾in.', 'Add the breast overlap towards the right.');
    mark(31, p(front, length + 1), '31 from 29 is 1in.', 'Front hem drop below the bottom line.');
  } else if (raf) {
    mark(24, p(front, length), 'Square down from 18 to 23 and 24.', 'Square through the waist to the hem.');
    mark(25, p(front + 4.5, length), '25 from 24 equals 4½ins.', 'Front stand at the lower edge.');
  } else {
    const seatId = longArmy ? 28 : Number(waistId) + 1;
    if (!longArmy)
      mark(
        seatId,
        p(front, hip),
        patrol ? '15, 16 and 17 are squared from 14.' : `Square down to ${waistId}, ${seatId} and ${seatId + 1}.`,
        'Square down to the front hip station.',
      );
    const hemId = longArmy ? 30 : seatId + 1;
    mark(
      hemId,
      p(front, length),
      longArmy
        ? '28 is squared from 21, 29 and 30 also.'
        : patrol
          ? '15, 16 and 17 are squared from 14.'
          : `Square down to ${waistId}, ${seatId} and ${hemId}.`,
      'Project the centre front to the hem.',
    );
    mark(
      hemId + 1,
      p(front, length + 0.75),
      `${hemId + 1} from ${hemId} equals ¾in.`,
      'Drop below the bottom line for the hem.',
    );
  }
  const first = mess ? 8 : naval ? 9 : army ? 23 : longArmy ? 18 : service ? 12 : raf ? 'A' : 11;
  const second = raf ? 'B' : Number(first) + 1;
  const scyeId = raf ? 16 : Number(first) + 2;
  const a = mark(
    first,
    p(origin + half / 3 + (longArmy || raf ? 0.5 : 0), depth),
    raf
      ? 'A from 1 equals one-third half chest plus ½in.'
      : longArmy
        ? '18 from 1 equals one-third half chest plus ½in.'
        : army ? '23 from 1 equals one-third half chest.' : `${first} from ${chestStart} equals one-third of half chest.`,
    'First breast division, right from the back.',
  );
  const b = mark(
    second,
    move(a, (raf ? s : half) / 4 + (longArmy || raf ? 0.5 : 0)),
    raf
      ? 'B from A equals one-quarter scale plus ½in.'
      : longArmy
        ? '19 from 18 equals one-fourth half chest plus ½in.'
        : army ? '24 from 23 equals one-fourth half chest.' : `${second} from ${first} equals one-fourth of half chest.`,
    'Second breast division, under the arm.',
  );
  const scye = mark(
    scyeId,
    move(b, naval ? 4 : mess || patrol ? 2.75 : army ? 2.25 : raf ? 3.25 : 3),
    `${scyeId} from ${second} equals ${naval ? '4' : mess || patrol ? '2¾' : army ? '2¼' : raf ? '3¼' : '3'}ins.`,
    'Extend to the vertical front scye line.',
  );
  const stationId =
    hunt || naval || raf ? 17 : mess ? 14 : army ? 27 : longArmy ? 22 : reefer || patrol ? 19 : service ? 20 : 18;
  const station = mark(
    stationId,
    move(scye, s / 6 + (n === 47 ? 1 : naval ? 0.75 : 0.5)),
    `${stationId} from ${scyeId} equals one-sixth scale plus ${n === 47 ? '1' : naval ? '¾' : '½'}in.`,
    'Move towards the centre front for the neck station.',
  );
  const topId = army ? 32 : raf ? 20 : stationId + 1;
  const top = mark(
    topId,
    p(station.x, army || raf ? 0 : depth - (longArmy ? s / 2 : half / 2) - (naval || longArmy ? 0.5 : 0)),
    army
      ? '32 is squared from 27.'
      : raf
        ? 'Square up from 17 to locate 20 on line from O.'
        : longArmy
          ? '23 from 22 equals half scale plus ½in.'
          : naval
            ? '18 from 17 equals one-fourth chest plus ½in.'
            : `${topId} from ${stationId} equals one-fourth of chest.`,
    'Square up from the breast line to the front neck.',
  );
  guides.push([String(stationId), String(topId)]);
  const spread = patrol || service || naval ? 1 : 0.75;
  if (army) part = 'back';
  const across = direct
    ? m.xBack! + (army ? 0.25 : longArmy ? 0.75 : 1)
    : scye.x - half / 4 - (naval ? 1.25 : 0.75);
  const backScye = mark(
    army ? 8 : longArmy ? 10 : raf ? 'S' : topId + 1,
    p(across, longArmy ? depth / 4 - 0.5 : raf ? depth / 4 + 2.5 : depth),
    army
      ? '8 from 1 equals x-back plus ¼in.'
      : longArmy
        ? '10 from 6 equals x-back plus ¾in.'
        : raf
          ? 'S from 5X equals the x-back plus 1in.; square up and down.'
          : `${topId + 1} from ${scyeId} equals one-fourth of half chest plus ${naval ? '1¼' : '¾'}in.`,
    direct ? 'Apply the measured half back and stated allowance.' : 'Left from the front scye on the breast line.',
  );
  if (army) {
    mark(10, p(across, depth / 4), 'Square up to 9, 10, 11.', 'Across-back on the quarter depth level.');
    mark(
      9,
      p(across, depth * 0.625 - 1),
      '9 from 10 equals half of 8 to 10 less 1in.',
      'Down towards the sidebody pitch.',
    );
    mark(11, p(across, depth / 4 - 0.75), '11 from 10 equals ¾in.', 'Raise the shoulder guide station.');
  } else if (longArmy) {
    mark(11, p(across, depth), '11 is squared from 10.', 'Project the across-back to the breast.');
    mark(12, move(backScye, 0, -0.5), '12 from 10 equals ½in.', 'Raise the shoulder guide station.');
  } else if (raf) {
    mark(
      8,
      p(across, depth / 4),
      'S from 5X equals the x-back plus 1in.; square up and down.',
      'Project through S to the quarter line.',
    );
    mark(
      9,
      p(across, depth),
      'S from 5X equals the x-back plus 1in.; square up and down.',
      'Project through S to the breast line.',
    );
    mark(11, p(across, depth / 4 - 0.5), '11 from 8 equals ½in.', 'Raise the shoulder guide station.');
  } else {
    const midId = topId + 2;
    if (!naval)
      mark(
        midId,
        p(across, depth / 2),
        `Square up to ${midId} and ${midId + 1}.`,
        'Square up to the half depth station.',
      );
    const quarterId = naval ? 20 : midId + 1;
    mark(
      quarterId,
      p(across, depth / 4),
      naval ? 'Square up to 20.' : `Square up to ${midId} and ${quarterId}.`,
      'Square up to the quarter depth station.',
    );
    const book = naval
      ? '21 and 22 from 20 are each 1in.'
      : hunt
        ? '22 and 23 are each ¾in. from 21.'
        : n === 46
          ? '23 and 24 from 22 are each ¾in.'
          : n === 47
            ? '23 and 24 from 22 are each ¾in.'
            : mess
              ? '19 and 20 from 18 equals ¾in.'
              : patrol
                ? '24 and 25 are each 1in. from 23.'
                : reefer
                  ? '24 and 25 are each ¾in. from 23.'
                  : '25 and 26 are each 1in. from 24.';
    const reverseIds = hunt || n === 47;
    mark(
      quarterId + (reverseIds ? 2 : 1),
      p(across, depth / 4 - spread),
      book,
      'Raise to the back shoulder guide.',
    );
    mark(
      quarterId + (reverseIds ? 1 : 2),
      p(across, depth / 4 + spread),
      book,
      'Lower to guide the front shoulder.',
    );
  }
  const shoulderId = hunt
    ? 24
    : mess
      ? 21
      : naval
        ? 23
        : army || raf
          ? 12
          : longArmy
            ? 13
            : patrol || reefer
              ? 26
              : service
                ? 27
                : 25;
  const shoulder = mark(
    shoulderId,
    p(
      across + (frock || direct ? 0.75 : 1),
      direct
        ? backScye.y - (army ? depth * 0.75 : raf ? 2.5 : 0.5) - (army ? 0.75 : raf ? 0.5 : 0)
        : depth / 4 - spread,
    ),
    army
      ? '12 from 11 equals ¾in.'
      : longArmy
        ? '13 from 12 equals ¾in.'
        : raf
          ? '12 from 11 equals ¾in.'
          : hunt
            ? '24 from 23 equals ¾in.'
            : n === 46
              ? '25 from 23 equals ¾in.'
              : n === 47
                ? '25 from 24 equals ¾in.'
                : `${shoulderId} from ${shoulderId - 2} equals 1in.`,
    'Square right from the raised back station to the shoulder tip.',
  );
  part = 'forepart';
  const guide = p(across, direct ? backScye.y - (army ? depth * 0.75 : raf ? 2.5 : 0) : depth / 4 + spread);
  const tipId = army ? 33 : longArmy ? 24 : raf ? 21 : shoulderId + 1;
  const tip = mark(
    tipId,
    along(top, guide, dist(high, shoulder) - (army ? 0.25 : 0.375)),
    army
      ? '33 from 32 equals 7-12 less ¼in.'
      : raf
        ? '21 from 20 is ⅜in. less than 7 to 12.'
        : longArmy ? '24 from 23 equals 9-13 less ⅜in.' : `${tipId} from ${topId} equals ${neckId + 1} to ${shoulderId} less ⅜in.`,
    'Walk the eased shoulder length towards the lower back guide.',
  );
  const drop = army || raf ? 0.75 : longArmy ? 0.875 : reefer ? 0.375 : 0.5;
  const tipDown = mark(
    tipId + 1,
    add(tip, scale(normalTo(top, guide, tip, scye), drop)),
    hunt
      ? '25 from 18 equals 10 to 24 less ⅜in., lower ½in. to 26.'
      : `${tipId + 1} from ${tipId} equals ${army || raf ? '¾' : longArmy ? '⅞' : reefer ? '⅜' : '½'}in.`,
    'Drop square to the shoulder guide towards the armhole.',
  );
  const hollow = mark(
    army ? 26 : longArmy ? 26 : raf ? 'C' : tipId + 2,
    move(scye, 0, army ? -1.25 : naval ? -0.75 : longArmy || raf ? -0.5 : -1.5),
    army
      ? '26 from 25 equals 1¼ins.'
      : longArmy
        ? '26 from 20 equals ½in.'
        : raf
          ? 'C from 16 equals ½in.'
          : n === 46 || n === 47 ? '28 from 13 equals 1½ins.' : `${tipId + 2} from ${scyeId} equals ${naval ? '¾' : '1½'}in.`,
    'Up the front scye line to the turn of the armhole.',
  );

  // On the narrow backs the armhole crosses two seams. The sidebody begins at
  // the horizontal pitch mark. Its lower end lies just below the waist.
  const waistEase = frock ? 2.5 : mess ? 2.25 : patrol || army ? 2.75 : naval ? 4.5 : raf ? 4 : 3;
  const allowance = front - suppress - m.waist / 2 - waistEase - (naval ? 1 : 0);
  // No. 1 rises more steadily from O than the shallower backs.
  const neckRun = army
    ? curve(p(high.x * 0.3, 0), move(high, -0.8, 0.55), high)
    : curve(p(high.x * 0.44, 0), move(high, -0.5, 0.58), high);
  const rear: Step[] = [neckRun, shoulder];
  const fore: Step[] = [];
  const backBottomX = patrol ? (suppress * length) / waist : service ? 0.5 : reefer ? 0.25 : frock ? 0.75 : 0;
  const bottom = p(backBottomX, length);
  const hemY = length + (army || raf ? 1 : 0.75);
  const centreLine: Step[] = [
    bottom,
    p(patrol ? (suppress * hip) / waist : service ? 0.5 : reefer ? 0.25 : 0, hip),
    base,
    ...(patrol ? [] : [p(0, depth / 2)]),
  ];
  let frontSide: Point;
  let frontBottom: Point;
  const armDepth = depth + (naval ? 1 : longArmy || raf ? 0.625 : 0);
  const floor = p(naval ? scye.x - 2 : b.x + (raf ? 0.75 : longArmy ? 0.5 : 0), armDepth);
  const shoulderToScye = curve(move(hollow, 0.1, -1.2), lerp(hollow, tipDown, 0.72), tipDown);
  const upper: Step[] = [
    curve(move(floor, (scye.x - floor.x) * 0.65), move(hollow, 0, 0.9), hollow),
    shoulderToScye,
    top,
  ];
  function jacketRound(start: Point, low: Point) {
    // Uniform outlines run upwards from the seam head in page coordinates.
    const run = jacketFrontScye(flipPoint(tipDown), flipPoint(hollow), flipPoint(low), flipPoint(start));
    const { segments } = applyToPath(fromScale(1, -1), reverseRun(run));
    armEnd = segments.length;
    turnIndex = segments.findIndex(seg => dist(seg.to, hollow) < 1e-7) + 1;
    return segments;
  }
  const springY = frock ? waist + 1.5 : waist + 2;
  if (panel) {
    part = 'back';
    const backWidth = army ? s / 9 : frock ? s / 12 : s / 8;
    const backAtWaist = mark(
      hunt || frock ? 33 : mess ? 29 : patrol ? 34 : 14,
      move(base, backWidth),
      hunt
        ? '33 and 34 are each one-twelfth of the scale.'
        : n === 46
          ? '33 and 34 are each one-twelfth scale from 4 and 5.'
          : n === 47
            ? '33 and 34 from 5 and 6 are each one-twelfth of the scale.'
            : mess
              ? '29 from 2 equals one-eighth scale.'
              : patrol
                ? '34 from 5 equals one-eighth scale.'
                : '14 from A (on 2) equals one-ninth scale;',
      'Measure the narrow back across the natural waist.',
    );
    const join = mark(
      frock ? 35 : mess ? 30 : patrol ? 36 : 13,
      p(army ? 3.25 : origin + backWidth + 1.75, depth),
      hunt
        ? '35 from A equals 33 to 5 plus 1¾ins.'
        : n === 47
          ? '35 from A equals 5 to 33 plus 1¾ins.'
          : mess
            ? '30 from 1 equals 29 to 2 plus 1¾ins.'
            : army
              ? '13 from 1 equals 3¼ins.'
              : patrol
                ? '35 from 6 equals one-eighth scale plus ½in.'
                : '33 and 34 are each one-twelfth scale from 4 and 5.',
      patrol || n === 46
        ? 'Position guessed from the neighbouring narrow-back construction.'
        : 'Square across the breast to the sidebody seam.',
    );
    const pitch = mark(
      hunt ? 30 : frock ? 31 : mess ? 27 : patrol ? 32 : 18,
      p(across, army ? depth * 0.625 - 1 + 0.375 : depth / 2 + 0.25),
      army
        ? '18 from 9 equals ⅜in.'
        : hunt
          ? '30 from 20 equals ¼in., mark out ½in. to 31.'
          : frock
            ? '31 from 21 equals ¼in.'
            : mess
              ? '27 from 17 equals ¼in.'
              : '32 from 22 equals ¼in.',
      'Lower from the across-back line to the top of the sidebody.',
    );
    const panelStart = mark(
      army ? 'X' : hunt ? 31 : frock ? 32 : mess ? 28 : 33,
      move(pitch, 0.5),
      army
        ? 'X from 18 equals ½in. full.'
        : hunt
          ? '30 from 20 equals ¼in., mark out ½in. to 31.'
          : n === 46
            ? '31 from 21 equals ¼in., mark out ½in. to 32.'
            : n === 47
              ? '32 from 31 equals ½in.'
              : mess
                ? '28 from 27 equals ½in.'
                : '33 from 32 equals ½in.',
      frock ? 'Step out ½″ on the sidebody from the shared blade seam.' : 'Overlap half an inch at the sidebody head.',
    );
    const backHip = p((patrol ? (hip * suppress) / waist : backAtWaist.x - backWidth) + backWidth + 0.5, hip);
    const backEnd = frock ? move(backAtWaist, 0, 1) : mess ? move(backAtWaist, 0, 2.75) : p(backHip.x, length);
    if (frock)
      mark(
        34,
        backEnd,
        n === 47
          ? '33 and 34 from 5 and 6 are each one-twelfth of the scale.'
          : n === 46
            ? '33 and 34 are each one-twelfth scale from 4 and 5.'
            : '33 and 34 are each one-twelfth of the scale.',
        'Repeat the waist width on the lower line.',
      );
    if (army) {
      fold(O, bottom);
      mark(15, backEnd, '15 from 4 equals one-ninth scale plus ½in.', 'Bottom width to the sidebody seam.');
    }
    if (mess)
      mark(31, backEnd, '31 from 29 equals 2 to 3 less ¾in.', 'Raise three quarters above the back bottom.');
    if (patrol) mark(35, backHip, '35 from 6 equals one-eighth scale plus ½in.', 'Back width at the seat line.');
    // Continue 34 to the hem. The outer extension forms the pleat,
    // independently of the vent extension on the centre-back side.
    const tailFoot = p(backEnd.x, length);
    if (hunt) fold(move(base, 0, 1), bottom);
    if (clerical) {
      fold(backEnd, tailFoot);
      fold(move(base, 0, 1), bottom);
    }
    const backFinish: Step[] = clerical
      ? [backEnd, move(backEnd, tailInlay), move(tailFoot, tailInlay), move(bottom, -1.25),
          p(-0.5, waist + 1), move(base, 0, 1), base, p(0, depth / 2)]
      : hunt
      ? [backEnd, tailFoot, bottom, move(bottom, -1.25), p(-0.5, waist + 1),
          move(base, 0, 1), base, p(0, depth / 2)]
      : frock
      ? [backEnd, move(base, 0, 1), bottom, move(bottom, -1.25), p(-0.5, waist + 1), p(0, waist + 1), one]
      : mess
        ? [backEnd, curve(move(backEnd, -0.9), move(three, 0.5, -0.25), three)]
        : [backHip, backEnd, ...centreLine];
    const backHead = frock && !hunt
      ? curve(move(shoulder, -0.45, 1), move(pitch, 0, -1.4), pitch)
      : jacketBackHead(shoulder, pitch);
    if (mess) {
      const bp = mark('BP', atLevel(shoulder, backHead, depth / 2),
        'Measure round the underscye from P to 22 and apply diagonally from 14 to 21.',
        'Estimated back pitch on the scye at the level of 17, above the blade seam at 27.');
      notches.push(['BP', move(bp, -1)]);
    }
    // On 48 the blade seam climbs into 27. Continue that slope to
    // the sidebody step, then turn down the short diagonal to 28.
    const bladeHead = mess || frock ? pitch : panelStart;
    const bladeControl = (head: Point) => mess ? move(head, -1.6, 0.625) : move(head, -2);
    const breastControl = mess ? move(join, 0.75, -2) : move(join, 0.55, -2);
    cut(
      'back',
      O,
      ...rear,
      backHead,
      curve(bladeControl(pitch), breastControl, join),
      mess ? curve(move(join, -1, 2.65), move(backAtWaist, 0.15, -2.65), backAtWaist)
        : curve(move(join, -0.7, 2.5), move(backAtWaist, 0, -2), backAtWaist),
      ...backFinish,
    );
    part = 'sidebody';
    const frontJoin = mark(
      hunt ? 28 : frock ? 29 : mess ? 25 : patrol ? 30 : 16,
      p(across + (n === 47 || patrol ? 1.25 : army ? 1 : 1.5), depth),
      army
        ? '16 from 8 equals 1in.'
        : hunt
          ? '28 from 19 equals 1½ins., go up 1in. to 29 and mark two seams.'
          : frock
            ? n === 46
              ? '29 from 20 equals 1½ins., go up 1in. to 30 and mark two seams.'
              : '29 from 20 equals 1¼ins.'
            : mess
              ? '25 from 16 equals 1½ins.'
              : '30 from 21 equals 1¼ins.',
      'Move towards the forepart on the breast line.',
    );
    const seamTop = mark(
      hunt ? 29 : frock ? 30 : mess ? 26 : patrol ? 31 : 17,
      move(frontJoin, 0, army ? -s / 12 - 0.25 : -1),
      army
        ? '17 from 16 equals one-twelfth scale plus ¼in.'
        : hunt
          ? '28 from 19 equals 1½ins., go up 1in. to 29 and mark two seams.'
          : n === 46
            ? '29 from 20 equals 1½ins., go up 1in. to 30 and mark two seams.'
            : n === 47
              ? '30 from 29 equals 1in.'
              : mess
                ? '26 from 25 equals 1in.'
                : '31 from 30 equals 1in.',
      'Raise to meet the underside of the scye.',
    );
    const leftGap = frock ? 1.25 : army ? 0.5 + allowance / 3 : allowance / 2;
    const left = mark(
      hunt ? 36 : frock ? 37 : mess ? 32 : patrol ? 39 : 'D',
      move(backAtWaist, leftGap),
      hunt
        ? '36 from 33 equals 1¼ins. of 32 to 15.'
        : n === 46
          ? '37 from 33 equals 1¼ins.'
          : n === 47
            ? '37 from 33 equals 1¼ins. of the difference between 15 to 36.'
            : mess
              ? '32 from 29 equals half A to 12.'
              : patrol
                ? '39 from 34 equals 37 to 38.'
                : 'D from C equals one-third of B to E.',
      'Shift right for back waist suppression.',
    );
    const sideSpan = frontJoin.x - join.x;
    const right = mark(
      hunt ? 38 : frock ? 39 : mess ? 34 : patrol ? 40 : 19,
      army ? p(frontJoin.x, waist) : move(left, sideSpan - (frock || mess ? 0.5 : 0)),
      hunt
        ? '38 from 36 equals 35 to 28 less ½in.'
        : frock
          ? '39 from 37 equals 35 to 29 less ½in.'
          : mess
            ? '34 from 32 equals ½in. less than 30 to 25.'
            : patrol
              ? '40 from 41 equals 38 to 15.'
              : '20 from 19 equals ½in.',
      frock || mess
        ? 'Reduce the chest span by half an inch.'
        : 'Waist position guessed from the sidebody breadth at chest.',
    );
    frontSide = mark(
      hunt ? 39 : frock ? 40 : mess ? 35 : patrol ? 41 : 'F',
      move(right, army ? allowance / 2 : (allowance - leftGap) * (mess ? 2 / 3 : 1)),
      hunt
        ? '39 from 38 equals the remainder of 32 to 15.'
        : n === 46
          ? '40 from 39 equals the remainder of 36 to 15.'
          : n === 47
            ? '40 from 39 is the remainder of 36—15.'
            : mess
              ? '35 from 34 equals two-thirds of B to 12.'
              : patrol
                ? '40 from 41 equals 38 to 15.'
                : 'F from 19 equals half of B to E.',
      'Remaining suppression between sidebody and front.',
    );
    // Walk 32–33 on the lean shown on p. 107, keeping the printed length.
    const leftEnd = mess ? along(left, move(left, -0.3125, 3.25), dist(backAtWaist, backEnd) + 0.5)
      : frock ? p(left.x, springY) : p(backEnd.x - (patrol ? 0.25 : 0), length);
    // Carry both legs of the suppression through 38/39 to the lower waist.
    const extend = (q: Point) => along(seamTop, q, dist(seamTop, q) + 0.75);
    // The side openings on 52 straighten below the seat. Carry only
    // a quarter of the waist-to-hip slope into the free vent edges.
    const extendHip = (q: Point, x: number) => p(x + (x - q.x) * 0.25 * (length - hip) / (hip - waist), length);
    const rightEnd = army ? extendHip(move(right, -0.5), right.x + 0.5) : hunt ? extend(right)
      : frock || mess ? move(right, mess ? 0.2 : 0, mess ? 2 : n === 46 ? 1 : 0.75) : p(frontJoin.x + diff / 2, length);
    frontBottom = army ? extendHip(frontSide, right.x + 0.5 - diff) : hunt ? extend(frontSide) : frock || mess ? move(frontSide, mess ? -0.2 : 0, rightEnd.y - waist) : p(frontJoin.x - diff / 2, length);
    if (frock || mess) {
      mark(
        hunt ? 37 : frock ? 38 : 33,
        leftEnd,
        hunt
          ? '37 from 36 equals ½in. more than 33 to 34.'
          : frock
            ? n === 46 ? '38 from 37 equals 33 from 34 plus ½in.' : '38 from 37 equals 33 to 34 plus ½in.'
            : '33 from 32 equals 29 to 31 plus ½in.',
        n === 46 ? 'Read 33 from 34 as the distance between them, as on Diagram 47.' : 'Bottom of the sidebody on the back seam.',
      );
      const text = hunt
        ? '40 and 41 are each ¾in.'
        : n === 46
          ? '41 and 42 are each 1in. from 39 and 40.'
          : n === 47
            ? '41 and 42 are each ¾in. from 39 and 40.'
            : '36 and 37 are each 2ins. below.';
      mark(hunt ? 40 : frock ? 41 : 36, rightEnd, text, 'Bottom of the sidebody on the front seam.');
      mark(hunt ? 41 : frock ? 42 : 37, frontBottom, text, 'Front seam lowered the same distance.');
    }
    // D52. 19 is the construction line. The sidebody runs through
    // 20 and 21, the forepart through F and 22. Continue to the hem.
    const sideWaist = army ? move(right, -0.5) : right;
    const sideHip = army ? p(right.x + 0.5, hip) : p(rightEnd.x, hip);
    const foreHip = army ? move(sideHip, -diff) : p(frontBottom.x, hip);
    if (army) {
      mark('C', move(backAtWaist, 0.5), 'C from 14 equals ½in.', 'Half inch to the right of the back waist.');
      mark(20, sideWaist, '20 from 19 equals ½in.', 'Left from the waist seam station.');
      mark(
        21,
        sideHip,
        '21 is ½in. outside line from 19.',
        'Half an inch beyond the seam at the hip.',
      );
      mark(
        22,
        foreHip,
        '22 from 21 equals difference between half chest and half seat measures.',
        'Across the seam by the hip overlap.',
      );
    }

    const bladeHip = p(leftEnd.x, hip);
    const ventTop = (q: Point, foot: Point) => lerp(q, foot, -1.5 / (length - hip));
    if (patrol) {
      const text = 'Overlap at the hips, half the difference between chest and seat measures.';
      mark(42, foreHip, text, 'Share the hip overlap equally about the side seam.');
      mark(43, sideHip, text, 'Opposite end of the hip overlap.');
    }
    if (army) {
      // Both vent facings on p.115, estimated one inch wide.
      for (const [q, foot, sign] of [[sideHip, rightEnd, 1], [foreHip, frontBottom, -1]] as const) {
        const tack = ventTop(q, foot);
        fold(tack, foot);
        draw(tack, move(tack, sign, -0.25), move(foot, sign), foot);
      }
    }
    if (patrol) mark(44, bladeHip, '44 from 35 equals ¼in.', 'Overlap the back at the hip.');
    // D48 shows slightly wider flats at 26 than the ordinary jacket step.
    const step = mess ? 0.3125 : STEP;
    const scyeStart = move(seamTop, step);
    const scyeEnd = move(seamTop, -step);
    cut(
      'sidebody',
      join,
      curve(breastControl, bladeControl(bladeHead), bladeHead),
      ...(mess ? [move(panelStart, -STEP, -0.1875), panelStart] : frock ? [panelStart] : []),
      ...(mess
        ? [curve(move(panelStart, -0.16, 1.1), move(scyeEnd, -0.45, -0.95), scyeEnd), seamTop]
        : frock ? [curve(move(panelStart, -0.125, 1.4), move(scyeEnd, -0.4, -0.5), scyeEnd), seamTop]
          : [curve(move(panelStart, 0, 1), move(scyeEnd, 0, -1), scyeEnd), seamTop]),
      mess ? curve(move(frontJoin, 0, 2), move(right, 0, -3), right) : army ? curve(move(frontJoin, 0, 2), move(sideWaist, 0, -3), sideWaist) : right,
      ...(army ? [ventTop(sideHip, rightEnd), sideHip] : patrol ? [sideHip] : []),
      rightEnd,
      curve(move(rightEnd, -1.5), move(leftEnd, 2, mess ? -0.65 : -0.25), leftEnd),
      ...(patrol ? [bladeHip] : []),
      left,
      mess ? curve(move(left, -0.1, -2.65), move(join, -0.6, 2.65), join)
        : frock ? curve(move(left, 0, -(waist - depth) * 0.55), move(join, -0.55, 2), join)
        : curve(move(left, 0, -2), move(join, -0.4, 2), join),
    );
    // At chest 30 the seam head is directly above the breast division.
    // On No. 1 the underarm dart ends on the round. The patrol dart is internal.
    const low = p(
      hunt ? lerp(seamTop, scye, 0.55).x : mess ? lerp(seamTop, scye, 2 / 3).x : patrol ? b.x : army ? Math.max(b.x, scyeStart.x + 0.5) : Math.max(floor.x, seamTop.x + 1),
      floor.y,
    );
    const width = low.x - scyeStart.x;
    fore.push(
      ...(frock && !hunt ? [
        curve(move(scyeStart, width * 0.4, clerical ? 0.55 : 0.05), move(low, -width * 0.4), low),
        ...upper.slice(0, 2),
      ] : jacketRound(scyeStart, low)),
      mess ? curve(move(tipDown, 1.3, -0.88), move(top, -1.8, 0.65), top) : top,
    );
    part = 'forepart';
    const hem = mess
      ? p(front - 0.75, waist + 4)
      : frock
        ? p(front, waist + (n === 46 ? 2 : 1.5))
        : p(army ? armyEdge.x : front + 1, hemY);
    const waistMeasure = mark(
      hunt ? 32 : frock ? 36 : mess ? 'A' : patrol ? 37 : 'B',
      move(frontWaist, -allowance),
      hunt
        ? '32 from 5 equals half waist plus 2½ins.'
        : frock
          ? '36 from 5 equals half waist plus 2½ins.'
          : mess
            ? 'A from 2 equals half waist plus 2¼ins.'
            : patrol
              ? '37 from 5 equals half waist plus 2¾ins.'
              : 'B from A equals half waist plus 2¾ins.',
      'Apply the half waist and ease from the centre back.',
    );
    if (patrol)
      mark(
        38,
        lerp(waistMeasure, frontWaist, 0.5),
        '38 is half 37 to 15.',
        'Divide the waist suppression equally.',
      );
    if (hunt) mark(43, hem, '43 from 16 equals ½in.', 'Half inch below the lower waist.');
    if (mess)
      mark(
        45,
        hem,
        'Add ½in. for the front edge at 44 and shape down to 45, ¾in. from 13.',
        'Left of the dropped centre front.',
      );
    const breastPocket = move(scye, 1, -1.25);
    const frontEdges: Step[] = [];
    if (hunt || n === 46 || mess) {
      const neckStation = mark(
        hunt ? 52 : mess ? 39 : 53,
        move(top, s / 6 + 0.5),
        hunt
          ? '52 from 18 equals one-sixth scale plus ½in.'
          : mess
            ? '39 from 15 equals one-sixth scale plus ½in.'
            : '53 from 19 equals one-sixth scale plus ½in.',
        'Forward from the neck to square down for the gorge.',
      );
      const gorge = mark(
        hunt ? 53 : mess ? 40 : 54,
        n === 46 ? along(neckStation, centre, s / 6) : move(neckStation, 0, s / 6 + (mess ? 0.25 : 0)),
        hunt
          ? '53 from 52 equals one-sixth scale.'
          : mess
            ? '40 from 39 equals one-sixth scale plus ¼in.'
            : '54 from 53 equals one-sixth scale.',
        n === 46 ? 'Measure towards 14 on the sloping guide from 53.' : 'Square down from the forward neck station.',
      );
      const notch = move(top, 0, mess ? 1.75 : 2);
      mark(
        hunt ? 54 : mess ? 41 : 55,
        notch,
        hunt ? '54 from 18 equals 2ins.' : mess ? '41 from 15 equals 1¾ins.' : '55 from 19 equals 2ins.',
        'Down the neck line to the revers.',
      );
      mark(
        hunt ? 55 : mess ? 43 : 56,
        move(top, 1),
        hunt ? '55 from 18 equals 1in.' : mess ? '43 from 15 equals 1in.' : '56 from 19 equals 1in.',
        'Top station of the lapel roll line.',
      );
      if (hunt) frontEdges.push(...openNeck(top, notch, gorge, 0.58));
      guides.push(hunt ? ['54', '53'] : mess ? ['41', '40'] : ['55', '54']);
      if (hunt) {
        const start = mark(56, move(gorge, 1), '56 from 53 equals 1in., mark a seam.', 'Forward for the separate lapel.');
        const breast = mark(58, move(centre, 4), '58 from 14 equals 4ins.', 'Lapel width on the breast line.');
        const foot = mark(
          59,
          move(hem, 0.5, 1),
          '59 from 14 equals 14 to 43 plus 44 to 45 less ½in.',
          'Length of the lapel including its seam.',
        );
        const end = mark(60, move(foot, 2.5), '60 from 59 equals 2½ins.', 'Width at the bottom of the lapel.');
        const lapel = mark(
          57,
          move(gorge, 1 + Math.sqrt(5), -2),
          '57 from 56 equals 3ins.',
          'Guessed angle of the separate lapel peak.',
        );
        // Both joining edges turn at 14. Above it, close 53 to 56
        // like a gorge dart when the revers is sewn to the front.
        frontEdges.push(centre);
        gorgeDart(gorge, centre, start, dist(gorge, start));
        cut('lapel', start, lapel, curve(move(lapel, 1, 3), move(breast, 0, -3), breast),
          curve(move(breast, 0, 4), move(end, 0.7, -3), end), foot, centre);
        // GUESSED: three working rows, spaced to clear the crease. Page 100 gives none.
        // Diagram 45 breaks the crease about 13⅞″ below 18, ⅝″ above the top row.
        // Widen each file by ¼″ per row towards the lapel break.
        for (let i = 0; i < 3; i++) {
          const offset = 2.25 + i * 0.25;
          const eye = p(front + offset, hem.y - 1 - 1.5 * i);
          rows.push(flipPoint(eye));
          buttons.push(flipPoint(eye), flipPoint(move(eye, -2 * offset)));
        }
        draw(move(top, 1), p(front + 3.85, hem.y - 4.625));
      } else if (mess) {
        const foot = mark(
          44,
          move(frontWaist, 0.5, -1.5),
          'Add ½in. for the front edge at 44 and shape down to 45, ¾in. from 13.',
          'Break of the revers, estimated 1½ inches above the waist.',
        );
        guides.push(['15', '39'], ['39', '40'], ['12', '13'], ['16', '18'], ['22', '15'], ['23', '24']);
        const start = move(top, 1);
        draw(start, foot);
        // 40 is a construction point. Continue the gorge just past it,
        // and take the long, convex lapel edge down to the break at 44.
        const end = along(gorge, notch, -0.875);
        const roll = segmentIntersect(start, foot, notch, gorge) ?? lerp(notch, gorge, 0.46);
        frontEdges.push(curve(move(top, 0.35, 1.05), lerp(notch, roll, 0.6), roll), end);
        // Estimate a 1⅞-inch projection on the printed scale of 18,
        // grading it with the scale so the larger lapels keep their width.
        const peak = move(end, 1.875 + (s - 18) / 8, -2.125);
        frontEdges.push(
          curve(move(end, 0.625, -0.875), move(peak, -0.375, -0.08), peak),
          curve(move(peak, 0.65, 5), move(foot, 1, -4.4), foot),
        );
        const location = mark(42, lerp(roll, gorge, 0.48), 'Mark out ½in. cut at 42.', 'Measure ¼in. each way along the straight gorge beyond the roll. The plate draws both legs. Marked as optional and not taken at this chest.');
        const tip = flipPoint(move(location, -0.625, 3.1));
        for (const end of [notch, gorge]) optionals.push([flipPoint(along(location, end, 0.25)), tip]);
      } else {
        // The roll from 56 meets the front just above 48. Round the
        // neckline into that intersection and continue the gorge to the tip.
        const start = move(top, 1);
        const foot = p(front + 1.25, depth - 0.75);
        const roll = segmentIntersect(start, foot, notch, gorge) ?? lerp(notch, gorge, 0.52);
        frontEdges.push(...openNeck(top, notch, gorge, dist(notch, roll) / dist(notch, gorge)));
        draw(start, foot);
        guides.push(['19', '53'], ['53', '14']);
        const peak = along(gorge, notch, -2.375);
        const location = along(gorge, notch, 0.75);
        mark(
          57,
          location,
          '57 from 54 equals ¾in., mark out the gorge cut.',
          'Gorge cut back from the neck station. ' + OPTIONAL_DART,
        );
        frontEdges.push(
          peak,
          foot, move(centre, 1.25),
        );
        optionals.push([flipPoint(location), flipPoint(move(location, -0.375, 3))]);
      }
    } else {
      const run = army ? m.collar! / 6 - 0.25 : s / 6;
      // Diagram 52 locates 36 by collar size. Walk the actual Section A
      // seam after closing the neck dart shown above the breast pocket.
      const intake = 0.5; // Estimated from the mouth on p. 115.
      const armyCurve = (width: number) => curve(move(top, width * 0.08, run * 0.9),
        move(top, width * 0.38, run), move(top, width, run));
      function armyStation() {
        const { path } = draftStandCollar(m.collar!, m.standHeight);
        const target = runLength(path.start, path.segments.slice(0, 1)) - runLength(O, [neckRun]) + intake;
        let lo = 0, hi = target;
        for (let i = 0; i < 36; i++) {
          const mid = (lo + hi) / 2;
          if (runLength(top, [armyCurve(mid)]) < target) lo = mid;
          else hi = mid;
        }
        return move(top, hi, run);
      }
      // The centre front leans out from 53 to 54 by about 13° on p. 105.
      // Walk the sixth scale on that slant and continue it into the front.
      const lean = 0.23;
      const neckGuide = move(top, s / 6);
      const neckEnd =
        clerical
          ? along(neckGuide, move(neckGuide, lean, 1), run)
          : army
            ? armyStation()
            : move(top, s / 6 + 0.5, run);
      if (army)
        mark(
          35,
          move(top, 0, run),
          '35 from 32 equals one-sixth linen collar measure (15ins.) less ¼in.',
          'Depth below neck from the linen collar.',
        );
      // Round quickly into the straight button extension. The Army No. 1
      // collar measure controls the vertical drop to its guide at 35.
      const roundEnd = clerical ? move(neckEnd, -1) : neckEnd;
      const span = roundEnd.x - top.x;
      // D47, p. 105. Leave 19 nearly plumb, then meet the flat at 55
      // on a slant. The engraving has a corner here, not a tangent.
      const neckCurve = clerical
        ? curve(move(top, span * 0.04, run * 0.42), move(roundEnd, -span * 0.43, -run * 0.16), roundEnd)
        : army ? armyCurve(span)
        : curve(move(top, span * 0.11, run * 0.78), move(roundEnd, -span * 0.4), roundEnd);
      frontEdges.push(neckCurve);
      if (n === 47) {
        mark(53, neckGuide, '53 from 19 equals one-sixth scale.', 'Right to the front neck station.');
        guides.push(['19', '53'], ['53', '54']);
        const end = mark(
          54,
          neckEnd,
          '54 from 53 equals one-sixth scale.',
          'Walk the sloping centre front, estimated at 13° from vertical.',
        );
        mark(55, roundEnd, '55 from 54 equals 1in.', 'Back towards the neck curve.');
        frontEdges.push(end, mark(56, move(end, 1.25), '56 from 54 equals 1¼ins.', 'Forward for the button stand.'));
        mark(48, move(centre, 1.25), 'Add 1¼ins. for the front edge at 48 and 49.', 'Overlap on the breast line.');
      }
      if (army) {
        mark(36, neckEnd, '36 is located according to collar size.',
          'Walk the collar from the back neck over the closed half-inch neck dart to 36.');
        const [first, last] = mouthOnEdge({ start: top, segments: [neckCurve] }, 0.76, intake);
        gorgeDart(first, move(station, 0.5, -1.25), last, intake);
        frontEdges.push(mark(37, move(neckEnd, 1), '37 from 36 equals 1in.',
          'Leave the extension beyond the collar station free.'));
        // Turn from 37 into 30, then continue plumb to 38.
        const edge = { p0: move(neckEnd, 1), c1: move(neckEnd, 1.75, 2), c2: move(armyEdge, 0, -2.5), p3: armyEdge };
        frontEdges.push(curve(edge.c1, edge.c2, armyEdge));
        const stand = flattenCubic(edge, 0.005);
        draw(...stand.map(q => move(q, 1)), move(hem, 1), hem);
        draw(edge.p0, move(edge.p0, 1));
        draw(neckEnd, centre, move(hem, -0.75));
        // Five working buttons estimated from the MTOC No. 1 example.
        for (let i = 0; i < 5; i++) {
          const y = run + 1 + i * (waist + 2 - run - 1) / 4;
          const q = y < depth ? move(evalCubic(edge, (y - run) / (depth - run)), -0.75) : p(front, y);
          buttons.push(flipPoint(q));
          hole(q, -0.875);
        }
        mark(38, hem, '1in. button-stand beyond 37-38 for right forepart.', 'Lower end of the front edge.');
      }
      if (patrol) {
        mark(46, move(top, s / 6 + 0.5), '46 from 20 equals one-sixth scale plus ½in.', 'Forward to the neck station.');
        mark(47, neckEnd, '47 from 46 equals one-sixth scale.', 'Down one sixth scale at the neck.');
        mark(48, move(top, 0, 2.5), '48 from 20 equals 2½ins.', 'Lower along the neck line.');
        const neck = { start: top, segments: [neckCurve] };
        const [first, last] = mouthOnEdge(neck, 0.7, 0.5);
        mark(49, first, 'Mark ½in. dart at 49, down to the pocket mark and then add 1in. for the front edge at 50, 51 and 52.', 'Estimate the mouth along the neck curve.');
        gorgeDart(first, move(breastPocket, 3.5), last, 0.5);
        const text = 'add 1in. for the front edge at 50, 51 and 52. Add extra ½in. for the button-stand side.';
        mark(50, move(centre, 1), text, 'Front edge through the breast line.');
        const throat = mark(51, move(neckEnd, 1), text, 'Extend 1in. beyond 47 and mark the button side 1½in. beyond 47.');
        mark(52, hem, text, 'Front edge through the hem.');
        frontEdges.push(throat);
      }
      if (patrol || clerical) {
        // Ease into the plumb front at 14. Keep both extensions parallel.
        const stand = clerical ? 1.25 : 1;
        const other = clerical ? 0.75 : 1.5;
        const drop = depth - neckEnd.y;
        const c1 = move(neckEnd, clerical ? lean * drop / 3 : (front - neckEnd.x) * 0.45, drop / 3);
        const c2 = move(centre, 0, -drop / 3);
        const centreCurve = { p0: neckEnd, c1, c2, p3: centre };
        frontEdges.push(curve(move(c1, stand), move(c2, stand), move(centre, stand)));
        const centreMarks = [neckEnd, ...flattenCubic(centreCurve, 0.002)];
        draw(...centreMarks, p(front, hem.y));
        draw(...centreMarks.map(q => move(q, other)), p(front + other, hem.y));
        // Estimate the rows from one inch below the throat to the waist.
        // Only the patrol continues below the waist seam.
        const intervals = clerical ? 5 : 3;
        for (let i = -intervals; i <= (clerical ? 0 : 1); i++) {
          const y = waist + i * (waist - neckEnd.y - 1) / intervals;
          buttons.push(flipPoint(y < depth ? evalCubic(centreCurve, (y - neckEnd.y) / drop) : p(front, y)));
        }
      }
    }
    const lower = frock && !hunt ? move(hem, 1.25) : hem;
    const bottomCurve = {
      p0: lower, c1: move(lower, -3, mess ? -1.42 : 0),
      c2: move(frontBottom, 3), p3: frontBottom,
    };
    cut(
      'forepart',
      scyeStart,
      ...fore,
      ...frontEdges,
      lower,
      curve(bottomCurve.c1, bottomCurve.c2, frontBottom),
      ...(army ? [foreHip, ventTop(foreHip, frontBottom)] : patrol ? [foreHip] : []),
      frontSide,
      ...(mess ? [curve(move(frontSide, -0.58, -3), move(frontJoin, 0, 2), seamTop)] : [seamTop]),
    );
    const mid = mess ? p(front - 5.75, waist) : hunt ? evalCubic(bottomCurve, 0.61) : clerical ? evalCubic(bottomCurve, 0.48) : n === 46 ? evalCubic(bottomCurve, 0.47) : lerp(frontBottom, lower, 0.4);
    if (frock || mess)
      mark(
        hunt ? 42 : frock ? 43 : 38,
        mid,
        hunt
          ? 'Mark ¼in. from the dart at 42.'
          : n === 46
            ? 'Mark out ¼in. from the cut at 43.'
            : n === 47
              ? 'Mark out a ¼in. cut at 43.'
              : 'Mark the quantity shown from C to 12 from the waist dart at 38.',
        'Waist dart station guessed from the engraving.',
      );
    function patch(a: Point, width: number, height: number, drop: number, slope = 0) {
      const b = move(a, width);
      const align = (q: Point) => move(q, 0, (q.x - a.x - width / 2) * slope);
      const outline = [a, b, move(b, 0, height - 0.25), move(b, -0.25, height),
        move(a, 0.25, height), move(a, 0, height - 0.25)].map(align);
      const flap = outline.slice(0, 2);
      for (let i = 0; i <= 16; i++)
        flap.push(align(move(b, -width * i / 16, drop - 0.35 * Math.abs(Math.sin(Math.PI * i / 8)))));
      draw(...outline, outline[0]!);
      draw(...flap.slice(2));
      return { outline: outline.map(flipPoint), flap: flap.map(flipPoint) };
    }
    if (patrol) {
      // The plate leans the dart towards centre front as it enters the patch.
      const tipUp = move(scye, -1, 1.5);
      const tipDown = p(scye.x - 0.25, waist + 4.5);
      const belly = mark(45, lerp(tipUp, tipDown, (waist - tipUp.y) / (tipDown.y - tipUp.y)),
        '45 is ¾in. taken out in the front dart.', 'Intersect the sloping dart axis with the waist.');
      const [near, far] = dartMouth({ from: tipDown, to: tipUp }, belly, 0.75, lower);
      draw(tipUp, near, tipDown, far, tipUp);
      darts.push({ kind: 'front', belly: flipPoint(belly), width: 0.75, tipUp: flipPoint(tipUp), tipDown: flipPoint(tipDown) });
      // Scalloped flaps and rounded bottom corners estimated from p. 109.
      const breast = patch(breastPocket, 5.25, 6.5, 2.125);
      // Take the hem direction across the actual width of the hip patch.
      const corner = p(front - 10.5, waist + 3.5);
      const width = 7.5;
      const hemLine = flattenCubic(bottomCurve, 0.001);
      const backHem = polylineCrossesX(hemLine, corner.x) ?? frontBottom;
      const frontHem = polylineCrossesX(hemLine, corner.x + width) ?? lower;
      const slope = (frontHem.y - backHem.y) / (frontHem.x - backHem.x);
      const hipPatch = patch(corner, width, 7.5, 2.75, slope);
      patches = { hip: hipPatch.outline, breast: breast.outline, hipFlap: hipPatch.flap, breastFlap: breast.flap };
    } else if (mess) {
      const bMark = mark('B', move(waistMeasure, leftGap), '32 from 29 equals half A to 12.', 'Transfer the back suppression from A.');
      const cMark = mark('C', move(bMark, frontSide.x - right.x), '35 from 34 equals two-thirds of B to 12.', 'Transfer the sidebody suppression from B.');
      // The width is taken at the waist. Close the lens just inside the
      // curved hem, leaning the upper tip towards the front.
      const intake = front - cMark.x;
      const tipUp = move(mid, 0.5, -3.75);
      const hemAtDart = polylineCrossesX(flattenCubic(bottomCurve, 0.001), mid.x - 0.25)
        ?? lerp(frontBottom, lower, 0.5);
      const tipDown = move(hemAtDart, 0, -0.125);
      const [near, far] = dartMouth({ from: tipDown, to: tipUp }, mid, intake, lower);
      draw(tipUp, near, tipDown, far, tipUp);
      darts.push({ kind: 'front', belly: flipPoint(mid), width: intake, tipUp: flipPoint(tipUp), tipDown: flipPoint(tipDown) });

      for (let i = 0; i < 3; i++) {
        const button = p(front - 4.5 + i, waist - 4.25 + i * 3.375);
        buttons.push(flipPoint(button));
        draw(move(button, -0.22, -0.75), move(button, 0.22, 0.75));
      }
    } else if (frock) {
      // All three plates lean the waist cut towards centre front.
      const tip = hunt ? move(mid, 1, -4.5) : move(mid, 0.875, -5);
      draw(move(mid, -0.125), tip, move(mid, 0.125));
      darts.push({ kind: 'waist', belly: flipPoint(mid), width: 0.25, tipUp: flipPoint(tip), tipDown: flipPoint(mid) });
    } else if (army) {
      // The half-inch underarm dart leans from 24 into the hip flap.
      const foot = p(Math.max(low.x + 1.375, frontSide.x + 1), waist + 3);
      const belly = lerp(low, foot, (waist - depth) / (foot.y - depth));
      const [a, b] = dartMouth({ from: foot, to: low }, belly, 0.5, lower);
      draw(low, a, foot, b, low);
      darts.push({ kind: 'underarm', belly: flipPoint(belly), width: 0.5, tipUp: flipPoint(low), tipDown: flipPoint(foot) });

      // Plate 52. The neck dart ends inside the flap. The optional front
      // dart inclines from the breast pleat to the top of the hip patch.
      const breast = patch(move(station, -2.625, -1.5), 5.5, 7, 2.125);
      const hipWidth = Math.min(7.25, front - frontSide.x - 1.25);
      const hipPatch = patch(p(frontSide.x + 0.25, waist + 2), hipWidth, length - waist - 2.625, 2.75, 0.05);
      const pleat = [move(station, -0.625, 0.625), move(station, 1, 0.625),
        move(station, 1, 5.5), move(station, -0.625, 5.5)];
      draw(pleat[0]!, pleat[3]!);
      draw(pleat[1]!, pleat[2]!);
      patches = { breast: breast.outline, breastFlap: breast.flap, pleat: pleat.map(flipPoint),
        hip: hipPatch.outline, hipFlap: hipPatch.flap };
      const y = mark('Y', p(station.x - 0.25, waist), 'front dart may be taken out at Y, suppressed according to figure.',
        'Estimate ½in. intake and place Y ¼in. behind 27 on the waist.');
      const up = move(station, 0.125, 1.5);
      const downX = y.x - 0.125;
      const down = p(downX, waist + 2 + (downX - frontSide.x - 0.25 - hipWidth / 2) * 0.05);
      const [near, far] = dartMouth({ from: down, to: up }, y, 0.5, lower);
      draw(up, near, down, far, up);
      darts.push({ kind: 'front', belly: flipPoint(y), width: 0.5, tipUp: flipPoint(up), tipDown: flipPoint(down) });
      // Pairs of short marks normal to the front shoulder for strap loops.
      const normal = normalTo(tipDown, top, top, scye);
      for (const t of [0.25, 0.72]) for (const offset of [0, 0.035]) {
        const q = lerp(tipDown, top, t + offset);
        draw(q, add(q, scale(normal, 0.625)));
      }
    } else dart(p(low.x, waist), 0.5, waist - depth, 4, 'underarm');
    if (frock) {
      part = 'skirt';
      const spring = hunt ? diff : n === 46 ? 2.5 : 1;
      const seat = mark(
        hunt ? 47 : 44,
        move(leftEnd, 0, 9),
        hunt ? '47 from 39 equals 9ins.' : '44 from 38 equals 9ins.',
        hunt ? 'Square below 37 as drawn, despite the printed 39.' : 'Down nine inches from the skirt waist.',
      );
      const hipPoint = mark(
        hunt ? 48 : 45,
        move(seat, -spring),
        hunt
          ? '48 from 47 equals half the difference between chest and seat.'
          : n === 46
            ? '45 from 44 equals 2½ins. for spring.'
            : '45 from 44 equals 1in.',
        'Spring the skirt left at the hip line.',
      );
      const flank = mark(
        hunt ? 49 : 46,
        move(hipPoint, -0.5),
        hunt ? '49 from 48 equals ½in.' : '46 from 45 equals ½in.',
        'Add the second half inch at the hip.',
      );
      const tail = mark(
        hunt ? 50 : 47,
        along(leftEnd, hipPoint, length - waist - 0.5),
        hunt ? '50 from 37 equals 4 to 6 plus ½in.' : clerical ? '47 from 38 equals 3 to 4 plus ½in.' : '47 from 38 equals 3 to 6 plus ½in.',
        'Measure the skirt down from the waist along the sprung line.',
      );
      const hipFront = move(lower, clerical ? 0.5 : 1, 9);
      const skirtWaist = hunt ? mark(44, move(lower, 0, 0.75), '44 from 43 equals ¾in.', 'Below the waist along the front edge.') : lower;
      const edge = hunt ? move(skirtWaist, 0, 1.5) : along(lower, hipFront, dist(leftEnd, tail));
      if (hunt) {
        mark(45, edge, '45 from 44 equals 1½ins.', 'Drop to the front cutaway edge.');
        mark(
          46,
          move(edge, -s / 3, -0.5),
          '46 from 45 equals one-third scale.',
          'Cutaway with guessed half inch rise.',
        );
        mark(51, move(tail, s / 2), '51 from 50 equals half scale.', 'Alternative square skirt width.');
      } else {
        const text = 'Add 1¼ins. for the front edge at 48 and 49.';
        if (!clerical) mark(48, move(centre, 1.25), text, 'Overlap on the breast line.');
        mark(49, lower, text, 'Overlap at the skirt waist.');
        mark(50, move(lower, 0, 9), '50 from 49 equals 9ins.', 'Down to the skirt hip level.');
        mark(
          51,
          hipFront,
          n === 46 ? '51 from 50 equals 1in.' : '51 from 50 equals ½in.',
          'Forward at hip level for spring.',
        );
        mark(52, edge, '52 from 49 equals 38 to 47.', 'Front length laid down from the skirt waist.');
      }
      const skirtFront: Step[] = hunt
        ? [edge, move(edge, -s / 3, -0.5), curve(move(edge, -s / 3 - 2, 9), move(tail, 6), tail)]
        : [hipFront, edge, curve(move(edge, -5, 1), move(tail, 5, 0.7), tail)];
      if (!clerical) {
        // The spring line fixes the hem, while the cut rounds ½″
        // beyond it at the seat. Share its slope across the seat mark.
        const slope = -spring / 9;
        const below = (tail.y - flank.y) / 3;
        skirtFront.push(curve(lerp(tail, flank, 1 / 3), move(flank, slope * below, below), flank),
          curve(move(flank, -slope * 3, -3), lerp(leftEnd, flank, 1 / 3), leftEnd));
        draw(leftEnd, tail);
      }
      if (clerical) {
        // 38–45–47 is the spring line. Round out through 46 at the seat,
        // sharing a tangent parallel to the guide at maximum fullness.
        const above = (flank.y - leftEnd.y) / 3;
        const below = (tail.y - flank.y) / 3;
        const slope = (hipPoint.x - leftEnd.x) / 9;
        // Keep 47–46–38 as the finished line. Cut the parallel inlay
        // and mark the return, leaving a separate seam at the very edge.
        const lowerRound = { p0: tail, c1: lerp(tail, flank, 1 / 3), c2: move(flank, slope * below, below), p3: flank };
        const upperRound = { p0: flank, c1: move(flank, -slope * above, -above), c2: lerp(leftEnd, flank, 1 / 3), p3: leftEnd };
        skirtFront.push(move(tail, -skirtInlay));
        for (const round of [lowerRound, upperRound]) {
          const points = [round.p0, ...flattenCubic(round, 0.005)];
          draw(...points);
          draw(...points.map(q => move(q, -pleatDepth)));
          skirtFront.push(curve(move(round.c1, -skirtInlay), move(round.c2, -skirtInlay), move(round.p3, -skirtInlay)));
        }
        skirtFront.push(move(leftEnd, -pleatDepth), move(leftEnd, -tailInlay));
        draw(leftEnd, tail);
      }
      cut('skirt', leftEnd, curve(move(leftEnd, 3, -0.7), move(skirtWaist, -5), skirtWaist), ...skirtFront);
      draw(leftEnd, seat, flank);
      if (clerical) draw(move(lower, -0.5), move(edge, -0.5));
      if (n === 46) {
        const back = move(scye, 1.25, -0.625), end = move(back, 4.375, 0.625);
        const welt = [back, end, move(end, 0, 1.875), move(back, 0, 1.875)];
        breastWelt = welt.map(flipPoint);
        draw(...welt, back);
        for (const level of [waist - 2.5, waist]) buttons.push(flipPoint(p(front, level)));
      }
    }
    return finish();
  }
  // Two-piece bodies. The back and forepart cross at the seat where the
  // extra width goes in, after removal of the waist surplus.
  part = 'back';
  const waistBack = mark(
    reefer ? 32 : naval ? 31 : longArmy ? 15 : service ? 33 : 13,
    p(raf ? 8.25 + suppress : suppress + s / 3 + (naval ? 2.5 : longArmy ? 1.5 : 0.75), waist),
    reefer
      ? '32 from 5 equals one-third scale plus ¾in.'
      : naval
        ? '31 from 2 equals one-third scale plus 2½ins.'
        : longArmy
          ? '15 from 7 equals one-third scale plus 1½ins.'
          : service
            ? '33 from 5 equals one-third scale plus ¾in.'
            : '13 from 2 equals 8¼ins., this includes allowance for small pleat.',
    'Width of the back at the waist including suppression.',
  );
  const hipBack = mark(
    reefer ? 33 : naval ? 32 : longArmy ? 16 : service ? 34 : 14,
    p(
      raf
        ? across + 1
        : naval
          ? waistBack.x + 1.5
          : longArmy
            ? waistBack.x + 0.5
            : service
              ? s / 3 + 2
              : s / 3 + 1.5,
      hip,
    ),
    reefer
      ? '33 from 6 equals one-third scale plus 1¼ins.'
      : naval
        ? '32 from 3 is 1½ins. more than 2 to 31.'
        : longArmy
          ? '16 from 3 is 1in. greater than 7-15.'
          : service
            ? '34 from 6 equals one-third scale plus 1½ins.'
            : '14 from X equals 1in.',
    'Square out at hip height for the back side seam.',
  );
  const hemBack = mark(
    naval ? 33 : longArmy ? 17 : raf ? 15 : 'back hem',
    p(
      raf
        ? 11
        : great
          ? hipBack.x + 1.5
          : hipBack.x + ((hipBack.x - waistBack.x) * (length - hip)) / (hip - waist),
      length,
    ),
    naval
      ? '33 from 4 equals 1½ins. more than 3 to 32.'
      : longArmy
        ? '17 from 4 is 1½ins. greater than 3-16.'
        : raf
          ? '15 from 4 equals 11ins.'
          : service
            ? 'Shape the sideseam down to 37 and shape bottom edge run from 37 to 19.'
            : 'Make the slit facings 1¼ins. by 6ins.',
    great ? 'Across to the sprung hem of the back.' : 'Extend the waist to hip line down to the hem, guessed.',
  );
  // Both slit facings extend outside the seam. The tack replaces the
  // collinear hip vertex so the fold stays straight through 33 or 35.
  function slit(side: Point, hem: Point, width: number) {
    const tack = lerp(hem, side, 6 / (hem.y - side.y));
    fold(tack, hem);
    return [tack, move(tack, width, -0.25), move(hem, width), hem];
  }
  const backJoin = p(across, raf ? depth - 2.25 : longArmy ? depth - s / 12 : naval ? depth - 1.5 : depth - 2);
  if (reefer || service) {
    mark(
      reefer ? 30 : 31,
      backJoin,
      reefer ? '30 from 21 equals 2ins.' : '31 from 22 equals 2ins.',
      'Raise the side seam head two inches.',
    );
    mark(
      reefer ? 31 : 32,
      move(frontWaist, -allowance),
      reefer ? '31 from 5 equals half waist plus 3ins.' : '32 from 5 equals half waist plus 3ins.',
      'Half waist and ease from the suppressed back.',
    );
  } else if (naval) {
    mark('B', p(1, waist), 'B is 1in. from 2.', 'Waist measure starts one inch forward.');
    mark(
      30,
      move(frontWaist, -allowance),
      '30 from B equals half waist plus 4½ins.',
      'Apply the half waist from B along the waist.',
    );
    mark(28, p(across, armDepth), '27 and 28 are each 1in.', 'Lower the rear scye line one inch below 19.');
  } else if (longArmy) {
    mark(14, backJoin, '14 from 11 equals one-twelfth scale.', 'Up from the breast line to the armhole.');
  } else if (raf) {
    mark(10, backJoin, '10 from 9 equals 2¼ins.', 'Raise the head of the side seam.');
    mark('X', p(across, hip), 'Continue line 8, 10 and 9 to X.', 'Across-back station dropped to the seat.');
  }
  const balanceY = depth + 3;
  const balance = p(across, balanceY);
  if (great) {
    // Cross the back pitch and turn plumb at the side seam.
    const u = ((raf ? backScye.y : depth / 2) - shoulder.y) / (backJoin.y - shoulder.y);
    const reach = (shoulder.x - across) * (1 - u) / (3 * u);
    rear.push(curve(p(across - reach, lerp(shoulder, backJoin, 1/3).y),
      p(across, lerp(shoulder, backJoin, 2/3).y), backJoin));
  } else rear.push(jacketBackHead(shoulder, p(across, depth / 2)), backJoin);
  backEndIndex = rear.length;
  if (raf) {
    rear.push(p(across, depth), balance,
      curve(move(balance, 0, 1.25), move(waistBack, 0, -1.5), waistBack), hipBack, hemBack);
    mark('balance mark (back)', balance, 'There is ¼in. overlap on side-seams from 9 to balance marks 3ins. below 9.', 'Match the side seams below the overlap.');
    notches.push(['S', move(backScye, -1, 0.25)], ['balance mark (back)', move(balance, -1)]);
  } else {
    const seamHead = move(backJoin, STEP);
    rear.push(seamHead);
    rear.push(curve(move(seamHead, 0, 2), move(waistBack, 0, -2), waistBack),
      ...(reefer ? slit(waistBack, hemBack, 1.25) : [hipBack, hemBack]));
  }
  if (naval) {
    const start = mark(48, p(0, navalPleat.start), '48 from O equals 1½ins.', 'Position for the pleat at the neck.');
    const low = mark(
      50,
      p(-navalPleat.hem, length),
      'Add 3½ins. for the pleat at 49 and 6ins. at 50.',
      'Extend the lower back pleat outwards.',
    );
    const highPleat = mark(
      49,
      move(start, -navalPleat.top),
      'Add 3½ins. for the pleat at 49 and 6ins. at 50.',
      'Upper pleat extension at the back.',
    );
    rear.push(low, highPleat, start);
    // Bring the sloping centre-back seam to the straight crease at 48–4.
    // The return lies halfway across the extension at every height.
    fold(start, bottom);
    fold(lerp(start, highPleat, 0.5), lerp(bottom, low, 0.5));
    const { beltHalf, beltWidth, button, waistPleat, waistLength } = navalPleat;
    const at37 = mark(37, p(waistPleat, waist),
      'Mark the quantity 2 to B from the dart pleat at 37.',
      'Small pleat beneath the belt, estimated four inches from centre back.');
    // The belt catches the pleat only at the waist. Both ends release.
    for (const dx of [0, 0.5]) fold(move(at37, dx, -waistLength / 2), move(at37, dx, waistLength / 2));
    draw(at37, move(at37, 1));
    for (const dy of [-beltWidth / 2, beltWidth / 2]) draw(p(0, waist + dy), p(beltHalf, waist + dy));
    draw(p(beltHalf, waist - beltWidth / 2), p(beltHalf, waist + beltWidth / 2));
    buttons.push(flipPoint(p(button, waist)));
  } else if (raf) {
    const { top, hem, release, waistLength, intake } = rafPleat;
    const crease = p(-hem, length);
    const tack = p(-hem, waist - 1.5);
    // Section 1 is cut on the double. The diagonal cut from 3 to 1
    // reaches the suppressed waist, leaving cloth for the triangular tack.
    const upperEnd = lerp(base, tack, top / (base.x - tack.x));
    rear.push(crease, tack, upperEnd, p(-top, depth), p(-top, 0));
    // Slit from X through to the suppressed waist after cutting the outline.
    draw(upperEnd, base);
    fold(O, one);
    fold(one, base);
    fold(base, bottom);
    fold(p(-2, 0), p(-2, depth));
    fold(p(-2, depth), lerp(base, tack, 2 / (base.x - tack.x)));
    fold(tack, crease);
    const vent = lerp(base, tack, 4 / (base.x - tack.x));
    draw(vent, p(-4, length));
    fold(lerp(base, tack, 2 / (base.x - tack.x)), p(-2, length));
    for (const y of [waist + 6, waist + 15]) hole(p(base.x * (length - y) / (length - waist) - 1.25, y), 0.875);
    for (const [q, direction] of [[p(0, release), 1], [base, -1]] as const)
      draw(q, move(q, 0.625), move(q, 0, direction * 0.75), q);
    draw(p(0.625, 0), p(0.625, release));
    const mid = lerp(base, waistBack, 0.5);
    // The belt holds one inch of the small pleat at the waist.
    draw(move(base, 0, -1.25), move(waistBack, 0, -1.25));
    draw(move(base, 0, 1.25), move(waistBack, 0, 1.25));
    for (const x of [-intake / 2, 0, intake / 2]) fold(move(mid, x, -waistLength / 2), move(mid, x, waistLength / 2));
    for (const sign of [-1, 1]) for (const y of [1.6, 2.1])
      draw(move(mid, -0.5, y * sign), move(mid, 0, (y + 0.3) * sign), move(mid, 0.5, y * sign));
  } else if (longArmy) {
    const { top, beltHalf, beltWidth, button, waistLength, intake, ventDepth } = armyPleat;
    const end = mark('pleat end', move(base, 0, beltWidth / 2), 'PLEAT',
      'End the hatched return at the lower edge of the belt.');
    const vent = mark('vent', p(0, hip - 1), 'Diagram 53',
      'Lower back on the plate. Start the independent vent one inch above the hip.');
    const outer = p(-top, end.y);
    rear.push(p(-ventDepth, length), move(vent, -1.75, -0.375), vent, end, outer, p(-top, 0));
    fold(O, one);
    fold(one, base);
    fold(base, end);
    fold(vent, bottom);
    fold(p(-top / 2, 0), p(-top / 2, depth));
    fold(p(-top / 2, depth), lerp(outer, end, 0.5));
    const mid = mark('waist pleat', lerp(base, waistBack, 0.5), 'Diagram 53',
      'Back waist on the plate. Centre the short pleat between 7 and 15 under the belt.');
    for (const x of [-intake / 2, intake / 2])
      fold(move(mid, x, -waistLength / 2), move(mid, x, waistLength / 2));
    for (const dy of [-1, 1]) draw(move(base, 0, dy), p(beltHalf, waist + dy));
    buttons.push(flipPoint(p(button, waist)));
    for (const y of [hip + 5, hip + 14]) hole(p(-0.75, y), -0.875);
  } else if (service) {
    // Diagram 54 shows a cut-on vent return from just below 5 to 7.
    const tack = mark('vent', lerp(base, p(0.5, hip), 0.5 / (hip - waist)),
      'Diagram 54', 'Centre vent on the plate. Estimate the tack ½in. below the waist and allow a 1½in. return.');
    rear.push(bottom, move(bottom, -1.5), move(tack, -1.5, -0.25), tack, base, p(0, depth / 2));
    fold(tack, bottom);
  } else rear.push(...centreLine);
  cut('back', O, ...rear);
  part = 'forepart';
  frontSide = mark(
    reefer ? 34 : naval ? 34 : longArmy ? 32 : service ? 35 : '13X',
    move(waistBack, raf ? 0.5 : longArmy ? 0.75 : (allowance * 2) / 3),
    reefer
      ? '34 from 32 equals two-thirds of 31 to 15.'
      : naval
        ? '34 from 31 equals two-thirds of 30 to 13.'
        : longArmy
          ? '32 from 15 equals ¾in.'
          : service
            ? '35 from 33 equals two-thirds of 16 to 32.'
            : '13X from 13 equals ½in.',
    'Right from the back seam to the forepart at waist level.',
  );
  const hipFront = mark(
    reefer ? 35 : naval ? 35 : longArmy ? 33 : service ? 36 : '14X',
    move(hipBack, -(reefer ? diff - 0.25 : longArmy ? 1.75 : raf ? 2.5 : 2)),
    reefer
      ? '35 from 33 equals half the difference between chest and seat less ¼in.'
      : naval
        ? '35 from 32 equals 2ins.'
        : longArmy
          ? '33 from 16 equals 1¾ins.'
          : service
            ? '36 from 34 equals 2ins.'
            : '14X from X equals 1½ins.',
    'Overlap towards the back on the seat line.',
  );
  frontBottom = mark(
    naval ? 36 : longArmy ? 34 : raf ? '15X' : service ? 37 : 'front hem',
    p(
      great
        ? hemBack.x - (naval ? 6 : 5.25)
        : service ? hipFront.x - (length - hip) / 8
        : hipFront.x + ((hipFront.x - frontSide.x) * (length - hip)) / (hip - waist),
      length,
    ),
    naval
      ? '36 from 33 equals 6ins.'
      : longArmy
        ? '34 from 17 equals 5¼ins.'
        : raf
          ? '15X from 15 equals 5¼ins.'
          : service
            ? 'Shape the sideseam down to 37 and shape bottom edge run from 37 to 19.'
            : 'Make the slit facings 1¼ins. by 6ins.',
    great
      ? 'Apply the hem overlap back from the back hem.'
      : service ? 'Estimate ⅛in. back per inch of drop below 36 from Diagram 54.'
      : 'Extend from the hip in the waist seam direction, guessed.',
  );
  const frontJoin = move(backJoin, 0, raf ? 0.375 : 0);
  if (raf) {
    mark('front scye', frontJoin, 'Shape forepart scye to ⅜in. below 10.', 'Directly below the back seam head at 10.');
    const match = mark('balance mark (forepart)', move(balance, -0.25), 'There is ¼in. overlap on side-seams from 9 to balance marks 3ins. below 9.', 'Three inches below 9 on the forepart side seam.');
    notches.push(['balance mark (forepart)', move(match, 1)]);
  }
  const scyeStart = raf ? frontJoin : move(frontJoin, 2 * STEP);
  if (great) {
    const segments = overcoatFront(flipPoint(tipDown), flipPoint(hollow), flipPoint(floor), flipPoint(scyeStart));
    const round = applyToPath(fromScale(1, -1), reverseRun({ start: flipPoint(tipDown), segments }));
    fore.push(...round.segments, top);
    let frontPitch: Point;
    if (raf) {
      mark('T', lerp(hollow, tipDown, 0.5), 'T is midway C to 22.', 'Hollow the scye half an inch towards the front.');
      guides.push(['C', '22'], ['9', '16'], ['8', 'X']);
      const pitch = atLevel(floor, round.segments[1]!, depth);
      frontPitch = mark('front pitch', pitch, 'Chest line is dropped ⅝in. below 9 to 16, as M.', 'At the breast line below C, estimated from the plate.');
    } else {
      const pitch = jacketPitch({ start: flipPoint(tipDown), segments }, flipPoint(hollow));
      frontPitch = mark('front pitch', flipPoint(pitch), '2 is squared from the pitch P.', 'Use Diagram 34A. Estimate P on the lower round ⅝ inch behind the front upright.');
      mark('back pitch', p(across, depth / 2), 'O is squared from 1 and across from the back pitch at 23.', 'Use Diagram 34A. Estimate the back pitch at half the breast depth.');
      notches.push(['back pitch', p(across - 1, depth / 2)]);
    }
    notches.push(['front pitch', move(frontPitch, 1, 0.7)]);
  } else fore.push(...jacketRound(scyeStart, move(scye, -2)), top);
  if (reefer || service) {
    const text = reefer ? '36 from 13 equals 2ins.' : '38 from 14 equals 2ins.';
    mark(reefer ? 36 : 38, move(scye, -2), text, 'Dart head on the breast line.');
    mark(
      reefer ? 38 : 42,
      move(top, s / 6 + 0.5),
      reefer ? '38 from 20 equals one-sixth scale plus ½in.' : '42 from 21 equals one-sixth scale plus ½in.',
      'Forward to the upper gorge station.',
    );
  } else if (naval) {
    mark(27, p(scye.x, armDepth), '27 and 28 are each 1in.', 'Lower the front scye line one inch below 11.');
    mark(29, backJoin, '29 from 28 equals 2½ins.', 'Rise 2½in. from 28 on the back upright.');
    mark(40, p(front, top.y), '40 is squared up from 2.', 'Assume the centre front as shown in the plate.');
    mark(41, p(front - 1, top.y), '41 from 40 equals 1in.', 'Back from the front on the neck line.');
    mark(45, move(centre, 4.5), '45 from 12 equals 4½ins.', 'Width of stand at the breast line.');
  } else if (longArmy) {
    mark(27, lerp(tipDown, hollow, 0.5), '27 is midway 25-26.', 'Halfway down the front armhole chord.');
    mark(35, move(top, 0, s / 6 + 0.5), '35 from 23 equals one-sixth scale plus ½in.', 'Depth of the front neck.');
  } else if (raf) {
    mark(19, move(centre, 5.25), '19 from 18 equals 5¼ins. approx.', 'Front width on the breast line.');
    mark(
      27,
      move(top, s / 6 + 0.5),
      '27 from 20 equals one-sixth scale plus ½in.',
      'Upper end of the gorge construction.',
    );
    mark(30, move(top, 1.25), '30 from 20 equals 1¼in. for collar-stand.', 'Collar stand forward of the neck.');
    mark(
      'P',
      move(top, 0, s / 6 + 0.5),
      'P from 20 equals one-sixth scale plus ½in.',
      'Neck depth below the shoulder.',
    );
    mark('M', floor, 'Chest line is dropped ⅝in. below 9 to 16, as M.', 'Estimate M ¾in. forward of B from the engraving.');
  }
  const notch = mark(
    reefer ? 39 : naval ? 42 : longArmy ? 28 : service ? 43 : 28,
    move(
      top,
      longArmy || naval ? front - top.x : s / 6 + (raf ? 1.125 : 0.5),
      raf ? Math.sqrt((s / 6 + 0.625) ** 2 - 0.625 ** 2) : s / 6 + (reefer ? 0.25 : naval || longArmy ? 0.5 : 0),
    ),
    reefer
      ? '39 from 38 equals one-sixth scale plus ¼in.'
      : naval
        ? '42 from 40 equals one-sixth scale plus ½in.'
        : longArmy
          ? '28 is squared from 21, 29 and 30 also.'
          : service
            ? '43 from 42 equals one-sixth scale.'
            : '28 from 27 is one-sixth scale plus ⅝in.',
    raf
      ? 'Walk from 27 with an estimated ⅝in outward slope to 28.'
      : longArmy ? 'Square across from 35 to the upright through 21.' : 'Gorge at the end of the neck run.',
  );
  const gorgeEnd = reefer
    ? mark(40, move(notch, 1), '40 from 39 equals 1in.', 'Extend the gorge towards the lapel tip.')
    : notch;
  const peak = mark(
    reefer ? 43 : naval ? 44 : longArmy ? 36 : 'peak',
    reefer
      ? move(gorgeEnd, 1.8, -2.4)
      : naval
        ? move(notch, Math.sqrt(4.25 ** 2 - 1.15 ** 2), -1.15)
        : longArmy
          ? move(notch, 7.25)
          : service
            ? p(front + 1.875, notch.y + 0.375)
            : move(notch, 6.2, -1),
    reefer
      ? 'Make the point of lapel (43) 3 ins. from 40 and add 3½ins. for the front edge at 44 and 45.'
      : naval
        ? '44 from 42 equals 4¼ins.'
        : longArmy
          ? '36 from 28 equals 7¼ins.'
          : service
            ? 'Take ½in. from the cut at 43 down to the breastline and complete lapel to size required.'
            : 'Point of lapel is raised 1in. above R, approx. 6¼ins. from 28.',
    'Lapel tip. The angle of the peak is guessed from the engraving.',
  );
  const reeferBreak = move(centre, 3.5, 3.25);
  if (service || naval || reefer) {
    const gorgeBase = move(top, 0, naval ? 2.25 : 2);
    mark(
      reefer ? 42 : service ? 44 : 43,
      gorgeBase,
      reefer ? '42 from 20 equals 2ins.' : service ? '44 from 21 equals 2ins.' : '43 from 18 equals 2¼ins.',
      'Drop below the neck for the gorge.',
    );
    if (!naval)
      mark(
        reefer ? 41 : 45,
        move(top, 1),
        reefer ? '41 from 20 equals 1in.' : '45 from 21 equals 1in.',
        'Upper end of the lapel roll line.',
      );
    // On 50 and 54 the roll crosses the gorge where the curved neck becomes straight.
    const roll = !naval && segmentIntersect(move(top, 1), reefer ? reeferBreak : move(centre, 1), gorgeBase, gorgeEnd);
    fore.push(...openNeck(top, gorgeBase, gorgeEnd, roll ? dist(gorgeBase, roll) / dist(gorgeBase, gorgeEnd) : reefer ? 0.5 : 0.56));
    guides.push(reefer ? ['42', '40'] : service ? ['44', '43'] : ['43', '42']);
    if (naval) {
      // The forward leg drops on the upright through 42, ending above 12.
      gorgeDart(along(notch, gorgeBase, 0.5), p(notch.x, depth - 1.5), notch, 0.5);
    } else if (service) {
      fold(move(top, 1), move(centre, 1));
      const tip = mark(48, move(station, 1.5), 'Take ½in. from the cut at 43 down to the breastline.',
        'Estimate 48 on the breast line 1½in. forward of 20.');
      gorgeDart(along(notch, gorgeBase, 0.5), tip, notch, 0.5);
    } else {
      fold(move(top, 1), reeferBreak);
      const mouth = along(gorgeEnd, gorgeBase, 1.5);
      // One stroke on p. 111: an optional dart, not taken.
      optionals.push([flipPoint(mouth), flipPoint(move(mouth, -0.75, 3))]);
    }
  } else {
    // The greatcoats reach 28 on a downward slope rather than levelling
    // off before the dart. Both handle positions are estimates.
    const neckline = curve(move(top, 0.65, 1.7), move(notch, -1.65, raf ? -0.45 : -0.1), notch);
    fore.push(neckline);
    if (raf) {
      const other = along(notch, peak, 0.75);
      gorgeDart(notch, p(other.x, centre.y - 0.5), other, 0.75);
    } else {
      gorgeDart(move(notch, -0.5), move(notch, 0, 3), move(notch, 0.5), 1);
    }
  }
  const frontAtWaist = move(
    frontWaist,
    reefer ? 3.5 : naval || raf ? 3.75 : longArmy ? 3.625 : 1,
    longArmy || raf ? 3.75 : 0,
  );
  if (reefer)
    mark(
      44,
      reeferBreak,
      'Make the point of lapel (43) 3 ins. from 40 and add 3½ins. for the front edge at 44 and 45.',
      'Front overlap at the guessed roll end.',
    );
  if (naval) mark(46, frontAtWaist, '46 from 13 equals 3¾ins.', 'Width of front at the waist.');
  if (service)
    mark(
      46,
      move(centre, 1),
      'Add 1in. for the front edge at 46 down to the waist and 1½ins. at 47, then add ½in. extra for the button stand side.',
      'Front edge above the waist line.',
    );
  if (longArmy)
    mark(
      37,
      frontAtWaist,
      '37 from W equals 3⅝ins. (W is 3¾ins. below 29).',
      'Step out below the waist to the front edge.',
    );
  if (raf) {
    mark('F', move(frontWaist, 0, 3.75), 'F from 23 equals 3¾ins.', 'Below the waist at centre front.');
    mark('G', frontAtWaist, 'G from F the same.', 'Extend right by the same distance.');
  }
  const edge = mark(
    reefer ? 45 : naval ? 47 : longArmy ? 38 : service ? 47 : 26,
    p(front + (reefer ? 3.5 : naval ? 4.75 : longArmy || raf ? 4.5 : 1.5), hemY),
    reefer
      ? 'Make the point of lapel (43) 3 ins. from 40 and add 3½ins. for the front edge at 44 and 45.'
      : naval
        ? '47 from 16 equals 4¾ins.'
        : longArmy
          ? '38 from 31 equals 4½ins.'
          : service
            ? 'Add 1in. for the front edge at 46 down to the waist and 1½ins. at 47, then add ½in. extra for the button stand side.'
            : '26 from 25 equals 1in.',
    'Carry the button stand through to the lowered hem.',
  );
  fore.push(peak);
  if (longArmy) {
    const rim = curve(move(peak, -0.625, 5), move(frontAtWaist, 1.25, -5), frontAtWaist);
    fore.push(rim);
    const first = peak.y + 1;
    const pitch = (frontAtWaist.y - first) / 3;
    const end = mark('break', atLevel(peak, rim, first + 2 * pitch - 0.75), 'Diagram 53',
      'Four eyes on the plate. Turn out two eyes and break ¾in. above the third. Space down to 37.');
    const roll = mark('roll', move(top, 1), 'Diagram 53', 'Roll line on the plate. Estimate the stand one inch forward of 23.');
    fold(roll, end);
    for (let i = 0; i < 4; i++) {
      const eye = move(i === 3 ? frontAtWaist : atLevel(peak, rim, first + pitch * i), -0.75);
      rows.push(flipPoint(eye));
      // The two eyes on the turned lapel have no working mates. Spread
      // their show buttons clear of the collar and lapel on both fronts.
      const opposite = p(2 * front - eye.x, eye.y);
      const button = i < 2 ? mark(i ? 'lapel button' : 'collar button',
        p(Math.max(scye.x + 0.75, opposite.x - (i ? 1.25 : 1.125)), eye.y),
        'Diagram 53', 'Upper rows on the plate. Estimated show button clear of the turned edge and armhole.') : opposite;
      buttons.push(flipPoint(button));
      hole(eye, -(OVERCOAT_BUTTON_DIAMETER + 0.125));
    }
  } else if (naval) {
    const breast = move(centre, 4.5);
    const upperEdge = curve(move(peak, 0.35, 2), move(breast, 0, -2), breast);
    const lowerEdge = curve(move(breast, 0, 3), move(frontAtWaist, 0, -3), frontAtWaist);
    fore.push(upperEdge, lowerEdge);
    // Six eyes on Diagram 51. The top two turn out with the lapel.
    const end = mark('break', atLevel(breast, lowerEdge, depth + 1.625),
      'Diagram 51', 'Roll line on the plate. Estimate the break at the third eye, below 45.');
    fold(move(top, 1), end);
    for (let i = -2; i <= 3; i++) {
      const y = end.y + 3.5 * i;
      const rim = y < depth ? atLevel(peak, upperEdge, y)
        : y <= waist ? atLevel(breast, lowerEdge, y) : lerp(frontAtWaist, edge, (y - waist) / (edge.y - waist));
      const eye = move(rim, -0.75);
      rows.push(flipPoint(eye));
      buttons.push(flipPoint(p(2 * front - eye.x, y)));
      hole(eye, -(OVERCOAT_BUTTON_DIAMETER + 0.125));
    }
  } else if (raf) {
    const at19 = move(centre, 5.25);
    const highEdge = curve(move(peak, 0.55, 1.75), move(at19, 0.3, -2), at19);
    const lowEdge = curve(move(at19, -0.3, 2), move(frontAtWaist, 0.35, -3), frontAtWaist);
    fore.push(highEdge, lowEdge);
    const end = mark('break', atLevel(at19, lowEdge, depth + 1.625),
      '30 from 20 equals 1¼in. for collar-stand.', 'Estimate the break 1⅝in. below 19.');
    fold(move(top, 1.25), end);
    // Four eyes in the engraving. The upper eye turns out on the lapel.
    for (let i = -1; i <= 2; i++) {
      const y = end.y + 4.125 * i;
      const edgeAt = y < depth ? atLevel(peak, highEdge, y) : atLevel(at19, lowEdge, y);
      const eye = move(edgeAt, -1.125);
      rows.push(flipPoint(eye));
      hole(eye, -(OVERCOAT_BUTTON_DIAMETER + 0.125));
      buttons.push(flipPoint(p(2 * front - eye.x, y)));
    }
  } else if (service) {
    const end = move(centre, 1);
    fore.push(curve(move(peak, 0, 2), move(end, 0.5, -2), end), frontAtWaist);
    draw(end, move(end, 0.5), move(frontAtWaist, 0.5), move(edge, 0.5), edge);
    // Four working buttons, estimated with the belt between the last two.
    const spacing = (waist - depth) / 2.5;
    for (let i = 0; i < 4; i++) {
      const button = move(centre, 0, i * spacing);
      buttons.push(flipPoint(button));
      hole(button, -0.875);
    }
  } else if (reefer) {
    // Bow out below 43, then turn gently back to the straight edge at 44.
    fore.push(curve(move(peak, 1.125, 4), move(reeferBreak, 0.25, -3), reeferBreak));
    for (let i = 0; i < 4; i++) {
      const eye = move(reeferBreak, -0.5, 2.75 * i);
      rows.push(flipPoint(eye));
      buttons.push(flipPoint(p(2 * front - eye.x, eye.y)));
      hole(eye, -0.875);
    }
  } else fore.push(curve(move(peak, -0.5, 3), move(frontAtWaist, 0, -4), frontAtWaist));
  if (service) {
    const drop = hip - waist;
    // Ease out from the waist, arriving at 36 tangent to the short run to 37.
    fore.push(edge, p(front, hemY), curve(p(front - 6, hemY), move(frontBottom, 4, 0.5), frontBottom),
      hipFront, curve(move(hipFront, drop / 24, -drop / 3), move(frontSide, -1.125, drop / 3), frontSide),
      curve(move(frontSide, 0.75, -2), move(frontJoin, STEP, 3), move(frontJoin, STEP)));
  } else fore.push(edge, curve(move(edge, -6), move(frontBottom, 3, 0.3), frontBottom),
    ...(reefer ? slit(frontSide, frontBottom, -1.25).reverse().slice(1) : [hipFront]), frontSide);
  if (raf) {
    const match = move(balance, -0.25);
    fore.push(curve(move(frontSide, 0, -1.5), move(match, 0, 1.25), match), p(match.x, depth));
  }
  if (!raf && !service) fore.push(move(frontJoin, STEP));
  cut('forepart', scyeStart, ...fore);
  const cutX = great ? floor.x : scye.x - 2;
  if (service)
    mark(39, p(cutX, waist), 'Shape out the remainder of 16 to 32 from the cut at 39.',
      'Remaining third of waist suppression in the dart.');
  if (naval) {
    mark(
      38,
      floor,
      '38 from 27 equals 2ins., mark the remainder of 30 to 13 from the cut at 39.',
      'Dart head on the lowered scye line.',
    );
    mark(
      39,
      p(cutX, waist),
      '38 from 27 equals 2ins., mark the remainder of 30 to 13 from the cut at 39.',
      'Remaining third of waist suppression.',
    );
  }
  if (longArmy) {
    mark(39, floor, '39 is ½in. forward from 19.', 'Position of the underarm dart.');
    const mid = mark(40, p(scye.x + 0.5, waist + 4.75),
      '40 is squared down from a point ½in. in front of 20, for centre of pocket.',
      'Estimate the centre of the sloping mouth 4¾in. below the waist.');
    const mouth = (dx: number) => move(mid, dx, -dx / 4);
    const back = mark('pocket back', mouth(-3.25), '40 is squared down from a point ½in. in front of 20, for centre of pocket.', 'Estimate 6½in. across, rising 1 in 4.');
    mark('pocket front', mouth(3.25), '40 is squared down from a point ½in. in front of 20, for centre of pocket.', 'Centre the mouth on 40.');
    pocket(back, 6.5, 2.5, 1.625);
    const foot = mouth(floor.x + 0.5 - mid.x);
    const belly = lerp(floor, foot, (waist - floor.y) / (foot.y - floor.y));
    const frontBelly = mark('front dart', move(belly, 4.5),
      'Front dart is placed 4½ins. forward from under-arm dart.', 'Measure at waist level. Lean the head towards the front.');
    for (const [kind, head, centre, end, width] of [
      ['underarm', floor, belly, foot, 0.75],
      ['front', move(frontBelly, 0.375, -4.75), frontBelly, move(frontBelly, -0.25, 3.5), 0.5],
    ] as const) {
      const [near, far] = dartMouth({ from: end, to: head }, centre, width, edge);
      draw(head, near, end, far, head);
      darts.push({ kind, tipUp: flipPoint(head), tipDown: flipPoint(end), belly: flipPoint(centre), width });
    }
    const slit = mark('sword slit', lerp(floor, foot, (waist - 1.75 - floor.y) / (foot.y - floor.y)),
      'Sword slit and flap are marked on under-arm dart seam.', 'Estimate a five-inch slit astride the waist.');
    draw(slit, move(slit, 2), move(slit, 2.25, 5), move(slit, 0.25, 5));
  } else if (raf) {
    const d = mark(
      'D',
      move(base, m.waist / 2 + 4),
      'D from centre back at 2 equals half waist plus 4ins.',
      'Apply the half waist from the suppressed back.',
    );
    mark('E', move(d, 2), 'E from D equals 2ins.', 'Forward from D for the dart calculation.');
    const h = mark('H', move(floor, 0.875, waist + 3.75 - floor.y),
      'The ½in. between E and 23 is taken out at under-arm dart M to H.',
      'Estimate H ⅞in. ahead of M on the sloping pocket mouth.');
    const belly = lerp(floor, h, (waist - floor.y) / (h.y - floor.y));
    const [near, far] = dartMouth({ from: h, to: floor }, belly, 0.5, edge);
    draw(floor, near, h, far, floor);
    darts.push({ kind: 'underarm', tipUp: flipPoint(floor), tipDown: flipPoint(h), belly: flipPoint(belly), width: 0.5 });
    const mouth = mark('pocket back', move(h, -2, 0.75), 'Diagram 56', 'Sloping flap on the plate. Two inches back from H along the pocket.');
    mark('pocket front', move(mouth, 6.5, -2.4375), 'Diagram 56', 'Sloping flap on the plate. Rise three eighths of an inch per inch of run.');
    pocket(mouth, 6.5, 2.5, 2.4375);
  } else if (reefer) {
    const head = p(cutX, depth);
    const foot = p(cutX + 0.5, waist + 3.375);
    const belly = mark(37, lerp(head, foot, (waist - depth) / (foot.y - depth)),
      'Take out the remainder of 31 to 15 from the cut at 37.',
      'Lean 36 forward half an inch to the welt and intersect the waist, estimated from Diagram 50.');
    const width = allowance / 3;
    const [near, far] = dartMouth({ from: foot, to: head }, belly, width, edge);
    draw(head, near, foot, far, head);
    darts.push({ kind: 'underarm', tipUp: flipPoint(head), tipDown: flipPoint(foot), belly: flipPoint(belly), width });
    // Drop the 6¼″ welt 3/16″ towards centre front, meeting the dart on its upper edge.
    const run = 6.25, drop = 0.1875;
    const back = move(foot, -1.5, -1.5 * drop / run);
    const end = move(back, run, drop);
    const welt = [back, end, move(end, 0, 0.375), move(back, 0, 0.375)];
    draw(...welt, back);
    hipWelt = welt.map(flipPoint);
  } else if (naval) {
    const mouth = mark('pocket back', p(cutX - 1.375, waist + 5.25),
      'Diagram 51', 'Estimate the back of the pocket from the line through 38.');
    mark('pocket front', move(mouth, 7), 'Diagram 51', 'Seven-inch horizontal pocket mouth, estimated from the plate.');
    pocket(mouth, 7, 3);
    const foot = move(mouth, 1.875);
    const belly = lerp(floor, foot, (waist - floor.y) / (foot.y - floor.y));
    const width = allowance / 3;
    const [near, far] = dartMouth({ from: foot, to: floor }, belly, width, edge);
    draw(floor, near, foot, far, floor);
    darts.push({ kind: 'underarm', tipUp: flipPoint(floor), tipDown: flipPoint(foot), belly: flipPoint(belly), width });
  } else dart(p(cutX, waist), allowance / 3, waist - armDepth, service ? 3.5 : 3, 'underarm');
  if (service) {
    for (const [id, dx] of [[40, 1], [41, 3.5]] as const) {
      const belly = mark(id, p(scye.x + dx, waist), 'Take ½in. from each dart at 40 and 41.',
        'Estimate three inches above and below the waist from Diagram 54.');
      dart(belly, 0.5, 3, 3);
    }
    // Pocket proportions and slope estimated from p.119. Keep the breast
    // patch clear of centre front and the lower patch clear of the hem.
    const width = Math.min(6.5, front - scye.x - 2);
    const breastAt = (x: number, y: number) => move(scye, 1 + x, y - 0.875 + 0.25 * x / width);
    const h = waist - depth - 0.5;
    const breast = [breastAt(0, 0), breastAt(width, 0)];
    for (const side of [1, -1]) for (let i = 0; i <= 4; i++) {
      const angle = Math.PI * (side === 1 ? i : i + 4) / 8;
      breast.push(breastAt((side === 1 ? width - 0.5 : 0.5) + 0.5 * Math.cos(angle), h - 0.5 + 0.5 * Math.sin(angle)));
    }
    const scallop = (t: number) => breastAt(width * t, 2.375 - 0.35 * Math.abs(Math.sin(2 * Math.PI * t)));
    const breastFlap = [breast[0]!, breast[1]!];
    for (let i = 24; i >= 0; i--) breastFlap.push(scallop(i / 24));
    const pleat = [scallop(1 / 3), scallop(2 / 3),
      breastAt(2 * width / 3, h), breastAt(width / 3, h)];
    const halfFlap = Math.min(5.25, (front - frontSide.x - 3.5) / 2);
    const mid = front - 2.75 - halfFlap;
    const hipFlap = [p(mid - halfFlap, waist + 1.5), p(mid + halfFlap, waist + 1.5),
      p(mid + halfFlap + 0.125, waist + 5), p(mid - halfFlap - 0.125, waist + 5)];
    const hipPatch = [p(mid - halfFlap + 0.625, waist + 3.5), p(mid + halfFlap - 0.625, waist + 3.5),
      p(mid + halfFlap - 0.125, length - 0.875), p(mid - halfFlap + 0.125, length - 1)];
    const flapButtons = [breastAt(width / 2, 1.625), p(mid, waist + 4.125)];
    for (const outline of [breast, breastFlap, hipPatch, hipFlap]) draw(...outline, outline[0]!);
    draw(pleat[0]!, pleat[3]!);
    draw(pleat[1]!, pleat[2]!);
    for (const button of flapButtons) draw(move(button, 0, -0.375), move(button, 0, 0.375));
    patches = { breast: breast.map(flipPoint), breastFlap: breastFlap.map(flipPoint),
      hip: hipPatch.map(flipPoint), hipFlap: hipFlap.map(flipPoint),
      pleat: pleat.map(flipPoint), flapButtons: flapButtons.map(flipPoint) };
    part = 'belt';
    const loop = mark(
      '55A',
      move(edge, 2),
      'Length of the loop need not be any more than 1½ins.',
      'Loop cut beside the front for clarity.',
    );
    cut('belt loop', loop, move(loop, 0.375), move(loop, 0.375, -1.5), move(loop, 0, -1.5));
    const tape = mark(
      '55B',
      move(loop, 1),
      'The length of the tape, or lining runner, can be made about 2ins. or 2½ins.',
      'Longer runner option with guessed width.',
    );
    cut('belt runner', tape, move(tape, 2.5), move(tape, 2.5, -0.5), move(tape, 0, -0.5));
    draw(move(loop, 0, -0.25), move(loop, 0.375, -0.25));
    draw(move(loop, 0, -1.25), move(loop, 0.375, -1.25));
  } else if (longArmy) {
    // Lay out the pointed shoulder strap and the turnback seen on the
    // sideways sleeve clear of the coat. The cuff is shown opened flat.
    const strap = p(-12, 5);
    const span = dist(top, tipDown) - 0.75;
    cut('epaulette', strap, move(strap, span - 0.875), move(strap, span, 0.875),
      move(strap, span - 0.875, 1.75), move(strap, 0, 1.75));
    hole(move(strap, span - 0.875, 0.875), -0.75);
    const cuff = p(-20, 25);
    cut('turnback cuff', cuff, move(cuff, 14), move(cuff, 14.5, 6), move(cuff, -0.5, 6));
    draw(move(cuff, -0.5, 5.75), move(cuff, 14.5, 5.75));
    const { beltHalf, button } = armyPleat;
    const mid = p(-12, waist);
    const end = (sign: number) => [move(mid, sign * beltHalf, -1), move(mid, sign * (beltHalf - 0.75)),
      move(mid, sign * (beltHalf - 0.75), 1)] as const;
    cut('half-belt', ...end(-1), ...Array.from(end(1)).reverse());
    for (const sign of [-1, 1]) hole(move(mid, sign * button), -sign * 1.125);
  } else if (raf) {
    part = 'belt';
    const end = mark(
      '57.4',
      p(-8, waist - 6),
      'Section 4.—Here is depicted the half-belt, which should be 2½ins. wide; it is lined with the same material as the coat.',
      'Half-belt outside the back. Length guessed from the waist.',
    );
    const start = move(end, -2 * waistBack.x);
    cut('half-belt', start, end, move(end, 0, 2.5), move(start, 0, 2.5));
    const left = move(start, 1.5, 1.25), right = move(end, -1.5, 1.25);
    buttons.push(flipPoint(left), flipPoint(right));
    hole(left, 1.125);
    hole(right, -1.125);
  } else if (naval) {
    const { beltHalf, beltWidth, button } = navalPleat;
    const end = p(-8, waist - beltWidth / 2), start = move(end, -2 * beltHalf);
    cut('half-belt', start, end, move(end, 0, beltWidth), move(start, 0, beltWidth));
    const inset = beltHalf - button;
    hole(move(start, inset, beltWidth / 2), 1.125);
    hole(move(end, -inset, beltWidth / 2), -1.125);
  }
  return finish();
}
