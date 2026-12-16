/**
 * The interpretation table for ANY registered draft, off the registry alone.
 *
 *   npm run draft:table -- <key>          the table
 *   npm run draft:table -- <key> --sweep  where each declared figure will build
 *   npm run draft:table -- --list         every registered key
 *   npm run draft:table -- --grep "1/6"   that phrase in every book, across all drafts
 *                                         — and in the OCR page index, if it is built
 *
 * ---------------------------------------------------------------------------
 * WHY A GENERIC ONE
 * ---------------------------------------------------------------------------
 * A table per draft means copies of one argument drifting apart — `docs/mistakes.md` §16.
 * This one reaches into no draft's own assembly module: it prints what `DraftModule`
 * exposes, which is enough — `points()` carries every instruction verbatim, and `figures` /
 * `drawn` / `open` carry the prose that would otherwise be hand-typed at the bottom of a
 * script. A new draft writes none of this.
 *
 * The bespoke `draft-table-<name>.ts` scripts are for a draft with genuine arithmetic of its
 * own to show — the lounge's waist closing, the plus-fours' leg.
 *
 * ---------------------------------------------------------------------------
 * AND WHY --grep
 * ---------------------------------------------------------------------------
 * `docs/mistakes.md` §12h: *"7 is a sixth, and a grep would have said so hours earlier."*
 * A stacked fraction blurred past reading in one book has usually been printed legibly in
 * another, and this repo holds several books' worth of `book:` fields. Searching them is
 * the cheapest check available against the misreading class that has cost the most hours.
 *
 * Those fields are the pages this repo has READ, though, and the reading that settles an
 * open question is usually on a page it has not — `firstCourse/bookRules.ts` is two
 * figures found in three chapters nobody will draft. So the search also reads the OCR
 * page index (`scripts/index.py`) when it is built, and labels every hit from it:
 * that recogniser reads this typography's prose almost perfectly and its stacked
 * fractions not at all, so a hit there is a page number to go and look at with
 * `page.py`, never a figure to take.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';

import { DRAFT_MODULES } from '../src/draft/modules';
import { spanPlate, type DraftModule } from '../src/draft/registry';
import { formatLength } from '../src/units';
import { lapelMeasures } from '../src/draft/lapel';
import { ENTRIES, crotchDiagonals } from '../src/draft/trouserCatalog';
import { RULE, section, wrap } from './draftTable';

declare const process: { argv: readonly string[] };

type AnyModule = DraftModule<Record<string, number>>;

const modules = DRAFT_MODULES as readonly AnyModule[];
const args = process.argv.slice(2);

function listKeys(): void {
  console.log('\nRegistered drafts:\n');
  for (const mod of modules) {
    console.log(`  ${mod.key.padEnd(34)} ${mod.name} — ${mod.source.bookTitle.split(',')[0]}, ${mod.source.at}`);
  }
  console.log();
}

/**
 * The vulgar fractions, spelled out, so that searching for "1/6" finds a book that sets
 * it "⅙" and the other way about.
 *
 * Not cosmetic: the transcriptions use whichever the page uses, so a reader who typed the
 * form their own book prints would miss every draft that prints the other — and missing
 * the corroboration is exactly the failure this search exists to prevent.
 */
const FRACTIONS: ReadonlyArray<readonly [string, string]> = [
  ['½', '1/2'], ['⅓', '1/3'], ['⅔', '2/3'], ['¼', '1/4'], ['¾', '3/4'],
  ['⅕', '1/5'], ['⅙', '1/6'], ['⅚', '5/6'], ['⅛', '1/8'], ['⅜', '3/8'],
  ['⅝', '5/8'], ['⅞', '7/8'], ['⅐', '1/7'], ['⅑', '1/9'], ['⅒', '1/10'],
];

