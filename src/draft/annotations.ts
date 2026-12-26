/**
 * The generic engine for turning a draft's points into scene annotations:
 * construction lines and numbered marks.
 *
 * This is the debugging view of a draft: every point the book names, and the
 * horizontals and verticals they were squared off. Comparing this against a
 * diagram is how a misread instruction gets caught — a wrong reading puts a
 * numbered dot somewhere the diagram plainly does not.
 *
 * Generic over the point-id type `Id`; a draft supplies its own labelled-point
 * list and guide pairs (see `normalTrouserAnnotations.ts`).
 *
 * Drafting space is y-up; the editor is y-down. `toWorld` flips once, here, so
 * nothing downstream has to think about it.
 */

import type { Annotation } from '../model/types';
import type { Point } from '../geom/types';
import type { DraftPoints } from './engine';
import { flipPoint } from './pieces';

/**
 * Drafting space (y up) -> editor world space (y down), for the marks.
 *
 * The same `FLIP` the pieces go through (`pieces.ts`), applied at this boundary
 * rather than inside the draft rules, so those rules read exactly like the book:
 * "up" is up. One transform, two doorways: a second `{x, -y}` stated
 * independently here would be one refactor away from the two disagreeing.
 */
export const toWorld: (p: Point) => Point = flipPoint;

/**
 * A draft's grainlines, drafting space to world — what `DraftModule.grainlines`
 * answers with. Through the same `toWorld`, for the same reason.
 */
export function grainlinesToWorld(
  lines: Readonly<Record<string, readonly [Point, Point]>>,
): Readonly<Record<string, readonly [Point, Point]>> {
  return Object.fromEntries(
    Object.entries(lines).map(([label, [foot, head]]) => [label, [toWorld(foot), toWorld(head)] as const]),
  );
}

interface AnnotationSpec<Id extends string> {
  /** Which points get a labelled dot. Usually every one the book names. */
  readonly labelled: readonly Id[];
  /** Construction lines, given as pairs of points to run between. */
  readonly guides: readonly (readonly [Id, Id])[];
  /** Guide pairs drawn with role 'sweep' instead of 'construction' — an arc
   *  construction, a tape-measure line, or similar working line. */
  readonly sweeps?: readonly (readonly [Id, Id])[];
  /** Fold lines marked on the finished piece: a pleat's creases, a turn-up's. */
  readonly folds?: readonly FoldSpec<Id>[];
  /**
   * The markings the finished piece carries that are not folded along and are not
   * cut out of it either: a pocket mouth, a welt, a sleeve vent. Pairs, like the
   * guides — a welt is its four sides.
   *
   * A pocket whose mouth is *cut open* is not one of these: it is an edge, and it
   * belongs in the piece's own outline (Müller's jacket pocket, and the argument
   * in `muller/jacketPieces.ts#pocketAndDart`).
   *
   * Either end may be a computed `Point` rather than a drafted id, as a notch's
   * second end may: a grainline runs between two places on the piece that no
   * instruction names — the middle of a hem, the waistline it stops on.
   */
  readonly markings?: readonly (readonly [Id | Point, Id | Point])[];
  /** Darts marked and left unsewn, each from its mouth to its point. */
  readonly optionals?: readonly (readonly [Id | Point, Id | Point])[];
  /**
   * Matching notches — a pitch mark. `[at, toward]`: a tick `notchLength` long
   * from the point *into* the piece, in the direction of the second point, which
   * is how a cutter snips one. The second may be a computed `Point` where no
   * drafted point lies the right way.
   */
  readonly notches?: readonly (readonly [Id, Id | Point])[];
  /**
   * Buttons, at button size. A `Point` rather than an id where the button is one
   * of a stepped row the draft names only the ends of — the waistcoat's six.
   */
  readonly buttons?: readonly (Id | Point)[];
  /** Overrides for the two drawing conventions below, for a draft not in centimetres. */
  readonly notchLength?: number;
  readonly buttonDiameter?: number;
}

