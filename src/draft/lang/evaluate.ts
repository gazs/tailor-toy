/**
 * Work out where a construction lands.
 *
 * A bare name is resolved in one order — binding, then measure, then derived quantity,
 * then figure, then point — except in a slot that wants a point, which takes only a point.
 * A draft whose numeric names collide is rejected when its table is built rather than
 * resolved by luck here. See `dataTable.ts`.
 *
 * Arithmetic is performed exactly as written. Nothing is reassociated, folded or
 * simplified: a tidier expression is a different one in floating point.
 */

import type { Expr } from './ast';
import { BOOK_OPS, signOf } from './ops';
import type { Point } from '../../geom/types';

export interface Env {
  /** The points already resolved, by id. */
  readonly point: (id: string) => Point | undefined;
  readonly measure: Readonly<Record<string, number>>;
  readonly derived: Readonly<Record<string, unknown>>;
  readonly figure: Readonly<Record<string, number>>;
}

function lookupPath(root: Readonly<Record<string, unknown>>, path: string): unknown {
  let value: unknown = root;
  for (const part of path.split('.')) {
    if (value === undefined || value === null) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function resolveName(
  name: string,
  env: Env,
  bindings: ReadonlyMap<string, unknown>,
  of: 'point' | undefined,
): unknown {
  if (bindings.has(name)) return bindings.get(name);

  // A slot that wants a point takes the point, and nothing else. That is what lets one
  // word mean two things in one draft — Müller's `hip` is both a point and a measure —
  // without either reading having to be renamed.
  if (of === 'point') {
    const p = env.point(name);
    if (p !== undefined) return p;
    throw new Error(`"${name}" is not a point of this draft, or is not resolved yet`);
  }

  const m = env.measure[name];
  if (m !== undefined) return m;

  const d = lookupPath(env.derived, name);
  if (d !== undefined) return d;

  const f = env.figure[name];
  if (f !== undefined) return f;

  const p = env.point(name);
  if (p !== undefined) return p;

  throw new Error(
    `"${name}" is not a measure, a derived quantity, a figure, a point, or a binding in scope`,
  );
}

function asNumber(v: unknown, what: string): number {
  if (typeof v !== 'number') throw new Error(`${what}: expected a length, got ${typeof v}`);
  return v;
}

function asPoint(v: unknown, what: string): Point {
  if (typeof v !== 'object' || v === null || typeof (v as Point).x !== 'number') {
    throw new Error(`${what}: expected a point`);
  }
  return v as Point;
}

export function evaluate(e: Expr, env: Env, bindings: ReadonlyMap<string, unknown> = new Map()): unknown {
  switch (e.kind) {
    case 'num':
      return e.value;

    case 'name':
      return resolveName(e.name, env, bindings, e.of);

    case 'word':
      return signOf(e.text);

    case 'coord':
      return asPoint(evaluate(e.of, env, bindings), 'x/y of')[e.axis];

    case 'span': {
      const a = asPoint(evaluate(e.a, env, bindings), 'a line');
      const b = asPoint(evaluate(e.b, env, bindings), 'a line');
      return BOOK_OPS['span']!.fn(...([a, b] as never[]));
    }

    case 'neg':
      return -asNumber(evaluate(e.of, env, bindings), 'negation');

    case 'arith': {
      const l = asNumber(evaluate(e.left, env, bindings), 'arithmetic');
      const r = asNumber(evaluate(e.right, env, bindings), 'arithmetic');
      switch (e.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return l / r;
      }
    }

    case 'call': {
      const def = BOOK_OPS[e.op];
      if (def === undefined) throw new Error(`there is no operation called "${e.op}"`);
      const args = e.args.map((a, i) => {
        // A bare integer in a slot the operation says is a point is a point id. Inside a
        // helper call there is no grammar to say so, so the operation's own declaration
        // does — see `OpDef.argKinds`.
        const node: Expr =
          def.argKinds?.[i] === 'point' && a.kind === 'num'
            ? { kind: 'name', name: String(a.value), of: 'point' }
            : def.argKinds?.[i] === 'point' && a.kind === 'name'
              ? { ...a, of: 'point' }
              : a;
        return evaluate(node, env, bindings);
      });
      if (args.length !== def.arity) {
        throw new Error(`${e.op}: expected ${def.arity} arguments, got ${args.length}`);
      }
      return def.fn(...(args as never[]));
    }

    case 'let': {
      const scope = new Map(bindings);
      for (const b of e.bindings) {
        if (scope.has(b.name)) throw new Error(`"${b.name}" is bound twice in one construction`);
        scope.set(b.name, evaluate(b.value, env, scope));
      }
      return evaluate(e.body, env, scope);
    }
  }
}

/** The same, insisting the construction lands on a point — which every one of them must. */
export function evaluatePoint(e: Expr, env: Env): Point {
  return asPoint(evaluate(e, env), 'this construction');
}