function normalise(text: string): string {
  let out = text.toLowerCase();
  for (const [glyph, spelled] of FRACTIONS) out = out.split(glyph).join(spelled);
  // The books set inches as ″ and as in. and as "; a phrase quoted from one should
  // find the others.
  return out.replace(/[″”"]/g, 'in').replace(/in\./g, 'in');
}

/**
 * Every `book:` field in every draft that matches, with the draft it is in.
 *
 * Case-insensitive and substring, not a regex: the thing being searched for is a
 * fraction as the book sets it ("1/6", "3/4in"), and a reader hunting one should not
 * have to think about what in it is a metacharacter.
 */
function grep(needle: string): void {
  const wanted = normalise(needle);
  let hits = 0;
  console.log(`\nThe books on "${needle}"`);
  console.log('='.repeat(RULE));
  for (const mod of modules) {
    const found = mod.points(mod.exampleMeasures).filter((p) => normalise(p.book).includes(wanted));
    if (found.length === 0) continue;
    console.log(`\n${mod.name} — ${mod.source.bookTitle.split(',')[0]}, ${mod.source.at}`);
    for (const p of found) {
      hits += 1;
      console.log(`  ${p.id.padEnd(4)} ${wrap(p.book, 88, ' '.repeat(7))}`);
    }
  }
  console.log(hits === 0 ? '\n  Nothing in the drafts. The phrase is one draft\'s alone, or it is set differently elsewhere.' : `\n${hits} in ${modules.length} drafts.`);
  grepIndex(wanted);
}

const INDEX = 'sources/.page-cache/index';

/** How many indexed lines are printed before the rest are counted instead. */
const INDEX_CAP = 30;

/**
 * The same phrase in the OCR index — every page of every book, drafted or not.
 *
 * Printed apart from the drafts and labelled, because it is a different KIND of hit. A
 * `book:` field was read off the scan by someone and is quotable; a line here was read by
 * a recogniser that gets the prose right and every stacked fraction wrong. It answers
 * "which page", and the page answers the rest.
 */
function grepIndex(wanted: string): void {
  if (!existsSync(INDEX)) {
    console.log(`\n  No page index — the search covered the drafted pages only.`);
    console.log(`  Build it (about ten minutes, no reading): python3 scripts/index.py\n`);
    return;
  }
  const found: string[] = [];
  let total = 0;
  for (const file of readdirSync(INDEX).sort()) {
    if (!file.endsWith('.txt')) continue;
    const [head, ...lines] = readFileSync(`${INDEX}/${file}`, 'utf8').split('\n');
    // '# first-course PDF p. 42 — book p. 38  |  OCR ...' — the citation, as the book
    // would be cited, and the PDF number after it for page.py's sake.
    const where = (head ?? '').replace(/^# /, '').split('  |  ')[0] ?? file;
    // Searched two lines at a time, because these books set narrow columns and the
    // phrase being hunted lands across a line break as often as not — "11 from 10 is
    // half leg measure less / 2in." A line-at-a-time search answers "nothing" there,
    // which is the one answer this tool must not give wrongly.
    for (let i = 0; i < lines.length; i += 1) {
      const window = `${lines[i]} ${lines[i + 1] ?? ''}`;
      if (!normalise(window).includes(wanted)) continue;
      // Already reported as the tail of the previous window.
      if (i > 0 && normalise(`${lines[i - 1]} ${lines[i]}`).includes(wanted)) continue;
      total += 1;
      if (found.length < INDEX_CAP) found.push(`  ${where}\n    ${window.trim()}`);
    }
  }
  console.log(`\nThe OCR page index — TRIAGE, go and look at the page; its fractions are wrong`);
  console.log('='.repeat(RULE));
  if (total === 0) {
    console.log('\n  Nothing on any indexed page either.\n');
    return;
  }
  console.log();
  for (const f of found) console.log(f);
  console.log(total > INDEX_CAP ? `\n${total} lines, ${INDEX_CAP} shown. Narrow the phrase.\n` : `\n${total} lines.\n`);
}

function table(mod: AnyModule): void {
  const m = mod.exampleMeasures;
  const units = mod.units ?? 'in';
  const len = (v: number): string => formatLength(v, units);

  console.log(`\n${mod.name.toUpperCase()} — interpretation table`);
  console.log('='.repeat(RULE));
  console.log(`${mod.source.bookTitle}, ${mod.source.at}`);
  console.log(`\n${wrap(mod.note, 96, '')}`);
  console.log('\nMeasures, for the draft\'s own worked example:');
  for (const f of mod.fields) {
    console.log(`  ${f.label.padEnd(16)} ${len(m[f.key] ?? Number.NaN).padStart(9)}   ${wrap(f.hint, 68, ' '.repeat(30))}`);
  }
  const complaints = mod.validate(m);
  if (complaints.length > 0) {
    console.log('\n  The example measures do not validate, which is itself a finding:');
    for (const c of complaints) console.log(`    ${c}`);
  }
  console.log('\nDrafting space is y-UP: a coordinate here is as the point table computes it.');

  section('THE POINTS');
  let part = '';
  for (const p of mod.points(m)) {
    if (p.part !== part) {
      part = p.part;
      console.log(`\n--- ${part.toUpperCase()} ${'-'.repeat(Math.max(0, 94 - part.length))}`);
    }
    console.log(`\n  ${p.id.padEnd(3)} (${len(p.at.x).padStart(9)}, ${len(p.at.y).padStart(9)})`);
    console.log(`      book:    ${wrap(p.book, 80, ' '.repeat(15))}`);
    console.log(`      reading: ${wrap(p.reading, 80, ' '.repeat(15))}`);
  }

  if (mod.drawn && mod.drawn.length > 0) {
    section('AGAINST THE ENGRAVING');
    console.log(`\n  ${mod.source.plate ?? 'no plate on file'}\n`);
    if (mod.source.plateUnframed !== undefined) {
      // No frame, so nothing below was measured off the drawing: the "drawn" column is
      // the SOURCE's own stated figures against what the draft builds, and a delta there
      // is a coding fault rather than a question about the plate.
      console.log(`  That plate carries no frame — ${wrap(mod.source.plateUnframed, 80, '  ')}`);
      console.log('  So nothing here is measured off it: "drawn" is what the SOURCE STATES, and a');
      console.log('  delta is a coding fault rather than a question.\n');
    } else {
      console.log('  A delta here is a question, not a failure: CLAUDE.md\'s rule is that an English');
      console.log('  engraving is not evidence for an absolute distance. What it is good for is the');
      console.log('  span that disagrees while its neighbours agree.\n');
    }
    console.log('     span                                        drafted      drawn      delta');
    for (const s of mod.drawn) {
      const got = s.drafted(m);
      const plate = spanPlate(s);
      const delta = got - plate;
      console.log(
        `     ${s.label.padEnd(42)} ${len(got).padStart(9)}  ${len(plate).padStart(9)}  ` +
          `${(delta >= 0 ? '+' : '') + delta.toFixed(2)}`,
      );
    }
  }

  // The trade's crotch-depth check, for the drafts in the trouser catalog: stated at the
  // gate so a shallow curve is a number in front of the tailor, not a review finding.
  const entry = ENTRIES.find((e) => e.key === mod.key);
  if (entry) {
    section('THE CROTCH DIAGONAL');
    const { fly, seat } = crotchDiagonals(entry, m);
    console.log('\n  From the crotch corner along the diagonal that halves it, to where each half of');
    console.log('  the seam crosses — measured as the tailor measures, on the superimposed pieces.');
    console.log('  The drafts\' curves keep coming out shallow (a big figure), and the target is the');
    console.log('  tailor\'s per draft: 1⅜in was the West End\'s seat and CPG Diagram 1\'s fly.\n');
    const d = (x: number | null): string => (x === null ? 'the diagonal never meets it' : len(x));
    console.log(`     fly   ${d(fly)}`);
    console.log(`     seat  ${d(seat)}`);
  }

  if (mod.figures && mod.figures.length > 0) {
    section('WHAT THIS DRAFT DECIDED');
    console.log('\n  Shape figures the book does not settle. Each is a slider in the viewer; `read`');
    console.log('  means it came off the plate and does not get re-checked, `guessed` means it did');
    console.log('  not and does.\n');
    for (const f of mod.figures) {
      console.log(`  ${f.label}`);
      console.log(`      ${f.basis.toUpperCase().padEnd(8)} ${f.value}${f.unit === 'x' ? '×' : f.unit === 'deg' ? '°' : f.unit}   (${f.min} to ${f.max})   key: ${f.key}`);
      console.log(`      ${wrap(f.why, 84, ' '.repeat(6))}`);
    }
  }

  const lapel = mod.lapel?.(m);
  if (lapel) {
    section('THE LAPEL');
    const f = lapelMeasures(lapel);
    console.log('\n  A lapel is the front edge folded back on the crease, so it is described in the');
    console.log('  crease\'s own frame: down from the crease\'s head toward its foot, and square off it.');
    console.log('  Where the point and the notch go is style — see this draft\'s own constants — and');
    console.log('  a width a book states is read that book\'s way in that draft\'s file.\n');
    console.log(`     the crease, foot to head            ${len(f.breakLength).padStart(9)}`);
    console.log(`     the width, square off the crease    ${len(f.width).padStart(9)}   at the point`);
    console.log(`     the point, down from the head       ${len(f.pointDown).padStart(9)}`);
    console.log(`     the notch, square off the crease    ${len(f.notchOff).padStart(9)}`);
    console.log(`     the notch, down from the head       ${len(f.notchDown).padStart(9)}`);
    console.log(`     the top edge, notch to point        ${len(f.topEdge).padStart(9)}`);
    console.log(`     ...sloping                          ${f.topEdgeSlope.toFixed(3).padStart(9)}   ${f.topEdgeSlope >= 0 ? 'down' : 'UP'} per unit of run, point to notch`);
    console.log(`\n     ${f.pointDown > f.notchDown ? 'The point is BELOW the notch: a notched lapel.' : 'The point is ABOVE the notch: a PEAKED lapel.'}`);
    console.log(`     ${lapel.collarTip ? 'It carries a collar tip, so this draft cuts a collar.' : 'No collar tip: this draft cuts no collar.'}`);
  }

  const joins = mod.joins?.(m);
  if (joins) {
    section('THE JOINS');
    console.log('\n  Which pieces are sewn to which, how far they lap, and what the crossing edge does');
    console.log('  at the stitching — 0.0° carries straight on across it. A draft that has not worked');
    console.log('  its corners out says nothing here rather than zero.\n');
    for (const [name, def] of Object.entries(joins)) {
      if (!def) continue;
      const lap = def.overlap ? `lap ${len(def.overlap.by)}, ${len(def.overlap.ontoAllowance)} of it the staying piece's` : 'butted — no allowance worked out';
      const corner = def.breakDeg === undefined ? 'corner not worked out' : `${def.breakDeg.toFixed(2)}° corner`;
      console.log(`     ${name.padEnd(20)} ${def.onto.pieceLabel} + ${def.moving.pieceLabel}   ${corner}`);
      console.log(`     ${' '.repeat(20)} crossing edge: ${def.crossingEdge};  ${lap}`);
    }
  }

  const { pieces } = mod.draft(m);
  section('THE PIECES');
  console.log();
  for (const piece of pieces) console.log(`     ${piece.label}`);

  if (mod.open && mod.open.length > 0) {
    section('OPEN FOR THE TAILOR');
    console.log();
    for (const [i, line] of mod.open.entries()) {
      console.log(`  ${String(i + 1).padStart(2)}. ${wrap(line, 84, ' '.repeat(6))}`);
    }
  }
  console.log(`\nTo correct a reading, edit the point table. ${mod.key}\n`);
}

/**
 * Where each declared figure can actually be built, and where its committed value sits
 * in that window.
 *
 * The question every declared figure raises the moment it is written: what are its `min`
 * and `max`? A slider that throws at one end is worse than no slider, and the range is
 * not a matter of taste — the shaper refuses to build a run whose constraints cannot be
 * met, so a figure's honest range is bounded by the construction around it. The lounge's
 * back shoulder hollow can only be 0.07in to 0.13in, and that narrowness *is* the finding:
 * between two pinned tangents there is only so much depth to spend.
 *
 * Bracketed by bisection outward from the committed value, which assumes the buildable
 * set is one interval containing it. It has been, on every figure so far; a figure whose
 * ends build and whose middle does not would be a shaper bug worth hearing about, not a
 * range worth declaring.
 */
function sweep(mod: AnyModule): void {
  const figures = mod.figures ?? [];
  console.log(`\n${mod.name.toUpperCase()} — where each declared figure will build`);
  console.log('='.repeat(RULE));
  if (figures.length === 0) {
    console.log('\n  Nothing declared. This draft\'s shape is entirely its point table\'s.\n');
    return;
  }
  const builds = (key: string, v: number): boolean => {
    try {
      mod.draft(mod.exampleMeasures, { [key]: v });
      return true;
    } catch {
      return false;
    }
  };
  console.log('\n  A range wider than what builds is a slider that throws; a range much wider than');
  console.log('  what the construction allows is a figure pretending to be freer than it is.\n');
  for (const f of figures) {
    if (!builds(f.key, f.value)) {
      console.log(`  ${f.label}: the COMMITTED value ${f.value} does not build — the draft is broken at rest.`);
      continue;
    }
    // Outward bisection: the last value that builds, in each direction.
    const edge = (toward: number): number => {
      let good = f.value;
      let bad = toward;
      if (builds(f.key, bad)) return bad;
      for (let i = 0; i < 24; i += 1) {
        const mid = (good + bad) / 2;
        if (builds(f.key, mid)) good = mid;
        else bad = mid;
      }
      return good;
    };
    const lo = edge(f.min);
    const hi = edge(f.max);
    const unit = f.unit === 'deg' ? '°' : f.unit === 'x' ? '×' : '″';
    const tight = (v: number): string => v.toFixed(f.step < 0.1 ? 3 : 2);
    const declaredWider = lo > f.min + f.step / 2 || hi < f.max - f.step / 2;
    console.log(`  ${f.label}  (${f.key})`);
    console.log(
      `      builds ${tight(lo)}${unit} .. ${tight(hi)}${unit}   declared ${f.min}${unit} .. ${f.max}${unit}` +
        `   committed ${f.value}${unit}`,
    );
    if (declaredWider) {
      console.log('      ^ the declared range runs past what builds — narrow it, or the slider throws');
    }
    const span = hi - lo;
    if (span > 0) {
      const at = ((f.value - lo) / span) * 100;
      console.log(`      the committed value sits ${at.toFixed(0)}% along that window`);
    }
  }
  console.log();
}

// ---------------------------------------------------------------------------

if (args[0] === '--list' || args.length === 0) {
  listKeys();
  if (args.length === 0) console.log('Give a key, or --grep "<phrase>" to search every book.\n');
} else if (args[0] === '--grep') {
  const needle = args.slice(1).join(' ');
  if (needle === '') {
    console.log('--grep wants a phrase: npm run draft:table -- --grep "1/6"');
  } else {
    grep(needle);
  }
} else {
  const mod = modules.find((x) => x.key === args[0]);
  if (!mod) {
    console.log(`\nNo draft keyed "${args[0]}".`);
    listKeys();
  } else if (args.includes('--sweep')) {
    sweep(mod);
  } else {
    table(mod);
  }
}
