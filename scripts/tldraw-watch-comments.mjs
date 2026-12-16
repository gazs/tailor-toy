#!/usr/bin/env node
/**
 * Print each new comment the tailor leaves on an open tldraw board, one line per comment,
 * as it is posted.
 *
 *   node scripts/tldraw-watch-comments.mjs [name filter]      e.g. "Vincent"
 *
 * The app's HTTP API has no push channel, so this long-polls: one `/exec` per board waits
 * inside the editor on `store.listen` for a comment record it has not seen, and returns the
 * moment one lands (or after 20s, and asks again; a window the app throttles in the
 * background can time a call out, which is retried). Comments already on the board when it
 * starts are not printed, nor Claude's own. A line reads:
 *
 *   <board> | <what it is pinned to> | <text>
 *
 * where the pin is a draft shape's role and id ("vincent-sleeve point 5", "… open <card>"),
 * or the page position in draft inches (x, y up) for a comment dropped on the canvas.
 */

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';

const filter = (process.argv[2] ?? '').toLowerCase();
const SERVER = `${homedir()}/Library/Application Support/tldraw/server.json`;

async function call(path, code) {
  const { port, token } = JSON.parse(readFileSync(SERVER, 'utf8'));
  const res = await fetch(`http://localhost:${port}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain', authorization: `Bearer ${token}` },
    body: code,
  });
  const out = await res.json();
  if (!out.success) throw new Error(out.error);
  return out.result;
}

/** Wait in the editor for comments not in `seen`; return every comment's id and the new ones described. */
const waitCode = (seen) => `
const seen = new Set(${JSON.stringify(seen)})
const fresh = () => editor.store.allRecords().filter(r => r.typeName === 'comment' && !r.isDeleted && !seen.has(r.id))
if (!fresh().length) await new Promise(res => {
  let un = () => {}
  const done = () => { clearTimeout(t); un(); res() }
  const t = setTimeout(done, 20000)
  un = editor.store.listen(() => { if (fresh().length) done() }, { source: 'all', scope: 'document' })
  signal.addEventListener('abort', done)
})
const pin = (thread) => {
  const a = thread?.anchor
  if (!a) return '?'
  if (a.type === 'shape') {
    const d = editor.getShape(a.shapeId)?.meta?.draft
    return d ? d.key + ' ' + d.role + ' ' + d.id : a.shapeId
  }
  const S = editor.getCurrentPageShapes().find(s => s.meta?.draft?.scale)?.meta.draft.scale ?? 1
  const x = a.type === 'region' ? a.x + a.w / 2 : a.x, y = a.type === 'region' ? a.y + a.h / 2 : a.y
  return a.type + ' at ' + (x / S).toFixed(2) + ', ' + (-y / S).toFixed(2) + 'in'
}
return {
  all: editor.store.allRecords().filter(r => r.typeName === 'comment').map(r => r.id),
  fresh: fresh().map(r => ({ by: r.authorId, pin: pin(editor.store.get(r.threadId)), text: helpers.richTextToPlainText(r.body) })),
}`;

async function watch(doc) {
  let seen = (await call(`/api/doc/${doc.id}/exec`, waitCode([]).replace('if (!fresh().length)', 'if (false)'))).all;
  for (;;) {
    let r;
    try {
      r = await call(`/api/doc/${doc.id}/exec`, waitCode(seen));
    } catch (e) {
      if (!/timed out/i.test(e.message)) throw e;
      continue;
    }
    const { all, fresh } = r;
    seen = all;
    for (const c of fresh) if (c.by !== 'Claude') console.log(`${doc.name} | ${c.pin} | ${c.text.replace(/\s+/g, ' ')}`);
  }
}

const docs = (await call('/api/search', 'return await api.getDocs()')).filter(
  (d) => d.ownership === 'local' && d.name.toLowerCase().includes(filter),
);
console.error(`watching ${docs.map((d) => d.name).join(', ')}`);
await Promise.all(docs.map((d) => watch(d).catch((e) => console.log(`${d.name} | watcher stopped | ${e.message}`))));
