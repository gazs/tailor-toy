/**
 * Diagram 71's seams: how each edge is drawn between the points the table places.
 *
 * ---------------------------------------------------------------------------
 * THIS PAGE SHAPES ALMOST NOTHING IN WORDS
 * ---------------------------------------------------------------------------
 * Its twenty-odd sentences place points. Where a run has to be *shaped* it says
 * "as indicated", "as shown", or nothing at all — *"Curve the back side-seam, as
 * indicated"*, *"Shape the lapel, as shown"* — with three exceptions, and all three are
 * on the armhole:
 *
 * - *"curve the scye ½″ inside this point"* — a depth off 21;
 * - *"round to 13, as indicated"* — where the forepart's scye ends;
 * - *"The base of the scye is ⅛″ above the chest line"* — the armhole's extremum.
 *
 * Everything else that has a shape here was measured off the engraving and is declared
 * as a `SeamFigure` below rather than written into a recipe: first honest value, the
 * range it can be built in, `read` or `guessed`, and one line saying which. The sliders
 * in the Compare page and in the viewer are what the tailor moves them with.
 *
 * ---------------------------------------------------------------------------
 * AND THE PLATE IS ONLY HALF A WITNESS
 * ---------------------------------------------------------------------------
 * Its frame measures true to a tenth of an inch and its small figures are drawn between
 * a tenth and half an inch large (six of them; the source README lists every one). So a *bow* traced off it is worth about what any English engraving's is —
 * good for the direction a run leaves in and for which points it touches, and not much
 * for how deep it is. Every figure below that came off the ink says so in its `why`.
 *
 * **The lapel is the exception, and it is worth knowing why.** Two of its runs are drawn
 * as STRAIGHT LINES — the crease, straight to 0.009in over twelve, and the top edge,
 * straight to 0.006in over three — and a straight line is not a small figure. Fitted, they
 * say where the crease's foot and head are and where the top edge stops being straight,
 * which is the gorge corner. So three of the figures below are read off this plate with the same
 * confidence a frame span is.
 */

import { lineRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { normalTo } from '../bookGeometry';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { WestEndPointId, WestEndPoints } from './westEndLounge';

/**
 * Everything this draft decided that the page did not print.
 *
 * One of them overrules a printed figure — `shoulderDropAt20`, drafted at the house's
 * usual ½in on the tailor's instruction where the page prints ⅛in and the engraving
 * draws 0.44in. It stays a slider so the tailor can put the printed figure back.
 */
export const WEST_END_FIGURES: readonly SeamFigure[] = [
  {
    key: 'frontScyeBow',
    label: 'Front scye bow, off the 20→SF chord',
    value: 0.5,
    min: 0.3,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The drawn run stands 0.51in off its own 20→SF chord at the middle, read at seven rows; Diagram 15 prints the same figure as its point 29, ½in',
  },
  {
    key: 'scyeLeaving20',
    label: 'Front scye, off plumb leaving 20',
    value: 35,
    min: 25,
    max: 45,
    step: 1,
    unit: 'deg',
    basis: 'guessed',
    why: 'Where the run leaves 20 with its curvature run out — the ruler lifting at the shoulder point. The plate\'s own rows below 20 read 32° ± 4 through ink the shoulder seam merges into; a degree or two less and the run bends back for its first half inch',
  },
  {
    key: 'scyeOffPlumbAtSE',
    label: 'Front scye, off plumb at SE',
    value: 35,
    min: 25,
    max: 45,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The drawn underarm over its first 45 rows below the level run at 13: x = 1271.5 px at row 1330 and 1303 at row 1375, 35° off plumb. It steepens steadily from there to the base',
  },
  {
    key: 'shoulderDropAt20',
    label: '20, below the shoulder guide',
    value: 0.5,
    min: 0,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The usual drop, per the tailor — Diagram 15\'s own ½in off the guide for the same point — where the page prints "drop point 20 ⅛″ below the guide line". The plate sides with the usual amount: it draws 0.44in while landing the shoulder\'s LENGTH within 0.02in. The ⅛ stands verbatim in the point\'s `book:`',
  },
  {
    key: 'scyeAt21',
    label: 'The scye, in front of 21',
    value: 0.5,
    // Negative is the first, wrong reading of "inside": back toward the armhole. Kept in
    // the range so the two can be compared on the plate.
    min: -0.6,
    max: 1.0,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The page: "curve the scye ½″ inside this point" — inside the FOREPART, whose cloth lies in front of the armhole here, so the curve passes the printed ½in IN FRONT of 21, the side the plate draws it (⅓ to ½in in front). Read as into the armhole, it draws the scye an inch too small; the tailor confirms the forepart reading against the diagram',
  },
  {
    key: 'backHipSpring',
    label: 'Back side seam below the waist, off the 14→15 chord at the fullest',
    value: 0.25,
    min: 0,
    max: 0.5,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The drawn seam traced row by row against the 14→15 chord: +0.17in at 4in below the waist, +0.27 at 5, +0.23 at 7, +0.21 at 8, +0.18 at 9 — a quarter inch, fullest 5–7in below the waist, where the chord\'s middle is. Zero is the ruled line',
  },
  {
    key: 'backSeamLeanAt15',
    label: 'Back side seam, behind plumb arriving at 15',
    value: 3,
    min: 0,
    max: 8,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'The drawn seam\'s last inch and a half: 7.764in across at 27in below the top line, 7.725 at 28, 7.676 at 28.8 — 0.05in/in back toward 15, which is 3°. It has sprung past its own bottom over the seat and comes back to it',
  },
  {
    key: 'forepartSeamLeaving22',
    label: 'Forepart side seam, behind plumb leaving 22, as a multiple of its chord',
    value: 1.7,
    // The 22→23 chord itself leans 6.46° back at the book's 36 (23 follows 15, which
    // follows the flared back seam), and more as the waist catches up with the seat. A
    // simple bow from a bearing back of plumb to plumb at 23 draws only between about 1.55
    // and 2.3 times that lean at every size from 34 to 50, so the bearing is that multiple.
    min: 1.55,
    max: 2.3,
    step: 0.05,
    unit: 'x',
    basis: 'read',
    why: 'The drawn seam\'s first three inches below 22: 0.14in/in back at the first half inch, 0.18 over the next, 0.20 over the two after — 8°, 10°, 11°. Taken at the steep end, which is where the run has settled a step below the dot: 11°, 1.70 times the chord\'s 6.46° at the book\'s 36, and held as that multiple so the hip keeps its shape as the coat grows. With the arrival plumb at 23 the ink is hollowed ¼in',
  },
  {
    key: 'backSeamFlareAtHem',
    label: 'Centre back seam below 2x, back toward the construction line at the hem',
    value: 0.15,
    min: 0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The tailor: "the center back seam on this flares out a little." The drawn seam traced row by row: 0.70in from the construction line at 2x, 0.66 two inches below, 0.63 at four, 0.59 at six, 0.57 at eight, 0.54 at ten, 0.52 at the hem — back toward the line at every row, 0.18in in all. The drawn construction line itself drifts 0.09in the same way over that height, so against it the flare is 0.10; between the two. Zero is a plumb run, Diagram 15\'s own shape at its 5',
  },
  {
    key: 'backNeckSag',
    label: 'Back neck sag',
    value: 0.22,
    // 0.12 to 0.235 is the WHOLE window this run can be built in, and that is a finding
    // rather than a limit of the tool: the neck leaves 0 square to a back seam that leans
    // 2½° forward and has to arrive at 7, and between a pinned tangent and a fixed chord
    // only so much sag can be spent without the curve having to inflect. The committed
    // value sits at the top of it, which is as near the drawing as the construction goes:
    // 0.235 at chest 36, 0.22 from 42 up, so 0.22 draws at every size.
    min: 0.12,
    max: 0.235,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'Traced off the drawn neck, which stands 0.27in below its own 0→7 chord at the fullest — DEEPER than this run can be built, because the tangent at 0 is pinned square to the back seam. The construction very nearly settles this figure by itself; the page says nothing about the neck at all, and never even says to shape it',
  },
  {
    key: 'backScyeBow',
    label: 'Back scye bow, off 12→A',
    value: 0.66,
    min: 0.35,
    max: 0.95,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Traced off the drawn 12→A run, which stands 0.67in back of its own chord at the fullest. The only shaping figure on this page the engraving and the text do not fight over, because the text gives none',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge sag, below its chord',
    value: 0.4,
    min: 0.2,
    max: 0.55,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'Traced off the drawn gorge, which leaves the neck point steeply and SAGS about 0.4in below its own chord. "27 … is used as a guide for the run of gorge" is the line the run ARRIVES on: the gorge corner sits on the level line toward 27 and the drawn gorge comes into it along that line. Read as the DEPARTURE at the neck point instead, it bows the run 0.3in the other side of the chord and cannot be built alongside the drawing',
  },
  {
    key: 'notchRun',
    label: 'The gorge corner, in front of the neck point',
    value: 2.68,
    // 1.41 to 3.33, and the window is the gorge's: outside it the run cannot hold both
    // the direction the page aims it in and its own declared hollow.
    min: 1.45,
    max: 3.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Style — "Shape the lapel, as shown" — but the DRAWING settles where the gorge corner is, because that is where its own run stops bending: from x = 18.85 out to the step the engraved edge is a straight line to 0.006in over three inches, and behind 18.85 it lifts away from that line (0.04in at 18.6, 0.12in at 18.0, 0.25in at 17.7). The straight part is the lapel\'s top edge and the bending part is the gorge; the corner between them is the gorge corner',
  },
  {
    key: 'notchDrop',
    label: 'The gorge corner, below the neck point',
    value: 2.07,
    // Narrower than the run's, and from the same place — the two are not independent of
    // the gorge's hollow, so moving one moves the other's window.
    min: 1.85,
    max: 2.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Vertical drop to the start of the straight edge, measured from the same fit as notchRun.',
  },
  {
    key: 'creaseHeadInFrontOfNeck',
    label: 'The crease head, in front of the neck point',
    value: 1.125,
    // The window spans both readings: the drawing's own 0.9in and Diagram 15's 1⅛in, with
    // room either side. Below about 0.4in the fold has no stand to roll on at the neck.
    min: 0.4,
    max: 1.5,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'Diagram 15\'s own rule for the same house — "N from 24 is one collar-stand in front of 24, level with it", 1⅛in — because p. 267 gives the crease nothing. THE PLATE DRAWS THE CREASE, dead straight (a line fitted to eleven of its rows is right to 0.009in over twelve), and produced to the neck point\'s level it stands at 17.06 where 1⅛in from the drafted neck point puts it at 17.29: 0.23in apart',
  },
  {
    key: 'lapelEdgeRound',
    label: 'The lapel edge, round off its chord',
    value: 0.5,
    // Not quite zero: a dead-straight lapel edge has no belly to place, and the two halves
    // of the run then have nothing to be tangent to.
    min: 0.01,
    max: 0.9,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Traced off the drawn front edge above the break, which stands 0.51in off its own chord where the shared `lapelBellyAt` puts the belly and 0.56in at its own fullest. The page says nothing about this edge above the waist; every other English lapel here is drawn by the same construction',
  },
];

/** One of the figures above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(WEST_END_FIGURES, key, t);

// -- the back -----------------------------------------------------------------

/**
 * The back neck, 0 → 7.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back seam is a
 * *mirror* join — the two backs are sewn to each other along it — and a direction is
 * carried onto its own reflection only where the crossing edge meets the seam square
 * (`joins.ts`, `docs/reading-tailoring-drafts.md` §4). Here the seam does **not** run
 * plumb: it leans forward from 0 through 2x, so square to it is not level, and this run
 * leaves 0 square to the seam rather than square to the page. Getting that wrong puts a
 * visible notch in the neckline at the centre back — and on this draft it would be a
 * 2½° notch, which is exactly the size that looks like a drafting slip rather than a
 * mistake.
 */
export function backNeck(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  const acrossTheSeam = normalTo(p['0'], p['2x'], p['0'], p['7']);
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '7',
      shape: [
        { kind: 'tangent', end: 'start', dir: acrossTheSeam },
        // Sagging into the back. Named by 4, which is down the back line inside the piece.
        { kind: 'depth', by: figure('backNeckSag', t), toward: p['4'] },
      ],
    },
  ]);
}

