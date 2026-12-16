/**
 * Read a point's construction.
 *
 * The one ambiguity worth explaining is that `22` is both a point id and a number, and
 * this language resolves it by **slot**: after `from`, `toward`, `about`, `to` and the
 * rest, a bare integer is a point; in arithmetic position it is a length. That is only
 * decidable because the language has no user-defined functions — every slot's kind is
 * known before anything is read. It is also why adding one would be a much bigger change
 * than it looks.
 *
 * Numerals are the language's own rather than `units.ts`'s. That module formats for a
 * human and switches on the active display unit; the geometry here is unitless, and a
 * literal must mean the same thing in a Müller draft as in a Morris one. Fractions are
 * exact — tailoring works in halves down to sixteenths, all of which are exact in binary,
 * so `⅜` and `0.375` are the same number.
 */

import type { Binding, Expr } from './ast';
import { BOOK_OPS, WORDS } from './ops';

const UNICODE_FRACTIONS: Readonly<Record<string, number>> = {
  '½': 1 / 2,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅕': 1 / 5,
  '⅙': 1 / 6,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
};

/** Words the grammar owns, which therefore cannot be a point, measure or figure name. */
const KEYWORDS = new Set([
  'with', 'origin', 'plumb', 'level', 'from', 'to', 'at', 'x', 'y', 'of', 'on', 'above',
  'apply', 'sweep', 'about', 'by', 'along', 'meeting', 'halfway', 'offset', 'square',
  'off', 'toward', 'away', 'up', 'down', 'left', 'right', 'diagonally', 'up-left',
  'reaching', 'nearer', 'the', 'arc', 'bisect', 'swing', 'as', 'goes',
]);

interface Token {
  readonly text: string;
  /** Set when the token could be read as a number; a bare integer also reads as a name. */
  readonly num?: number;
  readonly at: number;
}

class ParseError extends Error {}

/**
 * The one place the slot rule cannot decide as it reads: a phrase beginning with a bare
 * integer is a length in `8 down from 0` and a point in `28 offset by …`, and which it is
 * only becomes clear at the verb. So the head is read as written and re-read as a point
 * once the verb has been seen.
 */
function asPoint(head: Expr): Expr {
  return head.kind === 'num' ? { kind: 'name', name: String(head.value), of: 'point' } : head;
}

function fail(src: string, at: number, want: string): never {
  throw new ParseError(`${want} at character ${at}\n  ${src}\n  ${' '.repeat(at)}^`);
}

// ---------------------------------------------------------------------------
// NUMERALS
// ---------------------------------------------------------------------------

/** `3/8`, `⅜`, `2½`, `2 1/2`, `0.375`, `41`. Null when the text is not a numeral. */
function numeralOf(text: string): number | null {
  const unicode = UNICODE_FRACTIONS[text];
  if (unicode !== undefined) return unicode;

  // A whole number carrying a unicode fraction: `2½`.
  const tail = text.slice(-1);
  const frac = UNICODE_FRACTIONS[tail];
  if (frac !== undefined && /^\d+$/.test(text.slice(0, -1))) {
    return Number(text.slice(0, -1)) + frac;
  }

  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  return null;
}

// ---------------------------------------------------------------------------
// LEXER
// ---------------------------------------------------------------------------

const PUNCT = new Set(['(', ')', ',', '=', '+', '*', '/', '×']);

function lex(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i]!;
    if (ch === ' ' || ch === '\n' || ch === '\t') {
      i++;
      continue;
    }
    if (PUNCT.has(ch)) {
      out.push({ text: ch, at: i });
      i++;
      continue;
    }
    // A spaced hyphen is subtraction; a tight one joins a line's two ends (`22-25`),
    // which is how the books name a line. A hyphen straight after an operator is a
    // negation — `× -HEM_POINT_FROM_31` — and nothing there could be a line.
    const after = out[out.length - 1]?.text;
    const negating = after === undefined || '(,=+*/×-'.includes(after);
    if (ch === '-' && (src[i + 1] === ' ' || negating)) {
      out.push({ text: '-', at: i });
      i++;
      continue;
    }

    const start = i;
    while (i < src.length && !PUNCT.has(src[i]!) && !' \n\t'.includes(src[i]!)) {
      if (src[i] === '-' && src[i + 1] === ' ') break;
      i++;
    }
    const text = src.slice(start, i);
    const num = numeralOf(text);
    out.push(num === null ? { text, at: start } : { text, num, at: start });
  }
  return out;
}

// ---------------------------------------------------------------------------
// PARSER
// ---------------------------------------------------------------------------

class Parser {
  private i = 0;

  constructor(
    private readonly src: string,
    private readonly toks: readonly Token[],
  ) {}

  private peek(): Token | undefined {
    return this.toks[this.i];
  }

  private at(text: string): boolean {
    return this.peek()?.text === text;
  }

  private take(): Token {
    const t = this.toks[this.i];
    if (t === undefined) fail(this.src, this.src.length, 'unexpected end of construction');
    this.i++;
    return t;
  }

