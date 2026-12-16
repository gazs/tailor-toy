/**
 * The Müller waistcoat's own checks.
 *
 * The generic suites (`registry`, `allowances`, `outlines`) already say this draft
 * registers, closes and joins. What is here is what only this chapter can say, and
 * every one of them guards something the book's own worked example cannot:
 *
 * - **the book's two checks, run as checks.** *"Measure and verify the amount of
 *   ease included at the chest and at the waist"* (p. 65) and *"join them at the
 *   seams and check the seam transitions"* (p. 67) are the author's instructions to
 *   the reader, and they are the only external ruler this chapter has. The chart's
 *   4.5 and the figure's printed 3.5 depend on the auxiliary measures, the 4 cm
 *   separation, the waist tape, the intake and both darts at once, so almost any
 *   misreading moves one of them.
 * - **the 4 cm separation**, which is the thing about this draft most likely to be
 *   got wrong later: it is paper, not garment, and it comes out of every girth.
 * - **the two seam pairs**, which are numbers the book never states that its own
 *   construction is supposed to produce.
 * - **the three text-vs-diagram conflicts**, pinned so that changing one is a
 *   deliberate act rather than a drift.
 * - **the armhole**, which crosses two joins and must not have a corner in it.
 */

import { describe, expect, it } from 'vitest';
import { dist } from '../../src/draft/bookGeometry';
import { deviationFromChord, flatten, startTangent } from '../../src/geom/path';
import {
  BUTTON_SPACING,
  FRONT_SIDE_AT_WAIST,
  MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  SEPARATION,
  SHOULDER_TRIM,
  WAIST_ALLOWANCE,
  deriveMullerWaistcoat,
  draftMullerWaistcoat,
  validateMullerWaistcoat,
  type MullerWaistcoatMeasures,
} from '../../src/draft/muller/basicWaistcoat';
import {
  draftMullerWaistcoatPieces,
  frontDartLegs,
  mullerWaistcoatEase,
} from '../../src/draft/muller/waistcoatPieces';
import { ARMHOLE_OVERLAP } from '../../src/draft/muller/waistcoatShaping';
import { mullerWaistcoatBreaks } from '../../src/draft/muller/waistcoatJoins';
import { edgeLength } from '../../src/geom/arclen';

const m = MULLER_WAISTCOAT_EXAMPLE_MEASURES;
const { points: p, d } = draftMullerWaistcoat(m);
const { edges, shaping } = draftMullerWaistcoatPieces(m);

describe('the measurement chart, p. 62', () => {
  it('derives the eight auxiliary measures the chart prints', () => {
    expect(d.neckWidth).toBeCloseTo(8, 10);
    expect(d.scyeDepth).toBeCloseTo(25, 10);
    expect(d.backWaistLength).toBeCloseTo(46, 10);
    expect(d.armholeDepth).toBeCloseTo(25, 10);
    expect(d.backWidth).toBeCloseTo(20.5, 10);
    expect(d.scyeWidth).toBeCloseTo(13, 10);
    expect(d.chestWidth).toBeCloseTo(21, 10);
    expect(d.abdomenWidth).toBeCloseTo(21.5, 10);
  });

  it("closes the chart's own total-width row, which is the ease it goes on to verify", () => {
    // "Total width 54.5 minus 50.0 = 1/2 chest girth = 4.5 = ease at 1/2 chest".
    expect(d.totalWidth).toBeCloseTo(54.5, 10);
    expect(d.chestEase).toBeCloseTo(4.5, 10);
  });

  it('takes three body measures and no scale, so a fourth size moves every auxiliary', () => {
    // The trap the English waistcoats have — two scales equal at the worked size — has
    // no counterpart here, because Müller has no scale at all. What could hide instead
    // is a formula that happens to be right at Cg 100: 1/8 Cg + 12.5 and 1/4 Cg - 4 are
    // 25 and 21 there, and 2/10 Cg + 0.5 is 20.5. All three are different at Cg 112.
    const big = deriveMullerWaistcoat({ ...m, chest: 112 });
    expect(big.scyeDepth).toBeCloseTo(26.5, 10);
    expect(big.chestWidth).toBeCloseTo(24, 10);
    expect(big.backWidth).toBeCloseTo(22.9, 10);
  });
});

