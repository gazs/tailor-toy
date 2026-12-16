/**
 * MTOC Diagram 10's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a
 * reading against the engraving on p. 79, and it is where a misread instruction shows
 * up as a dot in the wrong place.
 *
 * Two things are worth knowing before comparing this against the plate:
 *
 * - **The back and the forepart share every horizontal.** They are drafted on one set
 *   of construction lines and overlap, so the chest line runs unbroken from 1 across
 *   to 15 and the waist line from 2 across to 22. This is CPG's technique, not the one
 *   MTOC used for its own plain-top trousers.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative — the reverse of the trouser drafts.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { WaistcoatPointId, WaistcoatPoints } from './singleBreastedWaistcoat';

/** Every point the book names, numbered and lettered. */
const WAISTCOAT_LABELLED: readonly WaistcoatPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', 'A', 'B', 'C', 'M', 'W', 'BM',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * The three horizontals are drawn to their **full working length**, from the back
 * construction line right across to the centre front, because that is how the draft
 * uses them: 8, 9, 12, 13, 14 and 15 are all stepped off along the chest line from 1,
 * and the waist application runs from A right across to 23.
 */
const WAISTCOAT_GUIDES: readonly (readonly [WaistcoatPointId, WaistcoatPointId])[] = [
  // The back construction line, 0-7-1-2, and the horizontals squared from it.
  ['0', '2'],
  ['0', '5'], // the top line
  ['7', '10'], // the across-back line
  ['1', '15'], // the chest line
  ['2', '22'], // the waist line
  // Verticals squared up and down.
  ['9', '10'], // 9 up to 10, and on down to W
  ['14', '16'], // squared up from 14 to the front neck point
  ['15', '31'], // the centre line, 15-22-31
  ['24', 'B'], // squared down from 24, which locates B
];

/**
 * Working lines: the two shoulder guides, the scye guide, the waist tape, and the two
 * darts' axes.
 *
 * The 16–10 line and the 18–20 line are guides in the book's own sense — it says so
 * outright, *"using this as a guide line for shaping the front scye"* — and neither is
 * an edge of anything. Drawing them as sweeps rather than as construction keeps that
 * distinction visible, which matters here because **21 and W both lie on a guide and
 * not on the seam they shape**: the scye passes ½in and ⅝in away from them. A point on
 * a guide that gets mistaken for a point on an edge is `docs/mistakes.md` §3.
 */
const WAISTCOAT_SWEEPS: readonly (readonly [WaistcoatPointId, WaistcoatPointId])[] = [
  ['16', '10'], // the front shoulder slope guide, on which 17 is stepped off
  ['11', '6'], // the back shoulder seam's own line
  ['18', '20'], // the front scye guide, with the ½in hollow at 21
  ['A', '23'], // the waist tape: half the waist plus 1½in, across both pieces
  ['29', '15'], // the centre-front line
  ['16', '30'], // the opening, applied from 16
  ['16', '31'], // the length, applied from 16 — the draft's one open disagreement
];

export function draftWaistcoatAnnotations(points: WaistcoatPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: WAISTCOAT_LABELLED,
    guides: WAISTCOAT_GUIDES,
    sweeps: WAISTCOAT_SWEEPS,
  });
}
