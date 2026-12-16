/**
 * The sewing plan: four panels, six seams, and every pair a stitch that could be sewn.
 *
 * What makes this a check rather than a demonstration is the **inseam gap**. Every
 * English trouser draft here leaves its two inseams a different length —
 * `test/draft/inseams.test.ts` is the open question, and it measures the gap off the
 * seam runs. This file measures it again off the *paired seam*, having found both edges
 * by walking the finished outlines and matching endpoints. If the plan grabbed the wrong
 * edge, or read one of them backwards, it cannot land on the same number by accident.
 *
 * So the numbers below are asserted against the drafts' own, not against constants
 * written down here.
 */

import { describe, expect, it } from 'vitest';
import { runLength } from '../../src/geom/arclen';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import { draftNormalTrousers } from '../../src/draft/cpg/normalTrousers';
import {
  draftNormalTrouserPieces,
  inseamEdges,
  sideSeamEdges,
  flySeamEdge,
  seatSeamEdge,
} from '../../src/draft/cpg/normalTrouserPieces';
import { mirroredLabel, trouserSewingPlan, type SewingPlan, type SewnSeam } from '../../src/draft/sewingPlan';
import { ENTRIES as TROUSERS } from '../../src/draft/trouserCatalog';
import { drapeGarment, mullerMeasures } from '../../src/drape/garments';
import { draftWaistcoatPieces } from '../../src/draft/mtoc/waistcoatPieces';
import { WAISTCOAT_EXAMPLE_MEASURES } from '../../src/draft/waistcoatMeasures';
import { hisWaistcoatMeasures } from '../../src/drape/body';
import { dist } from '../../src/geom/vec';

const built = draftNormalTrouserPieces(EXAMPLE_MEASURES);
const p = draftNormalTrousers(EXAMPLE_MEASURES).points;
const seams = built.seams;

const plan = trouserSewingPlan(built.rings, {
  inseam: inseamEdges(p, seams),
  sideSeam: sideSeamEdges(p, seams),
  flySeam: flySeamEdge(p, seams),
  seatSeam: seatSeamEdge(p, seams),
});

const seam = (join: string, a: string): SewnSeam => {
  const found = plan.seams.find((s) => s.join === join && s.a === a);
  if (found === undefined) throw new Error(`no ${join} on ${a}`);
  return found;
};
const panel = (label: string) => {
  const found = plan.panels.find((q) => q.label === label);
  if (found === undefined) throw new Error(`no panel ${label}`);
  return found;
};

describe('the sewing plan for CPG Diagram 1', () => {
  it('cuts two pieces into four panels — a man has two legs', () => {
    expect(plan.panels.map((q) => q.label).sort()).toEqual([
      'topside',
      'topside mirrored',
      'underside',
      'underside mirrored',
    ]);
  });

  it('sews eight seams: the long ones per leg, the two mirror joins, and a dart per underside', () => {
    expect(plan.seams.map((s) => `${s.join} ${s.a}`).sort()).toEqual([
      'dart underside',
      'dart underside mirrored',
      'flySeam topside',
      'inseam topside',
      'inseam topside mirrored',
      'seatSeam underside',
      'sideSeam topside',
      'sideSeam topside mirrored',
    ]);
  });

  /**
   * The fish, which is a seam and was nearly missed.
   *
   * Diagram 1 cuts a ½in dart out of each underside waist — `fishLensStretch` builds it as
   * a lens hanging off point 28, so the outline leaves the waist edge, goes round, and
   * returns to the very same point. A plan that does not sew it shut hands the solver a
   * waist half an inch too big, at the one place a trouser is held up from.
   *
   * The two ends being one point is also what makes the lens findable: no tolerance sweep,
   * just a ring stretch that closes on itself.
   */
  it('sews the fish shut on each underside, and only on the undersides', () => {
    expect(panel('underside').darts).toHaveLength(1);
    expect(panel('topside').darts).toHaveLength(0);

    // Cut, the fish hangs off one point of the top edge; sewn a seam below it, the two
    // legs cross the sewing line apart, and it opens out of the waist as a V.
    const dart = panel('underside').darts[0]!;
    const points = panel('underside').points;
    const mouth = Math.hypot(points[dart.from]!.x - points[dart.to]!.x, points[dart.from]!.y - points[dart.to]!.y);
    expect(mouth).toBeGreaterThan(0);
    expect(mouth).toBeLessThan(1 / 2);

    // The two sides are one curve folded together at the tip, sewn from where the waist's
    // sewing line, a seam below the sloping top edge, crosses each: a sixteenth or so apart.
    expect(Math.abs(seam('dart', 'underside').lengthA - seam('dart', 'underside').lengthB)).toBeLessThan(1 / 8);
  });

  it('holds each leg together topside-to-underside, and the legs to each other at the rise', () => {
    // `trouserJoins`' own table. The mirror joins name the same piece twice.
    expect([seam('inseam', 'topside').a, seam('inseam', 'topside').b]).toEqual(['topside', 'underside']);
    expect([seam('flySeam', 'topside').a, seam('flySeam', 'topside').b]).toEqual(['topside', 'topside mirrored']);
    expect([seam('seatSeam', 'underside').a, seam('seatSeam', 'underside').b]).toEqual([
      'underside',
      'underside mirrored',
    ]);
  });
});

