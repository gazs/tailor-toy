/**
 * The lounge jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DRAFT SAYS ABOUT SHAPE, AND WHAT IT LEAVES TO THE DRAWING
 * ---------------------------------------------------------------------------
 * Diagram 15 states exactly **two** shaping figures — the ½in bow at 29 and the ⅜in
 * drop below the step — and then says "shape", "shape" and "shape" eleven times. What
 * fills the gap is the plate, and on this page that is a much better instrument than
 * usual: it measures true (see `loungeJacket.ts`'s header for the ten spans that
 * prove it), so a bow traced off it is worth about the width of the ink, not the ⅜in
 * the waistcoat's engraving was worth.
 *
 * Every figure below therefore says what was measured and where. The three the plate
 * could not settle are said to be settled by the construction instead:
 *
 * - **the shoulder's arrival at 16** is the book's own guide line, not a measurement:
 *   *"Draw a line from 16 to a point about midway between 7 and 8; use this as a guide
 *   for shaping the shoulder"*;
 * - **the gorge's arrival at the notch** is the book's own square at H;
 * - **the scye's shape between its two ends** is the book's own points and nothing else:
 *   one fair curve through 29, 27 and 20, its direction pinned only where it leaves 26 and
 *   where it arrives at SE. The extremum rule at 27 and 20 over-reads the plate — see
 *   `frontScye`.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE IS THE ONE THAT MATTERS NEXT
 * ---------------------------------------------------------------------------
 * The sleeve is the next draft in this chapter and it is set into this armhole, so the
 * scye is the edge this draft will be judged on. Two things are built for that and both
 * are checkable: the back's half is a **clothoid** from 16, dead flat where it leaves
 * the shoulder point and turning harder into 13, so its curvature cannot reverse; the
 * front's half is one fair curve through the book's points, its two end directions the
 * only ones pinned, so nothing is left to a fitter to choose. `loungeJacketJoins.ts` measures what is left
 * of the armhole at the two seams it crosses.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { applyToVector, invert } from '../../geom/mat';
import { joinSide, sewnFlat, squareAcross, type JoinSide } from '../joins';
import type { Path, Segment } from '../../geom/types';
import type { Point } from '../../geom/types';
import { buildRun, fairThrough, type SeamRun, type Stretch } from '../seams';
import type { DraftPoints } from '../engine';
import { LAPEL_EDGE_CURVATURE, lapelChordDir } from '../lapel';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { sideSeamFromPlate } from './loungeJacketFromPlate';
import { awayFrom, down, evenBow } from '../bookGeometry';
import { type JacketPoints, type JacketPointId } from './loungeJacket';

// -- shapes measured off the engraving ---------------------------------------

/**
 * How far the back shoulder sags below its own 8→16 chord: **0.10in**, traced column by
 * column across the drawn seam.
 *
 * The tailor, asked whether the shoulder is straight or shaped: *"yes, it's got a slight
 * hollow."* A tenth of an inch over a 6¾in seam is as slight as a hollow gets, and it is
 * the same sign and about half the size of the waistcoat's 0.175in.
 */
const BACK_SHOULDER_HOLLOW = 0.1;

/**
 * How far the front edge bows out between the lapel point and the top button:
 * **0.43in**, the tailor's figure.
 *
 * What the drawing gives is less. The traced edge reads 0.26in off the LP→41 chord, and
 * reading Diagram 15's own ink at ten heights between the two points gives a fullest
 * 0.37in. The tailor's is a third as much again as the first and a shade over the second,
 * and it is his to set: the round is what the maker shrinks away, not what the pattern
 * finishes at — p. 98, on the reefer, says the same thing about the lapel's outer edge in
 * as many words: *"The finished edge of the lapel should be almost dead straight; this
 * could not be accomplished if the round were not added."*
 */
const FRONT_EDGE_BOW = 0.43;


