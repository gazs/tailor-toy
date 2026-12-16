import { describe, expect, it } from 'vitest';
import { createNewtonDrape, dihedral } from '../../src/drape/newton';

describe('newton drape', () => {
  it.each(['wasm', 'typescript'] as const)('uses each panel’s grain for thread stretch (%s)', async factorBackend => {
    const paper = Float64Array.of(0, 0, 0.03, 0, 0, 0.02);
    const start = Float32Array.of(0, 0, 0, 0.033, 0, 0, 0.005, 0.019, 0);
    async function relax(rest: Float64Array, rotation: readonly [number, number] = [1, 0]) {
      const drape = createNewtonDrape({
        factorBackend, rest, start: start.slice(), faces: Uint32Array.of(0, 1, 2),
        panelOf: Uint16Array.of(1, 1, 1), grainRotation: [[1, 0], rotation],
        stitches: [], pins: [], creaseEdges: [], distance: () => 1,
      }, { density: 0.3, mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
      { sew: 1, release: 0.2 }, 0.001);
      try {
        drape.step();
        return (await drape.positions()).slice();
      } finally {
        drape.destroy();
      }
    }
    const straight = await relax(paper);
    for (const sin of [-0.8, 0.8]) {
      const cos = 0.6;
      const laid = Float64Array.of(0, 0, 0.03 * cos, 0.03 * sin, -0.02 * sin, 0.02 * cos);
      const expected = await relax(laid);
      const actual = await relax(paper, [cos, sin]);
      expect(actual).not.toEqual(straight);
      actual.forEach((x, i) => expect(x).toBeCloseTo(expected[i]!, 7));
    }
  });

  it.each([-1, 1])('releases the one-sided sleeve divider after sewing (direction %i)', async sign => {
    // Pull the triangle across the guide. It should be held on its own
    // side for one sewing step, then move freely to its pin targets.
    const start = Float32Array.of(0, 0, 0, 0, 0.02, 0, 0, 0, 0.02);
    const drape = createNewtonDrape({
      rest: Float64Array.of(0, 0, 0.02, 0, 0, 0.02), start,
      faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      stitches: [], pins: [], creaseEdges: [], distance: () => 1,
      support: {
        depth: new Float32Array(3).fill(NaN), chest: new Float32Array(3).fill(NaN),
        divider: { limit: new Float32Array(3).fill(sign * 0.005), direction: new Int8Array(3).fill(sign) },
      },
    }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
    { sew: 0.2, release: 0.4 }, 0.2);
    try {
      drape.pin([0, 1, 2], start.map((x, i) => i % 3 === 0 ? -sign * 0.005 : x), 5);
      drape.step();
      expect(sign * (await drape.positions())[0]!).toBeGreaterThan(0.003);
      drape.step();
      expect(sign * (await drape.positions())[0]!).toBeLessThan(-0.004);
    } finally {
      drape.destroy();
    }
  });

  it('uses the derivative of the fitted distance in the form penalty', async () => {
    // Uniform translation of a flat triangle. Area cancels from inertia
    // and penalty, leaving a scalar quadratic with an exact minimiser.
    const h = 0.001;
    const y = -0.001;
    const density = 0.3;
    const scale = 2;
    const start = Float32Array.of(0, y, 0, 0.01, y, 0, 0, y, 0.01);
    const drape = createNewtonDrape(
      {
        rest: Float64Array.of(0, 0, 0.01, 0, 0, 0.01), start,
        faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
        stitches: [], pins: [], creaseEdges: [], distance: (_, height) => scale * height,
      },
      { density, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
      { sew: 1, release: 0.2 }, h,
    );
    drape.step();
    const p = await drape.positions();
    const inertia = density / (h * h);
    const height = (inertia * start[1]! + 1e7 * scale * 0.0003) / (inertia + 1e7 * scale ** 2);
    for (const i of [1, 4, 7]) expect(p[i]).toBeCloseTo(height, 9);
  });

  it('catches new body contact on the preview step that crosses the form', async () => {
    const drape = createNewtonDrape(
      {
        settle: true,
        rest: Float64Array.of(0, 0, 0.01, 0, 0, 0.01),
        start: Float32Array.of(0, 0.005, 0, 0.01, 0.005, 0, 0, 0.005, 0.01),
        faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
        stitches: [], pins: [], creaseEdges: [], distance: (_, height) => height,
      },
      { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
      { sew: 0, release: 0.2 },
    );
    drape.step();
    const p = await drape.positions();
    for (const i of [1, 4, 7]) expect(Math.abs(p[i]! - 0.0003)).toBeLessThan(0.000011);
  });

  it('the hinge angle gradient matches differences', () => {
    const P = [0, 0, 0.01, 0.02, 0.03, -0.01, 0.01, 0.01, 0, 0.02, 0.005, 0.002];
    const g = new Float64Array(12);
    dihedral(P, 0, 1, 2, 3, g);
    const e = 1e-7;
    for (let i = 0; i < 12; i += 1) {
      const up = P.slice();
      const down = P.slice();
      up[i]! += e;
      down[i]! -= e;
      const fd = (dihedral(up, 0, 1, 2, 3, null) - dihedral(down, 0, 1, 2, 3, null)) / (2 * e);
      expect(g[i]).toBeCloseTo(fd, 5);
    }
  });

  it.each([false, true])('a pinned worsted square hangs without stretching (preview %s)', (settle) => {
    // 20cm square, 2cm mesh, top row pinned for good; worsted figures as the Drape page's.
    const m = 11;
    const h = 0.02;
    const rest: number[] = [];
    const start: number[] = [];
    const faces: number[] = [];
    for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) {
      rest.push(i * h, j * h);
      start.push(i * h, 1 + j * h, 0);
    }
    for (let j = 0; j < m - 1; j += 1) for (let i = 0; i < m - 1; i += 1) {
      const a = j * m + i;
      faces.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
    }
    const drape = createNewtonDrape(
      { settle, rest: Float64Array.from(rest), start: Float32Array.from(start), faces: Uint32Array.from(faces), panelOf: new Uint16Array(m * m), stitches: [], pins: [], creaseEdges: [], distance: () => 1 },
      { density: 0.3, mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
      { sew: 0, release: 0.2 },
    );
    const top = Array.from({ length: m }, (_, i) => (m - 1) * m + i);
    drape.pin(top, Float32Array.from(top.flatMap((v) => [start[3 * v]!, start[3 * v + 1]!, 0])), 1e4);
    while (drape.time < 1.5) drape.step();
    expect(drape.diagnostics().maxSpeed).toBeLessThan(0.01);
    // Hanging straight down: each column as long as the cloth, to within ½%.
    return drape.positions().then((P) => {
      for (let i = 0; i < m; i += 1) {
        let length = 0;
        for (let j = 1; j < m; j += 1) {
          const [a, b] = [(j - 1) * m + i, j * m + i];
          length += Math.hypot(P[3 * a]! - P[3 * b]!, P[3 * a + 1]! - P[3 * b + 1]!, P[3 * a + 2]! - P[3 * b + 2]!);
        }
        expect(Math.abs(length / ((m - 1) * h) - 1)).toBeLessThan(0.005);
      }
    });
  });

  it.each([false, true])('a dropped sheet rests above a pinned sheet (preview %s)', async (settle) => {
    // Two 10cm squares on 1cm meshes, the upper shifted half a cell so its vertices land on the
    // lower's triangles, 5mm above it. The lower is pinned flat; the upper falls.
    const m = 11;
    const h = 0.01;
    const rest: number[] = [];
    const start: number[] = [];
    const faces: number[] = [];
    for (const [layer, lift, shift] of [[0, 0, 0], [1, 0.005, h / 2]] as const) {
      for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) {
        rest.push(i * h, j * h);
        start.push(shift + i * h, 1 + lift, shift + j * h);
      }
      for (let j = 0; j < m - 1; j += 1) for (let i = 0; i < m - 1; i += 1) {
        const a = layer * m * m + j * m + i;
        faces.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
      }
    }
    const drape = createNewtonDrape(
      { settle, rest: Float64Array.from(rest), start: Float32Array.from(start), faces: Uint32Array.from(faces), panelOf: new Uint16Array(2 * m * m), stitches: [], pins: [], creaseEdges: [], distance: () => 1 },
      { density: 0.3, mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
      { sew: 0, release: 0.2 },
    );
    const lower = Array.from({ length: m * m }, (_, v) => v);
    drape.pin(lower, Float32Array.from(lower.flatMap((v) => [start[3 * v]!, 1, start[3 * v + 2]!])), 1e4);
    while (drape.time < 1) drape.step();
    const P = await drape.positions();
    // Every upper vertex over the lower sheet's inside: fallen, and above it by about the gap.
    for (let v = m * m; v < 2 * m * m; v += 1) {
      const [x, z] = [P[3 * v]!, P[3 * v + 2]!];
      if (x < 0.001 || x > 0.099 || z < 0.001 || z > 0.099) continue;
      expect(P[3 * v + 1]! - 1).toBeLessThan(0.004);
      expect(P[3 * v + 1]! - 1).toBeGreaterThan(0.0003);
    }
  });
});
