/**
 * The seat seam put back together, on every trouser draft in the repo.
 *
 * `seatSeam.ts` argues that the topside's fork curve and the underside's are one seam
 * and not two, and every draft builds it that way and then cuts it at the fork.
 * `wholeSeatSeam` is the way back, and this is what it must show:
 *
 *   - the two halves meet **exactly** at the fork, not nearly — they are the same
 *     stitch by construction, so the tolerance is floating-point noise and not a fit;
 *   - the whole curve is the two halves and nothing else: its length is their lengths
 *     added, so the join neither loses a span nor doubles one;
 *   - `forkBreakDeg` is zero on all thirteen. The corpulent draft is the one that has
 *     to be watched: its pieces file builds the fork's `JoinEdges` by hand, because its
 *     seams record is not assembled yet, and this suite reaches the seam through the
 *     module's exported `inseamEdges` instead. A break here would say the two routes
 *     disagree.
 */

import { describe, expect, it } from 'vitest';
import { runLength } from '../../src/geom/arclen';
import { endTangent, flatten } from '../../src/geom/path';
import { applyToPath } from '../../src/geom/mat';
import { forkBreakDeg, wholeSeatSeam } from '../../src/draft/seatSeam';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';
import { ENTRIES, ONE_BODY, seatSeamOf, type Built, type Joins } from '../../src/draft/trouserCatalog';
import type { Path, Point } from '../../src/geom/types';

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const runEnd = (p: Path): Point => (p.segments.length === 0 ? p.start : p.segments[p.segments.length - 1]!.to);

/** Everything one draft's seat seam is made of, on the figure the compare view uses. */
function built(e: (typeof ENTRIES)[number]) {
  const pieces = e.build(ONE_BODY[e.family]) as Built;
  const inseams = (e.joins as Joins).inseamEdges(pieces.points, pieces.seams);
  return { seam: e.seatSeam(pieces.points, inseams), pieces, inseams };
}

describe.each(ENTRIES.map((e) => [e.name, e] as const))('%s', (_name, e) => {
  it('has its two halves meeting at the fork, to the last decimal', () => {
    const { seam } = built(e);
    const back = applyToPath(seam.sewn, seam.underside);
    expect(dist(runEnd(back), seam.topside.start)).toBeLessThan(1e-9);
  });

  it('has no corner at the fork', () => {
    expect(forkBreakDeg(built(e).seam)).toBeLessThan(0.001);
  });

  it('joins up into one run that is the two halves and no more', () => {
    const { seam } = built(e);
    const back = applyToPath(seam.sewn, seam.underside);
    const whole = wholeSeatSeam(seam);

    expect(whole.segments.length).toBe(back.segments.length + seam.topside.segments.length);
    expect(runLength(whole.start, whole.segments)).toBeCloseTo(
      runLength(back.start, back.segments) + runLength(seam.topside.start, seam.topside.segments),
      9,
    );
  });

  it('comes out of `seatSeamOf` in inches, with the fork on the origin', () => {
    const path = seatSeamOf(e, ONE_BODY[e.family]);
    const { seam } = built(e);
    const backSegments = applyToPath(seam.sewn, seam.underside).segments.length;

    // The fork is where the underside's segments end and the topside's begin.
    const forkAt = backSegments === 0 ? path.start : path.segments[backSegments - 1]!.to;
    expect(dist(forkAt, { x: 0, y: 0 })).toBeLessThan(1e-9);

    // In inches: an English draft is unchanged and a German one is 2.54 times shorter
    // than it was drafted. Either way the rise is a human trouser's, not a doll's.
    const rise = runLength(path.start, path.segments);
    expect(rise).toBeGreaterThan(15);
    expect(rise).toBeLessThan(40);
  });

  it('runs back waist first and fly waist last, both above the fork', () => {
    const path = seatSeamOf(e, ONE_BODY[e.family]);
    // y up, fork at 0: both ends of the rise stand above the crotch line.
    expect(path.start.y).toBeGreaterThan(0);
    expect(runEnd(path).y).toBeGreaterThan(0);
    // The back waist is behind the fork and the fly waist in front of it — the two ends
    // are on opposite sides, which is what makes this one seam reach round the body and
    // not fold back on itself. All thirteen face the same way here because `seatSeamOf`
    // mirrors the left-handed layouts: the four German drafts are laid out with the fork
    // to the right of the front piece, and would otherwise read as each other's mirror.
    expect(path.start.x).toBeLessThan(0);
    expect(runEnd(path).x).toBeGreaterThan(0);
    // And it arrives at the fly waist going up, not sideways.
    const arriving = endTangent(path.start, path.segments);
    expect(Math.abs(arriving.x)).toBeLessThan(Math.abs(arriving.y));
  });
});

