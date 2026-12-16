/**
 * The Vincent lounge's two-piece sleeve — Lesson 13, pp. 29–30 (Diagrams 54–56), and the
 * brief's "The Sleeve", pp. 30–31, on the same plate as the coat. The point table.
 *
 * ---------------------------------------------------------------------------
 * FOUR MEASURES TAKEN OFF THE SCYE
 * ---------------------------------------------------------------------------
 * p. 29: *"Four measures are taken of the scye and applied on the sleeve draft. These
 * comprise the width of scye, the sleeve balance, the width of topsleeve, and the width of
 * undersleeve at top."* All four come off the coat as drafted (`sleeveScye`):
 *
 * - **width of scye**, O → 5: *"from 7½ to 12½"*, the back pitch squared down to the
 *   depth-of-scye line and across to the front of scye;
 * - **balance**, 5 → 1: Diagram 54's square — its corner A, its short arm through the
 *   back pitch E, its long arm through the forearm pitch B and on to C, *"the middle of flap
 *   pocket"* — and A → B;
 * - **width of topsleeve**, 1 → 9: *"place the back in a closed position at the shoulders,
 *   and measure from D to B straight"* — D the back pitch with the back turned onto the
 *   forepart at the shoulder seam, as Diagram 54 draws it;
 * - **width of undersleeve**, 5 → 7: *"the distance between the two pitches around the
 *   underpart of the scye"*.
 *
 * The back pitch is the back's 7½ — *"located at 7½ of the back, which, for average sizes,
 * is fixed at one-ninth of half breast below shoulder-point"* — and the forearm pitch is on
 * the front scye ¾in above the depth-of-scye line.
 *
 * ---------------------------------------------------------------------------
 * WHERE IT IS DRAWN
 * ---------------------------------------------------------------------------
 * In the coat's frame, where p. 31 draws it — one page, one frame — so the plate laid under
 * the coat lies under the sleeve too. `SLEEVE_ORIGIN` is O on the plate, read through the
 * frame; it places the sleeve and means nothing else. O is at the top on the forearm side,
 * 9 at the top on the hindarm side, the cuff at the bottom.
 */

import { runLength, runPointAtLength } from '../../geom/arclen';
import { apply, invert } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import { at, dist, down, halfway, left, normalTo, up } from '../bookGeometry';
import { resolvePoints, type PointDef as GenericPointDef } from '../engine';
import type { SeamTuning } from '../figures';
import { pocketMouth, type VincentJacketPoints } from './loungeJacket';
import { draftVincentJacketPieces } from './loungeJacketPieces';
import { backScye } from './loungeJacketSeams';
import { sewnAlong, vincentJacketJoinSet } from './loungeJacketJoins';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, type VincentLoungeMeasures } from './loungeMeasures';

export type VincentSleevePointId =
  | 'O' | '5' | '1' | '9' | '4.5' | 'R1' | 'R2'
  | 'EF' | 'EH' | '32.5' | 'CF'
  | '7' | '2.5' | 'UH';

/** The four measures off the coat's scye, and the two pitches they are taken between. */
export interface VincentSleeveScye {
  readonly scyeWidth: number;
  readonly balance: number;
  readonly topWidth: number;
  readonly underWidth: number;
  /** The back pitch, E (the coat's 7½), and the forearm pitch, B, in the coat's frame. */
  readonly backPitch: Point;
  readonly forearmPitch: Point;
  /** The armhole's length, both halves, to read the cap against. */
  readonly armhole: number;
}

type PointDef = GenericPointDef<VincentSleevePointId, VincentLoungeMeasures, VincentSleeveScye>;
export type VincentSleevePoints = Record<VincentSleevePointId, Point>;

/** O on p. 31, through the coat's frame: plate (3780, 125) px. */
export const SLEEVE_ORIGIN: Point = at(35.59, 1.41);

/** *"Add on ⅜in. of round between 9 and 4½, and 1 inch between the latter and 5"*. */
export const CAP_ROUND_BACK = 0.375;
export const CAP_ROUND_FRONT = 1;

/** *"hollow 5 to 2½, ¼in."* */
const UNDER_HOLLOW = 0.25;

/** *"Square in 2½ inches from 5"* — the brief's figure; Lesson 13 makes it one-third of the undersleeve measure. */
const UNDER_SQUARE_IN = 2.5;

/** *"Hollow forearm at elbow 1 inch"*. */
const FOREARM_HOLLOW = 1;

/** *"allowing for three seams, two on the back and one on the sleevehead"* — ¾in off the back's width as cut. */
const THREE_SEAMS = 0.75;