/**
 * How far off plumb the front scye runs **at SE**, its underarm end: **40°**, measured.
 *
 * ---------------------------------------------------------------------------
 * THE ONE PLACE THE ARMHOLE IS NOT CARRIED ACROSS ITS SEAM, AND THE ⅜in IS WHY
 * ---------------------------------------------------------------------------
 * The scye's other three tangents are pinned by construction or carried across a join. This
 * one is measured off the plate, and the difference matters: the drawn forepart scye leaves
 * the step **sweeping down and forward at about 40° off plumb** — 8.60 at −8.03, 9.00 at
 * −8.38, 9.40 at −8.64 — where the back's arrives at 17 only 5.7° off plumb. **The book's
 * own draft has a break of about 35° in the armhole at the underarm.**
 *
 * Carrying the back's direction across the side seam instead — which is what the shoulder
 * seam gets, and rightly — pulls the forepart's run up to meet it, and the armhole comes to
 * a **beak** at the underarm: it dips to the chest line at 20 and then climbs 1⅛in back to
 * SE almost plumb. That is not what the engraving draws and the tailor read it off the
 * rendered piece at once.
 *
 * There is a reason the two ends behave differently, and it is `FORE_SCYE_BELOW_STEP`. The
 * shoulder seam is sewn edge to edge, so a direction has to cross it or the armhole has a
 * corner in the finished garment. The side seam is **not**: the back's scye ends ⅜in along
 * the seam from the forepart's and *"the extra length on the back … is eased-in to the
 * forepart"*. That ⅜in of ease is the maker blending these two ends together with an iron,
 * and it is exactly the allowance the difference in direction needs. Pinning them equal on
 * the paper spends it twice.
 */
const SCYE_OFF_PLUMB_AT_SE = 40;

/**
 * The four measured shapes above, declared — `src/draft/figures.ts` says why declared
 * rather than left as literals. Each becomes a slider in the viewer and a line in
 * `npm run draft:table -- mtoc-lounge-jacket`.
 *
 * All four are `read`: they came off this plate, whose frame this chapter proves true. A
 * slider on a read figure is an argument with the drawing — worth being able to have, and
 * worth having to say out loud before having it.
 *
 * The reefer and the hacking jacket build their bodies from these same recipes, so a
 * figure moved here moves in all three, which is right: it is one drawn shape read once.
 */
export const LOUNGE_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow',
    value: BACK_SHOULDER_HOLLOW,
    // 0.07 to 0.13 is the whole of what this seam can be built at, and that is a finding
    // rather than a limit of the tool: the run arrives at 16 along the book's own guide
    // line and leaves 8 toward 7, and between two pinned tangents only so much depth can
    // be spent without the curve having to inflect. The measured 0.10 sits in the middle
    // of that window — the construction very nearly settles this figure by itself.
    min: 0.07,
    max: 0.13,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Traced column by column off the drawn 8→16 seam; the tailor confirms "a slight hollow". Half the waistcoat\'s 0.175in',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: 0.38,
    // Below 0.24 the run cannot hold the square at H and this little hollow at once — a
    // shallower gorge would have to give up the book's own guide.
    min: 0.25,
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'What a gorge leaving 24 flat draws on this construction, 0.376in off the 24→LN chord, declared so it can be moved. The book gives the gorge its direction only — "place the angle of square at H as a guide line" — and says nothing about how hollow the run between them is',
  },
  {
    key: 'frontEdgeBow',
    label: 'Front edge bow',
    value: FRONT_EDGE_BOW,
    min: 0,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s figure, not the plate\'s: the drawing gives 0.26in off the LP→41 chord traced, 0.37in read off its own ink. p. 98, on the reefer: the finished edge should be "almost dead straight", which the round is what buys',
  },
  {
    key: 'scyeOffPlumbAtSE',
    label: 'Front scye, off plumb at SE',
    value: SCYE_OFF_PLUMB_AT_SE,
    min: 0,
    max: 46,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Measured off the drawn run leaving the step. NOT carried across the side seam — the ⅜in of ease is what pays for the difference in direction',
  },
];

/** One of the four above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(LOUNGE_JACKET_FIGURES, key, t);

// -- the back -----------------------------------------------------------------

/**
 * The back neck, 8 → 0.
 *
 * **It arrives at 0 horizontally, and that is not a choice.** The centre back seam is a
 * *mirror* join — the two backs are sewn to each other along it — and a direction is
 * carried onto its own reflection only where the crossing edge meets the seam square
 * (`joins.ts`, and `docs/reading-tailoring-drafts.md` §4). The seam runs straight down
 * from 0 to 1, so square to it is horizontal, and any other tangent puts a visible notch
 * in the neckline at the centre back.
 *
 * The other end is the book's: 8 is the neck point and the run leaves it toward 7, which
 * is what *"mark up ¾″ to 8 and shape back neck to 0"* draws.
 */
