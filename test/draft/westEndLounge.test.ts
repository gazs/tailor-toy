/**
 * The West End S.B. Lounge Jacket — MTOC Diagram 71, pp. 267–268.
 *
 * The generic suites (`registry`, `allowances`, `outlines`, `figures`) already cover this
 * draft with nothing new said. What is here is what is **specific to this page**: the one
 * scale and where it parts from Ch X's, the book's own waist check, the inch of drape at
 * the underarm and the arithmetic that proved it, the armhole's two stated extrema, and
 * the two readings the plate settled.
 */

import { describe, expect, it } from 'vitest';
import {
  JACKET_EXAMPLE_MEASURES,
  JACKET_SEAM_ALLOWANCE,
  deriveJacket,
  validateJacket,
} from '../../src/draft/jacketMeasures';
import { draftJacket } from '../../src/draft/mtoc/loungeJacket';
import { jacketEase } from '../../src/draft/mtoc/loungeJacketPieces';
import { lapelMeasures } from '../../src/draft/lapel';
import {
  WEST_END_EXAMPLE_MEASURES,
  DART_SUPPRESSION,
  SCYE_BASE_ABOVE_CHEST,
  STEP,
  draftWestEnd,
  frontDart,
  pocketMouth,
  underArmDart,
} from '../../src/draft/mtoc/westEndLounge';
import { draftWestEndPieces, westEndEase } from '../../src/draft/mtoc/westEndLoungePieces';
import { westEndBreaks } from '../../src/draft/mtoc/westEndLoungeJoins';
import { dist } from '../../src/draft/bookGeometry';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';

const m = WEST_END_EXAMPLE_MEASURES;
const p = draftWestEnd(m).points;

/** An edge as a polyline, for the corner and length checks. */
function flatten(path: { start: { x: number; y: number }; segments: readonly any[] }): { x: number; y: number }[] {
  const q: { x: number; y: number }[] = [path.start];
  let from = path.start;
  for (const s of path.segments) {
    if (s.kind === 'line') q.push(s.to);
    else {
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const u = 1 - t;
        q.push({
          x: u ** 3 * from.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t ** 3 * s.to.x,
          y: u ** 3 * from.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t ** 3 * s.to.y,
        });
      }
    }
    from = s.to;
  }
  return q;
}

const lengthOf = (path: { start: any; segments: readonly any[] }): number => {
  const q = flatten(path);
  let len = 0;
  for (let i = 1; i < q.length; i++) len += dist(q[i - 1]!, q[i]!);
  return len;
};

describe('the scale', () => {
  it('is the CHEST scale — the page calls ½ chest "working" — and both are 18in at 36in', () => {
    expect(deriveJacket(m).chestScale).toBeCloseTo(18, 10);
    // Ch X's working scale, ⅓ chest + 6in, at the same chest. Nothing printed on p. 267
    // can tell the two apart here, which is the trap `jacketMeasures.ts` sets out.
    expect(deriveJacket(m).workingScale).toBeCloseTo(18, 10);
  });

  it('parts from Ch X\'s working scale at 44in, so taking "working" at face value would be wrong there', () => {
    const big = { ...m, chest: 44 };
    expect(deriveJacket(big).chestScale).toBeCloseTo(22, 10);
    expect(deriveJacket(big).workingScale).toBeCloseTo(20.667, 3);
    // Every figure this page takes off the scale would land over an inch out at 44in if a
    // reading had carried Ch X's scale across.
    const here = draftWestEnd(big).points;
    expect(here['6']!.x).toBeCloseTo(22 / 6 + 0.25, 10);
    expect(here['16']!.x - here['BS1']!.x).toBeCloseTo((22 * 2) / 3, 10);
  });
});

