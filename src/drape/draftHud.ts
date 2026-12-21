import type { Point } from '../geom/types';
import { unmirrored, type Panel } from '../draft/sewingPlan';
import type { DrapeGarment } from './garments';
import { viewerData } from './viewerData';

const coords = (points: readonly Point[]) => points.map(p => `${p.x},${p.y}`).join(' ');

function preview(garment: DrapeGarment, panel: Panel, index: number) {
  const { points, label } = panel;
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const pad = Math.max(w, h) * 0.03;
  const outline = coords(points);
  const guides = (garment.draftPrint?.[label] ?? []).map(a => a.kind === 'guide'
    ? `<polyline points="${coords([a.a, a.b])}"/>`
    : `<circle cx="${a.at.x}" cy="${a.at.y}" r="${pad / 6}" fill="#ad4328" stroke="none"/>`);
  const folds = [garment.grain, garment.creases, garment.folds].flatMap(lines =>
    (lines[label] ?? []).map(line => `<polyline points="${coords(line)}"/>`));
  const tile = document.createElement('figure');
  tile.innerHTML = `<svg aria-hidden="true" viewBox="${x-pad} ${y-pad} ${w+2*pad} ${h+2*pad}">
    <clipPath id="draft-piece-${index}"><polygon points="${outline}"/></clipPath>
    <polygon points="${outline}" fill="#f4ecd7" stroke="currentColor"/>
    <g clip-path="url(#draft-piece-${index})" fill="none" stroke="#67958e">
      ${guides.join('')}
      <g stroke="#a24c37" stroke-dasharray="4 3">${folds.join('')}</g>
    </g>
  </svg>`;
  const caption = document.createElement('figcaption');
  caption.textContent = label;
  tile.append(caption);
  return tile;
}

export function draftHud(hud: HTMLDetailsElement, standalone: boolean) {
  const body = hud.querySelector('section')!;
  let current: DrapeGarment | undefined;
  function render() {
    if (!hud.open || !current || body.childElementCount) return;
    const garment = current;
    const title = document.createElement('strong');
    title.textContent = garment.name;
    const grid = document.createElement('div');
    const pieces = garment.plan.panels.filter(p => p.label === unmirrored(p.label) && p.points.length);
    grid.append(...pieces.map((panel, i) => preview(garment, panel, i)));
    body.append(title, grid);
    const draft = viewerData[garment.key]?.draft;
    if (!standalone && draft) {
      const link = document.createElement('a');
      link.href = '/index.html#' + encodeURIComponent(draft);
      link.target = '_blank';
      link.textContent = 'Open base draft ↗';
      body.append(link);
    }
  }
  hud.ontoggle = render;
  return (garment?: DrapeGarment) => {
    if (current === garment) return;
    current = garment;
    hud.hidden = !current;
    body.replaceChildren();
    render();
  };
}
