import { expect, it } from 'vitest';
import { getDraftModule } from '../../src/draft/modules';
import { coatRings } from '../../src/draft/cpg/bodySeams';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { body, example } from '../../src/draft/cpg/overcoats/body';
import { drapeGarment } from '../../src/drape/garments';
import { CM_PER_IN } from '../../src/units';

it.each([
  ['waistcoat', 42, 44, 18, 2],
  ['sb-jacket', 42, 44, 17.5, 2],
  ['dress-coat', 40, 42, 17, 4],
  ['morning-coat', 40, 42, 17.25, 4],
  ['chesterfield', 40, 42, 17.25, 2],
] as const)('supplies the editor lines and worked figure for the corpulent %s', (slug, chest, waist, length, count) => {
  const key = 'cpg-corpulent-' + slug;
  const mod = getDraftModule(key);
  const { pieces, sewingLines } = mod.draft(mod.exampleMeasures);
  expect(Object.keys(sewingLines!)).toHaveLength(count);
  for (const piece of pieces) {
    const line = sewingLines![piece.label!]!;
    expect(line.segments.length).toBeGreaterThan(0);
    expect(line).not.toEqual(piece.path);
    if (piece.label === 'back') {
      expect(line.start).toEqual(piece.path.start);
      const bottom = (p: typeof line) => Math.max(...p.segments.map(s => s.to.y));
      // The side allowance moves the end of the curved waistcoat hem.
      if (slug === 'waistcoat') expect(line.segments.some(s => s.to.y === piece.path.segments[5]!.to.y)).toBe(true);
      else expect(bottom(line)).toBeCloseTo(bottom(piece.path), 3);
    }
  }
  const { form, landmarks } = drapeGarment(key);
  expect(form.levels.waist.y - form.levels.seat.y).toBeCloseTo(9, 2);
  for (const [label, inches] of Object.entries({ chest, waist, seat: waist, 'natural waist': length })) {
    expect(landmarks!.tapes.find(t => t.label === label)!.length / CM_PER_IN, label).toBeCloseTo(inches, 1);
  }
});

it.each([17, 29, 31] as const)('keeps the neck and free edges net on Diagram %i', n => {
  const slug = n === 17 ? 'sb-jacket' : n === 29 ? 'dress-coat' : 'morning-coat';
  const cut = construct(n, getDraftModule('cpg-corpulent-' + slug).exampleMeasures);
  const rings = coatRings(n, cut.paths, cut.armEnd);
  const back = rings.back!.stretches, front = rings.forepart!.stretches;
  expect(back[0]!.by).toBe(0);
  expect(back[1]!.by).toBe(0.25);
  expect(back[n === 17 ? 8 : 7]!.by).toBe(0);
  expect(front.at(-1)!.by).toBe(0);
  expect(front[cut.armEnd]!.by).toBe(0);
  expect(front[cut.armEnd + 1]!.by).toBe(0.25);
  if (n === 17) expect(front[cut.armEnd + 4]!.by).toBe(0);
  else expect(rings.skirt!.stretches.map(s => s.by)).toEqual([0.25, 0, 0.25, 0.25]);
});

it('takes the Chesterfield reduction from the hem once and joins the ¼″ dart to the armhole', () => {
  const { d, waistDarts, hemWedge } = body(44, example(44));
  const point = (id: string) => d.points.find(q => q.id === id)!.at;
  expect(hemWedge!.mouthB.x - hemWedge!.mouthA.x).toBeCloseTo(point('21').x - point('19').x);
  expect(waistDarts[0]!.width).toBe(0.25);
  const front = drapeGarment('cpg-corpulent-chesterfield').plan.panels.find(p => p.label === 'forepart')!;
  expect(front.darts).toHaveLength(2);
  expect(front.darts[0]!.junction).toBeDefined();
});
