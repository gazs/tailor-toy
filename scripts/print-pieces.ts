/**
 * Print any registered draft full size, as a PDF (`src/view/printSheets.ts`).
 *
 *   npm run print:pieces -- mtoc-lounge-jacket [out.pdf] [--paper a4|letter|a0|sheet]
 *                           [--m chest=40,waist=36]
 *
 * `--paper` defaults to a4: a cover with the test square and the tile map, then the
 * tiles. `sheet` is one page the size of the pattern, for a copyshop or a plotter.
 * `--m` overrides the draft's example measures by field key, in the draft's own units;
 * a draft's own `validate` says no before anything is drawn.
 */

import { writeFileSync } from 'node:fs';

import { DRAFT_MODULES, getDraftModule } from '../src/draft/modules';
import { draftPrintInput, printSheets, type Paper } from '../src/view/printSheets';

declare const process: { argv: readonly string[]; exit(code: number): never };

const argv = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv[i + 1];
};
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1]!.startsWith('--')));

const key = positional[0];
if (key === undefined) {
  console.log('print-pieces: which draft? one of:');
  for (const mod of DRAFT_MODULES) console.log(`  ${mod.key}`);
  process.exit(1);
}
const paper = (flag('--paper') ?? 'a4') as Paper;
if (!['a4', 'letter', 'a0', 'sheet'].includes(paper)) {
  console.log('print-pieces: --paper is a4, letter, a0 or sheet');
  process.exit(1);
}

const mod = getDraftModule(key);
const m: Record<string, unknown> = { ...(mod.exampleMeasures as Record<string, unknown>) };
for (const pair of (flag('--m') ?? '').split(',').filter(Boolean)) {
  const [k, v] = pair.split('=');
  if (k === undefined || !(k in m) || !Number.isFinite(Number(v))) {
    console.log(`print-pieces: ${pair}? the measures are ${mod.fields.map((f) => f.key).join(', ')}`);
    process.exit(1);
  }
  m[k] = Number(v);
}
const problems = mod.validate(m as never);
if (problems.length > 0) {
  console.log(`print-pieces: ${problems.join('; ')}`);
  process.exit(1);
}

const result = printSheets(draftPrintInput(mod, m as never), paper);
const out = positional[1] ?? `/tmp/${key}-${paper}.pdf`;
writeFileSync(out, result.pdf);
console.log(
  `${result.sheets} sheets` +
    (paper === 'sheet' ? '' : ` (cover + ${result.rows}x${result.cols} tiles, ${result.skipped.length} blank left out)`),
);
console.log(`  ${out}`);