describe('the seams are the drafts’ own edges, not something found nearby', () => {
  /**
   * The gap, measured the two ways.
   *
   * `inseams.test.ts` takes it off the seam runs directly; this takes it off what the
   * plan paired after walking the outlines. Stated before running: the **topside** is the
   * longer, and by rather less than a quarter inch — `inseams.test.ts` pins the whole
   * discrepancy to the fork stretch and none of it below the knee.
   */
  it('reports the same inseam gap the draft does, and the topside is the longer', () => {
    const topsideRun = seams['topside inseam']!;
    const undersideRun = seams['underside inseam']!;
    const drafted = {
      topside: runLength(p['12'], topsideRun.segments),
      underside: runLength(p['18'], undersideRun.segments),
    };

    const sewn = seam('inseam', 'topside');
    expect(sewn.lengthA).toBeCloseTo(drafted.topside, 9);
    expect(sewn.lengthB).toBeCloseTo(drafted.underside, 9);

    expect(sewn.lengthA).toBeGreaterThan(sewn.lengthB);
    // 0.29 with 16 placed by the tailor inside the book's sweep (`FORK_FROM_O`);
    // 0.36 with the underside's leg on the Long Curve 2 lay its plate reads.
    expect(sewn.lengthA - sewn.lengthB).toBeLessThan(0.4);
  });

  /**
   * The side seams, which this file expected to come out equal and which do not.
   *
   * They are **not** the same run: the topside walks 7-6-5-15-13, through the seat point
   * and the fork level, and the underside walks 24-21-15-13. Only below the knee are the
   * two the same line. So a difference is not on the face of it wrong — but the rule in
   * `docs/reading-tailoring-drafts.md` applies to this seam as much as to the inseam, and
   * this draft leaves 0.097in in it, the topside the longer.
   *
   * Pinned rather than asserted equal, and pinned to the **runs** so that if the drafting
   * changes this goes red rather than silently tracking it. It is a question for the
   * tailor, not a figure to move a point to fix — the same standing as the inseam gap
   * (`inseams.test.ts`), and reached the same way.
   */
  it('leaves 0.097in in the side seam, the topside the longer', () => {
    const sewn = seam('sideSeam', 'topside');
    expect(sewn.lengthA - sewn.lengthB).toBeCloseTo(0.0972, 4);
    expect(sewn.lengthA).toBeGreaterThan(sewn.lengthB);
  });

  it('makes both mirror joins exactly equal, because a reflection cannot differ', () => {
    expect(seam('flySeam', 'topside').lengthA).toBeCloseTo(seam('flySeam', 'topside').lengthB, 12);
    expect(seam('seatSeam', 'underside').lengthA).toBeCloseTo(seam('seatSeam', 'underside').lengthB, 12);
  });
});

