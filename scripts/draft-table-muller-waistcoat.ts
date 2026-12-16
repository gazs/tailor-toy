/**
 * Print the Müller Basic Waistcoat Block's interpretation table —
 * *Fundamentals Menswear*, pp. 62–67.
 *
 * Standalone, for the two reasons the English waistcoat tables are: `draftTable.ts`
 * is typed to the trouser `Measures` and prints trouser sections, and `mullerTable.ts`
 * is typed to `MullerBlockDerived` and prints a hip verification, an inseam split and
 * a seat seam, none of which a waistcoat has. What it borrows from both is the
 * formatting (`RULE`, `section`, `wrap`) and the metric formatter.
 *
 * What this prints that neither of them does:
 *
 * - **the three text-vs-diagram conflicts**, side by side with what each costs;
 * - **the book's own two checks** — the ease verification it asks for on p. 65, and
 *   the seam transitions it asks for on p. 67;
 * - **the 4 cm separation**, taken out of every girth in view rather than silently.
 *
 *   npm run draft:table:muller-waistcoat
 */

import {
  BUTTON_SPACING,
  FRONT_SIDE_AT_WAIST,
  MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  MULLER_WAISTCOAT_POINTS,
  SHOULDER_TRIM,
  draftMullerWaistcoat,
  type MullerWaistcoatPointId,
} from '../src/draft/muller/basicWaistcoat';
import { dist } from '../src/draft/bookGeometry';
import { mullerWaistcoatBreaks, mullerWaistcoatNeckBreak } from '../src/draft/muller/waistcoatJoins';
import {
  draftMullerWaistcoatPieces,
  mullerWaistcoatEase,
} from '../src/draft/muller/waistcoatPieces';
import { flatten } from '../src/geom/path';
import { formatCm } from '../src/units';
import { RULE, section, wrap } from './draftTable';
import { edgeLength } from '../src/geom/arclen';

const m = MULLER_WAISTCOAT_EXAMPLE_MEASURES;
const { points, d } = draftMullerWaistcoat(m);
const p = (id: MullerWaistcoatPointId) => points[id];
const { edges, shaping } = draftMullerWaistcoatPieces(m);

const cm = (v: number): string => formatCm(v).padStart(9);

/** Where the front edge is at a given height — it is a curve, so it wants flattening. */
function xOfEdge(y: number): number {
  const pts = flatten(edges['front edge']!);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
  }
  throw new Error('xOfEdge: the front edge never reaches that height');
}
const signed = (v: number): string => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;

// ---------------------------------------------------------------------------

console.log('\nBASIC WAISTCOAT BLOCK FOR NORMAL SIZES (Müller, pp. 62-67) — interpretation table');
console.log('='.repeat(RULE));
console.log(`Measures (size 50): Bh ${m.bodyHeight}, Cg ${m.chest}, Wg ${m.waist} — all cm, and the draft is NET`);
console.log(
  `Derived:  Nw ${formatCm(d.neckWidth)}   Sd ${formatCm(d.scyeDepth)}   Bwl ${formatCm(d.backWaistLength)}   ` +
    `Ad ${formatCm(d.armholeDepth)}   Bw ${formatCm(d.backWidth)}   Sw ${formatCm(d.scyeWidth)}   ` +
    `Cw ${formatCm(d.chestWidth)}   Abw ${formatCm(d.abdomenWidth)}`,
);
console.log(
  `          total width ${formatCm(d.totalWidth)} less 1/2 chest girth ${formatCm(m.chest / 2)} = ${formatCm(d.chestEase)} of ease at the chest`,
);
console.log('Drafting space is y-UP, in CENTIMETERS. N is the origin, at the top of the vertical');
console.log('baseline and at the nape, so the draft builds DOWNWARD. x runs toward the FRONT, where');
console.log('the book drafts "from right to left" — so this is the mirror of the printed figures.');
console.log('');
console.log('THE FRONT IS LAID OUT 4 CM FURTHER OUT THAN IT IS CUT. "the scye width plus 4 cm for the');
console.log('separation of the front and back pattern". Any span below that crosses from one piece to');
console.log('the other is 4 cm longer than the garment; the ease section takes it out explicitly.');

// ---------------------------------------------------------------------------

