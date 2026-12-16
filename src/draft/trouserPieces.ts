/**
 * What is true of **every** trouser, as against what each diagram says.
 *
 *   **here**   what a tailor knows about trousers before opening the book: an inseam
 *              ruled to the knee and faired into the fork, a side seam that takes the
 *              hip on the way past. One claim is on thinner evidence than the rest —
 *              that the leg is dead straight below the knee; see `sideSeamRun`.
 *   **there**  (each draft's own `…TrouserPieces.ts`) what *this* diagram says and how
 *              it was read: which point is the knee, whether the top edge is level,
 *              where the fullness goes.
 *
 * If correcting a misreading of one book page would change it, it belongs in that
 * draft's file; if getting it wrong would spoil every trouser, here. One rung further
 * out, `pieces.ts` holds what is true of every garment's pieces — the y-up/y-down
 * boundary, mirror joins, a dart's mouth — so a waistcoat never imports from a file
 * named for trousers (`docs/mistakes.md` §19). The same split runs through
 * `seatSeam.ts` and `trouserModule.ts`.
 */

import { flatten, reverseRun } from '../geom/path';
import { closestOnPolyline } from '../geom/intersect';
import { shapeBetween } from '../geom/shaper';
import type { Path, Point, Segment } from '../geom/types';
import type { OffsetStretch } from '../geom/offset';
import { add, dot, normalize, scale, sub } from '../geom/vec';
import { TROUSER_ALLOWANCES } from './allowances';
import type { DraftPoints } from './engine';
import { foldBack, foldBackDepth, type FoldedBack } from './foldBack';
import { joinSides, type JoinEdges, type JoinSide } from './joins';
import { copy, mirrorCrossingEdges, mirrorJoinSides, type DraftedSeams } from './pieces';
import { buildRun, runFrom, type SeamRun, type Stretch } from './seams';
import type { SeatSeam } from './seatSeam';

// ---------------------------------------------------------------------------
// THE SEAMS EVERY TROUSER HAS
// ---------------------------------------------------------------------------

/**
 * How far the side seam stands off the straight line from the waist to the seat
 * line, at its fullest.
 *
 * The hip. An eighth of an inch over eight inches of run — small enough to be hard
 * to see against a rule, and the difference between a trouser that hangs and one
 * that grips. Both pieces get the same, because they are sewn to each other along
 * it, and every draft gets the same, because none of the books states a figure and
 * quietly differing on it would be worse than agreeing on a guess.
 */
export const HIP_FULLNESS = 0.125;

/**
 * An inseam, from the bottom line up through the knee to the fork.
 *
 * Rule from the hem to the knee, then one gentle curve into the fork. That is how
 * it is drawn, and it is what the geometry wants: the lean below the knee and the
 * lean above it differ by well under a degree on the drafts that use it, so there is
 * nothing to fair out down there, and everything worth shaping happens on the run
 * into the crotch.
 *
 * It arrives **flat** — curvature run out to nothing — so the seat seam can cross
 * it square without either seam kinking. `seatSeam.ts` is the other half of that
 * bargain.
 *
 * `shaped` replaces the knee-to-fork stretch with a run already drawn by an
 * instrument — a placed portion of one of the tailor's long curve sticks
 * (`curveStick.ts`), which is how the tailor draws this stretch: *"you can use long
 * curve 1 and long curve 2."* The segments must run knee → fork and land on both
 * exactly, which a placed portion does by construction. Which shaper, which interval
 * and which face are the draft's declared choice.
 */
