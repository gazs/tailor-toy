import { describe, expect, it } from 'vitest';
import { dress } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';
import { pleatLighting, splitPresses, vertexNormals } from '../../src/drape/glView';
import { buildMesh } from '../../src/drape/mesh';

describe.each(['forward', 'reverse'] as const)('CPG %s pleats', (lay) => {
  it('retains the layered stitches and assigns opposite press directions on both legs', () => {
    const g = drapeGarment('cpg-pleated-trousers', undefined, lay);
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds);
    const { start } = dress(g.family, m, g.form, g.waist);
    expect(m.foldSides.length).toBe(m.foldEdges.length);
    const drawing = splitPresses(m.rest, m.faces, m.foldEdges);
    const lighting = pleatLighting(m, drawing.source)!;
    const positions = Float32Array.from(drawing.source.flatMap((v) => [...start.slice(3 * v, 3 * v + 3)]));
    const lip = lighting(positions);
    expect(lip.every(Number.isFinite)).toBe(true);
    for (const label of ['topside', 'topside mirrored']) {
      const seam = m.seams.find((s) => s.join === 'waistband' && s.b === label)!;
      const planned = g.plan.seams.find((s) => s.join === 'waistband' && s.b === label)!;
      expect(seam.pairs.length).toBe(planned.pairs.length);
      expect(new Set(seam.pairs.map(([b]) => b)).size).toBeLessThan(seam.pairs.length);

      const stitches = new Map<number, number[]>();
      for (const [band, v] of seam.pairs) stitches.set(band, [...(stitches.get(band) ?? []), v]);
      const triples = [...stitches.values()].filter((vs) => vs.length === 3);
      expect(triples.length).toBeGreaterThan(0);
      for (const vs of triples) {
        // All three layers should already meet before seam forces act.
        for (const v of vs) {
          const delta = start.slice(3 * v, 3 * v + 3).map((x, i) => x - start[3 * vs[0]! + i]!);
          expect(Math.hypot(...delta)).toBeLessThan(0.1); // inches
        }
      }
      const sewn = new Set(seam.pairs.map(([, v]) => v));
      const lines: { x: number; side: number }[] = [];
      let previous = -1;
      m.foldEdges.forEach(([a, b], i) => {
        if (m.panels[m.panelOf[a]!] !== label) return;
        const side = m.foldSides[i]!;
        if (previous !== a) {
          if (side > 0) {
            // Both drawing copies of the ridge catch the light.
            const copy = drawing.source.lastIndexOf(b);
            expect(copy).not.toBe(b);
            for (const v of [b, copy]) {
              expect(lip[4 * v + 3]).toBe(1);
              expect(Math.hypot(...lip.slice(4 * v, 4 * v + 3))).toBeLessThan(1e-5);
            }
          }
          expect(sewn.has(a)).toBe(true);
          lines.push({ x: Math.abs(m.rest[2 * a]!), side });
        } else expect(side).toBe(lines.at(-1)!.side);
        previous = b;
      });
      // Sorted from fly to side seam, the visible ridge swaps mouths
      // when the pleat reverses. Both mirrored legs must agree.
      const signs = lines.sort((a, b) => a.x - b.x).map((q) => q.side);
      const positions = lay === 'forward' ? [4.25, 5, 8, 8.5] : [3.5, 4.25, 7.5, 8];
      lines.forEach((line, i) => expect(line.x).toBeCloseTo(positions[i]!, 1));
      expect(signs).toEqual(lay === 'forward' ? [-1, 1, -1, 1] : [1, -1, 1, -1]);
    }
  });
});

it('shades the two sides of a pressed edge independently without moving the cloth', () => {
  const rest = Float64Array.of(0, -1, 0, 0, 0, 1, -1, 0, 1, 0);
  const triangles = Uint32Array.of(0, 1, 3, 1, 2, 3, 1, 0, 4, 2, 1, 4);
  const { source, faces } = splitPresses(rest, triangles, [[0, 1], [1, 2]]);
  expect(source).toHaveLength(6);
  expect(Array.from(faces, (v) => source[v])).toEqual([...triangles]);
  const positions = Float32Array.from(source.flatMap((v) => [rest[2 * v]!, rest[2 * v + 1]!, v < 3 ? 0 : -1]));
  const normals = vertexNormals(positions, faces);
  expect(normals[3]! * normals[15]!).toBeLessThan(0);
});

it('tracks separation from the folded edge as the underlying cloth moves', () => {
  const ridge = { x: 1, y: 2 };
  const lighting = pleatLighting({
    panels: ['front'], panelOf: Uint16Array.of(0, 0, 0),
    rest: Float64Array.of(1, 2, 1, 0, 0, 1),
    foldEdges: [[0, 1]], foldSides: Int8Array.of(1),
    pleats: { front: [{ ridge, under: { x: 0, y: 2 }, depth: 2, end: { x: 1, y: 0 }, side: 1 }] },
  }, [0, 1, 2])!;
  const p = Float32Array.of(1, 2, 0, 1, 0, 0, 1, 1, 0);
  expect([...lighting(p).slice(8)]).toEqual([0, 0, 0, 2]);
  p[8] = -0.5;
  expect([...lighting(p).slice(8)]).toEqual([0, 0, -0.5, 2]);
});
