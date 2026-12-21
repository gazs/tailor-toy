/**
 * The interface a draft plugs into the app shell through.
 *
 * Small and honest on purpose: it exposes exactly what `ui/app.ts`,
 * the viewer and the measurements panel need — the measures panel's
 * fields, an example set of measures, validation, the finished pieces, and a
 * skeleton (points and guides, no outlines) for checking against the book
 * diagram. It does not try to
 * generalize `DraftedPieces`'s richer shape (which also carries the resolved
 * `points` and named `seams`, used by `draft:table` and the tests) — those
 * keep importing a draft's own assembly module directly.
 */

import type { Path, Point } from '../geom/types';
import type { Annotation, Piece } from '../model/types';
import type { SeamFigure, SeamTuning } from './figures';
import type { Joins } from './joins';
import type { Lapel } from './lapel';

export interface DraftField<M> {
  readonly key: keyof M & string;
  readonly label: string;
  readonly hint: string;
  /** An alteration for the figure, either sign, nought for the proportionate figure; not a girth or a length. */
  readonly signed?: boolean;
}

export interface DraftOutput {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  /**
   * Each piece's **sewing line**, by piece label, in that piece's own local
   * space — so it rides through the piece's transform exactly as the outline
   * does, and follows it when moved, turned or mirrored.
   *
   * By label rather than by id because ids are minted per draft and a redraft
   * would strand them, and because a piece that is cut in two is renamed — so a
   * half stops matching, which is right: nothing knows what the cut edge carries.
   *
   * A piece may be absent. That means the draft does not know what its edges
   * carry, which is a different and more honest state than a line at zero.
   */
  readonly sewingLines?: Readonly<Record<string, Path>>;
}

/**
 * Where a draft comes from — the book, and its place in it.
 *
 * The sources play different roles (see each `docs/sources/<book>/README.md`), so a
 * draft has to say which one it is a reading of. When two books disagree, knowing
 * whose draft this is decides which figure wins, and "Normal Trousers" is a name two
 * books use for different constructions.
 */
interface DraftSource {
  /** Short key for grouping and for filenames: 'cpg', 'mtoc'. */
  readonly book: string;
  /**
   * Repo-relative path of the plate image — the book's own engraving or figure
   * page, committed under `docs/sources/`. The viewer's plate panel shows it at
   * a dev-server URL (`vite build` does not carry `docs/`; the viewer is a
   * checking instrument). Absent when no plate is on file.
   */
  readonly plate?: string;
  /**
   * Why this plate carries **no `<image>-frame.json`**, in one sentence — set only where
   * a frame cannot honestly be written (a photograph taken at an angle distorts by more
   * than a scale and an offset), never to defer writing one. A frame fitted to the drafted
   * points would make the overlay a mirror.
   *
   * The image is still shown *beside* the draft; the viewer shows the Overlay box
   * disabled with this sentence on it, and the shaper page lists the draft marked "— no
   * plate". `test/plate/overlayReady.test.ts` requires that no frame file exist beside a
   * plate declared this way.
   */
  readonly plateUnframed?: string;
  /** How the book is cited: "Cutter's Practical Guide, Pocket Ed., 17th". */
  readonly bookTitle: string;
  /** Where in it: 'Diagram 1', 'pp. 50–52'. */
  readonly at: string;
}

/**
 * One drafted point, as something outside the draft layer can read it.
 *
 * A **non-generic view of `PointDef`** (`engine.ts`) with the coordinate it resolved to.
 * The point table itself is generic over the draft's own `Id`, `Measures` and `Derived`,
 * and carries a `resolve` closure that only the engine may call; none of that belongs in
 * the UI, and widening the UI to accept it would drag three type parameters through the
 * app shell for nothing.
 *
 * What it exists for: the Inspect tool, where a tailor clicks a point on screen and reads
 * the instruction that placed it. That is the whole reason this repo has a viewer: for the
 * tailor to verify the work.
 */
export interface DraftedPoint {
  readonly id: string;
  /** The book's instruction, verbatim. Never edited, and never reformatted for display. */
  readonly book: string;
  /** How that instruction was read, in plain English. */
  readonly reading: string;
  /** The draft's own grouping: 'back' / 'forepart', 'topside' / 'underside'. */
  readonly part: string;
  /** Where it resolved, in **drafting space** — y-up, as the point table computes it. */
  readonly at: Point;
}

/** One span the plate draws, and what the draft makes of it. */
export interface DrawnSpan<M> {
  /** '21 -> 22 (the frame itself)' — what is being measured, and the book's figure for it. */
  readonly label: string;
  /** What the draft resolves it to, for the measures in hand. */
  drafted(m: M): number;
  /**
   * What the engraving draws, through that plate's frame — or a thunk for it, where the
   * figure is itself a draft (a seam's partner at the example measures). A thunk keeps
   * that draft off the import path: read through `spanPlate`, which runs it once.
   */
  readonly plate: number | (() => number);
}

const PLATE_ONCE = new WeakMap<() => number, number>();

