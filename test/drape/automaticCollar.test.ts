import { expect, it } from 'vitest';
import { blockPeakCollar, collarPattern, fitCollar, turnAllowance } from '../../src/drape/automaticCollar';
import { jacketLayers, IN, dress, turnFolds, useLocalLap } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { garmentMesh } from '../../src/drape/garmentCache';
import { clothLayout } from '../../src/drape/onTheCloth';
import { CM_PER_IN } from '../../src/units';

function prepare(key: string, resolution: number | 'comparison' = .5) {
  const g = drapeGarment(key);
  const { mesh } = garmentMesh(g, true, resolution);
  const jacket = jacketLayers(mesh, key === 'mtoc-lounge-jacket');
  const layout = clothLayout(mesh, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch);
  const top = jacket.faced && cutTopcollar(mesh, jacket.faced, layout.uv);
  const pattern = top && jacket.collarLayer && collarPattern(mesh, jacket.collarLayer, top);
  return { g, mesh, layer: jacket.collarLayer, pattern };
}

it.each(['mtoc-lounge-jacket', 'lab-lounge-jacket', 'cpg-sb-jacket', 'mtoc-shawl-dinner-jacket',
  'muller-roll-collar-jacket-sleeved', 'mtoc2-naval-cape', 'cpg-raglan-overcoat'])(
  '%s finds both free edges and the shoulder marks from the sewing plan', key => {
    const { mesh, pattern, layer } = prepare(key);
    expect(pattern?.sides).toHaveLength(2);
    for (const { hem, roll, station, edge } of pattern!.sides) {
      expect(hem.length).toBeGreaterThan(2);
      expect(edge.at(-1)).toBeGreaterThan(station);
      expect(station).toBeGreaterThan(0);
      expect(roll.every(v => layer![v] === 0)).toBe(true);
      expect(hem.every(v => layer![v]! > 0)).toBe(true);
      expect(hem.slice(0,-1).every(v => !pattern!.locked.has(v))).toBe(true);
    }
    expect(jacketLayers(mesh, false, true).collarLayer).toBeUndefined();
  }, 30000);

it.each(['muller-basic-shirt', 'cpg-patrol-jacket', 'mtoc2-no1-dress-jacket'])(
  '%s has no turned coat fall', key => {
    expect(prepare(key).pattern).toBeUndefined();
  }, 30000);

it('fits a lifted fall on the comparison mesh without changing the original or moving stitches', () => {
  const { mesh, g, layer, pattern } = prepare('mtoc-reefer-jacket', 'comparison');
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  const pose = Float32Array.from(start, x => x * IN);
  const original = pose.slice(), rest = mesh.rest.slice();
  const fit = fitCollar(mesh, layer!, pattern!, pose);
  expect(fit.width).toBeGreaterThan(0);
  expect(fit.positions.every(Number.isFinite) && fit.cut.every(Number.isFinite)).toBe(true);
  expect(pose.every((x,i) => x === original[i])).toBe(true);
  expect(mesh.rest.every((x,i) => x === rest[i])).toBe(true);
  const fixed = (v: number) => layer![v]! <= 0 || pattern!.locked.has(v);
  expect(fit.positions.every((x,i) => !fixed(Math.floor(i/3)) || x === pose[i])).toBe(true);
  expect(fit.cut.every((x,i) => !fixed(Math.floor(i/2)) || x === rest[i])).toBe(true);
  expect(fit.positions.some((x,i) => x !== pose[i])).toBe(true);
  expect(fit.cut.some((x,i) => x !== rest[i])).toBe(true);
  const mean = (gaps: number[][]) => gaps.flatMap(h=>h.slice(100,201)).reduce((a,b)=>a+b,0)/202;
  expect(mean(fit.gaps)).toBeLessThan(mean(fit.original));
}, 30000);

