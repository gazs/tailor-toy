/**
 * The First Course waistcoat's own checks.
 *
 * Most of these exist because the book's worked example cannot catch what they guard:
 *
 * - the two scales are equal at the 36in chest it drafts, and so are its two ways of
 *   placing 7, so both confusions are invisible in the printed figures;
 * - the two side seams' lengths are a number the book never states that its own
 *   construction is supposed to produce, and the whole assembly hangs on it;
 * - the comparison with MTOC's waistcoat is a check against the *figure* rather than
 *   against either book, which is the only kind that can catch two readings that are
 *   each self-consistent and disagree about the body.
 */

import { describe, expect, it } from 'vitest';
import type { Point } from '../../src/geom/types';
import { dist } from '../../src/draft/bookGeometry';
import { deviationFromChord, endTangent, flatten, signedArea, startTangent } from '../../src/geom/path';
import {
  FC_WAISTCOAT_EXAMPLE_MEASURES,
  FC_WAISTCOAT_POINTS,
  deriveFcWaistcoat,
  draftFcWaistcoat,
  fcFrontDart,
  validateFcWaistcoat,
  type FcWaistcoatMeasures,
} from '../../src/draft/firstCourse/singleBreastedWaistcoat';
import {
  FRONT_EDGE_CLEAR_18,
  FRONT_EDGE_PLUMB_BELOW_18,
  backHem,
  centreBackSeam,
} from '../../src/draft/firstCourse/waistcoatSeams';
import {
  draftFcWaistcoatPieces,
  fcWaistcoatEase,
} from '../../src/draft/firstCourse/waistcoatPieces';
import { fcWaistcoatBreaks } from '../../src/draft/firstCourse/waistcoatJoins';
import { WAISTCOAT_EXAMPLE_MEASURES } from '../../src/draft/waistcoatMeasures';
import { draftWaistcoat } from '../../src/draft/mtoc/singleBreastedWaistcoat';
import { draftWaistcoatPieces, waistcoatEase } from '../../src/draft/mtoc/waistcoatPieces';
import { edgeLength } from '../../src/geom/arclen';

const m = FC_WAISTCOAT_EXAMPLE_MEASURES;
const { points, d } = draftFcWaistcoat(m);

describe('the scales, and the two traps in them', () => {
  it('makes both scales 18in at the chest the book works — which is why they need a test', () => {
    expect(d.chestScale).toBeCloseTo(18, 10);
    expect(d.workingScale).toBeCloseTo(18, 10);
  });

  it('puts 1 and 14 in different places at 48in, so a draft using one scale for both fails there', () => {
    // 1 takes HALF THE WORKING scale and 14 A THIRD OF THE CHEST scale. At 36in both
    // scales are 18, so swapping them changes nothing; at 48in they are 22 and 24.
    const at48 = draftFcWaistcoat({ ...m, chest: 48 });
    expect(dist(at48.points['0'], at48.points['1'])).toBeCloseTo(11, 10);
    expect(dist(at48.points['1'], at48.points['14'])).toBeCloseTo(8, 10);
  });

  it("makes the book's two ways of placing 7 agree exactly at 36in and nowhere else", () => {
    // "the across back measure (if taken) plus 1/4in.; if this measure has not been
    // taken ... about 1/3 chest scale plus 2in." — 7 3/4 + 1/4 and 6 + 2 are both 8in.
    // The same trap as the scales, on a measure, and it would hide a draft that used
    // the proportional form for a customer whose back is not proportional.
    const measured = m.acrossBack + 0.25;
    expect(measured).toBeCloseTo(d.chestScale / 3 + 2, 10);
    for (const chest of [32, 44, 48]) {
      const other = deriveFcWaistcoat({ ...m, chest }).chestScale / 3 + 2;
      expect(Math.abs(other - measured), `chest ${chest}`).toBeGreaterThan(0.3);
    }
  });
});

