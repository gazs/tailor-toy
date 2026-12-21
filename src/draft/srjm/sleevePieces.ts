/**
 * The SRJM two-piece sleeve's edges, its two pieces, its joins and its cap ease.
 *
 * **Top sleeve**, walked from 5: the head over 7 to the crown top at 4, on over 8 down to
 * the underarm at 6; the forearm seam along 6–14 hollowed ½in at the elbow to 14;
 * the cuff back to 13; the hindarm up through 16 to 5.
 *
 * **Under sleeve**, walked from 18: step to 18S, head to SUF, step to 0,
 * forearm through EU to UH, cuff to 12, hindarm through 17 back to 18.
 *
 * Allowance: ⅜in on the head and the two seams, the cuff net — *"sleeve length minus 3/8
 * seam"* is the seam at the head end, and nothing on the page turns a cuff.
 */

import { lerp } from '../../geom/vec';
import { along, dist, rayMeetsLine } from '../bookGeometry';
import { edgeLength, trimRun } from '../../geom/arclen';
import { closestOnSegment, segmentIntersect } from '../../geom/intersect';
import { endTangent, flatten, reverseRun, startTangent } from '../../geom/path';
import { cubicDerivative, evalCubic } from '../../geom/bezier';
import { applyToPath, fromTranslate } from '../../geom/mat';
import { shapeBetween } from '../../geom/shaper';
import { splitRunAt } from '../../geom/split';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { insetStretches } from '../../geom/offset';
import { cutLine, type AllowedRing } from '../allowances';
import { buildAnnotations } from '../annotations';
import type { SeamTuning } from '../figures';
import { breakAcross, insetCorner, carriedAcross, joinSideAtTangent, joinSides, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { copy, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import { buildRun, type SeamRun } from '../seams';
import { draftSrjmJacketPieces } from './jacketPieces';
import { SRJM_SEAM_ALLOWANCE } from './srjmMeasures';
import { crownSegments, forearm, underHindarm, draftSrjmSleeve, type SrjmSleevePointId, type SrjmSleevePoints, type SrjmSleeveDerived } from './sleeve';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, type SrjmSleeveMeasures } from './sleeveMeasures';

const A = SRJM_SEAM_ALLOWANCE;
export { forearm, underHindarm } from './sleeve';

type Run = SeamRun<SrjmSleevePointId>;

export function topHead(p: SrjmSleevePoints): Run {
  return buildRun(p, '5', [{ kind: 'placed', to: '6', segments: crownSegments(p) }]);
}

/** 13 → 16 → 5: the top sleeve's hindarm, *"complete back sleeve seam run"*. Plumb at 16, the seam's furthest point back. */
export function topHindarm(p: SrjmSleevePoints): Run {
  return buildRun(p, '13', [
    { kind: 'curve', to: '16', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    { kind: 'curve', to: '5', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/**
 * Place the sidebody at true size with 37 on 0.
 * Use the line of sight from 18S to find where to pick up the sidebody sweep.
 * Carry the crown direction across each seam before blending into the guide.
 */
export function underHead(p: SrjmSleevePoints, d: SrjmSleeveDerived, head = topHead(p)): Run {
  const end = d.underarm.segments.at(-1)!.to;
  const shift = fromTranslate(p['0'].x - end.x, p['0'].y - end.y);
  const guide = applyToPath(shift, { start: d.underarm.start, segments: [...d.underarm.segments] });
  // Carry the top cap across the two forearms, as on the 1938 reefer.
  // Retain the sidebody sweep until the last two seam widths and turn
  // up to SUF on the tangent the top cap requires when opened.
  const finish = (segments: Path['segments']): Run => {
    const sweep = trimRun(p['18S'], segments, 0, 2 * A);
    const a = sweep.segments.at(-1)!.to, b = p.SUF;
    const tangent = carriedAcross(endTangent(p['5'], head.segments),
      startTangent(p['6'], forearm(p).segments), startTangent(p['0'], forearm(p, 'under').segments));
    const control = rayMeetsLine(a, endTangent(sweep.start, sweep.segments), b, { x: b.x + tangent.x, y: b.y + tangent.y });
    const turn = { kind: 'cubic' as const, c1: lerp(a, control, 2 / 3), c2: lerp(b, control, 2 / 3), to: b };
    return buildRun(p, '18S', [{ kind: 'placed', to: 'SUF', segments: [...sweep.segments, turn] }]);
  };
  const from = p['18S'];
  const reverse = (v: Point) => ({ x: -v.x, y: -v.y });
  const leave = carriedAcross(
    reverse(startTangent(p['5'], head.segments)),
    reverse(endTangent(p['13'], topHindarm(p).segments)),
    reverse(endTangent(p['12'], underHindarm(p).segments)),
  );
  const joinGuide = (point: Point, after: Path['segments']) => {
    const lead = shapeBetween(from, point, [
      { kind: 'tangent', end: 'start', dir: leave },
      { kind: 'tangent', end: 'end', dir: startTangent(point, after) },
    ], { allowInflection: true });
    if (!lead.report.converged) throw new Error('SRJM sleeve: cannot join 18S to the sidebody at 0');
    return finish([...lead.segments, ...after]);
  };
  for (const [segIndex, seg] of guide.segments.entries()) {
    if (seg.kind !== 'cubic') continue;
    const p0 = segIndex === 0 ? guide.start : guide.segments[segIndex - 1]!.to;
    const curve = { p0, c1: seg.c1, c2: seg.c2, p3: seg.to };
    const cross = (t: number) => {
      const q = evalCubic(curve, t);
      const v = cubicDerivative(curve, t);
      return (q.x - from.x) * v.y - (q.y - from.y) * v.x;
    };
    if (cross(0) > 0 || cross(1) < 0) continue;
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (cross(mid) < 0) lo = mid;
      else hi = mid;
    }
    const { point, after } = splitRunAt(guide, { segIndex, t: (lo + hi) / 2 });
    return joinGuide(point, after);
  }
  // When the tangent falls outside the template, retain its lower sweep.
  const tail = trimRun(guide.start, guide.segments, Math.max(0, edgeLength(guide) - 3), 0);
  return joinGuide(tail.start, tail.segments);
}

export function srjmSleeveEdges(p: SrjmSleevePoints, d: SrjmSleeveDerived): Record<string, Path> {
  const head = topHead(p);
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  const line = (from: SrjmSleevePointId, to: SrjmSleevePointId): Path => asPath(buildRun(p, from, [{ kind: 'line', to }]), p[from]);
  return {
    'top sleeve head': asPath(head, p['5']),
    'top sleeve forearm': asPath(forearm(p), p['6']),
    'top sleeve cuff': line('14', '13'),
    'top sleeve hindarm': asPath(topHindarm(p), p['13']),
    'under hindarm notch': line('18', '18S'),
    'under sleeve head': asPath(underHead(p, d, head), p['18S']),
    'under forearm step': line('SUF', '0'),
    'under sleeve forearm': asPath(forearm(p, 'under'), p['0']),
    'under sleeve cuff': line('UH', '12'),
    'under sleeve hindarm': asPath(underHindarm(p), p['12']),
  };
}

export interface DraftedSrjmSleeve {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: SrjmSleevePoints;
  readonly derived: SrjmSleeveDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

function sleeveRings(p: SrjmSleevePoints, edges: Record<string, Path>) {
  const e = (name: string): Path => edges[name]!;
  const top: AllowedRing = {
    start: copy(p['5']),
    stretches: [
      { segments: e('top sleeve head').segments, by: A },
      { segments: e('top sleeve forearm').segments, by: A },
      { segments: e('top sleeve cuff').segments, by: 0 },
      { segments: e('top sleeve hindarm').segments, by: A },
    ],
  };
  const under: AllowedRing = {
    start: copy(p['18']),
    stretches: [
      // Both steps are net.
      { segments: e('under hindarm notch').segments, by: 0 },
      { segments: e('under sleeve head').segments, by: A },
      { segments: e('under forearm step').segments, by: 0 },
      { segments: e('under sleeve forearm').segments, by: A },
      { segments: e('under sleeve cuff').segments, by: 0 },
      { segments: e('under sleeve hindarm').segments, by: A },
    ],
  };
  return { top, under };
}

// Work from the cuff towards the head. Extend along the tangent so that
// the original construction points and the shape through the elbow stay put.
function atCuff(edge: Path, extra: number): Path {
  if (extra <= 0) return trimRun(edge.start, edge.segments, -extra, 0);
  const v = startTangent(edge.start, edge.segments);
  const start = along(edge.start, { x: edge.start.x + v.x, y: edge.start.y + v.y }, -extra);
  return { start, segments: [{ kind: 'line', to: edge.start }, ...edge.segments] };
}

// The pencil crosses inside 5 and 18 are the stitching intersections.
// True the step along its bearing, then walk both seams to the net cuff.
function trueSleeve(p: SrjmSleevePoints, d: SrjmSleeveDerived, edges: Record<string, Path>) {
  const top = sewnEdges(flipRing(sleeveRings(p, edges).top));
  const hindLength = edgeLength(top[3]!), foreLength = edgeLength(top[1]!);
  const pitch = top[0]!.start;
  const back = edges['under sleeve hindarm']!, front = reverseRun(edges['under sleeve forearm']!);
  const step = p['18S'];
  let reach = dist(step, p['18']), hind = 0, fore = 0;
  const head = topHead(p);
  for (let i = 0; i < 24; i++) {
    const sewn = sewnUnderSleeve(flipRing(sleeveRings(p, edges).under));
    const rise = sewn.head.start.y - pitch.y;
    const backShort = hindLength - edgeLength(sewn.hindarm);
    const frontShort = foreLength - edgeLength(sewn.forearm);
    if (Math.max(Math.abs(rise), Math.abs(backShort), Math.abs(frontShort)) < 0.0001) return;
    // Raising the pitch also lengthens the walk. Only take the balance
    // at the cuff. Dampen the step adjustment on steep underarm curves.
    reach += 0.4 * rise;
    hind += backShort - rise;
    fore += frontShort;
    p['18S'] = along(p['18'], step, reach);
    edges['under hindarm notch'] = { start: p['18'], segments: [{ kind: 'line', to: p['18S'] }] };
    edges['under sleeve head'] = { start: p['18S'], segments: [...underHead(p, d, head).segments] };
    const rear = atCuff(back, hind), forward = atCuff(front, fore);
    edges['under sleeve cuff'] = { start: forward.start, segments: [{ kind: 'line', to: rear.start }] };
    edges['under sleeve hindarm'] = rear;
    edges['under sleeve forearm'] = reverseRun(forward);
  }
  throw new Error('SRJM sleeve: cannot true the sleeve sewing lines');
}

export function draftSrjmSleevePieces(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES, t?: SeamTuning): DraftedSrjmSleeve {
  const { points: p, derived: d } = draftSrjmSleeve(m, t);
  const edges = srjmSleeveEdges(p, d);
  trueSleeve(p, d, edges);
  const { top, under } = sleeveRings(p, edges);
  return {
    pieces: [
      makePiece(flipOutline(cutLine(top)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(top), 'undersleeve': flipRing(under) },
    annotations: draftSrjmSleeveAnnotations(p),
    points: p,
    derived: d,
    edges,
  };
}

export function draftSrjmSleeveAnnotations(p: SrjmSleevePoints): Annotation[] {
  return buildAnnotations(p, {
    labelled: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', 'SUF', 'EU', 'UH'],
    guides: [
      ['3', 'E'], // the 0 line
      ['0', '6'], // ½in forward from 0
      ['6', '14'], // square down with dotted line
      ['3', '4'], // the crown line
      ['2', '5'], // the 2 line
      ['11', '16'], // the elbow line
      ['4', '10'], // sleeve length guide
      ['14', '13'], // the cuff line
    ],
    sweeps: [
      ['1', '4'], // the front armhole swung
      ['4', '5'], // the back armhole swung
      ['13', '5'], // "Join 13-5" — the hindarm's guide, 15 on it
    ],
  });
}

// Walk an open sewing line to the perpendicular projection of a cut-line mark.
// The rings use viewer coordinates, while the numbered points are y-up.
function walkToMark(edge: Path, mark: Point): number {
  const pts = flatten(edge, 0.0005);
  const target = flipPoint(mark);
  let nearest = Infinity, walked = 0, at = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const hit = closestOnSegment(a, b, target);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (hit.dist < nearest) {
      nearest = hit.dist;
      at = walked + length * hit.t;
    }
    walked += length;
  }
  return at;
}

// Walk between sewing-line intersections. Offsetting an isolated hindarm
// leaves it running past the head seam, especially at the acute corner at 18.
function sewnEdges(ring: AllowedRing): Path[] {
  const inset = insetStretches(ring.start, ring.stretches);
  let start = inset.start;
  return inset.stretches.map(({ segments }) => {
    const edge = { start, segments: [...segments] };
    start = segments.at(-1)?.to ?? start;
    return edge;
  });
}

// The two offsets cross inside each allowance step. As in the sewing plan, remove the
// loop around the net step. Keep the same intersections for display and walk.
export function sewnUnderSleeve(ring: AllowedRing) {
  const edges = sewnEdges(ring);
  const head = flatten(edges[1]!, 0.0001);
  const forearm = flatten(edges[3]!, 0.0001);
  const hindarm = flatten(edges[5]!, 0.0001);
  function meet(a: Point[], b: Point[]) {
    for (let i = a.length - 1; i > 0; i--) {
      for (let j = 1; j < b.length; j++) {
        const hit = segmentIntersect(a[i - 1]!, a[i]!, b[j - 1]!, b[j]!);
        if (!hit) continue;
        a.splice(i, a.length - i, hit);
        b.splice(0, j, hit);
        return;
      }
    }
    throw new Error('SRJM: sewing lines do not meet at the undersleeve notch');
  }
  meet(hindarm, head);
  meet(head, forearm);
  const path = (points: Point[]): Path => ({
    start: points[0]!, segments: points.slice(1).map(to => ({ kind: 'line', to })),
  });
  const outline = path([...head, ...forearm.slice(1), ...hindarm]);
  return { outline, head: path(head), forearm: path(forearm), hindarm: path(hindarm) };
}

/** Walk the same mitred lines shown on the pattern, excluding the scye steps.
 * The fitting room matches the top sleeve to the scye above the two pitches.
 * Splitting at 4 also shows where the crown stands against the shoulder.
 */
export function srjmSleeveWalk(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES) {
  const sleeve = draftSrjmSleevePieces(m);
  const coat = draftSrjmJacketPieces(m);
  const top = sewnEdges(sleeve.rings.topsleeve!);
  const under = sewnUnderSleeve(sleeve.rings.undersleeve!);
  const back = sewnEdges(coat.rings.back!)[2]!;
  const side = sewnEdges(coat.rings.sidebody!)[1]!;
  const front = sewnEdges(coat.rings.forepart!)[1]!;
  const armhole = edgeLength(back) + edgeLength(side) + edgeLength(front);
  const cap = edgeLength(top[0]!) + edgeLength(under.head);
  const backUpper = walkToMark(back, coat.points['13']);
  const frontUpper = walkToMark(front, coat.points.FP);
  const backCap = walkToMark(top[0]!, sleeve.points['4']);
  return {
    armhole, cap, ease: cap - armhole,
    backEase: backCap - backUpper,
    frontEase: edgeLength(top[0]!) - backCap - frontUpper,
    underEase: edgeLength(under.head) - (armhole - backUpper - frontUpper),
    forearm: { top: edgeLength(top[1]!), under: edgeLength(under.forearm) },
    hindarm: { top: edgeLength(top[3]!), under: edgeLength(under.hindarm) },
  };
}

/** *"Then double check your armhole circumference measurement."* — the two heads against the coat's armhole. */
export function srjmSleeveCapEase(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES): {
  readonly topHead: number;
  readonly underHead: number;
  readonly cap: number;
  readonly armhole: number;
  readonly easePercent: number;
} {
  const { edges, derived } = draftSrjmSleevePieces(m);
  const topHead = edgeLength(edges['top sleeve head']!);
  const underHead = edgeLength(edges['under sleeve head']!);
  const cap = topHead + underHead;
  return { topHead, underHead, cap, armhole: derived.armhole, easePercent: (100 * (cap - derived.armhole)) / derived.armhole };
}

export function srjmSleeveJoins(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES): Joins {
  const { points: p, edges, rings } = draftSrjmSleevePieces(m);
  const e = (name: string): Path => edges[name]!;
  const inTheTop: Point = { x: p['16'].x / 2, y: p['11'].y };
  const inTheUnder: Point = { x: p['17'].x / 2, y: p['11'].y };
  const corner = (side: JoinSide, body: Point, crossing: Path, crossingBy: number): JoinSide => ({
    ...side,
    body,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), A, crossingBy),
  });
  // The top head ends at 6 and the under head at SUF. Align the actual
  // stitching intersections, including the loop trimmed at the UF step.
  const forearmSeam: JoinDef = (() => {
    const onto = corner(joinSideAtTangent(e('top sleeve forearm')), inTheTop, reverseRun(e('top sleeve head')), A);
    const moving = { ...joinSideAtTangent(e('under sleeve forearm')), body: inTheUnder, inset: flipPoint(sewnUnderSleeve(rings.undersleeve!).forearm.start) };
    // The trimmed crossing lies partway down the curved offset. Measure
    // its projection on the opening normal just as the reefer does.
    const { at, along, inset } = moving;
    const lap = Math.abs((inset.x - at.x) * along.y - (inset.y - at.y) * along.x) / Math.hypot(along.x, along.y);
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve head crosses here',
      overlap: { by: A + lap, ontoAllowance: A, toward: flipPoint(inTheTop) },
      breakDeg: breakAcross(e('top sleeve head'), reverseRun(e('under sleeve head')), sewnFlat(onto, moving)),
    };
  })();
  // Taken at the cuff, 13 and 12 — the end the cuff crosses, and the one end where the
  // two hindarms are drafted a stated inch apart.
  const hindarm = joinSides({ onto: e('top sleeve hindarm'), moving: e('under sleeve hindarm') });
  const hindarmSeam: JoinDef = (() => {
    const onto = corner(hindarm.onto, inTheTop, reverseRun(e('top sleeve cuff')), 0);
    const moving = corner(hindarm.moving, inTheUnder, reverseRun(e('under sleeve cuff')), 0);
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the cuff crosses here',
      overlap: { by: 2 * A, ontoAllowance: A, toward: flipPoint(inTheTop) },
      breakDeg: breakAcross(reverseRun(e('top sleeve cuff')), e('under sleeve cuff'), sewnFlat(onto, moving)),
    };
  })();
  return { forearmSeam, hindarmSeam };
}
