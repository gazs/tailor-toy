// MTOC II, Diagram 71, p. 232. Draft upright for the fitting, with the
// forearm on the right. The laid-on cuff decoration is separate from the cut.
import type { Path, Point } from '../../geom/types';
import { add, dist, dot, lerp, normalize, scale, sub } from '../../geom/vec';
import { reverseRun } from '../../geom/path';
import { deriveJacket } from '../jacketMeasures';
import { spline } from '../plateTrace';
import { flipRing } from '../pieces';
import type { No1DressPoints } from './no1DressJacket';
import type { UniformJacketMeasures } from './uniformMeasures';

export function draftNo1DressSleeve(m: UniformJacketMeasures, p: No1DressPoints, underScye: number) {
  const { workingScale } = deriveJacket(m);
  const zero = { x: 35, y: 0 };
  const depth = dist(p['8'], p['12']) - 0.5;
  const diagonal = dist(p['12'], p['11']) + dist(p['25'], p.FP) - 0.5;
  const width = Math.sqrt(diagonal ** 2 - depth ** 2);
  const one = { x: zero.x, y: -depth };
  const two = { x: zero.x - width, y: 0 };
  const a = lerp(zero, two, 0.5);
  const b = lerp(zero, a, 0.5);
  const three = { x: a.x, y: 1.75 };

  // Square down from 1 by 1–5. Sweep the remaining sleeve measure
  // from the back pitch, deducting the two seams as in Vol. I.
  const across = normalize({ x: -width, y: -0.5 });
  const down = { x: -across.y, y: across.x };
  const along = (q: Point, n: number) => add(q, scale(across, n));
  const length = m.toCuff - m.xBack - 0.5;
  const offset = sub(two, one);
  const six = add(one, scale(down, dot(offset, down) + Math.sqrt(length ** 2 - dot(offset, across) ** 2)));
  const seven = add(six, scale(down, 1.5));
  const eight = along(seven, Math.sqrt(6.5 ** 2 - 1.5 ** 2));
  const ten = along(lerp(one, six, 0.5), 1);
  const eleven = along(ten, workingScale / 3 + 1.5);

  const twelve = along(one, 0.75);
  const thirteen = { x: twelve.x - Math.sqrt(underScye ** 2 - twelve.y ** 2), y: 0 };
  const fourteen = along(twelve, workingScale / 8 + 0.75);
  const hollow = add(lerp(twelve, fourteen, 0.5), scale(down, 0.25));
  const curve = (start: Point, ...rest: Point[]): Path => ({ start, segments: spline([start, ...rest]) });
  const cap = curve(one, b, three, two);
  const low = curve(twelve, hollow, fourteen, thirteen);
  const fore = curve(one, ten, six);
  const underFore = curve(twelve, along(ten, 0.75), along(six, 0.75));
  const hind = curve(two, eleven, eight);
  const underHind = curve(thirteen, eleven, eight);
  function half(head: Path, rear: Path, front: Path) {
    const up = reverseRun(front);
    return flipRing({ start: head.start, stretches: [
      { by: 0, segments: head.segments }, { by: 0, segments: rear.segments },
      { by: 0, segments: [{ kind: 'line', to: up.start }] }, { by: 0, segments: up.segments },
    ] });
  }
  return {
    rings: { topsleeve: half(cap, hind, fore), undersleeve: half(low, underHind, underFore) },
    edges: { 'top sleeve head': cap, 'under sleeve head': low,
      'top sleeve forearm': fore, 'under sleeve forearm': underFore,
      'top sleeve hindarm': hind, 'under sleeve hindarm': underHind },
  };
}
