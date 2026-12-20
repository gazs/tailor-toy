import { LOUNGE_JACKET_MODULE as lounge } from '../draft/mtoc/loungeJacketModule';
import { toSvgD } from '../geom/path';
import { toSvgMatrix } from '../geom/mat';
import { MTOC_ROWS } from '../draft/sizeCharts';
import { proportionsForChest } from '../draft/proportions';
import { readSheet, sheetFileName } from '../draft/measureSheet';
import type { Piece } from '../model/types';
const el = (id: string) => document.getElementById(id)!;
export function jacket(values: { chest: number; waist: number; seat: number; naturalWaist: number }) {
  const { chest, waist, seat, naturalWaist } = values;
  const xBack = proportionsForChest(chest, { ...MTOC_ROWS, overshoulder: MTOC_ROWS.overShoulder }).acrossBack;
  const measures = { ...lounge.exampleMeasures, chest, waist, seat, naturalWaist, xBack };
  const problems = lounge.validate(measures);
  if (problems.length) throw Error(problems.join(' '));
  return { measures, ...lounge.draft(measures) };
}
const path = (p: Piece, style: string) =>
  '<path d="' + toSvgD(p.path) + '" transform="' + toSvgMatrix(p.transform) + '" ' + style + '/>';
function download(id: string, name: string, mime: string, contents: string) {
  const link = el(id) as HTMLAnchorElement;
  if (link.href) URL.revokeObjectURL(link.href);
  link.download = name;
  link.href = URL.createObjectURL(new Blob([contents], { type: mime }));
}
export function pattern(current: ReturnType<typeof jacket>, mode: string, other?: ReturnType<typeof jacket>) {
  const svg = document.querySelector<SVGSVGElement>('#draft')!;
  const pieces = current.pieces
    .map((p) => path(p, 'fill="#d6e9e1" stroke="#155a55" stroke-width=".075"'))
    .join('');
  const alt =
    other && (el('compare') as HTMLInputElement).checked
      ? other.pieces
          .map((p) => path(p, 'fill="none" stroke="#bf612a" stroke-dasharray=".26 .16" stroke-width=".065"'))
          .join('')
      : '';
  const guides = current.annotations
    .map((a) => {
      if (a.kind === 'guide') {
        const mark = a.role === 'marking' || a.role === 'fold';
        if (!mark && !(el('guides') as HTMLInputElement).checked) return '';
        return (
          '<line x1="' +
          a.a.x +
          '" y1="' +
          a.a.y +
          '" x2="' +
          a.b.x +
          '" y2="' +
          a.b.y +
          '" stroke="' +
          (mark ? '#225c57' : '#9aaba7') +
          '" stroke-width="' +
          (mark ? '.05' : '.026') +
          '"/>'
        );
      }
      if (a.kind === 'button')
        return (
          '<circle cx="' +
          a.at.x +
          '" cy="' +
          a.at.y +
          '" r="' +
          a.diameter / 2 +
          '" fill="none" stroke="#155a55" stroke-width=".05"/>'
        );
      return '';
    })
    .join('');
  svg.innerHTML = '<g>' + pieces + guides + alt + '</g>';
  const { x, y, width, height } = (svg.firstElementChild as SVGGraphicsElement).getBBox();
  svg.setAttribute('viewBox', [x - 1, y - 1, width + 2, height + 2].join(' '));
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.firstElementChild!.innerHTML = pieces + guides;
  copy.setAttribute('width', width + 2 + 'in');
  copy.setAttribute('height', height + 2 + 'in');
  download('svg', 'lounge-' + mode + '.svg', 'image/svg+xml', new XMLSerializer().serializeToString(copy));
}
export function measureSheet(
  measures: ReturnType<typeof jacket>['measures'],
  customer: string,
  note: string,
) {
  const sheet = {
    kind: 'measure-sheet' as const,
    version: 1 as const,
    customer,
    taken: '',
    draft: lounge.key,
    units: 'in' as const,
    measures,
    figures: {},
    notes: note + '. Experimental. Check half back, length and balance.',
  };
  const checked = readSheet(sheet, () => lounge);
  if (!checked.ok) throw Error(checked.problems.join(' '));
  download('sheet', sheetFileName(sheet), 'application/json', JSON.stringify(sheet, null, 2));
}
export function clearDraft() {
  el('lounge').hidden = true;
  el('draft').replaceChildren();
  for (const id of ['svg', 'sheet']) {
    const link = el(id) as HTMLAnchorElement;
    if (link.href) URL.revokeObjectURL(link.href);
    link.removeAttribute('href');
  }
}
export function showDraft(values: Parameters<typeof jacket>[0], measured: boolean) {
  const current = jacket(values);
  const note = measured
    ? 'Chest, waist and seat supplied.'
    : 'Girths estimated from silhouettes. Verify all three measurements before cutting.';
  el('lounge').hidden = false;
  const redraw = () => pattern(current, 'fit');
  el('guides').onchange = redraw;
  redraw();
  measureSheet(current.measures, 'Photo fit', note);
  const cm = (inches: number) => (inches * 2.54).toFixed(1);
  el('draftInfo').textContent =
    note +
    ' Nape to waist ' +
    cm(values.naturalWaist) +
    ' cm · Half back ' +
    cm(current.measures.xBack) +
    ' cm (chart) · Coat length ' +
    cm(current.measures.fullLength) +
    ' cm (book default).';
}