section('WHERE THE CHART CLOSED THIS BOOK’S RANGES');
console.log('\n  Four of the eight auxiliary measures are printed with a range. The size-50 chart on');
console.log('  p. 62 closes all four, and where each sits inside its range is the only thing this');
console.log('  draft knows about how the author would move it for another figure.\n');
const ranges: Array<[string, string, number, string]> = [
  ['Bwl  back waist length', '1/4 Bh + 1.5 to 2', d.backWaistLength, 'chart 46.0 -> +1.75, dead centre'],
  ['Bw   back width', '2/10 Cg + 0 to 1', d.backWidth, 'chart 20.5 -> +0.5, the middle'],
  ['Sw   scye width', '1/8 Cg + 0 to 0.5', d.scyeWidth, 'chart 13.0 -> +0.5, the top'],
  ['Cw   chest width', '1/4 Cg - 3.5 to 4', d.chestWidth, 'chart 21.0 -> -4, the deeper end'],
  ['Abw  abdomen width', '1/4 Wg - 0.5 to 1', d.abdomenWidth, 'chart 21.5 -> -1, the deeper end'],
];
for (const [name, formula, got, note] of ranges) {
  console.log(`     ${name.padEnd(24)} ${formula.padEnd(20)} ${cm(got)}   ${note}`);
}
console.log('\n  Two more ranges are closed by the DRAWING rather than by the chart, because the chart');
console.log('  has no row for them: the back reaches 10 cm below the waist (range 10-11, and fig. 8');
console.log('  labels the whole back Lg 56 against a 46 cm back waist length), and the front reaches');
console.log('  1/3 Bwl + 2.6 (range +2 to +3, drawn 17.97 and 17.99 below the waist in two figures).');

// ---------------------------------------------------------------------------

section('THE THREE PLACES THE TEXT AND THE DRAWING DISAGREE');
console.log('\n  All three are carried PER THE DRAWING and all three are listed for the tailor. The');
console.log('  book is not silent in any of them — in two of the three the figure printed ON the');
console.log('  diagram contradicts the figure printed in the body text beside it.\n');
const conflicts: Array<[string, string, string, string]> = [
  [
    'the back shoulder',
    'text: "Extend … 2 cm to the left"',
    `carried: TRIMMED ${formatCm(SHOULDER_TRIM)} toward the C.B.`,
    'fig. 4 draws the arrow inward; fig. 7 measures 2.02 inward; and p. 68 writes "Trim the shoulder width 2 cm"',
  ],
  [
    'the front side seam at the waist',
    'text: "measure 2 cm from the front pitch line"',
    `carried: ${formatCm(FRONT_SIDE_AT_WAIST)}`,
    "fig. 4's own label reads 2.5; the front side seam is drawn at 35.81 where 2.5 computes 35.93 and 2 computes 36.43, and the back's follows at 29.95 against 30.00 and 30.50",
  ],
  [
    'the button spacing',
    'text: "the remaining buttons 6 cm apart"',
    `carried: ${formatCm(BUTTON_SPACING)}`,
    "fig. 8's own labels read 5.5 and its six drawn buttonholes measure 5.50-5.55",
  ],
];
for (const [what, text, carried, why] of conflicts) {
  console.log(`     ${what}`);
  console.log(`        ${text}`);
  console.log(`        ${carried}`);
  console.log(`        ${wrap(why, 80, ' '.repeat(8))}`);
  console.log('');
}
console.log('  What the middle one does NOT cost, which is the part worth stating: the ease. The back');
console.log('  side seam is laid off from the front\'s by the intake, so the two waist spans add to');
console.log(`  1/2 Wg + 6.5 whatever this figure is, and the finished waist ease is ${formatCm(mullerWaistcoatEase(m).waistEase / 2)} per half on`);
console.log('  either reading. The book\'s own verification cannot tell them apart. What the half');
console.log('  centimetre moves is where the side seam sits BETWEEN the two pieces — so the drawing');
console.log('  has to settle it, and it does, on both seams at once.');

// ---------------------------------------------------------------------------

section('THE POINTS');
let part = '';
for (const def of MULLER_WAISTCOAT_POINTS) {
  if (def.part !== part) {
    part = def.part;
    const name = part === 'back' ? "back — Müller's \"Back Pattern\"" : "front — Müller's \"Front Pattern\"";
    console.log(`\n--- ${name.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - name.length))}`);
  }
  const q = p(def.id);
  console.log(`\n  ${String(def.id).padEnd(18)}(${q.x.toFixed(2).padStart(7)}, ${q.y.toFixed(2).padStart(7)})`);
  console.log(`      book:    ${wrap(def.book, 80, ' '.repeat(15))}`);
  console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
}

