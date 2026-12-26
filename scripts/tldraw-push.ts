/**
 * Lay a draft on the tailor's open tldraw canvas (tldraw offline), to mark up together: the
 * canvas that already holds it, else the one in front.
 *
 *   npx vite-node scripts/tldraw-push.ts cpg-normal-trousers [--tune flyDiagonal=1.3125,frontRejoin=2] [--doc "CPG normal review"]
 *
 * One page unit is 1/SCALE in, y DOWN, the pieces where the draft lays them. Every
 * shape this writes carries `meta.draft = { key, role, id }` and an id made from them,
 * so a rerun updates its shapes in place — arrows bound to a point stay bound — and
 * removes only its own that the draft no longer has. What the tailor drew stays.
 * Pieces, guides and the plate are locked: they are the reference. Points are
 * unlocked: a dragged point reads back as a coordinate. The plate goes under the draft
 * through its committed frame.
 *
 * The draft's `open` list goes beside it as one card per question, for the tailor to
 * answer in a comment on the card. A card is made once and then left where it was put.
 * One whose question has left the list turns grey while any thread on it is open, and
 * goes, with its arrows, once every thread is resolved: by then the answer is in the
 * repo.
 *
 * `cpg-normal-trousers` also lays its fly: the topside seat seam from the fork to 1,
 * and its two figures as points to drag — `flyDiagonal` (on the 45° line up from O)
 * and `frontRejoin` (on the vertical above 3).
 */

import { readFileSync } from 'node:fs';

import { diagonalUpLeft } from '../src/draft/bookGeometry';
import { buildNormalSeatSeam, FRONT_REJOIN_FIGURE, NORMAL_FLY_DIAGONAL } from '../src/draft/cpg/normalSeatSeam';
import { draftNormalTrouserPieces, inseamEdges } from '../src/draft/cpg/normalTrouserPieces';
import { getDraftModule } from '../src/draft/modules';
import { applyToPath } from '../src/geom/mat';
import { flatten, ring } from '../src/geom/path';
import type { Path, Point } from '../src/geom/types';
import { frameFileFor, parsePlateFrame } from '../src/view/plateFrame';
import { tldraw } from './tldrawServer';

declare const process: { argv: readonly string[]; env: Record<string, string | undefined>; exit(code: number): never };

/** Page units per inch. */
export const SCALE = 40;

const key = process.argv[2];
if (key === undefined) {
  console.log('tldraw-push: which draft? (npm run draft:table -- --list)');
  process.exit(1);
}
const mod = getDraftModule(key);
const m = mod.exampleMeasures;
// Declared figures to try, as the viewer's sliders would set them.
const tuneAt = process.argv.indexOf('--tune');
const tuning: Record<string, number> = tuneAt < 0 ? {} : Object.fromEntries(
  process.argv[tuneAt + 1]!.split(',').map((kv) => { const [k, v] = kv.split('='); return [k!, Number(v)]; }),
);
const { pieces, annotations } = mod.draft(m, tuning);

/** Draft space (y up) to world (y down), as render-pieces does. */
const world = (p: Point): Point => ({ x: p.x, y: -p.y });

/** An open run as a polyline: `flatten` walks the closing chord back to the start and then drops that point. */
const polyline = (path: Path): Point[] => flatten(path);

type Stroke = { role: string; id: string; pts: Point[]; color: string; size: 's' | 'm'; locked: boolean; dash?: string };
type Dot = { role: string; id: string; at: Point; color: string; locked: boolean };

const strokes: Stroke[] = [];
const dots: Dot[] = [];

for (const [i, a] of annotations.entries()) {
  if (a.kind !== 'guide') continue;
  const marking = a.role === 'fold' || a.role === 'marking';
  strokes.push({ role: 'guide', id: String(i), pts: [a.a, a.b], color: marking || a.role === 'optional' ? 'red' : 'grey', size: 's', locked: true, dash: marking ? 'solid' : 'dashed' });
}
for (const piece of pieces) {
  strokes.push({ role: 'piece', id: piece.label ?? piece.id, pts: ring(applyToPath(piece.transform, piece.path)), color: 'black', size: 's', locked: true });
}
for (const p of mod.points(m)) {
  dots.push({ role: 'point', id: p.id, at: world(p.at), color: 'red', locked: false });
}

