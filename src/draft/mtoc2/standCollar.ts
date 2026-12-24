import { cubicLength, splitCubicAtLength } from '../../geom/arclen';
import type { Path, Point, Segment } from '../../geom/types';

// Diagram 71, Section A, pp. 231–232. Work from the fold towards the
// front, reflected horizontally from the engraving. Net, in inches, y up.
const rise = 0.75;
const rake = 0.375;
export const defaultStandHeight = 1.75;

function neckCurve(width: number) {
  return {
    p0: { x: 0, y: 0 }, c1: { x: width / 3, y: 0 },
    c2: { x: 2 * width / 3, y: rise / 3 }, p3: { x: width, y: rise },
  };
}

const line = (to: Point): Segment => ({ kind: 'line', to });
const cubic = ({ c1, c2, p3 }: ReturnType<typeof neckCurve>): Segment => ({ kind: 'cubic', c1, c2, to: p3 });

export function draftStandCollar(linen: number, height = defaultStandHeight) {
  const width = linen / 2;
  const neck = neckCurve(width);
  const zero = { x: width, y: 0 }, one = neck.p0, two = { x: 0, y: height }, three = neck.p3;
  // The text gives no separate rule for 4. Place it on the upright through 3
  // with 4–5 horizontal, preserving the specified sloping length 3–5.
  const four = { x: width, y: rise + Math.sqrt(height ** 2 - rake ** 2) };
  const five = { x: width - rake, y: four.y };
  // Fair both edges square to the fold with a parabolic rise.
  const top: Segment = { kind: 'cubic', c1: { x: 2 * five.x / 3, y: height + (five.y - height) / 3 },
    c2: { x: five.x / 3, y: height }, to: two };
  const path: Path = { start: one, segments: [cubic(neck), line(five), top, line(one)] };
  return { points: [zero, one, two, three, four, five] as const, path };
}

// The fitting sews to the coat's actual cut edges. Adjust the horizontal
// span only, then put the shoulder match on the curve by arc length.
export function fittedStandCollar(span: number, shoulder: number, height = defaultStandHeight): Path {
  let width = span;
  for (let i = 0; i < 5; i++) width += span - cubicLength(neckCurve(width));
  const { path } = draftStandCollar(2 * width, height);
  const [back, front] = splitCubicAtLength(neckCurve(width), shoulder);
  return { start: path.start, segments: [cubic(back), cubic(front), ...path.segments.slice(1)] };
}
