/**
 * **Section A — the coat's scye, marked up for the sleeve.**
 *
 * MTOC, Diagram 24, p. 122: *"Here is illustrated the upper part of the coat draft, with the
 * scye marked in preparation for the sleeve construction."* Everything in this file is a
 * measurement taken **on the lounge jacket's own drafted armhole**. Nothing here is a body
 * measure, and that is the whole idea of the system:
 *
 * > The method of cutting sleeves shown here is based upon measurements taken in the scye of
 * > the coat, these measurements being applied to the sleeve. Relationship of sleeve to scye
 * > is a fundamental thing, and great care should be given to it.
 *
 * So the sleeve follows the armhole automatically. Change the coat's scye and every figure
 * in here moves with it — which is what the tailor asked for before the jacket was drafted:
 * *"the sleeve will have to fit into the armsyce exactly the way we want it."*
 *
 * ---------------------------------------------------------------------------
 * WHAT C AND D ARE, WHICH THE BOOK NEVER SAYS AND THE TAILOR DID
 * ---------------------------------------------------------------------------
 * *"The standard back pitch, B, is placed from C ½ the distance between C and D less 1″."*
 * C and D appear on the plate as two dots and in the text as two letters, and nowhere as a
 * definition — so this was asked, and answered: **D is point 12 and C is point 14.**
 *
 * 14 is on the **depth-of-scye line**, squared up from 12; 12 is on the chest line. So C→D
 * is the whole depth of the scye — 6¾in at the 36in chest.
 *
 * And the tailor placed B as well: **the standard back pitch is point 13**, the across-back
 * point on the back's scye. Which is the check on the other two: the book's rule — half of
 * C→D less 1in, from C — lands **2⅜in below 14, an eighth of an inch from 13**. Three
 * letters read off a plate, and the sum lands on a drafted point. B is taken as 13
 * itself, because a point the draft already computes beats a point an eighth of an inch from
 * it.
 *
 * 13, on the across-back line, is the other dot on the back's own vertical and the one the
 * engraving's dash-dot lines suggest for C. It is not C, and the sleeve says so loudly: with
 * C at 13 the sleeve's 1 from 0 comes out ½in where Diagram 24 draws 1¾in; with C at 14 it
 * comes out 1⅝in by the book's rule for B and 1½in with B at 13, as drafted. The whole draft
 * hangs off this one.
 */

import type { Path, Point } from '../../geom/types';
import type { JacketMeasures } from '../jacketMeasures';
import { draftJacket } from './loungeJacket';
import { draftJacketPieces } from './loungeJacketPieces';
import { sample } from '../plateTrace';

/** The pitch marks and the two run-lengths the sleeve is built from. */
export interface SleeveScye {
  /** ¾in above the chest line, on the front scye. */
  readonly frontPitch: Point;
  /** The standard back pitch: **point 13** — the tailor's reading, and the book's rule lands ⅛in from it. */
  readonly backPitch: Point;
  /** Where the book's own rule would put it, kept as the check on C and D. */
  readonly backPitchByRule: Point;
  /** The lowered back pitch, ¾in below B — *"most frequently adopted at the present time"*. */
  readonly droppedPitch: Point;
  /** C, on the depth-of-scye line: point 14 of the lounge draft — the tailor's reading. */
  readonly c: Point;
  /** D, on the chest line: point 12. */
  readonly d: Point;
  /** C→B, which the sleeve's 1 from 0 is taken from. */
  readonly cToB: number;
  /** B→D, which the sleeve's 2 from 1 is taken from. */
  readonly bToD: number;
  /** E below B. Adjustable — see `DROPPED_PITCH_BELOW_B`. */
  readonly eBelowB: number;
  /** Round the scye from B up over the shoulders and down to A. */
  readonly upperScye: number;
  /** Round the under part, E to A — the step passed, not walked. */
  readonly underScye: number;
  /** The whole armhole, for checking the sleeve against it. */
  readonly scye: number;
}

/**
 * The coat the sleeve is set in, when it is not the lounge: a Ch X variation drafted off the
 * lounge's table, which keeps the points the scye is measured from (1, 12, 13, 14) and names its
 * armhole runs as the lounge does.
 */
export interface SleeveCoat {
  readonly points: Readonly<Record<'1' | '12' | '13' | '14', Point>>;
  readonly edges: Readonly<Record<string, Path>>;
}

/**
 * The front pitch, **¾in above the chest line**. *"The front pitch, A, is located ¾″ above
 * the chest line."*
 */
const FRONT_PITCH_ABOVE_CHEST = 0.75;

