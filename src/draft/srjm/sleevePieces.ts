/**
 * The SRJM two-piece sleeve's edges, its two pieces, its joins and its cap ease.
 *
 * **Top sleeve**, walked from 9: the head over 7 to the crown top at 4, on over 8 down to
 * the underarm at 6; the forearm seam down the 0 line hollowed ½in at the elbow to 14;
 * the cuff back to 13; the hindarm up through 16 to 9.
 *
 * **Under sleeve**, walked from 18: the head — the coat's own underarm curve laid on from
 * 6 — then the same forearm seam, the cuff back to 12, the hindarm up through 17 to 18.
 * The two pieces share the forearm line as drafted, and the under sleeve's hindarm stands
 * 1, 1½ and 2in inside the top's.
 *
 * Allowance: ⅜in on the head and the two seams, the cuff net — *"sleeve length minus 3/8
 * seam"* is the seam at the head end, and nothing on the page turns a cuff.
 */

import { edgeLength } from '../../geom/arclen';
import { reverseRun, startTangent } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { buildAnnotations } from '../annotations';
import type { SeamTuning } from '../figures';
import { breakAcross, insetCorner, joinSides, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { copy, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import { buildRun, type SeamRun } from '../seams';
import { SRJM_SEAM_ALLOWANCE } from './srjmMeasures';
import { draftSrjmSleeve, type SrjmSleevePointId, type SrjmSleevePoints, type SrjmSleeveDerived } from './sleeve';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, type SrjmSleeveMeasures } from './sleeveMeasures';

const A = SRJM_SEAM_ALLOWANCE;
const PLUMB: Point = { x: 0, y: -1 };

type Run = SeamRun<SrjmSleevePointId>;

function dirTo(a: Point, b: Point): Point {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/** 9 → 7 → 4 → 8 → 6: the top sleeve's head. Level at the crown top; straight into the underarm. */
export function topHead(p: SrjmSleevePoints): Run {
  return buildRun(p, '9', [
    { kind: 'curve', to: '7', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: dirTo(p['5'], p['4']) }] },
    { kind: 'curve', to: '4', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } }] },
    { kind: 'curve', to: '8', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: dirTo(p['4'], p['1']) }] },
    { kind: 'curve', to: '6', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** *"Join 6-14 curve in at elbow 1/2 inch"* — plumb at the hollow, straight at both ends. Both pieces. */
export function forearm(p: SrjmSleevePoints): Run {
  return buildRun(p, '6', [
    { kind: 'curve', to: 'E', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    { kind: 'curve', to: '14', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** 13 → 16 → 9: the top sleeve's hindarm, *"complete back sleeve seam run"*. Plumb at 16, the seam's furthest point back. */
export function topHindarm(p: SrjmSleevePoints): Run {
  return buildRun(p, '13', [
    { kind: 'curve', to: '16', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    { kind: 'curve', to: '9', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/**
 * 18 → 6: the under sleeve's head — *"Complete your under-sleeve armhole using your side
 * body"*. The sidebody's underarm curve, 18S → 37 on the coat, used as a shaper: scaled
 * x and y apart so its ends land on 18 and 6, the way `plateTrace` scales a drawn run
 * between two drafted points. One scoop, steep off 18 and level into 6, which is what
 * the photograph draws and what an under sleeve's head is.
 */
export function underHead(p: SrjmSleevePoints, d: SrjmSleeveDerived): Run {
  const from = d.underarm.start;
  const last = d.underarm.segments[d.underarm.segments.length - 1]!;
  const to = last.kind === 'line' ? last.to : last.to;
  const sx = (p['6'].x - p['18'].x) / (to.x - from.x);
  const sy = (p['6'].y - p['18'].y) / (to.y - from.y);
  const map = (q: Point): Point => ({ x: p['18'].x + (q.x - from.x) * sx, y: p['18'].y + (q.y - from.y) * sy });
  const segments = d.underarm.segments.map((s): Segment =>
    s.kind === 'line' ? { kind: 'line', to: map(s.to) } : { kind: 'cubic', c1: map(s.c1), c2: map(s.c2), to: map(s.to) },
  );
  return buildRun(p, '18', [{ kind: 'placed', to: '6', segments }]);
}

/** 12 → 17 → 18: the under sleeve's hindarm, *"through 18-12"*. */
export function underHindarm(p: SrjmSleevePoints): Run {
  return buildRun(p, '12', [
    { kind: 'curve', to: '17', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    { kind: 'curve', to: '18', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

export function srjmSleeveEdges(p: SrjmSleevePoints, d: SrjmSleeveDerived): Record<string, Path> {
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  const line = (from: SrjmSleevePointId, to: SrjmSleevePointId): Path => asPath(buildRun(p, from, [{ kind: 'line', to }]), p[from]);
  return {
    'top sleeve head': asPath(topHead(p), p['9']),
    'top sleeve forearm': asPath(forearm(p), p['6']),
    'top sleeve cuff': line('14', '13'),
    'top sleeve hindarm': asPath(topHindarm(p), p['13']),
    'under sleeve head': asPath(underHead(p, d), p['18']),
    'under sleeve forearm': asPath(forearm(p), p['6']),
    'under sleeve cuff': line('14', '12'),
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

export function draftSrjmSleevePieces(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES, t?: SeamTuning): DraftedSrjmSleeve {
  const { points: p, derived: d } = draftSrjmSleeve(m, t);
  const edges = srjmSleeveEdges(p, d);
  const e = (name: string): Path => edges[name]!;
  const top: AllowedRing = {
    start: copy(p['9']),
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
      { segments: e('under sleeve head').segments, by: A },
      { segments: e('under sleeve forearm').segments, by: A },
      { segments: e('under sleeve cuff').segments, by: 0 },
      { segments: e('under sleeve hindarm').segments, by: A },
    ],
  };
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
    labelled: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'],
    guides: [
      ['3', '14'], // the 0 line, "square out from 0 up and down"
      ['3', '4'], // the crown line
      ['2', '5'], // the 2 line
      ['11', '15'], // the elbow line
      ['4', '10'], // 4 squared down to 10
      ['14', '13'], // the cuff line
    ],
    sweeps: [
      ['1', '4'], // the front armhole swung
      ['4', '5'], // the back armhole swung
      ['4', '1'], // the chord 8 is squared out from
      ['5', '4'], // the chord 7 is squared out from
      ['13', '5'], // "Join 13-5" — the hindarm's guide, 15 on it
    ],
  });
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
  const { points: p, edges } = draftSrjmSleevePieces(m);
  const e = (name: string): Path => edges[name]!;
  const inTheTop: Point = { x: p['16'].x / 2, y: p['11'].y };
  const inTheUnder: Point = { x: p['17'].x / 2, y: p['11'].y };
  const corner = (side: JoinSide, body: Point, crossing: Path, crossingBy: number): JoinSide => ({
    ...side,
    body,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), A, crossingBy),
  });
  // Both taken at the underarm, 6, the end the heads cross — the two forearm edges are one
  // drafted line, so the corners coincide by construction.
  const forearm = joinSides({ onto: e('top sleeve forearm'), moving: e('under sleeve forearm') });
  const forearmSeam: JoinDef = (() => {
    const onto = corner(forearm.onto, inTheTop, reverseRun(e('top sleeve head')), A);
    const moving = corner(forearm.moving, inTheUnder, reverseRun(e('under sleeve head')), A);
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve head crosses here',
      overlap: { by: 2 * A, ontoAllowance: A, toward: flipPoint(inTheTop) },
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
  // The forearm is ONE drafted line for both pieces, so the two bodies lie on the same side
  // of it and the sewn-and-opened check has nothing to open — withheld; the hindarm, a
  // stated inch apart at the cuff, is the join the panel shows.
  void forearmSeam;
  return { hindarmSeam };
}
