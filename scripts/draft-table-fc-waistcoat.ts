/**
 * Print the First Course Single-Breasted No-Collar Waistcoat's interpretation table —
 * *A First Course in Gentlemen's Garment Cutting*, pp. 47–49.
 *
 * Standalone, for the same reason `draft-table-waistcoat.ts` is: `draftTable.ts` is
 * typed to the trouser `Measures`/`Derived` and prints trouser sections.
 *
 * What this prints that MTOC's waistcoat table does not:
 *
 * - **the across-back trap**, which is the two-scales trap set a second time on a
 *   measure: the book's two ways of placing 7 give the identical answer at the size it
 *   works and diverge at every other;
 * - **the two waistcoats side by side on one body**, which is the whole reason for
 *   reading this chapter — same house, same garment, twenty years apart, and the four
 *   places the finished garments differ.
 *
 *   npm run draft:table:fc-waistcoat
 */

import {
  FC_WAISTCOAT_EXAMPLE_MEASURES,
  FC_WAISTCOAT_POINTS,
  deriveFcWaistcoat,
  draftFcWaistcoat,
  fcFrontDart,
  type FcWaistcoatMeasures,
  type FcWaistcoatPointId,
} from '../src/draft/firstCourse/singleBreastedWaistcoat';
import { dist } from '../src/draft/bookGeometry';
import { fcWaistcoatBreaks } from '../src/draft/firstCourse/waistcoatJoins';
import {
  draftFcWaistcoatPieces,
  fcWaistcoatEase,
} from '../src/draft/firstCourse/waistcoatPieces';
import { deviationFromChord } from '../src/geom/path';
import type { Path } from '../src/geom/types';
import { WAISTCOAT_EXAMPLE_MEASURES } from '../src/draft/waistcoatMeasures';
import { draftWaistcoat } from '../src/draft/mtoc/singleBreastedWaistcoat';
import { draftWaistcoatPieces, waistcoatEase } from '../src/draft/mtoc/waistcoatPieces';
import { formatInches } from '../src/units';
import { RULE, section, wrap } from './draftTable';
import { edgeLength } from '../src/geom/arclen';

const m: FcWaistcoatMeasures = FC_WAISTCOAT_EXAMPLE_MEASURES;
const { points, d } = draftFcWaistcoat(m);
const p = (id: FcWaistcoatPointId) => points[id];

const fmt = (v: number): string => formatInches(v).padStart(9);
const signed = (v: number): string => `${v >= 0 ? '+' : ''}${v.toFixed(3)}in`;

// ---------------------------------------------------------------------------

console.log('\nSINGLE-BREASTED NO-COLLAR WAISTCOAT (First Course, pp. 47-49) — interpretation table');
console.log('='.repeat(RULE));
console.log(
  `Measures: ${m.chest}" chest, ${m.waist}" waist, ${m.naturalWaist}" natural waist (a length), ` +
    `${m.acrossBack}" across back, ${m.opening}" opening, ${m.length}" length (front)`,
);
console.log(
  `Derived:  chest scale = chest/2 = ${formatInches(d.chestScale)}   ` +
    `working scale = chest/3 + 6 = ${formatInches(d.workingScale)}   ` +
    `waist surplus = (chest - waist)/2 = ${formatInches(d.surplus)}`,
);
console.log('Drafting space is y-UP. 0 is at the TOP of the back construction line, so the draft');
console.log('builds downward. x runs from the centre back toward the front.');

// ---------------------------------------------------------------------------

section('THE TWO SCALES, AND THE SAME TRAP SET TWICE');
console.log('\n  This book states MTOC\'s two scales in the same words, and they are EQUAL at the 36"');
console.log('  chest it works — so its own arithmetic cannot tell them apart, and a draft using one');
console.log('  throughout would agree with the printed example at every point.\n');
console.log('     chest   chest scale   working scale     1 to 7, measured   1 to 7, "odd"');
for (const chest of [32, 36, 40, 44, 48]) {
  const s = deriveFcWaistcoat({ ...m, chest });
  const measured = m.acrossBack + 0.25;
  const odd = s.chestScale / 3 + 2;
  const flag = Math.abs(s.chestScale - s.workingScale) < 1e-9 ? "   <- the book's example" : '';
  console.log(
    `     ${String(chest).padStart(3)}"   ${fmt(s.chestScale)}   ${fmt(s.workingScale).padStart(11)}   ` +
      `${fmt(measured)}          ${fmt(odd)}${flag}`,
  );
}
console.log('\n  The last two columns are the same trap on a MEASURE. "7 from 1 is the across back');
console.log('  measure (if taken) plus 1/4in.; if this measure has not been taken ... about 1/3');
console.log('  chest scale plus 2in." — 7 3/4 + 1/4 and 6 + 2 are both 8in on the book\'s figures,');
console.log('  and nothing else about them agrees. (The "odd" column moves with the chest; the');
console.log('  measured one does not, because the across back is a measure and not a proportion.)');

