/**
 * **Lay the tailor's armhole shaper on every jacket scye in the repo, and report.**
 *
 * The tailor's rule is that a jacket armscye is drawn with portions of that ruler's curve.
 * Before any of them is redrawn that way, this says what each one *already* is in the
 * ruler's own coordinates: which stretch of the shaper it corresponds to, at what scale, and
 * how far it strays from it.
 *
 * The match is a fit and fitting is not how a shaper is placed — `src/draft/armholeRuler.ts`
 * says so at length. It is here so the portions can be chosen with the disagreement in front
 * of you rather than guessed, and so a draft whose scye is not the ruler's shape at all shows
 * up as a number.
 *
 *   npx vite-node scripts/armhole-ruler.ts
 *   npx vite-node scripts/armhole-ruler.ts --draw <draft> <edge> <from> <to> [flip]
 *
 * `--draw` is the second half of the job: one edge as it is drafted and as the shaper would draw
 * it, over each other, whole and with the underarm magnified, written beside this script as an
 * SVG. The portion is given rather than searched, because choosing it is the tailor's to do —
 * the sweep says what the choices cost and this says what one of them looks like.
 */

import {
  RULER_LENGTH,
  RULER_UNDERARM,
  TIGHTEST,
  arcAfterPortion,
  matchBothFaces,
  matchGarment,
  measureRun,
  placePortion,
  rulerPortion,
} from '../src/draft/armholeRuler';
import { writeFileSync } from 'node:fs';
import { resample, sample } from '../src/draft/plateTrace';
import { runStart } from '../src/draft/seams';
import type { Point } from '../src/geom/types';

import { JACKET_EXAMPLE_MEASURES, FC_JACKET_EXAMPLE_MEASURES } from '../src/draft/jacketMeasures';
import { draftJacket } from '../src/draft/mtoc/loungeJacket';
import * as mtocSeams from '../src/draft/mtoc/loungeJacketSeams';
import { draftFcJacket } from '../src/draft/firstCourse/loungeJacket';
import * as fcSeams from '../src/draft/firstCourse/loungeJacketSeams';
import { draftLabJacket } from '../src/draft/lab/loungeJacket';
import * as labSeams from '../src/draft/lab/loungeJacketSeams';
import { draftMorningCoat } from '../src/draft/mtoc/morningCoat';
import * as mcSeams from '../src/draft/mtoc/morningCoatSeams';
import { draftMullerJacket } from '../src/draft/muller/basicJacket';
import * as muSeams from '../src/draft/muller/jacketSeams';

/** The repo's scripts declare what they use of node rather than depending on its types. */
declare const process: { argv: readonly string[]; exit(code: number): never };

interface Edge {
  readonly label: string;
  readonly points: readonly Point[];
}

/** A run of segments walked as a polyline, in inches — Müller's draft is in centimeters. */
const walk = (start: Point, segments: readonly { kind: string }[], perInch = 1): Point[] =>
  sample(segments as never, start).map((p) => ({ x: p.x / perInch, y: p.y / perInch }));

const drafts: { name: string; body: string; edges: Edge[] }[] = [];

{
  const { points: p } = draftJacket(JACKET_EXAMPLE_MEASURES);
  const back = mtocSeams.backScye(p);
  const front = mtocSeams.frontScye(p);
  drafts.push({
    name: 'mtoc-lounge-jacket  (and reefer, hacking, dinner, blazer)',
    body: 'back + forepart, under-arm dart',
    edges: [
      { label: 'back scye   16 → 13 → 17', points: walk(runStart(p, back.from), back.segments) },
      { label: 'front scye  18 → …  → 17', points: walk(runStart(p, front.from), front.segments) },
    ],
  });
}

