/**
 * The D.B. reefer's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * A PAGE WITH NO WORDS, AND A PLATE THAT MEASURES TRUE
 * ---------------------------------------------------------------------------
 * The other sources say *something* about shape — "shaper", "blend", "give it a good
 * run", "as shown in the illustration". This one says nothing whatever: it is a drawing
 * with figures written on it, and *"Diagram indicates system of construction"* is the
 * whole of its prose.
 *
 * That would normally make every figure below a guess. It does not, because the drawing
 * is a **Reduced Model drawn to scale and holding it**: the frame fitted from seven of the
 * page's own construction lines is right to within 0.02in. So each depth here is a *measurement*
 * off `plate.jpg` through `plate-frame.json`, taken at two or three heights along the run,
 * and is filed `read` — with the plate underneath in the viewer, the tailor is arguing
 * with the drawing rather than with this repo.
 *
 * The one shape figure the **page itself** states is the front scye's `½″` off its chord,
 * and it is a constant here rather than a slider: a book's own printed figure never gets
 * one.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE CONSTRUCTION SETTLES, SO NEEDS NO FIGURE
 * ---------------------------------------------------------------------------
 * - **the back neck leaves `O` horizontally** — the centre back is a mirror join and the
 *   seam is plumb there, so square to it is horizontal (`docs/reading-tailoring-drafts.md`
 *   §4);
 * - **the back scye runs out flat at `SN`**, because the two inches below `SN` are a
 *   straight down the back side line and a curve running into a straight must not corner;
 * - **the scye bottom runs out flat at `SB`**, because the quarter inch that leaves `SB`
 *   is the forepart's level underarm run and a curve running into a straight must not
 *   corner;
 * - **it is level at `SZ` and plumb at `FP`** — the armhole's lowest point and its
 *   frontmost — so the whole of the scye bottom is settled by the extremum rule and
 *   carries no figure at all;
 * - **the lapel edge leaves the point straight and arrives at the break flat** — the house
 *   rule in `lapel.ts`, shared by every coat in the repo;
 * - **neither side seam turns a corner at the skirt line** — a side seam is one run from
 *   the underarm to the hem, and `KB` and `FK` are points it passes through. Each seam's
 *   last stretch takes the tangent the one above it arrives with, which is also why the
 *   forepart's is built DOWNWARD from `SB` and handed back reversed: `smooth` only reaches
 *   back to the stretch already built, and on this seam every join takes its tangent from
 *   above.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE IS ONE RUN AND IT MEETS THE SIDE SEAM SQUARE
 * ---------------------------------------------------------------------------
 * Back: `SP → SN → UA → BU`. Forepart: `SB → FP → FS`. The last stretch of the back's and
 * the first of the forepart's are the two **level underarm runs the plate draws** — the
 * back's half inch out from the `2″` dot and the forepart's quarter, with the page's lone
 * `¼ ↓` between them (`reefer.ts#UNDERARM_STEP`). Both are outline, not notches, and both
 * SIDE SEAMS start where they end, at 8.5: the back's armhole arrives at `BU` level and
 * the forepart's leaves `SB` level, so the hole runs on across the stitching with no break
 * in it. That ¾in of underarm is also what the page's own *"Scye Circumference 18½″"* was
 * short of — `reeferScyeLength` prints both.
 */

import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { copy } from '../../geom/vec';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeStretches } from '../mtoc/loungeJacketSeams';
import { buildRun, type SeamRun } from '../seams';
import type { ReeferPointId, ReeferPoints } from './reefer';

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(REEFER_FIGURES, key, t);

/** The page's own `½″`, written along the chord inside the armhole. Not a slider. */
const FRONT_SCYE_BOW = 0.5;

