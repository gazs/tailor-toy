/**
 * Every committed landmark file names a draft the picker can load points for — the
 * file's `draft` key is a registered module's key or one of `LANDMARK_ALIASES`.
 */

import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { draftPoints } from '../../scripts/dumpPoints';

const FILES = execFileSync('git', ['ls-files', 'docs/sources'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => /landmarks[^/]*\.json$/.test(f));

describe('committed landmark files', () => {
  it('are found', () => expect(FILES.length).toBeGreaterThan(0));

  it.each(FILES)('%s names a registered draft', (file) => {
    const { draft } = JSON.parse(readFileSync(file, 'utf8')) as { draft?: string };
    expect(draft).toBeDefined();
    expect(Object.keys(draftPoints(draft!)).length).toBeGreaterThan(0);
  });
});
