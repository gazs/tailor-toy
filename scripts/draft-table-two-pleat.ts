/**
 * Print the Müller two-pleat trouser's interpretation table — Basic Block:
 * Trousers with 2 Pleats, Fundamentals Menswear pp. 23–26.
 *
 * `mullerTable.ts` says what a Müller table prints and why it is separate from
 * the English `draftTable.ts`. What is here is only what is this chapter's —
 * chiefly that its figures are the first Müller pages found to break the book's
 * 1:6 promise, so every drawn value below was measured after calibrating that
 * figure's own frame rather than trusting the stated scale.
 *
 *   npm run draft:table:two-pleat
 */

import {
  TWO_PLEAT_EXAMPLE_MEASURES,
  TWO_PLEAT_TROUSER_POINTS,
  BACK_DART_TOTAL,
  PLEAT_INTAKE_TOTAL,
  draftTwoPleatTrousers,
  type TwoPleatTrouserPointId,
} from '../src/draft/muller/twoPleatTrousers';
import * as pieces from '../src/draft/muller/twoPleatTrouserPieces';
import { dist } from '../src/geom/vec';
import { formatCm as cm } from '../src/units';
import { mullerTable, type WaistRow } from './mullerTable';

const m = TWO_PLEAT_EXAMPLE_MEASURES;
const { points, d } = draftTwoPleatTrousers(m);
const { seams } = pieces.draftTwoPleatTrouserPieces(m);
const p = (id: TwoPleatTrouserPointId) => points[id];

const frontWaist = dist(p('waistSideRaised'), p('cfWaist'));
const backWaist = dist(p('bWaistMark'), p('bCbTop'));
const waistRows: readonly WaistRow[] = [
  ['front waist as drafted (chord)', frontWaist],
  ['less the two pleats', -PLEAT_INTAKE_TOTAL],
  ['back waist as drafted (chord)', backWaist],
  ['less the two darts', -BACK_DART_TOTAL],
];

mullerTable({
  title: 'BASIC BLOCK: TROUSERS WITH 2 PLEATS (Müller)',
  intro: [
    'Drafting space is y-UP, in CENTIMETERS. A is the origin, bottom-left. The one-pleat',
    'block under a wider front: the pleat intake grows 3.5 -> 6.5 and Ftw carries half of',
    "it as ease (the chart sidebar's own rule), so every width right of the vertical grows",
    'by 2.5 and the heights do not move at all.',
  ],
  measures: m,
  derived: d,
  points,
  defs: TWO_PLEAT_TROUSER_POINTS,
  seams,
  edges: pieces,
  seatSeam: pieces.buildTwoPleatSeatSeam,

  drawing: {
    note: [
      "This chapter's figures are 200-dpi rasters, internally exact but — unlike every",
      'Müller page measured before — placed 4.5–6.5% OVERSIZE, varying per figure, so',
      "each drawn value below was measured after calibrating that figure's own frame",
      '(crotch→hem = 81). ±0.1–0.2 raster tolerance; source README has the method.',
      "The hipline row is the known stale-artwork delta, carried per the one-pleat's",
      'settlement, and still flagged.',
    ],
    rows: [
      ['hipline above crotch line', p('hip').y - p('crotch').y, 7.2, 'text formula 8.1 carried; every raster in this chapter draws the stale 7.2 (7.07–7.17), as the one-pleat\'s block rasters did'],
      ['C.F. top from the vertical', p('cfWaist').x, 29.19, 'Ftw = ¼ Hg + 3.5 = 29.0'],
      ['front creaseline from the vertical', p('creaseWaist').x, 17.55, 'measured 17.54–17.57 across three figures'],
      ['pleat 1 CF edge past the creaseline', p('pleat1Cf').x - p('creaseWaist').x, 0.55, 'stated 0.5'],
      ['pleat 1 mouth', p('pleat1Cf').x - p('pleat1Side').x, 4.01, 'stated 4'],
      ['gap to pleat 2', p('pleat1Side').x - p('pleat2Cf').x, 3.53, 'stated 3.5'],
      ['pleat 2 mouth', p('pleat2Cf').x - p('pleat2Side').x, 2.48, 'UNSTATED in the text — read as 6.5 − 4 = 2.5; drawn label and the adaptation chapter agree'],
      ['back creaseline right of front', p('bCreaseHip').x - p('creaseWaist').x, 1.2, 'range 1–1.5; tick 1.18, and the Bcw tick corroborates at 1.20 — this draft draws MORE than the one-pleat\'s 1.0'],
      ['centre-back raise up the sideseam', p('bCbRaised').y - p('crotch').y, 2.51, 'range 2–3; this draft\'s own tick agrees with the one-pleat\'s vector 2.5'],
      ['centre-back foot right of back creaseline', p('bBcw').x - p('bCreaseHip').x, 6.9, '½ Tbtw − Bcw; drawn 6.91 and 6.89 — confirms Tbtw 44.6/Bcw 15.4 in place'],
    ],
  },

  waist: {
    heading: 'THE WAISTBAND ARITHMETIC',
    note: [
      "The book's waist closes across the four quarters with the two pleats and the two",
      'darts as intakes and the two sideseam gaps as shaping — run here off the drafted',
      'points, so a misread span breaks the sum in view.',
    ],
    rows: waistRows,
    half: waistRows.reduce((sum, [, v]) => sum + v, 0),
    footnotes: [
      `front sideseam intake (vertical to waistSide): ${cm(p('waistSide').x)} — the book caps it at 1`,
      `back sideseam remainder (bWaistSide to the mark): ${cm(dist(p('bWaistSide'), p('bWaistMark')))} — the book asks "1 cm to 1.5 cm"`,
    ],
  },

  hip: {
    page: 27,
    note: [
      '"Measure the hipline (A) on the front trouser pattern and the perpendicular line',
      '(B) on the back trouser pattern. Add both measurements and deduct ½ hip girth."',
      "The book's worked example for THIS draft: A + B = 58.2, ½ ease = 7.2 — against",
      "the one-pleat's 55.3 and 4.3; the extra 2.9 is \"the fullness required for the",
      'fall of the pleats".',
    ],
    bNote: (B) =>
      `(the fig. 3 check: ¼ Hg + ${cm(B - m.hip / 4)} — the text asks 3 to 4; the drawn label still carries the one-pleat's 2.5–3.5, stale)`,
    bookAB: 58.2,
    bookEase: 7.2,
  },

  joins: {
    note: [
      'Butt the pieces together along each seam and look at the edge that crosses the',
      'stitching: 0° is an edge that runs straight on across. All four are 0 by',
      "construction — two of the pinnings being the book's own instructions, as on the",
      'one-pleat ("perpendicular to the centre front"; "verify that the angle at the',
      'centre back is almost perpendicular").',
    ],
  },

  inseams: {
    note: [
      '"Transfer the front inseam length minus 0.7 cm to the back inseam." The same',
      'deliberate 0.7 as the one-pleat: the back drafts short and the make stretches',
      'it on.',
    ],
  },

  source: {
    module: 'src/draft/muller/twoPleatTrousers.ts',
    docs: 'docs/sources/muller/two-pleat-trousers/',
  },
});
