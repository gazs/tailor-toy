/**
 * Cloth folded back on itself — the shape a turn-up, a cuff or a deep hem has
 * to be cut to so that it lies flat once folded.
 *
 * ---------------------------------------------------------------------------
 * THE RULE
 * ---------------------------------------------------------------------------
 * A band of cloth below a fold line ends up lying against the cloth above it.
 * The two only match if the band's edges are the **mirror image, in that fold
 * line, of the edges it lies against**. Anything else and the band is wider or
 * narrower than what it covers: it bunches at one seam and gapes at the other.
 *
 * So a folded-back edge is not a continuation of the parent edge, and it is not
 * squared down from it either. It is the parent edge *reflected*, once per fold.
 *
 * Fold twice and the second band is a **translation** of the parent edge, not a
 * mirror — a reflection of a reflection has determinant +1. Fold three times and
 * it is mirrored again. The alternation is the whole content of the thing, and
 * the sign that carries it is `determinant` of the accumulated transform: an odd
 * number of reflections has the cloth travelling back **up** the parent edge, an
 * even number has it travelling **down**. That is a physical statement, not a
 * parity trick, which is why the code reads it off the matrix rather than off
 * the loop index.
 *
 * ---------------------------------------------------------------------------
 * THE UNFOLDING MAP
 * ---------------------------------------------------------------------------
 * Write `d` for depth below the fold point and `h(d)` for the height up the
 * parent edge that the cloth at depth `d` ends up against. `h` is a triangular
 * wave whose turning points are the folds — literally "unfold the cloth" — and
 * the folded edge at depth `d` is simply **the parent edge at height `h(d)`**.
 *
 * For a trouser turn-up broken down 1¾ + 1¾ + 1in, `h` runs 0 → 1¾ → 0 → 1: up
 * the outside of the leg, back down inside the cuff, then up again for the inlay.
 * The band boundaries are `heights` below. Note that `h` returning to 0 at the
 * second crease is a fact about *those figures*, not about folding: a breakdown
 * of 2 + 1 + 1 gives 0 → 2 → 1 → 2, and no band after the first starts at the
 * fold point at all. Each band spans the parent edge between two heights, and
 * that is the general statement.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DOES NOT KNOW
 * ---------------------------------------------------------------------------
 * Nothing in here knows about trousers, point numbers, or which draft is which.
 * The fold breakdown is the caller's — it comes off a book or an engraving, and
 * belongs where that is recorded.
 *
 * One limitation, stated rather than hidden: the folds are taken as **horizontal
 * lines**, because a fold is parallel to the edge the cloth is folded on and
 * every such edge in these drafts is a level line. A sloping or curved bottom
 * line (Normal Trousers' military hem, if it ever grew a turn-up) would want the
 * folds along that line instead. Only `crossingY` would have to change;
 * `reflectAcross` is already general, and reflects a cubic control net exactly,
 * so a *curved* parent edge folds exactly today.
 */

import { applyToPath, determinant, IDENTITY, multiply, reflectAcross } from '../geom/mat';
import { runBetweenY } from '../geom/split';
import type { Mat, Path, Point, Segment } from '../geom/types';

/** A parent edge folded back on itself, band by band. */
export interface FoldedBack {
  /**
   * The folded edge, as one open run per band, in ring order — shallowest
   * first, each starting where the previous ended.
   *
   * Separate runs rather than one segment list because each is a stretch of the
   * outline in its own right, and `insetRing` mitres a corner properly only
   * where two *stretches* meet. Inside a single run, `offsetRun` moves each
   * segment along its own normal and chains them, which at a fold vertex leaves
   * the sewing line a little off its true parallel.
   */
  readonly bands: readonly Path[];

  /**
   * Where each fold meets this edge, shallowest first. `creases[0]` is the fold
   * point itself: the first fold is at depth 0, the edge the cloth is turned on.
   *
   * One shorter than `bands` would be wrong — there are as many folds as bands,
   * and the raw edge at the bottom is not one of them.
   */
  readonly creases: readonly Point[];

