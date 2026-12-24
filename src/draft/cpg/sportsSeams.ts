import { applyToPath } from '../../geom/mat';
import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { dist, add, scale } from '../../geom/vec';
import { normalTo } from '../bookGeometry';
import { sewingLinesOf } from '../allowances';
import { FLIP, flipPoint, mirrorJoinSides, mirrorCrossingEdges } from '../pieces';
import { joinSides, joinSideAtTangent, type JoinEdges } from '../joins';
import { sewnTransform } from '../seatSeam';
import { trouserJoins } from '../trouserModule';
import type { DraftModule } from '../registry';
import type { Entry } from '../trouserCatalog';

// The two halves leave the straight inseams at right angles so the joined
// curve has a common tangent even when the forks are at different angles.
export function forkControl(fork: Point, knee: Point, toward: Point, length: number) {
  return add(fork, scale(normalTo(fork, knee, fork, toward), length));
}
const vertices = {
  4: [
    [15, 1, 6, 10, 11],
    [32, 23, 24, 29, 30],
  ],
  5: [
    [20, 3, 7, 'T', 16],
    [32, 22, 25, 39, 40],
  ],
  6: [
    [25, 3, 7, 'T', 21],
    [34, 28, 31, 43, 44],
  ],
  7: [
    [14, 2, 4, 8, 9],
    [26, 22, 23, 31, 32],
  ],
} as const;
type Diagram = keyof typeof vertices;
type P = Record<string, Point>;
function edges(path: Path, p: P, ids: (typeof vertices)[Diagram][number]) {
  const [fork, , side, end, inside] = ids;
  function index(id: number | string) {
    const i = path.segments.findIndex((s) => dist(s.to, p[id]!) < 1e-7);
    if (i < 0) throw Error('CPG seam misses ' + id);
    return i + 1;
  }
  const from = index(fork);
  return {
    waist: { start: path.start, segments: path.segments.slice(0, index(side)) },
    rise: { start: p[fork]!, segments: path.segments.slice(from) },
    inseam: reverseRun({ start: p[inside]!, segments: path.segments.slice(index(inside), from) }),
    side: { start: p[side]!, segments: path.segments.slice(index(side), index(end)) },
  };
}
function geometry<M>(n: Diagram, mod: DraftModule<M>, m: M) {
  const output = mod.draft(m);
  const points = Object.fromEntries(mod.points(m).map((row) => [row.id, row.at]));
  const paths = output.pieces.map((piece) => applyToPath(FLIP, piece.path));
  const top = edges(paths[0]!, points, vertices[n][0]),
    under = edges(paths[1]!, points, vertices[n][1]);
  const inseam = { onto: top.inseam, moving: under.inseam },
    side = { onto: top.side, moving: under.side };
  const fly = reverseRun(top.rise),
    seat = reverseRun(under.rise);
  return { output, points, inseam, side, fly, seat, top, under };
}
function legRings(pieces: ReturnType<DraftModule<unknown>['draft']>['pieces'], jodhpurs?: P) {
  // Diagram 6 has seams included on the long edges. The cutter adds
  // the two gore allowances separately, so sew 43–44 and 44–47 as drawn.
  function stretches(path: Path, label?: string) {
    const edges = path.segments.map((segment) => ({ segments: [segment], by: 0.25 }));
    if (!jodhpurs || (label !== 'underside' && label !== 'underside calf')) return edges;
    const index = (id: number) => {
      const at = flipPoint(jodhpurs[id]!);
      if (dist(path.start, at) < 1e-7) return 0;
      const i = path.segments.findIndex((s) => dist(s.to, at) < 1e-7);
      if (i < 0) throw Error('Missing knee gore point ' + id);
      return i + 1;
    };
    const first = index(label === 'underside' ? 43 : 44);
    const end = index(label === 'underside' ? 44 : 47);
    for (let i = first; i < end; i++) edges[i]!.by = 0;
    return edges;
  }
  return Object.fromEntries(
    pieces.map(({ path, label }) => [label, { start: path.start, stretches: stretches(path, label) }]),
  );
}
export function withJoins<M>(n: Diagram, mod: DraftModule<M>): DraftModule<M> {
  return {
    ...mod,
    draft(m, t) {
      const out = mod.draft(m, t);
      const points = n === 6 ? Object.fromEntries(mod.points(m).map((row) => [row.id, row.at])) : undefined;
      return { ...out, sewingLines: sewingLinesOf(legRings(out.pieces, points)) };
    },
    joins(m) {
      const { inseam, side, fly, seat, top, under } = geometry(n, mod, m);
      return trouserJoins({
        inseam: {
          sides: joinSides(inseam),
          crossing: { arriving: fly, leaving: under.rise },
          toward: side.onto.start,
        },
        sideSeam: {
          sides: { onto: joinSideAtTangent(side.onto), moving: joinSideAtTangent(side.moving) },
          crossing: { arriving: top.waist, leaving: reverseRun(under.waist) },
          toward: fly.start,
        },
        flySeam: {
          sides: mirrorJoinSides(fly),
          crossing: mirrorCrossingEdges(top.waist),
          toward: side.onto.start,
        },
        seatSeam: {
          sides: mirrorJoinSides(seat),
          crossing: mirrorCrossingEdges(under.waist),
          toward: side.moving.start,
        },
      });
    },
  };
}
export function sportsEntry<M extends object>(n: Diagram, mod: DraftModule<M>): Entry {
  // Keep each book's direct leg measures for a common body with only
  // trouser lengths. Calculate the rise when the body provides both.
  const built = new WeakMap<P, ReturnType<typeof geometry<M>>>();
  const read = (p: P) => built.get(p)!;
  return {
    key: mod.key,
    name: 'CPG ' + mod.name,
    family: n === 7 ? 'trouser' : 'breeches',
    unit: 'in',
    example: mod.exampleMeasures,
    band: n === 7 || n === 4 ? 1.5 : 0,
    proportionate: true,
    figures: [],
    build(m) {
      const measures = { ...mod.exampleMeasures, ...m };
      if (n === 5) {
        measures.rise = m.rise ?? m.sideseam - m.leg;
        delete measures.leg;
      }
      const g = geometry(n, mod, measures);
      built.set(g.points, g);
      const rings = legRings(g.output.pieces, n === 6 ? g.points : undefined);
      return { ...g.output, points: g.points, seams: {}, rings };
    },
    joins: {
      inseamEdges: (p: P) => read(p).inseam,
      sideSeamEdges: (p: P) => read(p).side,
      flySeamEdge: (p: P) => read(p).fly,
      seatSeamEdge: (p: P) => read(p).seat,
    },
    seatSeam: (p: P, edges: JoinEdges) => ({
      topside: reverseRun(read(p).fly),
      underside: read(p).seat,
      sewn: sewnTransform(edges),
    }),
    corner: (p) => ({ corner: p.O, up: p[1], alongFork: p[vertices[n][0][0]] }),
  };
}
