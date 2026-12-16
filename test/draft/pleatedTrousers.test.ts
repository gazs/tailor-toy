import { describe, expect, it } from 'vitest';
import { CPG18_PLEATED_TROUSER_POINTS } from '../../src/draft/cpg18/pleatedTrousers';
import { validate } from '../../src/draft/measures';
import { PLEATED_EXAMPLE_MEASURES, draftPleatedTrousers, type PleatedTrouserPointId } from '../../src/draft/cpg/pleatedTrousers';
import { draftPleatedTrouserPieces } from '../../src/draft/cpg/pleatedTrouserPieces';
import { FRONT_MISS_FIGURE, frontEdge } from '../../src/draft/cpg/pleatedSeatSeam';
import { draftPleatedTrouserAnnotations } from '../../src/draft/cpg/pleatedTrouserAnnotations';
import { bbox, edges, flatten, signedArea } from '../../src/geom/path';
import { closestOnPath, segmentIntersect } from '../../src/geom/intersect';
import type { Path, Point } from '../../src/geom/types';

const { points: P, d } = draftPleatedTrousers(PLEATED_EXAMPLE_MEASURES);

/** Approximate equality in inches, to a thousandth — far finer than a draft is marked. */
const near = (a: number, b: number): void => expect(a).toBeCloseTo(b, 3);

describe('measures', () => {
  it('derives the scale and the bodyrise this draft\'s worked example implies', () => {
    // "Scale equals half seat 19" and the bodyrise (sideseam - leg) = 42 - 30 = 12.
    expect(d.scale).toBe(19);
    expect(d.bodyrise).toBe(12);
  });

  it('accepts the worked example (reusing measures.ts\'s validate, unchanged)', () => {
    expect(validate(PLEATED_EXAMPLE_MEASURES)).toEqual([]);
  });
});

describe('topside', () => {
  it('places 1 below the true waist by the waistband\'s finished depth', () => {
    // 1 from O equals the bodyrise (12) less 1.5in for the waistband.
    near(P['1'].x, 0);
    near(P['1'].y, d.bodyrise - 1.5);
  });

  it('places the seat and fork line points from the (shared) hip=seat measure', () => {
    // "Hip measure" is this system's alternate name for seat throughout the book.
    near(P['3'].x, PLEATED_EXAMPLE_MEASURES.seat / 4 + 1.25); // fork line
    near(P['4'].x, PLEATED_EXAMPLE_MEASURES.seat / 4 + 1.5); // seat line
  });

  it('builds the two pleats to their given widths, collinear along the top edge', () => {
    const y = P['1'].y;
    for (const id of ['5', '15', '16', '17', '18'] as const) near(P[id].y, y);
    near(P['16'].x - P['15'].x, 1.5); // front pleat
    near(P['18'].x - P['17'].x, 1); // back pleat
  });

  it('places 14 diagonally up-left from O, at the given 1.5in length', () => {
    near(Math.hypot(P['14'].x - P['O'].x, P['14'].y - P['O'].y), 1.5);
    expect(P['14'].x).toBeLessThan(P['O'].x); // left
    expect(P['14'].y).toBeGreaterThan(P['O'].y); // up
  });
});

describe('underside', () => {
  it('places 19 and 20 exactly as Normal Trousers\' equivalents', () => {
    near(P['19'].x, (P['O'].x + P['13'].x) / 2);
    near(P['19'].y, 0);
    near(P['20'].y, d.scale / 3 + 1);
  });

  it('sizes the dart 4.5in long, with 24 three-and-a-half inches from 23', () => {
    near(Math.hypot(P['24'].x - P['23'].x, P['24'].y - P['23'].y), 3.5);
    near(Math.hypot(P['25'].x - P['24'].x, P['25'].y - P['24'].y), 4.5);
  });

  it('runs the dart square to the waist edge it opens out of, and into the body', () => {
    // Diagram 3 draws both mouth corners ON the 21-to-23 run, and the mouth is
    // spread across the dart's own axis — which only lands on that run if the axis
    // is square to it. Straight down would leave one corner off the edge.
    const edge = { x: P['23'].x - P['21'].x, y: P['23'].y - P['21'].y };
    const axis = { x: P['25'].x - P['24'].x, y: P['25'].y - P['24'].y };
    near(edge.x * axis.x + edge.y * axis.y, 0);
    expect(P['25'].y).toBeLessThan(P['24'].y); // below the waist, not above it
    // 24 is on the edge, so squareness makes the lean the edge's own slope: about
    // 12 degrees off vertical, leaning towards the back seam, as drawn.
    const leanDeg = (Math.atan2(P['24'].x - P['25'].x, P['24'].y - P['25'].y) * 180) / Math.PI;
    expect(leanDeg).toBeGreaterThan(8);
    expect(leanDeg).toBeLessThan(16);
  });

  it('sweeps 26 from 13, pivoting on 11, at the given 2.5in arc length', () => {
    const r1 = Math.hypot(P['13'].x - P['11'].x, P['13'].y - P['11'].y);
    const r2 = Math.hypot(P['26'].x - P['11'].x, P['26'].y - P['11'].y);
    // Equal radii from the pivot is the point: it is what keeps the underside
    // inseam the same length as the topside one, exactly as in Normal Trousers.
    near(r1, r2);
  });

  it('widens the underside by 1in at the knee and bottom, same pattern as Normal Trousers\' 17/18', () => {
    near(P['11'].x - P['27'].x, 1);
    near(P['9'].x - P['28'].x, 1);
  });
});