describe('the waist', () => {
  it('closes the page\'s own check — 2x→14 plus 22→24 is ½ waist plus 3in', () => {
    const ease = westEndEase(m);
    expect(ease.waistCheckTarget).toBeCloseTo(19, 10);
    // A third of an inch over, on the book's own figures, which is the check passing.
    expect(ease.waistCheck).toBeCloseTo(19.294, 3);
    expect(Math.abs(ease.waistCheck - ease.waistCheckTarget)).toBeLessThan(0.4);
  });

  it('does NOT depend on 14, though the sentence reads as if it would', () => {
    // 22 is drafted 1⅛in in front of 14, so the 14s cancel: the check is 24 − 2x − 1⅛
    // whatever 14 is. Worth pinning, because it was misread here as settling the ⅙ at 14
    // and it settles 2x, 24 and the 1⅛ instead.
    const moved = draftWestEnd({ ...m, waist: 44 });
    const shifted =
      moved.points['14']!.x - moved.points['2x']!.x + (moved.points['24']!.x - moved.points['22']!.x);
    expect(shifted).toBeCloseTo(westEndEase(m).waistCheck, 10);
  });

  it('reads 14 as ⅙ of the waist and not ⅓, which the PLATE settles', () => {
    expect(p['14']!.x - p['2x']!.x).toBeCloseTo(32 / 6 + 1, 10);
    // The rejected reading, kept as a number rather than as a sentence: at ⅓ waist the
    // back's side seam lands within ¾in of the under-arm dart's own guide line at the
    // waist, and 22 — 1⅛in in front of it — lands past it. No coat does either.
    const asThird = p['2x']!.x + 32 / 3 + 1;
    expect(p['B']!.x - asThird).toBeLessThan(0.75);
    expect(asThird + 1.125).toBeGreaterThan(p['B']!.x);
    // Where the ⅙ reading puts it: five inches of back behind the dart, which is a back.
    expect(p['B']!.x - p['14']!.x).toBeGreaterThan(5);
  });
});

describe('the inch of drape under the arm', () => {
  it('is ¾in from 13 to A plus the ¼in "step", which is the "nearly 1in" the page names', () => {
    expect(p['A']!.x - p['13']!.x).toBeCloseTo(0.75, 10);
    expect(p['SS']!.x - p['A']!.x).toBeCloseTo(STEP, 10);
    // The page: "The top of the forepart side-seam will overlap that of the back to the
    // extent of nearly 1″." The forepart's side seam starts at 13 and the back's at the
    // step beyond A, so the two pieces OVERLAP by this inch on the paper.
    expect(p['SS']!.x - p['13']!.x).toBeCloseTo(1, 10);
  });

  it('keeps 13, A and the step all on one level, so the armhole crosses the seam level', () => {
    expect(p['A']!.y).toBeCloseTo(p['13']!.y, 10);
    expect(p['SS']!.y).toBeCloseTo(p['13']!.y, 10);
  });

  it('leaves the two side seams very nearly the same length, with the drape not shared out as ease', () => {
    const { edges } = draftWestEndPieces(m);
    const back = lengthOf(edges['back side seam']!);
    const fore = lengthOf(edges['forepart side seam']!);
    // The two run between the same two heights — the back flaring off the step, plumb
    // into the waist and out again over the seat to 15; the forepart plumb through 10
    // and in to a bottom ¾in behind the back's, the two crossing mid-thigh. What this
    // pins is that nothing equalises them: the inch at the top is the drape, named by
    // the page, and it is not ease to be shared out along the seam.
    expect(Math.abs(back - fore)).toBeLessThan(0.35);
  });
});