export function inseamRun<Id extends string>(
  p: DraftPoints<Id>,
  hemEnd: Id,
  knee: Id,
  fork: Id,
  shaped?: readonly Segment[],
): SeamRun<Id> {
  if (!shaped) {
    return buildRun(p, hemEnd, [
      { kind: 'line', to: knee },
      { kind: 'curve', to: fork, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    ]);
  }
  const line: Segment[] = [{ kind: 'line', to: copy(p[knee]) }];
  const spans = [...shaped];
  return {
    from: hemEnd,
    segments: [...line, ...spans],
    stretches: [
      { to: knee, segments: line },
      { to: fork, segments: spans },
    ],
  };
}

/**
 * A side seam, from the waist corner down past the seat line to the bottom.
 *
 * Both pieces use this, because they are sewn to each other along it, and only the
 * top of the run differs — the topside carries a point on the fork line that the
 * underside has no equivalent of.
 *
 * **Where the run carries a fork-line point** (the topside), it is one shape aimed at
 * the drafted points rather than threaded through them: `aimedHip`. The cutter has the
 * shape in mind and aims it at the points; where a set of measures puts a point off
 * that shape, the curve misses it rather than bending to reach it.
 *
 * **Where it does not** (the underside), it is drawn in three moves, as on the board:
 *
 * 1. **The hip.** Straight off the waist corner, building to `HIP_FULLNESS` at its
 *    fullest, still curving as it reaches the seat line.
 * 2. **Round the seat** — present only with a fork point and a placed hip (below).
 *    Carrying on from that, and running the curve out to nothing by the fork line.
 * 3. **The leg.** A short settling stretch onto the knee, and then the straight rule
 *    from the knee to the bottom.
 *
 * Either way, knee-to-bottom is a **line segment** on both pieces, so the two are not
 * merely similar down there but identical — which is what being sewn together
 * requires.
 *
 * **It is the straight-legged drafts' reading, not "trousers".** A fuller leg does not
 * take this run at all: MTOC's plus-fours is a **bag** below the small, running very nearly
 * plumb for most of the drop and then turning in hard to a hem gathered into a garter. A
 * draft that needs another shape writes its own — `mtoc/plusFoursTrouserPieces.ts` does,
 * and its header says what it pins the shape by.
 *
 * `outward` is a landmark well outside the seam rather than a sign; see
 * `outwardFrom` for why that matters.
 *
 * `shaped` replaces any of the three moves with a stretch already drawn by an
 * instrument — a placed portion of one of the tailor's long curve sticks
 * (`curveStick.ts`), the same substitution `inseamRun` takes for the leg. Each
 * portion must run between that stretch's own two drafted points, which a
 * placed portion does by construction; which shaper, which interval and which
 * face are the draft's declared choice, made against its plate's ink, and the
 * joins between placed stretches are the draft's tests' to hold. A run given any
 * placed stretch keeps the three moves, fork point or not: the lay is the tailor's.
 */
export function sideSeamRun<Id extends string>(
  p: DraftPoints<Id>,
  run: { readonly waist: Id; readonly seat: Id; readonly fork?: Id; readonly knee: Id; readonly bottom: Id },
  outward: Point,
  shaped: {
    readonly hip?: readonly Segment[];
    readonly forkLine?: readonly Segment[];
    readonly leg?: readonly Segment[];
  } = {},
): SeamRun<Id> {
  if (run.fork !== undefined && !shaped.hip && !shaped.forkLine && !shaped.leg) {
    return buildRun(p, run.waist, [
      { kind: 'placed', to: run.knee, segments: aimedHip(p, { ...run, fork: run.fork }, outward) },
      { kind: 'line', to: run.bottom },
    ]);
  }
  const hip: Stretch<Id> = shaped.hip
    ? { kind: 'placed', to: run.seat, segments: shaped.hip }
    : {
        kind: 'curve',
        to: run.seat,
        shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: HIP_FULLNESS, toward: outward }],
      };

  const forkLine: Stretch<Id>[] =
    run.fork !== undefined
      ? [
          shaped.forkLine
            ? { kind: 'placed', to: run.fork, segments: shaped.forkLine }
            : { kind: 'curve', to: run.fork, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
        ]
      : [];

  const leg: Stretch<Id>[] = [
    shaped.leg
      ? { kind: 'placed', to: run.knee, segments: shaped.leg }
      : {
          kind: 'curve',
          to: run.knee,
          shape: [
            { kind: 'smooth', end: 'start' },
            { kind: 'tangent', end: 'end', dir: sub(p[run.bottom], p[run.knee]) },
          ],
          // The knee lies a whisper INSIDE the chord above it, so settling onto the
          // straight run really does take a trace of an S. Forbidding it here would not
          // straighten the seam; it would only refuse to draw it.
          opts: { allowInflection: true },
        },
    { kind: 'line', to: run.bottom },
  ];

  return buildRun(p, run.waist, [hip, ...forkLine, ...leg]);
}

