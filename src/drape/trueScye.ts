import type { SewingPlan, SewnSeam } from '../draft/sewingPlan';
import { add, cross, dir, dist, dot, lerp, normalize, scale } from '../geom/vec';

// Work on the finished outline. The two corners of a paper step can survive
// the inset when the armhole and the side seam are nearly parallel.
export function trueScye(plan: SewingPlan): SewingPlan {
  const arms = plan.seams.filter(s => s.join === 'armhole');
  if (!arms.length) return plan;
  const inch = plan.units === 'cm' ? 2.54 : 1;
  const panels = plan.panels.map(p => ({ ...p, points: [...p.points] }));
  function lip(s: SewnSeam, side: 0 | 1) {
    const label = side ? s.b : s.a;
    const points = panels.find(p => p.label === label)!.points;
    const n = points.length, start = s.pairs[0]![side];
    const next = s.pairs.find(pair => pair[side] !== start);
    if (!next) return;
    const step = (next[side] - start + n) % n < n / 2 ? 1 : -1;
    const index = (k: number) => (start + k * step + n) % n;
    const at = (k: number) => points[index(k)]!;
    // Look back across the unsewn flat only. A whole back can have two
    // armholes, and a sidebody can have a junction at either end of its run.
    const ends = arms.filter(a => a.a === label).flatMap(a => [a.pairs[0]![0], a.pairs.at(-1)![0]]);
    let gap = 0;
    while (!ends.includes(index(-gap))) {
      if (++gap > 3 || dist(at(0), at(-gap)) > 0.8 * inch) return;
    }
    const origin = at(-gap);
    const axis = normalize(dir(at(1), at(3)));
    const chord = normalize(dir(origin, at(-gap - 4)));
    const across = cross(axis, chord);
    const angle = Math.atan2(Math.abs(across), dot(axis, chord));
    // A flat can already belong to the sleeve walk (T&C reefer) or to
    // the first side stitch (corpulent dress coat).
    const rim = normalize(dir(origin, at(-gap - 1)));
    const square = dot(rim, normalize(dir(at(-gap - 2), at(-gap - 3)))) < 0.5;
    const straight = dot(axis, rim) < -0.96;
    const flat = dot(normalize(dir(at(0), at(1))), axis) < 0.5;
    function close(angle: number, sign: number) {
      // Lay the seams together and give the two rims opposite tangents.
      // Walk back towards the junction from the unchanged curve, turning
      // the last inch gradually. Keep each interval's length so no sleeve
      // fullness is transferred below the pitches.
      const tangent = {
        x: axis.x * Math.cos(angle) - sign * axis.y * Math.sin(angle),
        y: axis.y * Math.cos(angle) + sign * axis.x * Math.sin(angle),
      };
      const outer = normalize(dir(at(-gap - 4), at(-gap - 5)));
      const lengths = [0, 1, 2, 3].map(k => dist(at(-gap - k), at(-gap - k - 1)));
      // If the sleeve run itself contains the square jog, walk straight
      // across its bend. Following both legs adds the tab to the scye.
      if (square) {
        const k = dot(rim, normalize(dir(at(-gap - 1), at(-gap - 2)))) < 0.5 ? 0 : 1;
        const ratio = dist(at(-gap - k), at(-gap - k - 2)) / (lengths[k]! + lengths[k + 1]!);
        lengths[k]! *= ratio;
        lengths[k + 1]! *= ratio;
      }
      let corner = at(-gap - 4);
      for (let k = 3; k >= 0; k--) {
        const length = lengths[k]!;
        corner = add(corner, scale(normalize(lerp(tangent, outer, k / 4)), -length));
        points[index(-gap - k)] = corner;
      }

      // Fade the displacement down the upper two inches of the side seam.
      // Retain the paper indices inside the fold for landmark references.
      const first = flat ? 1 : 0;
      const base = gap || flat ? at(first) : origin;
      const shift = dir(base, corner);
      for (let k = first + 1; k < 9; k++) {
        const t = Math.min(1, Math.max(0, (dist(base, at(k)) / inch - 0.5) / 1.5));
        points[index(k)] = add(at(k), scale(shift, (1 - t) ** 2 * (1 + 2 * t)));
      }
      for (let k = 1 - gap; k <= first; k++)
        points[index(k)] = lerp(corner, at(first + 1), (k + gap) / (first + 1 + gap));
      return index(-gap);
    }
    return { angle, across, stepped: gap > 0 || flat || square, straight, close };
  }
  const seams = plan.seams.map(s => {
    if (s.join !== 'sideSeam') return s;
    const a = lip(s, 0), b = lip(s, 1);
    if (!a || !b) return s;
    const turn = a.angle + b.angle - Math.PI;
    // A folded step can already share a vertex but leave a plumb rim
    // meeting the opposite curve at a sharp angle. Spare pivot sleeves,
    // where both edges deliberately slope towards the underarm.
    const kink = (a.straight || b.straight) && turn > Math.PI / 9;
    if (!a.stepped && !b.stepped && !kink) return s;
    // A plumb back can lie either side of the seam's extension. Orient
    // both tangents from the lip with the clearer transverse direction.
    const sign = Math.sign(Math.abs(a.across) > Math.abs(b.across) ? a.across : -b.across);
    const pair = [a.close(a.angle - turn / 2, sign), b.close(b.angle - turn / 2, -sign)] as const;
    return { ...s, pairs: [pair, ...s.pairs.slice(1)] };
  });
  return { ...plan, panels, seams };
}
