/**
 * Sewing two pieces together along a seam, laying them out flat, and checking
 * that the seam which *crosses* the join runs smoothly across it.
 *
 * ---------------------------------------------------------------------------
 * THE TAILOR'S CHECK THIS ENCODES
 * ---------------------------------------------------------------------------
 * A pair of trousers is assembled in a fixed order, and the order is what makes
 * this a general concern rather than a quirk of one draft:
 *
 *   1. topside and underside are sewn to each other along the **inseam** and
 *      along the **side seam** — that makes one tube per leg;
 *   2. the two tubes are sewn to each other along the **rise** — the fly seam at
 *      the front and the seat seam at the back — which makes a pair of trousers.
 *
 * So every edge that arrives at one of those seams continues, across the
 * stitching, as an edge of the piece on the other side. The pair of edges is one
 * line on the finished garment even though it is drafted as two:
 *
 *   joined at the inseam    -> the **crotch line** crosses the join
 *   joined at the side seam -> the **waistline** crosses the join
 *   joined at the fly seam  -> the **waistline**, at the centre front
 *   joined at the seat seam -> the **waistline**, at the centre back
 *
 * The last two join a piece to its own mirror image; see `JoinName`.
 *
 * After drafting, a tailor butts the two pieces together along the seam, looks
 * at the crossing edge, and blends the transition if it does not run smoothly.
 * A corner left in it is a corner in the finished trousers.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS MODULE PROVIDES
 * ---------------------------------------------------------------------------
 * `sewnFlat` is the butting-together: the transform that lays one piece flat
 * against the other along the shared seam. `breakDeg` is the looking: the angle
 * left between the two edges where they meet. Blending is then each draft's own
 * business, because *how* to take a corner out is a shaping decision the book
 * makes point by point — but every draft here does it the same way, by pinning
 * both edges to a shared tangent at the join (`squareAcross`) so there is no
 * corner to blend out in the first place.
 *
 * Nothing in here knows about trousers, point numbers, or which seam is which.
 */

import { runPointAtLength } from '../geom/arclen';
import { apply, applyToVector, fromRotate, fromTranslate, multiply, reflectAcross } from '../geom/mat';
import { endTangent, reverseRun, startTangent } from '../geom/path';
import type { Mat, Path, Point, Segment } from '../geom/types';

/**
 * One side of a join: where the shared seam starts, and which way it runs.
 *
 * `along` points **away from** `at`, down the seam being sewn. Taking both
 * sides' directions the same way round is what makes aligning them a single
 * rotation rather than a rotation-or-half-turn judgement.
 */
export interface JoinSide {
  readonly at: Point;
  readonly along: Point;
  /**
   * A landmark **in this side's own piece**, off the seam — which is how the piece
   * says which side of the stitching its body lies on.
   *
   * Given on both sides of a join, `sewnFlat` can tell a pair of pieces drafted
   * *stacked* from a pair drafted *already open*, and lay them flat accordingly. See
   * there for why that is not a detail. A landmark and not a sign, for the reason it
   * is never a sign here: a sign inverts silently when a run is built the other way
   * round (`docs/mistakes.md` §11).
   */
  readonly body?: Point;
  /**
   * Where this piece's **sewing lines meet** at this corner: one seam allowance in along
   * the seam, and one in along the edge that crosses it. `insetCorner` computes it.
   *
   * This is the point that has to land on the other piece's when the two are sewn, and
   * the tailor put it exactly that way: *"from point 11, if you go in 1 seam along the
   * shoulder seam, and 1 seam along the armsyce, you should have a point that overlaps
   * with the point that can be found 1 seam in both directions from point 18."* Given on
   * both sides, `sewnFlat` lands one on the other instead of sliding square to the seam —
   * see there for why the two are not the same thing.
   */
  readonly inset?: Point;
}

/**
 * Where a piece's two sewing lines meet at a corner: `alongBy` in from the seam, and
 * `crossingBy` in from the edge that crosses it.
 *
 * Both directions point **away from** the corner, and each inset is taken toward the
 * other — which is the piece's own inside, since the two edges bound it there. Solved as
 * two perpendicular-distance equations rather than by walking an offset ring, so it is
 * exact and does not depend on how finely anything was flattened.
 */
