import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { dist, lerp } from '../../geom/vec';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { flipRing } from '../pieces';
import { spline } from '../plateTrace';
import type { SbJacketPoints } from './sbJacket';

/** Pocket CPG 18th, Diagram 15, pp. 40–41. Turn the plate upright:
 * distances left from O run down the arm, heights run towards the hindarm.
 * The book gives construction points but leaves the curves to the cutter. */
export function jacketSleeve(m: JacketMeasures, p: SbJacketPoints, scye: number,
  frontTo29: number, backTo22: number, underScye: number) {
  const at = (down: number, height: number): Point => ({ x: 35 - height, y: -down });
  const across = (length: number, drop: number) => {
    if (length <= Math.abs(drop)) throw new Error('CPG sleeve diagonal shorter than its drop');
    return Math.sqrt(length ** 2 - drop ** 2);
  };
  const depth = dist(p['21'], p['22']);
  const rise = dist(p['13'], p['29']);
  const five = across(frontTo29, depth - rise);
  const six = five + backTo22 + 0.25;
  const seven = scye / 12;
  const four = at(depth + 0.25, -0.875);
  const crown = at(-seven, five);
  const top = at(0, six);
  const fourteen = at(depth, 0.875);
  const lower = at(0, 0.875 + across(underScye, depth));
  // Measure from the crown, allowing for the centre-back part of the tape.
  // The diagram specifies neither elbow nor cuff girth. Scale the plate's
  // approximately 16" elbow and 12" cuff with the armhole.
  const length = m.toCuff - m.xBack - seven;
  const cuff = 6 * scye / 18.5 + 0.5;
  const elbow = 8 * scye / 18.5 + 0.5;
  const eleven = at(length + 1, 1.25 - 0.875);
  const sixteen = at(length + 1, 1.25 - 0.875 + 1.5);
  const twelve = lerp(four, eleven, 0.5);
  const thirteen = { x: twelve.x - 1, y: twelve.y };
  const fifteen = { x: thirteen.x - 1.5, y: thirteen.y };
  const seventeen = lerp(eleven, sixteen, 0.5);
  const eighteen = lerp(thirteen, fifteen, 0.5);
  const nineteen = { x: seventeen.x - across(cuff, 1.5), y: seventeen.y + 1.5 };
  const twenty = { x: eighteen.x - elbow, y: eighteen.y };
  const curve = (...points: Point[]): Path => ({ start: points[0]!, segments: spline(points) });
  const cap = curve(four, at(depth - rise, 0), at(0, seven), crown, top);
  const under = curve(fourteen, at(depth + 0.25, scye / 6), lower);
  function half(head: Path, elbowPoint: Point, wrist: Point) {
    const hind = curve(head.segments.at(-1)!.to, twenty, nineteen);
    const fore = curve(head.start, elbowPoint, wrist);
    const end: Path = { start: nineteen, segments: [{ kind: 'line', to: wrist }] };
    const ring = flipRing({ start: head.start, stretches: [head, hind, end, reverseRun(fore)]
      .map(run => ({ segments: run.segments, by: JACKET_SEAM_ALLOWANCE })) });
    const mid = lerp(elbowPoint, twenty, 0.5);
    return { ring, fore, hind, grain: [mid, { x: mid.x, y: mid.y + 10 }] };
  }
  return { cap, under, top: half(cap, thirteen, eleven), bottom: half(under, fifteen, sixteen) };
}
