/**
 * The parts of an interpretation table that are the same for every draft.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE TABLE IS FOR
 * ---------------------------------------------------------------------------
 * The book leaves the direction of each step to its diagram. Each of these tables
 * prints, for every numbered point, the instruction **verbatim**, how it was read,
 * and where that reading puts the point for that draft's own worked example — so a
 * misreading shows up as a coordinate that disagrees with the engraving, rather than
 * as a shape that merely looks a bit wrong.
 *
 * Then three things a list of coordinates cannot show:
 *
 *   **the seams**   how each shaped run actually came out. A seam is judged on its
 *                   *bow* (how far it stands off the straight line between its ends
 *                   — what a tailor reads by laying a rule along it), on *where*
 *                   along the run the fullest point falls (fullness in the wrong
 *                   place is the difference between a hip curve and a bulge), and on
 *                   the worst *jump* in curvature between neighbouring stations. That
 *                   last is zero on a fair seam; anything much above ~0.05 shows on
 *                   cloth even though the outline looks perfect. It is the curvature
 *                   comb, counted instead of drawn.
 *
 *   **the joins**   the seam that CROSSES a join is one line on the finished garment
 *                   even though it is drafted as two. A tailor butts the pieces
 *                   together along the seam they are sewn by, looks at the crossing
 *                   edge, and blends the transition if it does not run smoothly. In
 *                   degrees: 0 carries straight on across the stitching.
 *
 *   **the lengths** seams sewn to each other have to measure the same, or one must be
 *                   eased to fit. Confirmed by the tailor for the inseams, and printed
 *                   because nothing in the outline or the curvature shows it.
 *
 * A straight stretch reports as a line and is meant to: the gaps in the bow column
 * are the parts drawn against a rule.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS A LIBRARY
 * ---------------------------------------------------------------------------
 * Every trouser table wants the same six sections in the same order. What differs
 * is small and specific — which point each join is named by, whether there is a turn-up, whether the waist amounts add up — so the
 * scripts keep those and nothing else. The alternative, which is what this
 * replaces, was 750 lines of which about 500 were the same text three times over,
 * already drifting: two of the three had lost the paragraph explaining what `jump`
 * means, and one printed its seam table from a helper the others had renamed.
 */

import { runLength } from '../src/geom/arclen';
import { curvatureCombRuns, worstCurvatureJump } from '../src/geom/comb';
import { apply } from '../src/geom/mat';
import { flatten } from '../src/geom/path';
import type { Path, Point } from '../src/geom/types';
import { dist } from '../src/geom/vec';
import { seamOverlap } from '../src/draft/allowances';
import type { PointDef } from '../src/draft/engine';
import { breakDeg, sewnFlat, type JoinSide } from '../src/draft/joins';
import type { Measures } from '../src/draft/measures';
import { runFrom, type SeamRun } from '../src/draft/seams';
import { foldBack } from '../src/draft/foldBack';
import { TURN_UP_FOLDS } from '../src/draft/trouserPieces';
import { sewingCorner } from '../src/draft/waistline';
import { formatInches } from '../src/units';

export const RULE = 100;

/**
 * Any draft's measure set, as this file needs to see one: named lengths.
 *
 * Generic because MTOC's plus-fours takes **five** measures and not the trousers'
 * six — no knee, no bottom, and a *small* instead — so a header hard-coded to
 * `Measures`'s field names would either not compile or print two figures the
 * cutter never took. The panel and the point table were already generic over the
 * measures type; this was the last place that was not.
 */
export type MeasureSet = Readonly<Record<string, number>>;