// ---------------------------------------------------------------------------

section('AGAINST THE DRAWING');
console.log('\n  This chapter does NOT keep the book\'s 1:6 promise, so nothing below was measured');
console.log('  against the nominal scale. Every figure was measured inside its own proven frame:');
console.log('  fig. 7 (p. 65) calibrates at 25.94 px per body-cm at 400 dpi against a nominal 26.25');
console.log('  (-1.2%) and fig. 8 (p. 66) at 26.76 (+2.0%), and fig. 7\'s three stated vertical spans');
console.log('  agree with each other to 0.1%. Read the residuals as worth about 0.1-0.2 cm.\n');
const drawn: Array<[string, number, number, string]> = [
  ['centre back taper at the waist', p('cbWaist').x - p('waistCB').x, 2.51, 'fig. 7 — and this is what proved its frame'],
  ['back hem below the waistline', p('waistCB').y - p('cbHem').y, 9.99, 'range 10-11'],
  ['back width line, from the C.B. SEAM', p('bwTop').x - p('cbChest').x, 20.42, 'from the BASELINE it draws 21.30 against a stated 20.5'],
  ['front pitch line, from the C.B.', p('frontPitchChest').x, 38.30, 'Bw + Sw + 4'],
  ['centre front, from the C.B. SEAM', p('chestCF').x - p('cbChest').x, 58.45, "the chart's total width 54.5, plus the 4 cm separation"],
  ['back shoulder trim', dist(p('shoulderSlope'), p('shoulderTrim')), 2.07, 'along the guideline — the text says extend'],
  ['back neck extension', dist(p('neckShoulder'), p('neckExtended')), 1.20, 'stated 1; the direction is NECK_ARRIVAL_DEG'],
  ['back armhole at its hollow’s height', 17.933, 17.90, 'the station is hit; the drawn deepest ink is 2 cm higher'],
  ['front armhole at its hollow’s height', 40.933, 40.82, 'ditto, and the drawn deepest ink is 3.5 cm lower'],
  ['back side seam at the waist', p('backSideWaist').x, 29.95, 'placed by the intake, not measured'],
  ['front side seam at the waist', p('frontSideWaist').x, 35.81, ''],
  ['back hem corner', p('backSideHem').x, 30.96, ''],
  ['front hem corner', p('frontSideHem').x, 34.85, ''],
  ['back dart on the hemline', p('backDartWaist').x, 14.75, 'halfway along the hem, then 2 to the back'],
  ['front dart off the middle line', p('midWaist').x - p('frontDartWaist').x, 2.15, '1/10 Abw'],
  ['front hem guideline below the waist', p('waistCB').y - p('cfHem').y, 17.97, 'fig. 8 repeats it at 17.99'],
  ['the waist tape’s end, from the C.B.', p('waistTapeEnd').x, 8.30, 'fig. 6 brackets the intake from here to the C.B. seam'],
  ['top button below the shoulder line', -p('buttonTop').y, 28.49, 'fig. 8'],
  ['bottom button below the shoulder line', -p('buttonBottom').y, 56.05, 'fig. 8'],
  ['button stand off the centre front', p('standWaist').x - p('waistCF').x, 1.49, 'stated 1.5'],
  ['front point, back from the centre front', p('cfHem').x - p('frontPoint').x, 3.96, 'stated 4'],
  // The opening, traced down fig. 8's BOLD stroke — the hairline beside it is the
  // centre front, and reading that as the edge is `docs/mistakes.md` §12g.
  ['front edge 8 cm below the neck point', xOfEdge(-8), 51.79 + 0.15, "fig. 8 reads 0.15 low in x against the construction on every span"],
  ['front edge 20 cm below it', xOfEdge(-20), 57.23 + 0.15, 'the ruled stretch: 0.44-0.48 run per cm of drop'],
];
console.log('     span                                        drafted      drawn      delta');
for (const [span, got, want, why] of drawn) {
  console.log(`     ${span.padEnd(43)} ${cm(got)}  ${cm(want)}  ${signed(got - want).padStart(7)}  ${why}`);
}

