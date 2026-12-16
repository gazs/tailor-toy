/**
 * The SRJM jacket's own checks — what the generic suites cannot know.
 *
 * 1. The frame, on the handout's own worked figure, and the plate's frame agreeing with it.
 * 2. The handout's own two checks, run as written: the waist to 17⅞ and the hip to 20½.
 * 3. The six figures the open list argues from — how the drafted cut edges of neighbouring
 *    pieces stand against each other — pinned so the reading cannot drift silently.
 * 4. The seam pairs: the back shoulder ⅝in longer than the front by instruction, the two
 *    long seams within a tenth.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { SRJM_JACKET_EXAMPLE_MEASURES, SRJM_SEAM_ALLOWANCE } from '../../src/draft/srjm/srjmMeasures';
import { draftSrjmJacket } from '../../src/draft/srjm/jacket';
import {
  draftSrjmJacketPieces,
  srjmJacketChecks,
  srjmSeamOverlaps,
  srjmSeamPairs,
} from '../../src/draft/srjm/jacketPieces';
import { srjmJacketBreaks } from '../../src/draft/srjm/jacketJoins';

const P = draftSrjmJacket().points;
const A = SRJM_SEAM_ALLOWANCE;

describe('the frame, on the handout\'s worked figure', () => {
  it('places the six horizontals where the text says', () => {
    expect(P['1'].y).toBeCloseTo(-9.875, 10); // scye depth + ⅜
    expect(P['2'].y).toBeCloseTo(-4.9375, 10);
    expect(P['3'].y).toBeCloseTo(-2.375, 10);
    expect(P['4'].y).toBeCloseTo(-17.5, 10);
    expect(P['5'].y).toBeCloseTo(-25.5, 10);
    expect(P['6'].y).toBeCloseTo(-29, 10); // the measure, not the step's 30
  });

  it('works the chest/6 − 1 example as the text does: 12 → 29 is 5½', () => {
    expect(P['29'].x - P['12'].x).toBeCloseTo(5.5, 10);
    expect(P['12'].x).toBeCloseTo(8.875, 10);
    expect(P['25'].x).toBeCloseTo(22.5, 10);
  });

  it('agrees with the photograph\'s frame, proven off its own construction lines, within 0.15in', () => {
    const frame = JSON.parse(readFileSync('docs/sources/srjm/jacket/draft-frame.json', 'utf8'));
    expect(frame.residual_worst_in).toBeLessThan(0.16);
    expect(frame.px_per_in.horizontal / frame.px_per_in.vertical).toBeCloseTo(1, 1);
  });
});

describe('the shoulder', () => {
  it('lays the back off ⅝in longer than the measure and the front at the measure plus its drop', () => {
    const pairs = srjmSeamPairs();
    const shoulder = pairs[0]!;
    expect(shoulder.a).toBeCloseTo(SRJM_JACKET_EXAMPLE_MEASURES.shoulder + 0.625, 10);
    // 32 → 33 is 6in on the guide; 34 is ⅜ below 33 and the edge has a slight curve.
    expect(shoulder.b).toBeGreaterThan(6);
    expect(shoulder.b).toBeLessThan(6.2);
  });

  it('sews the two long seams to within a tenth of an inch', () => {
    const [, side, panel] = srjmSeamPairs();
    expect(Math.abs(side!.a - side!.b)).toBeLessThan(0.1);
    expect(Math.abs(panel!.a - panel!.b)).toBeLessThan(0.1);
  });
});

describe('the handout\'s own checks, run as written', () => {
  const c = srjmJacketChecks();

  it('sets the waist tape at half waist plus one seam — 17⅞ — and comes out an inch over', () => {
    expect(c.waistIntended).toBeCloseTo(17.875, 10);
    expect(c.waistChecked).toBeCloseTo(18.875, 2);
  });

  it('sets the hip tape at half of 41 and comes out a quarter inch over', () => {
    expect(c.hipIntended).toBeCloseTo(20.5, 10);
    expect(c.hipChecked - c.hipIntended).toBeGreaterThan(0.2);
    expect(c.hipChecked - c.hipIntended).toBeLessThan(0.3);
  });

  it('finishes the half chest at 21in net — the stated 3in of half ease less four ⅜ seams', () => {
    expect(c.chestHalfNet).toBeCloseTo(22.5 - 4 * A, 10);
  });
});

describe('how the pieces stand against each other on the paper', () => {
  const by = Object.fromEntries(srjmSeamOverlaps().map((o) => [o.label, o.by]));

  it('overlaps the side panel seam by ONE seam at the chest, gaps it ⅞ above the waist, ½ at the pocket, ⅜ at the hem', () => {
    expect(by['side panel at the chest: sidebody 37 over forepart 43']).toBeCloseTo(A, 10);
    expect(by['side panel 1in above the waist: sidebody 40 over forepart 41']).toBeCloseTo(-0.875, 10);
    expect(by['side panel at the pocket line: sidebody 48 over forepart 49']).toBeCloseTo(0.5, 10);
    expect(by['side panel at the hem: sidebody 39 over forepart 42']).toBeCloseTo(A, 2);
  });

  it('gaps the side seam 1⅜ at the waist and overlaps it ½ at the hem', () => {
    expect(by['side seam at the waist: back 23 over sidebody 20']).toBeCloseTo(-1.375, 10);
    expect(by['side seam at the hem: back 24 over sidebody 19']).toBeCloseTo(0.5, 10);
  });
});

describe('the joins', () => {
  it('crosses the centre back square at the neck, carries the armhole across the side panel seam, and reports the corners at the shoulder and the side seam', () => {
    const b = srjmJacketBreaks();
    expect(Math.abs(b.centreBackSeam)).toBeLessThan(0.01);
    expect(Math.abs(b.sidePanelSeam)).toBeLessThan(0.01);
    // Findings, not targets: the ink draws the back arriving at 18 11° off plumb and the
    // underarm leaving the step 60° below level; and the front scye running straight
    // off 34 for 36 where the back's sweeps off 16 for 13. Nothing pays for either.
    expect(b.sideSeam).toBeGreaterThan(5);
    expect(b.sideSeam).toBeLessThan(10);
    expect(b.shoulderSeam).toBeGreaterThan(3);
    expect(b.shoulderSeam).toBeLessThan(8);
  });

  it('builds three pieces', () => {
    expect(draftSrjmJacketPieces().pieces.map((p) => p.label)).toEqual(['back', 'sidebody', 'forepart']);
  });
});
