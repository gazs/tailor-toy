import { edgeLength, lengthTo } from '../../../geom/arclen';
import { dist, lerp } from '../../../geom/vec';
import type { Point } from '../../../geom/types';
import { circleChord, onHorizontal, along } from '../../bookGeometry';
import { measureSetIn } from './setIn';
import { body, example } from './body';
import { at, shift, curve, bow, Drawing } from './drawing';

export type Sleeve = 34 | 36 | 38 | 39 | 41;
export interface SleeveMeasures {
  chest: number;
  forearm: number;
  scye: number;
  cuff: number;
}

const mid = (a: Point, b: Point) => lerp(a, b, 0.5);
const back = (a: Point, y: number, r: number) => at(2 * a.x - onHorizontal(a, y, r).x, y);
// Intersection on the neck side of the baseline. Opposite horns turn in
// opposite directions. Reject a tape that cannot reach the other sweep.
function sweep(a: Point, ra: number, b: Point, rb: number, sign: number) {
  const ab = dist(a, b);
  const { projection: t, heightSq } = circleChord(ab, ra, rb);
  if (Math.abs(t) > ra) throw new Error('Raglan sweeps: shoulder widths cannot meet');
  const pivot = along(a, b, t);
  const h = (sign * Math.sqrt(heightSq)) / ab;
  return shift(pivot, (a.y - b.y) * h, (b.x - a.x) * h);
}