/** One draft, as a table needs to see it. */
export interface TableDraft<Id extends string, D, M extends object = Measures> {
  /** 'NORMAL TROUSERS' — the banner. */
  readonly title: string;
  /** 'Diagram 1' — what the reader is checking against. */
  readonly diagram: string;
  /** 'src/draft/cpg/normalTrousers.ts' — where to go to correct a reading. */
  readonly source: string;
  readonly measures: M;
  readonly derived: D & { scale: number; bodyrise: number };
  /** Extra `Derived:` lines, for drafts with a quantity of their own. */
  readonly derivedExtra?: readonly string[];
  readonly points: Readonly<Record<Id, Point>>;
  readonly defs: readonly PointDef<Id, M, D>[];
  readonly seams: Readonly<Record<string, SeamRun<Id>>>;
  /**
   * Where the origin sits, if it is not CPG's.
   *
   * All three CPG drafts hang on a vertical at the *fly* with O on the fork line,
   * so the header said so outright. MTOC hangs its draft on a vertical at the
   * *side seam* with 0 at the foot of it, which puts every x negative — and a
   * header that quietly asserts the other thing is worse than no header, because
   * a reader checking a coordinate against the engraving would trust it.
   */
  readonly origin?: string;
}

// ---------------------------------------------------------------------------
// THE POINTS
// ---------------------------------------------------------------------------

export function printHeader<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>): void {
  const m = t.measures;
  console.log(`\n${t.title} — interpretation table`);
  console.log('='.repeat(RULE));
  console.log(`Measures: ${Object.entries(m as MeasureSet).map(([name, value]) => `${value}" ${name}`).join(', ')}`);
  console.log(
    `Derived:  scale = seat/2 = ${formatInches(t.derived.scale)}   ` +
      `bodyrise = sideseam - leg = ${formatInches(t.derived.bodyrise)}`,
  );
  for (const line of t.derivedExtra ?? []) console.log(`          ${line}`);
  console.log(`Drafting space is y-UP. ${t.origin ?? 'O is at the origin, on the fork line.'}\n`);
}

export function printPoints<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>): void {
  let part = '';
  for (const def of t.defs) {
    if (def.part !== part) {
      part = def.part;
      console.log(`\n--- ${part.toUpperCase()} ${'-'.repeat(94 - part.length)}`);
    }
    const p = t.points[def.id];
    console.log(`\n  ${String(def.id).padEnd(3)} (${formatInches(p.x).padStart(9)}, ${formatInches(p.y).padStart(9)})`);
    console.log(`      book:    ${def.book}`);
    console.log(`      reading: ${wrap(def.reading, 80, ' '.repeat(15))}`);
  }
}

// ---------------------------------------------------------------------------
// THE SEAMS
// ---------------------------------------------------------------------------

export function printSeams<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>): void {
  section('SEAMS');
  console.log('\n  Each shaped run, and how it came out. `flat` means the curvature runs out to');
  console.log('  nothing at that end, so a straight edge can take over with no corner.');
  console.log('');
  console.log('  bow    how far the run stands off the straight line between its ends, and at');
  console.log('         what fraction along it that fullest point falls.');
  console.log('  jump   the largest step in curvature between neighbouring stations. Zero on a');
  console.log('         fair seam; much above 0.05 shows on cloth. The comb, counted.\n');

  for (const [name, run] of Object.entries(t.seams)) {
    const start = startOf(t, run.from);
    const jump = worstCurvatureJump(curvatureCombRuns({ start, segments: run.segments }));
    console.log(`  ${name}`);
    console.log(
      `      ${describe(run.from)} to ${run.stretches[run.stretches.length - 1]!.to}` +
        `   length ${formatInches(runLength(start, run.segments))}` +
        `   worst curvature jump ${jump.toFixed(4)}/in`,
    );

    let from = start;
    for (const stretch of run.stretches) {
      const r = stretch.report;
      const head = `        -> ${String(stretch.to).padEnd(3)}`;
      if (r === undefined) {
        console.log(`${head} line, ${formatInches(dist(from, t.points[stretch.to]))}`);
      } else {
        const radius = (x: number): string => (Number.isFinite(x) ? `${Math.abs(x).toFixed(1)}in` : 'flat');
        console.log(
          `${head} bow ${formatInches(Math.abs(r.depth)).padStart(8)} at ${(r.depthAt * 100).toFixed(0).padStart(3)}%` +
            `   turn ${r.turnDeg.toFixed(1).padStart(6)}°` +
            `   radius ${radius(r.startRadius).padStart(7)} -> ${radius(r.endRadius).padStart(7)}`,
        );
      }
      from = t.points[stretch.to];
    }
    console.log('');
  }
}

