/**
 * The buttons on MTOC's lounge, hacking, dinner jacket and reefer — the model each page
 * describes, and nothing either page constructs.
 *
 * The lounge is drawn *"as a 3 button with notch lapels"*, the hacking has
 * *"button-two fronts"*, the dinner jacket's *"fronts fasten with a link button"* and the
 * reefer is button-two-show-three. Only the last two are in the text; the other two are
 * the drawing's, and both plates measure true, so the positions here are read off them:
 *
 * | | drawn | drafted |
 * | --- | --- | --- |
 * | the lounge's three, on the centre line | −12.31, −16.50, −20.52 | ½in under 41, then 4⅛in apart |
 * | the dinner jacket's one | the dot at 30 | at 30 — on the centre line, on the waist |
 * | the hacking's two | −17.71, −22.27 | the same ½in under 41, then 4½in |
 *
 * The half inch under 41 is the same figure on both plates, which is why it is one
 * constant in `loungeJacket.ts` and not two readings.
 */

import { describe, expect, it } from 'vitest';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { BUTTON_BELOW_41, BUTTON_DIAMETER, BUTTON_PITCH, LIGNE, draftJacket } from '../../src/draft/mtoc/loungeJacket';
import { draftJacketAnnotations } from '../../src/draft/mtoc/loungeJacketAnnotations';
import { BUTTON_PITCH as HACKING_PITCH, draftHacking } from '../../src/draft/mtoc/hackingJacket';
import { draftHackingAnnotations } from '../../src/draft/mtoc/hackingJacketAnnotations';
import { draftDinner } from '../../src/draft/mtoc/dinnerJacket';
import { draftDinnerAnnotations } from '../../src/draft/mtoc/dinnerJacketAnnotations';
import { draftReefer } from '../../src/draft/mtoc/reeferJacket';
import { draftReeferAnnotations } from '../../src/draft/mtoc/reeferJacketAnnotations';
import type { Annotation } from '../../src/model/types';

/** The buttons an annotation list carries, back in drafting space (the marks are y-down). */
function buttons(list: readonly Annotation[]): { x: number; y: number }[] {
  return list.filter((a) => a.kind === 'button').map((a) => ({ x: a.at.x, y: -a.at.y }));
}

const lounge = draftJacket(JACKET_EXAMPLE_MEASURES).points;
const hacking = draftHacking().points;
const dinner = draftDinner().points;

describe('how many buttons each coat carries', () => {
  it('gives the lounge three, the hacking two, the dinner jacket one', () => {
    expect(buttons(draftJacketAnnotations(lounge))).toHaveLength(3);
    expect(buttons(draftHackingAnnotations(hacking))).toHaveLength(2);
    expect(buttons(draftDinnerAnnotations(dinner))).toHaveLength(1);
    // The reefer's row is three deep — button-two-show-three — and was already drafted.
    expect(buttons(draftReeferAnnotations(draftReefer(JACKET_EXAMPLE_MEASURES).points))).toHaveLength(3);
  });
});

describe('how big they are', () => {
  /**
   * 32 ligne, the trade's single-breasted jacket front — 1⁄40in each, so 0.8in. Neither
   * MTOC volume here states a size, and the engraved rings are the check: 0.81in on
   * Diagram 15 and 0.83in on Diagram 19, which is 32.4 and 33.2 ligne.
   */
  it('draws them at 32 ligne, which is what both plates engrave', () => {
    expect(LIGNE).toBeCloseTo(0.635 / 25.4, 9);
    expect(BUTTON_DIAMETER).toBeCloseTo(0.8, 9);
    expect(BUTTON_DIAMETER / LIGNE).toBeCloseTo(32, 9);
    for (const list of [draftJacketAnnotations(lounge), draftHackingAnnotations(hacking), draftDinnerAnnotations(dinner)]) {
      for (const a of list.filter((q) => q.kind === 'button')) expect(a.diameter).toBeCloseTo(BUTTON_DIAMETER, 9);
    }
  });
});

describe('where they sit', () => {
  it('puts the lounge\'s down the centre line, ½in under 41 and 4⅛in apart', () => {
    const b = buttons(draftJacketAnnotations(lounge));
    for (const one of b) expect(one.x).toBeCloseTo(lounge['22'].x, 9);
    expect(b[0]!.y).toBeCloseTo(lounge['41'].y - BUTTON_BELOW_41, 9);
    expect(b[0]!.y - b[1]!.y).toBeCloseTo(BUTTON_PITCH, 9);
    expect(b[1]!.y - b[2]!.y).toBeCloseTo(BUTTON_PITCH, 9);
    // Against Diagram 15's own rings, within the plate's scatter.
    expect(b.map((q) => q.y)).toEqual(
      expect.arrayContaining([expect.closeTo(-12.31, 0), expect.closeTo(-16.5, 0), expect.closeTo(-20.52, 0)]),
    );
  });

  it('puts the hacking\'s on the same rule, at its own 4½in pitch', () => {
    const b = buttons(draftHackingAnnotations(hacking));
    for (const one of b) expect(one.x).toBeCloseTo(hacking['22'].x, 9);
    expect(b[0]!.y).toBeCloseTo(hacking['41'].y - BUTTON_BELOW_41, 9);
    expect(b[0]!.y - b[1]!.y).toBeCloseTo(HACKING_PITCH, 9);
    // 41 is the dropped suppression line here, not a point 3in below the chest line.
    expect(hacking['41'].y).toBeCloseTo(hacking['2'].y - 0.375, 9);
  });

  /**
   * The one link button is at **30** — the tailor, on Diagram 21: *"1 button is on
   * waistline at point 30."* It is on the centre line like every other button here, and
   * on the waist line. 41 is a point on the front **edge**, ¾in above the waist and 1in
   * out: that is where the roll ends, not where the button sits.
   */
  it('puts the dinner jacket\'s single button at 30, on the waist line', () => {
    const [b] = buttons(draftDinnerAnnotations(dinner));
    expect(b!.x).toBeCloseTo(dinner['30'].x, 9);
    expect(b!.y).toBeCloseTo(dinner['30'].y, 9);
    expect(b!.y).toBeCloseTo(dinner['2'].y, 9);
    // Not 41, which stands an inch in front of it and ¾in above.
    expect(dinner['41'].x - b!.x).toBeCloseTo(1, 9);
    expect(dinner['41'].y - b!.y).toBeCloseTo(0.75, 9);
  });
});