describe('pleats', () => {
  const annotations = draftPleatedTrouserAnnotations(P);
  const folds = annotations.filter((a) => a.kind === 'guide' && a.role === 'fold');

  // The project's pleat notation: three vertical lines per pleat (the mouth's
  // beginning and end, and the halfway fold line) plus two down-pointing
  // chevrons of two arms each. Two pleats, so fourteen fold guides.
  const verticals = folds.filter((f) => f.kind === 'guide' && Math.abs(f.a.x - f.b.x) < 1e-9);
  const arms = folds.filter((f) => f.kind === 'guide' && Math.abs(f.a.x - f.b.x) >= 1e-9);

  it('draws each pleat as three lines and two chevrons, and nothing else as a fold', () => {
    expect(folds).toHaveLength(14);
    expect(verticals).toHaveLength(6);
    expect(arms).toHaveLength(8);
  });

  it('hangs the mouth lines from the top edge, at their own points', () => {
    const starts = verticals.map((f) => (f.kind === 'guide' ? f.a : null));
    for (const id of ['15', '16', '17', '18'] as const) {
      // World space, so the top edge is at -y — same flip every annotation gets.
      expect(starts).toContainEqual({ x: P[id].x, y: -P[id].y });
    }
  });

  it('runs them straight down, the front pleat 6in and the back 5in', () => {
    for (const fold of verticals) {
      if (fold.kind !== 'guide') throw new Error('filtered to guides above');
      expect(fold.b.y).toBeGreaterThan(fold.a.y); // downwards, in y-down world space
      const front = fold.a.x < P['17'].x;
      near(fold.b.y - fold.a.y, front ? 6 : 5);
    }
  });

  it('puts each fold line halfway across its mouth', () => {
    const xs = verticals.map((f) => (f.kind === 'guide' ? f.a.x : NaN));
    expect(xs).toContain((P['15'].x + P['16'].x) / 2);
    expect(xs).toContain((P['17'].x + P['18'].x) / 2);
  });

  it('points every chevron down the fold line, arms inside the mouth', () => {
    for (const arm of arms) {
      if (arm.kind !== 'guide') throw new Error('filtered to guides above');
      const front = arm.a.x < P['17'].x;
      const [lo, hi] = front ? [P['15'].x, P['16'].x] : [P['17'].x, P['18'].x];
      near(arm.a.x, (lo + hi) / 2); // apex on the fold line
      expect(arm.a.y).toBeGreaterThan(arm.b.y); // apex below the arm's end (y-down)
      expect(arm.b.x).toBeGreaterThan(lo);
      expect(arm.b.x).toBeLessThan(hi);
    }
  });

  it('stops both pleats clear of the seat line', () => {
    // 6in down from the top edge, against the 7 1/3in this example leaves between
    // the top edge and the seat line — as drawn, the creases run out above it.
    const toSeatLine = P['1'].y - P['2'].y;
    for (const fold of verticals) {
      if (fold.kind !== 'guide') throw new Error('filtered to guides above');
      expect(fold.b.y - fold.a.y).toBeLessThan(toSeatLine);
    }
  });

  it('draws them on the assembled draft too, not only on the skeleton', () => {
    // The pleats are markings the finished topside carries, so they have to be
    // there when the pieces are drafted, not just in the debugging view.
    //
    // Twenty folds on the assembled draft, not fourteen: the turn-ups bring
    // three creases each. Counted separately so a failure says which kind went
    // missing — the pleats' lines are vertical and the turn-up creases
    // horizontal, and the two arrive by different routes (named points versus
    // computed outline).
    const drafted = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES).annotations;
    const all = drafted.filter((a) => a.kind === 'guide' && a.role === 'fold');
    const vertical = all.filter((a) => a.kind === 'guide' && Math.abs(a.a.x - a.b.x) < 1e-9);
    expect(vertical).toHaveLength(6);
    expect(all).toHaveLength(20);
  });
});