export function insetCorner(at: Point, along: Point, crossing: Point, alongBy: number, crossingBy: number): Point {
  const nAlong = squareAcross(along, crossing);
  const nCrossing = squareAcross(crossing, along);
  // (P - at)·nAlong = alongBy and (P - at)·nCrossing = crossingBy, solved for P.
  const det = nAlong.x * nCrossing.y - nAlong.y * nCrossing.x;
  if (Math.abs(det) < 1e-9) {
    throw new Error('insetCorner: the seam and the edge crossing it run along the same line, so they meet at no corner');
  }
  return {
    x: at.x + (alongBy * nCrossing.y - crossingBy * nAlong.y) / det,
    y: at.y + (crossingBy * nAlong.x - alongBy * nCrossing.x) / det,
  };
}

/**
 * How much of each seam the two sides are lined up over, in inches.
 *
 * The tailor's instruction: *"try to align them on a longer part of the seams.
 * The first couple of inches should mostly be aligned."* Two seams sewn to each
 * other are one line on the garment, and where that line matters most is at the
 * corner it starts from — the crotch, the top of the side seam — so that is
 * what the fit is spent on.
 *
 * It is a chord over this much seam rather than a tangent at the corner or a
 * chord to the next drafted point, and both extremes are worse:
 *
 *  - a **tangent** lines up the one instant at the corner and lets the two
 *    curves diverge immediately after it;
 *  - a **chord to the next point** can be a foot of seam — Diagram 1's inseam
 *    runs 13.6in to the knee — so it lines up the far end at the expense of the
 *    near one, leaving the first 3in of that inseam up to 0.12in apart, where over
 *    2in they come to within 0.003in.
 *
 * Two inches is not arbitrary in the other direction either: Diagram 1's side
 * seam already aligns on its 8-to-7 chord, which is 2in of seam, and it is the
 * one join in either draft that comes out exactly right.
 *
 * A judgement call, so it is a named constant (new-garment-draft skill, step 12).
 */
export const JOIN_ALIGNMENT_CHORD = 2;

/**
 * One piece's edge at a join, walked **from the corner the join starts at**.
 *
 * The seam itself, not a summary of it: given the real run, the alignment can be
 * fitted over as much of it as is wanted, and the direction it truly leaves the
 * corner in can be read off the same object. Passed as two separate facts they
 * can disagree.
 */
export interface JoinEdge {
  readonly start: Point;
  readonly segments: readonly Segment[];
}

/** Both pieces' edges at a join: the one that stays put, and the one that moves. */
export interface JoinEdges {
  readonly onto: JoinEdge;
  readonly moving: JoinEdge;
}

/** Both sides of a join, each aligned on its own edge. */
export function joinSides(edges: JoinEdges, chord: number = JOIN_ALIGNMENT_CHORD): { onto: JoinSide; moving: JoinSide } {
  return { onto: joinSide(edges.onto, chord), moving: joinSide(edges.moving, chord) };
}

/**
 * The `JoinSide` an edge presents: its corner, and the chord across its first
 * `chord` inches — see `JOIN_ALIGNMENT_CHORD` for why a chord and why that much.
 */
export function joinSide(edge: JoinEdge, chord: number = JOIN_ALIGNMENT_CHORD): JoinSide {
  const to = runPointAtLength(edge.start, edge.segments, chord);
  const along = { x: to.x - edge.start.x, y: to.y - edge.start.y };
  if (Math.hypot(along.x, along.y) < 1e-12) {
    throw new Error('joinSide: the edge does not move over the alignment chord, so it names no direction');
  }
  return { at: { x: edge.start.x, y: edge.start.y }, along };
}

