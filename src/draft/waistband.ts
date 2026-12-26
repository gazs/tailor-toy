import type { Path, Point } from '../geom/types';
import type { Annotation } from '../model/types';
import { normalize, sub } from '../geom/vec';

/**
 * What every drafted waistband has in common: one rule and one number.
 *
 * **A band is a curved strip of one depth.** The tailor: *"The waistband is at no point
 * thicker than at the start as it curves."* and *"First Course's waistband describes the
 * same shape for plus fours and the regular trousers with waistbands, and it is the same
 * sort of curve as MTOC's waistband."* Every book gives the depth, two as arithmetic
 * (*"2in. (the desired width of band plus two seams)"*). Both long edges bend together at
 * the shaped end; the band swings sideways and does not fatten, or it neither presses flat
 * nor sits. A band can have every corner where its book puts it and still be wrong —
 * `docs/mistakes.md` §24; `test/draft/waistbands.test.ts` measures the depth along it.
 *
 * **The end corner is a diagonal.** *"7 is ½in. from 1 and is the same amount outside the
 * line 1-3."* — A First Course, p. 15, and word for word at its plus-fours' 8: ½in beyond
 * the end *and* ½in across, as the p. 16 plate draws it; MTOC's *"2 from 1 is ½″"* reads
 * the same (tailor-confirmed). Both corners of the end move together, so the depth stays
 * right and the whole back end swings across over the run 5 and 6 mark out.
 *
 * A residual thirty-second is left in the middle of both First Course bends, and it is the
 * books' geometry: their end edge is cut on a bias, so the far edge makes the same turn
 * over half an inch less run than the near one, and two curves of different lengths making
 * the same turn cannot stay exactly parallel. Listed in
 * `docs/reading-tailoring-drafts.md` §8.
 */

/**
 * How short the fitter's handles are on a band's bend, as a divisor of the span.
 *
 * A band's back is shaped by two curves, one per long edge, and each is pinned only at
 * its ends — leaving the straight part along the band, arriving at its own corner along
 * the band. Nothing is asked for in between, which is right: no book gives a figure for
 * how a band bends.
 *
 * But a fitter given full-span handles bows the curve out on the way, and on a strip
 * that is a *thickness* error rather than a shape one — MTOC's band stands 3/16in over
 * at full span. Thirds keep the bend late and the depth inside its stated figure on
 * every band.
 *
 * One constant for every band because the fault is the fitter's rather than any book's.
 */
export const BAND_BEND_HANDLES = 3;

/**
 * The direction the **far** long edge arrives at the band's rear corner in: **square to
 * the end edge**.
 *
 * **The tailor:** *"the 7-8-6 corner (using the pleated tops and waistbands numbers)
 * should be a right angle of course"* — and the "of course" is the repo's own §4 rule
 * about mirror joins, arrived at from the trade's side. The band's rear end is the
 * **centre back**, where a half is sewn to its own reflection; a direction is carried
 * onto its reflection only where it is square to the seam (`joins.ts`), so an edge that
 * met that end off square would put a corner in the band at the centre back.
 *
 * The tailor says the same of MTOC's band, about its own points: *"the other side bends
 * smoothly into 5. when it reaches 5 it is a right angle to the 5-2 line."*
 *
 * Only the far edge. The near edge is the one the end corner is measured *from*, and on
 * both books it arrives at whatever bearing its own run gives — MTOC's *"turns gently
 * but keeps going straight after that"*, and these two settle out of their bend. So the
 * end is very slightly on the bias, which is what leaves the band's own depth and the
 * end edge's length a few sixty-fourths apart. See `test/draft/waistbands.test.ts`.
 *
 * `alongBand` names which of the two perpendiculars, by a landmark rather than a sign.
 */
export function bandEndSquare(nearCorner: Point, farCorner: Point, alongBand: Point): Point {
  const e = normalize(sub(farCorner, nearCorner));
  const n = { x: -e.y, y: e.x };
  return n.x * alongBand.x + n.y * alongBand.y >= 0 ? n : { x: -n.x, y: -n.y };
}

/**
 * A straight cut band as CPG's Diagram 3 draws it, laid along +x from `at` in world
 * space (y down): the **inlay** at the back end, the **body** (half waist plus a seam),
 * and the **extension** past the front, its two corners rounded. A dashed line across
 * the band where each part meets the next, and each part named, as the plate letters
 * them. The text gives the body and the extension; the plate adds the inlay and the
 * rounded end.
 */
export function straightBand(
  at: Point,
  spec: { readonly width: number; readonly inlay: number; readonly body: number; readonly extension: number; readonly endRadius: number },
): { path: Path; annotations: Annotation[] } {
  const { width, inlay, body, extension, endRadius: r } = spec;
  const end = inlay + body + extension;
  // A quarter circle as one cubic: the handles stand this far along each tangent.
  const k = 0.5523 * r;
  const p = (x: number, y: number): Point => ({ x: at.x + x, y: at.y + y });
  const path: Path = {
    start: p(0, 0),
    segments: [
      { kind: 'line', to: p(end - r, 0) },
      { kind: 'cubic', c1: p(end - r + k, 0), c2: p(end, r - k), to: p(end, r) },
      { kind: 'line', to: p(end, width - r) },
      { kind: 'cubic', c1: p(end, width - r + k), c2: p(end - r + k, width), to: p(end - r, width) },
      { kind: 'line', to: p(0, width) },
      { kind: 'line', to: p(0, 0) },
    ],
  };
  const across = (x: number): Annotation => ({ kind: 'guide', a: p(x, 0), b: p(x, width), role: 'marking' });
  const name = (x: number, label: string): Annotation => ({ kind: 'mark', at: p(x, width / 2), label });
  return {
    path,
    annotations: [
      across(inlay),
      across(inlay + body),
      name(inlay / 2, `${inlay}in inlay`),
      name(inlay + body / 2, '½ waist + ¼'),
      name(inlay + body + extension / 2, 'extension'),
    ],
  };
}
