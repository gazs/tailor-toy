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

it.each([2, 3])('sets the Diagram 18 back and both cuts with 12–13 at %i inches', (scyeExtension) => {
  const mod = draft(18);
  expect(mod.exampleMeasures.scyeExtension).toBe(3);
  const { table, darts, gorgeDart, weltPockets, waistY, chestY } =
    construct(18, { ...mod.exampleMeasures, scyeExtension });
  const p = (id: string | number) => table.find(t => t.id === String(id))!.at;
  expect(dist(p('A'), p(21))).toBeCloseTo(5.25 + scyeExtension);
  expect(dist(p(13), p(21))).toBeCloseTo(5.25);
  expect(dist(p(13), p(37))).toBeCloseTo(2);
  expect(p(39).y).toBe(waistY);
  expect(p(39).x).toBeCloseTo(p(13).x + 2.625);
  expect(darts.find(d => !d.underarm)).toMatchObject({ belly: p(39), width: 0.25 });
  expect(dist(p(41), p(47))).toBeCloseTo(1, 2);
  expect(dist(gorgeDart!.mouthA, gorgeDart!.mouthB)).toBeCloseTo(0.25);
  expect(gorgeDart!.tip.y).toBeLessThan(p(47).y - 2.5);
  const [back, fore] = weltPockets!.breast;
  expect(back!.y).toBe(chestY);
  expect(fore!.x - back!.x).toBeCloseTo(4);
  expect(fore!.y).toBeLessThan(back!.y);
});

it('walks Diagram 19 from 41 to the gorge cut and turns the quarter inside 18', () => {
  const { table, paths, gorgeDart, weltPockets } = construct(19, draft(19).exampleMeasures);
  const p = (id: number) => table.find(t => t.id === String(id))!.at;
  expect(p(34).x - p(32).x).toBeCloseTo(2 * (p(15).x - p(31).x) / 3, 8);
  expect(p(43).x - p(15).x).toBeCloseTo(0.5);
  expect(dist(p(44), p(20))).toBeCloseTo(1);
  const front = paths.forepart!.segments;
  expect(front.at(-5)!.to.x).toBeLessThan(p(18).x - 2);
  const quarter = front.at(-4)!;
  if (quarter.kind !== 'cubic') throw Error('Expected a rounded quarter');
  expect(quarter.to).toEqual(p(43));
  expect(quarter.c2.x).toBe(p(43).x);
  expect(runPointAtLength(p(41), [front.at(-1)!], 2)).toEqual(p(45));
  expect(dist(gorgeDart!.mouthA, gorgeDart!.mouthB)).toBeCloseTo(0.25);
  expect(gorgeDart!.tip.y).toBeLessThan(p(45).y - 2);
  const [back, fore] = weltPockets!.breast;
  expect(fore!.x - back!.x).toBeCloseTo(4);
  expect(fore!.y).toBeLessThan(back!.y);
});

it.each([30, 36, 50])('shapes the Diagram 20 gorge, jets and hem at chest %i', (chest) => {
  const { paths, table, gorgeDart, darts, weltPockets } = construct(20, {
    ...draft(20).exampleMeasures, chest, waist: chest - 3, seat: chest + 2,
  });
  const p = (id: number) => table.find(t => t.id === String(id))!.at;
  const front = paths.forepart!.segments;
  expect(runPointAtLength(p(43), [front.at(-1)!], 1.5)).toEqual(p(47));
  expect(dist(gorgeDart!.mouthA, gorgeDart!.mouthB)).toBeCloseTo(0.25);
  const peak = front.at(-3)!;
  expect(peak.kind).toBe('cubic');
  expect(dist(front.at(-4)!.to, peak.to)).toBeLessThan(0.25);
  const hem = front.at(-7)!;
  if (hem.kind !== 'cubic') throw Error('Expected a curved hem');
  expect(hem.to).toEqual(p(18));
  expect(hem.c1.y).toBe(p(36).y);
  expect(hem.c2.y).toBe(p(45).y);
  const [back, fore] = weltPockets!.hip.at(-1)!;
  expect(dist(back, fore)).toBeCloseTo(6.5);
  expect(fore.x - p(39).x).toBeCloseTo(0.5);
  expect((fore.y - back.y) / (fore.x - back.x)).toBeCloseTo((p(18).y - p(36).y) / (p(18).x - p(36).x), 8);
  for (const dart of darts) expect(dart.tipDown.y).toBeGreaterThan(back.y);
});