/**
 * How much of the draft along this seam is seam allowance rather than piece.
 *
 * A drafted edge is not the line the pieces are sewn on. Where both pieces carry
 * a quarter inch, butting the two drafted edges leaves the *sewing* lines half an
 * inch apart, and the pieces have to **overlap** by that much for the seam they
 * are actually joined along to coincide. `draft/allowances.ts` holds the figures.
 *
 * `toward` names a point on the far piece's body, so the direction to slide in
 * is picked by a landmark rather than a sign — the same rule as everywhere else
 * here, and for the same reason: a sign silently inverts when a run is built the
 * other way round.
 *
 * ---------------------------------------------------------------------------
 * SLIDING SQUARE TO THE SEAM IS NOT QUITE THE LAP
 * ---------------------------------------------------------------------------
 * It brings the two sewing lines together **along** the seam, which is what it looks
 * like it should do, and it puts the **corner** in the wrong place along that line. The
 * tailor's statement of what has to be true: *"from point 11, if you go in 1 seam along
 * the shoulder seam, and 1 seam along the armsyce, you should have a point that overlaps
 * with the point that can be found 1 seam in both directions from point 18."*
 *
 * The error is exactly `by × tan(δ)`, where δ is how far the crossing edge is from square
 * to the seam — 0.5 × tan(6.6°) = 0.0579in at the waistcoat's shoulder, against 0.0581in
 * measured. So it is **zero wherever the crossing edge is square**, which is every mirror
 * join (squareness is what makes those work at all), the waistcoat's side seam, and very
 * nearly the trouser inseams; and it is a twentieth to a sixteenth of an inch at the
 * trouser side seams and the waistcoat's shoulder, where the crossing edge is not.
 *
 * Give `JoinSide.inset` on both sides and the lap becomes the translation that lands one
 * corner on the other, which is right at any angle. `by` and `ontoAllowance` stay: they
 * are what `stitchLine` needs, and `by` is still the perpendicular part of the slide.
 */
export interface JoinOverlap {
  /** The lap itself: the two pieces' allowances added together. */
  readonly by: number;
  /**
   * How much of `by` is the **staying** piece's own allowance — so the stitching
   * runs this far inside its drafted edge, measured square to the seam.
   *
   * Zero when the staying piece is drafted net, in which case the stitching lands
   * exactly on its drafted edge. Both trouser joins here are half and half, but
   * the two pieces' shares are what a lap is made of, so recording only the total
   * would leave nothing able to say where inside it the seam actually runs.
   *
   * `sewnFlat` does not read this — a lap is the same slide however it is shared
   * out. It is here for whatever draws or measures the stitching.
   */
  readonly ontoAllowance: number;
  readonly toward: Point;
}

/**
 * The transform that lays `moving` out flat against `onto`, joined along their
 * shared seam.
 *
 * Built to three requirements, in this order:
 *
 *   1. take `moving.at` onto `onto.at` — the seams' ends coincide;
 *   2. turn `moving.along` onto `onto.along` — the seams lie along one line;
 *   3. put the two bodies on **opposite sides** of that line — which is what
 *      "sewn and pressed open" means, and the only thing that stops one piece
 *      being laid down on top of the other.
 *
 * The result is a rigid motion, with or without one reflection, so it preserves
 * every length and angle in the moved piece: nothing is stretched to make the
 * check come out.
 *
 * ---------------------------------------------------------------------------
 * WHETHER IT REFLECTS DEPENDS ON HOW THE DRAFT LAID THE PIECES OUT
 * ---------------------------------------------------------------------------
 * Requirement 3 is the whole question, and the answer is not a property of
 * sewing — it is a property of the **paper**.
 *
 * - Where a draft overlays its two pieces so both bodies sit on the *same* side
 *   of their own seam, the pieces are **stacked**, like the two leaves of a
 *   closed book, and opening them reflects one. Every trouser draft here is of
 *   that kind: the topside and underside are drafted over one another on shared
 *   construction lines, and so are a piece and its own mirror at the fly and the
 *   seat.
 * - Where a draft lays the two pieces out on *opposite* sides of their seams
 *   already — the waistcoat's back and forepart, which hang from the one point
 *   24 with the back to one side of it and the forepart to the other — the pieces
 *   are **already open**, and joining them is a turn and a slide with no
 *   reflection at all.
 *
 * Reflecting unconditionally is the trouser case mistaken for a general truth:
 * reflecting an already-open pair sends the crossing edge back the way it came, and
 * the waistcoat's scye then measures a **178.13°** corner at the side seam — an edge folded almost exactly
 * in half — where the true figure is small. A number that large is not a shaping
 * error, and reading it as one sends somebody off to re-shape a seam that is very
 * nearly right. `docs/mistakes.md` §19.
 *
 * Which case a join is is settled by `JoinSide.body` on **both** sides: two
 * landmarks, each in its own piece, and their sides compared. A join that names
 * neither falls back to reflecting — the trouser case — and that fallback is why
 * `body` is optional rather than required; a new garment should say.
 */