  private expect(text: string): Token {
    const t = this.peek();
    if (t === undefined || t.text !== text) {
      fail(this.src, t?.at ?? this.src.length, `expected "${text}"`);
    }
    return this.take();
  }

  private eat(text: string): boolean {
    if (!this.at(text)) return false;
    this.i++;
    return true;
  }

  private done(): boolean {
    return this.i >= this.toks.length;
  }

  // -- names and points ----------------------------------------------------

  /** A slot that wants a point: a bare integer here is an id, never a length. */
  private point(): Expr {
    const t = this.peek();
    if (t === undefined) fail(this.src, this.src.length, 'expected a point');
    if (this.at('(')) return this.parenthesised();
    if (KEYWORDS.has(t.text)) fail(this.src, t.at, `expected a point, found the word "${t.text}"`);
    this.take();
    if (this.at('(')) return this.helperCall(t);
    return { kind: 'name', name: t.text, of: 'point' };
  }

  /** `22-25`, a named line, in either of the slots that want one. */
  private line(): { a: Expr; b: Expr } {
    const t = this.take();
    const parts = t.text.split(/[-–]/);
    if (parts.length !== 2 || parts[0] === '' || parts[1] === '') {
      fail(this.src, t.at, 'expected a line, written as its two ends — `22-25`');
    }
    return {
      a: { kind: 'name', name: parts[0]!, of: 'point' },
      b: { kind: 'name', name: parts[1]!, of: 'point' },
    };
  }

  /** `6-4-5` — an angle, named the way the books name one: arm, vertex, arm. */
  private angle(): { a: Expr; vertex: Expr; b: Expr } {
    const t = this.take();
    const parts = t.text.split(/[-–]/);
    if (parts.length !== 3 || parts.some((p) => p === '')) {
      fail(this.src, t.at, 'expected an angle, written arm-vertex-arm — `6-4-5`');
    }
    return {
      a: { kind: 'name', name: parts[0]!, of: 'point' },
      vertex: { kind: 'name', name: parts[1]!, of: 'point' },
      b: { kind: 'name', name: parts[2]!, of: 'point' },
    };
  }

  private helperCall(name: Token): Expr {
    if (!Object.hasOwn(BOOK_OPS, name.text)) fail(this.src, name.at, `there is no operation called "${name.text}"`);
    this.expect('(');
    const args: Expr[] = [];
    if (!this.at(')')) {
      do args.push(this.expr());
      while (this.eat(','));
    }
    this.expect(')');
    return { kind: 'call', op: name.text, args };
  }

  private parenthesised(): Expr {
    this.expect('(');
    // A whole phrase, not just arithmetic: brackets are how one construction is used
    // inside another — `½ left from (½ up from wb1)` — and a verb has to be reachable
    // there or the nesting cannot be written at all.
    const e = this.phrase();
    this.expect(')');
    return e;
  }

  // -- expression ----------------------------------------------------------