export function backNeck(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '8',
      shape: [
        // Square to the centre back seam, which runs straight down from 0.
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        // Sagging into the back. Named by 10, which is down the back line inside the piece.
        { kind: 'depth', by: 0.28, toward: p['10'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, 8 → 16, hollowed a little and **arriving along the book's own guide
 * line**: *"Draw a line from 16 to a point about midway between 7 and 8; use this as a
 * guide for shaping the shoulder, as indicated."*
 *
 * That sentence is doing something specific and it is worth naming. A guide line drawn
 * *to* 16 from a point on the neck end is a statement about the seam's **direction where
 * it reaches the shoulder point** — the run is meant to lie along it there and rise away
 * from it toward 8. The plate bears that out: the drawn shoulder sits on the guide
 * within 0.02in at the middle of the seam and half an inch above it near 8.
 */
export function backShoulder(p: JacketPoints, t?: SeamTuning): SeamRun<JacketPointId> {
  // Midway between 7 and 8 is ⅜in below 8, 8 being drafted ¾in above 7. Taken from 8, the
  // guide follows the neck point when Ch. XIV's neck measure drafts 8 higher or lower, as
  // what is built off the neck point does; at nought it is the book's midway exactly.
  const guide = down(p['8'], 0.75 / 2);
  return buildRun(p, '8', [
    {
      kind: 'curve',
      to: '16',
      shape: [
        { kind: 'depth', by: figure('backShoulderHollow', t), toward: p['10'] },
        // Along the guide, travelling toward 16 — the direction the run arrives in.
        { kind: 'tangent', end: 'end', dir: { x: p['16'].x - guide.x, y: p['16'].y - guide.y } },
      ],
    },
  ]);
}

/**
 * The back scye, 16 → 13 → 17, and then the **step** out to 18.
 *
 * *"Shape the back scye from 16 to the 'step' at 18."* Two stretches and a jog:
 *
 * - **16 → 13 is straight**, and that is the drawing rather than a simplification: its 16
 *   and 13 are 8.34 and 7.80 across, its tangents at both ends read −100.5° and −100°, and
 *   its chord is −101.5°. Three numbers within a degree of each other is a straight line.
 * - **13 → 17** is a clothoid off it, running its curvature out at 17 — the drawn run goes
 *   plumb around 5½in down and leans a little forward again into the step, which is what a
 *   curve arriving flat does.
 *
 * **Which end is straight matters far more than it looks**, because the forepart's half of
 * the armhole hangs off it. The tangent at 16 is carried across the shoulder seam to 26
 * (see `scyeLeaving26`), so the back scye's departure *is* the forepart's. Drawn as a
 * clothoid flat at 16 instead, this left 16 at 14° steeper than the drawing and put the
 * front scye's departure 17° out — which flattened the whole upper front scye to a
 * near-straight run where the engraving holds a 9¼in radius all the way down.
 * - **17 → 18** is the step, and it is part of the *outline* rather than the armhole. The
 *   armhole stops at 17.
 */
export function backScye(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, '16', [
    { kind: 'line', to: '13' },
    {
      kind: 'curve',
      to: '17',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * **Where the forepart's side seam ends: the height that makes the two seams the same
 * length below the balance mark.**
 *
 * The tailor's rule, and the book has none: *"they should have the same length."* The book
 * places every other point on both side seams and never places F — it is named only as where
 * the seam arrives and where the hem line is drawn from.
 *
 * Why length and not position. Above the balance mark the back is deliberately the longer, by
 * the ⅜in *"eased-in to the forepart"*. Below it the two edges are stitched to each other, so
 * unless they are equal the **hem does not meet itself at the side seam** — and the hem
 * crosses that join, so a mismatch there is a step in a finished edge, not an abstraction.
 * Left on the bottom line, where the engraving draws it, the forepart's run is 0.143in the
 * longer and the hem steps by exactly that.
 *
 * The engraving does not do this. Its own two runs, traced off the plate, are **0.185in**
 * apart below the waist — the same construction with the same mismatch left standing. So this
 * is a rule from the trade rather than a reading of the page, and it is why F ends up 0.14in
 * above the bottom line rather than on it.
 *
 * Solved rather than derived: the forepart's run below 33 is the drawn line deformed onto
 * 33, 34 and **F itself**, so moving F changes the length it is being chosen to match. Three
 * secant steps from the bottom line settle it to a ten-thousandth.
 */
export function hemPointF(x: number, p: (id: JacketPointId) => Point): Point {
  const below = (run: { start: Point; segments: readonly Segment[] }, from: Point): number => {
    const q = flatten(run);
    let seen = false;
    let len = 0;
    // From the mark DOWN: the segment that ends on it is above it and does not count. Both
    // runs pass through the balance mark as a vertex, so there is nothing to split.
    for (let i = 1; i < q.length; i++) {
      if (!seen && q[i - 1]!.y <= from.y + 1e-9) seen = true;
      if (seen) len += Math.hypot(q[i]!.x - q[i - 1]!.x, q[i]!.y - q[i - 1]!.y);
    }
    return len;
  };
  // The eight points the two runs touch. The cast is what lets this use the seam recipes
  // themselves rather than a second copy of them that could drift from them.
  const table = (f: Point): JacketPoints =>
    ({
      '18': p('18'), BM: p('BM'), B: p('B'), '19': p('19'), C: p('C'),
      SS: p('SS'), '33': p('33'), '34': p('34'), F: f,
    }) as unknown as JacketPoints;

  const run = (build: (t: JacketPoints) => SeamRun<JacketPointId> | Path, f: Point) => {
    const built = build(table(f));
    return { start: 'start' in built ? built.start : p('18'), segments: built.segments };
  };
  const want = below(run(backSideSeam, { x, y: 0 }), p('BM'));
  const miss = (y: number): number => below(run(forepartSideSeam, { x, y }), p('BM')) - want;

  let y0 = p('4').y;
  let f0 = miss(y0);
  let y1 = y0 + f0; // a first step: the run is within a degree or two of plumb here
  for (let i = 0; i < 4 && Math.abs(f0) > 1e-9; i++) {
    const f1 = miss(y1);
    if (Math.abs(f1 - f0) < 1e-12) break;
    const next = y1 - (f1 * (y1 - y0)) / (f1 - f0);
    y0 = y1;
    f0 = f1;
    y1 = next;
  }
  return { x, y: y1 };
}

/** A run as a polyline, for measuring. */
function flatten(run: { start: Point; segments: readonly Segment[] }): Point[] {
  const out: Point[] = [{ ...run.start }];
  let from = run.start;
  for (const seg of run.segments) {
    if (seg.kind === 'line') {
      out.push({ ...seg.to });
    } else {
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const u = 1 - t;
        out.push({
          x: u ** 3 * from.x + 3 * u * u * t * seg.c1.x + 3 * u * t * t * seg.c2.x + t ** 3 * seg.to.x,
          y: u ** 3 * from.y + 3 * u * u * t * seg.c1.y + 3 * u * t * t * seg.c2.y + t ** 3 * seg.to.y,
        });
      }
    }
    from = seg.to;
  }
  return out;
}

/**
 * The back's side seam, 18 → BM → B → 19 → C.
 *
 * ---------------------------------------------------------------------------
 * STRAIGHT TO THE BALANCE MARK, AND THE BEND IS ALL BELOW IT
 * ---------------------------------------------------------------------------
 * The tailor, on the engraving: *"notice the curve from B to 12, and the balance mark along
 * the way."* Three things are in that sentence and the seam is drawn from all three.
 *
 * **It passes through 12.** Not near it — through it, because 12 is where the back's width at
 * the chest line is (*"12 from 1 is the x-back measure plus one seam"*), so a seam that misses
 * it misses the across-back. The engraving draws exactly that: the drawn line runs from the
 * step through 12's dot and on down to the balance mark without bending, within 0.01in of
 * straight over four inches.
 *
 * That makes the direction a **construction** rather than a figure — the step over the
 * twelfth, ¼in out at 18 against ¹⁄₁₂ working scale up from 12, which is **9.5° off plumb**
 * where the drawn line measures 8.2°. It replaces a figure measured off the plate, which is
 * the right way round. And it is one line for two seams because the book makes it one:
 * *"running flush with the back from the top at 18 to a little below the chest line."* Two
 * seams leaving a shared corner in different directions turn one piece against the other when
 * they are sewn, and turn the armhole with them.
 *
 * **From the step to the balance mark it is straight**, which is what the drawing does and
 * what a balance mark is for: the mark is placed by measuring 2½in down the seam's own line,
 * and the back's ⅜in of ease is worked in over that stretch. Nothing is suppressed under the
 * arm.
 *
 * **The curve is between the balance mark and B**, and the tailor's word for it — a curve
 * from B up to 12 — is the drawn shape: the drawn seam holds 8° off plumb from the step down
 * past the balance mark, steepens to about 15° two inches below it, and eases back to plumb
 * at B. So this stretch leaves the balance mark along the straight run and arrives plumb, and
 * carries an inflection because those two demands are on opposite sides of the chord.
 *
 * ---------------------------------------------------------------------------
 * B AND 19 ARE BOTH EXTREMA, SO BOTH TANGENTS ARE VERTICAL AND NOTHING WAS CHOSEN
 * ---------------------------------------------------------------------------
 * The seam comes in to B, its narrowest, and goes back out to 19 before running plumb down
 * to C — *"which is immediately below 19"*. A curve at its own extremum runs parallel to the
 * axis it is the extremum of, so both tangents are vertical and neither had to be read off
 * anything.
 *
 * That makes **B → 19 an S by construction**, which is one of the two places in this draft
 * an inflection is asked for outright rather than argued down. It has to be: vertical at
 * both ends while moving half an inch sideways is an S and nothing else, exactly as the
 * waistcoat's lumbar stretch is. `docs/reading-tailoring-drafts.md` §4b says to check
 * whether the construction *requires* one before allowing it; here it does, twice.
 */
export function backSideSeam(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, '18', [
    // Straight through 12 to the balance mark: BM is ON this line by construction, so the
    // stretch is a line and not a curve that happens to look like one.
    { kind: 'line', to: 'BM' },
    {
      kind: 'curve',
      to: 'B',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      // An S, and it has to be: leaving the balance mark along the straight run and arriving
      // plumb at B puts the two tangents on opposite sides of the chord between them.
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: '19',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'C' },
  ]);
}

/**
 * The centre back seam, 6 → 5 → 1 → 0 — **drawn as the book draws it, in straight lines**.
 *
 * *"join 1 to 5 and 5 to 6, thus making 0–1–5–6 the centre back seam."* Join, not shape:
 * three straight stretches with corners at 1 and 5, and the engraving draws it that way.
 *
 * **This is the one place this draft and the waistcoat disagree about the same anatomy**,
 * and it is left standing rather than quietly reconciled. The tailor, setting the
 * waistcoat's: *"the centre back seam on a fitted garment is always going to be following
 * the curve of the spine, a smooth S curve."* Here the corner at 5 is about 3° and the
 * seam does not spring out over the seat at all — 5 and 6 are both ½in in, so the lower
 * half is dead vertical. Whether that 3° should be rounded away is a question for the
 * tailor, not something to infer; it is in the report the draft table prints.
 *
 * It **arrives at 0 vertically**, which the back neck's tangent there depends on.
 */
export function centreBackSeam(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, '6', [
    { kind: 'line', to: '5' },
    { kind: 'line', to: '1' },
    { kind: 'line', to: '0' },
  ]);
}

/**
 * The bottom of the back, C → 6, along the bottom line.
 *
 * Level, and square to the centre back seam for nothing: 5 and 6 are both ½in in, so the
 * seam is vertical where the hem reaches it. A mirror join carries a direction onto its
 * own reflection only where the crossing edge meets it square, and here the construction
 * hands that over — which is exactly the check the waistcoat's hem had to be pinned to
 * pass (`docs/mistakes.md` §5).
 */
export function backHem(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, 'C', [{ kind: 'line', to: '6' }]);
}

// -- the forepart --------------------------------------------------------------

/**
 * The forepart shoulder, 24 → 26, **rounded by as much as the back is hollowed**.
 *
 * The tailor: *"the front shoulder should have a similar curve to the back curve. this
 * also applies to most drafts in mtoc."* The two edges are sewn to each other, so a back
 * hollowed off its chord and a front ruled dead straight do not lie together — the front
 * has to bow out by what the back bows in, and then the pair nests.
 *
 * The engraving draws it, which is why this was a misreading rather than a simplification:
 * sampled across the drawn 24→26 line at 23 stations, the ink stands **0.15in** off its own
 * chord at the middle, away from the scye, against **0.18in** the same method reads on the
 * drawn back shoulder. Both are a shade larger than `BACK_SHOULDER_HOLLOW`'s 0.10, which
 * came off a finer trace, and what matters here is that the two agree with each other.
 * So the round takes the back's figure rather than one of its own: one drawn shape, read
 * once, spent on both sides of the seam.
 *
 * Its length is drafted ¼in short of the back's on purpose — *"25 from 24 is the same as
 * from 8 to 16, less ¼″"* — and p. 97 says what happens to the quarter inch: *"A slight
 * stretching of the forepart shoulder about 2″ from the neck-point is all that is
 * necessary, with the iron moving towards the scye."* The draft table prints both lengths.
 */
export function forepartShoulder(p: JacketPoints, t?: SeamTuning): SeamRun<JacketPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: '26',
      // Away from 20, the bottom of the scye: the round stands on the neck side of the
      // chord, which is the side the back's hollow leaves room on.
      shape: evenBow(p['24'], p['26'], figure('backShoulderHollow', t), awayFrom(p['24'], p['26'], p['20'])),
    },
  ]);
}


