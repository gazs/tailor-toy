/**
 * The anatomy check: what each trouser draft actually gives the body — and, at the
 * bottom, each coat.
 *
 * Every other check here is a check against the *book*. This one is a check
 * against the *figure* — the quantities the anatomy chapters talk about, measured
 * off the finished sewing lines of every trouser draft in the repo, so the twelve
 * can be read down one column and an outlier can be seen for what it is.
 *
 * What it measures, and why each one is anatomy rather than style:
 *
 *  - **girth at the seat line.** MTOC p. 38 and First Course p. 7 both say the
 *    seat is measured *"about 3in above the fork"*, held loosely. So the finished
 *    garment at 3in above its own fork line is directly comparable with the
 *    measure the customer was taken with, and the difference is the wearing ease
 *    over the widest part of the figure.
 *  - **girth at the fork line**, which is not a body girth — it includes both
 *    forks, which wrap under — but is the widest place the pattern has, and the
 *    books state its share ("half seat plus 2½ins.") outright.
 *  - **the crotch seam**, front and back, from waist to fork along the sewn line.
 *    This is the length that has to go round the body between the legs; a seat
 *    seam that cuts in is one where this run is too short or too straight.
 *  - **the seat angle**, as the lean of the back seam off the vertical. MTOC Ch IV
 *    p. 26: seat angle is *"the increased length given over the seat when the
 *    angle of the body is acute"* — the length bought for sitting and bending.
 *
 * Girths are of the **sewing lines**, so they are the finished garment and not the
 * cloth: `sewingLine` takes each stretch in by the allowance that stretch carries,
 * which is the only bookkeeping that works across books that draft cut lines and a
 * book that drafts net.
 *
 *   npx vite-node scripts/anatomy.ts
 */

import { runLength } from '../src/geom/arclen';
import { closestOnPath } from '../src/geom/intersect';
import { deviationFromChord, flatten } from '../src/geom/path';
import type { Point } from '../src/geom/types';
import { sewingLine } from '../src/draft/allowances';
import { HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG } from '../src/draft/muller/block';
import { JACKET_EXAMPLE_MEASURES } from '../src/draft/jacketMeasures';
import { ENTRIES as COATS, OUTLINE_COATS, pairLength, type CoatEntry } from '../src/draft/coatCatalog';
import { lapelMeasures } from '../src/draft/lapel';
import { coatGirth } from '../src/draft/coatGirth';

// The drafts, the per-family figures and the measures mapping all live in
// `trouserCatalog.ts`, because the compare view needs the same list.
import { COMMON, ENTRIES, crotchDiagonals, figure, type Built, type Entry, type Joins } from '../src/draft/trouserCatalog';

// ---------------------------------------------------------------------------
// MEASURING
// ---------------------------------------------------------------------------

/**
 * The polyline of a piece's finished edge, in drafting space (y up).
 *
 * The rings come back flipped into world space, so the y sign goes back; nothing
 * else about the shape changes and every height below can be read the way the
 * book's own diagram reads it.
 */
function outline(ring: Built['rings'][string]): Point[] {
  return flatten(sewingLine(ring)).map((p) => ({ x: p.x, y: -p.y }));
}

/**
 * How much cloth a piece has at one height, counting a dart as the hole it is.
 *
 * A scanline with even-odd filling: sort the crossings and add up alternate
 * intervals. Taking `max − min` instead would count a fish dart's lens as cloth,
 * which is exactly the width the tailor sews away.
 */
function widthAt(poly: readonly Point[], y: number): number {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
    }
  }
  xs.sort((p, q) => p - q);
  let w = 0;
  for (let i = 0; i + 1 < xs.length; i += 2) w += xs[i + 1]! - xs[i]!;
  return w;
}

/**
 * The finished edge's own corner, given where the draft puts the cut one.
 *
 * The sewing corner is set in from the drafted corner by one allowance along each of
 * the two edges that meet there, so the nearest point of the sewing line is it. Asking
 * for the topside's highest point instead reads the side-seam corner on any draft whose
 * waist edge rises toward the side, which all four Müller drafts' do; asking at the
 * centre front's own x misses the piece altogether, the fly edge having moved in too.
 *
 * `closestOnPath` and not a scan of the flattened polyline's vertices: point-to-segment
 * against the real edge, which is the repo's standing rule for this (a nearest-vertex
 * probe lies worst exactly where the geometry is simplest, and a waist edge is a
 * straight run). The ring is in world space, so the point goes in flipped and the
 * answer comes back flipped.
 */
