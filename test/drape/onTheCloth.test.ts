import { describe, expect, test } from 'vitest';
import { drapeGarment, DRAPE_KEYS } from '../../src/drape/garments';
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

  test.each(['lab-lounge-jacket', 'muller-two-button-jacket-sleeved', 'muller-three-button-jacket',
    'muller-roll-collar-jacket-sleeved'])('%s matches both fronts to the side pieces below the waist', key => {
    const { g, m, at } = laid(key);
    const lab = key === 'lab-lounge-jacket';
    for (const suffix of ['', ' mirrored']) {
      const side = (lab ? 'sidebody' : 'side panel') + suffix;
      const front = (lab ? 'forepart' : 'front') + suffix;
      const lower = m.seams.find(s => s.a === side && s.b === front &&
        s.pairs.every(([a]) => m.rest[2 * a + 1]! < g.waist!))!;
      const [a, b] = lower.pairs[lower.pairs.length >> 1]!;
      for (const k of [0, 1]) expect(at[2*a+k]).toBeCloseTo(at[2*b+k]!, 5);
      // The grain stays straight. The shaped edges can drift slightly on either side of the match.
      for (const [u, v] of lower.pairs) {
        expect(Math.abs(at[2*u+1]! - at[2 * v + 1]!)).toBeLessThan(1/16);
      }
    }
    // The back still matches at the waist, including the centre back.
    const back = m.seams.filter(s => s.a.startsWith('back') && (s.join === 'sideSeam' || s.join === 'centreBackSeam'));
    expect(back).toHaveLength(3);
    for (const seam of back) {
      const distance = (v: number) => Math.abs(m.rest[2 * v + 1]! - g.waist!);
      const [a, b] = seam.pairs.reduce((best, q) => distance(q[0]) < distance(best[0]) ? q : best);
      expect(at[2 * a + 1]).toBeCloseTo(at[2 * b + 1]!, 4);
    }
  });
});

describe('windowpane matching', () => {
  test.each(DRAPE_KEYS.filter(key => !key.includes('shirt')))('%s checks lower seam alignment', key => {
    const { m, g, at } = laid(key);
    let count = 0;
    for (const seam of m.seams) {
      if (seam.join === 'fastening' && ['front', 'forepart'].includes(seam.a)) {
        const distance = (v: number) => Math.abs(m.rest[2 * v + 1]! - g.waist!);
        const [a, b] = seam.pairs.reduce((best, q) => distance(q[0]) < distance(best[0]) ? q : best);
        // Reflect the underlap back onto the outside panel. The centre of
        // the working row should fall halfway between 3-inch bars.
        expect((at[2 * a]! - at[2 * b]!) / 2).toBeCloseTo(1.5, 4);
      }
      if (!['sideSeam', 'inseam', 'forearmSeam', 'hindarmSeam'].includes(seam.join)) continue;
      for (const [a, b] of seam.pairs) {
        if (seam.join === 'sideSeam' && g.family !== 'trousers' && m.rest[2 * a + 1]! > g.waist!) continue;
        expect(at[2 * a + 1], seam.join + ' ' + seam.a + ' ' + m.rest[2 * a + 1]).toBeCloseTo(at[2 * b + 1]!, 4);
        count++;
      }
    }
    if (!key.endsWith('-cropped')) expect(count).toBeGreaterThan(0);
  });
});

