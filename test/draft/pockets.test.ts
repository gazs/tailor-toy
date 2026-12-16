/**
 * The hip pocket, across every coat in the repo — the tailor's house rules rather than
 * any one book's page:
 *
 * > *"the standard hip pocket width is going to be 6 1/2\" and is always going to be
 * > parallel to the bottom hem … the pocket always starts at least 1/2 in front of the
 * > chest dart … if it's a flap, the front edge of the pocket is going to be rounded for
 * > a single breasted and more square for a DB (to rhyme with the front edge shape). the
 * > back of the flap is going to kick out by about 1/4\". … for a welt, they are normally
 * > 1/4 thick each."*
 *
 * Two drafts answer differently on purpose and the exceptions are pinned here beside the
 * rule, because an exception nobody has written down is indistinguishable from a bug:
 *
 * - the **hacking**'s mouth is slanted, not parallel — *"slanting side pockets, with
 *   flaps"*, and p. 107 asks for the slope in its own sentence;
 * - **Müller's** flap is 16 cm by 5.5 (6.30in by 2.17), its own page's figures, and its
 *   fig. 1 rounds the back corner where the English drafts kick it out.
 */

import { describe, expect, it } from 'vitest';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import {
  POCKET_FLAP,
  POCKET_MOUTH,
  draftJacket,
  frontDart,
  hemSlope,
  pocketMouth,
  type JacketPoints,
} from '../../src/draft/mtoc/loungeJacket';
import { draftReefer } from '../../src/draft/mtoc/reeferJacket';
import { draftDinner, FRONT_DART_TOP_BELOW_CHEST } from '../../src/draft/mtoc/dinnerJacket';
import {
  POCKET_SLOPE,
  draftHacking,
  frontDart as hackingFrontDart,
  pocketMouth as hackingPocketMouth,
} from '../../src/draft/mtoc/hackingJacket';
import { SHOW_BUTTON_BELOW_CHEST } from '../../src/draft/mtoc/reeferJacket';
import { flapRun, jettedRun } from '../../src/draft/pockets';
import { POCKET_FLAP_SLANTED } from '../../src/draft/mtoc/hackingJacket';
import { FLAP_LENGTH, FLAP_WIDTH } from '../../src/draft/muller/twoButtonJacket';
import { draftMullerJacket } from '../../src/draft/muller/basicJacket';
import { pocketAndDart } from '../../src/draft/muller/jacketPieces';

const m = JACKET_EXAMPLE_MEASURES;

type Mouth = { back: { x: number; y: number }; front: { x: number; y: number } };
type P = { x: number; y: number };

/** How far below the mouth's own line a point sits — a jet's top edge is negative. */
function off(mouth: Mouth, q: P): number {
  const dx = mouth.front.x - mouth.back.x;
  const dy = mouth.front.y - mouth.back.y;
  const len = Math.hypot(dx, dy);
  return ((q.x - mouth.back.x) * dy - (q.y - mouth.back.y) * dx) / len;
}

/** How far along the mouth a point sits, measured forward from its back end. */
function ahead(mouth: Mouth, q: P): number {
  const dx = mouth.front.x - mouth.back.x;
  const dy = mouth.front.y - mouth.back.y;
  const len = Math.hypot(dx, dy);
  return ((q.x - mouth.back.x) * dx + (q.y - mouth.back.y) * dy) / len;
}

/** The same, the other way: how far back past the mouth's back end. */
const behind = (mouth: Mouth, q: P): number => -ahead(mouth, q);

const length = (mouth: Mouth): number => Math.hypot(mouth.front.x - mouth.back.x, mouth.front.y - mouth.back.y);
const slope = (mouth: Mouth): number => (mouth.front.y - mouth.back.y) / (mouth.front.x - mouth.back.x);

/**
 * MTOC's lounge, reefer, dinner jacket and hacking, each with its own mouth and the foot
 * of the dart the pocket has to clear. The dart in question is the **front** one —
 * Müller's own name for it is the chest dart, and it is the one that comes down out of the chest into the pocket; the
 * under-arm dart is behind the mouth's back end on every plate in the chapter.
 */