/**
 * How long a notch tick is drawn, in **centimetres**, and how wide a button is.
 *
 * Neither is a fitting figure and neither is stated as an instruction. The tick
 * length is this repo's, picked to read at the scale a piece is drawn at. The
 * button size is Müller's own: the three vent buttons p. 95 draws are circles
 * 1.30 cm across in that page's vector, at its dead-true 1:6 (`scripts/muller-vector.py`).
 *
 * An inch draft passes its own through the spec rather than inheriting these.
 */
const NOTCH_LENGTH = 0.5;
const BUTTON_DIAMETER = 1.3;

/**
 * One fold line marked on the finished piece.
 *
 * Three kinds, because drafts name a crease in three different ways:
 *
 *  - **`squared`** — straight down from a named point, `depth` long. A single
 *    crease the book gives one point for.
 *  - **`between`** — from one computed point to another. A turn-up's creases run
 *    across the piece between two drafted *edges*, so no rule names either end;
 *    they fall out of the outline (`foldBack.ts`) and arrive already placed.
 *  - **`pleat`** — the project's pleat notation, per the tailor: three lines
 *    straight down from the mouth — the beginning, the end, and the halfway
 *    **fold line** — connected by two down-pointing chevrons. It is Müller's
 *    drawn convention (the adaptation chapter's vector figure has it exactly),
 *    adopted for every draft's pleats.
 *
 * A union rather than a second optional field so that adding a fourth kind is a
 * compile error at every place that reads one, which is the property `buildRun`
 * gets from the same shape.
 */
export type FoldSpec<Id extends string> =
  | { readonly kind: 'squared'; readonly from: Id; readonly depth: number }
  | { readonly kind: 'between'; readonly from: Point; readonly to: Point }
  | { readonly kind: 'pleat'; readonly from: Id; readonly to: Id; readonly depth: number };

/**
 * The chevron's proportions, read off the one exactly-drawn pleat in the
 * sources (Müller's vector front figure, book p. 21): arms reach 0.9 of the
 * pleat's half-width each side and rise 0.6 per 1 across; the lower chevron's
 * point sits ~0.65 of the way down the fold line and the upper one stacks
 * directly on top of it. Everything scales with the pleat, so a 1in CPG pleat
 * and a 4cm Müller one both read as themselves.
 */
const CHEVRON_REACH = 0.9;
const CHEVRON_SLOPE = 0.6;
const CHEVRON_APEX = 0.65;

/** The segments one fold marking draws, in draft space (y-up). */
function foldSegments<Id extends string>(points: DraftPoints<Id>, fold: FoldSpec<Id>): (readonly [Point, Point])[] {
  switch (fold.kind) {
    case 'between':
      return [[fold.from, fold.to]];
    case 'squared': {
      const p = points[fold.from];
      return [[p, { x: p.x, y: p.y - fold.depth }]];
    }
    case 'pleat': {
      const a = points[fold.from];
      const b = points[fold.to];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const halfWidth = Math.abs(b.x - a.x) / 2;
      const reach = CHEVRON_REACH * halfWidth;
      const rise = CHEVRON_SLOPE * reach;
      const chevron = (apexY: number): (readonly [Point, Point])[] => [
        [{ x: mid.x, y: apexY }, { x: mid.x - reach, y: apexY + rise }],
        [{ x: mid.x, y: apexY }, { x: mid.x + reach, y: apexY + rise }],
      ];
      const lowerApexY = mid.y - CHEVRON_APEX * fold.depth;
      return [
        [a, { x: a.x, y: a.y - fold.depth }],
        [b, { x: b.x, y: b.y - fold.depth }],
        [mid, { x: mid.x, y: mid.y - fold.depth }],
        ...chevron(lowerApexY),
        ...chevron(lowerApexY + rise),
      ];
    }
  }
}

/**
 * The head a grainline is drawn with: an open triangle pointing along the line,
 * **1.2 across and 1.55 long**, in the draft's own units.
 *
 * Both figures are Müller fig. 12's own two heads, measured in that plate's committed
 * frame — the back's spans 1.21 by 1.6 and the side panel's 1.21 by 1.5 — and neither
 * is a fitting figure. An inch draft that marks a grain will want its own.
 */
const ARROW_WIDTH = 1.2;
const ARROW_LENGTH = 1.55;

