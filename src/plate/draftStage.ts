/**
 * **A draft on its ground**: everything the Shaper page needs before it can be a tool.
 *
 * It opens a registered draft, puts its plate under it, and draws its pieces and points
 * through that plate's frame: the frame fetch, the fall back to a sheet of paper where no
 * frame can exist, the pieces and guides through the world flip, and the POST that writes a
 * file beside the plate. The frame's own 2×2 and its inverse are `view/plateFrame.ts`'s,
 * which the viewer's plate panel shares — two copies of that arithmetic would be
 * `docs/mistakes.md` §17 waiting to happen.
 *
 * What is NOT here is anything a page decides for itself — what it draws on top, what it
 * saves, what the hand does. This is the ground, not the tool.
 */

import { enablePatternSearch } from '../ui/patternSearch';
import { applyToPath } from '../geom/mat';
import { ring } from '../geom/path';
import type { Point } from '../geom/types';
import { DRAFT_MODULES } from '../draft/modules';
import type { DraftModule } from '../draft/registry';
import { frameFileFor, parsePlateFrame, toPx, type PlateFrame } from '../view/plateFrame';
import { madeExtent, madeFrame } from './draftSheet';

/** One run of the draft, in plate pixels, ready for `PlateScene.runs`. */
export interface StageRun {
  readonly points: readonly [number, number][];
  readonly colour: string;
  readonly dashed?: boolean;
  readonly width?: number;
}

/** A draft opened on its ground: the frame that says what a pixel is worth, and what to draw. */
export interface Stage {
  readonly module: DraftModule<unknown>;
  readonly frame: PlateFrame;
  /** The plate, where one exists AND carries a committed frame. Null otherwise. */
  readonly image: HTMLImageElement | null;
  /** How big the made sheet is, for the view to fit to. Undefined where there is an image. */
  readonly extent: readonly [number, number] | undefined;
  /** Why there is no plate under this draft, in the draft's own words. Null where there is one. */
  readonly noPlate: string | null;
  readonly points: readonly { id: string; at: Point }[];
}

/** Every registered draft, plate or no plate — the picker is built off this. */
export const OPENABLE: readonly DraftModule<unknown>[] = DRAFT_MODULES as readonly DraftModule<unknown>[];

/** The file a page writes beside this draft's plate. */
export function besidePlate(m: DraftModule<unknown>, name: string): string {
  const plate = m.source.plate ?? '';
  return `${plate.slice(0, plate.lastIndexOf('/'))}/${name}`;
}

/**
 * Open a draft: its frame, its plate where one can go under it, and its own points.
 *
 * A plate that declares `source.plateUnframed` is never asked for a frame — the fetch would
 * find a file that is not there, and the reason is written on the draft already. It gets a
 * sheet of its own instead and no image: an unframed plate is a real photograph of a real
 * draft and worth looking at, but not stretched to a frame that was made up.
 */
export async function openStage(m: DraftModule<unknown>): Promise<Stage> {
  const plate = m.source.plate;
  const framed =
    plate !== undefined && m.source.plateUnframed === undefined
      ? parsePlateFrame(
          await fetch(`/${frameFileFor(plate)}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        )
      : null;
  const frame = framed ?? madeFrame(m);
  let image: HTMLImageElement | null = null;
  if (framed !== null && plate !== undefined) {
    const img = new Image();
    img.src = `/${plate}`;
    await img.decode();
    image = img;
  }
  return {
    module: m,
    frame,
    image,
    extent: framed === null ? madeExtent(m) : undefined,
    noPlate:
      framed !== null
        ? null
        : (m.source.plateUnframed ??
          (plate === undefined ? 'this draft names no plate.' : `no usable frame beside ${plate}.`)),
    points: m.points(m.exampleMeasures).map((p) => ({ id: p.id, at: p.at })),
  };
}

/**
 * The draft's pieces and its own construction lines, in plate pixels.
 *
 * The **guides** are here because without them a page draws only what a piece's outline cuts,
 * and a draft's squared horizontals and verticals, its sweeps, its pleat creases and its
 * pocket mouths are none of them edges — they live in `annotations` as straight pairs. A shaper
 * is laid to a point on one of those as often as to a point on an edge, and a seam is drawn
 * against them.
 *
 * Piece paths and annotations are both **world** space, which is drafting space with y flipped
 * once (`pieces.ts`'s FLIP), so both come back through the flip before the frame. The draft's
 * own points do not: they are already the point table's own space.
 */
export function stageRuns(
  stage: Stage,
  weights: { guide: number; draft: number; dashed: boolean },
): StageRun[] {
  const m = stage.module;
  const { pieces, annotations } = m.draft(m.exampleMeasures);
  const world = (p: Point): [number, number] => toPx(stage.frame, { x: p.x, y: -p.y });
  return [
    // The working lines first and quietest, then the outlines: a tool's own drawing on top of
    // them is then still the loudest thing on the page.
    ...annotations.flatMap((a) =>
      a.kind === 'guide'
        ? [
            {
              points: [world(a.a), world(a.b)],
              colour: a.role === 'fold' || a.role === 'marking' || a.role === 'optional' ? '#a8452f' : '#9aa3a8',
              dashed: a.role === 'optional',
              width: weights.guide,
            },
          ]
        : [],
    ),
    ...pieces.map((piece) => ({
      // `ring`, not `flatten`: a piece is a closed outline drawn as a polyline, and `flatten`
      // leaves the wrap-around to its caller, so the last edge of every piece went undrawn.
      points: ring(applyToPath(piece.transform, piece.path), 0.01).map(world),
      colour: '#1d5f85',
      dashed: weights.dashed,
      width: weights.draft,
    })),
  ];
}

/**
 * The picker every page offers: the drafts grouped by book, the plateless ones marked.
 *
 * Grouped as the viewer's picker is and for its reason: two books name a draft the same thing,
 * and this is what the drafts are verified through. "— no plate" is said on the option rather
 * than found out on opening it, because a draft with no ground under it is a different job.
 */
export function draftPicker(current: string, onPick: (m: DraftModule<unknown>) => void): HTMLSelectElement {
  const pick = document.createElement('select');
  enablePatternSearch(pick);
  pick.className = 'pp-add';
  const books = new Map<string, HTMLOptGroupElement>();
  for (const m of OPENABLE) {
    const opt = document.createElement('option');
    opt.value = m.key;
    opt.textContent = m.source.plateUnframed === undefined ? m.name : `${m.name} — no plate`;
    opt.title = m.note;
    opt.selected = m.key === current;
    let group = books.get(m.source.bookTitle);
    if (group === undefined) {
      group = document.createElement('optgroup');
      group.label = m.source.bookTitle;
      books.set(m.source.bookTitle, group);
      pick.append(group);
    }
    group.append(opt);
  }
  pick.addEventListener('change', () => {
    const found = OPENABLE.find((m) => m.key === pick.value);
    if (found !== undefined) onPick(found);
  });
  return pick;
}

/** Write a file beside the plate, through the dev server's own saver. Returns what it said. */
export async function saveBeside(file: string, doc: unknown): Promise<{ written?: string; error?: string }> {
  const res = await fetch('/__plate/trace-save', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file, doc }),
  });
  return (await res.json()) as { written?: string; error?: string };
}
