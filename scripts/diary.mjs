import { readdir, readFile, realpath } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { Marked } from 'marked';
import sharp from 'sharp';

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

// Only publish images explicitly referenced by Markdown. Keep originals out of the build.
async function imageFiles(folder, href, files) {
  const path = await realpath(resolve(folder, decodeURIComponent(href)));
  if (!path.startsWith(await realpath(folder) + sep)) throw Error('Image outside entry folder');
  const source = await readFile(path);
  const name = createHash('sha256').update(source).digest('hex').slice(0, 20);
  const full = name + '.webp';
  const preview = name + '-small.webp';
  const image = sharp(source).autoOrient();
  const { data, info } = await image.clone().resize({ width: 2560, withoutEnlargement: true })
    .webp({ quality: 92 }).toBuffer({ resolveWithObject: true });
  files.set(full, data);
  if (info.width > 840) {
    files.set(preview, await image.resize(840).webp({ quality: 86 }).toBuffer());
  }
  return { full, preview: files.has(preview) ? preview : full, ...info };
}

export async function renderDiary(root, home) {
  const files = new Map();
  const articles = [];
  const template = await readFile(new URL('./diary.html', import.meta.url), 'utf8');
  const page = (title, body) => template.replace(/{{(home|title|body)}}/g,
    (_, key) => ({ home, title: escape(title), body })[key]);
  for (const slug of (await readdir(root)).sort().reverse()) {
    if (!/^\d{4}-/.test(slug)) continue;
    const date = slug.slice(0, 10);
    const day = new Date(date);
    if (!/^\d{4}-\d\d-\d\d(-[a-z0-9-]+)?$/.test(slug) || !Number.isFinite(+day)
      || !day.toISOString().startsWith(date)) throw Error('Invalid diary folder: ' + slug);
    const folder = join(root, slug);
    const markdown = (await readFile(join(folder, 'index.md'), 'utf8')).trim();
    if (!markdown) continue;
    const images = new Map();
    const parser = new Marked({
      renderer: {
        image({ href, text }) {
          const { full, preview, width, height } = images.get(href);
          const sources = preview === full ? '' :
            ' srcset="' + preview + ' 840w, ' + full + ' ' + width + 'w" sizes="(max-width: 756px) 90vw, 680px"';
          return `<a class="zoom" href="${full}" aria-label="Enlarge image${text ? ' — ' + escape(text) : ''}"><img src="${preview}"${sources} width="${width}" height="${height}" loading="lazy" alt="${escape(text)}"></a>`;
        },
        heading(token) {
          const content = this.parser.parseInline(token.tokens);
          const level = Math.min(6, token.depth + 1);
          return `<h${level}>${content}</h${level}>`;
        },
      },
    });
    const tokens = parser.lexer(markdown);
    parser.walkTokens(tokens, token => {
      if (token.type === 'image') images.set(token.href, null);
    });
    for (const href of images.keys()) {
      try {
        images.set(href, await imageFiles(folder, href, files));
      } catch (cause) {
        throw Error(`Cannot publish image "${href}" in diary/${slug}: ${cause.message}`, { cause });
      }
    }
    const label = dateFormat.format(day);
    const article = `<article id="${slug}"><a class="date" href="${slug}.html"><time datetime="${date}">${label}</time></a>
      ${parser.parser(tokens)}</article>`;
    articles.push(article);
    const title = tokens[0]?.type === 'heading' ? tokens[0].text : label;
    files.set(slug + '.html', page(title, article + `<a href="./#${slug}">← All entries</a>`));
  }
  files.set('index.html', page('Development diary', articles.join('\n') ||
    '<p class="empty">No entries yet.</p>'));
  return files;
}

export function diary(home = '../index.html', root = resolve('diary')) {
  return {
    name: 'development-diary',
    async generateBundle() {
      for (const [name, source] of await renderDiary(root, home)) {
        this.emitFile({ type: 'asset', fileName: 'diary/' + name, source });
      }
    },
    configureServer(server) {
      let pages;
      server.watcher.on('all', (_, path) => {
        if (path.startsWith(root + sep) || path.endsWith('/scripts/diary.html')) pages = undefined;
      });
      server.middlewares.use('/diary', async (req, res, next) => {
        try {
          const name = req.url.split('?')[0].slice(1) || 'index.html';
          pages ??= renderDiary(root, '../drape.html');
          const content = (await pages).get(name);
          if (!content) return res.writeHead(404).end('Diary entry not found');
          res.setHeader('Content-Type', name.endsWith('.webp') ? 'image/webp' : 'text/html; charset=utf-8');
          res.end(content);
        } catch (error) {
          pages = undefined;
          next(error);
        }
      });
    },
  };
}
