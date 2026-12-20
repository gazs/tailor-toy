import { simulateLandmarks } from './yaw-simulation.mjs';
import { surface, level, render, torsoYaw } from '../src/photoFit/camera.ts';
import { customFigure, figureValues } from '../src/drape/customFigure.ts';
import { controls } from '../src/photoFit/fit.ts';
const el = (id) => document.getElementById(id);
const labels = {
  stance: 'Stance',
  round: 'Upper back roundness',
  chestDepth: 'Chest depth',
  outsideLeg: 'Waist height',
  hollow: 'Back waist gap',
  abdomen: 'Abdomen projection',
  lowerAbdomen: 'Lower abdomen',
  seatShape: 'Seat fullness',
};
async function read(name) {
  const response = await fetch('/scripts/' + name + '-results.csv');
  if (!response.ok) throw Error('Results unavailable');
  const lines = (await response.text()).trim().split('\n');
  const fields = lines.shift().split(',');
  return lines.map((line) =>
    Object.fromEntries(
      line
        .split(',')
        .map((v, i) => [
          fields[i],
          fields[i] === 'status' || fields[i].endsWith('_condition') ? v : v === '' ? undefined : Number(v),
        ]),
    ),
  );
}
const [baseline, withTilt, retry, retryTilt, withYaw] = await Promise.all(
  ['figure', 'tilt', 'retry-figure', 'retry-tilt', 'retry-yaw'].map(read),
);
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const pct = (x) => Math.round(x * 100) + '%';
const f = (x) => x.toFixed(1);
const delta = (d, k, which = 'fit') => d[k + '_' + which + '_mm'] - d[k + '_original_mm'];
const diff = (d, k) => Math.abs(delta(d, k));
const person = el('person');
let key = 'stance',
  data;
