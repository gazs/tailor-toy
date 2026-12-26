/** The magyaros zakó's waist cut, vents, collar and sleeve ease, as sewn. */
import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { draftMagyaros } from '../../src/draft/szaboszaklap/magyarosZako';
import { magyarosJoinSet } from '../../src/draft/szaboszaklap/magyarosZakoPieces';
import { zakoSleeveOn } from '../../src/draft/szaboszaklap/zakoSleeve';
import { breakAcross, sewnFlat } from '../../src/draft/joins';
import { MAGYAROS_EXAMPLE_MEASURES } from '../../src/draft/szaboszaklap/measures';
import { dress, IN, torsoSupport } from '../../src/drape/dress';
import { frogging } from '../../src/drape/frogging';
import { buildMesh } from '../../src/drape/mesh';
import { edgeLength } from '../../src/geom/arclen';
import { segmentIntersect } from '../../src/geom/intersect';
import { insetStretches } from '../../src/geom/offset';
import { flatten, reverseRun, startTangent } from '../../src/geom/path';
import { CM_PER_IN } from '../../src/units';

const garment = drapeGarment('szaboszaklap-magyaros-zako'), { plan } = garment;
const points = (label: string) => plan.panels.find((p) => p.label === label)!.points;
const sewn = (join: string, a: string, b: string) => plan.seams.find((s) => s.join === join && s.a === a && s.b === b)!;
/** What a seam's stitches measure on one side. */
const along = (s: typeof plan.seams[number], side: 0 | 1) => s.pairs.slice(1).reduce((sum, pair, i) => {
  const p = points(side ? s.b : s.a), u = p[s.pairs[i]![side]]!, v = p[pair[side]]!;
  return sum + Math.hypot(u.x - v.x, u.y - v.y);
}, 0);

it('closes the forepart’s waist cut lip to lip along one line on paper', () => {
  const s = sewn('waistSeam', 'forepart', 'forepart'), p = points('forepart');
  for (const [a, b] of s.pairs) {
    expect(a).not.toBe(b);
    expect(Math.hypot(p[a]!.x - p[b]!.x, p[a]!.y - p[b]!.y)).toBeLessThan(0.15);
  }
  expect(buildMesh(plan).seams.every((q) => q.pairs.length > 0)).toBe(true);
});

it('leaves the back free of the skirt below the blade seam', () => {
  const blade = sewn('sideSeam', 'back', 'sidebody');
  const foot = points('back')[blade.pairs.at(-1)![0]]!;
  expect(Math.max(...points('back').map((q) => q.y)) - foot.y).toBeGreaterThan(25);
  expect(plan.seams.some((s) => s.a === 'back' && s.b === 'forepart' && s.join !== 'shoulderSeam')).toBe(false);
});

it('cuts the back whole, each level as wide as it is drafted', () => {
  expect(plan.panels.some((q) => q.label === 'back mirrored')).toBe(false);
  expect(plan.seams.some((s) => s.join === 'centreBackSeam' && s.a === 'back')).toBe(false);
  const { t, t1, L1, L2 } = draftMagyaros(MAGYAROS_EXAMPLE_MEASURES).points;
  const { ventEdge, ventEdgeMirrored, points: back } = plan.panels.find((q) => q.label === 'back')!;
  for (const [i, half] of [[0, t.x - t1.x], [1, L1.x - L2.x]] as const) {
    expect(back[ventEdge![i]]!.x).toBeCloseTo(half, 1);
    expect(back[ventEdgeMirrored![i]]!.x).toBeCloseTo(-half, 1);
  }
});

it('cuts each armhole its own sleeve, whichever was asked for first', () => {
  const head = (armhole: number) => { const { a, u } = zakoSleeveOn(armhole, MAGYAROS_EXAMPLE_MEASURES).points; return a.y - u.y; };
  for (const armhole of [47, 45, 56]) expect(head(armhole)).toBeCloseTo(armhole / 3 - 0.5, 6);
});

