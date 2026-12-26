/**
 * MTOC Diagram 27, the morning coat — the checks that are this draft's own.
 *
 * The generic suites (`registry`, `outlines`, `allowances`, `figures`, `lapel`) already
 * cover it as a registered draft. What is here is what only a body-coat has: two waist
 * lines, four pieces, an armhole made of three edges with a drafted gap at each of two
 * seams, and a waist seam that runs across the garment instead of down it.
 *
 * Every expectation is stated as a **number the book prints or the arithmetic gives**,
 * never as "the widest" or "the lowest" — CLAUDE.md's rule, and `docs/mistakes.md` §12c
 * and §12d are what it is for.
 */

import { describe, expect, it } from 'vitest';
import { deriveJacket, type JacketMeasures } from '../../src/draft/jacketMeasures';
import {
  MORNING_LAPEL_FIGURES,
  R_DART_WIDTH,
  STEP,
  WAIST_TAKE_SHARE,
  draftMorningCoat,
} from '../../src/draft/mtoc/morningCoat';
import { figureIn } from '../../src/draft/figures';
import {
  MORNING_COAT_EXAMPLE_MEASURES,
  MORNING_COAT_MODULE,
} from '../../src/draft/mtoc/morningCoatModule';
import {
  draftMorningCoatPieces,
  morningEase,
  waistSeamLengths,
} from '../../src/draft/mtoc/morningCoatPieces';
import { morningCoatBreaks, morningCoatJoinsOf } from '../../src/draft/mtoc/morningCoatJoins';
import { SIZE_CHARTS, suggestFromChart } from '../../src/draft/sizeCharts';
import { sample } from '../../src/draft/plateTrace';
import { startTangent, endTangent } from '../../src/geom/path';
import { cross, sub, dot, normalize } from '../../src/geom/vec';
import { lapelMeasures } from '../../src/draft/lapel';

const m = MORNING_COAT_EXAMPLE_MEASURES;
const p = draftMorningCoat(m).points;

describe('the measures line, p. 133', () => {
  it('is the lounge’s eight, with the body-coat’s own length', () => {
    // p. 95 and p. 133 print the same eight names in the same order. Only three figures
    // differ, and the one that matters is the length.
    expect(m.fullLength).toBe(40);
    expect(m.toElbow).toBe(20.5);
    expect(m.toCuff).toBe(31.5);
    expect({ chest: m.chest, waist: m.waist, seat: m.seat, naturalWaist: m.naturalWaist, xBack: m.xBack }).toEqual({
      chest: 36,
      waist: 32,
      seat: 38.5,
      naturalWaist: 16.5,
      xBack: 7.75,
    });
  });

  it('runs both scales, which are equal at 36in and at no other size', () => {
    const at36 = deriveJacket(m);
    expect(at36.chestScale).toBe(18);
    expect(at36.workingScale).toBe(18);
    const at44 = deriveJacket({ ...m, chest: 44 });
    expect(at44.chestScale).toBe(22);
    expect(at44.workingScale).toBeCloseTo(20.6667, 4);
  });

  it('drafts the two scales apart at 44in, so a draft using one for both fails here', () => {
    // 1 takes the WORKING scale, B the CHEST scale. At 36 they agree; at 44 they must not.
    const big = draftMorningCoat({ ...m, chest: 44 });
    // 1 from 0 is 1/2 working scale plus 1/4 = 10.583
    expect(-big.points['1'].y).toBeCloseTo(20.6667 / 2 + 0.25, 4);
    // B from 1 is 1/3 chest scale = 7.333
    expect(big.points['B'].x).toBeCloseTo(22 / 3, 4);
  });
});

