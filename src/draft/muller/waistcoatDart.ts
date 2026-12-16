import type { Point } from '../../geom/types';
import { add, cross, dist, dot, lenSq, lerp, normalize, rotate, scale, sub } from '../../geom/vec';
import type { WaistcoatBlock } from './waistcoatAlteration';

/** Leave cloth between each dart leg and the adjacent hem corner. */
export const dartTravel = 45;

type Move = (p: Point) => Point;
const midpoint = (a: Point, b: Point) => lerp(a, b, .5);

/** The Müller outline walks corner, mouth, waist, apex, waist, mouth, corner.
 * Keep the original material stations so the same operation works on every mesh. */
export function dartStations(block: WaistcoatBlock) {
  const segments = block.front.segments;
  const i = segments.findIndex(s => dist(s.to, block.tip) < 1e-6);
  const leg = (side: number) => ({
    waist: segments[i + side]!.to,
    mouth: segments[i + 2 * side]!.to,
    corner: segments[i + 3 * side]!.to,
  });
  return [leg(-1), leg(1)] as const;
}

export function dartGuide(block: WaistcoatBlock, move: Move) {
  const [left, right] = dartStations(block);
  const a = move(left.mouth), b = move(right.mouth);
  const direction = normalize(sub(move(right.corner), move(left.corner)));
  return { a, b, centre: midpoint(a, b), direction };
}

/** Shift the mouth centre along the hem, with positive mm toward the buttons.
 * Rotate both waist points together about the apex. The sloping hem requires
 * longer legs on the button side of the pattern. Add the same length to both
 * lower legs, preserving the difference between the two seam lengths. */
export function relocateDart(block: WaistcoatBlock, base: Move, mm: number): Move {
  const { centre, direction } = dartGuide(block, base);
  const tip = base(block.tip);
  const legs = dartStations(block).map(leg => ({
    ...leg, along: normalize(sub(base(leg.mouth), base(leg.waist))),
  }));
  const goal = sub(add(centre, scale(direction, mm / 10)), tip);
  const original = sub(centre, tip);
  const along = midpoint(legs[0]!.along, legs[1]!.along);
  // Solve |original + extension * along| = |goal| before swinging the dart.
  const a = lenSq(along), b = dot(original, along);
  const extension = (Math.sqrt(b * b + a * (lenSq(goal) - lenSq(original))) - b) / a;
  const ray = add(original, scale(along, extension));
  const turn = Math.atan2(cross(ray, goal), dot(ray, goal));
  const swing = (p: Point) => add(tip, rotate(sub(p, tip), turn));

  // Each side is a fan of two triangles. Interpolate displacement in material
  // coordinates so the adjacent hem corner, side seam and button stand stay put.
  const fans = legs.flatMap(({ corner, waist, mouth, along }) => {
    const dw = sub(swing(base(waist)), base(waist));
    const dm = sub(swing(add(base(mouth), scale(along, extension))), base(mouth));
    const triangle = (end: Point, delta: Point) => {
      const u = sub(waist, corner), v = sub(end, corner);
      const area = cross(u, v);
      return (p: Point) => {
        const r = sub(p, corner);
        const w = cross(r, v) / area, t = cross(u, r) / area;
        // A trued second dart can extend just beyond the original sloping
        // hem. Continue the lower triangle's affine map across that edge
        // between its endpoints, keeping the new mouth and hem continuous.
        if (w < -1e-8 && !(end === mouth && t <= 1 && p.x >= Math.min(corner.x, mouth.x) &&
            p.x <= Math.max(corner.x, mouth.x))) return;
        if (t < -1e-8 || w + t > 1 + 1e-8) return;
        return add(scale(dw, w), scale(delta, t));
      };
    };
    return [triangle(block.tip, { x: 0, y: 0 }), triangle(mouth, dm)];
  });
  return p => {
    const q = base(p);
    if (p.y <= block.tip.y) return q;
    for (const shift of fans) {
      const delta = shift(p);
      if (delta) return add(q, delta);
    }
    return q;
  };
}
