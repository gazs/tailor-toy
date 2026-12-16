/**
 * Print the Müller dart trouser's interpretation table — Basic Block:
 * Trousers with Dart, Fundamentals Menswear pp. 29–33.
 *
 * `mullerTable.ts` says what a Müller table prints and why it is separate from
 * the English `draftTable.ts`. What is here is only what is this chapter's: how
 * its four figures calibrate (three at the book's true 1:6, back fig. 1 at 2.9%
 * oversize), and the front quarter's new mechanism — no waistband formula, just
 * three stated tapers closing to ¼ Wbg.
 *
 *   npm run draft:table:dart
 */

import {
  DART_EXAMPLE_MEASURES,
  DART_TROUSER_POINTS,
  BACK_DART_TOTAL,
  FRONT_DART,
  draftDartTrousers,
  type DartTrouserPointId,
} from '../src/draft/muller/dartTrousers';
import * as pieces from '../src/draft/muller/dartTrouserPieces';
import { dist } from '../src/geom/vec';
import { formatCm as cm } from '../src/units';
import { mullerTable, type WaistRow } from './mullerTable';

const m = DART_EXAMPLE_MEASURES;
const { points, d } = draftDartTrousers(m);
const { seams } = pieces.draftDartTrouserPieces(m);
const p = (id: DartTrouserPointId) => points[id];

const frontWaist = dist(p('waistSideRaised'), p('cfWaist'));
const backWaist = dist(p('bWaistMark'), p('bCbTop'));
// The front quarter is this chapter's finding, so it is the part shown: three
// stated tapers and the dart, closing on ¼ Wbg with no waistband formula. The
// back's two rows are summed into the half below but not printed.
const frontRows: readonly WaistRow[] = [
  ['front waist as drafted (chord)', frontWaist],
  ['less the front dart', -FRONT_DART.intake],
  ['= the front quarter', frontWaist - FRONT_DART.intake, `against ¼ Wbg = ${cm(m.waistband / 4)}`],
];

mullerTable({
  title: 'BASIC BLOCK: TROUSERS WITH DART (Müller)',
  intro: [
    'Drafting space is y-UP, in CENTIMETERS. A is the origin, bottom-left. The one-pleat',
    'block drawn slim: the front suppression changes kind, pleat -> sewn dart, Ftw carries',
    'no ease at all, and the front waist has NO waistband formula — C.F. tapered 0.5,',
    'sideseam tapered 1, dart takes 2, and 25.5 - 3.5 = 22.0 = 1/4 Wbg exactly.',
  ],
  measures: m,
  derived: d,
  points,
  defs: DART_TROUSER_POINTS,
  seams,
  edges: pieces,
  seatSeam: pieces.buildDartSeatSeam,

  drawing: {
    note: [
      "This chapter's figures are 200-dpi rasters; unlike the two-pleat's, three of the",
      "four measured keep the book's true 1:6 (back fig. 1 is 2.9% oversize, internally",
      "exact). Each drawn value below was measured after calibrating that figure's own",
      'frame. ±0.1–0.2 raster tolerance; source README has the method. The hipline row',
      "is the known stale-artwork delta, carried per the one-pleat's settlement.",
    ],
    rows: [
      ['hipline above crotch line', p('hip').y - p('crotch').y, 7.1, 'text formula 8.1 carried; every raster in this chapter draws the stale 7.1 (7.05–7.12), as both siblings\' block rasters did'],
      ['C.F. top from the vertical', p('cfWaist').x, 25.0, 'Ftw − 0.5 taper — fig. 2 draws the C.F. starting left of the perpendicular and crossing it mid-rise'],
      ['front creaseline from the vertical', p('creaseWaist').x, 15.8, 'half of Ftw + Fcw, confirmed by both front figures\' own frames'],
      ['front dart tip below the waistline', p('waist').y - p('dartFrontTip').y, 9.5, 'range 9–10; drawn 9.50 (fig. 2) and 9.41 (fig. 3), legs fitted and intersected — dead centre of the range'],
      ['front dart mouth centre off the creaseline', p('creaseWaist').x - p('fcw').x / 2, 0.0, '"centred on the front creaseline" — drawn on it to 0.2 px in both figures'],
      ['back creaseline right of front', p('bCreaseHip').x - p('creaseWaist').x, 1.02, 'range 1–1.5; centre tick 1.02, Bcw tick corroborates at 1.01 — the one-pleat\'s 1.0, where the two-pleat drew 1.2'],
      ['centre-back raise up the sideseam', p('bCbRaised').y - p('crotch').y, 2.5, 'range 2–3; this draft\'s own tick at 2.50 — all three Müller drafts agree'],
      ['centre-back foot right of back creaseline', p('bBcw').x - p('bCreaseHip').x, 6.99, '½ Tbtw − Bcw = 7.0; drawn 8.01 − 1.02 — confirms Tbtw 43.8/Bcw 14.9 in place'],
    ],
  },

  waist: {
    heading: 'THE WAIST ARITHMETIC',
    note: [
      "The book's waist closes across the four quarters with the three darts as intakes",
      'and the two sideseam gaps as shaping — run here off the drafted points, so a',
      'misread span breaks the sum in view. The front quarter is the new mechanism:',
      'no waistband formula, just three stated tapers closing to ¼ Wbg.',
    ],
    rows: frontRows,
    half: frontWaist - FRONT_DART.intake + backWaist - BACK_DART_TOTAL,
    footnotes: [
      `front sideseam taper (vertical to waistSide): ${cm(p('waistSide').x)} — stated flat, 1 cm, not a remainder`,
      `back sideseam remainder (bWaistSide to the mark): ${cm(dist(p('bWaistSide'), p('bWaistMark')))} — the book asks "1 cm to 1.5 cm"`,
    ],
  },

  hip: {
    page: 33,
    note: [
      '"Measure the hipline (A) on the front trouser pattern and the perpendicular line',
      '(B) on the back trouser pattern. Add both measurements and deduct ½ of the hip',
      'girth." The book\'s worked example for THIS draft: A + B = 54.3, ½ ease = 3.3 —',
      "against the one-pleat's 55.3 and 4.3: a centimeter less fullness, \"trousers with",
      'a slim fit made from non-stretch fabric".',
    ],
    bNote: (B) =>
      `(the fig. 3 check: ¼ Hg + ${cm(B - m.hip / 4)} — text and label both ask 2.5 to 3.5, nothing stale this time)`,
    bookAB: 54.3,
    bookEase: 3.3,
  },

  joins: {
    note: [
      'Butt the pieces together along each seam and look at the edge that crosses the',
      'stitching: 0° is an edge that runs straight on across. All four are 0 by',
      "construction — two of the pinnings being the book's own instructions, as on both",
      'siblings ("perpendicular to the centre front"; "verify that the angle at the',
      'centre back is almost perpendicular").',
    ],
  },

  inseams: {
    note: [
      '"Transfer the front inseam length minus 0.7 cm to the back inseam." The same',
      'deliberate 0.7 as both siblings: the back drafts short and the make stretches',
      'it on.',
    ],
  },

  source: {
    module: 'src/draft/muller/dartTrousers.ts',
    docs: 'docs/sources/muller/dart-trousers/',
  },
});
