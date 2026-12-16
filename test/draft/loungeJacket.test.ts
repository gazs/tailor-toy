/**
 * The Lounge Jacket — MTOC Diagram 15, pp. 95–97.
 *
 * The generic suites (`registry`, `allowances`, `outlines`) already cover this draft with
 * nothing new said. What is here is what is **specific to this jacket**: the two scales'
 * divergence, the waist amounts that add up exactly, the plate — which on this page is
 * evidence rather than decoration — the armhole across its two seams, and the figure at 7
 * that the plate and a second book between them corrected.
 */

import { describe, expect, it } from 'vitest';
import {
  JACKET_EXAMPLE_MEASURES,
  JACKET_SEAM_ALLOWANCE,
  deriveJacket,
  validateJacket,
} from '../../src/draft/jacketMeasures';
import {
  draftJacket,
  FORE_SCYE_BELOW_STEP,
  frontDart,
  pocketMouth,
  underArmDart,
} from '../../src/draft/mtoc/loungeJacket';
import { draftJacketPieces, jacketEase, scyeLength } from '../../src/draft/mtoc/loungeJacketPieces';
import { jacketBreaks } from '../../src/draft/mtoc/loungeJacketJoins';
import { frontEdgeFromPlate, sideSeamFromPlate } from '../../src/draft/mtoc/loungeJacketFromPlate';
import trace from '../../docs/sources/mtoc/lounge-jacket/front-edge-trace.json';
import sideTrace from '../../docs/sources/mtoc/lounge-jacket/side-seam-trace.json';
import { dist } from '../../src/draft/bookGeometry';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';
import { edgeLength } from '../../src/geom/arclen';

const m = JACKET_EXAMPLE_MEASURES;

/**
 * The tightest radius anywhere on an edge, by walking it and measuring the turn per inch.
 * Coarse — a finite difference across a knot reads a little tight — which is the safe way
 * round for a floor test.
 */