/** The back shoulder, 7 → 12. *"Join 7–12 for the shoulder-seam"* — a joined line, and drawn as one. */
export function backShoulder(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, '7', [{ kind: 'line', to: '12' }]);
}

/**
 * The back scye, 12 → A.
 *
 * *"12–A for the back scye"* is the whole instruction, so the bow is the drawing's: the
 * engraved run stands 0.67in back of the 12→A chord at its fullest, which is a deep
 * armhole rather than a shallow one and is what a drape back wants.
 *
 * The armhole stops at A. The ¼in beyond it — out to the top of the back's own side
 * seam — is the "step", a separate outline run: `backStep`.
 */
export function backScye(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  return buildRun(p, '12', [
    {
      kind: 'curve',
      to: 'A',
      shape: [
        // The ruler lifts at 12: the drawn run leaves the shoulder point almost straight
        // and gathers its curvature going down, which is what the upper-left of a teardrop
        // armhole does. Pinning a tangent here instead — square to the shoulder seam, the
        // obvious guess — asks for a 30° departure where the bow only wants 17°, and the
        // run will not build.
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('backScyeBow', t), toward: p['10'] },
      ],
    },
  ]);
}

/**
 * The ¼in **"step"**, A → the top of the back's side seam. Net — Diagram 15's own device
 * (`loungeJacketPieces.ts`): the side seam's allowance made visible beyond the armhole's
 * end, part of the outline and not of the armhole in the flat.
 */