it('runs the scye over the shoulder without a corner, and sews the forearm to its quarter marks', () => {
  const d = draftMagyaros(MAGYAROS_EXAMPLE_MEASURES), j = magyarosJoinSet(d.points, d.edges).shoulderSeam;
  expect(breakAcross(j.crossing.arriving, j.crossing.leaving, sewnFlat(j.sides.onto, j.sides.moving))).toBeLessThan(1);
  expect(sewn('forearmSeam', 'topsleeve', 'undersleeve').marks).toHaveLength(2);
});

it('gives each sleeve half one clean sewing line, its head running on across the forearm', () => {
  for (const armhole of [46, 47, 51, 55]) for (const forearmUnder of [0.25, 1.25, 2.25]) {
    const { rings } = zakoSleeveOn(armhole, MAGYAROS_EXAMPLE_MEASURES, { forearmUnder });
    const start = Object.values(rings).map((r) => {
      const { start, stretches } = insetStretches(r.start, r.stretches);
      const line = flatten({ start, segments: stretches.flatMap((s) => s.segments) }, 0.02);
      for (let i = 1; i < line.length; i++) for (let j = i + 2; j < line.length; j++) {
        if (i === 1 && j === line.length - 1) continue;
        expect(segmentIntersect(line[i - 1]!, line[i]!, line[j - 1]!, line[j]!), `${armhole} ${forearmUnder}`).toBeFalsy();
      }
      const [out, next] = stretches[0]!.segments, v = startTangent(start, [out!]), on = startTangent(out!.to, [next!]);
      expect((v.x * on.x + v.y * on.y) / Math.hypot(v.x, v.y) / Math.hypot(on.x, on.y)).toBeGreaterThan(0.999);
      const fore = stretches.at(-1)!, down = startTangent(start, reverseRun({ start: stretches.at(-2)!.segments.at(-1)!.to, segments: [...fore.segments] }).segments);
      return Math.atan2(v.y, v.x) - Math.atan2(down.y, down.x);
    });
    // The two heads' angles with their own forearm seam make a straight line.
    expect(Math.abs(Math.abs(start[0]! + start[1]!) * 180 / Math.PI - 180)).toBeLessThan(2);
  }
});

it('sews the skirt evenly to the side piece at the waist', () => {
  for (const skirtRise of [1, 2]) {
    const { edges } = draftMagyaros(MAGYAROS_EXAMPLE_MEASURES, { skirtRise });
    expect(edgeLength(edges['skirt waist, back']!)).toBeCloseTo(edgeLength(edges['sidebody waist']!), 3);
  }
});

it('stops the collar 2 cm short of the front neck point', () => {
  const s = sewn('collar', 'collar', 'forepart'), p = points('forepart');
  const end = p[s.pairs.at(-1)![1]]!, m = plan.ties[0]!.at[0]![0];
  // A stitch lands on the nearest quarter-inch sample, so up to 0.3 off.
  expect(Math.abs(along(s, 0) - along(s, 1))).toBeLessThan(0.3);
  expect(m.x - end.x).toBeGreaterThan(0.5);
  expect(plan.seams.some((q) => q.join === 'fastening' && q.a === 'collar')).toBe(false);
});

it('puts the sleeve’s ease in the crown and little under the arm', () => {
  const arm = plan.seams.filter((s) => s.join === 'armhole' && !s.a.includes('mirrored'));
  const ease = (half: string) => arm.filter((s) => s.b === half).reduce((sum, s) => sum + along(s, 1) - along(s, 0), 0);
  expect(ease('undersleeve')).toBeGreaterThan(-0.5);
  expect(ease('undersleeve')).toBeLessThan(1.2);
  expect(ease('topsleeve')).toBeGreaterThan(4);
  expect(ease('topsleeve')).toBeLessThan(6.5);
});