if (key === 'cpg-normal-trousers') {
  const drafted = draftNormalTrouserPieces(m, tuning);
  const p = drafted.points;
  const fly = buildNormalSeatSeam(p, inseamEdges(p, drafted.seams), tuning).topside;
  strokes.push({ role: 'fly', id: 'topside seat seam', pts: polyline(fly).map(world), color: 'orange', size: 'm', locked: true });
  dots.push({ role: 'figure', id: 'flyDiagonal', at: world(diagonalUpLeft(p['O'], tuning['flyDiagonal'] ?? NORMAL_FLY_DIAGONAL.value)), color: 'orange', locked: false });
  dots.push({ role: 'figure', id: 'frontRejoin', at: world({ x: p['3'].x, y: p['3'].y + (tuning['frontRejoin'] ?? FRONT_REJOIN_FIGURE.value) }), color: 'orange', locked: false });
}

// Framed, the plate goes under the draft through its frame. Unframed (a photograph at
// an angle), it goes BESIDE the draft at the draft's height: an honest frame does not
// exist, and one fitted to the drafted points would be a mirror.
const plateFile = mod.source.plate;
const frame = plateFile === undefined || mod.source.plateUnframed !== undefined
  ? null
  : parsePlateFrame(JSON.parse(readFileSync(frameFileFor(plateFile), 'utf8')));
const plate = plateFile === undefined ? undefined : {
  name: plateFile,
  dataUrl: `data:image/${plateFile.endsWith('.png') ? 'png' : 'jpeg'};base64,${readFileSync(plateFile, 'base64')}`,
  // An image shape can scale but not shear, so a leaning frame is treated as none.
  frame: frame !== null && !frame.sxy && !frame.syx ? frame : null,
};

// The canvas named by --doc, else the one already holding this draft, else the one in front.
// Focus moves between windows as the app opens them, so a new board is named, not assumed.
const docAt = process.argv.indexOf('--doc');
const docName = docAt < 0 ? null : process.argv[docAt + 1]!;
const doc = (await tldraw('/api/search', `
const named = ${JSON.stringify(docName)}
if (named !== null) return (await api.getDocs()).find(d => d.ownership === 'local' && d.name === named) ?? null
for (const d of await api.getDocs()) {
  if (d.ownership !== 'local') continue
  const { shapes } = await api.getShapes(d.id)
  if (shapes.some(s => s.meta?.draft?.key === ${JSON.stringify(key)})) return d
}
return await api.getFocusedDoc()`)) as { id: string; name: string } | null;
if (doc === null) {
  console.log(docName === null ? 'tldraw-push: no focused tldraw document' : `tldraw-push: no open local document named "${docName}"`);
  process.exit(1);
}

/** A card's id: its question's text, hashed, so an edited question is a new card. */
const hash = (text: string): string => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i);
  return (h >>> 0).toString(36);
};
const open = (mod.open ?? []).map((text) => ({ id: hash(text), text }));