// ---------------------------------------------------------------------------

section('THE POINTS');
let part = '';
for (const def of FC_WAISTCOAT_POINTS) {
  if (def.part !== part) {
    part = def.part;
    console.log(`\n--- ${part.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - part.length))}`);
  }
  const q = p(def.id);
  console.log(`\n  ${String(def.id).padEnd(4)}(${fmt(q.x)}, ${fmt(q.y)})`);
  console.log(`      book:    ${wrap(def.book, 80, ' '.repeat(15))}`);
  console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
}

// ---------------------------------------------------------------------------

section('AGAINST THE ENGRAVING');
console.log('\n  p. 49 at 600 dpi, calibrated at about 148 px/in horizontally and 139 vertically —');
console.log('  a 6.5% stretch, no rotation, and roughly 1/3in of scatter over the landmarks whose');
console.log('  draft coordinates the text fixes outright. So anything inside 3/8in is agreement.');
console.log('  Every figure below was predicted from the instructions BEFORE it was measured.\n');

const drawn: Array<[string, number, number]> = [
  ['1 -> 14   (1/3 chest scale)', dist(p('1'), p('14')), 5.99],
  ['1 -> 7    (across back + 1/4)', dist(p('1'), p('7')), 7.98],
  ['14 -> 11  (1/4 chest scale less 1/4)', dist(p('14'), p('11')), 4.43],
  ['11 -> 15  (the front of scye)', dist(p('11'), p('15')), 1.57],
  ['15 -> 16  (1/6 working scale + 1/2)', dist(p('15'), p('16')), 3.16],
  ['1 -> 17   (half chest + 1 3/4)', dist(p('1'), p('17')), 19.77],
  ['15 -> 23  (1/12 working scale)', dist(p('15'), p('23')), 1.50],
  ['23 -> 24  (1in toward the front)', dist(p('23'), p('24')), 1.02],
  ['9 -> 10   (3/4in back along 9-6)', dist(p('9'), p('10')), 0.82],
  ['11 -> P   (the back underarm drop)', dist(p('11'), p('P')), 0.71],
  ['2X -> 12  (1/4 waist + 1in)', dist(p('2X'), p('12')), 9.30],
  ['2X -> A   (the waist tape)', dist(p('2X'), p('A')), 17.88],
  ['19 -> 21  (6->10 less 3/8)', dist(p('19'), p('21')), 3.59],
  ['19 -> 20  (the neck-piece ground)', dist(p('19'), p('20')), 0.87],
  ['20 -> B   (the opening)', dist(p('20'), p('B')), 9.20],
  ['20 -> 31  (the length)', dist(p('20'), p('31')), 23.25],
  ['26 -> 32  (the dart foot)', dist(p('26'), p('32')), 3.65],
  ['2X -> C   (the optional back dart)', dist(p('2X'), p('C')), 3.91],
];
console.log('     span                                  drafted      drawn      delta');
for (const [name, got, want] of drawn) {
  const delta = got - want;
  const flag = Math.abs(delta) > 0.4 ? "  <-- OUTSIDE the plate's scatter" : '';
  console.log(`     ${name.padEnd(36)} ${fmt(got)}  ${fmt(want)}  ${signed(delta)}${flag}`);
}
console.log('\n  Three sit outside it and each is recorded rather than acted on.');
console.log('\n  19 -> 21 is the largest, and it is smaller than it looks in the table: 21 is placed');
console.log('  off 6->10, and the plate draws THAT 0.22in short too, so the ratio argument — which');
console.log('  survives any stretch of the plate, where an absolute distance does not — puts the');
console.log('  drawn shoulder 0.44in short of "3/8in less than from 6 to 10" rather than 0.65in.');
console.log('  Marginal, and the text stands.');
console.log('\n  26 -> 32 has the drawn dart foot 0.6in nearer the side seam than "about 4 1/4in.",');
console.log('  and 2X -> C has the drawn back dart where 4 1/2in from 2 — rather than from 2X —');
console.log('  would put it. The text wins on a figure, so both stand as the book prints them.');
console.log('\n  20 -> 31 IS THE ONE WORTH THE TRIP. MTOC applies the identical measure the identical');
console.log('  way and computes 2in longer than its own engraving draws it — the only real');
console.log('  disagreement in that draft, and open. Here it lands within an eighth of an inch, and');
console.log('  the two books then put the front point within a sixteenth of an inch of each other');
console.log('  on the same body (see the last section). So the construction is not what is wrong');
console.log('  over there: MTOC\'s reading is right and MTOC\'s engraver is not.');
console.log('\n  AND THIS BOOK SWINGS THAT TAPE TWICE, WHICH SHARPENS IT. Same origin, same');
console.log('  deduction, two measures:');
console.log('');
console.log(`     from the LENGTH,  31 lands at ${fmt(-p('31').y)} where the plate draws 23.03 — a`);
console.log('        twentieth of an inch, and it implies a length of 25.95in against 26 printed.');
console.log(`     from the OPENING, B  lands at ${fmt(-p('B').y)} where the plate draws  7.86 — half an`);
console.log('        inch out, and it implies an opening of 12.04in against 12 1/2 printed.');
console.log('');
console.log('  One grammar, one right and one wrong, so what is wrong is the opening measure or');
console.log('  its deduction rather than the method. The front edge says the same independently:');
console.log('  its swing off B is fixed at both ends by directions, so "1/4in. clear of 18" is an');
console.log('  OUTPUT, and at this B nothing fairer than 0.43in can be drawn where the plate\'s B');
console.log('  gives 0.257in. Listed for the tailor.');

