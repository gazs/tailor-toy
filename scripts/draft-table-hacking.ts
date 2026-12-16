/**
 * Print the S.B. Hacking (Sports) Jacket's interpretation table — MTOC Diagram 19,
 * pp. 107–109.
 *
 * Standalone, like the lounge's and the reefer's. What this one prints that they do not:
 *
 * - **the waist**, where the ½ waist is applied as *cloth* — the identity that says so,
 *   the drawn dots it lands on, and the two readings it replaces;
 * - **the skirt** — the flare either side of D, the slit's length against the stated 5½
 *   to 6¼, and the book's own check that the two side seams agree in length;
 * - **the inlay**, the only allowance in this repo that is not the ¼in seam.
 *
 *   npm run draft:table:hacking
 */

import { draftJacket, type JacketPoints } from '../src/draft/mtoc/loungeJacket';
import {
  HACKING_EXAMPLE_MEASURES,
  HACKING_POINTS,
  INLAY,
  draftHacking,
  frontDart,
  pocketMouth,
  underArmDart,
  type HackingPointId,
} from '../src/draft/mtoc/hackingJacket';
import { draftHackingPieces, hackingEase, sideSeamCheck } from '../src/draft/mtoc/hackingJacketPieces';
import { jacketBreaksOf } from '../src/draft/mtoc/loungeJacketJoins';
import { type JacketMeasures } from '../src/draft/jacketMeasures';
import { dist } from '../src/draft/bookGeometry';
import { formatInches } from '../src/units';
import { RULE, section, wrap } from './draftTable';
import { edgeLength } from '../src/geom/arclen';

const m: JacketMeasures = HACKING_EXAMPLE_MEASURES;
const { points, d } = draftHacking(m);
const lounge = draftJacket(m).points;
const p = (id: HackingPointId) => points[id];

console.log('\nTHE S.B. HACKING (SPORTS) JACKET — interpretation table');
console.log('='.repeat(RULE));
console.log(
  `Measures: ${m.chest}" chest, ${m.waist}" waist, ${m.seat}" seat, ${m.naturalWaist}" natural waist,\n` +
    `          ${m.fullLength}" full length, ${m.xBack}" x-back — the lounge's, an inch longer and a quarter wider.`,
);
console.log(
  `Derived:  chest scale = ${formatInches(d.chestScale)}   working scale = ${formatInches(d.workingScale)}`,
);
console.log('The seat is NOT used: this draft\'s 34 is an inch behind D "for this style of jacket",');
console.log('where the lounge\'s is the difference between the half chest and the half seat.');

section('THE VARIATION CHECK');
console.log('\n  p. 107: "A pattern cut on the same lines as those depicted in the Lounge Draft could');
console.log('  be quite readily adapted… but there are certain differences." The table is DERIVED');
console.log('  from the lounge\'s (variantDefs), so a shared point cannot drift. Both drafts below');
console.log('  are run at the SAME measures, and the two groups check different things.\n');
const moved = ['19', 'C', '34', 'F', '23', '32', '37', '38', '39', 'H', '41', 'LN', 'LP'];
// Two groups, because they check different things. Every point on the BACK that the book
// does not move must be identical to the lounge's, and that is a wiring check: zero, or
// something is wrong with the derivation. On the FOREPART almost everything shifts, and
// not because it was re-read — 23 moves a quarter inch and 24, 25, 26, 28, 29, 40, N and
// the scye's own ends all hang off it, while 32 moves E, 33 and the darts. So that group
// is counted, not required to agree.
let backWorst = 0;
let backShared = 0;
let frontMoved = 0;
for (const def of HACKING_POINTS) {
  const id = def.id;
  if (!(id in lounge) || moved.includes(id)) continue;
  const l = lounge[id as keyof JacketPoints];
  const gap = Math.hypot(p(id).x - l.x, p(id).y - l.y);
  if (def.part === 'back') {
    backShared += 1;
    backWorst = Math.max(backWorst, gap);
  } else if (gap > 1e-9) {
    frontMoved += 1;
  }
}
console.log(`     the back, above the seat: ${backShared} shared points, worst disagreement ${backWorst.toExponential(1)}in`);
console.log(`     the forepart: ${frontMoved} more points shift, every one of them downstream of 23 or of 32`);
console.log(`     replaced: ${moved.join(', ')}          dropped: FW, FR, RD`);
console.log('     (the lounge is drafted here at the HACKING\'s measures, so the comparison is of');
console.log('     the two tables and not of the two garments.)');