{
  const { points: p } = draftFcJacket(FC_JACKET_EXAMPLE_MEASURES);
  const back = fcSeams.backScye(p);
  const front = fcSeams.frontScye(p);
  drafts.push({
    name: 'first-course-lounge-jacket',
    body: 'back + forepart, under-arm dart',
    edges: [
      { label: 'back scye   12 → 13', points: walk(runStart(p, back.from), back.segments) },
      { label: 'front scye', points: walk(runStart(p, front.from), front.segments) },
    ],
  });
}

{
  const { points: p } = draftLabJacket();
  const edges = labSeams.labJacketEdges(p);
  drafts.push({
    name: 'lab-lounge-jacket',
    body: 'back + sidebody + forepart — the ruler’s own three labels',
    edges: [
      { label: 'back scye     13 → 10 → S', points: sample(edges['back scye']!.segments, edges['back scye']!.start) },
      { label: 'sidebody scye S → 39', points: sample(edges['sidebody scye']!.segments, edges['sidebody scye']!.start) },
      { label: 'front scye    30 → 21 → 39', points: sample(edges['front scye']!.segments, edges['front scye']!.start) },
    ],
  });
}

{
  const { points: p } = draftMorningCoat();
  const back = mcSeams.backScye(p);
  const side = mcSeams.sidebodyScye(p);
  const front = mcSeams.frontScye(p);
  drafts.push({
    name: 'mtoc-morning-coat',
    body: 'back + sidebody + forepart, with a drafted gap at each of two seams',
    edges: [
      { label: 'back scye     15 → N', points: walk(runStart(p, back.from), back.segments) },
      { label: 'sidebody scye NX → SB', points: walk(runStart(p, side.from), side.segments) },
      { label: 'front scye    25 → SH → …', points: walk(runStart(p, front.from), front.segments) },
    ],
  });
}

{
  const { points: p } = draftMullerJacket();
  const back = muSeams.backScye(p);
  const side = muSeams.sidePanelScye(p);
  const front = muSeams.frontScye(p);
  drafts.push({
    name: 'muller-basic-jacket  (and two-button, three-button)',
    body: 'back + side panel + front — cm, converted to inches to compare',
    edges: [
      { label: 'back scye', points: walk(runStart(p, back.from), back.segments, 2.54) },
      { label: 'side panel scye', points: sample(side.segments, side.start).map((q) => ({ x: q.x / 2.54, y: q.y / 2.54 })) },
      { label: 'front scye', points: walk(runStart(p, front.from), front.segments, 2.54) },
    ],
  });
}

// -- one edge, drafted and drawn with the shaper ---------------------------------------

