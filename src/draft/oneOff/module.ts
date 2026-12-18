/**
 * A one-off as a `DraftModule`, so that it gets everything a registered draft gets —
 * the inspector, the figures sliders, the plate overlay through the base's plate,
 * `render:pieces`, `draft:table` — for nothing.
 */

import { sewingLinesOf } from '../allowances';
import type { DraftModule } from '../registry';
import { assemble } from './assemble';
import type { AnyBase } from './base';
import { BASES, baseOf } from './bases';
import { STYLES } from './styles';
import { mergeVariation, validateVariation, type Variation } from './variation';

/** The document with its style fragments merged in, and every complaint about it. */
export function resolveVariation(v: Variation): { doc: Variation; base: AnyBase | undefined; problems: string[] } {
  const base = baseOf(v.base);
  if (base === undefined) return { doc: v, base, problems: [`"${v.base}" is not a draft a one-off can be built over — the bases are ${BASES.map((b) => b.key).join(', ')}`] };
  let doc: Variation = { base: v.base, name: v.name };
  const problems: string[] = [];
  for (const name of v.styles ?? []) {
    const style = STYLES[name];
    if (style === undefined) problems.push(`no style called "${name}" — the styles are ${Object.keys(STYLES).join(', ')}`);
    else if (style.family !== base.family) problems.push(`style "${name}" is written for the ${style.family} family and ${v.base} is ${base.family}`);
    else doc = mergeVariation(doc, style);
  }
  doc = mergeVariation(doc, v);
  problems.push(
    ...validateVariation(doc, {
      points: base.points.map((d) => d.id),
      edges: Object.keys(base.edges(resolveExample(base), undefined)),
      pieces: Object.keys(base.walks),
    }),
  );
  return { doc, base, problems };
}

/** The base's edge names need a resolved table to enumerate; the example measures serve. */
function resolveExample(base: AnyBase): Record<string, { x: number; y: number }> {
  const mod = baseModule(base);
  return assemble(base, null, mod.exampleMeasures).points;
}

/**
 * The key a one-off is registered under: the base's, and a short hash of the document,
 * so the same document is the same draft wherever it is opened from.
 */
export function oneOffKey(v: Variation): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(v)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return `oneoff:${v.base}:${h.toString(16).padStart(8, '0')}`;
}

const BASE_MODULES = new Map<string, DraftModule<unknown>>();

/** Registered by `modules.ts`, which owns the list; `module.ts` cannot import it without a cycle. */
export function registerBaseModule(mod: DraftModule<unknown>): void {
  BASE_MODULES.set(mod.key, mod);
}

function baseModule(base: AnyBase): DraftModule<unknown> {
  const mod = BASE_MODULES.get(base.key);
  if (mod === undefined) throw new Error(`no registered module for base ${base.key}`);
  return mod;
}

/** Build the module, or say what is wrong with the document. Throws only on a bad base. */
export function oneOffModule(v: Variation, key = oneOffKey(v)): { module?: DraftModule<unknown>; problems: string[] } {
  const { doc, base, problems } = resolveVariation(v);
  if (base === undefined || problems.length > 0) return { problems };
  const mod = baseModule(base);
  const example = assemble(base, doc, mod.exampleMeasures);
  const patched = [
    // Every figure the document declares is a guess of somebody's, listed for the tailor by
    // its label — the rule `test/draft/figures.test.ts` holds every draft to.
    ...(doc.figures ?? []).map((f) => `${f.label} (${f.basis}, ${f.value}${f.unit}): ${f.why}`),
    ...(doc.points?.drop ?? []).map((id) => `point ${id} is dropped`),
    ...(doc.points?.replace ?? []).map((d) => `point ${d.id} is this document's, no page behind it: ${d.reading}`),
    ...Object.values(doc.points?.insertAfter ?? {}).flat().map((d) => `point ${d.id} is this document's, no page behind it: ${d.reading}`),
    ...Object.keys(doc.edges?.set ?? {}).map((e) => `the ${e} is drawn by this document`),
  ];
  const module: DraftModule<unknown> = {
    key,
    name: `${v.name} — over ${mod.name}`,
    source: { ...mod.source, at: `one-off over ${mod.source.at}` },
    note: `A one-off over ${mod.name}: ${v.name}`,
    ...(mod.units ? { units: mod.units } : {}),
    fields: mod.fields,
    exampleMeasures: mod.exampleMeasures,
    validate: (m) => mod.validate(m),
    figures: [...base.figures.filter(f => !doc.replacedFigures?.includes(f.key)), ...(doc.figures ?? [])],
    open: [...patched, ...(doc.notes ?? []), ...example.notes, ...(mod.open ?? [])],
    draft: (m, tuning) => {
      const a = assemble(base, doc, m, tuning);
      return { pieces: a.pieces, annotations: a.annotations, sewingLines: sewingLinesOf(a.rings) };
    },
    skeleton: (m) => assemble(base, doc, m).annotations,
    points: (m) => assemble(base, doc, m).described,
    joins: (m) => assemble(base, doc, m).joins,
    ...(example.lapel ? { lapel: (m) => assemble(base, doc, m).lapel! } : {}),
  };
  return { module, problems: [] };
}
