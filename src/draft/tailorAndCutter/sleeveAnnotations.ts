/**
 * The Tailor & Cutter sleeve's construction lines and points, as scene annotations.
 *
 * Worth the same here as on the coat above it, and for the same reason: **this page's
 * plate can be laid under the draft**. `npm run dev`, press P, tick Overlay, and every
 * guide below should sit on a drawn dash-dot line — the base line, the two verticals at
 * the head, the half-way line, the underarm vertical, the elbow line and the cuff line are
 * all drawn on the page.
 *
 * Two things to know before laying it over `plate.jpg`:
 *
 * - **The sleeve lies down.** Cuff to the left, head to the right, forearm along the
 *   bottom, hindarm along the top — so "up the page" here is *across* the sleeve, and the
 *   crown depth is a height while the sleeve's length is a width.
 * - **It is drawn where the coat's frame puts it**, thirty-odd inches below the coat's top
 *   line, because the two share one plate and one frame.
 */

import type { Annotation } from '../../model/types';
import { buildAnnotations } from '../annotations';
import type { ReeferSleevePointId, ReeferSleevePoints } from './sleeve';

/** Every point the draft names. The page letters two of them, A and B; the rest are this repo's. */
const SLEEVE_LABELLED: readonly ReeferSleevePointId[] = [
  'O', 'B', 'TR', 'A', 'HW', 'CR',
  'T', 'U', 'FA', 'UF', 'UP', 'SU', 'SUF', 'CX',
  'E', 'EF', 'EU', 'EH',
  'F', 'C0', 'C1', 'TH', 'UH',
];

/** The lines the page rules dash-dot, each between the two points that stand on it. */
const SLEEVE_GUIDES: readonly (readonly [ReeferSleevePointId, ReeferSleevePointId])[] = [
  ['O', 'C0'], // the base line, carrying B, the underarm point, the elbow and the length
  ['O', 'TR'], // the target's vertical, which the crown depth is marked on
  ['B', 'A'], // B's vertical, which "Half Way A-B" is written down
  ['HW', 'CR'], // the half-way line, squared across to the crown
  ['FA', 'UP'], // the underarm vertical, carrying the 1" and the ⅙ SC + ¾
  ['E', 'EH'], // the elbow line
  ['C0', 'C1'], // the cuff line, ⅓ SC − 1 long
];

/**
 * The one working line the page draws that nothing is cut on: the **hindarm chord**, ruled
 * dash-dot from the cuff's top corner right through to the cap's, with the edge bowing 1½in
 * above it at the elbow.
 */
const SLEEVE_SWEEPS: readonly (readonly [ReeferSleevePointId, ReeferSleevePointId])[] = [
  ['C1', 'T'],
];

export function draftReeferSleeveAnnotations(points: ReeferSleevePoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: SLEEVE_LABELLED,
    guides: SLEEVE_GUIDES,
    sweeps: SLEEVE_SWEEPS,
  });
}
