/**
 * What a point's construction is, once parsed.
 *
 * Nine node kinds, and that is the whole language. It is not a small programming
 * language — it is a calculator with named tools, and it has to stay one. There are no
 * conditionals, no loops, no reassignment and no user-defined functions, because no point
 * construction in the books needs one. Adding a node
 * kind is a deliberate act, not a convenience.
 *
 * The one thing that is not decided here is what a bare name means. A name may be a
 * point id, a measure, a derived quantity, a named figure or a `with` binding, and which
 * it is depends on the slot it appears in — see `evaluate.ts`. Keeping that out of the tree
 * is what lets the same word be a point in one draft and a measure in another without
 * the parser having to know every draft.
 */

export type Axis = 'x' | 'y';

export interface Binding {
  readonly name: string;
  readonly value: Expr;
}

export type Expr =
  /** A literal length: `2½`, `4 1/2`, `0.375`, `⅜`. Unitless, like the geometry. */
  | { readonly kind: 'num'; readonly value: number }
  /**
   * A point id, measure, derived path, figure, or `with` binding.
   *
   * `of: 'point'` is set by the parser wherever the grammar wants a point, and it is
   * what lets one word mean two things in one draft: Müller has a point called `hip` and
   * a measure called `hip`, and `hip up from cfWaist` means the measure while
   * `halfway hip to fork` means the point. Without the slot there is no way to tell, and
   * guessing would put a point somewhere plausible and wrong.
   */
  | { readonly kind: 'name'; readonly name: string; readonly of?: 'point' }
  /** `x of 9` / `y of 7`. */
  | { readonly kind: 'coord'; readonly of: Expr; readonly axis: Axis }
  /** `22-25` — the length of the line between two points. Numeric. */
  | { readonly kind: 'span'; readonly a: Expr; readonly b: Expr }
  | { readonly kind: 'arith'; readonly op: '+' | '-' | '*' | '/'; readonly left: Expr; readonly right: Expr }
  | { readonly kind: 'neg'; readonly of: Expr }
  /**
   * A word the grammar treats as itself rather than as a reference: `clockwise` or
   * `anticlockwise`. Spelled out rather than passed as `1` / `-1` because a sign is
   * the thing the books never say and this repo keeps having to recover.
   */
  | { readonly kind: 'word'; readonly text: string }
  /** A registered operation. Every verb in the language parses to one of these. */
  | { readonly kind: 'call'; readonly op: string; readonly args: readonly Expr[] }
  /** `with n = …` lines, then the expression they serve. Single-assignment, no shadowing. */
  | { readonly kind: 'let'; readonly bindings: readonly Binding[]; readonly body: Expr };
