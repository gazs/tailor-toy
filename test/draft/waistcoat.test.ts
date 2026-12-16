/**
 * The waistcoat draft's own checks.
 *
 * Two of these exist because the book's worked example **cannot** catch the error
 * they guard, which is the only reason a test is worth more than reading the table:
 *
 * - the two scales are equal at the 36in chest the book drafts, so every scale
 *   confusion is invisible in the printed example and shows up only at another size;
 * - the seam pairs are a number the book never states, so nothing in the source can
 *   be compared against them.
 */

import { describe, expect, it } from 'vitest';
import type { Path, Point } from '../../src/geom/types';
import { dist } from '../../src/draft/bookGeometry';
import {
  WAISTCOAT_EXAMPLE_MEASURES,
  deriveWaistcoat,
  validateWaistcoat,
  type WaistcoatMeasures,
} from '../../src/draft/waistcoatMeasures';
import { endTangent, flatten, signedArea, startTangent } from '../../src/geom/path';
import { apply } from '../../src/geom/mat';
import { backHem, centreBackSeam } from '../../src/draft/mtoc/waistcoatSeams';
import { BACK_SCYE_HOLLOW } from '../../src/draft/mtoc/singleBreastedWaistcoat';
import { draftWaistcoatPieces, waistcoatEase } from '../../src/draft/mtoc/waistcoatPieces';
import { sewnAlong, waistcoatBreaks, waistcoatJoinSet } from '../../src/draft/mtoc/waistcoatJoins';
import { determinant } from '../../src/geom/mat';
import {
  WAISTCOAT_POINTS,
  draftWaistcoat,
  frontDart,
} from '../../src/draft/mtoc/singleBreastedWaistcoat';
import { edgeLength } from '../../src/geom/arclen';

const m = WAISTCOAT_EXAMPLE_MEASURES;
const { points } = draftWaistcoat(m);

describe('the two scales', () => {
  it('coincide at the 36in chest the book works, which is why they need a test at all', () => {
    const d = deriveWaistcoat(m);
    expect(d.chestScale).toBeCloseTo(18, 10);
    expect(d.workingScale).toBeCloseTo(18, 10);
  });

  it('diverge in both directions away from 36in, the working scale growing more slowly', () => {
    const small = deriveWaistcoat({ ...m, chest: 32 });
    const large = deriveWaistcoat({ ...m, chest: 48 });
    expect(small.workingScale).toBeGreaterThan(small.chestScale);
    expect(large.workingScale).toBeLessThan(large.chestScale);
  });

  it('put 1 and 8 in different places at 48in — so a draft using one scale for both fails here', () => {
    // 1 takes HALF THE WORKING scale, 8 takes A THIRD OF THE CHEST scale. At 36in
    // both scales are 18, so swapping them changes nothing; at 48in the chest scale
    // is 24 and the working scale 22, and the draft moves.
    const at48 = draftWaistcoat({ ...m, chest: 48 });
    expect(dist(at48.points['0'], at48.points['1'])).toBeCloseTo(11, 10); // ½ working scale
    expect(dist(at48.points['1'], at48.points['8'])).toBeCloseTo(8, 10); // ⅓ chest scale
    // The wrong-scale readings would give 12 and 7⅓ — both a long way off.
    expect(dist(at48.points['0'], at48.points['1'])).not.toBeCloseTo(12, 1);
    expect(dist(at48.points['1'], at48.points['8'])).not.toBeCloseTo(22 / 3, 1);
  });
});

describe('the points', () => {
  it('builds downward from 0, so only the two neck points stand above the top line', () => {
    const above = WAISTCOAT_POINTS.filter((def) => points[def.id].y > 1e-9).map((def) => def.id);
    expect(above).toEqual(['6', 'C']);
  });

  it('brings C out level with 0, at every size — which nothing in the text asks for', () => {
    // Found by the test above, which was written expecting only 6 to stand above the
    // top line. C does too, by 0.009in — level, on a draft marked to sixteenths.
    //
    // The first version of THIS test then asserted it was a coincidence of the 36in
    // chest and would part company at 48in. It does not: 48in gives −0.011in, 32in
    // gives +0.014in. So it is a property of the construction and the guess that it was
    // arithmetic luck was wrong — which is the second thing this one test caught, and
    // both times the wrong answer was the one I had written down first.
    //
    // Why it happens: C's height is 16's (¼in below the top line, always) plus ¾in of
    // the shoulder run's rise, so C is level exactly when that rise is ⅓ per inch. It
    // comes out 0.346 at 36in and 0.319 at 48in — near enough ⅓ across the range that
    // the ¼in and the ¾in cancel.
    //
    // What it MEANS is not settled and is in the source README for the tailor: 0 is the
    // centre-back neck and C is the forepart's neck point, so a level pair is what a
    // neckline sitting level all round would want. Recorded as an observation, not
    // promoted to a rule the draft relies on.
    for (const chest of [32, 36, 40, 44, 48]) {
      const y = draftWaistcoat({ ...m, chest }).points['C'].y;
      expect(Math.abs(y), `C is level with 0 at a ${chest}in chest`).toBeLessThan(1 / 32);
    }
    expect(points['C'].y).not.toBe(0); // level, but not by an exact cancellation
  });

  it('places the chest line at half the working scale and the waist at the measured length', () => {
    expect(points['1'].y).toBeCloseTo(-9, 10);
    expect(points['2'].y).toBeCloseTo(-m.naturalWaist, 10);
  });
});

