/**
 * The reading side of the picker: the fit, the residuals worst-first, and — loudest
 * thing on the page — the swap warning.
 *
 * Laid out in the order `scripts/plate.py calibrate` prints, deliberately. The two
 * outputs are read against each other often enough that a different order would cost
 * more than it saved, and every figure here is a field of that command's `--json`
 * rather than anything this page worked out.
 *
 * The one thing computed here is the *nearest predicted point to the cursor* — which
 * is arithmetic on plate.py's own predicted pixel positions, not a second fit. It is
 * what answers "which dot am I hovering over" before the click rather than after it.
 */

import type { Analysis, LandmarkDoc } from './api';
import { pxToIn } from './api';

export type Near = { id: string; in: number };

export type PanelProps = {
  files: string[];
  file: string;
  drafts: string[];
  draft: string;
  doc: LandmarkDoc | null;
  order: string[];
  fit: Analysis | null;
  candidates: string[];
  selected: string | null;
  dirty: boolean;
  busy: boolean;
  error: string | null;
  status: string;
  /** Nearest drafted points to the cursor, nearest first. */
  near: Near[];
};

export type PanelHandlers = {
  onOpen: (file: string) => void;
  onDraft: (draft: string) => void;
  onSelect: (id: string) => void;
  onAdd: (id: string) => void;
  onDelete: (id: string) => void;
  onSave: () => void;
  onFitView: () => void;
  onCentre: () => void;
};

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

export function createPanel(container: HTMLElement, handlers: PanelHandlers) {
  container.className = 'pp-panel';
  container.innerHTML = `
    <header class="pp-head">
      <label>plate <select class="pp-file"></select></label>
      <label>draft <select class="pp-draft"></select></label>
      <div class="pp-actions">
        <button class="pp-save" type="button">save</button>
        <button class="pp-fitview" type="button" title="fit the plate to the window (f)">fit</button>
        <button class="pp-centre" type="button" title="centre on the selected landmark (z)">go to</button>
      </div>
    </header>
    <div class="pp-error" hidden></div>
    <div class="pp-swaps"></div>
    <div class="pp-hover"></div>
    <div class="pp-fit"></div>
    <div class="pp-add">
      <label>add landmark <select class="pp-candidate"></select></label>
    </div>
    <div class="pp-list"></div>
    <footer class="pp-help">
      click a row to arm it, then click its dot on the plate &middot; pinch zooms, two fingers pan
      &middot; shift-click adopts the nearest landmark &middot; arrows nudge 1px, with shift 10
      &middot; ctrl-z undoes a placement &middot; the corner loupe is 8&times;
    </footer>
    <footer class="pp-status"></footer>`;

  const q = <T extends HTMLElement>(sel: string): T => {
    const el = container.querySelector<T>(sel);
    if (el === null) throw new Error(`panel: missing ${sel}`);
    return el;
  };
  const fileSel = q<HTMLSelectElement>('.pp-file');
  const draftSel = q<HTMLSelectElement>('.pp-draft');
  const candidateSel = q<HTMLSelectElement>('.pp-candidate');
  const list = q('.pp-list');

  fileSel.addEventListener('change', () => handlers.onOpen(fileSel.value));
  draftSel.addEventListener('change', () => handlers.onDraft(draftSel.value));
  candidateSel.addEventListener('change', () => {
    if (candidateSel.value !== '') handlers.onAdd(candidateSel.value);
    candidateSel.value = '';
  });
  q('.pp-save').addEventListener('click', () => handlers.onSave());
  q('.pp-fitview').addEventListener('click', () => handlers.onFitView());
  q('.pp-centre').addEventListener('click', () => handlers.onCentre());
  list.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const row = target.closest<HTMLElement>('[data-id]');
    if (row === null) return;
    const id = row.dataset['id'] ?? '';
    if (target.classList.contains('pp-del')) handlers.onDelete(id);
    else handlers.onSelect(id);
  });

  const options = (sel: HTMLSelectElement, values: string[], current: string, blank?: string): void => {
    const want = (blank === undefined ? '' : `<option value="">${esc(blank)}</option>`) +
      values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if (sel.dataset['want'] !== want) {
      sel.innerHTML = want;
      sel.dataset['want'] = want;
    }
    sel.value = current;
  };

  /**
   * The cursor readout, on its own, because it changes on every mousemove.
   *
   * Rebuilding the whole panel at that rate is not merely wasteful: it detaches the
   * landmark rows under the pointer (so a click lands on nothing) and throws away the
   * list's scroll position, so the row you were reaching for walks away from you.
   */
  const setNear = (near: Near[]): void => {
    q('.pp-hover').innerHTML = nearHtml(near);
  };

  function update(p: PanelProps): void {
    options(fileSel, p.files, p.file);
    options(draftSel, p.drafts, p.draft);
    options(candidateSel, p.candidates, '', `${p.candidates.length} unused points…`);

    const error = q('.pp-error');
    error.hidden = p.error === null;
    error.textContent = p.error ?? '';

    q('.pp-swaps').innerHTML = swapsHtml(p.fit);
    setNear(p.near);
    q('.pp-fit').innerHTML = fitHtml(p.fit);
    // Redrawing the list loses where it was scrolled to, and the row being checked is
    // routinely not the first one. Put it back.
    const scroll = list.scrollTop;
    list.innerHTML = listHtml(p);
    list.scrollTop = scroll;

    const save = q<HTMLButtonElement>('.pp-save');
    save.disabled = p.busy || !p.dirty;
    save.textContent = p.dirty ? 'save*' : 'save';
    q('.pp-status').textContent = p.busy ? `${p.status} …` : p.status;
  }

  return { update, setNear };
}

