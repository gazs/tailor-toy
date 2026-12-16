/**
 * The First Course plus-fours' seat seam — its instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**. What is here
 * is what the book says, and it says something no other draft in this repo does:
 *
 * > "'Spring' out ½in. from 17 to 18 and draw the seat-seam from 18 through 16 and
 * > 15, **then continue as the topside through 6 and 3 out to 3X**. This contour will
 * > give the clean effect at the back which is essential in plus-fours."
 *
 * So below 15 the underside's back curve **is the topside's fall curve**, drawn on
 * top of it, and then carried past the fork to 3X. Every other draft here gives the
 * underside its own hollow. That is the "clean effect": with the two curves the same
 * shape, the seat seam and the fly seam close over the fork without either piece
 * cupping, which is what a garment that has to bend at the hip needs.
 *
 * The run, from the underside's waist down through the fork and up to the topside's:
 *
 *     18 → 16 → (straight) → 15 → 6 → 3 → (3X ≡ 3) → 6 → 5 → (straight) → 4
 *
 * — where the first 6 and 3 are **positions on the underside** that the draft happens
 * to draw at the topside's own points, and the second pair are the topside's. They
 * are different places once the pieces are opened out flat, which is why they are
 * transformed and the topside's are not.
 *
 * 16 → 15 is ruled: both are on the seat line, 15 by being its foot and 16 by being
 * where it crosses the top edge.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, rotate, sub } from '../../geom/vec';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { shapeBetween } from '../../geom/shaper';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { FcPlusFoursPoints } from './plusFoursTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **3, not M.** The dress is "marked out as shown by the dash lines" on the right leg
 * only, and here — unlike the two trousers — it is not load-bearing for anything
 * else: this draft's seat line is set by a right angle at 15 and never touches the
 * fork. So M really is just the option.
 */
const TOPSIDE_FORK = '3' as const;

/** Straight up, for pinning the topside's arrival at 5. */
const UP: Point = { x: 0, y: 1 };

/**
 * Where the underside's run points as it passes 6 and 3, each as degrees off the
 * fair chain's own direction (the chord past the knot's neighbours — 3X-to-15 at 6,
 * 6-to-fork at 3, positive swinging the bearing steeper into the fork).
 *
 * The books pin neither: *"continue as the topside through 6 and 3"* states the
 * points and nothing about directions. They are the two things left free on a
 * stretch whose every other bearing is fixed, and the committed values are **swept,
 * not read**: the pair that draws the run with the least total turning — the eye's
 * own fairness, a wave being bend a clean trough does not need — with the comb's
 * worst step held inside the family band. Judged on the rendered curve, not on a
 * number alone: minimising the comb step alone chose bearings that snaked the
 * crotch through two humps with perfectly continuous curvature. What remains is one
 * trough, arriving at the fork nearly slack against the fly's own departure — the
 * valley Müller p. 19 draws. Declared as figures so the compare view puts them on
 * sliders — this stretch is overdetermined (reading doc §8) and the tailor's eye is
 * the instrument that settles it.
 */
const BEARING_AT_6_DEG = 3;
const BEARING_AT_3_DEG = 9;

export const FC_PLUS_FOURS_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  ...SEAT_RULER_FIGURES,
  {
    key: 'bearingAt6',
    label: 'the run’s bearing at 6, off the fair chain’s',
    value: BEARING_AT_6_DEG,
    min: -15,
    max: 15,
    step: 0.5,
    unit: 'deg',
    basis: 'guessed',
    why: 'The book states the point and not the direction. Swept together with the bearing at 3 for the least total turning of the run — the seat-side spans are G2-chained, so these two bearings are all that is left free below 15.',
  },
  {
    key: 'bearingAt3',
    label: 'the run’s bearing at 3, off the fair chain’s',
    value: BEARING_AT_3_DEG,
    min: 0,
    max: 30,
    step: 0.5,
    unit: 'deg',
    basis: 'guessed',
    why: 'Same knob at the other station, a little steeper than the fair chain’s chord, which is what lets the run arrive at the fork nearly slack instead of hooking. Swept for least total turning; the picture, not the step count, is what chose it.',
  },
];

