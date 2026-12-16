/**
 * A coat's under sleeve hung on the coat from its pitches, on the tldraw canvas holding
 * the coat — to see where the sleeve falls over the body (the hip pocket, the tailor's
 * rule, *"should sit mostly below the sleeve"*).
 *
 *   npx vite-node scripts/tldraw-hang-sleeve.ts lab-lounge-jacket
 *
 * The tailor's way: *"front pitch should be matched up with the sewn up seam line of the
 * sleeve. (eg on a draft, inside the notch. then, the curve of the armsyce should follow the
 * curve of the underarm seam. for a bit (it can't follow it on a flat paper all the way to
 * back pitch)"*, and *"match to the pitch mark plz"*. So the under sleeve's front pitch, on
 * its sewing line, is pinned on the coat's pitch mark; the sleeve is turned about it to
 * follow the armhole for the first `FOLLOW` inches; nothing is scaled. Where its back corner lands
 * against the coat's back pitch is the sleeve's ease showing.
 */

import { coatGirth } from '../src/draft/coatGirth';
import { ENTRIES } from '../src/draft/coatCatalog';
import { labPitches } from '../src/draft/lab/sleeveMeasures';
import { sleeveScye } from '../src/draft/mtoc/sleeveScye';
import { getDraftModule } from '../src/draft/modules';
import { applyToPath } from '../src/geom/mat';
import { flatten } from '../src/geom/path';
import type { Point } from '../src/geom/types';
import { tldraw } from './tldrawServer';

declare const process: { argv: readonly string[]; exit(code: number): never };

/** How far along the armhole, from the front pitch, the underarm is made to follow it. */
const FOLLOW = 3;

/** Each coat's sleeve, its pitches (drafting space, on the cut line) and the under sleeve's pitch points. */
const PAIRS: Record<string, {
  sleeve: string;
  under: string;
  pitches(m: any): { front: Point; back: Point };
  front: string;
  back: string;
  /** The under sleeve's head is drawn ON the stitching line, notch to notch, so it is followed as drawn. */
  headIsStitching?: true;
}> = {
  'lab-lounge-jacket': { sleeve: 'lab-sleeve', under: 'undersleeve', pitches: labPitches, front: '1', back: '16' },
  // S16 and S19, the under-half's notches: its head is drawn between them, on the stitching line.
  'mtoc-lounge-jacket': {
    sleeve: 'mtoc-sleeve',
    under: 'undersleeve',
    pitches: (m) => ({ front: sleeveScye(m).frontPitch, back: sleeveScye(m).droppedPitch }),
    front: 'S16',
    back: 'S19',
    headIsStitching: true,
  },
};

const key = process.argv[2];
const pair = key === undefined ? undefined : PAIRS[key];
if (key === undefined || pair === undefined) {
  console.log(`tldraw-hang-sleeve: one of ${Object.keys(PAIRS).join(', ')}`);
  process.exit(1);
}
const coat = ENTRIES.find((c) => c.key === key)!;
const cm = coat.example;
const sleeve = getDraftModule(pair.sleeve);
const sm = sleeve.exampleMeasures;

// World space throughout: x as drafted, y down, as the canvas draws the coat.
const W = (p: Point): Point => ({ x: p.x, y: -p.y });
const d = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (pts: readonly Point[], q: Point): number => pts.reduce((bi, p, i) => (d(p, q) < d(pts[bi]!, q) ? i : bi), 0);

/** Points every `step` for `length` along a polyline from index `i`, forward (+1) or back (−1), wrapping if `closed`. */
function walk(pts: readonly Point[], i: number, dir: 1 | -1, length: number, step: number, closed: boolean): Point[] {
  const n = pts.length;
  const out: Point[] = [pts[i]!];
  let walked = 0;
  let k = i;
  let next = step;
  while (walked < length) {
    const j = k + dir;
    if (!closed && (j < 0 || j >= n)) break;
    const a = pts[k]!;
    const b = pts[(j + n) % n]!;
    const seg = d(a, b);
    while (next <= walked + seg && next <= length) {
      const t = (next - walked) / seg;
      out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
      next += step;
    }
    walked += seg;
    k = (j + n) % n;
  }
  return out;
}