export function backStep(p: WestEndPoints): Path {
  return { start: { ...p['A'] }, segments: lineRun([p['A'], p['SS']]) };
}

/**
 * The back's side seam, the step → 14 → 15. *"Curve the back side-seam, as indicated."*
 *
 * Two stretches, and the seam is one fair line through both:
 *
 * - **the step → 14** leaves the step PLUMB, bows back over the blade and eases upright
 *   again to arrive at 14 PLUMB — because 14 is the seam's backmost point: the waist is
 *   defined at the waist line, not scooped below it. Plumb at both ends of a chord that
 *   leans 11° makes the flare a CONSEQUENCE, about 0.18in proud of the chord at the
 *   fullest, with the inflection where the blade's fullness runs out. A 0.2in hollow
 *   and a declared flare with a free arrival — which scoops half an inch behind 14 at
 *   mid-thigh — are both wrong on the drawing, the tailor's call.
 * - **14 → 15** is the HIP: it leaves 14 plumb, continuing the arrival above so there is
 *   no corner at the waist, springs forward over the seat to stand `backHipSpring` off
 *   its own chord at the fullest, and comes back in to arrive at 15 leaning
 *   `backSeamLeanAt15` behind plumb. Read off the plate row by row: against the 14→15
 *   chord the drawn seam stands +0.03in at 2in below the waist, +0.17 at 4, +0.27 at 5,
 *   +0.23 at 7, +0.18 at 9, +0.03 at 11, and its last inch and a half runs 0.05in/in
 *   back toward 15. So the ink turns FORWARD from the waist to about 3in below it and
 *   BACK from there to the hem — an S with its inflection below the waist, not a ruled
 *   line and not a simple bow. One clothoid pinned at two tangents cannot turn that fast
 *   near the waist (it stands 0.15 at three quarters of the way down); the fullest point
 *   is put in as a knot and the run faired through it, curvature continuous.
 *
 *   It is not a straight line 14 → 15: traced row by row the drawn seam bows
 *   (mistakes.md §65).
 */
