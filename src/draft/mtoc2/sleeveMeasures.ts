/**
 * What MTOC Vol. II's **ladies' sleeve** (Diagram 39, p. 133) is built from: the panel
 * jacket's four measures, two lengths of its own, and **five figures measured on the
 * jacket's own drafted armhole**.
 *
 * ---------------------------------------------------------------------------
 * TWO LENGTHS THE PAGE NAMES AND DOES NOT PRINT
 * ---------------------------------------------------------------------------
 * *"3 and 4 from 1 are the elbow and cuff lengths, respectively, with the usual
 * calculations for the across-back measure."* The jacket's own measure line (p. 131) has no
 * sleeve length in it, and the sleeve's page prints none. So the two are taken here as the
 * men's book takes them — from the centre back seam over the shoulder to the elbow and to
 * the cuff — and *"the usual calculation"* is Vol. I's *"Deduct the across-back width from
 * the measure taken to cuff"*: the half back comes off, and what is left is 1 → 3 and
 * 1 → 4. Whether the trade's *"usual calculation"* also takes a seam or two off, as Vol. I's
 * does (*"making allowance for the two seams taken when the sleeve is sewn in"*), the page
 * does not say. On the list.
 *
 * The example figures are **chosen so that the plate's own drawn 1 → 3 and 1 → 4 come out**
 * — 12.1 and 22.3in through the committed frame, with the jacket's 6¾in half back put
 * back on. They are not a body's; they are the engraving's.
 *
 * ---------------------------------------------------------------------------
 * THE COAT, MEASURED FOR THE SLEEVE
 * ---------------------------------------------------------------------------
 * The system is Vol. I's — the sleeve is drafted off the armhole it goes into, not off
 * the body — and every figure below is what the page asks the cutter to take off the
 * jacket's draft, in the page's own words. `D`, `25`, `21`, the shoulder point and the
 * front pitch are the jacket's own points; the two runs are lengths along its drafted
 * armhole.
 */

import type { Point } from '../../geom/types';
import { positiveMeasureProblems } from '../measures';
import { sample } from '../plateTrace';
import { LADIES_JACKET_EXAMPLE_MEASURES, ladiesJacketDerived, type LadiesJacketMeasures } from './ladiesMeasures';
import { draftPanelJacket } from './panelJacket';
import { draftPanelJacketPieces } from './panelJacketPieces';

/** The jacket's four, and the sleeve's two lengths. */
export interface LadiesSleeveMeasures extends LadiesJacketMeasures {
  /** Centre back seam over the shoulder to the elbow — the half back comes off it for 1 → 3. */
  readonly toElbow: number;
  /** ...and on to the cuff, for 1 → 4. */
  readonly toCuff: number;
}

/** What the page asks the cutter to take off the jacket's draft. */
export interface SleeveOnTheCoat {
  /** *"2 from 1 is the same as 8 to D on the back."* — 8 up its vertical to the back pitch. */
  readonly eightToD: number;
  /** *"the combined distances (measured straight) of D to back shoulder-point and 21 to front pitch."* */
  readonly dToShoulderPoint: number;
  readonly twentyOneToFrontPitch: number;
  /** *"9 from 8 is the same as 8–9 on the back"* — 8 up its vertical to line 1. */
  readonly eightToNine: number;
  /** *"10 from 1 is the same as from D to 25 on the back."* Straight. */
  readonly dToTwentyFive: number;
  /**
   * *"Measure round the under-scye of the coat"* — from the lowered back pitch 25 down the
   * back scye, across the side-body's underarm, and up the front scye to the front pitch.
   * The ¼in step at 8x is passed, not walked: it is two turnings drawn side by side, not
   * armhole (`mtoc/sleeveScye.ts` has the tailor's ruling).
   */
  readonly underScye: number;
  /** The whole armhole, for holding the sleeve's head against it. */
  readonly scye: number;
  /** Where the front pitch sits ON the drawn front scye, at ½in above 14. */
  readonly frontPitch: Point;
}