// ---------------------------------------------------------------------------

section('SEAMS THAT GET SEWN TO EACH OTHER');
console.log('\n  Numbers the book never states that its own construction is supposed to produce.\n');

const backShoulderLen = edgeLength(edges['back shoulder']!);
const frontShoulderLen = edgeLength(edges['front shoulder']!);
console.log(`     back shoulder                        ${cm(backShoulderLen)}`);
console.log(`     front shoulder                       ${cm(frontShoulderLen)}`);
console.log(`     difference: ${signed(frontShoulderLen - backShoulderLen)}`);
console.log('     Step 7 makes the front SHORTER by "0 cm to 0.3 cm", taken here at the middle 0.15.');
console.log('     Step 8 then raises the back\'s whole shoulder seam 0.5 (which changes nothing) and');
console.log('     the front\'s NECK END alone by the same 0.5, which lengthens the front by 0.15 and');
console.log('     gives the whole transfer back. The two finish level. Whether the author meant the');
console.log('     raise to eat the transfer, or meant the front shoulder point to rise with it, the');
console.log('     text does not say — a question for the tailor.');

const backSideLen = edgeLength(edges['back side seam']!);
const frontSideLen = edgeLength(edges['front side seam']!);
console.log(`\n     back side seam                       ${cm(backSideLen)}`);
console.log(`     front side seam                      ${cm(frontSideLen)}`);
console.log(`     difference: ${signed(frontSideLen - backSideLen)}  — equal, which is what "the same length" asks for.`);
console.log('\n     And the two hem corners land on each other: the back springs 1 cm forward and the');
console.log(`     front 1 cm back, so with the 4 cm separation taken out they sit ${formatCm(Math.abs(p('backSideHem').x + 4 - p('frontSideHem').x))} apart.`);

console.log(`\n     the armhole, all round               ${cm(edgeLength(edges['back scye']!) + edgeLength(edges['front scye']!))}`);
console.log(`        back ${formatCm(edgeLength(edges['back scye']!))} + front ${formatCm(edgeLength(edges['front scye']!))}, AFTER step 9. See the next section.`);

// ---------------------------------------------------------------------------

section('STEP 9 — CUT TO THE DART END POINT AND OVERLAP THE ARMHOLE');
console.log('\n  "Cut through the front and back pattern from the armholes to the dart end points …');
console.log('  Overlap the front and back pattern pieces 0.5 cm each at the armhole curves for a');
console.log('  better fit at the armhole. The back dart opens at the hem and the front dart intake');
console.log('  at the hem is larger." A dart rotation: the cut stops at the dart end point, which');
console.log('  fig. 9 labels Pp, and everything on the side-seam side of it swings about that hinge.\n');
console.log('     piece   cut radius    swing     armhole before    after     lost    dart opens at hem');
for (const [name, s9, r] of [
  ['front', shaping.front, shaping.frontReport],
  ['back', shaping.back, shaping.backReport],
] as const) {
  console.log(
    `     ${name.padEnd(7)} ${cm(r.radius)}   ${r.swingDeg.toFixed(2)}°   ` +
      `${cm(r.armholeBefore)}  ${cm(r.armholeAfter)}  ${cm(r.armholeBefore - r.armholeAfter)}   ${cm(r.dartOpensAtHem)}` +
      `   (cut foot ${s9.foot.x.toFixed(2)}, ${s9.foot.y.toFixed(2)})`,
  );
}
console.log('\n  The overlap is exactly the stated 0.5 at each cut, by construction — the swing IS');
console.log('  0.5/radius. What the armhole loses is a little more, because "blend the front and');
console.log('  back armhole curve" is taken as a redraw of the run through its own hollow with the');
console.log('  underarm in its new place, not as a splice. Reported rather than engineered.');
console.log('\n  The cut is placed by step 8: "Mark the cutting lines for the armhole shaping from');
console.log('  the dart end points PERPENDICULAR TO the front and back armhole" — the nearest point');
console.log('  on the curve. Fig. 8 draws the front\'s at a radius of 9.50 against this 9.46, and');
console.log('  prints a right-angle mark where it meets the armhole.');
console.log('\n  Everything the swing carries moves RIGIDLY, which is why the two side seams are');
console.log('  still the same length afterwards and why both joins above are still zero.');