describe('the two waist lines', () => {
  it('puts the natural waist at the measure plus ¼in and the fashion waist ¾in under it', () => {
    expect(-p['2'].y).toBeCloseTo(16.75, 6);
    expect(-p['3'].y).toBeCloseTo(17.5, 6);
  });

  it('measures the waist tape on the NATURAL line, from 5 to 28', () => {
    expect(p['5'].y).toBe(p['2'].y);
    expect(p['28'].y).toBe(p['2'].y);
    expect(p['28'].x - p['5'].x).toBeCloseTo(m.waist / 2 + 2.5, 6);
  });

  it('measures 32, the sidebody’s bottom and 37 from the FASHION line', () => {
    expect(-p['32'].y).toBeCloseTo(17.5 + 0.25, 6);
    expect(-p['SG'].y).toBeCloseTo(17.5 - 0.5, 6);
    expect(-p['37'].y).toBeCloseTo(17.5 + 0.625, 6);
  });
});

describe('the book’s own book-keeping', () => {
  it('cancels its own quarter inch at 23: “0–1 less ¼″” is ½ working scale bare', () => {
    // 1 is 1/2 working scale PLUS 1/4; 23 is 0-1 LESS 1/4 above 22. So the front neck
    // point stands exactly 1/2 working scale over the chest line — which is what Diagram
    // 15 squares up for its own, on a chest line a quarter inch higher.
    expect(p['23'].y - p['22'].y).toBeCloseTo(deriveJacket(m).workingScale / 2, 6);
  });

  it('puts 17 directly above 18, since both are ¾in out from a shared vertical', () => {
    expect(p['17'].x).toBeCloseTo(p['18'].x, 10);
    expect(p['29'].x).toBeCloseTo(p['18'].x, 10);
  });

  it('steps 24 along the 23–13 line by the back shoulder’s own length less ¼in', () => {
    const back = Math.hypot(p['15'].x - p['8'].x, p['15'].y - p['8'].y);
    const front = Math.hypot(p['24'].x - p['23'].x, p['24'].y - p['23'].y);
    expect(front).toBeCloseTo(back - 0.25, 6);
    // ...and 24 is ON the guide, not on the seam: 25 is half an inch straight below it.
    const cross =
      (p['13'].x - p['23'].x) * (p['24'].y - p['23'].y) - (p['13'].y - p['23'].y) * (p['24'].x - p['23'].x);
    expect(Math.abs(cross)).toBeLessThan(1e-9);
    expect(p['25'].x).toBeCloseTo(p['24'].x, 10);
    expect(p['24'].y - p['25'].y).toBeCloseTo(0.5, 6);
  });

  it('places D 5in from H, a few degrees off square to H→23', () => {
    // The 5in is the book's and is exact. The square is the book's too, but taken
    // literally it puts D 0.37in below the drawn dot — the tailor's "half an inch too
    // low" — so the arm is opened toward 23 by `dOffTheSquare`. See morningCoat.ts#D.
    expect(Math.hypot(p['D'].x - p['H'].x, p['D'].y - p['H'].y)).toBeCloseTo(5, 6);
    const a = { x: p['23'].x - p['H'].x, y: p['23'].y - p['H'].y };
    const b = { x: p['D'].x - p['H'].x, y: p['D'].y - p['H'].y };
    const off = Math.abs(90 - (Math.acos((a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * 5)) * 180) / Math.PI);
    expect(off).toBeCloseTo(figureIn(MORNING_LAPEL_FIGURES, 'dOffTheSquare', undefined), 6);
    expect(off).toBeLessThan(10);
  });

  it('drafts the skirt ½in low at BOTH ends of its waist edge', () => {
    // "This allows for the two seams taken when the skirt section is sewn at the waist."
    expect(p['6'].y - p['36'].y).toBeCloseTo(0.5, 6);
    expect(p['37'].y - p['38'].y).toBeCloseTo(0.5, 6);
  });

  it('puts 33 squared down from 32 by a flat 8in, and 34 and 35 back from it', () => {
    expect(p['33'].x).toBeCloseTo(p['32'].x, 10);
    expect(p['32'].y - p['33'].y).toBeCloseTo(8, 6);
    expect(p['33'].x - p['34'].x).toBeCloseTo(1, 6);
    expect(p['34'].x - p['35'].x).toBeCloseTo(0.5, 6);
  });

  it('swings 40 five inches off 39 at the plate’s own 45°', () => {
    expect(Math.hypot(p['40'].x - p['39'].x, p['40'].y - p['39'].y)).toBeCloseTo(5, 6);
    const deg = (Math.atan2(p['40'].y - p['39'].y, p['39'].x - p['40'].x) * 180) / Math.PI;
    expect(deg).toBeCloseTo(45, 6);
  });
});