/**
 * The direction the front scye **leaves 26** and the direction it **arrives at SE**, each
 * carried across its own seam from the back's half of the armhole.
 *
 * This is `waistline.ts`'s one idea and it has no give in it: a direction is taken across a
 * join **through the sewn transform**, never by hand-rolled angle arithmetic, because the
 * hand-rolled version silently assumes the transform is a pure rotation and that is
 * `docs/mistakes.md` §19 by the back door.
 *
 * The armhole is one closed curve running 26 → SE on the forepart, across the side seam to
 * 17, up the back to 16, and across the shoulder seam back to 26. Left to the curve fitter
 * the two crossings came out **21.3° and 42.6°** — an armhole with two corners in it, which
 * no sleeve goes into. Pinned this way they come out at nothing, and the price is paid
 * where it should be: the front scye's shape is decided by the back's, which is the right
 * way round because the back's is the simpler run and the one the book gives more of.
 *
 * The join sides are built from the **shoulder and side-seam edges only** — neither depends
 * on the scye — so there is no circularity, and they carry the same body landmarks
 * `loungeJacketJoins.ts` uses so that `sewnFlat` decides rotation-against-reflection from
 * the pieces rather than from a flag.
 */
function acrossJoin(onto: Path, moving: Path, p: JacketPoints, dir: Point): Point {
  const ontoSide: JoinSide = { ...joinSide(onto), body: p['1'] };
  const movingSide: JoinSide = { ...joinSide(moving), body: p['22'] };
  const unsewn = invert(sewnFlat(ontoSide, movingSide));
  if (unsewn === null) {
    throw new Error('acrossJoin: the sewn transform is singular, which is impossible for an isometry');
  }
  return applyToVector(unsewn, dir);
}

