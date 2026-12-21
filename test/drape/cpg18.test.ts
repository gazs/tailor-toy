import { it, expect } from 'vitest';
import { draftSbJacket, FRONT_CUT_WIDTH, underArmCutWidth, pocketMouth } from '../../src/draft/cpg18/sbJacket';
import { hisJacketMeasures } from '../../src/drape/body';
import { drapeGarment } from '../../src/drape/garments';
import { draftSbJacketPieces } from '../../src/draft/cpg18/sbJacketPieces';
import { sewingStretches } from '../../src/draft/allowances';
import { edgeLength } from '../../src/geom/arclen';
import { closestOnPolyline, closestOnSegment } from '../../src/geom/intersect';
import { flatten } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';
import { dist } from '../../src/geom/vec';

it.each([0, 0.375, 1])('sews both CPG cuts at the drafted widths with a %s″ chest allowance', clothesAtChest => {
  const tuning = { clothesAtChest };
  const g = drapeGarment('cpg18-sb-jacket', tuning);
  const { points } = draftSbJacket({ ...hisJacketMeasures(tuning), fullLength: 29 }, tuning);
  const { back, front } = pocketMouth(points);
  expect(g.pockets?.hip[0]).toEqual([back, front]);
  expect(g.pockets?.breast).toHaveLength(4);
  expect(g.facing?.point).toEqual(points.LP);
  expect(g.canvas?.piece).toBe('forepart');
  for (const label of ['forepart', 'forepart mirrored']) {
    const panel = g.plan.panels.find(p => p.label === label)!;
    const seams = g.plan.seams.filter(s => s.a === label && s.b === label && s.join === 'dart');
    expect(seams).toHaveLength(2);
    const widths = seams.map(s => Math.max(...s.pairs.map(([a, b]) => dist(panel.points[a]!, panel.points[b]!))));
    // Sampled stitches can straddle the exact waist level.
    expect(Math.abs(widths[0]! - underArmCutWidth(points))).toBeLessThan(1 / 128);
    expect(Math.abs(widths[1]! - FRONT_CUT_WIDTH)).toBeLessThan(1 / 128);
  }
});

it('keeps the original CPG shoulder available and the armhole pitches fixed', () => {
  const cut = (cpgShoulderForward: number) => drapeGarment('cpg18-sb-jacket', { cpgShoulderForward });
  const base = cut(0);
  const sleeve = (g: typeof base) => g.plan.panels.filter(p => p.label.includes('sleeve'));
  const collarLength = (g: typeof base) => g.plan.seams.find(s => s.join === 'collar' && s.b === 'back')!.lengthB!;
  for (const amount of [0.125, 0.5, 0.625, 1]) {
    const fitted = cut(amount);
    expect(collarLength(fitted)).toBeGreaterThan(collarLength(base));
    // Walking the offset curves can introduce floating-point roundoff.
    for (const [i, panel] of sleeve(fitted).entries()) {
      const original = sleeve(base)[i]!;
      expect(panel.points).toHaveLength(original.points.length);
      expect(Math.max(...panel.points.map((q, j) => dist(q, original.points[j]!)))).toBeLessThan(1e-9);
    }
  }
});

// Independently walk a fine polyline to the perpendicular foot of a paper mark.
function walk(path: Path, mark: Point) {
  const line = flatten(path, 1e-6);
  let length = 0, best = Infinity, at = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!;
    const hit = closestOnSegment(a, b, mark);
    if (hit.dist < best) {
      best = hit.dist;
      at = length + dist(a, hit.point);
    }
    length += dist(a, b);
  }
  return at;
}

it.each([35, 75])('joins the dart to the sewn scye and walks Diagram 15 at %s%% step rise', scyeRiseAtStep => {
  const t = { scyeRiseAtStep };
  const m = { ...hisJacketMeasures(t), fullLength: 29 };
  const { rings, points: p, edges } = draftSbJacketPieces(m, t);
  const front = sewingStretches(rings.forepart!)[1]!, back = sewingStretches(rings.back!)[2]!;
  const down = ({ x, y }: Point) => ({ x, y: -y });
  const { plan } = drapeGarment('cpg18-sb-jacket', t);
  for (const panel of plan.panels.filter(q => q.label.startsWith('forepart'))) {
    const dart = panel.darts[0]!;
    const tip = panel.points[dart.apex!]!;
    expect(panel.points[dart.junction!]).toEqual(tip);
    expect(plan.seams.some(s => s.a === panel.label && s.join === 'armhole' &&
      s.marks?.some(k => s.pairs[k]![0] === dart.junction))).toBe(true);
    const unmirrored = { x: Math.abs(tip.x), y: tip.y };
    expect(closestOnSegment(down(p['37']), down(p.UC), unmirrored).dist).toBeLessThan(1e-6);
    expect(closestOnPolyline(flatten(front, 1e-6), unmirrored).dist).toBeLessThan(1e-5);
  }

  const scye = edgeLength(front) + edgeLength(back);
  const depth = dist(p['21'], p['22']), rise = dist(p['13'], p['29']);
  const f = walk(front, down(p['29'])), b = walk(back, down(p['22']));
  const cut = flatten(edges['front scye']!, 1e-6);
  const x = p.P.x;
  const i = cut.findIndex((q, j) => j > 0 && q.y < p['29'].y && (q.x - x) * (cut[j - 1]!.x - x) <= 0);
  const a = cut[i - 1]!, z = cut[i]!;
  const pitch = { x, y: a.y + (z.y - a.y) * (x - a.x) / (z.x - a.x) };
  const under = scye - walk(front, down(pitch)) - b;
  const top = plan.panels.find(q => q.label === 'topsleeve')!.drafted!;
  const bottom = plan.panels.find(q => q.label === 'undersleeve')!.drafted!;
  expect(top[3]!.cut.y).toBeCloseTo(m.toCuff - m.xBack - scye / 12 + 1, 4);
  expect(35 - top[1]!.cut.x).toBeCloseTo(Math.sqrt(f ** 2 - (depth - rise) ** 2) + b + 0.25, 3);
  expect(35 - bottom[1]!.cut.x).toBeCloseTo(0.875 + Math.sqrt(under ** 2 - depth ** 2), 3);
});