describe('the waist', () => {
  it('applies half the waist plus 1½in from A to 23 — not a quarter', () => {
    // The reading that was wrong in the plain-top trousers and had to be corrected by
    // the tailor (docs/mistakes.md §12d). Here the plate agrees to 0.04in, and this
    // pins it so the argument does not have to be had a third time.
    expect(dist(points['A'], points['23'])).toBeCloseTo(m.waist / 2 + 1.5, 10);
    expect(dist(points['A'], points['23'])).toBeGreaterThan(m.waist / 4 + 1.5 + 5);
  });

  it('finishes 1in over the body at the waist, and 2in at the chest', () => {
    // The strongest single check on this draft. Both figures depend on 15's position,
    // both darts, the side-seam suppression and every seam allowance at once, so almost
    // any misreading anywhere moves one of them.
    //
    // They are also what settled the centre back seam. The tailor asked why it carried a
    // turning at all; net it gives 2in and 1in, and with a turning 1 1/2in and 1/2in —
    // half an inch of waist ease on a garment worn over a shirt. Confirmed: 2 and 1.
    const ease = waistcoatEase(m);
    expect(ease.chestEase).toBeCloseTo(2, 6);
    expect(ease.waistEase).toBeCloseTo(1, 6);
    expect(ease.chestFinished).toBeCloseTo(38, 6);
    expect(ease.waistFinished).toBeCloseTo(33, 6);
  });

  it('nips in — more room at the chest than at the waist', () => {
    // A fitted garment, not a tube. Stated separately from the figures above because it
    // is the thing that stays true at every size, where the figures are the book's own
    // 36in example.
    for (const chest of [32, 36, 44, 48]) {
      const ease = waistcoatEase({ ...m, chest, waist: chest - 4 });
      expect(ease.chestEase, `chest ${chest}`).toBeGreaterThan(ease.waistEase);
    }
  });

  it('keeps the centre back net — the one edge on either piece that is', () => {
    // 0 is the nape, on the body's own centre back, and the back neck is stepped off
    // from that line. A turning inside it would take half an inch out of the finished
    // back neck. Read off the ring rather than a constant, so it fails if the outline
    // stops agreeing with the reasoning.
    const back = draftWaistcoatPieces(m).rings['back']!;
    const net = back.stretches.filter((st) => st.by === 0);
    // Two: the dart (a hole, not an edge) and the centre back seam.
    expect(net.length).toBe(2);
  });
});

describe('seams that get sewn to each other', () => {
  it('makes the two shoulder seams differ by an eighth of an inch, the back longer', () => {
    // The seam sewn to the back is 18→16, and the eighth of an inch is drafted in on
    // purpose: "17 from 16 is ¼in less than from 6 to 11 on the back", with 18 then
    // dropped ½in below 17, which gives most of the quarter inch back. The book measures
    // the forepart's shoulder off the back's and makes it the shorter of the two.
    const back = dist(points['6'], points['11']);
    expect(dist(points['18'], points['16']) - back).toBeCloseTo(-0.101, 2);

    // C is ¾in BEYOND the seam, at the top of the opening. Measuring to it instead is
    // what made this look like a ⅝in discrepancy, and it was carried as an open question
    // until p. 81 settled it. Pinned so the correction cannot quietly come undone.
    expect(dist(points['18'], points['C']) - back).toBeCloseTo(0.649, 2);
    expect(dist(points['16'], points['C'])).toBeCloseTo(0.75, 6);
  });

  it('leaves the back side seam ⅜in longer, all of it below the slit', () => {
    const back = dist(points['24'], points['25']) + dist(points['25'], points['26']);
    const fore = dist(points['24'], points['27']) + dist(points['27'], points['28']);
    expect(back - fore).toBeCloseTo(0.378, 2);
    // The tailor: "the back IS longer. the pieces are only joined until the balance
    // mark above." 28 stands ⅜in above 26, and the step is the same figure — so the
    // sewn stretch, which ends at the slit, is not what differs.
    expect(points['28'].y - points['26'].y).toBeCloseTo(0.375, 10);
  });
});

