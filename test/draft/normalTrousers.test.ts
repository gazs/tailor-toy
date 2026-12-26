import { describe, expect, it } from 'vitest';
import { EXAMPLE_MEASURES, validate } from '../../src/draft/measures';
import { fillMissing, proportionAt, proportionsForChest } from '../../src/draft/proportions';
import { draftNormalTrousers } from '../../src/draft/cpg/normalTrousers';
import type { Measures } from '../../src/draft/measures';
import { draftNormalTrouserPieces } from '../../src/draft/cpg/normalTrouserPieces';
import { ensureClosed, flatten, pointInPath, segmentStart } from '../../src/geom/path';
import { tangentAt } from '../../src/geom/bezier';
import type { Path, Point } from '../../src/geom/types';

const { points: P, d } = draftNormalTrousers(EXAMPLE_MEASURES);

/** Approximate equality in inches, to a thousandth — far finer than a draft is marked. */
const near = (a: number, b: number): void => expect(a).toBeCloseTo(b, 3);

/** Draft space is y-up; the emitted pieces are y-down. */
const flip = (p: Point): Point => ({ x: p.x, y: -p.y });

describe('measures', () => {
  it('derives the scale and the bodyrise the book quotes', () => {
    // "Scale equals half seat 19" and "the bodyrise 13ins" for 44 sideseam, 31 leg.
    expect(d.scale).toBe(19);
    expect(d.bodyrise).toBe(13);
  });

  it('accepts the worked example and rejects nonsense', () => {
    expect(validate(EXAMPLE_MEASURES)).toEqual([]);
    // A leg longer than the sideseam gives a negative bodyrise, which folds the
    // pattern over itself rather than failing visibly.
    expect(validate({ ...EXAMPLE_MEASURES, leg: 50 })[0]).toMatch(/bodyrise/);
    expect(validate({ ...EXAMPLE_MEASURES, waist: -1 })[0]).toMatch(/positive/);
  });

  it('accepts a bell bottom, and drafts the leg flared', () => {
    // A knee narrower than the bottom is a style, not an error.
    const bell: Measures = { ...EXAMPLE_MEASURES, knee: 18, bottom: 19 };
    expect(validate(bell)).toEqual([]);

    // 12/13 are the bottom line's two edges, 14/15 the knee's. The leg widens
    // on both sides rather than only appearing to, so this is the flare itself.
    const { points } = draftNormalTrousers(bell);
    expect(points['13'].x).toBeGreaterThan(points['15'].x);
    expect(points['12'].x).toBeLessThan(points['14'].x);
  });
});

describe('table of proportions', () => {
  it('reads a tabulated column exactly', () => {
    expect(proportionAt('seat', 38)).toBe(40);
    expect(proportionAt('waist', 36)).toBe(32.5);
    expect(proportionAt('insideLeg', 36)).toBe(31);
    expect(proportionAt('outsideLeg', 36)).toBe(43);
  });

  it('interpolates between columns rather than snapping to one', () => {
    // A 37 chest is an ordinary customer; rounding them to 36 or 38 would move
    // every derived value by a whole step of the table.
    expect(proportionAt('seat', 37)).toBe(39);
    expect(proportionAt('waist', 37)).toBeCloseTo(33.25, 10);
  });

  it('clamps outside the tabulated range', () => {
    expect(proportionAt('seat', 20)).toBe(33);
    expect(proportionAt('seat', 99)).toBe(52);
  });

  it('fills only what is missing and says what it filled', () => {
    const { measures, filled } = fillMissing({ waist: 32, seat: 38 }, 36);
    // Given measures survive untouched, even where they disagree with the table.
    expect(measures.waist).toBe(32);
    expect(measures.seat).toBe(38);
    expect(filled).not.toContain('waist');
    expect(filled).toContain('sideseam');
    expect(measures.sideseam).toBe(43);
    expect(measures.leg).toBe(31);
    // Knee and bottom are garment widths with no table row.
    expect(filled).toContain('knee');
    expect(measures.bottom).toBe(19);
  });

  it('gives a complete set from a chest alone', () => {
    const { measures } = fillMissing({}, 38);
    expect(validate(measures)).toEqual([]);
    expect(proportionsForChest(38).seat).toBe(40);
  });
});

