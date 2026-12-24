import { fairThrough } from '../seams';
import { forkControl } from './sportsSeams';
import { along, tapeMeetsArc, rayMeetsLine, normalTo, onHorizontal, onLineAtY } from '../bookGeometry';
import { add, scale, lerp, dist, sub } from '../../geom/vec';
import { runLength, runPointAtLength } from '../../geom/arclen';
import type { Point } from '../../geom/types';
import type { DraftModule } from '../registry';
import { offset } from './plusFours';
import { book, curve, dart, fields, guides, line, piece, pointTable, positive, seam, xy } from './sports';
import { buildAnnotations } from '../annotations';

const common = { waist: 32, seat: 38, toKnee: 13.5, roundKnee: 13.5, small: 12.5, calf: 14 };
const breeches = { ...common, rise: 12.5, toSmall: 16, toCalf: 19.5 };
const jodhpurs = { ...common, roundKnee: 14, leg: 30, sideseam: 42 };
type M = typeof breeches | typeof jodhpurs;
// Diagram 5. The plate suggests a long, nearly vertical fall from 5
// and a short vertical turn into 19. The halfway station and handle
// proportions are estimates. Only the three-inch round is printed.
function breechesSide(side: Point, bag: Point, origin: Point) {
  const n = normalTo(side, bag, side, origin, true);
  const chord = sub(bag, side);
  const round = 3;
  const fullest = add(lerp(side, bag, 0.5), scale(n, round));
  const turn = 1.75;
  // Keep the upper control inside the round even on a broader seat.
  const fall = Math.min(5.5, (round * 0.9) / -n.y);
  const outgoing = scale(chord, 0.19);
  // At the crest each cubic's curvature is proportional to the normal
  // distance of its far control divided by its near handle length squared.
  const incoming = scale(outgoing, Math.sqrt((round + fall * n.y) / (round - turn * n.y)));
  return [
    curve(offset(side, 0, -fall), sub(fullest, incoming), fullest),
    curve(add(fullest, outgoing), offset(bag, 0, turn), bag),
  ];
}

// Diagram 6. Both controls stand 4in off 5–26, so the maximum round
// is ¾ × 4 = 3in. Start vertically at 5. The second station is estimated
// from the late sweep towards 26 and the worked example's outside balance.
function jodhpursSide(side: Point, bag: Point, origin: Point) {
  const round = scale(normalTo(side, bag, side, origin, true), 4);
  // On narrow seats limit the drop so the first control stays before the second.
  const station = Math.min(0.7, round.x / (side.x - bag.x));
  return [curve(add(lerp(side, bag, station), round), add(lerp(side, bag, 0.72), round), bag)];
}

// The two ¾in marks on Diagram 6 lie on opposite sides of 46–43.
// Estimate their stations from the engraving. Return to vertical at 39.
function jodhpursBackSide(outside: Point, knee: Point, upper: Point) {
  const down = xy(0, -1);
  return fairThrough(
    [outside, offset(lerp(outside, upper, 0.34), 0.75), offset(lerp(outside, upper, 0.8), -0.75), knee],
    { start: down, end: down },
  );
}

// The engraving changes direction at B. Estimate B an eighth inside 36,
// then find its height by walking the length of 5–A down from 31.
// The handle proportions follow the long vertical start and the steady
// inward turn on the plate. The short return straightens again at 36.
function breechesBackSide(outside: Point, knee: Point, target: number) {
  const inset = 0.125;
  const span = outside.x - knee.x + inset;
  const at = (drop: number) => {
    const balance = xy(knee.x - inset, outside.y - drop);
    return curve(offset(outside, 0, -drop * 0.36), offset(balance, span * 0.65, drop / 3), balance);
  };
  // All vertical distances scale with drop, so arc length increases monotonically.
  let lo = 0,
    hi = outside.y - knee.y;
  if (target <= Math.abs(span) || target >= runLength(outside, [at(hi)]))
    throw Error('The balance mark B must lie between 31 and knee level.');
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2;
    if (runLength(outside, [at(mid)]) < target) lo = mid;
    else hi = mid;
  }
  const run = at((lo + hi) / 2);
  const third = (run.to.y - knee.y) / 3;
  return [run, curve(offset(knee, 0, 2 * third), offset(knee, 0, third), knee)];
}

