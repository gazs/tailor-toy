import { describe, expect, it } from 'vitest';
import { surfaceNets } from '../../src/geom/surfaceNets';

describe('surfaceNets', () => {
  it('keeps only complete quads where a plane meets a rectangular grid boundary', () => {
    const { positions, faces } = surfaceNets(x => x - 0.5, [0, 0, 0], [2, 3, 4], 1);
    expect(positions.length).toBe(3 * 12);
    expect(faces.length).toBe(6 * 6);
    expect([...faces.slice(0, 6)]).toEqual([0, 1, 4, 0, 4, 3]);
    expect([...faces.slice(-6)]).toEqual([7, 8, 11, 7, 11, 10]);
  });

  const { positions: P, faces } = surfaceNets((x, y, z) => Math.hypot(x - 0.1, y, z) - 3, [-4, -4, -4], [4, 4, 4], 0.25);

  it('puts every vertex within a tenth of a cell of a sphere', () => {
    for (let v = 0; v < P.length / 3; v += 1) expect(Math.abs(Math.hypot(P[3 * v]! - 0.1, P[3 * v + 1]!, P[3 * v + 2]!) - 3)).toBeLessThan(0.025);
  });

  it('winds every face counter-clockwise from outside, and closes', () => {
    expect(faces.length).toBeGreaterThan(1000);
    const edges = new Map<string, number>();
    for (let f = 0; f < faces.length; f += 3) {
      const [a, b, c] = [faces[f]!, faces[f + 1]!, faces[f + 2]!];
      const p = (i: number) => [P[3 * i]!, P[3 * i + 1]!, P[3 * i + 2]!];
      const [pa, pb, pc] = [p(a), p(b), p(c)];
      const u = pb.map((x, k) => x - pa[k]!);
      const w = pc.map((x, k) => x - pa[k]!);
      const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
      const out = [pa[0]! - 0.1, pa[1]!, pa[2]!];
      expect(n[0]! * out[0]! + n[1]! * out[1]! + n[2]! * out[2]!).toBeGreaterThan(0);
      for (const [s, t] of [[a, b], [b, c], [c, a]] as const) edges.set(`${s},${t}`, (edges.get(`${s},${t}`) ?? 0) + 1);
    }
    // Closed and consistent: every directed edge once, and its reverse once.
    for (const [e, count] of edges) {
      expect(count).toBe(1);
      const [s, t] = e.split(',');
      expect(edges.get(`${t},${s}`)).toBe(1);
    }
  });
});
