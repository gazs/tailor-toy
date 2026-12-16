import { describe, expect, test } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress } from '../../src/drape/dress';
import { clothLayout, insideOut, onTheCloth } from '../../src/drape/onTheCloth';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { sleeveScye } from '../../src/draft/mtoc/sleeveScye';
import { CM_PER_IN } from '../../src/units';

const laid = (key: string) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
  return { g, m, at: onTheCloth(m, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch) };
};

describe('onTheCloth', () => {
  test('the solver and the check follow the centre seam on both lounge collar halves', () => {
    const { g, m } = laid('mtoc-lounge-jacket');
    const { grainRotation, uv } = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
    const centre = m.seams.find(s => s.a === 'collar' && s.join === 'centreBackSeam')!;
    for (const half of [0, 1] as const) {
      const a = centre.pairs[0]![half], b = centre.pairs.at(-1)![half];
      const [cos, sin] = grainRotation[m.panelOf[a]!]!;
      const x = m.rest[2 * b]! - m.rest[2 * a]!, y = m.rest[2 * b + 1]! - m.rest[2 * a + 1]!;
      expect(Math.abs(x)).toBeGreaterThan(1);
      expect(cos * x - sin * y).toBeCloseTo(0, 6);
      expect(sin * x + cos * y).toBeCloseTo(uv[2 * b + 1]! - uv[2 * a + 1]!, 5);
    }
  });

  test('a bar runs down the middle of the topside crease', () => {
    const { m, at } = laid('cpg-normal-trousers');
    const topside = m.panels.indexOf('topside');
    const onCrease = m.creaseEdges.flat().filter((v) => m.panelOf[v] === topside);
    expect(onCrease.length).toBeGreaterThan(10);
    for (const v of onCrease) expect(Math.abs(at[2 * v]!)).toBeLessThan(1e-3);
  });

  // With sleeves, the armholes join every body piece to the sleeves too: the side seams and the
  // centre back must still be the seams that carry the bars.
  for (const key of ['muller-two-button-jacket-sleeved']) {
    test(`${key}: the across bars meet at the side seams and the centre back, at the waist`, () => {
      const { g, m, at } = laid(key);
      // A seam sewn in parts between marks is one seam: matched at its stitch nearest the waist.
      const seams = new Map<string, (readonly [number, number])[]>();
      for (const q of m.seams.filter((q) => (q.join === 'sideSeam' || q.join === 'centreBackSeam') && q.a !== 'collar')) {
        const name = `${q.join} ${q.a} | ${q.b}`;
        seams.set(name, [...(seams.get(name) ?? []), ...q.pairs]);
      }
      expect(seams.size).toBe(5);
      for (const [name, pairs] of seams) {
        const [va, vb] = pairs.reduce((best, q) => (Math.abs(m.rest[2 * q[0] + 1]! - g.waist!) < Math.abs(m.rest[2 * best[0] + 1]! - g.waist!) ? q : best));
        expect(at[2 * va + 1], name).toBeCloseTo(at[2 * vb + 1]!, 4);
      }
    });
  }
});

describe('a set-in sleeve', () => {
  test('takes the front\'s across bars at the bottom of its head, and the under sleeve the upper\'s', () => {
    const { g, m, at } = laid('muller-two-button-jacket-sleeved');
    const target = g.sleeveMatch!.at;
    const near = (v: number) => Math.hypot(m.rest[2 * v]! - target.x, m.rest[2 * v + 1]! - target.y);
    const head = m.seams.filter((s) => s.join === 'armhole' && s.b === 'topsleeve').flatMap((s) => s.pairs);
    const [va, vb] = head.reduce((best, q) => (near(q[1]) < near(best[1]) ? q : best));
    expect(m.panels[m.panelOf[va]!]).toBe('front');
    expect(near(vb)).toBeLessThan(0.5);
    expect(at[2 * va + 1]).toBeCloseTo(at[2 * vb + 1]!, 4);
    // Up the front of the scye to the pitch the cap is sewn nearly without ease: the bars stay
    // within about ¼in there; turned over on the cloth, the sleeve would be 6–10in out.
    const front = m.seams.filter((s) => s.join === 'armhole' && s.a === 'front' && s.b === 'topsleeve').reduce((x, y) => (y.pairs.length > x.pairs.length ? y : x));
    for (const [a, b] of front.pairs.slice(0, Math.ceil(front.pairs.length / 2))) expect(Math.abs(at[2 * a + 1]! - at[2 * b + 1]!)).toBeLessThan(1 / 2);
    // Upper and under are drafted in one frame: their bars meet all along the forearm seam.
    const forearm = m.seams.find((s) => s.join === 'forearmSeam' && s.a === 'topsleeve')!;
    for (const [a, b] of forearm.pairs) expect(Math.abs(at[2 * a + 1]! - at[2 * b + 1]!)).toBeLessThan(1 / 4);
  });
});