describe('the topside draft', () => {
  it('places the construction points where the book says', () => {
    near(P.O.x, 0);
    near(P.O.y, 0);
    near(P['1'].y, 13); // bodyrise up from O
    near(P['2'].y, 11); // 2in down from 1
    near(P['3'].y, 19 / 6); // one-sixth scale up
    near(P['4'].x, 19 / 6); // one-sixth scale right
    near(P['5'].x, 10); // quarter seat + 1/2
    near(P['9'].x, -19 / 6); // one-sixth scale left
  });

  it('squares 6 above 5, and 3 above O', () => {
    near(P['6'].x, P['5'].x);
    near(P['6'].y, P['3'].y);
    near(P['3'].x, P.O.x);
  });

  it('applies the waist at 2-7 and carries it to the top line at 1-8', () => {
    near(P['7'].x - P['2'].x, 8.5); // quarter waist + 1/2
    // The top edge is a quarter inch wider than the waist 2in below it.
    near(P['8'].x - P['1'].x, 8.75);
    near(P['8'].y, P['1'].y);
  });

  it('sets the leg, knee and bottom lines', () => {
    near(P['10'].y, -(31 + 0.25)); // leg plus a 1/4in seam, down from 4
    near(P['10'].x, P['4'].x);
    // Knee: half of 4->10, less 2in.
    near(P['11'].y, P['4'].y - (31.25 / 2 - 2));
    // Bottom and knee are squared out symmetrically about the leg centre line.
    near(P['13'].x - P['10'].x, 19 / 4);
    near(P['10'].x - P['12'].x, 19 / 4);
    near(P['15'].x - P['11'].x, 23 / 4);
    near(P['11'].x - P['14'].x, 23 / 4);
    near(P['12'].y, P['13'].y);
    near(P['14'].y, P['15'].y);
  });

  it('offers D as the dress variant, ½in inboard of the fork at 9', () => {
    // The topside's fork is 9. D narrows it by ½in "for dress"; it is an
    // option, not the default, so it is computed and labelled but no outline
    // runs to it. See TOPSIDE_FORK in seatSeam.ts.
    near(P.D.x - P['9'].x, 0.5);
    // Horizontal only: no vertical shift.
    near(P.D.y, P['9'].y);
    expect(P.D.x).toBeGreaterThan(P['9'].x);
  });

  it('raises the bottom 1in at A', () => {
    near(P.A.y - P['10'].y, 1);
    near(P.A.x, P['10'].x);
  });

  it('cuts a military hem: topside up 1in at A, underside down ½in at B', () => {
    // A and B are marked on the diagram and never mentioned in the text. They
    // are a pair: the topside is shorter at the centre and the underside
    // longer, which slants the hem so the trouser sits over the shoe with
    // minimal break.
    near(P['10'].y - P.B.y, 0.5);
    near(P.B.x, P['10'].x);
    near(P.A.x, P.B.x); // both on the leg centre line
    expect(P.A.y).toBeGreaterThan(P['10'].y); // topside rises
    expect(P.B.y).toBeLessThan(P['10'].y); // underside drops
    near(P.A.y - P.B.y, 1.5); // 1in up plus ½in down
  });
});