// The coat's armhole as one run from the front pitch backward: the catalog lists its edges
// back to front, so walk them in reverse, the front one from its top, each next one on from
// where the last ended.
const { built } = coatGirth(coat, cm);
const edgePts = [...coat.armhole].reverse().map((name) => flatten(built.edges[name]!).map(W));
let arm: Point[] = [];
for (const [i, pts] of edgePts.entries()) {
  const from = i === 0 ? { x: 0, y: -Infinity } : arm[arm.length - 1]!;
  const ordered = i === 0
    ? (pts[0]!.y <= pts[pts.length - 1]!.y ? pts : [...pts].reverse())
    : (d(pts[0]!, from) <= d(pts[pts.length - 1]!, from) ? pts : [...pts].reverse());
  arm = [...arm, ...ordered];
}
const pitches = pair.pitches(cm);
const F = W(pitches.front);
const B = W(pitches.back);
const iF = nearest(arm, F);
// The coat's pitch MARK, on its armhole: the sleeve's pitch, inside its notch, goes on it.
// The tailor: "match to the pitch mark plz".
const Fs = arm[iF]!;
const coatRun = walk(arm, iF, 1, FOLLOW, 0.25, false);

// The under sleeve's sewing line, from its front pitch toward its back one.
const draft = sleeve.draft(sm);
const sp = Object.fromEntries(sleeve.points(sm).map((p) => [p.id, W(p.at)]));
function underCutAt(): Point[] {
  const piece = draft.pieces.find((p) => p.label === pair!.under)!;
  return flatten(applyToPath(piece.transform, piece.path));
}
const underCut = underCutAt();
// Sewing lines and pieces come back in world space already; the point table and the coat's
// edges are in drafting space, y up.
const underSew = pair.headIsStitching ? underCutAt() : flatten(draft.sewingLines![pair.under]!);
const i1 = nearest(underSew, sp[pair.front]!);
const s1 = underSew[i1]!;
const n = underSew.length;
const towardBack = d(underSew[(i1 + 1) % n]!, sp[pair.back]!) < d(underSew[(i1 - 1 + n) % n]!, sp[pair.back]!) ? 1 : -1;
const sleeveRun = walk(underSew, i1, towardBack, FOLLOW, 0.25, true);

/** The rotation about the pin that lays the sleeve's run on the coat's, least squares; mirrored or not. */
function hang(mirror: boolean): { at: (p: Point) => Point; rms: number } {
  const m = (p: Point): Point => (mirror ? { x: p.x, y: 2 * s1.y - p.y } : p);
  let dot = 0;
  let cross = 0;
  const k = Math.min(sleeveRun.length, coatRun.length);
  for (let i = 0; i < k; i++) {
    const a = { x: m(sleeveRun[i]!).x - s1.x, y: m(sleeveRun[i]!).y - s1.y };
    const b = { x: coatRun[i]!.x - Fs.x, y: coatRun[i]!.y - Fs.y };
    dot += a.x * b.x + a.y * b.y;
    cross += a.x * b.y - a.y * b.x;
  }
  const th = Math.atan2(cross, dot);
  const c = Math.cos(th);
  const s = Math.sin(th);
  const at = (p0: Point): Point => {
    const p = m(p0);
    const q = { x: p.x - s1.x, y: p.y - s1.y };
    return { x: Fs.x + c * q.x - s * q.y, y: Fs.y + s * q.x + c * q.y };
  };
  let e = 0;
  for (let i = 0; i < k; i++) e += d(at(sleeveRun[i]!), coatRun[i]!) ** 2;
  return { at, rms: Math.sqrt(e / k) };
}
// The cuff is the sleeve point farthest from the pin; it has to hang below the pitches.
const cuff = Object.values(sp).reduce((far, p) => (d(p, s1) > d(far, s1) ? p : far));
const hung = [hang(false), hang(true)].filter((h) => h.at(cuff).y > Math.max(F.y, B.y)).sort((a, b) => a.rms - b.rms)[0]!;
const outline = [...underCut.map(hung.at), hung.at(underCut[0]!)];
const backLands = hung.at(sp[pair.back]!);
const past = d(backLands, B);

