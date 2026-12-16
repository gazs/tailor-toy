/**
 * The lounge jacket's two pattern pieces — the **back** and the **forepart** — and
 * what is cut out of them.
 *
 * ---------------------------------------------------------------------------
 * TWO PIECES, AND WHY THAT IS THE INTERESTING PART
 * ---------------------------------------------------------------------------
 * A modern lounge is three pieces a side: back, side body, forepart. This one is two,
 * and the side body's work is done by a dart. The tailor named it when asking for the
 * draft — *"this draft gives a garment with a back and a forepart, and darts instead of
 * a separate sidebody as you would see on more modern drafts"* — and the arithmetic
 * bears it out: the waist surplus is split at E, two-thirds into the side seam and
 * one-third into the under-arm dart, with a second ½in dart at the front. Three cuts
 * where a modern draft would have four seams.
 *
 * ---------------------------------------------------------------------------
 * THREE THINGS HERE THAT THE WAISTCOAT DID NOT HAVE
 * ---------------------------------------------------------------------------
 * - **The two side seams cross.** The back's goes in to B at the waist and out to 19 at
 *   the seat; the forepart's goes out to 33 and back past D to 34. So the pieces are
 *   drafted with a *gap* between their side-seam edges at the waist and an *overlap*
 *   below it. Nothing here breaks on that — they are separate rings on shared
 *   construction lines, as the trousers' topside and underside are — but it is worth
 *   knowing before reading a coordinate.
 * - **Two darts, both floating.** Neither touches an edge: they run from inside the
 *   piece down to the pocket mouth, which is itself a slit in the middle of the cloth.
 *   Each is routed as a lens on a zero-width bridge up from the hem, the way the
 *   waistcoat's single fish is, and the bridge is walked twice so it encloses nothing.
 * - **The step.** The armhole and the side seam do not meet at a point on either piece;
 *   there is a ¼in jog between them, and it is drawn. See `loungeJacket.ts#STEP`.
 */

import { edgeLength } from '../../geom/arclen';
import type { Path, Point, Segment } from '../../geom/types';
import type { Annotation, Piece } from '../../model/types';
import type { AllowedRing } from '../allowances';
import type { Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../jacketMeasures';
import { copy } from '../pieces';
import { FRONT_DART_WIDTH, draftJacket, underArmDart, type JacketPoints } from './loungeJacket';
import { assemble } from '../oneOff/assemble';
import { BACK_NECK_NET, CENTRE_BACK_NET, LOUNGE_BASE } from './loungeJacketBase';

/**
 * Apply the chapter’s ¼in allowance by default. The centre back is sewn in
 * the mark and the net back neckline meets it at point 0.
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

export { CENTRE_BACK_NET };

export interface DraftedJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: JacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftJacketPieces(
  m: JacketMeasures = JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedJacketPieces {
  // The base is the draft: `oneOff/assemble.ts` walks `loungeJacketBase.ts`'s edges and
  // rings exactly as the hand-written assembly did, and `test/draft/oneOff.test.ts` holds
  // it to that. A one-off over the lounge is the same call with a document.
  const a = assemble(LOUNGE_BASE, null, m, t);
  return { pieces: a.pieces, rings: a.rings, annotations: a.annotations, points: a.points as JacketPoints, edges: a.edges, lapel: a.lapel! };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 8, shoulder to 16, scye down to 17, the **step** out to
 * 18, the side seam to C, the hem back to 6, and the centre back seam home to 0.
 *
 * No dart. Diagram 15 takes nothing out of the back at all — the back's suppression is
 * entirely in the centre back seam (½in at the waist) and the side seam (in to B and out
 * to 19), which is a plainer back than the waistcoat's and is what a lounge wants.
 */
/** Exported for the reefer, whose back is this back unchanged — p. 98: *"Construction
 * is exactly the same as that of the lounge jacket draft, with the exception of the
 * fronts."* */
export function backOutline(p: JacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: BACK_NECK_NET },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // The step is NET. It is not a seam: it is the ¼in the side seam's allowance
      // stands proud of the armhole so that the folded flap does not eat into it, and a
      // turning inside a turning is not a thing. See `loungeJacket.ts#STEP`.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      // "the centre back seam is sewn in the mark".
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the forepart ----------------------------------------------------------------

/**
 * The forepart, walked: shoulder from 24 to 26, scye round to SE, the **step** back to SS,
 * the side seam to F, the hem out to RD, the front edge up to the lapel point, the lapel's
 * top edge back to the notch, and the gorge home to 24.
 *
 * ---------------------------------------------------------------------------
 * THE DARTS ARE MARKED ON THE PIECE, NOT CUT OUT OF IT
 * ---------------------------------------------------------------------------
 * Both of them float — neither touches an edge, since each runs from inside the piece down
 * to the pocket mouth, which is itself a slit in the middle of the cloth. The waistcoat's
 * single fish is routed into its ring on a **zero-width bridge** up from the hem, and that
 * was done here too, for both.
 *
 * **It draws a lie.** A bridge walked twice encloses nothing and every area and
 * containment test is happy, but on the paper it is a line from the dart straight down to
 * the bottom edge — and the tailor read the rendered piece exactly as it was drawn:
 * *"the darts do not go all the way to the bottom hem on this draft."* They do not. They
 * die on the pocket mouth, four inches short of it.
 *
 * So the ring here is the **cut line and nothing else**, and the darts are marked on the
 * piece as fold lines, which is how a dart appears on a pattern: you sew it, you do not cut
 * it. What that costs is that the ring's area and its sewing line do not have the darts in
 * them; what it buys is a piece that says what it means. The waist arithmetic does not
 * depend on the routing — `jacketEase` takes both dart widths directly.
 */
// -- what the finished garment measures ------------------------------------------

/**
 * The chest and waist the coat finishes at, and how much of each is ease.
 *
 * **One implementation**, used by the draft table and the tests — `docs/mistakes.md` §17
 * is about what happens to a number written down twice. It is also the strongest single
 * check on this draft: the waist figure depends on 22, 32, E, both darts and the
 * side-seam suppression at once, and it comes to ½ waist + 2in *exactly*, which is what
 * settled the blurred fraction at E.
 *
 * The chest is measured 1 → 22, centre back to centre line, less the two turnings at the
 * side seam and none at the centre back — the tailor's convention, confirmed. Nothing is
 * taken out for suppression up there: the chest line crosses the armhole, not the side
 * seam's shaping, because 20 sits on it.
 *
 * **Two things that convention decides, and they are worth knowing before quoting the
 * number.**
 *
 * It makes the chest ease a **constant of the chapter rather than a result**: 22 is
 * *"½ chest measure plus 2¾″"* in every draft here, so the coat finishes at body + 2 ×
 * (2¾ − ¼ − ¼) = **body + 4½in at every size**, for the lounge, the reefer and the
 * hacking alike. If a draft is ever to have different ease, 22's own figure is the only
 * thing that can give it.
 *
 * And it **counts the armhole as cloth**. Measured instead across the two pieces' sewing
 * lines at chest height, the lounge gives 0 → 7.75 on the back and 8.25 → 20.75 on the
 * forepart, which sums to the same 20.25 — but 2.4in of that is the scye, and on the
 * made-up coat it is the sleeve's under-half at that height and not the forepart. Cloth
 * alone would give about 35½in on a 36in chest. The construction is what is quoted, here
 * and in the trade.
 */
export interface JacketEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
}