// ---------------------------------------------------------------------------
// THE JOINS
// ---------------------------------------------------------------------------

/** One row of the joins table: the corner left where a crossing edge meets a seam. */
export interface JoinRow {
  /** 'inseam, at the fork (9 = 16)' — the seam, and the two points that become one stitch. */
  readonly at: string;
  /** What crosses it: 'crotch line' or 'waistline'. */
  readonly crossing: string;
  readonly deg: number;
  /** How that figure comes to be what it is. */
  readonly note: string;
}

export function printJoins(rows: readonly JoinRow[]): void {
  section('JOINS');
  console.log('\n  The pieces are sewn along the inseam and the side seam (one tube per leg), then');
  console.log('  the two tubes along the rise — the seat seam at the back and the fly at the');
  console.log('  front, each of which sews a piece to its own mirror image. Every one of the four');
  console.log('  has an edge crossing it, and 0° is an edge that carries straight on:\n');

  for (const r of rows) {
    console.log(`  ${r.at.padEnd(36)}${r.crossing.padEnd(14)}corner ${r.deg.toFixed(1).padStart(5)}°   ${r.note}`);
  }
}

/**
 * Where the stitching actually crosses the waistline, and what the ¼in on each piece
 * leaves behind there.
 *
 * The two pieces lap to bring their sewing lines together, and a lap is a
 * translation, so it cannot change the corner above by one degree — but it does move
 * where the finished waistline starts and stops, and the two edges reach the
 * stitching a little apart when the waistline does not cross the seam square. That
 * step is the lap times cot(waistline to side seam), so squaring the crossing is the
 * only thing that removes it.
 */
export function printWaistCrossing(spec: {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  /** The direction the topside's top edge runs back into the piece from its corner. */
  readonly topInto: Point;
  /** And the underside's, leaving its own. */
  readonly underInto: Point;
  readonly corner: Point;
  readonly cornerName: string;
  /** A landmark across the piece, naming which way the lap slides. */
  readonly toward: Point;
  /**
   * What the two side seams' differing bearings mean on *this* draft, if the
   * default verdict is not right.
   *
   * On the three CPG drafts both pieces are laid out on one set of construction
   * lines, so their side seams are drawn parallel and any gap is an error — which
   * is what the default says. MTOC sweeps its underside bodily about the knee, so
   * the gap there is the sweep angle and is the construction working. Printing
   * "which they should not" over it would be the table asserting something false.
   */
  readonly bearingNote?: string;
}): void {
  const { onto, moving } = spec.sides;
  const lapped = sewnFlat(onto, moving, seamOverlap(spec.toward));
  const crossTop = sewingCorner(onto, spec.topInto);
  const crossUnder = apply(lapped, sewingCorner(moving, spec.underInto));

  // And a separate check that only one draft fails: sewn together, the two side seams
  // are one seam, so they have to leave their shared corner on the same bearing.
  const bearings = breakDeg(onto.along, moving.along);

  console.log(
    `\n  the stitching crosses the waistline ${formatInches(dist(crossTop, spec.corner))} in from ${spec.cornerName}, and the two` +
      `\n  edges reach it ${formatInches(dist(crossTop, crossUnder))} apart — the waistline crosses the seam ` +
      `${Math.abs(90 - breakDeg(onto.along, spec.topInto)).toFixed(1)}° off square.` +
      `\n  the two side seams leave their own corners ${bearings.toFixed(2)}° apart` +
      `${spec.bearingNote ?? (bearings < 0.005 ? ', as one seam should.' : ' — which they should not, and is an open question.')}`,
  );
}