/** A span's drawn figure, running and remembering a thunk the first time it is asked for. */
export function spanPlate(s: DrawnSpan<never>): number {
  if (typeof s.plate === 'number') return s.plate;
  let v = PLATE_ONCE.get(s.plate);
  if (v === undefined) {
    v = s.plate();
    PLATE_ONCE.set(s.plate, v);
  }
  return v;
}

export interface DraftModule<M> {
  readonly key: string;
  readonly name: string;
  readonly source: DraftSource;
  readonly note: string;
  /** A measured construction with outstanding shaping or seam checks. */
  readonly workingDraft?: boolean;
  /**
   * The unit this draft's world coordinates and measures are in. The geometry
   * is unitless; this is for whatever prints a length to a human — the measures
   * panel, the inspector, the measure tool. Absent means inches.
   */
  readonly units?: 'cm' | 'in';
  readonly fields: readonly DraftField<M>[];
  readonly exampleMeasures: M;
  validate(m: M): string[];
  /**
   * `false` for the one draft the size-chart suggestions (`sizeCharts.ts`)
   * must not be offered on: the corpulent draft, whose customers are exactly
   * the figures a proportionate table has nothing to say about. Absent means
   * suggestions apply.
   */
  readonly chartSuggestions?: false;
  /**
   * Every shape figure this draft **decided** — see `figures.ts`. The viewer builds a
   * slider from each and `draft:table` prints them with their `basis`, so a constant the
   * book does not settle is moved in front of the drawing rather than argued about in a
   * commit.
   *
   * Absent means the draft's shape is entirely its point table's, which is a real state
   * and a good one. It does not mean nobody has got round to declaring them: a bare
   * literal inside a seam recipe that the book does not print is a figure hiding.
   */
  readonly figures?: readonly SeamFigure[];
  /**
   * Spans the plate DRAWS, against what this draft resolves — the "against the engraving"
   * check, declared here rather than written out again in a script.
   *
   * `plate` is what the engraving measures in the draft's own units, through that plate's
   * committed frame. Only worth stating for a plate whose frame is proved: CLAUDE.md's
   * rule is that English engravings are not evidence for absolute distances, so a delta
   * here is a question and not a failure — which is why nothing asserts on it.
   */
  readonly drawn?: readonly DrawnSpan<M>[];
  /**
   * What is still a guess, in the tailor's own terms, one line each.
   *
   * The list `draft:table` prints last and the viewer shows beside the sliders. Every
   * `basis: 'guessed'` figure should have a line here; so should a reading that resolved
   * without the book settling it, which has no figure to hang off.
   */
  readonly open?: readonly string[];
  /**
   * The pieces. `tuning` overrides declared `figures` by key — the viewer's sliders pass
   * it, and absent keys keep their committed value, so a draft that ignores the argument
   * is a draft with no figures to move.
   */
  draft(m: M, tuning?: SeamTuning): DraftOutput;
  /** Points-and-guides-only render, for checking against the book diagram. */
  skeleton(m: M): Annotation[];
  /**
   * Every point the draft resolves, in book order, each with the instruction that
   * placed it.
   *
   * **Required, not optional**, though the four members above it that a draft could
   * plausibly lack are optional. Every draft has a point table — that is what a draft
   * *is* here — so a missing implementation is a wiring mistake rather than a legitimate
   * state, and required makes it a compile error instead of something a test has to
   * catch. `describePoints` in `engine.ts` turns a table plus its resolved points into
   * this in one line.
   */
  points(m: M): readonly DraftedPoint[];
  /**
   * Where this draft's pieces are sewn to each other, in the same local
   * coordinate space as the `Piece`s `draft()` returns (i.e. after this
   * draft's own drafting-space-to-world flip, before any `Piece.transform`).
   * Absent for drafts with no piece-to-piece joins to show.
   *
   * That includes each join's lap — how far the pieces slide together for their
   * sewing lines to coincide — because how much allowance an edge carries is
   * the draft's own knowledge, not the editor's. See `allowances.ts`.
   */
  joins?(m: M): Joins;
  /**
   * Each piece's grainline, by piece label, in the same world space the pieces come
   * out of `draft()` in — the line the book marks the straight of grain along.
   *
   * What the viewer's Grain layout turns each piece about (`model/scene.ts#alignToGrain`).
   * Absent means the draft's book marks no grain, which is most of them: only Müller's
   * jacket chapter states one, and it is a fact about the piece rather than about the
   * layout, which is why it is answered here and not by the annotations.
   */
  grainlines?(m: M): Readonly<Record<string, readonly [Point, Point]>>;
  /**
   * What this draft's lapel is, in the terms every draft with one answers in — its crease,
   * its point, its notch, and the edges it is drawn on. `lapel.ts` states the rule and
   * `lapelMeasures` reads six numbers off it, which is how lapels drafted by different
   * systems get compared on one table.
   *
   * Absent means the draft has no lapel — every trouser, waistcoat and sleeve. It is a fact
   * about the garment, not about how far the drafting has got.
   */
  lapel?(m: M): Lapel;
}
