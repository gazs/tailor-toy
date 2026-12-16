/**
 * The Plain-Top draft's seat seam — MTOC Diagram 2's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is written
 * down here is only what MTOC says: which points the run passes through, in what
 * order, and where it is straight.
 *
 * The run, from the underside's waist down through the fork and up to the
 * topside's:
 *
 *     C → S → (straight) → L → (23 ≡ 5) → 13 → 12 → (straight) → 6
 *
 * Two stretches of it are ruled rather than faired, and both are the book's:
 * S to L is the seat angle line itself ("continuing through L"), and 12 to 6 is
 * the topside's front edge, which stands straight up the fly vertical through 9.
 *
 * The correspondence with CPG Diagram 1 is close enough to be worth naming, since
 * it is what makes this checkable: C is 22, S is roughly 20, L has no counterpart,
 * 5 is 9, 13 has no counterpart (CPG fairs its fork curve through no intermediate
 * point at all), 12 is 3 and 6 is 1.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, cross, dot, normalize, rotate, sub } from '../../geom/vec';
import { CLOTHOID } from '../../geom/shaper';
import { humpForHollow, seatRuler } from '../seatRuler';
import { faired, forkTangent, openedFlat, ruledAtTheFork, ruledBetween, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import { halfway } from '../bookGeometry';
import type { PlainTopTrouserPoints } from './plainTopTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **5, not 20 or 21.** The dress narrows the topside at the fork — "the dress is
 * taken from the *right* topside as shown by the dash lines" — so it is an option
 * cut on one leg, not the draft. The construction says so twice over: the
 * underside's fork is swept from 5 and not from 21, and the underside's own seat
 * angle line is drawn from 21, which it could not be if 21 were the fork itself.
 *
 * Same reasoning, and the same conclusion, as `cpg/normalSeatSeam.ts`'s choice of
 * 9 over D. Changing this constant is all that switching to the dress should need.
 */
const TOPSIDE_FORK = '5' as const;

/** Straight up, for pinning the topside's arrival at 12. */
const UP: Point = { x: 0, y: 1 };

/**
 * "The seam is hollowed about ½″ behind the line below point L and kept on a gradual
 * curve to 23."
 *
 * The book's own depth for the scoop under the seat, and the plate settles the side:
 * composited over p. 51, the drawn seam runs along the 21–L line above L and on the
 * **side-seam side** of it below — the scoop, not a bulge back from it
 * (`docs/mistakes.md` §25). Both bearings on the L→fork run are already fixed, so this
 * figure is what settles the ruler's back hump — `seatRuler.ts#humpForHollow` — and
 * there is no back slider on this draft: the book prints the figure.
 */
const HOLLOW_BEHIND_LINE = 0.5;

/**
 * How much shallower than the determined arc the fly stands at the middle of the
 * 5–13 span, in inches.
 *
 * The tailor's figure, given against the drawing after the arc went in: "halfway
 * between 5 and 13 can you make it ⅛in shallower". The arc itself is fixed by 5,
 * 13 and the square fork crossing; this eases its belly back toward the chord
 * without touching either point or the crossing. At 0 the span is the arc.
 */
export const FLY_EASE_FIGURE: SeamFigure = {
  key: 'flyEase',
  label: 'fly: shallower than the arc, mid-span',
  value: 0.125,
  min: 0,
  max: 0.3125,
  step: 0.03125,
  unit: 'in',
  basis: 'read',
  why: 'The tailor, against the drawing: halfway between 5 and 13 the fly should stand ⅛in shallower than the arc the three book constraints determine. The eased span keeps the arc’s own bearings — chord-parallel at the belly, the crossing swung twice the chord’s angle at 13 — so the ease moves only the belly.',
};

export const PLAIN_TOP_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [FLY_EASE_FIGURE];

