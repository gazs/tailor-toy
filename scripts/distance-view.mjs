import { minClearance } from '../src/photoFit/fit.ts';
import { mannequin, draw } from './yaw-render.mjs';
import bodies from './yaw-bodies.json';
const el = (id) => document.getElementById(id);
const data = (await (await fetch('/scripts/distance-check.csv')).text())
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => {
    const [id, view, pose, mm, distance, angle, exact, yaw, delta, clearance] = line.split(',');
    return {
      id: +id,
      view,
      pose,
      mm: +mm,
      distance: +distance,
      angle: +angle,
      exact: +exact,
      yaw: parseFloat(yaw),
      delta: parseFloat(delta),
      clearance: parseFloat(clearance),
    };
  });
const median = (a) => {
  a = a.filter(Number.isFinite).sort((a, b) => a - b);
  return a.length ? ((a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2).toFixed(1) : '—';
};
bodies.slice(0, 12).forEach((_, i) => el('body').add(new Option(i + 1, i)));
let current, mesh, down;
function show() {
  const id = +el('body').value,
    view = el('view').value,
    pose = el('pose').value,
    angle = +el('angle').value;
  const body = bodies[id];
  if (id !== current) {
    mesh = mannequin(body);
    down = [...mesh.slice(0, 2), mannequin(body, 0)[2]];
    current = id;
  }
  const group = data.filter((d) => d.view === view && d.pose === pose);
  const main = document.querySelector('main');
  main.replaceChildren();
  el('summary').replaceChildren();
  for (const d of group.filter((d) => d.id === id && d.angle === angle)) {
    const cell = document.createElement('div');
    const canvas = document.createElement('canvas');
    canvas.width = 576;
    canvas.height = 768;
    const f = d.mm / (0.8 * Math.hypot(36, 24)),
      dist = d.distance / (body.height * 0.0254);
    draw(canvas, pose === 'away' ? mesh : down, body.height, view, angle, dist, f);
    const caption = document.createElement('span');
    const format = (x, u) => (Number.isFinite(x) ? x.toFixed(1) + u : 'Unavailable');
    caption.innerText = 'Yaw ' + format(d.yaw, '°') + '\nWidth Δ ' + format(d.delta, ' mm');
    if (view === 'front')
      caption.innerText += '\n' + (d.clearance < minClearance ? 'Retake advised' : 'Arms clear');
    if (Math.abs(d.delta) > 25) caption.className = 'bad';
    cell.append(d.mm + ' mm · ' + d.distance.toFixed(2) + ' m', canvas, caption);
    main.append(cell);
    const fill = Math.round((100 * f) / dist);
    const pairs = group.filter(
      (r) => r.mm === d.mm && Math.round((100 * f * heightMetres(r)) / r.distance) === fill,
    );
    const used = pairs.filter((r) => Math.abs(r.yaw) <= 25);
    const errors = pairs.map((r) => Math.abs(r.delta));
    const values = [
      d.mm + ' mm',
      fill + '%',
      median(errors) + ' mm',
      errors.filter((x) => x > 25).length + ' / ' + errors.filter(Number.isFinite).length,
      used.length + ' / ' + pairs.length,
      used.length
        ? (used.reduce((s, r) => s + Math.abs(r.yaw - r.angle), 0) / used.length).toFixed(1) + '°'
        : '—',
    ];
    const tr = el('summary').insertRow();
    for (const v of values) tr.insertCell().textContent = v;
  }
}
function heightMetres(r) {
  return bodies[r.id].height * 0.0254;
}
for (const id of ['body', 'view', 'pose', 'angle']) el(id).onchange = show;
show();
