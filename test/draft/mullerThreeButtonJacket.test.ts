/**
 * Müller's Single-Breasted Jacket with 3 Buttons — Front Variations, p. 103.
 *
 * Six things are worth pinning here and the generic suites pin none of them:
 *
 * - **the derivation.** The page draws on the finished block and changes nothing behind
 *   the front pitch line, so *every* block point must resolve exactly where the block's
 *   does — a wiring check on `variantDefs`, not a tolerance;
 * - **the three buttons**, which is what the page is: the closing one 2.5 above the
 *   waistline and the other two 11.5 either side of it;
 * - **where the break's foot is**, which is the one construction that differs from
 *   pp. 101–102's front. Twelve and a half centimetres above the closing button the drawn
 *   cut-away has left its guideline, so the foot hangs off the overlap the page limits at
 *   the upper buttonhole and not off the guideline;
 * - **the mirror**, which is the whole of the lapel: it is drawn on the front pattern and
 *   reflected over the break, so the two copies must stand the same distance off it;
 * - **the two tapes that place the collar tip**, 3.5 from the notch and 4 from the lapel
 *   point, which are the only pair of measurements on this page that fix a point between
 *   them, and **the collar's own arithmetic** plus the page's closing length check;
 * - **the traced front edge**, which has to pass through all four of its anchors exactly.
 */

import { describe, expect, it } from 'vitest';

import { startTangent } from '../../src/geom/path';

import { draftMullerJacket, type MullerJacketPointId } from '../../src/draft/muller/basicJacket';
import { MULLER_JACKET_POINTS } from '../../src/draft/muller/basicJacket';
import {
  BUTTON_SPACING,
  COLLAR_BACK,
  COLLAR_EDGE,
  COLLAR_ROLL,
  COLLAR_STAND,
  COLLAR_TIP_FROM_LAPEL,
  FLAP_LENGTH,
  FLAP_WIDTH,
  LAPEL_CORNER,
  LAPEL_WIDTH,
  MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  OVERLAP,
  UPPER_BUTTON_OVERLAP,
  draftMullerThreeButton,
} from '../../src/draft/muller/threeButtonJacket';
import {
  draftMullerThreeButtonPieces,
  mullerThreeButtonCollarCheck,
  mullerThreeButtonCutawayAtHip,
  mullerThreeButtonLapelWidth,
  mullerThreeButtonUpperOverlap,
} from '../../src/draft/muller/threeButtonJacketPieces';
import { draftMullerTwoButton } from '../../src/draft/muller/twoButtonJacket';

const m = MULLER_THREE_BUTTON_EXAMPLE_MEASURES;
const block = draftMullerJacket(m).points;
const p = draftMullerThreeButton(m).points;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

describe('the page draws on the finished block', () => {
  it('resolves every one of the block’s points exactly where the block does', () => {
    for (const def of MULLER_JACKET_POINTS) {
      const id = def.id as MullerJacketPointId;
      expect(p[id].x, `${id}.x`).toBeCloseTo(block[id].x, 10);
      expect(p[id].y, `${id}.y`).toBeCloseTo(block[id].y, 10);
    }
  });

  it('is a SIBLING of the two-button front, not a child — same block, different lapel', () => {
    const two = draftMullerTwoButton(m).points;
    // The pockets and the closing button are the same page-to-page, to the last decimal.
    for (const id of ['chestPocketCF', 'chestPocketBack', 'flapDartEnd', 'flapOuter', 'closingButton'] as const) {
      expect(dist(p[id], two[id]), id).toBeLessThan(1e-9);
    }
    // ...and the lapel is not. The break starts 11.5 higher and the lapel is half a
    // centimetre narrower, so nothing above the closing button lands where it does.
    expect(p.lapelBreakFoot.y - two.lapelBreakFoot.y).toBeCloseTo(BUTTON_SPACING, 8);
    expect(dist(p.lapelPointOut, two.lapelPointOut)).toBeGreaterThan(0.5);
  });
});

describe('the three buttons and the overlap', () => {
  it('puts the closing button 2.5 above the waistline ON the centre front', () => {
    expect(p.closingButton.y - p.waistCB.y).toBeCloseTo(2.5, 10);
    // The centre front leans out over the belly above the waist, so the button is on the
    // drawn line rather than plumb below `chestCF`.
    const t = (p.closingButton.y - p.waistCF.y) / (p.chestCF.y - p.waistCF.y);
    expect(p.closingButton.x).toBeCloseTo(p.waistCF.x + t * (p.chestCF.x - p.waistCF.x), 10);
  });

  it('marks the other two 11.5 above and below it, both 1.3 in from the front edge', () => {
    expect(p.upperButton.y - p.closingButton.y).toBeCloseTo(BUTTON_SPACING, 10);
    expect(p.closingButton.y - p.lowerButton.y).toBeCloseTo(BUTTON_SPACING, 10);
    expect(p.overlapButton.x - p.closingButton.x).toBeCloseTo(OVERLAP, 10);
    expect(p.upperOverlap.x - p.upperButton.x).toBeCloseTo(1.3, 10);
  });

  it('keeps the overlap at the upper buttonhole inside the page’s own 1.6–1.8', () => {
    const over = mullerThreeButtonUpperOverlap(m);
    expect(over).toBeCloseTo(UPPER_BUTTON_OVERLAP, 8);
    expect(over).toBeGreaterThan(1.6);
    expect(over).toBeLessThanOrEqual(1.8);
    // ...which the guideline carried on would NOT: that is why this draft has the figure.
    const guide = (p.overlapButton.x - p.guideHem.x) / (p.overlapButton.y - p.guideHem.y);
    const t = (p.waistCF.x - p.chestCF.x) / (p.waistCF.y - p.chestCF.y);
    const onGuide = p.overlapButton.x + guide * BUTTON_SPACING;
    const cf = p.waistCF.x + t * (p.upperOverlap.y - p.waistCF.y);
    expect(onGuide - cf).toBeGreaterThan(1.8);
  });
});

