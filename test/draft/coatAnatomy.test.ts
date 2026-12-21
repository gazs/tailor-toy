/**
 * What every coat is held to, whichever book it came from — `coatCatalog.ts`'s list,
 * walked once.
 *
 * Four things, all of them what a tailor knows before opening a book:
 *
 * - the edges sewn to each other are the same length, except where the book says
 *   otherwise and the catalog quotes it — and the shoulder pair is never equal: the
 *   back is the longer, by the ease the tailor says every shoulder must have;
 * - the armhole turns at each seam by the corner the draft declares, and no other — a
 *   corner that moves is a change to the armhole nobody asked for;
 * - each stretch of the armhole bends one way, end to end. The tailor's shaper holds one
 *   curvature sign over its whole edge (`docs/reading-tailoring-drafts.md` §6.14), and
 *   an armhole that changes its mind is one that will not take a sleeve;
 * - a coat has a lapel. The one that does not carries the book's sentence for it.
 *
 * Every figure in the catalog that is not the book's is what the draft measured on the
 * day it was written down, with `why` saying so — this suite freezes; it does not fix.
 * `docs/mistakes.md` §29 is why the first one exists (an unequal seam pair was invisible
 * to every other check), and §56 the last (a generic rule waived by editing its
 * exception list, when the page's silence was not the plate's).
 */

import { describe, expect, it } from 'vitest';
import { ENTRIES, OUTLINE_COATS, isCoat, pairLength, type CoatEntry } from '../../src/draft/coatCatalog';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { breakAcross } from '../../src/draft/joins';
import { cubicCurvature } from '../../src/geom/bezier';
import { segmentStart } from '../../src/geom/path';
import type { Path } from '../../src/geom/types';

/** Signed curvature sampled along every cubic of an open run; ruled stretches contribute nothing. */
function curvatures(path: Path): number[] {
  const out: number[] = [];
  path.segments.forEach((seg, i) => {
    if (seg.kind !== 'cubic') return;
    const c = { p0: segmentStart(path, i), c1: seg.c1, c2: seg.c2, p3: seg.to };
    for (let k = 0; k <= 20; k++) out.push(cubicCurvature(c, k / 20));
  });
  return out;
}

/** A pair's tolerance: a twentieth of an inch, or its metric cousin. */
const slack = (e: CoatEntry): number => (e.unit === 'cm' ? 0.15 : 0.05);

describe.each(ENTRIES.map((e) => [e.name, e] as const))('%s', (_name, e) => {
  const built = e.build();
  const set = e.joinSet(built.points, built.edges);

  it('names armhole edges that exist', () => {
    for (const name of e.armhole) expect(built.edges[name], name).toBeDefined();
  });

  it('drafts the back shoulder longer than the forepart\'s — "shoulder seams must have ease"', () => {
    const shoulder = e.pairs[0]!;
    expect(shoulder.a).toMatch(/back shoulder/);
    expect(pairLength(built.edges, shoulder.a) - pairLength(built.edges, shoulder.b)).toBeGreaterThan(0.05);
  });

  for (const pair of e.pairs) {
    it(`sews ${pair.a} to ${pair.b}: ${pair.allow === 0 ? 'the same length' : `${pair.allow > 0 ? pair.a : pair.b} longer by ${Math.abs(pair.allow)}${e.unit}`}`, () => {
      const diff = pairLength(built.edges, pair.a) - pairLength(built.edges, pair.b);
      expect(diff, pair.why).toBeCloseTo(pair.allow, slack(e) < 0.1 ? 1 : 0);
      expect(Math.abs(diff - pair.allow), pair.why).toBeLessThan(slack(e));
    });
  }

  for (const b of e.breaks) {
    it(`turns the armhole ${b.deg}° at the ${b.join}`, () => {
      const join = set[b.join];
      expect(join, b.join).toBeDefined();
      const deg = breakAcross(join!.crossing.arriving, join!.crossing.leaving, e.sewnAlong(join));
      expect(Math.abs(deg - b.deg), b.why).toBeLessThan(0.5);
    });
  }

  for (const name of e.armhole) {
    it(`bends the ${name} one way from end to end`, () => {
      const ks = curvatures(built.edges[name]!);
      // Noise floor: a fair curve reads a few thousandths the wrong way at a flat end.
      const floor = 0.01 * (e.unit === 'cm' ? 1 / 2.54 : 1);
      const signs = new Set(ks.filter((k) => Math.abs(k) > floor).map(Math.sign));
      const declared = e.inflects?.[name];
      if (declared === undefined) expect([...signs].length, `${name} inflects`).toBeLessThanOrEqual(1);
      // A declared inflection is a finding on the tailor's list; it must still be there,
      // or the row is stale.
      else expect([...signs].length, `${name} no longer inflects — drop the row: ${declared}`).toBe(2);
    });
  }

  it(typeof e.lapel === 'string' ? `cuts a ${e.lapel} lapel` : 'has no lapel, and says why', () => {
    if (typeof e.lapel === 'string') expect(built.lapel).toBeDefined();
    else {
      expect(built.lapel).toBeUndefined();
      expect(e.lapel.none.length).toBeGreaterThan(20);
    }
  });
});

describe('the catalog and the registry agree', () => {
  it('lists every registered coat, and nothing else', () => {
    // A saved one-off is a coat over a catalogued coat, not a row of its own.
    const coats = DRAFT_MODULES.filter((m) => isCoat(m.key) && !m.key.startsWith('oneoff:')).map((m) => m.key);
    expect([...ENTRIES, ...OUTLINE_COATS].map((e) => e.key).sort()).toEqual(coats.sort());
  });

  it.each(OUTLINE_COATS)('$key drafts every named panel and responds to chest changes', (row) => {
    const mod = DRAFT_MODULES.find(m => m.key === row.key)!;
    const pieces = mod.draft(mod.exampleMeasures).pieces;
    expect(pieces.map(piece => piece.label)).toEqual(row.pieces);
    const changed = mod.draft({ ...mod.exampleMeasures, chest: mod.exampleMeasures.chest + 0.5 });
    expect(changed.pieces.map(p => p.path)).not.toEqual(pieces.map(p => p.path));
    expect(mod.open?.length).toBeGreaterThan(0);
  });

  /**
   * Derived from the catalog, so a coat drafted tomorrow is held to this without an edit
   * here — and one that forgets its lapel fails by name. The exception is not a key on a
   * list but a row whose `lapel` carries the book's own reason; a page that merely does
   * not mention one is not that (`docs/mistakes.md` §56).
   */
  it('every coat with a lapel declares it to the registry, and nothing else does', () => {
    const declaring = DRAFT_MODULES.filter((m) => m.lapel !== undefined && !m.key.startsWith('oneoff:')).map((m) => m.key);
    const expected = ENTRIES.filter((e) => typeof e.lapel === 'string').map((e) => e.key);
    expect(declaring.sort()).toEqual(expected.sort());
  });
});
