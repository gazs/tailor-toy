import { describe, expect, it } from 'vitest';
import { drapeGarment, formSettings } from '../../src/drape/garments';
import { backFitPosture, customFigure, dressFigure, figureValues, formFromSettings, mtocStandard } from '../../src/drape/customFigure';
import { formForHim, type Form } from '../../src/drape/body';
import { proportionsForChest } from '../../src/draft/proportions';
import { CM_PER_IN } from '../../src/units';
import { sampleForm } from '../../src/drape/formGeometry';

function rear(form: Form, y: number) {
  let z = 0;
  for (let x = 0; x < 10; x += 0.1) while (form.distance({ x, y, z }) < 0) z -= 0.01;
  return z;
}

describe('custom figure', () => {
  it('follows the book columns while retaining direct measurements', () => {
    expect(figureValues({ chart: 'women', chest: 46 })).toMatchObject({
      waist: 40, seat: 51, acrossBack: 8.5, naturalWaist: 16.75,
    });
    expect(figureValues({ chart: 'corpulent' })).toMatchObject({
      chest: 46, waist: 48, seat: 48, naturalWaist: 18.25, scyeDepth: 10.625,
      acrossBack: 9.25, knee: 15.75, calf: 15.5, neck: 17.5,
    });
  });

  it('fits the women’s panel jacket over a shaped bust and shorter back', () => {
    const jacket = drapeGarment('mtoc2-sb-panel-jacket');
    const { chest, waist, seat } = jacket.form.levels;
    expect(chest.girth).toBeCloseTo(36, 1);
    expect(waist.girth).toBeCloseTo(28, 1);
    expect(seat.girth).toBeCloseTo(40, 1);
    const tape = (label: string) => jacket.landmarks!.tapes.find(t => t.label === label)!.length / CM_PER_IN;
    expect(tape('natural waist')).toBeCloseTo(16, 1);
    expect(tape('half back')).toBeCloseTo(7, 1);
    const front = chest.z + chest.b - 0.5;
    for (const x of [-3, 3]) expect(jacket.form.distance({ x, y: chest.y, z: front })).toBeLessThan(0);
    expect(jacket.form.distance({ x: 0, y: chest.y, z: front })).toBeGreaterThan(0);
    expect(customFigure({ chart: 'women', waist: 29 }).form.levels.waist.girth).toBeCloseTo(29, 1);
  });

  it.each(['cpg', 'cpg18', 'cpg19'])('fits %s corpulent trousers to 48″ waist and seat', edition => {
    const key = edition + '-corpulent-trousers';
    const { waist, seat, fork } = drapeGarment(key).form.levels;
    expect(formSettings(key)).toBe('corpulent');
    expect(waist.girth).toBeCloseTo(48, 1);
    expect(seat.girth).toBeCloseTo(48, 1);
    expect(waist.z + waist.b).toBeGreaterThan(seat.z + seat.b + 1);
    expect(waist.y - fork.y).toBe(11);
  });

  it('keeps the MTOC lounge chart tapes when fitting the back', () => {
    const trial = customFigure({ chart: 'mtoc', ...backFitPosture });
    const standard = mtocStandard();
    expect(trial.tapes.map(t => t.label)).toEqual(standard.tapes.map(t => t.label));
    for (const [i, tape] of trial.tapes.entries()) {
      expect(Math.abs(tape.length - standard.tapes[i]!.length) / CM_PER_IN, tape.label).toBeLessThan(0.01);
    }
    for (const k of ['chest', 'waist', 'seat', 'neck'] as const) {
      const measured = trial.tapes.find(t => t.label === k)!.length / CM_PER_IN;
      expect(Math.abs(measured - standard.values[k]), k).toBeLessThan(0.01);
    }
  });

  it('redistributes chest depth and width without changing the chart tapes', () => {
    const base = mtocStandard();
    for (const chestDepth of [-1.5, 1.5]) {
      const figure = customFigure({ chart: 'mtoc', chestDepth });
      const chest = figure.form.levels.chest;
      const original = base.form.levels.chest;
      expect(2 * (chest.b - original.b)).toBeCloseTo(chestDepth, 2);
      expect((chest.a - original.a) * chestDepth).toBeLessThan(0);
      expect(chest.z - chest.b).toBeCloseTo(original.z - original.b, 2);
      for (const tape of figure.tapes) {
        const reference = base.tapes.find(t => t.label === tape.label)!;
        expect(Math.abs(tape.length - reference.length) / CM_PER_IN, tape.label).toBeLessThan(0.01);
      }
    }
  });

  it('uses MTOC p. 33 for the lounge stand and p. 95 for its fixed cut', () => {
    const key = 'mtoc-lounge-jacket';
    const model = mtocStandard();
    expect(model.values).toMatchObject({
      chest: 36,
      waist: 32,
      seat: 38,
      neck: 15,
      naturalWaist: 16.5,
      scyeDepth: 9,
      acrossBack: 7.75,
      acrossChest: 8,
      frontShoulder: 13,
      overshoulder: 17.75,
      stance: 0,
      round: 0,
      forward: 0,
      low: 0,
      slope: 0,
    });
    expect(figureValues({ chart: 'mtoc', chest: 38 }).acrossBack).toBe(8);
    expect(figureValues({ chart: 'mtoc', waist: 34 }).waist).toBe(34);
    expect(figureValues({}).waist).toBe(32.5);
    const jacket = drapeGarment(key);
    const worker = formFromSettings(structuredClone(formSettings(key)));
    // The surface is sampled, so check the skin tapes to within 0.01 inch.
    for (const key of ['chest', 'waist', 'seat'] as const) {
      expect(Math.abs(jacket.form.levels[key].girth - model.values[key])).toBeLessThan(0.01);
    }
    const halfBack = jacket.landmarks!.tapes.find((t) => t.label === 'half back')!;
    expect(halfBack.length / CM_PER_IN).toBeCloseTo(7.75, 2);
    for (const point of model.tapes.flatMap((t) => t.path))
      expect(worker.distance(point)).toBe(jacket.form.distance(point));
    expect(jacket.figures.some((f) => f.key.startsWith('clothes'))).toBe(false);
    expect(jacket.vent).toBe('none');
  });
  it.each([30, 36, 37, 42, 50])('fits independent skin tapes at chest %i', (chest) => {
    const { form, tapes } = customFigure({ chest });
    const chart = proportionsForChest(chest);
    const target = [
      chest,
      chart.waist,
      chart.seat,
      chart.neck,
      (20.9 * chart.seat) / 38,
      chart.tightKnee,
      chart.tightCalf,
      chart.naturalWaist,
      chart.acrossBack,
      chart.acrossChest,
    ];
    for (const [i, t] of tapes.entries()) {
      expect(Math.abs(t.length / CM_PER_IN - target[i]!)).toBeLessThan(0.04);
      // The back tape begins at the centre of the span between the two blades.
      for (const p of t.path.slice(t.label === 'half back' ? 1 : 0))
        expect(Math.abs(form.distance(p))).toBeLessThan(0.01);
    }
    expect(form.levels.waist.y).toBeCloseTo(chart.outsideLeg + 1);
    expect(form.levels.fork.y).toBeCloseTo(chart.insideLeg + 1);
    expect(form.levels.nape.y - form.levels.chest.y).toBeCloseTo(chart.scyeDepth);
  });
  it('keeps explicit measurements when chart and height change', () => {
    const m = figureValues({ chest: 39, height: 74, waist: 32, insideLeg: 33 });
    expect(m.waist).toBe(32);
    expect(m.insideLeg).toBe(33);
    expect(m.seat).toBe(41);
    expect(m.naturalWaist).toBeGreaterThan(proportionsForChest(39).naturalWaist);
  });
  it('centres the MTOC slider on the balanced lounge stance', () => {
    const standard = mtocStandard().form.levels;
    // Recorded at +2″ before recentering.
    expect(standard.nape.z).toBeCloseTo(3.223635, 5);
    for (const stance of [-4, -2, 0, 2]) {
      const { form, tapes } = customFigure({ chart: 'mtoc', stance });
      expect(form.levels.nape.z - standard.nape.z).toBeCloseTo(stance, 3);
      expect(tapes[7]!.length / CM_PER_IN).toBeCloseTo(16.5, 2);
    }
  });
  it('uses the balanced lounge waist by default and lets posture change the gap', () => {
    const standard = mtocStandard();
    const trial = customFigure({ chart: 'mtoc', hollow: 1.2, abdomen: -5 / 16 });
    expect(standard.values.hollow).toBeCloseTo(1.2, 4);
    expect(standard.values.abdomen).toBe(-5 / 16);
    for (const key of ['a', 'b', 'z'] as const)
      expect(standard.form.levels.waist[key]).toBeCloseTo(trial.form.levels.waist[key], 4);
    expect(customFigure({ chart: 'mtoc', stance: -1 }).values.hollow).toBeGreaterThan(1.2);
    expect(customFigure({ chart: 'mtoc', hollow: 2, abdomen: 0 }).values).toMatchObject({ hollow: 2, abdomen: 0 });
  });
  it('rounds the MTOC abdomen with the broadest part behind the waist midpoint', () => {
    const { form } = mtocStandard();
    const { a, b, y } = form.levels.waist;
    const mm = CM_PER_IN * 10;
    expect(2 * a * mm).toBeGreaterThan(282);
    expect(2 * a * mm).toBeLessThan(294);
    expect(2 * b * mm).toBeGreaterThan(212);
    expect(2 * b * mm).toBeLessThan(224);
    // At 75 mm from the midplane, the anterior section is narrower than
    // the posterior one. This also catches a reversed polar mapping.
    const z = form.centres(y)[0]!.z;
    for (const sign of [-1, 1]) {
      const x = sign * 110 / mm;
      expect(form.distance({ x, y, z: z + 75 / mm })).toBeGreaterThan(0);
      expect(form.distance({ x, y, z: z - 75 / mm })).toBeLessThan(0);
    }
  });
  it('places the buttock tape at the full seat and supports the lower front', () => {
    const { waist, seat } = mtocStandard().form.levels;
    const mm = CM_PER_IN * 10;
    expect(waist.y - seat.y).toBeCloseTo(7.5, 1);
    expect(2 * seat.a * mm).toBeCloseTo(346, -1);
    expect(2 * seat.b * mm).toBeCloseTo(252, -1);
    const setback = (waist.z + waist.b - seat.z - seat.b) * mm;
    // The balance adjustment retracts the waist front by 5/16″ (7.94 mm).
    expect(setback).toBeCloseTo(14, 0);
  });
  it.each([36, 40, 44])('keeps the fullest rear projection at the MTOC seat tape for chest %i', chest => {
    const { form, values } = customFigure({ chart: 'mtoc', chest });
    const { seat, fork } = form.levels;
    expect(seat.girth).toBeCloseTo(values.seat, 2);
    // Check the actual collision surface down to the fork, allowing for
    // the 0.01″ steps in rear() and the sampled seat outline.
    for (let y = seat.y - 0.125; y > fork.y; y -= 0.125) {
      expect(rear(form, y)).toBeGreaterThanOrEqual(seat.z - seat.b - 0.02);
    }
  });
  it('keeps live torso previews on the collision surface across chart sizes', () => {
    const base = formForHim();
    const points: number[] = [];
    for (const y of [33, 35, 36.5, 40, 44, 47, 49, 50.5]) {
      const centre = base.centres(y)[0]!.z;
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12;
        const point = (r: number) => ({ x: r * Math.sin(angle), y, z: centre + r * Math.cos(angle) });
        let lo = 0, hi = 12;
        for (let j = 0; j < 20; j++) {
          const mid = (lo + hi) / 2;
          if (base.distance(point(mid)) < 0) lo = mid;
          else hi = mid;
        }
        const p = point(lo);
        points.push(p.x, y, p.z);
      }
    }
    for (const input of [{ chest: 30, abdomen: -1 }, { chest: 36 }, { chest: 42, abdomen: 1, hollow: 2 }]) {
      const { form, previewPositions, values } = customFigure({ chart: 'mtoc', ...input });
      expect(form.levels.waist.girth).toBeCloseTo(values.waist, 2);
      expect(form.levels.seat.girth).toBeCloseTo(values.seat, 2);
      const preview = previewPositions(Float32Array.from(points));
      for (let i = 0; i < preview.length; i += 3) {
        const d = form.distance({ x: preview[i]!, y: preview[i + 1]!, z: preview[i + 2]! });
        expect(Math.abs(d)).toBeLessThan(0.005);
      }
    }
  });
  it('eases the lumbar curve at fixed waist girth and back length', () => {
    const { form, tapes } = mtocStandard();
    const mm = CM_PER_IN * 10;
    const centreBack = (height: number) => {
      const y = form.levels.waist.y + height / mm;
      const centre = form.centres(y)[0]!.z;
      let lo = 0, hi = 12;
      for (let i = 0; i < 20; i++) {
        const r = (lo + hi) / 2;
        if (form.distance({ x: 0, y, z: centre - r }) < 0) lo = r;
        else hi = r;
      }
      return mm * (centre - lo);
    };
    const rear = centreBack(0);

    const rise = rear - centreBack(100);
    expect(rise).toBeGreaterThan(13);
    expect(rise).toBeLessThan(22);
    expect(form.levels.waist.girth).toBeCloseTo(32, 2);
    expect(tapes[7]!.length / CM_PER_IN).toBeCloseTo(16.5, 2);
  });
  it('bends the upper trunk about a fixed waist and preserves the back tape', () => {
    const neutral = customFigure({});
    const ref = neutral.form.levels;
    for (const stance of [-2, -1, 1, 2]) {
      const { form, values, tapes } = customFigure({ stance });
      const levels = form.levels;
      for (const key of ['seat', 'waist'] as const) {
        expect(levels[key].z).toBeCloseTo(ref[key].z, 3);
        expect(levels[key].girth).toBeCloseTo(ref[key].girth, 3);
      }
      const fraction = (levels.chest.z - ref.chest.z) / stance;
      expect(fraction).toBeGreaterThan(0);
      expect(fraction).toBeLessThan(0.5);
      expect(levels.nape.z - ref.nape.z).toBeCloseTo(stance, 3);
      expect((neutral.values.hollow - values.hollow) / stance).toBeGreaterThan(0);
      expect(tapes[7]!.length / CM_PER_IN).toBeCloseTo(values.naturalWaist, 2);
    }
  });
  it('keeps the opposite side fixed when adjusting the waist or seat', () => {
    const ref = customFigure({}).form.levels;
    for (const sign of [-1, 1]) {
      const gap = customFigure({ hollow: 2 + 2 * sign }).form.levels.waist;
      const belly = customFigure({ abdomen: sign }).form.levels.waist;
      const seat = customFigure({ seatShape: sign }).form.levels.seat;
      expect(gap.z + gap.b).toBeCloseTo(ref.waist.z + ref.waist.b, 2);
      expect(belly.z - belly.b).toBeCloseTo(ref.waist.z - ref.waist.b, 2);
      expect(belly.z + belly.b).toBeCloseTo(ref.waist.z + ref.waist.b + sign, 2);
      expect(seat.z - seat.b).toBeCloseTo(ref.seat.z - ref.seat.b - sign, 2);
      expect(seat.z + seat.b).toBeCloseTo(ref.seat.z + ref.seat.b, 2);
    }
  });
  it('isolates rounding, neck projection and knee direction', () => {
    const ref = customFigure({}).form;
    const blade = (f: Form) => f.centres((f.levels.nape.y + f.levels.chest.y) / 2)[0]!.z;
    const neck = (f: Form) => f.centres(f.levels.nape.y + 1.5)[0]!.z;
    for (const sign of [-1, 1]) {
      const back = customFigure({ round: sign }).form;
      const head = customFigure({ forward: sign }).form;
      const legs = customFigure({ bow: sign }).form;
      expect(back.levels.waist.z).toBeCloseTo(ref.levels.waist.z, 3);
      expect(blade(back)).toBeCloseTo(blade(ref) - sign, 3);
      expect(neck(back)).toBeCloseTo(neck(ref), 3);
      expect(neck(head)).toBeCloseTo(neck(ref) + sign, 3);
      expect(blade(head)).toBeCloseTo(blade(ref), 3);
      for (const side of [0, 1]) {
        const knee = 50 / CM_PER_IN;
        expect(legs.centres(knee)[side]!.x).toBeCloseTo(ref.centres(knee)[side]!.x + (side ? sign : -sign), 3);
        expect(legs.centres(8)[side]!.x).toBeCloseTo(ref.centres(8)[side]!.x, 3);
      }
    }
  });
  it('moves both shoulder tips by the requested amounts without displacing the half-width tapes', () => {
    function shoulder(f: Form, x: number) {
      const nape = f.levels.nape.y;
      let max = -4.5;
      for (let z = -4; z < 6; z += 0.1) {
        for (let dy = 1; dy > max; dy -= 0.02) {
          if (f.distance({ x, y: nape + dy, z }) < 0) {
            max = dy;
            break;
          }
        }
      }
      return max;
    }
    const ref = customFigure({}).form;
    for (const sign of [-1, 1]) {
      for (const { form, tapes, values } of [customFigure({ slope: sign * 1.5 }), customFigure({ low: sign * 1.5 })]) {
        for (const side of [-1, 1]) {
          const delta = shoulder(form, 7 * side) - shoulder(ref, 7 * side);
          expect(Math.abs(delta - values.slope - (side * values.low) / 2)).toBeLessThan(0.08);
        }
        for (const t of tapes.slice(-2))
          for (const p of t.path.slice(1)) expect(Math.abs(form.distance(p))).toBeLessThan(0.01);
      }
    }
  });
  it('moves each shoulder across and forward independently above the fixed blade tape', () => {
    const neutral = mtocStandard();
    const tip = (form: Form, side: number) => {
      const y = form.levels.nape.y - 2.5;
      let x = 0;
      for (let z = -3; z <= 4; z += 0.025) {
        while (form.distance({ x: side * x, y, z }) <= 0) x += 0.01;
      }
      const depths: number[] = [];
      for (let z = -3; z <= 4; z += 0.01) {
        if (form.distance({ x: side * (x - 0.1), y, z }) <= 0) depths.push(z);
      }
      return { x, z: (depths[0]! + depths.at(-1)!) / 2 };
    };
    for (const [shoulderWidth, shoulderPitch] of [[-0.5, 0], [0, 0.5], [0.5, -0.5]] as const) {
      const test = customFigure({ chart: 'mtoc', shoulderWidth, shoulderPitch });
      for (const side of [-1, 1]) {
        const original = tip(neutral.form, side);
        const moved = tip(test.form, side);
        expect(Math.abs(moved.x - original.x - shoulderWidth)).toBeLessThan(0.03);
        expect(Math.abs(moved.z - original.z - shoulderPitch)).toBeLessThan(0.03);
      }
      for (const tape of test.tapes.slice(-2)) {
        for (const p of tape.path.slice(1)) expect(Math.abs(test.form.distance(p))).toBeLessThan(0.01);
      }
    }
  });
  it('fills the rear arm cut between tapes and previews the same surface on both sides', () => {
    const input = { chart: 'mtoc', chestDepth: -0.875, round: 0.25, stance: 0.875 } as const;
    const original = customFigure(input);
    const fuller = customFigure({ ...input, rearWidth: 0.5 });
    for (const [i, tape] of fuller.tapes.entries())
      expect(tape.length, tape.label).toBeCloseTo(original.tapes[i]!.length, 4);

    const source = formForHim();
    const y = source.levels.nape.y * 0.27 + source.levels.chest.y * 0.73;
    const z = source.centres(y)[0]!.z - 2.4;
    for (const sign of [-1, 1]) {
      let x = 8;
      while (x > 0 && source.distance({ x: sign * x, y, z }) > 0) x -= 0.001;
      expect(x).toBeGreaterThan(4);
      const point = Float32Array.of(sign * x, y, z);
      const before = original.previewPositions(point);
      const after = fuller.previewPositions(point);
      expect(sign * (after[0]! - before[0]!)).toBeGreaterThan(0.35);
      expect(Math.abs(fuller.form.distance({ x: after[0]!, y: after[1]!, z: after[2]! }))).toBeLessThan(0.01);
      expect(fuller.form.distance({ x: before[0]!, y: before[1]!, z: before[2]! })).toBeLessThan(-0.05);
    }
  });
  it('extends existing rear fill only in the lower taper and keeps the contact surface aligned', () => {
    const input = { chart: 'mtoc', chestDepth: -0.875, rearWidth: 0.5 } as const;
    const original = customFigure(input);
    const extended = customFigure({ ...input, rearExtension: 1 });
    for (const [i, tape] of extended.tapes.entries())
      expect(tape.length, tape.label).toBeCloseTo(original.tapes[i]!.length, 4);
    const source = formForHim();
    for (const sign of [-1, 1]) {
      for (const down of [0.7, 0.85, 1]) {
        const y = source.levels.nape.y * (1 - down) + source.levels.chest.y * down;
        const z = source.centres(y)[0]!.z - 2.4;
        let x = 8;
        while (x > 0 && source.distance({ x: sign * x, y, z }) > 0) x -= 0.001;
        expect(x).toBeGreaterThan(4);
        const point = Float32Array.of(sign * x, y, z);
        const before = original.previewPositions(point);
        const after = extended.previewPositions(point);
        if (down === 0.85) expect(sign * (after[0]! - before[0]!)).toBeGreaterThan(0.1);
        else expect(after[0]).toBeCloseTo(before[0]!, 4);
        expect(Math.abs(extended.form.distance({ x: after[0]!, y: after[1]!, z: after[2]! }))).toBeLessThan(0.01);
      }
    }
  });
  it('changes back hollow and leg posture at fixed girths', () => {
    const a = customFigure({ hollow: 1, bow: -0.5 }),
      b = customFigure({
        hollow: 2.75,
        bow: 0.5,
        abdomen: 1,
        seatShape: 0.75,
        low: 0.5,
        slope: -0.2,
        round: 0.3,
        stance: 0.4,
        forward: 0.5,
      });
    for (const model of [a, b]) {
      const { form, values } = model;
      let z = Infinity;
      for (let y = form.levels.chest.y; y <= form.levels.nape.y; y += 0.1) z = Math.min(z, rear(form, y));
      expect(Math.abs(rear(form, form.levels.waist.y) - z - values.hollow)).toBeLessThan(0.06);
      expect(form.levels.waist.girth).toBeCloseTo(32.5, 1);
      expect(form.levels.seat.girth).toBeCloseTo(38, 1);
    }
    expect(b.form.centres(50 / CM_PER_IN)[1]!.x - a.form.centres(50 / CM_PER_IN)[1]!.x).toBeCloseTo(1, 1);
    expect(b.form.levels.nape.z).toBeGreaterThan(a.form.levels.nape.z);
  });
  it('rebuilds identical contacts in a worker and samples the new surface', () => {
    const input = { chest: 40, waist: 39, seat: 43, calf: 15, neck: 17, acrossBack: 8.75 };
    const form = customFigure(input).form;
    const worker = customFigure(structuredClone(input)).form;
    const points = sampleForm(form).positions;
    for (let i = 0; i < points.length; i += 177) {
      const p = { x: points[i]!, y: points[i + 1]!, z: points[i + 2]! };
      expect(form.distance(p)).toBe(worker.distance(p));
      if (p.y > 10) expect(Math.abs(form.distance(p))).toBeLessThan(0.3);
    }
    const padded = dressFigure(form, { pads: 0.25 });
    expect(padded.levels).toBe(form.levels);
    expect(form.levels.waist.girth).not.toBe(formForHim().levels.waist.girth);
  });
  it('rejects impossible input before changing the active figure', () => {
    expect(() => customFigure({ chest: NaN })).toThrow(/Chest/);
    expect(() => customFigure({ outsideLeg: 40, insideLeg: 38 })).toThrow(/Outside leg/);
    expect(() => customFigure({ scyeDepth: 14, naturalWaist: 14 })).toThrow(/underarm/);
  });
});

it('shares Diagram 17’s waist increase between the abdomen and sides on the 42″ frame', () => {
  const { form, landmarks } = drapeGarment('cpg-corpulent-sb-jacket');
  const { waist, chest, seat, nape } = form.levels;
  const normal = customFigure({ chart: 'corpulentJacket', waist: 39, abdomen: 0 }).form.levels.waist;
  expect(2 * (waist.a - normal.a)).toBeCloseTo(1.27, 1);
  expect(waist.z - waist.b).toBeCloseTo(normal.z - normal.b, 2);
  expect(waist.z + waist.b - (chest.z + chest.b)).toBeCloseTo(1.52, 1);
  expect(nape.y - chest.y).toBeCloseTo(10);
  expect(waist.y - seat.y).toBeCloseTo(9);
  for (const [label, inches] of Object.entries({
    chest: 42, waist: 44, seat: 44, neck: 16.5, 'natural waist': 17.5, 'half back': 8.75, 'half chest': 9.125,
  })) expect(landmarks!.tapes.find(t => t.label === label)!.length / CM_PER_IN, label).toBeCloseTo(inches, 1);
});
