import { expect, it } from 'vitest';
import { apply, reflectAcross } from '../../src/geom/mat';
import { CM_PER_IN } from '../../src/units';
import { foldSides, jacketLayers } from '../../src/drape/dress';
import { collarFallStrips } from '../../src/drape/interlining';
import { cutFacings, cutTopcollar, shawlFacing, withFacing } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, gorgeDarts } from '../../src/drape/mesh';
import { clothLayout } from '../../src/drape/onTheCloth';

it.each(['cpg-mess-jacket', 'cpg-hacking-jacket', 'cpg-morning-coat', 'cpg-db-roll-collar-tuxedo', 'first-course-lounge-jacket', 'vincent-lounge-jacket', 'muller-basic-jacket', 'cpg18-sb-jacket', 'mtoc-morning-coat', 'mtoc2-sb-panel-jacket', 'srjm-jacket', 'mtoc-db-dinner-jacket', 'mtoc-db-overcoat', 'muller-two-button-jacket-sleeved'])(
  '%s cuts each facing along the curved edge and matches the front at chest level',
  (key) => {
    const g = drapeGarment(key);
    const cut = g.facing!;
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const { rollAngle } = jacketLayers(m);
    const layout = clothLayout(m, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch);
    const f = cutFacings(m, cut, rollAngle!, layout.point);
    expect(f.flat.every(Number.isFinite)).toBe(true);
    expect(f.shellFaces.reduce((a, b) => a + b, 0)).toBe(f.faces.length / 3);
    const at = (v: number) => ({ x: m.rest[2 * v]!, y: m.rest[2 * v + 1]! });
    for (const label of [cut.piece, cut.piece + ' mirrored']) {
      const panel = m.panels.indexOf(label);
      const axis = m.folds[label]![0]!;
      const fold = reflectAcross(axis[0]!, axis[1]!);
      let matched = false;
      let parallel = 0;
      for (const [a, b] of f.rim) {
        const i = f.source[a]!, j = f.source[b]!;
        if (m.panelOf[i] !== panel) continue;
        const p = apply(fold, at(i)), q = apply(fold, at(j));
        // Skip the roll line and gorge. The front edge follows one
        // lengthwise cloth coordinate, even as it bows in the pattern.
        if (Math.abs(f.flat[2 * a]! - f.flat[2 * b]!) > 1e-4) continue;
        parallel++;
        const t = (cut.chest - p.y) / (q.y - p.y);
        if (!(t >= 0 && t <= 1)) continue;
        const uv = layout.point(panel, { x: p.x + t * (q.x - p.x), y: cut.chest });
        for (const k of [0, 1]) {
          expect((1 - t) * f.flat[2 * a + k]! + t * f.flat[2 * b + k]!).toBeCloseTo(uv[k]!, 4);
        }
        matched = true;
      }
      expect(matched, label).toBe(true);
      // The net gorge on the First Course block leaves ten complete intervals.
      expect(parallel).toBeGreaterThanOrEqual(key === 'first-course-lounge-jacket' ? 10 : 11);
    }
    // On a flat panel the facing is a cloth thickness out, right side up.
    const n = m.panelOf.length;
    const positions = Float32Array.from({ length: 3 * n }, (_, k) => k % 3 === 2 ? 0 : m.rest[2 * Math.floor(k / 3) + k % 3]!);
    const shell = { positions, colours: new Float32Array(3 * n), flat: layout.uv, insideOut: new Uint8Array(n), faces: m.faces };
    const drawn = withFacing(shell, f, [1, 1, 1], true);
    expect(new Set(drawn.facingId.subarray(0, n))).toEqual(new Set([0]));
    expect(new Set(drawn.facingId.subarray(n))).toEqual(new Set([1, 2]));
    expect(drawn.extraFaces).toHaveLength(6 * f.rim.length);
    expect(drawn.insideOut!.subarray(n).every((v) => v === 1)).toBe(true);
    expect(drawn.positions[3 * n + 2]).toBeCloseTo(0.6 / 25.4, 5);

    const interlining = new Float32Array(f.source.length);
    interlining[0] = 0.4 / 25.4;
    const backed = withFacing(shell, { ...f, interlining }, [1, 1, 1], true);
    expect(backed.positions[3 * n + 2]).toBeCloseTo(1 / 25.4, 5);
    expect(backed.positions[3 * n + 5]).toBe(drawn.positions[3 * n + 5]);

    // Reuse the rim and indices as the facing moves on a curved shell.
    const bent = positions.map((v, i) => i % 3 === 2 ? Math.sin(positions[i - 2]!) : v);
    const updated = drawn.positions.slice();
    updated.set(bent);
    drawn.deform(updated);
    const rebuilt = withFacing({ ...shell, positions: bent }, f, [1, 1, 1], true);
    expect(updated.every((v, i) => v === rebuilt.positions[i])).toBe(true);
  }, 20000,
);