describe('the underside draft', () => {
  it('places 16 where the tailor put it, inside the book’s sweep', () => {
    // The page sweeps 16 from 9 about 14; the tailor placed it instead, at
    // 5⅜ left of O and ½ below the fork line (`FORK_FROM_O`), about 0.22in inside
    // that arc. Pinned so a return to the sweep shows up here.
    near(P['16'].x, P.O.x - 5.375);
    near(P['16'].y, P.O.y - 0.5);
    const r9 = Math.hypot(P['9'].x - P['14'].x, P['9'].y - P['14'].y);
    const r16 = Math.hypot(P['16'].x - P['14'].x, P['16'].y - P['14'].y);
    expect(r9 - r16).toBeGreaterThan(0.2);
    // 16 lands outboard of 9, widening the underside at the fork.
    expect(P['16'].x).toBeLessThan(P['9'].x);
  });

  it('widens the underside by 1in at the knee and bottom', () => {
    near(P['14'].x - P['17'].x, 1);
    near(P['17'].y, P['14'].y);
    near(P['12'].x - P['18'].x, 1);
    near(P['18'].y, P['12'].y);
  });

  it('places 19 and 20 on the seat-seam vertical', () => {
    near(P['19'].x, (P.O.x + P['9'].x) / 2);
    near(P['20'].y, 19 / 3 + 1);
    near(P['20'].x, P.O.x);
  });

  it('shares the seat measure between the two pieces', () => {
    // "half seat measure plus 2½ins" total, of which the topside takes 3->6.
    const total = 38 / 2 + 2.5;
    const topside = Math.hypot(P['6'].x - P['3'].x, P['6'].y - P['3'].y);
    const underside = Math.hypot(P['21'].x - P['20'].x, P['21'].y - P['20'].y);
    near(topside + underside, total);
    // 21 lands on the seat line, just outboard of the topside's 6.
    near(P['21'].y, P['3'].y);
    expect(P['21'].x).toBeGreaterThan(P['6'].x);
  });

  it('shares the waist measure between the two pieces', () => {
    const total = 32 / 2 + 2;
    const topside = Math.hypot(P['7'].x - P['2'].x, P['7'].y - P['2'].y);
    const underside = Math.hypot(P['24'].x - P['23'].x, P['24'].y - P['23'].y);
    near(topside + underside, total);
  });

  it('sets out the back seam on the 19-20 line, extended', () => {
    // The underside back seam is laid out by the line through 19 and 20 —
    // which is what 19 is for. Running it up the vertical through O instead
    // left 19 unused and put the whole seam in the wrong place.
    near(P['22'].y - P['1'].y, 2.5);
    const onLine = (p: { x: number; y: number }): number =>
      (P['20'].x - P['19'].x) * (p.y - P['19'].y) - (P['20'].y - P['19'].y) * (p.x - P['19'].x);
    near(onLine(P['22']), 0);
    // 22 is beyond 20, up past the top line, not between 19 and 20.
    expect(P['22'].y).toBeGreaterThan(P['20'].y);
  });

  it('hollows the seam ⅜in in from that line, at the 1-25 line', () => {
    // 23 is where the seam is pulled in off its straight construction line.
    // Hollowing the wrong way would put the seam outside the pattern.
    near(P['23'].y, P['1'].y);
    const crossingX =
      P['19'].x + ((P['20'].x - P['19'].x) * (P['1'].y - P['19'].y)) / (P['20'].y - P['19'].y);
    near(P['23'].x - crossingX, 0.375);
    expect(P['23'].x).toBeGreaterThan(crossingX);
  });

  it('slopes the underside waist: 23 up on the 1-25 line, 24 down on the 2-7 line', () => {
    // The tape is held at 23, up at the back seam, and swung down to meet the
    // 2-7 line at the side. So the waistline is not level.
    near(P['23'].y, P['1'].y);
    near(P['24'].y, P['2'].y);
    expect(P['24'].y).toBeLessThan(P['23'].y);
  });

  it('runs the dart square to the 22-25 line, not straight down', () => {
    // 29 sits on the underside waistline, the 23-24 line — which slopes, so
    // this is a point on that line rather than a fixed height.
    const onWaistline =
      (P['24'].x - P['23'].x) * (P['29'].y - P['23'].y) -
      (P['24'].y - P['23'].y) * (P['29'].x - P['23'].x);
    near(onWaistline, 0);
    // 28 is up on the waist run, above the waistline the dart crosses.
    expect(P['28'].y).toBeGreaterThan(P['29'].y);
    // 4½in TIP TO TIP — the dart is double-ended, so the book's length is the
    // whole thing, not just the part below the waistline. 29 falls between.
    near(Math.hypot(P['30'].x - P['28'].x, P['30'].y - P['28'].y), 4.5);
    expect(P['30'].y).toBeLessThan(P['29'].y);
    expect(Math.hypot(P['29'].x - P['28'].x, P['29'].y - P['28'].y)).toBeLessThan(4.5);

    // Square to 22-25: the dart direction dotted with that line is zero. A
    // dart dropped vertically instead leans across the waist rather than
    // with it.
    const line = { x: P['25'].x - P['22'].x, y: P['25'].y - P['22'].y };
    const dart = { x: P['30'].x - P['29'].x, y: P['30'].y - P['29'].y };
    near((line.x * dart.x + line.y * dart.y) / Math.hypot(line.x, line.y), 0);

    // 28, 29 and 30 are collinear — one straight dart, not a dog-leg.
    const cross =
      (P['29'].x - P['28'].x) * (P['30'].y - P['28'].y) - (P['29'].y - P['28'].y) * (P['30'].x - P['28'].x);
    near(cross, 0);
    // And it really does lean, rather than hanging vertically.
    expect(Math.abs(P['30'].x - P['29'].x)).toBeGreaterThan(0.1);
  });

  it('raises the back above the top line', () => {
    // The underside rises behind the topside — that is what makes trousers sit.
    expect(P['22'].y).toBeGreaterThan(P['1'].y);
    near(P['22'].y - P['1'].y, 2.5);
  });

  it('sets out the fishtail step: 22-26-27 is a right angle with 1½in legs', () => {
    // Both 1½in figures are the book's. What the text leaves out is that the
    // first runs along the 22-25 line and the second is square to it.
    near(Math.hypot(P['26'].x - P['22'].x, P['26'].y - P['22'].y), 1.5);
    near(Math.hypot(P['27'].x - P['26'].x, P['27'].y - P['26'].y), 1.5);

    // 26 is ON the 22-25 line.
    const onLine =
      (P['25'].x - P['22'].x) * (P['26'].y - P['22'].y) - (P['25'].y - P['22'].y) * (P['26'].x - P['22'].x);
    near(onLine, 0);

    // Right angle at 26.
    const a = { x: P['22'].x - P['26'].x, y: P['22'].y - P['26'].y };
    const b = { x: P['27'].x - P['26'].x, y: P['27'].y - P['26'].y };
    near(a.x * b.x + a.y * b.y, 0);

    // 27 stands off the waist line, not into the piece.
    expect(P['27'].y).toBeGreaterThan(P['22'].y);
  });

  it('gives a fishtail back: 22-27 straight, then a sweep to 25', () => {
    // 27 really is a peak, standing above both ends of the waist.
    expect(P['27'].y).toBeGreaterThan(P['22'].y);
    expect(P['27'].y).toBeGreaterThan(P['25'].y);
  });

  it('dives the waist run under the 22-25 line at 28', () => {
    // The run from the peak to the side seam is not a straight chord: it
    // sweeps under the 22-25 line about where 28 falls, and 28 is the low
    // point of that dive.
    const side = (q: { x: number; y: number }): number =>
      (P['25'].x - P['22'].x) * (q.y - P['22'].y) - (P['25'].y - P['22'].y) * (q.x - P['22'].x);

    // 6 is deep inside the piece; 28 must be on the same side of the line.
    expect(Math.sign(side(P['28']))).toBe(Math.sign(side(P['6'])));
    // ... while 27, the peak, is on the other.
    expect(Math.sign(side(P['27']))).toBe(-Math.sign(side(P['6'])));

    // 28 is 3½in from 25 measured along the waist line, then hollowed off it.
    const onWaist = {
      x: P['25'].x + ((P['22'].x - P['25'].x) / Math.hypot(P['22'].x - P['25'].x, P['22'].y - P['25'].y)) * 3.5,
      y: P['25'].y + ((P['22'].y - P['25'].y) / Math.hypot(P['22'].x - P['25'].x, P['22'].y - P['25'].y)) * 3.5,
    };
    near(Math.hypot(P['28'].x - onWaist.x, P['28'].y - onWaist.y), 0.25);
  });

  it('keeps the dart below the waist run, where it belongs', () => {
    // A flattened waist run pushes 28 high enough that the dart starts above the
    // waistline instead of hanging from it.
    expect(P['28'].y).toBeLessThan(P['27'].y);
    expect(P['29'].y).toBeLessThan(P['28'].y);
    expect(P['30'].y).toBeLessThan(P['29'].y);
  });

});

