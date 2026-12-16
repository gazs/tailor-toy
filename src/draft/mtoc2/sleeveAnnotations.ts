/**
 * The ladies' sleeve's construction lines and points, as scene annotations.
 *
 * Worth having because the plate goes under the draft: `npm run dev`, press P, tick
 * Overlay, and every guide below should sit on a dash-dot line the page rules — the
 * hindarm line 1–2–3–4, the forearm line 5–6–7, the three squared lines between them, the
 * line 8–9 to the crown and the short line squared in from 10. The three chords the page
 * draws dashed are the sweeps.
 */

import type { Annotation } from '../../model/types';
import { buildAnnotations } from '../annotations';
import type { LadiesSleevePointId, LadiesSleevePoints } from './sleeve';

const LABELLED: readonly LadiesSleevePointId[] = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '7X', '3X', '5U', '12U', '7XU', '11U', 'UT', 'BG',
];

const GUIDES: readonly (readonly [LadiesSleevePointId, LadiesSleevePointId])[] = [
  ['1', '4'], // the line 1-2-3-4, the hindarm's construction line
  ['5', '7'], // the forearm line, squared from 5
  ['2', '5'], // squared down from 2, carrying 8
  ['3', '6'], // the elbow line
  ['4', '7'], // the cuff line
  ['8', '9'], // out to the crown
  ['10', 'UT'], // the short line squared in from 10
];

/** The chords the page rules dashed: 5 to the crown, the crown to 1, and 5 up to the under hindarm's top. */
const SWEEPS: readonly (readonly [LadiesSleevePointId, LadiesSleevePointId])[] = [
  ['5', '9'],
  ['1', '9'],
  ['5', 'UT'],
];

/**
 * The two **notches**' ticks: the second leg of each V, from where the scye starts back to
 * the seam's line produced. The first leg — the step from the seam's corner to the scye's
 * start — is in the outline, so with it each is the V the plate draws at UT.
 */
const NOTCH_MARKS: readonly (readonly [LadiesSleevePointId, LadiesSleevePointId])[] = [
  ['UTS', 'UTN'],
  ['5US', '5UN'],
];

export function draftLadiesSleeveAnnotations(points: LadiesSleevePoints): Annotation[] {
  return buildAnnotations(points, { labelled: LABELLED, guides: GUIDES, sweeps: SWEEPS, markings: NOTCH_MARKS });
}