/**
 * The topside side seam from the waist corner to the knee, as one shape aimed at the
 * seat-line and fork-line points.
 *
 * A side seam fits over a leg, so its shape is the same on every trouser: straight off
 * the waist corner, one convex hip out to a **widest point**, where the seam stands
 * square to the seat line, then in towards the knee, arriving on the straight rule below
 * it with no curvature step anywhere. The widest point is at or above the fork line: a
 * seam still widening below it is a bulge over the thigh.
 *
 * Hit exactly: the waist corner and the knee (and the bottom, below), which are sewn
 * corners or shared with the underside. **Aimed at**: the seat and fork points. The
 * widest point is placed so the curve passes as close to both as the shape allows —
 * through them when the measures permit, as they usually do, and missing by the least
 * when they do not (the CPG 19th normal's 6, a ¼in inside 5, is the case).
 *
 * Two stretches meeting at the widest point Q: waist → Q, flat at the waist and square
 * at Q, with no inflection (the hip is one bow); Q → knee, leaving square with Q's own
 * curvature and arriving along the knee rule, where the knee lying a whisper inside the
 * chord asks for a trace of an S.
 */
function aimedHip<Id extends string>(
  p: DraftPoints<Id>,
  run: { readonly waist: Id; readonly seat: Id; readonly fork: Id; readonly knee: Id; readonly bottom: Id },
  outward: Point,
): Segment[] {
  const out = normalize(sub(outward, p[run.seat]));
  const square = { x: -out.y, y: out.x };
  const down = dot(square, sub(p[run.knee], p[run.fork])) > 0 ? square : scale(square, -1);
  const kneeRule = sub(p[run.bottom], p[run.knee]);
  const heightAbove = (q: Point): number => -dot(sub(q, p[run.fork]), down);
  const widthOut = (q: Point): number => dot(sub(q, p[run.fork]), out);
  const top = heightAbove(p[run.waist]);

  // Q as (how far out of the fork point, how far above the fork line).
  const shape = (u: number, h: number): Segment[] | undefined => {
    const q = add(add(p[run.fork], scale(out, u)), scale(down, -h));
    try {
      const hip = shapeBetween(p[run.waist], q, [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: down }]);
      if (!hip.report.converged) return undefined;
      const leg = shapeBetween(q, p[run.knee], [
        { kind: 'tangent', end: 'start', dir: down },
        { kind: 'curvature', end: 'start', kappa: hip.report.k1 / hip.report.length },
        { kind: 'tangent', end: 'end', dir: kneeRule },
      ], { allowInflection: true });
      if (!leg.report.converged) return undefined;
      return [...hip.segments, ...leg.segments];
    } catch {
      return undefined;
    }
  };
  const miss = (segments: readonly Segment[]): number => {
    const pts = flatten({ start: p[run.waist], segments }); // the waist→knee walk; flatten drops the closing chord
    return closestOnPolyline(pts, p[run.seat]).dist ** 2 + closestOnPolyline(pts, p[run.fork]).dist ** 2;
  };

  // Start from the fuller of the two points, halfway up to the seat line, and walk
  // downhill with a shrinking step. Q stays between the fork line and just under the
  // waist.
  let u = Math.max(0, widthOut(p[run.seat]));
  let h = heightAbove(p[run.seat]) / 2;
  let best = shape(u, h);
  if (!best) throw new Error(`aimedHip: no hip from ${run.waist} to the knee at ${run.knee}`);
  let cost = miss(best);
  for (let du = 0.1, dh = top / 8; du > 1e-4; ) {
    let moved = false;
    for (const [a, b] of [[du, 0], [-du, 0], [0, dh], [0, -dh]] as const) {
      const nh = h + b;
      if (nh < 0 || nh > top * 0.98) continue;
      const trial = shape(u + a, nh);
      if (!trial) continue;
      const c = miss(trial);
      if (c < cost) [best, cost, u, h, moved] = [trial, c, u + a, nh, true];
    }
    if (!moved) [du, dh] = [du / 2, dh / 2];
  }
  return best;
}