describe('the points', () => {
  it('builds downward from 0, so only 6 and 20 stand above the top line', () => {
    const above = FC_WAISTCOAT_POINTS.filter((def) => points[def.id].y > 1e-9).map((def) => def.id);
    expect(above).toEqual(['6']);
  });

  it('brings 20 out level with 0, as MTOC brings its C — at every size, and unasked for', () => {
    // MTOC's waistcoat found this by accident and recorded it as an observation about
    // its own construction. This book reaches the same point by a different route — the
    // 3/4in runs along the 8->19 guide rather than along the drawn shoulder — and lands
    // in the same place, which makes it a property of the SYSTEM rather than of either
    // draft. 0 is the centre-back neck and 20 the top of the forepart's opening; level
    // is what a neckline sitting level all round would want.
    for (const chest of [32, 36, 40, 44, 48]) {
      const y = draftFcWaistcoat({ ...m, chest }).points['20'].y;
      expect(Math.abs(y), `20 is level with 0 at a ${chest}in chest`).toBeLessThan(1 / 8);
    }
  });

  it('squares four horizontals, and puts 13, 26, 28 and 30 on the fourth', () => {
    // The line from 3 is what this book has and MTOC has not, and it is why no hem
    // corner here needs a measured height.
    for (const id of ['13', '26', '28', '30'] as const) {
      expect(points[id].y, `${id} is on the bottom line`).toBeCloseTo(points['3'].y, 10);
    }
  });
});

describe('the waist', () => {
  it('makes the surplus exactly half the chest-waist difference, at every size', () => {
    // The 1 3/4in at 17 and the 1/2 + 1 1/4 at A cancel. That is not decoration: it is
    // what makes the ease below a constant, and it is the clearest statement in either
    // book about why a figure is the figure it is.
    for (const [chest, waist] of [[36, 33], [32, 30], [44, 38], [48, 52]]) {
      const at = draftFcWaistcoat({ ...m, chest: chest!, waist: waist! });
      expect(at.d.surplus).toBeCloseTo((chest! - waist!) / 2, 10);
      expect(at.points['27'].x - at.points['A'].x).toBeCloseTo(at.d.surplus, 9);
    }
  });

  it('splits the surplus two-thirds to the side seam and one-third to the dart', () => {
    const atSideSeam = points['25'].x - points['12'].x;
    const atDart = fcFrontDart(points, d).width;
    expect(atSideSeam).toBeCloseTo((2 / 3) * d.surplus, 9);
    expect(atDart).toBeCloseTo((1 / 3) * d.surplus, 9);
    expect(atSideSeam + atDart).toBeCloseTo(d.surplus, 9);
    // On the book's own figures the dart's third comes to 1/2in — which is exactly the
    // "standard 1/2in if nothing else specified" the tailor had to supply for MTOC's.
    expect(atDart).toBeCloseTo(0.5, 9);
  });

  it('finishes 2½in over the body at the chest and 1½in at the waist, at every size', () => {
    // Both are constants of the construction, not accidents of the book's own figures —
    // which is what makes them worth pinning, and what makes the comparison with MTOC's
    // 2in and 1in a statement about the two garments rather than about one example.
    for (const [chest, waist] of [[36, 33], [32, 30], [44, 38], [48, 44]]) {
      const ease = fcWaistcoatEase({ ...m, chest: chest!, waist: waist! });
      expect(ease.chestEase, `chest ${chest}`).toBeCloseTo(2.5, 6);
      expect(ease.waistEase, `waist ${waist}`).toBeCloseTo(1.5, 6);
    }
  });

  it('nips in — more room at the chest than at the waist', () => {
    for (const chest of [32, 36, 44, 48]) {
      const ease = fcWaistcoatEase({ ...m, chest, waist: chest - 4 });
      expect(ease.chestEase, `chest ${chest}`).toBeGreaterThan(ease.waistEase);
    }
  });
});

