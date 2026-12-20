import { mannequin, draw } from './yaw-render.mjs';
import bodies from './yaw-bodies.json';
const el = (id) => document.getElementById(id);
const rows = (await (await fetch('/scripts/mediapipe-yaw.csv')).text())
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => {
    const [id, variant, view, truth, state, estimate] = line.split(',');
    return { id: +id, variant, view, truth: +truth, state, estimate: estimate === '' ? NaN : +estimate };
  });
const angles = [-15, -10, -5, 0, 5, 10, 15];
const mean = (a) => (a.length ? (a.reduce((v, b) => v + b, 0) / a.length).toFixed(1) + '°' : '—');
const accepted = (d) => Math.abs(d.estimate) <= 5;
const target = (d) => Math.abs(d.truth) <= 5;
const fraction = (a) => a.filter(accepted).length + ' / ' + a.length;
const error = (d) => Math.abs(((d.estimate - d.truth + 540) % 360) - 180);
const line = (a) => '<tr>' + a.map((v) => '<td>' + v + '</td>').join('') + '</tr>';
el('angles').innerHTML =
  '<tr><th>True yaw</th>' + angles.map((a) => '<th>' + a + '°</th>').join('') + '</tr>';
for (const variant of ['complete', 'form'])
  for (const view of ['front', 'side']) {
    const group = rows.filter((r) => r.variant === variant && r.view === view);
    const measured = group.filter((d) => Number.isFinite(d.estimate));
    const usable = measured.filter((d) => Math.abs(d.estimate) <= 25);
    const label = variant === 'form' ? 'Dress form' : 'With head and arms';
    el('summary').innerHTML += line([
      label,
      view,
      measured.length + ' / ' + group.length,
      mean(measured.map(error)),
      measured.filter((d) => Math.abs(d.estimate) > 90).length,
      usable.length,
      mean(usable.map(error)),
      fraction(group.filter((d) => !target(d))),
      fraction(group.filter(target)),
    ]);
    el('angles').innerHTML += line([
      label + ' · ' + view,
      ...angles.map((a) => mean(usable.filter((d) => d.truth === a).map((d) => d.estimate))),
    ]);
  }
bodies.forEach((_, i) => el('figure').add(new Option(i + 1, i)));
let current, mesh;
function show() {
  const id = +el('figure').value;
  const variant = el('variant').value,
    view = el('view').value;
  if (current !== id) {
    mesh = mannequin(bodies[id]);
    current = id;
  }
  const container = document.querySelector('main');
  container.replaceChildren();
  const group = rows.filter((r) => r.id === id && r.variant === variant && r.view === view);
  for (const d of group) {
    const cell = document.createElement('div');
    const canvas = document.createElement('canvas');
    canvas.width = 432;
    canvas.height = 768;
    draw(canvas, variant === 'form' ? mesh.slice(0, 1) : mesh, bodies[id].height, view, d.truth);
    const reading = document.createElement('span');
    reading.textContent = Number.isFinite(d.estimate)
      ? d.estimate.toFixed(1) + '°'
      : { twisted: 'Axes disagree', missing: 'Unclear joints', undetected: 'No detection' }[d.state];
    if (!target(d) && accepted(d)) reading.className = 'bad';
    cell.append(d.truth + '°', canvas, reading);
    container.append(cell);
  }
  const measured = group.filter((d) => Number.isFinite(d.estimate));
  el('caption').textContent =
    measured.length + ' of 7 readings available · Mean absolute error ' + mean(measured.map(error));
}
for (const id of ['figure', 'variant', 'view']) el(id).onchange = show;
show();
