/**
 * What a lapel IS, generically — the description every draft that has one answers with.
 *
 * ---------------------------------------------------------------------------
 * THE RULE, AND WHOSE IT IS
 * ---------------------------------------------------------------------------
 * A lapel is the front edge **folded back on the crease line**. Everything else follows
 * from that one sentence: the lapel's outer edge is the front edge above the break, the
 * lapel's width is how far that edge stands off the crease, and the finished lapel lies
 * where `lapelFoldedOver` draws it.
 *
 * So a draft does not describe a lapel by listing its edges. It answers with four things
 * in the crease's own frame:
 *
 *  - the **crease**, foot first — where the front edge leaves it and where it dies at the
 *    neck. **Each book's own rule**, and they differ: MTOC runs it from the closing button
 *    to one collar-stand in front of 24 (41→N, and on the double-breasted reefer N→RF),
 *    Müller stands its break 1 cm above the top button and takes its head 2 cm past the
 *    neck point along the shoulder produced. Nothing here tries to reconcile them.
 *  - the **point** — where the lapel's top edge meets the front edge. The peak, on a
 *    peaked lapel, which is the same point placed above the notch instead of below it.
 *  - the **notch** — where the gorge stops and the lapel's top edge begins.
 *  - the **edges** the lapel is drawn on, whole, as the draft cut them.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DOES NOT DO
 * ---------------------------------------------------------------------------
 * It does not place a lapel. Where the notch and the point go is style, the books mostly
 * do not say (*"Shape the lapel and front edge, as shown"* is all MTOC gives), and each
 * draft keeps its own run-and-drop constants where a correction to that page's reading
 * belongs. This is the **description**, so that lapels drafted different ways can be read
 * off one table and compared.
 *
 * It does not redefine a width a book states, either. `lapelMeasures` measures square to
 * the crease because that is how a lapel is measured on the cloth; where a book's own
 * sentence means something else — the dinner jacket's *"the width of the former at the
 * position of L"*, which is a tape held level — that reading stays in that draft's file
 * and wins there. CLAUDE.md's precedence rule 1.
 */

import { flatten } from '../geom/path';
import type { ShapeConstraint } from '../geom/shaper';
import { apply, reflectAcross } from '../geom/mat';
import type { Path, Point } from '../geom/types';
import type { Annotation } from '../model/types';
import { toWorld } from './annotations';
import { figureIn, type SeamFigure, type SeamTuning } from './figures';

export interface Lapel {
  /** The crease line, **foot first**: where the front edge leaves it, then its head at the neck. */
  readonly crease: readonly [Point, Point];
  /** The lapel point — where the top edge meets the front edge. The peak, on a peaked lapel. */
  readonly point: Point;
  /** The notch — where the gorge stops and the lapel's top edge begins. */
  readonly notch: Point;
  /** Where the collar's edge ends, for a draft that cuts a collar. Müller's two fronts only. */
  readonly collarTip?: Point;
  /**
   * The front's own edges the lapel is drawn on, whole and in the draft's own space —
   * the front edge from the hem up, the lapel's top edge, the gorge. Whole because
   * `lapelFoldedOver` clips them itself: what is lapel is what lies in front of the
   * crease, and a run that starts at the hem says so by being clipped rather than by
   * being cut up here.
   */
  readonly edges: readonly Path[];
}

/**
 * The lapel in the crease's own frame — the six numbers that let two lapels drafted from
 * different rules be compared.
 *
 * `down` is measured from the crease's **head**, positive toward the foot, because that
 * is the end both systems build from: Müller steps 10 cm down the break to the width and
 * 4.5 back up to the gorge, and MTOC's notch is placed off 24, which is where its crease
 * head sits. `off` is square to the crease, positive on the lapel's side.
 */
export interface LapelMeasures {
  /** The crease, foot to head. */
  readonly breakLength: number;
  /** How far the point stands off the crease, square to it. **The lapel's width.** */
  readonly width: number;
  /** How far down the crease from its head the point sits. */
  readonly pointDown: number;
  /** How far the notch stands off the crease. */
  readonly notchOff: number;
  /** How far down the crease from its head the notch sits. */
  readonly notchDown: number;
  /** The lapel's top edge, notch to point, straight. */
  readonly topEdge: number;
  /**
   * How that edge slopes: its **drop per inch of run**, positive where the point sits
   * lower than the notch.
   *
   * The lounge states its own as exactly this and drafts from it — `lapelTopDrop`, 0.176,
   * a slider. Other drafts place their notch and their point separately off 24, so
   * their slope is a consequence of two figures rather than a figure; it is reported here
   * so all of them can be compared in the one form the book uses.
   */
  readonly topEdgeSlope: number;
}

