/**
 * **What the under-half's scye would have to become for its head to go in net.**
 *
 * The tailor, on the 0.44in of fullness the book's own construction leaves under the arm:
 * *"normally i'd say half an inch ease is fine for underarm ease. unsure why the book wants it
 * net. how do you need to modify the undersleeve shape to make that true? maybe a side-by-side
 * comparison would be useful."*
 *
 * So this asks the question as a sweep. The under-half's head is drawn through two figures the
 * book states — 20, ⅙ scale plus ¾in down the line 2–8, and 21, sunk ¾in below that line — and
 * for each depth of 20 it finds the sink at 21 that brings the head, **a seam in**, to the
 * coat's own E-to-A run, a seam in. The answer is in the first line of the table: with 20 where
 * the book puts it, **there is no sink at all that gets there**.
 *
 * Run it:  npm run sleeve:underarm
 * It prints the table and writes `underarm.svg` beside itself — the book's curve and a net one
 * over the same four points, which is the side-by-side.
 */

import { writeFileSync } from 'node:fs';
import { JACKET_EXAMPLE_MEASURES } from '../src/draft/jacketMeasures';
import { draftSleeve } from '../src/draft/mtoc/sleeve';
import { notchAt16, notchAt19, underHead } from '../src/draft/mtoc/sleeveHead';
import { draftSleevePieces, sleeveEase } from '../src/draft/mtoc/sleevePieces';
import { cutLine } from '../src/draft/allowances';
import { offsetRun } from '../src/geom/offset';
import { flatten } from '../src/geom/path';
import type { Path, Point } from '../src/geom/types';
import { edgeLength } from '../src/geom/arclen';

const m = JACKET_EXAMPLE_MEASURES;
const { points: p, d } = draftSleeve(m);
const ease = sleeveEase(m);

/** The book's two figures for the under-half's scye. */
const BOOK_DEPTH = d.workingScale / 6 + 0.75;
const BOOK_SINK = 0.75;

/** The seam the head carries, and the side of the under-half its cloth is on. */
const A = 0.25;

/** The under-half's head with 20 and 21 moved, everything else the draft's own. */
function headWith(sink: number, depth: number): Path {
  const twenty = { x: p['2'].x, y: p['2'].y - depth };
  const mid = { x: (p['16'].x + twenty.x) / 2, y: (p['16'].y + twenty.y) / 2 };
  const at = (id: string): Point =>
    id === '20' ? twenty : id === '21' ? { x: mid.x + sink, y: mid.y } : (p as Record<string, Point>)[id]!;
  return underHead(at as never, p['19']);
}

/** Its length on the line it is sewn on — the only length worth comparing. */
function sewn(sink: number, depth: number): number {
  try {
    const run = headWith(sink, depth);
    return edgeLength(offsetRun(run.start, run.segments, A, 'left'));
  } catch {
    return NaN;
  }
}

/** The coat's under run, E round to A, on the line IT is sewn on. */
const UNDER_RUN = sewn(BOOK_SINK, BOOK_DEPTH) - ease.underTheArm;

/**
 * The sink at 21 that brings the head to the run, hunted **down from the book's ¾in** so the
 * answer is the nearest one to what the book draws rather than whichever the solver meets.
 */
function netSink(depth: number): number {
  let was = sewn(BOOK_SINK, depth);
  let wasAt = BOOK_SINK;
  for (let sink = BOOK_SINK - 0.005; sink > -1.2; sink -= 0.005) {
    const now = sewn(sink, depth);
    if (!Number.isFinite(now)) return NaN;
    if ((was - UNDER_RUN) * (now - UNDER_RUN) <= 0) return wasAt + (sink - wasAt) * ((UNDER_RUN - was) / (now - was));
    was = now;
    wasAt = sink;
  }
  return NaN;
}

