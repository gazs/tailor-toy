/**
 * Print the Double-Breasted Reefer Jacket's interpretation table — MTOC Diagram 16,
 * pp. 98–100.
 *
 * Standalone, like the lounge's. What this one prints that the lounge's does not:
 *
 * - **the variation check** — every point the book says the two drafts share, and the
 *   worst disagreement (which must be zero: the reefer's table IS the lounge's with
 *   the fronts swapped, and `test/draft/reeferJacket.test.ts` pins it);
 * - **the blob readings** — p. 98's stacked fractions are ink blobs in both scans, so
 *   every one is a glyph-shape reading with its corroboration printed beside it;
 * - **the buttons**, which on a double-breasted front are geometry the book states
 *   (5¼in apart, centre button just below the waist) rather than one point.
 *
 *   npm run draft:table:reefer
 */

import { draftJacket, type JacketPoints } from '../src/draft/mtoc/loungeJacket';
import {
  BUTTONS_APART,
  REEFER_POINTS,
  draftReefer,
  reeferButtons,
  reeferGorgeDart,
  type ReeferPointId,
} from '../src/draft/mtoc/reeferJacket';
import { draftReeferPieces, reeferEase, reeferScyeLength } from '../src/draft/mtoc/reeferJacketPieces';
import { asPath, jacketEase } from '../src/draft/mtoc/loungeJacketPieces';
import { reeferGorge } from '../src/draft/mtoc/reeferJacketSeams';
import { jacketBreaksOf } from '../src/draft/mtoc/loungeJacketJoins';
import { JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../src/draft/jacketMeasures';
import { dist } from '../src/draft/bookGeometry';
import { formatInches } from '../src/units';
import { RULE, section, wrap } from './draftTable';

const m: JacketMeasures = JACKET_EXAMPLE_MEASURES;
const { points, d } = draftReefer(m);
const lounge = draftJacket(m).points;
const p = (id: ReeferPointId) => points[id];

console.log('\nTHE DOUBLE-BREASTED REEFER JACKET — interpretation table');
console.log('='.repeat(RULE));
console.log(
  `Measures: the lounge's — ${m.chest}" chest, ${m.waist}" waist, ${m.seat}" seat, ${m.naturalWaist}" natural waist,\n` +
    `          ${m.fullLength}" full length, ${m.xBack}" x-back. "Similar measures may be used and the two scales applied."`,
);
console.log(
  `Derived:  chest scale = ${formatInches(d.chestScale)}   working scale = ${formatInches(d.workingScale)}`,
);
console.log('p. 98: "A little additional length may be an improvement—say, 3/4in to 1in" — style; add it');
console.log('to the full length if wanted. Nothing in the draft hardcodes it.');

section('THE VARIATION CHECK');
console.log('\n  "Construction is exactly the same as that of the lounge jacket draft, with the');
console.log('  exception of the fronts." The table is DERIVED from the lounge\'s (variantDefs), so');
console.log('  shared points cannot drift; the worst shared disagreement printed here is a wiring');
console.log('  check, not a tolerance.\n');
let worst = 0;
let shared = 0;
for (const id of Object.keys(points) as ReeferPointId[]) {
  if (!(id in lounge)) continue;
  if (['35', 'M', '37', 'H', 'LN', 'LP', 'RD'].includes(id)) continue;
  shared += 1;
  const l = lounge[id as keyof JacketPoints];
  worst = Math.max(worst, Math.hypot(p(id).x - l.x, p(id).y - l.y));
}
console.log(`     shared points: ${shared}   worst disagreement with the lounge: ${worst.toExponential(1)}in`);
console.log('     replaced: 35 (the P vertical\'s foot), M and 37 (on the reefer\'s own hem), H (3/4in),');
console.log('     LN and LP (the bold lapel), RD (the square front corner). Dropped: 41, FW, FR.');

section('THE POINTS');
let part = '';
for (const def of REEFER_POINTS) {
  if (def.part !== part) {
    part = def.part;
    console.log(`\n--- ${part.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - part.length))}`);
  }
  const q = p(def.id);
  console.log(`\n  ${String(def.id).padEnd(3)} (${formatInches(q.x).padStart(9)}, ${formatInches(q.y).padStart(9)})`);
  console.log(`      book:    ${wrap(def.book, 80, ' '.repeat(15))}`);
  console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
}

// ---------------------------------------------------------------------------

section('THE BLOB READINGS — p. 98 IS SET SOLID');
console.log('\n  Every stacked fraction on p. 98 is an ink blob in BOTH scans (the plus-fours\' p. 73');
console.log('  again). Each was read by glyph shape against p. 95\'s legible fractions — a "3"');
console.log('  numerator is wide and round, a "1" a thin stem; a "4" denominator keeps its triangle');
console.log('  — and corroborated where anything else had a vote:\n');
console.log('     P from 22 is 3 3/4in          glyph: wide/4    plate draws 3.70in');
console.log('     buttons 5 1/4in to 6in apart  glyph: thin/4    plate rows 2.54-2.63in off the centre line');
console.log('     40 to H 3/4in instead of 1/2  glyph: wide,thin the lounge\'s own text states the 1/2');
console.log('     extra length 3/4in to 1in     glyph: wide      style, not drafted');
console.log('     gorge dart opened about 1/4in glyph: thin/4    plate draws the mouth 0.32in');
console.log('\n  All five are flagged in their records; the tailor has the original book.');

section('AGAINST THE ENGRAVING');
console.log('\n  Diagram 16 measures true like its chapter-mate. Frame: 21->22 is 8in on the shared');
console.log('  construction, drawn 924 px at 600dpi -> 115.6 px/in. The one short span is 20->21,');
console.log('  the same mid-chest compression Diagram 15 shows in the same place.\n');
const drawn: Array<[string, number, number]> = [
  ['21 -> 22  (the frame itself)', p('22').x - p('21').x, 8.0],
  ['20 -> 21  (2 1/4in)', p('21').x - p('20').x, 2.03],
  ['21 -> 36  (1/2in)', p('36').x - p('21').x, 0.56],
  ['21 -> 23  (1/6 working scale + 1/2)', p('23').x - p('21').x, 3.56],
  ['22 -> P   (the overlap, 3 3/4in)', p('P').x - p('22').x, 3.7],
  ['chest line -> waist line', p('1').y - p('2').y, 7.76],
  ['24 -> N   (the collar stand)', p('N').x - p('24').x, 1.3],
  ['24 -> LP  (the peak, forward)', p('LP').x - p('24').x, 7.86],
  ['24 -> LN  (the notch, forward)', p('LN').x - p('24').x, 5.93],
];
console.log('     span                                        drafted      drawn      delta');
for (const [name, got, want] of drawn) {
  const delta = got - want;
  const flag = Math.abs(delta) > 0.4 ? '  <-- OUTSIDE what this plate is worth' : '';
  console.log(
    `     ${name.padEnd(42)} ${formatInches(got).padStart(9)}  ${formatInches(want).padStart(9)}  ` +
      `${(delta >= 0 ? '+' : '') + delta.toFixed(2)}in${flag}`,
  );
}

// ---------------------------------------------------------------------------

section('THE FRONT');
const crease = { from: p('N'), to: p('RF') };
const clen = dist(crease.from, crease.to);
const ux = (crease.to.x - crease.from.x) / clen;
const uy = (crease.to.y - crease.from.y) / clen;
const vx = p('LP').x - crease.from.x;
const vy = p('LP').y - crease.from.y;
const lapelSquare = Math.abs(vx * uy - vy * ux);
console.log('\n  The crease line rolls from N to RF — the front edge at the waist, since the centre');
console.log('  button sits just below the natural waist line and a double-breasted lapel rolls to');
console.log('  its buttoning point.\n');
console.log(`     crease line dx/dy                  ${(-(ux / uy)).toFixed(3).padStart(8)}    drawn: 0.40-0.43`);
console.log(`     lapel width, square to the crease  ${formatInches(lapelSquare).padStart(8)}    drawn: 5.56in — "fairly bold"`);
const buttons = reeferButtons(points);
console.log('\n  Buttons — button-two-show-three, the drafted (button) row; the buttonhole row');
console.log(`  mirrors it ${formatInches(BUTTONS_APART)} across the centre line:`);
for (const [i, b] of buttons.entries()) {
  const name = ['show (flared, above the roll)', 'centre (just below the waist)', 'lower'][i]!;
  console.log(
    `     ${name.padEnd(32)} ${formatInches(p('22').x - b.x).padStart(8)} behind the centre line, y ${formatInches(b.y).padStart(9)}`,
  );
}
const gd = reeferGorgeDart(points, asPath(reeferGorge(points), points['24']));
console.log(
  `\n  The gorge dart, OPENED: mouth ${formatInches(dist(gd.mouthA, gd.mouthB))} on the gorge chord (the book's own maximum),`,
);
console.log(`  tip ${formatInches(dist(gd.mouthA, gd.tip))} away, down toward the chest. The lounge seams the same dart shut.`);

// ---------------------------------------------------------------------------

section('WHAT THE GARMENT MEASURES');
const easeR = reeferEase(m);
const easeL = jacketEase(m);
console.log('\n  The chest and waist machinery is the lounge\'s, so the finished girths are the');
console.log('  lounge\'s to the last decimal — the double-breasted front adds overlap, not girth:\n');
console.log(`     chest, finished   ${formatInches(easeR.chestFinished).padStart(9)}   (lounge ${formatInches(easeL.chestFinished)})   ease ${formatInches(easeR.chestEase)}`);
console.log(`     waist, finished   ${formatInches(easeR.waistFinished).padStart(9)}   (lounge ${formatInches(easeL.waistFinished)})   ease ${formatInches(easeR.waistEase)}`);
const scye = reeferScyeLength(m);
console.log(`     the armhole       ${formatInches(scye.total).padStart(9)}   (back ${formatInches(scye.back)}, front ${formatInches(scye.front)}) — the sleeve's hole, unchanged`);
const { edges } = draftReeferPieces(m);
const breaks = jacketBreaksOf(points as unknown as JacketPoints, edges);
console.log('\n  The corners the scye leaves at the seams it crosses (degrees; the side seam carries');
console.log('  the book\'s own 3/8in of ease and is judged with that in mind, as on the lounge):');
for (const [name, deg] of Object.entries(breaks)) {
  console.log(`     ${name.padEnd(16)} ${deg.toFixed(2).padStart(7)} deg`);
}
console.log('\n  p. 100, NOTE ON WAIST SUPPRESSION: the side-seam suppression at B and 33 "may be');
console.log('  taken as the maximum amount for present-day style" — Diagram 17\'s draped model');
console.log('  reduces it considerably. A reading note on the shared machinery, nothing to draft.');

console.log();
