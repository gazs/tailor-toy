/**
 * The p.19 shaper's own control: laid on the drafts of the book it was drawn in, it must
 * agree with them.
 *
 * `src/compare/seatShaper.ts` lays Müller's drawn crotch seam on any draft and reports how
 * far that draft's own run strays from it and how far the two halves had to be twisted
 * relative to each other. Both are meaningless unless the instrument reads near zero
 * somewhere it *should*, and the four German drafts are that somewhere: they are built
 * from the vector figures of pp. 22-23 and the ruler is traced off p. 19, so the two are
 * independent readings of one system and any disagreement between them is measurement.
 *
 * Both bounds below are slack against what the instrument actually reads (≈0.06in and
 * ≈2°). They are here to fail when the placement arithmetic breaks, not to pin a shape.
 */

import { describe, expect, it } from 'vitest';

import { ENTRIES, ONE_BODY, seatSeamOf } from '../../src/draft/trouserCatalog';
import { crotchRuns, laidShaper } from '../../src/compare/seatShaper';

/**
 * A stretch short enough to be about the fork rather than about the whole seat.
 *
 * The full drawn reach is 18.8 and 9.4 cm; at that width the ruler is being asked about
 * the seat's own bow as well, where the stale-artwork hipline (7.0 cm drawn against the
 * text's 8.1) costs it something. This is the local question.
 */
const NEAR_FORK = { back: 8, fly: 5 } as const;

describe('the p.19 shaper, laid on the book it came from', () => {
  for (const e of ENTRIES.filter((x) => x.family === 'muller')) {
    it(`${e.name} agrees with its own book's drawn seam`, () => {
      const m = ONE_BODY[e.family];
      const laid = laidShaper(crotchRuns(e, m, seatSeamOf(e, m)), NEAR_FORK.back, NEAR_FORK.fly);

      expect(laid.backOff).toBeLessThan(0.15);
      expect(laid.flyOff).toBeLessThan(0.15);
      // The ruler crosses this draft's fork as it was drawn crossing its own.
      expect(Math.abs(laid.twistDeg)).toBeLessThan(5);
    });
  }

  it('lays on every draft, English and German alike', () => {
    for (const e of ENTRIES) {
      const m = ONE_BODY[e.family];
      const laid = laidShaper(crotchRuns(e, m, seatSeamOf(e, m)), NEAR_FORK.back, NEAR_FORK.fly);
      // Both halves reach their target, which is what says the placement solved at all.
      expect(laid.back.length).toBeGreaterThan(2);
      expect(laid.fly.length).toBeGreaterThan(2);
      expect(Number.isFinite(laid.backOff)).toBe(true);
      expect(Number.isFinite(laid.flyOff)).toBe(true);
    }
  });
});
