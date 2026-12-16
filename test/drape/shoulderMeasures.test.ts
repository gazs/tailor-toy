import { expect, it } from 'vitest';
import { customFigure, mtocStandard } from '../../src/drape/customFigure';
import { shoulderMeasures } from '../../src/drape/shoulderMeasures';

it('measures shoulder breadth separately from the blade tape', () => {
  const base = mtocStandard();
  const wide = customFigure({ chart: 'mtoc', shoulderWidth: 0.25 });
  expect(shoulderMeasures(wide.form).width.length - shoulderMeasures(base.form).width.length).toBeCloseTo(0.5, 1);
  expect(wide.tapes.at(-2)!.length).toBeCloseTo(base.tapes.at(-2)!.length, 5);
});

it.each([
  [-2, 12.75, 17.72], // original upright form
  [0, 12.41, 17.71], // balanced lounge standard
])('takes both shoulder sweeps to the same front scye at stance %i', (stance, frontLength, overLength) => {
  const { form, marks } = customFigure({ chart: 'mtoc', stance });
  const { front, over } = shoulderMeasures(form);
  expect(front.path[0]!.z).toBeCloseTo(marks[0]!.at.z, 2);
  expect(front.path[0]!.y).toBe(form.levels.nape.y);
  const underarm = over.path[0]!.y;
  expect(form.levels.nape.y - underarm).toBeCloseTo(7, 1);
  expect(underarm).toBeGreaterThan(form.levels.armpit.y);
  expect(form.levels.nape.y - form.levels.armpit.y).toBeCloseTo(9);
  expect(front.length).toBeCloseTo(frontLength, 1);
  expect(over.length).toBeCloseTo(overLength, 1);
  expect(over.path.at(-1)).toEqual(front.path.at(-1));
  expect(front.path.at(-1)!.y).toBe(underarm);
  for (const tape of [front, over]) {
    for (const p of tape.path) expect(form.distance(p)).toBeGreaterThan(-0.01);
    expect(Math.max(...tape.path.map(p => p.y))).toBeGreaterThan(shoulderMeasures(form).width.path[1]!.y);
  }
});

it('moves the blades without moving the spine or changing girths or half widths', () => {
  const base = mtocStandard();
  for (const blades of [-0.5, 0.5]) {
    const f = customFigure({ chart:'mtoc', blades });
    for (const i of [0,1,2,7,8,9]) expect(f.tapes[i]!.length).toBeCloseTo(base.tapes[i]!.length, 1);
    expect(f.marks[0]!.at.y).toBeCloseTo(base.marks[0]!.at.y, 2);
    const rear = base.tapes.at(-2)!.path.find(p => p.x >= 3.5)!;
    expect(f.form.distance({ ...rear, z: rear.z - blades })).toBeCloseTo(0, 1);
  }
});

it('responds to blade projection on the back leg of the over-shoulder tape', () => {
  const flat = shoulderMeasures(customFigure({ chart: 'mtoc', blades: -0.375 }).form);
  const prominent = shoulderMeasures(customFigure({ chart: 'mtoc', blades: 0.5 }).form);
  // With the centre filled, the tape bridges less of the back at the flat setting.
  const standard = shoulderMeasures(mtocStandard().form);
  expect(flat.over.length).toBeCloseTo(17.62, 2);
  expect(prominent.over.length).toBeCloseTo(17.98, 2);
  expect(flat.over.length).toBeLessThan(standard.over.length);
  expect(prominent.over.length).toBeGreaterThan(standard.over.length);
  expect(prominent.front.length).toBeCloseTo(flat.front.length, 2);
});

it('keeps the MTOC centre hollow within the IBV range without widening the back', () => {
  const { form, tapes } = mtocStandard();
  const y = form.levels.waist.y + 280 / 25.4;
  function rear(mm: number) {
    let lo = -12, hi = form.centres(y)[0]!.z;
    for (let i = 0; i < 20; i++) {
      const z = (lo + hi) / 2;
      if (form.distance({ x: mm / 25.4, y, z }) > 0) lo = z;
      else hi = z;
    }
    return hi * 25.4;
  }
  const hollow = rear(0) - (rear(-90) + rear(90)) / 2;
  expect(hollow).toBeGreaterThan(9);
  expect(hollow).toBeLessThan(12.2);
  for (const [name, inches] of [['chest', 36], ['half back', 7.75], ['natural waist', 16.5]] as const)
    expect(tapes.find(t => t.label === name)!.length / 2.54).toBeCloseTo(inches, 2);
});