export function sewnFlat(onto: JoinSide, moving: JoinSide, overlap?: JoinOverlap): Mat {
  // Guarded on length, not on the angle: `atan2(0, 0)` is 0 rather than NaN, so
  // a seam with no direction would otherwise pass for one pointing along +x.
  if (Math.hypot(onto.along.x, onto.along.y) < 1e-12 || Math.hypot(moving.along.x, moving.along.y) < 1e-12) {
    throw new Error('sewnFlat: a join side has no direction, so the seams cannot be aligned');
  }
  const u = Math.atan2(onto.along.y, onto.along.x);
  const v = Math.atan2(moving.along.y, moving.along.x);

  const toOrigin = fromTranslate(-moving.at.x, -moving.at.y);
  const turn = fromRotate(u - v);
  const toJoin = fromTranslate(onto.at.x, onto.at.y);
  const opened = stacked(onto, moving)
    ? multiply(reflectAcross({ x: 0, y: 0 }, { x: Math.cos(u), y: Math.sin(u) }), turn)
    : turn;
  const butted = multiply(toJoin, multiply(opened, toOrigin));

  if (overlap === undefined) return butted;

  // Where the two pieces' sewing lines meet, if both sides said. Landing one corner on
  // the other is the lap, done exactly; sliding square to the seam is the same thing
  // only when the crossing edge meets the seam at a right angle. See the note below.
  if (onto.inset !== undefined && moving.inset !== undefined) {
    const from = apply(butted, moving.inset);
    return multiply(fromTranslate(onto.inset.x - from.x, onto.inset.y - from.y), butted);
  }

  // Square to the seam, on the side `toward` lies. Note this is a translation,
  // so it moves every point of the piece and **no tangent at all** — the corner
  // a crossing seam is left with is unchanged by any overlap.
  const slide = squareAcross(onto.along, {
    x: overlap.toward.x - onto.at.x,
    y: overlap.toward.y - onto.at.y,
  });
  return multiply(fromTranslate(slide.x * overlap.by, slide.y * overlap.by), butted);
}

/**
 * Whether the two pieces are drafted **stacked** — both bodies on the same side of
 * their own seam — and so have to be reflected to open, or already lie open.
 *
 * Both sides must name a body, or there is nothing to compare and the trouser case
 * is assumed; see `sewnFlat`. A body **on** the seam line names no side at all and
 * is refused rather than rounded to one, because the two answers are opposite and
 * a coin toss between them is the failure this exists to prevent.
 */
function stacked(onto: JoinSide, moving: JoinSide): boolean {
  if (onto.body === undefined || moving.body === undefined) return true;
  const a = sideOfSeam(onto);
  const b = sideOfSeam(moving);
  return a * b > 0;
}

/** Which side of its own seam a `JoinSide`'s body lies: the cross product's sign, scaled. */
function sideOfSeam(side: JoinSide): number {
  const body = side.body!;
  const len = Math.hypot(side.along.x, side.along.y);
  const cross = (side.along.x * (body.y - side.at.y) - side.along.y * (body.x - side.at.x)) / len;
  if (Math.abs(cross) < 1e-9) {
    throw new Error('sewnFlat: a join side\'s body landmark sits on the seam, so it names no side of it');
  }
  return cross;
}

/**
 * The corner left in a seam where it crosses a join, in degrees: the angle
 * between the direction it *arrives* travelling and the direction it *leaves*
 * travelling. Zero is a smooth transition; anything else is what a tailor
 * blends out.
 *
 * Both tangents must be in the same space — i.e. the moved piece's tangent put
 * through `sewnFlat` first, with `applyToVector` and not `apply`, since a
 * tangent is a direction and must not be translated.
 *
 * Sign is dropped deliberately: which way a corner turns is a shaping question,
 * whether there is one at all is this question.
 */
