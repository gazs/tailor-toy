import { describe, expect, it } from 'vitest';
import { draftInHash } from '../src/pages';

/**
 * The hash is the one place a draft key arrives from outside the program — typed, pasted, or
 * left over from a draft that has since been renamed — and `getDraftModule` throws on a key it
 * does not know. So the parse validates, and a URL naming nothing this app has opens the first
 * draft rather than a stack trace.
 */
describe('draftInHash', () => {
  const keys = ['cpg-normal-trousers', 'mtoc-morning-coat'];

  it('reads the draft a URL names', () => {
    expect(draftInHash('#mtoc-morning-coat', keys, keys[0]!)).toBe('mtoc-morning-coat');
  });

  it('falls back where the URL names nothing, or nothing this app has', () => {
    expect(draftInHash('', keys, keys[0]!)).toBe('cpg-normal-trousers');
    expect(draftInHash('#', keys, keys[0]!)).toBe('cpg-normal-trousers');
    expect(draftInHash('#no-such-draft', keys, keys[0]!)).toBe('cpg-normal-trousers');
  });
});
