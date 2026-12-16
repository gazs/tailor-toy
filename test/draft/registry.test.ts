import { describe, expect, it } from 'vitest';
import { DRAFT_MODULES, getDraftModule } from '../../src/draft/modules';
import { ENTRIES } from '../../src/draft/trouserCatalog';
import { NORMAL_TROUSERS_MODULE } from '../../src/draft/cpg/normalTrousersModule';
import { CORPULENT_TROUSERS_MODULE } from '../../src/draft/cpg/corpulentTrousersModule';

describe('the Normal Trousers module', () => {
  it('is registered under its key', () => {
    expect(DRAFT_MODULES).toContain(NORMAL_TROUSERS_MODULE);
    expect(getDraftModule('cpg-normal-trousers')).toBe(NORMAL_TROUSERS_MODULE);
  });

  it('throws for an unknown key', () => {
    expect(() => getDraftModule('nonexistent')).toThrow();
  });
});

describe('the Corpulent Trousers module', () => {
  it('is registered under its key', () => {
    expect(getDraftModule('cpg-corpulent-trousers')).toBe(CORPULENT_TROUSERS_MODULE);
  });

  it('refuses chart suggestions, because a size chart has no disproportion in it', () => {
    // Taking a chart's values would hand this draft a proportional figure —
    // zero corpulency — which collapses C onto 1 and 9 onto 8.
    expect(CORPULENT_TROUSERS_MODULE.chartSuggestions).toBe(false);
  });
});

describe('every registered draft', () => {
  /**
   * The picker groups by `bookTitle` — the string, not the `book` key — so a draft that
   * cites its own book by a different form of words lands in an optgroup of its own and
   * reads as a fifth book. One title per book, and the key is what says which drafts owe
   * each other the same one.
   */
  it('cites each book by one title, whichever draft is doing the citing', () => {
    const titles = new Map<string, Set<string>>();
    for (const m of DRAFT_MODULES) {
      const seen = titles.get(m.source.book) ?? new Set<string>();
      seen.add(m.source.bookTitle);
      titles.set(m.source.book, seen);
    }
    for (const [book, seen] of titles) expect([book, [...seen]]).toEqual([book, [...seen].slice(0, 1)]);
  });

  it.each(DRAFT_MODULES.map((m) => ({ name: m.name, module: m })))(
    'drafts $name from its own example measures, and validates them',
    ({ module }) => {
      expect(module.validate(module.exampleMeasures)).toEqual([]);
      const { pieces, annotations } = module.draft(module.exampleMeasures);
      expect(pieces.length).toBeGreaterThan(0);
      expect(annotations.length).toBeGreaterThan(0);
      expect(module.skeleton(module.exampleMeasures).length).toBeGreaterThan(0);
    },
  );

  /**
   * The joins are asserted over the **trouser** drafts only, and that split is the
   * point.
   *
   * Applied to every registered draft — *"every draft here has both joins"* — this
   * would be a shared check encoding the assumption the next garment exists to
   * break, which is `docs/mistakes.md` §10. The waistcoat has no inseam. The honest
   * shape is the one the corpulent draft forced on `validate`: split the check
   * rather than weaken it, so the trousers keep the guarantee they had and the
   * waistcoat is not quietly excused from one it should have its own version of.
   * It has that version, below.
   */
  it.each(DRAFT_MODULES.filter((m) => m.name.includes('Trousers')).map((m) => ({ name: m.name, module: m })))(
    'gives $name both of a trouser draft\'s joins',
    ({ module }) => {
      const joins = module.joins?.(module.exampleMeasures);
      expect(joins?.inseam).toBeDefined();
      expect(joins?.sideSeam).toBeDefined();
    },
  );

  /**
   * And the waistcoat's three. `sideSeam` is shared with the trousers by name — it is
   * the same seam of the trade — so the two assertions overlap on one join and differ
   * on four, which is the shape of the garments rather than of the code.
   */
  it('gives the waistcoat its own three joins', () => {
    const module = DRAFT_MODULES.find((m) => m.key === 'mtoc-single-breasted-waistcoat')!;
    const joins = module.joins?.(module.exampleMeasures);
    expect(joins?.shoulderSeam).toBeDefined();
    expect(joins?.sideSeam).toBeDefined();
    expect(joins?.centreBackSeam).toBeDefined();
    expect(joins?.inseam).toBeUndefined();
  });

  /**
   * `points()` is what the Inspect tool reads: click a drafted dot, get the book's own
   * instruction. Five modules implement it with a one-liner that zips a point table
   * against that draft's resolved points, and the mistake to guard is a copy-paste that
   * zips the WRONG table — which would not throw, it would just describe the wrong draft.
   *
   * The cross-check against `skeleton()` is what catches that: the skeleton's marks are
   * built from the same draft's resolved points, so if the table came from elsewhere the
   * two id sets part company.
   */
  it.each(DRAFT_MODULES.map((m) => ({ name: m.name, module: m })))(
    'describes every one of $name\'s points, from its own table',
    ({ module }) => {
      const points = module.points(module.exampleMeasures);
      expect(points.length).toBeGreaterThan(10);

      // A one-off's patched points have NO page behind them, and say so with an empty
      // `book` — `oneOff/variation.ts`. Every other point, in every other draft, has one.
      const oneOff = module.key.startsWith('oneoff:');
      for (const p of points) {
        if (!oneOff) expect(p.book.length, `${p.id} carries the book's words`).toBeGreaterThan(0);
        expect(p.reading.length, `${p.id} carries a reading`).toBeGreaterThan(20);
        expect(p.part.length, `${p.id} is grouped`).toBeGreaterThan(0);
        expect(Number.isFinite(p.at.x) && Number.isFinite(p.at.y), `${p.id} resolved`).toBe(true);
      }

      const ids = points.map((p) => p.id);
      expect(new Set(ids).size, 'ids are unique').toBe(ids.length);

      // Every dot the skeleton draws must be a point this table describes. A module
      // wired to another draft's table fails here.
      const marked = module
        .skeleton(module.exampleMeasures)
        .flatMap((a) => (a.kind === 'mark' ? [a.label] : []));
      expect(marked.length).toBeGreaterThan(0);
      expect(marked.filter((label) => !ids.includes(label))).toEqual([]);
    },
  );

  it('gives every module a distinct key', () => {
    const keys = DRAFT_MODULES.map((m) => m.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  /**
   * `trouserCatalog.ts`'s `ENTRIES` is the list `npm run draft:anatomy` and the
   * seat-seam comparison both read, and it is hand-kept — it carries each draft's seat
   * seam builder and join accessors, which the registry does not.
   *
   * A trouser draft left out of it compiles, passes every other suite, and is simply
   * never measured against the figure. That is `docs/mistakes.md` §25's silent
   * non-coverage — the exact hole that hid two wrong seat-seam hollows — so the one
   * cheap thing is to make the omission fail here instead.
   */
  it('measures every registered trouser against the figure', () => {
    // Matched on the example-measures object itself, because that is the only thing the
    // two lists share — `ENTRIES` names its rows in its own words. A new draft that
    // reused another's example object verbatim would slip through; every one so far has
    // its own, since the example is the figure its book page is written for.
    const listed = new Set(ENTRIES.map((e) => e.example));
    const missing = DRAFT_MODULES.filter(
      (m) => /trousers$/.test(m.key) && !listed.has(m.exampleMeasures as never),
    ).map((m) => m.key);
    expect(missing, 'add a row to ENTRIES in src/draft/trouserCatalog.ts').toEqual([]);
  });
});
