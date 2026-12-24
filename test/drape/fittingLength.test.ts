import { sewingStretches } from '../../src/draft/allowances';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';
import { sleeveScye } from '../../src/draft/mtoc/sleeveScye';
import { closestOnPolyline } from '../../src/geom/intersect';
import { flatten } from '../../src/geom/path';
import { dress, jacketLayers, torsoSupport } from '../../src/drape/dress';
import { expect, it } from 'vitest';
import { drapeGarment, loungeDroppedPitchPlan, loungeSleevePlan } from '../../src/drape/garments';
import { buildMesh, cropMesh, fittingStage } from '../../src/drape/mesh';

it('separates sleeves from both body panels during sewing while leaving the armhole stitches free', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  for (const plan of [g.plan, loungeDroppedPitchPlan()]) {
    const m = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const guides = (mesh: typeof m, stayed = false) => {
      const { start } = dress(g.family, mesh, g.form, g.waist);
      return torsoSupport(mesh, g.form, start, stayed).divider;
    };
    expect(guides(fittingStage(m, 'bodice'))).toBeUndefined();
    const { limit, direction } = guides(m)!;
    const stayed = guides(m, true)!;
    expect(stayed.direction).toEqual(direction);
    const outer = direction.findIndex(s => s === 1);
    expect(stayed.limit[outer]! - limit[outer]!).toBeCloseTo(0.12 * 0.0254, 6);
    const armhole = new Set(m.seams.filter(s => s.join === 'armhole').flatMap(s => s.pairs.flat()));
    for (const v of armhole) expect(direction[v]).toBe(0);
    const guided = new Set<string>();
    direction.forEach((sign, v) => {
      if (!sign) return;
      const panel = m.panels[m.panelOf[v]!]!;
      guided.add(panel);
      expect(sign * Math.sign(limit[v]!)).toBe(panel.includes('sleeve') ? 1 : -1);
    });
    for (const side of ['', ' mirrored']) {
      for (const panel of ['back', 'forepart', 'topsleeve', 'undersleeve']) {
        expect(guided.has(panel + side)).toBe(true);
      }
    }
  }
});

it('shortens the lounge body while retaining sleeves, collar, armhole stitches and surviving buttons', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const rest = full.rest.slice();
  for (const length of [14, 18, 22]) {
    const m = cropMesh(full, -length, ['back', 'forepart']);
    const used = new Set(m.faces);
    expect(used.size).toBe(m.panelOf.length);
    const ends = m.panels.map(() => 0);
    for (const [v, panel] of m.panelOf.entries()) ends[panel] = Math.max(ends[panel]!, -m.rest[2 * v + 1]!);
    for (const [i, label] of m.panels.entries()) {
      if (/^(back|forepart)/.test(label)) {
        expect(ends[i]).toBeLessThanOrEqual(length);
        expect(ends[i]).toBeGreaterThan(length - 1);
      } else {
        expect(m.panelOf.filter((p) => p === i).length).toBe(full.panelOf.filter((p) => p === i).length);
      }
    }
    expect(m.seams.find((s) => s.join === 'fastening')!.pairs).toHaveLength(length === 14 ? 1 : 2);
    for (const s of m.seams) {
      expect(s.pairs.every(([a, b]) => used.has(a) && used.has(b))).toBe(true);
      if (s.join === 'armhole') {
        const source = full.seams.find((f) => f.join === s.join && f.a === s.a && f.b === s.b)!;
        expect(s.pairs).toHaveLength(source.pairs.length);
      }
    }
    expect(m.foldEdges.length).toBe(m.foldSides.length);
  }
  expect(full.rest).toEqual(rest);
});

it('removes both collar halves before dressing and preserves the sampled coat and lapels', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const source of [full, cropMesh(full, -14, ['back', 'forepart'])]) {
    const m = fittingStage(source, 'without-collar');
    expect(m.panels).toEqual(source.panels.filter(label => !label.includes('collar')));
    expect(m.panels.length).toBe(source.panels.length - 2);
    expect(m.seams.some(s => s.join === 'collar' || s.a.includes('collar') || s.b.includes('collar'))).toBe(false);
    expect(m.seams.filter(s => s.join === 'shoulderSeam')).toHaveLength(2);
    expect(Object.keys(m.folds)).toEqual(Object.keys(source.folds).filter(label => !label.includes('collar')));
    expect(m.foldSides.length).toBe(m.foldEdges.length);
    expect(m.foldEdges.length).toBeGreaterThan(0);
    const used = new Set(m.faces);
    expect(used.size).toBe(m.panelOf.length);
    expect(m.seams.every(s => s.pairs.every(([a, b]) => used.has(a) && used.has(b)))).toBe(true);
    const retained = source.rest.filter((_, i) => !source.panels[source.panelOf[i >> 1]!]!.includes('collar'));
    expect(m.rest).toEqual(retained);
    expect(source.panels).toContain('collar');
  }
});