describe('the armhole, which three pieces share', () => {
  it('leaves ⅝in of it at the blade seam, N to NX', () => {
    expect(p['NX'].x - p['N'].x).toBeCloseTo(0.625, 6);
    expect(p['NX'].y).toBeCloseTo(p['N'].y, 10);
  });

  it('leaves ½in of it at the sidebody seam — two ¼in steps facing each other', () => {
    expect(p['17'].x - p['SB'].x).toBeCloseTo(STEP, 6);
    expect(p['SF'].x - p['17'].x).toBeCloseTo(STEP, 6);
    // The engraving's own jog measures 0.48in end to end, which is what settled the
    // reading that BOTH pieces make a step at 17 rather than one of them.
    expect(p['SF'].x - p['SB'].x).toBeCloseTo(0.5, 6);
  });

  it('bottoms out at 19, on the chest line, and comes back up to both its ends', () => {
    expect(p['19'].y).toBeCloseTo(p['1'].y, 10);
    expect(p['26'].y).toBeGreaterThan(p['19'].y);
    expect(p['SF'].y).toBeGreaterThan(p['19'].y);
  });

  it('limits the break when aligned over two inches of shoulder seam', () => {
    const breaks = morningCoatBreaks(m);
    expect(Math.abs(breaks.shoulderSeam)).toBeLessThan(5);
    expect(Number.isFinite(breaks.bladeSeam)).toBe(true);
    expect(Number.isFinite(breaks.sidebodySeam)).toBe(true);
  });
});

describe('the waist suppression, and the sum that does not add up', () => {
  it('takes just under half the surplus at each of the two vertical seams', () => {
    const surplus = p['27'].x - p['28'].x;
    expect(surplus).toBeCloseTo(1.75, 6);
    expect(p['29'].x - p['30'].x).toBeCloseTo(WAIST_TAKE_SHARE * surplus, 6);
    expect(p['31'].x - p['5X'].x).toBeCloseTo(WAIST_TAKE_SHARE * surplus, 6);
    // p. 136's own ceiling on the back share: "this suppression should never exceed 1¼″".
    expect(p['31'].x - p['5X'].x).toBeLessThan(1.25);
  });

  it('then suppresses MORE than the surplus, because the dart at R is on top of it', () => {
    // The finding on the open list, pinned so a future edit cannot quietly "fix" it: the
    // engraving draws all three amounts, so this is the book's own draft.
    const e = morningEase(m);
    expect(e.surplus).toBeCloseTo(1.75, 6);
    expect(e.suppression).toBeCloseTo(2 * WAIST_TAKE_SHARE * 1.75 + R_DART_WIDTH, 6);
    expect(e.suppression).toBeGreaterThan(e.surplus);
    // ...so the finished half-waist falls short of what 28 marks, by that difference.
    expect(e.waistIntended - e.waistFinished / 2).toBeCloseTo(e.suppression - e.surplus, 6);
  });

  it('finishes at the chapter’s own chest ease — body plus 4½in, at every size', () => {
    // 21 is "1/2 chest measure plus 2 3/4", the same clause Diagram 15 uses, so the coat
    // finishes at body + 2 x (2 3/4 - 1/4 - 1/4) whatever the chest is.
    expect(morningEase(m).chestEase).toBeCloseTo(4.5, 6);
    expect(morningEase({ ...m, chest: 44 }).chestEase).toBeCloseTo(4.5, 6);
  });
});