describe('the minimum abdomen width, p. 10', () => {
  it('keeps the button stand vertical on a narrow waist while retaining the measured waist intake', () => {
    const figure = { bodyHeight: 173.8, chest: 92.7, waist: 74.6, backWaistLength: 41.2 };
    const { points, d } = draftMullerWaistcoat(figure);
    expect(d.abdomenWidth).toBeCloseTo(19.175, 10);
    expect(d.abdomenWidth).toBe(d.chestWidth);
    for (const q of [points.standTop, points.standWaist, points.standBottom]) {
      expect(q.x - points.chestCF.x).toBeCloseTo(1.5, 10);
    }
    for (const q of [points.buttonTop, points.buttonMiddle, points.buttonBottom]) {
      expect(q.x).toBeCloseTo(points.chestCF.x, 10);
    }
    expect(mullerWaistcoatEase(figure).waistFinished).toBeCloseTo(81.6, 10);
  });

  it('retains the outward lean of the worked example', () => {
    expect(p.waistCF.x - p.chestCF.x).toBeCloseTo(0.5, 10);
    expect(p.standWaist.x).toBeGreaterThan(p.standTop.x);
  });
});

describe('the validator', () => {
  it('accepts a stocky figure whose waist exceeds his chest — this book drafts two', () => {
    // pp. 68 and 71: a stocky figure at size 25 and a belly figure at size 51, both with
    // more waist than chest. `docs/mistakes.md` §10 is the validator that forbade it.
    expect(validateMullerWaistcoat({ bodyHeight: 172, chest: 95, waist: 100 })).toEqual([]);
  });

  it('rejects a body too short for its chest to have a waistline below the scye', () => {
    const problems = validateMullerWaistcoat({ bodyHeight: 95, chest: 110, waist: 100 });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain('back waist length');
  });

  it('uses the measured back length for the scye check whenever supplied', () => {
    expect(validateMullerWaistcoat({ ...m, backWaistLength: 25 })[0]).toContain('back waist length');
    expect(validateMullerWaistcoat({ ...m, bodyHeight: 90, backWaistLength: 41 })).toEqual([]);
  });

  it('refuses a chest past 112, where the book switches its back width formula', () => {
    // The chart states Bw = 2/10 Cg + 0 to 1 up to 112 Cg and 1/10 Cg + 10 to 10.5
    // beyond it; only the first is implemented, so drafting past the cap would quietly
    // use the small-size back width.
    const problems = validateMullerWaistcoat({ bodyHeight: 190, chest: 120, waist: 110 });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain('112');
  });

  it('rejects a non-positive measure', () => {
    expect(validateMullerWaistcoat({ bodyHeight: 177, chest: 0, waist: 90 } as MullerWaistcoatMeasures).length).toBe(1);
  });
});

describe('the 4 cm separation — paper, not garment', () => {
  it('holds the two side seams exactly 4 cm apart on the chest line', () => {
    expect(p.frontSideChest.x - p.backSideChest.x).toBeCloseTo(SEPARATION, 10);
  });

  it('opens to the INTAKE at the waist, because the two seams are suppressed unequally', () => {
    // This is the one place taking the separation on faith would quietly cost half a
    // centimetre of waist. The gap here is the "intake" fig. 6 brackets at the centre
    // back: the tape's end less the centre back seam.
    const intake = p.waistTapeEnd.x - p.cbWaist.x;
    expect(p.frontSideWaist.x - p.backSideWaist.x).toBeCloseTo(intake, 10);
    expect(intake).not.toBeCloseTo(SEPARATION, 1);
  });

  it('lands the two hem corners within 0.7 mm of each other once it is taken out', () => {
    // The back springs 1 cm forward and the front 1 cm back, which is only sensible if
    // the two corners are meant to coincide in the garment. They nearly do, and the
    // residue is not rounding: the gap at the waist is the INTAKE (5.93) rather than
    // the separation (4), so the two 1 cm springs close 3.93 of a 4 cm gap and leave
    // 0.07. Reported rather than engineered away — the book asks for the two seams to
    // be the same length and they are, so this is the corner, not the seam.
    expect(Math.abs(p.backSideHem.x + SEPARATION - p.frontSideHem.x)).toBeLessThan(0.1);
    expect(Math.abs(p.backSideHem.y - p.frontSideHem.y)).toBeLessThan(0.01);
  });
});

