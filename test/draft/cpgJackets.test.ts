import { construct } from '../../src/draft/cpg/jackets/construction';
import { it, expect } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { draftSbJacketPieces } from '../../src/draft/cpg18/sbJacketPieces';
import { edgeLength, lengthTo, runPointAtLength, runLength } from '../../src/geom/arclen';
import { flipPoint } from '../../src/draft/pieces';
import { dist } from '../../src/geom/vec';
import { signedArea } from '../../src/geom/path';

it.each(CPG_JACKETS)('$key has finite points and closed outlines', (mod) => {
  const m = mod.exampleMeasures;
  expect(mod.validate(m)).toEqual([]);
  for (const p of mod.points(m)) expect(Number.isFinite(p.at.x + p.at.y), p.id).toBe(true);
  for (const { path } of mod.draft(m).pieces) {
    expect(dist(path.start, path.segments.at(-1)!.to)).toBeLessThan(1e-8);
    expect(signedArea(path)).toBeGreaterThan(0);
  }
});

function draft(n: number) {
  return CPG_JACKETS.find((mod) => mod.source.at.startsWith('Diagram ' + n + ','))!;
}

it('opens the full-chested front by the amount requested at the hem', () => {
  const mod = draft(27);
  for (const wedge of [1, 1.5, 2]) {
    const pts = Object.fromEntries(mod.points({ ...mod.exampleMeasures, wedge }).map((p) => [p.id, p.at]));
    expect(dist(pts.B!, pts.C!)).toBeCloseTo(wedge, 8);
    expect(dist(pts.A!, pts.B!)).toBeCloseTo(dist(pts.A!, pts.C!), 8);
  }
});

it('measures cuff, elbow and forearm on Diagram 15', () => {
  const mod = draft(15);
  const pts = Object.fromEntries(
    mod.points({ ...mod.exampleMeasures, forearm: 19, elbow: 17, cuff: 13 }).map((p) => [p.id, p.at]),
  );
  expect(dist(pts[17]!, pts[19]!)).toBeCloseTo(7);
  expect(dist(pts[18]!, pts[20]!)).toBeCloseTo(9);
  expect(dist(pts[4]!, pts[9]!)).toBeCloseTo(20.5);
});
it.each([35, 55, 75])('locates P on the lower scye with a %i degree rise at 30', (scyeRiseAtStep) => {
  const { points: p, edges } = draftSbJacketPieces(undefined, { scyeRiseAtStep });
  const scye = edges['front scye']!;
  expect(p['13'].x - p.P.x).toBeCloseTo(0.625, 8);
  expect(p.P.y).toBeLessThan(p['29'].y);
  expect(dist(p.P, runPointAtLength(scye.start, scye.segments, lengthTo(scye, p.P)))).toBeLessThan(1e-6);
  expect(edgeLength(edges['back step']!) + edgeLength(edges['forepart step']!)).toBeCloseTo(0.5);
});

it('takes the two Diagram 15 shoulder measurements to points 28 and 26 on the paper', () => {
  const m = draft(15).exampleMeasures;
  const { points: p, edges } = draftSbJacketPieces(m);
  const pts = draft(15).points(m);
  const pt = (id: number) => pts.find((q) => q.id === String(id))!.at;
  expect(dist(pt(1), pt(5))).toBeCloseTo(lengthTo(edges['front scye']!, p['29']), 5);
  expect(dist(pt(5), pt(6))).toBeCloseTo(lengthTo(edges['back scye']!, p['22']) + 0.25, 5);
  expect(pt(6).y - pt(21).y).toBeCloseTo(0.62, 2);
});

it('walks Diagram 15 from 14 to 21 and cuts both short diagonals into the undersleeve', () => {
  const mod = draft(15),
    m = mod.exampleMeasures;
  const pt = (id: number) => mod.points(m).find((p) => p.id === String(id))!.at;
  expect(pt(3).x - pt(2).x).toBeCloseTo(0.25);
  expect(pt(21).y).toBeCloseTo(7.64, 2);
  expect(dist(pt(14), pt(21))).toBeCloseTo(7.99, 2);
  expect(dist(pt(5), pt(7)) * 12).toBeCloseTo(18.56, 2);
  const [top, under] = mod.draft(m).pieces.map((piece) => piece.path);
  const e = under!.segments;
  expect(under!.start).toEqual(flipPoint(pt(14)));
  expect(e[4]!.to).toEqual(flipPoint(pt(21)));
  expect(e[5]!.kind).toBe('line');
  expect(e[5]!.to.x).toBeGreaterThan(pt(21).x);
  expect(e[5]!.to.y).toBeGreaterThan(-pt(21).y);
  expect(e[7]!.to.x).toBeGreaterThan(pt(14).x);
  expect(e[7]!.to.y).toBeLessThan(-pt(14).y);
  expect(e[8]!.kind).toBe('line');
  for (const start of [0, 3]) {
    const walk = (path: typeof e) => runLength(path.at(start - 1)!.to, path.slice(start, start + 2));
    expect(Math.abs(walk(top!.segments) - walk(e))).toBeLessThan(1 / 32);
  }
});

