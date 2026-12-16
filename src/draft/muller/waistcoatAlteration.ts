import { transferFront, transferGeometry } from './waistcoatTransfer';
import { notchedFront, releaseOriginalFront, type AddedDart } from './waistcoatNotch';
import { relocateDart } from './waistcoatDart';
import { evalCubic } from '../../geom/bezier';
import { pointAt } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { dist } from '../../geom/vec';

/** The finished net pieces in centimetres, y down. Serializable with a static cut. */
export interface WaistcoatBlock {
  front: Path;
  back: Path;
  top: Point;
  middle: Point;
  tip: Point;
  shoulder: Point;
  underarm?: Point;
  buttons: Point[];
  opening: Path;
}

/** Millimetres per front. Positive balance lengthens the front. */
export interface WaistcoatFit {
  ease: number;
  balance: number;
  wedge: number;
  height: number;
  dart: number;
  /** First added dart, also the receiver for a two-dart transfer. */
  extra?: AddedDart;
  more?: readonly AddedDart[];
  /** Saved controls that need the waist dart as their pivot. */
  released?: { wedge: number; dart: number };
}
export function addedDarts(fit: WaistcoatFit): readonly AddedDart[] {
  return fit.extra ? [fit.extra, ...fit.more ?? []] : [];
}

export function withDarts(fit: WaistcoatFit, darts: readonly AddedDart[]): WaistcoatFit {
  const { extra, more, ...base } = fit;
  const [first, ...rest] = darts;
  if (!first) return base;
  if (first.transfer && rest.length) throw new Error('Reset the split before adding another dart.');
  return { ...base, extra: first, ...(rest.length && { more: rest }) };
}

