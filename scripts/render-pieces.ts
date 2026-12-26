/**
 * Render any registered draft's pieces to a standalone SVG — the headless look.
 *
 * The viewer (`npm run dev`) is the tailor's instrument; this is the quick check the
 * lounge and reefer reviews showed is worth having without a dev server: draw the cut
 * outlines, the annotations and the labelled points, open the file, and *look* —
 * `docs/mistakes.md` is full of defects (the dart bridges, the RD loop) that passed
 * every numeric test and were caught by an eye on the drawn piece.
 *
 *   npx vite-node scripts/render-pieces.ts mtoc-reefer-jacket [out.svg]
 *   npx vite-node scripts/render-pieces.ts mtoc-reefer-jacket --view 14,24,12,9 --png
 *
 * The first argument is a `DraftModule.key` (run with none to list them); the SVG
 * lands beside it or at the named path. Pieces are drawn where the draft lays them —
 * overlapping on shared construction lines — because that overlap is how the books
 * draw them and half of what is worth looking at.
 *
 * `--view x,y,w,h` draws one region instead of the whole draft, in the SVG's own
 * inches — the space the pieces are handed back in, y DOWN, so a point at 7in below
 * the top line is y=7. The corner of a hem is a `--view`, not a hand-edited `viewBox`.
 *
 * `--png` rasterises what was written, through the Quick Look thumbnailer that is
 * already on the machine, and prints the PNG's path last — which is the file to open.
 * Reading an SVG costs a second command every time otherwise. The box drawn is always
 * SQUARE, whatever was asked for: that thumbnailer fills a square and does not keep an
 * aspect, so a tall draft rendered into the tight box came back stretched sideways.
 */

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

import { DRAFT_MODULES, getDraftModule } from '../src/draft/modules';
import type { Path } from '../src/geom/types';

declare const process: { argv: readonly string[]; exit(code: number): never };

const argv = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv[i + 1];
};
const wantPng = argv.includes('--png');
const view = flag('--view');
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1] === '--view'));

const key = positional[0];
if (key === undefined) {
  console.log('render-pieces: which draft? one of:');
  for (const mod of DRAFT_MODULES) console.log(`  ${mod.key}`);
  process.exit(1);
}
const mod = getDraftModule(key);
const out = positional[1] ?? `/tmp/${key}.svg`;
const m = mod.exampleMeasures;
const { pieces, annotations } = mod.draft(m);
const points = mod.points(m);

function d(path: Path): string {
  let s = `M ${path.start.x} ${path.start.y}`;
  for (const seg of path.segments) {
    s +=
      seg.kind === 'line'
        ? ` L ${seg.to.x} ${seg.to.y}`
        : ` C ${seg.c1.x} ${seg.c1.y} ${seg.c2.x} ${seg.c2.y} ${seg.to.x} ${seg.to.y}`;
  }
  return s + ' Z';
}

// Pieces and annotations are in world space (y down); module.points are in drafting
// space (y up), so those flip here and nothing else does.
const xs: number[] = [];
const ys: number[] = [];
for (const p of points) {
  xs.push(p.at.x);
  ys.push(-p.at.y);
}
const pad = 2;
let [minX, minY, w, h] = [
  Math.min(...xs) - pad,
  Math.min(...ys) - pad,
  Math.max(...xs) - Math.min(...xs) + 2 * pad,
  Math.max(...ys) - Math.min(...ys) + 2 * pad,
];
if (view !== undefined) {
  const n = view.split(',').map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) {
    console.log('render-pieces: --view wants x,y,w,h in the SVG\'s inches, y down');
    process.exit(1);
  }
  [minX, minY, w, h] = n as [number, number, number, number];
}

// One rule for both: the long side lands at LONG_PX, so a region comes out as big as the
// whole draft does and a reader shows it at the same size either way.
const LONG_PX = 1400;

// The Quick Look thumbnailer `--png` goes through returns a SQUARE image and fills it,
// so anything taller than it is wide came back stretched sideways — a trouser at nearly
// two to one, which reads as a draft drawn wrong. Padding the box to a square first
// costs whitespace and keeps every angle honest.
const side = Math.max(w, h);
minX -= (side - w) / 2;
minY -= (side - h) / 2;
w = side;
h = side;

const scale = LONG_PX / Math.max(w, h);

let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${w} ${h}" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}">\n`;
svg += `<rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="white"/>\n`;
for (const a of annotations) {
  if (a.kind === 'button') {
    // The circle and its cross, at the size the button will be sewn on.
    const r = a.diameter / 2;
    svg += `<circle cx="${a.at.x}" cy="${a.at.y}" r="${r}" fill="none" stroke="#c33" stroke-width="0.03"/>`;
    svg += `<line x1="${a.at.x - r}" y1="${a.at.y}" x2="${a.at.x + r}" y2="${a.at.y}" stroke="#c33" stroke-width="0.03"/>`;
    svg += `<line x1="${a.at.x}" y1="${a.at.y - r}" x2="${a.at.x}" y2="${a.at.y + r}" stroke="#c33" stroke-width="0.03"/>\n`;
    continue;
  }
  if (a.kind !== 'guide') continue;
  const marking = a.role === 'fold' || a.role === 'marking';
  const dash = marking ? '' : ' stroke-dasharray="0.15 0.1"';
  const colour = marking || a.role === 'optional' ? '#c33' : '#999';
  if (a.role === 'optional') svg += `<text x="${a.b.x + 0.12}" y="${a.b.y}" font-size="0.32" fill="#c33">optional</text>`;
  svg += `<line x1="${a.a.x}" y1="${a.a.y}" x2="${a.b.x}" y2="${a.b.y}" stroke="${colour}" stroke-width="0.02"${dash}/>\n`;
}
for (const piece of pieces) {
  svg += `<path d="${d(piece.path)}" fill="none" stroke="black" stroke-width="0.05"/>\n`;
}
for (const p of points) {
  svg += `<circle cx="${p.at.x}" cy="${-p.at.y}" r="0.07" fill="#c00"/>`;
  svg += `<text x="${p.at.x + 0.12}" y="${-p.at.y - 0.1}" font-size="0.32" fill="#c00">${p.id}</text>\n`;
}
svg += '</svg>\n';
writeFileSync(out, svg);
console.log(
  `${pieces.length} pieces, ${points.length} points (${mod.name})` +
    (view === undefined ? '' : `, view ${minX},${minY} ${w}x${h} in`),
);
console.log(`  ${out}`);

if (wantPng) {
  // qlmanage writes <name>.svg.png into the directory it is given, and says nothing
  // useful on stdout — the path is derived, not parsed.
  const dir = out.includes('/') ? out.slice(0, out.lastIndexOf('/')) : '.';
  execFileSync('qlmanage', ['-t', '-s', String(LONG_PX), '-o', dir, out], { encoding: 'utf8' });
  console.log(`  ${dir}/${out.slice(out.lastIndexOf('/') + 1)}.png`);
}