describe('the draft as a whole', () => {
  it('is parametric: a bigger seat gives a proportionally bigger draft', () => {
    const bigger: Measures = { ...EXAMPLE_MEASURES, seat: 44, waist: 38 };
    const { points: Q, d: dq } = draftNormalTrousers(bigger);
    expect(dq.scale).toBe(22);
    // Every seat-derived width grows with it.
    expect(Q['5'].x).toBeGreaterThan(P['5'].x);
    expect(Q['3'].y).toBeGreaterThan(P['3'].y);
    expect(Q['9'].x).toBeLessThan(P['9'].x);
    // The leg length is unchanged, so the bottom line has not moved.
    near(Q['10'].y, P['10'].y);
  });

  it('drafts every plausible figure without a non-finite coordinate', () => {
    // 21 is found by swinging a tape from 20 down to the seat line, which can
    // in principle fall short. It never does: the reach is seat/4 + 2 and the
    // drop is only seat/12 + 1, so the reach wins for every positive seat.
    // `onHorizontal`'s throw is therefore defensive, not a reachable branch —
    // this sweep is what says so.
    for (let seat = 28; seat <= 56; seat += 2) {
      for (const legs of [
        { sideseam: 40, leg: 28 },
        { sideseam: 44, leg: 31 },
        { sideseam: 48, leg: 33 },
      ]) {
        const m: Measures = {
          waist: seat - 6,
          seat,
          ...legs,
          knee: seat * 0.6,
          bottom: seat * 0.5,
        };
        expect(validate(m)).toEqual([]);
        const { points } = draftNormalTrousers(m);
        for (const [id, pt] of Object.entries(points)) {
          expect(Number.isFinite(pt.x), `${id}.x for seat ${seat}`).toBe(true);
          expect(Number.isFinite(pt.y), `${id}.y for seat ${seat}`).toBe(true);
        }
      }
    }
  });
});

