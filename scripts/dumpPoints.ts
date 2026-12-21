/**
 * A draft's resolved points, for checking against a plate.
 *
 * The bridge between the two halves of every plate check: the draft resolves in
 * TypeScript, the plate is fitted in Python (`scripts/plate.py`) and picked in the
 * browser (`plate.html`). Both want the *same* table of points, so both take it from the
 * registry, at the draft's own worked example, which is what the plate was engraved
 * from — `docs/mistakes.md` §17.
 *
 * Kept apart from `dump-points.ts`, its command line, so the picker's dev server can
 * import it without printing a draft's JSON into the server log on every start.
 */

import { DRAFT_MODULES, getDraftModule } from '../src/draft/modules';

/** A draft's points in its own space, which is y-**UP** from the top line. */
export type DraftPoints = Record<string, { x: number; y: number }>;

/**
 * The short names committed landmark files use in their `draft` field, and the module
 * each one means. A landmark file may also name a module key outright.
 */
export const LANDMARK_ALIASES: Readonly<Record<string, string>> = {
  normal: 'cpg-normal-trousers',
  pleated: 'cpg-pleated-trousers',
  corpulent: 'cpg-corpulent-trousers',
  'plain-top': 'mtoc-plain-top-trousers',
  'pleated-top': 'mtoc-pleated-top-trousers',
  'plus-fours': 'mtoc-plus-fours-trousers',
  waistcoat: 'mtoc-single-breasted-waistcoat',
  'lounge-jacket': 'mtoc-lounge-jacket',
  'reefer-jacket': 'mtoc-reefer-jacket',
  'hacking-jacket': 'mtoc-hacking-jacket',
  'dinner-jacket': 'mtoc-dinner-jacket',
  'single-breasted-blazer': 'mtoc-single-breasted-blazer',
  'morning-coat': 'mtoc-morning-coat',
  'west-end-sb-lounge': 'mtoc-west-end-sb-lounge',
  sleeve: 'mtoc-sleeve',
  'fc-pleated': 'first-course-pleated-trousers',
  'fc-plus-fours': 'first-course-plus-fours-trousers',
  'fc-waistcoat': 'first-course-single-breasted-waistcoat',
  'mtoc2-panel-sleeve': 'mtoc2-panel-jacket-sleeve',
  'naval-cape': 'mtoc2-naval-cape',
  'no1-dress-jacket': 'mtoc2-no1-dress-jacket',
  'tc-db-reefer': 'tc-db-reefer-jacket',
  'vincent-vest': 'vincent-single-breasted-waistcoat',
};

/** Every name `draftPoints` answers to: the module keys, then the landmark-file aliases. */
export const DRAFT_NAMES: readonly string[] = [
  ...DRAFT_MODULES.map((m) => m.key),
  ...Object.keys(LANDMARK_ALIASES),
];

export function draftPoints(which: string): DraftPoints {
  const m = getDraftModule(LANDMARK_ALIASES[which] ?? which);
  return Object.fromEntries(m.points(m.exampleMeasures).map((p) => [p.id, { x: p.at.x, y: p.at.y }]));
}