/** An edge as a polyline, for the corner checks. */
function flattenEdge(path: { start: { x: number; y: number }; segments: readonly any[] }): { x: number; y: number }[] {
  const q: { x: number; y: number }[] = [path.start];
  let from = path.start;
  for (const s of path.segments) {
    if (s.kind === 'line') q.push(s.to);
    else {
      for (let i = 1; i <= 30; i++) {
        const t = i / 30;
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

function minRadius(path: { start: { x: number; y: number }; segments: readonly any[] }): number {
  const q: { x: number; y: number }[] = [path.start];
  let from = path.start;
  for (const s of path.segments) {
    if (s.kind === 'line') q.push(s.to);
    else {
      for (let i = 1; i <= 60; i++) {
        const t = i / 60;
        const u = 1 - t;
        q.push({
          x: u ** 3 * from.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t ** 3 * s.to.x,
          y: u ** 3 * from.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t ** 3 * s.to.y,
        });
      }
    }
    from = s.to;
  }
  let worst = Infinity;
  for (let i = 2; i < q.length; i++) {
    const a = q[i - 2]!, b = q[i - 1]!, c = q[i]!;
    let dt = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    const s = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y)) / 2;
    if (s > 1e-6 && Math.abs(dt) > 1e-9) worst = Math.min(worst, s / Math.abs(dt));
  }
  return worst;
}
const { points: p } = draftJacket(m);

describe('the two scales', () => {
  it('are equal at the 36in chest the book works, which is why the printed example cannot check them', () => {
    const d = deriveJacket(m);
    expect(d.chestScale).toBeCloseTo(18, 9);
    expect(d.workingScale).toBeCloseTo(18, 9);
  });

  // The check that fails if a draft quietly used one scale for both. It passes at 36in
  // however wrong the code is, so it has to be run at another size.
  it('diverge at 44in, so an instruction naming the wrong one lands in the wrong place', () => {
    const d = deriveJacket({ ...m, chest: 44 });
    expect(d.chestScale).toBeCloseTo(22, 9);
    expect(d.workingScale).toBeCloseTo(20 + 2 / 3, 9);
  });

  it('put 1 on the WORKING scale and 11 on the CHEST scale, which only shows at 44in', () => {
    // A whole body rather than the example's chest swapped out: F is now placed by making the
    // two side seams the same length, so resolving the points builds both of them, and a 44in
    // chest against the example's 36in waist asks the forepart's seam to travel 1.5in forward
    // in under four — which the shaper refuses, by name. That refusal is worth having; it is
    // not what this test is about.
    const big = draftJacket({ ...m, chest: 44, waist: 38, seat: 45 }).points;
    // 1 is half the working scale below 0; 11 is a third of the chest scale in front of 1.
    expect(-big['1'].y).toBeCloseTo((20 + 2 / 3) / 2, 9);
    expect(big['11'].x - big['1'].x).toBeCloseTo(22 / 3, 9);
  });
});

describe('the waist', () => {
  /**
   * **The strongest single check on this draft.** It depends on 22, 32, E, both darts and
   * the side-seam suppression at once, and it comes to ½ waist + 2in *exactly* — which is
   * what settled the fraction at E, printed as a blot in both scans, as ⅔ rather than ⅗
   * or ⅘.
   */
  it('comes to exactly half the waist plus 2in once the surplus is taken out', () => {
    const drafted = p['30'].x - p['5'].x;
    const sideSeam = p['33'].x - p['B'].x;
    const left = drafted - sideSeam - underArmDart(p).width - frontDart(p).width;
    expect(left).toBeCloseTo(m.waist / 2 + 2, 9);
  });

  it('splits the surplus two-thirds to the side seam and one-third to the under-arm dart', () => {
    const surplus = p['30'].x - p['32'].x;
    expect(p['33'].x - p['B'].x).toBeCloseTo((surplus * 2) / 3, 9);
    expect(underArmDart(p).width).toBeCloseTo(surplus / 3, 9);
  });

  /**
   * *"This dart should never be suppressed more than ¾″"*, with a NOTE saying what to do
   * instead. At the book's own figures it lands under the cap, which is the book agreeing
   * with itself.
   */
  it('leaves the under-arm dart inside the book\'s own ¾in cap', () => {
    expect(underArmDart(p).width).toBeLessThan(0.75);
  });
});

describe('the finished garment', () => {
  it('measures 4½in over the chest and 3in over the waist', () => {
    const ease = jacketEase(m);
    expect(ease.chestFinished).toBeCloseTo(40.5, 9);
    expect(ease.chestEase).toBeCloseTo(4.5, 9);
    expect(ease.waistFinished).toBeCloseTo(35, 9);
    expect(ease.waistEase).toBeCloseTo(3, 9);
  });

  /**
   * The centre back is **net**, and this draft says so where the waistcoat had to argue
   * it: *"12 from 1 is the x-back measure plus one seam (the centre back seam is sewn in
   * the mark)"*. The consequence is that 12 sits a quarter inch further out than the body
   * measure, and that is the only place the two can be told apart.
   */
  it('drafts the back one seam wider than the x-back, because the centre back is sewn in the mark', () => {
    expect(p['12'].x - p['1'].x).toBeCloseTo(m.xBack + JACKET_SEAM_ALLOWANCE, 9);
  });
});

describe('the armhole', () => {
  /**
   * **The shoulder seam is sewn edge to edge, so the armhole has to cross it smoothly** or
   * there is a corner in the finished garment. Left to the curve fitter it came out at
   * 21.3°; the front scye's tangent at 26 is now carried across the join from the back's at
   * 16, through the sewn transform.
   */
  it('runs straight on across the shoulder seam', () => {
    expect(Math.abs(jacketBreaks(m).shoulderSeam)).toBeLessThan(0.05);
  });

  /**
   * **The side seam is not, and the ⅜in of ease is why.** The back's scye ends ⅜in along the
   * seam from the forepart's, and *"the extra length on the back … is eased-in to the
   * forepart"* — that ⅜in is the maker blending the two ends with an iron. The engraving
   * draws the difference plainly: its forepart scye leaves the step sweeping down and
   * forward at about 40° off plumb where the back's arrives 5.7° off it.
   *
   * Pinning them equal *does* give 0° on the paper, and it gives an armhole that dips to the
   * chest line at 20 and climbs 1⅛in back to the underarm almost plumb — a **beak**, which
   * is not what the book draws. Kept as a bound rather than a floor: 20°–40° is the
   * drawing's, and anything much outside it means a tangent has moved.
   */
  it('leaves the underarm break to the ⅜in of ease, as the engraving does', () => {
    const side = Math.abs(jacketBreaks(m).sideSeam);
    expect(side).toBeGreaterThan(20);
    expect(side).toBeLessThan(40);
  });

  it('carries the back neck straight across the centre back, which is a mirror join', () => {
    expect(Math.abs(jacketBreaks(m).centreBackSeam)).toBeLessThan(0.05);
  });

  /** The figure the sleeve will be drafted against. Pinned so a shaping change is visible. */
  it('measures about 17⅓in on the drafted lines', () => {
    const scye = scyeLength(m);
    expect(scye.total).toBeCloseTo(17.34, 1);
  });

  /**
   * **What a sleeve actually cares about, and what only a comb can see.**
   *
   * An armhole is tightest at the **underarm** and gentle everywhere else. Circles fitted
   * to the drawn one give 4½in of radius at 27 easing to 1.84in through the bottom-front
   * corner, and it closes up only at the end. Running the scye plumb through 27 — the
   * extremum rule, over-read — put a **0.47in** radius right at the front of the scye
   * instead: tightest exactly where the drawing is gentlest, and easing into the corner
   * where the drawing tightens. Nothing in the point table, the ease arithmetic or the
   * join angles could see it. And five clothoids with a tangent pinned at every named point
   * stepped 0.47/in in curvature at 27, SB and 20 — the saw the comb is for.
   *
   * Two floors and a ceiling: nowhere tighter than 0.85in at all, the front-of-scye corner
   * specifically no tighter than 1.1in, and no curvature step over 0.05/in anywhere.
   */
  it('keeps the armhole off a kink, keeps the front of the scye gentle, and is one fair curve', () => {
    const { edges } = draftJacketPieces(m);
    expect(minRadius(edges['back scye']!)).toBeGreaterThan(0.85);
    expect(minRadius(edges['front scye']!)).toBeGreaterThan(0.85);
    // The front-of-scye corner alone — the segments from 27 round to 20.
    const front = edges['front scye']!;
    const ends = (id: '27' | '20'): number => front.segments.findIndex((s) => dist(s.to, p[id]) < 1e-6);
    const [i27, i20] = [ends('27'), ends('20')];
    expect(i27).toBeGreaterThan(-1);
    expect(i20).toBeGreaterThan(i27);
    const corner = { start: front.segments[i27]!.to, segments: front.segments.slice(i27 + 1, i20 + 1) };
    expect(minRadius(corner as never)).toBeGreaterThan(1.1);
    expect(worstCurvatureJump(curvatureCombRuns(front, { spacing: 0.1 }))).toBeLessThan(0.05);
  });

  /**
   * *"…on to ⅜″ below the 'step' on the back at 18"*, and p. 97: *"The extra length on the
   * back between 18 and the balance mark is eased-in to the forepart."* So the two halves
   * are drafted ⅜in apart along the seam on purpose.
   */
  it('leaves the forepart\'s end ⅜in below the back\'s, which is the ease', () => {
    expect(p['18'].y - p['SE'].y).toBeCloseTo(0.375, 9);
    expect(p['SE'].x - p['18'].x).toBeCloseTo(JACKET_SEAM_ALLOWANCE, 9);
  });
});

describe('the seams that are sewn to each other', () => {
  it('draft the back shoulder longer than the forepart\'s, which is what a shoulder wants', () => {
    const { edges } = draftJacketPieces(m);
    const back = edgeLength(edges['back shoulder']!);
    const fore = edgeLength(edges['forepart shoulder']!);
    expect(back).toBeGreaterThan(fore);
    // "25 from 24 is the same as from 8 to 16, less ¼″", taken as the chord.
    expect(dist(p['24'], p['25'])).toBeCloseTo(dist(p['8'], p['16']) - 0.25, 9);
  });

  it('draft the back side seam longer than the forepart\'s, by about the ⅜in of ease', () => {
    const { edges } = draftJacketPieces(m);
    const back = edgeLength(edges['back side seam']!);
    const fore = edgeLength(edges['forepart side seam']!);
    expect(back - fore).toBeGreaterThan(0.1);
    expect(back - fore).toBeLessThan(0.6);
  });
});

describe('the front edge, lifted off the engraving', () => {
  /**
   * The tailor: *"lift the shape of the line it draws from 41 all the way to M. use the
   * illustration itself as a shaper; it might not be 1:1 accurate but surely you can deform
   * it proportionally to fit?"* So the run has to **land on the draft's own 41 and M**, to
   * the last decimal — that is what the deformation is for, and if an anchor is ever added
   * or moved this is what says whether it still does.
   */
  it('starts on the draft\'s own 41 and ends on the hem line at RD', () => {
    const segs = frontEdgeFromPlate((id) => p[id]);
    const end = segs[segs.length - 1]!.to;
    expect(end.x).toBeCloseTo(p['RD'].x, 9);
    expect(end.y).toBeCloseTo(p['RD'].y, 9);
    // ...and RD is ON the line from F to 35, which is where the run is cut.
    const t = (p['RD'].x - p['F'].x) / (p['35'].x - p['F'].x);
    expect(p['RD'].y).toBeCloseTo(p['F'].y + (p['35'].y - p['F'].y) * t, 9);
  });

  /**
   * **The hem is straight, and the plate agrees once its own drift is allowed for**: traced
   * from M leftward the engraved hem runs 0.065in below the F–35 line and stays there,
   * parallel. So the drawn curve is used only where it leaves that line. Registered on 41
   * and M and drawn all the way, it wandered 0.18in below the line around M — the tailor:
   * *"there is a lot of wobbling between RD and M."*
   */
  it('leaves the hem straight from F to RD', () => {
    const { edges } = draftJacketPieces(m);
    expect(edges['forepart hem']!.segments).toHaveLength(1);
    expect(edges['forepart hem']!.segments[0]!.kind).toBe('line');
  });

  /**
   * **The check that would have caught the loop**, and it costs a line: an edge's length
   * against the span it is supposed to run over. For one commit the hem ran F → RD while
   * the traced curve still began at M five inches behind it, so the outline doubled back
   * along itself — a flat sliver with no area, which closes, contains correctly and combs
   * clean. `docs/mistakes.md` §27.
   */
  it('gives every edge a length that matches the span it runs over', () => {
    const { edges } = draftJacketPieces(m);
    const span = (a: string, b: string) => dist(p[a as never] as never, p[b as never] as never);
    for (const [name, from, to] of [
      ['forepart hem', 'F', 'RD'],
      ['back hem', 'C', '6'],
      ['forepart shoulder', '24', '26'],
      ['lapel top', 'LN', 'LP'],
    ] as const) {
      const len = edgeLength(edges[name]!);
      expect(len).toBeGreaterThanOrEqual(span(from, to) - 1e-9);
      expect(len).toBeLessThan(span(from, to) * 1.15 + 0.05);
    }
  });

  /**
   * The deformation is a **proportional squeeze and nothing else** — x and y scaled
   * independently between anchors, no rotation and no shear. The two scales are the plate's
   * own error, so if either ever strays far from 1 the frame has moved, not the drawing.
   */
  it('deforms the trace by about a percent and a half, which is the plate\'s own error', () => {
    const a = trace.anchors as unknown as Record<string, number[]>;
    const sx = (p['41'].x - p['M'].x) / (a['41']![0]! - a['M']![0]!);
    const sy = (p['41'].y - p['M'].y) / (a['41']![1]! - a['M']![1]!);
    expect(sx).toBeCloseTo(0.979, 2);
    expect(sy).toBeCloseTo(0.992, 2);
  });

  /**
   * And it carries the drawing's own round: about a 1.77in radius, against the **1.75 the
   * ink itself turns on** — measured off `raw` at 0.35in spacing — and half an inch easier
   * than the 1.257in on the tailor's own Front Edge Curve shaper.
   *
   * The bound is the ink's figure now rather than the interpolant's. It read 1.5 while the
   * run was fifteen knots drawn Catmull-Rom, which is two errors cancelling: the knots were
   * 1.7in apart on a bend of 1.7in radius, too coarse to carry it, and Catmull-Rom
   * overshoots a bend it cannot resolve. Drawn C2 the same fifteen knots slackened to 2.05;
   * walked again at twenty-five they come out at 1.77.
   */
  it('carries the drawing\'s round, near the radius the ink turns on', () => {
    const { edges } = draftJacketPieces(m);
    expect(minRadius(edges['front edge']!)).toBeGreaterThan(1.5);
    expect(minRadius(edges['front edge']!)).toBeLessThan(2.0);
  });
});

describe('the forepart side seam, lifted off the engraving', () => {
  /**
   * **Three anchors, and the middle one is the point of them.** 34 is *"the difference
   * between the ½ chest and ½ seat measures"* — the one place the seat measure enters this
   * draft — so the run has to pass through it exactly while the drawing supplies the shape
   * either side. The anchor is the point on the traced LINE nearest 34's dot rather than the
   * dot, which the drawn line misses by 0.076in; and the knots are resampled in two
   * stretches meeting there, so 34 is a knot rather than a point the curve passes near.
   */
  it('passes through F, 34 and 33 exactly', () => {
    const segs = sideSeamFromPlate((id) => p[id]);   // 33 -> 34 -> F
    expect(segs[segs.length - 1]!.to.x).toBeCloseTo(p['F'].x, 9);
    expect(segs[segs.length - 1]!.to.y).toBeCloseTo(p['F'].y, 9);
    // 34 is a knot of the run, so it appears as some segment's endpoint.
    const on34 = segs.some((sg) => Math.hypot(sg.to.x - p['34'].x, sg.to.y - p['34'].y) < 1e-9);
    expect(on34).toBe(true);
    const a = sideTrace.anchors as unknown as Record<string, number[]>;
    expect(a['34']).toBeDefined();
  });

  /**
   * **The seam turns twice below the balance mark, and both turns are on marked points.**
   *
   * 33 is 0.209in in front of the line the two side seams share, so the forepart's edge has to
   * come forward to reach it and then go back again — the traced run leaves 33 leaning 13.8°.
   * Something has to turn. It turns at the balance mark, where the two seams part company
   * (11.7°), and at 33, the waist point (16.0°), and the stretch between them is straight, as
   * the engraving draws it.
   *
   * The turn at 33 is the tailor's ruling, made on the two drawings side by side: *"i think
   * it's closer to B."* The alternative was a curve arriving in the traced run's own direction
   * — no turn at all, but standing 0.113in outside 33 an inch above the waist to do it.
   */
  it('turns only at the balance mark and at 33, and is never wider than 33', () => {
    const { edges } = draftJacketPieces(m);
    const pts = flattenEdge(edges['forepart side seam']!);
    const turn = (i: number): number => {
      const a2 = pts[i - 2]!, b2 = pts[i - 1]!, c2 = pts[i]!;
      let dt = Math.atan2(c2.y - b2.y, c2.x - b2.x) - Math.atan2(b2.y - a2.y, b2.x - a2.x);
      while (dt > Math.PI) dt -= 2 * Math.PI;
      while (dt < -Math.PI) dt += 2 * Math.PI;
      return (Math.abs(dt) * 180) / Math.PI;
    };
    const near = (q: { x: number; y: number }, id: 'BM' | '33'): boolean =>
      Math.hypot(q.x - p[id].x, q.y - p[id].y) < 0.05;
    let atBM = 0;
    let at33 = 0;
    let elsewhere = 0;
    for (let i = 2; i < pts.length; i++) {
      const q = pts[i - 1]!;
      if (near(q, 'BM')) atBM = Math.max(atBM, turn(i));
      else if (near(q, '33')) at33 = Math.max(at33, turn(i));
      else elsewhere = Math.max(elsewhere, turn(i));
    }
    expect(atBM).toBeGreaterThan(10);
    expect(atBM).toBeLessThan(13);
    expect(at33).toBeGreaterThan(14);
    expect(at33).toBeLessThan(18);
    expect(elsewhere).toBeLessThan(1);

    // Below the balance mark, where the seam is the forepart's own: nothing wider than 33.
    // (Above it the seam is the shared line down from the step, which starts wider.)
    for (const q of pts) if (q.y <= p['BM'].y) expect(q.x).toBeLessThan(p['33'].x + 1e-6);
  });

  /**
   * **The two edges are the same length below the balance mark**, which is the tailor's rule
   * and the reason F is where it is: *"they should have the same length."* Above the mark the
   * back is the longer, by the ⅜in drop the book eases in; below it they are stitched to each
   * other, so if they were not equal the hem would not meet itself at the side seam.
   *
   * The book never places F. This is what places it — 0.144in above the bottom line, where the
   * engraving draws it on the line and carries a 0.185in mismatch of its own.
   */
  it('makes the two side seams equal below the balance mark', () => {
    const { edges } = draftJacketPieces(m);
    const below = (name: string): number => {
      const q = flattenEdge(edges[name]!);
      let len = 0;
      let seen = false;
      for (let i = 1; i < q.length; i++) {
        if (!seen && q[i - 1]!.y <= p['BM'].y + 1e-9) seen = true;
        if (seen) len += Math.hypot(q[i]!.x - q[i - 1]!.x, q[i]!.y - q[i - 1]!.y);
      }
      return len;
    };
    // Four decimals, not more: the rule is solved on a 40-sample flattening of each cubic and
    // checked here on a 30-sample one, and the two disagree about a curve's length in the
    // fifth decimal. A ten-thousandth of an inch is a hundredth of a pencil line.
    expect(below('forepart side seam')).toBeCloseTo(below('back side seam'), 4);
    // ...and over the whole seam the back is longer by exactly the ⅜in drop at the step.
    const whole = (name: string): number => edgeLength(edges[name]!);
    const lean = Math.atan2(p['18'].x - p['12'].x, p['18'].y - p['12'].y);
    expect(whole('back side seam') - whole('forepart side seam')).toBeCloseTo(
      FORE_SCYE_BELOW_STEP / Math.cos(lean),
      4,
    );
  });
});

describe('the side seams above the balance mark', () => {
  /**
   * The tailor, on the engraving: *"notice the curve from B to 12, and the balance mark along
   * the way."* Three separate claims came out of that sentence and each one is a test.
   *
   * **One line, not one direction.** *"Shape the forepart side-seam, running flush with the
   * back from the top at 18 to a little below the chest line."* Flush read as a shared tangent
   * at the step lets the two seams drift 0.34in apart at the chest line and 0.7in by the
   * balance mark — two edges the engraving draws as a single line.
   */
  it('draws both side seams as one line down to the balance mark', () => {
    const { edges } = draftJacketPieces(m);
    const back = flattenEdge(edges['back side seam']!);
    const fore = flattenEdge(edges['forepart side seam']!);
    const across = (pts: { x: number; y: number }[], y: number): number => {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!, b = pts[i]!;
        if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
      }
      return NaN;
    };
    for (let y = p['SS'].y; y >= p['BM'].y; y -= 0.25) {
      expect(Math.abs(across(back, y) - across(fore, y))).toBeLessThan(1e-9);
    }
  });

  /**
   * **It passes through 12**, which is the back's width at the chest line — *"12 from 1 is the
   * x-back measure plus one seam"*. A seam that misses 12 misses the across-back measure, and
   * the engraving draws the line through 12's own dot.
   */
  it('passes the back side seam exactly through 12', () => {
    const { edges } = draftJacketPieces(m);
    const back = flattenEdge(edges['back side seam']!);
    // Point-to-SEGMENT, not to the nearest vertex: 12 sits in the middle of a straight
    // stretch, so there is no vertex within an inch and a half of it and a nearest-vertex
    // probe would report that instead. `docs/mistakes.md` §14.
    let worst = Infinity;
    for (let i = 1; i < back.length; i++) {
      const a = back[i - 1]!, b = back[i]!;
      const vx = b.x - a.x, vy = b.y - a.y;
      const len2 = vx * vx + vy * vy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p['12'].x - a.x) * vx + (p['12'].y - a.y) * vy) / len2));
      worst = Math.min(worst, Math.hypot(a.x + vx * t - p['12'].x, a.y + vy * t - p['12'].y));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  /**
   * **The balance mark is on both of them**, and on the straight part — which is what a
   * balance mark is for, and what lets one mark serve two pieces.
   */
  it('puts the balance mark on both seams', () => {
    const { edges } = draftJacketPieces(m);
    for (const name of ['back side seam', 'forepart side seam'] as const) {
      let worst = Infinity;
      for (const q of flattenEdge(edges[name]!)) worst = Math.min(worst, Math.hypot(q.x - p['BM'].x, q.y - p['BM'].y));
      expect(worst, name).toBeLessThan(1e-9);
    }
  });

  /**
   * And the ease is exactly the two runs' difference, because they are the same line and the
   * back's simply starts higher: *"The extra length on the back between 18 and the balance
   * mark is eased-in to the forepart."*
   *
   * It comes out at **0.380in** rather than ⅜in, and the difference is not slack: the ⅜in is
   * *"below the step"*, measured down the page, and the seam leans 9.5°, so ⅜in of drop is
   * 0.380in of seam.
   */
  it('makes the back\'s run to the balance mark the ⅜in drop longer', () => {
    const along = (a: { x: number; y: number }): number => Math.hypot(p['BM'].x - a.x, p['BM'].y - a.y);
    const lean = Math.atan2(p['18'].x - p['12'].x, p['18'].y - p['12'].y);
    expect(along(p['18']) - along(p['SS'])).toBeCloseTo(FORE_SCYE_BELOW_STEP / Math.cos(lean), 9);
    expect(along(p['18']) - along(p['SS'])).toBeCloseTo(0.38, 3);
  });
});

