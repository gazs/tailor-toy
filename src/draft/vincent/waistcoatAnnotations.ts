/**
 * Diagrams 1 and 2's construction lines and points, as scene annotations. Both diagrams
 * in one frame, the forepart `FOREPART_X` across as the plate draws it.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { VincentWaistcoatPointId, VincentWaistcoatPoints } from './singleBreastedWaistcoat';

type Id = VincentWaistcoatPointId;

const LABELLED: readonly Id[] = [
  'O', 'C', 'D', 'A', 'B', 'E', 'F', 'G', 'J', 'K', 'H', 'I', 'L', 'M', 'N',
  'O′', 'A′', 'B′', 'C′', 'D′', 'P′', 'H′', 'G′', 'I′', 'E′', 'F′', 'J′', 'H¾',
  'K′', 'L′', 'M′', 'Q′', 'N′',
  'V′', 'U′', 'T′', 'R′', 'S′',
];

const GUIDES: readonly (readonly [Id, Id])[] = [
  ['O', 'D'], // the back line
  ['O', 'A'], // the top line
  ['A', 'B'], // squared up ¾in
  ['C', 'H'], // the back's scye line
  ['D', 'L'], // the back's waist line
  ['J', 'I'], // squared down from J
  ['O′', 'D′'], // the forepart's scye line
  ['O′', 'A′'], // the forepart line
  ['A′', 'P′'], // the forepart's waist line
  ['C′', 'E′'], // squared up 1½in from C′
  ['H′', 'J′'], // squared across from H′
  ['J′', 'D′'], // the centre line …
  ['D′', 'L′'], // … on down through P′ to L′
  ['T′', 'S′'], // T′ marked as a guide for S′
];

/** Working lines: the ruled O→E, the sweeps' radii, and the tapes from H′. */
const SWEEPS: readonly (readonly [Id, Id])[] = [
  ['O', 'E'],
  ['G', 'K'], // what the over-shoulder deducts
  ['B', 'J'], // the shoulder's own line, K on it
  ['C′', 'H′'], // front shoulder less the back neck
  ['D′', 'H′'], // the same plus ¾in
  ['C′', 'G′'], // over-shoulder less G→K
  ['E′', 'I′'], // the chord hollowed ½in at F′
  ['H′', 'K′'], // the opening plus ½in
  ['H′', 'M′'], // the full length plus 1in
];

const MARKINGS: readonly (readonly [Id, Id])[] = [
  ['V′', 'U′'], ['V′', 'VW'], ['U′', 'UW'], ['VW', 'UW'], // the watch welt
  ['R′', 'S′'], ['R′', 'RW'], ['S′', 'SW'], ['RW', 'SW'], // the bottom welt
];

export function draftVincentWaistcoatAnnotations(points: VincentWaistcoatPoints): Annotation[] {
  return buildAnnotations(points, { labelled: LABELLED, guides: GUIDES, sweeps: SWEEPS, markings: MARKINGS });
}
