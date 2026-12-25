import type { Path, Point } from '../../geom/types';
import { lengthTo, splitCubicAtLength } from '../../geom/arclen';
import { type AllowedRing, sewingLinesOf } from '../allowances';
import { JACKET_SEAM_ALLOWANCE as seam } from '../jacketMeasures';
import { flipPoint, flipRing } from '../pieces';
import { flatten } from '../../geom/path';
import { distanceToSegment } from '../../geom/triangulate';
import type { GarmentJoins } from '../sewingPlan';

type Diagram = 16 | 17 | 28 | 29 | 30 | 31 | 44 | 60;

// In drawing order. A zero means the drafted line is used directly, including
// where cloth has to be added later (e.g. Diagram 11's transferred cut).
export function waistcoatAllowance(piece: string, i: number, count: number) {
  const back = piece === 'back';
  // Shoulder, scye and side. Keep O–6, centre back, opening and
  // ¾″ button stand intact. The 1¼″ making-up addition is a total, not an inset.
  return (back ? i >= 1 && i <= 4 : i >= count - 5) ? seam : 0;
}

function coatAllowance(n: Diagram, piece: string, i: number, count: number, armEnd?: number) {
  const back = piece === 'back';
  // Keep the book’s length from O. Both neck curves and the hem are net.
  // Diagram 60 specifies ⅜″ joining seams and turnings on the front.
  if (n === 60 || n === 16 || n === 17) {
    if (armEnd === undefined) throw Error('Missing end of front scye');
    const step = back ? 4 : armEnd;
    const hem = step + 4;
    if (i === step || i === hem || (back ? i === 0 : i === count - 1)) return 0;
    if (n === 60) return 0.375;
    return i < hem ? seam : 0;
  }
  // The back seam and vent extension carry no further deduction.
  if (n >= 28 && n <= 31) {
    if (back) return i >= 1 && i <= 6 ? seam : 0;
    if (piece === 'sidebody') return i < 6 || i === 7 ? seam : 0;
    if (piece === 'skirt') return i === 1 ? 0 : seam; // free cutaway
    return i <= 6 && i !== 3 ? seam : 0;
  }
  if (back) return i >= 1 && i <= 7 && i !== 4 ? seam : 0;
  // Diagram 44 starts at the side hem and walks up the finished front.
  return i < 7 || i === 11 ? 0 : seam;
}

export function coatRings(n: Diagram, paths: Record<string, Path>, armEnd?: number) {
  const rings: Record<string, AllowedRing> = {};
  for (const [piece, path] of Object.entries(paths)) {
    rings[piece] = flipRing({ start: path.start, stretches: path.segments.map((s, i) => ({
      segments: [s], by: coatAllowance(n, piece, i, path.segments.length, armEnd),
    })) });
  }
  return rings;
}

export function coatLines(n: Diagram, paths: Record<string, Path>, armEnd?: number, end?: Point) {
  const rings = coatRings(n, paths, armEnd);
  // On 29 the skirt ends at the first cut. The extension to 46 is free.
  if (n === 29 && end) {
    const f = paths.forepart!, edge = f.segments[6]!, start = f.segments[5]!.to;
    if (edge.kind !== 'cubic') throw Error('Expected the curved waist of Diagram 29');
    const split = splitCubicAtLength({ p0: start, c1: edge.c1, c2: edge.c2, p3: edge.to },
      lengthTo({ start, segments: [edge] }, end));
    const ring = flipRing(rings.forepart!);
    rings.forepart = flipRing({ ...ring, stretches: [
      ...ring.stretches.slice(0, 6),
      ...split.map(({ c1, c2, p3 }, i) => ({ by: i ? 0 : seam, segments: [{ kind: 'cubic' as const, c1, c2, to: p3 }] })),
      ...ring.stretches.slice(7),
    ] });
  }
  return sewingLinesOf(rings);
}

const BODY_SEAM = /^(shoulderSeam|sideSeam|waistSeam|armhole|forearmSeam|hindarmSeam)$/;

/**
 * Take one seam off every edge sewn in one of the usual places. The tailor's rule: an English draft
 * includes one seam in the usual places unless it says otherwise; the back seam, neck curve, hem
 * and front are on the line. Run it before the scye is measured, whose corners it moves. An edge
 * with its own allowance, or only partly on a seam, is left.
 */
export function takeBodySeams(rings: Record<string, AllowedRing>, seams: GarmentJoins['seams']) {
  for (const { join, onto, moving } of seams) {
    if (!BODY_SEAM.test(join)) continue;
    for (const { piece, run } of [onto, moving]) {
      const ring = rings[piece];
      if (!ring) continue; // a sleeve made up elsewhere
      const line = flatten(run);
      const off = (q: Point) => Math.min(...line.slice(1).map((b, i) => distanceToSegment(flipPoint(q), line[i]!, b)));
      let from = ring.start;
      rings[piece] = { ...ring, stretches: ring.stretches.map((s) => {
        const pts = flatten({ start: from, segments: [...s.segments] });
        from = pts.at(-1)!;
        return s.by || s.dart || pts.some((q) => off(q) > 0.02) ? s : { ...s, by: seam };
      }) };
    }
  }
}
