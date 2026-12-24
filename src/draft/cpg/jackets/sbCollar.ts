import type { Path, Point } from '../../../geom/types';
import { add, cross, dist, dot, lerp, normalize, rotate, scale, sub } from '../../../geom/vec';
import { edgeLength } from '../../../geom/arclen';

// Diagram 14, p. 39. Estimate the unnamed width and depth from the cut at 45.
export function sbGorgeCut(p: Readonly<Record<string, Point>>) {
  const mouthA = p['45']!, along = normalize(sub(p['41']!, mouthA));
  const mouthB = add(mouthA, scale(along, 0.25));
  const tip = add(lerp(mouthA, mouthB, 0.5), scale({ x: along.y, y: -along.x }, 2.75));
  return { mouthA, mouthB, tip };
}

// Pocket CPG 17th, pp. 126–127, Diagram 58A. Draft in inches, y up.
// Use net seams at 8 and 9. The notch is the stitch, not the cut corner.
export function sbCollar(neck: Point, breakPoint: Point, one: Point, notch: Point,
  dart: ReturnType<typeof sbGorgeCut>, back: number, toDart: number, afterDart: number) {
  const up = normalize(sub(one, breakPoint));
  const square = (v: Point) => ({ x: -v.y, y: v.x });
  const two = add(one, scale(up, dot(sub(neck, one), up)));
  const three = add(two, scale(up, back));
  const four = add(three, scale(square(up), 0.75));
  const roll = normalize(sub(four, one)), across = square(roll);
  const seven = add(one, add(scale(roll, dot(sub(two, one), roll)), scale(across, 1.25)));

  // Swing the short portion beyond 45 about the tip to close the wedge.
  const a = sub(dart.mouthA, dart.tip), b = sub(dart.mouthB, dart.tip);
  const closed = rotate(sub(notch, dart.mouthB), Math.atan2(cross(b, a), dot(b, a)));
  const along = normalize(closed);
  const nine = add(dart.mouthA, scale(along, afterDart));
  // Lee Marsh's 1¼″ collar side. Estimate the opening from the cut
  // template at 8:46 in https://youtu.be/Mdxycv3bgp0?t=419.
  const ten = add(nine, scale(rotate(along, 62 * Math.PI / 180), 1.25));
  // Blend 7 into the gorge at 1. Walk the closed neck by sliding the
  // centre back along 1–4, preserving the stand, spring and front end.
  const reach = dist(seven, one);
  const bend: Path = { start: seven, segments: [
    { kind: 'cubic', c1: add(seven, scale(roll, -0.45 * reach)),
      c2: add(one, scale(normalize(sub(one, dart.mouthA)), 0.35 * reach)), to: one },
    { kind: 'line', to: dart.mouthA },
  ] };
  const five = add(seven, scale(roll, back + toDart - edgeLength(bend)));
  const ridge = add(five, scale(across, -1.25));
  // Text says 6 from 5. The engraving shows 4–6 as the 2″ fall.
  const six = add(add(ridge, scale(across, -2)), scale(roll, 0.25));
  const stand: Path = { start: five, segments: [
    { kind: 'line', to: seven }, ...bend.segments, { kind: 'line', to: nine },
  ] };
  const fall: Path = { start: nine, segments: [
    { kind: 'line', to: ten },
    { kind: 'cubic', c1: add(ten, scale(normalize(sub(six, ten)), 0.8 * dist(one, nine))),
      c2: add(six, scale(roll, -0.65 * dist(six, ten))), to: six },
  ] };
  return { stand, fall, ridge, one, five, six };
}
