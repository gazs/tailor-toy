/**
 * Print the Standard Single-Breasted, No-Collar Waistcoat's interpretation table —
 * MTOC Diagram 10.
 *
 * Standalone rather than built on `draftTable.ts`, which is typed to the trouser
 * `Measures`/`Derived` and prints trouser sections (inseam pairs, turn-up bands,
 * fishtail figures). The generic table is `draft-table-any.ts`; this one stays
 * for the arithmetic of its own it prints, per the rule in that file's header.
 *
 * What this prints that the trouser tables do not:
 *
 * - **both scales, and their divergence at a second size**, because they are equal
 *   at the 36in chest the book works and a draft that used one throughout would
 *   pass every check against the printed example;
 * - **the plate predictions**, each stated in the source README before it was
 *   measured, so the engraving check is re-run every time rather than trusted;
 * - **the two seam pairs that get sewn to each other**, which is the strongest
 *   check available on any draft here (`docs/reading-tailoring-drafts.md` §4).
 *
 *   npm run draft:table:waistcoat
 */

import {
  WAISTCOAT_POINTS,
  draftWaistcoat,
  frontDart,
  type WaistcoatPointId,
} from '../src/draft/mtoc/singleBreastedWaistcoat';
import {
  WAISTCOAT_EXAMPLE_MEASURES,
  deriveWaistcoat,
  type WaistcoatMeasures,
} from '../src/draft/waistcoatMeasures';
import { dist } from '../src/draft/bookGeometry';
import { waistcoatBreaks } from '../src/draft/mtoc/waistcoatJoins';
import { draftWaistcoatPieces, waistcoatEase } from '../src/draft/mtoc/waistcoatPieces';
import { flatten } from '../src/geom/path';
import type { Path } from '../src/geom/types';
import { formatInches } from '../src/units';
// The formatting layer only — the content stays standalone, as the header says.
// Re-implementing RULE/section/wrap here is how scripts drift (docs/mistakes.md §16).
import { RULE, section, wrap } from './draftTable';


const m: WaistcoatMeasures = WAISTCOAT_EXAMPLE_MEASURES;
const { points, d } = draftWaistcoat(m);
const p = (id: WaistcoatPointId) => points[id];

// ---------------------------------------------------------------------------

console.log('\nSTANDARD SINGLE-BREASTED, NO-COLLAR WAISTCOAT — interpretation table');
console.log('='.repeat(RULE));
console.log(
  `Measures: ${m.chest}" chest, ${m.waist}" waist, ${m.naturalWaist}" natural waist (a length), ` +
    `${m.opening}" opening, ${m.length}" length (front)`,
);
console.log(
  `Derived:  chest scale = chest/2 = ${formatInches(d.chestScale)}   ` +
    `working scale = chest/3 + 6 = ${formatInches(d.workingScale)}`,
);
console.log('Drafting space is y-UP. 0 is at the TOP of the back construction line, so the draft');
console.log('builds downward and every y below the top line is negative. x runs from the centre');
console.log('back toward the front.');

section('THE TWO SCALES');
console.log('\n  They are EQUAL at the 36" chest the book works, so its own arithmetic cannot tell');
console.log('  them apart. A draft using one scale throughout agrees with the book at every point');
console.log('  and is wrong at every other size. Nine instructions name one or the other.\n');
console.log('     chest   chest scale   working scale');
for (const chest of [32, 36, 40, 44, 48]) {
  const s = deriveWaistcoat({ ...m, chest });
  const flag = Math.abs(s.chestScale - s.workingScale) < 1e-9 ? '   <- the book\'s example' : '';
  console.log(
    `     ${String(chest).padStart(3)}"   ${formatInches(s.chestScale).padStart(9)}   ` +
      `${formatInches(s.workingScale).padStart(11)}${flag}`,
  );
}