let replayWorker;
function levelComparison(d, mesh) {
  const button = el('replay'),
    status = el('replayStatus');
  replayWorker?.terminate();
  el('levelHeader').hidden = true;
  button.hidden = d.limit_deg === 0;
  status.textContent = '';
  button.onclick = () => {
    button.hidden = true;
    status.textContent = 'Fitting the same body with level cameras at the original distances…';
    const worker = (replayWorker = new Worker(new URL('../src/photoFit/worker.ts', import.meta.url), {
      type: 'module',
    }));
    const fail = (message) => {
      worker.terminate();
      status.textContent = message;
      button.hidden = false;
    };
    worker.onerror = (e) => fail(e.message);
    worker.onmessage = ({ data }) => {
      if (data.error) return fail(data.error);
      worker.terminate();
      const { best } = data.result;
      el('levelHeader').hidden = false;
      const errors = controls.map((k, i) => {
        const value = Math.abs(best.values[k] * 25.4 - d[k + '_original_mm']);
        el('details').rows[i].insertCell().textContent = f(value);
        return value;
      });
      status.textContent =
        'Mean setting error changed from ' +
        f(mean(controls.map((k) => diff(d, k)))) +
        ' to ' +
        f(mean(errors)) +
        ' mm. The drawing still shows the original trial.';
    };
    const sample = { height: d.height_mm / 10 };
    for (const view of ['front', 'side'])
      sample[view] = render(mesh, view, { ...level, distance: d[view + '_distance'] });
    if (el('method').value !== 'image') {
      sample.tilt = {};
      for (const view of ['front', 'side']) {
        const reading = (angle) => d[view + '_' + angle + '_reading'] - Math.round(d[view + '_' + angle]);
        sample.tilt[view] = { pitch: reading('pitch'), roll: reading('roll') };
      }
    }
    if (el('method').value === 'yaw') {
      sample.hints = {};
      for (const view of ['front', 'side']) {
        const { points } = simulateLandmarks(d.id, view, level);
        const yaw = torsoYaw(points, view, sample.tilt[view]);
        if (yaw !== undefined && Math.abs(yaw) <= 25) sample.hints[view] = { yaw };
      }
    }
    worker.postMessage({
      sample,
      tapes: { chest: d.chest_mm / 10, waist: d.waist_mm / 10, seat: d.seat_mm / 10 },
      angles: true,
      retry: el('retry').checked,
    });
  };
}
function pick(d) {
  person.value = d.id;
  el('details').innerHTML = controls
    .map(
      (k) =>
        '<tr class="' +
        (k === key ? 'active' : '') +
        '"><td>' +
        labels[k] +
        '</td><td>' +
        f(d[k + '_original_mm']) +
        '</td><td>' +
        f(d[k + '_fit_mm']) +
        '</td><td>' +
        f(diff(d, k)) +
        '</td></tr>',
    )
    .join('');
  el('capture').textContent =
    'Values in mm. Mean outline error at the fitted camera angles was ' +
    f(d.outline_mm) +
    ' mm. Original yaw, pitch and roll were ' +
    ['front', 'side']
      .map((v) => ['yaw', 'pitch', 'roll'].map((k) => f(d[v + '_' + k]) + '°').join(', ') + ' (' + v + ')')
      .join(' and ') +
    '.';
  if (el('method').value !== 'image') {
    el('capture').textContent +=
      ' Simulated pitch and roll readings were ' +
      ['front', 'side']
        .map((v) => d[v + '_pitch_reading'] + '°, ' + d[v + '_roll_reading'] + '° (' + v + ')')
        .join(' and ') +
      '.';
  }
  el('yawDetail').hidden = el('method').value !== 'yaw';
  if (!el('yawDetail').hidden) {
    const views = ['front', 'side'];
    el('yawRows').innerHTML = views
      .map((view) => {
        const reading = d[view + '_used'] ? f(d[view + '_yaw_reading']) + '°' : 'Withheld';
        return (
          '<tr><td>' +
          view +
          '</td><td>' +
          f(d[view + '_yaw']) +
          '°</td><td>' +
          reading +
          '</td><td>' +
          f(d[view + '_yaw_fit']) +
          '°</td></tr>'
        );
      })
      .join('');
    const other = retryTilt.find((row) => row.id === d.id);
    el('yawNote').textContent =
      'Landmark conditions · ' +
      views.map((v) => v + ' ' + d[v + '_condition']).join(', ') +
      '. ' +
      labels[key] +
      ' error changed from ' +
      f(diff(other, key)) +
      ' to ' +
      f(diff(d, key)) +
      ' mm.';
  }
  let svg = '';
  for (const kind of ['original', 'fit']) {
    const input = {};
    for (const k of ['height', 'chest', 'waist', 'seat']) input[k] = d[k + '_mm'] / 25.4;
    const base = figureValues(input);
    for (const k of controls) input[k] = d[k + '_' + kind + '_mm'] / 25.4;
    input.naturalWaist = base.naturalWaist + base.outsideLeg - input.outsideLeg;
    const mesh = surface(customFigure(input).form, input.height, 36);
    if (kind === 'original') levelComparison(d, mesh);
    for (const [i, v] of ['front', 'side'].entries()) {
      const profile = render(mesh, v, level);
      const x = 160 + 300 * i;
      if (kind === 'original')
        svg +=
          '<text x="' +
          x +
          '" y="19" text-anchor="middle" fill="#23433d">' +
          (i ? 'Side' : 'Front') +
          '</text>';
      const rows = profile.flatMap(([a, b], y) => (Number.isFinite(a + b) ? [[x + a, x + b, y - 70]] : []));
      const path = [
        ...rows.map(([a, , y]) => a + ',' + y),
        ...rows.reverse().map(([, b, y]) => b + ',' + y),
      ].join(' ');
      svg +=
        '<polygon points="' +
        path +
        '" stroke-width="3" ' +
        (kind === 'original'
          ? 'fill="#e3f0eb" stroke="#14675b"'
          : 'fill="none" stroke="#b45424" stroke-dasharray="7 5"') +
        '/>';
    }
  }
  el('outlines').innerHTML = svg;
  for (const dot of el('plot').querySelectorAll('circle'))
    dot.setAttribute('fill', +dot.dataset.id === d.id ? '#c55521' : '#14675b');
  const active = el('plot').querySelector('[data-id="' + d.id + '"]');
  if (active) el('plot').append(active);
}
function show(keep = false) {
  const previous = person.value;
  const yawMode = el('method').value === 'yaw';
  const toggle = el('retry');
  if (yawMode && !toggle.disabled) {
    toggle.dataset.previous = String(toggle.checked);
    toggle.checked = true;
  } else if (!yawMode && toggle.disabled) toggle.checked = toggle.dataset.previous === 'true';
  toggle.disabled = yawMode;
  const [original, measured] = yawMode
    ? [retryTilt, withYaw]
    : toggle.checked
      ? [retry, retryTilt]
      : [baseline, withTilt];
  const paired = new Map(measured.map((d) => [d.id, d]));
  const records = el('method').value === 'image' ? original : measured;
  el('download').href =
    '/scripts/' +
    (el('retry').checked ? 'retry-' : '') +
    (yawMode ? 'yaw' : el('method').value === 'tilt' ? 'tilt' : 'figure') +
    '-results.csv';
  const subset = records.filter(
    (d) => el('group').value === 'all' || d.limit_deg === Number(el('group').value),
  );
  data = subset.filter((d) => d.status === 'ok');
  const pairs = original.filter(
    (d) =>
      d.status === 'ok' &&
      paired.get(d.id)?.status === 'ok' &&
      (el('group').value === 'all' || d.limit_deg === Number(el('group').value)),
  );
  el('yawPanel').hidden = !yawMode;
  if (yawMode)
    el('yawSummary').innerHTML = ['front', 'side']
      .map((view) => {
        const after = pairs.map((d) => paired.get(d.id));
        const used = after.filter((d) => d[view + '_used']);
        const error = (group, field) =>
          group.length
            ? f(mean(group.map((d) => Math.abs(d[view + '_yaw'] - d[view + '_yaw_' + field])))) + '°'
            : '—';
        return (
          '<tr><td>' +
          view +
          '</td><td>' +
          used.length +
          ' / ' +
          pairs.length +
          '</td><td>' +
          error(used, 'reading') +
          '</td><td>' +
          error(pairs, 'fit') +
          '</td><td>' +
          error(after, 'fit') +
          '</td></tr>'
        );
      })
      .join('');
  const avg = (d) => mean(controls.map((k) => diff(d, k)));
  const improved = pairs.filter((d) => avg(paired.get(d.id)) < avg(d)).length;
  el('paired').textContent =
    'On the same ' +
    pairs.length +
    (yawMode
      ? ' figures, adding yaw estimates to the tilt readings changed mean body setting error from '
      : ' figures, adding noisy pitch and roll readings changed mean error from ') +
    mean(pairs.map(avg)).toFixed(2) +
    ' to ' +
    mean(pairs.map((d) => avg(paired.get(d.id)))).toFixed(2) +
    ' mm. ' +
    improved +
    ' figures improved.';
  const errors = data.flatMap((d) => controls.map((k) => diff(d, k)));
  el('intro').textContent =
    data.length +
    ' of ' +
    subset.length +
    ' figures fitted · eight settings per figure · known height and three girths';
  el('stats').innerHTML = [
    [f(mean(errors)) + ' mm', 'Mean setting error'],
    [pct(mean(errors.map((x) => +(x <= 5)))), 'Settings within 5 mm'],
    [
      pct(mean(data.map((d) => +controls.every((k) => diff(d, k) <= 10)))),
      'Figures with all eight within 10 mm',
    ],
    [f(mean(data.map((d) => d.outline_mm))) + ' mm', 'Mean outline error'],
  ]
    .map(([v, l]) => '<div><b>' + v + '</b>' + l + '</div>')
    .join('');
  el('summary').innerHTML = controls
    .map((k) => {
      const a = data.map((d) => diff(d, k)).sort((a, b) => a - b);
      const values = [
        f(mean(data.map((d) => Math.abs(delta(d, k, 'default'))))),
        f(mean(a)),
        f((a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2),
        f(a[Math.ceil(0.9 * a.length) - 1]),
        pct(mean(a.map((e) => +(e <= 5)))),
      ];
      return (
        '<tr class="' +
        (k === key ? 'active' : '') +
        '"><td><button data-key="' +
        k +
        '">' +
        labels[k] +
        '</button></td>' +
        values.map((v) => '<td>' + v + '</td>').join('') +
        '</tr>'
      );
    })
    .join('');
  el('title').textContent = labels[key];
  const points = data.map((d) => [d[key + '_original_mm'], d[key + '_fit_mm']]);
  const lo = Math.floor(Math.min(...points.flat()) / 10) * 10,
    hi = Math.ceil(Math.max(...points.flat()) / 10) * 10;
  const scale = (x) => ((x - lo) * 286) / (hi - lo);
  let svg =
    '<g fill="#506961" font-size="12" text-anchor="middle"><text x="202" y="355">Original (mm)</text><text transform="translate(14,158) rotate(-90)">Fitted (mm)</text>';
  for (let i = 0; i <= 4; i++) {
    const v = lo + (i * (hi - lo)) / 4,
      x = 60 + scale(v),
      y = 305 - scale(v);
    svg +=
      '<path d="M60 ' +
      y +
      'h286 M' +
      x +
      ' 19v286" stroke="#e1e8e5"/><text x="' +
      x +
      '" y="324">' +
      v +
      '</text><text x="54" y="' +
      (y + 4) +
      '" text-anchor="end">' +
      v +
      '</text>';
  }
  svg += '</g><path d="M60 305L346 19" stroke="#8b6349" stroke-dasharray="4 4"/>';
  svg += points
    .map(
      ([x, y], i) =>
        '<circle data-id="' +
        data[i].id +
        '" cx="' +
        (60 + scale(x)) +
        '" cy="' +
        (305 - scale(y)) +
        '" r="4.4" fill-opacity=".7"><title>Figure ' +
        (data[i].id + 1) +
        ' · ' +
        f(x) +
        ' → ' +
        f(y) +
        ' mm</title></circle>',
    )
    .join('');
  el('plot').innerHTML = svg;
  el('caption').textContent =
    'Mean signed difference (fitted minus original) ' + f(mean(data.map((d) => delta(d, key)))) + ' mm.';
  person.replaceChildren(...data.map((d) => new Option('Figure ' + (d.id + 1), d.id)));
  const retained = keep && data.find((d) => String(d.id) === previous);
  if (retained) pick(retained);
  else worst();
}
function worst() {
  pick(data.reduce((a, b) => (diff(a, key) > diff(b, key) ? a : b)));
}
person.onchange = () => pick(data.find((d) => d.id === +person.value));
el('group').onchange = () => show();
el('method').onchange = el('retry').onchange = () => show(true);
el('worst').onclick = worst;
el('summary').onclick = (e) => {
  if (e.target.dataset.key) {
    key = e.target.dataset.key;
    show();
  }
};
el('plot').onclick = (e) => {
  if (e.target.dataset.id) pick(data.find((d) => d.id === +e.target.dataset.id));
};
if (new URLSearchParams(location.search).get('method') === 'yaw') el('method').value = 'yaw';
show();