describe('seams that get sewn to each other', () => {
  it('makes the two side seams the same length, which is the whole assembly', () => {
    // The back's starts 3/4in lower than the forepart's (P below 11) and ends 3/4in
    // lower (M beyond 13). If the two do not come out level, P is not sewn to 11 and
    // the armhole does not close — so this is the load-bearing number in the draft.
    //
    // It is NOT exact by construction: 26 is "just clear" of the line from 11 and this
    // draft guesses 1/8in there, where M's own instruction lands it 0.147in clear. So
    // the twentieth of an inch below is an OUTPUT, and it is what says the guess is
    // about right.
    const back = dist(points['P'], points['12']) + dist(points['12'], points['13']) + dist(points['13'], points['M']);
    const fore = dist(points['11'], points['25']) + dist(points['25'], points['26']);
    expect(Math.abs(fore - back)).toBeLessThan(0.05);
  });

  it('puts both balance marks 2in below their own seam tops, which is what says P goes to 11', () => {
    expect(points['P'].y - points['BMB'].y).toBeCloseTo(2, 10);
    expect(points['11'].y - points['BMF'].y).toBeCloseTo(2, 10);
    // ...and so they are 3/4in apart in height, which is what the plate draws (0.65in)
    // and what looked like an engraving slip until it was measured from the right thing.
    expect(points['BMF'].y - points['BMB'].y).toBeCloseTo(0.75, 10);
  });

  it('leaves the back shoulder seam a quarter inch the longer', () => {
    const back = dist(points['6'], points['10']);
    const fore = dist(points['22'], points['19']);
    expect(fore - back).toBeCloseTo(-0.26, 2);
    // 19 -> 20 is a further 3/4in and is NOT part of the seam: the book says it is where
    // the neck-piece is turned in. MTOC leaves the same question to be argued and it was
    // carried there as a 5/8in phantom discrepancy for a while.
    expect(dist(points['19'], points['20'])).toBeCloseTo(0.75, 9);
  });
});

describe('the centre back seam', () => {
  const run = centreBackSeam(points);
  const spine = flatten({ start: points['H'], segments: run.segments });
  const xAt = (below: number): number => {
    let best = spine[0]!;
    for (const q of spine) if (Math.abs(-q.y - below) < Math.abs(-best.y - below)) best = q;
    return best.x;
  };

  it('is flat from 0 through 4 to 1', () => {
    for (const below of [0, 1, 2.25, 4.5, 6.75, 9]) {
      expect(Math.abs(xAt(below)), `flat at ${below}in below the top line`).toBeLessThan(0.005);
    }
  });

  it('runs plumb from the waist down — this book draws NO seat flare', () => {
    // MTOC springs its 4 back toward the centre back to give the piece cloth over the
    // seat, tailor-confirmed against its engraving. 2X and 3X are the same 1/2in here,
    // so there is nothing to spring — and this is the LONGER back of the two by 3/4in,
    // which makes the absence more pointed rather than less. Listed for the tailor.
    for (const below of [16.75, 18, 19.25, 19.75]) {
      expect(xAt(below), `plumb at ${below}in below the top line`).toBeCloseTo(0.5, 3);
    }
  });

  it('leaves 0 straight down, because the centre back is a mirror join', () => {
    const last = run.stretches.at(-1)!;
    const leaving = endTangent(points['1'], last.segments);
    expect(Math.abs(leaving.x)).toBeLessThan(1e-9);
  });

  it('meets the hem square at H, so the sewn hemline is one continuous line', () => {
    const hem = backHem(points);
    const hemArriving = endTangent(points['M'], hem.segments);
    const seamLeaving = startTangent(points['H'], run.segments);
    const dot =
      (hemArriving.x * seamLeaving.x + hemArriving.y * seamLeaving.y) /
      (Math.hypot(hemArriving.x, hemArriving.y) * Math.hypot(seamLeaving.x, seamLeaving.y));
    expect(Math.abs(dot)).toBeLessThan(1e-9);
  });

  it('leaves the back hem all but straight, which is what the plate draws', () => {
    // No bow was imposed: the hem ends `flat` at M and square at H, and the bow that
    // comes out is the check. The engraving draws 0.07in over the 9.9in run, which is
    // half a pixel at the resolution this plate settles anything.
    const hem = backHem(points);
    expect(deviationFromChord(points['M'], hem.segments)).toBeLessThan(0.1);
  });
});