describe('the MTOC lounge', () => {
  // The forearm seam a seam in from 2 and 16 at the front pitch A, matched there; the hindarm a
  // seam in from 7 and 19 at the standard back pitch B, the coat's 13, one stitch.
  test('sews the forearm at A, matched, the halves to each other above the ease, and the hindarm at B', () => {
    const { m, at } = laid('mtoc-lounge-jacket');
    const run = (a: string, b: string) => m.seams.filter((s) => s.join === 'armhole' && s.a === a && s.b === b);
    const [overFront] = run('forepart', 'topsleeve');
    const [front] = overFront!.pairs;
    expect(Math.abs(at[2 * front![1] + 1]! - at[2 * front![0] + 1]!)).toBeLessThan(1e-4);
    // The under-half matched to the top-half above the forearm's ease, from the head to the
    // first balance mark: most of that half's stitches carry one bar across.
    const forearm = m.seams.find((q) => q.join === 'forearmSeam' && q.a === 'topsleeve')!;
    const above = forearm.pairs.slice(1, forearm.pairs.length >> 1);
    expect(above.filter(([a, b]) => Math.abs(at[2 * b + 1]! - at[2 * a + 1]!) < 0.01).length).toBeGreaterThan(above.length / 2);
    const [toB] = run('back', 'topsleeve');
    const [underB] = run('back', 'undersleeve');
    expect(toB!.pairs.at(-1)![0]).toBe(underB!.pairs[0]![0]);
    const b = sleeveScye(JACKET_EXAMPLE_MEASURES).backPitch;
    const v = toB!.pairs.at(-1)![0];
    expect(Math.hypot(m.rest[2 * v]! - b.x, m.rest[2 * v + 1]! - b.y)).toBeLessThan(0.5);
  });
});

describe('insideOut', () => {
  // Drawn with its flagged pieces turned over, every seam between pieces without a fold joins
  // two faces of one surface: the outlines run opposite ways along it.
  for (const key of ['muller-two-button-jacket-sleeved', 'mtoc-lounge-jacket', 'cpg-pleated-trousers', 'muller-no-dart-trousers', 'mtoc-single-breasted-waistcoat']) {
    test(`${key}: the outside is one face across every seam`, () => {
      const g = drapeGarment(key);
      const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
      const io = insideOut(m, Float32Array.from(dress(g.family, m, g.form, g.waist).start), g.form);
      const forward = new Set<string>();
      for (let f = 0; f < m.faces.length; f += 3) for (let k = 0; k < 3; k += 1) forward.add(`${m.faces[f + k]},${m.faces[f + ((k + 1) % 3)]}`);
      const way = (u: number, v: number) => (forward.has(`${u},${v}`) ? 1 : forward.has(`${v},${u}`) ? -1 : 0);
      const folded = new Set(Object.keys(m.folds));
      for (const s of m.seams.filter((q) => q.a !== q.b && !folded.has(q.a) && !folded.has(q.b))) {
        let vote = 0;
        for (let k = 1; k < s.pairs.length; k += 1) {
          const [p, q] = [s.pairs[k - 1]!, s.pairs[k]!];
          vote += way(p[0], q[0]) * (io[p[0]] ? -1 : 1) * way(p[1], q[1]) * (io[p[1]] ? -1 : 1);
        }
        expect(vote, `${s.join} ${s.a} | ${s.b}`).toBeLessThanOrEqual(0);
      }
    });
  }
});