describe("verify the ease — the book's own check, p. 65", () => {
  const ease = mullerWaistcoatEase(m);

  it('finishes the chest at the chart’s own 4.5 cm of ease per half', () => {
    expect(ease.chestFinished).toBeCloseTo(m.chest + 9, 6);
    expect(ease.chestEase / 2).toBeCloseTo(4.5, 6);
  });

  it("finishes the waist at fig. 7's printed 3.5 cm of ease per half", () => {
    expect(ease.waistFinished).toBeCloseTo(m.waist + 7, 6);
    expect(ease.waistEase / 2).toBeCloseTo(3.5, 6);
  });

  it('holds the WAIST ease at 3.5 at every size, and grows the chest ease with the chest', () => {
    // Stated before running, because the two behave differently and it would be easy to
    // assert the wrong one. The waist tape is 1/2 Wg + 6.5 less 3 of dart, so the ease
    // is 3.5 whatever the figure. The chest ease is NOT a constant: Bw, Sw and Cw are
    // all fractions of the chest, so the chart's "total width minus 1/2 chest girth"
    // comes to 0.075 Cg - 3 — 4.5 at the 100 cm chest the book works, 5.1 at 108.
    const other = mullerWaistcoatEase({ bodyHeight: 185, chest: 108, waist: 96 });
    expect(other.waistEase / 2).toBeCloseTo(3.5, 6);
    expect(other.chestEase / 2).toBeCloseTo(0.075 * 108 - 3, 6);
    expect(ease.chestEase / 2).toBeCloseTo(0.075 * m.chest - 3, 6);
  });

  it('adds the two waist spans to ½ waist + 6.5, which is what the tape is for', () => {
    const back = p.backSideWaist.x - p.cbWaist.x;
    const front = p.waistCF.x - p.frontSideWaist.x;
    expect(back + front).toBeCloseTo(m.waist / 2 + WAIST_ALLOWANCE, 6);
  });
});

describe('seams that get sewn to each other', () => {
  it.each([m, { bodyHeight: 173.8, chest: 92.7, waist: 74.6, backWaistLength: 41.2 }])(
    'walks the finished side seams to equal lengths at waist $waist', figure => {
      const { edges } = draftMullerWaistcoatPieces(figure);
      // "Draw the back side seam the same length as the front side seam."
      const back = edgeLength(edges['back side seam']!);
      const front = edgeLength(edges['front side seam']!);
      expect(back).toBeCloseTo(front, 6);
    },
  );

  it('finishes the two shoulder seams level, after the transfer and the raise cancel', () => {
    // Step 7 makes the front 0.15 SHORTER; step 8 raises the back's whole seam (no
    // change) and the front's neck end alone, which gives that 0.15 back. Printed here
    // rather than asserted as an intent, because the text never says the raise was
    // meant to eat the transfer — that is a question for the tailor.
    const back = edgeLength(edges['back shoulder']!);
    const front = edgeLength(edges['front shoulder']!);
    expect(back).toBeCloseTo(11.26, 1);
    expect(Math.abs(front - back)).toBeLessThan(0.02);
  });
});

