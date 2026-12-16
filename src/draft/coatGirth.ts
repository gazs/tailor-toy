/**
 * A coat's finished girth at any height: what `draft:anatomy`'s coat table and the
 * shape outlines both read.
 *
 * Half girths, net: a scanline over every body piece's sewing line between the centre
 * back and the centre front (the wrap beyond the centre front is not girth), darts as
 * the holes they are — a dart only MARKED on a piece included, and one that ends open at
 * a pocket mouth still taking its width off below — and paper gaps as nothing. At the chest line the armhole is open and the sleeve fills it, so the girth
 * there is the frame between the centres instead, corrected for what the paper adds or
 * leaves out, less the turnings of every seam that crosses it.
 */

import { cutLine, sewingLine, type AllowedRing } from './allowances';
import type { CoatEntry } from './coatCatalog';
import { getDraftModule } from './modules';
import { flatten } from '../geom/path';
import type { Point } from '../geom/types';

/** A ring's line in drafting space (y up); the rings come back flipped into world space. */
const upright = (path: Parameters<typeof flatten>[0]): Point[] => flatten(path).map((p) => ({ x: p.x, y: -p.y }));

/** The cloth one polygon has at height `y` between two verticals, even-odd, so a dart's lens is a hole. */
export function widthBetween(poly: readonly Point[], y: number, lo: number, hi: number): number {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
    }
  }
  xs.sort((p, q) => p - q);
  let w = 0;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const l = Math.max(xs[i]!, lo);
    const r = Math.min(xs[i + 1]!, hi);
    if (r > l) w += r - l;
  }
  return w;
}

/**
 * The darts a draft MARKS on a piece rather than cutting into its ring, as closed
 * outlines in drafting space (y up). A dart is a fold outline that closes on itself; a
 * vent's fold line does not close and is left alone.
 */
export function markedDarts(key: string, m: any): Point[][] {
  const folds = getDraftModule(key)
    .draft(m)
    .annotations.flatMap((a) => (a.kind === 'guide' && a.role === 'fold' ? [a] : []));
  const id = (p: Point): string => `${p.x.toFixed(5)},${p.y.toFixed(5)}`;
  const next = new Map<string, Point[]>();
  for (const f of folds) {
    next.set(id(f.a), [...(next.get(id(f.a)) ?? []), f.b]);
    next.set(id(f.b), [...(next.get(id(f.b)) ?? []), f.a]);
  }
  const seen = new Set<string>();
  const loops: Point[][] = [];
  for (const f of folds) {
    if (seen.has(id(f.a))) continue;
    // Walk the component; it is a loop only if every vertex has exactly two neighbours.
    const loop: Point[] = [f.a];
    let prev = f.a;
    let at = f.b;
    let closed = next.get(id(f.a))!.length === 2;
    seen.add(id(f.a));
    while (closed && id(at) !== id(f.a)) {
      const ns = next.get(id(at))!;
      if (ns.length !== 2 || seen.has(id(at))) {
        closed = false;
        break;
      }
      seen.add(id(at));
      loop.push(at);
      const [n0, n1] = ns as [Point, Point];
      const to = id(n0) === id(prev) ? n1 : n0;
      prev = at;
      at = to;
    }
    if (closed && loop.length >= 3) loops.push(loop.map((p) => ({ x: p.x, y: -p.y })));
  }
  return loops;
}

export interface CoatGirth {
  readonly built: ReturnType<CoatEntry['build']>;
  readonly body: ReturnType<CoatEntry['body']>;
  readonly chestY: number;
  readonly waistY: number;
  /** Absent where the draft draws no hip or seat line. */
  readonly hipY: number | undefined;
  /** The half girth at the chest line, by the frame. */
  readonly atChest: number;
  /** The half girth at a height below the chest line, by the scan. */
  at(y: number): number;
}

export function coatGirth(e: CoatEntry, m: any): CoatGirth {
  const built = e.build(m);
  const rings = Object.entries(built.rings)
    .filter(([name]) => name !== 'collar')
    .map(([, ring]) => ring as AllowedRing);
  const { back, front } = e.centres(built.points);
  const lo = Math.min(back, front);
  const hi = Math.max(back, front);
  const sewing = rings.map((r) => upright(sewingLine(r)));
  const cutting = rings.map((r) => upright(cutLine(r)));
  // A dart is sewn up, so what it takes out stays out below it: one that ends open at a
  // pocket mouth, still its full width, takes that width off all the way down — unless
  // the draft takes it out elsewhere (`dartTakenOutBelow`). The tailor: "the dart is
  // sewn up. you don't add the dart value to the total width".
  // An open end is a bottom EDGE: the two lowest corners close in height, next to each
  // other (it runs along the pocket line, which follows the hem and need not be level).
  // A dart closing to a point has one lowest corner well below the rest.
  const darts = markedDarts(e.key, m).map((d) => {
    const ys = d.map((p) => p.y).sort((a, b) => a - b);
    const height = ys[ys.length - 1]! - ys[0]!;
    const isOpen = ys[1]! - ys[0]! < 0.25 * height;
    const foot = isOpen ? ys[1]! : ys[0]!;
    return { outline: d, foot, open: isOpen && e.dartTakenOutBelow === undefined ? widthBetween(d, foot + 1e-3, lo, hi) : 0 };
  });
  const across = (polys: readonly Point[][], y: number): number => polys.reduce((sum, p) => sum + widthBetween(p, y, lo, hi), 0);
  const sewnUp = (y: number): number =>
    darts.reduce((sum, d) => sum + (y < d.foot ? d.open : widthBetween(d.outline, y, lo, hi)), 0);
  const at = (y: number): number => across(sewing, y) - sewnUp(y);
  // The turnings are read an inch below the chest line, where every seam has begun: a
  // three-piece coat loses four a half, a two-piece two.
  const chestY = e.chestY(built.points);
  const turnings = across(cutting, chestY - 1) - across(sewing, chestY - 1);
  const atChest = e.finishedChest ? e.finishedChest(m) / 2 : hi - lo + (e.paperAtChest?.(built.points) ?? 0) - turnings;
  return {
    built,
    body: e.body(m),
    chestY,
    waistY: e.waistY(built.points),
    hipY: e.hipY?.(built.points),
    atChest,
    at,
  };
}
