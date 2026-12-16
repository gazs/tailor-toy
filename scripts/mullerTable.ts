/**
 * The parts of a Müller interpretation table that are the same for every draft.
 *
 * `draftTable.ts` is the English side's version of this file and its header says
 * what an interpretation table is for. This is the same idea for the German
 * system, and it is a *separate* file rather than a generalisation of that one
 * because the two differ in more than formatting: Müller is metric (every figure
 * goes through `formatCm`, not `formatInches`), it is net (no seam allowances in
 * the arithmetic), its measures are a different type entirely, and it prints two
 * sections the English tables have no equivalent of — the drawn figures beside
 * the drafted ones, and the book's own two checks. Merging the two would mean a
 * printer branching on units at every line.
 *
 * WHAT IS HERE AND WHAT IS NOT
 *
 * Here: the arithmetic and the layout — the hip verification's A and B, the
 * inseam split, the four join corners, the column widths. Every chapter prints
 * them the same, so correcting the hip check is one edit rather than four.
 *
 * Not here, and deliberately: **every word the book's reading depends on.** Each
 * chapter's prose, its drawn-figure rows and their notes, its waist rows and the
 * page its hip check is on all stay in that chapter's own script, because they
 * are the reading — CLAUDE.md's first non-negotiable — and a shared paragraph
 * would be one chapter's calibration story asserted of another's figures. The
 * four chapters genuinely disagree about their own artwork; that disagreement is
 * the finding, not duplication to be tidied away.
 */

import { runLength } from '../src/geom/arclen';
import { flatten } from '../src/geom/path';
import type { Path, Point } from '../src/geom/types';
import { dist, dot, normalize, sub } from '../src/geom/vec';
import type { DraftPoints, PointDef } from '../src/draft/engine';
import { breakAcross, sewnFlat, type JoinEdges, type JoinSide } from '../src/draft/joins';
import type { MullerMeasures } from '../src/draft/mullerMeasures';
import type { MullerBlockDerived, MullerBlockPointId } from '../src/draft/muller/block';
import type { DraftedSeams } from '../src/draft/pieces';
import { runStart, type SeamRun } from '../src/draft/seams';
import { forkBreakDeg, type SeatSeam } from '../src/draft/seatSeam';
import type { TrouserJoinGeometry } from '../src/draft/trouserPieces';
import { formatCm } from '../src/units';
import { RULE, section, wrap } from './draftTable';

const cm = formatCm;

/**
 * A chapter's seat-seam builder. Named per chapter (`buildDartSeatSeam`), so it
 * cannot come off the join geometry the way the other ten accessors do.
 */
type SeatSeamBuilder<Id extends string> = (p: DraftPoints<Id>, edges: JoinEdges) => SeatSeam;

/** One row of AGAINST THE DRAWING: what the draft makes it, and what the page draws. */
export type DrawnRow = readonly [span: string, drafted: number, drawn: number, note: string];

/** One row of the waist arithmetic. `note` trails the figure; omit it for a plain row. */
export type WaistRow = readonly [label: string, value: number, note?: string];

export interface MullerTableSpec<Id extends string, D extends MullerBlockDerived> {
  /** 'BASIC BLOCK: TROUSERS WITH 1 PLEAT (Müller)' — the banner, without the suffix. */
  readonly title: string;
  /** What this chapter does to the block, in the reader's first breath. Unindented. */
  readonly intro: readonly string[];
  readonly measures: MullerMeasures;
  readonly derived: D;
  readonly points: Readonly<Record<Id, Point>>;
  readonly defs: readonly PointDef<Id, MullerMeasures, D>[];
  readonly seams: DraftedSeams<Id>;
  /**
   * The chapter's pieces module, passed wholesale (`import * as pieces`).
   *
   * Every Müller chapter re-exports the ten accessors `mullerBlockAssembly`
   * derives, under those exact names, so the module object satisfies this
   * structurally — which is what collapses a seven-import block into one line.
   */
  readonly edges: TrouserJoinGeometry<Id>;
  /** Its seat-seam builder, which is named per chapter and so cannot come off `edges`. */
  readonly seatSeam: SeatSeamBuilder<Id>;
  /** How this chapter's figures were calibrated, and the rows measured in them. */
  readonly drawing: { readonly note: readonly string[]; readonly rows: readonly DrawnRow[] };
  readonly waist: {
    /** 'THE WAIST ARITHMETIC' — the dart pair renamed it from the pleats' 'WAISTBAND'. */
    readonly heading: string;
    readonly note: readonly string[];
    readonly rows: readonly WaistRow[];
    /**
     * The half-waist the rows add up to, summed by the caller.
     *
     * Passed rather than derived from `rows` because a chapter may show a
     * sub-total it must not double-count (the dart draft's front quarter) or
     * carry a figure it does not print. The sum still runs off drafted points
     * either way, so a misread span breaks it in view.
     */
    readonly half: number;
    /** The sideseam checks, already formatted — they read per-chapter points. */
    readonly footnotes: readonly string[];
  };
  readonly hip: {
    /** The page the book states the check on: 19, 27, 33, 38. */
    readonly page: number;
    readonly note: readonly string[];
    /** The parenthetical after B — it quotes a per-chapter figure number and range. */
    readonly bNote: (b: number) => string;
    /** The book's own worked example, for this chapter. */
    readonly bookAB: number;
    readonly bookEase: number;
  };
  readonly joins: { readonly note: readonly string[] };
  readonly inseams: { readonly note: readonly string[] };
  /** Where to go to correct a reading, and the verbatim transcription. */
  readonly source: { readonly module: string; readonly docs: string };
}

