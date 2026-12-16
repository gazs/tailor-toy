/**
 * Print the sleeve's interpretation table — MTOC Diagram 24, pp. 122–125.
 *
 * What this prints that no other table does: **Section A**, the measurements taken on the
 * coat's own armhole. Every figure in the sleeve comes from there, so a wrong reading in
 * Section A moves the whole draft and shows up nowhere else.
 *
 *   npm run draft:table:sleeve
 */

import { SLEEVE_POINTS, draftSleeve, type SleevePointId } from '../src/draft/mtoc/sleeve';
import { draftSleevePieces, sleeveEase } from '../src/draft/mtoc/sleevePieces';
import { sleeveScye } from '../src/draft/mtoc/sleeveScye';
import { JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../src/draft/jacketMeasures';
import { formatInches } from '../src/units';
import { RULE, section, wrap } from './draftTable';
import { edgeLength } from '../src/geom/arclen';

const m: JacketMeasures = JACKET_EXAMPLE_MEASURES;
const { points } = draftSleeve(m);
const p = (id: SleevePointId) => points[id];

console.log('\nTHE SLEEVE — interpretation table');
console.log('='.repeat(RULE));
console.log(`Measures used: ${m.chest}" chest (the working scale, and the coat this is measured off),`);
console.log(`               ${m.toCuff}" to cuff, ${m.xBack}" x-back. To elbow is not used — 15 takes the scale.`);
console.log('Drafting space is y-UP and the sleeve LIES DOWN: 0 is at the forearm end of the top');
console.log('line, x runs toward the cuff, and the line squared from 0 runs across the sleeve.');

section('SECTION A — WHAT IS MEASURED ON THE COAT');
const s = sleeveScye(m);
console.log('\n  "The method of cutting sleeves shown here is based upon measurements taken in the');
console.log('  scye of the coat." Nothing below is a body measure.\n');
console.log(`     C, the depth-of-scye point (14)     (${formatInches(s.c.x)}, ${formatInches(s.c.y)})`);
console.log(`     D, the chest line (12)              (${formatInches(s.d.x)}, ${formatInches(s.d.y)})`);
console.log(`     B, the back pitch (13)              (${formatInches(s.backPitch.x)}, ${formatInches(s.backPitch.y)})`);
console.log(
  `       ...where the book's rule puts it     (${formatInches(s.backPitchByRule.x)}, ${formatInches(s.backPitchByRule.y)})` +
    `   <- half of C-D less 1in, ${formatInches(Math.abs(s.backPitch.y - s.backPitchByRule.y))} away`,
);
console.log(`     E, the dropped pitch, 3/4in below B (${formatInches(s.droppedPitch.x)}, ${formatInches(s.droppedPitch.y)})`);
console.log(`     A, the front pitch, 3/4in above the chest line (${formatInches(s.frontPitch.x)}, ${formatInches(s.frontPitch.y)})`);
console.log(`\n     C to B                              ${formatInches(s.cToB).padStart(9)}   -> 1 from 0, less 3/4in`);
console.log(`     B to D                              ${formatInches(s.bToD).padStart(9)}   -> 2 from 1, less 3/4in`);
console.log(`     round the scye, B-F-G-A             ${formatInches(s.upperScye).padStart(9)}   -> 2 to 3, less 3/4in`);
console.log(`     round the under part, E-A           ${formatInches(s.underScye).padStart(9)}   -> 16 to 19, direct`);
console.log(`     the whole armhole                   ${formatInches(s.scye).padStart(9)}`);

section('THE POINTS');
let part = '';
for (const def of SLEEVE_POINTS) {
  if (def.part !== part) {
    part = def.part;
    console.log(`\n--- ${part.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - part.length))}`);
  }
  const q = p(def.id);
  console.log(`\n  ${String(def.id).padEnd(3)} (${formatInches(q.x).padStart(9)}, ${formatInches(q.y).padStart(9)})`);
  console.log(`      book:    ${wrap(def.book, 80, ' '.repeat(15))}`);
  console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
}

section('DOES IT FIT THE ARMHOLE?');
const e = sleeveEase(m);
console.log('\n  The check the draft exists for, measured as the tailor asks: both edges A SEAM IN,');
console.log('  and the armhole added up with the side-seam notch overlapping. A hole gets longer a');
console.log('  seam in and a bulge gets shorter, so the cut lines cannot be compared.\n');
console.log(`     the sleevehead, both halves        ${formatInches(e.head).padStart(9)}`);
console.log(`     the coat's armhole                 ${formatInches(e.scye).padStart(9)}`);
console.log(`     fullness to be worked in           ${formatInches(e.ease).padStart(9)}   ${((e.ease / e.scye) * 100).toFixed(1)}%`);
console.log(`        of which over the top           ${formatInches(e.overTheTop).padStart(9)}`);
console.log(`        and under the arm               ${formatInches(e.underTheArm).padStart(9)}`);
console.log('\n  On the drafted lines instead, which is what a ruler on the paper reads:');
console.log(`     head ${formatInches(e.cut.head)}, armhole ${formatInches(e.cut.scye)}, fullness ${formatInches(e.cut.ease)}`);
console.log('\n  How much a sleevehead should hold MTOC does not say. What it does say');
console.log('  is that the under part goes in "plain" — and there is fullness under the arm here,');
console.log('  because the book applies the E-to-A run as a chord. See the source README.');

section('SEAMS THAT GET SEWN TO EACH OTHER');
const edges = draftSleevePieces(m).edges;
const pairs: Array<[string, string, string]> = [
  ['forearm', 'top forearm', 'under forearm'],
  ['hindarm', 'top hindarm', 'under hindarm'],
];
console.log('');
for (const [name, a, b] of pairs) {
  const la = edgeLength(edges[a]!);
  const lb = edgeLength(edges[b]!);
  console.log(
    `     ${name.padEnd(10)}top ${formatInches(la).padStart(9)}   under ${formatInches(lb).padStart(9)}   ` +
      `difference ${(lb - la >= 0 ? '+' : '') + (lb - la).toFixed(3)}in`,
  );
}
console.log('\n  The forearm\'s difference is the book\'s own: "the under-half is represented as being');
console.log('  eased in slightly between the marks".');

console.log(`\n${'='.repeat(RULE)}`);
console.log('Correct a reading and its resolve together, in src/draft/mtoc/sleeve.ts.');
console.log('The source, transcribed verbatim: docs/sources/mtoc/sleeve/\n');
