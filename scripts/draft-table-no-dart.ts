/**
 * Print the Müller no-dart trouser's interpretation table — Basic Block:
 * Trousers Without Dart, Fundamentals Menswear pp. 34–39.
 *
 * `mullerTable.ts` says what a Müller table prints and why it is separate from
 * the English `draftTable.ts`. What is here is only what is this chapter's: six
 * figures, every one of them placed oversize (+4.2 % to +13.6 %, one
 * anisotropic), and the first Müller front that does NOT close to ¼ Wbg — no
 * suppression and only 2.5 of taper leave it half a centimeter over, absorbed
 * by the back's ½ Wbg + 4.3 formula.
 *
 *   npm run draft:table:no-dart
 */

import {
  NO_DART_EXAMPLE_MEASURES,
  NO_DART_TROUSER_POINTS,
  BACK_DART_TOTAL,
  draftNoDartTrousers,
  type NoDartTrouserPointId,
} from '../src/draft/muller/noDartTrousers';
import * as pieces from '../src/draft/muller/noDartTrouserPieces';
import { dist } from '../src/geom/vec';
import { formatCm as cm } from '../src/units';
import { mullerTable, type WaistRow } from './mullerTable';

const m = NO_DART_EXAMPLE_MEASURES;
const { points, d } = draftNoDartTrousers(m);
const { seams } = pieces.draftNoDartTrouserPieces(m);
const p = (id: NoDartTrouserPointId) => points[id];

const frontWaist = dist(p('waistSideRaised'), p('cfWaist'));
const backWaist = dist(p('bWaistMark'), p('bCbTop'));
const waistRows: readonly WaistRow[] = [
  [
    'front waist as drafted (chord)',
    frontWaist,
    `against ¼ Wbg = ${cm(m.waistband / 4)} — over by ${cm(frontWaist - m.waistband / 4)}, uncorrected on this front`,
  ],
  ['back waist as drafted (chord)', backWaist],
  ['less the two back darts', -BACK_DART_TOTAL],
];

