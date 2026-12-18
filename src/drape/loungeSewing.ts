import { isCoatFront } from './coatSleeves';
import type { SewingPlan } from '../draft/sewingPlan';
import type { JacketPoints } from '../draft/mtoc/loungeJacket';
import { insidePolygon } from '../geom/triangulate';
import { dist, lerp } from '../geom/vec';
import type { Point } from '../geom/types';

/** Stop a floating dart at its last stitch if the tip lies beyond the sewn edge. */
export function trimDartTips(plan: SewingPlan) {
  return plan.panels.map(panel => {
    const points = [...panel.points];
    // Point 20 is on the cut scye. The floating dart stops at its last
    // paired stitch if the inset armhole leaves that tip outside the cloth.
    const darts = panel.darts.map(d => {
      const tip = (d.from + d.to) / 2;
      if (!Number.isInteger(tip) || d.apex !== undefined) return d;
      const outline = [...points.slice(0, d.from), ...points.slice(d.to)];
      return insidePolygon(outline, points[tip]!) ? d : { ...d, omitTip: true };
    });
    return { ...panel, points, darts };
  });
}

/**
 * True the lounge's underarm on the sewing line. The forepart's two inset
 * lines intersect inside its step. On the back they diverge, leaving a
 * quarter-inch tab. Both ends of that tab would otherwise be pulled to
 * the very same undersleeve stitch via the forepart.
 *
 * Use a single junction on the back side seam, carrying the drafted drop
 * between the steps over to the inset lines. This is a making-up choice.
 * Lower the shared front sleeve pitch ⅛″ on the sewn scye only.
 */
export function loungeSewing(plan: SewingPlan, p: JacketPoints): SewingPlan {
  const panels = trimDartTips(plan);
  const points = (label: string) => panels.find(panel => panel.label === label)!.points;
  // Move the shared stitch after sampling. Before sampling, a ⅛″ change
  // can round back to the original ¼″ outline sample. Both B and E use A.
  const pitchShift = new Map<string, number>();
  for (const s of plan.seams) {
    if (s.join !== 'armhole' || !s.a.startsWith('forepart') || !s.b.startsWith('topsleeve')) continue;
    const front = points(s.a), i = s.pairs[0]![0];
    const a = front[i]!;
    front[i] = atHeight(front, i, a.y + 1 / 8);
    pitchShift.set(s.a, Math.sign(front[i]!.y - a.y) * dist(a, front[i]!));
  }
  const drop = p['18'].y - p.SE.y;
  const seams = plan.seams.map(s => {
    // The longer stand skips some outline samples when paired to the neck.
    // Keep a single mesh edge between stitches on each lip so the loose
    // samples cannot buckle through the fall when the collar turns down.
    if (s.join === 'shoulderSeam' || s.join === 'collar') return { ...s, evenStitches: true };
    if (s.join === 'armhole' && pitchShift.has(s.a)) {
      const shift = pitchShift.get(s.a)!;
      return { ...s, lengthA: s.lengthA + (s.b.startsWith('topsleeve') ? shift : -shift) };
    }
    if (s.join !== 'sideSeam') return s;

    const back = points(s.a), front = points(s.b);
    const [step, underarm] = s.pairs[0]!;
    const scye = plan.seams.find(q => q.join === 'armhole' && q.a === s.a && q.pairs.at(-1)![0] === step - 1);
    if (!scye) throw Error('Lounge back step must follow the rear armhole');
    const corner = step - 1;
    const [i, j] = s.pairs[s.marks![0]!]!;
    const start = atHeight(back, step, front[underarm]!.y - drop);
    // Nearest samples at BM differ by over ⅛in on the two lips.
    back[i] = atHeight(back, i, -p.BM.y);
    front[j] = atHeight(front, j, -p.BM.y);
    // Resample the straight run above BM.
    // Keeping the original samples here would double back over the junction.
    for (let k = corner; k < i; k++) back[k] = lerp(start, back[i]!, (k - corner) / (i - corner));
    const pairs = s.pairs.slice();
    pairs[0] = [corner, underarm];
    return { ...s, pairs, evenStitches: true };
  });
  trueNeck(panels, seams);
  return { ...plan, panels, seams, mirrorGrid: true };
}

