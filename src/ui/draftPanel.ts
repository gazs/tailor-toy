/**
 * The measurements panel: a handful of inches in, a pattern out.
 *
 * A sidebar column beside the canvas — the same shape as the Inspect panel —
 * because a draft's measures read as a list, one per line, the way they sit
 * in an order book. Two modes, switched by the radio at the top:
 *
 * - **Book** — the draft's own worked example, shown as plain values with no
 *   input chrome at all. Each example is the figure its book page is written
 *   for; there is nothing to type.
 * - **Custom** — the same fields as inputs, plus the pieces of the picker: a
 *   display-unit switch, and suggestions read off one of the books' size
 *   charts (`sizeCharts.ts`), anchored on whichever field was last edited.
 *   A suggestion is a labelled chip under its field, applied only when
 *   clicked — a chart never fills anything quietly.
 *
 * Inputs are free text rather than number fields because a tailor writes
 * `32 1/2`, not `32.5`, and a `<input type="number">` cannot hold that.
 * `parseLength` accepts either, and the field is normalised back on blur.
 *
 * A field that cannot be read is marked invalid and simply not applied — the
 * previous draft stays on screen rather than being replaced by a broken one.
 *
 * Units: the draft's measures are **stored in its native unit**, always — the
 * unit switch converts at this panel's edge (at 2.54) and nowhere else, so a
 * Müller draft keeps computing in centimeters however the tailor reads it.
 * The world readouts follow via `handlers.unitChanged` and `units.ts`.
 *
 * Generic over the draft's own measures shape `M`, and the active draft can
 * change under the panel — `setDraft` rebuilds the rows.
 */

import { CM_PER_IN, formatLength, parseLength, type Unit } from '../units';
import type { DraftField } from '../draft/registry';
import { SIZE_CHARTS, suggestFromChart, type ChartSuggestions, type SizeChart } from '../draft/sizeCharts';

export interface DraftPanelHandlers<M> {
  /** Called with a complete, valid set of measures whenever one changes. */
  redraft(measures: M, custom: boolean): void;
  /** The tailor switched the display unit; the world readouts should follow. */
  unitChanged(unit: Unit): void;
}

export interface DraftPanel<M> {
  readonly element: HTMLElement;
  /** Push values in, e.g. after a redraft normalised them. */
  update(measures: M, problems: readonly string[]): void;
  /**
   * Switch to another draft: its fields, its own example measures, its native
   * unit, whether chart suggestions apply (the corpulent draft refuses them —
   * see its module header), and any custom measures remembered for it.
   */
  setDraft(
    fields: readonly DraftField<M>[],
    given: M,
    unit: Unit,
    offersSuggestions: boolean,
    rememberedCustom?: M,
  ): void;
  /** Show these measures as Custom and redraft at them: an opened measure sheet. */
  setCustom(measures: M): void;
}