/** The direction the front scye leaves 26, continuing the back's arrival at 16. */
function scyeLeaving26(p: JacketPoints): Point {
  const back = backScye(p);
  const leaving16 = startTangent(p['16'], back.segments);
  const shoulderOnto = reverseRun({ start: { ...p['8'] }, segments: backShoulder(p).segments });
  const shoulderMoving = reverseRun({ start: { ...p['24'] }, segments: forepartShoulder(p).segments });
  return acrossJoin(shoulderOnto, shoulderMoving, p, { x: -leaving16.x, y: -leaving16.y });
}

/**
 * The direction the front scye **arrives at SE**, travelling up and back out of the sweep
 * from 20. Measured, not carried across the seam — see `SCYE_OFF_PLUMB_AT_SE`.
 */
function scyeArrivingAtSE(t?: SeamTuning): Point {
  const rad = (figure('scyeOffPlumbAtSE', t) * Math.PI) / 180;
  return { x: -Math.sin(rad), y: Math.cos(rad) };
}

/**
 * The front scye, 26 → 29 → 27 → SB → 20 → SE.
 *
 * *"Shape the scye from 26 through 29 to 27 and on to ⅜″ below the 'step' on the back at
 * 18."* One fair curve — `fairThrough`: a clothoid span per gap and the curvature
 * continuous across every knot — with its two end directions the only ones pinned: it
 * leaves 26 the way the back scye leaves 16, carried across the shoulder seam, and arrives
 * at SE `SCYE_OFF_PLUMB_AT_SE` off plumb. Every named point between is a knot the run passes
 * through, and none of them is a place where its direction is pinned:
 *
 * - **29** is the book's own bow, ½in off the middle of the 26–27 chord;
 * - **27** is the *front of scye*, and the extremum rule would have the run vertical there.
 *   The engraving says otherwise: its frontmost point is at (12.64, −6.8), a good inch above
 *   27 at (12.52, −7.97), and by 27 the run has already come back 0.20in. Faired, the run's
 *   frontmost point lands 0.9in above 27, where the ink's is. Pinned vertical it put a
 *   0.47in radius right at 27, and given a measured bearing instead it still stepped 0.47/in
 *   in curvature there and at SB and 20 — the comb's saw that the tailor sees as humps;
 * - **SB**, a knot in the bottom-front quarter, because 27 → 20 turns 90° in 2¼in and one
 *   clothoid span cannot carry that — see that point's record;
 * - **20**, the bottom of the scye. The engraving runs dead straight along the chest line
 *   for about 1¼in either side of it, and the faired run's lowest point is on that flat,
 *   within a thirtieth of an inch of the line.
 *
 * Circles fitted to the drawn ink give 4½in of radius at 27 easing to 1.84in in the middle
 * of the bottom-front corner; the faired run's tightest radius is 1.71in, there.
 */
