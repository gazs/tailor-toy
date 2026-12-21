import { expect, it } from 'vitest';
import { getDraftModule } from '../../src/draft/modules';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { draftJacket, underArmDart } from '../../src/draft/mtoc/loungeJacket';
import { jacketEase } from '../../src/draft/mtoc/loungeJacketPieces';
import {
  draftBlazer,
  BLAZER_EXAMPLE_MEASURES,
  underArmDart as patchDart,
} from '../../src/draft/mtoc/singleBreastedBlazer';
import { drapeGarment } from '../../src/drape/garments';
import { hisJacketMeasures } from '../../src/drape/body';
import {
  draftHacking,
  HACKING_EXAMPLE_MEASURES,
  frontDart,
  underArmDart as hackingDart,
} from '../../src/draft/mtoc/hackingJacket';

it.each([32, 31, 28])('transfers only the excess over ¾in to B–33 at waist %i (MTOC p. 97)', (waist) => {
  const m = { ...JACKET_EXAMPLE_MEASURES, waist };
  const { points: p } = draftJacket(m);
  const surplus = p['30'].x - p['32'].x;
  expect(p.E.x - p['32'].x).toBeCloseTo((2 * surplus) / 3, 9);
  const width = underArmDart(p).width;
  expect(width).toBeCloseTo(Math.min(surplus / 3, 0.75), 9);
  expect(p['33'].x - p.B.x + width).toBeCloseTo(surplus, 9);
  expect(jacketEase(m).waistEase).toBeCloseTo(jacketEase().waistEase, 9);
});

it('retains the blazer’s fixed half inch and leaves the balance as ease', () => {
  const { points: p } = draftBlazer({ ...BLAZER_EXAMPLE_MEASURES, waist: 30 });
  expect(patchDart(p).width).toBe(0.5);
  expect(p['33'].x - p.B.x).toBeCloseTo(p.E.x - p['32'].x, 9);
});

it('sews the hacking jacket’s two dart axes at their marked ends', () => {
  const m = { ...hisJacketMeasures(), fullLength: HACKING_EXAMPLE_MEASURES.fullLength };
  const { points } = draftHacking(m);
  const plan = drapeGarment('mtoc-hacking-jacket').plan;
  const panel = plan.panels.find((p) => p.label === 'forepart')!;
  const stitches = plan.seams
    .filter((s) => s.join === 'dart' && s.a === 'forepart')
    .flatMap((s) => s.pairs.flatMap(([a, b]) => [panel.points[a]!, panel.points[b]!]));
  for (const dart of [hackingDart(points), frontDart(points)]) {
    for (const end of [dart.tipUp, dart.tipDown]) {
      expect(Math.min(...stitches.map((p) => Math.hypot(p.x - end.x, p.y + end.y)))).toBeLessThan(0.26);
    }
  }
});

it.each([
  ['lab-lounge-jacket', 'notchBackFromPoint'],
  ['mtoc-west-end-sb-lounge', 'frontScyeBow', 'scyeLeaving20', 'scyeOffPlumbAtSE'],
  ['mtoc-single-breasted-blazer', 'patchCornerRound', 'patchBackKick'],
  ['mtoc2-no1-dress-jacket', 'breastPocketWidth'],
])('%s draws a different line when the control moves', (key, ...keys) => {
  const mod = getDraftModule(key!);
  for (const k of keys) {
    const f = mod.figures!.find((f) => f.key === k)!;
    const draw = (value: number) => {
      const { pieces, annotations } = mod.draft(mod.exampleMeasures, { [k]: value });
      return [pieces.map((p) => p.path), annotations.filter((a) => a.kind === 'guide')];
    };
    expect(draw(f.min), k).not.toEqual(draw(f.max));
  }
});

it('fits the hacking collar to both notches', () => {
  const m = { ...hisJacketMeasures(), fullLength: HACKING_EXAMPLE_MEASURES.fullLength };
  const { NP } = draftHacking(m).points;
  const { plan } = drapeGarment('mtoc-hacking-jacket');
  expect(plan.collarOverShoulders).toBe(true);
  expect(plan.mirrorGrid).toBe(true);
  for (const sign of [1, -1]) {
    const label = sign === 1 ? 'forepart' : 'forepart mirrored';
    const front = plan.panels.find(p => p.label === label)!;
    const seam = plan.seams.find(s => s.join === 'collar' && s.b === label)!;
    expect(seam.lengthA).toBeCloseTo(seam.lengthB, 3);
    const notch = front.points[seam.pairs.at(-1)![1]]!;
    expect(notch.x).toBeCloseTo(sign * NP.x, 4);
    expect(notch.y).toBeCloseTo(-NP.y, 4);
  }
});
