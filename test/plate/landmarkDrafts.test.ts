/**
 * Every local landmark file names a draft the picker can load points for — the
 * file's `draft` key is a registered module's key or one of `LANDMARK_ALIASES`.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { draftPoints } from '../../scripts/dumpPoints';

// Reference extracts are local in the public checkout. Include all available
// landmark files, even when the corresponding scans are ignored by Git.
const FILES = readdirSync('docs/sources', { recursive: true, encoding: 'utf8' })
  .filter(f => /landmarks[^/]*\.json$/.test(f))
  .map(f => 'docs/sources/' + f);

describe('local landmark files', () => {
  it('are found', () => expect(FILES.length).toBeGreaterThan(0));

  it.each(FILES)('%s names a registered draft', (file) => {
    const { draft } = JSON.parse(readFileSync(file, 'utf8')) as { draft?: string };
    expect(draft).toBeDefined();
    expect(Object.keys(draftPoints(draft!)).length).toBeGreaterThan(0);
  });
});