function riding(m: M) {
  const j = 'leg' in m;
  const { mark, table } = pointTable();
  const f = (id: number | string, pt: Point, text: string, r: string) => mark(id, pt, text, r, 'topside');
  const b = (id: number | string, pt: Point, text: string, r: string) => mark(id, pt, text, r, 'underside');
  const s = m.seat / 2,
    rise = j ? m.sideseam - m.leg : m.rise;
  const o = f('O', xy(0), 'Scale equals half seat 19.', 'Origin on fork line.');
  f(1, xy(0, rise), j ? '1 from O equals the bodyrise, 12ins.' : '1 from O equals the body rise 12½ins.', 'Up.');
  f(2, xy(0, rise - 2), '2 from 1 equals 2ins.', 'Down.');
  const front = f(3, xy(0, rise - 0.5), '3 from 1 equals ½in.', 'Down.');
  f(4, xy(s / 2), j ? '4 from O equals half-scale.' : '4 from O equals half scale.', 'Right.');
  const side = f(5, xy(s / 2 + 1.5), '5 from 4 equals 1½ins.', 'Right.');
  const waist = f(
    6,
    xy(m.waist / 4 + 0.5, rise - 2),
    j ? '6 from 2 equals one-fourth waist plus ½in.' : '6 from 2 equals one-fourth of waist plus ½in.',
    'Right on waist.',
  );
  const top = f(7, offset(waist, 0.25, 2), 'Spring out ¼in. to 7.', 'Up to level of 1.');
  const axis = f(8, xy(s / 6 + 1), j ? '8 from O equals one-sixth scale plus 1in.' : '8 from O equals one-sixth of scale plus 1in.', 'Right.');
  const zero = f(
    9,
    offset(axis, 0, j ? -1 : -1.25),
    j ? '9 from 8 equals 1in.' : '9 from 8 equals 1¼ins.',
    'Lower the origin of the leg measures.',
  );
  const knee = f(
    10,
    offset(zero, 0, -m.toKnee),
    j ? '10 from 9 equals length to knee.' : '10 from 9 equals the length to knee.',
    'Down.',
  );
  const small = f(
    11,
    offset(zero, 0, j ? -m.toKnee - 2.5 : -m.toSmall),
    j ? '11 from 9 equals length to small, 2½ins. below.' : '11 from 9 equals the length to small.',
    'Down.',
  );
  const calf = f(
    12,
    j ? offset(small, 0, -3.5) : offset(zero, 0, -m.toCalf - seam),
    j ? '12 from 11 equals 3½ins.' : '12 from 9 equals the length to calf plus a seam.',
    'Down to calf.',
  );
  const hem = j
    ? f(13, offset(zero, 0, -m.leg - seam), '13 from 9 equals full leg length plus a seam.', 'Down to bottom.')
    : calf;
  const join = j ? f(14, offset(knee, 1), '14 from 10 equals 1in.', 'Right to tack line.') : knee;
  const vertical = 'square down to 15, 16 and 17.';
  const legSmall = j ? f(15, offset(small, 1), vertical, 'Below 14.') : small;
  const legCalf = j ? f(16, offset(calf, 1), vertical, 'Below 14.') : calf;
  const end = j ? f(17, offset(hem, 1), vertical, 'Below 14.') : calf;
  const quarter = '13 and 16 from 10 are each one-fourth of the knee measure.';
  const grid = f(
    j ? 18 : 13,
    offset(knee, m.roundKnee / 4),
    j ? '18 from 10 equals one-fourth of knee.' : quarter,
    'Right from 10.',
  );
  const square = j ? 'Square down from 18 to 19 and 20.' : 'Square down from 13 to 14 and 15.';
  const gs = f(j ? 19 : 14, xy(grid.x, small.y), square, 'Level of small.');
  const gc = f(j ? 20 : 15, xy(grid.x, calf.y), square, 'Level of calf.');
  const inside = f(
    j ? 21 : 16,
    offset(grid, -m.roundKnee / 2),
    j ? '21 from 18 equals half knee.' : quarter,
    'Left across knee.',
  );
  const si = f(
    j ? 22 : 17,
    offset(gs, -m.small / 2),
    j ? '22 from 19 equals half small.' : '17 from 14 equals half small nett.',
    'Left across small.',
  );
  const ci = f(
    j ? 23 : 18,
    offset(gc, -m.calf / 2),
    j ? '23 from 20 equals half calf.' : '18 from 15 equals half calf nett.',
    'Left across calf.',
  );
  const hi = j
    ? f(
        24,
        offset(end, ci.x - legCalf.x + 0.5),
        '24 from 17 equals ½in. less than 23 to 16.',
        'Narrow the bottom.',
      )
    : ci;
  const fork = f(
    j ? 25 : 20,
    xy(-s / 6),
    j ? '25 from O equals one-sixth of scale.' : '20 from O equals one-sixth of scale.',
    'Left of O.',
  );
  const bag = f(
    j ? 26 : 19,
    offset(join, 0, 1.5),
    j ? '26 from 14 equals 1½ins.' : '19 from 10 equals 1½ins.',
    'Up towards fork.',
  );
  const tack = f(
    'T',
    offset(join, 0, -0.5),
    j ? '½in. below 14.' : 'The knee tack is ½in. below 10.',
    'On outer leg seam.',
  );
  const angle = b(
    j ? 27 : 21,
    xy(0, s / 3 + 1),
    j ? '27 from O equals one-third of scale plus 1in.' : '21 from O equals one-third of scale plus 1in.',
    'Up.',
  );
  const peak = b(
    j ? 28 : 22,
    j
      ? onLineAtY(fork, angle, rise + 4)
      : rayMeetsLine(fork, sub(angle, fork), offset(front, 0, 4.5), offset(top, 0, 4.5)),
    j ? '28 from the waistline equals 4ins.' : '22 from the waistline 3 to 7 is 4½ins.',
    'Extend seat angle above waist.',
  );
  const hollow = b(
    j ? 29 : 23,
    offset(onLineAtY(fork, angle, rise + 1), 0.375),
    j ? 'Hollow the seat seam ⅜in. at 29.' : 'Hollow the seat seam ⅜in. at 23 in the waist.',
    'Guessed one inch above 1 as engraved.',
  );
  const bw = b(
    j ? 30 : 24,
    onHorizontal(hollow, waist.y, m.waist / 4 + 1.5),
    j
      ? 'Measure from 2 to 6 and apply the half waist measure from 29 to 30 plus 2ins.for seams and waist dart.'
      : 'Measure from 2 to 6 and apply from 23 to 24, half waist plus 2ins. for seams and dart.',
    'Deduct 2–6 from half waist plus two.',
  );
  const bt = b(
    j ? 31 : 25,
    offset(bw, 0.25, 2),
    j ? 'Spring out ¼in. to 31.' : 'Spring out ¼in. from 24 to 25.',
    'At height of 1.',
  );
  const notch = b(
    j ? 32 : 26,
    along(peak, bt, 2),
    j ? '32 from 28 equals 2ins.' : '26 from 22 equals 2ins.',
    'Along sloping top.',
  );
  const tab = b(
    j ? 33 : 27,
    add(notch, scale(normalTo(peak, bt, notch, o, true), 1.5)),
    j ? '33 from 32 equals 1½ins.' : '27 from 26 equals 1½ins.',
    'Square up.',
  );
  const mouth = b(
    j ? 48 : 28,
    along(bt, peak, j ? 3.5 : 3),
    j ? '48 from 31 equals 3½ins.' : '28 from 25 equals 3ins.',
    'Along sloping top.',
  );
  // 28–30 leans slightly inwards in the engraving. Only its length is given.
  const dartAxis = j ? normalTo(bt, peak, mouth, o) : along(o, xy(-1, -3.5), 1);
  const tip = (d: number) => add(mouth, scale(dartAxis, d));
  const dartText = j
    ? 'Mark out ½in. dart as shown to 49 and 50.'
    : 'shape ½in. out of the dart at 29 and extend down 4½ins. at 30.';
  const midDart = b(
    j ? 49 : 29,
    j ? tip(2) : offset(tip(2), -dartAxis.y / 4, dartAxis.x / 4),
    dartText,
    'Half-inch intake, widest point guessed two inches down.',
  );

  const point = b(
    j ? 50 : 30,
    tip(4.5),
    dartText,
    j ? 'Length guessed from Diagram 5.' : '4½ inches along the dart. Inward lean estimated from the plate.',
  );
  const outside = b(
    j ? 46 : 31,
    offset(side, j ? 2 : 2.5),
    j ? '46 from 5 equals 2ins.' : '31 from 5 equals 2½ins.',
    'Right.',
  );
  const rear = b(
    j ? 34 : 32,
    offset(fork, -2.5),
    j ? '34 from 25 equals 2½ins.' : '32 from 20 equals 2½ins.',
    'Left.',
  );
  const widen = j ? '35, 36, 37 and 38 are each 1in.' : '33 from 16, 34 from 17, and 35 from 18 are each 1in.';
  const extend = (id: number, p: Point) => b(id, offset(p, -1), widen, 'Extend left.');
  const ik = extend(j ? 35 : 33, inside),
    is = extend(j ? 36 : 34, si),
    ic = extend(j ? 37 : 35, ci),
    ih = j ? extend(38, hi) : ic;
  const balance = (id: number, p: Point, girth: number, width: number, text: string) =>
    b(id, offset(p, girth + (j ? 1.5 : 1) - width), text, 'Girth plus allowance less the topside width.');
  const ok = balance(
    j ? 39 : 36,
    ik,
    m.roundKnee,
    join.x - inside.x,
    j
      ? 'Measure from 21 to 14 and apply from 35 to 39, the knee measure plus 1½ins. for seams and ease.'
      : 'Measure from 10 to 16 and apply the knee measure plus 1in. from 33 to 36.',
  );
  balance(
    j ? 40 : 37,
    is,
    m.small,
    legSmall.x - si.x,
    j
      ? 'Measure from 22 to 15 and apply the small measure plus 1½ins. from 36 to 40.'
      : 'Measure from 11 to 17 and apply the small measure plus 1in. from 34 to 37.',
  );
  const oc = balance(
    j ? 41 : 38,
    ic,
    m.calf,
    legCalf.x - ci.x,
    j
      ? 'Measure from 23 to 16 and apply the calf measure plus 1½ins. from 37 to 41.'
      : 'Measure from 18 to 12 and apply the calf measure from 35 to 38 plus 1in.',
  );
  const oh = j
    ? b(42, offset(hem, oc.x - calf.x - 0.5), '42 from 13 is ½in. less than 41 to 12.', 'Narrow the bottom.')
    : oc;
  const upper = b(
    j ? 43 : 39,
    offset(ok, 0, -0.5),
    j ? '43 from 39 equals ½in.' : '39 from 36 equals ½in.',
    'Below knee.',
  );
  const inner = b(
    j ? 44 : 40,
    offset(is, 0, j ? 0.5 : 0.25),
    j ? '44 from 36 equals ½in.' : '40 from 34 equals ¼in.',
    'Above small.',
  );
  const cross = b(
    j ? 45 : 42,
    offset(gs, 0, j ? 0.875 : 1.25),
    j ? 'Shape the knee gore seam as shown intersect at 45.' : '1¼ins. above 14',
    'On the squared line. Jodhpur height guessed.',
  );
  const crown = b(
    j ? 'G' : 43,
    offset(small, 0, j ? 1.25 : 1.5),
    j ? '1″' : 'hollowing 1½ins. at 43.',
    j ? 'Page 23 marks 1″ between the curves without naming the baseline. Retain the estimated 1¼″ above 11 pending review.'
      : 'Raise the hollow 1½in. above 11.',
  );
  // At 45 the two gore edges cross. Continue the bearing of 43–45
  // into the upper hollow.
  const seam1 = [
    line(cross),
    curve(j ? along(cross, upper, -1.5) : lerp(cross, inner, 0.45), offset(inner, 2, -0.5), inner),
  ];
  const seam2 = [
    curve(offset(inner, 1, 1), offset(crown, -1, 0), crown),
    curve(offset(crown, 1, 0), lerp(crown, cross, 0.75), cross),
  ];
  const remaining = runLength(upper, seam1) - runLength(inner, seam2);
  if (remaining <= 0) throw Error('Knee gore cannot be balanced at these measures.');
  const outerRun = j ? jodhpursSide(side, bag, o) : breechesSide(side, bag, o);
  const length = runLength(side, outerRun);
  const outerBack = j
    ? jodhpursBackSide(outside, ok, upper)
    : breechesBackSide(outside, ok, length - 4);
  // Walk the outside via 43 (39 on Diagram 5) and the gore via 45 (42).
  const sideLeft = length + dist(bag, tack) - 0.5 - runLength(outside, outerBack) - dist(ok, upper);
  if (sideLeft <= 0) throw Error('The side length cannot reach below the upper gore.');
  const lower = b(
    j ? 47 : 41,
    tapeMeetsArc(cross, remaining, upper, offset(upper, 0, -sideLeft), oc),
    j
      ? '47 from 46 is ½in. less than from 5 to the knee tack, ½in. below 14. Shape 47, 45 and 44, making the seams equal in length.'
      : 'Measure round the topside from 5 to 19 and down to the knee tack and then apply this measurement less ½in. from 31 to 41. Make a balance mark at A, 4ins. from 19 and then measure from 31 to B the same length as 5 to A. Shape from 39 to 42, 1¼ins. above 14 and across to 40, then measure this distance and apply from 40, 43, 42 to definitely locate point 41, hollowing 1½ins. at 43.',
    j
      ? 'Intersect the remaining gore length from 45 with the remaining side length from 43 towards 41.'
      : 'Intersect the remaining gore length from 42 with the remaining side length from 39, towards 38. Read 39–41 as straight.',
  );
  const markings: [Point, Point][] = j ? dart(mouth, bt, point, 0.5) : [];
  if (!j) {
    const left = offset(tip(2), tip(2).x - midDart.x, tip(2).y - midDart.y);
    markings.push([mouth, left], [left, point], [mouth, midDart], [midDart, point]);
    const a = f(
      'A',
      runPointAtLength(side, outerRun, length - 4),
      'Make a balance mark at A,4ins. from 19',
      'Four back along the curve.',
    );
    const balanceB = b(
      'B',
      outerBack[0]!.to,
      'measure from 31 to B the same length as 5 to A.',
      'Walk 5–A from 31. Estimate B ⅛ inch inside 36, where the side turns back to the knee.',
    );
    const tangent = runPointAtLength(side, outerRun, length - 3.99);
    const tick = scale(normalTo(a, tangent, a, o), 0.5);
    markings.push([a, add(a, tick)], [balanceB, offset(balanceB, -0.5)], [tack, offset(tack, -0.375)]);
  }
  const topPiece = piece(
    'topside',
    front,
    line(top),
    line(waist),
    curve(offset(waist, 1, -2), offset(side, 0, 4), side),
    ...outerRun,
    line(tack),
    line(legSmall),
    line(legCalf),
    ...(j ? [line(end), line(hi)] : []),
    line(ci),
    j ? line(si) : curve(offset(ci, 0, 1.6), offset(si, -0.2, -0.8), si),
    line(inside),
    line(fork),
    curve(forkControl(fork, inside, o, j ? 3 : 1.8), offset(o, 0, j ? 1 : 1.8), angle),
    line(front),
  );
  // Keep the tangent at the hollow parallel to the original seat angle.
  const seatDirection = sub(peak, angle);
  const under = piece(
    'underside',
    peak,
    line(tab),
    curve(offset(tab, 1, -2), offset(mouth, -2, 1), mouth),
    line(bt),
    line(bw),
    curve(offset(bw, 0.5, -3), offset(outside, 0, 4), outside),
    ...outerBack,
    line(upper),
    ...seam1,
    line(ik),
    line(rear),
    curve(forkControl(rear, ik, o, j ? 3 : 4.5), j ? offset(angle, -1, -3) : along(angle, peak, -4.5), angle),
    j ? line(hollow) : curve(along(angle, peak, 2), along(hollow, sub(hollow, seatDirection), 1.5), hollow),
    j ? line(peak) : curve(along(hollow, add(hollow, seatDirection), 1), along(peak, angle, 1), peak),
  );
  const calfPiece = piece(
    'underside calf',
    inner,
    ...seam2,
    line(lower),
    j ? line(oc) : curve(offset(lower, 0.15, -0.5), offset(oc, 0, 1.6), oc),
    ...(j ? [line(oh), line(ih)] : []),
    line(ic),
    j ? line(is) : curve(offset(ic, 0, 1.6), offset(is, -0.2, -0.8), is),
    line(inner),
  );
  if (!j) {
    // The example gives no bottom. Taking F–G equal to 34–37 places F
    // below 34, E below 17 and makes D–E half the small. The combined
    // widths E–C and F–G already include one inch for seams.
    const bottom = m.small;
    const c = f(
      'C',
      offset(calf, 0, -3.5),
      'For continuations, extend from 12 to C, 3½ins. or more as required.',
      'Optional continuation at the printed minimum. No surplus at C when the bottom equals the small.',
    );
    const d = f('D', xy(gc.x, c.y), 'Extend 15 to D.', 'Square down to C.');
    const e = f(
      'E',
      offset(d, -bottom / 2),
      'E from D equals half the bottom measure.',
      'Bottom unspecified. Assume the small so F–G equals 34–37.',
    );
    b('F', offset(e, -1), 'F from E equals 1in.', 'Left of E.');
    b(
      'G',
      xy(oc.x, c.y),
      'R is squared from 38 and then reduce the bottom to measure plus 1in. for seams by the dart at C.',
      'Use G as engraved for the R in the text. Directly below 38.',
    );
  }
  const skeleton = guides(
    table,
    j
      ? '1-O 34-46 8-13 35-39 36-40 37-41 38-42 25-28 18-20'
      : '1-O 1-7 2-24 22-25 32-31 8-12 33-36 34-37 35-38 20-22 13-15 5-19 39-41 12-C 15-D 18-E 35-F 38-G F-G',
  );
  const marks = buildAnnotations<string>({}, { labelled: [], guides: [], markings });
  return { table, pieces: [topPiece, under, calfPiece], skeleton, annotations: [...skeleton, ...marks] };
}
function moduleFor<T extends M>(example: T, n: number, name: string): DraftModule<T> {
  const slug = name.toLowerCase();
  return {
    key: 'cpg-' + slug + '-trousers',
    name,
    source: {
      ...book,
      at: 'Diagram ' + n + ', pp. ' + (10 + 2 * n) + '–' + (12 + 2 * n),
      plate: 'docs/sources/cpg/diagram-' + n + '-' + slug + '/diagram-' + n + '.jpg',
    },
    note: 'Riding cut with a sprung top and a separate lower underside joined across the knee gore.',
    open:
      n === 5
        ? [
            'Free curves, dart direction and widest level, and the height of the seat hollow are estimated. Check the unblended waist before cutting.',
            'The optional 3½in continuation is drawn as guides. F–G equals 34–37, giving a bottom equal to the small and no excess to dart at C.',
          ]
        : [
            'Check where the 1″ at the knee hollow on p. 23 starts. G is provisionally 1¼″ above 11.',
            'The side curve stations, gore heights, waist hollow height and dart shaping are estimates. Check the ease above the knee in fitting. Add gore allowances and any turn-ups separately.',
          ],
    fields: fields(example),
    exampleMeasures: example,
    validate(m) {
      const errors = positive(m);
      if (
        m.seat <= m.waist ||
        ('leg' in m
          ? m.sideseam - m.leg <= m.seat / 6 + 1 || m.leg <= m.toKnee + 6
          : m.rise <= m.seat / 6 + 1 || m.toSmall <= m.toKnee + 1.5 || m.toCalf <= m.toSmall)
      )
        errors.push('Check rise, waist and order of knee, small and calf.');
      return errors;
    },
    points: (m) => riding(m).table,
    skeleton: (m) => riding(m).skeleton,
    draft: riding,
  };
}
export const BREECHES = moduleFor(breeches, 5, 'Breeches');
export const JODHPURS = moduleFor(jodhpurs, 6, 'Jodhpurs');
