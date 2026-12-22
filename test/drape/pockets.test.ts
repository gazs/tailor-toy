import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { pocketCoordinates } from '../../src/drape/pockets';
import { dist } from '../../src/geom/vec';

it.each([
  'lab-lounge-jacket', 'mtoc-lounge-jacket', 'mtoc-hacking-jacket', 'mtoc-single-breasted-blazer',
  'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket', 'mtoc-shawl-dinner-jacket',
  'mtoc-reefer-jacket', 'mtoc-db-overcoat', 'mtoc-west-end-sb-lounge',
  'muller-two-button-jacket-sleeved', 'muller-roll-collar-jacket-sleeved', 'muller-three-button-jacket',
])('%s carries its drafted pocket outline through a static build', key => {
  const g = drapeGarment(key);
  const { hip, breast } = JSON.parse(JSON.stringify(g.pockets)) as NonNullable<typeof g.pockets>;
  const jets = key.includes('dinner') || key.includes('reefer');
  expect(g.pockets?.style).toBe(jets ? 'jets' : key.includes('blazer') ? 'patch' : 'flap');
  const mouth = jets ? hip.at(-1)! : hip[0]!;
  expect(dist(...mouth)).toBeCloseTo(key.startsWith('muller') ? 16 : key.includes('overcoat') ? 7 : 6.5);
  expect(hip[jets ? hip.length - 2 : hip.length - 1]![1]).toEqual(hip[0]![0]);
  if (jets) expect(hip).toHaveLength(5);
  if (key.includes('hacking')) expect(mouth[1].y - mouth[0].y).toBeGreaterThan(1);
  if (key.includes('blazer')) expect(mouth[0].y - Math.min(...hip.flat().map(p => p.y))).toBeGreaterThan(5);
  if (key.startsWith('muller')) expect(breast).toHaveLength(4);
  else expect(breast).toBeUndefined();
});

it('matches both Müller side panels to their fronts and leaves other pieces clear', () => {
  const g = drapeGarment('muller-two-button-jacket-sleeved');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const source = Array.from(mesh.panelOf.keys());
  const uv = pocketCoordinates(mesh, source, source.length + 1);
  const openings = mesh.seams.filter(s => s.join === 'pocket').flatMap(s => s.pairs);
  const upper = new Set(openings.map(([a]) => a));
  for (const [a,b] of openings) {
    expect(uv[3*a]).toBe(uv[3*b]);
    expect(uv[3*a+1]).toBe(uv[3*b+1]);
  }
  for (const v of source) {
    const label = mesh.panels[mesh.panelOf[v]!]!;
    const side = label.endsWith(' mirrored') ? -1 : 1;
    expect(uv[3*v+2]).toBe(/^(front|side panel)( mirrored)?$/.test(label) ? side : 0);
    if (label.startsWith('front') && !upper.has(v)) expect(uv[3*v]).toBeCloseTo(side * mesh.rest[2*v]!);
  }
  expect(uv.at(-1)).toBe(0);
  const joins = mesh.seams.filter(s => s.a.startsWith('side panel') && s.b.startsWith('front'));
  expect(joins.length).toBeGreaterThan(0);
  for (const join of joins) for (const [a,b] of join.pairs) {
    if (Math.abs(mesh.rest[2*b+1]! + 21) > 1) continue;
    expect(uv[3*a]).toBeCloseTo(uv[3*b]!, 2);
    expect(uv[3*a+1]).toBeCloseTo(uv[3*b+1]!, 2);
  }
});

it.each([0.375, 0.5, 0.75, 'comparison'] as const)('closes the LAB dart into the pocket and matches both lips at the sidebody at %s', spacing => {
  const g = drapeGarment('lab-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const point = (v: number) => ({ x: mesh.rest[2*v]!, y: mesh.rest[2*v+1]! });
  for (const suffix of ['', ' mirrored']) {
    const front = 'forepart' + suffix;
    const joins = mesh.seams.filter(s => s.b === front);
    const [upper, lower] = joins.filter(s => s.a === 'sidebody' + suffix);
    const pocket = joins.find(s => s.join === 'pocket')!;
    const dart = joins.find(s => s.join === 'dart')!;
    expect(mesh.missing[front]).toBe(0);
    expect(pocket.pairs[0]).toEqual(dart.pairs[0]);
    expect(upper!.pairs.at(-1)![0]).toBe(lower!.pairs[0]![0]);
    expect(pocket.pairs.at(-1)).toEqual([upper!.pairs.at(-1)![1], lower!.pairs[0]![1]]);
    const [a, b] = pocket.pairs[0]!;
    expect(dist(point(a), point(b))).toBeCloseTo(0.5, 4);
  }
});

it('places the first-course waistcoat welts on both fronts at the two book heights', () => {
  const { pockets, buttonMarks, waist } = drapeGarment('first-course-single-breasted-waistcoat');
  expect(pockets!.style).toBe('welts');
  const [back, front] = pockets!.hip[0]!;
  const [upperBack, upperFront] = pockets!.breast!;
  expect(dist(back, front)).toBeCloseTo(5.25);
  expect(dist(upperBack!, upperFront!)).toBeCloseTo(4.25);
  expect(upperFront!.y - front.y).toBeCloseTo(4.5);
  expect(buttonMarks![4]!.y).toBeCloseTo(waist!);
});

it.each([
  'cpg18-sb-jacket', 'cpg-db-jacket', 'cpg-sb-dinner-jacket', 'cpg-db-tuxedo', 'cpg-db-roll-collar-tuxedo',
  'cpg-sb-waistcoat', 'cpg-db-waistcoat', 'first-course-single-breasted-waistcoat',
  'vincent-lounge-jacket', 'tc-db-reefer-jacket', 'muller-two-button-jacket-sleeved',
  'muller-roll-collar-jacket-sleeved', 'muller-three-button-jacket',
])('%s has a one-inch breast welt with the opening on top', key => {
  const [back, front, lowerFront, lowerBack] = drapeGarment(key).pockets!.breast!;
  const height = key.startsWith('muller-') ? 2.54 : 1;
  expect(back!.y - lowerBack!.y).toBeCloseTo(height);
  expect(front!.y - lowerFront!.y).toBeCloseTo(height);
});