describe('the assembled pieces', () => {
  const { pieces, rings, edges } = draftFcWaistcoatPieces();

  it('closes both rings by walking them', () => {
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
      expect(a, `${piece.label} area`).toBeLessThan(300);
    }
  });

  it('drafts the back neck AND the centre back net, and everything else as a cut line', () => {
    // The neck because this book says so — "the dash line running above 0-6 shows the
    // 1/4in. which must be allowed when cutting" — and the centre back because 0 is the
    // nape, a body landmark, which is the tailor's argument on MTOC's identical seam.
    // Counted rather than named, so giving an edge an allowance by accident fails here.
    expect(rings['back']!.stretches.filter((s) => s.by === 0).length).toBe(2);
    // The forepart's one net stretch is the dart, which is a hole and not an edge.
    expect(rings['forepart']!.stretches.filter((s) => s.by === 0).length).toBe(1);
  });

  it('makes a scye big enough to be a waistcoat armhole', () => {
    const scye = edgeLength(edges['back scye']!) + edgeLength(edges['front scye']!);
    expect(scye).toBeGreaterThan(17);
    expect(scye).toBeLessThan(21);
  });

  it('ends the back scye at P and the front scye at 11, three quarters of an inch apart', () => {
    const backEnd = edges['back scye']!.segments.at(-1)!.to;
    const frontEnd = edges['front scye']!.segments.at(-1)!.to;
    expect(Math.hypot(backEnd.x - points['P'].x, backEnd.y - points['P'].y)).toBeLessThan(1e-9);
    expect(Math.hypot(frontEnd.x - points['11'].x, frontEnd.y - points['11'].y)).toBeLessThan(1e-9);
    expect(points['11'].y - points['P'].y).toBeCloseTo(0.75, 10);
  });

  it('runs the front scye through 15 and dips below the chest line — both as OUTPUTS', () => {
    // Stated: "shape the armhole, or scye, from 22 through 24 and 15, 1/4in. below 11",
    // and the plate draws the dip at 0.248in. Neither is imposed: the run is two
    // clothoids blended at 24 and its two tangents are both fixed by joins, so what it
    // does at 15 is what the shape gives. Imposing the 1/4in as a third stretch is what
    // made the armhole reverse twice — see `frontScye`.
    const pts = flatten(edges['front scye']!);
    const between = pts.filter((q) => q.x > points['11'].x + 0.01 && q.x < points['15'].x);
    const lowest = between.reduce((a, b) => (b.y < a.y ? b : a));
    expect(points['1'].y - lowest.y).toBeGreaterThan(0.1);
    expect(points['1'].y - lowest.y).toBeLessThan(0.25);

    // and it passes through 15 to a fiftieth of an inch, which the book asks for and the
    // three-stretch version got by construction rather than by shape
    let miss = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!;
      const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy;
      const u = Math.max(0, Math.min(1, ((points['15'].x - a.x) * vx + (points['15'].y - a.y) * vy) / L2));
      miss = Math.min(miss, Math.hypot(a.x + u * vx - points['15'].x, a.y + u * vy - points['15'].y));
    }
    expect(miss).toBeLessThan(0.05);
  });
});

describe('the front dart', () => {
  /** The excursion runs onEdge -> tipDown -> near -> tipUp -> far -> tipDown -> onEdge. */
  const lens = (measures = m): Point[] =>
    draftFcWaistcoatPieces(measures).rings['forepart']!.stretches
      .find((s) => s.by === 0)!
      .segments.map((seg) => seg.to);

  const parts = () => {
    const pts = lens();
    return { tipDown: pts[0]!, near: pts[1]!, tipUp: pts[2]!, far: pts[3]!, onEdge: pts[5]! };
  };

  it('takes out a third of the surplus at its mouth', () => {
    const { near, far } = parts();
    expect(Math.hypot(near.x - far.x, near.y - far.y)).toBeCloseTo(d.surplus / 3, 6);
  });

  it('spreads its mouth square to its own axis, as every dart here does', () => {
    // The tailor's rule, stated for MTOC's waistcoat and general: "the dart opening
    // points should be on a line perpendicular to the dart itself, ALWAYS" — otherwise
    // the two sides come out different lengths and cannot be sewn together.
    const { tipDown, tipUp, near, far } = parts();
    const axis = { x: tipUp.x - tipDown.x, y: tipUp.y - tipDown.y };
    const mouth = { x: far.x - near.x, y: far.y - near.y };
    const cos =
      (axis.x * mouth.x + axis.y * mouth.y) / (Math.hypot(axis.x, axis.y) * Math.hypot(mouth.x, mouth.y));
    expect((Math.acos(Math.abs(cos)) * 180) / Math.PI).toBeCloseTo(90, 6);
    const side = (mo: Point): number =>
      Math.hypot(mo.x - tipUp.x, mo.y - tipUp.y) + Math.hypot(mo.x - tipDown.x, mo.y - tipDown.y);
    expect(side(near)).toBeCloseTo(side(far), 9);
  });

  it('closes clear ABOVE the bottom edge — a true fish, as MTOC\'s is', () => {
    // The trap both books set: a mark is drawn from the lower point down to the edge, and
    // taking that mark for the dart puts the tip on the hem (docs/mistakes.md §13). Here
    // the plate says which is which — 32's dot sits on the
    // squared bottom line with 26, 13 and 28, and the drawn hem is 3/4in below it.
    const { tipDown, onEdge } = parts();
    expect(Math.hypot(tipDown.x - onEdge.x, tipDown.y - onEdge.y)).toBeGreaterThan(0.4);
    expect(tipDown.x).toBeCloseTo(onEdge.x, 9);
  });

  it('reaches the lower welt seam, 3¼in of RISE above 32', () => {
    // A pocket's height is a height, so the figure is a rise and not a slant length —
    // the same distinction that made MTOC's "4¼in above the waist" fail its first test
    // by exactly the cosine. Drawn 3.32in; the dart leans, so its slant is 3.256in.
    const { tipDown, tipUp } = parts();
    expect(Math.abs(tipUp.y - tipDown.y)).toBeCloseTo(3.25, 9);
  });
});