/**
 * How far the back pitch stands below C: **half of C→D, less 1in**, and the "less 1in" is
 * the book's, not a fudge. At the 36in chest that is 1¼in below 13.
 */
const BACK_PITCH_LESS = 1;

/**
 * **¾in**, and the one figure in Section A the book offers alternatives for: *"The lowered
 * back pitch, E (most frequently adopted at the present time), is ¾″ below B. This amount
 * may be increased, as it is in some houses, to 1″ or 1¼″."*
 *
 * The lower it goes the longer the under-half's scye run and the shallower the sleeve's own
 * under-half head, so it is a figure the tailor may want to move. ¾in is what the book calls
 * standard.
 */
export const DROPPED_PITCH_BELOW_B = 0.75;

/** Cumulative length along a sampled run. */
function lengths(pts: readonly Point[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  return out;
}

/**
 * Where a run first reaches a height, **walking from its start**, and how far along it that
 * is.
 *
 * Walking rather than scanning matters here and the front scye is why: it dips to the chest
 * line at 20 and climbs back to the underarm at SE, so it crosses the front pitch's height
 * **twice**. The first crossing is the front pitch; the second is under the arm.
 */
function alongTo(pts: readonly Point[], y: number): { at: Point; along: number } {
  const s = lengths(pts);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      const t = (y - a.y) / (b.y - a.y);
      const at = { x: a.x + (b.x - a.x) * t, y };
      return { at, along: s[i - 1]! + Math.hypot(at.x - a.x, at.y - a.y) };
    }
  }
  throw new Error(`sleeveScye: the run never reaches ${y.toFixed(3)}in`);
}

/** The whole run's length. */
function whole(pts: readonly Point[]): number {
  const s = lengths(pts);
  return s[s.length - 1]!;
}

/**
 * Section A, measured on the lounge jacket's own armhole.
 *
 * The two runs are what the sleeve is actually built from:
 *
 * - **upper**: *"Measure round the upper part of the scye from B to F on the back; place this
 *   amount at G on the forepart and continue down to A, the front pitch mark."* Two arcs,
 *   added: B up to the back's shoulder point, and the forepart's shoulder point down to A.
 * - **under**: *"Measure round the under part of the scye from E to A, but just clearing the
 *   'step' at top of side-seam."* E down to where the back's scye ends, and on up the front
 *   scye to A.
 *
 * **The step is not part of it, and this is the tailor's correction**: *"the step at the top
 * of the side seam is just the seam allowances made visible. basically this wants you to
 * measure the armsyce once its sewn up."* The back's scye ends at 17 and the forepart's at
 * SE, a step apart on the paper and the **same stitch** on the garment — so the ⅝in between
 * them is not armhole, it is two turnings drawn side by side. *"Just clearing the step"* is
 * the tape being told to pass it, not to go round it.
 *
 * The arithmetic is what says so: add the step in and the two runs plus the ¾in between the
 * pitches come to 0.63in MORE than the whole armhole they are a partition of. A part
 * exceeding its whole is `docs/mistakes.md` §14's shape, and a test written with the same
 * term in it cannot see it.
 */
export function sleeveScye(m: JacketMeasures, coat?: SleeveCoat): SleeveScye {
  const { points: p, edges } = coat ?? { points: draftJacket(m).points, edges: draftJacketPieces(m).edges };
  const back = sample(edges['back scye']!.segments, edges['back scye']!.start);
  const front = sample(edges['front scye']!.segments, edges['front scye']!.start);

  const c = p['14'];
  const d = p['12'];
  const byRule = alongTo(back, c.y - (Math.abs(c.y - d.y) / 2 - BACK_PITCH_LESS));
  const b = alongTo(back, p['13'].y);
  const cToB = Math.abs(c.y - b.at.y);
  const e = alongTo(back, b.at.y - DROPPED_PITCH_BELOW_B);
  const a = alongTo(front, p['1'].y + FRONT_PITCH_ABOVE_CHEST);

  // The back scye is drawn 16 -> 13 -> 17, so "from B to F" is what is left above B; the
  // front scye is drawn 26 -> ... -> SE, so "from G down to A" is what has been walked.
  const upper = b.along + a.along;
  // ...and the under part is the rest of each, with the step crossed rather than followed.
  const under = whole(back) - e.along + (whole(front) - a.along);

  return {
    frontPitch: a.at,
    backPitch: b.at,
    backPitchByRule: byRule.at,
    droppedPitch: e.at,
    c,
    d,
    cToB,
    bToD: Math.abs(b.at.y - d.y),
    eBelowB: DROPPED_PITCH_BELOW_B,
    upperScye: upper,
    underScye: under,
    scye: whole(back) + whole(front),
  };
}
