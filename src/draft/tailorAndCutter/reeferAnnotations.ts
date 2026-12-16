/**
 * The D.B. reefer's construction lines and points, as scene annotations.
 *
 * Worth more here than on any other draft in the repo, for one reason: **this page's
 * plate can be laid under it**. The skeleton is not a substitute for the drawing, it is
 * the thing the drawing is checked against — `npm run dev`, press P, tick Overlay, and
 * every guide below should sit on an engraved line.
 *
 * Two things to know before laying it beside `docs/sources/tailor-and-cutter/db-reefer-1938/plate.jpg`:
 *
 * - **The back and the forepart share every horizontal**, and they share the back side
 *   line as well: the forepart's side seam is that line from the waist up to `FB`, 3.2in
 *   below the breast line, which is why the page's `1″` at the waist and at the skirt line
 *   are complete instructions.
 * - **The draft builds downward.** `O` is the top of the back construction line and `NP`
 *   is the one point above it.
 */

import type { Point } from '../../geom/types';
import type { Annotation } from '../../model/types';
import { buildAnnotations, type FoldSpec } from '../annotations';
import { BUTTON_DIAMETER, frontButtonhole, frontButtons, type ReeferPointId, type ReeferPoints } from './reefer';

/** Every point the draft names. The page numbers none of them; these ids are this repo's. */
const REEFER_LABELLED: readonly ReeferPointId[] = [
  'O', 'BC', 'WC', 'KC', 'HC',
  'NW', 'NP', 'SL', 'SU', 'SP', 'SN', 'UA', 'BU', 'BX', 'WB', 'WK', 'KB', 'HB', 'HK',
  'FZ', 'FU', 'FP', 'SB', 'FA', 'NV', 'NF', 'FS',
  'CF', 'GE', 'GN', 'LP', 'LB', 'FE', 'EW', 'BF', 'EH',
  'FB', 'FW', 'FK', 'FH',
  'D1T', 'D1A', 'D1B', 'D1P', 'D2T', 'D2A', 'D2B', 'D2P',
  'LD1', 'LD2', 'LDP',
  'PK1', 'PK2', 'CP1', 'CP2', 'CP3', 'CP4',
  'B1', 'B2', 'H1', 'H2',
];

/**
 * The lines a cutter would square on the cloth.
 *
 * The five horizontals run their full working length, from the back construction line
 * right across to the front edge, because that is how the page draws them — the breast
 * line carries `SL`, `FZ`, `FU`, `NV`, `CF` and `FE`, and the waist line carries the two
 * darts and the `4″`.
 */
const REEFER_GUIDES: readonly (readonly [ReeferPointId, ReeferPointId])[] = [
  ['O', 'HC'], // the back construction line, carrying BC, WC and KC
  ['O', 'NW'], // the top line
  ['SL', 'FS'], // the shoulder line, ⅛ SC down
  ['BC', 'FE'], // the breast line, ½ SC down
  ['WC', 'EW'], // the waist line
  ['KC', 'KB'], // the skirt line, 9in below the waist
  ['HC', 'EH'], // the hem line
  // Verticals squared up and down.
  ['SL', 'FW'], // the back side line, plumb — the back's armhole above, the forepart's side seam below
  ['FZ', 'FP'], // the front-of-scye vertical, carrying the front pitch
  ['NV', 'NF'], // the neck vertical, ⅙ SC + ½ in front of the scye
  ['CF', 'GE'], // the front construction line, carrying the gorge end
  ['FE', 'EH'], // the front edge, carrying EW and the break foot
];

/**
 * Working lines: the two shoulder chords, and the **break**.
 *
 * The break is the long straight the page draws from the neck down across the whole
 * front to the fastening button — the line the lapel rolls on. It is drawn as a sweep
 * rather than as construction because nothing is cut on it.
 */
const REEFER_SWEEPS: readonly (readonly [ReeferPointId, ReeferPointId])[] = [
  ['NP', 'SP'], // the back shoulder, whose length places FS
  ['NF', 'FS'], // and the forepart's, Back Shoulder − ¼
  ['BF', 'NF'], // the break, from the front edge up past the neck point
  ['SP', 'SN'], // the back scye's chord
  ['FS', 'FP'], // and the front scye's — the chord the page's ½″ is measured off
];

/**
 * The three darts, all marked on the piece rather than cut out of it.
 *
 * The two waist darts run from above the chest down into the hip pocket's mouth — the
 * plate's own legs are still apart at 13.9 below the top line — and the **lapel dart**
 * hangs off the gorge near its end. That one is two legs and no mouth line: its mouth
 * stands on the gorge itself, which is an edge, and the page does not open it.
 */
function darts(p: ReeferPoints): FoldSpec<ReeferPointId>[] {
  const ring = (t: ReeferPointId, a: ReeferPointId, b: ReeferPointId, pt: ReeferPointId) => [
    { kind: 'between' as const, from: p[t], to: p[a] },
    { kind: 'between' as const, from: p[a], to: p[pt] },
    { kind: 'between' as const, from: p[pt], to: p[b] },
    { kind: 'between' as const, from: p[b], to: p[t] },
  ];
  return [
    ...ring('D1T', 'D1A', 'D1B', 'D1P'),
    ...ring('D2T', 'D2A', 'D2B', 'D2P'),
    { kind: 'between' as const, from: p['LD1'], to: p['LDP'] },
    { kind: 'between' as const, from: p['LDP'], to: p['LD2'] },
  ];
}

/**
 * The two pockets, as the page draws them.
 *
 * The **hip pocket** is a mouth and nothing else — no flap, no jets, no stated depth — so
 * it is one line. The **chest pocket** is drawn as a finished welt, a sloping rectangle,
 * so it is four.
 */
function pockets(p: ReeferPoints): (readonly [Point, Point])[] {
  return [
    [p['PK1'], p['PK2']],
    [p['CP1'], p['CP2']],
    [p['CP2'], p['CP3']],
    [p['CP3'], p['CP4']],
    [p['CP4'], p['CP1']],
  ];
}

export function draftReeferAnnotations(points: ReeferPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: REEFER_LABELLED,
    guides: REEFER_GUIDES,
    sweeps: REEFER_SWEEPS,
    folds: darts(points),
    // The two pockets, and the one buttonhole. *Button One* — the bar the plate draws on
    // the front edge, and the only one on the page.
    markings: [...pockets(points), frontButtonhole(points)],
    // Five notches. Two are the **underarm's**, one on each piece, and they are the pair a
    // cutter matches the side seam by: `UA` on the back, where its armhole leaves the back
    // side line for the level half inch out to `BU`, and `SB` on the forepart, where its
    // side seam meets its own level quarter inch. Sewn `BU` to `SB`, those two marks land
    // ½in and ¼in either side of the stitching and the underarm is balanced. Two more are
    // the **balance marks the plate draws**: the wedge cut into the back's armhole at `SN`,
    // which is the back pitch and is what the page's `¼ SC − ½ ⇗` arrow points at, and the
    // cross on the forepart's armhole at `FP`, the front pitch it is matched to. The fifth
    // is the lapel's notch, ticked back toward the gorge end.
    notches: [
      // Each cut INTO its own piece: the back's back and down toward the centre of the
      // chest, the forepart's forward and down toward the front of scye.
      ['UA', 'BC'],
      ['SB', 'FZ'],
      ['SN', 'BC'],
      ['FP', 'CF'],
      ['GN', 'GE'],
    ],
    notchLength: 0.25,
    // *Show Two*: the two the plate draws, both on the one forepart.
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