/** How far a point sits off the line the mouth runs on — signed distance, absolute. */
function offMouth(
  mouth: { back: { x: number; y: number }; front: { x: number; y: number } },
  q: { x: number; y: number },
): number {
  const dx = mouth.front.x - mouth.back.x;
  const dy = mouth.front.y - mouth.back.y;
  return Math.abs((q.x - mouth.back.x) * dy - (q.y - mouth.back.y) * dx) / Math.hypot(dx, dy);
}

describe('the two darts', () => {
  it('both die on the pocket mouth, so moving or tilting the pocket moves them', () => {
    const mouth = pocketMouth(p);
    for (const foot of [underArmDart(p).tipDown, frontDart(p).tipDown]) {
      expect(offMouth(mouth, foot)).toBeCloseTo(0, 9);
    }
    // The mouth runs parallel to the hem rather than level, so the two feet are NOT at
    // one height. Checking them at one height would pass for the wrong reason.
    expect(Math.abs(underArmDart(p).tipDown.y - frontDart(p).tipDown.y)).toBeGreaterThan(0.2);
  });

  it('are suppressed at the same height, ¼in above the waist line', () => {
    expect(p['38'].y).toBeCloseTo(p['2'].y + 0.25, 9);
    expect(p['39'].y).toBeCloseTo(p['2'].y + 0.25, 9);
  });

  /**
   * *"The front dart is located in line with 23"* — a direction, not a position. The
   * tailor: *"the dart is pointing to point 23."* Produced upward, its axis has to reach
   * 23, and the plate's own drawn centre line does so to within a dot's width.
   */
  it('aim the front dart at 23', () => {
    const dart = frontDart(p);
    const dx = dart.belly.x - dart.tipUp.x;
    const dy = dart.belly.y - dart.tipUp.y;
    const t = (p['23'].y - dart.tipUp.y) / dy;
    expect(dart.tipUp.x + dx * t).toBeCloseTo(p['23'].x, 6);
  });

  it('start the front dart at the top button\'s height', () => {
    expect(frontDart(p).tipUp.y).toBeCloseTo(p['41'].y, 9);
  });
});