export function lapelMeasures(l: Lapel): LapelMeasures {
  const [foot, head] = l.crease;
  const breakLength = Math.hypot(head.x - foot.x, head.y - foot.y);
  const u = { x: (foot.x - head.x) / breakLength, y: (foot.y - head.y) / breakLength };
  // Down the crease from the head, and square off it — the second taken as a magnitude,
  // since which side of the crease the lapel is on is the layout's business and not the
  // lapel's (Müller's front is drafted left-handed and mirrored into this space).
  const down = (q: Point): number => u.x * (q.x - head.x) + u.y * (q.y - head.y);
  const off = (q: Point): number => Math.abs(u.x * (q.y - head.y) - u.y * (q.x - head.x));
  return {
    breakLength,
    width: off(l.point),
    pointDown: down(l.point),
    notchOff: off(l.notch),
    notchDown: down(l.notch),
    topEdge: Math.hypot(l.point.x - l.notch.x, l.point.y - l.notch.y),
    // Drop per unit of run, in the draft's own frame: y is up, so a point below the notch
    // is a positive slope. A vertical top edge has none to report.
    topEdgeSlope:
      Math.abs(l.point.x - l.notch.x) < 1e-9
        ? Number.POSITIVE_INFINITY
        : (l.notch.y - l.point.y) / Math.abs(l.point.x - l.notch.x),
  };
}

/**
 * The lapel drawn **folded over onto the front**, which is how a cutter draws one to see
 * its shape: the lapel's own edges reflected in the crease, so the paper shows the lapel
 * lying where the cloth will lie once it is turned back.
 *
 * Müller's pp. 101–103 do it the other way round and print both — the lapel is measured
 * **on** the front (`lapelPoint`, `lapelNotch`, `collarTip`) and then *"mirror the
 * seamlines over the lapel break to the outside"*, where they are cut. The English drafts
 * shape the lapel where it is cut and never draw the other image, so this puts it back.
 *
 * Each edge is **clipped to the lapel's side of the crease** before it is reflected, so a
 * front edge that runs from the hem contributes only the part above the break and starts
 * exactly on the crease. Which side that is comes from the lapel's own point.
 *
 * Drawn as sweeps: a working image of an edge that is already drawn once, not a marking
 * the finished piece carries.
 */
export function lapelFoldedOver(l: Lapel): Annotation[] {
  const [a, b] = l.crease;
  const mirror = reflectAcross(a, b);
  // Positive on the lapel's side of the crease, zero on it, and linear in between — which
  // is what lets the crossing point be found by interpolating the two values.
  const want = Math.sign(sideOf(a, b, l.point));
  const side = (p: Point): number => sideOf(a, b, p) * want;
  const out: Annotation[] = [];
  for (const run of l.edges) {
    const pts = flatten(run);
    for (let i = 1; i < pts.length; i++) {
      const from = pts[i - 1]!;
      const to = pts[i]!;
      const sf = side(from);
      const st = side(to);
      if (sf <= 0 && st <= 0) continue;
      const cross = { x: from.x + ((to.x - from.x) * sf) / (sf - st), y: from.y + ((to.y - from.y) * sf) / (sf - st) };
      out.push({
        kind: 'guide',
        a: toWorld(apply(mirror, sf > 0 ? from : cross)),
        b: toWorld(apply(mirror, st > 0 ? to : cross)),
        role: 'sweep',
      });
    }
  }
  return out;
}

