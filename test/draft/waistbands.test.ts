/**
 * A waistband is nowhere thicker than its own depth.
 *
 * **The tailor's rule, given as a correction to all three drafted bands at once:**
 * *"the waistband is at no point thicker than at the start as it curves."*
 *
 * Every book here states a band's depth, and two of them state it as arithmetic —
 * *"2in. (the desired width of band plus two seams)"*. Whatever shaping the back of
 * the band carries, the two long edges stay that far apart; a band that fattens where
 * it bends does not press flat and does not sit.
 *
 * This is a check no endpoint test can make, and that is the point of writing it. All
 * three bands put every drafted corner exactly where the book puts it, and two of them
 * were over anyway:
 *
 * - **MTOC's pleated-top band bulged 3/16in in the middle of its bend** — a fitted
 *   curve between two correctly placed points, bowing outside the parallel.
 * - **Both First Course bands were ½in over at the back corner**, their far corner
 *   being drafted ½in beyond the far edge *along the slanted end line*.
 *
 * See `src/draft/waistband.ts` for both, and for the reading that fixed the second.
 */

import { describe, expect, it } from 'vitest';
import { runLength, runPointAtLength } from '../../src/geom/arclen';
import { endTangent, startTangent } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';
import { sub } from '../../src/geom/vec';
import { getDraftModule } from '../../src/draft/modules';
import { SEAM_ALLOWANCE } from '../../src/draft/measures';
import { BAND_DEPTH as MTOC_BAND_DEPTH } from '../../src/draft/mtoc/pleatedTopTrousers';
import { BAND_DEPTH as FC_PLEATED_BAND_DEPTH } from '../../src/draft/firstCourse/pleatedTrousers';
import { BAND_DEPTH as FC_PLUS_FOURS_BAND_DEPTH } from '../../src/draft/firstCourse/plusFoursTrousers';

/**
 * Every drafted band, with the depth its own book states for it and where its shaped
 * rear end sits in the ring.
 *
 * `endEdgeFirst` says whether the ring meets the rear **end edge** before the shaped far
 * edge or after it, which is the only thing that differs between the three: the First
 * Course rings start at the near rear corner and run out along the end, MTOC's starts at
 * the other end of the band and reaches its rear end after the far edge's sweep. Both
 * orders are the natural one for the ring each file builds; naming which is cheaper than
 * making them agree for a test's benefit.
 */
const BANDS = [
  { name: 'MTOC pleated-top', key: 'mtoc-pleated-top-trousers', piece: 'waistband', depth: MTOC_BAND_DEPTH, endEdgeFirst: false },
  { name: 'First Course pleated', key: 'first-course-pleated-trousers', piece: 'waistband', depth: FC_PLEATED_BAND_DEPTH, endEdgeFirst: true },
  { name: 'First Course plus-fours', key: 'first-course-plus-fours-trousers', piece: 'waistband', depth: FC_PLUS_FOURS_BAND_DEPTH, endEdgeFirst: true },
  // The garter is the same kind of thing — a strip of a stated depth with a shaped
  // end — and the same rule has to hold of it.
  { name: 'First Course garter', key: 'first-course-plus-fours-trousers', piece: 'garter', depth: FC_PLUS_FOURS_BAND_DEPTH, endEdgeFirst: null },
] as const;

const SAMPLES = 1500;

function poly(p: Path): Point[] {
  const total = runLength(p.start, p.segments);
  return Array.from({ length: SAMPLES + 1 }, (_, i) => runPointAtLength(p.start, p.segments, (i / SAMPLES) * total));
}

/** Where the ray from `q` along `d` first meets the segment `a`–`b`, as a distance. */
function rayHit(q: Point, d: Point, a: Point, b: Point): number {
  const ex = b.x - a.x;
  const ey = b.y - a.y;
  const den = d.x * ey - d.y * ex;
  if (Math.abs(den) < 1e-12) return Infinity;
  const t = ((a.x - q.x) * ey - (a.y - q.y) * ex) / den;
  const u = ((a.x - q.x) * d.y - (a.y - q.y) * d.x) / den;
  return t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9 ? t : Infinity;
}

/**
 * A strip's greatest local thickness: from every point on a **long** edge, shoot the
 * inward normal and see where it first meets the ring again.
 *
 * "Long edge" is decided by direction — a segment within 45° of the strip's own axis —
 * which is what keeps the two end edges out of it. A normal shot from an end edge runs
 * the length of the band and would report sixteen inches.
 */