export const REEFER_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck sag',
    value: 0.33,
    min: 0.2,
    max: 0.38,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate: the drawn neck runs 0.32in below its chord at 2.3in out, 0.33 at 1.4in. Deeper than the quarter inch the two Tailor & Cutter books draw, on a neck that is an eighth narrower',
  },
  {
    key: 'backScyeHollow',
    label: 'Back scye hollow, SP to SN',
    value: 0.17,
    min: 0.08,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 0.17in off the chord. Below SN the back\'s armhole is the back side line itself, ruled, which is what makes this the only shaped part of it',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: 0.72,
    min: 0.45,
    max: 0.95,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at three heights — 0.82, 1.20 and 1.17in horizontally off the chord, which is 0.71 to 0.73 square to it. A deep gorge, and the run that makes the front neck wrap',
  },
  {
    key: 'backBladeHollow',
    label: 'Back side seam hollow, underarm to waist',
    value: 0.15,
    min: 0.0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate against the chord from BU down to the waist: the drawn seam lies ON that chord as far as 11.8 below the top line and then falls inside it — 0.09 at 12.8, 0.15 at 13.8 and 0.15 at 14.9 — before closing on the waist. Ruled instead, as it was, the seam misses the drawing by the same 0.15 the other way and arrives at the waist 9deg off plumb where the drawing arrives at 3deg',
  },
  {
    key: 'backSideHollow',
    label: 'Back side seam hollow, waist to skirt',
    value: 0.07,
    min: 0.0,
    max: 0.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Traced by its own slope past the crossing, the back\'s run from the waist to the skirt line is very nearly straight: 7.05 at 19.9 and 7.07 at 20.7 against a chord at 7.12 and 7.14, hollow by 0.07 at its fullest, and out again by 0.05 below. An S inside a tenth of an inch on a hand-drawn line, taken as the hollow',
  },
  {
    key: 'forepartSideBow',
    label: 'Forepart side seam bow, waist to skirt',
    value: 0.08,
    min: 0.0,
    max: 0.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'And the forepart\'s, which swings the other way across the crossing, stands 0.09 in front of its own chord at 17.2 and 0.08 at 18.8 before falling back inside it below — the same S, the same tenth of an inch',
  },
  {
    key: 'forepartHemDrop',
    label: 'Forepart hem sag',
    value: 0.32,
    min: 0.1,
    max: 0.5,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The forepart\'s hem is drawn below its own chord — 29.41 down at 16.8 across, where the chord is at 29.09. It is the front corner falling an inch below the full-length line that makes the run, and that is on the tailor\'s list',
  },
];

// -- the back -------------------------------------------------------------------

/**
 * The back neck, `O → NP`.
 *
 * Leaves `O` horizontally, and that is not a choice: the centre back is a mirror join and
 * the seam is plumb through `O`, so any other tangent puts a notch in the neckline at the
 * centre back.
 */
export function backNeck(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'O', [
    {
      kind: 'curve',
      to: 'NP',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: figure('backNeckSag', t), toward: p['BC'] },
      ],
    },
  ]);
}

/** The back shoulder, `NP → SP`. Straight, and its length is what places `FS`. */
export function backShoulder(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'NP', [{ kind: 'line', to: 'SP' }]);
}

/**
 * The back's armhole, `SP → SN → UA → BU` — hollowed to `SN`, then two inches of the back
 * side line ruled, then the **level half inch of underarm** out to `BU`.
 *
 * Flat at `SN` so the straight takes over with no corner. The plate draws exactly this:
 * the outline reaches 8.00 by four inches down and holds it, then runs level from 8.03 to
 * 8.52 at 6.96 — with the drawn corner at `UA` rounded by hand, which is why the ink
 * stands 0.19 forward of the line in its last tenth of an inch.
 */
export function backScye(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'SP', [
    {
      kind: 'curve',
      to: 'SN',
      shape: [
        { kind: 'depth', by: figure('backScyeHollow', t), toward: p['BC'] },
        { kind: 'flat', end: 'end' },
      ],
    },
    { kind: 'line', to: 'UA' },
    { kind: 'line', to: 'BU' },
  ]);
}

/**
 * The back's side seam, `BU → WK → KB → HK` — **one run, no corner at the skirt line**.
 *
 * Straight out of the underarm and hollowed into the waist by the amount the plate draws:
 * followed row by row the drawn run is 7.90 at 10.78 below the top line, 7.72 at 11.81 and
 * 7.49 at 12.84, where its own `BU`–`WK` chord is at 7.90, 7.74 and 7.58, so it lies on the
 * chord for the top three inches and then falls inside it. Below the waist it **swings out
 * over the seat**, crossing the forepart's at 21.4 and finishing in FRONT of it at the
 * skirt line and at the hem. That crossing is what a jacket's two side seams do, and it is
 * what opens the skirt; `reefer.ts#BACK_HEM` says how the two branches were told apart.
 *
 * `KB` is a point the run passes through, not a corner: the last stretch takes the tangent
 * the one above it arrives with. The waist is the one turn the seam makes — 3.6°, where the
 * drawing turns 2.9°; ruled above the waist it turns 8.3°.
 */