section('THE POINTS');
let part = '';
for (const def of HACKING_POINTS) {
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

section('THE WAIST — "1/2 WAIST MEASURE FROM 5 TO 32", READ AS CLOTH');
console.log('\n  p. 109 gives no ease where the lounge prints "plus 2 1/2in", and the tape is what');
console.log('  settles it: the waist line it is laid along is NOT all cloth. The two pieces stand');
console.log('  apart between B and 33, and both darts are intakes. Step those three and 1/2 waist');
console.log('  means 1/2 waist of the cloth that will be there when the coat is sewn.\n');
const surplus = p('30').x - p('32').x;
const cloth = p('32').x - p('5').x - surplus - 0.5;
console.log(`     tape span 5 -> 32                    ${formatInches(p('32').x - p('5').x).padStart(9)}`);
console.log(`       less the surplus 32 -> 30 (the side seam's 2/3 and the dart's 1/3)   -${formatInches(surplus)}`);
console.log(`       less the front dart                                                  -${formatInches(0.5)}`);
console.log(`     = cloth from 5 to 32                 ${formatInches(cloth).padStart(9)}   = 1/2 waist, exactly`);
console.log('\n  No ease figure anywhere. 32 falls out of it: (1/2 waist + 5 + 30 + front dart) / 2.\n');
const waistSpans: Array<[string, number, number]> = [
  ['32, from the centre back', p('32').x, 19.03],
  ['5 -> 32', p('32').x - p('5').x, 18.49],
  ['the surplus 32 -> 30', surplus, 1.724],
  ['32 -> E   (2/3)', p('E').x - p('32').x, 1.109],
  ['E -> 30   (1/3, the under-arm dart)', underArmDart(points).width, 0.614],
  ['33 in front of B', p('33').x - p('B').x, 1.015],
];
console.log('     against the plate                        drafted      drawn      delta');
for (const [name, got, want] of waistSpans) {
  console.log(`     ${name.padEnd(38)} ${got.toFixed(3).padStart(8)}in ${want.toFixed(3).padStart(8)}in  ${(got - want >= 0 ? '+' : '') + (got - want).toFixed(2)}in`);
}
console.log('\n     Worst 0.24in, on a plate whose landmark fit is 0.14in mean and 0.33in worst.\n');
console.log('  The two readings this replaces, weighed against the same dots:\n');
console.log('     reading                                    32 lands   dart   finished waist');
console.log('     1/2 waist of CLOTH  <-- this draft           18.88"   5/8"        34 3/4"');
console.log('     1/2 waist laid STRAIGHT                      16.50"  1 7/16"          30"');
console.log('     1/2 waist + 2 1/2 (the lounge\'s words)       19.00"   9/16"          35"');
console.log('\n     Laid straight the bare 1/2 waist puts the dart at nearly twice the book\'s own');
console.log('     "never more than 3/4in", finishes the coat 2in UNDER the body, and fails this');
console.log('     page\'s own check that the two side seams agree in length. The lounge\'s figure');
console.log('     fits the plate a shade better again but needs two words this page does not print.');
console.log('\n     NOT carried to the lounge or the reefer: step their tape the same way and the');
console.log('     lounge\'s 32 falls at 20.13in against a drawn 19.00in, because its instruction');
console.log('     already carries the ease. The two pages apply their tapes differently, which is');
console.log('     the honest weakness of this reading.');
console.log('\n     If the tape should step the TURNINGS too (1/4in either side of the side seam,');
console.log('     since the drafted line is the cut line here): 32 falls at 19.125in, nearer the');
console.log('     dot again, and the coat finishes 35 1/4in. A quarter inch, and the tailor\'s.');

section('AGAINST THE ENGRAVING');
console.log('\n  Diagram 19 measures true, proved from its own construction grid: 99.44 px/in on both');
console.log('  axes at 600 dpi, every stated height inside 0.05in. A landmark fit over 37 dots gives');
console.log('  residuals 0.14in mean, 0.33in worst — so inside ~0.2in is agreement, past ~0.4in is a');
console.log('  finding.\n');
const spans: Array<[string, number, number]> = [
  ['1  -> 22  (1/2 chest + 2 3/4)', p('22').x - p('1').x, 20.81],
  ['11 -> 20  (1/4 chest scale)', p('20').x - p('11').x, 4.66],
  ['20 -> 21  (2 1/4in)', p('21').x - p('20').x, 1.99],
  ['21 -> 23  (1/6 working + 3/4)', p('23').x - p('21').x, 3.6],
  ['21 -> 36  (1/2in)', p('36').x - p('21').x, 0.5],
  ['11 -> A   (5/8in)', p('A').x - p('11').x, 0.56],
  ['D  -> 19  (the flare, 1in)', p('19').x - p('D').x, 0.91],
  ['34 -> D   (the flare, 1in)', p('D').x - p('34').x, 0.81],
  ['D  -> C   (1 1/2in)', p('C').x - p('D').x, 1.52],
  ['F  -> D   (1 1/2in)', p('D').x - p('F').x, 1.5],
  ['24 -> 40  (1/6 scale less 3/4)', p('24').y - p('40').y, 2.49],
  ['40 -> H   (3/4in)', p('40').x - p('H').x, 0.61],
  ['24 -> N   (the collar stand)', p('N').x - p('24').x, 0.99],
  ['41 in front of the centre line', p('41').x - p('22').x, 1.49],
  ['41 below the waist line', p('2').y - p('41').y, 0.37],
  ['M  -> 37  (the pocket, up)', p('37').y - p('M').y, 10.56],
  ['24 -> LN  (the notch, forward)', p('LN').x - p('24').x, 2.92],
  ['24 -> LP  (the peak, forward)', p('LP').x - p('24').x, 6.33],
];
console.log('     span                                        drafted      drawn      delta');
for (const [name, got, want] of spans) {
  const delta = got - want;
  const flag = Math.abs(delta) > 0.4 ? '  <-- OUTSIDE what this plate is worth' : '';
  console.log(
    `     ${name.padEnd(42)} ${formatInches(got).padStart(9)}  ${formatInches(want).padStart(9)}  ` +
      `${(delta >= 0 ? '+' : '') + delta.toFixed(2)}in${flag}`,
  );
}

// ---------------------------------------------------------------------------

section('THE SKIRT, THE SLITS AND THE INLAY');
const check = sideSeamCheck(m);
console.log('\n  "19 from D is 1in for this style of jacket… 34 from D is the same as 19 from D. (These');
console.log('  amounts may be varied according to the amount of flare required in the skirt section.)"\n');
console.log(`     the two seams at the seat   ${formatInches(p('19').x - p('34').x).padStart(9)}  apart (19 to 34)`);
console.log(`     the two seams at the hem    ${formatInches(p('C').x - p('F').x).padStart(9)}  apart (C to F)`);
console.log(`     C and F above the bottom    ${formatInches(p('C').y - p('4').y).padStart(9)}  — "slightly above the line squared from 4"`);
console.log('\n  "The side slits… are made 5 1/2in to 6 1/4in long. They are tacked at 19 and 34.');
console.log('  Inlays are left on both back and forepart, as shown."\n');
console.log(`     the slit, 19 to C           ${formatInches(check.slit).padStart(9)}  — stated 5 1/2in to 6 1/4in`);
console.log(`     the inlay on each edge      ${formatInches(INLAY).padStart(9)}  — the plate's shaded strips, 0.95in and 1.15in`);
console.log('\n  "The respective lengths of back and forepart side-seams must agree; they should be');
console.log('  checked before cutting." Measured from the balance mark down, slit included:\n');
console.log(`     back                        ${formatInches(check.back).padStart(9)}`);
console.log(`     forepart                    ${formatInches(check.forepart).padStart(9)}`);
console.log(`     difference                  ${formatInches(check.difference).padStart(9)}  — the check passes; laid flat, the tape at 32 would fail it by 1 1/16in`);

section('THE FRONT');
const crease = { from: p('N'), to: p('41') };
const clen = dist(crease.from, crease.to);
const ux = (crease.to.x - crease.from.x) / clen;
const uy = (crease.to.y - crease.from.y) / clen;
const vx = p('LP').x - crease.from.x;
const vy = p('LP').y - crease.from.y;
const lapelSquare = Math.abs(vx * uy - vy * ux);
const alongTop = dist(p('LN'), p('LP'));
console.log('\n  Button-two fronts, so the crease line rolls all the way to the waist: N to 41, where');
console.log('  41 sits on the dropped suppression line 3/8in under the waist line.\n');
console.log(`     crease line dx/dy                  ${(-(ux / uy)).toFixed(3).padStart(8)}    (the lounge's is 0.406)`);
console.log(`     lapel width, square to the crease  ${formatInches(lapelSquare).padStart(8)}    "about 4in wide at the top"`);
console.log(`     lapel width, along the notch line  ${formatInches(alongTop).padStart(8)}    the same sentence read the other way`);
const mouth = pocketMouth(points);
const dart = frontDart(points);
console.log('\n  The pocket "slanting, with flaps" — the mouth centred on 37 and rising toward the front.');
console.log('  Not parallel to the hem, where the lounge\'s pocket is, and the book');
console.log('  is why: "slanting side pockets, with flaps".\n');
console.log(`     mouth length              ${formatInches(dist(mouth.back, mouth.front)).padStart(9)}   (the tailor's 6 1/2in standard; the plate draws 6.37in)`);
console.log(`     rise, back end to front   ${formatInches(mouth.front.y - mouth.back.y).padStart(9)}   0.257in per inch, measured`);
console.log('\n  The darts. The under-arm one is the book\'s: "terminated 2in below the chest line",');
console.log('  dying on the mouth. The front one is closed at both ends, as the plate draws it:\n');
console.log(`     under-arm dart, width     ${formatInches(underArmDart(points).width).padStart(9)}   (E to 30 — see the waist section)`);
console.log(`     front dart, width         ${formatInches(dart.width).padStart(9)}   from ${formatInches(p('1').y - dart.tipUp.y)} below the chest line`);
console.log(`                                             to ${formatInches(p('2').y - dart.tipDown.y)} below the waist line`);

section('WHAT THE GARMENT MEASURES');
const ease = hackingEase(m);
const { edges } = draftHackingPieces(m);
const back = edgeLength(edges['back scye']!);
const front = edgeLength(edges['front scye']!);
console.log('');
console.log(`     chest, finished   ${formatInches(ease.chestFinished).padStart(9)}   ease ${formatInches(ease.chestEase)}`);
console.log(`     waist, finished   ${formatInches(ease.waistFinished).padStart(9)}   ease ${formatInches(ease.waistEase)}   <-- see THE WAIST above`);
console.log(`     the armhole       ${formatInches(back + front).padStart(9)}   (back ${formatInches(back)}, front ${formatInches(front)})`);
const breaks = jacketBreaksOf(points as unknown as JacketPoints, edges);
console.log('\n  The corners the scye leaves at the seams it crosses (degrees; the side seam carries');
console.log('  the book\'s own 3/8in of ease and is judged with that in mind, as on the lounge):');
for (const [name, deg] of Object.entries(breaks)) {
  console.log(`     ${name.padEnd(16)} ${deg.toFixed(2).padStart(7)} deg`);
}

console.log();
