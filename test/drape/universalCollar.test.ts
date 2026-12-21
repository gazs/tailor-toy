import { expect, it } from 'vitest';
import { undercollarRoll } from '../../src/drape/undercollar';
import { drapeGarment } from '../../src/drape/garments';
import { garmentMesh } from '../../src/drape/garmentCache';
import { jacketLayers } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { collarPattern } from '../../src/drape/automaticCollar';
import { blankPoint, pressBlank, trimBlank, rollChords } from '../../src/drape/universalCollar';

it('uses the ruler dimensions and sloped end of the universal half blank in millimetres', () => {
  expect(blankPoint(0, 0)).toEqual([0, 0]);
  expect(blankPoint(0, 1)).toEqual([93.455, 0]);
  expect(blankPoint(1, 0)).toEqual([79.535, 279.938]);
  expect(blankPoint(1, 1)[0]).toBeCloseTo(141.878, 3);
  expect(blankPoint(1, 1)[1]).toBeCloseTo(251.221, 3);
  expect(blankPoint(.5, 0)[0]).toBeCloseTo(2.005, 3);
});

function prepare(key: string) {
  const g = drapeGarment(key), mesh = garmentMesh(g, true, 'comparison').mesh;
  const j = jacketLayers(mesh, key === 'mtoc-lounge-jacket');
  const top = cutTopcollar(mesh, j.faced!, Float32Array.from(mesh.rest))!;
  const pattern = collarPattern(mesh, j.collarLayer!, top)!;
  return { g, mesh, j, pattern };
}

it.each(['mtoc-lounge-jacket', 'lab-lounge-jacket', 'cpg-sb-jacket', 'cpg-raglan-overcoat',
  'mtoc-shawl-dinner-jacket', 'cpg-naval-greatcoat'])('%s presses the blank without loading the coat or shortening the stand seam', key => {
    const { g, mesh, j, pattern } = prepare(key);
    const roll = new Set(pattern.sides.flatMap(side => side.roll));
    const links = rollChords(pattern, g.form.levels.nape.a + .08, 1);
    if (key === 'cpg-raglan-overcoat' || key === 'mtoc-lounge-jacket') expect(links.length).toBeGreaterThan(0);
    for (const { a, b, span, stiffness } of links) {
      expect(roll.has(a) && roll.has(b)).toBe(true);
      expect(mesh.panelOf[a]).not.toBe(mesh.panelOf[b]);
      expect(span).toBeGreaterThan(0);
      expect(stiffness).toBeGreaterThan(0);
    }
    const before = mesh.rest.slice(), seam = JSON.stringify(mesh.seams);
    const stock = trimBlank(mesh, pattern)!;
    const bending = new Float32Array(mesh.faces.length / 3).fill(60);
    const take = new Float32Array(mesh.faces.length);
    pressBlank(mesh, j.collarLayer!, stock, g.form.levels.nape.girth / (2 * Math.PI), take, j.paddedShape, bending);
    expect(take.every(Number.isFinite)).toBe(true);
    expect(take.some(v => v < 0)).toBe(true);
    expect(mesh.rest.every((x, i) => x === before[i])).toBe(true);
    expect(JSON.stringify(mesh.seams)).toBe(seam);
    const ids = new Set(pattern.vertices);
    let changedCoat = false, tightStand = false, minRatio = Infinity;
    for (let i = 0; i < mesh.faces.length; i += 3) {
      const a = mesh.faces[i]!, b = mesh.faces[i + 1]!, c = mesh.faces[i + 2]!;
      if (!ids.has(a)) {
        if (take[i] || take[i + 1] || take[i + 2] || bending[i / 3] !== 60) changedCoat = true;
        continue;
      }
      const area = (p: Float64Array) => (p[2 * b]! - p[2 * a]!) * (p[2 * c + 1]! - p[2 * a + 1]!) -
        (p[2 * c]! - p[2 * a]!) * (p[2 * b + 1]! - p[2 * a + 1]!);
      minRatio = Math.min(minRatio, area(stock.material) / area(mesh.rest));
      if ([a, b, c].every(v => j.collarLayer![v]! <= 0) && take[i]! + take[i + 2]! > 0) tightStand = true;
    }
    expect(changedCoat).toBe(false);
    expect(tightStand).toBe(false);
    expect(minRatio).toBeGreaterThan(.1);
  }, 30000);

it.each(['muller-roll-collar-jacket-sleeved', 'mtoc2-naval-cape'])('%s keeps its separate stand or fold', key => {
  const { mesh, pattern } = prepare(key);
  expect(trimBlank(mesh, pattern)).toBeUndefined();
}, 30000);

it('keeps the turn at the free end of a full-height raglan stand', () => {
  const { mesh, pattern } = prepare('cpg-raglan-overcoat');
  const roll = undercollarRoll(mesh, 2.5, true)!;
  for (const side of pattern.sides) {
    expect(roll.angle[side.roll.at(-1)!]).toBeCloseTo(158 * Math.PI / 180);
  }
}, 30000);

it('retains the turn at a long overcoat gorge while releasing a short lapel', () => {
  for (const key of ['mtoc-db-overcoat', 'mtoc-lounge-jacket']) {
    const { mesh, pattern } = prepare(key);
    const roll = undercollarRoll(mesh, 2.45, true)!;
    const end = roll.angle[pattern.sides[0]!.roll.at(-1)!]! * 180 / Math.PI;
    if (key === 'mtoc-db-overcoat') expect(end).toBeGreaterThan(145);
    else expect(end).toBeCloseTo(113);
  }
}, 30000);