const payload = {
  key: `${key}:${pair.sleeve}`,
  outline,
  F: Fs,
  B,
  note: `${pair.sleeve} ${pair.under}, hung the tailor's way: its front pitch on the sewing line (inside the notch) set on the coat's pitch mark, then turned so its underarm follows the armhole for the first ${FOLLOW}in (${hung.rms.toFixed(2)}in rms). Its back pitch lands ${past.toFixed(1)}in from the coat's: the sleeve's ease.`,
};

const docs = (await tldraw('/api/search', 'return await api.getDocs()')) as { id: string; name: string }[];
let docId: string | undefined;
for (const doc of docs) {
  const { shapes } = (await tldraw('/api/search', `return await api.getShapes(${JSON.stringify(doc.id)})`)) as { shapes: { meta?: { draft?: { key?: string } } }[] };
  if (shapes.some((s) => s.meta?.draft?.key === key)) docId = doc.id;
}
if (docId === undefined) {
  console.log(`tldraw-hang-sleeve: no open canvas holds ${key}; push it first (scripts/tldraw-push.ts)`);
  process.exit(1);
}
await tldraw(
  `/api/doc/${docId}/exec`,
  `
const { createShapeId, getIndices, toRichText } = await import('tldraw')
const D = ${JSON.stringify(payload)}
const S = 40
editor.run(() => editor.deleteShapes(editor.getCurrentPageShapes().filter(s => s.meta?.overlay === D.key).map(s => s.id)), { ignoreShapeLock: true })
const id = (what) => createShapeId('overlay/' + D.key + '/' + what)
const keys = getIndices(D.outline.length)
editor.createShape({ id: id('outline'), type: 'line', x: 0, y: 0, isLocked: true, opacity: 0.8, meta: { overlay: D.key },
  props: { points: Object.fromEntries(D.outline.map((p, i) => [keys[i], { id: keys[i], index: keys[i], x: p.x * S, y: p.y * S }])), spline: 'line', color: 'violet', size: 'm', dash: 'solid' } })
for (const [k, p, t] of [['F', D.F, 'front pitch mark'], ['B', D.B, 'back pitch mark']]) {
  editor.createShape({ id: id('pitch-' + k), type: 'geo', x: p.x * S - 6, y: p.y * S - 6, isLocked: true, meta: { overlay: D.key }, props: { geo: 'ellipse', w: 12, h: 12, color: 'violet', fill: 'solid', size: 's' } })
  editor.createShape({ id: id('label-' + k), type: 'text', x: p.x * S + 8, y: p.y * S + 8, isLocked: true, meta: { overlay: D.key }, props: { richText: toRichText(t), color: 'violet', size: 's', font: 'sans', scale: 0.6 } })
}
editor.createShape({ id: id('note'), type: 'text', x: Math.min(...D.outline.map(p => p.x)) * S, y: Math.max(...D.outline.map(p => p.y)) * S + 20, isLocked: true, meta: { overlay: D.key },
  props: { richText: toRichText(D.note), color: 'violet', size: 's', font: 'sans', scale: 0.6, autoSize: false, w: 560 } })
await helpers.saveDoc()
`,
);
const at = (y: number): string => {
  const xs: number[] = [];
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1]!;
    const b = outline[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
  }
  return xs.sort((a, b) => a - b).map((x) => x.toFixed(2)).join('–');
};
console.log(`${key}: ${payload.note}`);
console.log(`  under sleeve across the coat at the waist line: ${at(-coat.waistY(built.points))}`);
