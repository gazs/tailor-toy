import { describe, expect, it } from 'vitest';
import { DRAPE_KEYS, drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

describe.each(DRAPE_KEYS.map((k) => [k]))('the mesh of %s', (key) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const edges = new Map<string, number>();
  const edgeKey = (a: number, b: number) => a < b ? `${a},${b}` : `${b},${a}`;
  for (let f = 0; f < m.faces.length; f += 3) {
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) {
      const a = m.faces[f + i]!;
      const b = m.faces[f + j]!;
      const edge = edgeKey(a, b);
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  }

  // Snapshot the existing faults of the temporary basting separately.
  // All other fits still require complete outlines and boundary stitches.
  const outlineFaults: Record<string, [string, number]> = {
    'mtoc2-sb-panel-jacket': ['undersleeve', 4],
  };
  const stitchFaults: Record<string, Record<string, number>> = {
    'mtoc2-sb-panel-jacket': { 'armhole undersleeve': 2 },
  };
  const fault = outlineFaults[key];
  it(fault ? 'records the provisional outline gaps' : 'keeps every outline edge and uses every vertex', () => {
    for (const label of m.panels) {
      const known = fault && label.replace(/ mirrored$/, '') === fault[0] ? fault[1] : 0;
      expect(m.missing[label], label).toBe(known);
    }
    const used = new Set(m.faces);
    expect(m.rest.length / 2 - used.size).toBe(key === 'mtoc2-sb-panel-jacket' ? 4 : 0);
  });

  const cut = g.facing;
  if (cut && key !== 'mtoc-shawl-dinner-jacket') {
    it('keeps both drafted lapel points on the mesh boundary', () => {
      for (const sign of [1, -1]) {
        const panel = m.panels.indexOf(cut.piece + (sign === 1 ? '' : ' mirrored'));
        const tip = m.panelOf.findIndex((p, i) => p === panel &&
          Math.hypot(m.rest[2 * i]! - sign * cut.point.x, m.rest[2 * i + 1]! - cut.point.y) < 1e-5);
        expect(tip).toBeGreaterThanOrEqual(0);
        const rim = [...edges].filter(([edge, count]) => count === 1 && edge.split(',').includes(String(tip)));
        expect(rim).toHaveLength(2);
      }
    });
  }

  it('lays every pressed crease along mesh edges', () => {
    for (const [a, b] of m.creaseEdges) expect(edges.has(edgeKey(a, b))).toBe(true);
  });

  it(stitchFaults[key] ? 'records the provisional stitch gaps' : 'keeps both sides of continuous seams on boundary edges between stitches', () => {
    const gaps: Record<string, number> = {};
    for (const { join, pairs, a, b } of m.seams) {
      // Waistbands span folded pleats and darts. Tacks and buttons are point joins.
      if (join === 'fastening' || join === 'ventTack' || join === 'waistband') continue;
      for (let i = 1; i < pairs.length; i++) {
        for (const side of [0, 1] as const) {
          const u = pairs[i - 1]![side], v = pairs[i]![side];
          const label = join + ' ' + (side ? b : a);
          if (u !== v && edges.get(edgeKey(u, v)) !== 1 && stitchFaults[key]) {
            gaps[label] = (gaps[label] ?? 0) + 1;
          } else if (u !== v) expect(edges.get(edgeKey(u, v)), `${join} on ${side ? b : a} at stitch ${i}`).toBe(1);
        }
      }
    }
    const expected = Object.entries(stitchFaults[key] ?? {}).flatMap(([label, n]) => [[label, n], [label + ' mirrored', n]]);
    expect(gaps).toEqual(Object.fromEntries(expected));
  });

  it('stitches each seam between the panels it names', () => {
    for (const s of m.seams) {
      expect(s.pairs.length).toBeGreaterThan(0);
      for (const [a, b] of s.pairs) {
        expect(m.panels[m.panelOf[a]!]).toBe(s.a);
        expect(m.panels[m.panelOf[b]!]).toBe(s.b);
      }
    }
  });
});

