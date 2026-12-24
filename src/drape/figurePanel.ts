import { CM_PER_IN } from '../units';
import { backFitPosture, customFigure, figureFields, figureTitle, figureValues, mtocStance, type FigureKey, type FigureInput } from './customFigure';
import { shoulderMeasures, type ShoulderMeasure } from './shoulderMeasures';
import './figurePanel.css';

export function figurePanel(
  box: HTMLElement,
  apply: (input: FigureInput | undefined, figure?: ReturnType<typeof customFigure>) => void,
  inspect: (bare: boolean, preview?: ReturnType<typeof customFigure>) => void,
  live: (input: FigureInput, figure: ReturnType<typeof customFigure>) => boolean,
  showTape: (key?: ShoulderMeasure) => void,
) {
  const keys = Object.keys(figureFields) as FigureKey[];
  const shapeKeys = keys.slice(keys.indexOf('hollow'));
  const sliders = shapeKeys
    .map((k) => {
      const [label] = figureFields[k];
      return `<label for="figure-${k}">${label}</label>
      <input type="range" step="0.01" name="slide-${k}" aria-label="${label} slider">
      <input type="number" id="figure-${k}" step="any" name="${k}" autocomplete="off">`;
    })
    .join('');
  const group = (from: FigureKey, to: FigureKey) =>
    keys
      .slice(keys.indexOf(from), keys.indexOf(to) + 1)
      .map(
        (key) =>
          `<label>${figureFields[key][0]}<input type="number" step="any" name="${key}" autocomplete="off"></label>`,
      )
      .join('');
  box.innerHTML = `
    <summary>Custom figure <span>Standard</span></summary>
    <form>
      <div class="figure-line"><label>Units <select><option>in</option><option>cm</option></select></label>
      <label><input type="checkbox" name="bare"> Figure only</label></div>
      <p>Enter bare measurements. Blank fields follow <span class="chart-source"></span> or the base figure. The garment cut stays fixed.</p>
      <div class="figure-grid">${group('chest', 'neck')}</div>
      <div class="figure-shoulders">
        <label>Direct shoulder width <input type="number" name="span" step="any"></label>
        <button type="button" data-tape="width">Width</button>
        <button type="button" data-tape="front">Front shoulder</button>
        <button type="button" data-tape="over">Over shoulder</button>
        <p class="tape-info"></p>
      </div>
      <details><summary>Lengths &amp; widths</summary>
      <div class="figure-grid">${group('height', 'calf')}</div>
      <p>Stature scales missing lengths. Both leg lengths end one inch above the floor. Half widths follow the blades and chest to the cut armhole, halfway down the scye. Thigh defaults scale with the chart seat. Front and over shoulder differences from the chart estimate balance on this armless form.</p></details>
      <details><summary>Posture &amp; shape</summary>
      <p>Leave back waist gap blank to let it change with posture. Enter a measurement from the blades to fix it (Müller, p. 124). Move left for the first label and right for the second. Shoulder sides are the wearer’s.</p>
      <p>Negative slope lowers the tips. Width moves each tip separately from the half-back tape. A negative value narrows both shoulders. Positive forward values bring both shoulders towards the chest.</p>
      <p>Rear underarm fill widens the back between the half-back and chest tapes without moving either tape. Extend fill down carries this width closer to the chest tape before it tapers away. Chest depth changes front-to-back thickness at fixed girth. A negative value broadens the ribs. Sliders refit a single dressed coat live. Figure only previews the bare form.</p>
      <div class="figure-shape">${sliders}</div>
      <button type="button" name="backTrial" hidden title="Replace posture and shape only. Tested on the MTOC 36″ lounge jacket.">Try back-fit posture</button>
      <button type="button" name="resetShape">Reset posture &amp; shape</button></details>
      <div class="figure-actions"><button type="submit">Apply &amp; drape</button><button type="button" name="standard">Standard</button></div>
      <output aria-live="polite"></output>
      <details><summary>Saved figures</summary>
        <p>Saved only in this browser.</p>
        <div class="figure-line"><input name="profile" maxlength="48" placeholder="Figure name" aria-label="Figure name"><button type="button" name="save">Save</button></div>
        <div class="figure-line"><select name="profiles" aria-label="Saved figures"></select><button name="load" type="button">Load</button><button type="button" name="remove">Delete</button></div>
      </details>
    </form>`;
  const form = box.querySelector('form')!;
  const field = (key: string) => form.elements.namedItem(key) as HTMLInputElement;
  const units = form.querySelector('select')!;
  const output = form.querySelector('output')!;
  const title = box.querySelector('span')!;
  const saved = form.querySelector<HTMLSelectElement>('select[name="profiles"]')!;
  const source = box.querySelector('.chart-source')!;
  let standard: FigureInput['chart'];
  let chart: FigureInput['chart'];
  const standardTitle = () => figureTitle(standard);
  let active: ReturnType<typeof customFigure> | undefined;
  function measurements() {
    if (!active) return;
    const { chest, waist, seat } = active.values;
    title.textContent = [chest, waist, seat].map(fmt).join(' / ') + ' ' + units.value;
    report(
      'Measured · ' +
        active.tapes
          .slice(0, 4)
          .map((t) => t.label + ' ' + ((t.length * factor) / CM_PER_IN).toFixed(2))
          .join(' · ') +
        ' ' +
        units.value,
    );
  }
  let factor = 1;
  const fmt = (n: number) => String(Number((n * factor).toFixed(3)));
  const read = () => {
    const input: FigureInput = chart ? { chart } : {};
    for (const k of keys) if (field(k).value !== '') input[k] = field(k).valueAsNumber / factor;
    return input;
  };
  function refresh(defaults = figureValues(read())) {
    source.textContent = chart === 'women' ? 'MTOC Vol. II, p. 145 (women’s proportions)'
      : chart === 'corpulentWaistcoat' ? 'CPG p. 12 and Diagram 11'
      : chart === 'corpulentDress' ? 'CPG p. 12 and Diagram 29'
      : chart === 'corpulentMorning' ? 'CPG p. 12 and Diagrams 31 and 44'
      : chart === 'corpulentJacket' ? 'CPG p. 12 and Diagram 17'
      : chart === 'corpulent' ? 'CPG p. 12 and Diagram 2'
      : chart === 'mtoc' ? 'MTOC Vol. I, p. 33' : 'the CPG Revised Table';
    for (const k of keys) {
      const el = field(k),
        [, min, max] = figureFields[k];
      el.min = fmt(k === 'stance' && chart === 'mtoc' ? min - mtocStance : min);
      el.max = fmt(max);
      if (!el.value) el.placeholder = fmt(defaults[k]);
    }
    for (const k of shapeKeys) {
      const slider = field('slide-' + k);
      slider.min = k === 'stance' ? fmt(Math.min(figureFields.stance[1], defaults.stance)) : field(k).min;
      slider.max = field(k).max;
      slider.value = fmt(defaults[k]);
      slider.setAttribute('aria-valuetext', slider.value + ' ' + units.value);
    }
  }
  function write(input: FigureInput) {
    for (const k of keys) field(k).value = input[k] === undefined ? '' : fmt(input[k]);
    refresh();
  }
  units.onchange = () => {
    const input = read();
    factor = units.value === 'cm' ? CM_PER_IN : 1;
    write(input);
    if (measured) updateTapes(measured);
    output.textContent = '';
    if (dirty) changed();
    else if (active) {
      refresh(active.values);
      measurements();
    }
  };
  const bare = field('bare');
  let dirty = false;
  const span = field('span');
  span.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); span.blur(); } };
  const buttons = [...form.querySelectorAll<HTMLButtonElement>('[data-tape]')];
  const info = form.querySelector<HTMLElement>('.tape-info')!;
  let selected: ShoulderMeasure | undefined;
  let frame = 0;
  let restart = 0;
  let measured: ReturnType<typeof customFigure> | undefined;
  function updateTapes(figure: ReturnType<typeof customFigure>) {
    measured = figure;
    const tapes = shoulderMeasures(figure.form);
    span.value = (tapes.width.length * factor).toFixed(2);
    for (const btn of buttons) {
      const key = btn.dataset.tape as ShoulderMeasure;
      btn.setAttribute('aria-pressed', String(key === selected));
      const label = {width:'Width', front:'Front shoulder', over:'Over shoulder'}[key];
      btn.textContent = label + ' ' + (tapes[key].length * factor).toFixed(2);
    }
    info.textContent = !selected ? 'Choose a tape to show its path on the bare figure. The shoulder fields below guide balance.' :
      selected === 'width' ? 'Straight across the upper arm cuts, excluding pads. Enter a total width or adjust each side below.' :
      (selected === 'front' ? 'Nape → neck base → front scye.' : 'Centre back at underarm level → outer shoulder → front scye.') +
      ' Estimated on the bare figure, ending ' + fmt(figure.form.levels.nape.y - tapes.over.path[0]!.y) +
      ' ' + units.value + ' below the nape. MTOC figs. 5–6.';
  }
  function selectTape(key?: ShoulderMeasure) {
    selected = key;
    showTape(key);
    if (measured) updateTapes(measured);
  }
  for (const btn of buttons) btn.onclick = () => {
    const key = btn.dataset.tape as ShoulderMeasure;
    selectTape(key === selected ? undefined : key);
    bare.checked = !!selected;
    inspect(bare.checked, bare.checked ? measured : undefined);
  };
  function cancelPending() {
    cancelAnimationFrame(frame);
    window.clearTimeout(restart);
  }
  function changed(slide = false) {
    dirty = true;
    refresh();
    cancelPending();
    frame = requestAnimationFrame(() => {
      if (!form.checkValidity()) return;
      try {
        const input = read();
        const preview = customFigure(input);
        refresh(preview.values);
        updateTapes(preview);
        if (bare.checked) {
          inspect(true, preview);
          report('Bare preview. Apply & drape to fit the garment.');
        } else if (slide && live(input, preview)) {
          active = preview;
          dirty = false;
          measurements();
        } else if (slide) {
          restart = window.setTimeout(() => form.requestSubmit(), 180);
        } else report('Apply & drape to fit these measurements.');
      } catch (e) {
        report((e as Error).message);
      }
    });
  }
  span.onchange = () => {
    if (!measured) return;
    if (!span.value) {
      field('shoulderWidth').value = '';
      changed(true);
      return;
    }
    const change = (span.valueAsNumber / factor - shoulderMeasures(measured.form).width.length) / 2;
    field('shoulderWidth').value = fmt(measured.values.shoulderWidth + change);
    if (!field('shoulderWidth').checkValidity()) {
      field('shoulderWidth').value = fmt(measured.values.shoulderWidth);
      span.value = fmt(shoulderMeasures(measured.form).width.length);
      return report('Width adjustment is limited to ±' + fmt(1) + ' ' + units.value + ' per side.');
    }
    changed(true);
  };
  form.oninput = (event) => {
    const el = event.target as HTMLInputElement;
    if (el === span) return;
    if (el.type === 'range') field(el.name.slice('slide-'.length)).value = el.value;
    else if (el.type !== 'number') return;
    changed(el.type === 'range');
  };
  function replaceShape(shape: FigureInput, fresh = false) {
    for (const k of shapeKeys) field(k).value = shape[k] === undefined ? '' : String(Number((shape[k] * factor).toFixed(5)));
    // A fitting comparison needs a fresh solve, free of folds from the previous figure.
    if (fresh && !bare.checked) form.requestSubmit();
    else changed(true);
  }
  field('resetShape').onclick = () => replaceShape({});
  field('backTrial').onclick = () => replaceShape(backFitPosture, true);
  bare.onchange = () => {
    if (!bare.checked) selectTape();
    inspect(bare.checked, bare.checked && active ? active : undefined);
    if (dirty) changed();
  };
  function report(message: string) {
    output.textContent = message;
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      const input = read(),
        figure = customFigure(input);
      cancelPending();
      bare.checked = false;
      selectTape();
      updateTapes(figure);
      apply(input, figure);
      dirty = false;
      active = figure;
      refresh(figure.values);
      measurements();
    } catch (e) {
      report((e as Error).message);
    }
  };
  field('standard').onclick = () => {
    cancelPending();
    bare.checked = false;
    selectTape();
    dirty = false;
    chart = standard;
    write({});
    updateTapes(customFigure(read()));
    apply(undefined);
    active = undefined;
    title.textContent = standardTitle();
    report('Standard figure restored.');
  };
  const storage = 'drape.figures.v1';
  const profiles = new Map<string, FigureInput>();
  function list() {
    saved.replaceChildren(...Array.from(profiles.keys(), (name) => new Option(name, name)));
    field('load').disabled = field('remove').disabled = !profiles.size;
  }
  try {
    for (const [name, input] of JSON.parse(localStorage.getItem(storage) ?? '[]')) profiles.set(name, input);
  } catch {
    report('Local profiles are unavailable.');
  }
  function persist(next: Map<string, FigureInput>) {
    try {
      localStorage.setItem(storage, JSON.stringify([...next]));
      profiles.clear();
      next.forEach((v, k) => profiles.set(k, v));
      list();
      return true;
    } catch {
      report('Could not save in this browser.');
      return false;
    }
  }
  field('save').onclick = () => {
    const name = field('profile').value.trim();
    if (!name) return report('Enter a figure name.');
    if (!form.reportValidity()) return;
    try {
      customFigure(read());
    } catch (e) {
      return report((e as Error).message);
    }
    if (profiles.has(name) && !confirm('Replace the saved figure “' + name + '”?')) return;
    const profile = read();
    if (chart === 'mtoc') profile.stance = (profile.stance ?? 0) + mtocStance;
    if (persist(new Map(profiles).set(name, profile))) {
      saved.value = name;
      report('Saved ' + name + '.');
    }
  };
  field('load').onclick = () => {
    field('profile').value = saved.value;
    const profile = profiles.get(saved.value)!;
    chart = profile.chart;
    // Profiles store the original absolute displacement, including an
    // implicit zero on older figures saved without a stance override.
    write(chart === 'mtoc' ? { ...profile, stance: (profile.stance ?? 0) - mtocStance } : profile);
    form.requestSubmit();
  };
  field('remove').onclick = () => {
    if (!confirm('Delete the saved figure “' + saved.value + '”?')) return;
    const next = new Map(profiles);
    next.delete(saved.value);
    if (persist(next)) report('Saved figure deleted.');
  };
  list();
  refresh();
  updateTapes(customFigure(read()));
  return {
    bare,
    clearTape: () => selectTape(),
    setStandard(next: FigureInput['chart']) {
      if (standard === next) return;
      standard = next;
      field('backTrial').hidden = next !== 'mtoc';
      if (active || dirty) return;
      chart = next;
      title.textContent = standardTitle();
      refresh();
      updateTapes(customFigure(read()));
    },
  };
}
