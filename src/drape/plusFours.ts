import { BAND_EXTENSION } from '../draft/firstCourse/plusFoursTrousers';
import { mirroredLabel, type Panel, type SewingPlan, type SewnSeam } from '../draft/sewingPlan';
import type { AllowedRing } from '../draft/allowances';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import { insetStretches } from '../geom/offset';
import { reverseRun } from '../geom/path';
import type { Path, Point } from '../geom/types';
import { dist } from '../geom/vec';

// Inset the original Section A and B cut lines by what the draft says each
// edge carries, retaining each edge as a run.
function netRuns(outline: Path, drafted: AllowedRing, ends: number[]): Path[] {
  const stretches = ends.map((end, i) => ({
    segments: outline.segments.slice(ends[i - 1] ?? 0, end), by: drafted.stretches[ends[i - 1] ?? 0]!.by,
  }));
  const net = insetStretches(outline.start, stretches);
  let start = net.start;
  return net.stretches.map(s => {
    const path = { start, segments: [...s.segments] };
    start = s.segments.at(-1)!.to;
    return path;
  });
}

function along(path: Path, t: number) {
  return runPointAtLength(path.start, path.segments, t * edgeLength(path));
}

const reflect = ({ x, y }: Point) => ({ x: -x, y });

/** Retain the waist stitch stations and pleat intake. Walk them by
 * arc length along the drafted edge, with the sprung end at centre back. */
function waistband(plan: SewingPlan, outline: Path, drafted: AllowedRing, firstCourse: boolean): SewingPlan {
  const base = plan.panels.find(p => p.label === 'waistband')!;
  const n = outline.segments.length;
  // MTOC walks from the front, First Course from the back.
  const runs = netRuns(outline, drafted, firstCourse ? [1, 3, 4, n] : [1, n - 3, n - 2, n]);
  const lower = firstCourse ? runs[3]! : reverseRun(runs[3]!);
  const upper = firstCourse ? reverseRun(runs[1]!) : runs[1]!;
  const extension = firstCourse ? BAND_EXTENSION : 0;
  const length = Math.max(...base.points.map(p => p.x));
  const depth = -Math.min(...base.points.map(p => p.y));
  const origin = along(lower, extension / edgeLength(lower));
  const local = (q: Point) => ({ x: origin.x - q.x, y: firstCourse ? origin.y - q.y : q.y - origin.y });
  const station = (run: Path, t: number) => local(along(run, t + (1 - t) * extension / edgeLength(run)));
  const points = base.points.map(({ x, y }) => {
    const a = station(lower, x / length), b = station(upper, x / length);
    return { x: a.x + (a.x - b.x) * y / depth, y: a.y + (a.y - b.y) * y / depth };
  });
  const other: Panel = { label: mirroredLabel(base.label), points: points.map(reflect), darts: [] };
  const seams = plan.seams.map(s => {
    if (s.a !== base.label) return s;
    if (s.join === 'waistband') return { ...s, lengthA: s.lengthA * (edgeLength(lower) - extension) / length };
    if (!extension || s.join !== 'fastening') return s;
    // Section A's four-inch extension belongs to the left half only.
    // The straight underlap ends at the fly. Catch the overlap near its tip.
    const top = points.findIndex((_, i) => base.points[i]!.x === 0 && base.points[i]!.y === -depth);
    points.length = top + 1;
    const pairs: [number, number][] = [[0, 0], [top, top]];
    for (const edge of [upper, lower]) {
      const steps = Math.round(extension / 0.25);
      for (let j = 1; j <= steps; j++) {
        const d = edge === upper ? j / steps : 1 - j / steps;
        if (edge === lower && j === steps) continue;
        const q = local(along(edge, extension * (1 - d) / edgeLength(edge)));
        if (Math.round((1 - d) * steps) === 2) {
          const under = other.points.reduce((best, p, i) =>
            dist(p, q) < dist(other.points[best]!, q) ? i : best, 0);
          pairs.push([points.length, under]);
        }
        points.push(q);
      }
      if (edge === upper) {
        const end = local(lower.start);
        const start = points.at(-1)!;
        const steps = Math.round(depth / 0.25);
        for (let j = 1; j <= steps; j++) points.push({ x: end.x, y: start.y + (end.y - start.y) * j / steps });
      }
    }
    return { ...s, pairs };
  });
  const band: Panel = { label: base.label, points, darts: [] };
  return { ...plan, panels: plan.panels.map(p => p === base ? band : p.label === other.label ? other : p), seams };
}