// ---------------------------------------------------------------------------
// THE LENGTHS
// ---------------------------------------------------------------------------

export function printInseamLengths<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>): void {
  const top = t.seams['topside inseam']!;
  const under = t.seams['underside inseam']!;
  const lengths = {
    topside: runLength(startOf(t, top.from), top.segments),
    underside: runLength(startOf(t, under.from), under.segments),
  };
  const gap = lengths.topside - lengths.underside;

  console.log('\n  Seams sewn to each other must measure the same:\n');
  console.log(
    `  inseams   topside ${formatInches(lengths.topside)}   underside ${formatInches(lengths.underside)}` +
      // Which of the two is short is not a constant of the system: the English
      // sweep leaves the underside short, and MTOC's plus-fours — whose underside is
      // widened by an inch at the small but only ½in at the hem — comes out the
      // other way about. Print the direction the arithmetic actually gives.
      `   ${Math.abs(gap) < 1 / 64 ? 'MATCH' : `MISMATCH by ${formatInches(Math.abs(gap))} (${gap > 0 ? 'underside' : 'topside'} short)`}`,
  );
  console.log('');
}

// ---------------------------------------------------------------------------
// THE TURN-UP
// ---------------------------------------------------------------------------

/** Each piece's two leg edges, named by the point each starts from at the bottom line. */
export interface TurnUpHems<Id extends string> {
  readonly topside: { readonly sideSeam: Id; readonly inseam: Id };
  readonly underside: { readonly sideSeam: Id; readonly inseam: Id };
  /** The point both side seams share at the bottom line. */
  readonly bottom: Id;
}

export function printTurnUp<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>, hems: TurnUpHems<Id>): void {
  section('TURN-UP');
  console.log('\n  The permanent turn-up is folded cloth, so each band is the mirror of the one it');
  console.log('  lies against. `height` is how far up the leg that depth of cloth ends up; the four');
  console.log('  right-hand columns are how far each side stands off its own hem point there, side');
  console.log('  seam then inseam. A turn-up squared straight down — the reading this replaces —');
  console.log('  would print zeros all the way down those four.');
  console.log('');
  console.log('  In thousandths, not sixteenths: these are smaller than a cutter marks, and rounding');
  console.log('  them to a sixteenth would print the same figure for crease 1 and the raw edge, which');
  console.log('  is the disagreement worth seeing.\n');
  console.log('             depth   height    topside out      underside out');

  const folds = [...TURN_UP_FOLDS];
  const edge = (piece: 'topside' | 'underside', which: 'sideSeam' | 'inseam') =>
    foldBack(
      runFrom(
        t.points,
        t.seams[`${piece} ${which === 'sideSeam' ? 'side seam' : 'inseam'}`]!,
        which === 'sideSeam' ? hems.bottom : hems[piece].inseam,
      ),
      folds,
    );
  const folded = {
    topside: [edge('topside', 'sideSeam'), edge('topside', 'inseam')],
    underside: [edge('underside', 'sideSeam'), edge('underside', 'inseam')],
  };

  // One row per band boundary: the bottom line, the creases, then the raw edge.
  let depth = 0;
  for (let i = 0; i <= folds.length; i++) {
    const at = (piece: 'topside' | 'underside'): string =>
      folded[piece]
        .map((f) => {
          const last = f.bands[f.bands.length - 1]!;
          const point = i < folds.length ? f.creases[i]! : last.segments[last.segments.length - 1]!.to;
          return (point.x - f.creases[0]!.x).toFixed(3).padStart(7);
        })
        .join(' ');
    const label = i < folds.length ? (i === 0 ? 'bottom line' : `crease ${i}`) : 'raw edge';
    console.log(
      `  ${label.padEnd(13)}${formatInches(depth).padStart(5)}` +
        `${formatInches(folded.topside[0]!.heights[i]!).padStart(9)}   ${at('topside')}   ${at('underside')}`,
    );
    if (i < folds.length) depth += folds[i]!;
  }
  console.log('');
}