describe('the joins, and what crosses them', () => {
  const breaks = fcWaistcoatBreaks();

  it('runs the back neck across the centre back seam with no corner', () => {
    expect(breaks.centreBackSeam).toBeLessThan(0.01);
  });

  it('runs the scye across the shoulder seam with no corner', () => {
    expect(breaks.shoulderSeam).toBeLessThan(0.01);
  });

  it('runs the scye across the side seam with no corner, ¾in of offset notwithstanding', () => {
    // This is the one that had to be built rather than checked. The two pieces meet the
    // armhole at different heights, so the front scye's direction at 11 is DERIVED from
    // the back scye's at P through the join. MTOC's is smooth because both its scyes
    // arrive level at one shared point; nothing here is level and nothing is shared.
    expect(breaks.sideSeam).toBeLessThan(0.01);
  });
});

describe('the two shapes the tailor sent back', () => {
  const edges = draftFcWaistcoatPieces(m).edges;

  it('brings the back scye into P shallow, not as a straight diagonal', () => {
    // The fault: the arrival at P was left free (`flat`), which puts all the turning at
    // the top of the run and brings the bottom half down as a chord — 37.8°, and 0.56in
    // inside the engraved run by the chest line. The plate traces about 22°.
    //
    // Pinned as an angle AND as a shape, because the angle alone does not say the run
    // got there by curving: the whole fault was that the half below the hollow WAS its
    // own chord. It now bows 0.89in off it.
    const scye = edges['back scye']!;
    const arrival = endTangent(scye.start, scye.segments);
    expect((Math.atan2(arrival.y, arrival.x) * 180) / Math.PI).toBeCloseTo(-25, 1);

    const belowTheHollow = flatten(scye).filter((q) => q.y <= points['8'].y - 2.5);
    const a = belowTheHollow[0]!;
    const b = belowTheHollow[belowTheHollow.length - 1]!;
    const chord = Math.hypot(b.x - a.x, b.y - a.y);
    const bow = Math.max(
      ...belowTheHollow.map((q) => Math.abs(((b.x - a.x) * (a.y - q.y) - (b.y - a.y) * (a.x - q.x)) / chord)),
    );
    expect(bow).toBeGreaterThan(0.5);
  });

  it('runs the front edge out from B in one sweep, and never reaches 18', () => {
    // Three readings of one sentence and the first two were wrong. Fitting through all
    // six stations put an S in it; splitting at B as a corner took the S out and left a
    // hard turn. What settles it: "the illustration never actually connects B to 18.
    // there is a smooth curve from B to maybe 3/4in below 18."
    const pts = flatten(edges['front edge']!);
    const b = points['B'];

    // straight above B
    for (const q of pts.filter((v) => v.y > b.y)) {
      const t = (q.y - points['20'].y) / (b.y - points['20'].y);
      expect(Math.abs(q.x - (points['20'].x + t * (b.x - points['20'].x)))).toBeLessThan(1e-6);
    }

    // and smooth THROUGH B: the edge leaves it in the direction it arrived
    const i = pts.findIndex((q) => q.y <= b.y);
    const after = { x: pts[i + 1]!.x - b.x, y: pts[i + 1]!.y - b.y };
    const before = { x: b.x - points['20'].x, y: b.y - points['20'].y };
    const cross = before.x * after.y - before.y * after.x;
    expect(Math.abs(cross) / (Math.hypot(before.x, before.y) * Math.hypot(after.x, after.y))).toBeLessThan(0.01);

    // it never reaches the front edge line early and never crosses it
    const below = pts.filter((q) => q.y <= b.y && q.y >= points['30'].y);
    expect(Math.max(...below.map((q) => q.x))).toBeLessThanOrEqual(points['18'].x + 1e-9);
    // no wobble: it moves out, or stays, and never comes back
    for (let k = 1; k < below.length; k++) {
      expect(below[k]!.x, `wobble at y=${below[k]!.y.toFixed(2)}`).toBeGreaterThanOrEqual(below[k - 1]!.x - 1e-6);
    }
    // and it IS the line by the time it gets to 29 and 30
    for (const q of below.filter((v) => v.y <= points['18'].y - FRONT_EDGE_PLUMB_BELOW_18)) {
      expect(Math.abs(q.x - points['18'].x)).toBeLessThan(1e-6);
    }
  });

  it('clears 18 by 0.44in where the book says ¼in — which is a check on B, not on the edge', () => {
    // Both ends of the swing are directions, so the clearance is an output. At the drafted
    // B no fair curve gets nearer 18 than 0.426in; at the B the PLATE draws, half an inch
    // higher, the same construction clears it by 0.257in. The book's figure is met by the
    // plate's B and not by the tape's, which is a second independent thing saying B is
    // misplaced — its 0.47in residual was already the third largest on the page.
    const pts = flatten(edges['front edge']!);
    let miss = Infinity;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1]!, c = pts[k]!;
      const vx = c.x - a.x, vy = c.y - a.y, L2 = vx * vx + vy * vy;
      const u = Math.max(0, Math.min(1, ((points['18'].x - a.x) * vx + (points['18'].y - a.y) * vy) / L2));
      miss = Math.min(miss, Math.hypot(a.x + u * vx - points['18'].x, a.y + u * vy - points['18'].y));
    }
    expect(miss).toBeCloseTo(0.44, 2);
    expect(miss).toBeGreaterThan(FRONT_EDGE_CLEAR_18);
  });
});