if (process.argv.includes('--draw')) {
  const [key, edge, from, to, flip] = process.argv.slice(process.argv.indexOf('--draw') + 1);
  const d = drafts.find((x) => x.name.startsWith(key ?? ''));
  const e = d === undefined ? undefined : d.edges.find((x) => x.label.includes(edge ?? ''));
  if (d === undefined || e === undefined) {
    console.log('--draw <draft> <edge> <from> <to> [flip]; drafts:', drafts.map((x) => x.name.split(' ')[0]).join(', '));
    process.exit(1);
  }
  const before = e.points;
  const a = before[0]!;
  const b = before[before.length - 1]!;
  const { points: after, scale } = placePortion(Number(from), Number(to), a, b, flip === 'flip');
  const mB = measureRun(before);
  const mA = measureRun(after);
  const bf = resample(before, 400);
  const af = resample(after, 400);
  let worst = 0;
  let worstAt = 0;
  for (let i = 0; i < 400; i++) {
    const off = Math.hypot(af[i]!.x - bf[i]!.x, af[i]!.y - bf[i]!.y);
    if (off > worst) { worst = off; worstAt = i / 399; }
  }
  // Bearings read over a fifth of an inch of run, which is long enough not to read the
  // sampler and short enough to be the end rather than the neighbourhood.
  const bear = (v: readonly Point[], end: 'start' | 'end'): number => {
    const w = resample(v, 400);
    const [q, r] = end === 'start' ? [w[0]!, w[10]!] : [w[389]!, w[399]!];
    return (Math.atan2(r.y - q.y, r.x - q.x) * 180) / Math.PI;
  };
  console.log(`${d.name} — ${e.label}`);
  console.log(`  portion  ${from} → ${to}${flip === 'flip' ? ', shaper turned over' : ''}, scale ${scale.toFixed(3)}`);
  console.log(`  length   ${mB.length.toFixed(2)}in → ${mA.length.toFixed(2)}in`);
  console.log(`  turn     ${mB.turnDeg.toFixed(1)}° → ${mA.turnDeg.toFixed(1)}°`);
  console.log(`  tightest ${(1 / mB.kappaMax).toFixed(2)}in radius → ${(1 / mA.kappaMax).toFixed(2)}in`);
  console.log(`  leaves   ${bear(before, 'start').toFixed(1)}° → ${bear(after, 'start').toFixed(1)}°`);
  console.log(`  arrives  ${bear(before, 'end').toFixed(1)}° → ${bear(after, 'end').toFixed(1)}°`);
  console.log(`  apart    ${worst.toFixed(3)}in at worst, ${(worstAt * 100).toFixed(0)}% along`);

  // The last `inches` of a run, measured along it — not the last so-many points, which on two
  // runs sampled differently is two different lengths of edge.
  const near = (v: readonly Point[], inches: number): Point[] => {
    let acc = 0;
    for (let i = v.length - 1; i > 0; i--) {
      acc += Math.hypot(v[i]!.x - v[i - 1]!.x, v[i]!.y - v[i - 1]!.y);
      if (acc >= inches) return [...v.slice(i)];
    }
    return [...v];
  };
  const panel = (runs: Point[][], marks: [Point, string][], px: number, ox: number): string => {
    const all = runs.flat();
    const cx = (Math.min(...all.map((q) => q.x)) + Math.max(...all.map((q) => q.x))) / 2;
    const cy = (Math.min(...all.map((q) => q.y)) + Math.max(...all.map((q) => q.y))) / 2;
    const X = (q: Point): string => (ox + 190 + (q.x - cx) * px).toFixed(2);
    const Y = (q: Point): string => (555 - (q.y - cy) * px).toFixed(2);
    const path = (v: Point[]): string =>
      v.filter((_, i) => i % 3 === 0 || i === v.length - 1).map((q, i) => `${i ? 'L' : 'M'}${X(q)} ${Y(q)}`).join(' ');
    return (
      `<path d="${path(runs[0]!)}" fill="none" stroke="#c33" stroke-width="3" stroke-dasharray="9 7"/>` +
      `<path d="${path(runs[1]!)}" fill="none" stroke="#1a4fa0" stroke-width="3"/>` +
      marks.map(([q, id]) => `<circle cx="${X(q)}" cy="${Y(q)}" r="4" fill="#111"/><text x="${+X(q) + 11}" y="${+Y(q) + 5}" font-family="ui-monospace,monospace" font-size="17">${id}</text>`).join('')
    );
  };
  const t = (x: number, y: number, fill: string, str: string): string =>
    `<text x="${x}" y="${y}" font-family="ui-monospace,monospace" font-size="17" fill="${fill}">${str}</text>`;
  const out = new URL('armhole-before-after.svg', import.meta.url).pathname;
  writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="980" height="980" viewBox="0 0 980 980">
<rect width="100%" height="100%" fill="#fff"/>
${t(30, 46, '#111', `${d.name.split(' ')[0]} — ${e.label}`)}
${t(30, 76, '#c33', 'before, as drafted')}
${t(30, 102, '#1a4fa0', `after, shaper portion ${from} → ${to}${flip === 'flip' ? ' turned over' : ''}, scale ${scale.toFixed(2)}`)}
<line x1="490" y1="130" x2="490" y2="950" stroke="#ddd"/>
${t(30, 150, '#666', 'the whole edge')}${t(512, 150, '#666', 'the last 2.4in, ×4')}
${panel([[...before], [...after]], [[a, 'from'], [b, 'to']], 92, 0)}
${panel([near(before, 2.4), near(after, 2.4)], [[b, 'to']], 300, 490)}
${t(30, 905, '#111', `furthest apart ${worst.toFixed(3)}in, at ${(worstAt * 100).toFixed(0)}% along`)}
${t(30, 931, '#111', `turn ${mB.turnDeg.toFixed(1)}&#176; &#8594; ${mA.turnDeg.toFixed(1)}&#176;`)}
${t(512, 905, '#111', `tightest radius ${(1 / mB.kappaMax).toFixed(2)}in &#8594; ${(1 / mA.kappaMax).toFixed(2)}in`)}
${t(512, 931, '#111', `arrives ${bear(before, 'end').toFixed(1)}&#176; &#8594; ${bear(after, 'end').toFixed(1)}&#176;`)}
</svg>`);
  console.log(`  wrote    ${out}`);
  process.exit(0);
}

// -- the ruler itself, first ---------------------------------------------------------

const whole = rulerPortion(0, RULER_LENGTH);
const w = measureRun(whole);
console.log('THE SHAPER — Armhole, Bespoke Jacket Ruler Template, International School of Tailoring');
console.log(`  curved edge          ${w.length.toFixed(3)}in, turning ${w.turnDeg.toFixed(1)}°, ${w.reversals} reversals`);
console.log(`  lowest point at      ${RULER_UNDERARM.toFixed(3)}in from the back end`);
const backHalf = measureRun(rulerPortion(0, RULER_UNDERARM));
const frontHalf = measureRun(rulerPortion(RULER_UNDERARM, RULER_LENGTH));
console.log(`  back half            ${backHalf.length.toFixed(3)}in / ${backHalf.turnDeg.toFixed(1)}° / bulge ${backHalf.bulge.toFixed(3)}in`);
console.log(`  front half           ${frontHalf.length.toFixed(3)}in / ${frontHalf.turnDeg.toFixed(1)}° / bulge ${frontHalf.bulge.toFixed(3)}in`);
console.log('  The Back Scye / Side Panel Scye / Front Scye boundaries the printed shaper carries');
console.log('  are NOT in curve.json and are not known here. Only the lowest point is recorded.');
console.log('');

// -- every jacket scye, against it ---------------------------------------------------

for (const d of drafts) {
  console.log(`${d.name}`);
  console.log(`  ${d.body}`);
  const fit = matchGarment(d.edges.map((e) => e.points));
  let total = 0;
  let totalTurn = 0;
  d.edges.forEach((e, i) => {
    const m = measureRun(e.points);
    total += m.length;
    totalTurn += m.turnDeg;
    const at = fit.edges[i]!;
    const placed = measureRun(
      placePortion(at.from, at.to, e.points[0]!, e.points[e.points.length - 1]!, at.flip).points,
    );
    console.log(`  ${e.label}`);
    console.log(
      `      drafted   ${m.length.toFixed(2)}in / ${m.turnDeg.toFixed(1)}\u00b0 / bulge ${m.bulge.toFixed(3)}in / ` +
        `\u03ba ${m.kappaMin.toFixed(3)}\u2013${m.kappaMax.toFixed(3)} / ${m.reversals} reversal${m.reversals === 1 ? '' : 's'}`,
    );
    console.log(
      `      ruler     ${placed.length.toFixed(2)}in / ${placed.turnDeg.toFixed(1)}\u00b0 / bulge ${placed.bulge.toFixed(3)}in ` +
        `\u2014 portion ${at.from.toFixed(2)}\u2013${at.to.toFixed(2)}in of ${RULER_LENGTH.toFixed(2)}${at.flip ? ', FLIPPED' : ''}`,
    );
    const faces = matchBothFaces(e.points, fit.scale);
    const other = at.flip ? faces.asDrawn : faces.turnedOver;
    console.log(
      `      apart     ${at.maxOff.toFixed(3)}in at worst, ${at.rmsOff.toFixed(3)}in rms` +
        `  (shaper ${at.flip ? 'turned over' : 'as drawn'}; the other face ` +
        `${other === null ? 'will not span it' : `${other.maxOff.toFixed(3)}in`})`,
    );
    const canBend = TIGHTEST / fit.scale;
    console.log(
      `      tightest  drafted \u03ba ${m.kappaMax.toFixed(3)}/in (radius ${(1 / m.kappaMax).toFixed(2)}in) ` +
        `at ${(m.kappaMaxAt * 100).toFixed(0)}% along \u2014 the shaper at this scale bends to ${canBend.toFixed(3)}/in` +
        `${m.kappaMax > canBend * 1.05 ? '  \u2190 TIGHTER THAN THE SHAPER' : ''}`,
    );
    // The tailor's proposal, for the edges the shaper alone will not draw: a circle at the
    // underarm, and the shaper picked up above it.
    if (m.kappaMax > canBend * 1.05) {
      const split = arcAfterPortion(e.points, fit.scale);
      if (split === null) {
        console.log('      shaper+arc  no arc leaving the shaper tangentially will reach the far point');
      } else {
        console.log(
          `      shaper+arc  portion ${split.portion.from.toFixed(2)}\u2013${split.portion.to.toFixed(2)}in` +
            `${split.portion.flip ? ' FLIPPED' : ''} to a join ${(split.splitAt * 100).toFixed(0)}% along, ` +
            `then an arc of radius ${split.radius.toFixed(2)}in turning ${split.turnDeg.toFixed(1)}\u00b0 ` +
            `over the ${split.arcLength.toFixed(2)}in nearest the ${split.arcAtStart ? 'START' : 'END'}`,
        );
        console.log(
          `                ${split.maxOff.toFixed(3)}in off at worst, ${split.rmsOff.toFixed(3)}in rms ` +
            `(shaper alone ${at.maxOff.toFixed(3)}in / ${at.rmsOff.toFixed(3)}in) \u2014 smooth at the join by construction`,
        );
      }
      // And the same again with the edge cut at its own tightest point, so the circle sits AT
      // the underarm with shaper on both sides of it — which is what the tightest bend falling
      // mid-run rather than at an end says a forepart's scye wants.
      const dense = resample(e.points, 801);
      const peak = Math.round(m.kappaMaxAt * 800);
      const above = arcAfterPortion(dense.slice(0, peak + 1), fit.scale);
      const below = arcAfterPortion(dense.slice(peak), fit.scale);
      if (above !== null && below !== null) {
        console.log(
          `      shaper+arc+shaper  coming down: portion ${above.portion.from.toFixed(2)}\u2013${above.portion.to.toFixed(2)}in ` +
            `then an arc of radius ${above.radius.toFixed(2)}in over ${above.arcLength.toFixed(2)}in, ` +
            `${above.maxOff.toFixed(3)}in off`,
        );
        console.log(
          `                     going up:   an arc of radius ${below.radius.toFixed(2)}in over ` +
            `${below.arcLength.toFixed(2)}in then portion ${below.portion.from.toFixed(2)}\u2013${below.portion.to.toFixed(2)}in, ` +
            `${below.maxOff.toFixed(3)}in off`,
        );
        console.log(
          `                     the two arcs meet at the underarm at ` +
            `${above.radius.toFixed(2)}in and ${below.radius.toFixed(2)}in \u2014 ` +
            `${Math.abs(above.radius - below.radius) < 0.15 * Math.min(above.radius, below.radius) ? 'ONE circle' : 'two different circles'}`,
        );
      }
    }
  });
  console.log(
    `  whole armhole  ${total.toFixed(2)}in of edge, turning ${totalTurn.toFixed(1)}\u00b0 across ${d.edges.length} piece${d.edges.length === 1 ? '' : 's'}`,
  );
  console.log(`  one shaper at    scale ${fit.scale.toFixed(2)}, worst ${fit.worst.toFixed(3)}in off`);
  console.log('');
}
