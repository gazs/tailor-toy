/**
 * Lay a board's question cards round the drawing, each beside what it asks about, with an
 * arrow to it. The cards are the ones `tldraw-push.ts` makes from a draft's `open` list.
 *
 *   npx vite-node scripts/tldraw-cards.ts "Vincent lounge review" anchors.json
 *
 * `anchors.json` names, per draft key, the point(s) each open question is about, by its
 * index in the `open` list: `{ "vincent-sleeve": { "0": ["1"], "2": ["32.5"] } }`. A point
 * is its id as `draft:table` prints it; `guide:N` is the Nth annotation (a pocket, say).
 * Which point a question is about is a reading, so it is written down, not guessed from
 * the question's words.
 *
 * Each card goes to the side of the drawing (plate included) its first point is nearest,
 * ordered along that side by where its point is, pushed along only as far as it must be
 * to clear the card before. Its arrows are redrawn. A card with no anchors is left where
 * it is.
 */

import { readFileSync } from 'node:fs';

import { getDraftModule } from '../src/draft/modules';
import { tldraw } from './tldrawServer';

declare const process: { argv: readonly string[]; exit(code: number): never };

const [board, anchorsFile] = [process.argv[2], process.argv[3]];
if (board === undefined || anchorsFile === undefined) {
  console.log('tldraw-cards: <board name> <anchors.json>');
  process.exit(1);
}
const anchors = JSON.parse(readFileSync(anchorsFile, 'utf8')) as Record<string, Record<string, string[]>>;

/** `tldraw-push.ts`'s card id: the question's text, hashed. */
const hash = (text: string): string => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i);
  return (h >>> 0).toString(36);
};

const cards = Object.entries(anchors).flatMap(([key, byIndex]) => {
  const open = getDraftModule(key).open ?? [];
  return Object.entries(byIndex).map(([i, to]) => {
    const text = open[Number(i)];
    if (text === undefined) throw new Error(`${key}: no open question ${i}`);
    return {
      card: `${key}/open/${hash(text)}`,
      to: to.map((a) => (a.startsWith('guide:') ? `${key}/guide/${a.slice(6)}` : `${key}/point/${a}`)),
    };
  });
});

const doc = (await tldraw('/api/search', `return (await api.getDocs()).find(d => d.ownership === 'local' && d.name === ${JSON.stringify(board)}) ?? null`)) as { id: string } | null;
if (doc === null) {
  console.log(`tldraw-cards: no open local document named "${board}"`);
  process.exit(1);
}

const result = await tldraw(
  `/api/doc/${doc.id}/exec`,
  `
const { createShapeId } = await import('tldraw')
const C = ${JSON.stringify(cards)}.map(c => ({ card: createShapeId(c.card), to: c.to.map(t => createShapeId(t)) }))
const missing = C.flatMap(c => [c.card, ...c.to]).filter(id => !editor.getShape(id))
if (missing.length) return { missing }
const cardIds = new Set(C.map(c => c.card))
const page = editor.getCurrentPageShapes()
const arrowsTo = id => page.filter(a => a.type === 'arrow' && editor.getBindingsFromShape(a, 'arrow').some(b => b.toId === id))
const drawing = editor.getShapesPageBounds(page.filter(s => s.meta?.draft && s.meta.draft.role !== 'open' && s.type !== 'arrow').map(s => s.id))
const GAP = 160, PAD = 32
const centre = id => editor.getShapePageBounds(id).center
const sides = { left: [], right: [], top: [], bottom: [] }
// What a side holds: cards end to end along it, no longer than the drawing's side plus a gap
// at each end. The card nearest a side claims it first; a full side passes a card to the next
// nearest, so a crowded region spills round the corner instead of running off along one edge.
const room = { left: drawing.h + 2 * GAP, right: drawing.h + 2 * GAP, top: drawing.w + 2 * GAP, bottom: drawing.w + 2 * GAP }
const placed = C.map(c => {
  const t = centre(c.to[0])
  const d = { left: t.x - drawing.minX, right: drawing.maxX - t.x, top: t.y - drawing.minY, bottom: drawing.maxY - t.y }
  return { ...c, t, d, b: editor.getShapePageBounds(c.card), prefer: Object.keys(d).sort((a, b) => d[a] - d[b]) }
}).sort((a, b) => a.d[a.prefer[0]] - b.d[b.prefer[0]])
for (const c of placed) {
  const size = s => (s === 'left' || s === 'right' ? c.b.h : c.b.w) + PAD
  const side = c.prefer.find(s => room[s] >= size(s)) ?? c.prefer[0]
  room[side] -= size(side)
  sides[side].push(c)
}
editor.run(() => {
  editor.deleteShapes(C.flatMap(c => arrowsTo(c.card).map(a => a.id)))
  for (const [side, list] of Object.entries(sides)) {
    const across = side === 'left' || side === 'right'
    list.sort((a, b) => across ? a.t.y - b.t.y : a.t.x - b.t.x)
    // A row starts clear of the left column, so a long column cannot run into it.
    let next = across ? -Infinity : drawing.minX - GAP + PAD
    for (const c of list) {
      if (across) {
        const y = Math.max(c.t.y - c.b.h / 2, next)
        const x = side === 'left' ? drawing.minX - GAP - c.b.w : drawing.maxX + GAP
        editor.updateShape({ id: c.card, type: 'geo', x, y })
        next = y + c.b.h + PAD
      } else {
        const x = Math.max(c.t.x - c.b.w / 2, next)
        const y = side === 'top' ? drawing.minY - GAP - c.b.h : drawing.maxY + GAP
        editor.updateShape({ id: c.card, type: 'geo', x, y })
        next = x + c.b.w + PAD
      }
    }
  }
}, { ignoreShapeLock: true })
const arrows = []
for (const c of C) for (const to of c.to) {
  const a = helpers.createArrowBetweenShapes(c.card, to)
  editor.updateShape({ id: a, type: 'arrow', props: { color: 'orange', size: 's' } })
  arrows.push(a)
}
await helpers.saveDoc()
return { cards: C.length, arrows: arrows.length, sides: Object.fromEntries(Object.entries(sides).map(([k, v]) => [k, v.length])) }
`,
);
console.log(`${board}: ${JSON.stringify(result)}`);
