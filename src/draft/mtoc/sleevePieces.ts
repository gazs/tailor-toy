/**
 * **The sleeve's two pieces and the edges they are cut on.**
 *
 * Two halves, drafted one over the other on shared lines as this book draws every garment:
 * the **top-half** is the whole outline 2–5–6–3–7–15–12–10–14, and the **under-half** takes
 * the same hindarm and cuff but its own, much shallower, head (16–21–20–19) and a forearm
 * set ¾in inside the top-half's.
 *
 * ---------------------------------------------------------------------------
 * THE SLEEVEHEAD IS THE ENGRAVING'S OWN LINE
 * ---------------------------------------------------------------------------
 * *"Shape the sleevehead, as shown, from 2 through 5 and 6 to 3"* — three points on the run
 * and **no direction at all**, which is the case `plateTrace.ts` exists for. It was splined
 * through the four points first and the tailor read the result off the render: *"the
 * sleevehead shape is wrong. try using the diagram as a shaper."*
 *
 * So it is traced, and off **Section C** rather than Section B, which is the tailor's steer
 * too: *"the final shape can be more clearly seen on section C."* Section C is the
 * false-forearm variation, so its forearm edge is displaced — *"but the shape is roughly
 * going to be the same"* — and what it buys is a head drawn as a clean outline. Section B
 * draws the same curve crossed by three construction lines with fat dots sitting on it, and
 * the follower will not walk it: it takes the 2–3 dash-dot every time.
 *
 * Anchored on **3, 6 and 2**, with 7 laid off 3 along the drawing's own tail. 6 is not marked
 * on Section C; it is the trace's own leftmost sample, which is what 6 *is* — the tailor's
 * *"6 is on the same line as O"* puts it where the head stands furthest out.
 *
 * The **under-half's** head is not a spline at all: it is three clothoid spans faired into each
 * other, because its two ends are fixed by the seams it crosses and its middle then has one
 * thing left to ask for — no curvature step at 21 or at 20. `sleeveHead.ts#underHead`.
 *
 * The forearm, hindarm and cuff stay splines through the points the book names, for the reason
 * `docs/reading-tailoring-drafts.md` §4b gives: a run with three points on it and no stated
 * tangent cannot be a two-constraint curve.
 */

import type { Path, Point, Segment } from '../../geom/types';
import type { Annotation, Piece } from '../../model/types';
import { makePiece } from '../../model/scene';
import { cutLine, sewingStretches, type AllowedRing } from '../allowances';
import { JACKET_SEAM_ALLOWANCE, JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftSleeve, type SleevePointId, type SleevePoints } from './sleeve';
import type { SleeveCoat } from './sleeveScye';
import { draftSleeveAnnotations } from './sleeveAnnotations';
import { draftJacketPieces, type DraftedJacketPieces } from './loungeJacketPieces';
import { sample } from '../plateTrace';
import { notchAt16, notchAt19, topForearm, topHead, topHindarm, underForearm, underHead, underHindarm } from './sleeveHead';
import { edgeLength } from '../../geom/arclen';

/** ¼in, the section's blanket allowance — p. 94, and the sleeve states no exception. */
const A = JACKET_SEAM_ALLOWANCE;

export type SleeveEdges = Readonly<Record<string, Path>>;

/** A straight edge. */
function line(from: Point, to: Point): Path {
  const seg: Segment = { kind: 'line', to: { ...to } };
  return { start: { ...from }, segments: [seg] };
}

export interface DraftedSleevePieces {
  readonly points: SleevePoints;
  readonly edges: SleeveEdges;
  readonly pieces: Piece[];
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly annotations: Annotation[];
}

/**
 * The two halves as rings.
 *
 * The **top-half** is walked 2 → the head → 3 → the ¾in tail to 7 → the hindarm → 12 → the
 * cuff → 10 → the forearm home. The **under-half** takes its own head from 16 round to 19,
 * then the same hindarm and cuff, and its own forearm ¾in inside the top's.
 *
 * Every stretch carries the ¼in — including the cuff, which is the one to question if a
 * turn-up is wanted. The book allows *"¼″ seams, except where otherwise stated"* and states
 * no exception for the sleeve, so the draft does not invent one.
 */