describe('assembled pieces', () => {
  const { pieces } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES);
  const topside = pieces.find((p) => p.label === 'topside')!;
  const underside = pieces.find((p) => p.label === 'underside')!;

  /** A drafted point in world space — the pieces are flipped, the point table is not. */
  const world = (id: PleatedTrouserPointId): Point => ({ x: P[id].x, y: -P[id].y });
  const offEdge = (path: Path, at: Point): number => closestOnPath(path, at).dist;
  /** Half of a run, in world space: on the outline only if that run is straight. */
  const midpoint = (a: PleatedTrouserPointId, b: PleatedTrouserPointId): Point => ({
    x: (P[a].x + P[b].x) / 2,
    y: -(P[a].y + P[b].y) / 2,
  });

  it('produces exactly three pieces: topside, underside, waistband', () => {
    expect(pieces.map((p) => p.label)).toEqual(['topside', 'underside', 'waistband']);
  });

  it('runs the topside front edge straight from 1 to beside 2, then hollow through 14 to 13', () => {
    for (const id of ['1', '14', '13'] as const) expect(offEdge(topside.path, world(id))).toBeLessThan(1e-6);
    // 2 is bowed toward, not threaded: the curve clears it by the tailor's read miss
    // and the edge is straight from the miss point up to 1 — `FRONT_MISS_FIGURE`.
    const miss = frontEdge(P).missPoint;
    const missWorld = { x: miss.x, y: -miss.y };
    expect(offEdge(topside.path, missWorld)).toBeLessThan(1e-6);
    expect(offEdge(topside.path, world('2'))).toBeCloseTo(FRONT_MISS_FIGURE.value, 3);
    // Straight, so the halfway mark is on the edge too. Fitted as one curve from 13
    // through 14 to 1 it missed this midpoint by a third of an inch.
    const mid = { x: (world('1').x + missWorld.x) / 2, y: (world('1').y + missWorld.y) / 2 };
    expect(offEdge(topside.path, mid)).toBeLessThan(1e-6);
  });

  it('runs the underside waist edge 21 to 23, and the seat angle line straight to 20', () => {
    for (const id of ['21', '23', '20', '26'] as const) expect(offEdge(underside.path, world(id))).toBeLessThan(1e-6);
    expect(offEdge(underside.path, midpoint('20', '21'))).toBeLessThan(1e-6);
  });

  it('leaves 19 well clear of the underside seat seam — it is a construction point', () => {
    // 19 and 20 fix the seat angle; the seam itself hollows away from the fork line
    // and clears 19 by inches. Fitting the edge through it flattened the hollow.
    expect(offEdge(underside.path, world('19'))).toBeGreaterThan(1);
  });

  it('hangs the 4.5in permanent turn-up off the bottom line of both pieces', () => {
    // World space is y-down, so the turn-up is the lowest thing on each piece.
    // The sides zig-zag now, so this also pins that no fold ever carries the
    // cloth past the raw edge: 4.5in is still the deepest the piece goes.
    for (const piece of [topside, underside]) near(bbox(piece.path).max.y, -P['7'].y + 4.5);
  });

  describe('the permanent turn-up folds back on the leg rather than squaring down', () => {
    // Depths below the bottom line, in world space (y down, so deeper is +y).
    const bottomY = -P['7'].y;
    const widthAt = (piece: Path, depth: number): number => {
      const y = bottomY + depth;
      const hits = edges(piece)
        .map((e) => segmentIntersect(e.a, e.b, { x: -100, y }, { x: 100, y }))
        .filter((x): x is Point => x !== null)
        .map((x) => x.x)
        .sort((a, b) => a - b);
      // A depth landing exactly on a crease is reported by both edges meeting
      // there, so collapse coincident hits before counting.
      const xs = hits.filter((x, i) => i === 0 || x - hits[i - 1]! > 1e-9);
      // Two sides, and only two: a fold does not cut the piece into more of them.
      expect(xs).toHaveLength(2);
      return xs[1]! - xs[0]!;
    };

    it.each([
      { name: 'topside', piece: () => topside.path },
      { name: 'underside', piece: () => underside.path },
    ])('flares, comes back, and flares again down the $name', ({ piece }) => {
      const p = piece();
      // The engraving, measured at 22.4 px/in: the topside is 226.5px wide just
      // under the bottom line and 229.0px at the first crease; 231.0px just under
      // that crease and 227.0px at the second; then 227.0 to 228.0px. The leg
      // tapers in as it descends, so its mirror flares out.
      const atBottom = widthAt(p, 0.01);
      expect(widthAt(p, 1.74)).toBeGreaterThan(atBottom);
      // Squaring straight down makes all four of these equal, so this line alone
      // is what separates the two readings.
      expect(widthAt(p, 1.76)).toBeGreaterThan(widthAt(p, 3.49));
      expect(widthAt(p, 4.49)).toBeGreaterThan(widthAt(p, 3.51));
    });

    it.each([
      { name: 'topside', piece: () => topside.path },
      { name: 'underside', piece: () => underside.path },
    ])('returns the $name to the bottom line\'s own width at the second crease', ({ piece }) => {
      // Band 2 is a reflection of a reflection, so a *translation* of the leg
      // edge — and 1¾ up then 1¾ down lands the cloth back where it started.
      // A mirror applied with the wrong sign fails here and nowhere else.
      near(widthAt(piece(), 3.5), widthAt(piece(), 0));
    });

    it('leans each side by the leg seam it continues, and by that much only', () => {
      // The leg runs 16.5in from the knee line to the bottom and the bottom is
      // 0.75in narrower each side, so k = 0.75/16.5 = 0.04545in out per inch of
      // rise. The first crease therefore sits 1.75k = 0.0795in outboard.
      const k = 0.75 / 16.5;
      near(widthAt(topside.path, 1.75) - widthAt(topside.path, 0), 2 * 1.75 * k);
      near(widthAt(topside.path, 4.5) - widthAt(topside.path, 3.5), 2 * 1 * k);
    });

    it('gives the two pieces different turn-ups', () => {
      // They share the bottom corner at 10 but not their inseam ends — 9 against
      // 28, an inch apart — so each folds its own edges and they are not congruent.
      near(widthAt(underside.path, 0) - widthAt(topside.path, 0), 1);
    });
  });

  it('sizes the waistband from the plate\'s inlay, the waist measure and a seam, and the fixed extension value', () => {
    const waistband = pieces.find((p) => p.label === 'waistband')!;
    const width = 2.25;
    const length = 1 + PLEATED_EXAMPLE_MEASURES.waist / 2 + 0.25 + 3.5;
    // Less what the two ¼in rounded corners take off the extension end.
    const rounding = 2 * (1 - Math.PI / 4) * 0.25 ** 2;
    expect(Math.abs(signedArea(waistband.path))).toBeCloseTo(width * length - rounding, 3);
  });

  it('gives the underside noticeably more area than the topside (it carries the seam allowance)', () => {
    const topside = pieces.find((p) => p.label === 'topside')!;
    const underside = pieces.find((p) => p.label === 'underside')!;
    expect(signedArea(underside.path)).toBeGreaterThan(signedArea(topside.path));
  });

  // The 18th edition's table moves this draft's knee, and the same lay has to hold there.
  it.each([['17th', undefined], ['18th', CPG18_PLEATED_TROUSER_POINTS]] as const)('never bows the leg seams inward at the knee (%s)', (_, table) => {
    // The tailor's rule on the stick-drawn stretches: the seam leaves the knee
    // along the continued below-knee rule — the hollow develops only above. The
    // committed shaper interval puts the departure within 2°, and this holds the
    // rule against anyone sliding the shaper figures later: at one inch above the
    // knee the run stands no more than a small allowance inside the rule.
    const { seams, points } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES, {}, table);
    for (const [run, knee, hem] of [
      [seams['topside inseam']!, points['11'], points['9']],
      [seams['underside inseam']!, points['27'], points['28']],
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
});