describe('the drafted pieces', () => {
  const { pieces, seams } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
  const underside = pieces.find((x) => x.label === 'underside')!;
  const world = flip;

  it('cuts the dart out as a double-ended lens', () => {
    // Widest at 29 and closing to nothing at BOTH 28 and 30 — a fish dart, not
    // a notch in the waist edge. So 29 sits in a hole: inside the outline's
    // bounding shape, but not part of the cloth.
    expect(pointInPath(underside.path, world(P['29']))).toBe(false);

    // The tips are on the boundary, and either side of them is cloth.
    const along = (t: number) => ({
      x: P['28'].x + (P['30'].x - P['28'].x) * t,
      y: P['28'].y + (P['30'].y - P['28'].y) * t,
    });
    expect(pointInPath(underside.path, world(along(0.5)))).toBe(false);
    // Just past the lower tip, back into the cloth.
    expect(pointInPath(underside.path, world(along(1.1)))).toBe(true);
  });

  it('gives 7-8 and 24-25 the same shape, so they sew together', () => {
    // The topside's 8-7 and the underside's 25-24 are joined at the side seam.
    // They must be the same shape — and they are in fact the identical vector,
    // ¼in out over 2in of rise, so matching them costs nothing.
    const topsideEdge = { x: P['8'].x - P['7'].x, y: P['8'].y - P['7'].y };
    const undersideEdge = { x: P['25'].x - P['24'].x, y: P['25'].y - P['24'].y };
    near(topsideEdge.x, undersideEdge.x);
    near(topsideEdge.y, undersideEdge.y);
    near(topsideEdge.x, 0.25);
    near(topsideEdge.y, 2);

    // Both are drawn as straight lines. Fairing the topside's into a six-point
    // spline down the whole side seam, against a straight underside, leaves the
    // two not matching.
    expect(hasStraightEdge(pieces.find((x) => x.label === 'topside')!.path, P['8'], P['7'])).toBe(true);
    expect(hasStraightEdge(underside.path, P['25'], P['24'])).toBe(true);
  });

  it('keeps the waist run continuous through 28', () => {
    // A double-ended dart does not interrupt the edge: the run from 27 to 25
    // passes through 28, and the dart hangs off it as a pinch in the ring.
    //
    // Probed off the run itself rather than off the chords 27-28 and 28-25. The
    // sweep stands well clear of its chords — the fishtail stretch bows 3/8in
    // away from its own — so a fixed step down from a chord midpoint says more
    // about how much the edge is shaped than about whether it is continuous,
    // which is what this test is for.
    const sweep = seams['underside waist sweep']!;
    let from: Point = P['27'];
    const onTheRun: Point[] = [];
    for (const seg of sweep.segments) {
      if (seg.kind === 'cubic') {
        // de Casteljau at t = ½.
        onTheRun.push({
          x: (from.x + 3 * seg.c1.x + 3 * seg.c2.x + seg.to.x) / 8,
          y: (from.y + 3 * seg.c1.y + 3 * seg.c2.y + seg.to.y) / 8,
        });
      }
      from = seg.to;
    }
    expect(onTheRun.length).toBeGreaterThanOrEqual(2);
    for (const on of onTheRun) {
      expect(pointInPath(underside.path, world({ x: on.x, y: on.y - 0.25 }))).toBe(true);
    }
  });
});

