import { OPTIONAL_DART } from '../jackets/sbCollar';
import { guardsBelt } from '../uniforms/backPleat';
import { overcoatFront } from './scye';
import { jacketBackHead, jacketPitch } from '../../cpg18/sbJacketSeams';
import type { Point } from '../../../geom/types';
import { add, dist, lerp, scale } from '../../../geom/vec';
import { runPointAtLength } from '../../../geom/arclen';
import { along, normalTo, onLineAtY } from '../../bookGeometry';
import { draftSbJacket, SB_JACKET_EXAMPLE_MEASURES } from '../../cpg18/sbJacket';
import { at, shift, bow, curve, Drawing, OVERCOAT_BUTTON_DIAMETER } from './drawing';

export type Body = 32 | 33 | 35 | 37 | 40 | 42 | 43 | 44;
export interface Measures {
  chest: number;
  naturalWaist: number;
  fullLength: number;
  waist: number;
  seat: number;
}
export function example(id: Body): Measures {
  const chest = id === 40 || id === 44 ? 40 : id === 43 ? 38 : 36;
  return {
    chest,
    naturalWaist: id === 40 ? 17.5 : id === 44 ? 17.25 : id >= 42 ? 17 : 16.75,
    fullLength: id >= 40 ? 45 : 44,
    waist: id === 44 ? 42 : chest - 3,
    seat: chest + 2,
  };
}