describe('the armhole, against the tailor’s shaper', () => {
  // `docs/sources/shapers/armhole/` — a ruler, not a book, and the only evidence in the
  // repo that is about armholes rather than about one page. Its curved edge holds ONE
  // curvature sign for its whole length, and MTOC's waistcoat armhole was built to hold
  // one for that reason. It is what caught this draft's front scye: three clothoids that
  // hit every printed figure and reversed twice within a quarter inch of 15.
  //
  // The armhole has to be judged JOINED — 22 round the underarm to 10, with 11 laid on P
  // — because that is the shape a sleeve goes into and the shape the ruler is.
  const fc = draftFcWaistcoatPieces(m);
  const shift = { x: fc.points['P'].x - fc.points['11'].x, y: fc.points['P'].y - fc.points['11'].y };
  const joined = [
    ...flatten(fc.edges['front scye']!).map((q) => ({ x: q.x + shift.x, y: q.y + shift.y })),
    ...flatten(fc.edges['back scye']!).slice().reverse().slice(1),
  ];

  const turns: number[] = [];
  for (let i = 1; i < joined.length - 1; i++) {
    const a = joined[i - 1]!, b = joined[i]!, c = joined[i + 1]!;
    let dt = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    if (Math.abs(dt) > 1e-4) turns.push(dt);
  }

  it('holds one curvature sign the whole way round', () => {
    const reversals = turns.filter((t, i) => i > 0 && Math.sign(t) !== Math.sign(turns[i - 1]!)).length;
    expect(reversals).toBe(0);
  });

  it('turns the 227° the shoulder join leaves it, as MTOC’s does', () => {
    // An armhole is closed on the garment, so it turns 360°; the shoulder join accounts
    // for the rest. MTOC's flat run turns 226°, this one 227°, the ruler only 207° —
    // which is the ruler stopping short at both ends, not a disagreement (see its README).
    const total = Math.abs((turns.reduce((s, t) => s + t, 0) * 180) / Math.PI);
    expect(total).toBeGreaterThan(220);
    expect(total).toBeLessThan(235);
  });
});

