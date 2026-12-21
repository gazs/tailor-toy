import { makePiece } from '../../../model/scene';
import type { Path, Point, Segment } from '../../../geom/types';
import { dist, lerp } from '../../../geom/vec';
import { apply, applyToPath, fromRotateAbout } from '../../../geom/mat';
import { reverseRun } from '../../../geom/path';
import { edgeLength, runLength, runPointAtLength } from '../../../geom/arclen';
import { at, down, up, left, right, rayMeetsLine } from '../../bookGeometry';
import { buildAnnotations } from '../../annotations';
import { flipOutline } from '../../pieces';
import { draftSbJacketPieces } from '../../cpg18/sbJacketPieces';
import type { DraftModule, DraftedPoint } from '../../registry';
import { spline } from '../../plateTrace';
import type { Measures } from './construction';

function diagonal(length: number, span: number) {
  if (!(length > Math.abs(span)))
    throw new Error('The sleeve diagonal cannot span the scye. Check the chest and sleeve measures.');
  return Math.sqrt(length * length - span * span);
}
function sleeve(m: Measures) {
  const { points: p, edges } = draftSbJacketPieces(m);
  const back = edges['back scye']!,
    front = edges['front scye']!;
  const total = edgeLength(back) + edgeLength(front);
  // 29 and 22 are knots in the two scye runs. P is the intersection
  // below 29 with a vertical ⅝in behind the front scye line.
  const frontTo29 = runLength(
    front.start,
    front.segments.slice(0, front.segments.findIndex((seg) => dist(seg.to, p['29']) < 1e-6) + 1),
  );
  const backTo22 = runLength(
    back.start,
    back.segments.slice(0, back.segments.findIndex((seg) => dist(seg.to, p['22']) < 1e-6) + 1),
  );
  let lo = frontTo29,
    hi = edgeLength(front);
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (runPointAtLength(front.start, front.segments, mid).x > p.P.x) lo = mid;
    else hi = mid;
  }
  const under = total - hi - backTo22;
  return sleeveForScye(m, total, dist(p['21'], p['22']), dist(p['29'], p['13']), frontTo29, backTo22, under);
}
export function sleeveForScye(
  m: Measures,
  total: number,
  depth: number,
  rise: number,
  frontTo29: number,
  backTo22: number,
  under: number,
) {
  const paths: Record<string, Path> = {};
  const table: DraftedPoint[] = [];
  function add(id: number | string, q: Point, book: string, reading: string) {
    table.push({ id: String(id), at: q, book, reading, part: 'sleeve' });
    return q;
  }

  const O = add(
    'O',
    at(0, 0),
    'Total scye circumference equals 18½ins.',
    'Origin of the sleeve. Measure the actual Diagram 14 cut edges for other sizes.',
  );
  const one = add(
    1,
    left(O, depth - rise),
    '1 from O equals from 22 to 21 less 29 to 13.',
    'Depth less the front pitch rise.',
  );
  const two = add(2, left(O, depth), '2 from O equals 21 to 22.', 'Left on the baseline from the origin.');
  const three = add(3, left(two, 0.25), '3 from 2 equals ¼in.', 'Extend left by the seam width.');
  const four = add(
    4,
    down(three, 0.875),
    '4 from 3 equals the distance P is from the front of scye line plus ¼in., ⅞in. in all.',
    'Drop below the baseline.',
  );
  const five = add(
    5,
    up(O, diagonal(frontTo29, one.x)),
    'Measure from 29 to 28 on the scye and apply direct from 1 diagonally to 5.',
    'Sweep on vertical above O.',
  );
  const six = add(
    6,
    up(five, backTo22 + 0.25),
    'Measure from 22 to 26 plus a ¼in. and apply from 5 to 6.',
    'Continue upwards to the back of the sleeve head.',
  );
  const seven = add(
    7,
    right(five, total / 12),
    '7 from 5 equals one-twelfth of the scye circumference.',
    'Extend the crown to the right.',
  );
  const eight = add(8, up(O, total / 12), '8 from O equals 5 to 7.', 'Same distance above O.');
  const nine = add(
    9,
    left(four, m.forearm! + 1.5),
    '9 from 4 equals the sleeve length plus 1½ins., either applied as a forearm measure or from 6 diagonally.',
    'Apply forearm length.',
  );
  const ten = add(10, down(nine, 1), '10 from 9 equals 1in.', 'Drop below the cuff line.');
  const eleven = add(11, right(ten, 1.25), '11 from 10 equals 1¼ins.', 'Back towards the elbow from the end.');
  const twelve = add(12, lerp(four, eleven, 0.5), '12 is half 4 to 11.', 'Midpoint on the forearm line.');
  const thirteen = add(13, up(twelve, 1), '13 from 12 equals 1in.', 'Hollow the top forearm here.');
  const fourteen = add(14, up(four, 1.75), '14 from 4 equals 1¾ins.', 'Start of the underarm seam.');
  const fifteen = add(15, up(thirteen, 1.5), '15 from 13 equals 1½ins.', 'Undersleeve elbow mark.');
  const sixteen = add(16, up(eleven, 1.5), '16 from 11 equals 1½ins.', 'Undersleeve cuff mark.');
  const seventeen = add(
    17,
    lerp(eleven, sixteen, 0.5),
    '17 and 18 are midway.',
    'Midpoint between the cuff marks.',
  );
  const eighteen = add(18, lerp(thirteen, fifteen, 0.5), '17 and 18 are midway.', 'Midpoint between elbow marks.');
  const nineteen = add(
    19,
    up(left(seventeen, 1.25), diagonal(m.cuff! / 2 + 0.5, 1.25)),
    '19 from 17 equals half cuff width plus ½in.',
    'Sweep to the vertical through 9.',
  );
  const twenty = add(
    20,
    up(eighteen, m.elbow! / 2 + 0.5),
    '20 from 18 equals half elbow width plus ½in.',
    'Square from the elbow line.',
  );
  const lower = add(
    21,
    up(O, diagonal(under, fourteen.x)),
    'Measure round the underscye from P to 22 and apply diagonally from 14 to 21.',
    'Sweep to vertical through O.',
  );
  const hollow = add(
    22,
    up(three, total / 6),
    '22 from 3 equals one-sixth of the scye circumference.',
    'Square above point 3.',
  );
  function half(label: string, head: Point[], elbow: Point, wrist: Point) {
    const start = head[0]!;
    const path: Path = {
      start,
      segments: [
        ...spline(head),
        ...spline([head.at(-1)!, twenty, nineteen]),
        { kind: 'line', to: wrist },
        ...spline([wrist, elbow, start]),
      ],
    };
    paths[label] = path;
    return makePiece(flipOutline(path), { label });
  }
  const points = Object.fromEntries(table.map((t) => [t.id, t.at]));
  const annotations = buildAnnotations(points, {
    labelled: Object.keys(points),
    guides: [
      ['O', '3'],
      ['O', '6'],
      ['4', '9'],
      ['4', '11'],
      ['9', '10'],
      ['12', '20'],
      ['3', '22'],
      ['5', '7'],
    ],
  });
  return {
    paths,
    pieces: [
      half('topsleeve', [four, one, eight, seven, six], thirteen, eleven),
      half('undersleeve', [fourteen, hollow, lower], fifteen, sixteen),
    ],
    annotations,
    table,
  };
}