/** Where a run first crosses height `y` after its start, walked by length. */
function firstCrossing(path: Path, y: number): { at: Point; s: number } {
  const total = runLength(path.start, path.segments);
  const n = 800;
  let prev = path.start;
  for (let i = 1; i <= n; i++) {
    const s = (total * i) / n;
    const q = runPointAtLength(path.start, path.segments, s);
    if ((prev.y - y) * (q.y - y) <= 0) {
      let lo = (total * (i - 1)) / n;
      let hi = s;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        const r = runPointAtLength(path.start, path.segments, mid);
        if ((prev.y - y) * (r.y - y) <= 0) hi = mid;
        else lo = mid;
      }
      return { at: runPointAtLength(path.start, path.segments, (lo + hi) / 2), s: (lo + hi) / 2 };
    }
    prev = q;
  }
  throw new Error(`firstCrossing: the run never reaches y = ${y.toFixed(3)}`);
}

/** The four scye measures, off the coat as drafted at these measures. */
export function sleeveScye(m: VincentLoungeMeasures, t?: SeamTuning): VincentSleeveScye {
  const { points: p, edges } = draftVincentJacketPieces(m, t);
  const front = edges['front scye']!;
  const back = edges['back scye']!;
  const E = p['7.5'];
  const pitch = firstCrossing(front, p['9'].y + 0.75);
  const B = pitch.at;

  // Diagram 54's square: long arm through B toward the middle of the flap pocket, the
  // corner A where the short arm from E meets it square.
  const mouth = pocketMouth(p);
  const C = halfway(mouth.back, mouth.front);
  const ux = C.x - B.x;
  const uy = C.y - B.y;
  const ul = Math.hypot(ux, uy);
  const along = ((E.x - B.x) * ux + (E.y - B.y) * uy) / ul;

  // The back turned onto the forepart at the shoulder seam: the sewn transform lays the
  // forepart against the back, so its inverse carries the back's pitch into the forepart.
  const shoulder = vincentJacketJoinSet(p, edges).shoulderSeam;
  const unsewn = invert(sewnAlong(shoulder));
  if (unsewn === null) throw new Error('sleeveScye: the shoulder transform is singular');
  const D = apply(unsewn, E);

  // Round the underpart: the back scye from its pitch to SS, and the front scye from SS
  // back up to the forearm pitch.
  const backBelow = backScye(p as VincentJacketPoints, t).stretches[1]!;
  const underBack = runLength(E, backBelow.segments);
  const underFront = runLength(front.start, front.segments) - pitch.s;

  return {
    scyeWidth: p['12.5'].x - E.x,
    balance: Math.abs(along),
    topWidth: dist(D, B),
    underWidth: underBack + underFront,
    backPitch: E,
    forearmPitch: B,
    armhole: runLength(back.start, back.segments) + runLength(front.start, front.segments),
  };
}

