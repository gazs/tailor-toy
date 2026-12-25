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
 */

import { applyToVector } from '../../geom/mat';
import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { add, copy, dir, dot, normalize, scale, sub } from '../../geom/vec';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { joinSide, sewnFlat } from '../joins';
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

// Keep SN plumb. Round the last 0.18in at UA, then carry the forepart's
// level underarm across the sewn side seam to set the approach to BU.
export function backScye(p: ReeferPoints, t?: SeamTuning): Path {
  const { SP, SN, UA, BU } = p;
  const drop = SP.y - SN.y;
  const hollow = figure('backScyeHollow', t);
  const round = 0.18;
  const turn = { x: UA.x, y: UA.y + round };
  const sides = sewnFlat(
    { ...joinSide({ start: BU, segments: backSideSeam(p, t).segments }), body: p.BC },
    { ...joinSide(reverseRun(forepartSideSeam(p, t))), body: p.CF },
  );
  const across = applyToVector(sides, { x: 1, y: 0 });
  const level = sub(BU, scale(across, BU.x - UA.x - round));
  const handle = round * 0.552285;
  return { start: SP, segments: [
    { kind: 'cubic', c1: add(SP, scale(backEntry(p), drop * 0.45)),
      c2: { x: SN.x, y: SN.y + drop * 0.30 + (hollow - 0.17) * 3 }, to: SN },
    { kind: 'line', to: turn },
    { kind: 'cubic', c1: { x: turn.x, y: turn.y - handle },
      c2: sub(level, scale(across, handle)), to: level },
    { kind: 'line', to: BU },
  ] };
}

function backEntry({ SP, SN }: ReeferPoints): Point {
  return { x: 1.45 * (SN.x - SP.x) / (SP.y - SN.y), y: -1 };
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
export function backSideSeam(p: Pick<ReeferPoints, 'BU' | 'WK' | 'KB' | 'HK' | 'BC'>, t?: SeamTuning): SeamRun<ReeferPointId> {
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
 * Ease onto the plumb at FB, 3.2in below the breast line. Keep the
 * straight from the balance mark down to the waist.
 *
 * Leave FW plumb. Use both sides of FK to set the tangent there, with
 * matching curvature through FK and zero curvature at FH.
 */
export function forepartSideSeam(p: ReeferPoints, t?: SeamTuning): Path {
  const { SB, FB, FW, FK, FH } = p;
  const h = FW.y - FK.y;
  const l = FK.y - FH.y;
  const a = FW.x - FK.x;
  const b = FK.x - FH.x;
  // A longer vertical handle holds the waist farther forward of the chord.
  const lead = h * Math.max(0.04, 3 * figure('forepartSideBow', t) / a);

  // Solve for dx/dy at FK by equating the two cubics' second derivatives
  // with respect to height. Bound the handles inside their respective spans
  // when the hem is nearly plumb or falls on the other side of FK.
  const slope = l > 0 && b > 0
    ? Math.min(3 * a / h, 3 * b / l, (2 * a * l + b * h * h / l) / (2 * (h - lead) * l + h * h))
    : 0;
  return reverseRun({ start: copy(SB), segments: [
    { kind: 'cubic', c1: add(SB, scale(dir(SB, FB), 0.44)),
      c2: { x: FB.x, y: FB.y + (SB.y - FB.y) * 0.16 }, to: copy(FB) },
    { kind: 'line', to: copy(FW) },
    { kind: 'cubic', c1: { x: FW.x, y: FW.y - lead },
      c2: { x: FK.x + slope * h / 3, y: FK.y + h / 3 }, to: copy(FK) },
    { kind: 'cubic', c1: { x: FK.x - slope * l / 3, y: FK.y - l / 3 },
      c2: { x: FH.x + (3 * b - slope * l) / 6, y: FH.y + l / 3 }, to: copy(FH) },
  ] });
}

// The traced scye levels at SZ and passes FP still moving forward.
// Carry the back's entry across the sewn shoulder for the tangent at FS.
export function frontScye(p: ReeferPoints): Path {
  const { SB, FA, SZ, FP, FS, NF, SP, NP } = p;
  const opened = sewnFlat(
    { at: FS, along: dir(FS, NF), body: p.CF },
    { at: SP, along: dir(SP, NP), body: p.BC },
  );
  const shoulder = applyToVector(opened, backEntry(p));
  const pitch = { x: 0.3, y: 1 };
  const rise = FS.y - FP.y;
  const bottom = FP.x - SZ.x;
  const chord = normalize(dir(FP, FS));
  const normal = { x: chord.y, y: -chord.x };
  // Fit the printed half-inch bow near the pitch. Cubic depth normal
  // to the chord is 3t(1-t)((1-t)d1 + t d2).
  const exit = scale(shoulder, -rise * 0.44 / shoulder.y);
  const u = 0.38;
  const d1 = (FRONT_SCYE_BOW / (3 * u * (1 - u)) - u * dot(normal, exit)) / (1 - u);
  return { start: SB, segments: [
    { kind: 'line', to: FA },
    // Round the departure from the short step with room for the inset.
    { kind: 'cubic', c1: add(FA, { x: 0.15, y: 0 }),
      c2: add(FA, { x: 0.27, y: -0.09 }), to: add(FA, { x: 0.33, y: -0.23 }) },
    { kind: 'cubic', c1: add(FA, { x: 0.75, y: -1.21 }),
      c2: { x: SZ.x - (SZ.x - FA.x) * 0.49, y: SZ.y }, to: SZ },
    { kind: 'cubic', c1: { x: SZ.x + bottom * 0.54, y: SZ.y },
      c2: sub(FP, scale(pitch, (FP.y - SZ.y) * 0.63)), to: FP },
    { kind: 'cubic', c1: add(FP, scale(pitch, d1 / dot(normal, pitch))),
      c2: add(FS, exit), to: FS },
  ] };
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
    'back scye': backScye(p, t),
    'back side seam': asPath(backSideSeam(p, t), p['BU']),
    'back hem': asPath(backHem(p), p['HK']),
    'centre back seam': asPath(centreBackSeam(p), p['HB']),
    gorge: asPath(gorge(p, t), p['NF']),
    'lapel top': asPath(lapelTop(p), p['GE']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'front edge': asPath(frontEdge(p), p['BF']),
    'forepart hem': asPath(forepartHem(p, t), p['EH']),
    'forepart side seam': forepartSideSeam(p, t),
    'front scye': frontScye(p),
    'forepart shoulder': asPath(forepartShoulder(p), p['FS']),
  };
}