/**
 * A landmark well outside the side seam, naming the direction the hip stands out in.
 *
 * The seat line runs from the centre of the pattern out to its side, so carrying on
 * past the side point names "outward" without ever writing down a sign. That matters:
 * this draft has already shipped two bugs from a bare left/right sign, and a landmark
 * survives the y-up-to-y-down flip that everything here passes through.
 *
 * The line has to be the **seat line** — centre to side. Extending a line between two
 * points that are both on the side of the pattern is very nearly vertical, so it names
 * "upward", and lands on the correct side of the chord only by accident.
 */
export function outwardFrom<Id extends string>(p: DraftPoints<Id>, centre: Id, side: Id): Point {
  const far = 12;
  return add(p[side], scale(normalize(sub(p[side], p[centre])), far));
}

// ---------------------------------------------------------------------------
// THE PERMANENT TURN-UP
// ---------------------------------------------------------------------------

/**
 * The permanent turn-up, added below the bottom line — "Add 4½ins. for the permanent
 * turn-up bottom finish." Both pieces get one, on the drafts that call for one.
 *
 * The text gives only the total. Both engravings divide it **1¾ + 1¾ + 1in**, and that
 * breakdown is drafted geometry rather than a finishing note, because it is what fixes
 * the shape: three folds, at depths 0 (the bottom line itself), 1¾ and 3½, with the raw
 * edge at 4½. The cloth turns up outside the leg, back down inside the cuff, then up
 * again for the inlay.
 *
 * **The sides are a zig-zag, not a rectangle.** Each band lies against the band above
 * it, so its edges are that band's mirror in the fold between them — `foldBack.ts` holds
 * the general rule. Band 2 comes out a *translated* copy of the leg rather than a mirror
 * (a reflection of a reflection), and the crease at 3½ lands back on the hem point's own
 * x exactly. With the leg tapering in as it descends, the turn-up flares out, comes back
 * in, and flares again.
 *
 * *Mirroring* is what makes folded cloth lie flat; squaring the sides straight down makes
 * it bunch at one seam and gape at the other. Confirmed by the tailor, and Diagram 3's
 * engraving measures the mirror to within 0.045in at every vertex — see
 * `docs/sources/cpg/diagram-3-pleated/README.md`.
 */
export const TURN_UP_FOLDS = [1.75, 1.75, 1] as const;

/** The 4½ins. the text states. Derived, so the total and the breakdown cannot drift. */
export const TURN_UP = foldBackDepth(TURN_UP_FOLDS);

/**
 * The turn-up as ring stretches: both leg edges folded back on themselves, and the raw
 * edge straight across between them.
 *
 * Each band is its own stretch, because a fold is a corner and wants mitring like any
 * other. `down` is the side-seam edge walked downward from the bottom line, `up` the
 * inseam edge — they are not the same shape, since the two pieces share the side-seam
 * bottom corner but the underside's inseam ends an inch further out.
 */