it('dresses the lounge bodice alone at full and cropped lengths', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const bodice = fittingStage(full, 'bodice');
  expect(bodice.panels).toEqual(['back', 'forepart', 'back mirrored', 'forepart mirrored']);
  for (const m of [bodice, cropMesh(bodice, -14, ['back', 'forepart'])]) {
    expect(m.seams.some(s => s.join === 'armhole' || s.join === 'collar')).toBe(false);
    expect(m.seams.filter(s => s.join === 'shoulderSeam')).toHaveLength(2);
    expect(m.seams.find(s => s.join === 'fastening')!.pairs).toHaveLength(m === bodice ? 2 : 1);
    const { start } = dress(g.family, m, g.form, g.waist);
    expect(start.length).toBe(3 * m.panelOf.length);
    expect(start.every(Number.isFinite)).toBe(true);
    expect(jacketLayers(m).faced?.some(Boolean)).toBe(true);
    for (const seam of m.seams) {
      expect(seam.pairs.every(([a,b]) => m.panels[m.panelOf[a]!] === seam.a && m.panels[m.panelOf[b]!] === seam.b)).toBe(true);
    }
  }
});

it('keeps the collar and lapels attached when fitting without sleeves', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const source of [full, cropMesh(full, -14, ['back', 'forepart'])]) {
    const m = fittingStage(source, 'without-sleeves');
    expect(m.panels).toEqual(['back', 'forepart', 'collar', 'back mirrored', 'forepart mirrored', 'collar mirrored']);
    expect(m.seams.some(s => s.join === 'armhole')).toBe(false);
    expect(m.seams.filter(s => s.join === 'collar').map(s => s.pairs.length))
      .toEqual(source.seams.filter(s => s.join === 'collar').map(s => s.pairs.length));
    expect(m.seams.find(s => s.join === 'fastening')!.pairs).toHaveLength(source === full ? 2 : 1);
    expect(new Set(m.faces).size).toBe(m.panelOf.length);
    expect(jacketLayers(m).faced?.some(Boolean)).toBe(true);
    expect(dress(g.family, m, g.form, g.waist).start.every(Number.isFinite)).toBe(true);
  }
});

it('transfers Diagram 24 pitch A across the allowance at both B and E', () => {
  const cut = draftJacketPieces(JACKET_EXAMPLE_MEASURES);
  const a = sleeveScye(JACKET_EXAMPLE_MEASURES, cut).frontPitch;
  expect(a.y - cut.points['1'].y).toBeCloseTo(0.75, 6);
  const net = sewingStretches(cut.rings.forepart!)[1]!;
  const { point } = closestOnPolyline(flatten(net, 1e-7), { x: a.x, y: -a.y });
  const g = drapeGarment('mtoc-lounge-jacket');
  for (const plan of [g.plan, loungeDroppedPitchPlan()]) {
    const mesh = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    for (const side of ['', ' mirrored']) {
      const run = (piece: string) => mesh.seams.find(s =>
        s.join === 'armhole' && s.a === 'forepart' + side && s.b === piece + side)!;
      const a = run('topsleeve').pairs[0]![0];
      expect(run('undersleeve').pairs.at(-1)![0]).toBe(a);
      expect(Math.abs(mesh.rest[2 * a]!)).toBeCloseTo(point.x, 3);
      expect(mesh.rest[2 * a + 1]).toBeCloseTo(-point.y, 3);
    }
  }
});

