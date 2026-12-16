/**
 * **The two halves of the sleevehead, and the rule that places 19.**
 *
 * Here rather than in `sleevePieces.ts` because the point table needs it: **7** is a point on
 * the traced head, so the head has to be buildable while the points are still resolving.
 * `loungeJacketSeams.ts#hemPointF` is the same shape of problem on the coat.
 *
 * ---------------------------------------------------------------------------
 * WHERE THE EASE GOES, AND WHERE THE BOOK PUTS IT INSTEAD
 * ---------------------------------------------------------------------------
 * The tailor, on how to judge the head's shape: *"consider that it will be sewn up into an
 * oval and it must fit into the armsyce. the ease in the topsleeve will be put in between
 * roughly evenly from P to B (more ease in front, less in the back)."*
 *
 * P and B are Section A's own marks — P the arrow on the forepart's scye above the front
 * pitch, B the back pitch — so **the ease is in the top-half and nowhere else**. The book says
 * the same thing from the other side: *"It is put in 'plain' from E to B, slightly eased in
 * from B to S, and fulled in fairly well from this point round to P. From P down to A it is
 * slightly eased in."* Every stretch it names is on the route over the top; the under part,
 * A round the bottom to E, is not in the list at all.
 *
 * **The book does not draft it that way, and that is the thing to hold on to here.** *"Apply
 * this amount direct from 16 to 19"* is read as *in a straight line* — the same word the book
 * uses four instructions earlier when it means straight — and `hindarmEnd` has the three
 * clauses that agree once it is. A chord is shorter than the curve drawn over it, so MTOC's own
 * under-half head comes out **0.64in longer** than the run it was set from, and Diagram 24's
 * drawn one is longer than its own chord by the same tenth. So the ease ruling above and the
 * book's construction disagree, the disagreement is the book's rather than this draft's, and it
 * is stated rather than tuned away.
 *
 * Two constructions were tried on the way to that and are worth knowing about, because each was
 * good enough to look right: solving 19 so the under head **measured** E to A (which is the
 * ruling above taken literally, and puts 19 0.29in off the line 3–2 and 2.7in from 7), and the
 * tailor's own method of swinging the top-half's hindarm about 15 as a shaper (*"that is my
 * usual method for finding underarm shape. this is not what this book does"*).
 */

import type { Path, Point } from '../../geom/types';
import headTrace from '../../../docs/sources/mtoc/sleeve/head-trace.json';
import { endTangent, startTangent } from '../../geom/path';
import { carriedAcross, leavesAlong } from '../joins';
import { fairThrough } from '../seams';
import { onDraft, plateTrace, spline } from '../plateTrace';
import type { SleevePointId } from './sleeve';

/** How a point is looked up while the table is still resolving. */
export type At = (id: SleevePointId) => Point;

/**
 * The drawn sleevehead, walked off Diagram 24's Section C — registered on **3**, 6 and 2.
 *
 * On 3 and not on 7, which is the tailor's correction: *"7 is slightly in the wrong place btw,
 * it is a point along the topsleeve curve, continuing along 3."* Anchoring at 7 drags the
 * drawing's tail to wherever 7's own rule puts it, so 7 sits on the curve for no reason but
 * that the curve was made to end there, and the head misses 3 — the point the book shapes it
 * *to* — by 0.157in. Anchored at 3 it lands on it exactly, because 3 is a knot of the run here
 * rather than only an anchor of it, and 7 falls out of the drawing instead. `headTop` is that
 * fall-out.
 */
const HEAD = plateTrace<SleevePointId>(headTrace, ['3', '6', '2']);

/**
 * The first two knots are **not the head**: `knots[0]` is Section C's marked 7, which sits
 * 0.58in off the drawn line, and `knots[1]` is where the ink actually starts. The trace file's
 * `_3note` has how that was found. So the run is walked from `knots[2]` and the tail is drawn
 * from 3 to 7 instead — which is where the book puts it anyway.
 */
const OFF_THE_LINE = 2;

/** ¼in, the notch: the head runs between the notches, not between 16 and 19. */
export const NOTCH = 0.25;

/**
 * The top-half's head, 2 round to 7 — the engraving's own line, deformed onto the draft's own
 * 2, 6 and 7. `sleevePieces.ts`'s header has the argument for tracing it and for taking it off
 * Section C.
 */
