/**
 * What this draft DECIDED — the gate, in the sidebar under the measures.
 *
 * Three things a drafted point cannot show, and the reason they are in the viewer rather
 * than in a script's output:
 *
 *   **the sliders**   one per declared `SeamFigure` (`src/draft/figures.ts`) — the shape
 *                     figures the book does not print. Moving one redrafts, so a bow or a
 *                     bearing is judged by looking at the seam with the plate underneath
 *                     it, which is the only way it can honestly be judged.
 *   **the spans**     what the plate draws against what the draft resolves, live, so a
 *                     figure moved to fix a shape cannot quietly break a distance.
 *   **what is open**  the draft's own list of what is still a guess, in words.
 *
 * `docs/mistakes.md` §24 is why: four shape faults the tailor caught in a single message,
 * and not one of them could have been caught by checking a drafted point. Before this
 * panel the only way to settle such a figure was to edit the constant, re-render, and look
 * — a loop that measurably consumed most of the first coat draft, run by whoever was
 * drafting rather than by whoever can actually judge the answer.
 *
 * A draft that declares nothing shows nothing here. That is a real state — its shape is
 * entirely its point table's — and not a draft that has yet to be got round to.
 */

import type { SeamFigure, SeamTuning } from '../draft/figures';
import { spanPlate, type DrawnSpan } from '../draft/registry';
import { formatLength, type Unit } from '../units';

export interface FiguresPanelHandlers {
  /** A figure moved. The draft is rebuilt with these overrides. */
  tuningChanged(tuning: SeamTuning): void;
}

export interface FiguresPanel {
  readonly element: HTMLElement;
  /** Switch to another draft. Passing no figures hides the panel. */
  setDraft(spec: {
    figures?: readonly SeamFigure[];
    drawn?: readonly DrawnSpan<Record<string, number>>[];
    open?: readonly string[];
    units: Unit;
  }): void;
  /** Redraw the live spans against the measures now in force. */
  update(measures: Record<string, number>): void;
  /** The overrides in force, or an empty object at the committed values. */
  tuning(): SeamTuning;
  /** Put these overrides on the sliders, without redrafting: an opened measure sheet. */
  setTuning(tuning: SeamTuning): void;
}

export function createFiguresPanel(handlers: FiguresPanelHandlers): FiguresPanel {
  const element = document.createElement('section');
  element.className = 've-figures';
  element.hidden = true;

  const heading = document.createElement('h3');
  heading.className = 've-figures__heading';
  heading.textContent = 'What this draft decided';

  const sliders = document.createElement('div');
  const spans = document.createElement('div');
  spans.className = 've-figures__spans';
  // A box rather than a bare list, so switching drafts replaces the heading with it —
  // inserting the heading beside the list would stack one heading per draft looked at.
  const openBox = document.createElement('div');
  openBox.className = 've-figures__open';

  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 've-figures__reset';
  reset.textContent = 'back to the committed figures';
  reset.hidden = true;

  element.append(heading, sliders, spans, openBox, reset);

  let figures: readonly SeamFigure[] = [];
  let drawn: readonly DrawnSpan<Record<string, number>>[] = [];
  let units: Unit = 'in';
  let overrides: Record<string, number> = {};
  let measures: Record<string, number> = {};

  function moved(): boolean {
    return figures.some((f) => overrides[f.key] !== undefined && overrides[f.key] !== f.value);
  }

  /**
   * A figure's number as the panel prints it.
   *
   * Decimals for a length, not the repo's usual eighths and sixteenths: these figures
   * step by hundredths, and a hollow of 0.10in printed as ⅛″ is the readout rounding away
   * the very difference the slider exists to explore.
   */
  function show(f: SeamFigure, v: number): string {
    if (f.unit === 'deg') return `${v}°`;
    if (f.unit === 'x') return `${v}×`;
    return `${v.toFixed(2)}${f.unit === 'cm' ? ' cm' : '″'}`;
  }

  function buildSliders(): void {
    sliders.replaceChildren();
    for (const f of figures) {
      const row = document.createElement('div');
      row.className = 've-figures__row';

      const label = document.createElement('label');
      label.className = 've-figures__label';
      label.textContent = f.label;

      // The basis is on the face of the control, not in a tooltip. A slider on a `read`
      // figure is an argument with the drawing and should look like one.
      const basis = document.createElement('span');
      basis.className = `ve-figures__basis ve-figures__basis--${f.basis}`;
      basis.textContent = f.basis;

      const value = document.createElement('span');
      value.className = 've-figures__value';

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(f.min);
      slider.max = String(f.max);
      slider.step = String(f.step);
      slider.value = String(overrides[f.key] ?? f.value);
      slider.title = f.why;

      const why = document.createElement('p');
      why.className = 've-figures__why';
      why.textContent = f.why;

      const paint = (): void => {
        const v = overrides[f.key] ?? f.value;
        value.textContent = show(f, v);
        value.classList.toggle('is-moved', v !== f.value);
      };
      slider.addEventListener('input', () => {
        overrides = { ...overrides, [f.key]: Number(slider.value) };
        paint();
        reset.hidden = !moved();
        handlers.tuningChanged(overrides);
      });
      paint();

      label.append(basis);
      row.append(label, slider, value, why);
      sliders.append(row);
    }
  }

  function paintSpans(): void {
    spans.replaceChildren();
    if (drawn.length === 0) return;
    const title = document.createElement('h4');
    title.className = 've-figures__subheading';
    title.textContent = 'Against the engraving';
    spans.append(title);
    for (const s of drawn) {
      let got: number;
      try {
        got = s.drafted(measures);
      } catch {
        // A span that cannot be computed for these measures is not a failure of the
        // draft; it is a measure set the point it names does not exist under.
        continue;
      }
      const row = document.createElement('div');
      row.className = 've-figures__span';
      const plate = spanPlate(s);
      const delta = got - plate;
      row.textContent =
        `${s.label}: ${formatLength(got, units)} drafted, ${formatLength(plate, units)} drawn ` +
        `(${delta >= 0 ? '+' : ''}${delta.toFixed(2)})`;
      // A fifth of an inch is about where a disagreement stops being the engraver's.
      row.classList.toggle('is-off', Math.abs(delta) > 0.2);
      spans.append(row);
    }
  }

  reset.addEventListener('click', () => {
    overrides = {};
    buildSliders();
    reset.hidden = true;
    handlers.tuningChanged(overrides);
  });

  return {
    element,
    setDraft(spec) {
      figures = spec.figures ?? [];
      drawn = spec.drawn ?? [];
      units = spec.units;
      overrides = {};
      element.hidden = figures.length === 0 && drawn.length === 0 && (spec.open ?? []).length === 0;
      reset.hidden = true;
      buildSliders();
      openBox.replaceChildren();
      if ((spec.open ?? []).length > 0) {
        const title = document.createElement('h4');
        title.className = 've-figures__subheading';
        title.textContent = 'Open for the tailor';
        const list = document.createElement('ol');
        for (const line of spec.open ?? []) {
          const li = document.createElement('li');
          li.textContent = line;
          list.append(li);
        }
        openBox.append(title, list);
      }
      paintSpans();
    },
    update(next) {
      measures = next;
      paintSpans();
    },
    tuning: () => overrides,
    setTuning(tuning) {
      overrides = { ...tuning };
      buildSliders();
      reset.hidden = !moved();
    },
  };
}
