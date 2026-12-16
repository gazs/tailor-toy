/**
 * Coats' finished outlines side by side on a tldraw canvas, to judge their shape by eye.
 *
 *   npx vite-node scripts/tldraw-shapes.ts lab-lounge-jacket mtoc-lounge-jacket first-course-lounge-jacket srjm-jacket [--body 36,32,38.5]
 *
 * Each coat is drawn as its finished HALF girth at every height from the chest line to
 * the hem, net (`coatGirth.ts`), mirrored about a centre line: a girth profile, not a
 * front view. The coats are lined up on their waist lines, one inch to 40 page units
 * both ways, so a coat that comes in at the waist and out at the hip reads as the
 * hourglass it is. Each coat's body measures are dots at its own chest, waist and hip
 * lines. Written to the open canvas named "Coat shapes", made if none is open.
 */

import { ENTRIES } from '../src/draft/coatCatalog';
import { coatGirth } from '../src/draft/coatGirth';
import { tldraw } from './tldrawServer';

declare const process: { argv: readonly string[]; exit(code: number): never };

const S = 40;
const STEP = 0.25;
const COLOURS = ['blue', 'red', 'green', 'violet', 'orange', 'light-blue', 'black'];

// --body chest,waist,seat: draft every coat on one body, through each measures type's own
// fields. The other measures stay the draft's example's — LAB and the MTOC house work
// their lengths out from the chest, SRJM takes them as measures and keeps its own.
const bodyAt = process.argv.indexOf('--body');
const one = bodyAt < 0 ? undefined : process.argv[bodyAt + 1]!.split(',').map(Number) as [number, number, number];
const onBody = (m: Record<string, number>): Record<string, number> => {
  if (one === undefined) return m;
  const [chest, waist, seat] = one;
  return {
    ...m,
    chest,
    ...('waist' in m ? { waist } : {}),
    ...('halfWaist' in m ? { halfWaist: waist / 2 } : {}),
    ...('seat' in m ? { seat } : {}),
    ...('hip' in m ? { hip: seat } : {}),
  };
};
const keys = process.argv.slice(2).filter((a, i, all) => a !== '--body' && all[i - 1] !== '--body');
if (keys.length === 0) {
  console.log('tldraw-shapes: which coats? (a coatCatalog.ts key each)');
  process.exit(1);
}

const coats = keys.map((key, i) => {
  const e = ENTRIES.find((c) => c.key === key);
  if (e === undefined) throw new Error(`not in coatCatalog.ts: ${key}`);
  if (one !== undefined && e.unit !== 'in') throw new Error(`--body is in inches; ${key} is drafted in ${e.unit}`);
  const g = coatGirth(e, onBody(e.example));
  // The chest by the frame, then the scan from an inch below it — where the armhole has
  // closed and every seam has begun — down a quarter inch at a time until the first
  // piece's hem, where the girth falls away by more than an inch in one step.
  const lowest = Math.min(...Object.values(g.built.points as Record<string, { y: number }>).map((p) => p.y));
  const profile: { dy: number; half: number }[] = [{ dy: g.chestY - g.waistY, half: g.atChest }];
  for (let y = g.chestY - 1; y > lowest; y -= STEP) {
    const half = g.at(y);
    if (profile.length > 1 && half < profile[profile.length - 1]!.half - 1) break;
    profile.push({ dy: y - g.waistY, half });
  }
  // Across the pocket line's band the paper is half one side of the cut and half the
  // other; sewn, both sit at the pocket mouth, so the outline goes straight across it.
  // A step wider each way: the sewing line, set in a turning, meets the cut that much off.
  const band = e.pocketLine?.(g.built.points).map((q) => q.y - g.waistY);
  const drawn = band === undefined
    ? profile
    : profile.filter((q) => q.dy > Math.max(...band) + STEP || q.dy < Math.min(...band) - STEP);
  const body = [
    { dy: g.chestY - g.waistY, half: g.body.chest / 2 },
    { dy: 0, half: g.body.waist / 2 },
    ...(g.hipY === undefined ? [] : [{ dy: g.hipY - g.waistY, half: g.body.hip / 2 }]),
  ].filter((b) => Number.isFinite(b.half));
  const b = g.body;
  const label = `${e.name} — body ${b.chest} / ${b.waist}${Number.isFinite(b.hip) ? ` / ${b.hip}` : ''} ${e.unit}`;
  return { key, label, colour: COLOURS[i % COLOURS.length]!, profile: drawn, body, unit: e.unit };
});
if (coats.some((c) => c.unit !== 'in')) console.log('tldraw-shapes: a cm draft is drawn in its own units, 1cm to 40');

