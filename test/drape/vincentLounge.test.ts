import { expect, it } from 'vitest';
import { jacketLayers } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, type MeshSeam } from '../../src/drape/mesh';

it.each([0.5, 0.75])('vincent-lounge-jacket sets both sleeves and supports the collar at %s in', spacing => {
  const g = drapeGarment('vincent-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const { rest, seams } = mesh;
  const layers = jacketLayers(mesh);
  expect(layers.collarOverShoulders).toBe(true);
  const distance = (i: number, j: number) => Math.hypot(rest[2*i]! - rest[2*j]!, rest[2*i+1]! - rest[2*j+1]!);
  const ratios = (s: MeshSeam) => s.pairs.slice(1).map(([a,b], i) => {
    const [u,v] = s.pairs[i]!;
    return distance(v,b) / distance(u,a);
  });
  for (const suffix of ['', ' mirrored']) {
    const shoulder = seams.find(s => s.join === 'shoulderSeam' && s.a === 'back' + suffix)!;
    const full = ratios(shoulder).map(r => 1/r - 1);
    const middle = full[Math.floor(full.length / 2)]!;
    expect(middle).toBeGreaterThan(2 * full[0]!);
    expect(middle).toBeGreaterThan(2 * full.at(-1)!);
    for (const v of shoulder.pairs.flat()) expect(layers.collarShoulders).toContain(v);

    const armhole = seams.filter(s => s.join === 'armhole' && s.a.endsWith(' mirrored') === !!suffix);
    const upper = armhole.filter(s => s.b === 'topsleeve' + suffix);
    const lower = armhole.filter(s => s.b === 'undersleeve' + suffix);
    expect(upper).toHaveLength(2);
    expect(lower).toHaveLength(2);
    // The shoulder and the two pitches stay matched. Only the lower
    // side-seam junction can slide while the undersleeve is walked.
    expect(upper[0]!.pairs.at(-1)![1]).toBe(upper[1]!.pairs[0]![1]);
    expect(upper[0]!.pairs[0]![0]).toBe(lower[1]!.pairs.at(-1)![0]);
    expect(upper[1]!.pairs.at(-1)![0]).toBe(lower[0]!.pairs[0]![0]);
    for (const rates of [...upper.map(ratios), lower.flatMap(ratios)]) {
      expect(Math.min(...rates)).toBeGreaterThan(1);
      expect(Math.max(...rates) - Math.min(...rates)).toBeLessThan(0.03);
    }
  }
});