describe('against the engraving', () => {
  /**
   * **This plate measures true**, which no other English one in this repo does — see
   * `loungeJacket.ts`'s header for the frame and the nine spans that prove it. So these
   * are a real check rather than a gesture, and the tolerance is a quarter inch rather
   * than the ⅜in the waistcoat's plate is worth.
   */
  const drawn: Array<[string, number, number]> = [
    ['1 -> 11', p['11'].x - p['1'].x, 5.85],
    ['11 -> 20', p['20'].x - p['11'].x, 4.57],
    ['21 -> 23', p['23'].x - p['21'].x, 3.57],
    ['1 -> 22', p['22'].x - p['1'].x, 20.75],
    ['12 -> 17', p['17'].y - p['12'].y, 1.59],
    ['19 -> 34', p['19'].x - p['34'].x, 1.05],
    ['B -> 33', p['33'].x - p['B'].x, 1.16],
    ['22 -> 41', p['41'].x - p['22'].x, 1.53],
  ];
  for (const [name, got, want] of drawn) {
    it(`lands ${name} within a quarter inch of the drawing`, () => {
      expect(Math.abs(got - want)).toBeLessThan(0.25);
    });
  }

  /**
   * 7 was read off the page as ⅛ working scale and drafted at 2½in for a day. The tailor,
   * looking at the same line: *"7 is 1/6 scale plus 1/4. when you can't read something
   * clearly, try crossreferencing it with other similar drafts."* At ⅙ it lands 0.12in from
   * the drawing, where ⅛ was 0.63in off — and this plate's next-worst span is 0.20in.
   */
  it('lands 7 within an eighth of the drawing, which ⅛ working scale did not', () => {
    expect(p['7'].x).toBeCloseTo(3.25, 9);
    expect(Math.abs(p['7'].x - 3.13)).toBeLessThan(0.15);
  });

  /**
   * The consequence, and the check that would have caught the misreading without any
   * measuring at all: at ⅛ the forepart's shoulder point landed **behind** the bottom of
   * the scye, which no coat does.
   */
  it('puts the forepart shoulder point in front of the bottom of the scye', () => {
    expect(p['26'].x).toBeGreaterThan(p['20'].x);
  });
});

describe('the measures', () => {
  it('accept the book\'s own worked example', () => {
    expect(validateJacket(m)).toEqual([]);
  });

  it('reject a coat too short for its own seat line', () => {
    expect(validateJacket({ ...m, fullLength: 20 })).not.toEqual([]);
  });

  /**
   * No "chest must exceed waist" check, deliberately: MTOC's own corpulent chapter works a
   * 48in chest against a 52in waist. `docs/mistakes.md` §10, not made a third time.
   */
  it('accept a waist larger than the chest, which the trade drafts for', () => {
    expect(validateJacket({ ...m, waist: 44 })).toEqual([]);
  });
});