describe('the cut-away, and the lapel break that stands on it', () => {
  it('leaves the hem at the page’s own `approx. 8` and stands `approx. 1` behind the centre front at the hip', () => {
    expect(dist(p.cfHem, p.hemFront)).toBeCloseTo(8, 6);
    expect(mullerThreeButtonCutawayAtHip(m)).toBeCloseTo(1.15, 1);
  });

  it('stands the break’s foot 1 cm above the UPPER button, on the front edge', () => {
    expect(dist(p.upperOverlap, p.lapelBreakFoot)).toBeCloseTo(1, 10);
    // 12.4995, not 12.5: the centimetre is taken up the guideline, which leans 1.9°.
    expect(p.lapelBreakFoot.y - p.closingButton.y).toBeCloseTo(BUTTON_SPACING + 1, 2);
    expect(p.lapelBreakFoot.x).toBeGreaterThan(p.closingButton.x);
  });

  it('puts its top 2 cm beyond the neck point along the SHOULDER seam, not the neckline', () => {
    expect(dist(p.frontNeck, p.lapelBreakTop)).toBeCloseTo(2, 10);
    const d = { x: p.frontNeck.x - p.frontShoulder.x, y: p.frontNeck.y - p.frontShoulder.y };
    const v = { x: p.lapelBreakTop.x - p.frontShoulder.x, y: p.lapelBreakTop.y - p.frontShoulder.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    expect(dist(p.frontShoulder, p.lapelBreakTop)).toBeGreaterThan(dist(p.frontShoulder, p.frontNeck));
  });
});

describe('the lapel, and the mirror that is the whole of it', () => {
  it('squares the 8 cm width out from the 10 cm point', () => {
    expect(dist(p.lapelBreakTop, p.lapelTen)).toBeCloseTo(10, 10);
    expect(dist(p.lapelTen, p.lapelPoint)).toBeCloseTo(LAPEL_WIDTH, 10);
    const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
    const v = { x: p.lapelPoint.x - p.lapelTen.x, y: p.lapelPoint.y - p.lapelTen.y };
    expect(d.x * v.x + d.y * v.y).toBeCloseTo(0, 8);
  });

  it('marks the gorge 4.5 back up the break from that same point', () => {
    expect(dist(p.lapelTen, p.gorgePoint)).toBeCloseTo(4.5, 10);
    expect(dist(p.lapelBreakTop, p.gorgePoint)).toBeCloseTo(5.5, 10);
  });

  it('fixes the collar tip with two tapes at once', () => {
    expect(dist(p.lapelNotch, p.collarTip)).toBeCloseTo(COLLAR_EDGE, 10);
    expect(dist(p.lapelPoint, p.collarTip)).toBeCloseTo(COLLAR_TIP_FROM_LAPEL, 10);
    expect(dist(p.lapelPoint, p.lapelNotch)).toBeCloseTo(LAPEL_CORNER, 10);
  });

  it('mirrors the three of them over the break — same distance off it, opposite sides', () => {
    const off = (q: { x: number; y: number }): number => {
      const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
      const len = Math.hypot(d.x, d.y);
      const v = { x: q.x - p.lapelBreakFoot.x, y: q.y - p.lapelBreakFoot.y };
      return (d.x * v.y - d.y * v.x) / len;
    };
    for (const [inside, outside] of [
      [p.lapelPoint, p.lapelPointOut],
      [p.lapelNotch, p.lapelNotchOut],
      [p.collarTip, p.collarTipOut],
    ] as const) {
      expect(off(outside)).toBeCloseTo(-off(inside), 8);
      expect(Math.abs(off(inside))).toBeGreaterThan(1);
    }
    const w = mullerThreeButtonLapelWidth(m);
    expect(w.drawnOn).toBeCloseTo(LAPEL_WIDTH, 8);
    expect(w.asCut).toBeCloseTo(LAPEL_WIDTH, 8);
  });

  it('runs the mirrored gorge STRAIGHT past the notch to the neckline', () => {
    const d = { x: p.gorgeNeck.x - p.lapelPointOut.x, y: p.gorgeNeck.y - p.lapelPointOut.y };
    const v = { x: p.lapelNotchOut.x - p.lapelPointOut.x, y: p.lapelNotchOut.y - p.lapelPointOut.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    expect(dist(p.lapelPointOut, p.lapelNotchOut)).toBeLessThan(dist(p.lapelPointOut, p.gorgeNeck));
  });
});

describe('the collar', () => {
  it('swings the back neckline less 1 from the neck point onto the extended break', () => {
    const backNeck = mullerThreeButtonCollarCheck(m).backNeck;
    expect(dist(p.frontNeck, p.collarBreakTop)).toBeCloseTo(backNeck - 1, 8);
    const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
    const v = { x: p.collarBreakTop.x - p.lapelBreakFoot.x, y: p.collarBreakTop.y - p.lapelBreakFoot.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    expect(p.collarBreakTop.y).toBeGreaterThan(p.lapelBreakTop.y);
  });

  it('squares the roll and the stand out of the break, 1.5 then 2.5', () => {
    expect(COLLAR_ROLL).toBe(1.5);
    expect(dist(p.collarBreakTop, p.collarRoll)).toBeCloseTo(COLLAR_ROLL, 10);
    expect(dist(p.collarBreakTop, p.collarStand)).toBeCloseTo(COLLAR_ROLL + COLLAR_STAND, 10);
    const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
    const v = { x: p.collarStand.x - p.collarBreakTop.x, y: p.collarStand.y - p.collarBreakTop.y };
    expect(d.x * v.x + d.y * v.y).toBeCloseTo(0, 8);
  });

  it('builds the centre back as the stand plus the back, square to the collar line', () => {
    expect(dist(p.collarStand, p.collarFold)).toBeCloseTo(COLLAR_STAND, 10);
    expect(dist(p.collarStand, p.collarOuter)).toBeCloseTo(COLLAR_STAND + COLLAR_BACK, 10);
    const { edges } = draftMullerThreeButtonPieces(m);
    const line = edges['collar line']!;
    const t = startTangent(line.start, line.segments);
    const cb = { x: p.collarOuter.x - p.collarStand.x, y: p.collarOuter.y - p.collarStand.y };
    const cos = (t.x * cb.x + t.y * cb.y) / (Math.hypot(t.x, t.y) * Math.hypot(cb.x, cb.y));
    expect(Math.abs(cos)).toBeLessThan(0.02);
  });

  it('closes p. 103’s own check — the collar line about 1 cm shorter than the neckline', () => {
    const c = mullerThreeButtonCollarCheck(m);
    expect(c.neckline).toBeCloseTo(c.backNeck + c.frontNeck, 10);
    expect(c.shorterBy).toBeGreaterThan(0.5);
    expect(c.shorterBy).toBeLessThan(1.6);
  });
});

describe('the pockets and the traced front edge', () => {
  it('draws the flap 16 along the pocket entry and 5.5 square to it, and overruns the front', () => {
    expect(dist(p.flapDartEnd, p.flapOuter)).toBeCloseTo(FLAP_LENGTH, 10);
    expect(dist(p.flapDartEnd, p.flapDartBottom)).toBeCloseTo(FLAP_WIDTH, 10);
    expect(p.frontSidePocket.x - p.flapOuter.x).toBeGreaterThan(2);
  });

  it('centres the chest welt over the dart’s own middle line, extended', () => {
    const mid = { x: (p.chestPocketCF.x + p.chestPocketBack.x) / 2, y: (p.chestPocketCF.y + p.chestPocketBack.y) / 2 };
    expect(dist(p.chestPocketCF, p.chestPocketBack)).toBeCloseTo(11, 10);
    const d = { x: p.dartTip.x - p.dartWaist.x, y: p.dartTip.y - p.dartWaist.y };
    const v = { x: mid.x - p.dartWaist.x, y: mid.y - p.dartWaist.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
  });

  it('passes the traced edge through all four of its anchors exactly', () => {
    const { edges } = draftMullerThreeButtonPieces(m);
    const edge = edges['front edge']!;
    expect(dist(edge.start, p.hemFront)).toBeLessThan(1e-9);
    expect(dist(edge.segments[edge.segments.length - 1]!.to, p.lapelPointOut)).toBeLessThan(1e-9);
    // The two middle anchors are what the run is scaled either side of, so each has to be
    // ON the run and not merely near it.
    for (const anchor of [p.overlapButton, p.lapelBreakFoot]) {
      let best = Infinity;
      for (const seg of edge.segments) best = Math.min(best, dist(seg.to, anchor));
      expect(best).toBeLessThan(1e-6);
    }
  });
});

describe('the four pieces', () => {
  it('hands back the block’s three and a collar', () => {
    const { pieces } = draftMullerThreeButtonPieces(m);
    expect(pieces.map((x) => x.label)).toEqual(['back', 'side panel', 'front', 'collar']);
  });

  it('cuts the front’s hem short at `hemFront` and drops the centre front from the outline', () => {
    const { edges } = draftMullerThreeButtonPieces(m);
    const hem = edges['front hem']!;
    expect(dist(hem.segments[hem.segments.length - 1]!.to, p.hemFront)).toBeLessThan(1e-9);
    expect(edges['centre front']).toBeUndefined();
  });
});
