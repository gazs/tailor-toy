import { expect, it } from 'vitest';
import { apply, reflectAcross } from '../../src/geom/mat';
import { CM_PER_IN } from '../../src/units';
import { jacketLayers } from '../../src/drape/dress';
import { collarFallStrips } from '../../src/drape/interlining';
import { cutFacings, cutTopcollar, withFacing } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { clothLayout } from '../../src/drape/onTheCloth';

it.each(['cpg-hacking-jacket', 'cpg-morning-coat', 'cpg-db-roll-collar-tuxedo', 'first-course-lounge-jacket', 'vincent-lounge-jacket', 'muller-basic-jacket', 'cpg18-sb-jacket', 'mtoc-morning-coat', 'mtoc2-sb-panel-jacket', 'srjm-jacket', 'mtoc-db-dinner-jacket', 'mtoc-db-overcoat', 'muller-two-button-jacket-sleeved'])(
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
      expect(parallel).toBeGreaterThan(10);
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