// ---------------------------------------------------------------------------

section('SEAMS THAT GET SEWN TO EACH OTHER');
console.log('\n  A number the book never states that its own construction is supposed to produce.\n');

const backShoulder = dist(p('6'), p('10'));
const foreShoulder = dist(p('22'), p('19'));
console.log(`     back shoulder      6 -> 10        ${fmt(backShoulder)}`);
console.log(`     forepart shoulder  22 -> 19       ${fmt(foreShoulder)}`);
console.log(`     difference: ${signed(foreShoulder - backShoulder)}  — the back longer, as a shoulder seam wants.`);
console.log('     Drafted in: 21 is 3/8in less than 6->10, and 22 is then dropped 3/8in below 21,');
console.log('     which gives back rather less than the whole of it. (MTOC takes 1/4 and gives 1/2.)');
console.log(`\n     19 -> 20 is a further ${formatInches(dist(p('19'), p('20')))} and is NOT part of this seam: it is where the`);
console.log('     neck-piece is turned in, which the book says outright and MTOC leaves to be argued.');

const backSide = dist(p('P'), p('12')) + dist(p('12'), p('13')) + dist(p('13'), p('M'));
const foreSide = dist(p('11'), p('25')) + dist(p('25'), p('26'));
console.log(`\n     back side seam     P -> 12 -> 13 -> M  ${fmt(backSide)}`);
console.log(`     forepart side seam 11 -> 25 -> 26      ${fmt(foreSide)}`);
console.log(`     difference: ${signed(foreSide - backSide)}`);
console.log('\n     THIS IS THE DRAFT\'S KEYSTONE. The back\'s seam starts 3/4in LOWER than the');
console.log('     forepart\'s (P below 11) and ends 3/4in lower (M beyond 13), so the two come out');
console.log('     the same length and P is sewn to 11. The balance marks say so independently: the');
console.log('     plate draws them 2.02in below P and 2.10in below 11 — equal distances along two');
console.log('     edges that get matched, which is what a balance mark is for.');

// ---------------------------------------------------------------------------

section('THE WAIST, AND THE EASE');
const ease = fcWaistcoatEase(m);
const dart = fcFrontDart(points, d);
const rows: Array<[string, number]> = [
  ['2X to 27, as drafted', p('27').x - p('2X').x],
  ['less the side-seam suppression (12 to 25)', -(p('25').x - p('12').x)],
  ['less the front dart (one third of the surplus)', -dart.width],
  ['less the side seam, both sides', -0.5],
  ['less the centre back — NET, so nothing', -0],
];
let total = 0;
console.log('');
for (const [name, v] of rows) {
  total += v;
  console.log(`     ${name.padEnd(46)} ${(v >= 0 ? ' ' : '') + fmt(v)}`);
}
console.log(`     ${'half the finished waist'.padEnd(46)}  ${fmt(total)}`);
console.log(
  `\n     finished waist ${formatInches(ease.waistFinished)} on a ${m.waist}" waist — ${formatInches(ease.waistEase)} of ease` +
    `\n     finished chest ${formatInches(ease.chestFinished)} on a ${m.chest}" chest — ${formatInches(ease.chestEase)} of ease`,
);
console.log('\n     Both are CONSTANTS of the construction, not accidents of this size: the waist');
console.log('     tape is half the waist plus 1 1/4in from a point 1/2in out, so half the finished');
console.log('     waist is always waist/2 + 3/4 once the two turnings come off.');
console.log('\n     The optional back dart at C is NOT cut in. This book, unlike MTOC, does not move');
console.log('     A out to make room for it — so taking it would make the finished waist 1/2in');
console.log('     tighter than the arithmetic above. A question for the tailor.');

