import example from './lounge-example/result.json';
import { mannequin, draw } from './yaw-render.mjs';
import { LOUNGE_JACKET_MODULE as lounge } from '../src/draft/mtoc/loungeJacketModule.ts';
import { toSvgD } from '../src/geom/path.ts';
import { toSvgMatrix } from '../src/geom/mat.ts';
import { MTOC_ROWS } from '../src/draft/sizeCharts.ts';
import { proportionsForChest } from '../src/draft/proportions.ts';
import { readSheet, sheetFileName } from '../src/draft/measureSheet.ts';
const el = (id) => document.getElementById(id);
const fmt = (x) => x.toFixed(1);
const modes = ['tape', 'photo'];
let mode = 'tape';
const cache = {};
const { original, results, tapes, guesses } = example;
for (const view of ['front', 'side']) {
  for (const id of ['photos', 'masks']) {
    const src = '/scripts/lounge-example/' + view + (id === 'photos' ? '' : '-mask') + '.png';
    el(id).innerHTML +=
      '<div><a href="' +
      src +
      '"><img src="' +
      src +
      '" alt="' +
      view +
      ' ' +
      id +
      '"></a>' +
      (id === 'photos'
        ? view === 'front'
          ? 'Front · PNG'
          : 'Side · PNG'
        : view === 'front'
          ? 'Front mask'
          : 'Side mask') +
      '</div>';
  }
}
function jacket(values) {
  const { chest, waist, seat, naturalWaist } = values;
  const xBack = proportionsForChest(chest, { ...MTOC_ROWS, overshoulder: MTOC_ROWS.overShoulder }).acrossBack;
  const measures = { ...lounge.exampleMeasures, chest, waist, seat, naturalWaist, xBack };
  const problems = lounge.validate(measures);
  if (problems.length) throw Error(problems.join(' '));
  return { measures, ...lounge.draft(measures) };
}
const drafts = Object.fromEntries(modes.map((key) => [key, jacket(results[key].values)]));
const path = (p, style) =>
  '<path d="' + toSvgD(p.path) + '" transform="' + toSvgMatrix(p.transform) + '" ' + style + '/>';
function download(id, name, mime, contents) {
  const link = el(id);
  if (link.href) URL.revokeObjectURL(link.href);
  link.download = name;
  link.href = URL.createObjectURL(new Blob([contents], { type: mime }));
}
function pattern() {
  const svg = el('draft'),
    current = drafts[mode],
    other = drafts[mode === 'photo' ? 'tape' : 'photo'];
  const pieces = current.pieces
    .map((p) => path(p, 'fill="#d6e9e1" stroke="#155a55" stroke-width=".075"'))
    .join('');
  const alt = el('compare').checked
    ? other.pieces
        .map((p) => path(p, 'fill="none" stroke="#bf612a" stroke-dasharray=".26 .16" stroke-width=".065"'))
        .join('')
    : '';
  const guides = current.annotations
    .map((a) => {
      if (a.kind === 'guide') {
        const mark = a.role === 'marking' || a.role === 'fold';
        if (!mark && !el('guides').checked) return '';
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
  const { x, y, width, height } = svg.firstElementChild.getBBox();
  svg.setAttribute('viewBox', [x - 1, y - 1, width + 2, height + 2].join(' '));
  const copy = svg.cloneNode(true);
  copy.firstElementChild.innerHTML = pieces + guides;
  copy.setAttribute('width', width + 2 + 'in');
  copy.setAttribute('height', height + 2 + 'in');
  download('svg', 'lounge-' + mode + '.svg', 'image/svg+xml', new XMLSerializer().serializeToString(copy));
}
function row(id, ...cells) {
  const tr = el(id).insertRow();
  for (const c of cells) tr.insertCell().textContent = c;
}
function show(key) {
  mode = key;
  for (const m of modes) el(m).setAttribute('aria-pressed', String(m === mode));
  const { values: v, mae, backMax, bellyMax } = results[mode],
    { measures } = drafts[mode];
  const note =
    'Synthetic figure 01 · ' +
    fmt(original.height * 2.54) +
    ' cm tall · ' +
    example.distanceCm +
    ' cm phone distance supplied · ' +
    (mode === 'tape' ? 'Chest, waist and seat supplied' : 'All three girths estimated from the masks');
  el('context').textContent = note;
  const sheet = {
    kind: 'measure-sheet',
    version: 1,
    customer: 'Figure 01 ' + mode,
    taken: '',
    draft: lounge.key,
    units: 'in',
    measures,
    figures: {},
    notes: note + '. Experimental. Check half back, length and balance.',
  };
  const checked = readSheet(sheet, () => lounge);
  if (!checked.ok) throw Error(checked.problems.join(' '));
  download('sheet', sheetFileName(sheet), 'application/json', JSON.stringify(sheet, null, 2));
  pattern();
  const mesh = (cache[mode] ??= mannequin(v).slice(0, 1));
  for (const view of ['front', 'side']) draw(el(view), mesh, v.height, view, 0);
  el('error').textContent =
    'Mean outline error ' +
    fmt(mae) +
    ' mm. Largest gaps at the back and abdomen were ' +
    fmt(backMax) +
    ' and ' +
    fmt(bellyMax) +
    ' mm.';
  for (const id of ['girths', 'shape', 'more']) el(id).replaceChildren();
  for (const k of ['chest', 'waist', 'seat'])
    row('girths', k[0].toUpperCase() + k.slice(1), fmt(guesses[k]), fmt(tapes[k]), fmt(v[k] * 2.54));
  el('warning').textContent =
    'The estimated seat is ' +
    fmt(tapes.seat - guesses.seat) +
    ' cm too small. ' +
    (mode === 'tape' ? 'This draft uses the tape.' : 'Check the fit over the hips.');
  for (const [k, label] of Object.entries({
    stance: 'Stance',
    hollow: 'Back waist gap',
    abdomen: 'Abdomen',
    lowerAbdomen: 'Lower abdomen',
    naturalWaist: 'Nape to waist',
    round: 'Back roundness',
    chestDepth: 'Chest depth',
    outsideLeg: 'Outside leg',
    seatShape: 'Seat shape',
  })) {
    row(
      ['round', 'chestDepth', 'outsideLeg', 'seatShape'].includes(k) ? 'more' : 'shape',
      label,
      fmt(original[k] * 25.4),
      fmt(v[k] * 25.4),
    );
  }
  for (const view of ['front', 'side'])
    row(
      'more',
      view + ' yaw',
      'True ' + example.meta[view].yaw + '°',
      'Fitted ' + fmt(results[mode][view].camera.yaw) + '°',
    );
  el('mapping').textContent =
    'Nape to waist ' +
    fmt(v.naturalWaist * 2.54) +
    ' cm · Half back ' +
    fmt(measures.xBack * 2.54) +
    ' cm · Coat length ' +
    fmt(measures.fullLength * 2.54) +
    ' cm';
}
for (const m of modes) el(m).onclick = () => show(m);
for (const id of ['compare', 'guides']) el(id).onchange = pattern;
show(mode);