export function topHead(at: At, frontCrown: number | 'local-quarter' | 'lower-quarter' = 0): Path {
  // Walked 2 → 3, the drawing's own line, and then *"continue the contour to 7"* — one knot
  // more, on the direction the drawing's own tail gives (`headTop`).
  const drawn = onDraft(HEAD, at);
  const knots: Point[] = [];
  for (let i = drawn.length - 1; i >= OFF_THE_LINE; i--) knots.push(drawn[i]!);
  knots.push({ ...at('3') }, { ...at('7') });
  if (frontCrown === 'lower-quarter') {
    // Lower the crown ¼″, tapering smoothly to both pitch ends. This trial
    // changes the actual cut and therefore its seam allowance and sewing plan.
    const front = at('2').y, peak = at('6').y, back = at('7').y;
    for (let i = 1; i < knots.length - 1; i++) {
      const p = knots[i]!;
      const t = p.y >= peak ? (p.y - front) / (peak - front) : (back - p.y) / (back - peak);
      const q = Math.max(0, Math.min(1, t));
      knots[i] = { ...p, x: p.x + 0.25 * q * q * (3 - 2 * q) };
    }
    return { start: knots[0]!, segments: spline(knots) };
  }
  const segments = spline(knots);
  if (!frontCrown) return { start: knots[0]!, segments };

  // Shift the traced front stations, then fair the entire head in one
  // C2 spline. The weight peaks two fifths of the way from 2 to 6 and
  // fades to zero at 6. Keep both seam directions and the rear stations.
  const start = knots[0]!;
  const span = start.x - at('6').x;
  const crown = knots.findIndex(p => Math.hypot(p.x - at('6').x, p.y - at('6').y) < 1e-6);
  // Retain the earlier local ¼″ cut as a fitting reference. It adjusts
  // control points directly and rejoins the trace before 5.
  if (frontCrown === 'local-quarter') {
    const move = (p: Point) => {
      const t = (start.x - p.x) / (span * (3.25 / 5.25));
      if (t <= 0 || t >= 1) return p;
      return { x: p.x, y: p.y + 0.25 * Math.sin(Math.PI * t) ** 2 };
    };
    return {
      start,
      segments: segments.map((s, i) => i >= crown || s.kind !== 'cubic' ? s : {
        ...s, c1: i === 0 ? s.c1 : move(s.c1), c2: i === crown - 1 ? s.c2 : move(s.c2), to: move(s.to),
      }),
    };
  }
  const adjusted = knots.map((p, i) => {
    if (i === 0 || i >= crown) return p;
    const t = (start.x - p.x) / span;
    const weight = (t / 0.4) ** 2 * ((1 - t) / 0.6) ** 3;
    return { x: p.x, y: p.y + frontCrown * weight };
  });
  return {
    start,
    segments: spline(adjusted, {
      start: startTangent(start, segments),
      end: endTangent(start, segments),
    }),
  };
}

/**
 * **7**: where the drawn head, continued past 3, comes to the ¾in the back pitch was dropped
 * by.
 *
 * *"7 is slightly in the wrong place btw, it is a point along the topsleeve curve, continuing
 * along 3."* So it is not squared down from 3, and not a 45° chord off it. The drawing's own
 * tail runs from 3 out to where the head meets the hindarm, and 7 is laid off 3 along that
 * direction at the book's own distance.
 *
 * It comes out at **53.6°** below the horizontal. Three other readings of the same direction
 * bracket it: Section B's own two dots give 48.8°, Section C's line gives 51.7° over its last
 * half inch, and 46.7° is what would put 19 exactly level with 7 — see `hindarmEnd`, which is
 * the check that makes this reading worth having. They span 7° and a twentieth of an inch.
 */
export function headTop(at: At, beyondThree: number): Point {
  const drawn = onDraft(HEAD, at);
  const three = at('3');
  // The drawing's tail, 3 out to where the ink stops — `OFF_THE_LINE`'s note for why that is
  // knot 1 and not knot 0.
  const dir = { x: drawn[OFF_THE_LINE - 1]!.x - three.x, y: drawn[OFF_THE_LINE - 1]!.y - three.y };
  const len = Math.hypot(dir.x, dir.y);
  if (len < 1e-9) throw new Error('headTop: the drawn tail has no length, so it names no direction');
  return { x: three.x + (dir.x / len) * beyondThree, y: three.y + (dir.y / len) * beyondThree };
}

