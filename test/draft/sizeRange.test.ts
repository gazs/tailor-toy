/**
 * Every draft across its size chart, the way FreeSewing tests every design across a
 * range of bodies: a draft that is only ever run at its example measures can break one
 * size up and nothing says so.
 *
 * Each draft is anchored on its chest (or its seat, for a trouser) at every column of
 * the chart in its own units, MTOC p. 33 for inches and Müller p. 11 for cm, and given
 * the rest of the chart's row at that column through `suggestFromChart`, as the
 * Viewer's suggestion does. Fields the chart has no row for keep the example's value.
 * Drafts that refuse chart suggestions (the corpulent, whose customer no proportionate
 * table describes) and drafts with no chest or seat field (direct-measure systems) are
 * not swept.
 *
 * Two things are asserted:
 *
 * - **No drafted outline crosses itself**, at any size. That is wrong whatever the book.
 * - **Where each draft drafts is frozen** in `RANGES`. A construction that cannot be met
 *   throws (`seams.ts#unsatisfiable`), which is right, but a size range that shrinks or
 *   grows is a change to a settled shape and should be seen. The throws in it are open
 *   work for the tailor (ROADMAP, "Size range").
 */

import { describe, expect, it } from 'vitest';

import { DRAFT_MODULES } from '../../src/draft/modules';
import { SIZE_CHARTS, suggestFromChart } from '../../src/draft/sizeCharts';
import { segmentIntersect } from '../../src/geom/intersect';
import { applyToPath } from '../../src/geom/mat';
import { ring } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';

const ANCHORS = ['chest', 'seat', 'hip', 'waistband'] as const;
const ROW: Record<'in' | 'cm', Record<(typeof ANCHORS)[number], string>> = {
  in: { chest: 'chest', seat: 'seat', hip: 'seat', waistband: 'waist' },
  cm: { chest: 'Cg', seat: 'Hg', hip: 'Hg', waistband: 'Wbg' },
};

/** Crossings of a closed outline with itself, touching at a vertex not counted. */
function selfCrossings(raw: readonly Point[]): Point[] {
  const pts = raw.filter((q, i) => i === 0 || Math.hypot(q.x - raw[i - 1]!.x, q.y - raw[i - 1]!.y) > 1e-9);
  if (Math.hypot(pts[0]!.x - pts.at(-1)!.x, pts[0]!.y - pts.at(-1)!.y) < 1e-9) pts.pop();
  const out: Point[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const ends = [pts[i]!, pts[(i + 1) % n]!, pts[j]!, pts[(j + 1) % n]!];
      const x = segmentIntersect(ends[0]!, ends[1]!, ends[2]!, ends[3]!);
      if (x !== null && !ends.some((q) => Math.hypot(q.x - x.x, q.y - x.y) < 1e-6)) out.push(x);
    }
  }
  return out;
}

interface Swept {
  /** Outcome per chart column, runs of one outcome joined: "30–36 ok, 38–50 throws at 26". */
  readonly range: string;
  readonly crossings: readonly string[];
}