  /**
   * `h` sampled at the band boundaries: the height up the parent edge each
   * crease's cloth lies against, then the raw edge's. Length `bands.length + 1`,
   * starting at 0.
   */
  readonly heights: readonly number[];
}

/**
 * Fold `edge` back on itself, `bands` deep.
 *
 * `edge` is the parent edge as an open run **starting at the fold point and
 * running away from the fold** — up the leg, for a turn-up. `bands` are the
 * depths of each fold's cloth in order, shallowest first, e.g. `[1.75, 1.75, 1]`.
 *
 * The result runs the other way, down from the fold point to the raw edge, which
 * is the direction an outline going that way round wants it.
 */
export function foldBack(edge: Path, bands: readonly number[]): FoldedBack {
  if (bands.length === 0) throw new RangeError('foldBack: no folds, so nothing to fold back');
  bands.forEach((b, i) => {
    if (!(b > 0)) throw new RangeError(`foldBack: band ${i + 1} is ${b}in deep; a fold takes cloth`);
  });

  const at = edge.start;
  const built: Path[] = [];
  const heights: number[] = [0];

  let t: Mat = IDENTITY;
  let depth = 0;
  let height = 0;

  for (const [i, band] of bands.entries()) {
    // Fold on the line at the current depth, then carry every earlier fold too.
    t = multiply(reflectAcross({ x: at.x, y: at.y - depth }, { x: at.x + 1, y: at.y - depth }), t);

    // An odd number of reflections runs the cloth back up the parent edge; an
    // even number runs it down again. `determinant` is -1 and +1 respectively.
    const next = height - determinant(t) * band;
    if (next < -1e-9) {
      throw new RangeError(
        `foldBack: band ${i + 1} is ${band}in deep but only ${height}in of cloth lies above it, ` +
          'so the fold would ask for the edge below the fold point',
      );
    }

    const cloth = between(edge, height, next, i + 1);
    const placed = applyToPath(t, cloth);
    const last = built[built.length - 1];
    if (last !== undefined) {
      const end = endOf(last);
      // Exact by construction: `t` fixes the crease line, so the band arriving
      // and the band leaving agree on the point where they meet it. If this ever
      // trips, a sign is wrong, and it is better named here than found later as
      // a piece with a notch in it.
      if (Math.abs(end.x - placed.start.x) > 1e-9 || Math.abs(end.y - placed.start.y) > 1e-9) {
        throw new Error(`foldBack: band ${i + 1} does not meet band ${i} at their fold`);
      }
    }

    built.push(placed);
    heights.push(next);
    depth += band;
    height = next;
  }

  // Each band starts on its own fold, so the folds are just the band starts —
  // and the first of them is the fold point itself, the fold at depth 0.
  return { bands: built, creases: built.map((b) => b.start), heights };
}

/** Total depth a fold breakdown adds below the fold point. */
export function foldBackDepth(bands: readonly number[]): number {
  return bands.reduce((a, b) => a + b, 0);
}

/**
 * The unfolding map `h(d)`, for callers checking the result rather than building
 * it — a test, or a table. Reflects `d` back and forth between the fold heights.
 */
export function unfold(bands: readonly number[], d: number): number {
  let depth = 0;
  let height = 0;
  let up = true;
  for (const band of bands) {
    if (d <= depth + band) return up ? height + (d - depth) : height - (d - depth);
    height = up ? height + band : height - band;
    depth += band;
    up = !up;
  }
  return height;
}

function between(edge: Path, from: number, to: number, band: number): Path {
  const y = edge.start.y;
  try {
    return runBetweenY(edge, y + from, y + to);
  } catch {
    throw new RangeError(
      `foldBack: the edge does not run ${Math.max(from, to)}in past the fold point, ` +
        `so there is nothing for band ${band} to lie against`,
    );
  }
}

function endOf(p: Path): Point {
  const last: Segment | undefined = p.segments[p.segments.length - 1];
  return last === undefined ? p.start : last.to;
}