/** Where the notch at 16 puts the head's forearm end. */
export function notchAt16(at: At): Point {
  const dx = at('17').x - at('16').x;
  const dy = at('17').y - at('16').y;
  const n = Math.hypot(dx, dy);
  return { x: at('16').x + (dy / n) * NOTCH, y: at('16').y - (dx / n) * NOTCH };
}

/** ...and the notch at 19, cut flat across the sleeve. */
export function notchAt19(nineteen: Point): Point {
  return { x: nineteen.x, y: nineteen.y + NOTCH };
}

/**
 * The under-half's head, S16 → 21 → 20 → S19 — **three clothoid spans, faired into each
 * other**.
 *
 * The book gives four points and no direction at all, which is the case `plateTrace.ts`'s header
 * calls a run with nothing to argue from. Two things are argued from anyway:
 *
 *  - **the ends**, carried across their seams from the top-half's head, because the armhole is
 *    one curve once the sleeve is sewn up and this run is the half of it the drawing does not
 *    supply;
 *  - **the middle**, by asking for the curve that has no curvature step at 21 or at 20. The
 *    directions there are solved for rather than guessed: two unknowns, two junctions, and a
 *    couple of Newton steps. A Catmull-Rom through the same four points takes whatever
 *    curvature the neighbouring knots imply, and steps by 0.09/in at 21 for no reason a tailor
 *    would recognise.
 *
 * So the run is G2 — the comb crosses 21 and 20 without a jump — and it still lands on the
 * book's four points exactly, because the spans only govern what happens between them. It
 * measures 7.607in against the Catmull-Rom's 7.611in, so nothing about the fullness moves.
 */
export function underHead(at: At, nineteen: Point): Path {
  const top = topHead(at);
  const knots = [notchAt16(at), { ...at('21') }, { ...at('20') }, notchAt19(nineteen)];
  // The head's own tangents at 2 and at 7, taken from the curve rather than from a chord across
  // its first samples — a chord over a fifth of an inch of a 1.2in radius is half a degree out,
  // and half a degree is what the join then shows.
  const into = startTangent(top.start, top.segments);
  const outOf = endTangent(top.start, top.segments);
  const ends = {
    // Travelling round the armhole toward 2 and on across the forearm seam.
    start: carriedAcross(
      { x: -into.x, y: -into.y },
      leavesAlong(topForearm(at), 'end'),
      leavesAlong(underForearm(at), 'end'),
    ),
    // ...and arriving at S19 from the other side, which is 7 travelled backwards.
    end: carriedAcross(
      { x: -outOf.x, y: -outOf.y },
      leavesAlong(topHindarm(at), 'start'),
      leavesAlong(underHindarm(at, nineteen), 'start'),
    ),
  };
  return { start: knots[0]!, segments: fairThrough(knots, ends) };
}




/** A run through the named points, in the order the book names them. */
function through(at: At, ids: readonly SleevePointId[]): Path {
  const knots = ids.map((id) => ({ ...at(id) }));
  return { start: knots[0]!, segments: spline(knots) };
}

/**
 * The **forearm** seams, top-half and under-half — 10 → 14 → 2 and 18 → 17 → 16.
 *
 * Here rather than in `sleevePieces.ts` with the rest of the outline because the under-half's
 * head is turned onto them: its ends are carried across the two seams, so the seams have to be
 * buildable while the head is (`leavesAlong`).
 */
export function topForearm(at: At): Path {
  return through(at, ['10', '14', '2']);
}

export function underForearm(at: At): Path {
  return through(at, ['18', '17', '16']);
}

/**
 * The top-half's hindarm, 7 → 15 → 12. The under-half's is drawn from it, so it is here with
 * 19 rather than in `sleevePieces.ts` with the rest of the outline.
 */
export function topHindarm(at: At): Path {
  return through(at, ['7', '15', '12']);
}

/**
 * The under-half's hindarm: 19 → 15 → 12, with **15 → 12 the top-half's own segment**, copied
 * rather than re-splined.
 *
 * The tailor: *"also make 15–12 the same shape for both undersleeve and topsleeve."* Below the
 * elbow the two halves are one line and there is nothing for a second spline to decide; drawn
 * as its own run through 19, 15 and 12 it wandered up to 0.17in off the top-half's and came out
 * 0.034in longer. Above the elbow they are not the same line — 19 is not 7 — so that stretch is
 * drawn here, and it is given the shared stretch's own direction at 15 so the under-half's seam
 * is fair through the elbow rather than kinked at it.
 *
 * Which is the book's own instruction for this edge, and the only one it gives: *"connect 19
 * and 15 with a line of similar contour to that 7–15."* Similar contour, not the same line —
 * and *"avoiding too much curve between 7 and 15"* on the top-half's, which is why both are
 * near enough straight.
 */
