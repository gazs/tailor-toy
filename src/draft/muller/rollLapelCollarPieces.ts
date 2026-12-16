/**
 * The roll lapel collar's pieces: the two-button jacket's body as it is, its basic collar
 * as the **felt under collar** (*"Trace a copy of the basic collar pattern for the under
 * collar"*), and the two pieces of the upper collar — the fall and the stand cut off it.
 * Net, as every Müller pattern; steps 5 and 6's corner fold and allowances are making up.
 */

import { runLength, trimRun } from '../../geom/arclen';
import { apply, applyToPath, fromRotateAbout } from '../../geom/mat';
import type { Mat } from '../../geom/types';
import { lineRun, reverseRun } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import type { SeamFigure, SeamTuning } from '../figures';
import { figureIn } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import { dist } from '../bookGeometry';
import type { MullerJacketMeasures } from './basicJacket';
import { crossing } from './twoButtonJacket';
import { draftMullerTwoButtonAnnotations } from './twoButtonJacketAnnotations';
import { frontVariationPieces, type DraftedMullerTwoButtonPieces } from './twoButtonJacketPieces';
import { collarOuterEdge, frontEdge, MULLER_TWO_BUTTON_FIGURES } from './twoButtonJacketSeams';
import {
  EDGE_NOTCH,
  MULLER_ROLL_COLLAR_EXAMPLE_MEASURES,
  draftMullerRollCollar,
  onTheCollar,
  turnedOuter,
  type MullerRollCollarPointId,
  type MullerRollCollarPoints,
} from './rollLapelCollar';

/**
 * Step 4's *"take out 2 mm to 3 mm at the collar seam so that the seam has to be stretched
 * later"*: how far the wedge out of the upper collar is open at its seamline.
 */
export const SEAM_TAKEN_OUT: SeamFigure = {
  key: 'seamTakenOut', label: 'taken out of the upper collar’s seam', value: 0.25, min: 0.2, max: 0.3, step: 0.01, unit: 'cm', basis: 'guessed',
  why: 'Müller p. 130 gives 2–3 mm and does not close the range; fig. 4 draws 0.29. The middle of the range.',
};

/**
 * Where fig. 4 takes the wedge out: 6.3 cm along the seamline from the centre back, on a
 * seamline of 15.60, so 0.40 of the way. READ, as a share of the seamline: the page's
 * collar is not this one. The wedge runs parallel to the centre back (drawn 4.5° off it).
 */
export const WEDGE_ALONG_SEAM = 6.3 / 15.6;

export const MULLER_ROLL_COLLAR_FIGURES: readonly SeamFigure[] = [...MULLER_TWO_BUTTON_FIGURES, SEAM_TAKEN_OUT];

export interface DraftedMullerRollCollarPieces extends Omit<DraftedMullerTwoButtonPieces, 'points'> {
  readonly points: MullerRollCollarPoints;
}

/** Points moved by `by` times `w(q)`, `w` falling from 1 at one end of a run to 0 at the other. */
function taper(run: Path, by: Point, weight: (q: Point) => number): Path {
  const move = (q: Point): Point => ({ x: q.x + by.x * weight(q), y: q.y + by.y * weight(q) });
  return {
    start: move(run.start),
    segments: run.segments.map((s): Segment => (s.kind === 'line' ? { kind: 'line', to: move(s.to) } : { kind: 'cubic', c1: move(s.c1), c2: move(s.c2), to: move(s.to) })),
  };
}

/**
 * Where the fall turns over: off the seamline to the stand, as far above it as the page puts
 * the fold at each end — at the centre back, the stand's 1.5; at the front, the break on the
 * gorge, 1.1 above the seam's end — and in proportion between. GUESSED in between: the page
 * draws no roll line on the upper collar.
 */
function rollLine(seam: Path, p: MullerRollCollarPoints): Path {
  const pts = sampleRun(seam);
  const along = [0];
  for (let i = 1; i < pts.length; i += 1) along.push(along[i - 1]! + dist(pts[i - 1]!, pts[i]!));
  const total = along[along.length - 1]!;
  const [atCB, atFront] = [dist(p.upperCollarSeamCB, p.upperCollarFoldCB), dist(p.upperCollarSeamFront, p.gorgePoint)];
  // Toward the fall: the side the fold's centre-back end lies on.
  const [a, b] = [pts[0]!, pts[1]!];
  const side = Math.sign((b.x - a.x) * (p.upperCollarFoldCB.y - a.y) - (b.y - a.y) * (p.upperCollarFoldCB.x - a.x));
  const knots = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((k) => {
    const i = Math.min(pts.length - 2, along.findIndex((s) => s >= (k / 100) * total));
    const [q, r] = [pts[i]!, pts[i + 1]!];
    const l = dist(q, r);
    const d = atCB + (k / 100) * (atFront - atCB);
    return { x: q.x - (side * d * (r.y - q.y)) / l, y: q.y + (side * d * (r.x - q.x)) / l };
  });
  return { start: copy(p.upperCollarFoldCB), segments: lineRun([p.upperCollarFoldCB, ...knots, p.gorgePoint]) };
}