function greatestThickness(ring: Path, axis: Point): { at: Point; thickness: number } {
  const pts = poly(ring);
  const ax = Math.hypot(axis.x, axis.y);
  // Square to the band, not square to the segment. A sample sitting where a long edge
  // meets an end edge has a segment straddling the corner, and its own normal points
  // off at an angle — which reports a diagonal as a thickness. The band's own normal
  // is the direction a cutter would measure the depth in anyway.
  const n = { x: -axis.y / ax, y: axis.x / ax };
  const WINDOW = 4;
  let worst = 0;
  let at = pts[0]!;
  for (let i = WINDOW; i < pts.length - 1 - WINDOW; i++) {
    const a = pts[i]!;
    const back = pts[i - WINDOW]!;
    const fwd = pts[i + WINDOW]!;
    const len = Math.hypot(fwd.x - back.x, fwd.y - back.y);
    if (len < 1e-9) continue;
    const along = Math.abs(((fwd.x - back.x) * axis.x + (fwd.y - back.y) * axis.y) / (len * ax));
    if (along < Math.SQRT1_2) continue; // an end edge, not a long one
    let best = Infinity;
    for (const dir of [n, { x: -n.x, y: -n.y }]) {
      for (let j = 0; j < pts.length - 1; j++) {
        if (Math.abs(i - j) < 3) continue;
        best = Math.min(best, rayHit(a, dir, pts[j]!, pts[j + 1]!));
      }
    }
    if (Number.isFinite(best) && best > worst) {
      worst = best;
      at = a;
    }
  }
  return { at, thickness: worst };
}

describe.each(BANDS)('$name $piece', (band) => {
  const module = getDraftModule(band.key);
  const drafted = module.draft(module.exampleMeasures).pieces.find((pc) => pc.label === band.piece);

  it('is drafted at all', () => {
    expect(drafted).toBeDefined();
  });

  it('is nowhere thicker than the depth its book states', () => {
    // The bbox's long side is the band's axis, which is all `greatestThickness` needs
    // to tell a long edge from an end.
    const pts = poly(drafted!.path);
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const axis = w >= h ? { x: 1, y: 0 } : { x: 0, y: 1 };

    const { thickness, at } = greatestThickness(drafted!.path, axis);
    // **A thirty-second of tolerance, and the reason is the books' own geometry rather
    // than slack.** Both First Course bands run a thirty-second over in the middle of
    // the bend, and it is not the fitter: their rear end edge is cut on a bias, so the
    // far edge has to cover almost the same rise over half an inch less run than the
    // near one, and two curves of different lengths making the same turn cannot stay
    // exactly parallel between their ends. A thirty-second on a 2in band is finer than
    // the drafts are marked to and finer than cloth holds; the alternative is moving a
    // drafted corner to make an exact parallel, which would be worse. Listed in the
    // reading doc's §8.
    expect(thickness, `thickest at (${at.x.toFixed(2)}, ${at.y.toFixed(2)})`).toBeLessThanOrEqual(
      band.depth + 1 / 32,
    );
  });

  it('reaches that depth somewhere, so the band is not quietly drawn narrow', () => {
    // The other half of the rule: the band is *at* its stated depth over the straight
    // part, not merely under it. Without this, satisfying the test above by drawing a
    // 1in band would pass.
    const pts = poly(drafted!.path);
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const axis = w >= h ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const { thickness } = greatestThickness(drafted!.path, axis);
    expect(thickness).toBeGreaterThan(band.depth - SEAM_ALLOWANCE);
  });

  if (band.endEdgeFirst !== null) {
    it('meets its rear end edge square, because the centre back is a mirror join', () => {
      // **The tailor:** *"the 7-8-6 corner (using the pleated tops and waistbands
      // numbers) should be a right angle of course"* — and the "of course" is §4's rule
      // about mirror joins reached from the trade's side. The band's rear end is the
      // centre back, where a half is sewn to its own reflection, and a direction is
      // carried onto its reflection only where it is square to the seam. An edge meeting
      // that end off square puts a corner in the band at the centre back.
      //
      // Only the **far** edge is asserted. The near edge is what the end corner is
      // measured from and arrives at whatever bearing its own bend gives — MTOC's
      // "turns gently but keeps going straight after that" — so the end sits very
      // slightly on the bias, which is the same few sixty-fourths the depth tolerance
      // above allows for.
      const ring = drafted!.path;
      const segs = ring.segments;
      // Segment 0 is a straight end edge; the shaped far edge is the cubic run beside
      // it. Which side depends only on which way round each file builds its ring.
      const firstCubic = segs.findIndex((sg) => sg.kind === 'cubic');
      const before = (i: number): Point => (i === 0 ? ring.start : segs[i - 1]!.to);
      const lastCubic = segs.length - 1 - [...segs].reverse().findIndex((sg) => sg.kind === 'cubic');

      let end: Point;
      let far: Point;
      if (band.endEdgeFirst) {
        end = sub(before(0), segs[0]!.to); // the end edge, pointing back at the near corner
        far = startTangent(segs[0]!.to, segs.slice(firstCubic, lastCubic + 1));
      } else {
        const endSeg = segs[lastCubic + 1]!;
        end = sub(endSeg.to, segs[lastCubic]!.to); // the end edge, leaving the far corner
        far = endTangent(before(firstCubic), segs.slice(firstCubic, lastCubic + 1));
      }
      const deg = (Math.acos(Math.abs((end.x * far.x + end.y * far.y) / (Math.hypot(end.x, end.y) * Math.hypot(far.x, far.y)))) * 180) / Math.PI;
      expect(deg).toBeCloseTo(90, 1);
    });
  }
});