export interface LadiesSleeveDerived {
  /** ⅓ bust + 6, the working scale — *"12 from 3 = ⅓ scale plus 1″"*. */
  readonly scale: number;
  readonly coat: SleeveOnTheCoat;
  /** 1 → 3: the elbow length less the half back. */
  readonly toElbowFromOne: number;
  /** 1 → 4: the cuff length less the half back. */
  readonly toCuffFromOne: number;
}

/** Cumulative length along a sampled run. */
function lengths(pts: readonly Point[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) {
    out.push(out[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  }
  return out;
}

/** Where a run first reaches a height, walking from its start, and how far along that is. */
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
  throw new Error(`sleeveOnTheCoat: the run never reaches ${y.toFixed(3)}in`);
}

function whole(pts: readonly Point[]): number {
  const s = lengths(pts);
  return s[s.length - 1]!;
}

/**
 * The panel jacket's armhole, measured the way p. 133 asks. Everything here moves when the
 * coat's scye moves, which is the system's whole claim.
 */
export function sleeveOnTheCoat(m: LadiesJacketMeasures): SleeveOnTheCoat {
  const p = draftPanelJacket(m).points;
  const { edges } = draftPanelJacketPieces(m);
  const back = sample(edges['back scye']!.segments, edges['back scye']!.start); // SP → D → BS
  const under = sample(edges['sidebody scye']!.segments, edges['sidebody scye']!.start); // 8x → 24
  const front = sample(edges['front scye']!.segments, edges['front scye']!.start); // 21 → 23 → 24

  // The back scye is walked SP → D → 25 → BS, so what is below 25 is what is left of it;
  // the front scye 21 → 23 → FP → 24, so what is below the front pitch is what is left of that.
  const from25 = alongTo(back, p['25'].y);
  const fp = alongTo(front, p['FP'].y);
  const underScye = whole(back) - from25.along + whole(under) + (whole(front) - fp.along);

  return {
    eightToD: Math.abs(p['D'].y - p['8'].y),
    dToShoulderPoint: Math.hypot(p['SP'].x - p['D'].x, p['SP'].y - p['D'].y),
    twentyOneToFrontPitch: Math.hypot(p['FP'].x - p['21'].x, p['FP'].y - p['21'].y),
    eightToNine: Math.abs(p['9'].y - p['8'].y),
    dToTwentyFive: Math.hypot(p['25'].x - p['D'].x, p['25'].y - p['D'].y),
    underScye,
    scye: whole(back) + whole(under) + whole(front),
    frontPitch: fp.at,
  };
}

export function ladiesSleeveDerived(m: LadiesSleeveMeasures): LadiesSleeveDerived {
  return {
    scale: ladiesJacketDerived(m).scale,
    coat: sleeveOnTheCoat(m),
    toElbowFromOne: m.toElbow - m.halfBack,
    toCuffFromOne: m.toCuff - m.halfBack,
  };
}

/**
 * The jacket's worked figure, and two sleeve lengths the page does not print — chosen so
 * that the plate's drawn 1 → 3 (12.1in) and 1 → 4 (22.3in) come out with the 6¾in half
 * back put back on. See the file header.
 */
export const LADIES_SLEEVE_EXAMPLE_MEASURES: LadiesSleeveMeasures = {
  ...LADIES_JACKET_EXAMPLE_MEASURES,
  toElbow: 18.75,
  toCuff: 29,
};

/** Positive, and the elbow above the cuff — nothing else (`docs/mistakes.md` §10). */
export function validateLadiesSleeve(m: LadiesSleeveMeasures): string[] {
  const out = positiveMeasureProblems(m);
  if (m.toElbow >= m.toCuff) out.push('the elbow length must be shorter than the cuff length');
  if (m.toElbow <= m.halfBack) out.push('the elbow length must exceed the half back, which comes off it');
  return out;
}