/** Print the whole table, in the order every Müller chapter prints it. */
export function mullerTable<Id extends string, D extends MullerBlockDerived>(
  t: MullerTableSpec<Id, D>,
): void {
  const { measures: m, points, seams } = t;
  const p = (id: MullerBlockPointId): Point => points[id as unknown as Id];

  // -- the header ------------------------------------------------------------
  const d = t.derived;
  console.log(`\n${t.title} — interpretation table`);
  console.log('='.repeat(RULE));
  console.log(
    `Measures (size 50): Wbg ${m.waistband}, Hg ${m.hip}, Hw ${m.hem}, Sl ${m.sideLength}, Is ${m.inseam} — all cm, and the draft is NET`,
  );
  console.log(
    `Derived:  Br ${cm(d.bodyRise)}   Kh ${cm(d.kneeHeight)}   Ftw ${cm(d.frontTrouserWidth)}   Cw ${cm(d.crotchWidth)}   ` +
      `Fcw ${cm(d.frontCrotchWidth)}   Bcw ${cm(d.backCrotchWidth)}   Btw ${cm(d.backTrouserWidth)}   Tbtw ${cm(d.totalBackTrouserWidth)}`,
  );
  for (const line of t.intro) console.log(line);

  // -- the points ------------------------------------------------------------
  section('THE POINTS');
  let part = '';
  for (const def of t.defs) {
    if (def.part !== part) {
      part = def.part;
      const name = part === 'topside' ? 'topside — Müller\'s "front pattern"' : 'underside — Müller\'s "back pattern"';
      console.log(`\n--- ${name.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - name.length))}`);
    }
    const q = points[def.id];
    console.log(`\n  ${String(def.id).padEnd(16)} (${q.x.toFixed(2).padStart(7)}, ${q.y.toFixed(2).padStart(7)})`);
    console.log(`      book:    ${wrap(def.book, 80, ' '.repeat(15))}`);
    console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
  }

  // -- against the drawing ---------------------------------------------------
  section('AGAINST THE DRAWING');
  note(t.drawing.note);
  console.log('     span                                        drafted      drawn      delta');
  for (const [span, got, want, why] of t.drawing.rows) {
    const delta = got - want;
    console.log(
      `     ${span.padEnd(43)} ${cm(got).padStart(8)}   ${cm(want).padStart(8)}   ${(delta >= 0 ? '+' : '') + delta.toFixed(2)}  ${why}`,
    );
  }

  // -- the waist arithmetic --------------------------------------------------
  section(t.waist.heading);
  note(t.waist.note);
  for (const [label, value, why] of t.waist.rows) {
    console.log(`     ${label.padEnd(41)}${cm(value).padStart(10)}${why === undefined ? '' : `   ${why}`}`);
  }
  const { half } = t.waist;
  console.log(`\n     ${'both quarters, darts out'.padEnd(41)}${cm(half).padStart(10)}  the half`);
  console.log(`     ${'half the waistband girth'.padEnd(41)}${cm(m.waistband / 2).padStart(10)}`);
  console.log(`     ${'over, absorbed nowhere — net, no seams'.padEnd(41)}${cm(half - m.waistband / 2).padStart(10)}`);
  console.log('');
  for (const line of t.waist.footnotes) console.log(`     ${line}`);

  // -- verify the hip measurement --------------------------------------------
  section(`VERIFY THE HIP MEASUREMENT — the book's own check, p. ${t.hip.page}`);
  note(t.hip.note);
  const { A, B } = hipVerification(points, seams);
  const hipRow = (label: string, v: number, why = ''): void =>
    console.log(`     ${label.padEnd(35)}${cm(v).padStart(9)}${why === '' ? '' : `   ${why}`}`);
  hipRow('A, the front hipline', A);
  hipRow('B, the back perpendicular line', B, t.hip.bNote(B));
  hipRow('A + B', A + B, `(book: ${t.hip.bookAB})`);
  hipRow('less ½ hip girth', -m.hip / 2);
  hipRow('½ ease', A + B - m.hip / 2, `(book: ${t.hip.bookEase})`);

  // -- the joins -------------------------------------------------------------
  section('THE JOINS, AND THE CORNER LEFT IN WHAT CROSSES THEM');
  note(t.joins.note);
  const e = t.edges;
  const across = (
    sides: { onto: JoinSide; moving: JoinSide },
    edges: { arriving: Path; leaving: Path },
  ): number => breakAcross(edges.arriving, edges.leaving, sewnFlat(sides.onto, sides.moving));
  const joinRows: ReadonlyArray<readonly [string, string, number]> = [
    ['inseam', 'the crotch line, at the fork', forkBreakDeg(t.seatSeam(points, e.inseamEdges(points, seams)))],
    ['side seam', 'the waistline', across(e.sideSeamJoinSides(points, seams), e.waistCrossingEdges(points, seams))],
    ['fly seam', 'the waistline, square to the C.F.', across(e.flySeamJoinSides(points, seams), e.flyCrossingEdges(points, seams))],
    ['seat seam', 'the waistline, square to the C.B.', across(e.seatSeamJoinSides(points, seams), e.backCrossingEdges(points, seams))],
  ];
  for (const [name, crossing, deg] of joinRows) {
    console.log(`     ${name.padEnd(12)}${crossing.padEnd(38)}${deg.toFixed(2).padStart(7)}°`);
  }

  // -- the inseams -----------------------------------------------------------
  section('THE INSEAMS — unequal on purpose');
  note(t.inseams.note);
  for (const key of ['topside inseam', 'underside inseam'] as const) {
    const run = seams[key]!;
    let from = runStart(points, run.from);
    const parts = run.stretches.map((s) => {
      const L = runLength(from, s.segments);
      from = points[s.to];
      return L;
    });
    console.log(
      `     ${key.padEnd(18)} cuff ${cm(parts[0]!)} + leg ${cm(parts[1]!)} + fork ${cm(parts[2]!)} = ${cm(parts.reduce((a, b) => a + b, 0))}`,
    );
  }
  const frontFork = dist(p('kneeInseam'), p('fork'));
  const backFork = dist(p('bKneeInseam'), p('bFork'));
  console.log(`     transfer chords: front ${cm(frontFork)}, back ${cm(backFork)} — difference ${cm(frontFork - backFork)} exactly`);

  // -- the footer ------------------------------------------------------------
  console.log(`\n${'='.repeat(RULE)}`);
  console.log(`Correct a reading and its resolve together, in ${t.source.module}.`);
  console.log(`The source, transcribed verbatim: ${t.source.docs}\n`);
}