export function frontScye(p: JacketPoints, t?: SeamTuning): SeamRun<JacketPointId> {
  return buildRun(p, '26', [
    {
      kind: 'placed',
      to: 'SE',
      segments: fairThrough([p['26'], p['29'], p['27'], p['SB'], p['20'], p['SE']], {
        start: scyeLeaving26(p),
        end: scyeArrivingAtSE(t),
      }),
    },
  ]);
}

/**
 * The forepart's side seam, SS → BM → 33 → 34 → F.
 *
 * ---------------------------------------------------------------------------
 * "RUNNING FLUSH WITH THE BACK FROM THE TOP AT 18 TO A LITTLE BELOW THE CHEST LINE"
 * ---------------------------------------------------------------------------
 * The whole of that sentence is this run's first stretch, and the second half of it is the
 * part that was missing. **Flush is the same line, not the same direction.** Down to the
 * balance mark the two side seams are one straight run — 18 through 12, see `backSideSeam` —
 * and this one only
 * starts ⅜in lower, at SS, which is exactly the ease the book then asks for.
 *
 * Taking "flush" as a shared *tangent* and letting the run go where it liked below that is
 * what it did before, and it drifted **0.34in off the back's seam at the chest line and
 * 0.7in by the balance mark** — two side seams that the drawing draws as one line, and a
 * balance mark that could not be on both of them.
 *
 * Get it wrong and nothing in the flat draft looks wrong. The waistcoat's two side seams
 * once left their shared corner 15° apart, and the armhole came out smooth on the paper and
 * 15° broken on the garment; `waistcoatSeams.ts#backSideSeam` is where that was found and
 * `loungeJacketJoins.ts` is what measures it here.
 *
 * ---------------------------------------------------------------------------
 * BELOW THE BALANCE MARK
 * ---------------------------------------------------------------------------
 * Where the back's seam swings in to B, this one carries on to 33 — a fifth of an inch
 * *outside* the line it has been on, because 33 is stated arithmetic (*"33 from B is the same
 * as from 32 to E"*) and the drawing is not being asked for it. It arrives in the direction the
 * drawn seam leaves 33 **plumb**, on the extremum rule, so the seam turns 13.9° at the waist
 * where the traced run takes over. That turn is the tailor's ruling, made on the two drawings
 * side by side: *"i think it's closer to B."* The engraving turns there too, by about 11°.
 *
 * The alternative was to arrive in the traced run's own direction — no turn at all, but the
 * seam then stands 0.113in outside 33 an inch above the waist, because a curve arriving at 33
 * already leaning back cannot be inside it just above. Monotone with a corner beat fair with a
 * bulge.
 *
 * Then **back past D to 34** at the seat — the two side seams cross, which is the surprise of
 * this draft and is in 34's own record.
 */