export function fullChest(m: Measures, base: DraftModule<Measures>) {
  const { points: p, pieces, edges } = draftSbJacketPieces(m);
  const A = p['20'];
  const B = rayMeetsLine(A, { x: p['39'].x - A.x, y: p['39'].y - A.y }, p['36'], p.FH);
  const rotation = fromRotateAbout(A, 2 * Math.asin(m.wedge! / (2 * dist(A, B))));
  const rotate = (q: Point) => apply(rotation, q);
  const C = rotate(B);
  const line = (to: Point): Segment => ({ kind: 'line', to });
  const three = lerp(A, B, (p.FC.y - A.y) / (B.y - A.y));
  const six = lerp(A, B, (p.FT.y - A.y) / (B.y - A.y));
  const four = left(p['39'], 0.125),
    five = rotate(right(p['39'], 0.125));
  const one = right(B, 0.25),
    two = left(C, 0.25);
  const outer = ['forepart shoulder', 'front scye', 'forepart step', 'forepart side seam'].flatMap(
    (k) => edges[k]!.segments,
  );
  const inner = ['front edge', 'lapel edge', 'lapel top', 'gorge'].flatMap(
    (k) => applyToPath(rotation, reverseRun(edges[k]!)).segments,
  );
  const paths: Record<string, Path> = {
    'side forepart': { start: A, segments: [...outer, ...[one, right(three, 0.25), four, six, A].map(line)] },
    'centre forepart': {
      start: A,
      segments: [...[rotate(six), five, left(rotate(three), 0.25), two, rotate(p.FH)].map(line), ...inner],
    },
  };
  const side = makePiece(flipOutline(paths['side forepart']!), { label: 'side forepart' });
  const main = makePiece(flipOutline(paths['centre forepart']!), { label: 'centre forepart' });
  const points = { A, B, C, '1': one, '2': two, '3': three, '4': four, '5': five, '6': six };
  const table = Object.entries(points).map(([id, q]) => ({
    id,
    at: q,
    part: 'forepart',
    book: ['A', 'B', 'C'].includes(id)
      ? 'A simple method of providing a full chested effect in a jacket pattern is to take the forepart pattern, mark through a line from shoulder point at A to hem at B in a line with the front cut and then cut through the pattern, wedging open 1in. or more at B to C.'
      : 'Then add seams up to where the dart commences at 3 and cut out the dart, as 1—4—6 and 6—5—3—2.',
    reading:
      'Split from the neck point through the waist dart. Pivot the centre front at A and add a quarter inch each side below the dart.',
  }));
  return {
    paths,
    edges,
    basePoints: p,
    rotate,
    pieces: [pieces[0]!, side, main],
    table: [
      ...base
        .points(m)
        .filter((q) => q.part === 'back')
        .map((q) => ({ ...q, id: '14.' + q.id })),
      ...table,
    ],
    annotations: buildAnnotations(points, {
      labelled: Object.keys(points),
      guides: [
        ['A', 'B'],
        ['A', 'C'],
        ['B', 'C'],
      ],
    }),
  };
}

