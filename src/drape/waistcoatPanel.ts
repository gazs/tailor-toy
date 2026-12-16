import { isHem } from '../draft/muller/waistcoatEdges';
import { dist } from '../geom/vec';
import { transferGeometry } from '../draft/muller/waistcoatTransfer';
import { addDartTool } from './waistcoatAdd';
import { dartTravel } from '../draft/muller/waistcoatDart';
import { waistcoatDrawing } from './waistcoatDrawing';
import { maxIntake, waistcoatSlash } from './waistcoatSlash';
import { addedDarts, frontAlteration, originalFit, slashGeometry, slashLimits, type WaistcoatBlock, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';
import './waistcoatPanel.css';

export function waistcoatPanel(box: HTMLElement, change: () => void, switchMode: () => void, focus: () => void, redraw: () => void, live: (fit?: WaistcoatFit) => void) {
  box.innerHTML = `
    <div class="outfit-heading"><strong>Waistcoat fitting</strong><div>
      <button id="fit-trial" title="10 mm waist ease and 10 mm V wedge per front, neutral balance">Try 10 + 10</button>
      <button id="fit-view">View V</button></div></div>
    <div class="fit-measure" title="Greatest distance from the figure along each lower V edge, measured on the wearer’s left and right">V clearance <output aria-live="polite"></output></div>
    <div class="fit-actions"><button id="fit-undo">Undo</button><button id="fit-redo">Redo</button>
      <button id="fit-original">Original</button><button id="fit-mode"></button></div>
    <details id="fit-pattern" open>
      <summary>Slash &amp; spread · Front</summary>
      <div class="fit-sheet">
        <div class="fit-key"><span>Fitted</span><span>Original</span><strong id="fit-turn"></strong></div>
        <div class="fit-fields">
          <label>Slash height <input id="fit-height" type="number" step="1"> mm</label>
          <label>Close V <input id="fit-wedge" type="number" min="0" max="${maxIntake}" step=".1"> mm</label>
        </div>
        <label class="fit-trace"><input id="fit-trace" type="checkbox"> Trace sewn darts on model</label>
        <div class="fit-dart-tools">
          <div class="fit-add"></div>
        </div>
        <details class="fit-transfer" hidden>
          <summary>Transfer intake</summary>
          <div><label>Transfer <input id="fit-transfer" type="number" min="0" max="100" step="1"> %</label>
          <button id="fit-set">Set</button><button id="fit-half">Half</button><button id="fit-all">All</button>
          <button id="fit-return">Reset split</button></div>
          <small role="status"></small>
          <small class="fit-locked">Reset the split to add a dart or edit the underlying cut.</small>
        </details>
        <small class="fit-released">Original dart released into ease. Restore it to resume the V wedge and dart shift.</small>
        <div class="fit-drawing" tabindex="-1"></div>
        <div class="fit-dart">
          <label>Dart shift <input id="fit-dart" type="number" min="-${dartTravel}" max="${dartTravel}" step="1"> mm</label>
          <button id="fit-centre">Reset shift</button>
        </div>
      </div>
      <small>Pick a point on the blue edge. Drag the shaded area to close the V, or use the brown handle for fine adjustments.</small>
    </details>
    <div class="fit-sliders"></div>
    <div class="fit-export"><small>Both pieces · full size · net</small><button id="fit-download">Save SVG</button></div>`;
  const history = [originalFit];
  let index = 0;
  const button = (id: string) => box.querySelector<HTMLButtonElement>('#fit-' + id)!;
  const measure = box.querySelector('output')!;
  const sliders = box.querySelector('.fit-sliders')!;
  const sync: (() => void)[] = [];
  const details = box.querySelector('details')!;
  const height = box.querySelector<HTMLInputElement>('#fit-height')!;
  const trace = box.querySelector<HTMLInputElement>('#fit-trace')!;
  let traceChosen = false;
  trace.onchange = () => { traceChosen = true; redraw(); };
  const dart = box.querySelector<HTMLInputElement>('#fit-dart')!;
  const intake = box.querySelector<HTMLInputElement>('#fit-wedge')!;
  const angle = box.querySelector<HTMLElement>('#fit-turn')!;
  const drawing = box.querySelector<HTMLElement>('.fit-drawing')!;
  function revealDarts() {
    if (!traceChosen && !trace.checked) {
      trace.checked = true;
      redraw();
    }
  }
  drawing.addEventListener('pointerdown', e => {
    if ((e.target as Element).closest('[data-cut="dart"]')) revealDarts();
  });
  let block: WaistcoatBlock | undefined;
  const split = box.querySelector<HTMLElement>('.fit-transfer')!;
  const splitLabel = split.querySelector('summary')!;
  const percent = split.querySelector('input')!;
  const report = split.querySelector('small')!;
  function transfer(value: number) {
    const fit = history[index]!;
    if (!block || !fit.extra || !isHem(fit.extra.side) || fit.released || fit.more) return;
    const extra = { ...fit.extra, transfer: value };
    const cut = transferGeometry(block, extra, frontAlteration(block, fit));
    if (value !== 0 && (cut.problem || !Number.isInteger(value))) {
      report.textContent = cut.problem ?? 'Enter a whole percentage.';
      return;
    }
    if ((fit.extra.transfer ?? 0) === value) showPattern();
    else commit({ ...fit, extra });
  }
  button('half').onclick = () => transfer(50);
  button('all').onclick = () => transfer(100);
  button('return').onclick = () => transfer(0);
  button('set').onclick = () => transfer(percent.valueAsNumber);
  percent.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); transfer(percent.valueAsNumber); }
    if (e.key === 'Escape') showPattern();
  };
  function showPattern(fit = history[index]!) {
    if (!block) return;
    split.hidden = !fit.extra || !isHem(fit.extra.side) || !!fit.released || !!fit.more;
    box.classList.toggle('transferred', !!fit.extra?.transfer && !fit.released);
    if (fit.extra && isHem(fit.extra.side) && !fit.released && !fit.more) {
      splitLabel.textContent = fit.extra.transfer ? `Transfer intake · ${fit.extra.transfer}%` : 'Transfer intake';
      const cut = transferGeometry(block, fit.extra, frontAlteration(block, fit));
      const width = (d: typeof cut.old) => (10 * dist(d[0], d[4])).toFixed(1);
      percent.value = String(fit.extra.transfer ?? 0);
      report.textContent = `Hem intake · original ${width(cut.old)} mm · added ${width(cut.added)} mm`;
      button('return').hidden = !fit.extra.transfer;
    }
    box.classList.toggle('without-original-dart', !!fit.released);
    height.value = String(fit.height);
    intake.value = String(fit.wedge);
    angle.textContent = (slashGeometry(block, fit).turn * 180 / Math.PI).toFixed(1) + '°';
    if (details.open) {
      drawing.innerHTML = waistcoatDrawing(block, fit, true);
      addTool.render(block, fit);
    }
  }
  details.ontoggle = () => { addTool.cancel(); showPattern(); };
  button('download').onclick = () => {
    if (!block) return;
    const fit = history[index]!;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([waistcoatDrawing(block, fit, false)], { type: 'image/svg+xml' }));
    link.download = `waistcoat-ease${fit.ease}-balance${fit.balance}${fit.released ? '-released' : ''}-wedge${fit.wedge}${fit.wedge ? `-height${fit.height}` : ''}${fit.dart ? `-dart${fit.dart}` : ''}${addedDarts(fit).map(d => '-extra' + d.intake).join('')}${fit.extra?.transfer ? `-transfer${fit.extra.transfer}` : ''}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  function refresh() {
    addTool.cancel();
    showPattern();
    for (const update of sync) update();
    button('undo').disabled = index === 0;
    button('redo').disabled = index === history.length - 1;
    button('original').disabled = sameSettings(history[index]!, originalFit);
  }
  function sameSettings(a: WaistcoatFit, b: WaistcoatFit) {
    return sameCut(a, b) && a.height === b.height;
  }
  function sameCut(a: WaistcoatFit, b: WaistcoatFit) {
    return a.ease === b.ease && a.balance === b.balance && a.dart === b.dart && a.extra === b.extra && a.more === b.more && !!a.released === !!b.released &&
      a.wedge === b.wedge && (!a.wedge || a.height === b.height);
  }
  let preview: WaistcoatFit | undefined;
  function previewCut(next: WaistcoatFit) {
    showPattern(next);
    if (sameCut(preview ?? history[index]!, next)) return;
    preview = next;
    live(next);
  }
  function finishDrag(next?: WaistcoatFit) {
    const current = history[index]!;
    if (preview && (!next || sameCut(current, next))) live();
    preview = undefined;
    if (next) commit(next);
    showPattern();
  }
  function select(i: number) {
    const previous = history[index]!, next = history[i]!;
    if (previous.dart !== next.dart || next.extra !== previous.extra || next.more !== previous.more || !!previous.released !== !!next.released) revealDarts();
    index = i;
    refresh();
    // Moving the guide alone leaves the solved garment and measurements intact.
    if (!sameCut(previous, next)) change();
  }
  function commit(next: WaistcoatFit) {
    const current = history[index]!;
    if (sameSettings(current, next)) return;
    history.splice(index + 1, Infinity, next);
    select(index + 1);
  }
  function slider(key: keyof WaistcoatFit, title: string, min: number, max: number) {
    const row = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('output');
    Object.assign(input, { id: 'fit-' + key, type: 'range', min, max, step: 1 });
    const show = () => { value.textContent = input.value + ' mm'; };
    sync.push(() => { input.value = String(history[index]![key]); show(); });
    input.oninput = () => {
      show();
      previewCut({ ...history[index]!, [key]: Number(input.value) });
    };
    input.onchange = () => finishDrag({ ...history[index]!, [key]: Number(input.value) });
    // A range moved back to its starting value can finish without a change event.
    input.onpointerup = () => {
      if (preview && sameCut(preview, history[index]!)) finishDrag();
    };
    input.onpointercancel = () => { finishDrag(); refresh(); };
    input.onkeydown = e => { if (e.key === 'Escape') { finishDrag(); refresh(); } };
    row.append(title, input, value);
    sliders.append(row);
  }
  slider('ease', 'Waist ease', 0, 15);
  slider('balance', 'Front balance', -15, 15);
  const addTool = addDartTool(box, drawing, () => ({ block, fit: history[index]! }), showPattern, commit);
  const cancelDrag = waistcoatSlash(drawing, () => ({ block, fit: history[index]! }), previewCut, finishDrag);
  for (const [input, key] of [[height, 'height'], [intake, 'wedge'], [dart, 'dart']] as const) {
    input.onchange = () => {
      const n = input.valueAsNumber;
      if (Number.isFinite(n)) {
        const value = Math.min(+input.max, Math.max(+input.min, n));
        if (key === 'dart' && addTool.setShift(Math.round(value))) return;
        commit({ ...history[index]!, [key]: key === 'wedge' ? Math.round(value * 10) / 10 : Math.round(value) });
      }
      showPattern();
    };
    input.onkeydown = e => {
      if (e.key === 'Escape') showPattern();
      if (e.key === 'Enter' || e.key === 'Escape') input.blur();
    };
  }
  button('centre').onclick = () => {
    if (!addTool.setShift(0)) commit({ ...history[index]!, dart: 0 });
  };
  button('trial').onclick = () => {
    const { extra, more } = history[index]!;
    commit({ ...originalFit, ease: 10, wedge: 10, ...(extra && { extra }), ...(more && { more }) });
  };
  button('view').onclick = focus;
  button('undo').onclick = () => select(index - 1);
  button('redo').onclick = () => select(index + 1);
  button('original').onclick = () => commit(originalFit);
  button('mode').onclick = switchMode;
  refresh();
  return {
    get traceDarts() { return trace.checked; },
    get values() { return history[index]!; },
    configure(pattern: WaistcoatBlock | undefined, fast: boolean) {
      preview = undefined;
      addTool.cancel();
      cancelDrag();
      block = pattern;
      if (block) {
        const { min, max } = slashLimits(block);
        height.min = String(min);
        height.max = String(max);
      }
      box.hidden = !block;
      showPattern();
      button('mode').textContent = fast ? 'Full check' : 'Fast preview';
      measure.textContent = 'Run to measure';
    },
    measuring() { measure.textContent = 'Settling…'; },
    result(gaps: number[], fast: boolean) {
      measure.textContent = (fast ? 'Preview' : 'Full') + ' · L ' + gaps[0]!.toFixed(1) + ' / R ' + gaps[1]!.toFixed(1) + ' mm';
    },
  };
}