export function underHindarm(at: At, nineteen: Point): Path {
  const below = topHindarm(at).segments[1]!;
  const fifteen = at('15');
  const onward =
    below.kind === 'cubic'
      ? { x: below.c1.x - fifteen.x, y: below.c1.y - fifteen.y }
      : { x: below.to.x - fifteen.x, y: below.to.y - fifteen.y };
  return {
    start: { ...nineteen },
    segments: [...spline([{ ...nineteen }, { ...fifteen }], { end: onward }), below],
  };
}

/**
 * **19**: on the line 3–2, at the coat's under scye run **applied straight** from 16.
 *
 * ---------------------------------------------------------------------------
 * THIS IS THE BOOK'S OWN CONSTRUCTION, AND THREE THINGS AGREE ON IT
 * ---------------------------------------------------------------------------
 * *"Measure round the under part of the scye from E to A … and apply this amount direct from 16
 * to 19, locating the last point on the line 3–2, on the level of 7."* Three separate clauses,
 * and they are only three ways of saying the same thing if *"direct"* means **in a straight
 * line**:
 *
 *  - **on the line 3–2** — Diagram 24's own 19 sits 0.084in off that line, which is the plate
 *    saying yes;
 *  - **on the level of 7** — *level* is across the sleeve, since the draft lies down, so it
 *    means the same station along the sleeve's length. The plate's 19 and 7 are 0.052in apart
 *    that way, and 1.16in apart altogether. Here the two come to **0.07in**;
 *  - **the run applied straight from 16**, which is where 19 is actually put.
 *
 * Any two of the three would fix the point. That all three land within a sixteenth of an inch
 * of each other is the evidence that the reading is right. Reading *"direct"* as *without the
 * ¾in the other runs are given* — 19 solved so the under-half's head **measures** E to A along
 * the curve — produces none of it: 19 lands 2.7in from 7 and 0.29in off the line 3–2.
 *
 * ---------------------------------------------------------------------------
 * WHAT IT COSTS, WHICH IS FOR THE TAILOR
 * ---------------------------------------------------------------------------
 * A chord is shorter than the curve drawn over it, so the under-half's head comes out **0.64in
 * longer** than the E-to-A run it was set from — fullness under the arm, where the tailor's
 * ruling puts none (*"the ease in the topsleeve will be put in between roughly evenly from P to
 * B"*).
 *
 * **The book does the same thing.** Splined through Diagram 24's own 16, 21, 20 and 19, its
 * under-half head is **9.6% longer** than its own 16–19 chord, against 9.2% here. So the excess
 * is the engraving's too, not this draft's spline being too round.
 *
 * The amount is fine by the trade — *"normally i'd say half an inch ease is fine for underarm
 * ease"* — and `scripts/sleeve-underarm.ts` is what it would take to lose it anyway: not one of
 * the book's two shaping figures but both, with the scye half an inch shallower.
 *
 * **What is still open is which two points the run is applied between**, and whether the tape
 * reads the coat's cut edge or its sewn one. Applied 16→19 as cut, as here, 19 lands 1.71in from
 * 7; applied between the notches it lands 1.25in from 7 and reads the *"level of 7"* clause
 * better; applied a seam in it lands 1.13in, which is where Diagram 24 draws its own — and
 * leaves an inch of fullness under the arm. `docs/reading-tailoring-drafts.md` §8 has the table
 * and the tailor has the question.
 */
export function hindarmEnd(at: At, underScye: number): Point {
  const a = at('3');
  const b = at('2');
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  // Where the line 3–2 first stands `underScye` from 16: the near root, walking from 3.
  const f = { x: a.x - at('16').x, y: a.y - at('16').y };
  const p = f.x * u.x + f.y * u.y;
  const q = f.x * f.x + f.y * f.y - underScye * underScye;
  const disc = p * p - q;
  if (disc < 0) throw new Error('hindarmEnd: the under scye run never reaches the line 3–2');
  const t = -p - Math.sqrt(disc);
  return { x: a.x + u.x * t, y: a.y + u.y * t };
}