section('THE POINTS');
let part = '';
for (const def of WAISTCOAT_POINTS) {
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
console.log('\n  Each figure was predicted from the instructions and THEN measured off the plate —');
console.log('  see the source README. The plate is good to about 3/8in (mean residual 0.115in over 20');
console.log('  landmarks), so anything inside that is agreement and anything well outside is a');
console.log('  finding. Re-run rather than trusted, because a check you only did once is a');
console.log('  check that has since gone stale.\n');

const drawn: Array<[string, number, number]> = [
  ['A -> 23   (the waist application)', dist(p('A'), p('23')), 17.54],
  ['3 -> A    (the back dart amount)', dist(p('3'), p('A')), 0.82],
  ['2 -> 3    (out from the back line)', dist(p('2'), p('3')), 0.53],
  ['1 -> 8    (1/3 chest scale)', dist(p('1'), p('8')), 6.04],
  ['8 -> 12   (1/4 chest scale)', dist(p('8'), p('12')), 4.46],
  ['13 -> 14  (1/6 working scale + 1/2)', dist(p('13'), p('14')), 3.57],
  ['0 -> 5    (1/6 working scale + 1/2)', dist(p('0'), p('5')), 3.43],
  ['13 -> 19  (1/12 working scale)', dist(p('13'), p('19')), 1.56],
  ['16 -> 29  (1/6 working scale)', dist(p('16'), p('29')), 2.94],
  ['10 -> W   (down the 9-10 line)', dist(p('10'), p('W')), 2.47],
  // Horizontal separation, not the distance: 24 is 1/2in back AND 1/2in down from 12,
  // so |12->24| is 11/16in and comparing it against the plate's horizontal 0.42in would
  // manufacture a 0.29in discrepancy out of two different quantities. This is
  // `docs/mistakes.md` §1 in miniature — measuring the right thing, from the right thing.
  ['12 -> 24  (1/2in toward the back)', p('12').x - p('24').x, 0.42],
  ['12 -> 24  (1/2in below the chest line)', p('12').y - p('24').y, 0.37],
  ['16 -> 30  (the opening)', dist(p('16'), p('30')), 8.81],
  ['16 -> 31  (the length)', dist(p('16'), p('31')), 21.32],
];
console.log('     span                                  drafted      drawn      delta');
for (const [name, got, want] of drawn) {
  const delta = got - want;
  const flag = Math.abs(delta) > 0.4 ? '  <-- OUTSIDE the plate\'s scatter' : '';
  console.log(
    `     ${name.padEnd(36)} ${formatInches(got).padStart(9)}  ${formatInches(want).padStart(9)}  ` +
      `${(delta >= 0 ? '+' : '') + delta.toFixed(2)}in${flag}`,
  );
}
console.log('\n  16 -> 31 is the draft\'s one real disagreement with its own plate, and the second');
console.log('  waistcoat has now settled which of the two is wrong. First Course pp. 47-49 applies');
console.log('  the identical measure the identical way, lands on ITS engraving to an eighth of an');
console.log('  inch, and puts the bottom of the front within a sixteenth of this one on the same');
console.log('  body. The construction is right; this plate is not. Deducting the back neck as a');
console.log('  curve (3.54in) rather than a chord (3.48in) was the other candidate and moves it by');
console.log('  a sixteenth, not by two inches.');

// ---------------------------------------------------------------------------

section('SEAMS THAT GET SEWN TO EACH OTHER');
console.log('\n  A number the book never states that its own construction is supposed to produce —');
console.log('  the strongest check available (reading doc §4). Chords here, not shaped runs, so');
console.log('  these move once the seams are built; the comparison is what matters.\n');

const backShoulder = dist(p('6'), p('11'));
const foreShoulder = dist(p('18'), p('16'));
const beyond16 = dist(p('16'), p('C'));
console.log(`     back shoulder      6 -> 11        ${formatInches(backShoulder).padStart(9)}`);
console.log(`     forepart shoulder  18 -> 16       ${formatInches(foreShoulder).padStart(9)}`);
console.log(
  `\n     difference: ${(foreShoulder - backShoulder >= 0 ? '+' : '') + (foreShoulder - backShoulder).toFixed(3)}in` +
    `  — the back longer, which is what a shoulder seam wants.`,
);
console.log('     Drafted in on purpose: "17 from 16 is 1/4in less than from 6 to 11 on the back",');
console.log('     and then 18 is dropped 1/2in below 17, which gives most of the quarter inch back.');
console.log(
  `\n     16 -> C is a further ${formatInches(beyond16)}, and is NOT part of this seam: "continue the run of`,
);
console.log('     forepart shoulder 3/4in BEYOND 16 to C" — you continue a run beyond where it had');
console.log('     got to. It is the top of the opening, where the');
console.log('     neck-pieces are attached. Measuring the seam as 18 -> C instead made these two look');
console.log('     5/8in apart, and that figure stood as an open question until p. 81 settled it.');

const backSide = dist(p('24'), p('25')) + dist(p('25'), p('26'));
const foreSide = dist(p('24'), p('27')) + dist(p('27'), p('28'));
console.log(`\n     back side seam     24 -> 25 -> 26 ${formatInches(backSide).padStart(9)}`);
console.log(`     forepart side seam 24 -> 27 -> 28 ${formatInches(foreSide).padStart(9)}`);
console.log(
  `     difference: ${(foreSide - backSide >= 0 ? '+' : '') + (foreSide - backSide).toFixed(3)}in` +
    `  — and 28 is drafted ${formatInches(p('28').y - p('26').y)} above 26, which is the same figure.`,
);
console.log('     Not a defect. The tailor: "the back IS longer. the pieces are only joined until');
console.log('     the balance mark above" — the seam is sewn from 24 down to the slit about 1 1/2in');
console.log('     up from the hem, and the whole step lies below it.');

// ---------------------------------------------------------------------------

section('THE WAIST, AND THE EASE');
console.log('\n  Unlike a trouser, the waist is applied ONCE across both pieces and the surplus is');
console.log('  removed at the side seam, so the arithmetic is a different shape from the one in');
console.log('  reading doc §6 step 7. Both figures come from waistcoatEase(), which is the only');
console.log('  implementation of this sum — they are quoted in the tests and the source README');
console.log('  too, and a number written down three times is mistakes.md §17 waiting to happen.\n');

const ease = waistcoatEase(m);
const backLine = p('3').x;
const centreFront = p('22').x;
const sideSuppression = dist(p('22'), p('23'));
const dart = frontDart(points);
const rows: Array<[string, number]> = [
  ['3 to 22, as drafted', centreFront - backLine],
  ['less the back dart', -0.75],
  ['less the side-seam suppression (22 to 23)', -sideSuppression],
  ['less the front fish dart', -dart.width],
  ['less the side seam, both sides', -0.5],
  ['less the centre back — NET, so nothing', -0],
];
let total = 0;
for (const [name, v] of rows) {
  total += v;
  console.log(`     ${name.padEnd(46)} ${(v >= 0 ? ' ' : '') + formatInches(v).padStart(9)}`);
}
console.log(`     ${'='.repeat(46)} ${formatInches(total).padStart(10)}  finished half`);
console.log(`     the garment measures at the waist              ${formatInches(ease.waistFinished).padStart(9)}`);
console.log(`     the body measures                              ${formatInches(m.waist).padStart(9)}`);
console.log(`     WAIST EASE                                     ${formatInches(ease.waistEase).padStart(9)}`);

console.log(`\n     1 to 15, as drafted                            ${formatInches(p('15').x - p('1').x).padStart(9)}`);
console.log(`     less the side seam, both sides                 ${formatInches(-0.5).padStart(9)}`);
console.log(`     the garment measures at the chest              ${formatInches(ease.chestFinished).padStart(9)}`);
console.log(`     the body measures                              ${formatInches(m.chest).padStart(9)}`);
console.log(`     CHEST EASE                                     ${formatInches(ease.chestEase).padStart(9)}`);

console.log('\n  The centre back is the ONE net edge on either piece: 0 is the nape, on the body\'s');
console.log('  own centre back, so a turning inside it would take half an inch out of the back');
console.log('  neck. Tailor-confirmed, and the ease is what confirmed it — carrying a turning');
console.log('  there gives 1 1/2in at the chest and 1/2in at the waist instead of 2in and 1in.');
console.log('\n  The garment nips in, 2in at the chest to 1in at the waist, which is what a fitted');
console.log('  waistcoat should do. For comparison the trouser drafts run about 1/2in of');
console.log('  waist ease; a waistcoat is worn over a shirt.\n');

section('THE FRONT DART');
console.log('\n  The drafting text never places it — Section A says only "position indicated on the');
console.log('  main draft". The construction below is the tailor\'s, and it replaces three');
console.log('  measurements off a plate that is good to 3/8in.\n');
console.log(`     widest at            halfway between 23 and 27   (${formatInches(dart.belly.x)}, ${formatInches(dart.belly.y)})`);
console.log(`     axis points at       14, the centre of chest     (${formatInches(p('14').x)}, ${formatInches(p('14').y)})`);
console.log(`     width                ${formatInches(dart.width)}   "standard 1/2in if nothing else specified"`);
console.log(`     the plate draws it   ${formatInches(14.13)} at the waist, 0.40in wide — 0.5in back of the`);
console.log('                          construction, which is inside what this engraving is worth.');
console.log('     It is a FISH: closed at both ends, and widest where it crosses the waist line —');
console.log('     the same rule the trouser drafts follow, arrived at here independently.');

section('THE SCYE');
console.log('\n  The armhole is one shape, scaled — the tailor\'s rule — and the construction points');
console.log('  around it place it rather than determine it. Two things are checked here: that it');
console.log('  bends ONE WAY on each half, and how it compares with the tailor\'s shaper, whose');
console.log('  geometry is in docs/sources/shapers/armhole/.\n');

const scye = draftWaistcoatPieces(m).edges;
const curv = (path: Path) => {
  const pts = flatten(path).filter((_, i) => i % 3 === 0);
  const k: number[] = [];
  for (let i = 2; i < pts.length; i++) {
    const a = pts[i - 2]!, b = pts[i - 1]!, c = pts[i]!;
    let dt = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    const s2 = (dist(a, b) + dist(b, c)) / 2;
    if (s2 > 1e-9) k.push(dt / s2);
  }
  return k;
};
const len = (path: Path) => {
  const pts = flatten(path);
  let t = 0;
  for (let i = 1; i < pts.length; i++) t += dist(pts[i - 1]!, pts[i]!);
  return t;
};
interface ScyeRow { name: string; L: number; LS: number; k: number[]; ks: [number, number] }
const scyeRows: ScyeRow[] = [
  { name: 'back  11 -> 24', L: len(scye['back scye']!), LS: 9.576, k: curv(scye['back scye']!), ks: [0.017, 0.394] },
  { name: 'front 18 -> 24', L: len(scye['front scye']!), LS: 9.689, k: curv(scye['front scye']!), ks: [0.030, 0.483] },
];
console.log('     half             length   shaper    curvature, per inch      shaper        reverses');
for (const { name, L, LS, k, ks } of scyeRows) {
  const abs: number[] = k.map((v: number) => Math.abs(v));
  const lo = Math.min(...abs);
  const hi = Math.max(...abs);
  const signs: number[] = k.filter((v: number) => Math.abs(v) > 0.02).map((v: number) => Math.sign(v));
  const flips = signs.filter((v: number, i: number) => i > 0 && v !== signs[i - 1]).length;
  console.log(
    `     ${name.padEnd(16)} ${L.toFixed(2).padStart(6)} ${LS.toFixed(2).padStart(8)}    ` +
      `${lo.toFixed(3)} -> ${hi.toFixed(3)}     ${ks[0].toFixed(3)} -> ${ks[1].toFixed(3)}    ${flips}`,
  );
}
console.log('\n  The back half is a straight run from 11 to the 3/4in hollow at W and then ONE');
console.log('  clothoid into 24 — dead flat where it leaves the shoulder point, turning harder and');
console.log('  harder to a 2.7in radius under the arm. Its curvature cannot reverse, by');
console.log('  construction, which is what an armhole wants and what the spline it replaced did');
console.log('  not manage: that one changed sign at the shoulder point, so the flattest place in');
console.log('  the whole armhole was a reversal.');
console.log('\n  The front half still runs through the points the book names — the 1/2in hollow at');
console.log('  21, then 20, then 13 — because the text says outright that it passes through them.');
console.log('  A single clothoid from 18 misses 13 by 0.54in on the small side, so this half is');
console.log('  three things on a run rather than two and cannot be one.\n');

section('THE JOINS, AND THE CORNER LEFT IN WHAT CROSSES THEM');
console.log('\n  Butt the two pieces together along the seam, look at the edge that runs across it,');
console.log('  and blend it if it does not run smoothly. That is the tailor\'s check and this is');
console.log('  it in one number per join: 0 is an edge that runs straight on across the');
console.log('  stitching. The scye crosses TWO of the three, which nothing in the four trouser');
console.log('  drafts does, so the armhole is smooth only if both come out small.\n');

const breaks = waistcoatBreaks(m);
const joinRows: Array<[string, string, string, number]> = [
  ['centre back seam', 'back to its own mirror', 'the back neck', breaks.centreBackSeam],
  ['shoulder seam', 'back to forepart, at 11/18', 'the scye', breaks.shoulderSeam],
  ['side seam', 'back to forepart, at 24', 'the scye', breaks.sideSeam],
];
for (const [name, what, crossing, deg] of joinRows) {
  console.log(`     ${name.padEnd(18)}${what.padEnd(28)}${crossing.padEnd(16)}${deg.toFixed(2).padStart(7)}°`);
}
console.log('\n  All three are square by construction, and each by a different one:');
console.log('     centre back  a mirror join carries a direction onto its own reflection only where');
console.log('                  the crossing edge meets the seam at a right angle, so the back neck is');
console.log('                  drafted leaving 0 horizontally;');
console.log('     side seam    both side seams leave 24 along ONE line, squared down to the balance');
console.log('                  mark 2in below it, so joining the pieces turns neither. The engraving');
console.log('                  draws them as one line to the arrows and forking below;');
console.log('     shoulder     the front scye\'s tangent at 18 is derived from the back\'s at 11');
console.log('                  through the join, rather than left to the curve fitter.');
console.log('\n  The side seam was 15.25 deg before, which was exactly the angle the two seams left 24');
console.log('  at: both scyes are drawn level there, so everything that reached the garment came from');
console.log('  the seams. The shoulder was 18.88 deg.');

console.log(`\n${'='.repeat(RULE)}`);
console.log('Correct a reading and its resolve together, in src/draft/mtoc/singleBreastedWaistcoat.ts.');
console.log('The source, transcribed verbatim: docs/sources/mtoc/single-breasted-waistcoat/\n');
