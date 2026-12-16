/**
 * Every draft at its book example with **one measure at a time** moved 5% and 10% either
 * way: a customer who differs from the size chart in one place, a long back or a big seat
 * on a small chest. `sizeRange.test.ts` moves every measure together along the chart and
 * skips the direct-measure drafts; this covers both.
 *
 * Signed fields (an alteration for the figure, nought on the example) are left alone.
 * A set the draft's own `validate` refuses is not a failure. Where a construction cannot
 * be met the draft throws, which is right, and **which cases throw is frozen** in `FAILS`:
 * one that starts or stops throwing is a change to a settled shape and should be seen. The
 * throws are open work (ROADMAP, "One measure at a time").
 */

import { describe, expect, it } from 'vitest';

import { DRAFT_MODULES } from '../../src/draft/modules';

const FACTORS = [0.9, 0.95, 1.05, 1.1] as const;

function throwing(key: string): string[] {
  const mod = DRAFT_MODULES.find((m) => m.key === key)!;
  const example = mod.exampleMeasures as Record<string, number>;
  const out: string[] = [];
  for (const field of mod.fields) {
    const value = example[field.key];
    if (field.signed === true || typeof value !== 'number' || value === 0) continue;
    for (const k of FACTORS) {
      const m = { ...example, [field.key]: value * k };
      if (mod.validate(m as never).length > 0) continue;
      try {
        mod.draft(m as never);
      } catch {
        out.push(`${field.key}×${k}`);
      }
    }
  }
  return out;
}

/** The cases that cannot be drafted, by draft. A draft not listed drafts every case. */
const FAILS: Record<string, string> = {
  'first-course-single-breasted-waistcoat': 'chest×0.9 chest×0.95 chest×1.1 acrossBack×0.9 acrossBack×1.1 opening×1.05 opening×1.1',
  'mtoc-db-overcoat': 'chest×0.9',
  'mtoc-morning-coat': 'chest×0.9 chest×1.05 chest×1.1 xBack×1.1',
  'mtoc-plain-top-trousers': 'sideseam×0.9 leg×1.1',
  'mtoc2-panel-jacket-sleeve': 'halfBack×0.9 halfBack×0.95 halfBack×1.1',
  'mtoc2-sb-panel-jacket': 'halfBack×0.9 halfBack×0.95 halfBack×1.1',
  'srjm-jacket': 'scyeDepth×0.9 scyeDepth×0.95',
  'srjm-sleeve': 'scyeDepth×0.9 scyeDepth×0.95',
  'vincent-lounge-jacket': 'scyeDepth×1.05 scyeDepth×1.1 frontShoulder×1.05 frontShoulder×1.1 overShoulder×0.9 overShoulder×0.95 overShoulder×1.1 xChest×0.9',
  'vincent-single-breasted-waistcoat': 'waist×0.9 opening×0.9 opening×1.1 frontShoulder×1.1',
  'vincent-sleeve':
    'breast×0.9 breast×0.95 breast×1.05 breast×1.1 waist×0.9 waist×0.95 scyeDepth×0.9 scyeDepth×0.95 scyeDepth×1.05 scyeDepth×1.1 xBack×0.9 xBack×0.95 frontShoulder×1.05 frontShoulder×1.1 overShoulder×0.9 overShoulder×0.95 overShoulder×1.1 xChest×0.9 xChest×0.95',
};

describe('every draft with one measure moved at a time', () => {
  it('fails on the same cases it failed on before', () => {
    // One-offs are the tailor's saved documents, which change when they save.
    const found = Object.fromEntries(
      DRAFT_MODULES.filter((m) => !m.key.startsWith('oneoff:'))
        .map((m) => [m.key, throwing(m.key).join(' ')] as const)
        .filter(([, f]) => f !== ''),
    );
    expect(found).toEqual(FAILS);
  });
});
