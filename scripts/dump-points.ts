/**
 * Dump a draft's resolved points as JSON, for `scripts/plate.py`.
 *
 * The command line only; the table itself is `dumpPoints.ts`, which the picker's dev
 * server imports directly. Small on purpose — it exists so the overlay does not need a
 * second, drifting copy of the point table.
 *
 *   npx vite-node scripts/dump-points.ts waistcoat > /tmp/points.json
 *   python3 scripts/plate.py overlay \
 *     docs/sources/mtoc/single-breasted-waistcoat/landmarks.json /tmp/points.json out.png
 */

import { draftPoints } from './dumpPoints';

// The repo has no @types/node, and the other scripts take no arguments either, so
// rather than pull a dependency in for one line: declare what is actually used.
declare const process: { argv: readonly string[] };

console.log(JSON.stringify(draftPoints(process.argv[2] ?? 'waistcoat')));