it('distributes the shorter B undersleeve over the whole lower armhole without moving the pitches', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(g.plan.sleevePitch).toBe('B');
  for (const side of ['', ' mirrored']) {
    const sleeve = 'undersleeve' + side;
    const runs = ['back', 'forepart'].map(piece => mesh.seams.find(s =>
      s.join === 'armhole' && s.a === piece + side && s.b === sleeve)!);
    expect(runs[0]!.pairs.at(-1)![1]).toBe(runs[1]!.pairs[0]![1]);
    const panel = g.plan.panels.find(p => p.label === sleeve)!;
    for (const end of [0, -1]) {
      const run = runs.at(end)!;
      const source = g.plan.seams.find(s => s.join === run.join && s.a === run.a && s.b === sleeve)!;
      const point = panel.points[source.pairs.at(end)![1]]!;
      const v = run.pairs.at(end)![1];
      expect(mesh.rest[2 * v]).toBeCloseTo(point.x, 5);
      expect(mesh.rest[2 * v + 1]).toBeCloseTo(-point.y, 5);
    }
    const length = (a: number, b: number) =>
      Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!, mesh.rest[2*a+1]! - mesh.rest[2*b+1]!);
    const ratios = runs.flatMap(({ pairs }) => pairs.slice(1).map(([a, b], i) =>
      length(b, pairs[i]![1]) / length(a, pairs[i]![0])));
    // Keep the distribution even across the new stitch at the dart.
    expect(Math.max(...ratios) - Math.min(...ratios)).toBeLessThan(0.012);
    // The standard B setting leaves a shorter undersleeve than the E
    // setting. Measure the actual shortage across both lower runs.
    const sewn = (k: 0 | 1) => runs.reduce((total, run) => total + run.pairs.slice(1)
      .reduce((sum, pair, i) => sum + length(run.pairs[i]![k], pair[k]), 0), 0);
    expect(sewn(0) - sewn(1)).toBeCloseTo(0.8, 2);
  }
});

it('lowers both hindarm joins to E while retaining the cut, front pitch and B balance marks', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const lower = loungeDroppedPitchPlan();
  expect(lower.panels).toEqual(g.plan.panels);
  expect(lower.seams.filter(s => s.join !== 'armhole')).toEqual(g.plan.seams.filter(s => s.join !== 'armhole'));
  const m = buildMesh(lower, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const side of ['', ' mirrored']) {
    const rear = lower.seams.find(s => s.join === 'armhole' && s.a === 'back' + side && s.b === 'topsleeve' + side)!;
    expect(rear.marks).toHaveLength(1);
    const standard = g.plan.seams.find(s => s.join === rear.join && s.a === rear.a && s.b === rear.b)!;
    const [b, sleeveEnd] = standard.pairs.at(-1)!;
    const [e, end] = rear.pairs.at(-1)!;
    expect(rear.pairs[rear.marks![0]!]![0]).toBe(b);
    expect(end).toBe(sleeveEnd);
    const points = lower.panels.find(p => p.label === rear.a)!.points;
    expect(points[e]!.y - points[b]!.y).toBeCloseTo(0.75, 1);
    const under = m.seams.filter(s => s.join === 'armhole' && s.b === 'undersleeve' + side);
    const back = m.seams.find(s => s.join === 'armhole' && s.a === rear.a && s.b === rear.b)!;
    expect(back.pairs.at(-1)![0]).toBe(under.find(s => s.a === rear.a)!.pairs[0]![0]);
    const intervals = (k: 0 | 1) => under.flatMap(s => s.pairs.slice(1).map((pair, i) => {
      const a = 2 * pair[k], b = 2 * s.pairs[i]![k];
      return Math.hypot(m.rest[a]! - m.rest[b]!, m.rest[a + 1]! - m.rest[b + 1]!);
    }));
    const body = intervals(0), sleeve = intervals(1);
    const ratios = body.map((length, i) => sleeve[i]! / length);
    expect(Math.max(...ratios) - Math.min(...ratios)).toBeLessThan(0.012);
    const walk = (k: 0 | 1) => intervals(k).reduce((a, b) => a + b, 0);
    expect(walk(0) - walk(1)).toBeCloseTo(0.056, 2);
    const front = (plan: typeof lower) => plan.seams.find(s =>
      s.join === 'armhole' && s.a === 'forepart' + side && s.b === 'topsleeve' + side)!.pairs[0];
    expect(front(lower)).toEqual(front(g.plan));
  }
});