export function forepartSideSeam(p: JacketPoints): Path {
  const at = (id: JacketPointId): Point => p[id];
  const upper = buildRun(p, 'SS', [
    // The back's own line, and SS is on it: one seam drawn twice, down to the balance mark.
    { kind: 'line', to: 'BM' },
    // ...and straight on to 33, which is how the engraving draws it: below the fork its
    // forepart line is dead straight to the waist. The seam therefore turns twice, and both
    // turns land on marked points rather than in the middle of an edge — 11.7deg at the
    // balance mark, where the two seams part company, and 16.0deg at 33, where the traced run
    // takes over. The tailor's ruling put the second one there: *"i think it's closer to B."*
    //
    // Curving this stretch instead costs more than it saves, either way.
    // Leaving the balance mark smoothly (no turn there at all) needs the run to set off
    // BACKWARDS and come forward, which is a wobble on a 36in chest and cannot be built at all
    // on a 44in one — the shaper refuses it by name, because 33 has moved 1.5in forward and
    // the stretch is under 4in long. Leaving it flat and arriving plumb builds everywhere but
    // still turns 12.9deg at the mark, so it buys 2deg at 33 for nothing.
    { kind: 'line', to: '33' },
  ]);
  // ...and from 33 down it is the engraving's own line, traced and deformed onto F, 34
  // and 33. See `loungeJacketFromPlate.ts`.
  return { start: { ...p['SS'] }, segments: [...upper.segments, ...sideSeamFromPlate(at)] };
}

/**
 * The forepart's bottom edge, F → **RD**, and it is the book's own straight line: *"35 from
 * 31 is 1″; draw a line from 35 to F."*
 *
 * It stops at RD because that is where the drawn front edge leaves this line and starts its
 * round — see `loungeJacketFromPlate.ts`. 35 is off the finished pattern altogether; the
 * round cuts that corner away.
 *
 * **The hem is straight here and the drawing agrees**, once its own drift is allowed for:
 * traced from M leftward, the engraved hem runs 0.065in below the F–35 line and stays
 * there, parallel. An offset, not a curve. The tailor: *"that whole part around M should be
 * on a straight line connecting F and 35."*
 *
 * This ran to M for one commit, with the traced curve carrying the hem back from M — and
 * before that it ran to RD while the traced curve still started at M, so the ring walked
 * F → RD and then **jumped back** to M and set off right again: a flat doubled sliver five
 * inches long lying on the hem. The tailor saw it at once — *"there is a weird loop at
 * RD."* Two things about that are worth keeping. The **outline tests did not catch it**,
 * because a ring that doubles back along itself still closes, still encloses the right area
 * (the sliver has none) and still passes every containment check; and the **curvature comb
 * did not either**, because both strands are straight. What caught it was looking at the
 * piece.
 */
