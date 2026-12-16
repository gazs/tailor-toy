/**
 * How far each drafted point moves between two drafts of one pattern: the alteration a
 * cutter marks on the paper pattern already in hand, rather than drafting afresh. A
 * stock block taken to a customer's measures, or a pattern carried to what a fitting
 * found.
 *
 * Moves are in **drafting space**, the frame every point of the draft is set out in from
 * its construction lines, so "15: ¼ left, ⅛ up" is read off the construction the paper
 * pattern carries. A point only one of the two drafts has (a variation adds a dart) is
 * listed as added or gone, never matched to some other point.
 */

import type { DraftedPoint } from './registry';

export interface PointMove {
  readonly id: string;
  readonly part: string;
  /** Rightward, as drafted. */
  readonly dx: number;
  /** Upward, as drafted (drafting space is y-up). */
  readonly dy: number;
}

export interface Alteration {
  /** Points that moved more than `least`, furthest first. */
  readonly moved: readonly PointMove[];
  /** How many points stayed within `least`. */
  readonly still: number;
  readonly added: readonly string[];
  readonly gone: readonly string[];
}

/** Each point of `after` against the point of the same id in `before`. */
export function alteration(before: readonly DraftedPoint[], after: readonly DraftedPoint[], least: number): Alteration {
  const was = new Map(before.map((p) => [p.id, p]));
  const now = new Set(after.map((p) => p.id));
  const moved: PointMove[] = [];
  const added: string[] = [];
  let still = 0;
  for (const p of after) {
    const q = was.get(p.id);
    if (q === undefined) {
      added.push(p.id);
      continue;
    }
    const dx = p.at.x - q.at.x;
    const dy = p.at.y - q.at.y;
    if (Math.hypot(dx, dy) < least) still++;
    else moved.push({ id: p.id, part: p.part, dx, dy });
  }
  moved.sort((a, b) => Math.hypot(b.dx, b.dy) - Math.hypot(a.dx, a.dy));
  return { moved, still, added, gone: before.filter((p) => !now.has(p.id)).map((p) => p.id) };
}

/**
 * A move in the words marked on a pattern: `¼" left, ⅛" up`. A leg under `least` is left
 * out, so a point squared down from one that moved reads as moving one way only; a move
 * whose legs are both under it keeps the longer.
 */
export function describeMove(m: PointMove, least: number, length: (v: number) => string): string {
  const across = `${length(Math.abs(m.dx))} ${m.dx > 0 ? 'right' : 'left'}`;
  const along = `${length(Math.abs(m.dy))} ${m.dy > 0 ? 'up' : 'down'}`;
  const legs = [...(Math.abs(m.dx) >= least ? [across] : []), ...(Math.abs(m.dy) >= least ? [along] : [])];
  if (legs.length > 0) return legs.join(', ');
  return Math.abs(m.dx) > Math.abs(m.dy) ? across : along;
}