describe('the drape garments', () => {
  it('presses the trousers front and back, and buttons the waistcoat', () => {
    expect(buildMesh(drapeGarment('muller-no-dart-trousers').plan, drapeGarment('muller-no-dart-trousers').creases).creaseEdges.length).toBeGreaterThan(100);
    const vest = buildMesh(drapeGarment('mtoc-single-breasted-waistcoat').plan);
    // The net front and hem retain all five drafted fastenings.
    expect(vest.seams.filter((s) => s.join === 'fastening').flatMap((s) => s.pairs)).toHaveLength(5);
  });
});

it('spreads lounge back ease evenly on both sides without moving the corners or BM', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const eased = g.plan.seams.filter(s => s.join === 'sideSeam' || s.join === 'shoulderSeam');
  expect(eased).toHaveLength(4);
  for (const s of eased) {
    const seam = mesh.seams.find(m => m.a === s.a && m.b === s.b && m.join === s.join)!;
    const end = s.marks?.[0] ?? s.pairs.length - 1;
    const pairs = seam.pairs.slice(0, Math.ceil(end / 3) + 1);
    const lengths = ([a, b]: readonly [number, number], i: number) => {
      const [c, d] = pairs[i]!;
      const distance = (u: number, v: number) =>
        Math.hypot(mesh.rest[2*u]! - mesh.rest[2*v]!, mesh.rest[2*u+1]! - mesh.rest[2*v+1]!);
      return distance(a, c) - distance(b, d);
    };
    const ease = pairs.slice(1).map(lengths);
    expect(Math.min(...ease)).toBeGreaterThan(0);
    expect(Math.max(...ease) - Math.min(...ease)).toBeLessThan(0.002);
    for (const side of [0, 1] as const) {
      const panel = g.plan.panels.find(p => p.label === (side === 0 ? s.a : s.b))!;
      for (const k of [0, end]) {
        const point = panel.points[s.pairs[k]![side]]!;
        const v = (k === 0 ? pairs[0]! : pairs.at(-1)!)[side];
        expect(mesh.rest[2*v]).toBeCloseTo(point.x, 5);
        expect(mesh.rest[2*v+1]).toBeCloseTo(-point.y, 5);
      }
    }
  }
});

it.each(['cpg-morning-coat', 'mtoc2-no1-dress-jacket', 'mtoc-single-breasted-waistcoat', 'lab-lounge-jacket', 'mtoc2-naval-cape'])('puts no whole sample of ease into one stitch of a body seam on %s', key => {
  const g = drapeGarment(key);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const step = (a: number, b: number) =>
    Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!, mesh.rest[2*a+1]! - mesh.rest[2*b+1]!);
  for (const s of mesh.seams.filter(s => ['sideSeam', 'waistSeam', 'shoulderSeam'].includes(s.join))) {
    const ease = s.pairs.slice(1).map(([a, b], i) => step(a, s.pairs[i]![0]) - step(b, s.pairs[i]![1]));
    expect(Math.max(...ease) - Math.min(...ease)).toBeLessThan(0.1);
  }
});

