/** Run with node_modules/.bin/vite-node scripts/cpg4-overlay.ts.
 * Use the same page and fixed frame as the Plate panel. No outline fitting.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { PLUS_FOURS as mod } from '../src/draft/cpg/sports';
import type { Point, Path } from '../src/geom/types';

const plate = mod.source.plate!;
const file = readFileSync(plate, 'base64');
const { sx, sy, bx, by } = JSON.parse(readFileSync(plate.replace('.jpg', '-frame.json'), 'utf8'));
const { width, height } = await sharp(plate).metadata();
const out = 'dist/diagram-4';
mkdirSync(out, { recursive: true });
const image = `<image width="${width}" height="${height}" xlink:href="data:image/jpeg;base64,${file}"/>`;
const point = (p: Point) => [bx + sx * p.x, by - sy * p.y].map((n) => n.toFixed(2)).join(' ');
const draw = (p: Path) =>
  'M' +
  point(p.start) +
  p.segments
    .map((s) =>
      s.kind === 'line' ? 'L' + point(s.to) : 'C' + point(s.c1) + ' ' + point(s.c2) + ' ' + point(s.to),
    )
    .join('') +
  'Z';
const palette = {
  topside: '#006bd6',
  underside: '#d44313',
  strap: '#008061',
  details: '#a01181',
  grid: '#4e6c84',
};
const names = Object.keys(palette) as (keyof typeof palette)[];
const labels = ['Topside', 'Underside', 'Strap', 'Darts & folds', 'Guides'];
function tracing(fall: number) {
  const { pieces, annotations } = mod.draft(mod.exampleMeasures, { fall });
  const shapes = pieces.map(
    (p) => `<path class="${p.label}" stroke="${palette[p.label as keyof typeof palette]}" d="${draw(p.path)}"/>`,
  );
  const marks = (annotations ?? []).map((g) => {
    if (g.kind !== 'guide') return '';
    const grid = g.role === 'construction';
    return `<path class="${grid ? 'grid' : 'details'}" stroke="${grid ? palette.grid : palette.details}" stroke-width="${grid ? 1 : 1.55}" ${grid ? 'stroke-dasharray="5 6"' : ''} d="M${point(g.a)}L${point(g.b)}"/>`;
  });
  return `<g class="drawing" fill="none" stroke-width="2.15" stroke-linejoin="round" opacity="0.93">${shapes.join('')}${marks.join('')}</g>`;
}
const ns = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const choices = [10, 11, 12];
const legend = names
  .map(
    (name, i) =>
      `<g transform="translate(${[36, 200, 372, 510, 704][i]} 98)"><path d="M0 0h30" stroke="${palette[name]}" stroke-width="4"/><text x="42" y="6" font-size="18">${labels[i]!.replace('&', '&amp;')}</text></g>`,
  )
  .join('');
const panels = [false, true]
  .map(
    (overlay, i) => `
 <g transform="translate(${i * 632 + 20} 128)">
 <rect width="622" height="1136" fill="white"/>
 <text x="24" y="34" font-size="21" font-weight="bold">${overlay ? 'Draft  ·  10 in printed minimum fall' : 'Original engraving'}</text>
 <svg y="49" width="622" height="1080" viewBox="82 57 622 1080">${image}${overlay ? tracing(choices[0]!) : ''}</svg>
 </g>`,
  )
  .join('');
const svg = `<svg ${ns} width="1294" height="1318" viewBox="0 0 1294 1318" font-family="Arial, sans-serif" fill="#142c36">
<rect width="1294" height="1318" fill="#f1f3f2"/>
<text x="34" y="56" font-size="38" font-weight="bold">Diagram 4   /   Plus fours</text>
<text x="1256" y="52" font-size="19" text-anchor="end">Pocket CPG   ·   17th edition   ·   pp. 18–19</text>
${legend}<text x="1256" y="104" text-anchor="end" font-size="18">Black lines show the original engraving.</text>
${panels}
<text x="35" y="1297" font-size="18">Both panels use the same scale and origin. The draft follows the printed measurements where the engraving differs.</text></svg>`;
await sharp(new TextEncoder().encode(svg))
  .png()
  .toFile(out + '/overlay.png');
writeFileSync(
  out + '/overlay.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diagram 4 · Plus fours</title>
<style>body{margin:0;background:#eef1ee;color:#182e36;font:16px/1.45 system-ui}main{display:flex;align-items:start;max-width:1200px;margin:auto;gap:2em;padding:2em}aside{position:sticky;top:2em;flex:0 0 320px}h1{font:600 34px Georgia;margin:.2em 0}h2{font-size:17px;border-top:1px solid #b6c4bf;padding-top:1em}label{display:block;margin:.4em 0}select,input[type=range]{width:100%;font:inherit}select{padding:6px}input{accent-color:#164c5c}svg{background:white;width:100%;height:auto}small{letter-spacing:.06em}p{font-size:15px}@media(max-width:800px){main{display:block;padding:1em}aside{position:static}label{display:inline-block;margin-right:1em}}</style>
<main><aside><small>POCKET CPG · 17TH EDITION</small><h1>Plus fours</h1>Diagram 4 · pages 18–19
<p>32″ waist · 38″ seat · 42″ side seam<br>30″ leg · 12½″ small</p>
<h2>Fall from 8 to 9</h2><select aria-label="Fall" id="fall"><option>10″ · printed minimum</option><option>11″</option><option>12″ · printed maximum</option></select>
<h2>Overlay</h2>
${names.map((key, i) => `<label style="color:${palette[key]}"><input type="checkbox" checked data-layer="${key}"> ${labels[i]}</label>`).join('')}
<label>Drawing opacity<input id="ink" type="range" min="0" max="100" value="93"></label>
<label>Engraving opacity<input id="paper" type="range" min="0" max="100" value="100"></label>
<h2>Check the reading</h2><p>The scan stays fixed at O. Compare 16–19 at the waist, 23–24 along the back, and 10–11 at the hem. The 2½″ intake is shared across three darts on each half.</p>
<p>The back inseam measures 0.15″ longer at 10″ fall. The side seam leaves a corner at the waist. Both edges are shown as drafted.</p></aside>
<svg ${ns} viewBox="82 57 622 1120" aria-label="Diagram 4 with measured outlines and markings">${image}${choices.map((v, i) => `<g class="option" style="display:${i ? 'none' : 'inline'}">${tracing(v)}</g>`).join('')}</svg></main>
<script>
const show=(q,f)=>document.querySelectorAll(q).forEach(f);
document.querySelector('#fall').onchange=function(){show('.option',(e,i)=>e.style.display=i===this.selectedIndex?'inline':'none')};
show('[data-layer]',c=>c.onchange=()=>show('.'+c.dataset.layer,e=>e.style.display=c.checked?'inline':'none'));
for(const [id,part] of [['ink','.drawing'],['paper','image']])document.getElementById(id).oninput=function(){show(part,e=>e.style.opacity=this.value/100)};
</script></html>`,
);