export function jacketEase(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): JacketEase {
  return jacketEaseOf(draftJacket(m).points, m);
}

/**
 * The same arithmetic over an already-resolved points table, so the reefer — whose
 * chest and waist machinery is this draft's unchanged — measures its ease through the
 * one implementation. Only points both drafts keep are touched, and the dart widths
 * come from where they are defined (E→30 for the under-arm, the stated ½in for the
 * front) rather than through `frontDart`, which needs a top-button height the reefer
 * does not have.
 */
export function jacketEaseOf(p: JacketPoints, m: JacketMeasures): JacketEase {
  const chestHalf = p['22'].x - p['1'].x - CENTRE_BACK_NET - 2 * A;
  const waistHalf =
    p['30'].x -
    p['5'].x -
    (p['33'].x - p['B'].x) -
    underArmDart(p).width -
    FRONT_DART_WIDTH -
    CENTRE_BACK_NET -
    2 * A;
  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
  };
}

/**
 * How much of a run lies **below a mark it passes through** — what the hacking's and the
 * dinner jacket's side-seam checks measure, since above the balance mark the back is
 * deliberately the longer by the ease that is worked in there.
 *
 * The mark has to be a **vertex** of the run, which is how both drafts build their side
 * seams; it throws rather than returning the whole length if it is not, because a check
 * quietly measuring the wrong stretch is worse than one that stops.
 */
export function lengthBelow(path: Path, mark: Point): number {
  let i = 0;
  for (const seg of path.segments) {
    i += 1;
    if (Math.hypot(seg.to.x - mark.x, seg.to.y - mark.y) < 1e-9) {
      return edgeLength(path) - edgeLength({ start: path.start, segments: path.segments.slice(0, i) });
    }
  }
  throw new Error('lengthBelow: the run does not pass through that mark as a vertex');
}

/** The armhole, as the two drafted halves add up — what the sleeve has to fit. */
export function scyeLength(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): { back: number; front: number; total: number } {
  const { edges } = draftJacketPieces(m);
  const back = edgeLength(edges['back scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, front, total: back + front };
}

// -- helpers ----------------------------------------------------------------------

/** Exported for the reefer, which builds its edge record from the same seam runs. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: copy(start), segments: [...run.segments] };
}