/** The upper collar's and the stand's edges, before the wedge comes out. */
export function rollCollarEdges(p: MullerRollCollarPoints, t?: SeamTuning): Record<string, Path> {
  const at = (id: MullerRollCollarPointId): Point => p[id];
  const basic = collarOuterEdge(p, t);
  const total = runLength(basic.start, basic.segments);
  // The basic outer edge from the collar's outer corner to the edge notch...
  const tipward = reverseRun(trimRun(basic.start, basic.segments, total - EDGE_NOTCH, 0));
  // ...redrawn to the corner moved out by the roll width, the move running out at the notch.
  const moved = { x: p.upperCollarTip.x - p.collarTipOut.x, y: p.upperCollarTip.y - p.collarTipOut.y };
  const span = dist(p.collarTipOut, p.collarEdgeNotch);
  const toNotch = taper(tipward, moved, (q) => Math.max(0, 1 - dist(q, p.collarTipOut) / span));
  const turned = turnedOuter(at);
  return {
    'upper collar seam': onTheCollar(at, 'upperCollarSeam', p.upperCollarSeamCB, p.upperCollarSeamFront),
    'upper collar gorge': { start: copy(p.upperCollarSeamFront), segments: lineRun([p.upperCollarSeamFront, p.lapelNotchOut]) },
    'upper collar edge': { start: copy(p.lapelNotchOut), segments: lineRun([p.lapelNotchOut, p.upperCollarTip]) },
    'upper collar outer': {
      start: copy(p.upperCollarTip),
      segments: [...toNotch.segments, ...turned.segments, { kind: 'line', to: copy(p.upperCollarOuter) }],
    },
    'upper collar centre back': { start: copy(p.upperCollarOuter), segments: lineRun([p.upperCollarOuter, p.upperCollarFoldCB, p.upperCollarSeamCB]) },
    'upper collar roll line': rollLine(onTheCollar(at, 'upperCollarSeam', p.upperCollarSeamCB, p.upperCollarSeamFront), p),
    'stand to collar': onTheCollar(at, 'standToCollar', p.upperCollarSeamCB, p.standFront),
    'stand front': { start: copy(p.standFront), segments: lineRun([p.standFront, p.standNeckFront]) },
    'stand neck': onTheCollar(at, 'standNeck', p.standNeckCB, p.standNeckFront),
    'stand centre back': { start: copy(p.standNeckCB), segments: lineRun([p.standNeckCB, p.upperCollarSeamCB]) },
  };
}

/**
 * Step 4's wedge, taken out: the upper collar cut from its seamline to its outer edge,
 * parallel to the centre back, and the front side swung about the cut's top until the cut
 * has closed by `SEAM_TAKEN_OUT` at the seam. The seamline comes out shorter by that much,
 * the outer edge as it was.
 */
function takeOutTheWedge(e: Record<string, Path>, p: MullerRollCollarPoints, t?: SeamTuning): Record<string, Path> {
  const seam = e['upper collar seam']!;
  const outer = e['upper collar outer']!;
  const seamLength = runLength(seam.start, seam.segments);
  const head = WEDGE_ALONG_SEAM * seamLength;
  const back = trimRun(seam.start, seam.segments, 0, seamLength - head);
  const foot = back.segments[back.segments.length - 1]!.to;
  const cb = { x: p.upperCollarOuter.x - p.upperCollarSeamCB.x, y: p.upperCollarOuter.y - p.upperCollarSeamCB.y };
  const pivot = crossing(sampleRun(outer), foot, { x: foot.x + cb.x, y: foot.y + cb.y });
  if (pivot === undefined) throw new Error('takeOutTheWedge: the cut does not reach the outer edge');
  const outerLength = runLength(outer.start, outer.segments);
  const toPivot = lengthTo(outer, pivot);
  const outerFront = trimRun(outer.start, outer.segments, 0, outerLength - toPivot);
  const outerBack = trimRun(outer.start, outer.segments, toPivot, 0);
  const seamFront = trimRun(seam.start, seam.segments, head, 0);
  const r = dist(pivot, foot);
  const close = figureIn(MULLER_ROLL_COLLAR_FIGURES, SEAM_TAKEN_OUT.key, t);
  const half = Math.asin(close / 2 / r);
  // Turned so the foot moves toward the centre back.
  const towardCB = { x: back.start.x - foot.x, y: back.start.y - foot.y };
  const v = { x: foot.x - pivot.x, y: foot.y - pivot.y };
  const sign = v.x * towardCB.y - v.y * towardCB.x > 0 ? 1 : -1;
  const swing = fromRotateAbout(pivot, sign * 2 * half);
  const moved = (path: Path): Path => applyToPath(swing, path);
  const front = moved(seamFront);
  return {
    ...e,
    'upper collar seam': { start: back.start, segments: [...back.segments, ...front.segments] },
    'upper collar gorge': moved(e['upper collar gorge']!),
    'upper collar edge': moved(e['upper collar edge']!),
    'upper collar outer': { start: moved(outerFront).start, segments: [...moved(outerFront).segments, ...outerBack.segments] },
    'upper collar roll line': swungBeyond(e['upper collar roll line']!, foot, pivot, p.upperCollarSeamFront, swing),
  };
}

