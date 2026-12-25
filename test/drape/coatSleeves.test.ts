import { hisJacketMeasures } from '../../src/drape/body';
import { draftFcSleeve } from '../../src/draft/firstCourse/sleeve';
import { draftFcJacketPieces } from '../../src/draft/firstCourse/loungeJacketPieces';
import { FC_JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { expect, it } from 'vitest';
import { draftSrjmSleevePieces } from '../../src/draft/srjm/sleevePieces';
import { SRJM_SEAM_ALLOWANCE } from '../../src/draft/srjm/srjmMeasures';
import { startTangent } from '../../src/geom/path';
import { coatArmhole, crownRuns, isCoatFront } from '../../src/drape/coatSleeves';
import { garmentMesh } from '../../src/drape/garmentCache';
import { DRAPE_KEYS, drapeGarment } from '../../src/drape/garments';
import { shoulderContact, sleeveHeadRoll, sleeveHeadShape } from '../../src/drape/interlining';
import { seamBending } from '../../src/drape/seamBending';

const panel = 'mtoc2-sb-panel-jacket';
const coats = DRAPE_KEYS.filter(key => /jacket|blazer|overcoat|morning-coat|evening-dress-coat|lounge|lab-front-sleeve/.test(key) && key !== panel && !key.includes('raglan'));

it('sets the panel jacket sleeves into the side panels and back', () => {
  const arms = drapeGarment(panel).plan.seams.filter(coatArmhole);
  for (const side of ['', ' mirrored']) {
    const upper = arms.filter(s => s.b === 'topsleeve' + side);
    expect(upper.map(s => s.a)).toEqual(['side panel' + side, 'back' + side]);
    expect(upper[0]!.pairs.at(-1)![1]).toBe(upper[1]!.pairs[0]![1]);
  }
});

it.each(coats)('builds both heads on the original cut and pitch marks of %s', key => {
  const g = drapeGarment(key);
  const paper = JSON.stringify(g.plan);
  const { mesh } = garmentMesh(g, true, 0.5);
  const arms = mesh.seams.filter(coatArmhole);
  const upper = crownRuns(arms);
  expect(upper).toHaveLength(4);
  expect(arms).toEqual(mesh.seams.filter(s => s.join === 'armhole'));
  const roll = sleeveHeadRoll(mesh);
  const shape = sleeveHeadShape(mesh);
  const pressed = seamBending(mesh.seams, 0, true);
  const seeds = new Set(shoulderContact(mesh));
  for (const side of ['', ' mirrored']) {
    const front = upper.find(s => isCoatFront(s.a) && s.b === 'topsleeve' + side)!;
    // Both crowns can share an unfolded back. Match by sleeve side.
    const back = upper.find(s => (s.a === 'back' || s.a === 'back' + side) && s.b === front.b)!;
    const joint = front.pairs.at(-1)![1];
    expect(joint).toBe(back.pairs[0]![1]);
    expect(seeds.has(front.pairs.at(-1)![0])).toBe(true);
    expect(roll.coverage[joint]).toBeCloseTo(1, 5);
    expect(roll.coverage[front.pairs[0]![1]]).toBe(0);
    expect(roll.coverage[back.pairs.at(-1)![1]]).toBe(0);
    const panel = mesh.panels.indexOf(front.b);
    expect(roll.loft.some((v, i) => mesh.panelOf[i] === panel && v > 0.003)).toBe(true);
    expect(shape.some((v, k) => v > 0 && mesh.panelOf[mesh.faces[k]!] === panel)).toBe(true);
    for (const run of [front, back]) {
      expect(pressed.some(s => s.pairs === run.pairs && s.stripLip === 1 && s.crown)).toBe(true);
      const source = crownRuns(g.plan.seams).find(s => s.a === run.a && s.b === run.b)!;
      expect(run.pairs.length).toBe(source.pairs.length);
      const points = g.plan.panels.find(p => p.label === run.b)!.points;
      const scale = g.plan.units === 'cm' ? 1 / 2.54 : 1;
      for (const i of [0, -1]) {
        const v = run.pairs.at(i)![1], p = points[source.pairs.at(i)![1]]!;
        expect(mesh.rest[2*v]).toBeCloseTo(p.x * scale, 5);
        expect(mesh.rest[2*v+1]).toBeCloseTo(-p.y * scale, 5);
      }
    }
  }
  expect(JSON.stringify(g.plan) === paper).toBe(true);
}, 20000);

it('leaves shirt sleeves out of tailored construction', () => {
  const { mesh } = garmentMesh(drapeGarment('muller-basic-shirt'), true, 0.5);
  expect(mesh.seams.some(coatArmhole)).toBe(false);
  expect(crownRuns(mesh.seams)).toHaveLength(0);
});

it('walks the LAB undersleeve from the back pitch across the sidebody to the front pitch', () => {
  const { plan } = drapeGarment('lab-lounge-jacket');
  for (const side of ['', ' mirrored']) {
    const runs = plan.seams.filter(s => coatArmhole(s) && s.b === 'undersleeve' + side);
    expect(runs.map(s => s.a)).toEqual(['back', 'sidebody', 'forepart'].map(name => name + side));
    for (let i = 1; i < runs.length; i++) {
      expect(runs[i]!.pairs[0]![1]).toBe(runs[i - 1]!.pairs.at(-1)![1]);
    }
  }
});

it('sews both 1938 side seams through the balance marks below the breast', () => {
  const { plan } = drapeGarment('tc-db-reefer-jacket');
  const sides = plan.seams.filter(s => s.join === 'sideSeam');
  expect(sides).toHaveLength(2);
  const height = hisJacketMeasures().chest / 4 + 3.2;
  for (const s of sides) {
    expect(s.marks).toHaveLength(1);
    const [i, j] = s.pairs[s.marks![0]!]!;
    const back = plan.panels.find(panel => panel.label === s.a)!;
    const fore = plan.panels.find(panel => panel.label === s.b)!;
    // Each mark lands on the nearest quarter-inch sample of its sewing line.
    expect(Math.abs(back.points[i]!.y - height)).toBeLessThan(0.13);
    expect(Math.abs(fore.points[j]!.y - height)).toBeLessThan(0.13);
  }
});

it('walks the 1938 undersleeve evenly across the side seam on both arms', () => {
  const { mesh } = garmentMesh(drapeGarment('tc-db-reefer-jacket'), true, 0.5);
  const distance = (a: number, b: number) => Math.hypot(
    mesh.rest[2*a]! - mesh.rest[2*b]!, mesh.rest[2*a+1]! - mesh.rest[2*b+1]!,
  );
  const runs = mesh.seams.filter(s => s.join === 'armhole' && s.b.startsWith('undersleeve'));
  expect(runs).toHaveLength(4);
  for (const { pairs } of runs) {
    for (let i = 1; i < pairs.length; i++) {
      const [a, b] = pairs[i - 1]!, [c, d] = pairs[i]!;
      expect(Math.abs(distance(b, d) / distance(a, c) - 1)).toBeLessThan(0.02);
    }
  }
});

it('sets both SRJM shoulders at the sewing line under 4 and keeps the two pitches', () => {
  const { derived, points, edges } = draftSrjmSleevePieces();
  const mark = points['4'];
  const cap = edges['top sleeve head']!;
  const knot = cap.segments.findIndex(({ to }) => Math.hypot(to.x - mark.x, to.y - mark.y) < 1e-8);
  expect(knot).toBeGreaterThanOrEqual(0);
  const v = startTangent(mark, cap.segments.slice(knot + 1));
  const offset = SRJM_SEAM_ALLOWANCE / Math.hypot(v.x, v.y);
  const garment = drapeGarment('srjm-jacket');
  const upper = crownRuns(garment.plan.seams);
  const { mesh } = garmentMesh(garment, true, 0.5);
  const sewn = crownRuns(mesh.seams);
  for (const side of ['', ' mirrored']) {
    expect(upper.find(s => s.a === 'forepart' + side)!.lengthA).toBeCloseTo(derived.frontArmhole, 5);
    expect(upper.find(s => s.a === 'back' + side)!.lengthA).toBeCloseTo(derived.backArmhole, 5);
    const shoulder = sewn.find(s => s.a === 'forepart' + side)!.pairs.at(-1)![1];
    expect(sewn.find(s => s.a === 'back' + side)!.pairs[0]![1]).toBe(shoulder);
    expect(mesh.rest[2 * shoulder]).toBeCloseTo((side ? -1 : 1) * (mark.x + v.y * offset), 5);
    expect(mesh.rest[2 * shoulder + 1]).toBeCloseTo(mark.y - v.x * offset, 5);
  }
});

it('sets the mtoc2-no1 patrol undersleeve from the patrol seam to the front pitch', () => {
  const { plan } = drapeGarment('mtoc2-no1-dress-jacket');
  for (const side of ['', ' mirrored']) {
    const runs = plan.seams.filter(s => coatArmhole(s) && s.b === 'undersleeve' + side);
    expect(runs.map(s => s.a)).toEqual(['sidebody' + side, 'forepart' + side]);
    expect(runs[0]!.pairs.at(-1)![1]).toBe(runs[1]!.pairs[0]![1]);
    for (const join of ['forearmSeam', 'hindarmSeam']) {
      expect(plan.seams.some(s => s.join === join && s.a === 'topsleeve' + side && s.b === 'undersleeve' + side)).toBe(true);
    }
  }
});

it('walks the first-course sleeve from B to the dropped pitch A and allows both seams in the cuff length', () => {
  const { points, edges } = draftFcJacketPieces();
  const m = FC_JACKET_EXAMPLE_MEASURES;
  const sleeve = draftFcSleeve(m, points, edges);
  expect(sleeve.scye.forearmPitch.y).toBeCloseTo(points['18'].y + 0.75);
  expect(sleeve.scye.backPitch.y).toBeCloseTo(points['12'].y - 2.5 - 0.75);
  const top = sleeve.edges['top sleeve forearm'];
  const under = sleeve.edges['under sleeve forearm'];
  expect(top.segments[0]!.to.y).toBeCloseTo(-(m.toElbow - m.xBack + 0.5));
  expect(top.segments[1]!.to.y).toBeCloseTo(-(m.toCuff - m.xBack + 0.5));
  expect(top.start.x - under.start.x).toBeCloseTo(0.375);
});
