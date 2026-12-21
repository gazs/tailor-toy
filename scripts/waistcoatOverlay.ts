import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { WAISTCOATS } from '../src/draft/cpg/waistcoats';
import type { Point, Path } from '../src/geom/types';

// Fixed construction grid from A–10 and O–2. Neither frame uses outline fitting.
export async function renderWaistcoatOverlay(n: 9 | 10 | 12) {
  const db = n === 10,
    strap = n === 12,
    detailed = db || strap;
  const mod = WAISTCOATS.find(
    (m) => m.key === (strap ? 'cpg-backless-dress-waistcoat' : db ? 'cpg-db-waistcoat' : 'cpg-sb-waistcoat'),
  )!;
  const pages = strap ? '34–35' : db ? '30–31' : '28–29';
  const plate = mod.source.plate!;
  const file = readFileSync(plate, 'base64');
  const sx = strap ? 488 / 21.75 : (db ? 450 : 499) / 19.75,
    dy = strap ? 407 : db ? 406 : 419,
    sy = dy / (strap ? 17.75 : 16.75);
  const tilt = Math.atan2(strap ? 5 : 7, dy);
  const { width, height } = await sharp(plate).metadata();
  const out = 'dist/diagram-' + n;
  mkdirSync(out, { recursive: true });
  const image = `<image width="${width}" height="${height}" xlink:href="data:image/jpeg;base64,${file}"/>`;
  const point = (p: Point) =>
    [
      (strap ? 150 : db ? 147 : 141) + sx * p.x * Math.cos(tilt) - sy * p.y * Math.sin(tilt),
      (strap ? 124 : db ? 140 : 142) + sx * p.x * Math.sin(tilt) + sy * p.y * Math.cos(tilt),
    ]
      .map((n) => n.toFixed(2))
      .join(' ');
  const draw = (p: Path) =>
    'M' +
    point(p.start) +
    p.segments
      .map((s) =>
        s.kind === 'line' ? 'L' + point(s.to) : 'C' + point(s.c1) + ' ' + point(s.c2) + ' ' + point(s.to),
      )
      .join('') +
    'Z';
  const palette: Record<string, string> = {
    back: '#006bd6',
    forepart: '#d44313',
    details: '#008061',
    grid: '#7454a8',
    lapel: '#007458',
    darts: '#cc1960',
    pockets: '#1358ac',
    closures: '#8343b1',
  };
  const names = detailed
    ? ['back', 'forepart', 'lapel', 'darts', 'pockets', 'closures', 'grid']
    : ['back', 'forepart', 'details', 'grid'];
  const labels = strap
    ? ['Straps', 'Forepart', 'Lapel', 'Dart', 'Pocket', 'Fastenings', 'Construction']
    : db
      ? ['Back', 'Forepart', 'Sewn-on lapel', 'Darts', 'Pockets', 'Buttons & holes', 'Construction']
      : ['Back', 'Forepart', 'Welts, cut & opening', 'Construction'];
  function tracing() {
    const { pieces, annotations } = mod.draft(mod.exampleMeasures);
    const shapes = pieces.map((p) => {
      const layer = strap && p.label?.endsWith('strap') ? 'back' : p.label;
      if (layer !== 'back' && layer !== 'forepart') throw Error('Unknown piece ' + layer);
      return `<path class="${layer}" stroke="${palette[layer]}" d="${draw(p.path)}"/>`;
    });
    const marks = (annotations ?? []).map((g) => {
      if (g.kind === 'mark') return '';
      if (g.kind === 'button')
        return `<circle class="closures" stroke="${palette.closures}" stroke-width="1.45" cx="${point(g.at).split(' ')[0]}" cy="${point(g.at).split(' ')[1]}" r="${(sx * g.diameter) / 2}"/>`;
      const grid = g.role === 'construction';
      const layer = grid
        ? 'grid'
        : 'detail' in g
          ? g.detail === 'buckle'
            ? 'back'
            : String(g.detail)
          : 'details';
      return `<path class="${layer}" stroke="${palette[layer]}" stroke-width="${grid ? 1 : 1.65}" ${grid ? 'stroke-dasharray="5 6"' : ''} d="M${point(g.a)}L${point(g.b)}"/>`;
    });
    return `<g class="drawing" fill="none" stroke-width="2.15" stroke-linejoin="round" opacity="0.93">${shapes.join('')}${marks.join('')}</g>`;
  }
  const ns = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';

  const legend = names
    .map(
      (name, i) =>
        `<g transform="translate(${(detailed ? [34, 152, 300, 489, 615, 754, 961] : [36, 156, 300, 555])[i]} 98)"><path d="M0 0h30" stroke="${palette[name]}" stroke-width="4"/><text x="42" y="6" font-size="18">${labels[i]!.replace('&', '&amp;')}</text></g>`,
    )
    .join('');
  const panels = [false, true]
    .map(
      (overlay, i) => `
 <g transform="translate(${i * 632 + 20} 128)">
 <rect width="622" height="754" fill="white"/>
 <text x="24" y="34" font-size="21" font-weight="bold">${overlay ? (strap ? 'Backless draft  ·  19½″ scale' : db ? 'Draft  ·  3½″ S.B. back neck' : 'Draft  ·  24⅜″ estimated length') : 'Original engraving'}</text>
 <svg y="${strap ? 70 : 49}" width="622" height="${strap ? 638 : 702}" viewBox="${strap ? '90 34 622 638' : '90 75 622 702'}">${image}${overlay ? tracing() : ''}</svg>
 </g>`,
    )
    .join('');
  const svg = `<svg ${ns} width="1294" height="940" viewBox="0 0 1294 940" font-family="Arial, sans-serif" fill="#142c36">
<rect width="1294" height="940" fill="#f1f3f2"/>
<text x="34" y="56" font-size="38" font-weight="bold">Diagram ${n}   /   ${mod.name}</text>
<text x="1256" y="52" font-size="19" text-anchor="end">Pocket CPG   ·   17th edition   ·   pp. ${pages}</text>
${legend}<text opacity="${detailed ? 0 : 1}" x="1256" y="104" text-anchor="end" font-size="18">Black lines show the original engraving.</text>
${panels}
<text x="35" y="916" font-size="18">${strap ? 'The dashed lines on the engraving show the backless style. The solid full back and wide shoulder belong to the other style.' : db ? 'Estimated dart intakes · ⅜″ at the hem and ⅛″ near 10. Green follows the sewn-on lapel from the shoulder to 30.' : 'The estimated length replaces the printed 25½″. The green tick marks the centre-front crossing.'}</text></svg>`;
  await sharp(new TextEncoder().encode(svg))
    .png()
    .toFile(out + '/overlay.png');
  if (db) {
    const clean = `<svg ${ns} width="820" height="1140" viewBox="310 100 410 570"><rect x="310" y="100" width="410" height="570" fill="white"/><style>.grid,.back{display:none}</style>${tracing()}</svg>`;
    await sharp(new TextEncoder().encode(clean))
      .png()
      .toFile(out + '/forepart.png');
  }
  writeFileSync(
    out + '/overlay.html',
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diagram ${n} · ${mod.name}</title>
<style>body{margin:0;background:#eef1ee;color:#182e36;font:16px/1.45 system-ui}main{display:flex;align-items:start;max-width:1200px;margin:auto;gap:2em;padding:2em}aside{position:sticky;top:2em;flex:0 0 320px}h1{font:600 34px Georgia;margin:.2em 0}h2{font-size:17px;border-top:1px solid #b6c4bf;padding-top:1em}label{display:block;margin:.4em 0}select,input[type=range]{width:100%;font:inherit}select{padding:6px}input{accent-color:#164c5c}svg{background:white;width:100%;height:auto}small{letter-spacing:.06em}p{font-size:15px}@media(max-width:800px){main{display:block;padding:1em}aside{position:static}label{display:inline-block;margin-right:1em}}</style>
<main><aside><small>POCKET CPG · 17TH EDITION</small><h1>${mod.name}</h1>Diagram ${n} · pages ${pages}
<p>${strap ? '40″ chest · 37″ waist · 17½″ waist length<br>25½″ full length' : `36″ chest · 33″ waist · 16½″ waist length<br>${db ? '3″ from 11 to 23' : '12″ opening · 24⅜″ estimated length · 25½″ printed'}`}</p>
<h2>Overlay</h2>
${names.map((key, i) => `<label style="color:${palette[key]}"><input type="checkbox" checked data-layer="${key}"> ${labels[i]}</label>`).join('')}
<label>Drawing opacity<input id="ink" type="range" min="0" max="100" value="93"></label>
<label>Engraving opacity<input id="paper" type="range" min="0" max="100" value="${detailed ? 35 : 100}"></label>
<h2>Measurements</h2>${
      strap
        ? `<p>Follow the dashed outlines for the backless option. Remove 3″ from the shoulder at 36 and match 6–37 to 12–36.</p><p>The waist strap measures 1½″ at centre back and 2¼″ at the side. Its height follows the engraving.</p><p>Measure 12–29 using the full length less O–5 plus 1¼″. The dart takes out ¼″ through the pocket. Lapel, welt, buttons and curves are estimated.</p>`
        : db
          ? `<p>Estimated intakes are ⅜″ at the hem and ⅛″ near 10. Green traces the sewn-on lapel, including the attachment from 17 through 10 to 30.</p><p>O–5 uses the S.B. rule of ⅙ scale plus ½″, giving 3½″. The printed 1″ addition appears to be a misprint.</p>
<p>Read 21–24 as 11–24 at the waist. The back side seam is ⅜″ longer. The text places 29 below 3. The engraving labels the front waist cut 29.</p>
<p>The front extends 3½″ at 30 and 2½″ at 31. The height of 30, lapel, welts, buttons and cuts are estimated.</p>`
          : `<p>Follow the curved back neck from O to 6, then measure from 17 to 26 for the opening or to 24 for the length. The green tick shows where the sloping edge crosses centre front. The draft adds 1¼″ for making up to both measurements.</p>
<p>The lower welt measures 4¾″ and the upper welt 4¼″. Their heights and slopes are estimated from the engraving.</p>`
    }
<p>The overlay uses the printed grid spans A–10 and O–2. It follows the tilt of the page.</p></aside>
<svg ${ns} viewBox="${strap ? '90 34 622 638' : '90 75 622 702'}" aria-label="Diagram ${n} with measured outlines and markings"><g opacity="${detailed ? 0.35 : 1}" id="plate">${image}</g>${tracing()}</svg></main>
<script>
const show=(q,f)=>document.querySelectorAll(q).forEach(f);
show('[data-layer]',c=>c.onchange=()=>show('.'+c.dataset.layer,e=>e.style.display=c.checked?'inline':'none'));
for(const [id,part] of [['ink','.drawing'],['paper','#plate']])document.getElementById(id).oninput=function(){show(part,e=>e.style.opacity=this.value/100)};
</script></html>`,
  );
}