it('walks E to B plain and concentrates sleevehead fullness over the shoulder on both sides', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(loungeDroppedPitchPlan(), g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const side of ['', ' mirrored']) {
    const ease = (piece: string) => {
      const run = mesh.seams.find(s => s.join === 'armhole' && s.a === piece + side && s.b === 'topsleeve' + side)!;
      return run.pairs.slice(1).map((pair, i) => {
        const walk = (k: 0 | 1) => {
          const a = 2 * pair[k], b = 2 * run.pairs[i]![k];
          return Math.hypot(mesh.rest[a]! - mesh.rest[b]!, mesh.rest[a + 1]! - mesh.rest[b + 1]!);
        };
        return walk(1) - walk(0);
      });
    };
    const front = ease('forepart'), back = ease('back');
    expect(Math.abs(back.pop()!)).toBeLessThan(0.01);
    expect(Math.min(...front, ...back)).toBeGreaterThan(0);
    expect(front.at(-1)!).toBeGreaterThan(2 * front[0]!);
    expect(back[0]!).toBeGreaterThan(2 * back.at(-1)!);
    const total = [...front, ...back].reduce((sum, amount) => sum + amount, 0);
    expect(total).toBeCloseTo(1.235, 2);
  }
});

it('spreads the stand and back neck stitches evenly at either sleeve pitch', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  for (const plan of [g.plan, loungeDroppedPitchPlan()]) {
    const m = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const runs = m.seams.filter(s => s.join === 'collar');
    expect(runs).toHaveLength(4);
    for (const { pairs, a, b } of runs) {
      const original = plan.seams.find(s => s.join === 'collar' && s.a === a && s.b === b)!;
      expect(original.evenStitches).toBe(true);
      for (const lip of [0, 1] as const) {
        const panel = plan.panels.find(p => p.label === (lip ? b : a))!;
        for (const end of [0, -1]) {
          const point = panel.points[original.pairs.at(end)![lip]]!;
          const v = pairs.at(end)![lip];
          expect(m.rest[2 * v]).toBeCloseTo(point.x, 5);
          expect(m.rest[2 * v + 1]).toBeCloseTo(-point.y, 5);
        }
        // The forepart turns sharply near the notch. Chords spanning
        // that corner are shorter than the sampled arc on the paper.
        if (lip === 1 && b.startsWith('forepart')) continue;
        const intervals = pairs.slice(1).map((pair, i) => {
          const a = 2 * pairs[i]![lip], b = 2 * pair[lip];
          return Math.hypot(m.rest[b]! - m.rest[a]!, m.rest[b + 1]! - m.rest[a + 1]!);
        });
        expect(Math.max(...intervals) - Math.min(...intervals)).toBeLessThan(0.04);
      }
    }
  }
});

it('keeps a boundary edge on both lips of every eased shoulder, side and collar stitch interval', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const plans = [g.plan, loungeDroppedPitchPlan(),
    drapeGarment(g.key, undefined, 'forward', 'centre').plan,
    drapeGarment(g.key, undefined, 'forward', 'side').plan];
  for (const plan of plans) {
    const full = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const cuts = plan === g.plan
      ? [full, ...[14, 18, 22].map(length => cropMesh(fittingStage(full, 'bodice'), -length, ['back', 'forepart']))]
      : [full];
    for (const m of cuts) {
      const edge = (a: number, b: number) => Math.min(a, b) * m.panelOf.length + Math.max(a, b);
      const count = new Map<number, number>();
      m.faces.forEach((v, i) => {
        const key = edge(v, m.faces[i % 3 === 2 ? i - 2 : i + 1]!);
        count.set(key, (count.get(key) ?? 0) + 1);
      });
      const withCollar = m === full && plan.sleevePitch !== undefined;
      const runs = m.seams.filter(s => s.join === 'sideSeam' || s.join === 'shoulderSeam' || (withCollar && s.join === 'collar'));
      expect(runs).toHaveLength(withCollar ? 8 : 4);
      for (const { pairs } of runs) {
        for (let i = 1; i < pairs.length; i++) {
          for (const k of [0, 1] as const) expect(count.get(edge(pairs[i - 1]![k], pairs[i]![k]))).toBe(1);
        }
      }
    }
  }
});

