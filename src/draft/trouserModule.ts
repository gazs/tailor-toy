/**
 * What every trouser draft's `DraftModule` has in common: the measures panel, and
 * the four joins.
 *
 * Each draft's `…TrousersModule.ts` is pure composition, readable at a glance as
 * *this draft's* wiring: everything shared lives here, so what is left there is only
 * what differs — which point each join laps toward, and where the seat seam stops.
 *
 * Same split as `trouserPieces.ts` and `seatSeam.ts`; that file's header sets out
 * where the line falls.
 */

import { seamOverlap } from './allowances';
import { breakAcross, insetCorner, sewnFlat, type JoinDef, type JoinSide, type Joins } from './joins';
import { endTangent, startTangent } from '../geom/path';
import { SEAM_ALLOWANCE } from './measures';
import type { Path } from '../geom/types';
import type { Measures } from './measures';
import type { DraftField } from './registry';
import { flipJoinSide, flipPoint } from './pieces';
import type { Point } from '../geom/types';

/**
 * The six measures a trouser is drafted from, as the panel shows them.
 *
 * **In the order a cutter takes them**, which is not the order they are used in.
 * MTOC Vol. I p. 38: *"The sequence suggested for trousers is: side-seam, leg-seam,
 * waist, seat, knee, and bottom."* — and the reason given is worth having: *"If the
 * same sequence is used every time, there is less risk of errors resulting from
 * forgetfulness."* A panel that reads in a different order than the order-book is a
 * transposition waiting to happen, and the two width measures coming last is not
 * arbitrary either — they are taken after the lengths and girths because they belong
 * "rather to style than to fit".
 *
 * The same six on every draft that takes `Measures`. Two want a word added to a hint — Diagram 3 calls
 * the seat the "hip measure", Diagram 2 reads the corpulency off the waist — so hints
 * can be overridden one at a time rather than by restating the list and letting the
 * other five drift apart.
 */
export function trouserFields(hints: Partial<Record<keyof Measures, string>> = {}): readonly DraftField<Measures>[] {
  const base: Record<keyof Measures, { label: string; hint: string }> = {
    sideseam: { label: 'Sideseam', hint: 'Outside leg, waist to floor. Less the leg, this gives the bodyrise' },
    leg: { label: 'Leg', hint: 'Inside leg, crotch to floor' },
    waist: { label: 'Waist', hint: 'Waist measure' },
    seat: { label: 'Seat', hint: 'Seat measure — taken 3in or 4in above the fork. The scale is half of this' },
    knee: { label: 'Knee', hint: 'Finished knee width. Style rather than fit — usually proportioned off the bottom' },
    bottom: { label: 'Bottom', hint: 'Finished bottom width. Style rather than fit — usually asked of the customer' },
  };

  return (Object.keys(base) as (keyof Measures)[]).map((key) => ({
    key,
    label: base[key].label,
    hint: hints[key] ?? base[key].hint,
  }));
}

/**
 * One join, as a draft describes it: both sides of the seam, and the landmark that
 * names which way the two pieces lap together.
 *
 * Both are given in **drafting space** (y up), because that is where every draft
 * computes them; converting to the space the finished pieces live in is this
 * module's job, and doing it in one place is the point — it was three identical
 * `flipJoinSide`/`flipPoint` incantations at each of twelve call sites before.
 */
export interface TrouserJoinSpec {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  /**
   * A point on the far side of the piece from this seam. It names the direction the
   * moving piece slides in for the two sewing lines to meet, which is a direction
   * and not a sign — see `allowances.ts#seamOverlap`.
   */
  readonly toward: Point;
  /**
   * What crosses this join, if the default is not right.
   *
   * The waistline crosses three of the four, and the crotch line the fourth. The
   * exception is a **fishtail back**, where the seat seam stops at the fishtail's
   * fork and the two tails above it are sewn separately — so nothing crosses, and
   * the angle there is the fork rather than a corner to be blended out.
   */
  readonly crossingEdge?: string;
  /**
   * The edge that crosses this join, as the two pieces draw it: the staying piece's
   * running **into** the corner, the moving piece's running **out** of it.
   *
   * Used to place each piece's **sewing corner** — one allowance in along the seam, one in
   * along this — which is the point the lap has to land on the other piece's. Sliding
   * square to the seam instead is out by `lap × tan(δ)`, δ being how far this edge is from
   * square, and the trouser side seams are the joins where that bites: a twentieth to a
   * sixteenth of an inch. See `joins.ts#JoinOverlap`.
   *
   * Optional, and the two mirror joins leave it off: a mirror join is smooth **only**
   * where the crossing edge meets the seam square, which is the case the two agree on
   * exactly, so there is nothing for it to correct.
   */
  readonly crossing?: { readonly arriving: Path; readonly leaving: Path };
}

