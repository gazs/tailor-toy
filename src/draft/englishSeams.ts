import type { Path } from '../geom/types';
import { flatten } from '../geom/path';
import { distanceToSegment } from '../geom/triangulate';
import { lerp } from '../geom/vec';
import type { AllowedRing } from './allowances';

/**
 * The seams an English draft includes. The tailor's rule: *"english drafts always imply
 * seam allowances around pattern pieces in the usual places, unless otherwise stated …
 * 1 seam except: back seam, neck curve, hem, front."*
 *
 * A draft names the edges of each piece in drawing order and this table says which of them
 * carry a seam. The Viewer and the Drape page both read the result.
 */
const CARRIES = {
  shoulder: true, scye: true, side: true, waist: true, forearm: true, hindarm: true,
  /** Any other edge the book seams. */
  seam: true,
  neck: false, gorge: false, front: false, back: false, hem: false, wrist: false, vent: false, fold: false,
  /** The short flat across the ends of two seams. */
  step: false,
  /** Drawn at finished size: a belt, a loop, a strap. */
  finished: false,
} as const;

export const ENGLISH_SEAM = 0.25;

/**
 * `edges` names every segment of the path in order: `'neck shoulder scye:2 side:3 hem back*'`.
 * `:n` repeats a name, and one `*` takes up whatever the others leave.
 */
export function englishSeams(path: Path, edges: string, seam: number = ENGLISH_SEAM): AllowedRing {
  const words = edges.trim().split(/\s+/).map((word) => {
    const [, name, count] = /^([a-z]+)(\*|:\d+)?$/.exec(word) ?? [];
    if (!name || !(name in CARRIES)) throw Error(`Unknown edge "${word}"`);
    return { by: CARRIES[name as keyof typeof CARRIES] ? seam : 0, rest: count === '*', count: count ? Number(count.slice(1)) : 1 };
  });
  const fixed = words.reduce((sum, w) => sum + (w.rest ? 0 : w.count), 0);
  const left = path.segments.length - fixed;
  const rests = words.filter((w) => w.rest).length;
  if (rests > 1 || (rests ? left < 0 : left !== 0))
    throw Error(`"${edges}" names ${fixed} edges, the piece has ${path.segments.length}`);
  const by = words.flatMap((w) => Array<number>(w.rest ? left : w.count).fill(w.by));
  return { start: path.start, stretches: path.segments.map((s, i) => ({ segments: [s], by: by[i]! })) };
}

/**
 * The draft's own seams on an outline cut up differently for sewing: split at a pitch, a
 * dart or a crease, or extended. Each stretch carries what the drafted edge under it
 * carries, and an edge the draft does not have carries nothing. A piece sewn up from
 * several drafted ones takes them all.
 */
export function carrySeams(ring: AllowedRing, ...drafted: readonly AllowedRing[]): AllowedRing {
  const seamed = drafted.flatMap(({ start, stretches }) => {
    let at = start;
    return stretches.flatMap((s) => {
      const line = flatten({ start: at, segments: s.segments });
      at = s.segments.at(-1)?.to ?? at;
      return s.by ? [{ by: s.by, line }] : [];
    });
  });
  let from = ring.start;
  return { ...ring, stretches: ring.stretches.map((s) => {
    const line = flatten({ start: from, segments: s.segments });
    from = s.segments.at(-1)?.to ?? from;
    if (s.dart) return s;
    const found = line.slice(1).map((q, i) => {
      const mid = lerp(line[i]!, q, 0.5);
      return seamed.find((e) => e.line.slice(1).some((b, j) => distanceToSegment(mid, e.line[j]!, b) < 0.02))?.by ?? 0;
    });
    return { ...s, by: found.length ? Math.min(...found) : 0 };
  }) };
}
