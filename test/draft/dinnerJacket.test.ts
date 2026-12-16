/**
 * The S.B. Dinner Jacket — MTOC Diagram 21, pp. 113–115.
 *
 * Four things are worth pinning here and the generic suites pin none of them:
 *
 * - **the derivation.** p. 113 says the draft is the lounge with *"slight differences"*,
 *   so every point the page does not move must resolve exactly where the lounge's does —
 *   a wiring check on `variantDefs`, not a tolerance;
 * - **the misprint at 22**, which this draft corrects. The test holds the arithmetic that
 *   forces the correction rather than the corrected number alone, so it fails if anyone
 *   ever "restores" the printed quarter;
 * - **the front**, which is the whole of what makes this a dinner jacket: 23 half an inch
 *   wider, the gorge ending at L instead of being guided from H, the link button above
 *   the waist, and the peaked lapel;
 * - **the front dart's top**, which is the one place the lounge's own rule cannot be
 *   carried and where carrying it would put a dart's point below its widest part.
 */

import { describe, expect, it } from 'vitest';

import { draftJacket, type JacketPointId } from '../../src/draft/mtoc/loungeJacket';
import {
  DINNER_EXAMPLE_MEASURES,
  DINNER_POINTS,
  FORE_SCYE_BELOW_STEP,
  FRONT_DART_TOP_BELOW_CHEST,
  STATED_LAPEL_WIDTH,
  draftDinner,
  lapelWidths,
  type DinnerPointId,
} from '../../src/draft/mtoc/dinnerJacket';
import { dinnerEase, draftDinnerPieces, sideSeamCheck } from '../../src/draft/mtoc/dinnerJacketPieces';
import { gorge } from '../../src/draft/mtoc/dinnerJacketSeams';
import { flatten } from '../../src/geom/path';
import { jacketBreaksOf } from '../../src/draft/mtoc/loungeJacketJoins';
import { frontDart } from '../../src/draft/mtoc/loungeJacket';
import type { JacketPoints } from '../../src/draft/mtoc/loungeJacket';

const m = DINNER_EXAMPLE_MEASURES;
const lounge = draftJacket(m).points;
const dinner = draftDinner(m).points;

/** The ids whose records this draft replaces or mints. Everything else is the lounge's. */
const OWN: readonly string[] = ['22', '23', '26', 'SE', '34', '40', '41', 'LP', 'FR', 'RD', 'L', 'W', 'P'];

describe('"the basis of construction … is similar to that adopted for the lounge"', () => {
  it('resolves every unmoved point on the back exactly where the lounge does', () => {
    const backIds: DinnerPointId[] = [
      '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
      '11', '12', '13', '14', '15', '16', '17', '18', '19', 'A', 'B', 'C', 'D', 'BM',
    ];
    for (const id of backIds) {
      expect(OWN).not.toContain(id);
      const l = lounge[id as JacketPointId];
      expect(dinner[id].x, `${id}.x`).toBeCloseTo(l.x, 10);
      expect(dinner[id].y, `${id}.y`).toBeCloseTo(l.y, 10);
    }
  });

  it('drops the four ids this front has no use for, and mints three', () => {
    for (const gone of ['25', 'H', 'LN', 'FW']) {
      expect(Object.keys(dinner)).not.toContain(gone);
      expect(DINNER_POINTS.map((d) => d.id)).not.toContain(gone);
    }
    for (const minted of ['L', 'W', 'P']) expect(Object.keys(dinner)).toContain(minted);
  });
});

describe('the misprint at 22', () => {
  it('reads "¼ chest measure plus 2¾" as a half, and carries the printed quarter verbatim', () => {
    expect(DINNER_POINTS.find((d) => d.id === '22')?.book).toContain('¼ chest measure plus 2¾');
    expect(dinner['22'].x - dinner['1'].x).toBeCloseTo(m.chest / 2 + 2.75, 10);
  });

  it('is forced rather than preferred: a quarter puts the centre line BEHIND the front of scye', () => {
    // The argument the reading rests on, as arithmetic rather than as prose. 21 is the
    // front of scye and nothing about it is in doubt.
    const asPrinted = dinner['1'].x + m.chest / 4 + 2.75;
    expect(asPrinted).toBeLessThan(dinner['21'].x);
    // ...and the half puts it where a centre line goes: in front of the neck point's own
    // vertical at 23, with room for the lapel.
    expect(dinner['22'].x).toBeGreaterThan(dinner['23'].x);
  });
});