describe('a set-in sleeve', () => {
  test('lays the 1938 reefer along the sleeve baseline and matches the check at each front pitch', () => {
    const { g, m, at } = laid('tc-db-reefer-jacket');
    const { grainRotation } = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
    for (const side of ['', ' mirrored']) {
      for (const name of ['topsleeve', 'undersleeve']) {
        const [cos, sin] = grainRotation[m.panels.indexOf(name + side)]!;
        expect(cos).toBeCloseTo(1);
        expect(sin).toBeCloseTo(0);
      }
      const front = m.seams.find(s => s.join === 'armhole' && s.a === 'forepart' + side && s.b === 'topsleeve' + side)!;
      const [body, sleeve] = front.pairs[0]!;
      expect(at[2 * body + 1]).toBeCloseTo(at[2 * sleeve + 1]!, 4);
    }
  });

  test('turns the checked reefer sleeves as a pair to match both pitches without stretching the crown', () => {
    const { g, m, at } = laid('tc-db-reefer-jacket');
    const { uv, grainRotation } = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch, true);
    for (const side of ['', ' mirrored']) {
      const top = 'topsleeve' + side;
      const armhole = (piece: string) => m.seams.find(s => s.join === 'armhole' && s.a === piece + side && s.b === top)!.pairs;
      const front = armhole('forepart')[0]!, back = armhole('back').at(-1)!;
      for (const [body, sleeve] of [front, back]) {
        expect(uv[2 * sleeve + 1]).toBeCloseTo(uv[2 * body + 1]!, 4);
      }
      const rotation = grainRotation[m.panels.indexOf(top)]!;
      // The pitch marks set the turn. Compare the chord's inclination on
      // straight grain with the one required by the body's unaltered bars.
      const rise = (points: ArrayLike<number>, i: 0 | 1) =>
        points[2 * back[i] + 1]! - points[2 * front[i] + 1]!;
      const width = at[2 * back[1]]! - at[2 * front[1]]!;
      const chord = Math.hypot(width, rise(at, 1));
      const angle = Math.sign(width) * (Math.asin(rise(at, 0) / chord) - Math.asin(rise(at, 1) / chord));
      expect(rise(uv, 0)).toBeCloseTo(rise(at, 0), 5);
      expect(Math.sign(rotation[1])).toBe(side ? -1 : 1);
      expect(Math.atan2(rotation[1], rotation[0])).toBeCloseTo(angle, 5);
      expect(grainRotation[m.panels.indexOf('undersleeve' + side)]).toEqual(rotation);
      const length = (points: ArrayLike<number>, a: number, b: number) =>
        Math.hypot(points[2 * a]! - points[2 * b]!, points[2 * a + 1]! - points[2 * b + 1]!);
      for (const [, v] of [...armhole('forepart'), ...armhole('back')]) {
        expect(length(uv, front[1], v)).toBeCloseTo(length(m.rest, front[1], v), 4);
      }
      for (const seam of m.seams.filter(s => s.a === top && s.b === 'undersleeve' + side)) {
        for (const [a, b] of seam.pairs) expect(uv[2 * a + 1]).toBeCloseTo(uv[2 * b + 1]!, 4);
      }
    }
  });

  test.each(['muller-two-button-jacket-sleeved', 'muller-three-button-jacket',
    'muller-roll-collar-jacket-sleeved'])('%s matches the check at FAN and the back pitch on both sleeves', key => {
    const { g, m } = laid(key);
    const { uv } = clothLayout(m, g.grain, 1 / CM_PER_IN, g.waist, g.sleeveMatch, true);
    for (const side of ['', ' mirrored']) {
      const head = m.seams.filter(s => s.join === 'armhole' && s.b === 'topsleeve' + side);
      const back = head.find(s => s.a === 'back' + side)!;
      // The run from FAN to the shoulder excludes the short forearm-to-FAN section.
      const front = head.find(s => s.a === 'front' + side && s.pairs.at(-1)![1] === back.pairs[0]![1])!;
      for (const [body, sleeve] of [front.pairs[0]!, back.pairs.at(-1)!]) {
        expect(uv[2 * sleeve + 1]).toBeCloseTo(uv[2 * body + 1]!, 4);
      }
    }
  });

  test('matches the straight-grain Müller sleeve to the front at FAN and the undersleeve along the forearm', () => {
    const { g, m, at } = laid('muller-two-button-jacket-sleeved');
    const target = g.sleeveMatch!.at;
    const near = (v: number) => Math.hypot(m.rest[2 * v]! - target.x, m.rest[2 * v + 1]! - target.y);
    const head = m.seams.filter((s) => s.join === 'armhole' && s.b === 'topsleeve').flatMap((s) => s.pairs);
    const [va, vb] = head.reduce((best, q) => (near(q[1]) < near(best[1]) ? q : best));
    expect(m.panels[m.panelOf[va]!]).toBe('front');
    expect(near(vb)).toBeLessThan(0.5);
    expect(at[2 * va + 1]).toBeCloseTo(at[2 * vb + 1]!, 4);
    // Up the front of the scye from the pitch the cap is sewn nearly without ease: the bars stay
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
  test.each(['cpg-dress-waistcoat', 'cpg-backless-dress-waistcoat'])(
    '%s keeps the same cloth face on both fronts when buttoned', key => {
      const g = drapeGarment(key);
      const mesh = buildMesh(g.plan, g.creases, undefined, g.folds);
      const pose = Float32Array.from(dress(g.family, mesh, g.form, g.waist).start);
      const open = { ...mesh, seams: mesh.seams.filter(s => s.join !== 'fastening') };
      const sides = insideOut(mesh, pose, g.form);
      expect(sides).toEqual(insideOut(open, pose, g.form));
      for (const label of ['forepart', 'forepart mirrored']) {
        const v = mesh.panelOf.indexOf(mesh.panels.indexOf(label));
        expect(sides[v]).toBe(0);
      }
    },
  );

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