it('hangs the skirt under the back at both vents, lapping by what the draft laps it', () => {
  const mesh = buildMesh(plan, garment.creases, undefined, garment.folds);
  const { start } = dress(garment.family, mesh, garment.form, garment.waist);
  const { ventBasting } = torsoSupport(mesh, garment.form, start);
  const clear = (v: number) => garment.form.distance({ x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! });
  expect(mesh.vents).toHaveLength(2);
  const { L2, L3 } = draftMagyaros(MAGYAROS_EXAMPLE_MEASURES).points;
  const drafted = (L3.x - L2.x) / CM_PER_IN;
  for (const { edge, underlap } of mesh.vents!) {
    const [tack, , bottom] = underlap as [number, number, number, number], hem = edge.at(-1)!;
    expect(clear(hem)).toBeGreaterThan(clear(bottom));
    const sign = mesh.rest[2 * hem]! < 0 ? -1 : 1;
    /** How far in from the back's own edge a point of the skirt is basted, inches. */
    const lap = (v: number) => {
      const [a, , along] = ventBasting.find(([, b]) => b === v)!;
      const across = mesh.rest[2 * a]! - (along - sign * 0.005) / (IN * Math.SQRT1_2);
      return Math.abs(mesh.rest[2 * hem]!) - Math.abs(across);
    };
    // The guides stand on mesh vertices, a quarter inch apart at best.
    expect(Math.abs(lap(bottom) - drafted)).toBeLessThan(0.125);
    // By the first mesh row under the tack it has only begun to lap.
    expect(lap(tack + Math.sign(bottom - tack))).toBeLessThan(drafted / 2);
  }
});

it('closes the front from the collar to below the waist', () => {
  const marks = plan.ties[0]!.at.map(([p]) => p.y), neck = Math.min(...points('forepart').map((q) => q.y));
  expect(marks).toHaveLength(7);
  expect(Math.max(...marks) / 2.54).toBeGreaterThan(-garment.waist!);
  expect(Math.min(...marks) - neck).toBeLessThan(12);
});

it('lays cord on both fronts and over both back seams, and drops it with a hidden piece', () => {
  const m = buildMesh(plan), flat = new Float32Array(m.panelOf.length * 3);
  m.panelOf.forEach((_, v) => flat.set([m.rest[2 * v]!, m.rest[2 * v + 1]!, 0], 3 * v));
  const laid = (hidden: string[]) => frogging(m, garment.pockets!.braid!, new Set(hidden))!(flat).positions;
  const all = laid([]), near = (x: number, y: number) => {
    let best = Infinity;
    for (let i = 0; i < all.length; i += 3) best = Math.min(best, Math.hypot(all[i]! - x, all[i + 1]! - y));
    return best;
  };
  expect(all.every(Number.isFinite)).toBe(true);
  for (const { at, reach } of garment.pockets!.braid!) for (const hand of [1, -1]) {
    expect(near(hand * (at.x - reach) / CM_PER_IN, at.y / CM_PER_IN)).toBeLessThan(0.2);
  }
  for (const suffix of ['', ' mirrored']) {
    const { pairs } = m.seams.find((s) => s.a === 'back' && s.b === 'sidebody' + suffix)!;
    for (const [v] of pairs.slice(6, -1)) expect(near(m.rest[2 * v]!, m.rest[2 * v + 1]!)).toBeLessThan(0.2);
  }
  expect(laid(['back']).length).toBeLessThan(all.length);
  expect(laid(['back']).length).toBeGreaterThan(laid(['forepart']).length);
});

it('sews to a 94 cm waist on the example, 4 cm of ease on the half', () => {
  const p = draftMagyaros(MAGYAROS_EXAMPLE_MEASURES).points;
  const gap = (a: keyof typeof p, b: keyof typeof p) => Math.abs(p[a].x - p[b].x);
  expect(2 * (gap('t', 't1') + gap('t2', 't3') + gap('t4', 'ib') + gap('i', 'U'))).toBeCloseTo(94, 0);
});