/** A ruled run's points on `front`'s side of the line through `a` and `b`, moved by `m`. */
function swungBeyond(run: Path, a: Point, b: Point, front: Point, m: Mat): Path {
  const sideOf = (q: Point) => Math.sign((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x));
  const s = sideOf(front);
  const pts = [run.start, ...run.segments.map((g) => g.to)].map((q) => (sideOf(q) === s ? apply(m, q) : copy(q)));
  return { start: pts[0]!, segments: lineRun(pts) };
}

function sampleRun(run: Path): Point[] {
  const out: Point[] = [copy(run.start)];
  let from = run.start;
  for (const s of run.segments) {
    if (s.kind === 'line') out.push(copy(s.to));
    else for (let i = 1; i <= 40; i += 1) {
      const u = i / 40;
      const m = 1 - u;
      out.push({
        x: m * m * m * from.x + 3 * m * m * u * s.c1.x + 3 * m * u * u * s.c2.x + u * u * u * s.to.x,
        y: m * m * m * from.y + 3 * m * m * u * s.c1.y + 3 * m * u * u * s.c2.y + u * u * u * s.to.y,
      });
    }
    from = s.to;
  }
  return out;
}

/** How far along `run` its nearest approach to `q` is. */
function lengthTo(run: Path, q: Point): number {
  const pts = sampleRun(run);
  let best = 0;
  let bestD = Infinity;
  let s = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const l = dist(a, b);
    const u = l === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (l * l)));
    const d = Math.hypot(a.x + u * (b.x - a.x) - q.x, a.y + u * (b.y - a.y) - q.y);
    if (d < bestD) [bestD, best] = [d, s + u * l];
    s += l;
  }
  return best;
}

export function draftMullerRollCollarPieces(
  m: MullerJacketMeasures = MULLER_ROLL_COLLAR_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedMullerRollCollarPieces {
  const { points, d } = draftMullerRollCollar(m);
  const built = frontVariationPieces(
    points,
    { frontEdge: frontEdge(points), collarOuter: collarOuterEdge(points, tuning) },
    draftMullerTwoButtonAnnotations(points),
    tuning,
  );
  const own = takeOutTheWedge(rollCollarEdges(points, tuning), points, tuning);
  const edges = { ...built.edges, ...own };
  const upperRing: AllowedRing = {
    start: copy(own['upper collar gorge']!.start),
    stretches: [
      { segments: own['upper collar gorge']!.segments, by: 0 },
      { segments: own['upper collar edge']!.segments, by: 0 },
      { segments: own['upper collar outer']!.segments, by: 0 },
      { segments: own['upper collar centre back']!.segments, by: 0 },
      { segments: own['upper collar seam']!.segments, by: 0 },
    ],
  };
  const stand: AllowedRing = {
    start: copy(points.upperCollarSeamCB),
    stretches: [
      { segments: own['stand to collar']!.segments, by: 0 },
      { segments: own['stand front']!.segments, by: 0 },
      { segments: reverseRun(own['stand neck']!).segments, by: 0 },
      { segments: own['stand centre back']!.segments, by: 0 },
    ],
  };
  const under = built.rings['collar']!;
  const basic = built.pieces.find((piece) => piece.label === 'collar')!;
  const pieces: Piece[] = [
    ...built.pieces.filter((piece) => piece !== basic),
    makePiece(flipOutline(cutLine(upperRing)), { label: 'upper collar' }),
    makePiece(flipOutline(cutLine(stand)), { label: 'collar stand' }),
    makePiece(basic.path, { label: 'under collar' }),
  ];
  const { collar: _drop, ...body } = built.rings;
  const annotations: Annotation[] = built.annotations;
  return {
    ...built,
    pieces,
    // The stand before the upper collar: the Drape page places a piece off those placed before it.
    rings: { ...body, 'collar stand': flipRing(stand), 'upper collar': flipRing(upperRing), 'under collar': under },
    edges,
    annotations,
    points,
    d,
  };
}
