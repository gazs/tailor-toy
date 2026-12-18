/**
 * The LAB lounge jacket's own checks — what the generic suites cannot know.
 *
 * Three kinds, in order of how much they are worth:
 *
 * 1. **The measurement table is arithmetic**, and that is the one thing about this source
 *    that needs no reading at all. Every column is a closed form and the table prints
 *    thirteen or fourteen rows of each, so it can be checked outright at every size rather
 *    than at the one the notes work.
 * 2. **The source's own check**, run as it is written: four spans along the waist line less
 *    an inch for four seams, against ½ waist + 2½in.
 * 3. **The two numbers the open list argues from**, pinned so they cannot drift while the
 *    reading is still open — the 2.4in the back's side seam and the sidebody's back edge
 *    differ by, and the ¼in flat at the underarm.
 */

import { describe, expect, it } from 'vitest';
import { deviationFromChord, endTangent, flatten } from '../../src/geom/path';

import {
  LAB_JACKET_EXAMPLE_MEASURES,
  labJacketDerived,
  validateLabJacket,
  type LabJacketMeasures,
} from '../../src/draft/lab/labMeasures';
import { POCKET_MOUTH, draftLabJacket } from '../../src/draft/lab/loungeJacket';
import {
  draftLabJacketPieces,
  labJacketEase,
  labScyeLength,
  labSeamPairs,
} from '../../src/draft/lab/loungeJacketPieces';
import { labJacketBreaks } from '../../src/draft/lab/loungeJacketJoins';
import { forepartSideSeam, sidebodyFront } from '../../src/draft/lab/loungeJacketSeams';
import { edgeLength } from '../../src/geom/arclen';

const M = LAB_JACKET_EXAMPLE_MEASURES;
const P = draftLabJacket().points;

it('keeps both LAB neck curves net and the shoulder seams at ¼in', () => {
  const { rings } = draftLabJacketPieces();
  const back = rings.back!.stretches, front = rings.forepart!.stretches;
  expect(back[0]!.by).toBe(0);
  expect(front.at(-1)!.by).toBe(0);
  expect(back[1]!.by).toBe(0.25);
  expect(front[0]!.by).toBe(0.25);
});

describe('the measurement table is a formula, not a survey', () => {
  // The printed table, both halves, every row. A/B/C are keyed on the chest and E/F/G on
  // the height, and the two are independent lookups printed side by side.
  const byChest: readonly [number, number, number][] = [
    // chest, depth of scye, x-back
    [30, 7.5, 7.25],
    [32, 8, 7.5],
    [34, 8.5, 7.75],
    [36, 9, 8],
    [38, 9.5, 8.25],
    [40, 10, 8.5],
    [42, 10.5, 8.75],
    [44, 11, 9],
    [46, 11.5, 9.25],
    [48, 12, 9.5],
    [50, 12.5, 9.75],
    [52, 13, 10],
  ];
  const byHeight: readonly [number, number, number][] = [
    // height, waist length, full length
    [60, 15, 26],
    [61, 15.25, 26.5],
    [64, 16, 28],
    [66, 16.5, 29],
    [68, 17, 30],
    [70, 17.5, 31],
    [72, 18, 32],
  ];

  it.each(byChest)('at a %iin chest gives a %sin depth of scye and a %sin x-back', (chest, scye, xBack) => {
    const d = labJacketDerived({ ...M, chest });
    expect(d.depthOfScye).toBeCloseTo(scye, 10);
    expect(d.xBack).toBeCloseTo(xBack, 10);
  });

  it.each(byHeight)('at %iin tall gives a %sin waist length and a %sin full length', (height, waist, full) => {
    const d = labJacketDerived({ ...M, height });
    expect(d.waistLength).toBeCloseTo(waist, 10);
    expect(d.fullLength).toBeCloseTo(full, 10);
  });

  /**
   * The argument that settles the scale, as a test.
   *
   * Step 1 gives 0→1 twice over — *"HALF WS"* and, in the comment column, *"depth of
   * scye"* — so whatever the working scale is, half of it must equal the table's depth of
   * scye at every size. Only ½ chest does that. A draft that quietly used ⅓ chest + 6in,
   * which is what both Tailor and Cutter books run, would agree at one size and nowhere
   * else, which is `jacketMeasures.ts`'s own trap.
   */
  it('is ½ chest, because half of it has to be the depth of scye at every size', () => {
    for (const chest of [30, 36, 44, 52]) {
      const d = labJacketDerived({ ...M, chest });
      expect(d.scale / 2).toBeCloseTo(d.depthOfScye, 10);
      expect(d.scale).toBeCloseTo(chest / 2, 10);
      // ...and the other system's working scale does NOT, except at 36.
      const tailorAndCutter = chest / 3 + 6;
      if (chest !== 36) expect(Math.abs(tailorAndCutter - d.scale)).toBeGreaterThan(0.5);
    }
  });
});