function sweep(key: string): Swept | undefined {
  const mod = DRAFT_MODULES.find((m) => m.key === key)!;
  const unit = mod.units === 'cm' ? 'cm' : 'in';
  const keys = mod.fields.map((f) => f.key);
  const anchor = ANCHORS.find((a) => keys.includes(a));
  if (anchor === undefined || mod.chartSuggestions === false) return undefined;
  const chart = SIZE_CHARTS.find((c) => c.key === (unit === 'cm' ? 'muller' : 'mtoc'))!;
  const outcomes: { at: number; what: string }[] = [];
  const crossings: string[] = [];
  for (const at of chart.rows[ROW[unit][anchor]]!) {
    const suggested = suggestFromChart(chart, anchor, at, unit, keys)?.values ?? {};
    const m = { ...(mod.exampleMeasures as Record<string, number>), ...suggested, [anchor]: at };
    if (mod.validate(m as never).length > 0) {
      outcomes.push({ at, what: 'refused' });
      continue;
    }
    try {
      for (const piece of mod.draft(m as never).pieces) {
        if (selfCrossings(ring(applyToPath(piece.transform, piece.path))).length > 0) crossings.push(`${at} ${piece.label}`);
      }
      outcomes.push({ at, what: 'ok' });
    } catch (e) {
      const to = /stretch to (\S+)/.exec((e as Error).message)?.[1];
      outcomes.push({ at, what: to === undefined ? `throws (${(e as Error).message.split(':')[0]})` : `throws at ${to}` });
    }
  }
  const runs: string[] = [];
  for (let i = 0; i < outcomes.length; ) {
    let j = i;
    while (j + 1 < outcomes.length && outcomes[j + 1]!.what === outcomes[i]!.what) j++;
    const span = i === j ? `${outcomes[i]!.at}` : `${outcomes[i]!.at}–${outcomes[j]!.at}`;
    runs.push(`${span} ${outcomes[i]!.what}`);
    i = j + 1;
  }
  return { range: runs.join(', '), crossings };
}