/** How far the two curves stand apart at their widest. */
function apart(a: Path, b: Path): number {
  const one = flatten(a, 0.005);
  const two = flatten(b, 0.005);
  const near = (q: Point): number => {
    let best = Infinity;
    for (let i = 1; i < one.length; i++) {
      const s = one[i - 1]!;
      const t = one[i]!;
      const vx = t.x - s.x;
      const vy = t.y - s.y;
      const l2 = vx * vx + vy * vy;
      const u = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - s.x) * vx + (q.y - s.y) * vy) / l2));
      best = Math.min(best, Math.hypot(s.x + vx * u - q.x, s.y + vy * u - q.y));
    }
    return best;
  };
  return Math.max(...two.map(near));
}

const inches = (v: number): string => (Number.isFinite(v) ? v.toFixed(3) : '   —  ');

console.log('\nTHE UNDER-HALF\'S HEAD, AND WHAT IT WOULD TAKE TO PUT IT IN NET\n');
console.log(`  the coat's under run, E to A, a seam in     ${inches(UNDER_RUN)}"`);
console.log(`  the head as MTOC draws it, a seam in        ${inches(sewn(BOOK_SINK, BOOK_DEPTH))}"  (+${ease.underTheArm.toFixed(3)}")`);
console.log(`  20 is ${inches(BOOK_DEPTH)}" down the line 2-8, and 21 is sunk ${BOOK_SINK}" below it.\n`);
console.log('  20 down 2-8    21 sunk, for net    the head, cut    how far off the book\'s curve');

const book = headWith(BOOK_SINK, BOOK_DEPTH);
const solved: { depth: number; sink: number }[] = [];
for (const depth of [BOOK_DEPTH, 3.5, 3.25, 3.0, 2.75, 2.5]) {
  const sink = netSink(depth);
  if (!Number.isFinite(sink)) {
    const flattest = Math.min(...Array.from({ length: 60 }, (_, i) => sewn(BOOK_SINK - i * 0.02, depth)).filter(Number.isFinite));
    console.log(`  ${inches(depth)}         none — flattest is ${inches(flattest)}", still over`);
    continue;
  }
  const run = headWith(sink, depth);
  solved.push({ depth, sink });
  console.log(`  ${inches(depth)}         ${inches(sink)}              ${inches(edgeLength(run))}          ${inches(apart(book, run))}"`);
}

const pick = solved[0]!;
console.log(`\n  So it is not one figure but both: 20 has to come up about half an inch AND the sink`);
console.log(`  at 21 halve. Drawn below: 20 at ${inches(pick.depth)}" with 21 sunk ${inches(pick.sink)}", which is the`);
console.log(`  shallowest hollow the book's own two figures can be bent into and still go in net.`);
console.log(`\n  The tailor's own standard: "half an inch ease is fine for underarm ease", against`);
console.log(`  the ${ease.underTheArm.toFixed(3)}" this draft leaves. So the book's shape stands and this is what was tried.\n`);

// -- the side by side ----------------------------------------------------------------
const net = headWith(pick.sink, pick.depth);
const curves = [
  { path: book, colour: '#111', dash: '', label: `as MTOC draws it — 20 at ${inches(BOOK_DEPTH)}", 21 sunk ${BOOK_SINK}" · ${inches(sewn(BOOK_SINK, BOOK_DEPTH))}" sewn` },
  { path: net, colour: '#c8321e', dash: '6 4', label: `net — 20 at ${inches(pick.depth)}", 21 sunk ${inches(pick.sink)}" · ${inches(UNDER_RUN)}" sewn` },
];
const marks: { at: Point; name: string }[] = [
  { at: notchAt16((id: string) => (p as Record<string, Point>)[id]!) as Point, name: 'S16' },
  { at: p['21'], name: '21 (book)' },
  { at: p['20'], name: '20 (book)' },
  { at: notchAt19(p['19']), name: 'S19' },
];

