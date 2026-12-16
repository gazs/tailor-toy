/// <reference types="vite/client" />
/**
 * The interactive landmark picker.
 *
 * ---------------------------------------------------------------------------
 * WHAT IT IS FOR
 * ---------------------------------------------------------------------------
 * Calibrating a plate means saying *this drawn dot is point 16*, twenty times, and
 * that identification — not the arithmetic — is the part that goes wrong. On MTOC's
 * Diagram 10 four of twenty were wrong: 3 was read as A, 22 as 23, 16 as C, 12 as 24,
 * each a pair of dots a few tenths of an inch apart. One of them made the plate look
 * 3.4° out of square and produced a whole paragraph of documentation about a skew that
 * did not exist.
 *
 * The value of this page is entirely in *when* it says so. The residuals and the swap
 * check both existed already, in `scripts/plate.py`; what they could not do is answer
 * at the moment of the click, which is when the answer is cheap. So every change —
 * placing, nudging, adding, deleting — re-runs the real calibration and repaints, and
 * the swap warning is the loudest thing on the page.
 *
 * ---------------------------------------------------------------------------
 * WHERE THE NUMBERS COME FROM
 * ---------------------------------------------------------------------------
 * All of them from `scripts/plate.py calibrate --json`, over HTTP, per change. There
 * is no fit in this directory and there must not be one: see `scripts/platePicker.mjs`'s
 * header, and `docs/mistakes.md` §17 for what happens to the copy.
 *
 * `test/plate/fit.test.ts` pins plate.py's output to the `fit` block committed in
 * `landmarks.json`, so the figures this page shows are the figures README quotes.
 *
 *     npm run dev        # then the Plate link in the strip at the top of any page
 */

import {
  calibrate,
  listDocs,
  loadDoc,
  loadPoints,
  save,
  toPlatePx,
  type Analysis,
  type DraftPoints,
  type LandmarkDoc,
} from './api';
import { createPanel, type Near } from './panel';
import { createPlateView } from './plateView';
import { PALETTE } from '../view/render';
import './style.css';
import { pageNav } from '../pages';

type State = {
  files: string[];
  drafts: string[];
  file: string;
  draft: string;
  doc: LandmarkDoc | null;
  /** Landmark ids in the order the file lists them; JS objects will not hold it. */
  order: string[];
  points: DraftPoints | null;
  image: HTMLImageElement | null;
  fit: Analysis | null;
  selected: string | null;
  near: Near[];
  dirty: boolean;
  busy: boolean;
  error: string | null;
  status: string;
};

const state: State = {
  files: [],
  drafts: [],
  file: '',
  draft: '',
  doc: null,
  order: [],
  points: null,
  image: null,
  fit: null,
  selected: null,
  near: [],
  dirty: false,
  busy: false,
  error: null,
  status: '',
};

/** One level of undo per placement. A stray click moves a landmark, and without this
 *  the only way back is to remember what four digits used to be there. */
const undo: { id: string; px: [number, number] | null }[] = [];

const root = document.querySelector<HTMLDivElement>('#plate');
if (root === null) throw new Error('#plate container not found in plate.html');
root.className = 'pp-app';
const canvasHost = document.createElement('div');
canvasHost.className = 'pp-stage';
const panelHost = document.createElement('div');
root.append(canvasHost, panelHost);