  private primary(): Expr {
    const t = this.peek();
    if (t === undefined) fail(this.src, this.src.length, 'expected a construction');

    if (this.at('(')) return this.parenthesised();
    if (this.eat('-')) return { kind: 'neg', of: this.primary() };

    if (this.eat('origin')) return { kind: 'call', op: 'origin', args: [] };

    if (this.at('x') || this.at('y')) {
      const axis = this.take().text as 'x' | 'y';
      this.expect('of');
      return { kind: 'coord', of: this.point(), axis };
    }

    if (this.eat('plumb')) {
      this.expect('from');
      const a = this.point();
      this.expect(',');
      this.expect('level');
      this.expect('from');
      return { kind: 'call', op: 'plumbLevel', args: [a, this.point()] };
    }

    if (this.eat('at')) {
      this.expect('x');
      this.expect('=');
      const x = this.expr();
      this.expect(',');
      this.expect('y');
      this.expect('=');
      return { kind: 'call', op: 'at', args: [x, this.expr()] };
    }

    if (this.eat('halfway')) {
      const a = this.point();
      this.expect('to');
      return { kind: 'call', op: 'halfway', args: [a, this.point()] };
    }

    if (this.eat('on')) {
      const { a, b } = this.line();
      this.expect(',');
      if (this.eat('level')) {
        this.expect('with');
        return { kind: 'call', op: 'onLine', args: [a, b, { kind: 'coord', of: this.point(), axis: 'y' }] };
      }
      const rise = this.expr();
      this.expect('above');
      const y: Expr = {
        kind: 'arith',
        op: '+',
        left: { kind: 'coord', of: this.point(), axis: 'y' },
        right: rise,
      };
      return { kind: 'call', op: 'onLine', args: [a, b, y] };
    }

    if (this.eat('apply')) {
      const d = this.expr();
      this.expect('from');
      const from = this.point();
      this.expect(',');
      if (this.eat('level')) {
        this.expect('with');
        const y: Expr = { kind: 'coord', of: this.point(), axis: 'y' };
        return { kind: 'call', op: 'apply', args: [from, y, d] };
      }
      this.expect('reaching');
      const arc = this.eat('the');
      if (arc) this.expect('arc');
      const { a, b } = this.line();
      this.expect(',');
      this.expect('nearer');
      const toward = this.point();
      return { kind: 'call', op: arc ? 'reachingArc' : 'reachingLine', args: [from, d, a, b, toward] };
    }

    if (this.eat('bisect')) {
      const { a, b, vertex } = this.angle();
      this.expect('by');
      return { kind: 'call', op: 'bisect', args: [a, vertex, b, this.expr()] };
    }

    if (this.eat('swing')) {
      const other = this.point();
      this.expect('as');
      const from = this.point();
      this.expect('goes');
      this.expect('to');
      const to = this.point();
      this.expect(',');
      this.expect('about');
      return { kind: 'call', op: 'swing', args: [other, from, to, this.point()] };
    }

    if (this.eat('sweep')) {
      const from = this.point();
      this.expect('about');
      const pivot = this.point();
      this.expect('by');
      const d = this.expr();
      this.expect(',');
      const w = this.take();
      if (!WORDS.has(w.text)) fail(this.src, w.at, 'expected clockwise or anticlockwise');
      return { kind: 'call', op: 'sweep', args: [from, pivot, d, { kind: 'word', text: w.text }] };
    }

    if (this.eat('from')) {
      const from = this.point();
      this.expect('along');
      const dir = this.expr();
      this.expect(',');
      this.expect('meeting');
      const { a, b } = this.line();
      return { kind: 'call', op: 'meeting', args: [from, dir, a, b] };
    }

    if (KEYWORDS.has(t.text)) fail(this.src, t.at, `the word "${t.text}" cannot begin a construction`);

    // A tight hyphen makes a line: `22-25` is the length of that line.
    if (/[-–]/.test(t.text) && t.num === undefined) {
      const { a, b } = this.line();
      return { kind: 'span', a, b };
    }

    this.take();
    if (this.at('(')) return this.helperCall(t);
    if (t.num !== undefined) return { kind: 'num', value: t.num };
    return { kind: 'name', name: t.text };
  }

  private term(): Expr {
    let left = this.primary();
    for (;;) {
      const op = this.at('*') || this.at('×') ? '*' : this.at('/') ? '/' : null;
      if (op === null) return left;
      this.take();
      left = { kind: 'arith', op, left, right: this.primary() };
    }
  }

  private expr(): Expr {
    let left = this.term();
    for (;;) {
      const op = this.at('+') ? '+' : this.at('-') ? '-' : null;
      if (op === null) return left;
      this.take();
      left = { kind: 'arith', op, left, right: this.term() };
    }
  }

  /**
   * The verbs that trail what they act on: `8 down from 0`, `3½ from 25 toward 22`,
   * `1½ square off 22-25 from 26, away from 6`, `28 offset by dir × 4½`. Reading them
   * this way round is what makes the line say the measurement first, as the books do.
   */
  private phrase(): Expr {
    const head = this.expr();

    for (const dir of ['up', 'down', 'left', 'right'] as const) {
      if (this.eat(dir)) {
        this.expect('from');
        return { kind: 'call', op: dir, args: [this.point(), head] };
      }
    }

    if (this.eat('diagonally')) {
      this.expect('up-left');
      this.expect('from');
      return { kind: 'call', op: 'diagonal', args: [this.point(), head] };
    }

    if (this.eat('from')) {
      const a = this.point();
      this.expect('toward');
      return { kind: 'call', op: 'along', args: [a, this.point(), head] };
    }

    if (this.eat('square')) {
      this.expect('off');
      const { a, b } = this.line();
      this.expect('from');
      const at = this.point();
      this.expect(',');
      const away = this.eat('away');
      if (away) this.expect('from');
      else this.expect('toward');
      const landmark = this.point();
      return { kind: 'call', op: away ? 'squareOffAway' : 'squareOff', args: [a, b, at, landmark, head] };
    }

    if (this.eat('offset')) {
      this.expect('by');
      // `primary`, not `term`: at term level the `×` would be read as multiplying the
      // direction rather than as the step along it, and the phrase would lose its verb.
      const dir = this.primary();
      this.expect('×');
      return { kind: 'call', op: 'offsetBy', args: [asPoint(head), dir, this.primary()] };
    }

    return head;
  }

  parse(): Expr {
    const bindings: Binding[] = [];
    while (this.eat('with')) {
      const name = this.take().text;
      this.expect('=');
      bindings.push({ name, value: this.phrase() });
      this.eat(';');
    }
    const body = this.phrase();
    if (!this.done()) {
      fail(this.src, this.peek()!.at, `nothing should follow the construction, but "${this.peek()!.text}" does`);
    }
    return bindings.length === 0 ? body : { kind: 'let', bindings, body };
  }
}

export function parse(src: string): Expr {
  return new Parser(src, lex(src)).parse();
}