it.each(CPG_JACKETS)('$key has unique point labels', (mod) => {
  for (const point of mod.points(mod.exampleMeasures))
    expect(point.reading.length, point.reading).toBeGreaterThan(20);
  const labels = mod.points(mod.exampleMeasures).map((p) => p.id);
  expect(labels.filter((id, i) => labels.indexOf(id) !== i)).toEqual([]);
});

it('walks both D26 pivot sweeps and allows a measured cuff', () => {
  const mod = draft(26);
  const m = { ...mod.exampleMeasures, cuff: 10 };
  const p = Object.fromEntries(mod.points(m).map((t) => [t.id, t.at]));
  expect(dist(p.S21!, p.S20!)).toBeCloseTo(dist(p[17]!, p[32]!));
  expect(dist(p.S21!, p.S5!)).toBeCloseTo(dist(p.P!, p[32]!));
  expect(p.S21!.x).toBeGreaterThan(p.S5!.x);
  expect(p.S11!.y).toBeLessThan(p.S10!.y);
  expect(dist(p.S11!, p.S15!)).toBeCloseTo(1.5, 8);
  expect(dist(p.S16!, p.S15!)).toBeCloseTo(0.75, 8);
  expect(dist(p.S16!, p.S18!)).toBeCloseTo(6.5, 8);
  expect(dist(p.S15!, p.S18!)).toBeCloseTo(5.75, 8);
  const cuff = mod.draft(m).pieces.find((piece) => piece.label === 'cuff')!.path;
  expect(dist(cuff.start, cuff.segments[0]!.to)).toBeCloseTo(11.75);
});

it('keeps the small V between the D26 collar point and neckline', () => {
  const mod = draft(26);
  const p = Object.fromEntries(mod.points(mod.exampleMeasures).map((t) => [t.id, t.at]));
  const collar = mod.draft(mod.exampleMeasures).pieces.find((piece) => piece.label === 'collar')!.path;
  const notch = collar.segments[1]!.to;
  expect(notch.x).toBeCloseTo(p.C2!.x - 0.375);
  expect(notch.y).toBeCloseTo(-p.C2!.y - 0.125);
  expect(collar.segments[0]!.to).toEqual({ x: p.C2!.x, y: -p.C2!.y });
  expect(dist(p.C2!, p.C5!)).toBeCloseTo(3.5);
});

it.each([13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 60])(
  'walks the Diagram 15 round and both net steps on Diagram %i',
  (n) => {
    const { paths, armEnd, pitch, pitchMark, chestY } = construct(n, draft(n).exampleMeasures);
    const back = paths.back!.segments,
      front = paths.forepart!.segments;
    const round = { start: front[0]!.to, segments: front.slice(1, armEnd) };
    expect(pitchMark!.x).toBeCloseTo(pitch.x - 0.625);
    expect(pitchMark!.y).toBeLessThan(pitch.y);
    for (const q of [pitch, pitchMark!, { x: pitch.x - (n === 25 ? 2.5 : 2), y: chestY }])
      expect(dist(q, runPointAtLength(round.start, round.segments, lengthTo(round, q)))).toBeLessThan(1e-6);
    expect(back[3]!.to.x).toBeCloseTo(back[2]!.to.x + (n === 25 ? 0.75 : 0));
    expect(back[4]!.to).toEqual(front[armEnd]!.to);
    expect(back[4]!.to.x - back[3]!.to.x).toBeCloseTo(0.25);
    expect(front[armEnd - 1]!.to.x - front[armEnd]!.to.x).toBeCloseTo(0.25);
  },
);

it.each([30, 38, 50])('sets the Diagram 25 neck, stand and patch at chest %i', (chest) => {
  const { table, paths, patch, buttons, darts, armEnd } = construct(25, {
    ...draft(25).exampleMeasures,
    chest,
    seat: chest + 2,
    waist: chest - 3,
  });
  const p = (id: number) => table.find((t) => t.id === String(id))!.at;
  for (let i = 1; i <= 43; i++) expect(p(i)).toBeDefined();
  expect(dist(p(38), p(43))).toBeCloseTo(3);
  const neck = { start: p(39), segments: paths.forepart!.segments.slice(-1) };
  expect(dist(p(43), runPointAtLength(neck.start, neck.segments, lengthTo(neck, p(43))))).toBeLessThan(1e-6);
  expect(paths.forepart!.segments[armEnd]!.to).toEqual(p(31));
  expect(p(31).y - p(30).y).toBeCloseTo(1.5);
  expect(p(40)).toEqual({ x: p(14).x + 1.5, y: p(14).y });
  expect(paths.forepart!.segments[armEnd + 4]!.to).toEqual(p(18));
  expect(p(41)).toEqual({ x: p(18).x + 1.5, y: p(18).y });
  expect(buttons).toHaveLength(4);
  const [a, b, c, d] = patch!.outline;
  expect(dist(a!, b!)).toBeCloseTo(7);
  expect(dist(c!, d!)).toBeCloseTo(8);
  expect(a!.y - d!.y).toBeCloseTo(8.5);
  expect(darts[0]!.tipDown.y).toBe(a!.y);
});
