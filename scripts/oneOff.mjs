/**
 * The one-off endpoints, dev only — a sibling of `platePicker.mjs`:
 *
 *  - `POST /__oneoff/save { slug, doc }` writes `src/draft/oneOff/saved/<slug>.json`, after
 *    the document has passed `oneOffServer.ts#check` (resolves, validates, draws).
 *  - `POST /__oneoff/ask { prompt, doc }` asks the model for a document and checks it the
 *    same way, once more with the complaints if the first answer will not build.
 *
 * The model is reached through the `claude` CLI in print mode, which runs on the tailor's
 * own Claude Code login rather than an API key — nothing to configure and nothing billed
 * by the token beyond the subscription. A scratch working directory keeps this repo's own
 * instructions out of the call; `--tools ""` keeps it to one answer.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PREFIX = '/__oneoff/';
const SAVED = join(ROOT, 'src', 'draft', 'oneOff', 'saved');
const MODEL = process.env.ONEOFF_MODEL ?? 'sonnet';

const GRAMMAR = `
THE DRAFTING LANGUAGE (a point's "at"). Names are point ids, measures, derived quantities
(workingScale, chestScale) or the document's own figure keys; fractions are exact (½, 2½, 3/8).
  "<d> up from <P>"  "<d> down from <P>"  "<d> left from <P>"  "<d> right from <P>"
  "halfway <A> to <B>"       "<d> from <A> toward <B>"        "plumb from <A>, level from <B>"
  "at x = <n>, y = <n>"      "x of <P>"  "y of <P>"  "<A>-<B>" (the length of the line A to B)
  "sweep <P> about <C> by <d>, clockwise|anticlockwise"
  "square off <d> from <A>, toward <B>"     "square off <d> from <A>, away from <B>"
  "on <A> to <B>, level with <P>"           "on <A> to <B>, <d> above <P>"
  "from <A> along <B>, meeting <C> to <D>"  "bisect <A> <V> <B> by <d>"
  "with n = <expr>, m = <expr>: <expr>"     brackets nest: "¾ up from (1 right from 30)"
Arithmetic anywhere a length goes: "workingScale / 6 + ½ down from 24".

THE DOCUMENT is JSON: { base, name, styles?, figures?, points?, edges?, pieces?, joins?, lapel?, marks?, notes? }.
- styles: names from the base's style list, merged in first. Prefer a style over rewriting what it does.
- figures: [{ key, label, value, min, max, step, unit: "in"|"cm"|"deg"|"x", basis: "read"|"guessed", why }] — every
  number you invent goes here, basis "guessed", and is then used by name in an "at" or as a curve's depth.
- points: { drop: [ids], replace: [{ id, part, reading, at }], insertAfter: { "<existing id>": [{ id, part, reading, at }] },
  onEdge: [{ id, part, reading, edge: "<base edge>", along: <0..1> | nearest: "<id>" }] }.
  A replaced point keeps its place in resolution order; an inserted one resolves right after the id it is under,
  and may only use points resolved before it. reading: a sentence saying why it is where it is.
  An onEdge point sits ON a base edge — where a new seam leaves an old one — a fraction along it or where it
  passes nearest a point; it resolves after the table, so only edges you set and portions may use it.
- edges: { drop: [names], set: { "<name>": { from: "<id>", stretches: [ {line: "<id>"} | {curve: "<id>", two of:
  depth (number or figure key) + toward "<id>", flat "start"|"end", bearing <deg> (+ bearingAt), smooth: true}
  | {portion: "<base edge>", to: "<id>"} ] } } }.
  A portion is the stretch of a base edge from where the run is to the point, both on that edge — how a base
  edge is cut in two at an onEdge point: set "x upper" from its start {portion to the point} and "x lower"
  from the point {portion to its end}, then walk the two halves on the two pieces.
  An edge is drawn in the direction its base recipe names — read the walks to see which way each is walked.
- pieces: { "<label>": { start: "<id>", walk: ["<edge>", "-<edge>" (walked backwards), ["<edge>", <allowance>]] } | null }.
  A walk must close: each edge must start where the previous one ended.
- joins: { "<joinName>": { onto: ["<piece>", "<edge>"], moving: ["<piece>", "<edge>"], crossing: ["<arriving edge>", "<leaving edge>"],
  body: ["<id in onto>", "<id in moving>"], toward: "<id>", lap?: "seamed"|"net", corners?: ["<edge leaving the corner on onto>",
  "<same on moving>"] } | null }. Corners default to the crossing edges walked away from the corner; name them where the
  seam starts at a step rather than on the crossing edge.
- lapel: { crease: ["<foot id>", "<head id>"], point, notch, edges: [names] } | null.
- marks: { buttons: [ids] }.   notes: sentences for the tailor about what is still open.
Change the least that answers the request. Never invent a figure without declaring it. Keep every
existing point the base's edges still need unless you also replace those edges.
`;

const POINT_DEF = {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'part', 'reading', 'at'],
      properties: { id: { type: 'string' }, part: { type: 'string' }, reading: { type: 'string' }, at: { type: 'string' } },
    };

// Plain draft 2020-12 with nothing the API's own validator objects to: no tuples, no $ref.
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['base', 'name'],
  properties: {
    base: { type: 'string' },
    name: { type: 'string' },
    styles: { type: 'array', items: { type: 'string' } },
    figures: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'label', 'value', 'min', 'max', 'step', 'unit', 'basis', 'why'],
        properties: {
          key: { type: 'string' }, label: { type: 'string' }, value: { type: 'number' }, min: { type: 'number' },
          max: { type: 'number' }, step: { type: 'number' }, unit: { type: 'string', enum: ['in', 'cm', 'deg', 'x'] },
          basis: { type: 'string', enum: ['read', 'guessed'] }, why: { type: 'string' },
        },
      },
    },
    points: {
      type: 'object',
      additionalProperties: false,
      properties: {
        drop: { type: 'array', items: { type: 'string' } },
        replace: { type: 'array', items: POINT_DEF },
        insertAfter: { type: 'object', additionalProperties: { type: 'array', items: POINT_DEF } },
        onEdge: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'part', 'reading', 'edge'],
            properties: {
              id: { type: 'string' }, part: { type: 'string' }, reading: { type: 'string' }, edge: { type: 'string' },
              along: { type: 'number' }, nearest: { type: 'string' },
            },
          },
        },
      },
    },
    edges: {
      type: 'object',
      additionalProperties: false,
      properties: {
        drop: { type: 'array', items: { type: 'string' } },
        set: {
          type: 'object',
          additionalProperties: {
            type: 'object',
            additionalProperties: false,
            required: ['from', 'stretches'],
            properties: {
              from: { type: 'string' },
              stretches: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    line: { type: 'string' },
                    curve: { type: 'string' },
                    depth: { anyOf: [{ type: 'number' }, { type: 'string' }] },
                    toward: { type: 'string' },
                    flat: { type: 'string', enum: ['start', 'end'] },
                    bearing: { type: 'number' },
                    bearingAt: { type: 'string', enum: ['start', 'end'] },
                    smooth: { type: 'boolean' },
                    portion: { type: 'string' },
                    to: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    pieces: {
      type: 'object',
      additionalProperties: {
        anyOf: [{ type: 'null' }, { type: 'object',
        required: ['start', 'walk'],
        properties: {
          start: { type: 'string' },
          walk: { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'number' }] }, minItems: 2, maxItems: 2 }] } },
        } }],
      },
    },
    joins: {
      type: 'object',
      additionalProperties: {
        anyOf: [{ type: 'null' }, { type: 'object',
        required: ['onto', 'moving', 'crossing', 'body', 'toward'],
        properties: {
          onto: { type: 'array', items: { type: 'string' } },
          moving: { type: 'array', items: { type: 'string' } },
          crossing: { type: 'array', items: { type: 'string' } },
          corners: { type: 'array', items: { type: 'string' } },
          body: { type: 'array', items: { type: 'string' } },
          toward: { type: 'string' },
          lap: { type: 'string', enum: ['seamed', 'net'] },
          crossingEdge: { type: 'string' },
        } }],
      },
    },
    lapel: {
      anyOf: [{ type: 'null' }, { type: 'object',
      required: ['crease', 'point', 'notch', 'edges'],
      properties: {
        crease: { type: 'array', items: { type: 'string' } },
        point: { type: 'string' },
        notch: { type: 'string' },
        edges: { type: 'array', items: { type: 'string' } },
      } }],
    },
    marks: { type: 'object', properties: { buttons: { type: 'array', items: { type: 'string' } } } },
    notes: { type: 'array', items: { type: 'string' } },
  },
};

async function body(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

/** One turn of the CLI in print mode, on the login it already has. */
function claude(system, prompt) {
  return new Promise(async (resolve, reject) => {
    const cwd = await mkdtemp(join(tmpdir(), 'oneoff-'));
    const args = [
      '-p', '--no-session-persistence', '--output-format', 'json', '--tools', '',
      '--model', MODEL, '--system-prompt', system, '--json-schema', JSON.stringify(SCHEMA),
    ];
    // Not `--bare`: that skips the keychain too, and the login is the whole point. The
    // scratch cwd keeps this repo's own instructions out of the call; CLAUDECODE is unset
    // so a dev server started from inside a Claude Code session can still spawn one.
    const env = { ...process.env };
    delete env.CLAUDECODE;
    const child = execFile('claude', args, { cwd, maxBuffer: 64 * 1024 * 1024, env }, (err, stdout, stderr) => {
      if (err && !stdout) return reject(new Error(`claude (exit ${err.code}): ${stderr || err.message}`));
      let out;
      try {
        out = JSON.parse(stdout);
      } catch {
        return reject(new Error(`claude: unreadable reply: ${stdout.slice(0, 200)}`));
      }
      if (out.is_error) return reject(new Error(`claude: ${out.result}`));
      const structured = out.structured_output ?? out.result;
      if (typeof structured === 'object' && structured !== null) return resolve(structured);
      try {
        return resolve(JSON.parse(String(structured).replace(/^```(?:json)?\s*|\s*```$/g, '')));
      } catch {
        return reject(new Error(`claude: the reply is not a document: ${String(structured).slice(0, 300)}`));
      }
    });
    child.stdin.end(prompt);
  });
}