describe('the shape of the seams', () => {
  const { pieces } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
  const topside = pieces.find((x) => x.label === 'topside')!;
  const underside = pieces.find((x) => x.label === 'underside')!;

  it('draws the lower side seam with a rule, on both pieces', () => {
    // 15 to 13 is below the knee, where a tailor uses a straight edge. It is
    // also where the two pieces are sewn to each other, so "similar" is not
    // enough: the same straight line on both is the only way they match.
    expect(hasStraightEdge(topside.path, P['15'], P['13'])).toBe(true);
    expect(hasStraightEdge(underside.path, P['15'], P['13'])).toBe(true);
  });

  it('keeps the run below the fork line reading as straight', () => {
    // Fitted as one spline through 7-6-5-15-13, the hip bulge above 5 leaks down
    // and bows this stretch. 15 itself sits 0.175in inside the 5-13 chord, so any
    // seam through it deviates at least that much; the hip's turn carrying on
    // past 5 into the leg, with no curvature step, adds 0.09.
    const off = deviationOf(topside.path, P['5'], P['13']);
    expect(off).toBeGreaterThan(0.17);
    expect(off).toBeLessThan(0.27);
  });

  it('puts the side seam fullness above the fork line, not below it', () => {
    // The hip. Over the seat the seam stands proud of the straight line from
    // the waist; below the fork line it must not.
    expect(deviationOf(topside.path, P['7'], P['5'])).toBeGreaterThan(0.2);
  });

  it('never bows the leg seams inward at the knee', () => {
    // The tailor's rule on the stick-drawn stretches: the seam leaves the knee
    // along the continued below-knee rule — the hollow develops only above. The
    // committed shaper intervals put the departure within 2°, and this holds the
    // rule against anyone sliding the shaper figures later: at one inch above the
    // knee the run stands no more than a small allowance inside the rule.
    const { seams, points } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
    for (const [run, knee, hem] of [
      [seams['topside inseam']!, points['14'], points['12']],
      [seams['underside inseam']!, points['17'], points['18']],
    ] as const) {
      const rule = { x: knee.x - hem.x, y: knee.y - hem.y };
      const n = Math.hypot(rule.x, rule.y);
      const dir = { x: rule.x / n, y: rule.y / n };
      const pts = flatten({ start: knee, segments: run.stretches[1]!.segments });
      let acc = 0;
      let q = pts[0]!;
      for (let i = 1; i < pts.length && acc < 1; i++) {
        const seg = Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
        acc += seg;
        q = pts[i]!;
      }
      // Signed offset off the continued rule; positive is toward the crease
      // (crease side is +x, the rule runs upward) — the inward side.
      const rel = { x: q.x - knee.x, y: q.y - knee.y };
      const inward = -(dir.x * rel.y - dir.y * rel.x);
      expect(inward).toBeLessThan(0.06);
    }
  });

  it('leaves the deliberate straight lines straight', () => {
    // Each of these is drawn against a rule in the book, and each has at some
    // point been quietly bowed by a fitter reaching for the points either side.
    expect(hasStraightEdge(topside.path, P['1'], P['8'])).toBe(true);
    expect(hasStraightEdge(topside.path, P['8'], P['7'])).toBe(true);
    expect(hasStraightEdge(topside.path, P['12'], P['14'])).toBe(true);
    expect(hasStraightEdge(underside.path, P['22'], P['27'])).toBe(true);
    expect(hasStraightEdge(underside.path, P['25'], P['24'])).toBe(true);
    expect(hasStraightEdge(underside.path, P['18'], P['17'])).toBe(true);
  });

  it('has no corner where the inseam meets the knee', () => {
    // The rule hands over to the curve at 14 and at 17. A corner there would
    // be a crease in the finished leg.
    for (const path of [topside.path, underside.path]) {
      for (const id of ['14', '17'] as const) {
        const bend = cornerAt(path, flip(P[id]));
        if (bend !== null) expect(bend).toBeLessThan(0.5);
      }
    }
  });

  it('runs the fishtail sweep under the 22-25 line and back up to 25', () => {
    // The illustration shows the waist run diving below the straight line from
    // 22 to 25 around 28. 28 is 0.97in under it, and the seam should follow.
    expect(deviationOf(underside.path, P['27'], P['25'])).toBeGreaterThan(0.9);
  });
});

