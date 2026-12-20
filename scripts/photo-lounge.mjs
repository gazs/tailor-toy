import example from './lounge-example/result.json';
import { mannequin, draw } from './yaw-render.mjs';
import { jacket, pattern as renderDraft, measureSheet } from '../src/photoFit/lounge.ts';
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
const drafts = Object.fromEntries(modes.map((key) => [key, jacket(results[key].values)]));
function pattern() {
  renderDraft(drafts[mode], mode, drafts[mode === 'photo' ? 'tape' : 'photo']);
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
  measureSheet(measures, 'Figure 01 ' + mode, note);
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