export function forepartHem(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, 'F', [{ kind: 'line', to: 'RD' }]);
}

/**
 * The gorge, 24 → LN, hollowed `hollow` off its own chord toward 40.
 *
 * *"Connect H and 24 and place the angle of square at H as a guide line for shaping the
 * gorge."* The square's second arm — square to H–24, at H — is the direction the gorge is
 * shaped to, so the run arrives at the notch along it. That is the book's, and it takes
 * one of the two freedoms.
 *
 * **The other freedom is the hollow, and it is the tailor's.** Each draft states its own
 * figure and gets a slider, as the reefer and the dinner jacket do. Spending it instead on
 * leaving 24 flat is a reading of a silence rather than an instruction, and buries the
 * shape — 0.376in of hollow on the lounge and 0.426in on the hacking jacket — where nobody
 * can see or move it. Both are committed at what that flat start drew.
 *
 * The recipe is shared with the hacking jacket, whose gorge is this one; **the number is
 * not**, because the two drafts put their notches in different places and the same
 * construction hollows differently between them. Each passes its own.
 *
 * Where the gorge *stops* is style too, and the tailor has said so. See `LN`.
 */
export function gorge(p: JacketPoints, hollow: number): SeamRun<JacketPointId> {
  // The square at H: one arm on H->24, the other across it, pointing forward.
  const guide = squareAcross({ x: p['24'].x - p['H'].x, y: p['24'].y - p['H'].y }, { x: p['LN'].x - p['H'].x, y: p['LN'].y - p['H'].y });
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: 'LN',
      shape: [
        { kind: 'depth', by: hollow, toward: p['40'] },
        { kind: 'tangent', end: 'end', dir: guide },
      ],
      // The hollow and the guide together can want a sign change near the notch, exactly
      // as the reefer's deeper one does — see `reeferJacketSeams.ts#GORGE_HOLLOW`.
      opts: { allowInflection: true },
    },
  ]);
}

/** The lapel's top edge, LN → LP. Straight, and style — see `LAPEL_TOP_DROP_PER_INCH`. */
export function lapelTop(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, 'LN', [{ kind: 'line', to: 'LP' }]);
}

/**
 * The **lapel's outer edge**, LP → 41: bowed `FRONT_EDGE_BOW` toward the front.
 *
 * Nothing below 41 is in this run. The front edge from 41 round to M is **the engraving's
 * own line**, traced and deformed onto the draft — see `loungeJacketFromPlate.ts`. What is
 * left here is the lapel's edge above the top button, which is style and is drawn to the
 * plate like the rest of the lapel.
 */
export function frontEdge(p: JacketPoints): SeamRun<JacketPointId> {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', '41'));
}

/**
 * The lapel's outer edge, drawn through its own belly — **the shape every English lapel
 * here is drawn by**, so the four cannot drift apart.
 *
 * Two stretches and four constraints, all of them the rule in `lapel.ts`:
 *
 *  - straight off the lapel point (`LAPEL_EDGE_CURVATURE`), which is *"the top ~1/3 of
 *    the shape should be almost straight"*;
 *  - arriving at the belly **along the chord**, which is what makes that point the
 *    fullest one rather than a point the curve merely passes through;
 *  - leaving it the same way, so the belly is not a corner;
 *  - the curvature running out again at the break.
 *
 * Where the belly sits and how far it stands off the chord are the two figures — one
 * shared (`lapelBellyAt`), one each draft's own — and the point table has already put
 * them together into `belly`.
 */
export function lapelEdgeStretches<Id extends string>(
  p: DraftPoints<Id>,
  point: Id,
  belly: Id,
  breakFoot: Id,
): Stretch<Id>[] {
  const along = lapelChordDir(p[point], p[breakFoot]);
  return [
    {
      kind: 'curve',
      to: belly,
      shape: [LAPEL_EDGE_CURVATURE, { kind: 'tangent', end: 'end', dir: along }],
    },
    {
      kind: 'curve',
      to: breakFoot,
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }],
    },
  ];
}