// Walk from the side seam across the front, then round the back.
// Each dart interrupts the hem. Both lips meet the same garter stitch.
function hemRuns(plan: SewingPlan, panel: Panel) {
  const end = (join: 'sideSeam' | 'inseam') => {
    const s = plan.seams.find(s => s.join === join && (s.a === panel.label || s.b === panel.label))!;
    const side = s.a === panel.label ? 0 : 1;
    return s.pairs.map(p => p[side]).reduce((a,b) => panel.points[a]!.y > panel.points[b]!.y ? a : b);
  };
  const from = end('sideSeam'), to = end('inseam');
  const stops = [from, ...panel.darts.filter(d => d.from > from && d.to < to).flatMap(d => [d.from, d.to]), to];
  const runs: number[][] = [];
  for (let j = 0; j < stops.length; j += 2) {
    const start = stops[j]!, last = stops[j+1]!;
    runs.push(Array.from({ length: last - start + 1 }, (_, i) => start + i));
  }
  if (panel.label === 'underside') runs.reverse().forEach(r => r.reverse());
  return runs.map(indices => {
    const lengths = [0];
    for (let i = 1; i < indices.length; i++) lengths.push(lengths[i-1]! + dist(panel.points[indices[i-1]!]!, panel.points[indices[i]!]!));
    return { indices, lengths, length: lengths.at(-1)!, label: panel.label };
  });
}

export function plusFourBands(legs: SewingPlan, waist: Path, garter: Path, rings: Readonly<Record<string, AllowedRing>>, firstCourse: boolean, small: number): SewingPlan {
  const plan = waistband(legs, waist, rings.waistband!, firstCourse);
  const n = garter.segments.length;
  const runs = netRuns(garter, rings.garter!, firstCourse ? [1, 2, n-1, n] : [n-3, n-2, n-1, n]);
  const rawTab = runs[firstCourse ? 2 : 0]!;
  const tab = { ...rawTab, segments: [...rawTab.segments] };
  if (firstCourse) {
    // Insetting the tight semicircle by ¼in can cross its cubic handles.
    // Scale the original nose about its centre to the finished width.
    const cut = garter.segments.slice(3, -2);
    const shoulder = garter.segments[2]!.to;
    const h = (cut.at(-1)!.to.y + shoulder.y) / 2;
    const ratio = 1 - rings.garter!.stretches[0]!.by / (shoulder.y - h);
    const shrink = (p: Point) => ({ x: shoulder.x + (p.x - shoulder.x) * ratio, y: h + (p.y - h) * ratio });
    tab.segments.splice(0, tab.segments.length - 1, { kind: 'line', to: shrink(shoulder) },
      ...cut.map(s => s.kind === 'line' ? s : ({ kind: 'cubic' as const, c1: shrink(s.c1), c2: shrink(s.c2), to: shrink(s.to) })));
  }
  const top = runs[firstCourse ? 1 : 3]!;
  return sewGarter(plan, tab, small, edgeLength(top));
}

// CPG supplies a pointed four-inch fastening tab and a straight band.
// Reuse the hem walks and buckle stitches without imposing MTOC's cut.
export function sewGarter(plan: SewingPlan, tab: Path, small: number, stripLength = small): SewingPlan {
  const parts = ['topside', 'underside'].flatMap(label => hemRuns(plan, plan.panels.find(p => p.label === label)!));
  const total = parts.reduce((s, p) => s + p.length, 0);
  const points: Point[] = [{ x: 0, y: 0 }];
  const seams: SewnSeam[] = [];
  for (const { indices, lengths, length, label } of parts) {
    const start = points.at(-1)!.x;
    const pairs = indices.map((b, i) => {
      if (i) points.push({ x: start + small * lengths[i]! / total, y: 0 });
      return [points.length - 1, b] as const;
    });
    seams.push({ join: 'garter', a: 'garter', b: label, pairs, lengthA: length * small / total, lengthB: length });
  }
  const throat = points.length - 1;
  // Preserve the rounded nose / gable and the change of curvature at
  // the throat, even when the rest of the trousers use a coarse mesh.
  let from = tab.start;
  for (const segment of tab.segments) {
    const edge = { start: from, segments: [segment] };
    const steps = Math.max(1, Math.round(edgeLength(edge) / 0.25));
    for (let i = 1; i <= steps; i++) {
      const q = along(edge, i / steps);
      points.push({ x: small + q.x - tab.start.x, y: tab.start.y - q.y });
    }
    from = segment.to;
  }
  const bottom = points.length - 1;
  const width = points[bottom]!.y;
  const count = Math.round(stripLength / 0.25);
  for (let i = 1; i <= count; i++) points.push({ x: small * (1 - i/count), y: width });
  const heel = points.length - 1;
  const steps = Math.round(width / 0.25);
  for (let i = 1; i < steps; i++) points.push({ x: 0, y: width * (1 - i/steps) });
  for (const pair of [[0, throat], [heel, bottom]] as const) {
    seams.push({ join: 'buckle', a: 'garter', b: 'garter', pairs: [pair], lengthA: 0, lengthB: 0 });
  }
  const band: Panel = { label: 'garter', points, darts: [] };
  return {
    ...plan, panels: [...plan.panels, band, { ...band, label: mirroredLabel(band.label), points: points.map(reflect) }],
    seams: [...plan.seams, ...seams, ...seams.map(s => ({ ...s, a: mirroredLabel(s.a), b: mirroredLabel(s.b) }))],
  };
}