export function backSideSeam(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'BU', [
    {
      // Ruled out of the underarm and hollowed into the waist, by the amount the plate
      // draws: the drawn seam sits on its own BU–WK chord for the top three inches and
      // then falls inside it, 0.09 at 12.8 below the top line, 0.15 at 13.8 and 14.9,
      // closing on the waist again.
      kind: 'curve',
      to: 'WK',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('backBladeHollow', t), toward: p['BC'] },
      ],
    },
    {
      kind: 'curve',
      to: 'KB',
      shape: [
        { kind: 'depth', by: figure('backSideHollow', t), toward: p['BC'] },
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      // On to the hem with NO corner at the skirt line: the run takes the tangent the
      // stretch above arrives with and carries it, running out straight into the hem.
      kind: 'curve',
      to: 'HK',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The back's hem, `HK → HB`. Ruled.
 *
 * The plate draws it level from the centre back out to about 6.5 and then falling the last
 * 0.13in to the corner at 7.38, so a straight run misses the drawing by an eighth at its
 * worst. Ruled all the same: the page gives no figure and the drawn break has no mark.
 */
export function backHem(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'HK', [{ kind: 'line', to: 'HB' }]);
}

/**
 * The centre back, `HB → WB → BC → O`. **Kept under the name it has always had here, and it
 * is not a seam** — tailor's reading, and MTOC's lounge is the same: the back is cut whole
 * and the half inch marked in at the waist is shaping that presses open. So it carries no
 * turning (`reeferPieces.ts#CENTRE_BACK_NET`), and the mirror join registered on it in
 * `reeferJoins.ts` is there as the **check on the back neck** rather than as stitching.
 *
 * **Ruled, and that is a reading rather than a shape.** The page marks half an inch at the
 * waist and half an inch at the hem and draws nothing between the breast line and the waist
 * that measures away from a straight. Every other coat here hollows it.
 */
export function centreBackSeam(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'HB', [
    { kind: 'line', to: 'WB' },
    { kind: 'line', to: 'BC' },
    { kind: 'line', to: 'O' },
  ]);
}

// -- the forepart ----------------------------------------------------------------

/**
 * The gorge, `NF → GE`.
 *
 * The deepest run on the draft — 0.72in off a five-inch chord — and the one the front
 * neck's wrap comes from. Flat at `GE`, where the notch's short step takes over.
 */