// The front scye near A and both side seams run downwards in the plan's y-down frame.
function atHeight(points: Point[], i: number, y: number): Point {
  let k = i;
  while (k > 0 && points[k]!.y > y) k--;
  while (k + 1 < points.length && points[k + 1]!.y < y) k++;
  const a = points[k]!, b = points[k + 1]!;
  if (!b || !(a.y <= y && y <= b.y && b.y > a.y)) throw Error('Lounge seam does not cross the requested height');
  return lerp(a, b, (y - a.y) / (b.y - a.y));
}

// Lay the two net shoulders together at their original neck points.
// In this frame u runs away from the join on each side, v along the
// shoulder towards the scye. Fit two cubics through the shared origin.
function trueNeck(panels: readonly { label: string; points: Point[] }[], seams: SewingPlan['seams']) {
  for (const shoulder of seams.filter(s => s.join === 'shoulderSeam')) {
    const sides = ([0, 1] as const).map(side => {
      const label = side === 0 ? shoulder.a : shoulder.b;
      const points = panels.find(p => p.label === label)!.points;
      const collar = seams.find(s => s.join === 'collar' && s.b === label)!;
      const ids = collar.pairs.map(pair => pair[1]);
      const end = shoulder.pairs.at(-1)![side];
      if (ids[0] !== end) ids.reverse();
      const origin = points[end]!, next = points[shoulder.pairs.at(-2)![side]]!;
      const length = Math.hypot(next.x - origin.x, next.y - origin.y);
      const x = (next.x - origin.x) / length, y = (next.y - origin.y) / length;
      const edge = ids.map(i => {
        const dx = points[i]!.x - origin.x, dy = points[i]!.y - origin.y;
        return { u: Math.abs(dx * y - dy * x), v: dx * x + dy * y };
      });
      // Blend into the unaltered neckline about 1¾″ from the join.
      let endIndex = 1;
      while (endIndex < ids.length - 2 && dist(origin, points[ids[endIndex]!]!) < 1.75) endIndex++;
      const { u: span, v: rise } = edge[endIndex]!;
      const nextPoint = edge[endIndex + 1]!;
      const slope = (nextPoint.v - rise) / (nextPoint.u - span);
      return { ids, points, x, y, edge, endIndex, span, rise, slope };
    });
    // The outgoing slopes are opposite. Equate the second derivatives
    // at the join to choose the common tangent, without forcing it square.
    const [back, front] = sides;
    const curvature = ({ span, rise, slope }: typeof sides[number]) =>
      (6 * rise / span - 2 * slope) / span;
    const tangent = (curvature(back!) - curvature(front!)) / (4 / back!.span + 4 / front!.span);
    for (const side of sides) {
      const { ids, points, x, y, edge, endIndex, span, rise, slope } = side;
      const startSlope = side === back ? tangent : -tangent;
      for (let i = 1; i < endIndex; i++) {
        const { u, v } = edge[i]!;
        const t = u / span;
        const shift = rise * t * t * (3 - 2 * t)
          + u * (1 - t) * ((1 - t) * startSlope - t * slope) - v;
        const p = points[ids[i]!]!;
        points[ids[i]!] = { x: p.x + x * shift, y: p.y + y * shift };
      }
    }
  }
}

/** Walk the trued net edges, including outline samples skipped by the
 * first collar's stitch pairs. The notch and nape are fixed endpoints. */
export function loungeNeckline(plan: SewingPlan) {
  const walk = (label: string) => {
    const points = plan.panels.find(p => p.label === label)!.points;
    const { pairs } = plan.seams.find(s => s.join === 'collar' && s.b === label)!;
    const start = pairs[0]![1], end = pairs.at(-1)![1];
    const step = label === 'back' ? 1 : -1;
    let length = 0;
    for (let i = start; i !== end;) {
      const next = (i + step + points.length) % points.length;
      length += dist(points[i]!, points[next]!);
      i = next;
    }
    return length;
  };
  const front = plan.seams.find(s => s.join === 'collar' && isCoatFront(s.b) && !s.b.endsWith(' mirrored'))!;
  return { back: walk('back'), front: walk(front.b) };
}
