import { isHem } from '../draft/muller/waistcoatEdges';
import { transferGeometry } from '../draft/muller/waistcoatTransfer';
import { dartGuide, dartStations, dartTravel } from '../draft/muller/waistcoatDart';
import { bbox, toSvgD } from '../geom/path';
import { addedDarts, fittedWaistcoat, frontAlteration, necklinePath, slashGeometry, type WaistcoatBlock, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';

/** One SVG unit is a centimetre. The downloadable drawing contains only the fitted outlines. */
export function waistcoatDrawing(block: WaistcoatBlock, fit: WaistcoatFit, preview: boolean) {
  const { front, back, buttons } = fittedWaistcoat(block, fit);
  const split = fit.extra?.transfer && !fit.released ? transferGeometry(block, fit.extra, frontAlteration(block, fit)) : undefined;
  const marks = buttons.map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="${preview ? .32 : .15}"/>`).join('');
  if (preview) {
    // Fixed framing keeps the pivot and pointer coordinates still during a cut.
    const { origin, rotated } = slashGeometry(block, fit);
    const move = frontAlteration(block, fit);
    const tip = move(block.tip);
    const waist = move(dartStations(block)[1].waist);
    const { centre, direction, a, b } = dartGuide(block, move);
    const slope = Math.atan2(direction.y, direction.x) * 180 / Math.PI;
    const bounds = bbox(block.front);
    const x = bounds.min.x - 8, y = bounds.min.y - 3;
    const w = bounds.max.x - x + 9, h = bounds.max.y - y + 6;
    // toSvgD closes rings. Omit its final Z on the open neckline.
    const neckline = toSvgD(necklinePath(block)).replace(/Z$/, '');
    const grip = buttons[3]!;
    const pt = (p: typeof tip) => `${p.x} ${p.y}`;
    return `<svg viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${split ? `Front with ${fit.extra?.transfer}% of original dart intake transferred.` : fit.released ? 'Front with the original dart released. Dashed lines show the original cut.' : 'Choose a point on the blue V edge. Drag the button side up to open the waist dart.'}" fill="none">
      <defs><clipPath id="fit-front-clip"><path d="${toSvgD(front)}"/></clipPath></defs>
      <path d="${toSvgD(front)}" fill="#e3eee6" stroke="#294437" stroke-width=".24"/>
      <path d="${toSvgD(block.front)}" stroke="#a05428" stroke-width=".18" stroke-dasharray=".6 .45"/>
      <g stroke="#294437" stroke-width=".18">${marks}</g>
      ${split ? split.darts.map(d => `<path d="M ${d.map(pt).join(' L ')}" stroke="${d === split.added ? '#7846a0' : '#00766e'}" stroke-width=".42"/>`).join('') : fit.released ? '' : `<path d="M ${pt(tip)} L ${pt(origin)} ${pt(rotated)} Z" fill="#ebb66c" stroke="#a05428" stroke-width=".15"/>
      <path d="M ${pt(tip)} L ${pt(origin)}" stroke="#255da0" stroke-width=".22" stroke-dasharray=".45 .4"/>
      <g data-cut="rotate">
        <path clip-path="url(#fit-front-clip)" d="M ${pt(tip)} L ${pt(origin)} H ${x + w} V ${y + h} H ${b.x} L ${pt(b)} ${pt(waist)} Z"
          fill="#c08136" fill-opacity=".11"/>
        <g data-cut="fine" transform="translate(${grip.x - 5} ${grip.y})">
          <circle r="3.1" fill="transparent"/>
          <circle r="2.22" fill="#a05428" stroke="white" stroke-width=".24"/>
          <path d="M 0 -1.14 V 1.14 M -.64 -.5 L 0 -1.14 .64 -.5 M -.64 .5 L 0 1.14 .64 .5" stroke="white" stroke-width=".25"/>
        </g>
      </g>
      <g stroke="#255da0">
        <circle cx="${tip.x}" cy="${tip.y}" r=".86" fill="white" stroke-width=".3"/>
        <circle cx="${tip.x}" cy="${tip.y}" r=".36" fill="#255da0"/>
        <g data-cut="slash">
          <path d="${neckline}" stroke-width="4.6" stroke="transparent"/>
          <path d="${neckline}" stroke-width=".42"/>
          <circle cx="${origin.x}" cy="${origin.y}" r="1.02" fill="white" stroke-width=".42"/>
        </g>
      </g>
      <g data-cut="dart" stroke="#00766e" stroke-width=".25">
        <title>Move dart along hem</title>
        <path d="M ${pt(a)} L ${pt(b)}"/>
        <g transform="translate(${pt(centre)}) rotate(${slope})">
          <g transform="translate(${-fit.dart / 10} 0)">
            <path d="M ${-dartTravel / 10} 0 H ${dartTravel / 10}" stroke-dasharray=".4 .4"/>
            <path d="M 0 -.75 V .75"/>
          </g>
          <circle r="3.5" fill="transparent" stroke="none"/>
          <rect x="-2.9" y="-1.9" width="5.8" height="3.8" rx="1.9" fill="#00766e" stroke="white"/>
          <path d="M -1.65 0 H 1.65 M -.85 -.8 L -1.65 0 -.85 .8 M .85 -.8 L 1.65 0 .85 .8" stroke="white"/>
        </g>
      </g>`}
    </svg>`;
  }

  const a = bbox(back), b = bbox(front);
  const next = 3 + a.max.x - a.min.x;
  const width = Math.ceil(next + b.max.x - b.min.x + 1);
  const height = Math.ceil(11 + Math.max(a.max.y - a.min.y, b.max.y - b.min.y));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 10}mm" height="${height * 10}mm" viewBox="0 0 ${width} ${height}">
  <title>Müller waistcoat · fitted net pattern</title>
  <g fill="none" stroke="#111" stroke-width=".03" stroke-linejoin="round">
    <g id="back" transform="translate(${1 - a.min.x} ${9 - a.min.y})"><path d="${toSvgD(back)}"/></g>
    <g id="front" transform="translate(${next - b.min.x} ${9 - b.min.y})">
      <path d="${toSvgD(front)}"/>
      <g id="button-centres">${marks}</g>
    </g>
    <rect id="scale-check" x="${width - 6}" y="1" width="5" height="5"/>
  </g>
  <g font-family="sans-serif" font-size=".48" fill="#111">
    <text x="1" y="2" font-size=".78">Müller waistcoat · net pattern</text>
    <text x="1" y="3.2">Per front · waist ease ${fit.ease} mm · balance ${fit.balance} mm · V wedge ${fit.wedge} mm${fit.wedge ? ` at ${fit.height} mm above first button` : ''}</text>
    <text x="1" y="4.3">Mirror each piece for the opposite side. Add seam allowances before cutting.</text>
    <text x="${width - 3.5}" y="3.6" text-anchor="middle">50 mm</text>
    ${fit.released ? '<text x="1" y="5.4">Original front dart released into ease.</text>' : ''}
    ${fit.dart ? `<text x="1" y="5.4">Dart moved ${Math.abs(fit.dart)} mm toward the ${fit.dart > 0 ? 'buttons' : 'side seam'} along the hem.</text>` : ''}
    ${split ? `<text x="1" y="6.4">Transferred ${fit.extra?.transfer}% of original waist and hem intake to the added ${fit.extra?.intake} mm dart.</text>` : fit.extra ? `<text x="1" y="6.4">Additional ${addedDarts(fit).every(d => isHem(d.side)) ? 'hem ' : ''}dart${fit.more ? 's' : ''} · ${addedDarts(fit).map(d => d.intake).join(' / ')} mm intake on each original front</text>` : ''}
    <text x="1" y="8">BACK</text><text x="${next}" y="8">FRONT</text>
  </g>
</svg>`;
}