describe('every pair is a stitch a machine could sew', () => {
  it('indexes real points on the panels it names', () => {
    for (const s of plan.seams) {
      const a = panel(s.a);
      const b = panel(s.b);
      expect(s.pairs.length).toBeGreaterThan(1);
      for (const [i, j] of s.pairs) {
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThan(a.points.length);
        expect(j).toBeGreaterThanOrEqual(0);
        expect(j).toBeLessThan(b.points.length);
      }
    }
  });

  it('pins both ends of every seam, so no seam can be sewn on skew', () => {
    for (const s of plan.seams) {
      const first = s.pairs[0]!;
      const last = s.pairs[s.pairs.length - 1]!;
      // Corner to corner: the first pair is the two runs' starts and the last their ends.
      // A pairing that drifted would show up here before it showed up in the drape.
      expect(first[0]).not.toEqual(last[0]);
      expect(first[1]).not.toEqual(last[1]);
    }
  });

  it('walks each side monotonically — a seam that doubled back would fold the cloth', () => {
    for (const s of plan.seams) {
      const n = panel(s.a).points.length;
      const steps = s.pairs.slice(1).map(([i], k) => wrapStep(s.pairs[k]![0], i, n));
      const forward = steps.filter((d) => d > 0).length;
      const backward = steps.filter((d) => d < 0).length;
      expect(Math.min(forward, backward)).toBe(0);
    }
  });

  it('mirrors a mirror join index for index, which is what makes the two halves meet', () => {
    for (const s of plan.seams.filter((q) => q.b === mirroredLabel(q.a))) {
      for (const [i, j] of s.pairs) expect(i).toBe(j);
    }
  });
});

/** How far round the ring one index is from the next, signed, taking the short way. */
function wrapStep(from: number, to: number, n: number): number {
  const raw = to - from;
  if (raw > n / 2) return raw - n;
  if (raw < -n / 2) return raw + n;
  return raw;
}

describe('every trouser in the catalog plans', () => {
  it.each(TROUSERS.map((e) => [e.key, e] as const))('%s', (_, e) => {
    const b = e.build(e.example);
    const j = e.joins;
    const plan = trouserSewingPlan(
      b.rings,
      {
        inseam: j.inseamEdges(b.points, b.seams),
        sideSeam: j.sideSeamEdges(b.points, b.seams),
        flySeam: j.flySeamEdge(b.points, b.seams),
        seatSeam: j.seatSeamEdge(b.points, b.seams),
      },
      e.unit,
    );
    expect(plan.seams.filter((s) => s.join === 'inseam')).toHaveLength(2);
  });
});