it('increases B sleeve ease from A, leaves the shoulder plain and shares the rest down to B', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const side of ['', ' mirrored']) {
    const sleeve = 'topsleeve' + side;
    const run = (piece: string) => mesh.seams.find(s => s.join === 'armhole' && s.b === sleeve && s.a === piece + side)!;
    const front = run('forepart'), rear = run('back');
    const point = (v: number) => [mesh.rest[2*v]!, mesh.rest[2*v+1]!] as const;
    const distance = (v: number, w: number) => Math.hypot(point(v)[0]-point(w)[0], point(v)[1]-point(w)[1]);
    const ease = (s: typeof front) => s.pairs.slice(1).map(([a, b], i) =>
      distance(b, s.pairs[i]![1]) - distance(a, s.pairs[i]![0]));
    const f = ease(front), b = ease(rear);
    expect(f[0]).toBeGreaterThan(0);
    // Avoid concentrating the front fullness in the last eased stitch.
    const fullness = f.reduce((sum, x) => sum + x, 0);
    expect(Math.max(...f) / fullness).toBeLessThan(0.2);
    expect(Math.max(...f.slice(-4, -1)) - Math.min(...f.slice(-4, -1))).toBeLessThan(0.02);
    expect(fullness).toBeCloseTo(1.334, 2);
    for (let i = 1; i < f.length - 1; i++) expect(f[i]).toBeGreaterThan(f[i - 1]!);
    expect(Math.abs(f.at(-1)!)).toBeLessThan(0.01);
    expect(Math.abs(b[0]!)).toBeLessThan(0.01);
    expect(Math.min(...b.slice(1))).toBeGreaterThan(0);
    expect(front.pairs.at(-1)![1]).toBe(rear.pairs[0]![1]);
    const panel = g.plan.panels.find(p => p.label === sleeve)!;
    for (const s of [front, rear]) {
      const original = g.plan.seams.find(q => q.join === s.join && q.a === s.a && q.b === s.b)!;
      for (const i of [0, -1]) {
        const q = panel.points[original.pairs.at(i)![1]]!;
        const v = s.pairs.at(i)![1];
        expect(point(v)[0]).toBeCloseTo(q.x, 5);
        expect(point(v)[1]).toBeCloseTo(-q.y, 5);
      }
    }
  }
});

it('can shift rear fullness toward B while preserving the shoulder and pitch matches', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const runs = (easeTowardB: boolean) => {
    const m = buildMesh({ ...g.plan, easeTowardB }, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    return m.seams.filter(s => s.join === 'armhole' && s.b.startsWith('topsleeve')).map(s => ({
      front: s.a.startsWith('forepart'),
      points: s.pairs.map(([, v]) => [m.rest[2*v]!, m.rest[2*v+1]!] as const),
    }));
  };
  const even = runs(false), biased = runs(true);
  expect(biased).toHaveLength(4);
  biased.forEach(({front, points}, i) => {
    const original = even[i]!.points;
    if (front) return expect(points).toEqual(original);
    expect(points.slice(0, 2)).toEqual(original.slice(0, 2));
    expect(points.at(-1)).toEqual(original.at(-1));
    const last = (p: typeof points) => Math.hypot(p.at(-1)![0] - p.at(-2)![0], p.at(-1)![1] - p.at(-2)![1]);
    expect(last(points)).toBeGreaterThan(last(original));
  });
});

it('walks each lounge half collar to the trued shoulder and notch', () => {
  for (const plan of [drapeGarment('mtoc-lounge-jacket').plan, loungeDroppedPitchPlan()]) {
    for (const s of plan.seams.filter(s => s.join === 'collar')) {
      const points = plan.panels.find(p => p.label === s.b)!.points;
      const edge = s.pairs.map(([, v]) => points[v]!);
      const sewn = edge.slice(1).reduce((sum, p, i) =>
        sum + Math.hypot(p.x - edge[i]!.x, p.y - edge[i]!.y), 0);
      expect(s.lengthA).toBeCloseTo(sewn, 3);
      expect(s.lengthB).toBeCloseTo(sewn, 3);
      expect(sewn).toBeCloseTo(s.b.startsWith('back') ? 3.148 : 5.347, 2);
    }
    const cb = plan.seams.find(s => s.join === 'centreBackSeam' && s.a === 'collar')!;
    expect(cb.construction?.kind).toBe('pressedOpen');
  }
});


it('keeps both pitch and shoulder matches while shifting front fullness towards the shoulder', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const plan = loungeSleevePlan(false, 'lower-quarter');
  const build = (shift: boolean) => buildMesh({ ...plan, ...(shift ? { frontEase: 'toward-shoulder' as const } : {}) }, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const a = build(false), b = build(true);
  for (const side of ['', ' mirrored']) {
    const run = (m: typeof a) => m.seams.find(s => s.join === 'armhole' && s.a === 'forepart' + side && s.b === 'topsleeve' + side)!;
    const r1 = run(a), r2 = run(b);
    const xy = (m: typeof a, v: number) => [m.rest[2*v]!, m.rest[2*v+1]!] as const;
    for (const i of [0, -1]) expect(xy(b, r2.pairs.at(i)![1])).toEqual(xy(a, r1.pairs.at(i)![1]));
    const interval = (m: typeof a, r: typeof r1, i: number) => {
      const p = xy(m, r.pairs[i]![1]), q = xy(m, r.pairs[i+1]![1]);
      return Math.hypot(p[0]-q[0], p[1]-q[1]);
    };
    expect(interval(b, r2, 0)).toBeLessThan(interval(a, r1, 0));
    expect(interval(b, r2, r2.pairs.length-3)).toBeGreaterThan(interval(a, r1, r1.pairs.length-3));
  }
});