// The piece's own outline for context, clipped to the head's neighbourhood — the rest of it
// runs 20in away to the cuff and would leave the scye a thumbnail in the corner. The ring is
// in world space, hence the y.
const NEAR = 1.5;
const head = curves.flatMap((c) => flatten(c.path, 0.01));
const box = {
  x0: Math.min(...head.map((q) => q.x)) - NEAR, x1: Math.max(...head.map((q) => q.x)) + NEAR,
  y0: Math.min(...head.map((q) => q.y)) - NEAR, y1: Math.max(...head.map((q) => q.y)) + NEAR,
};
const stubs: Point[][] = [];
let stub: Point[] = [];
for (const q of flatten(cutLine(draftSleevePieces(m).rings['undersleeve']!), 0.02).map((v) => ({ x: v.x, y: -v.y }))) {
  if (q.x >= box.x0 && q.x <= box.x1 && q.y >= box.y0 && q.y <= box.y1) stub.push(q);
  else if (stub.length > 1) { stubs.push(stub); stub = []; } else stub = [];
}
if (stub.length > 1) stubs.push(stub);

const all = head.concat(marks.map((q) => q.at)).concat(stubs.flat());
const pad = 0.5;
const minX = Math.min(...all.map((q) => q.x)) - pad;
const maxX = Math.max(...all.map((q) => q.x)) + pad;
const minY = Math.min(...all.map((q) => q.y)) - pad;
const maxY = Math.max(...all.map((q) => q.y)) + pad;
const scale = 84; // px per inch
const HEAD = 76; // room for the legend, above the drawing
const FOOT = 44; // ...and for the note below it
const drawn = (maxX - minX) * scale;
// Wide enough for the legend, whatever the piece measures; the drawing sits in the middle of it.
const W = Math.max(drawn, 680);
const shift = (W - drawn) / 2;
const H = (maxY - minY) * scale;
// The draft lies down with y up — head to the left, cuff to the right — and the drawing keeps
// that, so it reads against the plate rather than against a mental picture of a sleeve.
const X = (q: Point): number => shift + (q.x - minX) * scale;
const Y = (q: Point): number => HEAD + (maxY - q.y) * scale;
const line = (q: readonly Point[]): string => q.map((v) => `${X(v).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
const poly = (path: Path): string => line(flatten(path, 0.005));

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(0)}" height="${(H + HEAD + FOOT).toFixed(0)}" viewBox="0 0 ${W.toFixed(0)} ${(H + HEAD + FOOT).toFixed(0)}" font-family="system-ui, sans-serif">`,
  `<rect width="100%" height="100%" fill="#fff"/>`,
  `<text x="14" y="22" font-size="14" fill="#111">The under-half's scye: as MTOC draws it, and flattened until it goes in net</text>`,
  ...curves.map((c, i) => [
    `<line x1="16" y1="${44 + i * 18}" x2="46" y2="${44 + i * 18}" stroke="${c.colour}" stroke-width="2"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`,
    `<text x="54" y="${48 + i * 18}" font-size="12" fill="#111">${c.label}</text>`,
  ].join('')),
  ...stubs.map((q) => `<polyline points="${line(q)}" fill="none" stroke="#ccc" stroke-width="1"/>`),
  `<polyline points="${line([marks[0]!.at, marks[3]!.at])}" fill="none" stroke="#bbb" stroke-dasharray="2 4"/>`,
  ...curves.map((c) => `<polyline points="${poly(c.path)}" fill="none" stroke="${c.colour}" stroke-width="2"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`),
  ...marks.flatMap((q) => [
    `<circle cx="${X(q.at).toFixed(1)}" cy="${Y(q.at).toFixed(1)}" r="3" fill="#111"/>`,
    `<text x="${(X(q.at) + 6).toFixed(1)}" y="${(Y(q.at) - 6).toFixed(1)}" font-size="12" fill="#111">${q.name}</text>`,
  ]),
  `<text x="14" y="${(HEAD + H + 16).toFixed(0)}" font-size="12" fill="#555">the dotted line joins the two notches. The book applies the E-to-A run along 16–19 instead, ${inches(Math.hypot(p['19'].x - p['16'].x, p['19'].y - p['16'].y))}" as drawn,</text>`,
  `<text x="14" y="${(HEAD + H + 32).toFixed(0)}" font-size="12" fill="#555">and that same run measures ${inches(UNDER_RUN)}" on the coat once it is a seam in, which is what the head has to match.</text>`,
  `</svg>`,
].join('\n');

const out = new URL('./sleeve-underarm.svg', import.meta.url).pathname;
writeFileSync(out, svg);
console.log(`  side by side written to ${out}\n`);
