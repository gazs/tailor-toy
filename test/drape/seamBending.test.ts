import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, type MeshSeam } from '../../src/drape/mesh';
import { CANVAS_BENDING, crownWindows, seamBending, shoulderSupport } from '../../src/drape/seamBending';

it('bends trouser side seams and inseams independently without torso guides', () => {
  const g = drapeGarment('muller-no-dart-trousers');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const runs = seamBending(mesh.seams);
  for (const join of ['sideSeam', 'inseam']) {
    const seams = mesh.seams.filter(s => s.join === join);
    expect(seams.length).toBeGreaterThanOrEqual(2);
    for (const { pairs } of seams) expect(runs).toContainEqual({ pairs, multiplier: 2, restAngle: 0 });
  }
});

it('respects local overrides and leaves tacks, closures and open edges free', () => {
  const seam: MeshSeam = {
    a: 'front', b: 'front', lengthA: 1, lengthB: 1, pairs: [[1, 2], [3, 4]],
    join: 'dart', construction: { kind: 'dart', multiplier: 4, restAngle: -0.2 },
  };
  expect(seamBending([
    seam, { ...seam, join: 'ventTack' }, { ...seam, join: 'fastening' },
    { ...seam, construction: { kind: 'free' } }, { ...seam, pairs: [[0, 1]] },
  ])).toEqual([{ pairs: seam.pairs, multiplier: 4, restAngle: -0.2 }]);
  expect(() => seamBending([{ ...seam, construction: { kind: 'plain', multiplier: -1 } }])).toThrow();
});

it('presses only the upper sleeve lips and keeps released spans separate', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const original = seamBending(mesh.seams);
  const pressed = seamBending(mesh.seams, 0, true);
  const caps = mesh.seams.filter(s => s.join === 'armhole' && s.b.startsWith('topsleeve'));
  expect(caps).toHaveLength(4);
  expect(pressed.filter(r => r.stripLip !== undefined)).toHaveLength(4);
  for (const [i, run] of pressed.entries()) {
    if (!caps.some(s => s.pairs === run.pairs)) expect(run).toEqual(original[i]);
    else {
      expect(original[i]?.restAngle).toBe('sewn');
      expect(run).toMatchObject({stripLip: 1, stripWidth: 0.0127, restAngle: 'pressed'});
    }
  }
  const cap = caps[0]!;
  const parts = [cap.pairs.slice(0,3),cap.pairs.slice(5)];
  const split = seamBending(parts.map(pairs => ({...cap,pairs})), 0, true);
  expect(split.map(s => s.pairs)).toEqual(parts);
});


it('carries the sleeve curve across the shoulder match but stops at released stitches', () => {
  const press = { crown: true, multiplier: 2, restAngle: 'pressed' } as const;
  const runs = [
    { ...press, pairs: [[0, 10], [1, 11], [2, 12]] as const },
    { ...press, pairs: [[3, 12], [4, 13], [5, 14]] as const },
  ];
  const turns = crownWindows(runs, () => true);
  expect(turns.map(t => t.ids)).toEqual([[10, 11, 12, 13], [11, 12, 13, 14]]);
  expect(turns[0]!.body).toEqual([[0, 1], [1, 2], [3, 4]]);
  expect(crownWindows(runs, a => a !== 12)).toEqual([]);
  expect(crownWindows(runs, a => a !== 1)).toEqual([]);
  expect(crownWindows(runs.map(run => ({ ...run, crown: false })), () => true)).toEqual([]);
});

it('distributes the 1938 back shoulder ease and supports only the canvas side', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const shoulders = mesh.seams.filter(s => s.join === 'shoulderSeam');
  expect(shoulders).toHaveLength(2);
  const length = (a: number, b: number) => Math.hypot(
    mesh.rest[2*a]! - mesh.rest[2*b]!, mesh.rest[2*a+1]! - mesh.rest[2*b+1]!,
  );
  for (const seam of shoulders) {
    const { pairs } = seam;
    const ease = pairs.slice(1).map(([c, d], i) => {
      const [a, b] = pairs[i]!;
      return length(a, c) - length(b, d);
    });
    expect(Math.min(...ease)).toBeGreaterThan(0);
    expect(Math.max(...ease) - Math.min(...ease)).toBeLessThan(0.001);
    expect(seamBending([seam])[0]?.stripWidth).toBeUndefined();
    const spans = [pairs.slice(0, 3), pairs.slice(4)].map(part => ({ ...seam, pairs: part }));
    const runs = seamBending(spans, 0, true, shoulderSupport(g, CANVAS_BENDING));
    expect(runs.map(r => r.pairs)).toEqual(spans.map(s => s.pairs));
    for (const run of runs) expect(run).toMatchObject({ stripLip: 1, stripWidth: 75, restAngle: 'sewn' });
  }
});

it.each(['mtoc-lounge-jacket', 'lab-lounge-jacket', 'muller-two-button-jacket-sleeved', 'mtoc-db-overcoat'])(
  'supports both shoulders of %s according to the canvas and padding', key => {
    const g = drapeGarment(key);
    const shoulders = g.plan.seams.filter(s => s.join === 'shoulderSeam');
    expect(shoulders).toHaveLength(2);
    expect(shoulders.every(s => s.evenStitches)).toBe(true);
    const support = shoulderSupport(g, CANVAS_BENDING);
    expect(support?.width).toBe(75);
    expect(shoulderSupport(g, 1)).toBeUndefined();
    expect(shoulderSupport({ form: g.form }, CANVAS_BENDING)).toBeUndefined();
    expect(shoulderSupport({ canvas: g.canvas!, form: g.form.unpadded! }, CANVAS_BENDING)).toBeUndefined();
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const runs = seamBending(m.seams, 0, false, support).filter(r => r.stripWidth);
    expect(runs).toHaveLength(2);
    for (const run of runs) {
      const front = run.pairs[0]![run.stripLip!];
      expect(m.panels[m.panelOf[front]!]!.replace(/ mirrored$/, '')).toBe(g.canvas!.piece);
    }
  }, 20000,
);

it('supports the open back stay without crossing the blade or a released edge', () => {
  const paths = [[0,1,2,3,4], [5,6,7,8]];
  const turns = crownWindows([], () => true, paths);
  expect(turns.map(t => t.ids)).toEqual([[0,1,2,3],[1,2,3,4],[5,6,7,8]]);
  expect(turns[0]!.body).toEqual([[0,1],[1,2],[2,3]]);
  expect(crownWindows([], a => a !== 2, paths).map(t => t.ids)).toEqual([[5,6,7,8]]);
});