describe('the frame', () => {
  it('is the five lines the notes number as axes', () => {
    expect(P['1'].y).toBeCloseTo(-9, 10); // axis 1, the chest line
    expect(P['2'].y).toBeCloseTo(-16.5, 10); // axis 2
    expect(P['3'].y).toBeCloseTo(-24.5, 10); // axis 3, a flat 8in below the waist
    expect(P['4'].y).toBeCloseTo(-29, 10); // axis 4
  });

  it('puts 6 ABOVE 5, both being halvings of the depth of scye', () => {
    expect(P['5'].y).toBeCloseTo(-4.5, 10);
    expect(P['6'].y).toBeCloseTo(-2.25, 10);
    expect(P['6'].y).toBeGreaterThan(P['5'].y);
  });

  /**
   * 1X is never placed by an instruction and 23 is measured from it, so this pins the
   * reading rather than the number: it must lie ON the centre back seam's top leg.
   */
  it('finds 1X on the centre back seam, which is the only reading available', () => {
    const t = (P['1X'].y - P['6'].y) / (P['2X'].y - P['6'].y);
    expect(P['1X'].x).toBeCloseTo(P['6'].x + t * (P['2X'].x - P['6'].x), 10);
    expect(P['1X'].x).toBeGreaterThan(0);
    expect(P['1X'].x).toBeLessThan(0.5);
  });
});

describe("the source's own waist check", () => {
  const ease = labJacketEase();

  it('is four spans, one per piece plus the wrap, less an inch for four seams', () => {
    expect(ease.waistSpans).toHaveLength(4);
    const sum = ease.waistSpans.reduce((n, s) => n + s.at, 0);
    expect(ease.waistChecked).toBeCloseTo(sum - 1, 10);
  });

  /**
   * *"distribute difference"* is the instruction, so it is not expected to close exactly —
   * but a fifth of an inch out on an 18½in half-waist is the evidence that the four spans
   * have been read the right way round. A misread span would be out by inches.
   */
  it('lands within a quarter inch of ½ waist + 2½in', () => {
    expect(ease.waistIntended).toBeCloseTo(M.waist / 2 + 2.5, 10);
    expect(Math.abs(ease.waistDifference)).toBeLessThan(0.25);
  });

  /**
   * Three inches, where MTOC's lounge and First Course's both finish at four and a half on
   * the same body: ½ chest + 2½in from the SEAM at 1X, less the four ¼in seams the check
   * itself counts. A closer coat by an inch and a half, and the source's own figure.
   */
  it('finishes the chest at the body plus 3in — an inch and a half closer than either Tailor and Cutter lounge', () => {
    expect(ease.chestFinished).toBeCloseTo(39, 10);
    expect(ease.chestEase).toBeCloseTo(3, 10);
  });
});