/** Twice the signed area of `a`, `b`, `p` — positive on one side of `a`->`b`, negative on the other. */
function sideOf(a: Point, b: Point, p: Point): number {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

// ---------------------------------------------------------------------------
// HOW A LAPEL'S OUTER EDGE RUNS
// ---------------------------------------------------------------------------

/**
 * **Where the bend goes on a lapel's outer edge**: the curvature runs out at the lapel
 * POINT, so the edge leaves the point straight and carries its round low, into the break.
 * The tailor's rule: *"the top ~1/3 of the shape should be almost straight, most of the
 * curve (the belly) should be concentrated on the lower part."* One constraint — a clothoid
 * flat at the point — shared by every English lapel so they cannot drift apart.
 *
 * **The drawings agree**, measured after the fact. Off each plate at ten heights between
 * point and break (`scripts/plate.py ink … row`, through the committed frame), the drawn
 * edge is within 0.07in of the drafted one on Diagram 19 (hacking), 0.14in on Diagram 15
 * (lounge), 0.42in on Diagram 21 (dinner). Müller's pp. 101–103 are vector at a dead-true
 * 1:6; their front edges, as a percentage of the fullest, 10–90% of the way down:
 *
 * | | fullest, from the point | 10–90% of the way down |
 * | --- | --- | --- |
 * | Müller two-button | 58% | 27 58 78 91 97 **100** 96 77 47 |
 * | Müller three-button | 62% | 29 54 69 85 96 **100** 91 69 41 |
 * | an English lapel, drawn by this rule | 56–60% | 32 47 73 88 97 **100** 94 72 42 |
 *
 * The **amount** of round does not carry across: Müller's is 2.0% and 2.6% of the run
 * (0.73 cm over 36.9, 0.69 over 26.3), the English drafts' 4.9% (lounge) to 7.0% (dinner) —
 * an English **making-up** allowance, p. 98's *"a certain amount is lost during padding and
 * shaping"*. So the round is a figure per draft (`frontEdgeBow` on the lounge,
 * `lapelEdgeRound` elsewhere) and the shape is this constant. "Round" always means the
 * OUTER edge off its own chord, never the gorge's hollow (`gorgeHollow`).
 *
 * It costs a sharper corner where the lapel edge meets the front edge at the break — 9.0°
 * on the lounge, 23.3° on the hacking — and the drawing has that corner too: Diagram 19's
 * line arrives at the button about 17° off plumb where the edge below leaves at 1°.
 */
export const LAPEL_EDGE_CURVATURE: ShapeConstraint = { kind: 'flat', end: 'start' };

/**
 * **Where the round sits along the lapel's edge** — the second half of the rule above,
 * and the tailor's to move.
 *
 * `LAPEL_EDGE_CURVATURE` says the edge leaves the point straight; this says how far down
 * the roll it is fullest. Committed at **0.58 of the way from the lapel point to the
 * break**, which is what the books draw: Diagram 15, 19 and 21 read 56–60% off their
 * own ink and Müller's vector figures 58% and 62%.
 *
 * A fraction of the run rather than a length, because that is the form the evidence took
 * and because it then means the same thing on a 9in lounge roll and an 18in reefer one.
 * **One figure, shared by the English coats**: it is a house rule, not a reading off
 * any one plate, so a correction belongs in one place. The viewer still gives each draft
 * its own slider, since tuning is per draft.
 *
 * The round's own depth is NOT here — that is each draft's own figure (`frontEdgeBow` on
 * the lounge, `lapelEdgeRound` elsewhere) because each was measured, and then
 * set, against its own plate.
 */
export const LAPEL_EDGE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'lapelBellyAt',
    label: 'the lapel edge, fullest at',
    value: 0.58,
    // Outside about 0.35..0.75 the two halves of the edge cannot both hold their tangents
    // at the belly; the run they want is an S rather than a lapel.
    min: 0.35,
    max: 0.75,
    step: 0.01,
    unit: 'x',
    basis: 'read',
    why: 'Read off MTOC and Müller, which agree: 56-60% down the roll on MTOC\'s three plates, 58% and 62% on Müller\'s vector figures. The tailor\'s rule in one number — "most of the curve (the belly) should be concentrated on the lower part"',
  },
];

/**
 * The belly itself, for a draft's point table: `lapelBellyAt` of the way down the chord
 * from the lapel point to the break, standing `round` off it away from `body`.
 *
 * The edge is drawn through it with its tangent along the chord, which is what makes it
 * the fullest point rather than merely a point the curve passes.
 */
export function lapelEdgeBelly(point: Point, breakFoot: Point, body: Point, round: number, t?: SeamTuning): Point {
  const at = figureIn(LAPEL_EDGE_FIGURES, 'lapelBellyAt', t);
  const dx = breakFoot.x - point.x;
  const dy = breakFoot.y - point.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const on = { x: point.x + ux * len * at, y: point.y + uy * len * at };
  // Square off the chord, taken on the side away from the body — the same "name the side
  // by a landmark, never by a sign" rule `depth` follows.
  const nx = -uy;
  const ny = ux;
  const away = nx * (point.x - body.x) + ny * (point.y - body.y) > 0 ? 1 : -1;
  return { x: on.x + nx * away * round, y: on.y + ny * away * round };
}

/** The chord direction from the lapel point to the break — the tangent at the belly. */
export function lapelChordDir(point: Point, breakFoot: Point): Point {
  const dx = breakFoot.x - point.x;
  const dy = breakFoot.y - point.y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

/**
 * **Where the notch sits on a single-breasted lapel**: `NOTCH_FROM_LAPEL_EDGE` back along
 * the gorge from the lapel point.
 *
 * The tailor's rule, and **not** the corner where the gorge meets the lapel's top edge:
 * that corner is where the **chest dart** stands — *"a small dart is taken out, as shown;
 * it is not opened — seamed only"*, which Diagram 15 draws as a single line hanging from
 * it. The notch is a point further out, on the gorge line, and the collar's seam ends
 * there.
 *
 * Müller draws the same construction from the other end: *"Measure 4 cm for the lapel
 * corner"*, stepped back along the gorge seam from the lapel point
 * (`twoButtonJacket.ts#LAPEL_CORNER`). 1⅝in is 4.1 cm, so the two houses are within a
 * millimetre of each other on a figure neither book states as a rule.
 *
 * **Single-breasted only.** The reefer is double-breasted and its notch is the corner the
 * plate draws, bold and far back — the tailor's ruling when this was settled.
 */
export const NOTCH_FROM_LAPEL_EDGE = 1.625;
