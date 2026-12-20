import { controls, estimate, fit, profile, type Sample, type Girths } from './fit';
import { figureFields } from '../drape/customFigure';

const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const status = el('status'),
  results = el('results'),
  save = el('save');
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
let generation = 0;

function draw(s: Sample, fitted?: ReturnType<typeof fit>) {
  ctx.clearRect(0, 0, 1100, 860);
  for (const view of ['front', 'side'] as const) {
    const side = view === 'side';
    const x = side ? 820 : 280;
    ctx.fillStyle = '#254840';
    ctx.font = 'bold 23px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(side ? 'Side' : 'Front', x, 40);
    ctx.fillStyle = '#e0e5e4';
    for (let i = 0; i < 605; i++) {
      const [a, b] = s[view][i]!;
      ctx.fillRect(x + 1.3 * a, 60 + 1.3 * i, 1.3 * (b - a), 2);
    }
    if (!fitted) continue;
    for (const model of [fitted.baseline, fitted.best]) {
      const base = model === fitted.baseline;
      ctx.strokeStyle = base ? '#bd6020' : '#00786a';
      ctx.lineWidth = base ? 4 : 5;
      ctx.setLineDash(base ? [10, 7] : []);
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        for (const r of model.rows) {
          if (!side && !r.useWidth) {
            ctx.stroke();
            ctx.beginPath();
            continue;
          }
          const inches = side ? model.shift + (sign === 1 ? r.front : r.back) : sign * r.half;
          ctx.lineTo(x + (1.3 * inches * model.magnification * 2540) / s.height, 60 + 1.3 * r.pixel);
        }
        ctx.stroke();
      }
    }
  }
}

function start() {
  generation++;
  save.disabled = true;
  results.replaceChildren();
  ctx.clearRect(0, 0, 1100, 860);
  status.textContent = 'Fitting…';
  return generation;
}
async function run(s: Sample, tapes?: Girths) {
  const id = start();
  el('empty').hidden = true;
  canvas.hidden = false;
  draw(s);
  await new Promise((resolve) => setTimeout(resolve, 60));
  if (id !== generation) return;
  try {
    const guess = estimate(s);
    const { baseline, best } = fit(s, tapes);
    draw(s, { baseline, best });
    status.textContent = baseline.mae.toFixed(1) + ' → ' + best.mae.toFixed(1) + ' mm';
    const table = document.createElement('table');
    for (const k of controls) {
      const row = table.insertRow();
      row.insertCell().textContent = figureFields[k][0];
      row.insertCell().textContent = (best.values[k] * 25.4).toFixed(1) + ' mm';
    }
    const detail = document.createElement('p');
    detail.textContent =
      'Largest sampled gaps · back ' +
      best.backMax.toFixed(1) +
      ' mm · abdomen ' +
      best.bellyMax.toFixed(1) +
      ' mm. Image scale ' +
      Math.round(best.magnification * 100) +
      '%.';
    results.append(detail, table);
    for (const [label, g] of [
      ['Estimated', guess],
      ['Measured', tapes],
    ] as const) {
      if (!g) continue;
      const p = document.createElement('p');
      p.textContent =
        label +
        ' chest / waist / seat (cm) ' +
        [g.chest, g.waist, g.seat].map((x) => x.toFixed(1)).join(' / ');
      results.append(p);
    }
    save.disabled = false;
    save.onclick = () => {
      const key = 'drape.figures.v1';
      const profiles = new Map<string, unknown>(JSON.parse(localStorage.getItem(key) ?? '[]'));
      const name = prompt('New figure name');
      if (!name?.trim()) return;
      if (profiles.has(name)) return alert('Choose a new name.');
      profiles.set(name, best.values);
      localStorage.setItem(key, JSON.stringify([...profiles]));
      status.textContent = 'Saved. Open drape and load ' + name + ' in Figures.';
    };
  } catch (e) {
    status.textContent = (e as Error).message;
  }
}
async function loadPose() {
  const url = '/photo-fit.local/package/vision_bundle.mjs';
  const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ url);
  return PoseLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks('/photo-fit.local/package/wasm'),
    {
      baseOptions: { modelAssetPath: '/photo-fit.local/pose.task' },
      runningMode: 'IMAGE',
      outputSegmentationMasks: true,
    },
  );
}
el('photo').onclick = async () => {
  const id = start();
  status.textContent = 'Segmenting…';
  try {
    const height = el('height').valueAsNumber;
    if (!el('height').checkValidity() || !height) throw Error('Check height.');
    const files = ['front', 'side'].map((k) => el(k).files?.[0]);
    if (!files[0] || !files[1]) throw Error('Choose both photos.');
    const chest = el('chest').valueAsNumber,
      waist = el('waist').valueAsNumber,
      seat = el('seat').valueAsNumber;
    const tapes = [chest, waist, seat].every(Number.isNaN) ? undefined : { chest, waist, seat };
    if (tapes && !(chest > 0 && waist > 0 && seat > 0))
      throw Error('Enter all three tape measurements or leave them blank.');
    const pose = await loadPose();
    async function extract(file: File) {
      const image = await createImageBitmap(file);
      try {
        const result = pose.detect(image);
        try {
          const mask = result.segmentationMasks?.[0];
          if (!mask) throw Error('No person detected in ' + file.name);
          return profile(mask.getAsFloat32Array(), mask.width, mask.height, 0.5);
        } finally {
          result.close();
        }
      } finally {
        image.close();
      }
    }
    try {
      const front = await extract(files[0]),
        side = await extract(files[1]);
      if (id === generation) {
        await run({ height, front, side }, tapes);
      }
    } finally {
      pose.close();
    }
  } catch (e) {
    if (id === generation) status.textContent = (e as Error).message;
  }
};
