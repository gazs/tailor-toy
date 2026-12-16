/**
 * The one-off endpoints' TypeScript half, loaded by `scripts/oneOff.mjs` through Vite's
 * `ssrLoadModule` so that it can reach the draft modules the way `dumpPoints.ts` does.
 *
 * `check` is the gate a document passes before it is saved or handed back from the model:
 * it has to resolve, validate AND draw at the base's example measures — validated is not
 * drawable. `context` is what the model is told about a base: its points with the book's
 * words, its edge names, its walks, the styles written for it, and the language.
 */

import { DRAFT_MODULES, getDraftModule } from '../src/draft/modules';
import { assemble } from '../src/draft/oneOff/assemble';
import { baseOf, BASES } from '../src/draft/oneOff/bases';
import { oneOffModule, resolveVariation } from '../src/draft/oneOff/module';
import { STYLES } from '../src/draft/oneOff/styles';
import type { Variation } from '../src/draft/oneOff/variation';

export function check(doc: Variation): { problems: string[] } {
  const { module, problems } = oneOffModule(doc);
  if (module === undefined) return { problems };
  try {
    module.draft(module.exampleMeasures);
    module.joins?.(module.exampleMeasures);
  } catch (e) {
    return { problems: [`the document will not draw: ${(e as Error).message}`] };
  }
  return { problems: [] };
}

export function context(baseKey: string): Record<string, unknown> {
  const base = baseOf(baseKey);
  if (base === undefined) throw new Error(`"${baseKey}" is not a base — the bases are ${BASES.map((b) => b.key).join(', ')}`);
  const mod = getDraftModule(baseKey);
  const a = assemble(base, null, mod.exampleMeasures);
  const styles = Object.entries(STYLES).filter(([, f]) => f.family === base.family);
  return {
    base: baseKey,
    name: mod.name,
    units: mod.units ?? 'in',
    measures: mod.fields.map((f) => `${f.key}: ${f.label} — ${f.hint}`),
    derived: Object.keys(base.derive(mod.exampleMeasures) as object),
    figures: base.figures.map((f) => `${f.key} = ${f.value}${f.unit} (${f.basis}): ${f.label}`),
    points: a.described.map((p) => `${p.id} [${p.part}] at (${p.at.x.toFixed(2)}, ${p.at.y.toFixed(2)}) — book: ${p.book} — reading: ${p.reading}`),
    edges: Object.keys(a.edges),
    walks: base.walks,
    lapel: base.lapel ?? null,
    joins: Object.keys(a.joins),
    styles: Object.fromEntries(styles),
    drafts: DRAFT_MODULES.map((m) => m.key),
  };
}

/** The document with its styles merged in — what the model should see as the starting point. */
export function merged(doc: Variation): Variation {
  return resolveVariation(doc).doc;
}