it('rounds both collar edges through the original stitches and updates the rim with the cloth', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { faced, neckline } = jacketLayers(m, true);
  const flat = Float32Array.from(m.rest);
  const top = cutTopcollar(m, faced!, flat)!;
  const fallEdges = collarFallStrips(m, neckline!, 1).map(s => s.vertices);
  const n = m.panelOf.length;
  const positions = Float32Array.from({ length: 3*n }, (_, i) =>
    i % 3 === 2 ? 0 : flat[2*Math.floor(i/3) + i%3]!);
  const shell = { positions, flat, faces: m.faces, insideOut: new Uint8Array(n), colours: new Float32Array(3*n) };
  const plain = withFacing(shell, top, [1,1,1], true);
  const rounded = withFacing(shell, { ...top, fallEdges }, [1,1,1], true);
  const segments = fallEdges.reduce((sum, row) => sum + row.length - 1, 0);
  expect(segments).toBeGreaterThan(0);
  expect(rounded.positions.length - plain.positions.length).toBe(9 * segments);
  expect(rounded.faces.length - plain.faces.length).toBe(6 * segments);
  expect(rounded.extraFaces.length - plain.extraFaces.length).toBe(6 * segments);
  expect(rounded.positions.subarray(0, 3*n).every((x, i) => x === positions[i])).toBe(true);
  const bent = positions.map((x, i) => i % 3 === 2 ? Math.sin(positions[i-2]!) : x);
  rounded.positions.set(bent);
  rounded.deform(rounded.positions);
  const rebuilt = withFacing({ ...shell, positions: bent }, { ...top, fallEdges }, [1,1,1], true);
  expect(rounded.positions.every((x, i) => x === rebuilt.positions[i])).toBe(true);
});

it.each([
  'cpg-hunt-tail-coat', 'cpg-hunt-frock-coat', 'cpg-naval-reefer-jacket',
  'cpg-raf-service-jacket', 'cpg-naval-greatcoat', 'cpg-army-greatcoat', 'cpg-raf-greatcoat',
  'cpg-block-overcoat', 'cpg-db-chesterfield', 'cpg-corpulent-chesterfield',
  'cpg-db-ulster', 'cpg-guards-coat', 'cpg-split-sac-overcoat',
  'cpg-overcoat-sleeve', 'cpg-split-sleeve',
])('%s faces both turned fronts through to the lapel points', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds);
  const cut = g.facing!;
  expect(cut.piece).toBe('forepart');
  const layout = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
  const f = cutFacings(m, cut, jacketLayers(m).rollAngle!, layout.point);
  expect(f.flat.every(Number.isFinite)).toBe(true);
  expect(new Set(f.facingId)).toEqual(new Set([1, 2]));
  for (const sign of [1, -1]) {
    const label = sign === 1 ? 'forepart' : 'forepart mirrored';
    const panel = m.panels.indexOf(label);
    const rim = f.rim.map(([i]) => f.source[i]!).filter(v => m.panelOf[v] === panel);
    // The nearest shell vertex to the break may be below the turn.
    // Follow the actual fold and require coverage at its first interior stitch.
    const fold = m.foldEdges.filter(([a]) => m.panelOf[a] === panel);
    expect(fold.length).toBeGreaterThan(1);
    expect(rim).toContain(fold[0]![1]);
    const distance = (v: number) => Math.hypot(m.rest[2*v]! - sign * cut.point.x, m.rest[2*v+1]! - cut.point.y);
    const nearest = m.panelOf.reduce((d, id, v) => id === panel ? Math.min(d, distance(v)) : d, Infinity);
    expect(Math.min(...rim.map(distance))).toBeCloseTo(nearest, 5);
  }
}, 20000);