export const VINCENT_SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: 'O',
    part: 'frame',
    book: 'O to 5 is the width of scye as from 7½ to 12½.',
    reading: 'The top of the forearm side, where p. 31 draws it — `SLEEVE_ORIGIN`, read off the plate, places the sleeve in the coat\'s frame and nothing else. Lesson 13: "square off from O and point 1".',
    resolve: () => at(SLEEVE_ORIGIN.x, SLEEVE_ORIGIN.y),
  },
  {
    id: '5',
    part: 'frame',
    book: 'O to 5 is the width of scye as from 7½ to 12½.',
    reading: 'Down from O by the width of scye: the coat\'s back pitch squared down to the depth-of-scye line and on to 12½ — p. 29: "a line is squared down from back pitch to depth of scye line, and then a measure is taken from 7½ to 12½, which gives the extreme width of the scye". The forearm pitch of the sleeve. Drawn 5.36.',
    resolve: (c) => down(c.p('O'), c.d.scyeWidth),
  },
  {
    id: '1',
    part: 'frame',
    book: '5 to 1 represents the balance of the sleeve … Measure from end of square to forearm pitch, and apply this quantity from 5 to 1 and square across.',
    reading: 'Back up from 5 by the balance: Diagram 54\'s square, its corner A on the long arm from the forearm pitch B toward the middle of the flap pocket, square to the back pitch E; A → B. Lesson 13: "measure from A to B, and whatever that quantity is mark back from 5 to 1". p. 31 draws it 4.26; Diagram 54 draws its own A → B about 3.6, which is what the coat as drafted gives.',
    resolve: (c) => up(c.p('5'), c.d.balance),
  },
  {
    id: '9',
    part: 'frame',
    book: 'Place the back and forepart in a closed position, and then measure from back pitch straight across to forearm pitch, and apply this quantity on sleeve draft from 1 to 9',
    reading: 'Across from 1 by the width of topsleeve: the back turned onto the forepart at the shoulder seam (Lesson 13: "place the back in a closed position at the shoulders, and measure from D to B straight"), its pitch D to the forearm pitch B. Diagram 54 draws the back laid there, D on its scye; its D → B measures 9.4, and p. 31\'s 1 → 9 9.3. The hindarm pitch of the sleeve.',
    resolve: (c) => left(c.p('1'), c.d.topWidth),
  },
  {
    id: '4.5',
    part: 'cap',
    book: '4½ is half 1, 9.',
    reading: 'Half of 1 → 9, on the line squared off from O — p. 31 draws 4½ on O\'s line, 4.77 from O, and the cap\'s crown there. Lesson 13: "Halve this quantity as at 4½, and connect the latter to 9 and to 5." So the crown stands O → 1 above the pitch line.',
    resolve: (c) => at(c.p('1').x - c.d.topWidth / 2, c.p('O').y),
  },
  {
    id: 'R1',
    part: 'cap',
    book: 'Connect 9 to 4½ and add on ⅜in. of round',
    reading: '**Repo id.** The ⅜in of round, off the middle of the 9 → 4½ chord, outward. A knot the cap passes.',
    resolve: (c) => bow(c.p('9'), c.p('4.5'), CAP_ROUND_BACK, c.p('5'), true),
  },
  {
    id: 'R2',
    part: 'cap',
    book: 'and 4½ to 5, and add on 1 inch of round.',
    reading: '**Repo id.** The inch of round, off the middle of the 4½ → 5 chord, outward. Lesson 13: "which finishes the shape of the sleevehead".',
    resolve: (c) => bow(c.p('4.5'), c.p('5'), CAP_ROUND_FRONT, c.p('9'), true),
  },
  {
    id: 'EF',
    part: 'elbow',
    book: 'Hollow forearm 1 inch.',
    reading: '**Repo id.** The forearm at the elbow line, an inch in from O\'s vertical — p. 31 prints the 1 between the forearm and the dashed line. Lesson 13: "Hollow forearm at elbow 1 inch". Its height is the elbow line\'s, EH\'s.',
    resolve: (c) => at(c.p('O').x - FOREARM_HOLLOW, elbowY(c)),
  },
  {
    id: 'EH',
    part: 'elbow',
    book: 'Measure off length to elbow and cuff, allowing for the three seams. … Make width of elbow about 1 inch less than one-fourth of breast',
    reading: 'The hindarm at the elbow, the brief\'s 21½: the elbow width (¼ breast − 1 = 8in, p. 31 prints 8) back from EF, and the length to elbow less the back\'s width as cut less ¾in from 9 — Lesson 13: "if you measure the width of the back as cut, and deduct from it ¾in., measure down from 9 to 21½ the length to elbow". The back as cut is the across-back plus ½ (its 7½), so 9 → 21½ is 14¾. Drawn 13.9.',
    resolve: (c) => at(c.p('O').x - FOREARM_HOLLOW - (c.m.breast / 4 - 1), elbowY(c)),
  },
  {
    id: '32.5',
    part: 'cuff',
    book: 'To get run of cuff, place arm of square on 21½, 32½, and rule line 6¾.',
    reading: 'The hindarm at the cuff: on from 21½ by the rest of the length, 11in (Lesson 13: "then continue to wrist or full length, as at 32½"), turned so that the cuff ruled square to 21½ → 32½, ⅙ breast + ¾ long, ends on O\'s vertical — where p. 31 draws its forearm corner, on the dashed line squared down from O. No text says where 32½ swings to; the plate does, and the 1½ it prints beside the forearm corner is what that comes out at. 9 → 32½ drawn 25.5.',
    resolve: (c) => cuffHind(c.p('EH'), c.p('O').x, c.m.toCuff - c.m.toElbow, c.m.breast / 6 + 0.75),
  },
  {
    id: 'CF',
    part: 'cuff',
    book: 'Make width of elbow about 1 inch less than one-fourth of breast, and the cuff about one sixth of breast plus ¾in.',
    reading: '**Repo id.** The forearm at the cuff: ⅙ breast + ¾ along the cuff line, square to 21½ → 32½, landing on O\'s vertical. Lesson 13: "one-sixth of breast plus ½in. to ¾in." p. 31 prints 6¾ and 1½.',
    resolve: (c) => {
      const h = c.p('32.5');
      const e = c.p('EH');
      const d = dist(e, h);
      const w = c.m.breast / 6 + 0.75;
      return at(h.x + (w * (e.y - h.y)) / d, h.y + (w * (h.x - e.x)) / d);
    },
  },
  {
    id: '7',
    part: 'under',
    book: 'For the undersleeve you measure the distance between the two pitches around the underpart of the scye, and apply that measure from 5 to 7. To obtain top of hindarm make a pivot of elbow and sweep in from 9 to 7',
    reading: 'The undersleeve\'s hindarm corner: the width of undersleeve from 5, on the arc about 21½ through 9 — so the two hindarms are the same length above the elbow. Lesson 13: "apply that measure by measuring out from 5 towards 7". p. 31 prints 2 beside it, 2.1in from 9.',
    resolve: (c) => {
      const e = c.p('EH');
      const r = dist(e, c.p('9'));
      return meet(c.p('5'), c.d.underWidth, e, r, c.p('9'));
    },
  },
  {
    id: '2.5',
    part: 'under',
    book: 'Square in 2½ inches from 5',
    reading: '2½in in from 5 on its own line. Lesson 13: "Square out from 5 one-third of this measure" — 2.4 on the drafted undersleeve width, 2.7 on the plate\'s. The brief\'s figure is drafted; on the open list.',
    resolve: (c) => left(c.p('5'), UNDER_SQUARE_IN),
  },
  {
    id: 'UH',
    part: 'under',
    book: 'and shape top of undersleeve by hollowing it ¼in. between 2½ and 5, and then adding on a little round between 2½ and 7.',
    reading: '**Repo id.** The ¼in hollow off the middle of 2½ → 5, into the undersleeve. p. 31 draws it with ¼ beside it. Lesson 13: "hollow 5 to 2½, ¼in.; add on a little round between 7 and 2½". The round has no figure and is left to the curve.',
    resolve: (c) => bow(c.p('2.5'), c.p('5'), UNDER_HOLLOW, c.p('EH')),
  },
];