/**
 * The plain tops' stated seat hollow, measured off the drawn seam and printed so it
 * is *seen* to hold rather than assumed.
 *
 * Both plain tops print a depth for the scoop under the seat and place no point by
 * it; the builders solve the ruler's back hump from the figure
 * (`seatRuler.ts#humpForHollow`), so what this prints is the construction's own
 * output measured back — the deepest the run stands behind the seat angle line, and
 * the depth at the seat line, which is the height the plates were read at
 * (`docs/mistakes.md` §25). The offset is **signed**, positive toward the side seam:
 * a negative figure here is the seam on the wrong side of the line, which is exactly
 * the fault §25 records.
 */
export function printSeatHollow(spec: {
  /** The underside half of the seat seam, in draft space. */
  seam: Path;
  /** Two points on the seat angle line, upper first. */
  line: { a: Point; b: Point };
  /** A landmark on the side-seam side of the line — a landmark, never a sign. */
  toward: Point;
  /** The name and height of the point where the straight stretch hands over. */
  at: string;
  belowY: number;
  /** The seat line's height. */
  seatLineY: number;
  /** The book's figure, and its words. */
  stated: number;
  quote: string;
}): void {
  const dx = spec.line.b.x - spec.line.a.x;
  const dy = spec.line.b.y - spec.line.a.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const side = Math.sign((spec.toward.x - spec.line.a.x) * nx + (spec.toward.y - spec.line.a.y) * ny) || 1;
  const behind = (q: Point): number => side * ((q.x - spec.line.a.x) * nx + (q.y - spec.line.a.y) * ny);

  const below = flatten(spec.seam, 1e-3).filter((q) => q.y <= spec.belowY);
  const deepest = below.reduce((best, q) => (behind(q) > behind(best) ? q : best));
  const atSeatLine = below.reduce((best, q) =>
    Math.abs(q.y - spec.seatLineY) < Math.abs(best.y - spec.seatLineY) ? q : best,
  );

  console.log(
    `\n  ${spec.quote}` +
      `\n  The figure enters the construction: the ruler's back hump is solved so the run below` +
      `\n  ${spec.at} stands the stated ${formatInches(spec.stated)} behind the seat angle line at its deepest, on the` +
      `\n  side-seam side — the plate settles the side (docs/mistakes.md §25). Measured back off` +
      `\n  the drawn seam, signed positive toward the side seam:` +
      `\n    deepest       ${formatInches(behind(deepest))} behind the line, ${formatInches(spec.belowY - deepest.y)} below ${spec.at}` +
      `\n    at the seat line  ${formatInches(behind(atSeatLine))}` +
      `\n  A negative figure is the seam on the wrong side of the line — §25's fault, come back.`,
  );
}

// ---------------------------------------------------------------------------
// ODDS AND ENDS
// ---------------------------------------------------------------------------

export function printFooter<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>): void {
  console.log('='.repeat(RULE));
  console.log(`Check these against ${t.diagram}. To correct one, edit its \`reading\` and \`resolve\``);
  console.log(`together in ${t.source}.\n`);
}

export function section(name: string): void {
  console.log(`\n--- ${name} ${'-'.repeat(Math.max(0, RULE - 6 - name.length))}`);
}

export { runLength };

function startOf<Id extends string, D, M extends object = Measures>(t: TableDraft<Id, D, M>, from: Id | Point): Point {
  return typeof from === 'string' ? t.points[from] : from;
}

function describe(from: string | Point): string {
  return typeof from === 'string' ? from : `(${formatInches(from.x)}, ${formatInches(from.y)})`;
}

export function wrap(text: string, width: number, indent: string): string {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line.length + w.length + 1 > width) {
      lines.push(line);
      line = w;
    } else {
      line = line === '' ? w : `${line} ${w}`;
    }
  }
  if (line !== '') lines.push(line);
  return lines.join(`\n${indent}`);
}
