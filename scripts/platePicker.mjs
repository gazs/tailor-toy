/**
 * The dev-server half of the interactive landmark picker (`plate.html`).
 *
 * ---------------------------------------------------------------------------
 * WHY A SERVER AT ALL
 * ---------------------------------------------------------------------------
 * Two things the page cannot do on its own, and one it must not.
 *
 *   **must not: fit the plate.**  `scripts/plate.py` is the committed, authoritative
 *   fit, and README's calibration table is its output. A TypeScript copy of the least
 *   squares would be a second implementation of the one number the whole exercise
 *   turns on, and `docs/mistakes.md` §17 is exactly that story — *the duplicate goes
 *   stale, not the original*. So every recalculation, on every click, shells out to
 *   `plate.py calibrate --json`. It costs about 0.2s per click (interpreter start plus
 *   numpy) and buys the guarantee that what the picker shows and what `python3
 *   scripts/plate.py calibrate` prints cannot disagree.
 *
 *   **cannot: read the draft's points.**  The swap detector has to compare a clicked
 *   dot against *every point the draft resolves*, not just the landmarks — the dot
 *   taken by mistake is usually one that is not a landmark at all (A and C were not).
 *   Those come from `scripts/dumpPoints.ts`, which reads the draft registry; the
 *   server loads it through Vite's own SSR pipeline, so it is the same code the tests
 *   run.
 *
 *   **cannot: write landmarks.json.**  A browser download lands the file in
 *   ~/Downloads and asks the user to move it over the checkout by hand. That is a step
 *   with a stale-file failure mode — calibrate against the copy you did not replace —
 *   in a tool whose entire purpose is catching exactly that class of unnoticed error.
 *   A POST to the dev server writes the file in place. It is a dev-only plugin, active
 *   only under the Plate page/`vite`, never in a build.
 *
 * Plain `.mjs` rather than `.ts` because the repo carries no `@types/node`, and
 * `scripts/smoke.mjs` already set that precedent for the node-side scripts.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DOCS = join(ROOT, 'docs');
const PLATE_PY = join(ROOT, 'scripts', 'plate.py');
const PREFIX = '/__plate/';

/** Refuse anything that resolves outside docs/, or is not a JSON file. */
function safeDocPath(rel) {
  const abs = resolve(ROOT, rel ?? '');
  const inside = relative(DOCS, abs);
  if (inside.startsWith('..') || inside.startsWith(sep) || !abs.endsWith('.json')) {
    throw new Error(`refusing ${rel}: files written here live under docs/ and end in .json`);
  }
  return abs;
}

/** Every `landmarks.json` under docs/, so the page can offer a plate to open. */
async function findLandmarkFiles(dir, found = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) await findLandmarkFiles(abs, found);
    else if (entry.name === 'landmarks.json') found.push(relative(ROOT, abs).split(sep).join(posix.sep));
  }
  return found;
}

function run(cmd, args) {
  return new Promise((res, rej) => {
    execFile(cmd, args, { maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) rej(new Error(`${cmd} ${args.join(' ')}\n${stderr || err.message}`));
      else res(stdout);
    });
  });
}

/**
 * Fit through `plate.py`, from a landmark set that is not on disk yet.
 *
 * Temp files rather than stdin because `calibrate` takes two paths and reads them
 * itself; teaching it to read stdin would be new surface on the authoritative script
 * in order to save this function four lines.
 */
