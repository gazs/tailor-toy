import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress } from '../../src/drape/dress';
import { frontButtons } from '../../src/drape/buttons';
import { trouserMaking } from '../../src/drape/trouserMaking';

it.each([.5, .75, 'comparison'] as const)('builds a working West End button fly at %s spacing', spacing => {
  const g = drapeGarment('mtoc-west-end-trousers');
  const m = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds);
  const { start } = dress(g.family, m, g.form, g.waist);
  const { seams, bands } = trouserMaking(m,g)!;
  const fork = seams.find(s => s.join === 'flySeam')!;
  const catchSeam = seams.find(s => s.join === 'buttonCatch')!;
  const buttons = seams.find(s => s.join === 'fastening' && s.b === 'button catch')!;
  const band = seams.find(s => s.join === 'fastening' && s.a === 'waistband')!;
  const front = m.flyOpening!;
  expect(front.at(-1)).toEqual(fork.pairs[0]);
  expect(catchSeam.pairs.map(([a]) => a)).toEqual(front.map(([a]) => a));
  expect(catchSeam.lengthA + fork.lengthA).toBeCloseTo(g.plan.seams.find(s => s.join === 'flySeam')!.lengthA);
  const edge = new Set(front.slice(0,-1).flat());
  expect(fork.pairs.flat().some(v => edge.has(v))).toBe(false);
  expect(buttons.pairs).toHaveLength(4);
  for (const [hole, button] of buttons.pairs) {
    expect(m.panels[m.panelOf[hole]!]).toBe('topside mirrored');
    expect(m.panels[m.panelOf[button]!]).toBe('button catch');
    expect(bands.fly.margin[hole]).toBeGreaterThan(0);
    expect(bands.fly.margin[button]).toBeGreaterThan(0);
    expect(m.rest.slice(2*hole, 2*hole+2)).toEqual(m.rest.slice(2*button, 2*button+2));
    expect(start[3*hole+2]).toBeGreaterThan(start[3*button+2]!);
  }
  const closed = frontButtons(g,m)!;
  expect(closed.count).toBe(4);
  expect(closed.ties).toEqual([...buttons.pairs, ...band.pairs]);
  expect(frontButtons(g,m,closed.toggle(1))!.ties).toEqual([...buttons.pairs.filter((_,i) => i !== 1), ...band.pairs]);
  expect(frontButtons(g,m,'0')!.ties).toEqual(band.pairs);
});