function sewingCornerNear(ring: Built['rings'][string], to: Point): Point {
  const found = closestOnPath(sewingLine(ring), { x: to.x, y: -to.y }).point;
  return { x: found.x, y: -found.y };
}

/** How far a seam's chord leans off the vertical, in degrees — the seat angle. */
function leanDeg(from: Point, to: Point): number {
  return (Math.atan2(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 180) / Math.PI;
}

function n(x: number): string {
  return x.toFixed(2).padStart(7);
}

interface Row {
  readonly e: Entry;
  readonly seat: number;
  readonly waist: number;
  readonly bodyrise: number;
  readonly frontTop: number;
  readonly backTop: number;
  readonly atFork: number;
  readonly atSeat: number;
  readonly atSeatPlus3: number;
  readonly frontRise: number;
  readonly backRise: number;
  readonly frontLean: number;
  readonly backLean: number;
  readonly topsideAtFork: number;
  readonly undersideAtFork: number;
  readonly topsideAtSeat: number;
  readonly undersideAtSeat: number;
  readonly finishedTop: number;
  readonly frontBow: number;
  readonly backBow: number;
  readonly flyDiag: number | null;
  readonly seatDiag: number | null;
}

function measure(e: Entry, m: any): Row {
  // The one place the per-draft types are erased. Every draft's point ids are its own
  // union, so a list of thirteen has no common parameter to be generic over; the rows
  // above hand back their module's real exports and the narrowing happens here.
  const built = e.build(m) as Built;
  const joins = e.joins as Joins;
  const { points, seams } = built;
  const topside = built.rings['topside']!;
  const topsidePoly = outline(topside);
  const undersidePoly = outline(built.rings['underside']!);

  // The join geometry is in drafting space (y up) — the flip into the world happens
  // later, in `trouserModule.ts` — and `outline` has already put the rings back into
  // it, so the two are comparable without another sign anywhere.
  const forks = joins.inseamEdges(points, seams);
  const forkY = forks.onto.start.y;

  const fly = joins.flySeamEdge(points, seams);
  const seat = joins.seatSeamEdge(points, seams);
  const flyTop = fly.start;
  const seatTop = seat.start;

  // 3in on the English books' own instruction — MTOC p. 38, "the seat measure must be
  // taken about 3in or 4in above the level of the fork"; First Course p. 7 says the same.
  //
  // Müller's own hipline is `1/10 of ½ Hg + 3` above the crotch line, which at size 50 is
  // **8.1 cm = 3.19in** — the two systems put their girth measure at the same height above
  // the fork, independently. So the station below is each system's own, and the two are
  // directly comparable. The 3 is `block.ts`'s constant and not a literal: that file
  // records what happened last time this figure had two copies.
  const up = e.family === 'muller' ? m.hip / 20 + HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG : 3;

  // Each piece at each height, once. The girths are these doubled — reaching them by a
  // second route would let the two tables below disagree about one figure.
  const topsideAtFork = widthAt(topsidePoly, forkY);
  const undersideAtFork = widthAt(undersidePoly, forkY);
  const topsideAtSeat = widthAt(topsidePoly, forkY + up);
  const undersideAtSeat = widthAt(undersidePoly, forkY + up);

  const { seat: seatMeasure, waist, bodyrise } = figure(e.family, m);
  const diagonals = crotchDiagonals(e, m);

  return {
    e,
    seat: seatMeasure,
    waist,
    bodyrise,
    frontTop: flyTop.y - forkY,
    backTop: seatTop.y - forkY,
    atFork: 2 * (topsideAtFork + undersideAtFork),
    atSeat: 2 * (topsideAtSeat + undersideAtSeat),
    atSeatPlus3: 2 * (widthAt(topsidePoly, forkY + 2 * up) + widthAt(undersidePoly, forkY + 2 * up)),
    frontRise: runLength(fly.start, fly.segments),
    backRise: runLength(seat.start, seat.segments),
    frontLean: leanDeg(flyTop, forks.onto.start),
    backLean: leanDeg(seatTop, forks.moving.start),
    topsideAtFork,
    undersideAtFork,
    topsideAtSeat,
    undersideAtSeat,
    // The top of the finished garment at the centre front: the waist edge's own sewing
    // line at the fly corner, plus a separate band where there is one.
    finishedTop: sewingCornerNear(topside, flyTop).y - forkY + e.band,
    // How far each half of the crotch seam stands off the straight line between its
    // ends. A crotch run that is too straight is one that cuts in.
    frontBow: deviationFromChord(fly.start, fly.segments),
    backBow: deviationFromChord(seat.start, seat.segments),
    flyDiag: diagonals.fly,
    seatDiag: diagonals.seat,
  };
}

// ---------------------------------------------------------------------------
// THE TABLES
// ---------------------------------------------------------------------------

function report(title: string, rows: readonly Row[]): void {
  console.log(`\n${'='.repeat(96)}\n${title}\n${'='.repeat(96)}`);

  console.log('\nGIRTH OF THE FINISHED GARMENT, against the measure it was drafted from');
  console.log('  seat line = 3in above the fork (MTOC p. 38, First Course p. 7); for Müller, its own');
  console.log('  hipline, 1/10 of ½ Hg + 3 = 8.1cm = 3.19in above the crotch — the same height.');
  console.log('  ease is what the garment has over the body measure, which was itself taken loosely.');
  console.log('  READ IT AGAINST THE BENCHMARK ABOVE: this is a horizontal scanline, and Müller\'s own');
  console.log('  A + B takes the back perpendicular to the centre back, which reads 1.6–1.9cm less.\n');
  console.log('  draft              unit    seat   @fork  @seat    ease  ease%   +3in    ease   waist  waist%');
  for (const r of rows) {
    console.log(
      `  ${r.e.name.padEnd(18)} ${r.e.unit}  ${n(r.seat)} ${n(r.atFork)} ${n(r.atSeat)} ${n(r.atSeat - r.seat)} ` +
        `${n((100 * (r.atSeat - r.seat)) / r.seat)} ${n(r.atSeatPlus3)} ${n(r.atSeatPlus3 - r.seat)} ` +
        `${n(r.waist)} ${n((100 * r.waist) / r.seat)}`,
    );
  }

  console.log('\nFRONT AND BACK — one half of the garment, at two heights');
  console.log('  the seat is behind the side seam, so the underside should carry the larger share.\n');
  console.log('  draft              ---- at the fork ----   --- at the seat line ---');
  console.log('                     topside under  front%   topside under  front%');
  for (const r of rows) {
    const f = r.topsideAtFork + r.undersideAtFork;
    const s = r.topsideAtSeat + r.undersideAtSeat;
    console.log(
      `  ${r.e.name.padEnd(18)} ${n(r.topsideAtFork)} ${n(r.undersideAtFork)} ${n((100 * r.topsideAtFork) / f)}   ` +
        `${n(r.topsideAtSeat)} ${n(r.undersideAtSeat)} ${n((100 * r.topsideAtSeat) / s)}`,
    );
  }

  console.log('\nTHE CROTCH SEAM — waist to fork along the drafted seam, and its lean off the vertical');
  console.log('  the run that has to reach round the body between the legs. Too short or too');
  console.log('  straight and it cuts in; the lean is the seat angle, the length bought for sitting.\n');
  console.log('  draft               rise   front    back   total  /rise   front°   back°  frontBow backBow  forkExt');
  for (const r of rows) {
    const total = r.frontRise + r.backRise;
    // What the pattern has forward of the front line and behind the back line at the
    // fork, taken as the width the garment loses between the fork and the seat line.
    const forkExt = (r.atFork - r.atSeat) / 2;
    console.log(
      `  ${r.e.name.padEnd(18)} ${n(r.bodyrise)} ${n(r.frontRise)} ${n(r.backRise)} ${n(total)} ` +
        `${n(total / r.bodyrise)} ${n(r.frontLean)} ${n(r.backLean)} ${n(r.frontBow)} ${n(r.backBow)} ${n(forkExt)}`,
    );
  }

  console.log('\nTHE CROTCH DIAGONAL — the trade\'s depth check, from the crotch corner along the');
  console.log('  diagonal that halves it, to where each half of the seam crosses. The drafts\' curves');
  console.log('  kept coming out shallow and the tailor caught each one with this measurement; a big');
  console.log('  figure is a seam standing far off the corner, which cuts in when worn. Judged by the');
  console.log('  tailor per draft — 1 3/8in was the West End\'s seat figure and Diagram 1\'s fly figure.\n');
  console.log('  draft              unit     fly    seat');
  for (const r of rows) {
    const d = (x: number | null): string => (x === null ? '      —' : n(x));
    console.log(`  ${r.e.name.padEnd(18)} ${r.e.unit}  ${d(r.flyDiag)} ${d(r.seatDiag)}`);
  }

  console.log('\nTHE RISE — does the garment reach the waist the side-seam measure was taken to?');
  console.log('  "finished" is the top of the sewing line plus any separate waistband. The side seam');
  console.log('  is measured 1½in–2in above the waist hollow (First Course p. 7), so the rise is');
  console.log('  expected to land on the body rise and not below it.\n');
  console.log('  draft               rise   front    back  band  finished    diff');
  for (const r of rows) {
    console.log(
      `  ${r.e.name.padEnd(18)} ${n(r.bodyrise)} ${n(r.frontTop)} ${n(r.backTop)} ${n(r.e.band)} ` +
        `${n(r.finishedTop)} ${n(r.finishedTop - r.bodyrise)}`,
    );
  }
  console.log();
}

// ---------------------------------------------------------------------------
// THE BENCHMARK
// ---------------------------------------------------------------------------

/**
 * The only stated wearing-ease figures in any book here, and the reason this script can
 * say "excessive" rather than only "different".
 *
 * Müller works its own hip verification in each of the four chapters — *"measure the
 * hipline (A) on the front trouser pattern and the perpendicular line (B) on the back
 * trouser pattern. Add both measurements and deduct ½ of the hip girth. The remaining
 * amount is the fullness (wearing ease) included in the pattern."* — and glosses two of
 * the four: the dart block is *"average measurements for trousers with a slim fit made
 * from non-stretch fabric"*, and the no-dart block *"use a stretch fabric for less than
 * 1.5 cm wearing ease"*. Neither English book states an ease figure anywhere.
 *
 * `test/draft/mullerHipVerification.test.ts` pins the drafts against the printed pairs.
 */
console.log(`\n${'='.repeat(96)}\nTHE BENCHMARK — the wearing ease Müller states at the hipline, and what it calls it\n${'='.repeat(96)}\n`);
const MULLER_EASE = [
  ['no dart', 3.6, 'the book: "use a stretch fabric for less than 1.5 cm"'],
  ['dart', 6.6, 'the book: "a slim fit made from non-stretch fabric"'],
  ['one pleat', 8.6, ''],
  ['two pleat', 14.4, 'the extra over one pleat is "the fullness required for the fall of the pleats"'],
] as const;
for (const [name, ease, gloss] of MULLER_EASE) {
  console.log(`  ${name.padEnd(11)}${n(ease)} cm  = ${n(ease / 2.54)} in   ${gloss}`);
}
console.log('\n  Measured horizontally, as the tables below do, each of the four reads 1.6–1.9cm');
console.log('  (0.63–0.74in) more than the book\'s own figure — the whole of the difference being');
console.log('  the back convention. So subtract about ¾in from an English draft\'s ease before');
console.log('  setting it beside these.');

report('EACH DRAFT ON ITS OWN BOOK\'S WORKED EXAMPLE', ENTRIES.map((e) => measure(e, e.example)));

for (const family of ['trouser', 'breeches', 'muller'] as const) {
  const drafts = ENTRIES.filter((e) => e.family === family && e.proportionate);
  if (drafts.length < 2) continue;
  report(
    `LIKE FOR LIKE — every ${family} draft on one figure`,
    drafts.map((e) => measure(e, COMMON[family])),
  );
}

// ---------------------------------------------------------------------------
// THE COATS
// ---------------------------------------------------------------------------

/**
 * The same question, one garment up: what each coat draft gives the body. Read off
 * `coatCatalog.ts`, which is where a coat's armhole edges, seam pairs and chest line
 * are named.
 *
 *  - **girth at the chest**: the frame between the centre back and the centre front,
 *    plus or minus what the paper does there (Müller's stated gaps, the West End's
 *    drape) — the way every book's own check takes it, the armhole counted as the
 *    sleeve will fill it. Müller's rows answer with the book's own step-12 check,
 *    `mullerJacketEase`, which its chapter prints the figures for.
 *  - **girth at the waist**: a scanline across every body piece's sewing line between
 *    the two centres, darts counted as the holes they are and paper gaps as nothing —
 *    the suppression is the whole point of the waist. Ease is over the measure given.
 *  - **the armhole**, walked over its two or three edges, and its back share: the
 *    length a sleeve has to be drafted to, and the split the sleeve chapters divide
 *    it at.
 *  - **the shoulder**, the back's, for the scale.
 *  - **the lapel**, `lapelMeasures`' six numbers — `docs/mistakes.md` §50 is a defect
 *    that sat in this table unread for the whole of a draft.
 *  - **what is open**: every allowance, corner or reverse bend the catalog carries
 *    with no sentence from the book behind it. This is the tailor's list.
 */

interface CoatRow {
  readonly e: CoatEntry;
  readonly chest: number;
  readonly waist: number;
  readonly atChest: number;
  readonly atWaist: number;
  readonly hip: number;
  /** NaN where the draft draws no hip line. */
  readonly atHip: number;
  readonly armhole: number;
  readonly backShare: number;
  readonly shoulder: number;
  readonly lapel: ReturnType<typeof lapelMeasures> | null;
}

function measureCoat(e: CoatEntry, m: any): CoatRow {
  const g = coatGirth(e, m);
  const { built, body } = g;
  const edges = e.armhole.map((name) => pairLength(built.edges, name));
  const armhole = edges.reduce((a, b) => a + b, 0);
  // The back's share is its own edge; on a three-piece body the sidebody's underarm is
  // neither, and is split evenly here for want of a pitch mark.
  const backShare = (edges[0]! + (edges.length === 3 ? edges[1]! / 2 : 0)) / armhole;
  const shoulderEdge = built.edges['back shoulder'];
  return {
    e,
    chest: body.chest,
    waist: body.waist,
    atChest: g.atChest * 2,
    atWaist: g.at(g.waistY) * 2,
    hip: body.hip,
    atHip: g.hipY === undefined ? Number.NaN : g.at(g.hipY) * 2,
    armhole,
    backShare,
    shoulder: shoulderEdge ? pairLength(built.edges, 'back shoulder') : Number.NaN,
    lapel: built.lapel ? lapelMeasures(built.lapel) : null,
  };
}

function reportCoats(title: string, rows: readonly CoatRow[]): void {
  console.log(`\n${'='.repeat(96)}\n${title}\n${'='.repeat(96)}`);
  console.log('\nGIRTH OF THE FINISHED COAT, against the measure it was drafted from');
  console.log('  chest: the frame between the centres, corrected for paper gaps and drape, less the turnings of');
  console.log('  the seams that cross it (Müller\'s rows are its step-12 check). waist and hip: a scanline over every');
  console.log('  body piece\'s sewing line between the centres, darts as holes (a dart only marked on the piece');
  console.log('  included), paper as nothing, on the hip or seat line the draft draws. All net of seams.');
  console.log('  The hacking jacket\'s seat line crosses its vents, whose laps it counts as girth.\n');
  console.log('  draft                 unit   chest  @chest    ease   waist  @waist    ease     hip    @hip    ease');
  const dash = '      —';
  const v = (x: number): string => (Number.isNaN(x) ? dash : n(x));
  for (const r of rows) {
    console.log(
      `  ${r.e.name.padEnd(21)} ${r.e.unit}   ${n(r.chest)} ${n(r.atChest)} ${n(r.atChest - r.chest)} ${v(r.waist)} ${n(r.atWaist)} ${v(r.atWaist - r.waist)} ${v(r.hip)} ${v(r.atHip)} ${v(r.atHip - r.hip)}`,
    );
  }
  console.log('\nTHE SHAPE — the finished coat\'s own outline');
  console.log('  chest − waist is how far the coat comes in, hip − waist how far it goes out again: take in');
  console.log('  the waist and a jacket becomes an hourglass, cut it loose and it has less shape. Müller\'s own');
  console.log('  ease ranges, p. 10 and p. 85, on the half girth: chest 5.5–6.5 cm slim, 6.5–8.0 normal,');
  console.log('  8.0–9.5 loose; hip 4–5 cm. Doubled below, for the full girth.\n');
  console.log('  draft                 unit  chest−waist  hip−waist  ease: chest  waist    hip');
  for (const r of rows) {
    console.log(
      `  ${r.e.name.padEnd(21)} ${r.e.unit}      ${n(r.atChest - r.atWaist)}    ${v(r.atHip - r.atWaist)}       ${n(r.atChest - r.chest)} ${v(r.atWaist - r.waist)} ${v(r.atHip - r.hip)}`,
    );
  }
  console.log('  Müller range, full    in                               slim ' + n(11 / 2.54) + '–' + n(13 / 2.54).trim() + ', normal –' + n(16 / 2.54).trim() + ', loose –' + n(19 / 2.54).trim() + '; hip ' + n(8 / 2.54).trim() + '–' + n(10 / 2.54).trim());
  console.log('\nTHE ARMHOLE — its edges walked end to end, and the back\'s share of it; the shoulder for scale');
  console.log('  the length a sleeve is drafted to. The share is the back scye plus half of any sidebody');
  console.log('  stretch — the pitch marks are the sleeve chapters\' business, not the catalog\'s.\n');
  console.log('  draft                 unit  armhole  back%  shoulder  pieces');
  for (const r of rows) {
    console.log(`  ${r.e.name.padEnd(21)} ${r.e.unit}  ${n(r.armhole)} ${n(r.backShare * 100)} ${n(r.shoulder)}       ${r.e.pieces}`);
  }
  console.log('\nTHE LAPEL — lapel.ts\'s six numbers, measured in the crease\'s own frame');
  console.log('  width square off the crease; point and notch DOWN the crease from its head; the top');
  console.log('  edge\'s slope signed, positive = notched, negative = peaked, zero = level.\n');
  console.log('  draft                 unit   break   width  pointDn notchOff notchDn  topEdge   slope');
  for (const r of rows) {
    if (r.lapel === null) {
      console.log(`  ${r.e.name.padEnd(21)} ${r.e.unit}   (no lapel: ${typeof r.e.lapel === 'object' ? r.e.lapel.none : ''})`);
      continue;
    }
    const l = r.lapel;
    console.log(
      `  ${r.e.name.padEnd(21)} ${r.e.unit}  ${n(l.breakLength)} ${n(l.width)} ${n(l.pointDown)} ${n(l.notchOff)} ${n(l.notchDown)} ${n(l.topEdge)} ${n(l.topEdgeSlope)}`,
    );
  }
  console.log();
}

reportCoats('EACH COAT ON ITS OWN BOOK\'S WORKED EXAMPLE', COATS.map((e) => measureCoat(e, e.example)));
reportCoats(
  'LIKE FOR LIKE — every coat that takes jacketMeasures.ts, on Diagram 15\'s figure',
  COATS.filter((e) => e.sharedMeasures).flatMap((e) => {
    try {
      return [measureCoat(e, JACKET_EXAMPLE_MEASURES)];
    } catch (err) {
      // A draft that will not build on the shared figure is itself a finding.
      console.log(`  ${e.name}: does not build on this figure — ${(err as Error).message}`);
      return [];
    }
  }),
);

console.log(`\n${'='.repeat(96)}\nWHAT THE COAT CATALOG LEAVES OPEN — figures written down as measured, with no sentence from the book\n${'='.repeat(96)}\n`);
for (const e of COATS) {
  const lines = [
    ...e.pairs.filter((p) => p.why.startsWith('open')).map((p) => `${p.a} / ${p.b}: ${p.allow}${e.unit} — ${p.why}`),
    ...e.breaks.filter((b) => b.why.startsWith('open')).map((b) => `${b.join}: ${b.deg}° — ${b.why}`),
    ...Object.entries(e.inflects ?? {}).map(([edge, why]) => `${edge} — ${why}`),
  ];
  if (lines.length === 0) continue;
  console.log(`  ${e.name}`);
  for (const line of lines) console.log(`    ${line}`);
}
console.log();

console.log('Coat outlines awaiting seam measurements');
for (const coat of OUTLINE_COATS) console.log('  ' + coat.key + ' — ' + coat.pieces.join(', '));