describe('the three pieces', () => {
  const { edges } = draftLabJacketPieces();

  it('cuts a sidebody, and its stretch of the armhole is the underarm curve S to 39', () => {
    // The tailor: "S-39 is the underarm curve." It leaves S carrying the back scye's own
    // direction and arrives at 39 level, where the forepart takes over — so 39 is the
    // armhole's lowest point and the whole run has no corner in it.
    expect(P['39'].y).toBeCloseTo(P['1'].y, 10);
    expect(P['S'].y).toBeGreaterThan(P['1'].y);
    const scye = edges['sidebody scye']!;
    expect(scye.start.x).toBeCloseTo(P['S'].x, 10);
    // Curved, not the chest line: longer than its own chord.
    expect(edgeLength(scye)).toBeGreaterThan(Math.hypot(P['39'].x - P['S'].x, P['39'].y - P['S'].y));
    expect(endTangent(scye.start, scye.segments).y).toBeCloseTo(0, 6);
  });

  it('draws the top of the under-arm cut rather than ruling it', () => {
    // The tailor: "I'm just expecting more shape, similar to Müller at the same place."
    // Each leg leaves 39 on the chord the note rules and bows AWAY from the cut's own
    // line, which is what a fish does. How far is `underArmCutBow`, a slider.
    for (const run of [sidebodyFront(P), forepartSideSeam(P)]) {
      const top = run.stretches[0]!;
      const dev = deviationFromChord(P['39'], top.segments);
      expect(dev).toBeCloseTo(0.15, 2);
      // ...and it lands on its ¼in point along the ruled run below, so there is no corner.
      expect(top.to === '43' || top.to === '42').toBe(true);
    }
  });

  it('draws the sidebody’s back edge as ONE straight line through 31, 18 and 32', () => {
    const t = (P['32'].y - P['31'].y) / (P['18'].y - P['31'].y);
    expect(P['32'].x).toBeCloseTo(P['31'].x + t * (P['18'].x - P['31'].x), 10);
  });

  it('runs the forepart shoulder 28 to 30, a quarter inch short of the back’s', () => {
    // The tailor: "the front shoulder seam is 30-28." 29 is the length mark — 8-13 less
    // ¼in along the guide — and 30 is ⅜in down the scye's chord from it, which is the
    // shoulder-point drop. The drop takes a further fiftieth off the quarter inch.
    const shoulder = edges['forepart shoulder']!;
    expect(shoulder.start.x).toBeCloseTo(P['28'].x, 10);
    const end = shoulder.segments[shoulder.segments.length - 1]!.to;
    expect(end.x).toBeCloseTo(P['30'].x, 10);
    expect(end.y).toBeCloseTo(P['30'].y, 10);
    expect(edgeLength(edges['back shoulder']!) - edgeLength(shoulder)).toBeCloseTo(0.27, 2);
  });

  it('starts the front scye at the shoulder point 30, not at the length mark 29', () => {
    expect(edges['front scye']!.start.x).toBeCloseTo(P['30'].x, 10);
    expect(edges['front scye']!.start.y).toBeCloseTo(P['30'].y, 10);
  });

  it('runs the front neck to G, not to 36, and leaves 28 plumb', () => {
    // The tailor: "the front neck curve does not connect to point 36. It connects to the
    // intersection of P-34X of the 36-38 line … we are looking for a similar oval shape
    // every time in this position, because it is meant to be wrapping around a neck."
    // A quarter-oval: along the gorge line at G, along the 22 → 28 vertical at 28.
    const g = edges['gorge']!;
    const end = g.segments[g.segments.length - 1]!.to;
    expect(end.x).toBeCloseTo(P['28'].x, 10);
    expect(end.y).toBeCloseTo(P['28'].y, 10);
    expect(endTangent(g.start, g.segments).x).toBeCloseTo(0, 6);
    // G is on the gorge line, and 36 is NOT on the edge — the run passes well in front of
    // it at its own height.
    const t = (P['G'].y - P['36'].y) / (P['37'].y - P['36'].y);
    expect(P['G'].x).toBeCloseTo(P['36'].x + t * (P['37'].x - P['36'].x), 10);
    const atThirtySix = flatten(g, 0.001).find((q) => q.y > P['36'].y)!;
    expect(atThirtySix.x - P['36'].x).toBeGreaterThan(0.5);
  });

  it('measures the lapel width 3¼in along the gorge from G', () => {
    expect(Math.hypot(P['38'].x - P['G'].x, P['38'].y - P['G'].y)).toBeCloseTo(3.25, 10);
  });

  /**
   * The ¼in flat at the underarm — S to 15 — which the tailor confirmed is a real feature
   * of this system rather than a slip in the notes: *"there is some overlap of the seams
   * happening here."* Level, and exactly half of 14 → 15.
   */
  it('steps a ¼in off S on each piece, which is what the halving of 14 to 15 is for', () => {
    // S is the seam line: the back's allowance laps forward past it to 15 and the
    // sidebody's laps back to 14, so the two cut edges stand ½in apart while both sewing
    // lines start at S.
    expect(edgeLength(edges['back step']!)).toBeCloseTo(0.25, 10);
    expect(edgeLength(edges['sidebody step']!)).toBeCloseTo(0.25, 10);
    expect(P['S'].y).toBeCloseTo(P['15'].y, 10);
    expect(P['15'].x - P['14'].x).toBeCloseTo(0.5, 10);
    expect(P['S'].x - P['14'].x).toBeCloseTo(0.25, 10);
  });

  it("runs the sidebody's back edge on past 9 to its top corner at 14", () => {
    // "A step (seam) left from S is the top corner of the sidebody, which connects to 9."
    // The line 31 → 9 produced to 14's level lands a twelfth of an inch behind 14, so the
    // turn at 9 is half a degree — the continuation is very nearly the line's own.
    const t = (P['14'].y - P['31'].y) / (P['9'].y - P['31'].y);
    const produced = P['31'].x + t * (P['9'].x - P['31'].x);
    expect(Math.abs(produced - P['14'].x)).toBeLessThan(0.09);
  });

  it('gives an armhole of about 18in on a 36in chest', () => {
    const scye = labScyeLength();
    expect(scye.total).toBeGreaterThan(17);
    expect(scye.total).toBeLessThan(19);
    expect(scye.total).toBeCloseTo(scye.back + scye.sidebody + scye.front, 10);
  });
});

