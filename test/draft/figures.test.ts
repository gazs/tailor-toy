/**
 * The declared-figures mechanism: a shape constant the book does not print is declared on
 * the module, printed by `draft:table`, and moved by the viewer's slider — rather than
 * settled by whoever is drafting, in a loop, alone.
 *
 * What is worth pinning is small and specific. That a figure's `basis` and `why` are
 * filled in is a reading question and no test can answer it. That an override actually
 * reaches the geometry is a wiring question, and wiring is exactly what has silently gone
 * missing here before (`docs/mistakes.md` §25: a draft absent from a hand-kept list
 * compiles, passes, and is simply never checked).
 */

import { describe, expect, it } from 'vitest';

import { DRAFT_MODULES } from '../../src/draft/modules';
import { tuned } from '../../src/draft/figures';
import { LOUNGE_JACKET_FIGURES } from '../../src/draft/mtoc/loungeJacketSeams';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { runLength } from '../../src/geom/arclen';

describe('declared figures', () => {
  it('gives every declared figure a distinct key, a range that contains its value, and a why', () => {
    for (const mod of DRAFT_MODULES) {
      const figures = mod.figures ?? [];
      const keys = new Set(figures.map((f) => f.key));
      expect(keys.size, `${mod.key} has two figures under one key`).toBe(figures.length);
      for (const f of figures) {
        expect(f.min, `${mod.key}/${f.key}`).toBeLessThanOrEqual(f.value);
        expect(f.max, `${mod.key}/${f.key}`).toBeGreaterThanOrEqual(f.value);
        expect(f.step, `${mod.key}/${f.key}`).toBeGreaterThan(0);
        expect(f.why.length, `${mod.key}/${f.key} has no reasoning`).toBeGreaterThan(20);
      }
    }
  });

  it('takes the override when there is one and the committed value when there is not', () => {
    const f = LOUNGE_JACKET_FIGURES[0]!;
    expect(tuned(f, undefined)).toBe(f.value);
    expect(tuned(f, {})).toBe(f.value);
    expect(tuned(f, { [f.key]: f.max })).toBe(f.max);
  });

  it('carries a tuned figure all the way into the drawn edge', () => {
    const m = JACKET_EXAMPLE_MEASURES;
    const shoulder = (t?: Record<string, number>): number => {
      const e = draftJacketPieces(m, t).edges['back shoulder']!;
      return runLength(e.start, e.segments);
    };
    // The seam's LENGTH rather than a sample point: a constant that reached the builder
    // but not the curve would leave every point where it was, and a sample would not
    // notice. A deeper hollow is a longer seam over the same chord.
    expect(shoulder({ backShoulderHollow: 0.07 })).toBeLessThan(shoulder());
    expect(shoulder()).toBeLessThan(shoulder({ backShoulderHollow: 0.13 }));
  });

  it('ignores a key no draft declares', () => {
    const m = JACKET_EXAMPLE_MEASURES;
    const edge = (t?: Record<string, number>): number => {
      const e = draftJacketPieces(m, t).edges['back shoulder']!;
      return runLength(e.start, e.segments);
    };
    expect(edge({ notAFigureOfAnyKind: 99 })).toBeCloseTo(edge(), 10);
  });

  // Every extreme is INDEPENDENT of every other, so this collects rather than stopping at
  // the first. A draft being written declares a dozen figures at once and typically gets
  // several of their windows wrong together; failing on one at a time turns that into one
  // edit-and-rerun round per figure, which is the shape `--sweep` exists to avoid. The
  // sweep reports every window in one pass — so does this.
  it('builds at every declared figure\'s two extremes, so no slider throws in the tailor\'s hands', () => {
    const throws: string[] = [];
    const inert: string[] = [];
    for (const mod of DRAFT_MODULES) {
      for (const f of mod.figures ?? []) {
        // The erect, stooping and stocky adjustments multiply a body
        // alteration. At the neutral example every multiplier gives zero.
        const posture = /^(erect|stoop|stocky)/.exec(f.key)?.[1];
        const m = posture ? { ...mod.exampleMeasures, [posture]: 0.25 } : mod.exampleMeasures;
        let first: string | undefined;
        for (const v of [f.min, f.max]) {
          try {
            const draft = mod.draft(m, { [f.key]: v });
            // Piece ids change every time, even on an identical cut.
            const drawing = JSON.stringify([draft.pieces.map(p => p.path), draft.sewingLines, draft.annotations]);
            if (drawing === first) inert.push(mod.key + '/' + f.key);
            first = drawing;
          } catch (e) {
            throws.push(
              `${mod.key}/${f.key} does not build at ${v}: ${e instanceof Error ? e.message : String(e)}`,
            );
          }
        }
      }
    }
    expect(inert, 'Moving a declared control should change a cut or a marking').toEqual([]);
    expect(
      throws,
      `${throws.length} declared extreme(s) do not build — narrow the range to what ` +
        `\`npm run draft:table -- <key> --sweep\` reports:\n  ${throws.join('\n  ')}`,
    ).toEqual([]);
  });

  it("names every declared figure in the module's open list or its why, so nothing is tunable in silence", () => {
    for (const mod of DRAFT_MODULES) {
      for (const f of mod.figures ?? []) {
        // A `guessed` figure is a question by definition and belongs in `open`; a `read`
        // one carries its case in `why`. Either way the tailor has it in front of them.
        if (f.basis !== 'guessed') continue;
        const said = (mod.open ?? []).join(' ').toLowerCase();
        expect(said, `${mod.key}: ${f.key} is a guess with nothing said about it`).toContain(
          f.label.toLowerCase().split(',')[0]!,
        );
      }
    }
  });
});