it('refines both crown lips and builds the ease to the shoulder then tapers to B', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const plan = loungeSleevePlan(false, 'lower-quarter');
  const build = (frontEase: 'fine-taper' | 'fine-shoulder') =>
    buildMesh({ ...plan, frontEase }, g.creases, 0.375, g.folds, g.pleatFolds, g.fine);
  const base = build('fine-shoulder'), trial = build('fine-taper');
  for (const m of [base, trial]) expect(Object.values(m.missing).every(n => !n)).toBe(true);
  for (const side of ['', ' mirrored']) for (const body of ['forepart', 'back']) {
    const pairs = (m: typeof base) => m.seams.find(s => s.join === 'armhole' &&
      s.a === body + side && s.b === 'topsleeve' + side)!.pairs;
    const pts = (m: typeof base, v: number) => [m.rest[2*v]!, m.rest[2*v+1]!] as const;
    const lengths = (m: typeof base, lip: 0 | 1) => {
      const path = pairs(m).map(p => pts(m, p[lip]));
      return path.slice(1).map(([x, y], i) => Math.hypot(x - path[i]![0], y - path[i]![1]));
    };
    expect(pairs(trial).length).toBe(plan.seams.find(s => s.join === 'armhole' &&
      s.a === body + side && s.b === 'topsleeve' + side)!.pairs.length);
    for (const i of [0, -1]) expect(pts(base, pairs(base).at(i)![1])).toEqual(pts(trial, pairs(trial).at(i)![1]));
    const arm = lengths(trial, 0);
    expect(arm).toEqual(lengths(base, 0));
    const ratios = lengths(trial, 1).map((l, i) => l / arm[i]! - 1);
    expect(Math.min(...ratios)).toBeGreaterThan(0);
    expect((ratios.at(-1)! - ratios[0]!) * (body === 'forepart' ? 1 : -1)).toBeGreaterThan(0.1);
  }
});

it('uses the 1938 sleeve-head measurement without adding the across-back', () => {
  const { plan } = drapeGarment('tc-db-reefer-jacket');
  // The plate marks 23½ inches along the baseline. The sloping cuff
  // extends the full vertical span of the sewn outline by about an inch.
  for (const label of ['topsleeve', 'topsleeve mirrored']) {
    const ys = plan.panels.find(p => p.label === label)!.points.map(p => p.y);
    const span = Math.max(...ys) - Math.min(...ys);
    expect(span).toBeGreaterThan(24);
    expect(span).toBeLessThan(25);
  }
});

it.each(['muller-basic-shirt', 'muller-roll-collar-jacket-sleeved', 'cpg-blouse-jacket'])(
  'removes the complete collar and sleeve assemblies independently on %s', key => {
    const g = drapeGarment(key);
    const full = buildMesh(g.plan, g.creases, 0.75, g.folds, g.pleatFolds, g.fine);
    for (const stage of ['without-collar', 'without-sleeves', 'bodice'] as const) {
      const m = fittingStage(full, stage);
      expect(m.panels).toEqual(full.panels.filter(label => {
        if (label.includes('collar')) return stage === 'without-sleeves';
        if (/sleeve|cuff/.test(label)) return stage === 'without-collar';
        return true;
      }));
      expect(m.seams.every(s => m.panels.includes(s.a) && m.panels.includes(s.b))).toBe(true);
      expect(dress(g.family, m, g.form, g.waist).start.every(Number.isFinite)).toBe(true);
    }
  },
);

it('keeps the vent edges on the same cloth when removing sleeves and collar', () => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', 'side');
  const full = buildMesh(g.plan, g.creases, 0.75, g.folds, g.pleatFolds, g.fine);
  const points = (m: typeof full) => m.vents?.map(({ edge, underlap }) =>
    [edge, underlap].map(vs => vs.map(v => [m.panels[m.panelOf[v]!], m.rest[2*v], m.rest[2*v+1]])));
  expect(full.vents?.length).toBeGreaterThan(0);
  expect(points(fittingStage(full, 'bodice'))).toEqual(points(full));
});
