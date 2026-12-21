import { expect, it } from 'vitest';
import { dist, sub } from '../../src/geom/vec';
import { flatten } from '../../src/geom/path';
import { edgeLength } from '../../src/geom/arclen';
import { draftMorningCoat } from '../../src/draft/mtoc/morningCoat';
import { draftEveningDressCoat, draftEveningDressCoatPieces } from '../../src/draft/mtoc/eveningDressCoat';
import { drapeGarment } from '../../src/drape/garments';

it('keeps the morning coat scye and halves the spring at the seat', () => {
  const { points: p } = draftEveningDressCoat();
  const morning = draftMorningCoat().points;
  for (const id of ['15', 'N', 'NX', '17', '19', '26', '25'] as const) expect(p[id]).toEqual(morning[id]);
  expect(p['4'].y).toBe(-42.5);
  expect(p['33'].y).toBe(p['32'].y - 8);
  expect(p['34'].x).toBe(p['33'].x - 0.5);
  expect(p['35'].x).toBe(p['33'].x - 1);
  expect(p['36'].y).toBe(p['6'].y - 0.5);
});

it('leaves six inches of forepart free and runs S in line with the skirt', () => {
  const { points: p, edges } = draftEveningDressCoatPieces();
  expect(p.P.y).toBe(p['27'].y - 2.5);
  expect(p['37'].x).toBe(p.P.x - 0.75);
  expect(edgeLength(edges.cutaway!)).toBeCloseTo(4.75);
  expect(p['42'].x).toBe(p.P.x + 0.75);
  expect(edgeLength(edges['free front']!)).toBeCloseTo(6);
  expect(p['38'].y).toBeCloseTo(edges['free front']!.start.y - 0.25);
  const a = sub(p.S, p['38']), b = sub(p['38'], p['39']);
  expect(a.x * b.y - a.y * b.x).toBeCloseTo(0);
});

it('rules the first 3½ inches and falls through 40 to the hem', () => {
  const { points: p, edges } = draftEveningDressCoatPieces();
  const path = edges['skirt front']!;
  expect(dist(p['36'], p['39'])).toBeCloseTo(6);
  expect(dist(p['39'], p['40'])).toBeCloseTo(4);
  expect(path.segments[0]!.kind).toBe('line');
  expect(dist(path.start, path.segments[0]!.to)).toBeCloseTo(3.5);
  expect(path.segments[1]!.to).toEqual(p['40']);
  const run = flatten(path);
  expect(run.at(-1)).toEqual(p['36']);
  expect(run.slice(1).every((q,i) => q.y < run[i]!.y && q.x < run[i]!.x)).toBe(true);
});

it('reaches about 4¼ inches square from the crease just below D', () => {
  const { points: p, edges } = draftEveningDressCoatPieces();
  expect(dist(p.H, p.D)).toBeCloseTo(5.5);
  const v = sub(p.C, p['42']);
  const widths = flatten(edges['lapel edge']!, 0.001).map(q => {
    const u = sub(q, p['42']);
    return { y: q.y, width: (u.x * v.y - u.y * v.x) / dist(p.C, p['42']) };
  });
  const widest = widths.reduce((a, b) => a.width > b.width ? a : b);
  expect(widest.width).toBeCloseTo(4.25, 1);
  expect(widest.y).toBeLessThan(p.D.y);
  expect(widest.y).toBeGreaterThan(p.D.y - 1);
});

it('positions both fronts on the centre line without fastening them', () => {
  const g = drapeGarment('mtoc-evening-dress-coat');
  expect(g.plan.openFrontX).toBe(draftEveningDressCoat().points['21'].x);
  expect(g.plan.ties.some(t => t.join === 'fastening')).toBe(false);
  expect(g.plan.seams.filter(s => s.join === 'waistSeam')).toHaveLength(6);
});

it('matches the skirt dart to the sidebody seam and eases the remaining waist', () => {
  const { plan } = drapeGarment('mtoc-evening-dress-coat');
  for (const side of ['', ' mirrored']) {
    const skirt = plan.panels.find(p => p.label === 'skirt' + side)!;
    const [dart] = skirt.darts;
    expect(skirt.darts).toHaveLength(1);
    expect(dist(skirt.points[dart!.from]!, skirt.points[dart!.to]!)).toBeCloseTo(0.5, 3);
    const waist = plan.seams.filter(s => s.join === 'waistSeam' && s.b === skirt.label);
    expect(waist[0]!.a).toBe('sidebody' + side);
    expect(waist[0]!.pairs.at(-1)![1]).toBe(dart!.from);
    expect(waist[1]!.pairs[0]![1]).toBe(dart!.to);
    const ease = waist.reduce((sum, s) => sum + s.lengthB - s.lengthA, 0);
    expect(ease).toBeGreaterThan(0);
    expect(ease).toBeLessThan(0.5);
  }
});

it('walks the collar to D with a separate match on each side of the chest dart', () => {
  const { plan } = drapeGarment('mtoc-evening-dress-coat');
  const collar = plan.seams.filter(s => s.join === 'collar' && s.a === 'collar');
  expect(collar).toHaveLength(3);
  for (const s of collar) expect(s.lengthA).toBeCloseTo(s.lengthB, 3);
  const end = collar.at(-1)!.pairs.at(-1)![1];
  const q = plan.panels.find(p => p.label === 'forepart')!.points[end]!;
  expect(dist({ x: q.x, y: -q.y }, draftEveningDressCoat().points.D)).toBeLessThan(0.3);
});

it('adds the evening inlay below the last back stitch and keeps the vent free', () => {
  const { plan } = drapeGarment('mtoc-evening-dress-coat');
  const seam = plan.seams.find(s => s.join === 'centreBackSeam')!;
  const cover = plan.panels.find(p => p.label === seam.a)!;
  const under = plan.panels.find(p => p.label === seam.b)!;
  const [tack, hem] = cover.ventEdge!;
  const [start, , bottom, foot] = under.underlap!;
  expect(seam.pairs.at(-1)).toEqual([tack, start]);
  expect(cover.points[tack]!.x - cover.points[hem]!.x).toBeCloseTo(1.25);
  expect(under.points[foot]!.x - under.points[start]!.x).toBeCloseTo(1.25);
  expect(under.points[bottom]!.x).toBeGreaterThan(under.points[foot]!.x);
});