export function turnUp(
  down: Path,
  up: Path,
): { stretches: OffsetStretch[]; creases: readonly (readonly [Point, Point])[] } {
  const outer = foldBack(down, TURN_UP_FOLDS);
  const inner = foldBack(up, TURN_UP_FOLDS);

  return {
    stretches: [
      ...outer.bands.map((b) => ({ segments: b.segments, by: TROUSER_ALLOWANCES.longSeam })),
      // Across the bottom. The raw edge of a permanent turn-up: folded and inlaid,
      // never stitched to another piece, so there is no sewing line on it.
      { segments: [{ kind: 'line' as const, to: rawEnd(inner) }], by: TROUSER_ALLOWANCES.hem },
      ...[...inner.bands].reverse().map((b) => ({ segments: reverseRun(b).segments, by: TROUSER_ALLOWANCES.longSeam })),
    ],
    // Both edges' creases are at the same depths, so they pair off in order.
    creases: outer.creases.map((c, i) => [c, inner.creases[i]!] as const),
  };
}

/** Where a folded edge's raw end sits — the bottom of its last band. */
function rawEnd(folded: FoldedBack): Point {
  const last = folded.bands[folded.bands.length - 1]!;
  return copy(last.segments[last.segments.length - 1]!.to);
}

// ---------------------------------------------------------------------------
// THE FOUR JOINS, FROM WHAT A DRAFT ACTUALLY DECIDES
// ---------------------------------------------------------------------------

/**
 * What a trouser draft has to say for its joins to fall out — the five things a
 * diagram actually decides, rather than the ten accessors they imply.
 *
 * The assembly order fixes the joins (reading doc §4): inseam and side seam make a
 * tube per leg, the rise closes the two tubes — the fly at the front, the seat at
 * the back, both **mirror joins**. Given the two waist-crossing edges, the two
 * side seams, the forks and the seat-seam builder, everything else is formulaic,
 * and re-deriving it per draft is how one draft came to read a tangent at the
 * wrong end of a hip curve (`docs/mistakes.md` §1).
 */
export interface TrouserJoinSpec<Id extends string> {
  /**
   * The topside's finished top edge, walked from the fly corner toward the
   * side-seam corner — the half of the waistline that crosses both the fly join
   * and the side seam.
   */
  topEdge(p: DraftPoints<Id>, seams: DraftedSeams<Id>): Path;
  /**
   * The underside's waist edge, walked from the back corner (the top of the seat
   * seam) toward the side-seam corner. The dart is not in it — a fish is a lens
   * in the ring, not a notch in this edge.
   */
  waistEdge(p: DraftPoints<Id>, seams: DraftedSeams<Id>): Path;
  /** Each piece's fork — the top of its inseam run, where the seat seam crosses. */
  inseamForks: { readonly topside: Id; readonly underside: Id };
  /**
   * Each piece's side seam, walked from its **waist corner** down the leg — with
   * any sprung-out stub (Diagram 1's 8-to-7) put back on the front, because the
   * stitching starts above it. Takes the runs rather than the seams record
   * because the underside's waist sweep needs this join *while* the seams are
   * still being built.
   */
  sideSeamEdges(p: DraftPoints<Id>, runs: SideSeamRuns<Id>): JoinEdges;
  /** The draft's seat-seam builder: one curve in sewn space, split at the fork. */
  seatSeam(p: DraftPoints<Id>, inseams: JoinEdges): SeatSeam;
}

