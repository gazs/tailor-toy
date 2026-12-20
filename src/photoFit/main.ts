import { clearDraft, showDraft } from './lounge';
import { loadPose } from './pose';
import { phoneCapture } from './capture';
import { controls, estimate, fit, inspectMask, minClearance, type Sample, type Girths } from './fit';
import { orientation, assessYaw, type View } from './camera';
import { synthetic, tapes as known, truth } from './synthetic';
import { figureFields } from '../drape/customFigure';

const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const status = el('status'),
  results = el('results'),
  save = el('save');
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
let generation = 0;
let worker: Worker | undefined;
let rerun: (() => void) | undefined;
function clearWarning() {
  el('armWarning').hidden = true;
  el('overrideArms').checked = false;
}
const shots = phoneCapture(clearWarning);
el('correct').onchange = () => {
  el('reference').disabled = !el('correct').checked;
  rerun?.();
};
el('reference').onchange = () => rerun?.();
el('demo').onclick = () => {
  const axis = el('axis').value;
  const degrees = Number(el('degrees').value);
  const sample = synthetic({ [axis]: degrees }, { [axis]: -degrees });
  const reading = (angle: number) => ({
    roll: axis === 'roll' ? angle : 0,
    pitch: axis === 'pitch' ? angle : 0,
  });
  sample.tilt = { front: reading(degrees), side: reading(-degrees) };
  void run(sample, known, axis + ' ' + degrees + '° front / ' + -degrees + '° side');
};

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
      if (!Number.isFinite(a + b)) continue;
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
        let last = -1;
        for (const r of model[view].rows) {
          const u = x + 1.3 * (sign === 1 ? r.right : r.left),
            v = 60 + 1.3 * r.pixel;
          if (r.pixel !== last + 10) ctx.moveTo(u, v);
          else ctx.lineTo(u, v);
          last = r.pixel;
        }
        ctx.stroke();
      }
    }
  }
}