const ENGLISH = [
  {
    name: 'lounge',
    points: draftJacket(m).points,
    mouth: pocketMouth(draftJacket(m).points),
    chestDart: frontDart(draftJacket(m).points).tipDown,
  },
  {
    name: 'reefer',
    points: draftReefer(m).points as unknown as JacketPoints,
    mouth: pocketMouth(draftReefer(m).points as unknown as JacketPoints),
    chestDart: frontDart(
      draftReefer(m).points as unknown as JacketPoints,
      draftReefer(m).points['1'].y - SHOW_BUTTON_BELOW_CHEST,
    ).tipDown,
  },
  {
    name: 'dinner',
    points: draftDinner().points as unknown as JacketPoints,
    mouth: pocketMouth(draftDinner().points as unknown as JacketPoints),
    chestDart: frontDart(
      draftDinner().points as unknown as JacketPoints,
      draftDinner().points['1'].y - FRONT_DART_TOP_BELOW_CHEST,
    ).tipDown,
  },
  {
    name: 'hacking',
    points: draftHacking().points as unknown as JacketPoints,
    mouth: hackingPocketMouth(draftHacking().points),
    chestDart: hackingFrontDart(draftHacking().points).tipDown,
  },
] as const;

describe('the hip pocket, on every English coat', () => {
  it.each(ENGLISH)('gives $name a 6½in mouth', ({ mouth }) => {
    expect(length(mouth)).toBeCloseTo(POCKET_MOUTH, 9);
    expect(POCKET_MOUTH).toBe(6.5);
  });

  /**
   * The clearance the tailor asks for: the mouth's front end stands at least half an inch
   * in front of the chest dart. Measured **across the piece** rather than along the mouth,
   * because on the hacking the dart does not reach the pocket at all — it is closed 2¼in
   * below the waist — so there is no distance along the mouth to take.
   *
   * Every draft satisfies it on its book's own placement (37, *"9½″ up from M"*), so
   * nothing here is moved to meet the rule; this is the check that it stays true. The
   * engravings agree: Diagram 15 draws its own mouth ending 0.9in in front of the same
   * dart, and Müller's page puts its flap 1 cm past its own.
   */
  it.each(ENGLISH)('starts $name at least ½in in front of the chest dart', ({ mouth, chestDart }) => {
    expect(mouth.front.x - chestDart.x).toBeGreaterThanOrEqual(0.5);
  });
});

describe('which way the mouth runs', () => {
  it.each(ENGLISH.filter((d) => d.name !== 'hacking'))('lays $name parallel to the hem', ({ points, mouth }) => {
    expect(slope(mouth)).toBeCloseTo(hemSlope(points), 9);
  });

  /** The hacking is the exception, and p. 107 is why: *"slanting side pockets."* */
  it('slants the hacking instead, by the book', () => {
    const p = draftHacking().points;
    expect(slope(hackingPocketMouth(p))).toBeCloseTo(POCKET_SLOPE, 9);
    expect(POCKET_SLOPE).toBeGreaterThan(0.2);
    expect(hemSlope(p as unknown as JacketPoints)).toBeLessThan(0);
  });
});