// ---------------------------------------------------------------------------

section('THE JOINS, AND WHAT CROSSES THEM');
console.log('\n  The corner left in the crossing edge, in degrees. The scye crosses two of the three,');
console.log('  and an armhole with a corner in it will not take a sleeve.\n');
for (const [name, deg] of Object.entries(fcWaistcoatBreaks(m))) {
  console.log(`     ${name.padEnd(20)} ${deg.toFixed(4)}°`);
}
console.log('\n  The side seam is the one with work behind it. The two pieces meet the armhole 3/4in');
console.log('  apart on the paper, so the front scye\'s direction at 11 is DERIVED from the back');
console.log('  scye\'s at P through the join rather than left to a curve fitter.');

// ---------------------------------------------------------------------------

section('THE TWO WAISTCOATS, ON ONE BODY');
console.log('\n  Same house, same garment, twenty years apart, and the books\' own worked figures are');
console.log('  nearly the same man: 36" chest, 16 1/2" natural waist, 26" front length. They differ');
console.log('  on the waist (33 here, 32 there) and the opening (12 1/2 / 12), so each draft is run');
console.log('  on its OWN example below — that is what each book says its garment is for.\n');

const mt = WAISTCOAT_EXAMPLE_MEASURES;
const mtoc = draftWaistcoat(mt);
const mtocEase = waistcoatEase(mt);
const mtocEdges = draftWaistcoatPieces(mt).edges;
const fcEdges = draftFcWaistcoatPieces(m).edges;

const row = (name: string, fc: number, other: number): void => {
  console.log(`     ${name.padEnd(38)} ${fmt(fc)}  ${fmt(other)}   ${signed(fc - other)}`);
};

console.log('     quantity                              First Course       MTOC       delta');
row('finished chest', ease.chestFinished, mtocEase.chestFinished);
row('finished waist', ease.waistFinished, mtocEase.waistFinished);
row('chest ease', ease.chestEase, mtocEase.chestEase);
row('waist ease', ease.waistEase, mtocEase.waistEase);
row('back neck width (0 to 5)', dist(points['0'], points['5']), dist(mtoc.points['0'], mtoc.points['5']));
row('across back at the chest line', points['7'].x, mtoc.points['9'].x);
row('shoulder point, out from the back', points['10'].x, mtoc.points['11'].x);
row('back shoulder seam', backShoulder, dist(mtoc.points['6'], mtoc.points['11']));
row('forepart shoulder seam', foreShoulder, dist(mtoc.points['18'], mtoc.points['16']));
row('back, nape to hem at the seam', -points['H'].y, -mtoc.points['4'].y);
row('front, nape to point', -points['31'].y, -mtoc.points['31'].y);
row(
  'the scye, all round',
  edgeLength(fcEdges['back scye']!) + edgeLength(fcEdges['front scye']!),
  edgeLength(mtocEdges['back scye']!) + edgeLength(mtocEdges['front scye']!),
);

const backBow = (edges: Readonly<Record<string, Path>>): number => {
  const scye = edges['back scye']!;
  return deviationFromChord(scye.start, scye.segments);
};
row('back scye, bow off its own chord', backBow(fcEdges), backBow(mtocEdges));

console.log('\n  "front, nape to point" is the row that settles MTOC\'s open question. The two books,');
console.log('  applying the same measure the same way, put the bottom of the front within a');
console.log('  sixteenth of an inch of each other — and this book\'s engraver drew it there while');
console.log('  MTOC\'s drew it two inches higher. Two independent arithmetics against one drawing.');
console.log('\n  The last row is the one that needs saying carefully. The two books state their back');
console.log('  scye hollows off their own across-back verticals — 1 1/4in here, 3/4in there — and');
console.log('  the numbers look half an inch apart. They are not measuring the same thing: this');
console.log('  book\'s shoulder point stands 2/3in BEHIND that vertical and MTOC\'s stands straight');
console.log('  above it. As the armhole\'s bow off its own chord, which is what a shape is, the two');
console.log('  agree to about a tenth of an inch on a nine-inch run.');
console.log('\n  Read down the deltas: this is the fuller garment by half an inch at chest and waist,');
console.log('  with a narrower neck, a wider back, a longer back and a slightly bigger armhole. All');
console.log('  of that is one house cutting a little easier twenty years on, not two systems.');
console.log('');