/**
 * One grainline as it is drawn: the line `foot` → `head`, and the arrowhead pointing
 * back down it toward `foot`. Segments, in the space its two points are given in, for
 * a `markings` list.
 *
 * The head's apex sits at the **middle** of the run, which is where Müller fig. 12
 * draws the back's — 16.3 cm up a 32.75 cm line. The position of a head is not
 * information; one rule for all of them keeps a head clear of the corner a line ends
 * on. A head at all, on the other hand, is not decoration: a grainline that runs along
 * a seam — the Müller jacket back's does — is otherwise drawn under the cut edge and
 * the piece carries no mark at all.
 */
export function grainlineRun(foot: Point, head: Point): readonly (readonly [Point, Point])[] {
  const len = Math.hypot(head.x - foot.x, head.y - foot.y);
  const apex = { x: (foot.x + head.x) / 2, y: (foot.y + head.y) / 2 };
  const ux = (head.x - foot.x) / len;
  const uy = (head.y - foot.y) / len;
  const base = { x: apex.x + ux * ARROW_LENGTH, y: apex.y + uy * ARROW_LENGTH };
  const corner = (sign: 1 | -1): Point => ({
    x: base.x - uy * ((sign * ARROW_WIDTH) / 2),
    y: base.y + ux * ((sign * ARROW_WIDTH) / 2),
  });
  return [
    [foot, head],
    [apex, corner(1)],
    [apex, corner(-1)],
    [corner(1), corner(-1)],
  ];
}

/** A whole by-piece record of grainlines, drawn — each line with its head, for a `markings` list. */
export function grainlineRuns(
  lines: Readonly<Record<string, readonly [Point, Point]>>,
): readonly (readonly [Point, Point])[] {
  return Object.values(lines).flatMap(([foot, head]) => grainlineRun(foot, head));
}

export function buildAnnotations<Id extends string>(points: DraftPoints<Id>, spec: AnnotationSpec<Id>): Annotation[] {
  const out: Annotation[] = [];

  for (const [from, to] of spec.guides) {
    out.push({
      kind: 'guide',
      a: toWorld(points[from]),
      b: toWorld(points[to]),
      role: 'construction',
    });
  }

  for (const [from, to] of spec.sweeps ?? []) {
    out.push({ kind: 'guide', a: toWorld(points[from]), b: toWorld(points[to]), role: 'sweep' });
  }

  // Drafting space is y-up, so "down by depth" is a subtraction in
  // `foldSegments`; `toWorld` then flips it, as it does for everything else.
  for (const fold of spec.folds ?? []) {
    for (const [a, b] of foldSegments(points, fold)) {
      out.push({ kind: 'guide', a: toWorld(a), b: toWorld(b), role: 'fold' });
    }
  }

  const place = (v: Id | Point): Point => (typeof v === 'string' ? points[v] : v);
  for (const [from, to] of spec.markings ?? []) {
    out.push({ kind: 'guide', a: toWorld(place(from)), b: toWorld(place(to)), role: 'marking' });
  }
  for (const [from, to] of spec.optionals ?? []) {
    out.push({ kind: 'guide', a: toWorld(place(from)), b: toWorld(place(to)), role: 'optional' });
  }

  const notchLength = spec.notchLength ?? NOTCH_LENGTH;
  for (const [id, toward] of spec.notches ?? []) {
    const at = points[id];
    const target = typeof toward === 'string' ? points[toward] : toward;
    const dx = target.x - at.x;
    const dy = target.y - at.y;
    const len = Math.hypot(dx, dy);
    // A notch with nowhere to point is a bug in the spec, not something to draw
    // in an arbitrary direction.
    if (len === 0) continue;
    const tip = { x: at.x + (dx / len) * notchLength, y: at.y + (dy / len) * notchLength };
    out.push({ kind: 'guide', a: toWorld(at), b: toWorld(tip), role: 'marking' });
  }

  const diameter = spec.buttonDiameter ?? BUTTON_DIAMETER;
  for (const button of spec.buttons ?? []) {
    const at = typeof button === 'string' ? points[button] : button;
    out.push({ kind: 'button', at: toWorld(at), diameter });
  }

  for (const id of spec.labelled) {
    out.push({ kind: 'mark', at: toWorld(points[id]), label: id });
  }

  return out;
}