for (const [name, value] of Object.entries(PALETTE)) {
  document.documentElement.style.setProperty(`--ve-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value);
}

const view = createPlateView(canvasHost, {
  onPlace: (px) => place(px),
  onPickNearest: (px) => selectNearestLandmark(px),
  onHover: (px) => {
    // Only the readout line, never the whole panel: see `setNear` in panel.ts.
    state.near = px === null ? [] : nearest(px, 3);
    panel.setNear(state.near);
  },
});

// After `createPanel`, which sets the host's own innerHTML and would wipe anything put
// there first.
const panel = createPanel(panelHost, {
  onOpen: (file) => void open(file),
  onDraft: (draft) => {
    state.draft = draft;
    localStorage.setItem(`plate-draft:${state.file}`, draft);
    void refreshPoints();
  },
  onSelect: (id) => {
    state.selected = id;
    repaint();
  },
  onAdd: (id) => addLandmark(id),
  onDelete: (id) => deleteLandmark(id),
  onSave: () => void writeBack(),
  onFitView: () => view.fitToWindow(),
  onCentre: () => centreOnSelected(),
});
panelHost.prepend(pageNav('/plate.html'));

// -- the fit, re-run on every change ---------------------------------------

let pending = 0;
let generation = 0;

/**
 * Recalibrate, debounced only enough to coalesce a key held down.
 *
 * 60ms rather than a comfortable 250: the whole claim of this page is that the
 * residual jumps *as you place the dot*, and a quarter second is long enough to have
 * looked away.
 */
function recalibrate(): void {
  window.clearTimeout(pending);
  pending = window.setTimeout(() => void runFit(), 60);
}

async function runFit(): Promise<void> {
  const doc = state.doc;
  if (doc === null) return;
  const mine = ++generation;
  state.busy = true;
  state.status = 'fitting';
  repaint();
  try {
    const fit = await calibrate(doc, state.draft);
    if (mine !== generation) return; // a later click already superseded this one
    state.fit = fit;
    state.error = null;
    state.status = `${fit.count} landmarks · mean ${fit.residual_mean_in.toFixed(3)}in · worst ${fit.residual_worst_in.toFixed(3)}in`;
  } catch (e) {
    state.fit = null;
    state.error = `plate.py: ${String(e instanceof Error ? e.message : e)}`;
    state.status = 'the fit failed';
  } finally {
    if (mine === generation) state.busy = false;
    repaint();
  }
}

// -- editing ----------------------------------------------------------------

function place(px: [number, number]): void {
  const doc = state.doc;
  const id = state.selected;
  if (doc === null || id === null) {
    state.error = 'arm a landmark first — click its row in the list, or add one';
    repaint();
    return;
  }
  const before = doc.landmarks[id];
  if (before === undefined) return;
  undo.push({ id, px: [...before.px] });
  doc.landmarks[id] = { ...before, px };
  state.dirty = true;
  state.near = nearest(px, 3);
  recalibrate();
  repaint();
}

function addLandmark(id: string): void {
  const doc = state.doc;
  const p = state.points?.[id];
  if (doc === null || p === undefined) return;
  // Placed where the current fit expects it, so it appears on screen next to the dot
  // it is asking about rather than at the origin. It is wrong until it is clicked —
  // hence dirty, and hence it arrives armed.
  const px: [number, number] = state.fit === null ? [0, 0] : toPlatePx(state.fit, p.x, -p.y);
  undo.push({ id, px: null });
  doc.landmarks[id] = { px: [Math.round(px[0]), Math.round(px[1])], in: [p.x, -p.y] };
  state.selected = id;
  state.order = [...state.order.filter((k) => k !== id), id];
  state.dirty = true;
  recalibrate();
  repaint();
  centreOnSelected();
}

function deleteLandmark(id: string): void {
  const doc = state.doc;
  const l = doc?.landmarks[id];
  if (doc === null || l === undefined) return;
  undo.push({ id, px: [...l.px] });
  delete doc.landmarks[id];
  state.order = state.order.filter((k) => k !== id);
  if (state.selected === id) state.selected = null;
  state.dirty = true;
  recalibrate();
  repaint();
}

function undoLast(): void {
  const doc = state.doc;
  const last = undo.pop();
  if (doc === null || last === undefined) return;
  if (last.px === null) {
    delete doc.landmarks[last.id];
    state.order = state.order.filter((k) => k !== last.id);
  } else {
    const existing = doc.landmarks[last.id];
    doc.landmarks[last.id] = existing === undefined
      ? { px: last.px, in: inchesOf(last.id) }
      : { ...existing, px: last.px };
    if (!state.order.includes(last.id)) state.order.push(last.id);
  }
  state.dirty = true;
  recalibrate();
  repaint();
}

function inchesOf(id: string): [number, number] {
  const p = state.points?.[id];
  return p === undefined ? [0, 0] : [p.x, -p.y];
}

function nudge(dx: number, dy: number): void {
  const doc = state.doc;
  const id = state.selected;
  const l = id === null ? undefined : doc?.landmarks[id];
  if (doc === null || id === null || l === undefined) return;
  undo.push({ id, px: [...l.px] });
  doc.landmarks[id] = { ...l, px: [l.px[0] + dx, l.px[1] + dy] };
  state.dirty = true;
  recalibrate();
  repaint();
}

function selectNearestLandmark(px: [number, number]): void {
  const doc = state.doc;
  if (doc === null) return;
  let best: { id: string; d: number } | null = null;
  for (const [id, l] of Object.entries(doc.landmarks)) {
    const d = Math.hypot(l.px[0] - px[0], l.px[1] - px[1]);
    if (best === null || d < best.d) best = { id, d };
  }
  if (best !== null) state.selected = best.id;
  repaint();
}

/**
 * The drafted points nearest a plate pixel, in inches, nearest first.
 *
 * Arithmetic on `plate.py`'s predicted positions — not a fit. This is what makes the
 * warning arrive *before* the click as well as after it: hover a dot and the page
 * names what the draft thinks is there, including the points that are not landmarks,
 * which is where A and C were hiding.
 */
function nearest(px: [number, number], n: number): Near[] {
  const fit = state.fit;
  if (fit === null) return [];
  return Object.entries(fit.predicted)
    .map(([id, q]) => ({ id, in: Math.hypot(q[0] - px[0], q[1] - px[1]) / fit.px_per_in_horizontal }))
    .sort((a, b) => a.in - b.in)
    .slice(0, n);
}

function centreOnSelected(): void {
  const l = state.selected === null ? undefined : state.doc?.landmarks[state.selected];
  if (l !== undefined) view.centreOn(l.px, Math.max(view.scale, 3));
}

// -- loading and saving -----------------------------------------------------

async function open(file: string): Promise<void> {
  state.busy = true;
  state.status = `opening ${file}`;
  repaint();
  try {
    const { doc, order, imageUrl } = await loadDoc(file);
    state.file = file;
    state.doc = doc;
    state.order = order.length > 0 ? order : Object.keys(doc.landmarks);
    state.selected = null;
    state.dirty = false;
    state.image = null;
    undo.length = 0;
    // The file's own `draft` key wins over anything remembered: a landmark file is
    // about one plate of one draft, and checking it against another draft's points
    // would make every landmark look misplaced at once with nothing on screen saying
    // why. The dropdown and localStorage stay as the fallback for a file that predates
    // the key.
    state.draft = doc.draft ?? localStorage.getItem(`plate-draft:${file}`) ?? state.drafts[0] ?? '';
    const image = new Image();
    image.addEventListener('load', () => {
      state.image = image;
      repaint();
    });
    image.addEventListener('error', () => {
      state.error = `could not load the plate image at ${imageUrl}`;
      repaint();
    });
    image.src = imageUrl;
    await refreshPoints();
  } catch (e) {
    state.error = String(e instanceof Error ? e.message : e);
    state.busy = false;
    repaint();
  }
}

async function refreshPoints(): Promise<void> {
  try {
    state.points = state.draft === '' ? null : await loadPoints(state.draft);
    state.error = null;
  } catch (e) {
    state.points = null;
    state.error = `points: ${String(e instanceof Error ? e.message : e)}`;
  }
  await runFit();
}

async function writeBack(): Promise<void> {
  const doc = state.doc;
  if (doc === null) return;
  state.busy = true;
  state.status = 'saving';
  repaint();
  try {
    const { written, bytes } = await save(state.file, doc, state.draft, state.order);
    state.dirty = false;
    state.status = `wrote ${written} (${bytes} bytes) — its fit block is now this fit`;
  } catch (e) {
    state.error = `save failed: ${String(e instanceof Error ? e.message : e)}`;
  } finally {
    state.busy = false;
    repaint();
  }
}

// -- paint ------------------------------------------------------------------

function repaint(): void {
  const doc = state.doc;
  const suspects = new Set((state.fit?.swaps ?? []).map((s) => s.id));
  view.setScene({
    image: state.image,
    landmarks:
      doc === null
        ? []
        : state.order
            .filter((id) => doc.landmarks[id] !== undefined)
            .map((id) => ({
              id,
              px: doc.landmarks[id]!.px,
              selected: id === state.selected,
              suspect: suspects.has(id),
            })),
    predicted: state.fit?.predicted ?? {},
    isLandmark: (id) => doc?.landmarks[id] !== undefined,
  });
  panel.update({
    files: state.files,
    file: state.file,
    drafts: state.drafts,
    draft: state.draft,
    doc,
    order: state.order,
    fit: state.fit,
    candidates: Object.keys(state.points ?? {}).filter((id) => doc?.landmarks[id] === undefined),
    selected: state.selected,
    dirty: state.dirty,
    busy: state.busy,
    error: state.error,
    status: state.status,
    near: state.near,
  });
}

window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement | null)?.tagName === 'SELECT') return;
  const step = e.shiftKey ? 10 : 1;
  const arrows: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  };
  const arrow = arrows[e.key];
  if (arrow !== undefined) {
    e.preventDefault();
    nudge(arrow[0], arrow[1]);
  } else if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
    e.preventDefault();
    undoLast();
  } else if (e.key === 'f') view.fitToWindow();
  else if (e.key === 'z') centreOnSelected();
  else if (e.key === '+' || e.key === '=') view.zoomBy(1.4);
  else if (e.key === '-') view.zoomBy(1 / 1.4);
  else if ((e.metaKey || e.ctrlKey) && e.key === 's') {
    e.preventDefault();
    void writeBack();
  }
});

void (async () => {
  try {
    const { files, drafts } = await listDocs();
    state.files = files;
    state.drafts = drafts;
    const wanted = new URLSearchParams(location.search).get('file');
    const first = wanted !== null && files.includes(wanted) ? wanted : files[0];
    if (first === undefined) {
      state.error = 'no landmarks.json found under docs/ — create one beside a plate first';
      repaint();
      return;
    }
    await open(first);
  } catch (e) {
    state.error = `the picker's dev-server plugin did not answer (${String(e)}). Run the dev server with \`npm run dev\`.`;
    repaint();
  }
})();