// Diagrams 33, 35, 37, 40 and 42–44 repeat one scale and a set of
// construction lines with local numbering. Assign the numbers at construction,
// so the inspector follows the chosen page even when a station moves.
export function body(id: Body, m: Measures) {
  const d = new Drawing(),
    p = d.point;
  const jacket = id === 32,
    db = id === 33,
    split = id === 35,
    deep = id === 40,
    rag = id === 37 || deep;
  const sac = split || rag,
    ulster = id === 42,
    guards = id === 43,
    stout = id === 44;
  const coat = db || guards || stout;
  const s = m.chest / 3 + 6,
    seam = 0.25;
  // Diagram 32 uses a tested jacket. The 18th's table has the same 17th
  // engraving and corrects the misnumbered shoulder in Diagram 14.
  const j = jacket ? draftSbJacket({ ...SB_JACKET_EXAMPLE_MEASURES, ...m, fullLength: 29 }).points : undefined;
  const O = p(
    j ? 1 : 'O',
    at(0, j ? 0.5 : 0),
    j ? 'raise the back neck ½in. from A to 1 and B to 2' : '1 from O equals half scale plus ½in.',
    j ? 'Raise the block nape.' : 'Origin at the base of the back neck.',
  );
  const chest = -s / 2 - 0.5,
    waist = -m.naturalWaist - seam,
    seat = waist - 9,
    hem = -m.fullLength - seam;
  const bx = sac ? 1 : 0.5;
  const backWaist = at(sac ? 0.5 : ulster || guards ? 0.75 : 1, waist);
  const backSeat = at(guards ? 0.75 : sac ? 1 : 0.75, seat);
  const cb = at(bx, hem);
  if (!j) {
    p(1, at(0, chest), '1 from O equals half scale plus ½in.', 'Depth of scye below the nape.');
    const w = sac ? 'B' : '2',
      h = sac ? '2' : ulster ? '3' : '4';
    p(
      w,
      at(0, waist),
      w === 'B' ? 'B from O equals waist length plus a seam.' : '2 from O equals waist length plus a seam.',
      'Waist length with ¼ inch seam.',
    );
    p(h, at(0, hem), h + ' from O equals full length plus a seam.', 'Finished length with ¼ inch seam.');
    if (coat) {
      p(3, at(0, seat), '3 from 2 equals 9ins.', 'Seat nine inches below waist.');
      p(5, backWaist, guards ? '5 from 2 equals ¾in.' : '5 from 2 equals 1in.', 'Centre back waist suppression.');
      p(
        guards ? 7 : 6,
        backSeat,
        guards ? '7 from 3 equals ¾in.' : '6 from 3 equals ¾in.',
        'Shape centre back at seat height.',
      );
      d.guides.push(['3', stout ? '39' : '17']);
    }
    if (ulster) p(4, backWaist, '4 from 2 equals ¾in.', 'Centre back at waist.');
    p(
      sac ? 3 : ulster ? 5 : guards ? 6 : 7,
      cb,
      sac
        ? '3 from 2 equals 1in.'
        : ulster
          ? '5 from 3 equals ½in.'
          : guards
            ? '6 from 4 equals ½in.'
            : '7 from 4 equals ½in.',
      'Foot of the centre back seam.',
    );
    d.guides.push(
      ['O', h],
      ['1', sac ? '11' : ulster ? '13' : '15'],
      ...(!split ? [[w, sac ? '12' : ulster ? '14' : '16'] as [string, string]] : []),
      [h, sac ? (split ? '12' : '13') : ulster ? '15' : stout ? '19' : '18'],
    );
  }
  const A = sac ? 0.375 : 0.25; // guessed on the unlettered centre seam of the fitted coats
  const across = A + m.chest / 6,
    middle = across + m.chest / 8;
  const fx = middle + 4,
    rx = fx - m.chest / 8 - 1.25;
  const front = A + m.chest / 2 + 5,
    drop = hem - 0.75;
  const nx = fx + s / 6 + (rag ? 1 : stout ? 0.5 : 0.75);
  const neckHeight = db || split ? 0 : chest + m.chest / 4 + (rag || guards || ulster || stout ? 0.5 : 0.75);
  const n = at(s / 6 + 0.375, 0.75),
    shoulder = at(rx + (stout || split || deep || guards ? 0.75 : 1), chest / 4 + 0.75);
  const frontNeck = at(nx, neckHeight);
  const reach = along(frontNeck, at(rx, chest / 4 - 0.75), dist(n, shoulder) - 0.375);
  if (!j) {
    const half = coat ? 8 : ulster ? 6 : 4;
    p(half, at(0, chest / 2), half + ' is half O to 1.', 'Divide nape to breast in two.');
    p(
      half + 1,
      at(0, chest / 4),
      guards ? '9 from O equals half O to 8.' : deep ? '5 from O equals half O to 4.' : half + 1 + ' is half O to ' + half + '.',
      'Halve again above the across-back line.',
    );
    const guide = stout ? 28 : coat ? 25 : ulster ? 22 : split ? 19 : 20;
    const guideQuote = deep ? '20 and 21 from 19 are each ¾in.' : guide + ' and ' + (guide + 1) + ' are each ¾in. from ' + (guide - 1) + '.';
    p(db ? 26 : guide, at(rx, chest / 4 + 0.75), guideQuote, 'Above the quarter-depth construction.');
    p(db ? 25 : guide + 1, at(rx, chest / 4 - 0.75), guideQuote, 'Below the quarter-depth construction.');
    d.guides.push([String(half), String(guide - 2)], [String(half + 1), String(guide - 1)]);
    const neckStation = stout ? 23 : guards ? 13 : db ? 20 : ulster ? 17 : split ? 14 : 15;
    const scyeStation = coat ? 14 : ulster ? 12 : 10;
    p(
      neckStation,
      at(nx, chest),
      neckStation +
        ' from ' +
        scyeStation +
        ' equals one-sixth scale plus ' +
        (rag ? '1in.' : stout ? '½in.' : '¾in.'),
      'Square up here for the front neck.',
    );
    d.guides.push([String(neckStation), String(guards ? 21 : neckStation + 1)]);
    const reachId = stout ? 31 : coat ? 28 : ulster ? 25 : split ? 22 : 23;
    const quote = stout
      ? '31 from 24 equals 11 to 30 less ⅜in.'
      : coat
        ? '28 from 21 equals 11 to 27 less ⅜in.'
        : ulster
          ? '25 from 18 equals 9 to 24 less ⅜in.'
          : split
            ? '22 from 15 equals 7 to 21 less ⅜in.'
            : '23 from 16 equals 7 to 22 less ⅜in.';
    p(reachId, reach, quote, 'Swing back shoulder less ease onto the lower guide.');
  }

  const frontShoulder = add(
    reach,
    scale(normalTo(frontNeck, at(rx, chest / 4 - 0.75), reach, at(fx, chest)), 0.5),
  );
  const backNeck = j
    ? p(
        2,
        shift(j['10'], 0.125, 0.5),
        'making the width of back neck ⅛in. wider',
        'Raise B half an inch and widen the neck.',
      )
    : p(
        coat ? 11 : ulster ? 9 : 7,
        n,
        coat ? '11 from 10 equals ¾in.' : ulster ? '9 from 8 equals ¾in.' : '7 from 6 equals ¾in.',
        'Rise above the neck width.',
      );
  const backTip = j
    ? p(
        3,
        shift(j['26'], 0.5, Math.sqrt(0.75 ** 2 - 0.5 ** 2)),
        '3 from C diagonally equals ¾in.',
        'Measure the printed diagonal with half an inch added in width.',
      )
    : p(
        coat ? (stout ? 30 : 27) : ulster ? 24 : split ? 21 : 22,
        shoulder,
        coat
          ? stout
            ? '30 from 28 equals ¾in.'
            : guards
              ? '27 from 25 equals ¾in.'
              : '27 from 26 equals 1in.'
          : ulster
            ? '24 from 23 equals 1in.'
            : split
              ? '21 from 19 equals ¾in.'
              : deep
                ? '22 from 21 equals ¾in.'
                : '22 from 20 equals 1in.',
        guards ? 'Extend ¾in. from the upper guide at 25.' : 'Out from upper shoulder guide.',
      );
  if (!j) {
    p(
      'A',
      at(A, chest),
      sac ? 'A from 1 equals ⅜in.' : '1 from O equals half scale plus ½in.',
      sac ? 'Start of the half draft.' : 'Guessed ¼ inch offset to the shaped seam.',
    );
    p(
      coat ? 10 : ulster ? 8 : 6,
      at(n.x, 0),
      (coat ? '10' : ulster ? '8' : '6') + ' from O equals one-sixth scale plus ⅜in.',
      'Neck width along top.',
    );
    const first = coat ? 12 : ulster ? 10 : 8,
      mid = guards ? 53 : first + 1,
      last = first + 2;
    p(first, at(across, chest), first + ' from A equals one-third of half chest.', 'First chest division.');
    p(
      mid,
      at(middle, chest),
      id === 37 ? '9 is one-fourth of half chest from 8.' : mid + ' from ' + first + ' equals one-fourth of half chest.',
      'Second chest division.',
    );
    p(last, at(fx, chest), last + ' from ' + mid + ' equals 4ins.', 'Advance to the front scye station.');
    const centre = last + 1,
      rear = stout ? 25 : coat ? 22 : ulster ? 19 : split ? 16 : 17;
    p(
      centre,
      at(front, chest),
      centre + ' from A equals half chest plus 5ins.',
      'Centre front on the chest line.',
    );
    p(
      rear,
      at(rx, chest),
      rear + ' from ' + last + ' equals one-fourth of half chest plus 1¼ins.',
      'Measure back from the front scye line.',
    );
    const next = rear + 1;
    const upRule = db ? 'Square to 23 and 24.'
      : deep || stout ? 'Square up from ' + rear + ' to ' + next + ' and ' + (next + 1) + '.'
      : 'Square up to ' + next + ' and ' + (next + 1) + '.';
    p(
      next,
      at(rx, chest / 2),
      upRule,
      'Half the depth of scye above chest.',
    );
    p(
      next + 1,
      at(rx, chest / 4),
      upRule,
      'Quarter depth below the top line.',
    );
    d.guides.push([String(rear), String(next + 1)]);
    if (!split) {
      const w = centre + 1;
      const downRule = stout ? 'Square down to 16.'
        : guards ? 'Square down to 16, 17 and 18.'
        : db ? 'Square down from 15 to 16, 17 and 18.'
        : ulster ? 'Square down from 13 to 14 and 15.' : 'Square down from 11 to 12 and 13.';
      p(
        w,
        at(front, waist),
        downRule,
        'Waist on centre line.',
      );
      if (!stout) {
        if (coat)
          p(
            17,
            at(front, seat),
            downRule,
            'Square through to seat on centre line.',
          );
        p(
          coat ? 18 : w + 1,
          at(front, hem),
          downRule,
          'Square down to the hem at centre front.',
        );
      }
    } else p(12, at(front, hem), 'Square down to 12 and 13.', 'Square down to the hem at centre front.');
    d.guides.push([String(centre), String(stout ? 16 : coat ? 18 : ulster ? 15 : split ? 12 : 13)]);
  }
  d.part = 'forepart';
  const neck = j
    ? p(
        10,
        shift(j['20'], 0.25, 0.5),
        'mark up from S to 10, ½in., and forward ¼in.',
        'Raise and advance the front neck.',
      )
    : p(
        stout ? 24 : coat ? 21 : ulster ? 18 : split ? 15 : 16,
        frontNeck,
        db
          ? '21 from 20 equals O to 1.'
          : ulster
            ? '18 from 17 equals one-fourth of chest plus ½in.'
            : split
              ? '15 from 14 equals O to 1.'
              : stout
                ? '24 from 23 equals one-fourth of chest plus ½in.'
                : guards
                  ? '21 from 13 equals one-fourth of chest plus ½in.'
                  : '16 from 15 equals one-fourth of chest plus ½in.',
        ulster ? 'Rise a quarter chest plus ½in. from 17.' : 'Rise at front neck station.',
      );
  const tip = j
    ? p(11, shift(j['28'], -0.5, 0), '11 from R equals ½in.', 'Extend front shoulder to the left.')
    : p(
        stout ? 32 : coat ? 29 : ulster ? 26 : split ? 23 : 24,
        frontShoulder,
        (stout ? 32 : coat ? 29 : ulster ? 26 : split ? 23 : 24) +
          ' from ' +
          (stout ? 31 : coat ? 28 : ulster ? 25 : split ? 22 : 23) +
          ' equals ½in.',
        'Half an inch below the shoulder guide after subtracting ⅜ inch ease.',
      );
  const baseY = j ? j['13'].y - 0.75 : chest - ((sac && !split) || ulster || guards ? 1 : 0.75);
  const depthRule = db
    ? 'Lower the scye ¾in. at 32 and 33.'
    : split
      ? '27 from 10 and 28 from 16 are each ¾in.'
      : ulster
        ? 'Lower the scye 1in. to 28 and 29.'
        : stout
          ? '34 and 35 are each ¾in. from 14 and 25.'
          : guards
            ? 'Lower the scye 1in. from 14 to 31 and 22 to 32.'
            : deep
              ? 'Lower the scye 1in. at 26 and 27.'
              : 'Deepen the scye 1in. from 10 to 20 and 17 to 27.';
  const scye = j
    ? p(12, shift(j['13'], 0, -0.75), 'Lower the scye ¾in. at 12', 'Drop the jacket armhole.')
    : p(
        stout ? 34 : guards ? 31 : db ? 32 : ulster ? 28 : split ? 27 : 26,
        at(fx, baseY),
        depthRule,
        'Depth below breast line.',
      );
  const dartHead = db
    ? p(41, shift(scye, -2, 0), '41 from 32 equals 2ins.', 'Base of the scye above the underarm dart.')
    : stout ? p(50, shift(scye, -3, 0), '50 from 34 equals 3ins.', 'Head of the underarm cut.') : undefined;
  const pitch = at(scye.x, chest + (db ? 1 : 0.75));
  if (!j) {
    const pitchId = stout ? 33 : coat ? 30 : ulster ? 27 : split ? 26 : 25;
    p(
      pitchId,
      pitch,
      pitchId + ' from ' + (coat ? 14 : ulster ? 12 : 10) + ' equals ' + (db ? '1in.' : '¾in.'),
      db ? 'Raise the scye construction point above the breast line.' : 'Raise the turning point above the breast line.',
    );
    const underId = stout ? 35 : guards ? 32 : db ? 33 : ulster ? 29 : split ? 28 : 27;
    p(underId, at(rx, baseY), depthRule, 'Lower rear scye the same amount as front.');
    d.guides.push([String(underId), String(stout ? 34 : guards ? 31 : db ? 32 : ulster ? 28 : split ? 27 : 26)]);
  }

  const rearPitch = at(rx, chest / 2);
  const centreX = sac ? (deep ? (fx + rx) / 2 : middle) : ulster ? rx + 1.5 : rx;
  const sideY = deep ? chest - 4 : sac || ulster ? chest : chest + (guards ? 1 : 1.5);
  if (deep) {
    p(28, at(centreX, chest), '28 is half 10 to 17.', 'Middle of the scye at chest height.');
    p(
      34,
      at(centreX - 0.25, sideY),
      '34 and 35 are each 4ins. down from 28. Mark a seam each side.',
      'Front seam at deep scye.',
    );
    p(
      35,
      at(centreX + 0.25, sideY),
      '34 and 35 are each 4ins. down from 28. Mark a seam each side.',
      'Back seam at deep scye.',
    );
  }

  // The two quarter-inch flats straddle the seam. Diagram 32 instead
  // shifts the two jacket edges separately, using points 5 and 13.
  const stepped = !sac && !j;
  const seamX = centreX + (db ? 0.625 : guards ? 0.5 : ulster ? 0 : seam);
  const sideBack = at(stepped ? seamX - seam : centreX + seam, sideY),
    sideFront = at(stepped ? seamX + seam : centreX - seam, sideY);
  const step = stepped ? [at(seamX, sideY)] : [];
  if (split || id === 37) {
    const q = split
      ? 'Mark a seam each side of 9 to 29 and 31.'
      : 'Mark a seam each side of 9 and then square down to C.';
    if (split) {
      p(29, sideBack, q, 'Back seam to right of 9.');
      p(31, sideFront, q, 'Front seam to left of 9.');
    }
    p(
      'P',
      shift(at(fx, chest), -0.625, 0),
      split ? 'Front pitch P is ⅝in. from line 27 to 10.' : 'P for the front pitch is ⅝in. from line 25 and 26.',
      'Set back from front scye line at chest.',
    );
    p(
      split ? 'R' : 'J',
      shift(rearPitch, 0, -1.5),
      split ? 'Back pitch R is 1½ins. below 17.' : 'J is 1½ins. below 18.',
      'Back pitch below the across-back guide.',
    );
  }
  if (ulster) {
    p(30, at(centreX, chest), '30 from 19 equals 1½ins.', 'Measure forward to the side seam.');
    p(
      31,
      at(centreX, waist),
      'Mark a seam each side of 30 and square down to 31.',
      'Square down on the waistline.',
    );
  }
  if (guards)
    p(
      33,
      at(rx + 0.5, chest + 1),
      '33 is 1in. up from 22 and ½in. out on the scye.',
      'The side seam on the scye.',
    );
  if (db)
    p(
      31,
      at(rx, sideY),
      '31 from 22 equals 1½ins., mark two seams at top of sideseam.',
      'Top of side seam above breast.',
    );
  let bw = at(centreX + 0.75, waist),
    fw = at(centreX - 1, waist);
  let bh = at(centreX + 2, hem),
    fh = at(centreX - 2.5, hem);
  let bs: Point | undefined, fs: Point | undefined;
  let belt: Point[] | undefined, buckle: Point[] | undefined;
  let breast: Point[] | undefined, patchFlap: Point[] | undefined;
  let hemWedge: { mouthA: Point; mouthB: Point; tip: Point } | undefined;
  const waistDarts: { piece: 'forepart' | 'back'; belly: Point; tipUp: Point; tipDown: Point; width: number }[] = [];
  const hipPocket: [Point, Point][] = [];
  function pocketOutline(points: Point[]) {
    points.forEach((q, i) => hipPocket.push([q, points[(i + 1) % points.length]!]));
    d.mark(...points, points[0]!);
  }
  let frontHem = at(front, drop),
    edgeX = front + (sac || stout ? 2.25 : 4.25);
  let frontBreak = at(edgeX, sac || stout ? chest - (deep || id === 37 ? 0 : 4) : ulster ? waist + 3 : waist);
  if (j) {
    bw = p(6, shift(j['32'], 0.5, 0), '6 from G is ½in.', 'Extend the back at waist.');
    bs = p(7, shift(j['33'], 0.5, 0), '7 from H is ½in.', 'Extend the back at seat.');
    bh = p(
      9,
      at(cb.x + bs.x - backSeat.x + 1, hem),
      '9 from 8 is 1in. wider than the width of skirt at the seat level.',
      'Spring beyond seat width at hem.',
    );
    fw = p(14, shift(j['34'], -0.5, 0), '14 from N equals ½in.', 'Widen front at waist.');
    fs = p(15, shift(j['35'], -0.5, 0), '15 from O equals ½in.', 'Widen front at the seat line.');
    fh = p(
      16,
      onLineAtY(fw, fs, hem),
      'Shape the sideseam run down to 16 and square across to 18.',
      'Continue through seat.',
    );
    frontHem = p(19, at(j['17'].x, drop), '19 from 18 equals ¾in.', 'Drop hem at centre front.');
    edgeX = frontHem.x + 4.25;
    frontBreak = p(
      17,
      at(edgeX, waist),
      '17 and 20 are each 4¼ins. from centre line for the front edge.',
      'Buttoning point on waistline.',
    );
  } else if (db || stout) {
    const net = p(
      stout ? 36 : 34,
      at(backWaist.x + m.waist / 2 + (db ? 4.5 : 4), waist),
      db ? '34 from 5 equals half waist plus 4½ins.' : '36 from 5 equals half waist plus 4ins.',
      'Lay half waist plus ease from back seam.',
    );
    const belly = stout ? fx + m.waist / 4 : front;
    if (stout) {
      p(17, at(fx, waist), '17 is squared from 14.', 'Square to waist on front scye line.');
      d.guides.push(['14', '17']);
    }
    const excess = belly - net.x;
    bw = p(
      db ? 35 : 37,
      shift(backWaist, s / 3 + (db ? 1.25 : 0.5), 0),
      db ? '35 from 5 equals one-third scale plus 1¼ins.' : '37 from 5 equals one-third of scale plus ½in.',
      'Back width on waistline.',
    );
    fw = p(
      db ? 40 : 38,
      shift(bw, (2 * excess) / 3, 0),
      db ? '40 from 35 equals two-thirds of 16 to 34.' : '38 from 37 equals two-thirds of 36 to 18.',
      'Side takes two thirds of suppression.',
    );
    bs = p(
      db ? 36 : 39,
      shift(backSeat, bw.x - backWaist.x + 0.75, 0),
      db ? '36 from 6 is ¾in. more than 35 to 5.' : '39 from 6 equals 5 to 37 plus ¾in.',
      'Extend the back width at seat.',
    );
    fs = p(
      db ? 38 : 40,
      shift(bs, -(m.seat - m.chest) / 2 + 0.25, 0),
      db
        ? '38 from 36 is half the difference between chest and seat less ¼in.'
        : '40 from 39 equals half the difference between chest and seat less ¼in.',
      'Spring front back towards centre back.',
    );
    bh = p(
      db ? 37 : 41,
      shift(cb, bs.x - backSeat.x + (db ? 1 : 0.75), 0),
      db ? '37 from 7 is 1in. more than 6 to 36.' : '41 from 7 equals 6 to 39 plus ¾in.',
      'Width of back skirt at hem.',
    );
    fh = p(
      db ? 39 : 42,
      shift(bh, db ? -2.5 : -3, 0),
      db ? '39 from 37 equals 2½ins.' : '42 from 41 equals 3ins.',
      'Extend front skirt towards centre back.',
    );
    const cut = dartHead ?? shift(scye, -3, 0),
      mouth = at(cut.x + 0.5, waist - 3.5);
    if (db) {
      const left = p(42, at(cut.x + 0.25 - excess / 3, waist),
        'Shape out the remainder of 16 to 34 from the dart at 42.', 'Take up the remaining third towards the back.');
      const foot = at(cut.x + 0.375, waist - 3.25);
      d.mark(foot, left, cut, at(cut.x + 0.25, waist), foot);
      const other = p(43, at(neck.x - 1, waist), 'Shape out ¼in. from the cut at 43.',
        'Position estimated from Diagram 33.');
      const lower = shift(other, 0.125, -3.5);
      d.mark(lower, other, shift(other, 0.625, 4.25), shift(other, 0.25, 0), lower);
      const centre = at(fx + 0.125, chest - 12);
      d.mark(shift(centre, -3.25, 0), centre, shift(centre, 3.25, 0));
    } else if (stout) {
      const leg = p(51, at(cut.x, waist), 'Mark ¼in. from the dart at 51 and continue down to 52.', 'Square down from point 50 to the waist.');
      p(52, mouth, 'Mark ¼in. from the dart at 51 and continue down to 52.', 'Estimate 3½″ below waist and ½″ forward from the plate.');
      d.mark(mouth, leg, cut, shift(leg, 0.25, 0), mouth);
      waistDarts.push({ piece: 'forepart', belly: shift(leg, 0.125, 0), width: 0.25, tipUp: cut, tipDown: mouth });
    } else {
      d.mark(mouth, at(cut.x, waist), cut, at(cut.x + excess / 3, waist), mouth);
      d.mark(mouth, shift(mouth, 7, 0));
    }
    if (stout) {
      const e = p(
        18,
        at(belly, waist),
        '18 from 17 equals one-fourth of waist size.',
        'Extend front through belly.',
      );
      const h = p(19, at(e.x, hem), 'Square from 18 to 19.', 'Square vertically to hem.');
      const out = p(
        20,
        onLineAtY(at(front, chest), e, hem),
        'Line through from 15, 18 to 20.',
        'Project through belly.',
      );
      const half = p(21, lerp(h, out, 0.5), '21 is midway 19 to 20.', 'Halve the projected flare.');
      frontHem = p(22, shift(half, 0, -0.75), '22 from 21 equals ¾in.', 'Drop front below hem baseline.');
      const pocket = p(53, shift(mouth, 7, -0.25), 'Mark the pocket mouth 7ins. to 53.', 'Estimate ¼″ fall to the front.');
      d.mark(mouth, pocket);
      // Square 53 to the actual bottom run. The bow has linear x and a
      // quadratic vertical displacement with ⅛″ (approximately) at centre.
      const bottom = (x: number) => {
        const t = (x - fh.x) / (frontHem.x - fh.x);
        return at(x, fh.y + (frontHem.y - fh.y) * t - 0.48 * t * (1 - t));
      };
      const width = half.x - h.x;
      const rule = 'Take from the corpulent cut from 54 to 55, the quantity 19 to 21.';
      const mouthA = p(55, bottom(pocket.x - width / 2), rule, 'Half the reduction behind 53.');
      const mouthB = p(54, bottom(pocket.x + width / 2), rule, 'Half the reduction ahead of 53.');
      hemWedge = { mouthA, mouthB, tip: pocket };
      d.mark(mouthA, pocket, mouthB);
    }
  } else if (guards || ulster) {
    if (guards) {
      bw = fw = p(34, shift(backWaist, 9, 0), '34 from 5 equals 9ins.', 'Both side seams meet at waist.');
      bh = p(35, shift(cb, 10.5, 0), '35 from 6 equals 10½ins.', 'Back skirt from centre seam.');
      fh = p(
        36,
        shift(bh, -3.5, 0),
        '36 from 35 equals 3½ins., draw the bottom edge run from 36 to 19.',
        'Front skirt back from back skirt.',
      );
      for (const [x, width] of [
        [4.5, 0.75],
        [-3, 1],
      ] as const) {
        const belly = p(x > 0 ? 37 : 38, shift(bw, x, 0),
          x > 0 ? 'Mark out ¾in. in the dart at 37, 4½ins. from 34.' : 'Mark out 1in. in the dart at 38, 3ins. from 34.',
          'Measure along the waist from the side seam. Estimate both dart ends from the plate.');
        const tipUp = shift(belly, 0, 5.5), tipDown = shift(belly, 0, -6);
        waistDarts.push({ piece: x > 0 ? 'forepart' : 'back', belly, width, tipUp, tipDown });
        d.mark(tipUp, shift(belly, width / 2, 0), tipDown, shift(belly, -width / 2, 0), tipUp);
      }
    } else {
      fw = p(33, at(centreX - 0.625, waist), '33 from 31 equals ⅝in.', 'Left of waist centre for forepart.');
      bw = p(32, at(centreX + 0.375, waist), '32 from 31 equals ⅜in.', 'Right of waist centre for back.');
      bh = p(
        34,
        shift(cb, bw.x - backWaist.x + 1.5, 0),
        '34 from 5 equals 32 to 4 plus 1½ins.',
        'Width of back at the hem.',
      );
      fh = p(35, shift(bh, -3.5, 0), '35 from 34 equals 3½ins.', 'Forepart side seam at hem.');
    }
    const beltEnd = guards ? at(guardsBelt.beltHalf, waist) : at(edgeX, waist);
    const half = guards ? guardsBelt.beltWidth / 2 : 1;
    if (guards) d.mark(at(guardsBelt.button - 1.125, waist), at(guardsBelt.button, waist));
    d.mark(
      shift(backWaist, 0, half),
      shift(beltEnd, 0, half),
      shift(beltEnd, 0, -half),
      shift(backWaist, 0, -half),
    );
    if (ulster) {
      // Diagram 42. The frame straddles the two-inch strap at centre front.
      belt = [at(backWaist.x, waist + half), at(edgeX, waist + half),
        at(edgeX, waist - half), at(backWaist.x, waist - half)];
      buckle = [at(front - 1, waist + 1.25), at(front + 1, waist + 1.25),
        at(front + 1, waist - 1.25), at(front - 1, waist - 1.25)];
      d.mark(...buckle, buckle[0]!);
      d.piece('belt', at(edgeX + 2, 0), at(edgeX + 4, 0), at(edgeX + 4, -front * 2), at(edgeX + 2, -front * 2));
      d.edges('belt', 'finished*');
    }
  } else {
    const w = at(centreX, waist);
    p(
      deep ? 29 : 'C',
      w,
      deep
        ? 'Square down to 29.'
        : split
          ? 'Square down from 9 to C.'
          : 'Mark a seam each side of 9 and then square down to C.',
      'Project side seam to waist.',
    );
    bw = p(
      deep ? 30 : 'E',
      bw,
      deep ? '30 from 29 equals ¾in.' : 'E from C equals ¾in.',
      'Right of waist centre for back.',
    );
    fw = p(
      deep ? 31 : 'D',
      fw,
      deep ? '31 from 29 equals 1in.' : 'D from C equals 1in.',
      'Left of waist centre for forepart.',
    );
    const line = deep
      ? 'shape the sideseams down to 32 and 33.'
      : split
        ? 'Shape the sideseams down to 30 and 32.'
        : 'Shape the sideseams down to 28 and 29.';
    bh = p(
      deep ? 32 : split ? 30 : 28,
      onLineAtY(sideBack, bw, hem),
      line,
      'Guessed straight continuation from the waist.',
    );
    fh = p(
      deep ? 33 : split ? 32 : 29,
      onLineAtY(sideFront, fw, hem),
      line,
      'Guessed straight continuation from the waist.',
    );
  }

  // Sac and raglan seams cross at the armpit. On the other cuts both
  // pieces meet high on the back of the armhole.
  const actualBack = j
    ? p(5, shift(j['30'], 0.5, -0.5), '5 from D is ½in. and lowered ½in.', 'Back armhole foot above chest line.')
    : sideBack;
  const actualFront = j
    ? p(
        13,
        shift(j['30'], -0.5, -0.5),
        'make 13 from L ½in. out and down.',
        'Front armhole foot above chest line.',
      )
    : sideFront;
  const scyeBack = j
    ? p(4, shift(j['22'], 0.5, 0.25), '4 from E is ½in. and raised ¼in.', 'Raise pitch and widen the back.')
    : rearPitch;
  const shoulderEnd = split
    ? p(
        24,
        shift(backTip, 0, 0.5),
        'Raise the back shoulder seam ½in. to 24 and lower the front shoulder seam ½in. to 25.',
        'Raise the shoulder on the back.',
      )
    : backTip;
  const frontEnd = split
    ? p(
        25,
        shift(tip, 0, -0.5),
        'Raise the back shoulder seam ½in. to 24 and lower the front shoulder seam ½in. to 25.',
        'Lower forward shoulder.',
      )
    : tip;
  const backHorn = backNeck;
  if (rag) {
    p(
      deep ? 41 : 'F',
      shift(neck, 0, -0.5),
      deep
        ? '41 from 16 and 42 from 41 are each ½in.'
        : '16 to F is the width of the sleeve horn at the shoulder, equals ½in.',
      'Half-inch allowance for the sleeve horn.',
    );
    p(
      deep ? 42 : 'G',
      shift(neck, 0, -1),
      deep ? '41 from 16 and 42 from 41 are each ½in.' : 'G from F equals ½in.',
      'Lower to the raglan seam at neck.',
    );
    p(
      deep ? 43 : 'H',
      shift(scyeBack, -0.5, 0),
      deep ? '43 from 18 equals ½in.' : 'H is ½in. from 18.',
      'Inside the back scye station.',
    );
  }

  const frontHorn = shift(neck, 0, rag ? -1 : 0);
  // The tack is about 2½ inches below the seat on the plate.
  const vent = db ? along(backSeat, cb, Math.min(2.5, dist(backSeat, cb) / 2)) : coat ? backSeat : at(cb.x, hem + (split || ulster ? 17 : m.fullLength - m.naturalWaist - 9));
  if (split || ulster)
    p(
      split ? 41 : 45,
      vent,
      split ? '41 from 3 is 17ins. for the back slit.' : '45 from 5 equals 17ins. for the back slit.',
      'Measure up from the back hem.',
    );

  if (rag) {
    d.guides.push(['7', '22'], ['22', '18'], ['16', '24'], ['24', '25']);
  }
  const backArm = rag
    ? [bow(backHorn, scyeBack, 0.45, 0.3)]
    : [
        bow(backHorn, shoulderEnd, 0, -0.15),
        split ? bow(shoulderEnd, scyeBack, -0.2, 0) : jacketBackHead(shoulderEnd, scyeBack),
      ];
  d.piece(
    'back',
    O,
    curve(lerp(O, at(backHorn.x, O.y), 0.43), shift(backHorn, -0.8, -0.55), backHorn),
    ...backArm,
    curve(
      shift(scyeBack, 0, -1.75),
      shift(actualBack, sac || ulster ? -1 : 0, sac || ulster ? 0.3 : 1),
      actualBack,
    ),
    ...step,
    bow(step[0] ?? actualBack, bw, -0.1, 0),
    ...(bs ? [bs] : []),
    bh,
    cb,
    shift(cb, -1.5, 0),
    shift(vent, -1.5, 0.35),
    vent,
    ...(db ? [backSeat] : []),
    ...(coat ? [backWaist] : ulster ? [backWaist] : []),
    bow(coat || ulster ? backWaist : vent, O, -0.15, 0),
  );
  d.edges('back', `neck ${rag ? '' : 'shoulder '}scye:2 ${step.length ? 'step ' : ''}side:${bs ? 3 : 2} hem vent* back`);
  d.mark(cb, vent);
  const end = at(stout ? frontHem.x + 2.25 : edgeX, drop);
  if (j) {
    p(8, cb, 'Shape down from 8 and 9.', 'Centre back at the chosen full length.');
    p(
      18,
      shift(frontHem, 0, 0.75),
      'Shape the sideseam run down to 16 and square across to 18.',
      'Centre front at hem baseline.',
    );
    p(20, end, '17 and 20 are each 4¼ins. from centre line for the front edge.', 'Overlap at the dropped hem.');
    d.guides.push(['8', '18'], ['18', '20']);
  } else {
    const edgeId = db || guards ? 44 : ulster ? 36 : stout ? 48 : split ? 35 : deep ? 39 : 33;
    const edgeRule =
      db || guards
        ? 'Add 4¼ins. for the front edge at 44 and 45.'
        : ulster
          ? 'Add 4¼ins. for the front edge from 36 to 37.'
          : stout
            ? 'Add 2¼ins. for the front edge at 48 and 49.'
            : split
              ? 'Add 2¼ins. at 35 and 36 for the front edge.'
              : deep
                ? '39 and 40 are each 2¼ins. for the front edge.'
                : 'Add 2¼ins. for the front edge at 32, 33 and 34.';
    p(edgeId, frontBreak, edgeRule, 'Front extension at break height, height estimated.');
    p(edgeId + 1, end, edgeRule, 'Overlap beyond centre front at the hem.');
    if (!stout) {
      const bottomId = coat ? 19 : ulster ? 16 : split ? 13 : 14;
      p(
        bottomId,
        frontHem,
        bottomId + ' from ' + (bottomId - 1) + ' equals ¾in.',
        'Drop below full length at front.',
      );
    }
  }
  let throat = shift(neck, s / 6 + 0.5, -(s / 6 + (db || guards ? 0.5 : split ? 0 : 0.25)));
  if (!j) {
    const start = stout ? 43 : db ? 46 : guards ? 39 : ulster ? 38 : split ? 33 : deep ? 36 : 30;
    const q = guards || ulster ? at(front, neck.y) : shift(neck, s / 6 + 0.5, 0);
    const first = ulster
      ? '39 from 38 equals one-sixth scale plus ½in.'
      : guards
        ? 'Square up from 15 to 39.'
        : start + ' from ' + (stout ? 24 : db ? 21 : split ? 15 : 16) + ' equals one-sixth scale plus ½in.';
    p(start, q, first, ulster ? 'Square up from 13 to neck level as drawn on the plate.' : 'Top of the gorge construction line.');
    const depth = s / 6 + (split ? 0 : db || ulster || guards ? 0.5 : 0.25);
    throat = p(
      start + 1,
      db ? along(q, at(front, chest), depth) : shift(q, 0, -depth),
      start +
        1 +
        ' from ' +
        start +
        ' equals one-sixth scale' +
        (split ? '.' : db || ulster || guards ? ' plus ½in.' : ' plus ¼in.'),
      db ? 'Measure down the sloping line from 46 toward 15.' : 'Drop on the gorge line for neck depth.',
    );
    d.guides.push([String(start), String(start + 1)]);
  }

  // The dashed gorge runs out from the depth mark below the shoulder.
  // Its continuation beyond the squared point forms the notch. Only
  // the hollow into the shoulder and the line to the peak are freehand.
  const dropMark = shift(neck, 0, split || stout ? -1.75 : guards || ulster ? -2.25 : -2);
  const rollMark = shift(neck, 1.25, 0);
  let notch = throat;
  let gorgeCut: Point | undefined;
  if (!j && !rag) {
    p(
      db ? 48 : split ? 37 : ulster || guards ? 42 : 47,
      rollMark,
      (db ? '48 from 21' : split ? '37 from 15' : ulster ? '42 from 18' : guards ? '42 from 21' : '47 from 24') +
        ' equals 1¼ins.',
      'Set the roll line forward of the neck.',
    );
    p(
      db ? 49 : split ? 38 : ulster || guards ? 43 : 46,
      dropMark,
      (db ? '49 from 21' : split ? '38 from 15' : ulster ? '43 from 18' : guards ? '43 from 21' : '46 from 24') +
        ' equals ' +
        (db ? '2ins.' : split || stout ? '1¾ins.' : '2¼ins.'),
      'Square down to the gorge guide.',
    );
    d.mark(dropMark, throat);
    if (coat) {
      notch = p(
        db ? 50 : guards ? 41 : 45,
        along(throat, dropMark, stout ? -0.75 : -1),
        db ? '50 from 47 equals 1in.' : guards ? '41 from 40 equals 1in.' : '45 from 44 equals ¾in.',
        'Continue the sloping gorge to the notch.',
      );
    }
    const cut = along(throat, dropMark, db ? 1 : 0.5);
    if (db) gorgeCut = p(51, cut, '51 from 47 equals 1in.', 'Back along the gorge. ' + OPTIONAL_DART);
    if (ulster)
      p(40, cut, '40 from 39 equals ½in. from the cut, mark down to 41.', 'Take the half inch back on the gorge.');
    if (db) {
      d.guides.push(['46', '15']);
      d.optionals.push([cut, shift(cut, -0.75, -3)]);
    } else if (split || stout) d.optionals.push([cut, shift(cut, -0.65, -2.75)]);
    if (guards || ulster) {
      const apex = shift(throat, 0, -3.25);
      if (ulster)
        p(
          41,
          apex,
          '40 from 39 equals ½in. from the cut, mark down to 41.',
          'Cut depth estimated from the engraving.',
        );
      d.mark(cut, apex, throat);
    }
  }
  const lapel = ulster
    ? p(
        44,
        along(throat, shift(throat, 4.2, 1.6), 4.5),
        '44 from 39 equals 4½ins.',
        'Rise angle estimated from the engraving.',
      )
    : split
      ? along(throat, dropMark, -3.25)
      : shift(notch, guards ? 2.5 : db ? 1.625 : stout ? 1.5 : 3.25, db ? 2.5 : guards ? 2.25 : 2);
  const low = dartHead ?? (sac ? at((actualFront.x + pitch.x) / 2, baseY)
    : at(pitch.x - (stout ? 3 : guards ? 2.5 : 2), baseY));
  const fixedPitch = db ? at(pitch.x - 0.625, chest) : undefined;
  const round = sac ? undefined : overcoatFront(frontEnd, pitch, low, actualFront, fixedPitch);
  if (round) {
    const P = p('P', fixedPitch ?? jacketPitch({ start: frontEnd, segments: round }, pitch), '2 is squared from the pitch P.',
      db ? 'Front pitch on the breast line, ⅝ inch behind 14.' : 'Estimate P on the lower round ⅝ inch behind the front scye line.');
    d.mark(P, along(P, scye, 0.1875));
    d.mark(scyeBack, shift(scyeBack, -0.1875, 0));
    if (db) d.guides.push(['30', '32'], ['25', '21'], ['26', '27']);
  }
  // The edge bows out to breast level and rolls over a soft peak.
  const topEdge = id === 37
    ? p(32, at(edgeX, throat.y), 'Add 2¼ins. for the front edge at 32, 33 and 34.', 'Square out level with the throat at 31.')
    : at(edgeX, throat.y);
  const outer = db ? [
    curve(shift(frontBreak, 0, 5), shift(lapel, 1.25, -3.5), shift(lapel, 0.25, -0.25)),
    curve(shift(lapel, 0.2, -0.08), shift(lapel, 0.12, 0), lapel),
    curve(shift(lapel, -0.25, 0), shift(notch, 0.4, 0.65), notch),
  ] : rag ? [topEdge] : [lapel, ...(notch === throat ? [] : [notch])];
  const run = (gorgeCut ?? throat).x - frontHorn.x;
  const depth = frontHorn.y - (gorgeCut ?? throat).y;
  const hollow = rag
    ? curve(
        shift(throat, -run * 0.38, deep ? 0 : depth * 0.19),
        shift(frontHorn, run * 0.16, -depth * 0.78),
        frontHorn,
      )
    : curve(along(gorgeCut ?? throat, dropMark, run * 0.45), shift(neck, run * 0.065, -depth * 0.63), neck);
  if (j) {
    // Diagram 32 draws a single unnumbered stroke across the roll. Estimate 1¾″ back
    // from the notch and 2½″ deep.
    const mouth = runPointAtLength(throat, [hollow], 1.75);
    d.optionals.push([mouth, shift(mouth, -0.65, -2.5)]);
  }
  const neckRun = rag
    ? [hollow, bow(frontHorn, pitch, -0.75, 0.15)]
    : [
        hollow, bow(neck, frontEnd, 0, 0.15),
        round?.[0] ?? bow(frontEnd, pitch, 0.35, 0),
      ];
  const arm = deep
    ? [bow(pitch, actualFront, 0.3, -0.25)]
    : round?.slice(1) ?? [
        curve(shift(pitch, 0, -1.4), shift(low, 0.85, 0), low),
        curve(shift(low, -0.9, 0), shift(actualFront, 0.3, -0.6), actualFront),
      ];
  d.piece(
    'forepart',
    fh,
    bow(fh, frontHem, 0, -0.12),
    end,
    bow(end, frontBreak, 0.1, 0),
    ...outer,
    throat,
    ...(gorgeCut ? [gorgeCut] : []),
    ...neckRun,
    ...arm,
    ...step,
    bow(step[0] ?? actualFront, fw, 0.1, 0),
    ...(fs ? [fs] : []),
  );
  d.edges('forepart', `hem:2 front* neck ${rag ? '' : 'shoulder '}scye:${1 + arm.length} ${step.length ? 'step ' : ''}side:${fs ? 3 : 2}`);
  if (!rag) {
    d.mark(rollMark, frontBreak);
  }
  const buttonX = stout ? front + 1.25 : sac ? front : front - 3.5;
  // Page 85 shows five holes, the first just below 32 and the
  // second beside 33. Estimate the spacing from the waist level.
  const raglanSpacing = (topEdge.y - 1.25 - waist) / 2.125;
  for (let i = 0; i < (id === 37 ? 5 : 3); i++) {
    if (db) {
      // The high pair spreads beyond the two parallel fastening rows.
      const b = at(front - (i === 0 ? 4.5 : 3.25), waist + (1 - i) * 5.75);
      d.buttons.push(b);
      if (i > 0) d.mark(at(2 * front - b.x - OVERCOAT_BUTTON_DIAMETER - 0.125, b.y), at(2 * front - b.x, b.y));
      continue;
    }
    const b = at(buttonX, id === 37 ? topEdge.y - 1.25 - i * raglanSpacing
      : frontBreak.y + (guards || jacket ? 1 - i : -i) * 5);
    d.buttons.push(b);
    d.mark(at(edgeX - 1.75, b.y), at(edgeX - 0.5, b.y));
  }
  if (db || guards || jacket) {
    const a = db ? at(fx + 1.625, chest + 1) : shift(pitch, 1.25, 0.25),
      b = shift(a, db ? 4.125 : 4, -0.75);
    const height = guards ? 1 : 0.875;
    const welt = [a, b, shift(b, 0, -height), shift(a, 0, -height)];
    d.mark(...welt, a);
    if (guards) breast = welt;
  }
  if (!(db || stout)) {
    const corner = at(fx + (split ? 1 : deep ? 0.75 : -0.5), chest - (guards ? 11.5 : split ? 9.5 : 11));
    if (split) {
      p(39, at(fx + 1, chest), '39 from 10 equals 1in.', 'Forward from the front scye.');
      p(40, corner, 'Go down 9½ins. to 40 for the welt pocket mark.', 'Vertical to top of pocket.');
    }
    if (split) {
      // The long sloping side, not the short top, is the opening.
      pocketOutline([corner, shift(corner, -1, -7), shift(corner, 0.5, -7.25), shift(corner, 1.5, -0.25)]);
    } else if (deep)
      d.mark(corner, shift(corner, 1.5, -0.25), shift(corner, 0.5, -7.25), shift(corner, -1, -7), corner);
    else {
      const a = shift(corner, -3, 0),
        b = shift(corner, 4, 0);
      if (ulster || rag) {
        // Inset flap and rounded bottom corners on pp. 85 and 95.
        const outline = [a, b];
        for (const side of [1, -1]) {
          const centre = shift(side === 1 ? b : a, -side * 0.75, -7.25);
          for (let i = 0; i <= 6; i++) {
            const angle = (side === 1 ? i : 12 - i) * Math.PI / 12;
            outline.push(shift(centre, 0.75 * Math.cos(angle), -0.75 * Math.sin(angle)));
          }
        }
        pocketOutline(outline);
        patchFlap = [shift(a, 0.5, -0.5), shift(b, -0.5, -0.5), shift(b, -0.5, -2.5), shift(a, 0.5, -2.5)];
        d.mark(...patchFlap, patchFlap[0]!);
      } else if (guards) pocketOutline([a, b, shift(b, 0, -2.5), shift(a, 0, -2.5)]);
      else d.mark(a, b, shift(b, 0, -1.5), shift(a, 0, -1.5), a);
    }
  }
  return {
    d,
    waist,
    chest,
    centreFront: frontHem.x,
    hipPocket, patchFlap, breast, belt, buckle, waistDarts, hemWedge,
    cb,
    bh,
    vent,
    frontBreak,
    lapel: rag ? undefined : lapel,
    neck,
    scyeBack,
    shoulder,
    tip,
    pitch,
    baseY,
    frontHorn,
    backHorn,
    low,
    actualFront,
    actualBack,
    sideStep: step.length,
  };
}