describe('validation', () => {
  it("accepts the book's own example", () => {
    expect(validateFcWaistcoat(m)).toEqual([]);
  });

  it('rejects an across back that is not half a back', () => {
    expect(validateFcWaistcoat({ ...m, acrossBack: 25 })).not.toEqual([]);
    expect(validateFcWaistcoat({ ...m, acrossBack: 0 })).not.toEqual([]);
  });

  it('accepts a waist over the chest, because the trade drafts for that figure', () => {
    const corpulent: FcWaistcoatMeasures = { ...m, chest: 48, waist: 52 };
    expect(validateFcWaistcoat(corpulent)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// THE TWO WAISTCOATS, ON ONE BODY
// ---------------------------------------------------------------------------

/**
 * The check against the **figure** rather than against either book — the one kind that
 * can catch two readings which are each self-consistent and disagree about the body.
 *
 * The two worked examples are nearly the same man: 36in chest, 16½in natural waist, 26in
 * front length, differing on the waist (33 / 32) and the opening (12½ / 12). Each draft
 * is run on its own example, because that is what each book says its garment is for.
 */
describe('against MTOC’s waistcoat, on one body', () => {
  const mt = WAISTCOAT_EXAMPLE_MEASURES;
  const mtoc = draftWaistcoat(mt);
  const fcEdges = draftFcWaistcoatPieces(m).edges;
  const mtocEdges = draftWaistcoatPieces(mt).edges;

  it('cuts the fuller garment by half an inch at both chest and waist', () => {
    const there = waistcoatEase(mt);
    const here = fcWaistcoatEase(m);
    expect(here.chestEase - there.chestEase).toBeCloseTo(0.5, 6);
    expect(here.waistEase - there.waistEase).toBeCloseTo(0.5, 6);
  });

  it('bottoms its front 1.7in below MTOC’s, because the two books now read one word differently', () => {
    // Both books ADDING the ¾-to-1in makes these two agree to a sixteenth of an inch, and
    // that agreement settles nothing about MTOC's page: same house, same sentence, same 26in
    // measure, so it is one reading applied twice rather than a second opinion.
    //
    // MTOC DEDUCTS it — the tailor's decision, on its own Diagram 9 and its own plate
    // (see `singleBreastedWaistcoat.ts#FRONT_LENGTH_ADD`). This book keeps the printed
    // word, because this book's own engraving is reproduced by it to a twentieth of an
    // inch. So the two part company by twice the figure, and that is the thing to pin:
    // it fails the moment either book's sign is changed without the other being thought
    // about.
    const apart = mtoc.points['31'].y - points['31'].y;
    expect(apart).toBeCloseTo(2 * 0.875, 1);
  });

  it('draws the same back armhole, measured as a shape rather than as a distance', () => {
    // The two books hollow their back scyes off their own across-back verticals — 1 1/4in
    // here, 3/4in there — and the figures look half an inch apart. They are not measuring
    // the same thing: this book's shoulder point stands 2/3in BEHIND that vertical and
    // MTOC's stands straight above it. As the run's bow off its own chord, which is what
    // a shape IS, they agree to a twelfth of an inch on a nine-inch run.
    //
    // Worth having as a test rather than as a sentence, because it is also the check on
    // MTOC's pending move from 5/8in to 9/16in at W: shrinking that hollow further walks
    // MTOC's armhole away from this one.
    const here = deviationFromChord(fcEdges['back scye']!.start, fcEdges['back scye']!.segments);
    const there = deviationFromChord(mtocEdges['back scye']!.start, mtocEdges['back scye']!.segments);
    expect(Math.abs(here - there)).toBeLessThan(0.1);
  });

  it('gives the same body a longer back and a slightly bigger armhole', () => {
    // Both differences are the same direction as the ease: this is the roomier cut.
    expect(-points['H'].y).toBeGreaterThan(-mtoc.points['4'].y + 1);
    const here = edgeLength(fcEdges['back scye']!) + edgeLength(fcEdges['front scye']!);
    const there = edgeLength(mtocEdges['back scye']!) + edgeLength(mtocEdges['front scye']!);
    expect(here).toBeGreaterThan(there);
    expect(here - there).toBeLessThan(1);
  });
});
