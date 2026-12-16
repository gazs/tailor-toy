import { describe, expect, it } from 'vitest';
import { flatten } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';
import { draftPleatedTopTrouserPieces } from '../../src/draft/mtoc/pleatedTopTrouserPieces';
import { draftFcPlainTopPieces } from '../../src/draft/firstCourse/plainTopTrouserPieces';
import { draftCpg19CorpulentPieces } from '../../src/draft/cpg19/corpulentTrouserPieces';

/**
 * The chained side seams: a placed shaper portion per stretch between the book's
 * own points (`sideSeamRun`'s `shaped`). Two placed portions meet at a drafted
 * point with no solver blending them, so the seam is only as fair as the lays
 * chosen — every committed chain's joins are under 3°, invisible at these
 * plates' resolutions, and this holds that against anyone sliding the shaper
 * figures later. The last join is the knee, where the chain hands over to the
 * straight below-knee rule; a corner there is a crease in the finished leg.
 */
const CHAINED: readonly { name: string; build: () => any; seams: readonly string[] }[] = [
  { name: 'MTOC pleated top', build: () => draftPleatedTopTrouserPieces(), seams: ['topside side seam'] },
  { name: 'First Course plain top', build: () => draftFcPlainTopPieces(), seams: ['topside side seam', 'underside side seam'] },
  { name: 'CPG 19th corpulent', build: () => draftCpg19CorpulentPieces(), seams: ['topside side seam', 'underside side seam'] },
];

describe.each(CHAINED)('$name chained side seams', ({ build, seams }) => {
  it('keeps every join between placed portions under 3.5 degrees', () => {
    const b = build();
    for (const sn of seams) {
      const run = b.seams[sn]!;
      const p = b.points as Record<string, Point>;
      let at: Point = typeof run.from === 'string' ? p[run.from]! : run.from;
      const tangents: { t0: Point; t1: Point }[] = [];
      for (const st of run.stretches) {
        const pts = flatten({ start: { x: at.x, y: at.y }, segments: st.segments });
        tangents.push({
          t0: { x: pts[1]!.x - pts[0]!.x, y: pts[1]!.y - pts[0]!.y },
          t1: { x: pts[pts.length - 1]!.x - pts[pts.length - 2]!.x, y: pts[pts.length - 1]!.y - pts[pts.length - 2]!.y },
        });
        at = p[st.to]!;
      }
      for (let i = 0; i + 1 < tangents.length; i++) {
        const a = tangents[i]!.t1, c = tangents[i + 1]!.t0;
        const cosine = (a.x * c.x + a.y * c.y) / (Math.hypot(a.x, a.y) * Math.hypot(c.x, c.y));
        const deg = (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
        expect(deg).toBeLessThan(3.5);
      }
    }
  });
});