describe('the garments the Drape page sews', () => {
  const trousers = drapeGarment('muller-no-dart-trousers').plan;
  const waistcoat = drapeGarment('mtoc-single-breasted-waistcoat').plan;
  /** The waistcoat's points as the Drape page drafts them: to the form's own measures. */
  const wp = draftWaistcoatPieces(hisWaistcoatMeasures(WAISTCOAT_EXAMPLE_MEASURES.opening, WAISTCOAT_EXAMPLE_MEASURES.length)).points;
  const find = (plan: SewingPlan, join: string, a: string, b?: string): SewnSeam[] =>
    plan.seams.filter((s) => s.join === join && s.a === a && (b === undefined || s.b === b));

  /**
   * Müller's Wbg is the finished band (*"or the finished waistband"*, p. 8), so the half
   * band is half the Wbg the Drape page drafts to, the form's own. The waist as sewn — fly to
   * side seam on the topside, side seam to centre back on the underside, each dart's inside
   * measuring nothing — lands on it: 43.96 against 44 on the book's example, 37.33 against
   * 37.55 on the form's man.
   */
  it('sews the band onto a waist that, darts closed, is the band', () => {
    const onto = find(trousers, 'waistband', 'waistband');
    expect(onto.map((s) => s.b).sort()).toEqual(['topside', 'underside']);
    const waist = onto.reduce((sum, s) => sum + s.lengthB, 0);
    const half = mullerMeasures().waistband / 2;
    expect(Math.abs(waist - half)).toBeLessThan(0.3);
  });

  it('closes both back darts under the band, and leaves no dart inside sewn to it', () => {
    const under = trousers.panels.find((q) => q.label === 'underside')!;
    expect(under.darts).toHaveLength(2);
    const sewn = find(trousers, 'waistband', 'waistband', 'underside')[0]!.pairs.map(([, j]) => j);
    for (const d of under.darts) for (const j of sewn) expect(j > d.from && j < d.to).toBe(false);
  });

  it('seams the band at the centre back and fastens it at the centre front', () => {
    expect(find(trousers, 'seatSeam', 'waistband', mirroredLabel('waistband'))).toHaveLength(1);
    expect(find(trousers, 'fastening', 'waistband', mirroredLabel('waistband'))).toHaveLength(1);
  });

  /**
   * The shoulder: the back 18 → … and the forepart 18 → 16, the forepart its drafted chord and
   * the back longer by about an eighth (`waistcoatJoins.ts`: *"17 from 16 is ¼″ less"*).
   */
  it('sews the waistcoat shoulder with the back the longer, as drafted', () => {
    const [s] = find(waistcoat, 'shoulderSeam', 'back');
    expect(s!.lengthB).toBeCloseTo(dist(wp['18'], wp['16']), 2);
    expect(s!.lengthA - s!.lengthB).toBeGreaterThan(0.1);
    expect(s!.lengthA - s!.lengthB).toBeLessThan(0.13);
  });

  /**
   * Mark to mark: 24 to BM is one line on both pieces, so equal; BM to the slit the back
   * is longer (the tailor: *"the back IS longer"*).
   */
  it('sews the side seam 24 to BM equal, and BM to the slit with the back longer', () => {
    const [upper, lower] = find(waistcoat, 'sideSeam', 'back');
    expect(upper!.lengthA).toBeCloseTo(upper!.lengthB, 3);
    expect(lower!.lengthA).toBeGreaterThan(lower!.lengthB);
  });

  it('closes the back hem notch and the forepart fish, on both sides', () => {
    for (const label of ['back', 'forepart', mirroredLabel('back'), mirroredLabel('forepart')]) {
      expect(find(waistcoat, 'dart', label)).toHaveLength(1);
    }
  });

  it('buttons the fronts on the centre-front line, the waist button at 22', () => {
    const [tie] = waistcoat.ties;
    expect([tie!.a, tie!.b]).toEqual(['forepart', mirroredLabel('forepart')]);
    expect(tie!.at[0]![0].x).toBeCloseTo(wp['22'].x, 6);
    expect(tie!.at[0]![0].y).toBeCloseTo(-wp['22'].y, 6);
    for (const [a, b] of tie!.at) expect(b).toEqual({ x: -a.x, y: a.y });
  });

  it('indexes real points, and walks each side one way', () => {
    for (const plan of [trousers, waistcoat]) {
      for (const s of plan.seams) {
        const a = plan.panels.find((q) => q.label === s.a)!;
        const b = plan.panels.find((q) => q.label === s.b)!;
        for (const [i, j] of s.pairs) {
          expect(a.points[i]).toBeDefined();
          expect(b.points[j]).toBeDefined();
        }
        const steps = s.pairs.slice(1).map(([i], k) => wrapStep(s.pairs[k]![0], i, a.points.length));
        expect(Math.min(steps.filter((d) => d > 0).length, steps.filter((d) => d < 0).length)).toBe(0);
      }
    }
  });
});