describe('the front, which is what makes it a dinner jacket', () => {
  it('widens the front neck by the half inch the book claims for itself', () => {
    expect(dinner['23'].x - dinner['21'].x).toBeCloseTo(m.chest / 3 / 6 + 1 + 1, 10);
    expect(dinner['23'].x - lounge['23'].x).toBeCloseTo(0.5, 10);
    // 24, 40 and L ride on 23, so the half inch carries the whole front forward.
    expect(dinner['24'].x - lounge['24'].x).toBeCloseTo(0.5, 10);
    expect(dinner['40'].x - dinner['23'].x).toBeCloseTo(0, 10);
  });

  it('drops 40 an inch and a quarter below the lounge\'s, and steps L forward from it', () => {
    // "40 from 24 is 1/6 working scale plus 1/2" against the lounge's "less 3/4".
    expect(dinner['24'].y - dinner['40'].y).toBeCloseTo(18 / 6 + 0.5, 10);
    expect(dinner['40'].y - lounge['40'].y).toBeCloseTo(-1.25, 10);
    // "L from 40 is 1/6 working scale plus 1", level.
    expect(dinner['L'].x - dinner['40'].x).toBeCloseTo(18 / 6 + 1, 10);
    expect(dinner['L'].y).toBeCloseTo(dinner['40'].y, 10);
  });

  it('lands L on the centre line at the book\'s own 36in chest, and off it at 44in', () => {
    // Not a construction — a coincidence of this size — but it is the second witness the
    // misprint reading rests on, so it is worth failing if it stops being true.
    expect(dinner['L'].x).toBeCloseTo(dinner['22'].x, 10);
    const big = draftDinner({ ...m, chest: 44 }).points;
    expect(Math.abs(big['L'].x - big['22'].x)).toBeGreaterThan(0.5);
  });

  it('puts the link button an inch out and three-quarters above the waist', () => {
    expect(dinner['41'].x - dinner['30'].x).toBeCloseTo(1, 10);
    expect(dinner['41'].y - dinner['2'].y).toBeCloseTo(0.75, 10);
    // ...which is above the waist, where the lounge's is three inches below the chest line.
    expect(dinner['41'].y).toBeGreaterThan(dinner['2'].y);
    expect(dinner['41'].y).toBeLessThan(lounge['41'].y);
  });

  it('peaks the lapel: LP stands nearly level with the neck point, not below the notch', () => {
    expect(dinner['24'].y - dinner['LP'].y).toBeLessThan(1);
    expect(dinner['LP'].y).toBeGreaterThan(dinner['L'].y);
    // The book's own check on the style, and it is a consequence: 4½in "at the position
    // of L". The reading that lands on it is the width taken level at the peak.
    const w = lapelWidths(dinner);
    expect(w.atThePeak).toBeGreaterThan(STATED_LAPEL_WIDTH - 0.25);
    expect(w.atThePeak).toBeLessThan(STATED_LAPEL_WIDTH + 0.25);
    // ...and the other two readings of the same sentence are both short of it.
    expect(w.atL).toBeLessThan(w.atThePeak);
    expect(w.squareToCrease).toBeLessThan(w.atL);
  });

  it('eases a quarter inch at the scye, not the lounge\'s three-eighths', () => {
    expect(FORE_SCYE_BELOW_STEP).toBeCloseTo(0.25, 10);
    expect(dinner['18'].y - dinner['SE'].y).toBeCloseTo(0.25, 10);
    expect(lounge['18'].y - lounge['SE'].y).toBeCloseTo(0.375, 10);
  });

  it('keeps 26 in front of 20, which is the free check a misread neck width breaks', () => {
    expect(dinner['26'].x).toBeGreaterThan(dinner['20'].x);
  });
});

