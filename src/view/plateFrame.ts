/**
 * The plate calibration frame, and the one place its flip is computed.
 *
 * A `<image>-frame.json` beside a committed plate states how draft units
 * (the book's own — inches or centimeters — y UP) land on that plate's
 * pixels: `px = sx*x + sxy*y + bx`, `py = syx*x + sy*y + by`. The cross
 * terms are optional and almost always absent — they exist for the few scans
 * that genuinely lean (MTOC's Diagram 10) and for figure 7 of the Müller
 * waistcoat, whose `sx` is negative because the book draws that layout
 * mirror-handed to the draft. `scripts/plate.py frame` and the hand-proven
 * construction-line frames both write this shape; `from` says which kind of
 * claim the frame makes.
 *
 * The viewer needs the opposite direction: where each plate pixel lands in
 * the world, which is draft space with y flipped once (`pieces.ts`'s FLIP).
 * `frameToWorldMatrix` inverts the frame and folds that flip in, giving the
 * six numbers of an svg `matrix()` for an `<image>` whose own coordinates
 * are the plate's pixels.
 */

import type { Point } from '../geom/types';

export interface PlateFrame {
  readonly plate: string;
  readonly sx: number;
  readonly bx: number;
  readonly sy: number;
  readonly by: number;
  readonly sxy?: number;
  readonly syx?: number;
  readonly from?: string;
}

/** `docs/…/figure-p89.png` → `docs/…/figure-p89-frame.json`, the one place a frame file is named. */
export function frameFileFor(plate: string): string {
  return plate.replace(/\.[a-z]+$/i, '-frame.json');
}

/** Draft space (y up, the point table's own) → this plate's pixels. */
export function toPx(f: PlateFrame, p: Point): [number, number] {
  return [f.sx * p.x + (f.sxy ?? 0) * p.y + f.bx, (f.syx ?? 0) * p.x + f.sy * p.y + f.by];
}

/** …and back. The inverse of the same 2×2, so a lean in the frame survives the round trip. */
export function toDraft(f: PlateFrame, px: readonly [number, number]): Point {
  const sxy = f.sxy ?? 0;
  const syx = f.syx ?? 0;
  const det = f.sx * f.sy - sxy * syx;
  const dx = px[0] - f.bx;
  const dy = px[1] - f.by;
  return { x: (f.sy * dx - sxy * dy) / det, y: (f.sx * dy - syx * dx) / det };
}

/** A parsed frame, or null when the JSON is not one (missing scales). */
export function parsePlateFrame(raw: unknown): PlateFrame | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const f = raw as Record<string, unknown>;
  for (const k of ['sx', 'bx', 'sy', 'by']) {
    if (typeof f[k] !== 'number' || !Number.isFinite(f[k])) return null;
  }
  return raw as PlateFrame;
}

/**
 * The svg `matrix(a, b, c, d, e, f)` that puts the plate image into world
 * space: worldX = a*px + c*py + e, worldY = b*px + d*py + f.
 */
export function frameToWorldMatrix(f: PlateFrame): [number, number, number, number, number, number] {
  const sxy = f.sxy ?? 0;
  const syx = f.syx ?? 0;
  const det = f.sx * f.sy - sxy * syx;
  // Draft coords from pixels are the inverse 2x2; world y is draft y negated.
  const a = f.sy / det;
  const c = -sxy / det;
  const e = (-f.sy * f.bx + sxy * f.by) / det;
  const b = syx / det;
  const d = -f.sx / det;
  const fY = (f.sx * f.by - syx * f.bx) / det;
  return [a, b, c, d, e, fY];
}
