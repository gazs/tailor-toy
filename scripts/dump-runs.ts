/**
 * Every piece outline of one registered draft, as polylines in draft space (y UP),
 * for `scripts/curve-match.py` to lay against the plate's own ink.
 *
 *   npx vite-node scripts/dump-runs.ts <draft-key> <out.json>
 *   python3 scripts/curve-match.py <plate>/<image>-frame.json <out.json> --crop overlay.png
 *
 * Any draft the registry knows — a trouser, a coat, a sleeve — off its example
 * measures, which is the whole outline overlay of docs/reading-tailoring-drafts.md
 * §6 method 11 in two commands. The CUT line, because the English books draft cut
 * lines and the plates draw them. Pieces come back in world space (y down); the
 * flip here is the same one `scripts/anatomy.ts#outline` applies.
 */

import { writeFileSync } from 'node:fs';
import { flatten } from '../src/geom/path';
import { applyToPath } from '../src/geom/mat';
import { DRAFT_MODULES, getDraftModule } from '../src/draft/modules';

declare const process: { argv: readonly string[]; exit(code: number): never };

const [key, out] = process.argv.slice(2);
if (key === undefined || out === undefined) {
  console.log('usage: dump-runs.ts <draft-key> <out.json>   one of:');
  for (const mod of DRAFT_MODULES) console.log(`  ${mod.key}`);
  process.exit(1);
}
const mod = getDraftModule(key);
const { pieces } = mod.draft(mod.exampleMeasures);
const rings = Object.fromEntries(
  pieces.map((piece) => [
    piece.label ?? piece.id,
    flatten(applyToPath(piece.transform, piece.path)).map((p) => [p.x, -p.y]),
  ]),
);
writeFileSync(out, JSON.stringify({ key, unit: mod.units ?? 'in', rings }));
console.log(`${key}: ${Object.keys(rings).join(', ')} -> ${out}`);