describe('what a flap and a jetted pocket are drawn as', () => {
  const mouth = pocketMouth(draftJacket(m).points);

  it('hangs the flap a flap\'s depth below the mouth and kicks its back end out', () => {
    const run = flapRun(mouth, POCKET_FLAP);
    const points = run.flatMap(([a, b]) => [a, b]);
    const below = points.map((q) => off(mouth, q));
    // Nothing above the mouth, and the bottom edge exactly a flap's depth under it.
    expect(Math.min(...below)).toBeCloseTo(0, 9);
    expect(Math.max(...below)).toBeCloseTo(POCKET_FLAP.depth, 9);
    // The kick, measured along the mouth: the flap reaches back past the mouth's own end
    // by a quarter inch, and only at the bottom.
    const backOfMouth = Math.max(...points.map((q) => behind(mouth, q)));
    expect(backOfMouth).toBeCloseTo(POCKET_FLAP.backKick, 9);
    expect(POCKET_FLAP.backKick).toBe(0.25);
  });

  it('rounds the flap away at the front, where a square corner would leave a point', () => {
    const round = flapRun(mouth, POCKET_FLAP);
    const square = flapRun(mouth, { ...POCKET_FLAP, frontRound: 0 });
    // The corner the square flap ends on — full depth, full length — is not on the
    // rounded one at all, and nothing on the rounded one comes within a tenth of it.
    const corner = square
      .flatMap(([a, b]) => [a, b])
      .reduce((q, r) => (off(mouth, r) + ahead(mouth, r) > off(mouth, q) + ahead(mouth, q) ? r : q));
    const nearest = Math.min(
      ...round.flatMap(([a, b]) => [a, b]).map((q) => Math.hypot(q.x - corner.x, q.y - corner.y)),
    );
    expect(nearest).toBeGreaterThan(0.1);
    // And the mouth is untouched by the shaping.
    expect(round[0]).toEqual(square[0]);
  });

  /**
   * The tailor, on the slanted one: *"for a slanted pocket (on the hacking), the flap
   * sides are more of a parallelogram (but the back side still flared out the same way)."*
   * So the ends hang plumb, the bottom edge stays parallel to the mouth, and the kick is
   * unchanged — which is what Diagram 19's own back edge does, falling from (9.90, −21.40)
   * to (9.70, −23.15).
   */
  it('hangs a slanted pocket\'s flap plumb, as a parallelogram', () => {
    const slanted = hackingPocketMouth(draftHacking().points);
    const run = flapRun(slanted, POCKET_FLAP_SLANTED);
    const corners = [run[0]![0], run[0]![1], ...run.map(([a]) => a)];
    const deepest = corners.reduce((q, r) => (r.y < q.y ? r : q));
    // The front end hangs straight down from the mouth: same x, a flap's depth below.
    const frontFoot = { x: slanted.front.x, y: slanted.front.y - POCKET_FLAP_SLANTED.depth };
    expect(Math.min(...run.flatMap(([a, b]) => [a, b]).map((q) => Math.hypot(q.x - frontFoot.x, q.y - frontFoot.y))))
      .toBeLessThan(POCKET_FLAP_SLANTED.frontRound);
    // Square to this mouth would carry the same end a quarter inch FORWARD instead.
    const square = flapRun(slanted, { ...POCKET_FLAP_SLANTED, sides: 'square' });
    const squareDeepest = [square[0]![0], square[0]![1], ...square.map(([a]) => a)].reduce((q, r) =>
      r.y < q.y ? r : q,
    );
    expect(squareDeepest.x - deepest.x).toBeGreaterThan(0.2);
  });

  it('makes a jetted pocket two quarter-inch jets and the mouth between them', () => {
    const run = jettedRun(mouth, 0.5);
    const across = run.flatMap(([a, b]) => [a, b]).map((q) => off(mouth, q));
    expect(Math.max(...across)).toBeCloseTo(0.25, 9);
    expect(Math.min(...across)).toBeCloseTo(-0.25, 9);
    // The mouth itself is drawn, halfway between the jets' two edges.
    expect(run.some(([a, b]) => a === mouth.back && b === mouth.front)).toBe(true);
  });
});

describe("Müller's flap, which is its own page's", () => {
  const p = draftMullerJacket().points;
  const pocket = pocketAndDart(p);

  /**
   * 16 cm is 6.30in against the house 6½, and 1 cm of clearance is 0.39in against the
   * house ½in — both stated by pp. 101–102 and both kept, because a book's own figure
   * wins over a house rule. Pinned so that a change to either is a decision and not a
   * drift.
   */
  it('keeps the book\'s 16 by 5.5 and its 1 cm beside the dart', () => {
    expect(FLAP_LENGTH).toBe(16);
    expect(FLAP_WIDTH).toBe(5.5);
    expect(FLAP_LENGTH / 2.54).toBeCloseTo(6.3, 1);
  });

  /** The entry the flap hangs off is the block's, and it is not parallel to the hem either. */
  it('hangs it off the block\'s own pocket entry', () => {
    const entry = Math.atan2(pocket.entryOuter.y - pocket.pocketFront.y, pocket.entryOuter.x - pocket.pocketFront.x);
    const hem = Math.atan2(p.cfHem.y - p.frontSideHem.y, p.cfHem.x - p.frontSideHem.x);
    expect(Math.abs(entry - hem)).toBeGreaterThan(0.02);
  });
});
