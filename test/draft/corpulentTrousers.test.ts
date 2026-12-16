import { describe, expect, it } from 'vitest';
import { CPG18_CORPULENT_TROUSER_POINTS } from '../../src/draft/cpg18/corpulentTrousers';
import { TURN_UP } from '../../src/draft/trouserPieces';
import { validate } from '../../src/draft/measures';
import {
  CORPULENT_EXAMPLE_MEASURES,
  draftCorpulentTrousers,
  type CorpulentTrouserPointId,
} from '../../src/draft/cpg/corpulentTrousers';
import {
  draftCorpulentTrouserPieces,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../../src/draft/cpg/corpulentTrouserPieces';
import { validateCorpulent } from '../../src/draft/cpg/corpulentTrousersModule';
import { buildCorpulentSeatSeam } from '../../src/draft/cpg/corpulentSeatSeam';
import { breakAcross, breakDeg, sewnFlat } from '../../src/draft/joins';
import { bbox, flatten, signedArea } from '../../src/geom/path';
import { closestOnPath } from '../../src/geom/intersect';
import { runPointAtLength } from '../../src/geom/arclen';
import { dist, scale, sub } from '../../src/geom/vec';
import { endTangent } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';

const M = CORPULENT_EXAMPLE_MEASURES;
const { points: P, d } = draftCorpulentTrousers(M);

/** Approximate equality in inches, to a thousandth — far finer than a draft is marked. */
const near = (a: number, b: number): void => expect(a).toBeCloseTo(b, 3);

/** How far `q` is off the infinite line through `a` and `b`, signed by nothing. */
function offLine(a: Point, b: Point, q: Point): number {
  const len = dist(a, b);
  return Math.abs((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / len;
}

describe('measures', () => {
  it("derives the scale and bodyrise this draft's worked example states", () => {
    // "Scale equals half seat 24", and "the bodyrise, 13ins." is 43 sideseam less
    // 30 leg — the book quotes the subtraction, it is not a seventh measure.
    expect(d.scale).toBe(24);
    expect(d.bodyrise).toBe(13);
  });

  it('derives the degree of corpulency the book states for this figure', () => {
    // "Normal waist is 42 for a 48 seat, degree of corpulency equals 6ins." Both
    // numbers come out of `WAIST_UNDER_SEAT`, which is what makes that constant a
    // reading of the book rather than a free parameter.
    expect(d.normalWaist).toBe(42);
    expect(d.disproportion).toBe(6);
  });

  it('is rejected by the proportional drafts and accepted by this one', () => {
    // The whole point of the draft: a waist that has caught up with the seat. The
    // shared `validate` says so and names this draft; `validateCorpulent` drops
    // that check and keeps every other one.
    expect(validate(M)).toHaveLength(1);
    expect(validate(M)[0]).toMatch(/Corpulent/);
    expect(validateCorpulent(M)).toEqual([]);
  });

  it('sends a proportional figure back to Normal Trousers', () => {
    expect(validateCorpulent({ ...M, waist: 36 })[0]).toMatch(/not corpulent/);
  });

  it('still applies the checks every trouser draft shares', () => {
    expect(validateCorpulent({ ...M, leg: 43 })[0]).toMatch(/bodyrise/);
    expect(validateCorpulent({ ...M, waist: -1 })[0]).toMatch(/positive/);
  });
});

describe('the corpulent front', () => {
  it('springs the front line forward by a sixth of the disproportion at C', () => {
    near(P['C'].y, P['1'].y); // level with 1
    near(P['1'].x - P['C'].x, d.disproportion / 6); // and in front of it
  });

  it('puts 7 where the C-to-O line crosses the waist construction line', () => {
    near(P['7'].y, P['2'].y);
    near(offLine(P['C'], P['O'], P['7']), 0);
    // Which is 11/13 of the way back from C toward O — the check the scan makes.
    near(P['7'].x, P['C'].x * (1 - 2 / d.bodyrise));
  });

  it('raises the top edge at the front by a fourth of the disproportion at 8', () => {
    near(P['8'].x, P['1'].x); // straight up
    near(P['8'].y - P['1'].y, d.disproportion / 4);
  });

  it('brings 9 back a quarter inch from the front line, level with 8', () => {
    near(P['9'].y, P['8'].y);
    near(P['8'].x - P['9'].x, dist(P['1'], P['C']) - 0.25);
  });

  it('takes the topside quarter-waist NETT, with no ease at all', () => {
    // Diagram 1's equivalent is "one-fourth waist plus ½in". This one is not, and
    // reading the ½in across from that draft would put half an inch of girth into
    // a figure that is already 6in over.
    near(P['10'].x - P['2'].x, M.waist / 4);
    near(P['10'].y, P['2'].y);
  });

  it('leaves ½in over in the waist once the dart and four seams are paid', () => {
    // The waist has to add up: (7→10) + (23→24), less half the waist, the ½in
    // waist dart and four ¼in seams, leaves ½in of ease — the same ½in
    // Diagram 1 leaves.
    const drafted = dist(P['7'], P['10']) + dist(P['23'], P['24']);
    near(drafted - M.waist / 2 - 0.5 - 4 * 0.25, 0.5);
  });

  it('springs 11 out a quarter inch, onto the top line', () => {
    near(P['11'].x - P['10'].x, 0.25);
    near(P['11'].y, P['1'].y);
  });

  it('puts 1, 11 and 25 on one horizontal — the book\'s "line 1 to 11"', () => {
    near(P['11'].y, P['1'].y);
    near(P['25'].y, P['1'].y);
    // And 8 above it, which is what makes the top edge slope.
    expect(P['8'].y).toBeGreaterThan(P['1'].y);
  });
});

describe('the topside below the waist, which is Diagram 1 with other numbers', () => {
  it('places the seat, fork and leg-centre points from the same formulae', () => {
    near(P['3'].y, d.scale / 6);
    near(P['4'].x, d.scale / 6);
    near(P['5'].x, M.seat / 4 + 0.5);
    near(P['6'].x, P['5'].x); // 6 from 3 equals O to 5
    near(P['6'].y, P['3'].y);
    near(P['12'].x, -d.scale / 6);
  });

  it('drops the bottom line the leg plus the ½in the text states, not the ¼in seam', () => {
    near(P['4'].y - P['13'].y, M.leg + 0.5);
  });

  it('sets the knee line half of 4-to-13 less 1in from 4', () => {
    near(P['4'].y - P['14'].y, dist(P['4'], P['13']) / 2 - 1);
  });

  it('quarters the knee and bottom measures either side of their centres', () => {
    near(P['15'].x - P['13'].x, M.bottom / 4);
    near(P['13'].x - P['16'].x, M.bottom / 4);
    near(P['17'].x - P['14'].x, M.knee / 4);
    near(P['14'].x - P['18'].x, M.knee / 4);
  });

  it('places the diagram-only fork waypoint 1¾in diagonally up and left of O', () => {
    near(dist(P['O'], P['F']), 1.75);
    // A literal 45°, as Diagram 3's equivalent is (tailor-confirmed there).
    near(P['O'].x - P['F'].x, P['F'].y - P['O'].y);
  });
});

describe('the undersides', () => {
  it('lays the seat angle line out from 19 through 20, and puts 22 3½in above the top line', () => {
    near(P['19'].x, (P['O'].x + P['12'].x) / 2);
    near(P['19'].y, 0);
    near(P['20'].y, d.scale / 3 + 1);
    near(offLine(P['19'], P['20'], P['22']), 0);
    near(P['22'].y - P['1'].y, 3.5);
  });

  it('shares the seat between the pieces, the topside first', () => {
    near(dist(P['3'], P['6']) + dist(P['20'], P['21']), M.seat / 2 + 2.5);
    near(P['21'].y, P['3'].y);
  });

  it('hollows 23 ⅜in off the seat angle line, at the top line — Diagram 1 unchanged', () => {
    // Tailor-confirmed, correcting a reading that placed 23 against the topside's
    // raised top edge: the ⅜in comes off the 19-22 line and nothing else, and the
    // seat angle line belongs to the underside's own fitting.
    const crossing = { x: P['23'].x - 0.375, y: P['23'].y };
    near(offLine(P['19'], P['20'], crossing), 0);
    near(P['23'].y, P['1'].y);
    // NOT on the raised top edge, which is the other reading of the same ⅜in and
    // the one the tailor rejected — pinned so it cannot creep back.
    expect(offLine(P['8'], P['11'], crossing)).toBeGreaterThan(1);
  });

  it('shares the waist between the pieces, and lands 24 on the waist construction line', () => {
    near(dist(P['7'], P['10']) + dist(P['23'], P['24']), M.waist / 2 + 2);
    near(P['24'].y, P['2'].y);
  });

  it('springs 25 out a quarter inch onto the top line, matching 11 on the topside', () => {
    near(P['25'].x - P['24'].x, 0.25);
    near(P['25'].y, P['1'].y);
    // The two ¼in stretches are sewn to each other, so they must be the same
    // vector, not merely the same length.
    near(P['11'].x - P['10'].x, P['25'].x - P['24'].x);
    near(P['11'].y - P['10'].y, P['25'].y - P['24'].y);
  });

  it('sets the fishtail out as a right angle with 2in and 1½in legs', () => {
    near(dist(P['22'], P['26']), 2);
    near(offLine(P['22'], P['25'], P['26']), 0); // 26 along the line
    near(dist(P['26'], P['27']), 1.5);
    // 27 square to that line, and clear of the body of the piece.
    const along = sub(P['25'], P['22']);
    const up = sub(P['27'], P['26']);
    near(along.x * up.x + along.y * up.y, 0);
    expect(offLine(P['22'], P['25'], P['27'])).toBeGreaterThan(1.4);
  });

  it('puts 28 4½in from 25 along the 22-25 line and ½in under it', () => {
    // "Shape the back rise, following ½in. at 28" — the figure Diagram 1 had to
    // guess at, stated here.
    near(offLine(P['22'], P['25'], P['28']), 0.5);
    const onLine = { x: P['28'].x, y: P['28'].y };
    // 4½in measured along the line, i.e. before the hollow is applied.
    near(Math.sqrt(dist(P['25'], onLine) ** 2 - 0.5 ** 2), 4.5);
    // And into the piece, not out of it: 28 is on the 6 side of the line.
    expect(offLine(P['22'], P['25'], P['6'])).toBeGreaterThan(0);
  });

  it('runs the dart square to the 22-25 line, 4½in tip to tip, with 29 on the waistline', () => {
    const along = sub(P['25'], P['22']);
    const axis = sub(P['30'], P['28']);
    near(along.x * axis.x + along.y * axis.y, 0);
    // Tip to tip, not widest-point to tip: measuring the 4½in from 29 made
    // Diagram 1's dart half as long again as the book intended.
    near(dist(P['28'], P['30']), 4.5);
    near(offLine(P['23'], P['24'], P['29']), 0);
    // 29 falls between the two tips, a little above centre.
    expect(dist(P['28'], P['29'])).toBeLessThan(dist(P['29'], P['30']));
  });

  it("sweeps 31 from 12, pivoting on 18, so it sits at the topside inseam's radius", () => {
    near(dist(P['18'], P['31']), dist(P['18'], P['12']));
    // And a little below the fork line, which swinging a near-vertical radius
    // sideways must do.
    expect(P['31'].y).toBeLessThan(P['12'].y);
  });

  it('widens the underside 1in at the knee and the bottom', () => {
    near(P['18'].x - P['32'].x, 1);
    near(P['16'].x - P['33'].x, 1);
  });
});

describe('assembled pieces', () => {
  const { pieces, points, seams } = draftCorpulentTrouserPieces(M);
  const topside = pieces.find((p) => p.label === 'topside')!;
  const underside = pieces.find((p) => p.label === 'underside')!;

  /** A drafted point in world space — the pieces are flipped, the point table is not. */
  const world = (id: CorpulentTrouserPointId): Point => ({ x: P[id].x, y: -P[id].y });
  const offEdge = (path: Path, at: Point): number => closestOnPath(path, at).dist;
  const midpoint = (a: CorpulentTrouserPointId, b: CorpulentTrouserPointId): Point => ({
    x: (P[a].x + P[b].x) / 2,
    y: -(P[a].y + P[b].y) / 2,
  });

  it('produces exactly two pieces: topside and underside', () => {
    expect(pieces.map((p) => p.label)).toEqual(['topside', 'underside']);
  });

  it('runs the topside top edge through 9, 8 and 11, round rather than hollow', () => {
    // Tailor-confirmed on both counts: "9-11 is now hollow when it shouldn't be. it
    // should be touching 8." A waistline over a belly stands out, it does not scoop
    // in — and passing through 8, which is above the 9-to-11 chord, is what makes it
    // do so. The first attempt squared the top edge to a fly seam faired without a
    // constraint, which put it 9.5° below horizontal at 9, missing 8 and hollowing.
    for (const id of ['9', '8', '11'] as const) expect(offEdge(topside.path, world(id))).toBeLessThan(1e-6);
    // 9 to 8 is the level rule the book's own two points make of it.
    expect(offEdge(topside.path, midpoint('9', '8'))).toBeLessThan(1e-6);

    // Round: every station on the run stands at or above the straight 9-to-11
    // chord, nowhere below it. One sample below and this is a hollow.
    const run = seams['topside top run']!;
    const chordAt = (x: number): number =>
      P['9'].y + ((x - P['9'].x) * (P['11'].y - P['9'].y)) / (P['11'].x - P['9'].x);
    for (let d = 0; d <= 13; d += 0.25) {
      const q = runPointAtLength(P['9'], run.segments, d);
      expect(q.y).toBeGreaterThanOrEqual(chordAt(q.x) - 1e-9);
    }
    // And gently: a 5/16in bow over twelve inches of run, which is a 34in radius at
    // its tightest — a French curve's flattest part.
    const bow = run.stretches[1]!.report!;
    expect(Math.abs(bow.depth)).toBeLessThan(0.4);
  });

  it('runs the topside front edge up the C-to-O line to 7, then turns out to 9', () => {
    // Continuous the whole way — no kink at 7, where the rule hands over to the
    // turn, and none at C, where this once left a 14° one.
    // 7 and 9 only: F is bowed toward rather than passed through, since the ball was put
    // in — see the test above.
    for (const id of ['7', '9'] as const) expect(offEdge(topside.path, world(id))).toBeLessThan(1e-6);
    // Straight below 7: a point on the C–O line 8in down from the top is on the
    // edge, which it would not be if the turn had been faired further down.
    const onTheLine = { x: P['C'].x * (1 - 8 / d.bodyrise), y: -(P['1'].y - 8) };
    expect(offEdge(topside.path, onTheLine)).toBeLessThan(1e-6);
    // **C is not on it.** The book's own wording says what C is for — "Join C to O
    // to locate 7" — and the scan draws the edge 0.27in inside it. Fitted through C
    // the turn cannot help scooping in over its top stretch, which is the hollow the
    // tailor caught; dropped, it bows out the whole way.
    expect(offEdge(topside.path, world('C'))).toBeGreaterThan(0.15);
  });

  it('bows the fly turn OUT, forward over the belly, and nowhere in', () => {
    // "at C-9 it should be bowing out, not hollow." Out is forward, away from the
    // body of the piece — so every station on the turn stands at or in front of the
    // straight 7-to-9 chord.
    const seat = buildCorpulentSeatSeam(points, inseamEdges(points, seams));
    const chordX = (y: number): number =>
      P['7'].x + ((y - P['7'].y) * (P['9'].x - P['7'].x)) / (P['9'].y - P['7'].y);
    const run = { start: P['7'], segments: seat.topside.segments.slice(-1) };
    let mostOut = 0;
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const q = runPointAtLength(run.start, run.segments, t * 3.6);
      if (q.y < P['7'].y - 1e-9 || q.y > P['9'].y + 1e-9) continue;
      // Forward is -x, so "out" is the chord minus the curve. A thousandth of slack:
      // the turn arrives at 9 vertical while its chord leans 1.6°, so the last
      // fraction of an inch creeps back by four thousandths.
      expect(chordX(q.y) - q.x).toBeGreaterThan(-0.005);
      mostOut = Math.max(mostOut, chordX(q.y) - q.x);
    }
    // And it bows to about a twentieth of an inch, against the 0.02in the engraving
    // draws — C, which it does not touch, is 0.21in out from the same chord.
    expect(mostOut).toBeGreaterThan(0.03);
    expect(mostOut).toBeLessThan(0.08);
  });

  it('bows the topside fork seam out past the diagram-only waypoint at F', () => {
    // It cannot pass through F, and the reason is geometric rather than a matter of taste:
    // the tailor asked for the fork curve to be "a ball", and a circle that leaves the fork
    // square across the inseam AND passes through F has a radius of 2.23in — it closes on
    // itself a full inch short of the front line and never reaches it. One radius cannot do
    // the fork, F and the centre front together.
    //
    // So F joins C as a point the edge bows *toward*: the ball passes 0.40in in front of
    // it, forward over the belly, which is the side a corpulent draft should miss on. F's
    // own reading records that this needs the tailor's word, since it was their reading of
    // Diagram 3's point 14 that put the curve through it in the first place.
    expect(offEdge(topside.path, world('F'))).toBeGreaterThan(0.25);
    expect(offEdge(topside.path, world('F'))).toBeLessThan(0.55);
  });

  it('runs the underside waist edge 22 to 27 dead straight — the fishtail back', () => {
    for (const id of ['22', '27', '28', '25'] as const) expect(offEdge(underside.path, world(id))).toBeLessThan(1e-6);
    expect(offEdge(underside.path, midpoint('22', '27'))).toBeLessThan(1e-6);
  });

  it('cuts the dart as a lens, with 29 inside it and only its two tips on the boundary', () => {
    // A double-ended dart is a lens taken out of the middle of the cloth, not a
    // notch in the edge. So 28 and 30 — the tips — are on the ring, and 29 is not:
    // it is the *centre* of the widest part, half `DART_WIDTH` in from each side.
    for (const id of ['28', '30'] as const) expect(offEdge(underside.path, world(id))).toBeLessThan(1e-6);
    // Just under half `DART_WIDTH`: 29 is exactly ¼in from each widest point, and
    // the lens's sides are straight chords past them, which pass a hair nearer.
    const off = offEdge(underside.path, world('29'));
    expect(off).toBeGreaterThan(0.24);
    expect(off).toBeLessThanOrEqual(0.25 + 1e-9);
  });

  it('leaves 19 well clear of the underside seat seam — it is a construction point', () => {
    expect(offEdge(underside.path, world('19'))).toBeGreaterThan(1);
  });

  it('hangs the 4½in permanent turn-up off the bottom line of both pieces', () => {
    for (const piece of [topside, underside]) near(bbox(piece.path).max.y, -P['13'].y + TURN_UP);
  });

  it('gives the underside more area than the topside (it carries the extra width)', () => {
    expect(signedArea(underside.path)).toBeGreaterThan(signedArea(topside.path));
  });

  describe('the joins', () => {
    const join = sideSeamJoinSides(points, seams);
    const sewn = sewnFlat(join.onto, join.moving);
    const waist = waistCrossingEdges(points, seams);

    it('crosses the side seam nearly square, where the other two drafts do not', () => {
      // Worth pinning as a *finding*: Diagram 1 crosses 7.1° off square and Diagram
      // 3 6.4°, and both are left with a 1/16in step where the two edges reach the
      // stitching (§8 of the reading doc). Here the raised front tilts the top edge
      // by most of the amount that squares it and the step drops to a 32nd. Nothing
      // was arranged to make that happen — it falls out of 9, 8 and 11.
      //
      // Measured off the run, not off the 8-to-11 chord: the edge is a curve, and
      // the chord is 1.8° flatter than the truth at 11.
      const into = scale(endTangent(P['9'], seams['topside top run']!.segments), -1);
      const offSquare = Math.abs(90 - breakDeg(join.onto.along, into));
      expect(offSquare).toBeLessThan(4);
      expect(0.5 * Math.tan((offSquare * Math.PI) / 180)).toBeLessThan(1 / 32);
    });

    it('lays the underside out as if the top edge were level, and leaves the topside to be corpulent', () => {
      // The underside's own waist is Diagram 1's, unchanged: put a *level* top edge
      // at 11 in place of the drafted one and the book's straight 22-25 line meets
      // it 0.99° out, which is Diagram 1's 0.69° near enough. The drafted edge
      // arrives at 11 falling 10.47° instead, and the two add to the 11.5° the blend
      // actually has to absorb.
      //
      // Worth pinning because it says where the book put the corpulency: entirely
      // in the topside. Nothing here was arranged to make it come out — the
      // underside points are read straight off Diagram 2's own instructions.
      const chord: Path = {
        start: P['25'],
        segments: [{ kind: 'line', to: waist.leaving.segments[waist.leaving.segments.length - 1]!.to }],
      };
      const level: Path = { start: { x: P['11'].x - 12, y: P['11'].y }, segments: [{ kind: 'line', to: P['11'] }] };
      expect(breakAcross(level, chord, sewn)).toBeCloseTo(0.99, 1);
      expect(breakAcross(waist.arriving, chord, sewn)).toBeCloseTo(11.46, 1);
      const arriving = endTangent(P['9'], seams['topside top run']!.segments);
      expect((Math.atan2(arriving.y, arriving.x) * 180) / Math.PI).toBeCloseTo(-10.47, 1);
    });

    it('leaves the two side seams setting off from their corners on the same bearing', () => {
      // Diagram 3's are 1.24° apart, which is recorded as a defect. This draft's
      // agree, as Diagram 1's do.
      expect(breakDeg(join.onto.along, join.moving.along)).toBeCloseTo(0, 6);
    });
  });
});

describe('the leg seams and the tailor\u2019s rule', () => {
  // The 18th edition's table moves this draft's knee, and the same lay has to hold there.
  it.each([['17th', undefined], ['18th', CPG18_CORPULENT_TROUSER_POINTS]] as const)('never bows the leg seams inward at the knee (%s)', (_, table) => {
    // The tailor's rule on the stick-drawn stretches: the seam leaves the knee
    // along the continued below-knee rule \u2014 the hollow develops only above. The
    // committed shaper interval puts the departure within 2\u00b0, and this holds the
    // rule against anyone sliding the shaper figures later: at one inch above the
    // knee the run stands no more than a small allowance inside the rule.
    const { seams, points } = draftCorpulentTrouserPieces(CORPULENT_EXAMPLE_MEASURES, {}, table);
    for (const [run, knee, hem] of [
      [seams['topside inseam']!, points['18'], points['16']],
      [seams['underside inseam']!, points['32'], points['33']],
    ] as const) {
      const rule = { x: knee.x - hem.x, y: knee.y - hem.y };
      const n = Math.hypot(rule.x, rule.y);
      const dir = { x: rule.x / n, y: rule.y / n };
      const pts = flatten({ start: knee, segments: run.stretches[1]!.segments });
      let acc = 0;
      let q = pts[0]!;
      for (let i = 1; i < pts.length && acc < 1; i++) {
        acc += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
        q = pts[i]!;
      }
      // Signed offset off the continued rule; positive is toward the crease
      // (crease side is +x, the rule runs upward) \u2014 the inward side.
      const rel = { x: q.x - knee.x, y: q.y - knee.y };
      const inward = -(dir.x * rel.y - dir.y * rel.x);
      expect(inward).toBeLessThan(0.06);
    }
  });
});
