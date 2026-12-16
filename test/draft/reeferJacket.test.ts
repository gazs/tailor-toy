/**
 * The Double-Breasted Reefer Jacket — MTOC Diagram 16, pp. 98–100.
 *
 * The book's whole claim for this draft is one sentence — *"Construction is exactly
 * the same as that of the lounge jacket draft, with the exception of the fronts"* —
 * and the first suite pins that sentence: every point the two drafts share resolves
 * to the same coordinate, so the variation cannot silently drift from its base, and a
 * correction to the lounge's table flows into the reefer by construction.
 */

import { describe, expect, it } from 'vitest';

import { draftJacket, type JacketPointId } from '../../src/draft/mtoc/loungeJacket';
import {
  BUTTONS_APART,
  GORGE_DART_OPEN,
  OVERLAP,
  draftReefer,
  reeferButtons,
  reeferGorgeDart,
  type ReeferPointId,
} from '../../src/draft/mtoc/reeferJacket';
import { draftReeferPieces, reeferEase } from '../../src/draft/mtoc/reeferJacketPieces';
import { asPath } from '../../src/draft/mtoc/loungeJacketPieces';
import { flatten } from '../../src/geom/path';
import { FLATTEN_TOL } from '../../src/geom/eps';
import type { Point } from '../../src/geom/types';
import { reeferGorge } from '../../src/draft/mtoc/reeferJacketSeams';
import { jacketEase } from '../../src/draft/mtoc/loungeJacketPieces';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';

const m = JACKET_EXAMPLE_MEASURES;
const lounge = draftJacket(m).points;
const reefer = draftReefer(m).points;

/**
 * The ids whose records the reefer replaces — LB among them, since the lapel edge's belly
 * hangs off this draft's own roll foot and its own round — plus 37, whose record is shared
 * but whose input moved: the pocket centre is 9½in up from M, and M sits on the reefer's
 * own hem line (F→RD, sloping to the new front) rather than the lounge's (F→35).
 * Everything else is shared verbatim.
 */
const REPLACED: readonly ReeferPointId[] = ['35', 'M', '37', 'H', 'LB', 'LN', 'LP', 'RD'];

describe('"Construction is exactly the same… with the exception of the fronts"', () => {
  it('resolves every shared point exactly where the lounge does', () => {
    const shared = (Object.keys(lounge) as JacketPointId[]).filter(
      (id): id is JacketPointId & ReeferPointId =>
        id in reefer && !(REPLACED as readonly string[]).includes(id),
    );
    // The whole back and everything up to the centre line — not a token few.
    expect(shared.length).toBeGreaterThan(40);
    for (const id of shared) {
      expect(reefer[id].x, `${id}.x`).toBeCloseTo(lounge[id].x, 10);
      expect(reefer[id].y, `${id}.y`).toBeCloseTo(lounge[id].y, 10);
    }
  });

  it('finishes at the lounge\'s own chest and waist — the girth machinery is shared', () => {
    const l = jacketEase(m);
    const r = reeferEase(m);
    expect(r.chestFinished).toBeCloseTo(l.chestFinished, 10);
    expect(r.waistFinished).toBeCloseTo(l.waistFinished, 10);
  });
});

describe('the fronts', () => {
  it('sets the overlap at 3¾in — "P from 22 is 3¾″; square down to 35"', () => {
    expect(reefer['P'].x - reefer['22'].x).toBeCloseTo(OVERLAP, 10);
    expect(reefer['P'].y).toBeCloseTo(reefer['22'].y, 10);
    expect(reefer['35'].x).toBeCloseTo(reefer['P'].x, 10);
    expect(reefer['35'].y).toBeCloseTo(reefer['4'].y, 10);
  });

  it('keeps the front edge on the P vertical from the roll foot to the corner', () => {
    expect(reefer['RF'].x).toBeCloseTo(reefer['P'].x, 10);
    expect(reefer['RF'].y).toBeCloseTo(reefer['2'].y, 10);
    expect(reefer['RD'].x).toBeCloseTo(reefer['P'].x, 10);
    // The carried inch of front hang, below 35.
    expect(reefer['35'].y - reefer['RD'].y).toBeCloseTo(1, 10);
  });

  it('steepens the gorge — "from 40 to H ¾″ instead of ½″"', () => {
    expect(reefer['40'].x - reefer['H'].x).toBeCloseTo(0.75, 10);
    expect(lounge['40'].x - lounge['H'].x).toBeCloseTo(0.5, 10);
    expect(reefer['H'].y).toBeCloseTo(reefer['40'].y, 10);
  });

  it('opens the gorge dart ¼in ON THE GORGE, both corners on the drawn seam', () => {
    const run = asPath(reeferGorge(reefer), reefer['24']);
    const dart = reeferGorgeDart(reefer, run);
    // Measured ALONG the gorge, which is where the book's ¼in is taken: the two corners
    // sit on a curve, so the straight line between them is a hair shorter than the arc.
    const pts = flatten(run);
    const sAt = (q: Point): number => {
      let best = { d: Infinity, s: 0 };
      let s = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const t = Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (len * len)));
        const d = Math.hypot(q.x - (a.x + t * (b.x - a.x)), q.y - (a.y + t * (b.y - a.y)));
        if (d < best.d) best = { d, s: s + t * len };
        s += len;
      }
      return best.s;
    };
    // To four decimals: the arc length is walked over a flattened polyline, so the last
    // ten-thousandth is the flattening tolerance rather than the draft.
    expect(sAt(dart.mouthB) - sAt(dart.mouthA)).toBeCloseTo(GORGE_DART_OPEN, 4);
    // ...and both are ON the seam, which is the whole point: a mouth on the 24→LN chord
    // floated more than an inch outside the forepart.
    for (const corner of [dart.mouthA, dart.mouthB]) {
      let nearest = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const t = Math.max(0, Math.min(1, ((corner.x - a.x) * (b.x - a.x) + (corner.y - a.y) * (b.y - a.y)) / (len * len)));
        nearest = Math.min(nearest, Math.hypot(corner.x - (a.x + t * (b.x - a.x)), corner.y - (a.y + t * (b.y - a.y))));
      }
      // Inside FLATTEN_TOL: the corner is on the true curve and this walks the flattened
      // polyline, whose chords cut inside it. What it rules out is the corner standing
      // 1.2in off the seam and outside the piece altogether.
      expect(nearest).toBeLessThan(FLATTEN_TOL);
    }
  });

  it('places the button rows 5¼in apart about the centre line, centre button just below the waist', () => {
    const [show, centre, lower] = reeferButtons(reefer);
    expect(reefer['22'].x - centre!.x).toBeCloseTo(BUTTONS_APART / 2, 10);
    expect(centre!.y).toBeLessThan(reefer['2'].y);
    expect(lower!.x).toBeCloseTo(centre!.x, 10);
    // The show pair flares wider than the rows, as the plate draws it.
    expect(reefer['22'].x - show!.x).toBeGreaterThan(BUTTONS_APART / 2);
  });
});

describe('the pieces', () => {
  it('cuts the same back as the lounge and a forepart whose front is the P vertical', () => {
    const { edges } = draftReeferPieces(m);
    expect(edges['lapel edge']).toBeUndefined(); // no separate lapel edge below the peak
    const fe = edges['front edge']!;
    expect(fe.start.x).toBeCloseTo(reefer['LP'].x, 10);
    const last = fe.segments[fe.segments.length - 1]!;
    expect(last.to.x).toBeCloseTo(reefer['RD'].x, 10);
    expect(last.to.y).toBeCloseTo(reefer['RD'].y, 10);
  });
});