const payload = { S, coats, one: one !== undefined };
const docs = (await tldraw('/api/search', 'return await api.getDocs()')) as { id: string; name: string }[];
let doc = docs.find((d) => d.name === 'Coat shapes');
if (doc === undefined) doc = (await tldraw('/api/docs/create', JSON.stringify({ name: 'Coat shapes' }))) as { id: string; name: string };

const result = await tldraw(
  `/api/doc/${doc.id}/exec`,
  `
const { toRichText, createShapeId, getIndices } = await import('tldraw')
const P = ${JSON.stringify(payload)}
const S = P.S
// Name the author of Claude's comments; without a user record the app shows "someone".
if (!editor.store.get('user:Claude')) editor.run(() => editor.store.put([{ id: 'user:Claude', typeName: 'user', name: 'Claude', color: '#D97757', imageUrl: '', meta: {} }]), { history: 'ignore' })
const mine = editor.getCurrentPageShapes().filter(s => s.meta?.shapes)
editor.run(() => editor.deleteShapes(mine.map(s => s.id)), { ignoreShapeLock: true })
const line = (id, pts, props) => {
  const keys = getIndices(pts.length)
  editor.createShape({ id: createShapeId(id), type: 'line', x: 0, y: 0, isLocked: true, meta: { shapes: true },
    props: { points: Object.fromEntries(pts.map((p, i) => [keys[i], { id: keys[i], index: keys[i], x: p.x, y: p.y }])), spline: 'line', ...props } })
}
const text = (id, x, y, t, color) => editor.createShape({ id: createShapeId(id), type: 'text', x, y, isLocked: true, meta: { shapes: true },
  props: { richText: toRichText(t), color, size: 's', font: 'sans', scale: 0.7 } })
// y down on the page: a height above the waist (dy > 0) is drawn above it.
const at = (half, dy, side) => ({ x: side * half * S / 2, y: -dy * S })
const lows = P.coats.map(c => Math.min(...c.profile.map(p => p.dy)))
const highs = P.coats.map(c => Math.max(...c.profile.map(p => p.dy)))
const widest = Math.max(...P.coats.flatMap(c => c.profile.map(p => p.half)))
line('shapes/centre', [{ x: 0, y: -Math.max(...highs) * S - 20 }, { x: 0, y: -Math.min(...lows) * S + 20 }], { color: 'grey', dash: 'dotted', size: 's' })
line('shapes/waist', [{ x: -widest * S / 2 - 40, y: 0 }, { x: widest * S / 2 + 40, y: 0 }], { color: 'grey', dash: 'dashed', size: 's' })
text('shapes/waist-label', widest * S / 2 + 48, -12, 'waist', 'grey')
P.coats.forEach((c, i) => {
  const right = c.profile.map(p => at(p.half, p.dy, 1))
  const left = c.profile.map(p => at(p.half, p.dy, -1)).reverse()
  line('shapes/' + c.key, [...right, ...left, right[0]], { color: c.colour, size: 's', dash: 'solid' })
  c.body.forEach((b, j) => {
    for (const side of [-1, 1]) {
      const q = at(b.half, b.dy, side)
      editor.createShape({ id: createShapeId('shapes/' + c.key + '/body/' + j + side), type: 'geo', x: q.x - 4, y: q.y - 4, isLocked: true, meta: { shapes: true },
        props: { geo: 'ellipse', w: 8, h: 8, color: c.colour, fill: 'solid', size: 's' } })
    }
  })
  text('shapes/' + c.key + '/label', widest * S / 2 + 120, -Math.max(...highs) * S + i * 28, c.label, c.colour)
})
text('shapes/note', widest * S / 2 + 120, -Math.max(...highs) * S + P.coats.length * 28 + 12,
  'Finished half girth, net, at every height, mirrored: a girth profile, not a front view. Lined up at the waist. Dots: the body measures.' + (P.one ? ' Every coat on one body; SRJM keeps its own scye depth, half back, neck, shoulder and lengths (a 39 chest), since it takes them as measures.' : ''), 'grey')
// Frame the page only on the first run: after that the tailor's view is theirs.
if (mine.length === 0) editor.zoomToFit()
await helpers.saveDoc()
return editor.getCurrentPageShapes().filter(s => s.meta?.shapes).length
`,
);
console.log(`${doc.name}: ${JSON.stringify(result)} shapes (${keys.join(', ')})`);