/**
 * plate.py's own sentence, verbatim in shape and figures.
 *
 * Not paraphrased: the picker and the command line get read side by side, and a reader
 * who has to check whether two differently-worded warnings mean the same thing is
 * being given a job the tool was supposed to take away.
 */
function swapsHtml(fit: Analysis | null): string {
  if (fit === null || fit.swaps.length === 0) return '';
  return fit.swaps
    .map(
      (s) => `<div class="pp-swap">
        <strong>!!</strong> the dot given for <b>${esc(s.id)}</b> sits ${s.gap_in.toFixed(2)}in from where
        <b>${esc(s.other)}</b> is predicted, but ${s.own_in.toFixed(2)}in from where ${esc(s.id)} is
        — is it ${esc(s.other)}'s dot?</div>`,
    )
    .join('');
}

function nearHtml(near: Near[]): string {
  if (near.length === 0) return '';
  const [first, ...rest] = near;
  if (first === undefined) return '';
  return `<div class="pp-near">under the cursor: <b>${esc(first.id)}</b> ${first.in.toFixed(2)}in${
    rest.length === 0 ? '' : `<span> &middot; then ${rest.map((n) => `${esc(n.id)} ${n.in.toFixed(2)}in`).join(' &middot; ')}</span>`
  }</div>`;
}

function fitHtml(fit: Analysis | null): string {
  if (fit === null) return '<div class="pp-quiet">no fit yet</div>';
  const skew = Math.abs(fit.axes_apart_deg - 90) > 1;
  const stretch = Math.abs(fit.aspect - 1) > 0.01;
  return `<table class="pp-tab">
    <tr><td>horizontal</td><td>${fit.px_per_in_horizontal.toFixed(2)} px/in</td>
        <td>${fit.horizontal_deg.toFixed(2)}° from image-horizontal</td></tr>
    <tr><td>vertical</td><td>${fit.px_per_in_vertical.toFixed(2)} px/in</td>
        <td>${fit.vertical_deg.toFixed(2)}° from image-vertical</td></tr>
    <tr><td>aspect h/v</td><td>${fit.aspect.toFixed(4)}</td>
        <td>${stretch ? 'the plate is stretched' : ''}</td></tr>
    <tr class="${skew ? 'pp-bad' : ''}"><td>fitted axes</td><td>${fit.axes_apart_deg.toFixed(2)}°</td>
        <td>${skew ? 'NOT square — suspect a misread landmark first' : 'square'}</td></tr>
    <tr><td>residuals</td><td>mean ${fit.residual_mean_in.toFixed(3)}in</td>
        <td>worst ${fit.residual_worst_in.toFixed(3)}in over ${fit.count} landmarks</td></tr>
  </table>`;
}

/** Worst residual first: the order to check them in, and the order plate.py prints. */
function listHtml(p: PanelProps): string {
  const { doc, fit } = p;
  if (doc === null) return '';
  const suspects = new Set((fit?.swaps ?? []).map((s) => s.id));
  const ids = fit === null ? p.order : fit.residuals.map((r) => r.id);
  return ids
    .map((id) => {
      const l = doc.landmarks[id];
      if (l === undefined) return '';
      const r = fit?.residuals.find((x) => x.id === id);
      const off = r === undefined ? '' : `${r.in.toFixed(3)}in`;
      const vec = r === undefined || fit === null ? '' : `${signed(pxToIn(fit, r.px[0]))}, ${signed(pxToIn(fit, r.px[1]))}`;
      const cls = [
        'pp-row',
        id === p.selected ? 'pp-sel' : '',
        suspects.has(id) ? 'pp-suspect' : '',
      ].join(' ');
      return `<div class="${cls}" data-id="${esc(id)}">
        <span class="pp-id">${esc(id)}</span>
        <span class="pp-in">${l.in[0]}, ${l.in[1]}in</span>
        <span class="pp-px">${l.px[0]}, ${l.px[1]}px</span>
        <span class="pp-res">${off}</span>
        <span class="pp-vec">${vec}</span>
        <button class="pp-del" type="button" title="remove this landmark">×</button>
        ${l.note === undefined ? '' : `<span class="pp-note">${esc(l.note)}</span>`}
      </div>`;
    })
    .join('');
}

const signed = (n: number): string => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`;