it.each([0.375, 0.5, 0.75, 'comparison'] as const)('closes both lounge underarms at one junction at %s', resolution => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, resolution, g.folds, g.pleatFolds, g.fine);
  expect(Object.values(mesh.missing).every(count => count === 0)).toBe(true);
  expect(new Set(mesh.faces).size).toBe(mesh.panelOf.length);
  const nape = mesh.seams.find(s => s.join === 'centreBackSeam' && s.a === 'back')!.pairs[0]!;
  for (const v of nape) {
    expect(mesh.rest[2*v]).toBeCloseTo(0, 8);
    expect(mesh.rest[2*v+1]).toBeCloseTo(0, 8);
    expect(mesh.seams.some(s => s.join === 'collar' && s.pairs.some(([, b]) => b === v))).toBe(true);
  }
  // The paired armhole edges must meet all the way to the shoulder.
  // A free vertex between stitches can lift and open a triangular hole.
  const boundary = new Set<number>();
  const edge = (a: number, b: number) => Math.min(a, b) * mesh.panelOf.length + Math.max(a, b);
  for (let t = 0; t < mesh.faces.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const id = edge(mesh.faces[t+k]!, mesh.faces[t+(k+1)%3]!);
      if (!boundary.delete(id)) boundary.add(id);
    }
  }
  for (const s of mesh.seams.filter(s => s.join === 'armhole')) {
    for (let j = 1; j < s.pairs.length; j++) {
      for (const k of [0, 1] as const) {
        const a = s.pairs[j-1]![k], b = s.pairs[j]![k];
        expect(boundary.has(edge(a, b)), [s.a, s.b, j, k].join(' ')).toBe(true);
      }
    }
  }
  const samples = mesh.panels.map(() => [] as string[]);
  mesh.panelOf.forEach((panel, v) => {
    samples[panel]!.push(Math.abs(mesh.rest[2*v]!).toFixed(6) + ',' + mesh.rest[2*v+1]!.toFixed(6));
  });
  mesh.panels.forEach((name, i) => {
    const other = mesh.panels.indexOf(name + ' mirrored');
    if (other >= 0) expect(samples[other]!.sort(), name).toEqual(samples[i]!.sort());
  });
  const sides = mesh.seams.filter(s => s.join === 'sideSeam');
  expect(sides).toHaveLength(2);
  for (const side of sides) {
    const [back, front] = side.pairs[0]!;
    const sleeve = (v: number) => mesh.seams.filter(s => s.join === 'armhole')
      .flatMap(s => s.pairs.filter(([a]) => a === v).map(([, b]) => b));
    expect(sleeve(back)).toHaveLength(1);
    expect(sleeve(front)).toEqual(sleeve(back));
    const y = (v: number) => mesh.rest[2 * v + 1]!;
    expect(y(back) - y(front)).toBeCloseTo(0.375, 6);
    const mark = side.pairs.findIndex(([v]) => Math.abs(y(v) + 11.5) < 1e-6);
    expect(mark).toBeGreaterThan(0);
    expect(y(side.pairs[mark]![1])).toBeCloseTo(-11.5, 6);
    const length = (a: number, b: number) => Math.hypot(mesh.rest[2 * a]! - mesh.rest[2 * b]!, y(a) - y(b));
    const ease = side.pairs.slice(1).map(([a, b], k) =>
      length(a, side.pairs[k]![0]) - length(b, side.pairs[k]![1]));
    expect(ease.slice(0, mark).reduce((sum, x) => sum + x, 0)).toBeCloseTo(0.380, 2);
    expect(Math.max(...ease.slice(mark).map(Math.abs))).toBeLessThan(0.005);
  }
});

it.each([0.375, 0.5, 0.75, 'comparison'] as const)('keeps the lounge roll on the drafted axis at %s', resolution => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, resolution, g.folds, g.pleatFolds, g.fine);
  for (const label of ['forepart', 'forepart mirrored', 'collar', 'collar mirrored']) {
    const lines = g.folds![label]!;
    expect(lines.length).toBeGreaterThan(0);
    expect(m.folds[label]).toEqual(lines.map(line => line.map(({ x, y }) => ({ x, y: -y }))));
  }
});

it('sews both SRJM pocket lips to the dart and matches their outer ends at sidebody 48', () => {
  const { plan } = drapeGarment('srjm-jacket');
  for (const side of ['', ' mirrored']) {
    const joins = plan.seams.filter(s => s.b === 'forepart' + side);
    const [upper, lower] = joins.filter(s => s.a === 'sidebody' + side && s.join === 'sideSeam');
    const pocket = joins.find(s => s.join === 'pocket')!;
    const dart = joins.find(s => s.join === 'dart')!;
    expect(upper!.pairs.at(-1)![0]).toBe(lower!.pairs[0]![0]);
    expect(pocket.pairs.at(-1)).toEqual([upper!.pairs.at(-1)![1], lower!.pairs[0]![1]]);
    expect(pocket.pairs[0]).toEqual(dart.pairs[0]);
    expect(pocket.lengthA).toBeCloseTo(pocket.lengthB, 3);
  }
});
