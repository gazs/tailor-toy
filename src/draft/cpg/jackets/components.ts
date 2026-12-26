import { makePiece } from '../../../model/scene';
import type { Path, Point, Segment } from '../../../geom/types';
import { dist, lerp } from '../../../geom/vec';
import { apply, applyToPath, fromRotateAbout } from '../../../geom/mat';
import { reverseRun } from '../../../geom/path';
import { edgeLength, lengthTo } from '../../../geom/arclen';
import { at, down, up, left, right, rayMeetsLine } from '../../bookGeometry';
import { buildAnnotations } from '../../annotations';
import { sewingLinesOf, sewingStretches } from '../../allowances';
import { englishSeams } from '../../englishSeams';
import { flipOutline, flipRing } from '../../pieces';
import { frontButtons } from '../../cpg18/sbJacket';
import { draftSbJacketPieces } from '../../cpg18/sbJacketPieces';
import type { DraftModule, DraftedPoint } from '../../registry';
import { sbGorgeMark } from './sbCollar';
import type { Measures } from './construction';

function diagonal(length: number, span: number) {
  if (!(length > Math.abs(span)))
    throw new Error('The sleeve diagonal cannot span the scye. Check the chest and sleeve measures.');
  return Math.sqrt(length * length - span * span);
}
function sleeve(m: Measures) {
  const { points: p, edges, rings } = draftSbJacketPieces(m);
  const front = edges['front scye']!;
  const sewnFront = sewingStretches(flipRing(rings.forepart!))[1]!;
  const sewnBack = sewingStretches(flipRing(rings.back!))[2]!;
  const total = edgeLength(sewnBack) + edgeLength(sewnFront);
  // Diagram 15 names the paper shoulder points for 1–5 and 5–6.
  // Walk to them on the cut curves. The full scye and the underscye
  // between pitches are garment measurements on the stitching line.
  const frontTo29 = lengthTo(front, p['29']);
  const backTo22 = lengthTo(edges['back scye']!, p['22']);
  const under = total - lengthTo(sewnFront, p.P) - lengthTo(sewnBack, p['22']);
  return sleeveForScye(m, total, dist(p['21'], p['22']), dist(p['29'], p['13']), frontTo29, backTo22, under);
}
export function sleeveForScye(
  m: Pick<Measures, 'forearm' | 'cuff' | 'elbow'>,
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
  const three = add(3, right(two, 0.25), '3 from 2 equals ¼in.', 'Measure back towards O by the seam width.');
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
    '7 from 5 equals one-twelth of the scye circumference.',
    'Read “one-twelth” as one-twelfth. Extend the crown to the right.',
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
    up(O, fourteen.y + diagonal(under, fourteen.x)),
    'Measure round the underscye from P to 22 and apply diagonally from 14 to 21.',
    'Sweep from 14 to the vertical through O.',
  );
  const hollow = add(
    22,
    up(three, total / 6),
    '22 from 3 equals one-sixth of the scye circumference.',
    'Square above point 3.',
  );
  // Diagram 15, p. 41. Shape the head independently of the long seams.
  // Keep the crown vertical at 7 and ease into the flatter arc through 8.
  const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
  const line = (to: Point): Segment => ({ kind: 'line', to });
  const crown = total / 12;
  const topHead = [
    curve(up(right(four, 0.38), 0.38), down(left(one, 0.55), 0.22), one),
    curve(up(right(one, -one.x * 0.37), -one.x * 0.15), down(left(eight, 0.58), 0.43), eight),
    curve(up(right(eight, 0.84), 0.62), down(seven, (five.y - eight.y) * 0.42), seven),
    curve(up(seven, (six.y - five.y) * 0.44), down(right(six, crown * 0.8), 1.18), six),
  ];
  // The short angled ends at 14 and 21 stand proud of the numbered
  // points. Their turnings are estimated from the engraving.
  const foreClip = up(right(fourteen, 0.22), 0.22);
  const backClip = down(right(lower, 0.25), 0.25);
  const underHead = [
    line(foreClip),
    curve(up(left(foreClip, 0.55), 0.7), down(left(hollow, 0.28), 0.66), hollow),
    curve(up(right(hollow, 0.6), 1.42), down(left(backClip, 1.5), 0.92), backClip),
    line(lower),
  ];
  function half(label: string, start: Point, head: Segment[], elbow: Point, wrist: Point) {
    const top = start === four;
    const back = head.at(-1)!.to;
    const span = -twenty.x / 3;
    const slope = (twenty.y - nineteen.y) / (twenty.x - nineteen.x);
    const fore = (start.x - elbow.x) / 3;
    const path: Path = {
      start,
      segments: [
        ...head,
        curve(up(left(back, span), top ? 0.25 : 0.35), up(right(twenty, span), span * slope * (top ? 0.68 : 0.36)), twenty),
        line(nineteen), line(wrist),
        curve(up(right(wrist, fore), 0.55), down(left(elbow, fore), 0.19), elbow),
        curve(up(right(elbow, fore), 0.19), down(left(start, fore), 0.05), start),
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
      ['4', '14'],
      ['11', '16'],
      ['4', '11'],
      ['9', '10'],
      ['12', '20'],
      ['3', '22'],
      ['5', '7'],
    ],
  });
  const pieces = [
    half('topsleeve', four, topHead, thirteen, eleven),
    half('undersleeve', fourteen, underHead, fifteen, sixteen),
  ];
  return {
    paths,
    pieces,
    // The wrist carries a seam as well.
    rings: {
      topsleeve: flipRing(englishSeams(paths.topsleeve!, 'scye:4 hindarm:2 seam forearm:2')),
      undersleeve: flipRing(englishSeams(paths.undersleeve!, 'step scye:2 step hindarm:2 seam forearm:2')),
    },
    annotations,
    table,
  };
}