async function calibrate(doc, points) {
  const dir = await mkdtemp(join(tmpdir(), 'plate-'));
  try {
    const docPath = join(dir, 'landmarks.json');
    await writeFile(docPath, JSON.stringify(doc));
    const args = [PLATE_PY, 'calibrate', docPath];
    if (points) {
      const pointsPath = join(dir, 'points.json');
      await writeFile(pointsPath, JSON.stringify(points));
      args.push(pointsPath);
    }
    args.push('--json');
    return JSON.parse(await run('python3', args));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// --------------------------------------------------------------------------
// Writing landmarks.json back
// --------------------------------------------------------------------------

const num = (n) => JSON.stringify(n);

/** A number to be written exactly as spelled — `-4.130`, not `-4.13`. */
class Fixed {
  constructor(text) {
    this.text = text;
  }
}

/**
 * The landmark ids **in the order the file lists them**.
 *
 * JavaScript objects will not hold this order: `{"0":…, "7":…, "1":…}` comes back from
 * `JSON.parse` renumbered 0, 1, 2, … because integer-like keys sort ahead of the rest.
 * The committed file's order is not alphabetical and is not accidental — it walks the
 * draft, and it keeps each confusable pair adjacent (12 beside 24, 3 beside A, 22
 * beside 23), which is half of what makes the file reviewable. So the order is read
 * off the text and carried separately.
 *
 * The scan is textual, so it assumes the schema it is written for: a landmark's value is
 * `px`, `in` and an optional `note`, with no nested object and no brace inside a note.
 * Anything else and the order is simply not recovered — the file still round-trips, it
 * just comes back in JavaScript's order rather than its own.
 */
export function landmarkOrder(text) {
  const start = text.indexOf('"landmarks"');
  if (start < 0) return [];
  const open = text.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (; end < text.length; end += 1) {
    if (text[end] === '{') depth += 1;
    else if (text[end] === '}' && (depth -= 1) === 0) break;
  }
  return [...text.slice(open + 1, end).matchAll(/"([^"]+)"\s*:\s*\{/g)].map((m) => m[1]);
}

/**
 * Serialise the landmark document the way the file is already written by hand.
 *
 * `JSON.stringify(doc, null, 2)` would put every `px`, `in` and `note` on its own
 * line, turning a 55-line reviewable file into 300 lines and making the next diff
 * useless. The file's whole justification (its own `_comment` says so) is that it is
 * *reviewable*, so the writer reproduces its layout: one line per landmark, the three
 * columns aligned, number arrays inline, comment arrays one string per line.
 */
export function formatLandmarkDoc(doc, order) {
  const out = [];
  for (const [key, value] of Object.entries(doc)) {
    if (key === 'landmarks') out.push(`  "landmarks": {\n${formatLandmarks(value, order)}\n  }`);
    else out.push(`  ${JSON.stringify(key)}: ${formatValue(value, '  ')}`);
  }
  return `{\n${out.join(',\n')}\n}\n`;
}

function formatValue(v, indent) {
  if (v instanceof Fixed) return v.text;
  if (Array.isArray(v)) {
    // Numbers stay on one line (a coefficient triple is one fact); strings get a line
    // each, which is how the top-level `_comment` is written.
    if (v.every((x) => typeof x === 'number' || x instanceof Fixed)) {
      return `[${v.map((x) => formatValue(x, indent)).join(', ')}]`;
    }
    return `[\n${v.map((x) => `${indent}  ${JSON.stringify(x)}`).join(',\n')}\n${indent}]`;
  }
  if (v !== null && typeof v === 'object') {
    const body = Object.entries(v)
      .map(([k, x]) => `${indent}  ${JSON.stringify(k)}: ${formatValue(x, `${indent}  `)}`)
      .join(',\n');
    return `{\n${body}\n${indent}}`;
  }
  return JSON.stringify(v);
}

function formatLandmarks(landmarks, order) {
  // The file's order first, then anything added since, appended rather than sorted in —
  // a new landmark should appear where it was added, not sink into the numbering.
  const known = order ?? [];
  const ids = [...known.filter((id) => id in landmarks), ...Object.keys(landmarks).filter((id) => !known.includes(id))];
  const rows = ids.map((id) => ({
    id: `${JSON.stringify(id)}:`,
    px: `"px": [${landmarks[id].px.map(num).join(', ')}],`,
    in: `"in": [${landmarks[id].in.map(num).join(', ')}]`,
    note: landmarks[id].note,
  }));
  const w = (f) => Math.max(...rows.map((r) => r[f].length));
  const [wid, wpx, win] = [w('id'), w('px'), w('in')];
  return rows
    .map((r, i) => {
      const head = `    ${r.id.padEnd(wid)} { ${r.px.padEnd(wpx)} `;
      const tail = r.note === undefined ? `${r.in} }` : `${`${r.in},`.padEnd(win + 1)} "note": ${JSON.stringify(r.note)} }`;
      return head + tail + (i === rows.length - 1 ? '' : ',');
    })
    .join('\n');
}

/**
 * Refresh the cached `fit` block from the live fit.
 *
 * It is a convenience copy of `plate.py`'s output, and a copy goes stale — the §17
 * failure in miniature. Rewriting it on every save is the cheapest way for it to stay
 * true.
 *
 * `rotation_deg` is the one entry the fit does not determine outright: a plate has two
 * axis rotations, and this single figure is its overall turn, written as the mean of the
 * two because that says something about both axes.
 */
function refreshedFit(existing, a) {
  // Spelled to a fixed number of decimals, trailing zeros and all, so the block reads
  // as "the fit to this precision" and two saves of the same landmarks give byte-identical files.
  const f = (x, p) => new Fixed(x.toFixed(p));
  return {
    ...(existing?._comment === undefined ? {} : { _comment: existing._comment }),
    px: a.px.map((c, i) => f(c, i === 2 ? 2 : 3)),
    py: a.py.map((c, i) => f(c, i === 2 ? 2 : 3)),
    px_per_in_horizontal: f(a.px_per_in_horizontal, 2),
    px_per_in_vertical: f(a.px_per_in_vertical, 2),
    rotation_deg: f((-a.horizontal_deg + a.vertical_deg) / 2, 1),
    horizontal_stretch: f(a.aspect, 3),
    axes_apart_deg: f(a.axes_apart_deg, 2),
    residual_mean_in: f(a.residual_mean_in, 3),
    residual_worst_in: f(a.residual_worst_in, 3),
  };
}

// --------------------------------------------------------------------------

async function body(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

/** @returns {import('vite').Plugin} */
export function platePicker() {
  return {
    name: 'plate-picker',
    apply: 'serve',
    configureServer(server) {
      const points = async (draft) => {
        if (!draft) return null;
        const mod = await server.ssrLoadModule('/scripts/dumpPoints.ts');
        return mod.draftPoints(draft);
      };

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(PREFIX)) return next();
        const url = new URL(req.url, 'http://localhost');
        const send = (code, obj) => {
          res.statusCode = code;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(obj));
        };
        try {
          switch (url.pathname.slice(PREFIX.length)) {
            case 'docs': {
              const mod = await server.ssrLoadModule('/scripts/dumpPoints.ts');
              return send(200, {
                files: await findLandmarkFiles(DOCS),
                drafts: mod.DRAFT_NAMES,
              });
            }
            case 'doc': {
              const file = url.searchParams.get('file');
              const text = await readFile(safeDocPath(file), 'utf8');
              const doc = JSON.parse(text);
              // The plate sits beside its landmark file; Vite serves the checkout, so
              // the page can just <img src> it at its own URL.
              const dir = file.split('/').slice(0, -1).join('/');
              return send(200, { file, doc, order: landmarkOrder(text), imageUrl: `/${dir}/${doc.image}` });
            }
            case 'points':
              return send(200, await points(url.searchParams.get('draft')));
            case 'calibrate': {
              const { doc, draft } = await body(req);
              return send(200, await calibrate(doc, await points(draft)));
            }
            case 'save': {
              const { file, doc, draft, order } = await body(req);
              const path = safeDocPath(file);
              const a = await calibrate(doc, await points(draft));
              const text = formatLandmarkDoc({ ...doc, fit: refreshedFit(doc.fit, a) }, order);
              await writeFile(path, text);
              return send(200, { written: file, bytes: text.length });
            }
            case 'trace-save': {
              // The Shaper page's draw-a-line save. Its own file, not a landmark file: no
              // fit to refresh and no order to preserve, just the clicked run written
              // where the plate is so the two sit together.
              const { file, doc } = await body(req);
              const path = safeDocPath(file);
              const text = `${JSON.stringify(doc, null, 1)}\n`;
              await writeFile(path, text);
              return send(200, { written: file, bytes: text.length });
            }
            default:
              return send(404, { error: `no such endpoint: ${url.pathname}` });
          }
        } catch (e) {
          return send(500, { error: String(e.message ?? e) });
        }
      });
    },
  };
}