/**
 * The two numbers the module's open list argues from, pinned while the reading is still
 * open. If either moves, the question in `open` has changed and the text has to change
 * with it — which is the whole point of writing them down here rather than in prose alone.
 */
describe('what is still open, pinned so it cannot drift', () => {
  const pairs = labSeamPairs();

  it("closes the side seam now that S is read as the seam line", () => {
    // This was the draft's largest open question: 22.62 against 20.16, two and a half
    // inches apart. Running the sidebody's back edge on past 9 to 14 brings it to a
    // fiftieth, and that closing is the evidence for the reading.
    const side = pairs.find((p) => p.label.startsWith('side seam'))!;
    expect(Math.abs(side.a - side.b)).toBeLessThan(0.05);
  });

  it('breaks the armhole 26° at the shoulder, 11° at the side seam and 12° at the side panel seam', () => {
    const breaks = labJacketBreaks();
    expect(breaks.shoulderSeam).toBeCloseTo(25.6, 0);
    expect(breaks.sideSeam).toBeCloseTo(10.8, 0);
    // This one MOVES with `underArmCutBow` — the deeper the legs are bowed, the wider the
    // two edges leave 39 in the sewn-flat lay. Pinned at the committed bow.
    expect(breaks.sidePanelSeam).toBeCloseTo(12.2, 0);
    // ...and not at all at the centre back, which the horizontal tangent at 0 buys.
    expect(breaks.centreBackSeam).toBeCloseTo(0, 6);
  });

  it("puts the pocket's FRONT end ½in in front of C, and overruns the forepart doing it", () => {
    // The tailor's default: "the hip pocket sits ¼in in front of the dart (eg in this case
    // ½ from C)" — the dart being ¼in either side of C. 6½in is his standard length. Both
    // hold; what does not is the forepart, which is 8.5in across at the pocket line.
    expect(POCKET_MOUTH).toBe(6.5);
    expect(Math.hypot(P['PF'].x - P['PB'].x, P['PF'].y - P['PB'].y)).toBeCloseTo(6.5, 10);
    expect(P['PF'].x - P['C'].x).toBeCloseTo(0.5, 2);
    expect(P['PF'].x - P['CZ'].x).toBeCloseTo(0.25, 2);
    // The finding, pinned so it cannot drift: the back end falls behind the side seam.
    expect(P['45'].x - P['PB'].x).toBeCloseTo(2.25, 1);
  });
});

describe('validation', () => {
  it('accepts the example body', () => {
    expect(validateLabJacket(M)).toEqual([]);
  });

  /** `docs/mistakes.md` §10: a waist bigger than the chest is a corpulent figure, not an error. */
  it('accepts a waist bigger than the chest', () => {
    expect(validateLabJacket({ chest: 48, waist: 52, height: 68 })).toEqual([]);
  });

  it.each([
    ['chest', { ...M, chest: 0 }],
    ['waist', { ...M, waist: -1 }],
    ['height', { ...M, height: 0 }],
  ])('refuses a non-positive %s', (_name, m) => {
    expect(validateLabJacket(m as LabJacketMeasures).length).toBeGreaterThan(0);
  });
});