export function fullChest(m: Measures, base: DraftModule<Measures>) {
  const { points: p, pieces, edges, rings } = draftSbJacketPieces(m);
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
  const gorgeMark = sbGorgeMark(p);
  const points = { A, B, C, '1': one, '2': two, '3': three, '4': four, '5': five, '6': six };
  const table = Object.entries(points).map(([id, q]) => ({
    id,
    at: q,
    part: 'forepart',
    book: ['A', 'B', 'C'].includes(id)
      ? 'A simple method of providing for a full chested effect in a jacket pattern is to take the forepart pattern, mark through a line from shoulder point at A to hem at B in a line with the front cut and then cut through the pattern, wedging open 1in. or more at B to C.'
      : 'Then add seams up to where the dart commences at 3 and cut out the dart, as 1—4—6 and 6—5—3—2.',
    reading:
      'Split from the neck point through the waist dart. Pivot the centre front at A and add a quarter inch each side below the dart.',
  }));
  const count = (k: string) => edges[k]!.segments.length;
  return {
    paths,
    // The text adds seams to the cut "up to where the dart commences at 3".
    rings: {
      back: rings.back!,
      'side forepart': flipRing(englishSeams(paths['side forepart']!, `shoulder:${count('forepart shoulder')} scye:${count('front scye')} step side:${count('forepart side seam')} hem seam fold*`)),
      'centre forepart': flipRing(englishSeams(paths['centre forepart']!, 'fold:3 seam hem front*')),
    },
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
      markings: [[rotate(p['43']), rotate(p['44'])]],
      optionals: [[rotate(gorgeMark[0]), rotate(gorgeMark[1])]],
      buttons: frontButtons(p).map(rotate),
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
    exampleMeasures: { ...base.exampleMeasures, ...(arm ? { forearm: 18, elbow: 14.5, cuff: 11 } : { wedge: 1 }) },
    open: arm
      ? [
          'Forearm, cuff and elbow example sizes are guessed. The scye and underscye are measured on the stitching line. The two upper measurements follow the paper curves to 28 and 26. Curves and angled ends at 14 and 21 are estimated from the plate.',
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
    draft: (m) => {
      const cut = build(m);
      return { ...cut, sewingLines: sewingLinesOf(cut.rings) };
    },
    points: (m) => build(m).table,
    skeleton: (m) => build(m).annotations,
  };
}
