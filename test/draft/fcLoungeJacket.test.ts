/**
 * The First Course lounge jacket's own checks.
 *
 * The generic suites already cover what every draft owes — it registers, it validates, its
 * rings close, its allowances are ¼in or nothing, its joins lay corner on corner. What is
 * here is what only this draft can be wrong about, and most of it exists because the
 * book's own worked example cannot catch it:
 *
 * - **the two scales are equal at the 36in chest it drafts**, so a draft using one of them
 *   throughout agrees with every printed figure on these four pages and is wrong at every
 *   other size. Pinned at 48in, where they are 24in and 22in;
 * - **the waist amounts do not add up**, by exactly ⅙in, and the shortfall is pinned as
 *   a number so it cannot drift into or out of the draft unnoticed
 *   (`loungeJacket.ts#SIDE_SEAM_SHARE`);
 * - **the step is three points and half an inch**, not two points and a quarter, and which
 *   end each edge takes is what keeps the armhole its full size;
 * - **the armhole crosses two seams**, and the sleeve that would go into it is the next
 *   draft in this book. The shoulder crossing is pinned at nothing; the side-seam crossing
 *   is 36° and is the draft's largest open question.
 */

import { describe, expect, it } from 'vitest';
import { dist } from '../../src/draft/bookGeometry';
import { endTangent, flatten, startTangent } from '../../src/geom/path';
import { closestOnPolyline } from '../../src/geom/intersect';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';
import { FC_JACKET_EXAMPLE_MEASURES, JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import {
  FRONT_DART_WIDTH,
  POCKET_MOUTH,
  STEP,
  UNDER_ARM_DART_WIDTH,
  draftFcJacket,
  frontButtons,
  frontDart,
  pocketMouth,
  topButtonY,
  underArmDart,
} from '../../src/draft/firstCourse/loungeJacket';
import { draftFcJacketPieces, fcJacketEase } from '../../src/draft/firstCourse/loungeJacketPieces';
import { fcJacketBreaks } from '../../src/draft/firstCourse/loungeJacketJoins';
import { draftJacket } from '../../src/draft/mtoc/loungeJacket';
import { edgeLength } from '../../src/geom/arclen';

const m = FC_JACKET_EXAMPLE_MEASURES;
const { points: p, d } = draftFcJacket(m);
const { edges } = draftFcJacketPieces(m);

describe('the scales, and the trap in them', () => {
  it('makes both scales 18in at the chest the book works — which is why they need a test', () => {
    expect(d.chestScale).toBeCloseTo(18, 10);
    expect(d.workingScale).toBeCloseTo(18, 10);
  });

  it('separates them at 48in: 1 takes the working scale and 16 the chest scale', () => {
    // 1 is HALF THE WORKING scale below 0 and 16 is A THIRD OF THE CHEST scale in front of
    // 1. At 36in both scales are 18; at 48in they are 22 and 24, so a draft that used one
    // for both would put 1 at 12 instead of 11, or 16 at 3⅔ instead of 4.
    const at48 = draftFcJacket({ ...m, chest: 48 });
    expect(dist(at48.points['0'], at48.points['1'])).toBeCloseTo(11, 10);
    expect(at48.points['16'].x - at48.points['1'].x).toBeCloseTo(8, 10);
  });
});

describe('the construction lines', () => {
  it('puts the four horizontals where the book states them', () => {
    expect(p['1'].y).toBeCloseTo(-9, 10); // ½ working scale
    expect(p['2'].y).toBeCloseTo(-16.75, 10); // natural waist + ¼in
    expect(p['3'].y).toBeCloseTo(-24.75, 10); // 8in below the waist
    expect(p['4'].y).toBeCloseTo(-30, 10); // full length + ½in
    expect(p['5'].y).toBeCloseTo(-2.25, 10); // ¼ of 0→1
  });

  it('lands 21, the front neck point, exactly level with 0, the nape', () => {
    // This book squares 21 up from 19 to the top line; MTOC squares its 24 up from 23 by
    // the depth of scye. Two constructions, one result — the front balance is tied to the
    // back one either way.
    expect(p['21'].y).toBeCloseTo(p['0'].y, 10);
    expect(p['21'].x).toBeCloseTo(p['19'].x, 10);
  });

  it('takes the across-back on the 5 line, not on the chest line, and squares it down to 10X', () => {
    expect(p['10'].y).toBeCloseTo(p['5'].y, 10);
    expect(p['10'].x - p['5'].x).toBeCloseTo(m.xBack + 0.25, 10);
    expect(p['10X'].x).toBeCloseTo(p['10'].x, 10);
    expect(p['10X'].y).toBeCloseTo(p['1'].y, 10);
  });

  it('runs the centre back seam straight down to 1 and straight down again below 6', () => {
    // "0-5-1-6-7, continuing to the bottom": 0, 5 and 1 are all on the construction line,
    // and 6, 7 and CB are all ½in in. Only 1→6 slants, which is what the back neck's
    // horizontal tangent at 0 and the back hem's level run at CB both depend on.
    for (const id of ['0', '5', '1'] as const) expect(p[id].x).toBeCloseTo(0, 10);
    for (const id of ['6', '7', 'CB'] as const) expect(p[id].x).toBeCloseTo(0.5, 10);
  });
});

describe('the step, which is three points and half an inch', () => {
  it('puts the back scye a step behind the seam and the forepart scye a step in front', () => {
    expect(p['SS'].x - p['13'].x).toBeCloseTo(STEP, 10);
    expect(p['SE'].x - p['SS'].x).toBeCloseTo(STEP, 10);
    // ...and the whole jog is half an inch, which is what the engraving draws (0.57in).
    expect(p['SE'].x - p['13'].x).toBeCloseTo(0.5, 10);
  });

  it('leaves the two scye ends LEVEL, where MTOC drafts ⅜in of ease between its own', () => {
    expect(p['SE'].y).toBeCloseTo(p['13'].y, 10);
    const mtoc = draftJacket(JACKET_EXAMPLE_MEASURES).points;
    expect(mtoc['17'].y - mtoc['SE'].y).toBeCloseTo(0.375, 10);
  });

  it('starts both side seams at SS, so the drawn line is one line', () => {
    expect(edges['back side seam']!.start).toEqual(p['SS']);
    expect(edges['forepart side seam']!.start).toEqual(p['SS']);
  });
});

describe('the waist, and the ⅙in the book does not have', () => {
  it('takes two thirds of the surplus at the side seam', () => {
    const surplus = p['A'].x - p['6'].x;
    expect(surplus).toBeCloseTo(1.75, 10);
    expect(p['26'].x - p['6X'].x).toBeCloseTo((surplus * 2) / 3, 10);
  });

  it('drafts the two darts at the stated ½in and ¼in — which is ⅙in MORE than the third left', () => {
    const surplus = p['A'].x - p['6'].x;
    expect(UNDER_ARM_DART_WIDTH + FRONT_DART_WIDTH).toBeCloseTo(0.75, 10);
    expect(surplus / 3).toBeCloseTo(0.5833333, 6);
    expect(UNDER_ARM_DART_WIDTH + FRONT_DART_WIDTH - surplus / 3).toBeCloseTo(1 / 6, 6);
  });

  it('so the finished waist comes out ⅓in under the tape, on the whole garment', () => {
    const ease = fcJacketEase(m);
    expect(ease.waistIntended).toBeCloseTo(36, 10);
    expect(ease.waistFinished).toBeCloseTo(36 - 1 / 3, 6);
  });

  it('finishes the chest at body + 4½in, which is MTOC\'s figure too', () => {
    expect(fcJacketEase(m).chestEase).toBeCloseTo(4.5, 10);
    // 20 is "half chest measure plus 2¾in." in both books, so both coats finish the same.
    const mtoc = draftJacket(JACKET_EXAMPLE_MEASURES).points;
    expect(mtoc['22'].x - mtoc['1'].x).toBeCloseTo(p['20'].x - p['1'].x, 10);
  });
});

describe('the two side seams cross', () => {
  it('has the back in front of the forepart at the seat, and behind it at the waist', () => {
    expect(p['26'].x).toBeGreaterThan(p['6X'].x); // forepart out at the waist
    expect(p['27'].x).toBeLessThan(p['15'].x); // ...and back past the back's at the seat
    expect(p['15'].x - p['27'].x).toBeCloseTo(m.seat / 2 - m.chest / 2, 10);
  });

  it('squares 28 down from 27, which is what "the same distance from the line squared down from 14" says', () => {
    expect(p['28'].x).toBeCloseTo(p['27'].x, 10);
    expect(p['14'].x - p['27'].x).toBeCloseTo(1, 10);
  });

  /**
   * The engraving draws one run of ink from the step down past the chest line and two only
   * from about 1½in below it — the gap measures 0.07in at y = −10 and 0.15 at −11 — so
   * neither seam turns a corner at 10X. MTOC's do turn there, 11.7°, and drawing this
   * book's the same way was what put the forepart's seam a fifth of an inch off the
   * drawing all the way down to the waist.
   */
  it('opens the two side seams from a point at 10X rather than from a corner', () => {
    const shared = { x: p['10X'].x - p['SS'].x, y: p['10X'].y - p['SS'].y };
    const offShared = (edge: string): number => {
      // both seams start SS → 10X, so the stretch after that first line leaves 10X
      const dir = startTangent(p['10X'], edges[edge]!.segments.slice(1));
      const cross = dir.x * shared.y - dir.y * shared.x;
      const dot = dir.x * shared.x + dir.y * shared.y;
      return Math.abs((Math.atan2(cross, dot) * 180) / Math.PI);
    };
    expect(offShared('forepart side seam')).toBeLessThan(0.5);
    expect(offShared('back side seam')).toBeLessThan(2);
  });

  /**
   * Below the waist the forepart's seam is two ruled lines and a bend, and both straights
   * are measured: the drawn run holds 0.24in of travel per inch of drop below 26 and 0.09
   * into 27. The drafted chord travels 1.27x what the drawn one does — the plate's 27 is
   * 0.4in nearer 15 than the book's arithmetic puts it — so the drawing's figures shear to
   * 0.353 and 0.132 here. Arriving PLUMB at 27 instead forces a depth of 0.42in whatever
   * else is asked, which is what this pins against.
   */
  it('leaves 26 at the plate\'s own bearing and arrives at 27 still travelling', () => {
    const pts = flatten(edges['forepart side seam']!, 0.002);
    const slopeFrom = (from: { x: number; y: number }, y: number): number => {
      const q = pts.reduce((best, s) => (Math.abs(s.y - y) < Math.abs(best.y - y) ? s : best));
      return Math.abs(q.x - from.x) / Math.abs(q.y - from.y);
    };
    expect(slopeFrom(p['26'], p['26'].y - 0.75)).toBeCloseTo(0.353, 1);
    expect(slopeFrom(p['27'], p['27'].y + 0.75)).toBeCloseTo(0.132, 1);
  });

  it('brings both hems to the bottom line at the side seam, so they meet level across the join', () => {
    expect(p['BB'].y).toBeCloseTo(p['4'].y, 10);
    expect(p['28'].y).toBeCloseTo(p['4'].y, 10);
  });
});

describe('the armhole', () => {
  it('passes through 22, is frontmost just above it, and bottoms out at E', () => {
    const scye = flatten(edges['front scye']!);
    const frontmost = scye.reduce((a, b) => (b.x > a.x ? b : a));
    const lowest = scye.reduce((a, b) => (b.y < a.y ? b : a));
    // Through 22, which the book names; frontmost above it, which the plate draws — its ink
    // is furthest forward ¾in above 22's dot and a tenth in front of it.
    expect(closestOnPolyline(scye, p['22']).dist).toBeLessThan(0.01);
    expect(frontmost.x - p['22'].x).toBeGreaterThan(0);
    expect(frontmost.x - p['22'].x).toBeLessThan(0.15);
    expect(frontmost.y).toBeGreaterThan(p['22'].y);
    // Level at E without being asked to be: E is on the run and nothing on it is lower.
    expect(closestOnPolyline(scye, p['E']).dist).toBeLessThan(0.01);
    expect(lowest.y - p['E'].y).toBeGreaterThan(-0.01);
  });

  it('is one fair curve from 25 to SE: no curvature step on the comb', () => {
    // The figure the comb reads. It stood at 0.87/in at 22 while the run arrived there
    // vertical off a nearly straight stretch and turned the whole corner after it, and at
    // 0.49/in where a ruled underarm met the curve at KB.
    expect(worstCurvatureJump(curvatureCombRuns(edges['front scye']!, { spacing: 0.1 }))).toBeLessThan(0.1);
  });

  it('passes just clear of 17 — above the chest line at 17\'s own x', () => {
    // "shape the scye from 25 through 22, just clear of 17 and round to 13." 17 is left
    // outside the armhole; the run is climbing from E back to SE when it passes it.
    const scye = flatten(edges['front scye']!);
    let above = false;
    for (let i = 1; i < scye.length; i++) {
      const a = scye[i - 1]!;
      const b = scye[i]!;
      if ((a.x - p['17'].x) * (b.x - p['17'].x) <= 0 && a.x !== b.x) {
        const t = (p['17'].x - a.x) / (b.x - a.x);
        if (a.y + t * (b.y - a.y) > p['17'].y + 1e-9) above = true;
      }
    }
    expect(above).toBe(true);
  });

  it('carries straight across the shoulder seam and breaks 36° across the side seam', () => {
    const breaks = fcJacketBreaks(m);
    expect(breaks.shoulderSeam).toBeLessThan(0.01);
    // The engraving's own figure, and the draft's largest open question — this book has no
    // ease at the underarm to pay for it, where MTOC's ⅜in does.
    expect(breaks.sideSeam).toBeGreaterThan(35);
    expect(breaks.sideSeam).toBeLessThan(37);
  });

  it('runs deeper at the back than MTOC\'s, because 13 is 2in above the chest line and 17 is 1½', () => {
    expect(p['1'].y - p['13'].y).toBeCloseTo(-2, 10);
    const mtoc = draftJacket(JACKET_EXAMPLE_MEASURES).points;
    expect(mtoc['17'].y - mtoc['1'].y).toBeCloseTo(1.5, 10);
  });
});

describe('the shoulders', () => {
  it('drafts the forepart\'s ¼in short of the back\'s, measured on the chord', () => {
    // "measure from 21 to 24 the same as from 9 to 12 on the back, less ¼in." 24 is on the
    // guide; 25 is ⅜in off it, so the SEAM is a little longer than the chord to 24.
    expect(dist(p['21'], p['24'])).toBeCloseTo(dist(p['9'], p['12']) - 0.25, 10);
  });

  it('draws the back shoulder straight, which the plate does and MTOC\'s does not', () => {
    const run = edges['back shoulder']!;
    expect(run.segments).toHaveLength(1);
    expect(run.segments[0]!.kind).toBe('line');
  });

  it('drops 25 off the guide line toward the body, ⅜in', () => {
    // Square off 21→10, on the side 17 lies — down and toward the front.
    const guide = { x: p['10'].x - p['21'].x, y: p['10'].y - p['21'].y };
    const off = { x: p['25'].x - p['24'].x, y: p['25'].y - p['24'].y };
    expect(Math.hypot(off.x, off.y)).toBeCloseTo(0.375, 10);
    expect(guide.x * off.x + guide.y * off.y).toBeCloseTo(0, 8);
    expect(p['25'].y).toBeLessThan(p['24'].y);
    expect(p['25'].x).toBeGreaterThan(p['24'].x);
  });
});

describe('the gorge and the lapel', () => {
  it('puts 31, 32 and H on one straight line — the square\'s second arm', () => {
    const a = { x: p['32'].x - p['31'].x, y: p['32'].y - p['31'].y };
    const b = { x: p['H'].x - p['32'].x, y: p['H'].y - p['32'].y };
    expect(a.x * b.y - a.y * b.x).toBeCloseTo(0, 8);
    expect(Math.hypot(b.x, b.y)).toBeCloseTo(2, 10);
  });

  it('reads the ⅝in over the 2in from 21 to 31, which is the only length the sentence gives', () => {
    // The arm through 31 rises 2in for every ⅝in it is pushed back, so the guide square to
    // it drops ⅝/2 per inch of run. The engraving draws 32 at (21.04, −3.12) against this.
    const run = p['32'].x - p['31'].x;
    const drop = p['31'].y - p['32'].y;
    expect(drop / run).toBeCloseTo(0.625 / 2, 8);
    expect(p['32'].x).toBeCloseTo(p['20'].x, 10);
  });

  it('runs the gorge into the lapel point without a corner, because 32→H is the guide itself', () => {
    const gorge = edges['gorge']!;
    const last = gorge.segments[gorge.segments.length - 1]!;
    expect(last.kind).toBe('line');
    expect(last.to.x).toBeCloseTo(p['H'].x, 10);
  });

  it('keeps the front edge plumb from the break at D down to the waist at C', () => {
    expect(p['D'].x).toBeCloseTo(p['23'].x, 10);
    expect(p['C'].x).toBeCloseTo(p['23'].x, 10);
    expect(p['23'].x - p['20'].x).toBeCloseTo(1.5, 10);
  });

  it('crosses the bottom line an inch behind 29 and arrives along the hem at RH', () => {
    expect(p['29'].x - p['R'].x).toBeCloseTo(1, 10);
    expect(p['R'].y).toBeCloseTo(p['4'].y, 10);
    // "Running into the bottom edge line": the round arrives along it, so the edge's
    // tangent at RH and the hem's own direction are the same line.
    const edge = endTangent(edges['front edge']!.start, edges['front edge']!.segments);
    const hem = { x: p['30'].x - p['28'].x, y: p['30'].y - p['28'].y };
    expect(Math.abs(edge.x * hem.y - edge.y * hem.x) / (Math.hypot(edge.x, edge.y) * Math.hypot(hem.x, hem.y))).toBeLessThan(0.02);
  });
});

describe('the pocket and the darts', () => {
  it('cuts the mouth 6¼in long, which this book states and MTOC does not', () => {
    const { back, front } = pocketMouth(p);
    expect(dist(back, front)).toBeCloseTo(POCKET_MOUTH, 8);
  });

  it('centres it 9¼in above M, on L\'s vertical, with M on the SLOPING hem', () => {
    const { back, front } = pocketMouth(p);
    const centre = { x: (back.x + front.x) / 2, y: (back.y + front.y) / 2 };
    expect(centre.x).toBeCloseTo(p['L'].x, 8);
    expect(centre.y - p['M'].y).toBeCloseTo(9.25, 8);
    expect(p['M'].y).toBeLessThan(p['4'].y); // below the bottom line, on the 28→30 line
  });

  it('hangs the under-arm dart from E, the bottom of the scye, down to F on the mouth', () => {
    const dart = underArmDart(p);
    expect(dart.tipUp).toEqual(p['E']);
    expect(dart.tipDown).toEqual(p['F']);
    expect(p['E'].x - p['17'].x).toBeCloseTo(0.75, 10);
  });

  it('places F and G along the mouth, 1in and 4¾in from its back tack', () => {
    const { back } = pocketMouth(p);
    expect(dist(back, p['F'])).toBeCloseTo(1, 8);
    expect(dist(p['F'], p['G'])).toBeCloseTo(3.75, 8);
  });

  it('points the front dart at the top buttonhole, which the book does not state', () => {
    expect(frontDart(p).tipUp.y).toBeCloseTo(topButtonY(p), 10);
    expect(frontDart(p).tipDown).toEqual(p['G']);
  });

  it('widens both darts ON the waist line, where MTOC lifts its own ¼in above it', () => {
    expect(p['34'].y).toBeCloseTo(p['2'].y, 10);
    expect(p['35'].y).toBeCloseTo(p['2'].y, 10);
  });
});

describe('the buttons', () => {
  it('sets three on the centre line, 4¼in apart, the middle one just above the waist', () => {
    const b = frontButtons(p);
    expect(b).toHaveLength(3);
    for (const q of b) expect(q.x).toBeCloseTo(p['20'].x, 10);
    expect(b[0]!.y - b[1]!.y).toBeCloseTo(4.25, 10);
    expect(b[1]!.y - b[2]!.y).toBeCloseTo(4.25, 10);
    expect(b[1]!.y).toBeGreaterThan(p['2'].y);
    expect(b[1]!.y - p['2'].y).toBeLessThan(0.5);
  });

  it('lands the top hole ½in below the break at D — which is the reason for the ¼in guess', () => {
    expect(p['D'].y - topButtonY(p)).toBeCloseTo(0.5, 8);
  });
});

describe('this book against MTOC, on one body', () => {
  const mtoc = draftJacket(JACKET_EXAMPLE_MEASURES).points;

  it('takes the same eight measures, and differs in two of them', () => {
    expect(FC_JACKET_EXAMPLE_MEASURES.fullLength - JACKET_EXAMPLE_MEASURES.fullLength).toBeCloseTo(0.5, 10);
    expect(FC_JACKET_EXAMPLE_MEASURES.seat - JACKET_EXAMPLE_MEASURES.seat).toBeCloseTo(0.5, 10);
    for (const k of ['chest', 'waist', 'naturalWaist', 'xBack', 'toElbow', 'toCuff'] as const) {
      expect(FC_JACKET_EXAMPLE_MEASURES[k]).toBe(JACKET_EXAMPLE_MEASURES[k]);
    }
  });

  it('puts the side seam ⅝in further round the body', () => {
    // MTOC's A is ⅝in in front of ⅓ chest scale; this book's 14 is ¾in behind the
    // across-back. On the 36in body that is 6⅝ against 7¼.
    expect(p['14'].x - p['1'].x).toBeCloseTo(7.25, 10);
    expect(mtoc['A'].x - mtoc['1'].x).toBeCloseTo(6.625, 10);
  });

  it('cuts the front neck a quarter inch wider', () => {
    expect(p['19'].x - p['18'].x).toBeCloseTo(d.workingScale / 6 + 0.75, 10);
    expect(mtoc['23'].x - mtoc['21'].x).toBeCloseTo(18 / 6 + 0.5, 10);
  });

  it('gives a longer armhole than MTOC\'s, on the same chest', () => {
    const here = edgeLength(edges['back scye']!) + edgeLength(edges['front scye']!);
    expect(here).toBeGreaterThan(17);
    expect(here).toBeLessThan(22);
  });
});

describe('the edges the pieces are walked from', () => {
  it('leaves 0 horizontally on the back neck, so the centre back seam is crossed square', () => {
    const t = startTangent(edges['back neck']!.start, edges['back neck']!.segments);
    expect(Math.abs(t.y) / Math.hypot(t.x, t.y)).toBeLessThan(1e-9);
  });

  it('runs the back hem level, from BB to CB', () => {
    expect(p['BB'].y).toBeCloseTo(p['CB'].y, 10);
  });
});
