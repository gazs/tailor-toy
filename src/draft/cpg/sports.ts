import { runPointAtLength } from '../../geom/arclen';
import { JOIN_ALIGNMENT_CHORD } from '../joins';
import { forkControl } from './sportsSeams';
import { makePiece } from '../../model/scene';
import type { Point, Segment } from '../../geom/types';
import { along } from '../bookGeometry';
import { flipOutline } from '../pieces';
import { buildAnnotations, type FoldSpec } from '../annotations';
import type { DraftedPoint, DraftModule } from '../registry';
import { validateBreeches, type BreechesMeasures } from '../breechesMeasures';
import { construct, figures, hemIntake, offset } from './plusFours';

export const book = { book: 'cpg', bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th" };
export const line = (to: Point): Segment => ({ kind: 'line', to });
export const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
export function piece(label: string, start: Point, ...segments: Segment[]) {
  return makePiece(flipOutline({ start, segments }), { label });
}
export const pleat = (from: string, to: string): FoldSpec<string> => ({ kind: 'pleat', from, to, depth: 4.5 });
export function dart(mouth: Point, edge: Point, tip: Point, width: number): [Point, Point][] {
  return [
    [along(mouth, edge, -width / 2), tip],
    [along(mouth, edge, width / 2), tip],
  ];
}
export function guides(table: readonly DraftedPoint[], pairs: string) {
  const points = Object.fromEntries(table.map((row) => [row.id, row.at]));
  return buildAnnotations(points, {
    labelled: table.map((row) => row.id),
    guides: pairs.split(' ').map((s) => s.split('-') as [string, string]),
  });
}

export const PLUS_FOURS: DraftModule<BreechesMeasures> = {
  key: 'cpg-plus-fours-trousers',
  name: 'Plus Fours',
  source: { ...book, at: 'Diagram 4, pp. 18–19', plate: 'docs/sources/cpg/diagram-4-plus-fours/diagram-4.jpg' },
  note: 'Two pleats, three darts at each hem and a fastening strap.',
  fields: [
    { key: 'waist', label: 'Waist', hint: 'Waist girth' },
    { key: 'seat', label: 'Seat', hint: 'Twice the scale' },
    { key: 'sideseam', label: 'Sideseam', hint: 'Outside length for trousers' },
    { key: 'leg', label: 'Leg', hint: 'Inside length for trousers' },
    { key: 'small', label: 'Small', hint: 'Girth below the knee' },
  ],
  exampleMeasures: { waist: 32, seat: 38, sideseam: 42, leg: 30, small: 12.5 },
  figures,
  open: [
    'The engraving shows roughly 8⅞in below the knee. The draft uses the printed minimum of 10in.',
    'Read 2½in as total dart intake on each half. This closes to the measured small with ¼in seams.',
    'Hem dart spacing, seat curve junction above fork, lower side sweep, pleat depths, back dart direction and buckle detail are estimates. Strap includes two ¼in seams.',
  ],
  validate(m) {
    const issues = validateBreeches(m);
    if (m.sideseam - m.leg <= m.seat / 12 + 1.5) issues.push('Rise must leave the waist above 2.');
    if (m.waist / 4 + 2.5 <= m.seat / 12 + 5.5) issues.push('Waist too narrow for both pleats.');
    return issues;
  },
  points: (m) => construct(m).table,
  skeleton: (m) => guides(construct(m).table, '1-O 1-6 2-5 32-27 7-9 31-28 30-29 20-23 21-22'),
  draft(m, t) {
    const { points, table, seatTurn, hemSweep } = construct(m, t);
    const p = (id: number) => points[id]!;
    const markings = dart(p(25), p(24), p(26), 1);
    function leg(back: boolean) {
      const [waist, side, hip, knee, end, inside, innerKnee, fork] = back
        ? ([23, 24, 27, 28, 29, 30, 31, 32] as const)
        : ([1, 6, 4, 14, 10, 11, 13, 15] as const);
      const a = p(end),
        b = p(inside),
        h = back ? -0.25 : 0.5;
      // A quadratic with its middle at h, represented as a cubic with linear x.
      const hem = (x: number) => offset(p(9), x, h * (1 - (x / (a.x - p(9).x)) ** 2));
      for (const id of [33, 34, 35]) {
        const x = p(id).x - p(9).x;
        for (const sign of [-1, 1]) markings.push([hem(x + (sign * hemIntake) / 6), p(id)]);
      }
      // The solid seat leaves the straight 20–22–23 line near 2.
      // The dashed fly reaches 2 vertically. Both forks leave the point
      // almost horizontally. Handle proportions are estimates from p.19.
      const turn = back ? seatTurn : p(2);
      const fall = p(8).y - p(9).y;
      const upper = p(7).y - p(8).y;
      const width = p(innerKnee).x - p(fork).x;
      const centreControl = back ? along(turn, p(20), turn.y * 0.42) : offset(turn, 0, -turn.y * 0.41);
      const thigh = offset(p(fork), width * (back ? 0.48 : 0.92), -upper / 3);
      const hollow = offset(p(innerKnee), back ? -0.3 : -0.12, upper / 3);
      // Square both fork curves to the same span used to lay the inseams
      // together. The curved run's initial tangent alone misses this chord.
      const chord = runPointAtLength(p(fork), [curve(thigh, hollow, p(innerKnee))], JOIN_ALIGNMENT_CHORD);
      const forkTangent = forkControl(p(fork), chord, turn, (turn.x - p(fork).x) * (back ? 0.4 : 0.34));
      const insideSlope = (back ? 0.3 : 0.12) / (upper / 3);
      const kneeSlope = (p(knee).x - p(hip).x) / upper;
      const descent = fall * 0.42;
      return piece(
        back ? 'underside' : 'topside',
        p(waist),
        line(p(side)),
        ...(back
          ? [curve(offset(p(24), 0.4, -3), offset(p(27), -3 * kneeSlope, 3), p(27))]
          : [curve(offset(p(6), 0.4, -2), offset(p(5), 0, 2), p(5)), line(p(4))]),
        line(p(knee)),
        curve(offset(p(knee), descent * kneeSlope, -descent), offset(a, hemSweep, fall * 0.18), a),
        curve(offset(a, (b.x - a.x) / 3, (4 * h) / 3), offset(b, (a.x - b.x) / 3, (4 * h) / 3), b),
        // The inside is straighter at the hem than the outside. Match
        // its direction through 13 and 31 to the hollow above the knee.
        curve(
          offset(b, back ? -0.75 : -1.05, fall * 0.24),
          offset(p(innerKnee), insideSlope * descent, -descent),
          p(innerKnee),
        ),
        curve(hollow, thigh, p(fork)),
        curve(forkTangent, centreControl, turn),
        ...(back ? [line(p(22))] : []),
        line(p(waist)),
      );
    }
    const start = offset(p(27), 1.5, 1),
      length = m.small + 0.5;
    const strap = piece(
      'strap',
      start,
      ...[
        [2, 0],
        [2, -length],
        [1.75, -length - 0.5],
        [1.6, -length - 3.5],
        [1, -length - 4],
        [0.4, -length - 3.5],
        [0.25, -length - 0.5],
        [0, -length],
        [0, 0],
      ].map(([x, y]) => line(offset(start, x!, y!))),
    );
    // The two nested rectangles are visible on the strap, but the book
    // gives no dimensions for the buckle. Both are marks, not cut-outs.
    for (const inset of [0, 0.125]) {
      const x = 0.4 + inset,
        y = -0.25 - inset;
      const corners = [
        offset(start, x, y),
        offset(start, 2 - x, y),
        offset(start, 2 - x, -1.125 + inset),
        offset(start, x, -1.125 + inset),
      ];
      corners.forEach((q, i) => markings.push([q, corners[(i + 1) % 4]!]));
    }
    return {
      pieces: [leg(false), leg(true), strap],
      annotations: buildAnnotations(points, {
        labelled: table.map((r) => r.id),
        guides: [
          ['1', '6'],
          ['7', '9'],
          ['31', '28'],
          ['32', '27'],
          ['1', 'O'],
          ['2', '5'],
          ['20', '23'],
          ['21', '22'],
          ['30', '29'],
        ],
        // Four tapering marks as drawn on the plate. The first pair
        // reaches about five inches down, the second about four and a half.
        folds: [16, 17, 18, 19].map((id) => ({
          kind: 'between',
          from: p(id),
          to: offset(p(id), id % 2 === 0 ? 0.375 : -0.125, id < 18 ? -5 : -4.5),
        })),
        markings,
      }),
    };
  },
};

// A page may compute several points in a single operation (e.g. balancing
// the two sides of the knee gore). Keep the inspection record with the result.
export function pointTable() {
  const table: DraftedPoint[] = [];
  function mark(id: number | string, at: Point, book: string, reading: string, part: string) {
    table.push({
      id: String(id),
      at,
      book,
      reading: reading + ' From O: ' + at.x.toFixed(2) + 'in across, ' + at.y.toFixed(2) + 'in up.',
      part,
    });
    return at;
  }
  return { mark, table };
}
export const xy = (x: number, y = 0) => ({ x, y });
export const seam = 0.25;
export function fields<M extends object>(m: M) {
  return (Object.keys(m) as (keyof M & string)[]).map((key) => {
    const label = key[0]!.toUpperCase() + key.slice(1).replace(/[A-Z]/g, (l) => ' ' + l.toLowerCase());
    return { key, label, hint: label + ' in inches' };
  });
}
export function positive(m: object) {
  return Object.entries(m)
    .filter(([, v]) => !Number.isFinite(v) || v <= 0)
    .map(([k]) => k + ' must be positive');
}