mullerTable({
  title: 'BASIC BLOCK: TROUSERS WITHOUT DART (Müller)',
  intro: [
    "Drafting space is y-UP, in CENTIMETERS. A is the origin, bottom-left. The block's",
    'slimming taken to its end: NO front suppression at all — no pleat, no dart — the fit',
    'cut away at the edges (C.F. taper 1.5, knee taper 1.5, "no extra width" at the hip),',
    'Ftw below the quarter hip for the first time, and the 2 cm shorter side length taken',
    'entirely out of the body rise (Br 20).',
  ],
  measures: m,
  derived: d,
  points,
  defs: NO_DART_TROUSER_POINTS,
  seams,
  edges: pieces,
  seatSeam: pieces.buildNoDartSeatSeam,

  drawing: {
    note: [
      'This chapter mixes 200-dpi rasters with two true-vector figures (front fig. 3,',
      "back fig. 3) — and all six break the book's 1:6 promise, placed +4.2% to +13.6%",
      'oversize varying per figure, front fig. 2 anisotropic on top. Internally each is',
      "exact, so every drawn value below was measured inside that figure's own proven",
      'frame. ±0.1–0.2 raster tolerance; source README has the method. The hipline row',
      "is the known stale-artwork delta, carried per the one-pleat's settlement.",
    ],
    rows: [
      ['hipline above crotch line', p('hip').y - p('crotch').y, 7.1, 'text formula 8.1 carried; every figure in this chapter draws the stale 7.1 (7.05–7.16), the vector pair included'],
      ['waistline above crotch line', p('waist').y - p('crotch').y, 20.0, 'Br 20 = Sl 101 − Is 81 — the shortened rise, drawn true in both finished figures (20.06 and 20.01)'],
      ['C.F. top from the vertical', p('cfWaist').x, 23.5, 'Ftw − 1.5 taper — fig. 3 (vector) draws the top 1.52 left of the perpendicular'],
      ['C.F. at the hipline', p('cfHip').x - p('ftw').x, 0.0, '"no extra width" — fig. 2\'s bold C.F. crosses its drawn perpendicular dead on the hipline (fig. 3 draws it ~1 low, artwork noise)'],
      ['front creaseline from the vertical', p('creaseWaist').x, 15.55, 'half of Ftw + Fcw, confirmed by both front figures\' own frames'],
      ['back creaseline right of front', p('bCreaseHip').x - p('creaseWaist').x, 0.98, 'range 1–1.5; centre tick 0.98, Bcw tick corroborates at 0.99 — all four Müller drafts on 1.0'],
      ['centre-back raise up the sideseam', p('bCbRaised').y - p('crotch').y, 2.0, 'range 2–3; drawn 1.98 (fig. 1) and 2.04 (fig. 2) — down from every sibling\'s 2.5: "a smaller amount for a more slanted centre back"'],
      ['centre-back foot right of back creaseline', p('bBcw').x - p('bCreaseHip').x, 7.0, '½ Tbtw − Bcw = 7.0; drawn 7.99 − 0.98 — confirms Tbtw 42.8/Bcw 14.4 in place'],
      ['smaller back dart length', dist(p('dartSmallCentre'), p('dartSmallTip')), 7.0, 'labelled 7 in fig. 3 (text layer agrees) — shortened from the siblings\' 7.5; intake 1.8 from the body text'],
      ['larger back dart length', dist(p('dartBigCentre'), p('dartBigTip')), 9.5, 'labelled 9.5 in fig. 3 — the one-pleat\'s larger dart, unchanged through every variation'],
    ],
  },

  waist: {
    heading: 'THE WAIST ARITHMETIC',
    note: [
      'The first Müller front that does NOT close to ¼ Wbg: no suppression, and only',
      "2.5 of stated taper — 25 − 1.5 − 1 = 22.5, half a centimeter over. The back's",
      'waistband formula absorbs it: the front waist is transferred AS MEASURED (no',
      '"minus the intake" clause this time) and ½ Wbg + 4.3 is measured back from its',
      'end, so the surplus simply shifts the back\'s share down. Run here off the',
      'drafted points, so a misread span breaks the sum in view.',
    ],
    rows: waistRows,
    half: frontWaist + backWaist - BACK_DART_TOTAL,
    footnotes: [
      `front sideseam taper (vertical to waistSide): ${cm(p('waistSide').x)} — stated flat, 1 cm, not a remainder`,
      `back sideseam remainder (bWaistSide to the mark): ${cm(dist(p('bWaistSide'), p('bWaistMark')))} — the book asks "1 cm to 1.5 cm"`,
    ],
  },

  hip: {
    page: 38,
    note: [
      '"Measure the hipline (A) on the front trouser pattern and the perpendicular line',
      '(B) on the back trouser pattern. Add both measurements and deduct ½ of the hip',
      'girth." The book\'s worked example for THIS draft: A + B = 52.8, ½ ease = 1.8 —',
      'against the dart draft\'s 54.3 and 3.3: "trousers with a slim fit made from',
      'non-stretch fabric. Use a stretch fabric for less than 1.5 cm wearing ease."',
    ],
    bNote: (B) => `(the fig. 3 check: ¼ Hg + ${cm(B - m.hip / 4)} — text and label both ask 2 to 3, nothing stale)`,
    bookAB: 52.8,
    bookEase: 1.8,
  },

  joins: {
    note: [
      'Butt the pieces together along each seam and look at the edge that crosses the',
      'stitching: 0° is an edge that runs straight on across. All four are 0 by',
      "construction — two of the pinnings being the book's own instructions, as on all",
      'three siblings ("perpendicular to the centre front"; "check if the angle at the',
      'centre back is almost perpendicular").',
    ],
  },

  inseams: {
    note: [
      '"Transfer the front inseam length minus 0.7 cm to the back inseam." The same',
      'deliberate 0.7 as all three siblings: the back drafts short and the make',
      'stretches it on.',
    ],
  },

  source: {
    module: 'src/draft/muller/noDartTrousers.ts',
    docs: 'docs/sources/muller/no-dart-trousers/',
  },
});