export function draftSleevePieces(m: JacketMeasures = JACKET_EXAMPLE_MEASURES, coat?: SleeveCoat, frontCrown: number | 'local-quarter' | 'lower-quarter' = 0): DraftedSleevePieces {
  const { points: p } = draftSleeve(m, coat);
  const at = (id: SleevePointId): Point => p[id];
  const edges: SleeveEdges = {
    // Every run that the sleevehead is turned onto comes from `sleeveHead.ts` — the head's
    // ends are carried across the two seams, so the seams have to be buildable there.
    'top sleevehead': topHead(at, frontCrown),
    'top hindarm': topHindarm(at),
    cuff: line(p['12'], p['10']),
    'top forearm': topForearm(at),
    // ...and the under-half, which shares the hindarm's shape but not its top end.
    // Between the NOTCHES, not between 16 and 19: *"the underarm curve should be from S19 to
    // S16."* The two jogs are the notches themselves, and with 19's cut across the sleeve
    // rather than along it they step cleanly instead of doubling back.
    'under notch at 16': line(p['16'], notchAt16(at)),
    // ...and its two ends carry the top-half's head across the seams, so that the armhole is
    // ONE curve when the sleeve is sewn up. The book gives this run four points and no
    // direction at all; the join is what supplies the two missing tangents. See `sleeveHead.ts`.
    'under sleevehead': underHead(at, p['19']),
    'under notch at 19': line(notchAt19(p['19']), p['19']),
    // The top-half's own line below the elbow, copied, and 19→15 faired into it — see
    // `sleeveHead.ts#underHindarm` for the tailor's instruction and the book's.
    'under hindarm': underHindarm(at, p['19']),
    'under cuff': line(p['12'], p['18']),
    'under forearm': underForearm(at),
  };
  const topHalf: AllowedRing = {
    start: copy(p['2']),
    stretches: [
      { segments: edges['top sleevehead']!.segments, by: A },
      { segments: edges['top hindarm']!.segments, by: A },
      { segments: edges['cuff']!.segments, by: A },
      { segments: edges['top forearm']!.segments, by: A },
    ],
  };
  const underHalf: AllowedRing = {
    start: copy(p['16']),
    stretches: [
      // The notches are NET: they are the jog the seam's allowance stands proud by, and a
      // turning inside a turning is not a thing. `loungeJacket.ts#STEP` is the same argument
      // on the coat's side of the same join.
      { segments: edges['under notch at 16']!.segments, by: 0 },
      { segments: edges['under sleevehead']!.segments, by: A },
      { segments: edges['under notch at 19']!.segments, by: 0 },
      { segments: edges['under hindarm']!.segments, by: A },
      { segments: edges['under cuff']!.segments, by: A },
      { segments: edges['under forearm']!.segments, by: A },
    ],
  };

  return {
    points: p,
    edges,
    pieces: [
      makePiece(flipOutline(cutLine(topHalf)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(underHalf)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(topHalf), 'undersleeve': flipRing(underHalf) },
    annotations: draftSleeveAnnotations(p),
  };
}

/**
 * **What the sleeve is for: does its head fit the armhole it was measured off?**
 *
 * Measured the way the tailor asks for it, which is not the way the drafted lines lie:
 *
 * > measure the length of the armhole a seam in (with the sideseam notch overlapping) and
 * > compare it with the sleevehead length, a seam in
 *
 * **A seam in**, because a cut edge is not what gets sewn to anything, and the two edges here
 * move opposite ways when you step inside them. An armhole is a **hole**: its stitching line
 * lies a quarter inch *out* from the cut edge, so it is the longer of the two — 0.83in longer
 * on this coat. A sleevehead is a **bulge** over the top and a hollow underneath, so the two
 * effects nearly cancel and it barely moves. Compared on the cut lines the ease reads 2.39in;
 * compared as they are sewn it is **1.58in**, and the three quarters of an inch between those
 * two numbers is entirely the instrument.
 *
 * **With the side-seam notch overlapping**, because the armhole is one curve on the sewn coat.
 * The back's scye ends at 17 and the forepart's at SE, and those are the same stitch once the
 * side seam is closed — so the two runs are added and the step between them is not armhole.
 * `sleeveScye.ts` has the tailor's correction that established it.
 *
 * **How much fullness there should be is in none of the books** — but the tailor has
 * ruled on this one, shown the table below: *"yes this is fine."* So 1.58in on an 18.17in
 * armhole is a sleeve that fits, and the figure is confirmed rather than merely reported. It
 * was shown with its split, 1.14in over the top and 0.44in under the arm, so the under-arm
 * fullness the book's chord reading leaves is inside what was accepted — though the ruling that
 * put the ease in the top half (*"It is put in 'plain' from E to B"*) has not been withdrawn in
 * as many words, and `sleeveHead.ts#hindarmEnd` still states the disagreement.
 */
export interface SleeveEase {
  /** Both halves' heads, on the line they are sewn on. */
  readonly head: number;
  /** The coat's armhole, on the line it is sewn on, back and forepart added. */
  readonly scye: number;
  readonly ease: number;
  /** The same three on the drafted lines, which is what a ruler on the paper would read. */
  readonly cut: { readonly head: number; readonly scye: number; readonly ease: number };
  /** Where the ease sits: the head over the top against the upper run, and under the arm. */
  readonly overTheTop: number;
  readonly underTheArm: number;
}

export function sleeveEase(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): SleeveEase {
  const { edges, rings } = draftSleevePieces(m);
  const { d } = draftSleeve(m);
  const jacket = draftJacketPieces(m);

  // Each edge on its own sewing line. The indices are the order the rings are walked in, above
  // and in `loungeJacketPieces.ts` — a stretch is not findable by name, so they are named here.
  const sleeveTop = sewingStretches(rings['topsleeve']!)[0]!;
  const sleeveUnder = sewingStretches(rings['undersleeve']!)[1]!;
  const backScye = sewingStretches(jacket.rings['back']!)[2]!;
  const frontScye = sewingStretches(jacket.rings['forepart']!)[1]!;

  const head = edgeLength(sleeveTop) + edgeLength(sleeveUnder);
  const scye = edgeLength(backScye) + edgeLength(frontScye);
  const cutHead = edgeLength(edges['top sleevehead']!) + edgeLength(edges['under sleevehead']!);

  // Where it sits. The under half's head answers to E→A; everything else on the armhole —
  // the upper run and the ¾in the back pitch was dropped by — is the top half's, which is why
  // the sleeve is carried past 3 to 7 by exactly that ¾in.
  const under = underRunSewn(jacket, d.scye.frontPitch.y, d.scye.droppedPitch.y);
  const underTheArm = edgeLength(sleeveUnder) - under;

  return {
    head,
    scye,
    ease: head - scye,
    cut: { head: cutHead, scye: d.scye.scye, ease: cutHead - d.scye.scye },
    overTheTop: head - scye - underTheArm,
    underTheArm,
  };
}

/**
 * The coat's under run — E round to A — on the line it is sewn on rather than the line it is
 * cut on, so it can be set against the under-half's head.
 *
 * The two ends are read off at the **pitches' own heights**, which is how `sleeveScye.ts`
 * finds them on the cut line: a quarter inch in, the pitch is the foot of the perpendicular
 * and the height is what survives the offset.
 */
function underRunSewn(jacket: DraftedJacketPieces, frontPitchY: number, droppedPitchY: number): number {
  const back = sewingStretches(jacket.rings['back']!)[2]!;
  const front = sewingStretches(jacket.rings['forepart']!)[1]!;
  // The rings are in world space, where the draft's y is negated.
  return edgeLength(back) - alongToHeight(back, -droppedPitchY) + (edgeLength(front) - alongToHeight(front, -frontPitchY));
}

/** How far along a run its first crossing of a height falls. */
function alongToHeight(run: Path, y: number): number {
  const q = sample(run.segments, run.start);
  let along = 0;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1]!;
    const b = q[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return along + Math.hypot((b.x - a.x) * t, (b.y - a.y) * t);
    }
    along += Math.hypot(b.x - a.x, b.y - a.y);
  }
  throw new Error(`sleeveEase: the run never reaches ${y.toFixed(3)}in`);
}