export function sleeve(id: Sleeve, m: SleeveMeasures, measured?: ReturnType<typeof measureSetIn>) {
  if (measured && id !== 34) throw Error('Measured set-in scye requires Diagram 34');
  const d = new Drawing(),
    p = d.point;
  const basis = id === 34,
    split = id === 36,
    three = id === 38,
    two = id === 39,
    pivot = id === 41;
  const coat = basis ? 33 : split ? 35 : pivot ? 40 : 37;
  const block = body(coat, {
    ...example(coat),
    chest: m.chest,
  });
  const { scyeBack, shoulder, tip, pitch, baseY, frontHorn, backHorn, low, actualBack, actualFront } = block;
  if (basis && !measured) {
    // The standalone worked example takes its pitches from Diagram 33
    // and keeps the entered scye circumference for the crown height.
    const f = block.d.outline('forepart'), b = block.d.outline('back');
    const start = f.segments.findIndex(seg => seg.to === tip) + 1;
    measured = measureSetIn(
      { start: tip, segments: f.segments.slice(start, start + 3) },
      { start: b.segments[1]!.to, segments: b.segments.slice(2, 4) },
    );
  }
  const s = m.chest / 3 + 6;
  d.part = 'sleeve';
  const frontRise = pitch.y - baseY;
  const offset = measured ? measured.front.x - measured.frontPitch.x : 0.625;
  p(
    'O',
    at(0, 0),
    basis
      ? 'O is squared from 1 and across from the back pitch at 23.'
      : split
        ? '1 from O equals 17 to 28 less 26 to 27.'
        : pivot
          ? '1 from O equals 18 to 27 less 25 to 26.'
          : '1 from O equals from 18 to 27 on the scye less 25 to 20.',
    'At back pitch height.',
  );
  const one = p(
    1,
    at(0, measured ? measured.front.y - measured.backPitch.y : pitch.y - scyeBack.y),
    basis
      ? 'mark from 30 to 1, two seams or ½in.'
      : split
        ? '1 from O equals 17 to 28 less 26 to 27.'
        : pivot
          ? '1 from O equals 18 to 27 less 25 to 26.'
          : '1 from O equals from 18 to 27 on the scye less 25 to 20.',
    'Depth difference of the two pitches.',
  );
  const twoPoint = p(
    2,
    measured ? at(0, measured.frontPitch.y - measured.backPitch.y) : shift(one, 0, -frontRise + (two || pivot ? 0 : 0.25)),
    basis
      ? '2 is squared from the pitch P.'
      : split
        ? '2 from 1 equals 26 to 27 less ¼in.'
        : pivot
          ? '2 from 1 equals 25 to 26.'
          : two
            ? '2 from 1 equals 25 to 20.'
            : '2 from 1 equals 25 to 20 less ¼in.',
    'Base line through the forearm.',
  );
  // Use Diagram B numbering throughout. Its 5–8 correspond to A's 7–10.
  const frontId = two || pivot ? 3 : 5;
  const line = p(
    frontId,
    back(one, 0, measured ? dist(measured.frontShoulder, measured.front) : dist(tip, pitch)),
    basis
      ? '7 from 1 direct equals from 30 to 29 direct.'
      : split
        ? '5 from 1 direct equals from 26 to 23 on the scye.'
        : three
          ? '5 from 1 diagonally equals from 25 to 24 on the front scye.'
          : two
            ? '3 from 1 diagonally equals from 24 to 25 on the front scye.'
            : '3 from 1 equals from 25 to 24 on the scye.',
    'Front scye chord swung back to the horizontal.',
  );
  const rear = p(
    frontId + 1,
    shift(line, -(measured ? dist(measured.backShoulder, measured.backPitch) : dist(shoulder, scyeBack)) - (three ? 0 : 0.25), 0),
    basis
      ? '8 from 7 equals 23 to 27 plus a seam ¼in.'
      : split
        ? '6 from 5 equals 21 to 17 plus ¼in.'
        : three
          ? '6 from 5 equals from 22 to 18 on the scye.'
          : two
            ? '4 from 3 equals 18 to 22 plus ¼in.'
            : '4 from 3 equals 22 to 18 plus ¼in.',
    'Back width to hindarm.',
  );
  const summitBase = three || two ? shift(line, 0.75, 0) : pivot ? shift(line, 0.75, 0) : line;
  if (pivot || two || three) {
    p(
      three ? 7 : 5,
      summitBase,
      three ? '7 from 5 equals ¾in.' : two ? '5 from 3 equals ¾in.' : '5 from 4 equals ¾in.',
      pivot
        ? 'Use 3 as drawn, since 4 would leave a very narrow rear horn.'
        : 'Extend towards O from the front scye chord.',
    );
  }
  const top = p(
    basis || split ? 7 : three ? 8 : 6,
    shift(summitBase, 0, m.scye / 12),
    basis
      ? '9 from 7 equals one-twelfth of the scye circumference.'
      : split
        ? '7 from 5 equals one-twelfth of scye circumference.'
        : three
          ? '8 from 7 equals one-twelfth of scye circumference.'
          : '6 from 5 equals one-twelfth of the scye circumference.',
    'Crown height from measured scye.',
  );
  d.guides.push(['O', '2'], ['O', String(frontId + 1)]);
  // Measure the two shoulder wings off the companion draft.
  function horns() {
    const frontBase = p(
      two ? 'upper 14' : three ? 'C' : 'P',
      shift(one, -0.5, 0),
      two
        ? 'Upper 14 is ½in. inside point 1.'
        : three
          ? 'mark two seams inside 1 to C'
          : 'P is ½in. inside of point 1.',
      'Two seams inside front pitch.',
    );
    const r = two ? shift(rear, -0.5, 0) : rear;
    const front = p(
      two ? 18 : three ? '27' : 20,
      sweep(frontBase, dist(pitch, frontHorn), top, dist(tip, frontHorn) - 0.5, -1),
      two
        ? 'Where the sweeps intersect locate 18.'
        : three
          ? 'Where the sweeps intersect locate point 22.'
          : 'Where the two points intersect locate point 20.',
      three ? '27 as drawn, the printed 22 duplicates the cuff.' : 'Intersection of front scye and shoulder sweeps.',
    );
    const hind = p(
      two ? 21 : three ? 30 : 23,
      sweep(r, dist(scyeBack, backHorn), top, dist(backHorn, shoulder) - 0.5, 1),
      two
        ? 'Where the two sweeps intersect locate 21.'
        : three
          ? 'Measure the back shoulder width from 7 to 22 less two seams and sweep from 8 to F, locating point 30.'
          : 'Where the two sweeps intersect locate point 23.',
      'Intersection of back scye and shoulder sweeps.',
    );
    const w = two
      ? '19 and 20 are each ½in. from 18.'
      : three
        ? '28 and 29 are each ½in.'
        : '21 and 22 are each ½in. from 20.';
    const f1 = p(
      two ? 19 : three ? 29 : 21,
      shift(front, -Math.sqrt(3) / 4, 0.25),
      w,
      'Inside edge of front sleeve horn.',
    );
    const f2 = p(
      two ? 20 : three ? 28 : 22,
      shift(front, Math.sqrt(3) / 4, -0.25),
      w,
      'Outside edge of front sleeve horn.',
    );
    const rearWidth = two
      ? '22 and 23 are each ½in. from 21.'
      : three
        ? '30, 31 and 32 are each ½in. apart.'
        : '24 and 25 from 23 are each ½in.';
    const b1 = p(two ? 22 : three ? 31 : 24, shift(hind, -0.5, 0), rearWidth, 'Outside back sleeve horn.');
    const b2 = p(two ? 23 : three ? 32 : 25, shift(hind, 0.5, 0), rearWidth, 'Inside back sleeve horn.');
    return { front, hind, f1, f2, b1, b2, r };
  }
  if (two || pivot) {
    const { front, hind, f1, f2, b1, b2, r } = horns();
    const rearBase = p(
      pivot ? 7 : 9,
      shift(rear, -0.5, 0),
      pivot ? '7 from 4 equals ½in.' : '9 from 4 equals ½in.',
      'Offset behind hindarm seam.',
    );
    const base = p(
      pivot ? 8 : 10,
      at(rearBase.x, twoPoint.y),
      pivot ? 'Square from 7 to 8.' : 'Square from 9 to 10.',
      'Square to sleeve base.',
    );
    const axis = p(
      pivot ? 9 : 11,
      mid(base, twoPoint),
      pivot ? '9 is half 2 to 8.' : '11 is midway 2 to 10.',
      'Axis of shoulder seam.',
    );
    const cuff = p(
      pivot ? 10 : 12,
      shift(axis, 0, -m.forearm),
      pivot ? '10 from 9 equals underarm length of sleeve.' : '12 from 11 equals the underarm seam length.',
      'Measure underarm down the centre line.',
    );

    if (two) {
      const outside = p(
        7,
        onHorizontal(one, axis.y, 3 + 1),
        'Measure from 25 round to X and apply from 1 to 7 in a straight line.',
        '3 inches past P, guessed one inch between 25 and P.',
      );
      const inside = p(
        8,
        back(rear, axis.y, dist(scyeBack, low) + 1),
        '8 from 4 equals from 18 to X plus 1in. for seams and ease.',
        'X approximated at bottom of underarm.',
      );
      const l = p('L', at(0, cuff.y), '16 from 15 equals O to L.', 'Project forearm line to cuff.');
      const k = p(
        'K',
        at(base.x, cuff.y),
        'O from K equals half the cuff width plus 1in. for four seams.',
        'Project hindarm to cuff.',
      );
      const extra = l.x - k.x - (m.cuff / 2 + 1);
      const f = p(
        13,
        shift(l, 3.5, 0.5),
        '13 from M equals 3½ins., making up the full cuff width of 14ins. plus seams.',
        'Extend cuff beyond forearm.',
      );
      const b = p(14, shift(k, -4, 0), '14 from K equals 4ins.', 'Extend cuff behind hindarm.');
      const joinF = shift(cuff, extra / 2, 0.2),
        joinB = shift(cuff, -extra / 2, 0);
      const a = shift(axis, -0.25, 0),
        z = shift(axis, 0.25, 0);
      d.piece(
        'front sleeve',
        one,
        bow(one, f2, -0.75, 0),
        f1,
        bow(f1, summitBase, -0.5, 0),
        bow(summitBase, a, -0.1, 0),
        joinF,
        bow(joinF, f, 0, 0.25),
        outside,
        bow(outside, one, 0, -0.3),
      );
      d.piece(
        'back sleeve',
        r,
        bow(r, b1, 0.5, 0),
        b2,
        bow(b2, summitBase, -0.25, 0),
        z,
        joinB,
        bow(joinB, b, 0, -0.35),
        inside,
        bow(inside, r, 0.35, -0.35),
      );
      d.edges('front sleeve', 'scye neck shoulder hindarm:2 wrist forearm scye');
      d.edges('back sleeve', 'scye neck shoulder hindarm:2 wrist forearm scye');
    } else {
      const centre = p(26, mid(front, hind), '26 is midway', 'Midpoint of whole shoulder.');
      const a = p(
        27,
        along(centre, hind, 0.75),
        'then mark ¾in. each side from 26 to 27 and 28',
        'Back shoulder seam at neck.',
      );
      const b = p(
        28,
        along(centre, front, 0.75),
        'then mark ¾in. each side from 26 to 27 and 28',
        'Front shoulder seam at neck.',
      );
      d.mark(a, summitBase, b);
      // 28 in the pivot instructions refers to Diagram 40's original
      // breast-line station, not the 28 on this sleeve. X/Y sit where
      // the normal side seams meet the raised underscye.
      const station = shift(mid(actualFront, actualBack), 0, 4);
      const x = at(station.x - 0.25, baseY),
        y = at(station.x + 0.25, baseY);
      const from = p(
        14,
        onHorizontal(one, axis.y, dist(pitch, x) + 0.25),
        'Measure round the underscye from 25 to X and apply from 1 to 14.',
        'Normal side seam at X, estimated quarter inch added for the curve.',
      );
      const to = p(
        15,
        back(rear, axis.y, dist(scyeBack, y) + 0.75 + 0.25),
        'Measure round the back scye from 18 to Y and apply from 4 to 15 plus ¾in.',
        'Normal side seam at Y, estimated quarter inch added for the curve.',
      );
      const f = p(
        29,
        shift(sweep(one, dist(pitch, actualFront), from, dist(station, actualFront), 1), 0.5, 0),
        'Measure from 25 to 34 on the front underscye and sweep from 1 to 29.',
        'Outer pivot, half-inch seam.',
      );
      const backPivot = p(
        30,
        shift(sweep(rear, dist(scyeBack, actualBack), to, dist(station, actualBack), -1), -0.5, 0),
        'Measure from 28 to 35 and sweep from 15 to 30.',
        'Rear pivot completed by back underscye, guessed.',
      );
      const cw = m.cuff / 4 + 0.25;
      const cwRule = '11 and 12 from 10 equals the cuff width plus ¼in.';
      const fore = p(11, shift(cuff, cw, 0), cwRule, 'Quarter cuff plus seam towards forearm.');
      const hindCuff = p(12, shift(cuff, -cw, 0), cwRule, 'Quarter cuff plus seam towards hindarm.');
      const offset = p(13, shift(cuff, 0.75, 0), '13 is ¾in. from 10.', 'Advance towards 11 on the cuff line.');
      const fEnd = p(16, shift(fore, dist(fore, offset), 0), '16 from 11 equals 11 to 13.', 'Reflect 13 about 11 on the cuff line.');
      const bEnd = p(17, shift(hindCuff, -dist(hindCuff, offset), 0), '17 from 12 equals 12 to 13.', 'Reflect 13 about 12 on the cuff line.');
      const shaping = '18 from 12 and 19 from 11 are each ½in.';
      const dip = p(18, shift(hindCuff, 0, -0.5), shaping, 'Drop below 12 on the hindarm side.');
      const rise = p(19, shift(fore, 0, 0.5), shaping, 'Raise above 11 on the forearm side.');
      const notch = summitBase;
      d.piece(
        'pivot sleeve',
        one,
        bow(one, f2, -0.75, 0),
        f1,
        bow(f1, notch, -0.4, 0),
        bow(notch, b2, -0.45, 0),
        b1,
        bow(b1, rear, 0.25, 0),
        bow(rear, backPivot, 0, -0.5),
        bow(backPivot, bEnd, 1, 0),
        dip, cuff, offset, rise, fEnd,
        bow(fEnd, f, -0.8, 0),
        bow(f, one, 0, -0.5),
      );
      d.edges('pivot sleeve', 'scye neck shoulder:2 neck scye:2 forearm wrist:5 forearm scye');
    }
    return d;
  }
  const fp = p(
    3,
    shift(twoPoint, basis ? offset + 0.25 : 0.875, 0),
    basis
      ? '3 from 2 equals the same distance P is from the front of scye line 32 to 30.'
      : split
        ? '3 from 2 equals the distance P is from line 27 to 26 plus ¼in. equals ⅞in.'
        : '3 from 2 equals ⅞in.',
    basis ? 'Diagram B uses the cut edge. Add the ¼ inch seam of Diagram A beyond the pitch offset.' : 'Offset outside forearm line.',
  );
  const underside = p(
    4,
    shift(twoPoint, basis ? -offset - 0.25 : -0.875, basis ? -0.25 : 0),
    basis ? '19 from 4 equals the distance round the underscye between the pitches.' : '4 from 2 equals 2 to 3.',
    basis ? 'Balance the opposite cut edge about 2 as in Diagram A.' : 'Reverse forearm offset.',
  );
  const lower = p(
    basis ? 'A' : 9,
    shift(fp, 0, -m.forearm - (three ? 0 : 1.5)),
    basis
      ? 'A from 3 equals the forearm length plus 1½ins.'
      : three
        ? '9 from 3 equals forearm length.'
        : '9 from 3 equals forearm length plus 1½ins.',
    split ? 'Keep 9 plumb below 3 provisionally. The plate suggests a slight setback without giving its amount.' : 'Forearm length to cuff station.',
  );
  const base = split ? p(10, shift(lower, 1, 0), '10 from 9 equals 1in.', 'Advance towards the forearm as on p. 83.') : lower;
  const lineEnd = p(
    basis ? 10 : three ? 10 : 11,
    shift(base, basis ? 1 : 0, three ? -1.5 : 1.5),
    three ? '10 from 9 equals 1½ins.' : basis ? '10 from 9 equals 1½ins.' : '11 from 10 equals 1½ins.',
    'Square up for the cuff slope.',
  );
  const half = p(
    split ? 12 : 11,
    mid(fp, lineEnd),
    split ? '12 is half 3 to 11.' : '11 is half 3 to 10.',
    'Halve forearm run to locate elbow.',
  );
  const ef = p(
    split ? 13 : 12,
    shift(half, -1, 0),
    split ? '13 from 12 equals 1in.' : '12 from 11 equals 1in.',
    'Set back upper sleeve at elbow.',
  );
  const eu = p(
    split ? 14 : 13,
    shift(ef, -1.5, 0),
    split ? '14 from 13 equals 1½ins.' : '13 from 12 equals 1½ins.',
    'Set back under sleeve at elbow.',
  );
  const cf = three ? lower : lineEnd,
    underCuff = shift(cf, -1.5, 0);
  const elbowWidth = s / 3 + 2.5;
  const elbow = p(
    split ? 19 : 18,
    shift(mid(ef, eu), -elbowWidth, 0),
    split
      ? '19 from 15 equals one-third scale plus 2½ins.'
      : three
        ? '18 from 14 equals the elbow width, one-third scale plus 2½ins.'
        : '18 from 14 equals half elbow width plus ½in.',
    'Hindarm elbow. Diagram 34 uses the split-sleeve proportion where no width is given.',
  );
  const wrist = p(
    split ? 18 : 17,
    back(basis ? cf : mid(cf, underCuff), lower.y - (three ? 1.5 : 0), m.cuff / 2 + 0.5),
    split
      ? '18 from 17 equals the cuff width, one-third scale plus 1½ins.'
      : three
        ? '17 from 16 equals cuff width one-third scale plus 1½ins.'
        : '17 from 10 equals half cuff width plus ½in.',
    'Half cuff plus seam allowance.',
  );
  const cu = basis ? along(cf, wrist, 1.5) : underCuff;
  const outer = basis ? rear : split
    ? p(
        20,
        shift(rear, -1.25, -1.5),
        'Mark a line 1½ins. below 6 and mark back 1¼ins. to 20.',
        'Top of hindarm below rear pitch.',
      )
    : shift(rear, three ? -1.25 : -1.5, -1.5);
  if (basis) {
    p(9, shift(lower, 1, 0), '9 from A equals 1in.', 'Extend forward of A, then square up to 10.');
    p(14, mid(ef, eu), '14 is midway.', 'Mid-elbow between the two seams.');
    p(15, cu, '15 from 10 equals 1½ins.', 'Step back from cuff to undersleeve.');
    p(16, mid(cf, cu), '16 is midway.', 'Centre between the cuff seams.');
  } else {
    p(
      three ? 14 : 15,
      mid(ef, eu),
      three ? '14 is midway.' : '15 is midway.',
      'Centre between the two elbow positions.',
    );
    p(three ? 15 : 16, cu, three ? '15 from 9 equals 1½ins.' : '16 from 11 equals 1½ins.', 'Undersleeve at the cuff.');
    p(
      three ? 16 : 17,
      mid(cf, cu),
      three ? '16 is midway.' : '17 is midway.',
      'Centre between the two cuff positions.',
    );
  }
  // Diagram 36 takes the lower walk from P to R on Diagram 35.
  // Project the printed pitch guides onto their respective curved edges.
  function splitUnder() {
    const fore = block.d.outline('forepart'), back = block.d.outline('back');
    const lower = (path: typeof fore, from: Point, to: Point, mark: string) => {
      const index = (q: Point) => path.segments.findIndex(seg => seg.to === q) + 1;
      const run = { start: from, segments: path.segments.slice(index(from), index(to)) };
      return edgeLength(run) - lengthTo(run, block.d.points.find(q => q.id === mark)!.at);
    };
    return lower(fore, pitch, actualFront, 'P') + lower(back, scyeBack, actualBack, 'R');
  }
  const inner = p(
    three ? 26 : split ? 21 : 19,
    back(underside, outer.y, measured?.under ?? (split ? splitUnder() : dist(pitch, low) + dist(low, shift(scyeBack, 0, -1.5)))),
    three
      ? 'Measure round the underscye from P to 9 and J and apply from 4 to 26.'
      : split
        ? 'Measure round the underscye from P to 9 and R and apply diagonally from 4 to 21.'
        : '19 from 4 equals the distance round the underscye between the pitches.',
    measured || split ? 'Walk between the pitch marks.' : 'Guessed chords via base of scye.',
  );
  if (basis) {
    // Diagram 34B. Both hindarms meet at 18 and follow one line to
    // 17. The split sleeve's separate elbow and cuff offsets do not apply.
    const frontGuide = p(8, at(-m.scye / 12, 0), '10 from O equals one-twelfth of the scye circumference.',
      'Diagram A point 10 is the front crown guide numbered 8 in B.');
    d.guides.push(['1', '5'], ['5', '7'], ['3', 'A'], ['3', '10'], ['A', '9'], ['A', '17'], ['9', '10'], ['11', '18'], ['4', '19']);
    const hind = bow(wrist, elbow, -0.09, 0);
    const rearWidth = top.x - rear.x, frontWidth = frontGuide.x - top.x;
    // Freehand curves read from B. Horizontal tangent at 7, a common
    // tangent at 8 and a short turn through 1 into the forearm seam.
    const tangent = (length: number) => along(frontGuide, shift(frontGuide, 1, -1.16), length);
    // Diagram A ends the crown at 3, then angles out to the cut
    // forearm edge at 4 (the corner labelled 3 in the full sleeve B).
    const pitchEdge = shift(fp, -0.25, 0.1875);
    d.piece('topsleeve', fp,
      curve(shift(fp, -0.18, -m.forearm * 0.16), shift(ef, 0, m.forearm * 0.16), ef),
      curve(shift(ef, 0, -m.forearm * 0.17), shift(cf, -0.72, m.forearm * 0.16), cf),
      wrist, hind, bow(elbow, rear, -0.52, 0),
      curve(shift(rear, rearWidth * 0.26, top.y * 0.68), shift(top, -rearWidth * 0.4, 0), top),
      curve(shift(top, frontWidth * 0.48, 0), tangent(-top.y * 0.8), frontGuide),
      curve(tangent(-one.y * 0.4), shift(one, one.y * 0.11, -one.y * 0.25), one),
      curve(shift(one, 0.055, -0.125), shift(pitchEdge, -0.1, 0.075), pitchEdge), fp);
    // The hollow dips below 4 before turning up at the forearm.
    // The cut corner projects just above and in front of 19 in B.
    // Diagram A 11 (B 19) and B 4. Both short diagonal cuts are
    // part of the outline, across the ends of the seam allowances.
    const rearClip = shift(inner, 0.25, 0.25);
    const frontClip = shift(underside, -0.25, 0.25);
    // Pitch marks at the ends of both caps, then the matching elbows.
    // The hindarm tick at 18 is common to both outlines.
    for (const [q, dx, dy] of [
      [fp, -0.75, -1], [underside, -1, -1], [rear, 0.5, -1], [inner, 0.33, -1],
      [ef, -1, 0], [eu, -1, 0], [elbow, 1, 0],
    ] as const) d.mark(q, along(q, shift(q, dx, dy), 0.1875));
    const span = frontClip.x - rearClip.x, drop = rearClip.y - frontClip.y;
    d.piece('undersleeve', underside,
      curve(shift(underside, -0.32, -m.forearm * 0.16), shift(eu, 0, m.forearm * 0.16), eu),
      curve(shift(eu, 0, -m.forearm * 0.17), shift(cu, -0.9, m.forearm * 0.16), cu),
      wrist, hind, bow(elbow, inner, -0.31, 0), rearClip,
      curve(shift(rearClip, span * 0.38, -drop * 0.48), shift(frontClip, -span * 0.33, -0.84), frontClip), underside);
    // Diagram 34B measures to the finished wrist.
    for (const half of ['topsleeve', 'undersleeve']) d.edges(half, 'forearm:2 wrist hindarm:2 scye*');
    return d;
  }
  const wf = shift(wrist, -0.5, 0),
    wu = shift(wrist, 0.5, 0),
    eb = shift(elbow, -0.5, 0),
    ei = shift(elbow, 0.5, 0);
  {
    const elbowQuote = split ? '22 and 23 are each ½in. from 19.' : '19 and 20 are each ½in. from 18.';
    const cuffQuote = split ? '24 and 25 are each ½in. from 18.' : '21 and 22 are each ½in. from 17.';
    p(split ? 22 : 20, ei, elbowQuote, 'Inside the hindarm elbow.');
    p(split ? 23 : 19, eb, elbowQuote, 'Outside the hindarm elbow.');
    p(split ? 24 : 21, wf, cuffQuote, 'Outside the hindarm cuff.');
    p(split ? 25 : 22, wu, cuffQuote, 'Inside the hindarm cuff.');
  }
  const forearm = [bow(fp, ef, -0.2, 0), bow(ef, cf, -0.12, 0)],
    hindarm = [bow(wf, eb, -0.4, 0), bow(eb, outer, -0.35, 0)];
  d.piece(
    'undersleeve',
    underside,
    bow(underside, eu, -0.15, 0),
    bow(eu, cu, -0.15, 0),
    wu,
    bow(wu, ei, -0.4, 0),
    bow(ei, inner, -0.35, 0),
    curve(shift(inner, 2, -3), shift(underside, -4, -1.25), underside),
  );
  d.edges('undersleeve', 'forearm:2 wrist hindarm:2 scye');
  {
    const a = p(
      'A',
      mid(mid(ef, eu), elbow),
      three ? 'A is half 14 to 18.' : 'A is midway 15 to 19.',
      'Split upper sleeve through elbow.',
    );
    const b = p(
      'B',
      mid(mid(cf, cu), wrist),
      three ? 'B is half 16 to 17.' : 'B is midway 17 to 18.',
      'Split upper sleeve through cuff.',
    );
    // The 1½″ on p. 82 locates 26 above 1 when laying on the
    // forepart. The sleeve crown itself is already raised at 7.
    const t = three ? summitBase : top;
    const left = shift(t, -0.25, 0),
      right = shift(t, 0.25, 0);
    const frontCut = [
      shift(b, -0.5, 0),
      bow(shift(b, -0.5, 0), shift(a, -0.5, 0), -0.25, 0),
      bow(shift(a, -0.5, 0), left, -0.2, 0),
    ];
    const backCut = [bow(right, shift(a, 0.5, 0), -0.2, 0), bow(shift(a, 0.5, 0), shift(b, 0.5, 0), -0.25, 0)];
    if (three) {
      const { f1, f2, b1, b2 } = horns();
      d.piece('front topsleeve', fp, ...forearm, ...frontCut, bow(left, f1, -0.25, 0), f2, bow(f2, one, -0.75, 0), fp);
      d.piece(
        'back topsleeve',
        right,
        ...backCut,
        wf,
        ...hindarm,
        rear,
        bow(rear, b1, 0.5, 0),
        b2,
        bow(b2, right, -0.3, 0),
      );
      d.edges('front topsleeve', 'forearm:2 wrist hindarm:2 shoulder neck scye:2');
      d.edges('back topsleeve', 'hindarm:2 wrist hindarm:2 scye:2 neck shoulder');
    } else {
      const guide = p(8, at(-m.scye / 12, 0), '8 from O equals one-twelfth of scye circumference.',
        'Front crown guide on the horizontal through 5 and 6.');
      d.piece('front topsleeve', fp, ...forearm, ...frontCut,
        curve(shift(left, (guide.x - left.x) * 0.6, 0), shift(guide, -0.65, 0.85), guide),
        curve(shift(guide, 0.65, -0.85), shift(one, -0.25, 0.75), one), fp);
      d.piece(
        'back topsleeve',
        right,
        ...backCut,
        wf,
        ...hindarm,
        curve(shift(outer, 1, 3), shift(right, -2, 0), right),
      );
      d.edges('front topsleeve', 'forearm:2 wrist hindarm:2 scye*');
      d.edges('back topsleeve', 'hindarm:2 wrist hindarm:2 scye');
    }
  }
  return d;
}
