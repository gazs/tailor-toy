// Turn per-worker JSON lines into deterministic, reviewable results.
import { readFileSync, writeFileSync } from 'node:fs';
const data = readFileSync(process.argv[2] ?? 'figure-recovery.local', 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
  .sort((a, b) => a.id - b.id);
const ids = new Set(data.map((d) => d.id));
if (
  ids.size !== data.length ||
  (!process.argv.includes('--preview') && (ids.size !== 300 || data.some((d, i) => d.id !== i)))
)
  throw Error('Missing or duplicate trials');
const withYaw = !!data[0].landmarks;
if (data.some((d) => !!d.landmarks !== withYaw)) throw Error('Mixed yaw reference modes');
const withTilt = !!data[0].tilt;
if (data.some((d) => !!d.tilt !== withTilt)) throw Error('Mixed camera reference modes');
const retried = process.argv[2]?.startsWith('retry-');
if (withTilt || retried) {
  const baseline = readFileSync(withYaw ? 'retry-tilt-recovery.local' : 'figure-recovery.local', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
    .sort((a, b) => a.id - b.id);
  for (const d of data) {
    for (const key of ['body', 'front', 'side', 'defaults', ...(withYaw ? ['tilt'] : [])]) {
      if (JSON.stringify(d[key]) !== JSON.stringify(baseline[d.id]?.[key]))
        throw Error('Mismatched ' + key + ' on ' + d.id);
    }
  }
}
const keys = Object.keys(data[0].defaults);
const rows = data.map((d) => {
  const row = {
    id: d.id,
    limit_deg: d.limit,
    status: d.error ?? 'ok',
    rejected_draws: d.rejected,
    outline_mm: d.outline,
  };
  for (const key of ['height', 'chest', 'waist', 'seat']) row[key + '_mm'] = 25.4 * d.body[key];
  for (const k of keys) {
    row[k + '_original_mm'] = 25.4 * d.body[k];
    row[k + '_default_mm'] = 25.4 * d.defaults[k];
    row[k + '_fit_mm'] = d.values ? 25.4 * d.values[k] : undefined;
  }
  for (const v of ['front', 'side'])
    for (const k of ['roll', 'pitch', 'yaw', 'distance']) {
      row[v + '_' + k] = d[v][k];
      row[v + '_' + k + '_fit'] = d[v + 'Fit']?.[k];
    }
  if (withTilt)
    for (const view of ['front', 'side'])
      for (const angle of ['pitch', 'roll']) {
        row[view + '_' + angle + '_reading'] = d.tilt[view][angle];
      }
  if (withYaw)
    for (const view of ['front', 'side']) {
      const { condition, reading, accepted } = d.landmarks[view];
      row[view + '_condition'] = condition;
      row[view + '_yaw_reading'] = reading;
      row[view + '_used'] = Number(accepted);
    }
  return row;
});
const fields = Object.keys(rows[0]);
function format(value) {
  if (value === undefined) return '';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw Error('Non-finite measurement');
    return Number(value.toFixed(5));
  }
  return value.replace(/[,\n]/g, ' ');
}
writeFileSync(
  'scripts/' + (retried ? 'retry-' : '') + (withYaw ? 'yaw' : withTilt ? 'tilt' : 'figure') + '-results.csv',
  [fields.join(','), ...rows.map((row) => fields.map((k) => format(row[k])).join(','))].join('\n') + '\n',
);
const ok = data.filter((d) => d.values);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const quantile = (a, p) => [...a].sort((a, b) => a - b)[Math.ceil(a.length * p) - 1];
const errors = (d, k) => 25.4 * Math.abs(d.body[k] - d.values[k]);
console.log({
  trials: data.length,
  failed: data.length - ok.length,
  rejected: data.reduce((s, d) => s + d.rejected, 0),
});
for (const angle of [null, 0, 5, 15]) {
  const group = ok.filter((d) => angle === null || d.limit === angle);
  if (!group.length) continue;
  const abs = group.flatMap((d) => keys.map((k) => errors(d, k)));
  const worst = group.map((d) => Math.max(...keys.map((k) => errors(d, k))));
  console.log(angle ?? 'all', {
    n: group.length,
    mean: mean(abs),
    median: quantile(abs, 0.5),
    p90: quantile(abs, 0.9),
    within5: mean(abs.map((v) => +(v <= 5))),
    within10: mean(abs.map((v) => +(v <= 10))),
    allWithin10: worst.filter((v) => v <= 10).length,
    outline: mean(group.map((d) => d.outline)),
    over25: worst.filter((v) => v > 25).length,
  });
}
for (const k of keys) {
  const a = ok.map((d) => errors(d, k));
  const baseline = ok.map((d) => 25.4 * Math.abs(d.body[k] - d.defaults[k]));
  console.log(
    k,
    [
      mean(baseline),
      mean(a),
      quantile(a, 0.5),
      quantile(a, 0.9),
      Math.max(...a),
      100 * mean(a.map((x) => +(x <= 5))),
      100 * mean(a.map((x) => +(x <= 10))),
      mean(ok.map((d) => 25.4 * (d.values[k] - d.body[k]))),
    ]
      .map((n) => n.toFixed(2))
      .join(' '),
  );
}
const posture = ok.filter((d) => Math.abs(d.body.stance) * 25.4 >= 10);
const right = posture.filter((d) => d.body.stance * d.values.stance > 0);
const missed = ok.filter((d) => d.outline < 1 && keys.some((k) => errors(d, k) > 20));
console.log('Stance direction at >=10 mm', right.length, 'of', posture.length);
console.log(
  'Sub-mm outline with a >20 mm error',
  missed.length,
  'of',
  ok.filter((d) => d.outline < 1).length,
);
const worst = ok.reduce((prev, d) => (errors(prev, 'stance') > errors(d, 'stance') ? prev : d));
console.log(
  'Largest stance miss',
  worst.id + 1,
  worst.body.stance * 25.4,
  worst.values.stance * 25.4,
  worst.outline,
);

if (withYaw) {
  for (const condition of ['noisy', 'hidden', 'twisted']) {
    const readings = ok
      .flatMap((d) => ['front', 'side'].map((v) => ({ ...d.landmarks[v], truth: d[v].yaw })))
      .filter((r) => r.condition === condition);
    const used = readings.filter((r) => r.accepted);
    const green = used.filter((r) => Math.abs(r.reading) <= 5);
    console.log(condition, {
      total: readings.length,
      used: used.length,
      mae: used.length ? mean(used.map((r) => Math.abs(r.reading - r.truth))) : null,
      green: green.length,
      falseGreen: green.filter((r) => Math.abs(r.truth) > 5).length,
    });
  }
}