export function createDraftPanel<M extends Record<string, number>>(
  fields: readonly DraftField<M>[],
  initial: M,
  handlers: DraftPanelHandlers<M>,
  initialUnit: Unit = 'in',
): DraftPanel<M> {
  const element = document.createElement('aside');
  element.className = 've-measures';

  let defs: readonly DraftField<M>[] = fields;
  let given: M = { ...initial };
  let custom: M = { ...initial };
  let current: M = { ...initial };
  let mode: 'given' | 'custom' = 'given';
  let native: Unit = initialUnit;
  let display: Unit = initialUnit;
  let offersSuggestions = true;
  let chart: SizeChart | null = null;
  /** The field suggestions are read at, in the native unit. Chest counts. */
  let anchor: { field: string; value: number } | null = null;

  const toDisplay = (v: number): number =>
    native === display ? v : native === 'in' ? v * CM_PER_IN : v / CM_PER_IN;
  const fromDisplay = (v: number): number =>
    native === display ? v : native === 'in' ? v / CM_PER_IN : v * CM_PER_IN;

  /** The field text for a value: `32 1/2` or `26.5`, unit suffix stripped either way. */
  const show = (value: number): string => strip(formatLength(toDisplay(value), display));

  // -- mode ------------------------------------------------------------------

  const modeGroup = document.createElement('div');
  modeGroup.className = 've-measures__mode';
  const modeInputs: HTMLInputElement[] = [];
  for (const [value, label, hint] of [
    ['given', 'Book', "The draft's own worked example, untouched"],
    ['custom', 'Custom', 'Your own measures, with suggestions from the size charts'],
  ] as const) {
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 've-measures-mode';
    radio.value = value;
    radio.checked = value === mode;
    radio.addEventListener('change', () => setMode(value));
    modeInputs.push(radio);
    const wrap = document.createElement('label');
    wrap.className = 've-check';
    wrap.title = hint;
    const span = document.createElement('span');
    span.textContent = label;
    wrap.append(radio, span);
    modeGroup.append(wrap);
  }

  function setMode(next: 'given' | 'custom'): void {
    if (next === mode) return;
    if (mode === 'custom') custom = { ...current };
    mode = next;
    current = next === 'given' ? { ...given } : { ...custom };
    syncMode();
    handlers.redraft(current, next === 'custom');
  }

  /** Everything that follows from the mode: the rows themselves, extras, chips. */
  function syncMode(): void {
    for (const input of modeInputs) input.checked = input.value === mode;
    extras.hidden = mode === 'given';
    buildFields();
    recomputeSuggestions();
  }

  // -- the measure rows ------------------------------------------------------

  /** The rows live in their own host so a mode or draft switch can replace them. */
  const fieldHost = document.createElement('div');
  fieldHost.className = 've-measures__fields';

  /** In Book mode a row's control is a plain span; in Custom, an input. */
  const controls = new Map<keyof M & string, HTMLElement>();
  const chips = new Map<keyof M & string, HTMLButtonElement>();

  function buildFields(): void {
    fieldHost.replaceChildren();
    controls.clear();
    chips.clear();
    for (const field of defs) {
      const row = document.createElement('div');
      row.className = 've-measures__field';

      if (mode === 'given') {
        const value = document.createElement('span');
        value.className = 've-measure-value';
        value.id = `ve-m-${field.key}`;
        value.textContent = show(current[field.key]!);
        value.title = field.hint;
        controls.set(field.key, value);
        row.append(labelled(field.label, value));
        fieldHost.append(row);
        continue;
      }

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 've-measure';
      input.id = `ve-m-${field.key}`;
      input.value = show(current[field.key]!);
      input.title = field.hint;
      input.size = 7;
      input.inputMode = 'text';

      const commitField = (): void => {
        const parsed = parseLength(input.value, display);
        const ok = parsed !== null && (field.signed === true || parsed > 0);
        input.classList.toggle('is-invalid', !ok);
        if (!ok) return;
        const value = fromDisplay(parsed);
        current = { ...current, [field.key]: value };
        input.value = show(value);
        anchor = { field: field.key, value };
        recomputeSuggestions();
        handlers.redraft(current, mode === 'custom');
      };

      input.addEventListener('change', commitField);
      input.addEventListener('blur', commitField);
      // Enter should apply without waiting for focus to move.
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') commitField();
      });

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 've-suggest';
      chip.hidden = true;
      chip.addEventListener('click', () => {
        const suggested = suggestions?.values[field.key];
        if (suggested === undefined) return;
        current = { ...current, [field.key]: suggested };
        input.value = show(suggested);
        input.classList.remove('is-invalid');
        handlers.redraft(current, mode === 'custom');
      });

      controls.set(field.key, input);
      chips.set(field.key, chip);
      row.append(labelled(field.label, input), chip);
      fieldHost.append(row);
    }
  }

  /** Values back into the rows, skipping the input being typed in. */
  function refreshValues(): void {
    for (const [key, control] of controls) {
      const shown = show(current[key]!);
      if (control instanceof HTMLInputElement) {
        if (document.activeElement !== control && control.value !== shown) control.value = shown;
      } else if (control.textContent !== shown) {
        control.textContent = shown;
      }
    }
  }

  // -- the custom-mode extras: unit switch, chart, chest anchor --------------

  const unitSelect = document.createElement('select');
  unitSelect.className = 've-measure';
  unitSelect.id = 've-m-unit';
  unitSelect.title = 'Show and take measures in this unit; the draft keeps its own';
  for (const u of ['in', 'cm'] as const) {
    const opt = document.createElement('option');
    opt.value = u;
    opt.textContent = u;
    unitSelect.append(opt);
  }
  unitSelect.addEventListener('change', () => {
    display = unitSelect.value as Unit;
    refreshValues();
    recomputeSuggestions();
    handlers.unitChanged(display);
  });

  const chartSelect = document.createElement('select');
  chartSelect.className = 've-measure';
  chartSelect.id = 've-m-chart';
  chartSelect.title =
    'Suggest the other measures from a size chart, anchored on the last field edited. Suggestions apply only when clicked.';
  {
    const none = document.createElement('option');
    none.value = '';
    none.textContent = 'No chart';
    chartSelect.append(none);
    for (const c of SIZE_CHARTS) {
      const opt = document.createElement('option');
      opt.value = c.key;
      opt.textContent = c.label;
      chartSelect.append(opt);
    }
  }
  chartSelect.addEventListener('change', () => {
    chart = SIZE_CHARTS.find((c) => c.key === chartSelect.value) ?? null;
    if (anchor === null) defaultAnchor();
    recomputeSuggestions();
  });

  /**
   * A chest input as an extra anchor: the two English tables are tabulated by
   * chest, which no trouser takes as a measure. Shown only when the chart can
   * use it and the draft has no chest field of its own.
   */
  const chestInput = document.createElement('input');
  chestInput.type = 'text';
  chestInput.className = 've-measure';
  chestInput.id = 've-m-chest-anchor';
  chestInput.size = 5;
  chestInput.title = 'Chest, as an anchor into the chart — not a measure of this draft';
  const chestCommit = (): void => {
    const parsed = parseLength(chestInput.value, display);
    const ok = parsed !== null && parsed > 0;
    chestInput.classList.toggle('is-invalid', !ok);
    if (!ok) return;
    anchor = { field: 'chest', value: fromDisplay(parsed) };
    recomputeSuggestions();
  };
  chestInput.addEventListener('change', chestCommit);
  chestInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') chestCommit();
  });
  const chestGroup = labelled('Chest', chestInput);
  chestGroup.classList.add('ve-measures__field');

  const applyAll = document.createElement('button');
  applyAll.type = 'button';
  applyAll.className = 've-btn';
  applyAll.textContent = 'Apply all';
  applyAll.title = 'Take every suggested value at once';
  applyAll.addEventListener('click', () => {
    if (suggestions === null) return;
    current = { ...current, ...(suggestions.values as Partial<M>) };
    refreshValues();
    handlers.redraft(current, mode === 'custom');
  });

  const unitRow = labelled('Unit', unitSelect);
  unitRow.classList.add('ve-measures__field');
  const chartRow = labelled('Suggest', chartSelect);
  chartRow.classList.add('ve-measures__field');

  const extras = document.createElement('div');
  extras.className = 've-measures__extras';
  extras.append(unitRow, chartRow, chestGroup, applyAll);
  extras.hidden = true;

  // -- suggestions -----------------------------------------------------------

  let suggestions: ChartSuggestions | null = null;

  /** With nothing edited yet, anchor on the first field the chart can read. */
  function defaultAnchor(): void {
    if (chart === null) return;
    for (const field of defs) {
      const value = current[field.key]!;
      if (suggestFromChart(chart, field.key, value, native, [field.key]) !== null) {
        anchor = { field: field.key, value };
        return;
      }
    }
  }

  function recomputeSuggestions(): void {
    suggestions =
      mode === 'custom' && offersSuggestions && chart !== null && anchor !== null
        ? suggestFromChart(
            chart,
            anchor.field,
            anchor.value,
            native,
            defs.map((f) => f.key),
          )
        : null;
    for (const [key, chip] of chips) {
      const value = suggestions?.values[key];
      if (value === undefined || key === anchor?.field) {
        chip.hidden = true;
        continue;
      }
      const guessed = suggestions!.guessed.includes(key);
      chip.hidden = false;
      chip.textContent = `≈ ${show(value)}`;
      chip.title = `${chart!.label}${guessed ? ' — a ratio guess, no table row for a garment width' : ''} — click to take`;
      chip.classList.toggle('is-guess', guessed);
    }
    const chestAnchorUseful =
      chart !== null && !defs.some((f) => f.key === 'chest') && chart.key !== 'muller';
    chestGroup.hidden = !chestAnchorUseful;
    applyAll.hidden = suggestions === null;
  }

  // -- assembly --------------------------------------------------------------

  const problemCell = document.createElement('div');
  problemCell.className = 've-draftbar__problem';

  element.append(modeGroup, fieldHost, extras, problemCell);
  syncMode();

  return {
    element,
    setCustom(measures) {
      custom = { ...measures };
      current = { ...measures };
      mode = 'custom';
      syncMode();
      handlers.redraft(current, true);
    },
    setDraft(defList, givenMeasures, unit, offers, rememberedCustom) {
      defs = defList;
      given = { ...givenMeasures };
      custom = { ...(rememberedCustom ?? givenMeasures) };
      current = { ...given };
      mode = 'given';
      native = unit;
      display = unit;
      offersSuggestions = offers;
      chart = null;
      anchor = null;
      unitSelect.value = unit;
      chartSelect.value = '';
      chartRow.hidden = !offers;
      syncMode();
      problemCell.textContent = '';
      problemCell.classList.add('is-empty');
      handlers.unitChanged(unit);
    },
    update(measures, problems) {
      current = { ...measures };
      refreshValues();
      for (const [, control] of controls) control.classList.remove('is-invalid');
      problemCell.textContent = problems[0] ?? '';
      problemCell.classList.toggle('is-empty', problems.length === 0);
    },
  };
}

/** `32 1/2"` -> `32 1/2`, `26.5 cm` -> `26.5`: the unit mark is noise inside a labelled field. */
function strip(s: string): string {
  return s.replace(/(?:"|\s*cm)$/, '');
}

function labelled(text: string, control: HTMLElement): HTMLElement {
  const wrap = document.createElement('label');
  wrap.className = 've-measure-label';
  wrap.htmlFor = control.id;
  const span = document.createElement('span');
  span.textContent = text;
  wrap.append(span, control);
  return wrap;
}