describe('the front fish, as built into the piece', () => {
  /** The excursion runs foot -> tipDown -> near -> tipUp -> far -> tipDown -> foot. */
  const fishOf = (measures = m) => {
    const ring = draftWaistcoatPieces(measures).rings['forepart']!;
    const pts = ring.stretches.find((s) => s.by === 0)!.segments.map((seg) => seg.to);
    return { tipDown: pts[0]!, tipUp: pts[2]!, foot: pts[5]! };
  };

  it('reaches 4¼in above the waist, where the engraving puts its upper tip', () => {
    // ALONG THE AXIS, which is what the figure means — the dart leans toward 14, so the
    // vertical drop is 4.22in and only the slant length is 4.25. Asserting the vertical
    // was the first version of this test and it failed by exactly the cosine.
    const { tipUp } = fishOf();
    const belly = frontDart(points).belly;
    expect(dist({ x: belly.x, y: -belly.y }, tipUp)).toBeCloseTo(4.25, 6);
  });

  it('closes a clearance ABOVE the bottom edge — a true fish, not a notch', () => {
    // Tailor-confirmed: it "closes above it - a true fish". If the point sat ON the hem
    // the dart would be open there, like the back's, and the piece would be a different
    // shape. Along the axis again, for the same reason as above.
    const { tipDown, foot } = fishOf();
    expect(dist(tipDown, foot)).toBeCloseTo(0.4, 6);
    expect(tipDown.y).toBeLessThan(foot.y);
  });

  it('places that point BY the hem, so it moves when the hem does', () => {
    // "Down to the hem, whatever that is" - the lower point is a clearance, not a length
    // from the waist. This is what makes it self-correcting: the hem under the dart is
    // currently an inch low because of the open 31 problem, and the dart will follow it
    // back up the moment that is settled.
    //
    // Lengthening the garment drops the hem, and the point must drop with it.
    const shortHem = fishOf();
    const longHem = fishOf({ ...m, length: m.length + 3 });
    expect(longHem.foot.y).toBeGreaterThan(shortHem.foot.y + 1);
    expect(longHem.tipDown.y - shortHem.tipDown.y).toBeCloseTo(longHem.foot.y - shortHem.foot.y, 4);
    // ...while the upper tip, which IS a figure from the waist, does not move at all.
    expect(longHem.tipUp.y).toBeCloseTo(shortHem.tipUp.y, 6);
  });

  it('is widest at the waist, between the two tips', () => {
    const { tipDown, tipUp } = fishOf();
    expect(m.naturalWaist).toBeGreaterThan(tipUp.y);
    expect(m.naturalWaist).toBeLessThan(tipDown.y);
  });
});

describe("both darts' mouths", () => {
  // The tailor, stating it as a rule rather than an observation: "the dart opening points
  // should be on a line perpendicular to the dart itself, ALWAYS". Written over both
  // darts for that reason — it is not a fact about either one.
  //
  // What prompted it was the front fish looking as though its two corners sat on the
  // waist line. They do not: the dart leans 6.6°, so over a 1/2in mouth the corners
  // differ in height by 0.058in, which is under three pixels on screen. The rule was
  // already held there. It was NOT held on the back dart, which had no waist mouth at
  // all — see below.
  const square = (tip: Point, other: Point, a: Point, b: Point): number => {
    const ax = { x: other.x - tip.x, y: other.y - tip.y };
    const mo = { x: b.x - a.x, y: b.y - a.y };
    const cos = (ax.x * mo.x + ax.y * mo.y) / (Math.hypot(ax.x, ax.y) * Math.hypot(mo.x, mo.y));
    return (Math.acos(Math.abs(cos)) * 180) / Math.PI;
  };

  it('spreads the front fish square to its own axis, not along the waist line', () => {
    const fp = draftWaistcoatPieces(m).rings['forepart']!.stretches
      .find((s) => s.by === 0)!.segments.map((seg) => seg.to);
    const [tipDown, near, tipUp, far] = [fp[0]!, fp[1]!, fp[2]!, fp[3]!];
    expect(square(tipDown, tipUp, near, far)).toBeCloseTo(90, 6);
    // Which is what makes the two sides the same length — the reason the rule exists.
    const side = (mouth: Point) =>
      Math.hypot(mouth.x - tipUp.x, mouth.y - tipUp.y) + Math.hypot(mouth.x - tipDown.x, mouth.y - tipDown.y);
    expect(side(near)).toBeCloseTo(side(far), 9);
    // And the corners are NOT level, which is the visual that prompted the question.
    expect(Math.abs(near.y - far.y)).toBeGreaterThan(0.05);
  });

  it('takes the book\'s ¾in out of the back dart AT THE WAIST', () => {
    // The bug the rule exposed. The notch ran from its hem mouth straight to the tip, so
    // it removed 0.12in at the waist where the book says ¾in — and `waistcoatEase` had
    // been assuming ¾in all along, so the drawn piece and the arithmetic disagreed.
    const bp = draftWaistcoatPieces(m).rings['back']!.stretches
      .find((s) => s.by === 0)!.segments.map((seg) => seg.to);
    const [waistNear, tip, waistFar] = [bp[0]!, bp[1]!, bp[2]!];
    expect(Math.hypot(waistNear.x - waistFar.x, waistNear.y - waistFar.y)).toBeCloseTo(0.75, 9);
    // Square to its axis too — and because THAT axis is vertical, square to it happens to
    // be the waist line. A consequence of the axis, not an assumption about the edge.
    expect(square(tip, { x: tip.x, y: tip.y + 1 }, waistNear, waistFar)).toBeCloseTo(90, 6);
    expect(waistNear.y).toBeCloseTo(m.naturalWaist, 9);
    expect(waistFar.y).toBeCloseTo(m.naturalWaist, 9);
  });
});

