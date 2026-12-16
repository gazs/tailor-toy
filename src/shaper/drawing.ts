/**
 * **Drawing a line by hand**, the Shaper page's other mode.
 *
 * An ink walker (`scripts/trace-english-seam.py`) doubles back wherever a dashed construction
 * line crosses the seam, and a walk that doubles back cannot be differentiated. The tailor:
 * *"i can click."* A dozen points placed by an eye that knows which line is the seam beats a
 * walker that does not, and the eye never doubles back.
 *
 * Not only about plates: *"the current shape is still not correct — i can help if you give me
 * a tool to mark points."* A book plate is one kind of evidence for where a seam goes and a
 * tailor's eye is another, usually a better one, and neither has any way into this repo except
 * as coordinates.
 *
 * It sits beside the shaper because it is the same job: draw the line the seam should take,
 * then lay a shaper against it and see how far off the shaper is.
 *
 * What is the tailor's is the **clicks**, and nothing else. The frame is the plate's committed
 * one, or a sheet of paper where no frame can exist; this reads it and never fits it. Points
 * are kept in the order they were clicked, because that is the order the edge is drawn in and
 * the only one that has meaning.
 */

import type { Point } from '../geom/types';
import type { DraftModule } from '../draft/registry';
import { besidePlate, saveBeside } from '../plate/draftStage';
import { frameFileFor } from '../view/plateFrame';

/** A filename out of the note, so two runs on one draft do not overwrite each other. */
export function drawingFile(m: DraftModule<unknown>, what: string): string {
  const slug =
    what
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'edge';
  return besidePlate(m, `clicked-${slug}.json`);
}

/**
 * Write the clicked run beside the plate.
 *
 * Both the raw pixels and the same run in the draft's own units: the pixels so the clicks can
 * be seen again against the ink they were placed on, the units so anything reading the file
 * afterwards needs no frame and no conversion. `measures` because a run in a draft's own space
 * means nothing without the body it was drafted on.
 */
export async function saveDrawing(
  m: DraftModule<unknown>,
  what: string,
  clicks: readonly [number, number][],
  points: readonly Point[],
): Promise<{ written?: string; error?: string }> {
  const file = drawingFile(m, what);
  return saveBeside(file, {
    draft: m.key,
    source: `${m.source.bookTitle}, ${m.source.at}`,
    what: `${what} — clicked by hand`,
    units: `${m.units ?? 'in'} of the draft's own space, y up — the same frame as the point table`,
    frame: frameFileFor(m.source.plate ?? ''),
    measures: m.exampleMeasures,
    clicks_px: clicks,
    points: points.map((p) => [Number(p.x.toFixed(4)), Number(p.y.toFixed(4))]),
  });
}