/** A point `by` off the middle of `a` → `b`, toward `side` — or away from it. */
function bow(a: Point, b: Point, by: number, side: Point, away = false): Point {
  const mid = halfway(a, b);
  const n = normalTo(a, b, mid, side, away);
  return at(mid.x + n.x * by, mid.y + n.y * by);
}

/** The elbow line: down from 9 by the length to elbow (less the back as cut and three seams), to the elbow's hindarm vertical. */
function elbowY(c: { p: (id: VincentSleevePointId) => Point; m: VincentLoungeMeasures }): number {
  const nine = c.p('9');
  const length = c.m.toElbow - (c.m.xBack + 0.5 - THREE_SEAMS);
  const hx = c.p('O').x - FOREARM_HOLLOW - (c.m.breast / 4 - 1);
  const dx = hx - nine.x;
  if (Math.abs(dx) >= length) throw new Error('elbowY: the elbow width puts 21½ out of reach of the length to elbow');
  return nine.y - Math.sqrt(length * length - dx * dx);
}

/**
 * 32½: `d` on from 21½, turned so that the cuff square to 21½ → 32½, `w` long toward the
 * forearm, ends on the vertical `x`. With φ the turn off plumb toward the forearm:
 * d·sin φ + w·cos φ = x − 21½.x.
 */
function cuffHind(eh: Point, x: number, d: number, w: number): Point {
  const span = x - eh.x;
  const r = Math.hypot(d, w);
  if (Math.abs(span) > r) throw new Error('cuffHind: the cuff cannot reach the forearm vertical');
  const phi = Math.asin(span / r) - Math.atan2(w, d);
  return at(eh.x + d * Math.sin(phi), eh.y - d * Math.cos(phi));
}

/** Where a tape of `d` from `from` meets the circle about `pivot` of radius `r`, on `toward`'s side. */
function meet(from: Point, d: number, pivot: Point, r: number, toward: Point): Point {
  const span = dist(from, pivot);
  if (d + r < span || Math.abs(d - r) > span) throw new Error('meet: the undersleeve width cannot reach the arc about 21½');
  const a = (d * d - r * r + span * span) / (2 * span);
  const h = Math.sqrt(Math.max(0, d * d - a * a));
  const ux = (pivot.x - from.x) / span;
  const uy = (pivot.y - from.y) / span;
  const mid = { x: from.x + ux * a, y: from.y + uy * a };
  const side = (toward.x - mid.x) * -uy + (toward.y - mid.y) * ux >= 0 ? 1 : -1;
  return { x: mid.x + side * h * -uy, y: mid.y + side * h * ux };
}

export interface DraftedVincentSleeve {
  readonly points: VincentSleevePoints;
  readonly scye: VincentSleeveScye;
}

export function draftVincentSleeve(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES, t?: SeamTuning): DraftedVincentSleeve {
  const scye = sleeveScye(m, t);
  return { points: resolvePoints(VINCENT_SLEEVE_POINTS, m, scye, 'draftVincentSleeve', t), scye };
}