describe('the waist seam, which no other draft here has', () => {
  it('gives the skirt a longer edge than the body’s, as p. 136 asks', () => {
    // "The contour of the waist seam of the skirt should be slightly longer than that of
    // the forepart and side-body combined—after the side-body seam and the darts have
    // been sewn."
    const { edges } = draftMorningCoatPieces(m);
    const seam = waistSeamLengths(edges);
    expect(seam.skirt).toBeGreaterThan(seam.bodySewn);
    // "Slightly": under an inch and a half of ease over about eighteen inches of seam.
    expect(seam.skirt - seam.bodySewn).toBeLessThan(1.5);
  });

  it('lands the sidebody’s and the forepart’s bottom corners at one height', () => {
    // They are sewn to each other and to the skirt, so a difference here would be a step
    // in the waist seam where three seams meet.
    expect(p['SG'].y).toBeCloseTo(p['FG'].y, 10);
  });
});

describe('the four pieces', () => {
  it('drafts back, sidebody, forepart and skirt', () => {
    const { pieces } = draftMorningCoatPieces(m);
    expect(pieces.map((piece) => piece.label)).toEqual(['back', 'sidebody', 'forepart', 'skirt']);
  });

  it('runs the back the whole length: its centre back reaches the bottom line', () => {
    expect(p['6'].y).toBeCloseTo(p['4'].y, 10);
    expect(p['6'].x).toBeCloseTo(p['5'].x, 10);
  });

  it('cuts a PEAKED lapel — the point stands above the notch', () => {
    const { lapel } = draftMorningCoatPieces(m);
    const l = lapelMeasures(lapel);
    expect(l.pointDown).toBeLessThan(l.notchDown);
    // p. 133: "pointed lapels". The book's own check is the width, and it is a
    // consequence of where the peak is put rather than an input to it.
    expect(l.width).toBeCloseTo(4.2, 1);
  });
});

describe('the module', () => {
  it('registers under its own key, with the plate on file', () => {
    expect(MORNING_COAT_MODULE.key).toBe('mtoc-morning-coat');
    expect(MORNING_COAT_MODULE.source.at).toContain('Diagram 27');
    expect(MORNING_COAT_MODULE.source.plate).toBe('docs/sources/mtoc/morning-coat/diagram-27.png');
  });

  it('validates a coat too short to have a seat line under its own hem', () => {
    const short: JacketMeasures = { ...m, fullLength: 20 };
    expect(MORNING_COAT_MODULE.validate?.(short) ?? []).not.toEqual([]);
    expect(MORNING_COAT_MODULE.validate?.(m) ?? []).toEqual([]);
  });
});

it('keeps the half-inch hollow in one continuous turn across the MTOC chart', () => {
  const chart = SIZE_CHARTS.find(c => c.key === 'mtoc')!;
  for (const chest of chart.rows.chest!) {
    const values = suggestFromChart(chart, 'chest', chest, 'in', Object.keys(m))!.values;
    const { points, edges } = draftMorningCoatPieces({ ...m, ...values, chest });
    // The viewer must align the same tangents that the draft trues at the stitch.
    const shoulder = morningCoatJoinsOf(points, edges).shoulderSeam!;
    expect(shoulder.breakDeg, String(chest)).toBeCloseTo(0, 7);
    // At the actual corner the two interior angles must sum to 180°.
    const corner = (shoulder: string, armhole: string) => {
      const a = edges[shoulder]!, b = edges[armhole]!;
      return dot(normalize(endTangent(a.start, a.segments)), normalize(startTangent(b.start, b.segments)));
    };
    expect(corner('back shoulder', 'back scye') + corner('forepart shoulder', 'front scye'), String(chest)).toBeCloseTo(0, 7);
    const scye = edges['front scye']!;
    const q = sample(scye.segments, scye.start);
    expect(Math.min(...q.map(v => Math.hypot(v.x - points.SH.x, v.y - points.SH.y)))).toBeLessThan(1e-8);
    const chord = sub(points['26'], points['25']);
    expect(Math.abs(cross(chord, sub(points.SH, points['25']))) / Math.hypot(chord.x, chord.y)).toBeCloseTo(0.5, 6);
    const turns = q.slice(2).map((end, i) => cross(sub(q[i + 1]!, q[i]!), sub(end, q[i + 1]!)));
    expect(Math.max(...turns), String(chest)).toBeLessThanOrEqual(1e-9);
  }
});