/**
 * The furthest the piece's boundary strays from the straight line between two
 * draft points, measured along the run that joins them.
 *
 * Walks the ring from `a` to `b` the short way round — the pattern's outline
 * is a closed loop, so both arcs join the points and only one is the seam.
 */
function deviationOf(path: Path, a: Point, b: Point): number {
  const wa = flip(a);
  const wb = flip(b);
  const pts = flatten(path, 1e-4);
  const nearest = (q: Point): number => {
    let best = 0;
    let bestD = Infinity;
    pts.forEach((p, i) => {
      const dd = Math.hypot(p.x - q.x, p.y - q.y);
      if (dd < bestD) {
        bestD = dd;
        best = i;
      }
    });
    return best;
  };
  const i = nearest(wa);
  const j = nearest(wb);
  const run = i <= j ? pts.slice(i, j + 1) : [...pts.slice(i), ...pts.slice(0, j + 1)];

  const dx = wb.x - wa.x;
  const dy = wb.y - wa.y;
  const span = Math.hypot(dx, dy);
  return Math.max(...run.map((p) => Math.abs((p.x - wa.x) * dy - (p.y - wa.y) * dx) / span));
}

/**
 * The angle in radians between the two segments meeting at `at`, or null if no
 * vertex of the path lands there. Zero means they continue each other.
 */
function cornerAt(path: Path, at: Point): number | null {
  const closed = ensureClosed(path);
  for (let i = 0; i < closed.segments.length; i++) {
    const seg = closed.segments[i]!;
    if (Math.hypot(seg.to.x - at.x, seg.to.y - at.y) > 1e-9) continue;
    const next = closed.segments[(i + 1) % closed.segments.length]!;
    const from = segmentStart(closed, i);
    const incoming =
      seg.kind === 'line'
        ? { x: seg.to.x - from.x, y: seg.to.y - from.y }
        : tangentAt({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, 1);
    const outgoing =
      next.kind === 'line'
        ? { x: next.to.x - seg.to.x, y: next.to.y - seg.to.y }
        : tangentAt({ p0: seg.to, c1: next.c1, c2: next.c2, p3: next.to }, 0);
    return Math.abs(
      Math.atan2(
        incoming.x * outgoing.y - incoming.y * outgoing.x,
        incoming.x * outgoing.x + incoming.y * outgoing.y,
      ),
    );
  }
  return null;
}

/**
 * True when `path` contains a straight segment running between the two draft
 * points (in either direction). Draft space is y-up, the path y-down.
 */
function hasStraightEdge(path: Path, a: Point, b: Point): boolean {
  const same = (p: Point, q: Point): boolean => Math.hypot(p.x - q.x, p.y - q.y) < 1e-9;
  const wa = flip(a);
  const wb = flip(b);
  return path.segments.some((seg, i) => {
    if (seg.kind !== 'line') return false;
    const from = i === 0 ? path.start : path.segments[i - 1]!.to;
    return (same(from, wa) && same(seg.to, wb)) || (same(from, wb) && same(seg.to, wa));
  });
}
