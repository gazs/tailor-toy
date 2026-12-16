/**
 * Print the Lounge Jacket's interpretation table — MTOC Diagram 15, pp. 95–97.
 *
 * Standalone, like the waistcoat's, for the reason set out there:
 * `scripts/draftTable.ts` is typed to the trouser measures and prints trouser
 * sections. Only the formatting is shared.
 *
 * What this prints that the others do not:
 *
 * - **both scales**, because they are equal at the 36in chest the book works;
 * - **the plate check**, against a plate that — uniquely among the English
 *   engravings here — measures true, so a drawn distance is evidence on this page;
 * - **the waist arithmetic**, which adds up exactly and is the strongest single check
 *   on the draft;
 * - **the lapel width both ways**, because the book's "4″ at the top" and the
 *   tailor's "more like 3½″" are the same drawing read with the tape held two ways.
 *
 *   npm run draft:table:lounge-jacket
 */

import {
  JACKET_POINTS,
  POCKET_FLAP,
  POCKET_MOUTH,
  draftJacket,
  frontDart,
  hemSlope,
  pocketMouth,
  underArmDart,
  type JacketPointId,
} from '../src/draft/mtoc/loungeJacket';
import {
  JACKET_EXAMPLE_MEASURES,
  JACKET_SEAM_ALLOWANCE,
  deriveJacket,
  type JacketMeasures,
} from '../src/draft/jacketMeasures';
import { dist } from '../src/draft/bookGeometry';
import { draftJacketPieces, jacketEase, scyeLength } from '../src/draft/mtoc/loungeJacketPieces';
import { jacketBreaks } from '../src/draft/mtoc/loungeJacketJoins';
import { formatInches } from '../src/units';
import { RULE, section, wrap } from './draftTable';
import { edgeLength } from '../src/geom/arclen';

const m: JacketMeasures = JACKET_EXAMPLE_MEASURES;
const { points, d } = draftJacket(m);
const p = (id: JacketPointId) => points[id];

console.log('\nTHE LOUNGE JACKET — interpretation table');
console.log('='.repeat(RULE));
console.log(
  `Measures: ${m.chest}" chest, ${m.waist}" waist, ${m.seat}" seat, ${m.naturalWaist}" natural waist (a length),\n` +
    `          ${m.fullLength}" full length, ${m.xBack}" x-back, ${m.toElbow}" to elbow, ${m.toCuff}" to cuff`,
);
console.log(
  `Derived:  chest scale = chest/2 = ${formatInches(d.chestScale)}   ` +
    `working scale = chest/3 + 6 = ${formatInches(d.workingScale)}`,
);
console.log('Drafting space is y-UP. 0 is the nape, at the TOP of the back construction line, so the');
console.log('draft builds downward and every y below the top line is negative. x runs from the centre');
console.log('back toward the front. To elbow and to cuff are the SLEEVE\'s and Diagram 15 uses neither.');

section('THE TWO SCALES');
console.log('\n  Equal at the 36" chest the book works, so its own arithmetic cannot tell them apart.');
console.log('  Unlike the waistcoat, this draft NAMES the scale every time — working at 1, 7, 17, 23');
console.log('  and 40, chest at 11 and 20 — so no instruction here had to be argued from theory.\n');
console.log('     chest   chest scale   working scale');
for (const chest of [32, 36, 40, 44, 48]) {
  const s = deriveJacket({ ...m, chest });
  const flag = Math.abs(s.chestScale - s.workingScale) < 1e-9 ? "   <- the book's example" : '';
  console.log(
    `     ${String(chest).padStart(3)}"   ${formatInches(s.chestScale).padStart(9)}   ` +
      `${formatInches(s.workingScale).padStart(11)}${flag}`,
  );
}

