/**
 * What a draft exposes so that a one-off can be built over it — the same ingredients
 * every `*Pieces.ts` mixes in one function, handed over separately.
 *
 * The edges are THUNKS on purpose. A document that drops a point breaks every base edge
 * drawn through it, and the honest failure is the edge a walk actually asks for, named —
 * not the whole base refusing to draw because an edge nobody uses any more reached for a
 * point that is gone. `assemble.ts` evaluates an edge the first time a walk, a join or the
 * lapel wants it, and reports the ones that could not be drawn and were not wanted.
 */

import type { Path, Point } from '../../geom/types';
import type { Annotation } from '../../model/types';
import type { DraftPoints, PointDef } from '../engine';
import type { SeamFigure, SeamTuning } from '../figures';
import type { Joins } from '../joins';
import type { OneOffLapel, OneOffWalk } from './variation';

/** Marks the document may override — button positions and the height of the front dart. */
export interface Marks {
  readonly buttons?: readonly Point[];
  readonly frontDartTopBelowChest?: number;
}

export interface OneOffBase<Id extends string, M, D> {
  /** The registered module's key, which is how a document names its base. */
  readonly key: string;
  /** The family a style fragment declares itself for — the point vocabulary it is written in. */
  readonly family: string;
  /** The seam allowance an edge carries unless a walk says otherwise. */
  readonly allowance: number;
  readonly points: readonly PointDef<Id, M, D>[];
  readonly derive: (m: M) => D;
  readonly figures: readonly SeamFigure[];
  /**
   * An alteration of the resolved block before any edge is drawn: the points moved as on a
   * cut pattern, what was built off them left where it was (`mtoc/figureVariations.ts`).
   */
  readonly alter?: (p: DraftPoints<Id>, m: M, t: SeamTuning | undefined) => DraftPoints<Id>;
  readonly edges: (p: DraftPoints<Id>, t?: SeamTuning) => Readonly<Record<string, () => Path>>;
  readonly walks: Readonly<Record<string, OneOffWalk>>;
  /** The base's own joins over the edges as evaluated. May throw when an edge it wants is gone. */
  readonly joins: (p: DraftPoints<Id>, edges: Readonly<Record<string, Path>>) => Joins;
  readonly lapel?: OneOffLapel;
  /** The base's marks — guides, folds, labelled points — with the document's marks over them. */
  readonly annotations: (p: DraftPoints<Id>, t: SeamTuning | undefined, marks: Marks | undefined, m: M) => Annotation[];
}

/** Any base, for the registry and the assembler's untyped end. */
export type AnyBase = OneOffBase<string, unknown, unknown>;