it('walks Diagram 21 back to the gorge cut and carries the roll to the fastening', () => {
  const { table, paths, gorgeDart, darts, buttons, weltPockets } = construct(21, draft(21).exampleMeasures);
  const p = (id: number) => table.find(q => q.id === String(id))!.at;
  const neck = paths.forepart!.segments.at(-1)!;
  expect(dist(runPointAtLength(p(42), [neck], 1.5), p(48))).toBeLessThan(1e-6);
  expect(dist(p(21), p(45))).toBeCloseTo(1);
  expect(dist(p(18), p(44))).toBeCloseTo(4);
  expect(dist(p(13), p(38))).toBeCloseTo(2);
  expect(darts[0]!.width).toBeCloseTo(dist(p(32), p(15)) / 3);
  expect(darts[1]!.width).toBeCloseTo(0.25);
  expect(darts[1]!.belly).toEqual(p(40));
  expect(dist(gorgeDart!.mouthA, gorgeDart!.mouthB)).toBeCloseTo(0.25);
  const tip = gorgeDart!.tip;
  expect(dist(p(48), tip)).toBeCloseTo(1.5);
  expect(buttons.map(q => q.y)).toEqual([p(43).y, p(43).y]);
  expect(dist(...weltPockets!.hip.at(-1)!)).toBeCloseTo(6.5);
});

it.each([42, 46])('takes the Diagram 17 hem wedge from 31–33 at chest %i', chest => {
  const { table, paths, hemWedge, gorgeDart, armEnd } = construct(17, {
    ...draft(17).exampleMeasures, chest, waist: chest + 2, seat: chest + 2,
  });
  const p = (id: number | string) => table.find(t => t.id === String(id))!.at;
  expect(p(30).x).toBe(p(29).x);
  expect(p(31).y).toBe(p(4).y - 1);
  expect(p(32).x).toBeCloseTo(p(14).x + (p(29).x - p(14).x) * (p(31).y - p(14).y) / (p(29).y - p(14).y));
  expect(dist(p(31), p(33))).toBeCloseTo(dist(p(31), p(32)) / 2);
  expect(p('D').y).toBeCloseTo((p('B').y + p('C').y) / 2);
  expect(dist(p('D'), p(42))).toBeCloseTo(3.5);
  expect(p(41).y).toBe(p(42).y);
  expect(hemWedge!.tip).toEqual(p(42));
  expect(hemWedge!.mouthA).toEqual(p(43));
  expect(dist(p(43), hemWedge!.mouthB)).toBeCloseTo(dist(p(31), p(33)));
  const hem = { start: p(39), segments: [paths.forepart!.segments[armEnd + 4]!] };
  for (const point of [p(43), hemWedge!.mouthB, { x: p('C').x, y: p('C').y - 10 }])
    expect(dist(point, runPointAtLength(hem.start, hem.segments, lengthTo(hem, point)))).toBeLessThan(1e-5);
  const neck = { start: p(47), segments: [paths.forepart!.segments.at(-1)!] };
  expect(lengthTo(neck, gorgeDart!.mouthA) - lengthTo(neck, p(45))).toBeCloseTo(1, 5);
});

it('keeps the printed instructions separate from the readings on Diagrams 18, 21, 26 and 27', () => {
  const point = (n: number, id: string) => {
    const mod = draft(n);
    return mod.points(mod.exampleMeasures).find(q => q.id === id)!;
  };
  expect(point(18, '13').book).toBe('13 from 12 equals 2ins.');
  expect(draft(18).open?.join(' ')).toContain('12–13 defaults to 3″');
  expect(point(21, '28').book).toBe('28 from 20 equals 10 to 27 less ⅜in.');
  expect(point(21, '46').book).toBe('46 from 21 equals 2ins.');
  expect(point(26, 'S1').book).toBe('1 from O equals 17 to 16 on the scye.');
  expect(point(26, 'C2').book).toBe('2 from 1 equals ½in.');
  expect(point(26, 'W3').book).toBe('3 from 2 and 4 from O are the width of the waistband, 4½ins.');
  expect(point(27, 'A').book).toContain('providing for a full chested effect');
});