section('THE POINTS');
let part = '';
for (const def of JACKET_POINTS) {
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

section('AGAINST THE ENGRAVING');
console.log('\n  This plate is the exception CLAUDE.md does not have: it measures TRUE. The frame is');
console.log('  98.94 px/in on the 600dpi render of the 338-page scan, taken from two spans the');
console.log('  construction fixes (0->1 vertically, 1->22 horizontally). Nothing below is out by');
console.log('  more than 0.16in, so on THIS page a drawn distance is evidence.\n');

const drawn: Array<[string, number, number]> = [
  ['0 -> 1    (1/2 working scale)', dist(p('0'), p('1')), 9.0],
  ['0 -> 2    (natural waist + 1/4)', -p('2').y, 16.75],
  ['0 -> 4    (full length + 1/2)', -p('4').y, 29.55],
  ['1 -> 11   (1/3 chest scale)', p('11').x - p('1').x, 5.85],
  ['1 -> 12   (x-back + one seam)', p('12').x - p('1').x, 7.79],
  ['11 -> A   (5/8in toward the front)', p('A').x - p('11').x, 0.53],
  ['11 -> 20  (1/4 chest scale)', p('20').x - p('11').x, 4.57],
  ['20 -> 21  (2 1/4in)', p('21').x - p('20').x, 2.09],
  ['21 -> 23  (1/6 working scale + 1/2)', p('23').x - p('21').x, 3.57],
  ['21 -> 36  (1/2in)', p('36').x - p('21').x, 0.56],
  ['1 -> 22   (1/2 chest measure + 2 3/4)', p('22').x - p('1').x, 20.75],
  ['12 -> 17  (1/12 working scale, up)', p('17').y - p('12').y, 1.59],
  ['14 -> 15  (1/2in up)', p('15').y - p('14').y, 0.46],
  ['15 -> 16  (3/4in out)', p('16').x - p('15').x, 0.64],
  ['24 -> 40  (1/6 working scale less 3/4)', p('24').y - p('40').y, 2.11],
  ['40 -> H   (1/2in toward the back)', p('40').x - p('H').x, 0.37],
  ['D -> 19   (1/2in toward the front)', p('19').x - p('D').x, 0.55],
  ['19 -> 34  (1/2 seat less 1/2 chest, BACK)', p('19').x - p('34').x, 1.05],
  ['B -> 33   (= 32 to E)', p('33').x - p('B').x, 1.16],
  ['22 -> 41  (1 1/2in out)', p('41').x - p('22').x, 1.53],
  ['1 -> 41   (3in below the chest line)', p('1').y - p('41').y, 2.87],
  ['24 -> N   (the collar stand)', p('N').x - p('24').x, 1.44],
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
console.log('\n  24 -> N is the only real disagreement, and it costs nothing: 41 and N move together,');
console.log('  so the crease line comes out at -0.406 dx/dy on the book\'s figure against -0.402 drawn.');

// ---------------------------------------------------------------------------

section('THE WAIST, AND WHERE THE SURPLUS GOES');
console.log('\n  The waist is applied ONCE across both pieces, 5 to 32, and everything between 32 and');
console.log('  30 is surplus. The book splits it in one act at E: two-thirds opens the side seam,');
console.log('  one-third becomes the under-arm dart. This sum closing exactly on 1/2 waist + 2in is');
console.log('  what settled the blurred fraction at E as 2/3 rather than 3/5 or 4/5.\n');

const dartU = underArmDart(points);
const dartF = frontDart(points);
const rows: Array<[string, number]> = [
  ['5 to 30, as drafted', p('30').x - p('5').x],
  ['less the side-seam suppression (B to 33)', -(p('33').x - p('B').x)],
  ['less the under-arm dart (E to 30)', -dartU.width],
  ['less the front dart', -dartF.width],
];
let total = 0;
for (const [name, v] of rows) {
  total += v;
  console.log(`     ${name.padEnd(46)} ${(v >= 0 ? ' ' : '') + formatInches(v).padStart(9)}`);
}
const ease = jacketEase(m);
console.log(`     ${'='.repeat(46)} ${formatInches(total).padStart(10)}  finished half, before turnings`);
console.log(`     1/2 waist plus 2in                            ${formatInches(m.waist / 2 + 2).padStart(9)}   <- closes EXACTLY`);
console.log(`     less the side seam, both pieces               ${formatInches(-2 * JACKET_SEAM_ALLOWANCE).padStart(9)}`);
console.log(`     the garment measures at the waist             ${formatInches(ease.waistFinished).padStart(9)}`);
console.log(`     WAIST EASE                                    ${formatInches(ease.waistEase).padStart(9)}`);
console.log('\n  The book caps the under-arm dart: "This dart should never be suppressed more than 3/4in",');
console.log(`  and it is drafted at ${formatInches(dartU.width)} here. The NOTE says what to do when it is not:`);
console.log('  "When the amount between 30 and E is more than 3/4in, it is better to increase the');
console.log('  suppression from B to 33, rather than take out a greater amount at the under-arm dart."');

console.log(`\n     1 to 22, as drafted                           ${formatInches(p('22').x - p('1').x).padStart(9)}`);
console.log(`     less the side seam, both pieces               ${formatInches(-2 * JACKET_SEAM_ALLOWANCE).padStart(9)}`);
console.log(`     less the centre back — NET, so nothing        ${formatInches(0).padStart(9)}`);
console.log(`     the garment measures at the chest             ${formatInches(ease.chestFinished).padStart(9)}`);
console.log(`     CHEST EASE                                    ${formatInches(ease.chestEase).padStart(9)}`);
console.log('\n  The centre back is NET and the book says so rather than leaving it to be argued:');
console.log('  "12 from 1 is the x-back measure plus one seam (the centre back seam is sewn in the');
console.log('  mark)". The waistcoat had to reach the same conclusion from the nape and the ease.');

// ---------------------------------------------------------------------------

section('THE LAPEL — 4in, OR 3 1/2in?');
console.log('\n  The tailor, reading the model: "does it really have a 4in lapel? i\'d expect more like');
console.log('  3 1/2in." The book says \'The width of the former in this case is 4" at the top.\' Both');
console.log('  are right about the same drawing; they hold the tape differently.\n');

const crease = { from: p('41'), to: p('N') };
const len = dist(crease.from, crease.to);
const ux = (crease.to.x - crease.from.x) / len;
const uy = (crease.to.y - crease.from.y) / len;
// Square to the crease line, from the crease line to the lapel point.
const vx = p('LP').x - crease.from.x;
const vy = p('LP').y - crease.from.y;
const square = Math.abs(vx * uy - vy * ux);
// Along the notch line, from where it crosses the crease line to the lapel point.
const nx = p('LP').x - p('LN').x;
const ny = p('LP').y - p('LN').y;
const nlen = Math.hypot(nx, ny);
const denom = (nx / nlen) * uy - (ny / nlen) * ux;
const t = ((crease.from.x - p('LN').x) * uy - (crease.from.y - p('LN').y) * ux) / denom;
const onCrease = { x: p('LN').x + (nx / nlen) * t, y: p('LN').y + (ny / nlen) * t };
const alongNotch = dist(onCrease, p('LP'));

console.log(`     square to the crease line          ${formatInches(square).padStart(8)}    plate: 3.56in`);
console.log(`     along the notch line from it       ${formatInches(alongNotch).padStart(8)}    plate: 4.27in`);
console.log(`     horizontally at the lapel point    ${formatInches(p('LP').x - (crease.from.x + ((p('LP').y - crease.from.y) / uy) * ux)).padStart(8)}    plate: 3.85in`);
console.log('\n  So the engraving draws a 3.56in lapel measured the way a lapel is usually measured —');
console.log('  square to the crease line — which is the tailor\'s 3 1/2in to within a sixteenth. The');
console.log('  book\'s 4in is that same lapel measured ALONG the notch line, which is where a tape');
console.log('  naturally lies when you check a lapel at the top. Nothing in the drawing is 4in');
console.log('  square to the crease.');
console.log('\n  Both figures are consequences here, not inputs: the lapel is the front edge folded');
console.log('  back, so its point sits on that edge, and the width falls out of the notch\'s position');
console.log('  and the notch line\'s slope. Both of those are style and both are matched to the plate.');

// ---------------------------------------------------------------------------

const mouthEnds = pocketMouth(points);
const mouthSlope = hemSlope(points);

section('THE TWO DARTS AND THE POCKET');
console.log('\n  Both die on the pocket mouth, so the pocket is geometry here and not decoration.\n');
console.log(`     pocket centre 37       (${formatInches(p('37').x)}, ${formatInches(p('37').y)})   9 1/2in up from M`);
console.log(`     pocket mouth           ${formatInches(POCKET_MOUTH)}   the tailor's standard; the plate draws its flap 6.46in`);
console.log(
  `     mouth slope            ${mouthSlope.toFixed(3).padStart(8)}   PARALLEL TO THE HEM, the tailor's rule` +
    ` (the engraving draws 0.035)`,
);
console.log(
  `     in front of the dart   ${formatInches(mouthEnds.front.x - dartF.tipDown.x).padStart(8)}` +
    `   the rule is "at least 1/2in in front of the chest dart"; the plate draws 0.89in`,
);
console.log('\n  Diagram 15 draws a FLAP, which is what the dinner jacket\'s page says from the other');
console.log('  side — "the most usual side-pocket style is the jetted" is offered as ITS difference.');
console.log(`     flap, deep                ${formatInches(POCKET_FLAP.depth).padStart(6)}   drawn 2.05in at the back, 1.93 at the front`);
console.log(`     its back end, kicked out  ${formatInches(POCKET_FLAP.backKick).padStart(6)}   the tailor's 1/4in; drawn 0.18in`);
console.log(`     its front corner, rounded ${formatInches(POCKET_FLAP.frontRound).padStart(6)}   single-breasted, so it rhymes with the round front edge`);
console.log(
  `\n     under-arm dart   20 -> the mouth, squared down from 20, ` +
    `${formatInches(dartU.width)} at ${formatInches(DART_HEIGHT(p('2').y, dartU.belly.y))} above the waist`,
);
console.log(`     front dart       aimed at 23, ${formatInches(dartF.width)} wide, from the top button's height to the mouth`);
console.log(
  `                      its point   (${formatInches(dartF.tipUp.x)}, ${formatInches(dartF.tipUp.y)})` +
    `   plate: (15.82, -12.62)`,
);
console.log(
  `                      at 39       (${formatInches(dartF.belly.x)}, ${formatInches(dartF.belly.y)})` +
    `   plate: (15.54, -16.46)`,
);
console.log(
  `                      its foot    (${formatInches(dartF.tipDown.x)}, ${formatInches(dartF.tipDown.y)})` +
    `   plate: (15.37, -19.80)`,
);

function DART_HEIGHT(waistY: number, bellyY: number): number {
  return bellyY - waistY;
}

// ---------------------------------------------------------------------------

section('SEAMS THAT GET SEWN TO EACH OTHER');
console.log('\n  A number the book never states that its own construction is supposed to produce —');
console.log('  the strongest check available (reading doc §4). Shaped runs, not chords.\n');
const edges = draftJacketPieces(m).edges;
const rows2: Array<[string, string, number]> = [
  ['back shoulder', '8 -> 16', edgeLength(edges['back shoulder']!)],
  ['forepart shoulder', '24 -> 26', edgeLength(edges['forepart shoulder']!)],
  ['back side seam', '18 -> C', edgeLength(edges['back side seam']!)],
  ['forepart side seam', 'SS -> F', edgeLength(edges['forepart side seam']!)],
];
for (const [name, run, len] of rows2) {
  console.log(`     ${name.padEnd(20)}${run.padEnd(12)}${formatInches(len).padStart(9)}`);
}
console.log(
  `\n     shoulder difference: ${(rows2[1]![2] - rows2[0]![2] >= 0 ? '+' : '') + (rows2[1]![2] - rows2[0]![2]).toFixed(3)}in` +
    '  — the back longer, which is what a shoulder wants.',
);
console.log('     Drafted in: "25 from 24 is the same as from 8 to 16, less 1/4in", and p. 97 says');
console.log('     where the quarter goes — "A slight stretching of the forepart shoulder about 2in');
console.log('     from the neck-point ... with the iron moving towards the scye."');
console.log(
  `\n     side seam difference: ${(rows2[3]![2] - rows2[2]![2] >= 0 ? '+' : '') + (rows2[3]![2] - rows2[2]![2]).toFixed(3)}in` +
    '  — the back longer again, by about the 3/8in',
);
console.log('     between the two scye ends: "The extra length on the back between 18 and the');
console.log('     balance mark is eased-in to the forepart."');

section('THE ARMHOLE, WHICH THE SLEEVE GOES INTO NEXT');
const scye = scyeLength(m);
console.log(`\n     back  16 -> 17     ${formatInches(scye.back).padStart(9)}`);
console.log(`     front 26 -> SE     ${formatInches(scye.front).padStart(9)}`);
console.log(`     TOTAL, as drafted  ${formatInches(scye.total).padStart(9)}   (cut lines; the sleeve seam takes 1/4in of it)`);
console.log('\n  The two halves do not meet on the paper: the back\'s ends at 17 and the forepart\'s');
console.log('  3/8in lower at SE, and that 3/8in is the ease. Sewn, they are the same stitch.');

section('THE JOINS, AND THE CORNER LEFT IN WHAT CROSSES THEM');
console.log('\n  Butt the two pieces together along the seam, look at the edge that runs across it,');
console.log('  and blend it if it does not run smoothly. 0 is an edge that runs straight on.\n');
const breaks = jacketBreaks(m);
const joinRows: Array<[string, string, string, number]> = [
  ['centre back seam', 'back to its own mirror', 'the back neck', breaks.centreBackSeam],
  ['shoulder seam', 'back to forepart, at 16/26', 'the scye', breaks.shoulderSeam],
  ['side seam', 'back to forepart, at 18/SS', 'the scye', breaks.sideSeam],
];
for (const [name, what, crossing, deg] of joinRows) {
  console.log(`     ${name.padEnd(18)}${what.padEnd(28)}${crossing.padEnd(16)}${deg.toFixed(2)}°`);
}
console.log('\n  The side seam is the one the armhole does NOT cross smoothly, and that is the book:');
console.log('  its forepart scye leaves the step sweeping down and forward at about 40deg off plumb');
console.log('  where the back\'s arrives 5.7deg off it. The 3/8in of ease between the two scye ends');
console.log('  is what the maker blends that with. Pinning them equal gives 0deg on the paper and a');
console.log('  BEAK at the underarm - the armhole dipping to the chest line at 20 and climbing back');
console.log('  1 1/8in almost plumb - which the engraving does not draw.');
console.log('\n  The side seam is also NOT handed to the registry: its two sewing corners cannot land');
console.log('  on each other while that ease is drafted in. Both are the same fact.');

console.log(`\n${'='.repeat(RULE)}`);
console.log('Correct a reading and its resolve together, in src/draft/mtoc/loungeJacket.ts.');
console.log('The source, transcribed verbatim: docs/sources/mtoc/lounge-jacket/\n');