/**
 * The two plain tops state the depth of the scoop under the seat — MTOC "hollowed
 * about ½″ behind the line below point L", First Course "hollowing about ⅜in. behind
 * the line below 22" — and their builders solve the ruler's back hump from it
 * (`seatRuler.ts#humpForHollow`). So the deepest the drawn run stands behind the seat
 * angle line, on the side-seam side (the side the plates settle — mistakes §25), must
 * come back at the book's own figure. A negative depth here is §25's fault returned:
 * the seam bulging away from the side seam instead of scooping toward it.
 */
describe('the stated seat hollow, measured back off the drawn seam', () => {
  const cases = [
    ['MTOC plain top', 'S', 'L', '26', 0.5],
    ['FC plain top', '23', '22', '27', 0.375],
  ] as const;

  it.each(cases)('%s stands its book\'s depth behind the line at its deepest', (name, lineA, lineB, sideSeam, stated) => {
    const e = ENTRIES.find((x) => x.name === name)!;
    const { seam, pieces } = built(e);
    const p = pieces.points as Record<string, Point>;
    const a = p[lineA]!;
    const b = p[lineB]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const side = Math.sign((p[sideSeam]!.x - a.x) * nx + (p[sideSeam]!.y - a.y) * ny);
    let deepest = -Infinity;
    for (const q of flatten(seam.underside, 1e-3)) {
      if (q.y > b.y) continue; // only the run below L / 22
      deepest = Math.max(deepest, side * ((q.x - a.x) * nx + (q.y - a.y) * ny));
    }
    expect(deepest).toBeCloseTo(stated, 3);
  });
});

/**
 * The FC plus-fours' underside is three shaped spans whose curvature flows through 6
 * and 3 by `curvature` constraint — the G2 handover built for it — with the two
 * interior bearings swept for the least total turning of the run. Two pins, because
 * this seam has failed in two different ways and each check is blind to the other:
 * the first construction stepped 0.78/in at the fork with an S the comb showed, and
 * the first repair drew a snake whose curvature was continuous everywhere — the comb
 * read 0.33/in while the crotch waved through two humps only the drawn stroke showed.
 * The step bound catches the notch; the turning bound catches the wave (the clean
 * trough spends ~198° over the whole run, the snake ~15° more; MTOC's own plus-fours
 * spends 180°).
 */
describe('the FC plus-fours seat seam, combed and drawn', () => {
  it('keeps its worst curvature step near the family band', () => {
    const e = ENTRIES.find((x) => x.name === 'FC plus fours')!;
    const { seam } = built(e);
    const worst = worstCurvatureJump(curvatureCombRuns(wholeSeatSeam(seam)));
    expect(worst).toBeLessThan(0.45);
  });

  it('spends no more turning than the clean trough needs', () => {
    const e = ENTRIES.find((x) => x.name === 'FC plus fours')!;
    const { seam } = built(e);
    const pts = flatten(wholeSeatSeam(seam), 1e-3);
    let turn = 0;
    for (let i = 2; i < pts.length; i++) {
      const a = { x: pts[i - 1]!.x - pts[i - 2]!.x, y: pts[i - 1]!.y - pts[i - 2]!.y };
      const b = { x: pts[i]!.x - pts[i - 1]!.x, y: pts[i]!.y - pts[i - 1]!.y };
      turn += Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y));
    }
    expect((turn * 180) / Math.PI).toBeLessThan(205);
  });
});