/**
 * The corner the crossing edge turns through at each join, once the pieces are sewn —
 * `JoinDef.breakDeg`, which the draft table prints and which reads "corner not worked
 * out" when nobody hands it over.
 *
 * Derived here rather than asked of each draft, because every one of the four already
 * hands over both crossing edges and both sides of the seam, and that is all it takes:
 * `breakAcross` lays one piece on the other through `sewnFlat` and measures. A join that
 * gives no `crossing` — a mirror join, or one whose crossing edge the draft has not
 * worked out — still says nothing rather than zero.
 */
function cornerOf(spec: TrouserJoinSpec): number | undefined {
  if (spec.crossing === undefined) return undefined;
  return breakAcross(spec.crossing.arriving, spec.crossing.leaving, sewnFlat(spec.sides.onto, spec.sides.moving));
}

interface TrouserJoinSpecs {
  readonly inseam: TrouserJoinSpec;
  readonly sideSeam: TrouserJoinSpec;
  readonly flySeam: TrouserJoinSpec;
  readonly seatSeam: TrouserJoinSpec;
}

/**
 * The four joins a pair of trousers is assembled by, in the space the finished
 * pieces are handed back in.
 *
 * Which pieces each one holds together is not a per-draft choice — it is the
 * assembly order, and `joins.ts` sets it out:
 *
 *   inseam     topside to underside      one tube per leg
 *   sideSeam   topside to underside      "
 *   flySeam    topside to the other leg's topside     the rise, at the front
 *   seatSeam   underside to the other leg's underside the rise, at the back
 *
 * The last two are **mirror joins** — a piece sewn to its own reflection — which is
 * why both their labels are the same.
 */
export function trouserJoins(specs: TrouserJoinSpecs, allowance: number = SEAM_ALLOWANCE): Joins {
  return {
    inseam: join(specs.inseam, 'topside', 'underside', 'the crotch line crosses here', allowance),
    sideSeam: join(specs.sideSeam, 'topside', 'underside', 'the waistline crosses here', allowance),
    flySeam: join(specs.flySeam, 'topside', 'topside', 'the waistline crosses here', allowance),
    seatSeam: join(specs.seatSeam, 'underside', 'underside', 'the waistline crosses here', allowance),
  };
}

function join(spec: TrouserJoinSpec, onto: string, moving: string, crossing: string, allowance: number): JoinDef {
  // Away from the corner in both cases: `arriving` runs into it, so its direction there
  // is the end tangent reversed; `leaving` runs out of it and needs no reversing.
  const outOfCorner = spec.crossing === undefined
    ? undefined
    : {
        onto: negate(endTangent(spec.crossing.arriving.start, spec.crossing.arriving.segments)),
        moving: startTangent(spec.crossing.leaving.start, spec.crossing.leaving.segments),
      };
  const withCorner = (side: JoinSide, out: Point | undefined): JoinSide =>
    out === undefined
      ? side
      : { ...side, inset: insetCorner(side.at, side.along, out, allowance, allowance) };

  const corner = cornerOf(spec);
  return {
    onto: { pieceLabel: onto, side: flipJoinSide(withCorner(spec.sides.onto, outOfCorner?.onto)) },
    moving: { pieceLabel: moving, side: flipJoinSide(withCorner(spec.sides.moving, outOfCorner?.moving)) },
    crossingEdge: spec.crossingEdge ?? crossing,
    // `exactOptionalPropertyTypes` is on, so an absent corner is an absent key.
    ...(corner === undefined ? {} : { breakDeg: corner }),
    // A net draft's zero is recorded as a zero, not an omission — the joins
    // still say how they lap, which is "not at all".
    overlap:
      allowance === 0
        ? { by: 0, ontoAllowance: 0, toward: flipPoint(spec.toward) }
        : seamOverlap(flipPoint(spec.toward)),
  };
}

const negate = (v: Point): Point => ({ x: -v.x, y: -v.y });

/** What a fishtail back's seat seam has crossing it, which is nothing. */
export const FISHTAIL_FORK = 'the fishtail forks here, nothing crosses';