describe('the armhole', () => {
  it('puts its base ⅛in above the chest line, which is where the page puts it', () => {
    expect(p['SB']!.y - p['1']!.y).toBeCloseTo(SCYE_BASE_ABOVE_CHEST, 10);
  });

  it('runs level at that base, because a curve at its own lowest point does', () => {
    const q = flatten(draftWestEndPieces(m).edges['front scye']!);
    // The lowest sample on the whole run is the base, and its neighbours are level with it.
    let lo = 0;
    for (let i = 1; i < q.length; i++) if (q[i]!.y < q[lo]!.y) lo = i;
    expect(q[lo]!.y).toBeCloseTo(p['SB']!.y, 2);
    expect(Math.abs(q[lo + 1]!.y - q[lo - 1]!.y)).toBeLessThan(0.02);
  });

  it('is furthest forward at its front station, within the flat the plate draws there', () => {
    // The drawn armhole is frontmost within 0.04in over the 0.7in above 21's height; the
    // faired run's frontmost point is within 0.05in of SF's x, and SF is on the run.
    const q = flatten(draftWestEndPieces(m).edges['front scye']!);
    let front = 0;
    for (let i = 1; i < q.length; i++) if (q[i]!.x > q[front]!.x) front = i;
    expect(q[front]!.x - p['SF']!.x).toBeGreaterThanOrEqual(0);
    expect(q[front]!.x - p['SF']!.x).toBeLessThan(0.05);
    expect(q.some((s) => dist(s, p['SF']!) < 0.02)).toBe(true);
  });

  it('draws the front edge as one convex line into the hem: one-signed curvature, no step on the comb', () => {
    // A front edge below the break is a belly tightening into one round and running out
    // onto the hem. A spline through every knot of the follower's walk drew its jitter as
    // two curvature bumps inside the round; faired through every eighth knot it bowed the
    // other way 25in down. Four knots chosen from the shape draw it with one peak.
    // Combed at a twentieth of an inch: the round turns on 1.4in of radius, and at a tenth
    // the comb's own sampling across it reads as a step.
    const runs = curvatureCombRuns(draftWestEndPieces(m).edges['front edge']!, { spacing: 0.05 });
    expect(worstCurvatureJump(runs)).toBeLessThan(0.04);
    const signs = new Set(runs.flat().map((q) => q.curvature).filter((k) => Math.abs(k) > 0.005).map(Math.sign));
    expect([...signs].length).toBe(1);
  });

  it('is one fair curve from 20 to SE: no curvature step on the comb', () => {
    // Three clothoids with a tangent pinned at SF and at SB stepped 0.48 and 0.36/in there.
    expect(worstCurvatureJump(curvatureCombRuns(draftWestEndPieces(m).edges['front scye']!, { spacing: 0.1 }))).toBeLessThan(0.05);
  });

  it('carries the back neck straight across the centre back, which is a mirror join', () => {
    // And the seam is NOT plumb here, so "square to it" is not "level" — the back neck's
    // start tangent is built off the seam's own direction, and this is the check that says so.
    expect(Math.abs(westEndBreaks(m).centreBackSeam)).toBeLessThan(0.5);
  });

  it('crosses the shoulder seam without a kink a sleeve would find', () => {
    expect(Math.abs(westEndBreaks(m).shoulderSeam)).toBeLessThan(12);
  });

  it('measures about 18in on the drafted lines, which is a 36in chest\'s armhole', () => {
    const { edges } = draftWestEndPieces(m);
    const round =
      lengthOf(edges['back scye']!) + lengthOf(edges['back step']!) + lengthOf(edges['front scye']!);
    expect(round).toBeGreaterThan(15);
    expect(round).toBeLessThan(21);
  });
});

describe('the shoulders', () => {
  it('draft the forepart\'s ½in shorter than the back\'s, as the page says', () => {
    const back = dist(p['7']!, p['12']!);
    const fore = dist(p['NP']!, p['20']!);
    // Not exactly ½in: 20 is then dropped ⅛in square below the guide, which lengthens the
    // straight run from the neck point by a hair. The page's figure is the length ALONG
    // the guide, and the drop comes after it.
    expect(back - fore).toBeGreaterThan(0.45);
    expect(back - fore).toBeLessThan(0.5);
  });

  it('sets 12 by producing the 7→11 line, which is what makes "Join 7–12" one line and not two', () => {
    const a = { x: p['11']!.x - p['7']!.x, y: p['11']!.y - p['7']!.y };
    const b = { x: p['12']!.x - p['11']!.x, y: p['12']!.y - p['11']!.y };
    const cross = a.x * b.y - a.y * b.x;
    expect(Math.abs(cross)).toBeLessThan(1e-9);
    expect(Math.hypot(b.x, b.y)).toBeCloseTo(0.75, 10);
  });
});

