import { dartEdges, isSewn, type DartRun } from '../draft/muller/waistcoatEdges';
import { edgeMouths } from '../draft/muller/waistcoatEdgeCut';
import type { Point } from '../geom/types';
import { add, dist, sub } from '../geom/vec';
import { dartToolbar, type DartItem } from './dartToolbar';
import { dartStations, dartTravel } from '../draft/muller/waistcoatDart';
import { transferGeometry } from '../draft/muller/waistcoatTransfer';
import { addedDarts, withDarts, toggleOriginalDart, frontAlteration, type WaistcoatBlock, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';
import { addedDart, dartProblem, type AddedDart } from '../draft/muller/waistcoatInsert';

function gripAngle(run: DartRun, fraction: number, move: (p: Point) => Point) {
  const d = sub(move(run.at(fraction + .01)), move(run.at(fraction - .01)));
  return Math.atan2(d.y, d.x) * 180 / Math.PI;
}

/** A new seam needs a new mesh. Keep the candidate local until Apply so
 * drawing a dart is one undoable edit and never remeshes on pointermove. */
export function addDartTool(box: HTMLElement, drawing: HTMLElement,
  current: () => { block: WaistcoatBlock | undefined; fit: WaistcoatFit },
  show: (fit?: WaistcoatFit) => void, commit: (fit: WaistcoatFit) => void) {
  const bar = box.querySelector<HTMLElement>('.fit-add')!;
  bar.innerHTML = `<button id="fit-add">Add dart</button><button id="fit-release">Restore original dart</button>
    <div class="dart-selection"></div>
    <div hidden class="fit-placement">
      <small role="status"></small>
      <div><label>Intake <input type="number" min="6" max="20" step="1" value="12"> mm</label>
      <button id="fit-apply">Apply dart</button><button id="fit-cancel">Cancel</button></div>
    </div>`;
  const button = (name: string) => bar.querySelector<HTMLButtonElement>('#fit-' + name)!;
  const editor = bar.querySelector<HTMLElement>('.fit-placement')!;
  const input = editor.querySelector('input')!;
  const status = editor.querySelector('small')!;
  const start = button('add'), restore = button('release'), apply = button('apply');
  const shiftInput = box.querySelector<HTMLInputElement>('#fit-dart')!;
  const reset = box.querySelector<HTMLButtonElement>('#fit-centre')!;
  let originalShift = 0;
  const toolbar = dartToolbar(bar.querySelector<HTMLElement>('.dart-selection')!, drawing, () => show(), item => {
    const shift = item?.shift;
    shiftInput.min = String(shift?.min ?? -dartTravel);
    shiftInput.max = String(shift?.max ?? dartTravel);
    const value = shift?.value ?? originalShift;
    shiftInput.value = String(value);
    reset.disabled = value === 0;
  });
  let editing = -1;
  restore.onclick = () => { commit(toggleOriginalDart(current().fit)); toolbar.select(0); };
  function render(block: WaistcoatBlock, fit: WaistcoatFit) {
    originalShift = fit.dart;
    const darts = addedDarts(fit);
    const move = frontAlteration(block, fit);
    const split = fit.extra?.transfer && !fit.released ? transferGeometry(block, fit.extra, move) : undefined;
    const items: DartItem[] = [];
    if (!fit.released && fit.extra?.transfer !== 100) {
      const [l, r] = dartStations(block);
      items.push({
        label: 'Original dart',
        legs: split?.old ?? [l.mouth, l.waist, block.tip, r.waist, r.mouth].map(move),
        ...(split ? { hint: 'Reset the split to remove the original dart.' } : {
          remove: () => commit(toggleOriginalDart(current().fit)),
          hint: 'Drag the teal handle to slide. Removing this dart adds ease.',
        }),
      });
    }
    darts.forEach((dart, i) => {
      const run = dartEdges(block)[dart.side];
      const { a, tip, b } = isSewn(dart.side) ? edgeMouths(run, darts).find(m => m.dart === dart)! : addedDart(block, dart);
      const length = 10 * run.length;
      const home = dart.home ?? dart.fraction;
      const margin = (dart.intake / 20 + 1) / run.length;
      const min = Math.ceil((margin - home) * length);
      const max = Math.floor((1 - margin - home) * length);
      const value = Math.round((dart.fraction - home) * length);
      function shifted(mm: number) {
        if (mm === value) return { cut: fit };
        const next = { ...dart, home, fraction: home + mm / length };
        const error = dartProblem(block, next, darts.filter((_, j) => j !== i)) ||
          (split && transferGeometry(block, next, move).problem);
        if (error) return { error };
        return { cut: withDarts(fit, darts.map((d, j) => i === j ? next : d)) };
      }
      items.push({
        label: `${typeof dart.side === 'number' ? 'Dart' : dart.side[0]!.toUpperCase() + dart.side.slice(1)} ${i + 1} · ${split ? (dist(split.added[0], split.added[4]) * 10).toFixed(1) : dart.intake} mm`,
        angle: gripAngle(run, dart.fraction, move),
        legs: split?.added ?? [a, tip, b].map(move),
        shift: { value, min, max, apply(mm) {
          const { cut, error } = shifted(mm);
          if (cut) commit(cut);
          return error;
        } },
        slide(dx, dy) {
          const p = add(move(run.at(dart.fraction)), { x: dx, y: dy });
          const { fraction } = run.closest(p, move);
          const mm = Math.min(max, Math.max(min, Math.round((fraction - home) * length)));
          const { cut, error } = shifted(mm);
          if (!cut) return { error, finish: () => show() };
          show(cut);
          return { finish: () => commit(cut) };
        },
        ...(!split && { edit: () => open(i) }),
        remove: () => commit(withDarts(current().fit, darts.filter((_, j) => j !== i))),
        hint: split ? 'Removing this dart returns the transfer to the original.' : 'Drag the teal handle to slide. Release to update the model.',
      });
    });
    start.hidden = placing || !!split;
    restore.hidden = placing || !fit.released;
    toolbar.render(placing ? [] : items);
  }
  type Mouth = Pick<AddedDart, 'side' | 'fraction'>;
  let placing = false, mouth: Mouth | undefined, tip: Point | undefined;
  let drag: { id: number; move: (e: PointerEvent) => Mouth } | undefined;
  function candidate(): AddedDart | undefined {
    return mouth && tip ? { side: mouth.side, fraction: mouth.fraction, tip, intake: input.valueAsNumber } : undefined;
  }
  function update() {
    const { block, fit } = current();
    const darts = addedDarts(fit);
    const others = darts.filter((_, i) => i !== editing);
    const base = withDarts(fit, others);
    editor.hidden = !placing;
    box.classList.toggle('placing-dart', placing);
    if (!placing || !block) return;
    const move = frontAlteration(block, base);
    const dart = candidate();
    const error = dart && dartProblem(block, dart, others);
    apply.disabled = !dart || !!error;
    status.textContent = !mouth ? 'Pick a point on a purple edge.' :
      !tip ? 'Click inside the front to place the tip.' :
      error ?? 'Slide the teal handle along the edge. Click inside to move the tip. Enter 6–20 mm for intake.';
    show(dart && !error ? withDarts(base, [...others, dart]) : base);
    const svg = drawing.querySelector('svg');
    if (!svg) return;
    const xy = (p: Point) => `${p.x} ${p.y}`;
    const runs = dartEdges(block);
    const edges = Object.values(runs).map(r => 'M ' + r.points.map(p => xy(move(p))).join(' L ')).join(' ');
    let marks = '';
    if (mouth) {
      const r = runs[mouth.side];
      const centre = move(r.at(mouth.fraction));
      if (tip) {
        const t = move(tip);
        marks += `<path d="M ${xy(centre)} L ${xy(t)}" stroke-dasharray=".4 .4"/>
          <circle cx="${t.x}" cy="${t.y}" r=".75" fill="${error ? '#b54126' : 'white'}"/>`;
      }
      const angle = gripAngle(r, mouth.fraction, move);
      marks += `<g data-intake transform="translate(${xy(centre)}) rotate(${angle})" style="cursor:${Math.abs(Math.sin(angle * Math.PI / 180)) > .7 ? 'ns-resize' : 'ew-resize'}">
        <circle r="3.4" fill="transparent" stroke="none"/>
        <rect x="-2.65" y="-1.65" width="5.3" height="3.3" rx="1.6" fill="#00766e" stroke="white"/>
        <path d="M -1.55 0 H 1.55 M -.8 -.7 L -1.55 0 -.8 .7 M .8 -.7 L 1.55 0 .8 .7" stroke="white"/>
      </g>`;
    }
    svg.insertAdjacentHTML('beforeend', `<g stroke="#7846a0" stroke-width=".3" fill="none">
      <path d="${edges}" stroke-width=".55" opacity="${mouth ? .35 : 1}"/>${marks}</g>`);
  }
  function close() {
    if (drag) drawing.releasePointerCapture(drag.id);
    drag = undefined;
    placing = false;
    update();
    show();
  }
  start.onclick = () => open(-1);
  function open(index: number) {
    editing = index;
    const extra = addedDarts(current().fit)[index];
    placing = true;
    mouth = extra && { side: extra.side, fraction: extra.fraction };
    tip = extra?.tip;
    input.value = String(extra?.intake ?? 12);
    update();
    drawing.closest('.fit-sheet')!.scrollIntoView({ block: 'nearest' });
    drawing.focus({ preventScroll: true });
  };
  button('cancel').onclick = close;
  apply.onclick = () => {
    const extra = candidate();
    if (!extra || apply.disabled) return;
    const fit = current().fit;
    const darts = [...addedDarts(fit)];
    const index = editing < 0 ? darts.length : editing;
    const prior = darts[index];
    close();
    if (prior && prior.side === extra.side && prior.fraction === extra.fraction &&
        prior.tip === extra.tip && prior.intake === extra.intake) return;
    if (prior?.home !== undefined && prior.side === extra.side && prior.fraction === extra.fraction) extra.home = prior.home;
    darts[index] = extra;
    commit(withDarts(fit, darts));
    toolbar.select(index + (fit.released ? 0 : 1));
  };
  input.oninput = update;
  box.addEventListener('keydown', e => {
    if (placing && e.key === 'Escape') { e.preventDefault(); close(); }
  }, true);
  drawing.addEventListener('pointerdown', e => {
    if (!placing) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.button || drag) return;
    drawing.focus({ preventScroll: true });
    const { block, fit } = current();
    const matrix = drawing.querySelector('svg')?.getScreenCTM();
    if (!block || !matrix) return;
    const local = (ev: PointerEvent) => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(matrix.inverse());
    const p = local(e);
    const move = frontAlteration(block, fit);
    if (mouth && (e.target as Element).closest('[data-intake]')) {
      drawing.setPointerCapture(e.pointerId);
      const { side, fraction } = mouth;
      const run = dartEdges(block)[side];
      const offset = sub(move(run.at(fraction)), p);
      drag = { id: e.pointerId, move: ev => run.closest(add(local(ev), offset), move) };
      return;
    }
    const near = Object.values(dartEdges(block)).map(r => r.closest(p, move))
      .sort((a,b) => a.distance - b.distance)[0]!;
    if (near.distance <= 2.2) {
      mouth = { side: near.side, fraction: near.fraction };
    } else if (mouth) {
      // Invert the current alterations so later edits follow material coordinates.
      let q: Point = p;
      for (let i = 0; i < 24; i++) q = add(q, sub(p, move(q)));
      if (dist(move(q), p) > .05) {
        apply.disabled = true;
        status.textContent = 'Choose a tip clear of the existing dart.';
        return;
      }
      tip = q;
    }
    update();
  }, true);
  drawing.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    mouth = drag.move(e);
    update();
  });
  drawing.addEventListener('lostpointercapture', () => { drag = undefined; });
  return { render, setShift: toolbar.setShift, cancel: () => { toolbar.cancel(); if (placing) close(); } };
}