/**
 * The book's own hip check, worked off the drafted points — p. 19, 27, 33, 38.
 *
 * *"Measure the hipline (A) on the front trouser pattern and the perpendicular
 * line (B) on the back trouser pattern. Add both measurements and deduct ½ of
 * the hip girth. The remaining amount is the fullness (wearing ease) included
 * in the pattern."*
 *
 * Exported so it can be checked against the four chapters' printed worked
 * examples rather than only printed (`test/draft/mullerHipVerification.test.ts`).
 * It reads only block point ids, so it holds for every chapter over the block.
 */
export function hipVerification<Id extends string>(
  points: Readonly<Record<Id, Point>>,
  seams: DraftedSeams<Id>,
): { A: number; B: number } {
  const p = (id: MullerBlockPointId): Point => points[id as unknown as Id];
  return {
    // A: across the front at the hipline, sideseam curve to the crotch seam (the
    // C.F. line — the shallow curve departs below the hipline).
    A: p('cfHip').x - xAtY(seams['topside side seam']!, p('waistSideRaised'), p('hip').y),
    // B: from the sideseam-hipline intersection (the back seam passes through
    // the ½ Tbtw point) perpendicular to the centre back.
    B: Math.abs(dot(sub(p('bTbtwSide'), p('bBcw')), normalize(sub(p('bBcw'), p('bCbRaised'))))),
  };
}

/** A section's explanatory paragraph: a blank line, the lines indented, a blank line. */
function note(lines: readonly string[]): void {
  console.log('');
  for (const line of lines) console.log(`  ${line}`);
  console.log('');
}

/** The x where a seam run crosses height `y`, off the flattened polyline. */
export function xAtY<Id extends string>(run: SeamRun<Id>, start: Point, y: number): number {
  const pts = flatten({ start, segments: [...run.segments] });
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
    }
  }
  throw new Error('xAtY: the run never crosses that height');
}