export function component(base: DraftModule<Measures>, n: 15 | 27): DraftModule<Measures> {
  const arm = n === 15;
  const build = (m: Measures) =>
    arm ? sleeve({ ...base.exampleMeasures, ...m }) : fullChest({ ...base.exampleMeasures, ...m }, base);
  return {
    key: arm ? 'cpg-jacket-sleeve' : 'cpg-full-chested-jacket',
    name: arm ? 'Jacket Sleeve System' : 'Full-chested Jacket',
    source: {
      book: 'cpg',
      bookTitle: base.source.bookTitle,
      at: arm ? 'Diagram 15, pp. 40–41' : 'Diagram 27, pp. 64–65',
      plate: 'docs/sources/cpg/diagram-' + n + '-jacket/diagram-' + n + '.jpg',
      ...(arm
        ? {}
        : { plateUnframed: 'This alteration is a freehand schematic without a measured construction grid.' }),
    },
    note: arm
      ? 'Two-piece sleeve measured on the Diagram 14 armhole.'
      : 'Diagram 14 with the front split through the dart and opened at the hem.',
    fields: arm
      ? [
          { key: 'chest', label: 'Chest', hint: 'Chest of Diagram 14.' },
          { key: 'naturalWaist', label: 'Waist length', hint: 'Sets the centre back of Diagram 14.' },
          { key: 'forearm', label: 'Forearm', hint: 'Inside sleeve length.' },
          { key: 'elbow', label: 'Elbow', hint: 'Finished elbow girth.' },
          { key: 'cuff', label: 'Cuff', hint: 'Finished cuff girth.' },
        ]
      : [...base.fields.slice(0, 5), { key: 'wedge', label: 'Opening', hint: 'Distance between B and C at hem.' }],
    exampleMeasures: { ...base.exampleMeasures, ...(arm ? { forearm: 18, elbow: 16, cuff: 12 } : { wedge: 1 }) },
    open: arm
      ? [
          'Forearm, cuff and elbow example sizes are guessed. The armhole is measured on the cut outline. Check sleeve ease and cap shaping.',
        ]
      : [
          'The base garment is assumed to be Diagram 14. The split is taken through the waist dart centre with a quarter inch seam below. The alternative scye manipulation is omitted.',
        ],
    validate: (m) => {
      const errors = base.validate({ ...base.exampleMeasures, ...m });
      if (arm && (!(m.cuff! > 1.5) || !(m.elbow! > 0) || !(m.forearm! > 0)))
        errors.push('Check the cuff, forearm and elbow.');
      if (!arm && (!(m.wedge! >= 1) || m.wedge! >= m.fullLength))
        errors.push('Use an opening of at least one inch and less than the coat length.');
      return errors;
    },
    draft: (m) => build(m),
    points: (m) => build(m).table,
    skeleton: (m) => build(m).annotations,
  };
}
