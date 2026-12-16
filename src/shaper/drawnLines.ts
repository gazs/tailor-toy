/**
 * **The tailor's own drawn line, as evidence about a shape.**
 *
 * The Shaper page's draw-a-line mode writes one of these beside the plate whenever the tailor
 * clicks along where an edge should run: the clicks in plate pixels *and* the same run in the
 * draft's own units, y up, the same space as the point table.
 *
 * What they are for here: a shaper placement is a **claim** about which instrument draws a run.
 * The drawn line is the run. With it under the shaper, the page can say how far the placed
 * portion strays from what the tailor drew — which is the check on the *shape* that the
 * realised scale already is on the *size*.
 *
 * Nothing here fits or searches. The line is read, laid under the shaper, and measured against.
 * Which shaper goes where stays the hand's.
 *
 * Only the hand-clicked files are read. The machine-followed ones beside them
 * (`*-trace.json`, from `scripts/plate-follow.py`) hold plate pixels plus anchors and need
 * `plateTrace.ts` to deform onto a body — a different object, with a different claim behind
 * it, and no reason to conflate the two.
 */

import { closestOnPolyline } from '../geom/intersect';
import { resample } from '../draft/plateTrace';
import type { Point } from '../geom/types';

/** One committed `clicked-<what>.json`, as much of it as this page needs. */
export interface DrawnLine {
  /** The file it came from, for the panel and for the record a locked lay carries. */
  readonly file: string;
  /** The draft it was clicked on — a file from another draft is not evidence about this one. */
  readonly draft: string;
  /** The tailor's own words for what was drawn. */
  readonly what: string;
  /** The run in the draft's own units, y up. */
  readonly points: readonly Point[];
}

/**
 * Every hand-clicked run committed under `docs/sources/`, by path.
 *
 * `import.meta.glob` rather than a fetch and a directory listing: the files are in the repo,
 * Vite can see them at build time, and the project already imports JSON straight out of
 * `docs/` for every shaper in the drawer.
 */
const FILES = import.meta.glob<Record<string, unknown>>('../../docs/sources/**/clicked-*.json', {
  eager: true,
  import: 'default',
});

function asPoints(raw: unknown): Point[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((p) =>
    Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' ? [{ x: p[0], y: p[1] }] : [],
  );
}

/**
 * The drawn lines clicked on this draft.
 *
 * Matched on the file's own `draft` key where it has one, because that is the claim the file
 * makes about itself. The oldest of them was written before the tracer recorded that key and
 * has only its place to go on — so a file with no `draft` is taken to belong to the draft
 * whose plate it sits beside, and is **not** edited to add one: it is committed evidence, and
 * a key added afterwards would be this page's guess wearing the file's clothes. Where two
 * drafts name the same plate directory both are offered the line, which is honest — nothing
 * in the file says which of them it was drawn for, and the tailor picks.
 *
 * A run of fewer than two points is not a line and is left out.
 */
export function drawnLinesFor(draftKey: string, plate: string | undefined): DrawnLine[] {
  const dir = plate === undefined ? null : plate.slice(0, plate.lastIndexOf('/'));
  const out: DrawnLine[] = [];
  for (const [path, doc] of Object.entries(FILES)) {
    if (doc === null || typeof doc !== 'object') continue;
    const d = doc as Record<string, unknown>;
    const named = d['draft'];
    const mine =
      typeof named === 'string'
        ? named === draftKey
        : dir !== null && path.replace(/^(\.\.\/)+/, '').startsWith(`${dir}/`);
    if (!mine) continue;
    const points = asPoints(d['points']);
    if (points.length < 2) continue;
    const file = path.slice(path.lastIndexOf('/') + 1);
    out.push({
      file,
      draft: draftKey,
      what: typeof d['what'] === 'string' ? d['what'] : file,
      points,
    });
  }
  return out.sort((a, b) => a.file.localeCompare(b.file));
}

/** How far a placed portion strays from the drawn line, and over how much of it. */
export interface Against {
  readonly mean: number;
  readonly worst: number;
  /** Stations counted, and how many the drawn line was cut into. */
  readonly counted: number;
  readonly of: number;
}

/**
 * How many stations the drawn line is cut into before measuring.
 *
 * The clicks are not evenly spaced — a tailor clicks thickest where the line bends most, which
 * is exactly where a mean taken over the clicks themselves would be dominated by the tight
 * stretch and flatter to a shaper that fits the straight one. Cutting the line into even
 * stations first asks every inch of it the same question.
 */
const STATIONS = 200;

/**
 * The placed portion measured against the drawn line.
 *
 * Stations off the DRAWN line, each measured to the placed run — that direction, because the
 * drawn line is the evidence and the placement is the claim. A station whose foot falls off
 * either end of the portion is left out: a shaper drawing half a seam should not be scored on
 * the half it does not claim to draw, and `counted` against `of` says how much of the line it
 * did claim, so a portion that overlaps almost nothing cannot show a flattering mean.
 *
 * Null where nothing overlaps at all, which is a different answer from a good one.
 */
export function against(line: readonly Point[], placed: readonly Point[]): Against | null {
  if (line.length < 2 || placed.length < 2) return null;
  const stations = resample(line, STATIONS);
  let sum = 0;
  let worst = 0;
  let counted = 0;
  for (const s of stations) {
    const near = closestOnPolyline(placed, s);
    if (near.offTheEnd) continue;
    sum += near.dist;
    worst = Math.max(worst, near.dist);
    counted++;
  }
  if (counted === 0) return null;
  return { mean: sum / counted, worst, counted, of: stations.length };
}