export const originalFit: WaistcoatFit = { ease: 0, balance: 0, wedge: 0, height: 74, dart: 0 };
/** Only the continuous edits. Dart insertion and removal are already in the outline and mesh. */
export const hasAlteration = (fit: WaistcoatFit) => !!(fit.ease || fit.balance || fit.wedge || fit.dart);
export function toggleOriginalDart(fit: WaistcoatFit): WaistcoatFit {
  const { released, ...active } = fit;
  if (released) return { ...active, ...released };
  return { ...active, wedge: 0, dart: 0, released: { wedge: fit.wedge, dart: fit.dart } };
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Locate a point on the original V by its vertical rise above the first button, in mm. */
export function wedgeStation({ opening, top }: WaistcoatBlock, height: number) {
  const y = top.y - height / 10;
  const segIndex = opening.segments.findIndex(s => s.to.y >= y);
  let a = 0, b = 1;
  for (let i = 0; i < 32; i++) {
    const t = (a + b) / 2;
    if (pointAt(opening, { segIndex, t }).y < y) a = t;
    else b = t;
  }
  return pointAt(opening, { segIndex, t: (a + b) / 2 });
}

/** The curved opening ends where it meets the straight button stand. */
export function necklinePath({ opening }: WaistcoatBlock): Path {
  const index = opening.segments.findIndex(s => s.kind === 'line');
  return { start: opening.start, segments: opening.segments.slice(0, index < 0 ? undefined : index) };
}

export function slashLimits(block: WaistcoatBlock) {
  const opening = necklinePath(block);
  const { top } = block;
  return {
    min: Math.ceil(10 * (top.y - opening.segments.at(-1)!.to.y) - 1e-8),
    max: Math.floor(10 * (top.y - opening.start.y) + 1e-8),
  };
}

/** Rotation about the existing dart tip. Intake is arc length at the selected radius. */
export function slashGeometry(block: WaistcoatBlock, fit: WaistcoatFit) {
  const origin = wedgeStation(block, fit.height);
  const dx = origin.x - block.tip.x, dy = origin.y - block.tip.y;
  const turn = fit.wedge / (10 * Math.hypot(dx, dy));
  const c = Math.cos(turn), s = Math.sin(turn);
  const rotated = { x: block.tip.x + dx * c + dy * s, y: block.tip.y + dy * c - dx * s };
  return { origin, rotated, turn };
}

/** Use the same material coordinates on the flat drawing and on every triangulation. */
export function frontAlteration(block: WaistcoatBlock, fit: WaistcoatFit) {
  const { top, middle, tip, shoulder } = block;
  const angle = (p: Point) => Math.atan2(tip.y - p.y, p.x - tip.x);
  // Slide the original 85 mm blending region with the selected pivot ray.
  const { min, max } = slashLimits(block);
  const low = angle(wedgeStation(block, Math.max(min, fit.height - 34)));
  const high = angle(wedgeStation(block, Math.min(max, fit.height + 51)));
  const { turn } = slashGeometry(block, fit);
  const base = (p: Point): Point => {
    const dx = p.x - tip.x, dy = tip.y - p.y;
    const h = top.y - p.y;
    // The opening closes progressively between the two stations. The
    // button side swings about the tip, opening the existing dart below.
    const theta = angle(p);
    const a = theta < -Math.PI / 2 ? 0 : turn * clamp((high - theta) / (high - low));
    const c = Math.cos(a) - 1, s = Math.sin(a);
    const spread = fit.ease / 10 * clamp((p.x - top.x + 19.5) / 17) * clamp(-h / (middle.y - top.y));
    const lift = fit.balance / 10 * clamp(h / (top.y - shoulder.y));
    return { x: p.x + (spread + dx * c - dy * s), y: p.y - (lift + dx * s + dy * c) };
  };
  return fit.dart ? relocateDart(block, base, fit.dart) : base;
}

/** Preserve straight and cubic runs wherever the change is affine. For
 * curves crossing the limits of the wedge or spread, fit editable cubics
 * through four samples and subdivide to a sampled tolerance of 0.02 mm. */
export function fittedWaistcoat(block: WaistcoatBlock, fit: WaistcoatFit): Pick<WaistcoatBlock, 'front' | 'back' | 'buttons' | 'tip'> {
  if (fit.extra?.transfer && !fit.released) {
    const { extra, ...base } = fit;
    const fitted = fittedWaistcoat(block, base);
    const cut = transferGeometry(block, extra, frontAlteration(block, fit));
    return { ...fitted, front: transferFront(fitted.front, cut) };
  }
  const cut = fit.extra ? notchedFront(block, addedDarts(fit)) : block.front;
  const outline = fit.released ? releaseOriginalFront(block, cut) : cut;
  if (!hasAlteration(fit)) {
    return { front: outline, back: block.back, buttons: block.buttons, tip: block.tip };
  }
  const move = frontAlteration(block, fit);
  const segments: Segment[] = [];
  const tolerance = 0.002;
  outline.segments.forEach((seg, segIndex) => {
    const sample = (t: number) => move(pointAt(outline, { segIndex, t }));
    function fitRun(a: number, b: number, depth: number) {
      const at = (u: number) => sample(a + (b - a) * u);
      const p0 = sample(a), p3 = sample(b);
      const u = at(1 / 3), v = at(2 / 3);
      const control = (a: Point, b: Point, u: Point, v: Point) => ({
        x: (18 * u.x - 9 * v.x - 5 * a.x + 2 * b.x) / 6,
        y: (18 * u.y - 9 * v.y - 5 * a.y + 2 * b.y) / 6,
      });
      const c1 = control(p0, p3, u, v), c2 = control(p3, p0, v, u);
      const checks = [0.1, 0.25, 0.5, 0.75, 0.9];
      if (depth < 12 && checks.some(t => dist(at(t), evalCubic({ p0, c1, c2, p3 }, t)) > tolerance)) {
        fitRun(a, (a + b) / 2, depth + 1);
        fitRun((a + b) / 2, b, depth + 1);
      } else if (seg.kind === 'line' && dist(u, { x: (2 * p0.x + p3.x) / 3, y: (2 * p0.y + p3.y) / 3 }) < 1e-8 &&
          dist(v, { x: (p0.x + 2 * p3.x) / 3, y: (p0.y + 2 * p3.y) / 3 }) < 1e-8) {
        segments.push({ kind: 'line', to: p3 });
      } else segments.push({ kind: 'cubic', c1, c2, to: p3 });
    }
    fitRun(0, 1, 0);
  });
  const front: Path = { start: move(outline.start), segments };
  return { front, back: block.back, buttons: block.buttons.map(move), tip: move(block.tip) };
}