const payload = { key, scale: SCALE, strokes, dots, plate, open };
const result = await tldraw(
  `/api/doc/${doc.id}/exec`,
  `
const { toRichText, createShapeId, getIndices } = await import('tldraw')
const P = ${JSON.stringify(payload)}
const S = P.scale
// Name the author of Claude's comments; without a user record the app shows "someone".
if (!editor.store.get('user:Claude')) editor.run(() => editor.store.put([{ id: 'user:Claude', typeName: 'user', name: 'Claude', color: '#D97757', imageUrl: '', meta: {} }]), { history: 'ignore' })
const meta = (role, id) => ({ draft: { key: P.key, role, id, scale: S } })
const sid = (role, id) => createShapeId(P.key + '/' + role + '/' + id)
const want = []
const sized = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src })
let plateBox = null
let staleAssets = []
if (P.plate) {
  const img = await sized(P.plate.dataUrl)
  const f = P.plate.frame
  if (f) {
    // px = sx*x + bx, draft y up; pixel (0,0) is draft (-bx/sx, -by/sy), world y down.
    plateBox = { x: (-f.bx / f.sx) * S, y: (f.by / f.sy) * S, w: (img.naturalWidth / f.sx) * S, h: (img.naturalHeight / -f.sy) * S }
  } else {
    const ys = P.dots.map(d => d.at.y * S), xs = P.dots.map(d => d.at.x * S)
    const h = Math.max(...ys) - Math.min(...ys)
    const w = h * img.naturalWidth / img.naturalHeight
    plateBox = { x: Math.min(...xs) - w - 120, y: Math.min(...ys), w, h }
  }
  // tldraw draws an image at its own proportions and crops the rest of its box, so a plate
  // whose frame runs different scales across and down (MTOC II's Diagram 71: 108 px/in
  // across, 100 down) is resampled to the box's proportions first; otherwise it lands
  // scaled up by the difference and trimmed at the sides.
  const stretch = f ? (plateBox.h / plateBox.w) / (img.naturalHeight / img.naturalWidth) : 1
  const square = Math.abs(stretch - 1) < 0.002
  let src = P.plate.dataUrl, w = img.naturalWidth, h = img.naturalHeight
  if (!square) {
    h = Math.round(img.naturalHeight * stretch)
    const cv = document.createElement('canvas')
    cv.width = w; cv.height = h
    cv.getContext('2d').drawImage(img, 0, 0, w, h)
    src = cv.toDataURL('image/png')
  }
  const assetId = 'asset:' + P.key + '-plate' + (square ? '' : '-' + stretch.toFixed(4))
  if (!editor.getAsset(assetId)) editor.createAssets([{ id: assetId, typeName: 'asset', type: 'image', meta: {},
    props: { name: P.plate.name, src, w, h, mimeType: square ? P.plate.dataUrl.slice(5, P.plate.dataUrl.indexOf(';')) : 'image/png', isAnimated: false } }])
  // A plate asset from an earlier push, no longer used.
  staleAssets = editor.getAssets().filter((a) => a.id.startsWith('asset:' + P.key + '-plate') && a.id !== assetId).map((a) => a.id)
  want.push({ id: sid('plate', 'plate'), type: 'image', x: plateBox.x, y: plateBox.y, opacity: f ? 0.35 : 1, isLocked: true, meta: meta('plate', P.plate.name),
    props: { assetId, w: plateBox.w, h: plateBox.h } })
  if (!f) want.push({ id: sid('label', 'plate'), type: 'text', x: plateBox.x, y: plateBox.y - 40, isLocked: true, meta: meta('label', 'plate'),
    props: { richText: toRichText('Plate beside the draft, not under it: a photograph at an angle has no frame.'), color: 'grey', size: 's', font: 'sans', scale: 0.8 } })
}
for (const s of P.strokes) {
  const x0 = s.pts[0].x * S, y0 = s.pts[0].y * S
  // A line shape is the exact polyline; a draw shape smooths it and rounds every corner.
  const keys = getIndices(s.pts.length)
  const points = Object.fromEntries(s.pts.map((p, i) => [keys[i], { id: keys[i], index: keys[i], x: p.x * S - x0, y: p.y * S - y0 }]))
  want.push({ id: sid(s.role, s.id), type: 'line', x: x0, y: y0, isLocked: s.locked, meta: meta(s.role, s.id),
    props: { points, spline: 'line', color: s.color, size: s.size, dash: s.dash ?? 'solid' } })
}
const R = 5
for (const d of P.dots) {
  want.push({ id: sid(d.role, d.id), type: 'geo', x: d.at.x * S - R, y: d.at.y * S - R, isLocked: d.locked, meta: meta(d.role, d.id),
    props: { geo: 'ellipse', w: 2 * R, h: 2 * R, color: d.color, fill: 'solid', size: 's' } })
  want.push({ id: sid('label', d.role + '-' + d.id), type: 'text', x: d.at.x * S + R, y: d.at.y * S - 4 * R, isLocked: true, meta: meta('label', d.id),
    props: { richText: toRichText(d.id), color: d.color, size: 's', font: 'sans', scale: 0.6 } })
}
const wanted = new Set(want.map(r => r.id))
const mine = editor.getCurrentPageShapes().filter(s => s.meta?.draft?.key === P.key)
editor.run(() => {
  editor.deleteShapes(mine.filter(s => !s.meta.draft.role.startsWith('open') && !wanted.has(s.id)).map(s => s.id))
  for (const r of want) editor.getShape(r.id) ? editor.updateShape(r) : editor.createShape(r)
}, { ignoreShapeLock: true })
editor.sendToBack([sid('plate', 'plate')].filter(id => editor.getShape(id)))
if (staleAssets.length) editor.deleteAssets(staleAssets)

// The open list: new cards fill columns right of the draft, each column the draft's
// height, after any cards already there.
const cards = mine.filter(s => s.meta.draft.role === 'open')
const current = new Set(P.open.map(q => sid('open', q.id)))
const cmt = await import('@tldraw/commenting')
const threads = cmt.getLiveCommentThreads(editor)
const settled = cards.filter(c => !current.has(c.id) && threads.every(t => t.anchor?.shapeId !== c.id || t.resolved))
const arrowsTo = id => editor.getCurrentPageShapes().filter(a => a.type === 'arrow' && editor.getBindingsFromShape(a, 'arrow').some(b => b.toId === id))
editor.run(() => editor.deleteShapes(settled.flatMap(c => [c.id, ...arrowsTo(c.id).map(a => a.id)])), { ignoreShapeLock: true })
for (const c of cards) {
  if (settled.includes(c)) continue
  const stale = !current.has(c.id)
  if (stale !== !!c.meta.draft.stale) editor.updateShape({ id: c.id, type: c.type, meta: { draft: { ...c.meta.draft, stale } },
    props: { color: stale ? 'grey' : 'yellow' } })
}
const drafted = editor.getShapesPageBounds(want.filter(r => r.meta.draft.role !== 'plate').map(r => r.id))
const W = 480, GAP = 32
let x = drafted.maxX + 80, y = drafted.minY
const last = cards.filter(c => editor.getShape(c.id)).map(c => editor.getShapePageBounds(c.id)).sort((a, b) => b.minX - a.minX || b.maxY - a.maxY)[0]
if (last) { x = last.minX; y = last.maxY + GAP }
// The list is written in markdown; a card shows it plain, its title (up to the first full
// stop that is not a page reference, "p. 32") set apart from the rest. A one-sentence
// question is all title.
const cardText = (text) => {
  const [title, ...rest] = text.replace(/\\*\\*/g, '').split(/(?<!\\bpp?)\\. /)
  return rest.length ? title + '.\\n\\n' + rest.join('. ') : title
}
// A card already on the board keeps its place and takes the current wording.
for (const q of P.open) {
  const c = editor.getShape(sid('open', q.id))
  if (c) editor.updateShape({ id: c.id, type: c.type, props: { richText: toRichText(cardText(q.text)) } })
}
let made = 0
for (const q of P.open) {
  const id = sid('open', q.id)
  if (editor.getShape(id)) continue
  editor.createShape({ id, type: 'geo', x, y, meta: meta('open', q.id),
    props: { geo: 'rectangle', w: W, h: 60, color: 'yellow', fill: 'semi', size: 's', font: 'sans', align: 'start', verticalAlign: 'start',
      richText: toRichText(cardText(q.text)) } })
  const b = editor.getShapePageBounds(id)
  if (b.maxY > drafted.maxY && y > drafted.minY) {
    x += W + GAP; y = drafted.minY
    editor.updateShape({ id, type: 'geo', x, y })
  }
  y = editor.getShapePageBounds(id).maxY + GAP
  made++
}
// Frame the board only on the first push: after that the tailor's view is theirs.
if (mine.length === 0) editor.zoomToFit()
return { shapes: want.length, cards: { made, stale: cards.filter(c => !current.has(c.id)).length - settled.length, cleared: settled.length } }
`,
);
console.log(`${doc.name}: ${JSON.stringify(result)} (${key}, 1in = ${SCALE} page units${tuneAt < 0 ? '' : `, ${JSON.stringify(tuning)}`})`);