/**
 * Build both halves of MTOC Diagram 2's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildPlainTopSeatSeam(
  p: PlainTopTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const FLY_EASE = tuning['flyEase'] ?? FLY_EASE_FIGURE.value;
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['23']), by construction

  // Square across the inseam, on the side 1 lies — i.e. pointing into the piece.
  // Both halves are pinned to this same direction, so the fork is smooth on both
  // counts and there is no corner to blend afterwards. `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const pC = apply(sewn, p['C']);
  const pS = apply(sewn, p['S']);
  const pL = apply(sewn, p['L']);
  const downTheLine = normalize(sub(pL, pS));

  // The back hump, solved so the L→fork run stands the book's ½in off the seat angle
  // line at its deepest, on the side 26 lies — the side-seam side, which is where the
  // plate draws the scoop. See `HOLLOW_BEHIND_LINE`.
  //
  // No diagonal waypoint on this draft, and the absence is a finding, not an
  // omission. The tailor asked whether the 21-diagonal reads 1¼in like CPG's two;
  // measured, it does not: the run that satisfies the book's printed ½in hollow
  // crosses the diagonal at 1.0in, this plate's own ink crosses at about 0.7in
  // from the drafted 21, and forcing 1¼in is beyond what the ruler can draw while
  // keeping the half inch (it needs hump ≈4.4 of a 0-to-3 knob). The printed
  // figure wins over an engraving-read one, so the hollow stays and the crossing
  // lands where it lands.
  const back = seatRuler(
    'back',
    humpForHollow(
      (family) => ({
        start: copy(pL),
        segments: ruledAtTheFork([pL, fork], { start: downTheLine, end: acrossTheFork }, 'end', family),
      }),
      { from: pS, to: pL, toward: apply(sewn, p['26']) },
      HOLLOW_BEHIND_LINE,
    ),
  );

  // The back seam is not one long curve. It runs:
  //
  //   C -> S      swinging in off the ¾in spring at C, arriving tangent to the line
  //   S -> L      DEAD STRAIGHT down the seat angle line — "continuing through L"
  //   L -> fork   the hollow — ½in behind the line at its deepest, on the side-seam
  //               side, which is what `back` was solved to draw
  //
  // Fairing the whole thing as one spline would bow the straight stretch, which is
  // the part the cutter draws against a straight edge. Same three-part shape as
  // `cpg/normalSeatSeam.ts`, and for the same reason.
  //
  // Note what is NOT in the run: B, E and F. B is a construction point that C and E
  // are measured off, and E in turn only places F; F is on the *top* edge, not on
  // this seam. Fitting the seam through any of them would be the mistake
  // `docs/reading-tailoring-drafts.md` §8 records against Diagram 2's C — a run made
  // to touch a point that the book uses to locate something else.
  const undersideSegments: Segment[] = [
    ...faired([pC, pS], { end: downTheLine }),
    { kind: 'line', to: copy(pL) },
    ...ruledAtTheFork([pL, fork], { start: downTheLine, end: acrossTheFork }, 'end', back),
  ];

  // The fly line, "shaped from 12 through 13 to 5" — so 13 is a point ON the edge,
  // which the book states outright, and not a construction point the run has to be
  // kept off. Above 12 the front edge is straight up the fly vertical through 9 to
  // 6, so the curve ends at 12 with its tangent pinned vertical and the run to 6 is
  // a line: the two stay continuous without the curve invading the straight part.
  //
  // The shape between the points: **the circular arc from the fork through 13,
  // stood ⅛in shallower at its middle, then the run-out to 12** — not the seat
  // ruler. The ruler's drawn profile is slackest at the fork, and on this short
  // span that read as the seam lying flat along the fork line from 5 nearly to 21
  // before turning — a stretch the engraving does not draw: its fly (the dress's,
  // dashed from 21, the only fly it draws) turns evenly from the first. The
  // tailor's rulings: from 5, turn at once; and halfway between 5 and 13, ⅛in
  // shallower than the arc itself (`FLY_EASE`).
  //
  // Leaving 5 square across the inseam and passing through 13 fixes the arc's
  // radius, and with it the arc's bow off the 5–13 chord — r(1−cosθ), with θ the
  // chord's angle off the crossing. The ease goes in as a **waypoint**: the
  // chord's midpoint stood that bow less the ease out, on the side 4 lies, and
  // the run splined through it with the fork bearing pinned. Asking for the
  // shallower depth as a `depth` constraint instead was tried and costs the fork
  // tangent — a 5.2° corner at the crossing, the same trade
  // `cpg/corpulentSeatSeam.ts` records against its seat — where a knot keeps both
  // bearings and moves only the belly.
  const toThirteen = sub(p['13'], fork);
  const chordDir = normalize(toThirteen);
  const chordUp = Math.atan2(cross(acrossTheFork, toThirteen), dot(acrossTheFork, toThirteen));
  const chord = Math.hypot(toThirteen.x, toThirteen.y);
  const arcBow = (chord / (2 * Math.sin(chordUp))) * (1 - Math.cos(chordUp));
  const mid = halfway(fork, p['13']);
  // The chord's normal, on the side 4 lies — a landmark, never a sign.
  const n = normalize({ x: -toThirteen.y, y: toThirteen.x });
  const side = Math.sign(dot(sub(p['4'], mid), n)) || 1;
  const belly = {
    x: mid.x + n.x * side * (arcBow - FLY_EASE),
    y: mid.y + n.y * side * (arcBow - FLY_EASE),
  };
  // The bearings the eased span keeps are the arc's own by symmetry: parallel to
  // the chord at its deepest, and the crossing swung by twice the chord's angle at
  // 13 — so the ease moves the belly without turning either end. Each span is
  // drawn with `ruledBetween`, which retries allowing an inflection when the
  // clothoid alone cannot hold both bearings — flattening an arc's middle by an
  // eighth genuinely asks for a hair of reverse bend at the belly, and holding the
  // bearings matters more: solved without the retry the residual landed as a 0.42°
  // corner at the fork, which is a corner in the crotch stitch. A spline fitted
  // through the same knots was also tried and wobbled at the waypoint.
  const offTheArc = rotate(acrossTheFork, 2 * chordUp);
  const topsideSegments: Segment[] = [
    ...ruledBetween(fork, belly, [
      { kind: 'tangent', end: 'start', dir: acrossTheFork },
      { kind: 'tangent', end: 'end', dir: chordDir },
    ], CLOTHOID),
    ...ruledBetween(belly, p['13'], [
      { kind: 'tangent', end: 'start', dir: chordDir },
      { kind: 'tangent', end: 'end', dir: offTheArc },
    ], CLOTHOID),
    ...ruledBetween(p['13'], p['12'], [
      { kind: 'tangent', end: 'start', dir: offTheArc },
      { kind: 'tangent', end: 'end', dir: UP },
    ], CLOTHOID),
    { kind: 'line', to: copy(p['6']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs C → S → L → 23.
    underside: applyToPath(unsewn, { start: copy(pC), segments: undersideSegments }),
    sewn,
  };
}