export function breakDeg(arriving: Point, leaving: Point): number {
  if (
    Math.hypot(arriving.x, arriving.y) < 1e-12 ||
    Math.hypot(leaving.x, leaving.y) < 1e-12
  ) {
    throw new Error('breakDeg: a tangent of zero length has no direction');
  }
  // atan2 of the cross against the dot, rather than acos of the dot: acos loses
  // most of its precision exactly where the answer matters, near zero, and would
  // report a smooth join as a hundredth of a degree of corner.
  const cross = arriving.x * leaving.y - arriving.y * leaving.x;
  const dot = arriving.x * leaving.x + arriving.y * leaving.y;
  return (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
}

/**
 * The direction a seam leaves the corner a join is taken at, measured over the join's **own**
 * alignment chord.
 *
 * Which is the point of it: `carriedAcross` turns a direction from one piece's seam frame into
 * the other's, and if the two frames are not the ones `sewnFlat` actually aligns on, the edge
 * that crosses the seam arrives a couple of degrees out. Reading both frames off the drafted
 * runs over `JOIN_ALIGNMENT_CHORD` — the same 2in the join is fitted on — puts the break at
 * MTOC's sleeve hindarm at a tenth of a degree, where mismatched frames leave 4.5°.
 */
export function leavesAlong(run: Path, from: 'start' | 'end'): Point {
  const walked = from === 'start' ? run : reverseRun(run);
  const to = runPointAtLength(walked.start, walked.segments, JOIN_ALIGNMENT_CHORD);
  return { x: to.x - walked.start.x, y: to.y - walked.start.y };
}

/**
 * A direction on the staying piece, as it reads on the moving piece once the two are sewn and
 * opened out.
 *
 * What it is for: an edge that crosses a seam — a sleeve's armhole crossing its forearm and
 * hindarm seams — is one line on the garment and two runs on the paper. Give the second run
 * the first's direction carried over, and the two read as one curve instead of meeting at a
 * corner. Both seam directions want taking over the join's own alignment chord (`leavesAlong`).
 */
export function carriedAcross(d: Point, seamStaying: Point, seamMoving: Point): Point {
  const a = Math.atan2(seamStaying.y, seamStaying.x);
  const b = Math.atan2(seamMoving.y, seamMoving.x);
  const ax = d.x * Math.cos(-a) - d.y * Math.sin(-a);
  const ay = d.x * Math.sin(-a) + d.y * Math.cos(-a);
  return { x: ax * Math.cos(b) + ay * Math.sin(b), y: ax * Math.sin(b) - ay * Math.cos(b) };
}

/**
 * The corner a crossing seam is left with, given the two paths it is drafted as
 * and the transform that sews them together.
 *
 * `arriving` is the path that runs *into* the join, on the piece that stays put;
 * `leaving` runs *out of* it, on the piece that `sewn` moves. Both taken in the
 * one direction of travel round the garment, so their tangents are comparable —
 * which is the whole reason this is a function rather than two lines at each call
 * site: the moved tangent has to go through `applyToVector` and not `apply`, and
 * a translated tangent looks plausible while being wrong.
 *
 * This is the tailor's check, in one number: 0 is a seam that runs straight on
 * across the stitching, and anything else is what gets blended.
 */
export function breakAcross(arriving: Path, leaving: Path, sewn: Mat): number {
  const into = endTangent(arriving.start, arriving.segments);
  // `sewn` carries the MOVING piece into the staying piece's space, and `leaving` is
  // the moving piece's edge — so it is the one that has to be carried.
  //
  // Transforming `into` instead gives the same answer while every transform
  // `sewnFlat` returns is a reflection, a reflection being its own inverse on
  // directions — and stops being harmless for the rotation it returns for a pair
  // of pieces the draft has already laid open: applying a rotation the wrong way
  // round turns the tangent through twice the angle, in the wrong direction. The
  // quiet half of `docs/mistakes.md` §19.
  const outOf = applyToVector(sewn, startTangent(leaving.start, leaving.segments));
  return breakDeg(into, outOf);
}

/**
 * The unit direction **square to** `along`, taken on the side that `toward`
 * points to.
 *
 * This is how a seam is made to cross a join squarely. Where two pieces are
 * joined along one seam and a second seam crosses it, crossing square is what
 * makes the join the extremity of both pieces — the crotch is the lowest and
 * outermost point of each leg piece — rather than a place where the seam
 * wanders past the stitching and doubles back.
 *
 * Its other virtue is that it settles the transition for both sides at once:
 * two edges pinned to the same crossing direction meet with no corner by
 * construction, so there is nothing to blend afterwards.
 *
 * `toward` is a vector, not a point: callers name the side with a landmark and
 * subtract, which reads as "the side the waist is on" rather than as a sign
 * that silently inverts if a run is ever built the other way round.
 */
export function squareAcross(along: Point, toward: Point): Point {
  const len = Math.hypot(along.x, along.y);
  if (len < 1e-12) {
    throw new Error('squareAcross: the seam being crossed has no direction');
  }
  let nx = -along.y / len;
  let ny = along.x / len;
  if (nx * toward.x + ny * toward.y < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: nx, y: ny };
}

/**
 * The joins a garment is assembled by, named once so the app shell can offer "view
 * joined at…" without knowing anything about the garment.
 *
 * Trousers: `inseam` and `sideSeam` join topside to underside — the **crotch line**
 * crosses the first, the **waistline** the second. `flySeam` and `seatSeam` join a
 * topside, or an underside, to the other leg's: the two halves of the **rise**, crossed
 * by the waistline.
 *
 * The rise joins are **mirror** joins: a piece joined to a reflection of itself, where
 * `sewnFlat` of a join side onto itself is the reflection in that side's own line, so the
 * crossing edge is smooth across it **only where it meets the seam square** — anything
 * else and edge and mirror leave the corner at equal and opposite angles. Confirmed by the
 * tailor; where a vertical front edge runs into a horizontal top edge, "that was a right
 * angled corner" and there is nothing to check.
 *
 * **A mirror join can stop short of the waist**, and the back one does on a fishtail. The
 * tailor: "for a fishtail back we join up until 22 (using corpulent's numbers), where it
 * forks out is sewn separately. on the pleated draft, it goes until 21." So on Diagrams 1
 * and 2 the angle above 22 is the **fork of the fishtail**, not a corner to blend
 * (`test/draft/waistline.test.ts` pins both); on Diagram 3, sewn up to 21, the waistline
 * crosses square to within 1.3° with nothing done to it. The contrast is the evidence.
 *
 * Body garments: `shoulderSeam` and `sideSeam` join back to forepart — `sideSeam` is the
 * trousers' name because it is the same seam of the trade; only the crossing edge differs
 * (the **scye**) — and `centreBackSeam` joins back to back, a mirror join crossed by the
 * back neck. One edge can cross two joins: the scye runs from the back at 11, down to 24
 * and up the forepart to 18. And a join can stop short of the seam's end: a waistcoat's
 * side seam is sewn from 24 to a slit about 1½in above the hem, so the ghost shows more
 * seam than is stitched, which is why `SIDE_SEAM_SLIT` is drafted rather than assumed.
 */
export type JoinName =
  | 'inseam'
  | 'sideSeam'
  | 'flySeam'
  | 'seatSeam'
  | 'shoulderSeam'
  // The seam between a coat's side panel and its front, on a coat with THREE body pieces
  // a side (Müller's suit jacket): `sideSeam` joins the back to the side panel and this
  // one joins the side panel to the front.
  | 'sidePanelSeam'
  // The PANEL seam of a ladies' coat (MTOC Vol. II's S.B. panel jacket, four body pieces
  // a side): from the shoulder over the bust point to the hem, between a side panel and a
  // front panel. The SHOULDER crosses it, not the armhole.
  | 'frontPanelSeam'
  | 'centreBackSeam'
  // A BODY-COAT's own seam, running ACROSS the garment rather than down it: MTOC's
  // morning coat is cut in two at the waist and its skirt is
  // seamed on. It joins the skirt to two pieces at once — the sidebody's bottom and
  // the forepart's — and is reported as the forepart's stretch of it, which is the
  // one the cut-away front edge crosses.
  | 'waistSeam'
  // A sleeve's two, joining two halves of the same limb rather than two pieces of a body.
  | 'forearmSeam'
  | 'hindarmSeam';

/** Each seam's name in the trade's own words, for labels and tooltips. */
export const SEAM_LABEL: Record<JoinName, string> = {
  inseam: 'inseam',
  sideSeam: 'side seam',
  flySeam: 'fly seam',
  seatSeam: 'seat seam',
  shoulderSeam: 'shoulder seam',
  sidePanelSeam: 'side panel seam',
  frontPanelSeam: 'panel seam',
  centreBackSeam: 'centre back seam',
  waistSeam: 'waist seam',
  forearmSeam: 'forearm seam',
  hindarmSeam: 'hindarm seam',
};

/**
 * A `JoinSide` taken from the seam's **tangent** at the corner rather than from a
 * chord across its first inches.
 *
 * For a join between two *different* edges, a chord is right and the reason is in
 * `JOIN_ALIGNMENT_CHORD`: the two are brought together over a length of seam, not
 * at a point. A **mirror** join has no such choice to make — the two edges are the
 * same curve, so they coincide however they are held — and what is left is purely
 * local: the axis to reflect in is the seam's own direction at the corner. Handing
 * this a 2in chord instead would tilt the mirror by however much the seam curves in
 * those two inches, and report a corner in an edge that has none.
 */
export function joinSideAtTangent(edge: JoinEdge): JoinSide {
  const along = startTangent(edge.start, edge.segments);
  if (Math.hypot(along.x, along.y) < 1e-12) {
    throw new Error('joinSideAtTangent: the edge has no direction at its corner');
  }
  return { at: { x: edge.start.x, y: edge.start.y }, along };
}

/**
 * One join, ready to be laid flat: which piece stays put, which piece moves,
 * and what crosses the stitching on the finished garment — a whole clause,
 * e.g. 'the waistline crosses here', quoted verbatim in the join's tooltip
 * and not used in the geometry.
 */
export interface JoinDef {
  readonly onto: { readonly pieceLabel: string; readonly side: JoinSide };
  readonly moving: { readonly pieceLabel: string; readonly side: JoinSide };
  readonly crossingEdge: string;
  /**
   * How far the pieces lap once sewn, and which way the moving one slides to do
   * it. Omitted by a draft that has not worked out its allowances, in which case
   * the two drafted edges are simply butted.
   *
   * `overlap.toward` is a landmark in the **onto** piece's own local space — the
   * same space as `onto.side.at`, so it is carried into the world through the
   * onto piece's transform and not the moving one's.
   */
  readonly overlap?: JoinOverlap;
  /**
   * The corner the crossing edge turns through once the pieces are sewn, in degrees.
   * Zero carries straight on across the stitching.
   *
   * Optional because it is the draft's own knowledge — it needs both crossing edges and
   * the transform that lays one piece on the other, none of which survives into this
   * type — and a draft that has not worked it out should say nothing rather than zero.
   * A draft that HAS worked it out is usually computing it for its own table anyway, so
   * handing it over here costs a line and saves whoever is reading the draft from
   * re-deriving it in a scratch script, which is `docs/mistakes.md` §19's hand-rolled
   * angle arithmetic waiting to happen again.
   */
  readonly breakDeg?: number;
}

/** A draft's joins, by name. Not every draft has both, or either. */
export type Joins = Partial<Record<JoinName, JoinDef>>;

/** A sewing corner may be specified by the outgoing path or its known tangent. */
export function cornerOf(side: JoinSide, crossing: Path | Point, seamBy: number, crossingBy: number): JoinSide {
  const tangent = 'segments' in crossing ? startTangent(crossing.start, crossing.segments) : crossing;
  return { ...side, inset: insetCorner(side.at, side.along, tangent, seamBy, crossingBy) };
}

/** A crossing in drafting space, before the piece outlines are flipped for the viewer. */
export interface DraftJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  /** The staying edge arrives at the corner and the moving edge leaves it. */
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  /** Landmark inside the staying piece that gives the lap direction. */
  readonly toward: Point;
  readonly lap: Pick<JoinOverlap, 'by' | 'ontoAllowance'>;
}

export function sewnAlong(join: Pick<DraftJoin, 'sides'>): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}