/** Where each draft drafts, by chest (or seat), chart column by chart column. */
const RANGES: Record<string, string> = {
  'cpg-normal-trousers': '33–50 ok, 52 refused',
  'cpg-pleated-trousers': '33–50 ok, 52 refused',
  'cpg-army-greatcoat': '30–50 ok',
  'cpg-army-no1-jacket': '30–50 ok',
  'cpg-backless-dress-waistcoat': '30–50 ok',
  'cpg-basis-jacket': '30–50 ok',
  'cpg-block-overcoat': '30–50 ok',
  'cpg-breeches-trousers': '33–50 ok, 52 refused',
  'cpg-casual-sports-jacket': '30–50 ok',
  'cpg-clerical-frock-coat': '30–50 ok',
  'cpg-db-chesterfield': '30–50 ok',
  'cpg-db-jacket': '30–50 ok',
  'cpg-db-roll-collar-tuxedo': '30–50 ok',
  'cpg-db-tuxedo': '30–50 ok',
  'cpg-db-ulster': '30–50 ok',
  'cpg-db-waistcoat': '30–50 ok',
  'cpg-deep-scye-raglan': '30–50 ok',
  'cpg-draped-sb-jacket': '30–50 ok',
  'cpg-dress-coat': '30–50 ok',
  'cpg-dress-waistcoat': '30–50 ok',
  'cpg-full-chested-jacket': '30–50 ok',
  'cpg-guards-coat': '30–50 ok',
  'cpg-hunt-frock-coat': '30–50 ok',
  'cpg-hunt-tail-coat': '30–50 ok',
  'cpg-jacket-sleeve': '30–50 ok',
  'cpg-jodhpurs-trousers': '33–50 ok, 52 refused',
  'cpg-mess-jacket': '30–50 ok',
  'cpg-morning-coat': '30–50 ok',
  'cpg-naval-greatcoat': '30–50 ok',
  'cpg-naval-reefer-jacket': '30–50 ok',
  'cpg-overcoat-sleeve': '30–50 ok',
  'cpg-patrol-jacket': '30–50 ok',
  'cpg-pivot-raglan-sleeve': '30–50 ok',
  'cpg-plus-fours-trousers': '33–50 ok, 52 refused',
  'cpg-raf-greatcoat': '30–50 ok',
  'cpg-raf-greatcoat-sleeve': '30–50 ok',
  'cpg-raf-service-jacket': '30–50 ok',
  'cpg-raglan-overcoat': '30–50 ok',
  'cpg-sb-blazer': '30–50 ok',
  'cpg-sb-dinner-jacket': '30–50 ok',
  'cpg-sb-jacket': '30–50 ok',
  'cpg-sb-waistcoat': '30–50 ok',
  'cpg-semi-fitting-hacking-jacket': '30–50 ok',
  'cpg-ski-trousers': '33–52 ok',
  'cpg-split-sac-overcoat': '30–50 ok',
  'cpg-split-sleeve': '30–50 ok',
  'cpg-three-piece-raglan-sleeve': '30–50 ok',
  'cpg-two-piece-raglan-sleeve': '30–50 ok',
  'cpg18-normal-trousers': '33–50 ok, 52 refused',
  'cpg18-pleated-trousers': '33–50 ok, 52 refused',
  'cpg18-sb-jacket': '30–50 ok',
  'cpg19-normal-trousers': '33–50 ok, 52 refused',
  'cpg19-pleated-trousers': '33–50 ok, 52 refused',
  'first-course-lounge-jacket': '30–50 ok',
  'first-course-plain-top-trousers': '33–50 ok, 52 refused',
  'first-course-pleated-trousers': '33–50 ok, 52 refused',
  'first-course-plus-fours-trousers': '33–48 ok, 50 throws at E, 52 refused',
  'first-course-single-breasted-waistcoat': '30–34 throws (frontEdge), 36–40 ok, 42–50 throws (frontEdge)',
  'lab-front-sleeve': '30–50 ok',
  'lab-lounge-jacket': '30–50 ok',
  'lab-sleeve': '30–50 ok',
  'mtoc-db-dinner-jacket': '30–50 ok',
  'mtoc-db-overcoat': '30–32 throws at BS, 34–50 ok',
  'mtoc-dinner-jacket': '30–50 ok',
  'mtoc-hacking-jacket': '30–50 ok',
  'mtoc-lounge-jacket': '30–50 ok',
  'mtoc-evening-dress-coat': '30–50 ok',
  'mtoc-morning-coat': '30–50 ok',
  'mtoc-plain-top-trousers': '33–50 ok, 52 refused',
  'mtoc-pleated-top-trousers': '33–50 ok, 52 refused',
  'mtoc-plus-fours-trousers': '33–44 ok, 46–48 throws at 28, 50 throws at 13, 52 refused',
  'mtoc-reefer-jacket': '30–50 ok',
  'mtoc-shawl-dinner-jacket': '30–50 ok',
  'mtoc-single-breasted-blazer': '30–50 ok',
  'mtoc-single-breasted-waistcoat': '30–32 throws (backScye), 34–50 ok',
  'mtoc-sleeve': '30–50 ok',
  'mtoc-west-end-sb-lounge': '30–50 ok',
  'mtoc-west-end-trousers': '33–52 ok',
  'mtoc2-no1-dress-jacket': '30–50 ok',
  'muller-basic-shirt': '88–128 ok',
  'muller-basic-jacket': '88–128 ok',
  'muller-basic-waistcoat': '88–112 ok, 116–128 refused',
  'muller-dart-trousers': '90–132 ok',
  'muller-no-dart-trousers': '90–132 ok',
  'muller-one-pleat-trousers': '90–132 ok',
  'muller-three-button-jacket': '88–128 ok',
  'muller-two-button-jacket': '88–128 ok',
  'muller-roll-collar-jacket': '88–128 ok',
  'muller-two-piece-sleeve': '88–128 ok',
  'muller-two-pleat-trousers': '90–132 ok',
  'srjm-jacket': '30–50 ok',
  'srjm-sleeve': '30–50 ok',
  'vincent-fly-front-trousers': '33–50 ok, 52 refused',
  'vincent-single-breasted-waistcoat': '30–32 throws (frontEdge), 34–50 ok',
};

describe('every draft across its size chart', () => {
  // One-offs are the tailor's saved documents, which change when they save.
  const swept = DRAFT_MODULES.filter((m) => !m.key.startsWith('oneoff:')).flatMap((m) => {
    const s = sweep(m.key);
    return s === undefined ? [] : [{ key: m.key, ...s }];
  });

  it.each(swept)('$key: no outline crosses itself at any size', ({ crossings }) => {
    expect(crossings).toEqual([]);
  });

  it('drafts over the ranges it drafted over before', () => {
    expect(Object.fromEntries(swept.map((s) => [s.key, s.range]))).toEqual(RANGES);
  });
});