export function gorge(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'NF', [
    {
      kind: 'curve',
      to: 'GE',
      shape: [
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['O'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The notch and the lapel's top edge, `GE → GN → LP`.
 *
 * Two ruled runs: the short step out and down that makes the notch, and the long straight
 * up to the point. **The notch is the corner the plate draws** — bold and far back — and
 * not `lapel.ts#NOTCH_FROM_LAPEL_EDGE`, which is the single-breasted rule.
 */
export function lapelTop(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'GE', [{ kind: 'line', to: 'GN' }, { kind: 'line', to: 'LP' }]);
}

/** The lapel's edge, `LP → LB → BF` — the house rule, on this draft's own round. */
export function lapelEdge(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', 'BF'));
}

/**
 * The front edge below the break, `BF → EH`. Ruled down the `⅔ Breast + ¾` line — the
 * plate draws 24.77 to 24.83 over ten inches, which is that line to within its own ink.
 */
export function frontEdge(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'BF', [{ kind: 'line', to: 'EH' }]);
}

/** The forepart's hem, `EH → FH`, sagging below its own chord. */
export function forepartHem(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'EH', [
    {
      kind: 'curve',
      to: 'FH',
      shape: [
        { kind: 'depth', by: figure('forepartHemDrop', t), toward: { x: p['FH'].x, y: p['FH'].y - 10 } },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The forepart's side seam, `SB → FB → FW → FK → FH` — **one run, no corner at the skirt
 * line** — handed back walked the other way, from the hem.
 *
 * Ruled from the underarm at `SB` down to `FB`, **3.2in below the breast line** — 5.5° off
 * plumb over five inches, not the 16° a corner at the breast line would spend in 1¾in
 * (`reefer.ts#FOREPART_SIDE_MEETS`) — then plumb down the back side line to the waist,
 * which is what the plate holds dead at 8.00 from 12.3 to 16.5. Below the waist it **swings
 * back behind the back's**, crossing it at 21.4 and finishing an inch behind it at the
 * skirt line and at the hem.
 *
 * `FK` is a point the run passes through, not a corner. The waist still is one — 8.4°,
 * where the drawing turns about 4.6 — because above it the seam is the ruled back side line
 * and there is nowhere for the turn to go. On the module's `open` list.
 */
export function forepartSideSeam(p: ReeferPoints, t?: SeamTuning): Path {
  // Built DOWNWARD, from the underarm to the hem, and handed back reversed. `smooth` only
  // reaches backwards to the stretch already built (`seams.ts`), and every join on this
  // seam has to take its tangent from the stretch ABOVE it: the skirt is what the waist
  // leaves, not the other way about. Walked up from the hem the two would corner.
  const down = buildRun(p, 'SB', [
    { kind: 'line', to: 'FB' },
    { kind: 'line', to: 'FW' },
    {
      // Plumb out of the waist, because the run above it is the back side line ruled — so
      // there is no corner at `FW` either — and bowed by the measured amount.
      kind: 'curve',
      to: 'FK',
      shape: [
        { kind: 'depth', by: figure('forepartSideBow', t), toward: p['EH'] },
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      // And on to the hem with no corner at the skirt line.
      kind: 'curve',
      to: 'FH',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
  return reverseRun({ start: copy(p['SB']), segments: [...down.segments] });
}

/**
 * The forepart's armhole, `SB → FA → FP → FS`.
 *
 * **Level at `SB`** — the plate's own quarter inch of underarm, and what makes the hole run
 * on unbroken from the back's, which arrives at `BU` level — smooth through the front
 * pitch, and `½″` off its chord from `FP` up to the shoulder, the one shape figure this
 * page prints, written along the chord it is measured from.
 */
export function frontScye(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  return buildRun(p, 'SB', [
    // The quarter inch of level underarm the plate draws, ruled: 8.49 to 8.75 at 7.11 down.
    // It is the forepart's half of the ¾in of underarm, and the back's half arrives at BU
    // level to meet it, which is what carries the armhole across the stitching unbroken.
    { kind: 'line', to: 'FA' },
    {
      // Straight out of the corner at FA — the drawn scye leaves it diving at about 60° and
      // that turn is the drawing's, not a shape figure — and level into SZ, the armhole's
      // lowest point, by the extremum rule.
      kind: 'curve',
      to: 'SZ',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
      ],
    },
    {
      // And this one's are too: level out of SZ, and PLUMB into FP, which is the
      // armhole's frontmost point — the extremum rule again. The plate's own frontmost ink
      // is at 13.06, nine tenths of an inch above FP and six hundredths in front of it.
      kind: 'curve',
      to: 'FP',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
      ],
    },
    {
      kind: 'curve',
      to: 'FS',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'depth', by: FRONT_SCYE_BOW, toward: p['FE'] }],
    },
  ]);
}

/** The forepart's shoulder, `FS → NF`. Straight — `Back Shoulder − ¼` is a length, not a shape. */
export function forepartShoulder(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'FS', [{ kind: 'line', to: 'NF' }]);
}

export function reeferEdges(p: ReeferPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: SeamRun<ReeferPointId>, start: Point): Path => ({
    start: { ...start },
    segments: [...run.segments],
  });
  return {
    'back neck': asPath(backNeck(p, t), p['O']),
    'back shoulder': asPath(backShoulder(p), p['NP']),
    'back scye': asPath(backScye(p, t), p['SP']),
    'back side seam': asPath(backSideSeam(p, t), p['BU']),
    'back hem': asPath(backHem(p), p['HK']),
    'centre back seam': asPath(centreBackSeam(p), p['HB']),
    gorge: asPath(gorge(p, t), p['NF']),
    'lapel top': asPath(lapelTop(p), p['GE']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'front edge': asPath(frontEdge(p), p['BF']),
    'forepart hem': asPath(forepartHem(p, t), p['EH']),
    'forepart side seam': forepartSideSeam(p, t),
    'front scye': asPath(frontScye(p, t), p['SB']),
    'forepart shoulder': asPath(forepartShoulder(p), p['FS']),
  };
}