describe('the armhole', () => {
  it('crosses both joins without a corner, which is what lets a sleeve in', () => {
    const breaks = mullerWaistcoatBreaks(m);
    expect(Math.abs(breaks.shoulderSeam)).toBeLessThan(1e-6);
    expect(Math.abs(breaks.sideSeam)).toBeLessThan(1e-6);
  });

  it('meets the mirrored centre back square, so the back neck runs on across it', () => {
    expect(Math.abs(mullerWaistcoatBreaks(m).centreBackSeam)).toBeLessThan(1e-6);
  });

  it('passes through both hollow stations the book marks', () => {
    // The stations are hit; whether they are the EXTREMA is a separate question the
    // drawing answers no to — see `waistcoatSeams.ts#frontScye`.
    for (const [edge, station] of [
      [edges['back scye']!, p.backScyeHollow],
      [edges['front scye']!, p.frontScyeHollow],
    ] as const) {
      const pts = flatten(edge);
      const nearest = Math.min(...pts.map((q) => dist(q, station)));
      expect(nearest).toBeLessThan(0.02);
    }
  });

  it('holds one sign the whole way round each half — a scye is one shape', () => {
    // The tailor's armhole ruler (`docs/sources/shapers/armhole/`) is one curve, so a
    // reversal anywhere in either half is a fault whatever the book's figures say. The
    // First Course waistcoat's front scye had two, and only this kind of check found them.
    for (const edge of [edges['back scye']!, edges['front scye']!]) {
      const pts = flatten(edge);
      let sign = 0;
      for (let i = 2; i < pts.length; i++) {
        const a = pts[i - 2]!;
        const b = pts[i - 1]!;
        const c = pts[i]!;
        const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
        if (Math.abs(cross) < 1e-9) continue;
        const s = Math.sign(cross);
        if (sign === 0) sign = s;
        else expect(s).toBe(sign);
      }
    }
  });
});

describe('the darts', () => {
  it('closes the back dart at both ends — a fish, widest at the waist', () => {
    expect(p.backDartTip.y).toBeCloseTo(p.chestCB.y - 5, 10);
    expect(p.backDartHem.y).toBeCloseTo(p.cbHem.y, 10);
    expect(p.backDartWaist.x).toBeCloseTo(p.backDartTip.x, 10);
  });

  it('runs the front dart’s legs parallel below the waist — a slit, open at the hem', () => {
    // "1.5 cm dart intake at the waist AND at the hem" is what makes it a slit, and it
    // is the one thing the two darts do differently.
    expect(p.frontDartTip.y).toBeCloseTo(p.chestCB.y - 5, 10);
    expect(p.frontDartHem.y).toBeLessThan(p.frontSideHem.y);
    expect(p.frontDartWaist.x).toBeCloseTo(p.frontDartTip.x, 10);
  });

  it('places the back dart from the HEMLINE, not the waistline', () => {
    // "Mark the halfway point at the back hemline and mark the position of the back
    // waist dart 2 cm more to the back." Placing it halfway along the WAIST instead
    // would put it 1.1 cm out, which is exactly the kind of near-miss the plate cannot
    // settle and the arithmetic can.
    const halfwayOnHem = (p.cbHem.x + p.backSideHem.x) / 2;
    expect(p.backDartWaist.x).toBeCloseTo(halfwayOnHem - 2, 10);
  });

  it('places the front dart 1/10 of the abdomen width behind the front middle line', () => {
    expect(p.midWaist.x - p.frontDartWaist.x).toBeCloseTo(d.abdomenWidth / 10, 10);
  });
});

describe('the shapes the book leaves to its illustrations', () => {
  it('leaves the nape level, because the centre back is a mirror join', () => {
    const neck = edges['back neck']!;
    const t = startTangent(neck.start, neck.segments);
    expect(Math.abs(t.y / t.x)).toBeLessThan(1e-6);
  });

  it('runs the back hem level from the centre back out past the dart', () => {
    // "at right angles to the centre back and the waist dart" — two right angles in one
    // sentence, and both come to level because both lines are plumb.
    expect(p.backDartHem.y).toBeCloseTo(p.cbHem.y, 10);
    expect(p.backSideHem.y - p.cbHem.y).toBeCloseTo(0.5, 2);
  });

  it('gives the centre back seam an S, which 2.5 cm of taper between two plumb ends must be', () => {
    const spine = edges['centre back seam']!;
    // The taper itself, which is what proved fig. 7's frame.
    expect(p.cbWaist.x - p.waistCB.x).toBeCloseTo(2.5, 10);
    expect(deviationFromChord(spine.start, spine.segments)).toBeGreaterThan(0);
  });
});