describe('the finished garment', () => {
  it('finishes at Diagram 15\'s own chest ease, because 18 is Diagram 15\'s own figure', () => {
    // The chapter's convention, worked on ONE side and doubled — `jacketEaseOf`. 18 is
    // "½ chest plus 2¾" here as 22 is there, so both coats come to body + 2 × (2¾ − ¼ − ¼).
    const ease = westEndEase(m);
    expect(ease.chest).toBeCloseTo(2 * (20.75 - 2 * JACKET_SEAM_ALLOWANCE), 6);
    expect(ease.chestEase).toBeCloseTo(4.5, 6);
    expect(ease.chestEase).toBeCloseTo(jacketEase(JACKET_EXAMPLE_MEASURES).chestEase, 6);
  });

  it('quotes a CONSTRUCTION at the chest, and the drape means the cloth is an inch a side over it', () => {
    // The chapter quotes centre back to centre line; Diagram 15's step is exactly the two
    // turnings, so there its two pieces' sewing lines sum to the same figure. Here the
    // forepart's side seam starts an inch BEHIND the back's — the pieces overlap — so the
    // cloth carries that inch a side over the quoted span.
    const overlap = p['SS']!.x - p['13']!.x;
    expect(overlap).toBeCloseTo(1, 10);
    expect(westEndEase(m).chest + 2 * overlap).toBeCloseTo(42.5, 6);
  });

  it('takes the side-seam gap out of the WAIST, because the page\'s own check does', () => {
    // "measuring from 2x to 14 on the back, placing this amount on 24 and measuring to 22"
    // steps over the inch and an eighth between the two side seams. Counting it as cloth
    // put 2¼in on the finished waist.
    const ease = westEndEase(m);
    expect(ease.waist).toBeCloseTo(2 * (ease.waistCheck - 2 * DART_SUPPRESSION - 2 * JACKET_SEAM_ALLOWANCE), 6);
    expect(ease.waistEase).toBeGreaterThan(3);
    expect(ease.waistEase).toBeLessThan(5);
  });

  it('takes ⅜in out at each dart, as printed, and hands the figure back in the same sentence', () => {
    expect(underArmDart(p).width).toBeCloseTo(DART_SUPPRESSION, 10);
    expect(frontDart(p).width).toBeCloseTo(DART_SUPPRESSION, 10);
  });

  it('puts the front dart 2¼in in front of B at the waist, and angles both darts as the tailor set them', () => {
    // "locate the front dart at 2¼″ forward from B" names the dart's line AT THE WAIST,
    // and "Square down from 16 to B, as a guide for the front of under-arm dart" puts
    // the under-arm dart's front leg on the guide there. Both axes lean: the under-arm
    // dart is angled to SB and the front dart points towards the chest, so the waist
    // crossing is interpolated on each axis rather than read off the belly.
    const atWaist = (d: { tipUp: { x: number; y: number }; tipDown: { x: number; y: number } }): number => {
      const t = (p['2']!.y - d.tipDown.y) / (d.tipUp.y - d.tipDown.y);
      return d.tipDown.x + (d.tipUp.x - d.tipDown.x) * t;
    };
    expect(atWaist(frontDart(p))).toBeCloseTo(p['B']!.x + 2.25, 10);
    expect(atWaist(underArmDart(p)) + underArmDart(p).width / 2).toBeCloseTo(p['B']!.x, 10);
    // The angles themselves: the under-arm dart's axis produced reaches SB, and the
    // front dart's leans forward going up.
    const ua = underArmDart(p);
    const t = (p['SB']!.y - ua.tipDown.y) / (ua.tipUp.y - ua.tipDown.y);
    expect(ua.tipDown.x + (ua.tipUp.x - ua.tipDown.x) * t).toBeCloseTo(p['SB']!.x, 10);
    const fd = frontDart(p);
    expect(fd.tipUp.x).toBeGreaterThan(fd.tipDown.x);
  });

  it('dies both darts on the pocket mouth, so moving the pocket moves them', () => {
    const { back, front } = pocketMouth(p);
    const slope = (front.y - back.y) / (front.x - back.x);
    for (const dart of [underArmDart(p), frontDart(p)]) {
      expect(dart.tipDown.y).toBeCloseTo(back.y + (dart.tipDown.x - back.x) * slope, 6);
      expect(dart.tipDown.x).toBeGreaterThan(back.x);
      expect(dart.tipDown.x).toBeLessThan(front.x);
    }
  });
});