export function oneOff() {
  return {
    name: 'one-off',
    apply: 'serve',
    configureServer(server) {
      const load = () => server.ssrLoadModule('/scripts/oneOffServer.ts');

      const ask = async (prompt, doc) => {
        const mod = await load();
        const ctx = mod.context(doc.base);
        const system =
          'You draft tailoring pattern variations for a cutter, as a JSON document over a base draft. ' +
          'Answer with the document only, nothing else. ' + GRAMMAR +
          '\nTHE BASE:\n' + JSON.stringify(ctx, null, 1);
        const current = JSON.stringify(mod.merged(doc), null, 1);
        let answer = await claude(system, `The document now (styles already merged in — restate what you keep):\n${current}\n\nThe cutter asks: ${prompt}`);
        let { problems } = mod.check(answer);
        if (problems.length > 0) {
          answer = await claude(
            system,
            `The document now:\n${current}\n\nThe cutter asks: ${prompt}\n\nYou answered:\n${JSON.stringify(answer, null, 1)}\n\nThat will not build:\n- ${problems.join('\n- ')}\n\nAnswer again with the whole document, corrected.`,
          );
          ({ problems } = mod.check(answer));
        }
        return { doc: answer, problems };
      };

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(PREFIX)) return next();
        const send = (code, obj) => {
          res.statusCode = code;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(obj));
        };
        try {
          switch (req.url.slice(PREFIX.length)) {
            case 'save': {
              const { slug, doc } = await body(req);
              if (!/^[a-z0-9][a-z0-9-]*$/.test(slug ?? '')) return send(400, { error: 'the slug is letters, digits and dashes' });
              const { problems } = (await load()).check(doc);
              if (problems.length > 0) return send(400, { error: problems.join('; ') });
              const file = join(SAVED, `${slug}.json`);
              await writeFile(file, `${JSON.stringify(doc, null, 2)}\n`);
              return send(200, { written: `src/draft/oneOff/saved/${slug}.json` });
            }
            case 'ask': {
              const { prompt, doc } = await body(req);
              if (!prompt || !doc?.base) return send(400, { error: 'ask needs a prompt and a document with a base' });
              const r = await ask(prompt, doc);
              if (r.problems.length > 0) return send(200, { doc: r.doc, error: `the model's document will not build: ${r.problems.join('; ')}` });
              return send(200, r);
            }
            default:
              return send(404, { error: `no such endpoint: ${req.url}` });
          }
        } catch (e) {
          return send(500, { error: String(e.message ?? e) });
        }
      });
    },
  };
}
