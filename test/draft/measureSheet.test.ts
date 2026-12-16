import { describe, expect, it } from 'vitest';

import { readSheet, sheetFileName, type MeasureSheet } from '../../src/draft/measureSheet';
import { DRAFT_MODULES, getDraftModule } from '../../src/draft/modules';

const lookup = (s: MeasureSheet) => DRAFT_MODULES.find((m) => m.key === s.draft);
const lounge = getDraftModule('mtoc-lounge-jacket');

const sheet = (over: Partial<MeasureSheet> = {}): MeasureSheet => ({
  kind: 'measure-sheet',
  version: 1,
  customer: 'J. Smith',
  taken: '2026-11-03',
  draft: 'mtoc-lounge-jacket',
  units: 'in',
  measures: { ...(lounge.exampleMeasures as Record<string, number>), chest: 40 },
  figures: {},
  notes: 'stoops a little',
  ...over,
});

describe('measure sheet', () => {
  it('comes back as it went out', () => {
    const out = sheet();
    const read = readSheet(JSON.parse(JSON.stringify(out)), lookup);
    expect(read.ok && read.sheet).toEqual(out);
    expect(read.ok && read.measures.chest).toBe(40);
    expect(read.ok && read.warnings).toEqual([]);
  });

  it("fills a measure the sheet lacks from the book's example, and says which", () => {
    const read = readSheet(sheet({ measures: { chest: 40 } }), lookup);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.measures).toEqual({ ...(lounge.exampleMeasures as Record<string, number>), chest: 40 });
    expect(read.warnings[0]).toContain('waist');
  });

  it('leaves out what is not the draft’s, and says so', () => {
    const read = readSheet(sheet({ measures: { ...sheet().measures, knee: 21 }, figures: { nope: 1 } }), lookup);
    expect(read.ok && read.warnings).toEqual(['not this draft\'s, left out: knee, nope']);
    expect(read.ok && read.sheet.figures).toEqual({});
  });

  it('refuses a sheet in the other unit, an unknown draft, measures the draft refuses, and other files', () => {
    expect(readSheet(sheet({ units: 'cm' }), lookup).ok).toBe(false);
    expect(readSheet(sheet({ draft: 'no-such-draft' }), lookup).ok).toBe(false);
    expect(readSheet(sheet({ measures: { ...sheet().measures, chest: -1 } }), lookup).ok).toBe(false);
    expect(readSheet({ kind: 'something-else' }, lookup).ok).toBe(false);
  });

  it('names the file after the customer, the draft and the day', () => {
    expect(sheetFileName(sheet())).toBe('j-smith-mtoc-lounge-jacket-2026-11-03.json');
    expect(sheetFileName(sheet({ customer: '' }))).toBe('customer-mtoc-lounge-jacket-2026-11-03.json');
  });
});