describe('the back seam', () => {
  it('turns at 2x and runs back toward the construction line to the bottom, the flare the plate draws', () => {
    // "Through 2x to the bottom" names the run's stations, not one ruled line: produced,
    // the 0→2x line would land 1.28in out at the hem, and the drawn seam ends at 0.52,
    // back at every row from the waist down. Drafted first as the line produced, then
    // plumb like Diagram 15's 5→6; the tailor: "the center back seam on this flares out
    // a little."
    expect(p['2x']!.x - p['BSB']!.x).toBeCloseTo(0.15, 10);
    expect(p['BSB']!.y).toBeCloseTo(p['3']!.y, 10);
    // And 15 follows the seam, being measured from it: the back hem stays the printed 7in.
    expect(p['15']!.x - p['BSB']!.x).toBeCloseTo(7, 10);
  });

  it('is net, because the page says "it is seamed in the mark"', () => {
    const { rings } = draftWestEndPieces(m);
    const spine = rings['back']!.stretches.at(-1)!;
    expect(spine.by).toBe(0);
  });
});

describe('the measures', () => {
  it('reject a coat shorter than its own waist', () => {
    expect(validateJacket({ ...m, fullLength: 16 })).not.toEqual([]);
  });

  it('do NOT reject a chest smaller than the waist — MTOC\'s corpulent chapter works one', () => {
    expect(validateJacket({ ...m, chest: 48, waist: 52 })).toEqual([]);
  });
});

/**
 * The lapel, which the page shapes with one guide and one drop and nothing else — so what
 * pins it is the ENGRAVING, and the engraving is unusually good here: it draws the crease
 * line, and both that line and the lapel's top edge are straight to a hundredth of an inch
 * over their whole length.
 */
describe('the lapel', () => {
  const l = draftWestEndPieces(m).lapel;
  const measured = lapelMeasures(l);

  it('creases from the front edge, not from the centre line — a crease foot is ON the edge it folds', () => {
    // `lapel.ts`: "the crease, foot first — where the front edge leaves it". Drafted from
    // the top button on the CENTRE line instead, the fold is described across a lapel this
    // coat does not have: 5¼in wide, with the notch 7⁄16in off the crease.
    expect(l.crease[0]!.x).toBeCloseTo(p['FE']!.x, 10);
    expect(l.crease[0]!.x).toBeGreaterThan(p['24']!.x);
    expect(l.crease[1]!.y).toBeCloseTo(p['NP']!.y, 10);
  });

  it('ends the collar 1⅝in back from the lapel point on the straight edge', () => {
    expect(dist(l.point, l.notch)).toBeCloseTo(1.625, 8);
    expect(dist(p.LN, l.notch) + 1.625).toBeCloseTo(dist(p.LN, l.point), 8);
    expect(measured.notchOff).toBeGreaterThan(0.5);
    expect(measured.notchOff).toBeLessThan(measured.width);
  });

  it('comes to a width Diagram 15 would recognise — 4⅛in against its stated 4in', () => {
    expect(measured.width).toBeGreaterThan(3.5);
    expect(measured.width).toBeLessThan(4.75);
  });

  it('draws its top edge straight from the gorge corner to the step, as the plate does', () => {
    // The drawn edge is a straight line to 0.006in over three inches, and where it stops
    // being one is where LN is. Both ends are pinned as spans off the neck point.
    expect(p['LN']!.x - p['NP']!.x).toBeCloseTo(2.68, 6);
    expect(p['NP']!.y - p['LN']!.y).toBeCloseTo(2.07, 6);
  });

  it('bellies the lapel edge, which every other English lapel here does too', () => {
    // Drawn straight from the step to the break, this edge was half an inch inside the
    // engraving at its fullest, and `lapelBellyAt` was declared as a slider and read by
    // nothing.
    const chordAt = (y: number) => p['LS']!.x + ((p['FE']!.x - p['LS']!.x) * (y - p['LS']!.y)) / (p['FE']!.y - p['LS']!.y);
    expect(p['LB']!.x - chordAt(p['LB']!.y)).toBeCloseTo(0.5, 6);
  });
});

/**
 * The tailor, on the first write-up of this page: *"the west end lounge is just another
 * variation of the same, it will fit the same body, and it has the same points. some
 * details are just exaggerated differently."*
 *
 * That is what this block pins. It is the reason the two coats share `JacketMeasures`, and
 * it is the check that catches an edit here pulling them apart.
 */