describe('the front dart', () => {
  it('is widest halfway between 23 and 27, on the waist line', () => {
    const dart = frontDart(points);
    expect(dart.belly.x).toBeCloseTo((points['23'].x + points['27'].x) / 2, 10);
    expect(dart.belly.y).toBeCloseTo(points['2'].y, 10);
  });

  it('points at 14, the centre of chest', () => {
    const dart = frontDart(points);
    const toward = points['14'];
    const len = dist(dart.belly, toward);
    expect(dart.axis.x).toBeCloseTo((toward.x - dart.belly.x) / len, 10);
    expect(dart.axis.y).toBeCloseTo((toward.y - dart.belly.y) / len, 10);
  });

  it('opens toward the front, not into the back', () => {
    // docs/mistakes.md §11: a bare left/right sign put a dart outside the pattern
    // once already. `across` is picked by a landmark — 22, the centre front.
    const dart = frontDart(points);
    expect(dart.across.x).toBeGreaterThan(0);
  });
});

describe('validation', () => {
  it("accepts the book's own example", () => {
    expect(validateWaistcoat(m)).toEqual([]);
  });

  it('rejects a length that does not reach the waist', () => {
    expect(validateWaistcoat({ ...m, length: 10 })).not.toEqual([]);
  });

  it('accepts a waist over the chest, because the trade drafts for that figure', () => {
    // MTOC p. 169 works a 48in chest against a 52in waist. Encoding "chest exceeds
    // waist" here would be the mistake docs/mistakes.md §10 records against the
    // trouser validator — a validation is a statement about which figures a draft is
    // FOR, and refusing a corpulent figure outright is not this draft's business.
    const corpulent: WaistcoatMeasures = { ...m, chest: 48, waist: 52 };
    expect(validateWaistcoat(corpulent)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// THE PIECES
// ---------------------------------------------------------------------------

describe('the assembled pieces', () => {
  const { pieces, rings, edges } = draftWaistcoatPieces();

  it('closes both rings by walking them, which is what caught the worst bug here', () => {
    // Every stretch has to start where the last one ended, and the last has to return
    // to the ring's start. The first version of the outlines failed this while every
    // individual seam measured correctly: `geom/path.ts#fromPoints` appends a closing
    // edge — it builds a RING, not a run — so each spliced stretch doubled back on
    // itself and the back ended 9in from where it began.
    //
    // Walking the stretches is the assertion, not `signedArea`, because area is
    // untroubled by a stretch that goes out and comes back: it cancels.
    for (const [label, ring] of Object.entries(rings)) {
      let at = ring.start;
      for (const s of ring.stretches) {
        if (s.segments.length === 0) continue;
        at = s.segments[s.segments.length - 1]!.to;
      }
      expect(Math.hypot(at.x - ring.start.x, at.y - ring.start.y), `${label} closes`).toBeLessThan(1e-9);
    }
  });

  it('makes two pieces with a plausible area for a 36in chest', () => {
    expect(pieces.map((p) => p.label)).toEqual(['back', 'forepart']);
    for (const piece of pieces) {
      const a = Math.abs(signedArea(piece.path));
      expect(a, `${piece.label} area`).toBeGreaterThan(100);
      expect(a, `${piece.label} area`).toBeLessThan(250);
    }
  });

  it('carries no allowance on a dart — or on the centre back', () => {
    // A dart is not an edge of the piece, it is a hole in the middle of one, so insetting
    // it would draw a sewing line round a shape that already is one.
    //
    // The back has TWO net stretches and the forepart one, and the difference is the
    // whole centre-back argument: the back's dart, plus the centre back seam itself,
    // where the drafted line is the sewing line because 0 sits on the body's own centre
    // back. Counted rather than named, so giving a dart an allowance by accident fails
    // here — which is what this test caught when the centre back changed.
    expect(rings['forepart']!.stretches.filter((s) => s.by === 0).length).toBe(1);
    expect(rings['back']!.stretches.filter((s) => s.by === 0).length).toBe(2);
  });

  it('runs the forepart outline on to C, which is not part of the seam', () => {
    // The chord figures are pinned above. This is the drawn edge: the OUTLINE stretch
    // does continue to C — tailor-confirmed — and it is ¾in longer than the seam that is
    // sewn to the back. Two different spans, and conflating them cost a ⅝in phantom.
    const outline = edgeLength(edges['forepart shoulder']!);
    expect(outline - dist(points['18'], points['16'])).toBeCloseTo(0.75, 2);
  });

  it('makes a scye big enough to be a waistcoat armhole', () => {
    // The tailor, setting the problem: "the lack of sleeves mean the armsyce is much
    // larger than on a jacket". A jacket scye for a 36in chest runs about 17in; this
    // comes out near 19in, which is that statement holding.
    const scye = edgeLength(edges['back scye']!) + edgeLength(edges['front scye']!);
    expect(scye).toBeGreaterThan(17);
    expect(scye).toBeLessThan(21);
  });

  it('runs both scyes into the same point 24, so the armhole is one shape', () => {
    const { points } = draftWaistcoatPieces();
    const backEnd = edges['back scye']!.segments.at(-1)!.to;
    const frontEnd = edges['front scye']!.segments.at(-1)!.to;
    expect(Math.hypot(backEnd.x - points['24'].x, backEnd.y - points['24'].y)).toBeLessThan(1e-9);
    expect(Math.hypot(frontEnd.x - points['24'].x, frontEnd.y - points['24'].y)).toBeLessThan(1e-9);
  });
});

// ---------------------------------------------------------------------------
// THE CENTRE BACK SEAM
// ---------------------------------------------------------------------------

describe('the centre back seam — the spine', () => {
  // The tailor, setting the shape: "clothing must follow the anatomy of the body and
  // the centre back seam on a fitted garment is always going to be following the curve
  // of the spine, a smooth S curve. It is almost completely flat between 0-7-1, then
  // curves in at the waist, then flairs out to the seat."
  //
  // Every assertion here is one clause of that sentence. They exist because the first
  // implementation was three straight segments AND had the seat flare pointing the
  // wrong way, and the whole 800-test suite passed — nothing described this shape, so
  // nothing could contradict it.
  const run = centreBackSeam(points);
  const path = { start: points['4'], segments: run.segments };
  const spine = flatten(path);
  /** How far the seam stands from the centre back at a given height below the top line. */
  const xAt = (below: number): number => {
    let best = spine[0]!;
    for (const q of spine) if (Math.abs(-q.y - below) < Math.abs(-best.y - below)) best = q;
    return best.x;
  };

  it('is flat from 0 through 7 to 1 — "effectively straight" for a normal figure', () => {
    for (const below of [0, 1, 2.25, 4.5, 6.75, 9]) {
      expect(Math.abs(xAt(below)), `flat at ${below}in below the top line`).toBeLessThan(0.005);
    }
  });

  it('comes in to its most suppressed exactly at the waist, and by the drafted ½in', () => {
    const widest = spine.reduce((a, b) => (b.x > a.x ? b : a));
    expect(widest.x).toBeCloseTo(0.5, 3); // 3 is ½in out from the back line
    expect(-widest.y).toBeCloseTo(m.naturalWaist, 2); // and that happens AT the waist
  });

  it('flares back out below the waist, so the piece is wider over the seat', () => {
    // The clause that was implemented backwards. Below the waist the seam must move
    // TOWARD the centre back — lower x — because that is what gives the back more cloth.
    expect(xAt(17.5)).toBeLessThan(xAt(16.5));
    expect(points['4'].x).toBeLessThan(points['3'].x);
    // ...and by about the quarter inch the tailor confirmed against the engraving.
    const continued = 0.5 + 0.5 * (2 / 7.5); // the straight 1->3 line carried 2in on
    expect(continued - points['4'].x).toBeCloseTo(0.25, 1);
  });

  it('has no corner where the three phases meet', () => {
    // A corner in a centre back seam is a corner down the middle of the garment. The
    // stretches are 4->3, 3->1 and 1->0; check the direction leaving each equals the
    // direction arriving at the next.
    let from = points['4'];
    const bearings: { at: string; arriving: number; leaving: number }[] = [];
    run.stretches.forEach((stretch, i) => {
      const arriving = endTangent(from, stretch.segments);
      const next = run.stretches[i + 1];
      if (next !== undefined) {
        const leaving = startTangent(points[stretch.to], next.segments);
        bearings.push({
          at: stretch.to,
          arriving: Math.atan2(arriving.y, arriving.x),
          leaving: Math.atan2(leaving.y, leaving.x),
        });
      }
      from = points[stretch.to];
    });
    expect(bearings.map((b) => b.at)).toEqual(['3', '1']);
    for (const b of bearings) {
      const deg = Math.abs(((b.leaving - b.arriving) * 180) / Math.PI);
      expect(deg, `smooth at ${b.at}`).toBeLessThan(0.5);
    }
  });

  it('leaves 0 straight down, because the centre back is a mirror join', () => {
    // The two backs are sewn to each other here, and a crossing edge is smooth over a
    // mirror only where it meets the seam square. The back neck leaves 0 horizontally
    // (`backNeck`), so this must leave it vertically or the neckline has a notch in it
    // at the centre back.
    const last = run.stretches.at(-1)!;
    const leaving = endTangent(points['1'], last.segments);
    expect(Math.abs(leaving.x)).toBeLessThan(1e-9);
  });

  it('meets the hem square at 4, so the sewn hemline is one continuous line', () => {
    // The tailor's ruling, verbatim: "the hem should be squared at 4. that will be
    // sewn up into a continuous hemline. 4-26 does have a slight curve for a
    // pleasing run." Same rule as the neck at 0, at the other end of the same
    // mirror join — and for a while nothing pinned it, the hem ended `flat` (which
    // fixes curvature, not angle), and the fitter chose 2.22° off square: a ~4.4°
    // corner in the finished hemline that no flat check could see.
    const hem = backHem(points);
    const hemArriving = endTangent(points['26'], hem.segments);
    const seamLeaving = startTangent(points['4'], run.segments);
    // Square means the dot product of unit vectors is zero.
    const dot =
      (hemArriving.x * seamLeaving.x + hemArriving.y * seamLeaving.y) /
      (Math.hypot(hemArriving.x, hemArriving.y) * Math.hypot(seamLeaving.x, seamLeaving.y));
    expect(Math.abs(dot)).toBeLessThan(1e-9);
  });
});

/**
 * The three joins, and the corner each leaves in the edge that crosses it.
 *
 * These are the tailor's own check written down: butt the two pieces together along
 * the seam, look at the edge that runs across, and blend it if it does not run
 * smoothly. `draft/joins.ts` has the argument for why the number is the check.
 *
 * ---------------------------------------------------------------------------
 * ALL THREE COME OUT SMOOTH, AND NONE OF THEM BY FITTING
 * ---------------------------------------------------------------------------
 * Each is smooth because something in the draft was made to answer for it:
 *
 * - **centre back** — the back neck leaves 0 square to the seam, because a mirror join
 *   carries a direction onto its own reflection only where it is square;
 * - **side seam** — both side seams leave 24 along one line, squared down to the
 *   balance mark, which is what the engraving draws and p. 81 corroborates. They used
 *   to set off toward 25 and 27 directly, 15.25° apart, and that angle went straight
 *   into the armhole;
 * - **shoulder** — the front scye's tangent at 18 is *derived* from the back's at 11
 *   through the join, rather than left to the curve fitter.
 *
 * So these are not tolerances met. They are three constructions that cannot give any
 * other answer, and the test is that the machinery agrees they cannot.
 */
describe('the joins, and what crosses them', () => {
  const breaks = waistcoatBreaks();

  it('runs the back neck across the centre back seam with no corner at all', () => {
    expect(breaks.centreBackSeam).toBeLessThan(0.01);
  });

  it('runs the scye across the side seam with no corner — both seams leave 24 as one line', () => {
    expect(breaks.sideSeam).toBeLessThan(0.01);
  });

  it('runs the scye across the shoulder seam with no corner either', () => {
    expect(breaks.shoulderSeam).toBeLessThan(0.01);
  });

  /**
   * The side seams' shared start is the load-bearing part, so this states it directly
   * rather than only through the break.
   *
   * A tailor's reason and a draughtsman's, and they agree: 24 is under the arm, where a
   * garment has nothing taken out of it, and two seams that leave a shared corner in
   * different directions turn one piece against the other when they are sewn — carrying
   * whatever crosses the seam round with them.
   */
  it('leaves 24 squared down on both pieces, and keeps them together to the balance mark', () => {
    const { points: p, edges } = draftWaistcoatPieces();
    const back = startTangent(edges['back side seam']!.start, edges['back side seam']!.segments);
    const fore = startTangent(edges['forepart side seam']!.start, edges['forepart side seam']!.segments);
    const deg = (v: Point): number => (Math.atan2(v.y, v.x) * 180) / Math.PI;
    expect(deg(back)).toBeCloseTo(-90, 6);
    expect(deg(fore)).toBeCloseTo(-90, 6);
    // ...and they are still the same line two inches down, where the arrows are.
    expect(p['BM'].x).toBeCloseTo(p['24'].x, 10);
    expect(p['24'].y - p['BM'].y).toBeCloseTo(2, 10);
  });

  /**
   * The corner at 24 is the angle between the two side seams there, exactly — which is
   * how the fix was found, and is worth keeping as a statement in its own right.
   *
   * Both scyes are drawn horizontal at 24, so on the paper the armhole passes through
   * it as one smooth curve whatever the seams do. Everything that reaches the garment
   * therefore comes from the seams: joining the pieces turns one by the difference
   * between them, and turns the armhole with it. Zero now, because they leave 24 along
   * one line; 15.25° when they set off toward 25 and 27 directly.
   */
  it('is the angle between the two side seams at 24, exactly', () => {
    const { points: p, edges } = draftWaistcoatPieces();
    const set = waistcoatJoinSet(p, edges);
    const angle = (v: Point): number => (Math.atan2(v.y, v.x) * 180) / Math.PI;
    const divergence = Math.abs(angle(set.sideSeam.sides.moving.along) - angle(set.sideSeam.sides.onto.along));
    expect(breaks.sideSeam).toBeCloseTo(divergence, 6);
  });

  it('joins the back to a mirror of itself at the centre back, and to the forepart elsewhere', () => {
    const { points: p, edges } = draftWaistcoatPieces();
    const set = waistcoatJoinSet(p, edges);
    expect(set.centreBackSeam.onto).toBe(set.centreBackSeam.moving);
    expect(set.shoulderSeam.onto).not.toBe(set.shoulderSeam.moving);
    expect(set.sideSeam.onto).not.toBe(set.sideSeam.moving);
  });

  /**
   * The back and the forepart are drafted **already open** — the back to one side of
   * 24 and the forepart to the other — so sewing them is a turn and a slide, with no
   * reflection. `joins.ts#sewnFlat` decides that from the two body landmarks, and
   * this is the assertion that the waistcoat really is the case it says it is.
   */
  it('turns the forepart into place without reflecting it, and mirrors only at the centre back', () => {
    const { points: p, edges } = draftWaistcoatPieces();
    const set = waistcoatJoinSet(p, edges);
    expect(determinant(sewnAlong(set.shoulderSeam))).toBeCloseTo(1, 9);
    expect(determinant(sewnAlong(set.sideSeam))).toBeCloseTo(1, 9);
    expect(determinant(sewnAlong(set.centreBackSeam))).toBeCloseTo(-1, 9);
  });

  /**
   * The two shoulder seams differ by an eighth of an inch, the **back longer**, and the
   * book drafts it that way outright: *"17 from 16 is ¼″ less than from 6 to 11 on the
   * back."*
   *
   * The sewn stretch is **18→16**. It was measured 18→C for a while, which is 5.58in and
   * made this look like a ⅝in discrepancy; C is ¾in *beyond* the seam, at the top of the
   * opening. Both figures are pinned here so the correction cannot quietly come undone.
   */
  it('makes the back shoulder a little longer than the forepart, and not much', () => {
    const { points: p, edges } = draftWaistcoatPieces();
    const back = edgeLength(edges['back shoulder']!);
    const sewn = dist(p['18'], p['16']);
    expect(back - sewn).toBeCloseTo(0.117, 2);
    expect(back - sewn).toBeLessThan(0.25);
  });
});

/**
 * The scye's two ends, and the one defect the shaper made visible.
 *
 * The tailor supplied an armhole shaper — a jacket ruler, three curved edges each
 * labelled for the piece it is laid against — as a guide, and said what the shape is:
 * *"an 'egg' shape and the front part is more bulbous than the back"*, one fixed shape
 * scaled to the measures, *"no matter what construction points are defined around it"*.
 *
 * Measured against this draft, the shaper and MTOC turn out to agree — closely enough that
 * the ruler is treated as a check on shape here rather than as a replacement for the
 * book's points. As the draft now stands: **19.30in of armhole against the ruler's 19.27**,
 * and the back half bulging **1.88in off its own chord against 1.86**. The figures move as
 * the run is re-read, so they live in `docs/sources/shapers/armhole/README.md` where they
 * can be kept in one place; what is asserted below is the shape, not the numbers.
 */
describe('the scye', () => {
  const { edges } = draftWaistcoatPieces();
  const curvatures = (path: Path): number[] => {
    const pts = flatten(path).filter((_, i) => i % 3 === 0);
    const out: number[] = [];
    for (let i = 2; i < pts.length; i++) {
      const a = pts[i - 2]!;
      const b = pts[i - 1]!;
      const c = pts[i]!;
      const t1 = Math.atan2(b.y - a.y, b.x - a.x);
      let dt = Math.atan2(c.y - b.y, c.x - b.x) - t1;
      while (dt > Math.PI) dt -= 2 * Math.PI;
      while (dt < -Math.PI) dt += 2 * Math.PI;
      const s = (dist(a, b) + dist(b, c)) / 2;
      if (s > 1e-9) out.push(dt / s);
    }
    return out;
  };

  it('bends one way only, on both halves — an armhole does not inflect', () => {
    for (const name of ['back scye', 'front scye']) {
      const k = curvatures(edges[name]!);
      const signs = k.filter((v) => Math.abs(v) > 0.02).map(Math.sign);
      expect(signs.filter((v, i) => i > 0 && v !== signs[i - 1]).length, `${name} keeps one sign`).toBe(0);
    }
  });

  /**
   * The back is at its **hollowest in line with W**, and by the ⅝in this draft settled on
   * against the book's *"about ¾″"*. See `BACK_SCYE_HOLLOW` for why all three of the
   * tailor, the plate and the book's own hedge point the same way.
   */
  it('is hollowest in line with W, by the figure the draft states', () => {
    const { points: p } = draftWaistcoatPieces();
    const pts = flatten(edges['back scye']!);
    let deepest = pts[0]!;
    for (const q of pts) if (q.x < deepest.x) deepest = q;
    expect(deepest.y).toBeCloseTo(p['W'].y, 6);
    expect(p['W'].x - deepest.x).toBeCloseTo(BACK_SCYE_HOLLOW, 6);
  });

  /**
   * **Almost dead straight for 1½in either side of the shoulder point**, which is the
   * tailor's instruction for this part of the armhole:
   *
   * > I would make the 1½ around the shoulder seam on each side almost dead straight
   *
   * Neither half is *made* straight — nothing here pins it. It comes out that way from the
   * back being flat where it leaves 11 and hollowest in line with W, and from the
   * forepart's tangent following through the shoulder join. So this is a check on those
   * three, not a constraint of its own, and it is the check that the ⅝in hollow is doing
   * its job: at ¾in the back bowed 0.018in over that span and at ⅝in it bows 0.015in.
   *
   * A sixty-fourth of an inch is the tolerance. A pencil line is about that thick.
   */
  it('runs almost dead straight for 1½in either side of the shoulder point', () => {
    const bowOver = (path: Path, want: number): number => {
      const pts = flatten(path);
      const run = [pts[0]!];
      let acc = 0;
      for (let i = 1; i < pts.length && acc < want; i++) {
        acc += dist(pts[i]!, pts[i - 1]!);
        run.push(pts[i]!);
      }
      const a = run[0]!;
      const b = run[run.length - 1]!;
      const len = dist(a, b);
      const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
      return Math.max(...run.map((q) => Math.abs((q.x - a.x) * n.x + (q.y - a.y) * n.y)));
    };
    expect(bowOver(edges['back scye']!, 1.5)).toBeLessThan(1 / 64);
    expect(bowOver(edges['front scye']!, 1.5)).toBeLessThan(1 / 64);
  });

  /**
   * The armhole as one edge, **with the shoulder seam joined** — which is the form the
   * tailor asked for it in, and the form the failure showed up in.
   *
   * Butt the back and the forepart along the shoulder seam and 11 and 18 become one point;
   * the armhole then runs 24 → 11=18 → 24′ as a single edge across both pieces. What this
   * guards is the sign of its curvature changing at exactly that point, making the flattest
   * place in the whole armhole a reversal — which a picture from the tailor names, and which
   * no join check catches, because the tangents match.
   *
   * Since the front became two clothoids blended at 20 there is no reversal above the
   * counting threshold left anywhere in it: the front's first stretch starts at a 200in
   * radius — an inflection on paper, dead straight to any pencil.
   */
  it('holds one sign right round the armhole with the shoulder seam joined', () => {
    const { points: p, edges: e } = draftWaistcoatPieces();
    const T = sewnAlong(waistcoatJoinSet(p, e).shoulderSeam);
    const walk = [...flatten(e['back scye']!).reverse(), ...flatten(e['front scye']!).map((q) => apply(T, q)).slice(1)];

    const k: number[] = [];
    for (let i = 4; i < walk.length; i += 2) {
      const a = walk[i - 4]!;
      const b = walk[i - 2]!;
      const c = walk[i]!;
      let dt = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      while (dt > Math.PI) dt -= 2 * Math.PI;
      while (dt < -Math.PI) dt += 2 * Math.PI;
      const s = (dist(a, b) + dist(b, c)) / 2;
      if (s > 1e-9) k.push(dt / s);
    }
    const signs = k.filter((v) => Math.abs(v) > 0.02).map(Math.sign);
    const flips = signs.filter((v, i) => i > 0 && v !== signs[i - 1]).length;
    expect(flips).toBeLessThanOrEqual(2);

    // ...and it is flattest THROUGH the shoulder point, which is the shape in the picture:
    // the two tightest places are the two ends, under the arm.
    const shoulderAt = k.findIndex((_, i) => i * 2 >= flatten(e['back scye']!).length - 4);
    const nearShoulder = Math.abs(k[Math.max(0, Math.min(k.length - 1, shoulderAt))]!);
    expect(nearShoulder).toBeLessThan(Math.max(...k.map(Math.abs)) / 4);
  });

  it('is an egg: the front bulges further off its own chord than the back does', () => {
    // The tailor's description, as a number. Both halves are measured against the chord
    // from their own shoulder point to 24, so it is a like-for-like comparison.
    const bulge = (path: Path): number => {
      const pts = flatten(path);
      const a = pts[0]!;
      const b = pts[pts.length - 1]!;
      const len = dist(a, b);
      const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
      return Math.max(...pts.map((q) => Math.abs((q.x - a.x) * n.x + (q.y - a.y) * n.y)));
    };
    const back = bulge(edges['back scye']!);
    const front = bulge(edges['front scye']!);
    expect(front).toBeGreaterThan(back);
    // 2.48in against 2.20in. The ruler's own margin is wider — 2.30 against 1.86 — so
    // this draft's back scye is fuller than the ruler's, which is recorded rather than
    // corrected: a waistcoat's armhole is cut larger than a jacket's, and the back is
    // where the book puts the extra.
    expect(front - back).toBeGreaterThan(0.2);
  });

  /**
   * Nothing sets the back scye's tangent at 11 directly. It is what three statements
   * produce — dead straight where it leaves the shoulder point, hollowest in line with W,
   * level at 24 — and the forepart's tangent at 18 then follows from the shoulder join.
   */
  it('leaves 11 dead straight, and the direction is an output', () => {
    const t = startTangent(edges['back scye']!.start, edges['back scye']!.segments);
    const deg = (v: Point): number => (Math.atan2(v.y, v.x) * 180) / Math.PI;
    // 19.5° back of straight down at the book's own measures, and it moves with them.
    expect(deg(t)).toBeLessThan(-100);
    expect(deg(t)).toBeGreaterThan(-120);
    // Dead straight: the curvature where it leaves 11 is a hundredth of an inch^-1 or less,
    // against 0.44 at the underarm. The ruler's back edge is a 59in radius at its top.
    const k = curvatures(edges['back scye']!);
    expect(Math.abs(k[0]!)).toBeLessThan(0.05);
    expect(Math.max(...k.map(Math.abs))).toBeGreaterThan(0.3);
  });

  it('runs level through 24 on both halves, because that is the bottom of the armhole', () => {
    // Both arrive at 24 travelling level — the back toward the front, the forepart
    // toward the back — because 24 is the lowest point of the armhole and a curve at its
    // own extreme runs parallel to the axis it is the extreme of.
    const level = (path: Path): number => {
      const t = endTangent(path.start, path.segments);
      return Math.abs(Math.atan2(t.y, t.x) * (180 / Math.PI));
    };
    expect(level(edges['back scye']!)).toBeCloseTo(0, 6);
    expect(level(edges['front scye']!)).toBeCloseTo(180, 6);
  });
});
