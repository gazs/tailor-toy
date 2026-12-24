import { expect, it } from 'vitest';
import { triangulateInside } from '../../src/geom/triangulate';
import { hexGrid } from '../../src/drape/mesh';
import { createNewtonDrape } from '../../src/drape/newton';

// Cusick's meter, as `cusick.html` runs it: a 30cm circle clamped on an 18cm disc. A solver that
// stops its steps too soon leaves the cloth standing out, reading stiffer than its figures.
it('hangs worsted suiting to its calibrated drape at the garment timestep', () => {
  const R = 0.15, D = 0.09, top = 0.5, spacing = 0.375 * 0.0254, count = Math.round((2 * Math.PI * R) / spacing);
  const outline = Array.from({ length: count }, (_, k) => ({ x: R * Math.cos((2 * Math.PI * k) / count), y: R * Math.sin((2 * Math.PI * k) / count) }));
  const { vertices, triangles } = triangulateInside(outline, hexGrid(outline, spacing).filter(p => Math.hypot(p.x, p.y) < R - 0.45 * spacing));
  const start = Float32Array.from(vertices.flatMap(p => [p.x, top + 0.002, p.y]));
  const drape = createNewtonDrape({
    start, rest: Float64Array.from(vertices.flatMap(p => [p.x, p.y])), faces: Uint32Array.from(triangles.flat()),
    panelOf: new Uint16Array(vertices.length), stitches: [], pins: [], creaseEdges: [],
    distance: (x, y, z) => {
      const dx = Math.hypot(x, z) - D, dy = Math.abs(y - (top - 0.1)) - 0.1;
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    },
  }, { density: 0.3, mu: 30, lm: 6000, threads: 2000, bend: 0.000002, creaseStiffness: 1, stitch: 0 }, { sew: 0.1, release: 0.3 });
  const clamped = vertices.flatMap((p, v) => Math.hypot(p.x, p.y) < D - 0.005 ? [v] : []);
  drape.pin(clamped, Float32Array.from(clamped.flatMap(v => [...start.slice(3 * v, 3 * v + 3)])), 300);
  while (drape.time < 6) drape.step();
  const P = drape.snapshot();
  drape.destroy();
  // The shadow's reach in each degree, sampled along every edge.
  const reach = new Float64Array(360).fill(D);
  for (const [a, b, c] of triangles) for (const [i, j] of [[a, b], [b, c], [c, a]] as const) for (let k = 0; k <= 8; k++) {
    const x = P[3 * i]! + (P[3 * j]! - P[3 * i]!) * k / 8, z = P[3 * i + 2]! + (P[3 * j + 2]! - P[3 * i + 2]!) * k / 8;
    const bin = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * 360) % 360;
    reach[bin] = Math.max(reach[bin]!, Math.hypot(x, z));
  }
  const drapeCoefficient = (reach.reduce((sum, r) => sum + r * r / 360, 0) - D * D) / (R * R - D * D);
  expect(drapeCoefficient).toBeGreaterThan(0.3);
  expect(drapeCoefficient).toBeLessThan(0.42);
});
