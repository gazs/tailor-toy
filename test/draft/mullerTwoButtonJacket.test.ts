/**
 * Müller's Single-Breasted Jacket with 2 Buttons — Front Variations, pp. 101–102.
 *
 * Five things are worth pinning here and the generic suites pin none of them:
 *
 * - **the derivation.** The chapter draws on the finished block and changes nothing
 *   behind the front pitch line, so *every* block point must resolve exactly where the
 *   block's does — a wiring check on `variantDefs`, not a tolerance;
 * - **the mirror**, which is the whole of step 3: the lapel is drawn on the front
 *   pattern and reflected over the break, so the two copies must stand the same
 *   distance off it and the break must bisect the pair;
 * - **the two tapes that place the collar tip**, 3.7 from the notch and 4 from the
 *   lapel point, which are the only pair of measurements on these pages that fix a
 *   point between them;
 * - **the collar's own arithmetic** — the centre back is the 2.5 stand plus the 3.8
 *   back, squared off the collar line — and **p. 102's final check**, which is the
 *   book's own instrument: *"The collar line should be about 1 cm shorter than the
 *   neckline."*;
 * - **the traced front edge**, which has to pass through all three of its anchors
 *   exactly, because that is what `plateTrace` buys and what a knot spacing mistake
 *   quietly loses.
 */

import { describe, expect, it } from 'vitest';

import { startTangent } from '../../src/geom/path';

import { draftMullerJacket, type MullerJacketPointId } from '../../src/draft/muller/basicJacket';
import { MULLER_JACKET_POINTS } from '../../src/draft/muller/basicJacket';
import {
  COLLAR_BACK,
  COLLAR_EDGE,
  COLLAR_ROLL,
  COLLAR_STAND,
  COLLAR_TIP_FROM_LAPEL,
  FLAP_LENGTH,
  FLAP_WIDTH,
  LAPEL_CORNER,
  LAPEL_WIDTH,
  MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  OVERLAP,
  draftMullerTwoButton,
} from '../../src/draft/muller/twoButtonJacket';
import {
  draftMullerTwoButtonPieces,
  mullerTwoButtonCollarCheck,
  mullerTwoButtonLapelWidth,
} from '../../src/draft/muller/twoButtonJacketPieces';
import { mullerJacketEase } from '../../src/draft/muller/jacketPieces';

const m = MULLER_TWO_BUTTON_EXAMPLE_MEASURES;
const block = draftMullerJacket(m).points;
const p = draftMullerTwoButton(m).points;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

describe('the chapter draws on the finished block', () => {
  it('resolves every one of the block’s points exactly where the block does', () => {
    for (const def of MULLER_JACKET_POINTS) {
      const id = def.id as MullerJacketPointId;
      expect(p[id].x, `${id}.x`).toBeCloseTo(block[id].x, 10);
      expect(p[id].y, `${id}.y`).toBeCloseTo(block[id].y, 10);
    }
  });

  it('leaves the block’s three girths untouched — this front cuts away, it does not resize', () => {
    const ease = mullerJacketEase(m);
    expect(ease.chestFinished / 2).toBeCloseTo(58.1, 1);
    // 50.43 against the book's printed 50.5 — the block's own residual since the
    // pocket mouth was corrected to a taper, not this draft's. See the block's suite.
    expect(ease.waistFinished / 2).toBeCloseTo(50.5, 0);
    expect(ease.hipFinished / 2).toBeCloseTo(55.8, 1);
  });
});