export function backSideSeam(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  const a = p['14'];
  const b = p['15'];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  // The chord runs down and a little forward; its forward normal is (−dy, dx) over its length.
  const spring = figureIn(WEST_END_FIGURES, 'backHipSpring', t);
  const m = {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / chord) * spring,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / chord) * spring,
  };
  const lean = (figureIn(WEST_END_FIGURES, 'backSeamLeanAt15', t) * Math.PI) / 180;
  return buildRun(p, 'SS', [
    {
      kind: 'curve',
      to: '14',
      shape: [
        // Plumb off the step, square to the level run the armhole crosses on.
        { kind: 'tangent', end: 'start', dir: { x: 0, y: -1 } },
        // And plumb at 14, because 14 is the seam's own backmost point: in to the
        // waist, out over the seat, and the turn happens AT the waist. With the arrival
        // left free the stretch below scooped half an inch behind 14 at mid-thigh —
        // a concave gouge no drape coat has.
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      // Plumb at both ends of a chord that leans 11° is an S by necessity: convex over
      // the blade, easing back upright into the waist. The inflection is the seam's.
      opts: { allowInflection: true },
    },
    {
      kind: 'placed',
      to: '15',
      // Plumb out of 14, so the waist has no corner; back of plumb into 15, as the ink arrives.
      segments: fairThrough([a, m, b], {
        start: { x: 0, y: -1 },
        end: { x: -Math.sin(lean), y: -Math.cos(lean) },
      }),
    },
  ]);
}

/**
 * The centre back seam, BSB → 2x → 0: two straight runs with the turn at 2x, as the plate
 * draws it. *"From 0 through 2x to the bottom"* names the stations; produced as one ruled
 * line it would reach 1.28in at the hem, and the ink goes the other way. Above the waist
 * the drawn seam runs straight at 0.045in/in toward the front; below it, it turns at 2x
 * within an inch of the dot and runs BACK toward the construction line — fastest just
 * under the waist, 0.026in/in over the first two inches, easing to 0.013 near the hem —
 * to end `backSeamFlareAtHem` behind 2x. The back flares a little over the seat and the
 * skirt, per the tailor; Diagram 15's own 5→6 is plumb, and this coat is that one cut
 * fuller. The plate's rows are a slope in one direction, not scatter about a plumb line.
 */
export function centreBackSeam(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, 'BSB', [
    { kind: 'line', to: '2x' },
    { kind: 'line', to: '0' },
  ]);
}

/** The back's hem, 15 back to the seam, along the bottom line. */
export function backHem(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, '15', [{ kind: 'line', to: 'BSB' }]);
}

// -- the forepart ---------------------------------------------------------------

/** The forepart's shoulder, the neck point → 20. Straight: the page draws it with the guide line and no shaping. */
export function forepartShoulder(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, 'NP', [{ kind: 'line', to: '20' }]);
}

/**
 * The forepart's scye, 20 → M → SF → SR → SB → SE, and the three sentences that build it.
 *
 * > Square up 2″ from 16 to 21 and curve the scye ½″ inside this point, round to 13, as
 * > indicated. … The base of the scye is ⅛″ above the chest line.
 *
 * One fair curve — `fairThrough`: a clothoid span per gap, the curvature continuous across
 * every knot — with its two end directions the only ones pinned, and both are figures
 * below. What it passes through:
 *
 * - **M**, `frontScyeBow` in front of the middle of the 20→SF chord. The plate bows this
 *   stretch 0.36, 0.46, 0.49, 0.51, 0.47, 0.41 and 0.31in off its own chord at seven rows —
 *   half an inch at the middle, which is Diagram 15's own 29 on the same house's lounge.
 *   Without it the run from 20 is nearly straight and spends the whole turn at SF;
 * - **SF**, the declared distance from **21** — in front of it, per the text as the tailor
 *   read it; `scyeAt21` is the slider. The drawn armhole is furthest forward within 0.04in
 *   over the 0.7in above 21's height, and the faired run passes SF within 0.03in of its own
 *   frontmost point without being pinned plumb there;
 * - **SR**, a knot in the round, because SF → SB turns 90° in under 2in and one clothoid
 *   span cannot carry that — see that point's record;
 * - **SB**, the base, **⅛in above the chest line** and 1.4in behind 21 where the plate
 *   draws it lowest. The faired run's lowest point is SB without being told to run level;
 * - **SE**, the ¼in step in front of 13 — *"round to 13, as indicated"* rounds to the step
 *   at the top of the forepart's own side seam, the same device as at A on the back and on
 *   both of Diagram 15's pieces. First run to 13 itself with no step; the tailor's
 *   correction.
 *
 * Read row by row, the drawn underarm leaves the level run at 13 at 35° off plumb over its
 * first 45 rows and steepens steadily — 42, 46, 53, 60, 68, 78° — into the base: a fair
 * curve, with no straight in it. Three clothoids with a tangent pinned at SF and at SB
 * stepped 0.48 and 0.36/in in curvature there.
 */