describe('the front edge — the opening, not the centre front', () => {
  // The tailor: "the point you labelled standTop connects to the neckpoint. there
  // should be a very slight curve near the neckpoint." Pinned here so the other
  // reading — down the centre front, corner at the chest, step out onto the stand —
  // cannot creep back in.
  const edge = edges['front edge']!;

  it('starts at the raised neck point, not at the top of the centre front', () => {
    expect(edge.start.x).toBeCloseTo(p.frontNeckRaised.x, 10);
    expect(edge.start.y).toBeCloseTo(p.frontNeckRaised.y, 10);
  });

  it('leaves it square to the front shoulder seam, which is the book’s own right-angle mark', () => {
    const t = startTangent(edge.start, edge.segments);
    const shoulder = { x: p.frontShoulder.x - p.frontNeckRaised.x, y: p.frontShoulder.y - p.frontNeckRaised.y };
    const dot = (t.x * shoulder.x + t.y * shoulder.y) / (Math.hypot(t.x, t.y) * Math.hypot(shoulder.x, shoulder.y));
    expect(Math.abs(dot)).toBeLessThan(1e-6);
  });

  it('does not pass through the top of the centre front — it crosses the line above the chest', () => {
    // cfNeck is Nw + 2 out from the middle line and is where fig. 7's neckline ended.
    // The opening cuts across it, so it must NOT be on the finished edge.
    const pts = flatten(edge);
    const nearest = Math.min(...pts.map((q) => dist(q, p.cfNeck)));
    expect(nearest).toBeGreaterThan(1);
  });

  it('crosses the centre front line near the chest line, as fig. 8 draws it', () => {
    // Stated before running: fig. 8's bold edge passes the hairline centre front at
    // about 24 cm below the shoulder line, a centimetre above the chest line. Inside
    // the opening it is BEHIND the centre front and below it the stand laps over.
    const cfAt = (y: number): number =>
      p.cfNeck.x + ((p.chestCF.x - p.cfNeck.x) * (y - p.cfNeck.y)) / (p.chestCF.y - p.cfNeck.y);
    const pts = flatten(edge).filter((q) => q.y < p.cfNeck.y && q.y > p.standTop.y);
    let crossing = NaN;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      if (Math.sign(a.x - cfAt(a.y)) !== Math.sign(b.x - cfAt(b.y))) crossing = b.y;
    }
    expect(crossing).toBeGreaterThan(-27);
    expect(crossing).toBeLessThan(-21);
  });

  it('runs straight into the top of the stand, which is what makes the long stretch ruled', () => {
    // `flat` at that end: the last few centimetres before standTop are a line to
    // within a hundredth of a centimetre of their own chord.
    const pts = flatten(edge).filter((q) => q.y > p.standTop.y - 0.01 && q.y < p.standTop.y + 6);
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    const off = pts.map((q) => Math.abs((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / dist(a, b));
    expect(Math.max(...off)).toBeLessThan(0.02);
  });
});

describe('the three text-vs-diagram conflicts', () => {
  it('trims the back shoulder toward the centre back where the text says extend away from it', () => {
    // Pinned so that reverting to the printed sentence is a deliberate act. The
    // shoulder point must land INSIDE the back width line by the trim.
    expect(p.bwTop.x - p.shoulderTrim.x).toBeGreaterThan(1.5);
    expect(dist(p.shoulderSlope, p.shoulderTrim)).toBeCloseTo(SHOULDER_TRIM, 10);
  });

  it('stands the front side seam 2.5 cm off the front pitch line at the waist, not 2', () => {
    expect(p.frontPitchChest.x - p.frontSideWaist.x).toBeCloseTo(FRONT_SIDE_AT_WAIST, 10);
    expect(FRONT_SIDE_AT_WAIST).toBe(2.5);
  });

  it('spaces the buttons 5.5 cm apart, not 6, and hangs the front edge off them', () => {
    expect(p.buttonTop.y - p.buttonMiddle.y).toBeCloseTo(3 * BUTTON_SPACING, 10);
    expect(p.buttonMiddle.y - p.buttonBottom.y).toBeCloseTo(2 * BUTTON_SPACING, 10);
    // "Extend the front edge 1 cm above and below the upper and lower button height."
    expect(p.standTop.y - p.buttonTop.y).toBeCloseTo(1, 10);
    expect(p.buttonBottom.y - p.standBottom.y).toBeCloseTo(1, 10);
  });
});

describe('step 9 — cut to the dart end point and overlap the armhole', () => {
  it('cuts at the RADIUS the book draws, which is the figure the swing hangs off', () => {
    // Stated before running, and the right quantity to state: the angle is
    // OVERLAP/radius, so the radius is what a wrong cut would move. Fig. 8 draws the
    // front's cutting line from the dart end point to about (38.94, -25.02) — a
    // radius of 9.50 cm — and the perpendicular foot on the drafted armhole is at
    // (39.43, -24.38), a radius of 9.46. The foot itself slides 0.8 cm along the
    // curve between those two, which barely moves the radius because the armhole is
    // locally circular about the pivot there; the radius is the check.
    expect(shaping.front.radius).toBeCloseTo(9.5, 1);
    expect(shaping.back.radius).toBeCloseTo(9.84, 1);
    // Both feet are on the armhole between the hollow and the underarm, which is what
    // "from the armholes to the dart end points" means and what fig. 8 draws.
    expect(shaping.front.foot.y).toBeLessThan(p.frontScyeHollow.y);
    expect(shaping.front.foot.y).toBeGreaterThan(p.frontUnderarm.y);
    expect(shaping.back.foot.y).toBeLessThan(p.backScyeHollow.y);
    expect(shaping.back.foot.y).toBeGreaterThan(p.backUnderarm.y);
  });

  it('overlaps exactly the stated 0.5 cm at each armhole, which sets the swing', () => {
    expect(Math.abs(shaping.front.angle) * shaping.front.radius).toBeCloseTo(ARMHOLE_OVERLAP, 10);
    expect(Math.abs(shaping.back.angle) * shaping.back.radius).toBeCloseTo(ARMHOLE_OVERLAP, 10);
    // About three degrees on each piece — small, and the whole of the difference.
    expect(shaping.frontReport.swingDeg).toBeCloseTo(3.0, 0);
    expect(shaping.backReport.swingDeg).toBeCloseTo(2.9, 0);
  });

  it('swings the side-seam arc TOWARD the shoulder, so the armhole gets shorter', () => {
    expect(shaping.frontReport.armholeAfter).toBeLessThan(shaping.frontReport.armholeBefore);
    expect(shaping.backReport.armholeAfter).toBeLessThan(shaping.backReport.armholeBefore);
    // The blend redraws the curve rather than splicing it, so the loss is the
    // overlap and a little more. Reported, not engineered: 0.60 and 0.64 against 0.5.
    for (const r of [shaping.frontReport, shaping.backReport]) {
      const lost = r.armholeBefore - r.armholeAfter;
      expect(lost).toBeGreaterThan(ARMHOLE_OVERLAP);
      expect(lost).toBeLessThan(ARMHOLE_OVERLAP + 0.2);
    }
  });

  it('opens the back dart at the hem, which the book says in as many words', () => {
    // "The back dart opens at the hem." Before the swing it closed to nothing there.
    expect(shaping.backReport.dartOpensAtHem).toBeGreaterThan(1);
  });

  it('makes the front dart’s intake at the hem larger, likewise', () => {
    // "the front dart intake at the hem is larger" — it was 1.5, and the swing adds
    // the arc its near leg travels.
    expect(shaping.frontReport.dartOpensAtHem).toBeGreaterThan(1);
    // Before it: 1.5 measured square to the dart's own plumb centre line, which is
    // 1.62 measured along the sloping hem — the intake is the former.
    const legs = frontDartLegs(p);
    expect(legs.farHem.x - legs.nearHem.x).toBeCloseTo(1.5, 10);
  });
});