describe('step 1 — the pockets, the button and the overlap', () => {
  it('puts the closing button 2.5 above the waistline ON the centre front', () => {
    expect(p.closingButton.y - p.waistCB.y).toBeCloseTo(2.5, 10);
    // The centre front leans out over the belly above the waist, so the button is on
    // the drawn line rather than plumb below `chestCF`.
    const t = (p.closingButton.y - p.waistCF.y) / (p.chestCF.y - p.waistCF.y);
    expect(p.closingButton.x).toBeCloseTo(p.waistCF.x + t * (p.chestCF.x - p.waistCF.x), 10);
  });

  it('carries the same 1.3 to both buttonholes — the overlap at the top, the front edge below', () => {
    expect(p.overlapButton.x - p.closingButton.x).toBeCloseTo(OVERLAP, 10);
    expect(p.closingButton.y - p.lowerButton.y).toBeCloseTo(11.5, 10);
  });

  it('centres the chest pocket over the dart’s own middle line, extended', () => {
    const mid = { x: (p.chestPocketCF.x + p.chestPocketBack.x) / 2, y: (p.chestPocketCF.y + p.chestPocketBack.y) / 2 };
    expect(dist(p.chestPocketCF, p.chestPocketBack)).toBeCloseTo(11, 10);
    // On the dart middle line: the cross product with the line's own direction is zero.
    const d = { x: p.dartTip.x - p.dartWaist.x, y: p.dartTip.y - p.dartWaist.y };
    const v = { x: mid.x - p.dartWaist.x, y: mid.y - p.dartWaist.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
  });

  it('draws the flap 16 along the pocket entry and 5.5 square to it, and overruns the front', () => {
    expect(dist(p.flapDartEnd, p.flapOuter)).toBeCloseTo(FLAP_LENGTH, 10);
    expect(dist(p.flapDartEnd, p.flapDartBottom)).toBeCloseTo(FLAP_WIDTH, 10);
    // Fig. 1 draws the far end past the front's own back edge. 2 cm of that is the
    // block's paper separation from the side panel; the rest is garment.
    expect(p.flapOuter.x).toBeLessThan(p.frontSidePocket.x);
    expect(p.frontSidePocket.x - p.flapOuter.x).toBeGreaterThan(2);
  });
});

describe('step 2 — the lapel break', () => {
  it('stands its foot 1 cm above the closing button, on the front edge and not the centre front', () => {
    expect(dist(p.overlapButton, p.lapelBreakFoot)).toBeCloseTo(1, 10);
    expect(p.lapelBreakFoot.x).toBeGreaterThan(p.closingButton.x);
  });

  it('puts its top 2 cm beyond the neck point along the SHOULDER seam, not the neckline', () => {
    expect(dist(p.frontNeck, p.lapelBreakTop)).toBeCloseTo(2, 10);
    const d = { x: p.frontNeck.x - p.frontShoulder.x, y: p.frontNeck.y - p.frontShoulder.y };
    const v = { x: p.lapelBreakTop.x - p.frontShoulder.x, y: p.lapelBreakTop.y - p.frontShoulder.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    // ...and BEYOND it, so the shoulder seam is the shorter of the two.
    expect(dist(p.frontShoulder, p.lapelBreakTop)).toBeGreaterThan(dist(p.frontShoulder, p.frontNeck));
  });
});

describe('step 3 — the lapel, and the mirror that is the whole of it', () => {
  it('squares the lapel width out from the 10 cm point', () => {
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
    // The lapel is 8.5 wide either side of its break, which is the check the tailor
    // can make on the finished piece.
    const w = mullerTwoButtonLapelWidth(m);
    expect(w.drawnOn).toBeCloseTo(LAPEL_WIDTH, 8);
    expect(w.asCut).toBeCloseTo(LAPEL_WIDTH, 8);
  });

  it('runs the mirrored gorge STRAIGHT past the notch to the neckline', () => {
    const d = { x: p.gorgeNeck.x - p.lapelPointOut.x, y: p.gorgeNeck.y - p.lapelPointOut.y };
    const v = { x: p.lapelNotchOut.x - p.lapelPointOut.x, y: p.lapelNotchOut.y - p.lapelPointOut.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    // ...and the notch is between the two ends, not past either.
    expect(dist(p.lapelPointOut, p.lapelNotchOut)).toBeLessThan(dist(p.lapelPointOut, p.gorgeNeck));
  });
});

describe('step 4 — the collar', () => {
  it('swings the back neckline less 1 from the neck point onto the extended break', () => {
    const { edges } = draftMullerTwoButtonPieces(m);
    const backNeck = mullerTwoButtonCollarCheck(m).backNeck;
    expect(dist(p.frontNeck, p.collarBreakTop)).toBeCloseTo(backNeck - 1, 8);
    // On the break, above its top.
    const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
    const v = { x: p.collarBreakTop.x - p.lapelBreakFoot.x, y: p.collarBreakTop.y - p.lapelBreakFoot.y };
    expect(d.x * v.y - d.y * v.x).toBeCloseTo(0, 8);
    expect(p.collarBreakTop.y).toBeGreaterThan(p.lapelBreakTop.y);
    expect(edges['collar line']).toBeDefined();
  });

  it('squares the roll and the stand out of the break, 1.2 then 2.5', () => {
    expect(dist(p.collarBreakTop, p.collarRoll)).toBeCloseTo(COLLAR_ROLL, 10);
    expect(dist(p.collarBreakTop, p.collarStand)).toBeCloseTo(COLLAR_ROLL + COLLAR_STAND, 10);
    const d = { x: p.lapelBreakTop.x - p.lapelBreakFoot.x, y: p.lapelBreakTop.y - p.lapelBreakFoot.y };
    const v = { x: p.collarStand.x - p.collarBreakTop.x, y: p.collarStand.y - p.collarBreakTop.y };
    expect(d.x * v.x + d.y * v.y).toBeCloseTo(0, 8);
  });

  it('builds the centre back as the stand plus the back, square to the collar line', () => {
    expect(dist(p.collarStand, p.collarFold)).toBeCloseTo(COLLAR_STAND, 10);
    expect(dist(p.collarStand, p.collarOuter)).toBeCloseTo(COLLAR_STAND + COLLAR_BACK, 10);
    const { edges } = draftMullerTwoButtonPieces(m);
    const line = edges['collar line']!;
    const t = startTangent(line.start, line.segments);
    const cb = { x: p.collarOuter.x - p.collarStand.x, y: p.collarOuter.y - p.collarStand.y };
    const cos = (t.x * cb.x + t.y * cb.y) / (Math.hypot(t.x, t.y) * Math.hypot(cb.x, cb.y));
    expect(Math.abs(cos)).toBeLessThan(0.02);
  });

  it('closes p. 102’s own check — the collar line about 1 cm shorter than the neckline', () => {
    const c = mullerTwoButtonCollarCheck(m);
    expect(c.neckline).toBeCloseTo(c.backNeck + c.frontNeck, 10);
    expect(c.shorterBy).toBeGreaterThan(0.5);
    expect(c.shorterBy).toBeLessThan(1.6);
  });
});

describe('the traced front edge', () => {
  it('passes through all three of its anchors exactly', () => {
    const { edges } = draftMullerTwoButtonPieces(m);
    const edge = edges['front edge']!;
    const ends = [edge.start, edge.segments[edge.segments.length - 1]!.to];
    expect(dist(ends[0]!, p.hemFront)).toBeLessThan(1e-9);
    expect(dist(ends[1]!, p.lapelPointOut)).toBeLessThan(1e-9);
    // The break's foot is a middle anchor: the trace is scaled either side of it, so it
    // has to be ON the run and not merely near it.
    let best = Infinity;
    let at = edge.start;
    for (const seg of edge.segments) {
      best = Math.min(best, dist(seg.to, p.lapelBreakFoot));
      at = seg.to;
    }
    expect(at).toBeDefined();
    expect(best).toBeLessThan(1e-6);
  });

  it('leaves the hem going forward and arrives at the lapel point going up', () => {
    const { edges } = draftMullerTwoButtonPieces(m);
    const edge = edges['front edge']!;
    const first = edge.segments[0]!;
    const next = first.kind === 'cubic' ? first.c1 : first.to;
    expect(next.x).toBeGreaterThan(edge.start.x);
    const last = edge.segments[edge.segments.length - 1]!;
    const prev = last.kind === 'cubic' ? last.c2 : edge.segments[edge.segments.length - 2]!.to;
    expect(last.to.y).toBeGreaterThan(prev.y);
  });
});

describe('the four pieces', () => {
  it('hands back the block’s three and a collar', () => {
    const { pieces } = draftMullerTwoButtonPieces(m);
    expect(pieces.map((x) => x.label)).toEqual(['back', 'side panel', 'front', 'collar']);
  });

  it('cuts the front’s hem short at `hemFront` and drops the centre front from the outline', () => {
    const { edges } = draftMullerTwoButtonPieces(m);
    const hem = edges['front hem']!;
    expect(dist(hem.segments[hem.segments.length - 1]!.to, p.hemFront)).toBeLessThan(1e-9);
    expect(dist(p.cfHem, p.hemFront)).toBeCloseTo(8, 6);
    expect(edges['centre front']).toBeUndefined();
  });
});