export function frontScye(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  const a = p['20'];
  const b = p['SF'];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  // The chord runs down and forward, so its forward normal is (−dy, dx) over its length.
  const bow = figureIn(WEST_END_FIGURES, 'frontScyeBow', t);
  const m = {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / chord) * bow,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / chord) * bow,
  };
  const leaving = (figureIn(WEST_END_FIGURES, 'scyeLeaving20', t) * Math.PI) / 180;
  const arriving = (figureIn(WEST_END_FIGURES, 'scyeOffPlumbAtSE', t) * Math.PI) / 180;
  return buildRun(p, '20', [
    {
      kind: 'placed',
      to: 'SE',
      segments: fairThrough([a, m, b, p['SR'], p['SB'], p['SE']], {
        start: { x: Math.sin(leaving), y: -Math.cos(leaving) },
        end: { x: -Math.sin(arriving), y: Math.cos(arriving) },
      }),
    },
  ]);
}

/**
 * The forepart's ¼in **"step"**, SE → 13. Net, exactly as the back's A → SS is: the side
 * seam's allowance made visible beyond the armhole's end, part of the outline and not of
 * the armhole in the flat.
 */
export function forepartStep(p: WestEndPoints): Path {
  return { start: { ...p['SE'] }, segments: lineRun([p['SE'], p['13']]) };
}

/**
 * The forepart's side seam, 13 → 10 → 22 → 23.
 *
 * Nothing in the page shapes it. The drawn run leaves 13 **plumb** and holds it to the
 * chest line — 8.02, 8.02 and 8.01 across at 13, an inch below it and two inches below
 * it — which is the ruled 8–9–10 vertical: a straight line to 10. Below the chest line
 * it eases forward to 22 at the waist, arriving with its curvature run out.
 *
 * Below the waist it is the HIP, hollowed: it leaves 22 leaning `forepartSeamLeaving22`
 * BEHIND plumb and eases to arrive at 23 PLUMB, which puts it about ¼in inside its own
 * 22→23 chord at the fullest, 6–8in below the waist. Read off the plate row by row
 * against the drawn chord: −0.02in at 2in below the waist, −0.10 at 3, −0.16 at 4,
 * −0.25 at 7 and 8, −0.19 at 10, −0.12 at 11, and its last inch plumb to within 0.02.
 * The two tangents draw it; nothing else is declared. The bottom is ¾in BEHIND the
 * back's, so the two seams CROSS — about 5in below the waist on the plate — and below
 * the crossing the back stands past the forepart by a little over ½in all the way to the
 * hem: *"the hips are fairly close"*, drawn.
 *
 * The turn at 22 is the seam's own: the run above arrives flat leaning a few degrees
 * forward, this one leaves leaning back, and the ink rounds the corner within half an
 * inch either side of the dot. It is not a straight line 22 → 23: traced row by row the
 * ink is hollowed (mistakes.md §65). Nor is it a smooth continuation of the arrival
 * above, easing OUT of the waist, which puts a lens between the crossing seams; the
 * tailor's correction.
 */