let clock: number | undefined;
let started = 0;
function progress(step: number, message: string, done = false) {
  el('fitProgress').hidden = false;
  el('fitStage').textContent = done ? message : 'Step ' + step + ' of 5 · ' + message;
  const bar = document.querySelector<HTMLProgressElement>('#fitBar')!;
  bar.hidden = done && step !== 5;
  bar.value = done ? step : step - 1;
  el('photo').disabled = el('demo').disabled = !done;
  el('jumpDraft').hidden = !done || el('lounge').hidden;
  if (clock === undefined) {
    started = performance.now();
    clock = window.setInterval(() => {
      el('elapsed').textContent = Math.floor((performance.now() - started) / 1000) + ' s elapsed';
    }, 1000);
    el('elapsed').textContent = '';
  }
  if (done) {
    clearInterval(clock);
    clock = undefined;
    el('elapsed').textContent = '';
  }
}
const paint = () => new Promise<void>((resolve) => setTimeout(resolve, 50));
function start() {
  worker?.terminate();
  generation++;
  clearDraft();
  save.disabled = true;
  results.replaceChildren();
  ctx.clearRect(0, 0, 1100, 860);
  status.textContent = 'Fitting…';
  return generation;
}
async function run(s: Sample, tapes?: Girths, demo?: string) {
  rerun = () => void run(s, tapes, demo);
  const { tilt, ...unreferenced } = s;
  const useTilt = tilt && Object.keys(tilt).length > 0 && el('correct').checked && el('reference').checked;
  el('source').textContent =
    (demo ? 'Synthetic · ' + demo : 'Your photos') +
    (s.distanceCm && el('correct').checked ? ' · phone distance ' + s.distanceCm + ' cm' : '') +
    (useTilt ? (demo ? ' · exact simulated tilt' : ' · recorded tilt') : ' · no tilt reference');
  const id = start();
  if (!demo) progress(4, 'Fitting the mannequin…');
  el('empty').hidden = true;
  canvas.hidden = false;
  draw(s);
  await new Promise((resolve) => setTimeout(resolve, 60));
  if (id !== generation) return;
  try {
    const guess = estimate(s);
    const { baseline, best, stanceSpread } = await new Promise<ReturnType<typeof fit>>((resolve, reject) => {
      const active = (worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
      active.onmessage = ({ data }) => {
        active.terminate();
        if (data.error) reject(new Error(data.error));
        else resolve(data.result);
      };
      active.onerror = (e) => {
        active.terminate();
        reject(new Error(e.message));
      };
      active.postMessage({ sample: useTilt ? s : unreferenced, tapes, angles: el('correct').checked });
    });
    if (id !== generation) return;
    draw(s, { baseline, best, stanceSpread });
    status.textContent =
      'Standard → fitted · ' + baseline.mae.toFixed(1) + ' → ' + best.mae.toFixed(1) + ' mm';
    const table = document.createElement('table');
    const keys = ['stance', 'round', 'abdomen', 'lowerAbdomen'] as const;
    table.innerHTML = demo
      ? '<tr><th>Setting</th><th>Fitted</th><th>Known</th></tr>'
      : '<tr><th>Setting</th><th>Fitted</th></tr>';
    for (const k of controls) {
      const row = table.insertRow();
      row.insertCell().textContent = figureFields[k][0];
      row.insertCell().textContent = (best.values[k] * 25.4).toFixed(1) + ' mm';
      if (demo) {
        const knownKey = keys.find((key) => key === k);
        row.insertCell().textContent = knownKey ? (truth[knownKey] * 25.4).toFixed(1) + ' mm' : '–';
      }
    }
    const detail = document.createElement('p');
    detail.textContent =
      'Largest sampled gaps · back ' +
      best.backMax.toFixed(1) +
      ' mm · abdomen ' +
      best.bellyMax.toFixed(1) +
      ' mm.';
    const angles = document.createElement('table');
    angles.innerHTML = '<tr><th>View</th><th>Yaw</th><th>Pitch</th><th>Roll</th><th>Range</th></tr>';
    for (const view of ['front', 'side'] as const) {
      const { yaw, pitch, roll, distance } = best[view].camera;
      const row = angles.insertRow();
      row.insertCell().textContent = view;
      for (const v of [yaw, pitch, roll]) row.insertCell().textContent = v.toFixed(1) + '°';
      row.insertCell().textContent = el('correct').checked
        ? Math.round(distance * s.height) + ' cm'
        : 'Fixed';
    }
    results.append(angles, detail, table);
    if (stanceSpread !== undefined && stanceSpread > 10) {
      const message = document.createElement('p');
      message.style.color = '#954111';
      message.textContent =
        'Check stance before cutting. The two camera fits differed by ' +
        stanceSpread.toFixed(1) +
        ' mm in stance. Try a new side view with the camera level.';
      results.prepend(message);
    }
    if (
      !demo &&
      [best.front.camera, best.side.camera].some(
        (c) => Math.max(Math.abs(c.pitch), Math.abs(c.yaw), Math.abs(c.roll)) >= 14.5,
      )
    ) {
      const warning = document.createElement('p');
      warning.textContent =
        'An angle reached the search limit. Retake the photos with the phone level and square to the body.';
      results.prepend(warning);
    }
    if (demo) {
      const error = document.createElement('p');
      const diff =
        (keys.reduce((sum, k) => sum + Math.abs(best.values[k] - truth[k]), 0) * 25.4) / keys.length;
      error.textContent = 'Mean error across four known shape adjustments · ' + diff.toFixed(1) + ' mm';
      results.prepend(error);
    }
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
    if (!demo) {
      try {
        progress(5, 'Drawing the lounge jacket…');
        await paint();
        if (id !== generation) return;
        showDraft(best.values, !!tapes);
        progress(5, 'Fit and lounge draft ready.', true);
      } catch (error) {
        clearDraft();
        status.textContent += ' · Jacket unavailable. ' + (error as Error).message;
        progress(0, status.textContent, true);
      }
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
    if (id === generation) {
      status.textContent = (e as Error).message;
      if (!demo) progress(0, status.textContent, true);
    }
  }
}
for (const name of ['front', 'side', 'height', 'distance', 'chest', 'waist', 'seat', 'clearShots']) {
  el(name).addEventListener(name === 'clearShots' ? 'click' : 'input', () => {
    if (!generation) return;
    rerun = undefined;
    start();
    el('source').textContent = '';
    canvas.hidden = true;
    el('empty').hidden = false;
    clearInterval(clock);
    clock = undefined;
    el('fitProgress').hidden = true;
    el('photo').disabled = el('demo').disabled = false;
    status.textContent = 'Inputs changed. Segment and fit again.';
  });
}
el('photo').onclick = async () => {
  rerun = undefined;
  el('source').textContent = '';
  const id = start();
  status.textContent = 'Segmenting…';
  try {
    const height = el('height').valueAsNumber;
    if (!el('height').checkValidity() || !height) throw Error('Check height.');
    const distanceCm = el('distance').valueAsNumber;
    if (!el('distance').checkValidity()) throw Error('Check phone distance in cm.');
    const tilt: NonNullable<Sample['tilt']> = {};
    const files = (['front', 'side'] as const).map((view) => {
      const shot = shots[view];
      if (shot?.tilt) tilt[view] = shot.tilt;
      return shot?.file ?? el(view).files?.[0];
    });
    if (!files[0] || !files[1]) throw Error('Choose both photos.');
    const chest = el('chest').valueAsNumber,
      waist = el('waist').valueAsNumber,
      seat = el('seat').valueAsNumber;
    const tapes = [chest, waist, seat].every(Number.isNaN) ? undefined : { chest, waist, seat };
    if (tapes && !(chest > 0 && waist > 0 && seat > 0))
      throw Error('Enter all three tape measurements or leave them blank.');
    progress(1, 'Loading the pose model…');
    el('fitProgress').scrollIntoView({ block: 'nearest' });
    await paint();
    const pose = await loadPose();
    async function extract(file: File, view: View) {
      const image = await createImageBitmap(file);
      try {
        // Bound mask and inference memory for full-resolution phone photos.
        let source: ImageBitmap | HTMLCanvasElement = image;
        const scale = 1536 / Math.max(image.width, image.height);
        if (scale < 1) {
          const reduced = document.createElement('canvas');
          reduced.width = Math.max(1, Math.round(image.width * scale));
          reduced.height = Math.max(1, Math.round(image.height * scale));
          reduced.getContext('2d')!.drawImage(image, 0, 0, reduced.width, reduced.height);
          source = reduced;
        }
        const result = pose.detect(source);
        try {
          const mask = result.segmentationMasks?.[0];
          if (!mask) throw Error('No person detected in ' + file.name);
          const hint = orientation(result.landmarks[0] ?? [], image.width, image.height, view);
          const { yaw, state } = assessYaw(result.worldLandmarks?.[0] ?? [], view, tilt[view]);
          if (yaw !== undefined && Math.abs(yaw) <= 25) hint.yaw = yaw;
          const reason =
            state === 'twisted'
              ? 'shoulder and hip directions disagree'
              : state === 'missing'
                ? 'shoulders or hips unclear'
                : 'turn exceeds 25°';
          if (id === generation) {
            const angles = tilt[view];
            const prefix = angles ? `Captured · pitch ${angles.pitch}°, roll ${angles.roll}° · ` : '';
            document.getElementById(view + 'Reading')!.textContent =
              prefix +
              (hint.yaw === undefined
                ? 'Yaw reference unavailable · ' + reason + '. Fitting from the silhouette.'
                : 'Estimated yaw ' + hint.yaw.toFixed(1) + '°');
          }
          const { outline, clearance } = inspectMask(mask.getAsFloat32Array(), mask.width, mask.height, 0.5);
          if (view === 'front' && id === generation) {
            if (clearance < minClearance) {
              el('armWarning').hidden = false;
              if (!el('overrideArms').checked)
                throw Error(
                  'Retake the front view with a gap between each arm and the waist, or review the warning below.',
                );
            } else clearWarning();
          }
          return {
            rows: outline,
            hint,
          };
        } finally {
          result.close();
        }
      } finally {
        image.close();
      }
    }
    try {
      if (id !== generation) return;
      progress(2, 'Finding the front outline…');
      await paint();
      const front = await extract(files[0], 'front');
      if (id !== generation) return;
      progress(3, 'Finding the side outline…');
      await paint();
      const side = await extract(files[1], 'side');
      if (id === generation) {
        await run(
          {
            height,
            tilt,
            ...(Number.isFinite(distanceCm) ? { distanceCm } : {}),
            front: front.rows,
            side: side.rows,
            hints: { front: front.hint, side: side.hint },
          },
          tapes,
        );
      }
    } finally {
      pose.close();
    }
  } catch (e) {
    if (id === generation) {
      status.textContent = (e as Error).message;
      progress(0, status.textContent, true);
    }
  }
};