/** Build both halves of the First Course plus-fours' seat seam. */
export function buildFcPlusFoursSeatSeam(
  p: FcPlusFoursPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const ruler = hump(tuning);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['3X']), by construction

  // Square across the inseam, on the side O lies — pointing into the piece. Both
  // halves are pinned to this same direction, so the fork is smooth on both counts.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['O']);

  const p18 = apply(sewn, p['18']);
  const p16 = apply(sewn, p['16']);
  const p15 = apply(sewn, p['15']);
  // The underside's own copies of the two topside points its curve runs through.
  const p6u = apply(sewn, p['6']);
  const p3u = apply(sewn, p['3']);
  const downTheLine = normalize(sub(p15, p16));

  // The top edge crosses the centre-back join at 18 — no fishtail on a banded draft
  // — and a mirror join is smooth only where the crossing edge meets the seam
  // **square**. The top edge's direction at 18 is the book's (the straight run out to
  // 19); the seam's start tangent is the one direction here that nothing quantifies,
  // so it takes the pin. Same construction and the same argument as
  // `pleatedSeatSeam.ts` and `mtoc/pleatedTopSeatSeam.ts`.
  const alongTopEdge = normalize(sub(apply(sewn, p['19']), p18));
  const square = { x: -alongTopEdge.y, y: alongTopEdge.x };
  const toward16 = sub(p16, p18);
  const offTheSpring =
    square.x * toward16.x + square.y * toward16.y >= 0 ? square : { x: -square.x, y: -square.y };

  // The fall, "curve the fall line from 4 through 5 and 6 to 3" — 6 is a point ON the
  // edge, the bisector point. Above 5 the front edge is straight up the fly vertical
  // to 4, so the curve ends at 5 pinned vertical and the run to 4 is a line.
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['6'], p['5']], { start: acrossTheFork, end: UP }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['4']) },
  ];

  // "then continue as the topside through 6 and 3 out to 3X": one contour from the
  // foot of the seat line through the two topside stations and on past the fork,
  // arriving square across the inseam like every other seat seam here — which is
  // what makes 3X the extremity of the underside.
  //
  // Drawn as three shaped spans whose curvature FLOWS through the junctions — the
  // G2 handover `geom/shaper.ts` grew for exactly this stretch. The first span is
  // free at its far end; each span after takes its predecessor's own end bend as a
  // `curvature` constraint, so 6 and 3 carry no curvature step at all, and the one
  // handover left on the underside is at 15, where the ruled seat line above already
  // breaks the comb's spine. What sets how the whole chain lands at the fork is the
  // pair of bearings at 6 and 3 — see `BEARING_AT_6_DEG` — swept so the arrival
  // matches the fly's own departure to the family's normal handover step. Faired
  // instead, the handover tangent at 3 comes off the 6-to-3X chord, which dives
  // below the crotch line, and the run reverses its bend hard at the fork — the
  // worst curvature comb in the repo, on the one crossing the drawing bends least at.
  const swing = (v: Point, deg: number): Point => rotate(v, (deg * Math.PI) / 180);
  const at6u = swing(normalize(sub(p3u, p15)), tuning['bearingAt6'] ?? BEARING_AT_6_DEG);
  const at3u = swing(normalize(sub(fork, p6u)), tuning['bearingAt3'] ?? BEARING_AT_3_DEG);
  const seatTangents = [
    { kind: 'tangent', end: 'start', dir: downTheLine },
    { kind: 'tangent', end: 'end', dir: at6u },
  ] as const;
  let seatSpan = shapeBetween(p15, p6u, seatTangents, { family: ruler.back });
  if (!seatSpan.report.converged) {
    // The same simple-bow-first, S-only-if-forced rule as `ruledBetween`, kept
    // inline because the report is needed for the handover below.
    seatSpan = shapeBetween(p15, p6u, seatTangents, { family: ruler.back, allowInflection: true });
  }
  const throughSpan = shapeBetween(p6u, p3u, [
    { kind: 'tangent', end: 'start', dir: at6u },
    { kind: 'tangent', end: 'end', dir: at3u },
    { kind: 'curvature', end: 'start', kappa: seatSpan.report.k1 / seatSpan.report.length },
  ], { family: ruler.back });
  const forkSpan = shapeBetween(p3u, fork, [
    { kind: 'tangent', end: 'start', dir: at3u },
    { kind: 'tangent', end: 'end', dir: acrossTheFork },
    { kind: 'curvature', end: 'start', kappa: throughSpan.report.k1 / throughSpan.report.length },
  ], { family: ruler.back });

  const undersideSegments: Segment[] = [
    ...faired([p18, p16], { start: offTheSpring, end: downTheLine }),
    { kind: 'line', to: copy(p15) },
    ...seatSpan.segments,
    ...throughSpan.segments,
    ...forkSpan.segments,
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 18 → 16 → 15 → 6 → 3 → 3X.
    underside: applyToPath(unsewn, { start: copy(p18), segments: undersideSegments }),
    sewn,
  };
}
