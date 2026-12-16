/**
 * Print the Müller one-pleat trouser's interpretation table — Basic Block:
 * Trousers with 1 Pleat, Fundamentals Menswear pp. 13–18.
 *
 * `mullerTable.ts` says what a Müller table prints and why it is separate from
 * the English `draftTable.ts`. What is here is only what is this chapter's: how
 * its figures calibrate, what they measure, and the two rows marked OPEN — the
 * text-vs-drawing conflicts, carried per the drawing and flagged for the tailor.
 *
 *   npm run draft:table:one-pleat
 */

import {
  ONE_PLEAT_EXAMPLE_MEASURES,
  ONE_PLEAT_TROUSER_POINTS,
  BACK_DART_TOTAL,
  PLEAT_DEPTH,
  draftOnePleatTrousers,
  type OnePleatTrouserPointId,
} from '../src/draft/muller/onePleatTrousers';
import * as pieces from '../src/draft/muller/onePleatTrouserPieces';
import { buildOnePleatSeatSeam } from '../src/draft/muller/onePleatSeatSeam';
import { dist } from '../src/geom/vec';
import { formatCm as cm } from '../src/units';
import { mullerTable, type WaistRow } from './mullerTable';

const m = ONE_PLEAT_EXAMPLE_MEASURES;
const { points, d } = draftOnePleatTrousers(m);
const { seams } = pieces.draftOnePleatTrouserPieces(m);
const p = (id: OnePleatTrouserPointId) => points[id];

const frontWaist = dist(p('waistSideRaised'), p('cfWaist'));
const backWaist = dist(p('bWaistMark'), p('bCbTop'));
const waistRows: readonly WaistRow[] = [
  ['front waist as drafted (chord)', frontWaist],
  ['less the pleat', -PLEAT_DEPTH],
  ['back waist as drafted (chord)', backWaist],
  ['less the two darts', -BACK_DART_TOTAL],
];

mullerTable({
  title: 'BASIC BLOCK: TROUSERS WITH 1 PLEAT (Müller)',
  intro: [
    'Drafting space is y-UP, in CENTIMETERS. A is the origin, bottom-left: the hem end of',
    'the vertical construction line, which is the side-seam side, so the whole draft lies',
    'up and to the right of it.',
  ],
  measures: m,
  derived: d,
  points,
  defs: ONE_PLEAT_TROUSER_POINTS,
  seams,
  edges: pieces,
  seatSeam: buildOnePleatSeatSeam,

  drawing: {
    note: [
      "This book's figures are raster placed at an exact, stated 1:6 — the chart values",
      'measure true to a millimetre of body scale — so unlike the English engravings the',
      'drawing IS evidence for absolute distances. Each drawn figure below was measured',
      'off the page (source README, "What the 1:6 drawings say"). The two rows marked',
      'OPEN are the text-vs-drawing conflicts, carried per the drawing and flagged for',
      'the tailor.',
    ],
    rows: [
      ['hipline above crotch line', p('hip').y - p('crotch').y, 8.11, 'text formula; the adaptation chapter’s VECTOR figures draw 8.11 (the block rasters’ 7.2 is stale artwork)'],
      ['front waist, C.F. to sideseam tick', p('cfWaist').x - p('waistSide').x, 25.5, 'OPEN — text says −1.5 “for relocating the sideseam”; block figures apply none (the vector variant applies −1)'],
      ['…leaving a sideseam intake of', p('waistSide').x, 1.0, 'the book’s own cap is 1–1.5'],
      ['back creaseline right of front', p('bCreaseHip').x - p('creaseWaist').x, 1.01, 'range 1–1.5; fig. 2’s centre tick'],
      // Along-the-seam ≈ vertical here to under 0.05, so the height above the
      // crotch line is the raise the figure's tick measures.
      ['centre-back raise up the sideseam', p('bCbRaised').y - p('crotch').y, 2.5, 'range 2–3; the vector figure’s value (block raster tick: 2.0 on stale artwork)'],
      ['Pp to the sideseam top', dist(p('Pp'), p('bWaistSide')), 61.4, 'chord-sum transfer; drawn tape 61.40'],
      ['Pp to the centre-back top', dist(p('Pp'), p('bCbTop')), 62.34, 'the +0 to 1 transfer, drawn +0.94'],
      ['centre-back foot right of back creaseline', p('bBcw').x - p('bCreaseHip').x, 6.8, 'the Bcw division mark — not the outer ½ Tbtw end'],
    ],
  },

  waist: {
    heading: 'THE WAISTBAND ARITHMETIC',
    note: [
      "The book's waist closes across the four quarters with the pleat and the darts as",
      'intakes and the two sideseam gaps as shaping — run here off the drafted points,',
      'so a misread span breaks the sum in view.',
    ],
    rows: waistRows,
    half: waistRows.reduce((sum, [, v]) => sum + v, 0),
    footnotes: [
      `back sideseam remainder (bWaistSide to the mark): ${cm(dist(p('bWaistSide'), p('bWaistMark')))} — the book asks "around 1 to 1.5"`,
    ],
  },

  hip: {
    page: 19,
    note: [
      '"Measure the hipline (A) on the front trouser pattern and the perpendicular line',
      '(B) on the back trouser pattern. Add both measurements and deduct ½ of the hip',
      'girth. The remaining amount is the fullness (wearing ease) included in the',
      'pattern." The book\'s worked example: A + B = 55.3, ½ ease = 4.3.',
    ],
    bNote: (B) => `(the fig. 6 check: ¼ Hg + ${cm(B - m.hip / 4)} — book asks 2.5 to 3.5)`,
    bookAB: 55.3,
    bookEase: 4.3,
  },

  joins: {
    note: [
      'Butt the pieces together along each seam and look at the edge that crosses the',
      'stitching: 0° is an edge that runs straight on across. All four are 0 by',
      "construction — and two of the four pinnings are the book's own instructions",
      '("perpendicular to the centre front"; "check the angle at the centre back").',
    ],
  },

  inseams: {
    note: [
      '"Transfer the front inseam length minus 0.7 cm to the back inseam." The English',
      'drafts expect equality and miss it (an open question there); Müller drafts the',
      'back short by the stated 0.7 and the make stretches it on.',
    ],
  },

  source: {
    module: 'src/draft/muller/onePleatTrousers.ts',
    docs: 'docs/sources/muller/one-pleat-trousers/',
  },
});