describe('against Diagram 15, on the same body', () => {
  const L = draftJacket(JACKET_EXAMPLE_MEASURES).points;

  it('takes the same measures, differing only where the page says so', () => {
    expect(m.chest).toBe(JACKET_EXAMPLE_MEASURES.chest);
    expect(m.waist).toBe(JACKET_EXAMPLE_MEASURES.waist);
    expect(m.xBack).toBe(JACKET_EXAMPLE_MEASURES.xBack);
    expect(m.fullLength).toBe(JACKET_EXAMPLE_MEASURES.fullLength);
    // The waist is worn half an inch lower on this model, and the seat half an inch bigger.
    expect(m.naturalWaist - JACKET_EXAMPLE_MEASURES.naturalWaist).toBeCloseTo(0.5, 10);
  });

  it('lands the back neck on Diagram 15\'s to the hundredth of an inch', () => {
    expect(p['6']!.x).toBeCloseTo(L['7']!.x, 10);
    expect(p['7']!.x).toBeCloseTo(L['8']!.x, 10);
    expect(p['7']!.y).toBeCloseTo(L['8']!.y, 10);
  });

  it('puts every corresponding point within half an inch of Diagram 15\'s ACROSS the draft', () => {
    // Across only. The heights are where this page does its exaggerating — a deeper scye
    // carries everything on and below the chest line half an inch down — and those are
    // pinned one test below, as amounts rather than as a tolerance.
    const pairs: [string, keyof typeof L, keyof typeof p][] = [
      ['across-back line', '10', '4'],
      ['shoulder-height line', '9', '5'],
      ['shoulder slope point', '15', '11'],
      ['back shoulder end', '16', '12'],
      ['the underarm station on 8\'s vertical (D71\'s forepart side-seam top)', '17', '13'],
      ['end of the back scye (D15 steps to its side seam here)', '18', 'A'],
      ['forepart shoulder point', '26', '20'],
      ['front neck point', '24', 'NP'],
      ['centre line', '22', '18'],
    ];
    const out: string[] = [];
    for (const [role, a, b] of pairs) {
      const d = Math.abs(p[b]!.x - L[a]!.x);
      if (d > 0.45) out.push(`${role}: D15 ${a} to D71 ${b} is ${d.toFixed(2)}in apart across`);
    }
    expect(out).toEqual([]);
  });

  it('measures its two front stations from the BACK SEAM, where Diagram 15 measures from the construction line', () => {
    // Which is the whole of why the centre line lands 0.42in forward of Diagram 15's 22 on
    // the same figure — "½ chest plus 2¾″" from the seam rather than from 1. This page's
    // back seam has already left the construction line by the chest line; Diagram 15's runs
    // plumb from 0 to 1, so there is nothing to distinguish for it.
    expect(p['18']!.x - p['BS1']!.x).toBeCloseTo(L['22']!.x - L['1']!.x, 10);
    expect(p['BS1']!.x).toBeCloseTo(0.419, 3);
    expect(L['1']!.x).toBeCloseTo(0, 10);
  });

  it('cuts the four things the page exaggerates, and only those', () => {
    // A deeper scye,
    expect(-p['1']!.y - -L['1']!.y).toBeCloseTo(0.5, 10);
    // a waist a quarter inch lower (½in of tape, less the ¼in Diagram 15 adds to its own),
    expect(-p['2']!.y - -L['2']!.y).toBeCloseTo(0.25, 10);
    // a coat half an inch shorter on the same tape,
    expect(-p['3']!.y - -L['4']!.y).toBeCloseTo(-0.5, 10);
    // and a back seam suppressed ¾in where Diagram 15 takes ½in.
    expect(p['2x']!.x).toBeCloseTo(0.75, 10);
    expect(L['5']!.x).toBeCloseTo(0.5, 10);
  });

  it('is the DRAPE that has no counterpart in Diagram 15', () => {
    // Both books make the same ¼in step at the top of the back side seam — the seam
    // allowance made visible beyond the armhole's end. What Diagram 15 does not have is
    // the ¾in from 13 to A underneath it: here the forepart's own side-seam top at 13
    // stands a whole inch behind the back's, the two pieces overlapping — cloth doubled
    // over the blade, not allowance shown.
    expect(L['18']!.x - L['17']!.x).toBeCloseTo(0.25, 10);
    expect(p['SS']!.x - p['13']!.x).toBeCloseTo(1, 10);
  });
});
