/**
 * The picker writes `landmarks.json` back; this is what it must not lose doing it.
 *
 * The file's own `_comment` says what it is for: *identifying which drawn dot is which
 * numbered point is the error-prone half of calibrating a plate … a reviewable file is
 * the difference between that being visible and being buried.* A writer that dropped
 * the notes, or reordered the landmarks, or exploded each one over six lines, would
 * take the reviewability away while leaving the data intact — and nothing else in the
 * repo would notice.
 *
 * Three properties, then: nothing is lost, the order survives, and it stays one line
 * per landmark. The order matters more than it looks: `JSON.parse` renumbers
 * integer-like keys, so `0, 7, 1, 2, …` comes back as `0, 1, 2, 7, …` unless the order
 * is carried separately — and the committed order is the one that keeps each
 * confusable pair adjacent (12 beside 24, 3 beside A, 22 beside 23).
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error - plain .mjs; the plugin is node-side and the repo has no @types/node.
import { formatLandmarkDoc, landmarkOrder } from '../../scripts/platePicker.mjs';

const DOC = 'docs/sources/mtoc/single-breasted-waistcoat/landmarks.json';

const format = formatLandmarkDoc as (doc: unknown, order: string[]) => string;
const order = landmarkOrder as (text: string) => string[];

describe('writing a landmark file back', () => {
  const original = readFileSync(DOC, 'utf8');
  const rewritten = format(JSON.parse(original), order(original));

  it('loses nothing — every landmark, note and comment survives the round trip', () => {
    expect(JSON.parse(rewritten)).toEqual(JSON.parse(original));
  });

  it('keeps the file’s own order, which JSON.parse does not', () => {
    expect(order(rewritten)).toEqual(order(original));
    // The property that would silently break: parsing alone reorders the numbers.
    expect(Object.keys(JSON.parse(original).landmarks)).not.toEqual(order(original));
  });

  it('keeps one line per landmark, so the next diff is still readable', () => {
    const block = rewritten.split('"landmarks": {')[1]?.split('\n  }')[0] ?? '';
    expect(block.trim().split('\n')).toHaveLength(order(original).length);
  });
});