export function forepartSideSeam(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  // A multiple of the 22→23 chord's lean back of plumb, so the hip keeps its shape at every size.
  const chordLean = Math.atan2(p['22'].x - p['23'].x, p['22'].y - p['23'].y);
  const leaving = figureIn(WEST_END_FIGURES, 'forepartSeamLeaving22', t) * chordLean;
  return buildRun(p, '13', [
    { kind: 'line', to: '10' },
    {
      kind: 'curve',
      to: '22',
      shape: [
        // Continuing the plumb line at 10 — the drawn seam has no corner on the chest line.
        { kind: 'smooth', end: 'start' },
        // The ruler lifts at the waist; the turn at 22 is the seam's own corner, as the
        // engraving draws it at 22's dot.
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      kind: 'curve',
      to: '23',
      shape: [
        // Back of plumb out of the waist — the hollow's whole cause.
        { kind: 'tangent', end: 'start', dir: { x: -Math.sin(leaving), y: -Math.cos(leaving) } },
        // Plumb into the hem, as the ink's last inch runs.
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
    },
  ]);
}

/** The forepart's hem, 23 → FH: the page's own line — "26 from 25 is 1″; connect with
 * 23" — with the front edge's round meeting it at FH and the corner at 26 cut away. */
export function forepartHem(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, '23', [{ kind: 'line', to: 'FH' }]);
}

/**
 * The **lapel's own outer edge**, the step → the belly → the break at FE — drawn by the
 * shape every English lapel in this repo is drawn by —
 * `loungeJacketSeams.ts#lapelEdgeStretches`: straight off the point, arriving at the
 * belly along its own chord and leaving it the same way, with the curvature running out
 * again at the break. The page shapes it with nothing; the plate bows it half an inch off
 * the chord.
 *
 * The break — where the fold dies and the edge stops being lapel — is **FE**, the one
 * station the page gives this edge a figure for (1¼in in front of 24, at the waist). That
 * is where the drawing puts it too: the drawn crease meets the drawn front edge within
 * 0.07in of the waist line.
 *
 * Below the break the edge is the **engraving's own drawn line** — *"The fronts have a
 * gradual curve below the lower button"* and no figure — traced and deformed onto the
 * draft: `westEndLoungeFromPlate.ts#frontEdgeFromPlate`, exactly as Diagram 15's front
 * edge is drawn on its own page. So this run stops at FE, and the cut-away is its own
 * edge, as it is there.
 */
export function lapelEdge(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, 'LS', lapelEdgeStretches<WestEndPointId>(p, 'LS', 'LB', 'FE'));
}

/** The lapel's top edge, the gorge corner → the step. Straight, as the engraving draws it. */
export function lapelTop(p: WestEndPoints): SeamRun<WestEndPointId> {
  return buildRun(p, 'LN', [{ kind: 'line', to: 'LS' }]);
}

/**
 * The gorge, the neck point → the gorge corner, sagging and **arriving on the line to 27**.
 *
 * *"27 … is used as a guide for the run of gorge"* is the page's only word on it, and the
 * guide is the line the run ARRIVES on: the gorge corner sits on the near-level line toward 27
 * and the drawn gorge comes into it along that line, having left the neck point steeply
 * and sagged below its own chord. Read as the departure at the neck point instead, the
 * guide bows the run the other side of the chord and cannot be built beside the drawing —
 * the two readings differ by nearly ¾in in the middle of the run.
 */
export function gorge(p: WestEndPoints, t?: SeamTuning): SeamRun<WestEndPointId> {
  return buildRun(p, 'NP', [
    {
      kind: 'curve',
      to: 'LN',
      shape: [
        // Below the chord, toward the break: the drawn run sags into the forepart. A bow
        // this side of the chord leaves the neck point steeper than the line to 27 and
        // comes into the gorge corner shallower, which is the drawing. The guide is NOT pinned
        // as an arriving tangent — forced to arrive dead on the line to 27 the run
        // cannot hold a 0.4in sag without inflecting — and the ruler instead runs its
        // curvature out at the gorge corner, where the drawn edge beyond is a straight line.
        { kind: 'flat', end: 'end' },
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['FE'] },
      ],
    },
  ]);
}