it.each(['mtoc-dinner-jacket', 'cpg-hunt-tail-coat', 'cpg-sb-blazer', 'cpg-raf-greatcoat'])('%s faces what turns, and nothing flat, where the crease crosses the sewn dart', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layout = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
  const facing = cutFacings(m, g.facing!, jacketLayers(m).rollAngle!, layout.point);
  const fronts = foldSides(m).filter(f => m.panels[m.panelOf[f.on[0]!]!]!.startsWith('forepart'));
  expect(fronts).toHaveLength(2);
  const turned = new Set(fronts.flatMap(f => f.side));
  for (const { a: label, pairs } of gorgeDarts(m)) {
    const legs = new Set(pairs.flat());
    let faced = 0;
    for (let i = 0; i < m.faces.length; i += 3) {
      const corners = [...m.faces.subarray(i, i + 3)];
      if (m.panels[m.panelOf[corners[0]!]!] !== label || !corners.some(v => legs.has(v))) continue;
      expect(facing.shellFaces[i / 3]).toBe(corners.some(v => turned.has(v)) ? 1 : 0);
      faced += facing.shellFaces[i / 3]!;
    }
    expect(faced).toBeGreaterThan(1);
  }
});

it.each([
  ['mtoc-shawl-dinner-jacket', 0.5],
  ['mtoc-shawl-dinner-jacket', 0.75],
  ['mtoc-shawl-dinner-jacket', 'comparison'],
  ['cpg-db-roll-collar-tuxedo', 0.5],
  ['cpg-db-roll-collar-tuxedo', 0.75],
] as const)('cuts an uninterrupted %s shawl facing over any closed dart at %s spacing', (key, spacing) => {
  const g = drapeGarment(key);
  expect(g.plan.shawlFacing).toBe(true);
  const m = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const { rollAngle, faced } = jacketLayers(m);
  const layout = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
  const top = cutTopcollar(m, faced!, layout.uv)!;
  const lapel = cutFacings(m, g.facing!, rollAngle!, layout.point);
  // The whole shawl follows the facing grain, independent of the
  // stripe match applied to a separate topcollar at the back neck.
  top.flat.fill(NaN);
  const cloth = shawlFacing(m, top, lapel);
  const pose = new Float32Array(3 * m.panelOf.length);
  cloth.source.forEach((v, i) => pose.set([cloth.flat[2*i]!, cloth.flat[2*i+1]!, 0], 3*v));
  const relaxed = shawlFacing(m, top, lapel, pose);
  expect(relaxed.flat.every(Number.isFinite)).toBe(true);
  for (const [i] of cloth.rim) {
    expect(relaxed.flat[2*i]).toBe(cloth.flat[2*i]);
    expect(relaxed.flat[2*i+1]).toBe(cloth.flat[2*i+1]);
  }
  const rim = new Set(cloth.rim.flat().map(i => cloth.source[i]));
  expect(cloth.flat.every(Number.isFinite)).toBe(true);
  for (const label of ['forepart', 'forepart mirrored']) {
    const seams = m.seams.filter(s => s.join === 'collar' && s.b === label);
    // Diagram 21 leaves its gorge dart untaken, so one seam runs to the rim.
    const darted = key === 'mtoc-shawl-dinner-jacket';
    expect(seams).toHaveLength(darted ? 2 : 1);
    // Its first stitches lie on the stand, behind the roll and clear of the facing.
    const gorge = seams.at(-1)!.pairs.filter(([, b]) => darted || lapel.source.includes(b));
    expect(gorge.length).toBeGreaterThan(3);
    // The shared check stays within one stitch of the facing even
    // where the dart or ease maps two samples onto one.
    for (const [a,b] of gorge) {
      const i = top.source.indexOf(a), j = lapel.source.indexOf(b);
      expect(Math.hypot(cloth.flat[2*i]! - lapel.flat[2*j]!,
        cloth.flat[2*i+1]! - lapel.flat[2*j+1]!)).toBeLessThan(0.25);
    }
    // The roll stitch ends the facing's own edge.
    for (const [a,b] of gorge.slice(darted ? 0 : 1,-1)) {
      expect(rim.has(a) || rim.has(b)).toBe(false);
    }
    expect(rim.has(gorge.at(-1)![0])).toBe(true);
    const dart = gorgeDarts(m).find(s => s.a === label);
    expect(!!dart).toBe(darted);
    if (dart) expect(dart.pairs.some(([a,b]) => cloth.source.includes(a) && cloth.source.includes(b))).toBe(false);
  }
});