describe('the gorge, which the tailor sets as a clearance rather than as a bow', () => {
  // *"from 40 diagonally where it would meet the curve, 1/8in closer"* — so the figure to
  // pin is how close the run passes to 40, not the hollow that achieves it. Diagram 21's
  // own shaping passes 2.23in; this is an eighth inside that.
  it('passes 2.11in from 40 at its nearest, an eighth closer than the drawing', () => {
    const p = draftDinner(DINNER_EXAMPLE_MEASURES).points;
    const pts = flatten({ start: p['24'], segments: gorge(p).segments });
    // Point-to-SEGMENT: a nearest-vertex probe reads long exactly where a curve is
    // flattest, which is here.
    let nearest = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((p['40'].x - a.x) * dx + (p['40'].y - a.y) * dy) / (dx * dx + dy * dy)));
      nearest = Math.min(nearest, Math.hypot(p['40'].x - (a.x + t * dx), p['40'].y - (a.y + t * dy)));
    }
    expect(nearest).toBeCloseTo(2.109, 2);
  });

  it('hollows 0.525in off its chord, fullest where the plate draws it fullest', () => {
    const report = gorge(draftDinner(DINNER_EXAMPLE_MEASURES).points).stretches[0]!.report!;
    expect(Math.abs(report.depth)).toBeCloseTo(0.525, 3);
    // 42% along, where Diagram 21 draws its deepest point at 43%.
    expect(report.depthAt).toBeGreaterThan(0.38);
    expect(report.depthAt).toBeLessThan(0.48);
  });
});

describe('the front dart, where the lounge\'s own rule cannot be carried', () => {
  it('tops the dart above its widest point, which the top-button rule would not', () => {
    const tipY = dinner['1'].y - FRONT_DART_TOP_BELOW_CHEST;
    const dart = frontDart(dinner as unknown as JacketPoints, tipY);
    expect(dart.tipUp.y).toBeGreaterThan(dart.belly.y);
    expect(dart.belly.y).toBeGreaterThan(dart.tipDown.y);
    // The lounge's rule — the top button's height — sits only half an inch above the
    // suppression on this front, which would make a dart half an inch long above its
    // widest point and three and a quarter below it. Not a dart. That is why this draft
    // does not use it, and the half inch is what the test holds.
    expect(dinner['41'].y - dart.belly.y).toBeLessThan(0.6);
    expect(dart.tipUp.y - dart.belly.y).toBeGreaterThan(4);
  });
});

describe('what the coat measures, and whether it can be sewn', () => {
  it('closes the waist on the lounge\'s own arithmetic — the same 2½in of applied ease', () => {
    const e = dinnerEase(m);
    expect(e.waistFinished).toBeCloseTo(35, 6);
    expect(e.waistEase).toBeCloseTo(3, 6);
    expect(e.chestFinished).toBeCloseTo(40.5, 6);
    expect(e.chestEase).toBeCloseTo(4.5, 6);
  });

  it('makes the two side seams the same length below the balance mark', () => {
    const { difference } = sideSeamCheck(m);
    expect(Math.abs(difference)).toBeLessThan(0.01);
  });

  it('crosses the armhole square at the shoulder seam, and the neck square at the centre back', () => {
    const { points, edges } = draftDinnerPieces(m);
    const breaks = jacketBreaksOf(points as unknown as JacketPoints, edges);
    expect(Math.abs(breaks.shoulderSeam)).toBeLessThan(0.5);
    expect(Math.abs(breaks.centreBackSeam)).toBeLessThan(0.5);
  });

  it('runs the front edge through the link button and out to the hem', () => {
    const { edges } = draftDinnerPieces(m);
    const front = edges['front edge']!;
    const through = front.segments.some(
      (s) => Math.hypot(s.to.x - dinner['41'].x, s.to.y - dinner['41'].y) < 1e-9,
    );
    expect(through).toBe(true);
    const last = front.segments[front.segments.length - 1]!;
    expect(Math.hypot(last.to.x - dinner['RD'].x, last.to.y - dinner['RD'].y)).toBeLessThan(1e-9);
  });
});