it('presses the overcoat fall without lifting the shoulder edge or pulling the gorge', () => {
  const { mesh, g, layer, pattern } = prepare('mtoc-db-overcoat');
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  const pose = Float32Array.from(start, x => x * IN);
  const before = fitCollar(mesh, layer!, pattern!, pose, false);
  const after = fitCollar(mesh, layer!, pattern!, pose);
  // Measure the change in direction between successive edge segments
  // below the shoulder, excluding the intentionally sharp lapel end.
  for (const { hem, edge } of pattern!.sides) {
    const bend = (p: Float32Array) => {
      const direction = (i: number) => {
        const d = [0, 1, 2].map(k => p[3 * hem[i + 1]! + k]! - p[3 * hem[i]! + k]!);
        return d.map(x => x / Math.hypot(...d));
      };
      return edge.reduce((sum, run, i) => {
        if (run <= 4 || run >= 8 || i + 1 >= hem.length) return sum;
        const prev = direction(i - 1);
        return sum + Math.hypot(...direction(i).map((x, k) => x - prev[k]!));
      }, 0);
    };
    expect(bend(after.positions)).toBeLessThan(bend(before.positions));
  }
  const fixed = new Set(pattern!.locked);
  for (const { hem, edge, roll } of pattern!.sides) {
    for (const v of roll) fixed.add(v);
    hem.forEach((v, i) => { if (edge[i]! <= 4) fixed.add(v); });
  }
  const motion = (v: number) => Math.hypot(...[0, 1, 2].map(k =>
    after.positions[3*v+k]! - before.positions[3*v+k]!));
  const moved = pattern!.vertices.map(motion);
  expect(Math.max(...moved)).toBeGreaterThan(0);
  expect(Math.max(...moved)).toBeLessThanOrEqual(.015001);
  expect([...fixed].every(v => motion(v) === 0)).toBe(true);
  expect(after.cut.every((x, i) => x === before.cut[i])).toBe(true);
}, 30000);

it('presses the mess fall through to the sewn revers without moving the coat or gorge', () => {
  const { mesh, g, layer, pattern } = prepare('cpg-mess-jacket');
  expect(pattern!.sewnRevers).toBe(true);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  const pose = Float32Array.from(start, x => x * IN);
  const fit = fitCollar(mesh, layer!, pattern!, pose);
  expect(fit.positions.every((x, i) => {
    const v = Math.floor(i / 3);
    return layer![v]! > 0 && !pattern!.locked.has(v) ? Number.isFinite(x) : x === pose[i];
  })).toBe(true);
  const peak = (gaps: number[][]) => Math.max(...gaps.flatMap(row => row.slice(201)));
  expect(peak(fit.gaps)).toBeLessThanOrEqual(peak(fit.original));
}, 30000);

it('puts the extra turn of a sewn revers over the shoulder and tapers it towards the notch', () => {
  const allowance = (run: number) => 25.4 * turnAllowance(run, true);
  expect(allowance(3)).toBeLessThan(3);
  expect(allowance(5.6)).toBeGreaterThan(5);
  expect(allowance(8)).toBeLessThan(2);
  expect(turnAllowance(3)).toBeGreaterThan(turnAllowance(5.6));
});

it.each(['mtoc-morning-coat', 'mtoc-evening-dress-coat', 'cpg-deep-scye-raglan'])(
  '%s rebuilds a collapsed roll without moving the lapel or its stitches', key => {
    const { mesh, g, layer, pattern } = prepare(key);
    expect(g.plan.peakedLapel || pattern!.raglan).toBeTruthy();
    const { start } = dress(g.family, mesh, g.form, g.waist, useLocalLap(g));
    turnFolds(mesh, g.form, start);
    const pose = Float32Array.from(start, x => x * IN);
    const { vertices, sides, locked, centre } = pattern!;
    const roll = sides.flatMap(s => s.roll).filter(v => !locked.has(v));
    expect(roll.length).toBeGreaterThan(2);
    const collapsed = pose.slice();
    for (const v of roll) collapsed[3 * v + 1] = pose[3 * v + 1]! - .04;
    const blocked = blockPeakCollar(mesh, layer!, pattern!, collapsed, g.form);
    const reference = blockPeakCollar(mesh, layer!, pattern!, pose, g.form);
    for (const v of roll) {
      expect(blocked.slice(3 * v, 3 * v + 3)).toEqual(reference.slice(3 * v, 3 * v + 3));
    }
    for (const [a, b] of centre.pairs) if (!locked.has(a) && !locked.has(b)) {
      expect(blocked.slice(3 * a, 3 * a + 3)).toEqual(blocked.slice(3 * b, 3 * b + 3));
    }
    const { positions } = fitCollar(mesh, layer!, pattern!, blocked);
    const free = new Set(vertices.filter(v => !locked.has(v)));
    if (pattern!.raglan) for (const side of sides) {
      // The free front point must turn down below the roll on both sides.
      const end = side.roll.at(-1)!;
      const tip = side.hem.reduce((a, b) => Math.abs(mesh.rest[2*a]!) > Math.abs(mesh.rest[2*b]!) ? a : b);
      expect(positions[3 * tip + 1]!).toBeLessThan(positions[3 * end + 1]!);
    }
    expect(positions.every(Number.isFinite)).toBe(true);
    expect(positions.every((x, i) => free.has(Math.floor(i / 3)) || x === pose[i])).toBe(true);
  }, 30000);