// ---------------------------------------------------------------------------

section("VERIFY THE EASE — the book's own check, p. 65, and it is the BLOCK's");
console.log('\n  "Measure and verify the amount of ease included at the chest and at the waist and');
console.log('  compare these measurements with the calculation in the measurement chart." Fig. 7');
console.log('  prints its two answers on the drawing: 4.5 cm ease at the chest and 3.5 at the waist.');
console.log('  Run here off the drafted points, so a misread span breaks the sum in view — and off');
console.log('  the points, which are the BLOCK\'s: the book verifies at step 7, before step 9 cuts.\n');
const ease = mullerWaistcoatEase(m);
const gapChest = p('frontSideChest').x - p('backSideChest').x;
const gapWaist = p('frontSideWaist').x - p('backSideWaist').x;
const rows: Array<[string, number, string]> = [
  ['chest line, C.B. seam to C.F.', p('chestCF').x - p('cbChest').x, 'across both pieces as drawn'],
  ['less the drawing separation', -gapChest, 'the book’s own 4 cm, by construction'],
  ['= half the finished chest', ease.chestFinished / 2, `against 1/2 Cg ${formatCm(m.chest / 2)}`],
  ['waistline, C.B. seam to C.F.', p('waistCF').x - p('cbWaist').x, 'across both pieces as drawn'],
  ['less the gap at the waist', -gapWaist, 'the INTAKE — the two side seams are suppressed unequally, so it is not 4'],
  ['less the back dart', -1.5, ''],
  ['less the front dart', -1.5, ''],
  ['less the turnings', -0, 'net draft — there are none'],
  ['= half the finished waist', ease.waistFinished / 2, `against 1/2 Wg ${formatCm(m.waist / 2)}`],
];
for (const [label, v, why] of rows) {
  console.log(`     ${label.padEnd(34)}${cm(v)}   ${why}`);
}
console.log(
  `\n     chest ease ${formatCm(ease.chestEase / 2)} per half (book: 4.5)     waist ease ${formatCm(ease.waistEase / 2)} per half (book: 3.5)`,
);
console.log('\n     The WAIST ease is a constant of the construction — the tape is 1/2 Wg + 6.5 and 3');
console.log('     of that is dart, so it is 3.5 per half at every figure. The CHEST ease is NOT:');
console.log('     Bw, Sw and Cw are each a fraction of the chest, so the chart\'s own total-width');
console.log('     row comes to 0.075 Cg - 3 — 4.5 at the 100 cm chest the book works, 5.1 at 108.');

// ---------------------------------------------------------------------------

section('CHECK THE SEAM TRANSITIONS — the book’s other check, p. 67');
console.log('\n  "Cut out the pattern pieces, join them at the seams and check the seam transitions.');
console.log('  Adjust and blend the seam transitions if necessary." The corner left in the crossing');
console.log('  edge, in degrees; zero is an edge that runs straight on across the stitching.\n');
for (const [name, deg] of Object.entries(mullerWaistcoatBreaks(m))) {
  console.log(`     ${name.padEnd(20)} ${deg.toFixed(4)}°`);
}
console.log(`     ${'shoulderSeam, at the NECK end'.padEnd(20)} ${mullerWaistcoatNeckBreak(m).toFixed(4)}°  <- the book's fourth check, and a real corner`);
console.log('\n  The side seam is the one with work behind it. The two pieces meet the armhole 4 cm');
console.log('  apart on the paper AND their side seams slant apart by 5°, so sewing them is a real');
console.log('  rotation — and the front armhole\'s direction at its underarm is DERIVED from the');
console.log('  back\'s through that rotation rather than left to a curve fitter. Same at the');
console.log('  shoulder. The neck end of that same seam is the book\'s fourth check, and it is NOT');
console.log('  zero: the back neck arrives at whatever its own shape gives and the front EDGE leaves');
console.log('  square to the shoulder seam, so there is a corner there to blend — which is exactly');
console.log('  what p. 67 fig. 4 draws. The fifth check is the hemline with the front dart closed.');

// ---------------------------------------------------------------------------

console.log(`\n${'='.repeat(RULE)}`);
console.log('Correct a reading and its resolve together, in src/draft/muller/basicWaistcoat.ts.');
console.log('The source, transcribed verbatim: docs/sources/muller/waistcoat/\n');