/** The ten join accessors a trouser draft exposes, every one derived from the spec. */
export interface TrouserJoinGeometry<Id extends string> {
  /** The waistline's two halves at the side seam: top edge arriving, waist edge leaving. */
  waistCrossingEdges(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { arriving: Path; leaving: Path };
  /** The underside's sewn seat seam, from the top of the sewn part downward. */
  seatSeamEdge(p: DraftPoints<Id>, seams: DraftedSeams<Id>): Path;
  /** Both sides of the centre-back join: the underside sewn to its own mirror image. */
  seatSeamJoinSides(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { onto: JoinSide; moving: JoinSide };
  /**
   * The two edges meeting at the centre-back corner. On a fishtail draft the seam
   * stops short of the waist and the figure here is the **fork**, not a corner —
   * printed so it can be seen to be one rather than assumed.
   */
  backCrossingEdges(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { arriving: Path; leaving: Path };
  /** The topside's fly edge, from its top corner down — the seat seam's other half, reversed. */
  flySeamEdge(p: DraftPoints<Id>, seams: DraftedSeams<Id>): Path;
  /** Both sides of the fly join: the piece sewn to its own mirror image. */
  flySeamJoinSides(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { onto: JoinSide; moving: JoinSide };
  /** The waistline's two halves where it crosses the fly join. */
  flyCrossingEdges(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { arriving: Path; leaving: Path };
  /** Each piece's inseam, walked from its own fork down the leg. */
  inseamEdges(p: DraftPoints<Id>, seams: DraftedSeams<Id>): JoinEdges;
  /** The spec's side seams, from a finished seams record. */
  sideSeamEdges(p: DraftPoints<Id>, seams: DraftedSeams<Id>): JoinEdges;
  /** Both sides of the side-seam join, aligned over `JOIN_ALIGNMENT_CHORD` of seam. */
  sideSeamJoinSides(p: DraftPoints<Id>, seams: DraftedSeams<Id>): { onto: JoinSide; moving: JoinSide };
}

/**
 * Derive the ten accessors from the five decisions.
 *
 * Everything takes `(points, seams)`, so the draft table, the tests and the blend
 * read the same runs the outlines were built from and cannot drift apart — and
 * none of them is tempted to substitute a chord for an edge, which is how two
 * waistline corners came to be under-reported (`docs/mistakes.md` §1).
 */
export function trouserJoinGeometry<Id extends string>(spec: TrouserJoinSpec<Id>): TrouserJoinGeometry<Id> {
  const inseamEdges = (p: DraftPoints<Id>, seams: DraftedSeams<Id>): JoinEdges => ({
    onto: runFrom(p, seams['topside inseam']!, spec.inseamForks.topside),
    moving: runFrom(p, seams['underside inseam']!, spec.inseamForks.underside),
  });
  const seat = (p: DraftPoints<Id>, seams: DraftedSeams<Id>): SeatSeam => spec.seatSeam(p, inseamEdges(p, seams));
  const sideSeamEdges = (p: DraftPoints<Id>, seams: DraftedSeams<Id>): JoinEdges =>
    spec.sideSeamEdges(p, sideSeamRuns(seams));

  return {
    waistCrossingEdges: (p, seams) => ({
      arriving: spec.topEdge(p, seams),
      leaving: reverseRun(spec.waistEdge(p, seams)),
    }),
    seatSeamEdge: (p, seams) => seat(p, seams).underside,
    seatSeamJoinSides: (p, seams) => mirrorJoinSides(seat(p, seams).underside),
    backCrossingEdges: (p, seams) => mirrorCrossingEdges(spec.waistEdge(p, seams)),
    flySeamEdge: (p, seams) => reverseRun(seat(p, seams).topside),
    flySeamJoinSides: (p, seams) => mirrorJoinSides(reverseRun(seat(p, seams).topside)),
    flyCrossingEdges: (p, seams) => mirrorCrossingEdges(spec.topEdge(p, seams)),
    inseamEdges,
    sideSeamEdges,
    sideSeamJoinSides: (p, seams) => joinSides(sideSeamEdges(p, seams)),
  };
}

// ---------------------------------------------------------------------------
// ODDS AND ENDS
// ---------------------------------------------------------------------------

/**
 * The two side-seam runs, passed around as a pair.
 *
 * Taken as runs rather than looked up in `DraftedSeams` because the underside's waist
 * sweep needs the side-seam join, and the waist sweep is itself one of the drafted
 * seams — so the pair has to be reachable before that record exists.
 */
export interface SideSeamRuns<Id extends string> {
  readonly topside: SeamRun<Id>;
  readonly underside: SeamRun<Id>;
}

/** The side-seam runs out of a finished `DraftedSeams`, for callers that have one. */
export function sideSeamRuns<Id extends string>(seams: DraftedSeams<Id>): SideSeamRuns<Id> {
  return { topside: seams['topside side seam']!, underside: seams['underside side seam']! };
}
