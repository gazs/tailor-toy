/**
 * Toolbar and status bar: DOM construction plus a single `update` that
 * reconciles button state against a plain snapshot.
 *
 * This module owns no application state. It is handed callbacks at
 * construction and a `ToolbarState` on every frame, which keeps the "what is
 * on right now" logic in `app.ts` where the scene lives, and leaves this
 * file with nothing but element wiring.
 *
 * Colours come from `PALETTE` in `view/render.ts` rather than being retyped
 * here, so the chrome and the canvas cannot drift apart.
 */

import { enablePatternSearch } from './patternSearch';
import type { ToolName } from '../tools/types';
import type { JoinName } from '../draft/joins';
import { formatWorldLength } from '../units';
import { pageNav } from '../pages';
import type { Paper } from '../view/printSheets';

/**
 * One join checkbox the current draft has earned. Built by `app.ts` from the
 * draft's own `Joins`, so the toolbar never lists a seam the garment on screen
 * does not have.
 */
export interface JoinOption {
  readonly name: JoinName;
  readonly label: string;
  readonly hint: string;
}

export interface ToolbarState {
  readonly activeTool: ToolName;
  readonly sampleKey: string;
  /** The joins the current draft offers, in the draft's own order — empty for a plain shape. */
  readonly joins: readonly JoinOption[];
  /** Which of those the user has turned the flattened view on for. */
  readonly activeJoins: ReadonlySet<JoinName>;
}

export interface ToolbarHandlers {
  setTool(name: ToolName): void;
  fit(): void;
  loadSample(key: string): void;
  setShowConstruction(show: boolean): void;
  setShowComb(show: boolean): void;
  setShowSewingLines(show: boolean): void;
  setSpread(on: boolean): void;
  setGrain(on: boolean): void;
  setShowPlate(show: boolean): void;
  turnView(delta: number): void;
  toggleJoin(name: JoinName): void;
  print(paper: Paper): void;
}

export interface SampleOption {
  readonly key: string;
  readonly name: string;
  readonly note: string;
  /** Which book it came from — the picker groups by it. */
  readonly group: string;
}

export interface Toolbar {
  readonly element: HTMLElement;
  update(state: ToolbarState): void;
}

export interface StatusBar {
  readonly element: HTMLElement;
  update(view: StatusView): void;
}

export interface StatusView {
  readonly toolName: ToolName;
  /** Cursor position in world inches, or null when the pointer is off the canvas. */
  readonly cursor: { x: number; y: number } | null;
  /** The transient tool message. Already formatted by whoever produced it. */
  readonly message: string | null;
}

const TOOL_BUTTONS: { name: ToolName; label: string; key: string; hint: string }[] = [
  { name: 'measure', label: 'Measure', key: 'M', hint: 'Drag to measure a distance; nothing is changed' },
  {
    name: 'inspect',
    label: 'Inspect',
    key: 'I',
    hint: "Click a drafted point to read the book's own instruction for it; nothing is changed",
  },
];

/**
 * The view checkboxes' starting values. These are push-only controls — nothing
 * reconciles them after construction — so whoever restores remembered view
 * state hands the values in here; the fallback defaults live with the rest of
 * the remembered-state handling in `app.ts`.
 */
export interface ToolbarInitial {
  readonly construction: boolean;
  readonly comb: boolean;
  readonly sewing: boolean;
  readonly spread: boolean;
  readonly grain: boolean;
  readonly plate: boolean;
}

export function createToolbar(
  samples: readonly SampleOption[],
  handlers: ToolbarHandlers,
  initial: ToolbarInitial,
): Toolbar {
  const element = div('ve-toolbar');

  const toolGroup = div('ve-group ve-group--radio');
  const toolButtons = new Map<ToolName, HTMLButtonElement>();
  for (const spec of TOOL_BUTTONS) {
    const b = button(`${spec.label} <kbd>${spec.key}</kbd>`, `${spec.hint} (${spec.key})`);
    b.addEventListener('click', () => handlers.setTool(spec.name));
    toolButtons.set(spec.name, b);
    toolGroup.append(b);
  }

  const viewGroup = div('ve-group');
  const fitBtn = button('Fit', 'Zoom to fit every piece');
  fitBtn.addEventListener('click', () => handlers.fit());

  // Turning the paper on the table. A quarter turn puts a trouser draft on its
  // side with the waist to the left and the hem to the right, which is how you
  // want it when you are looking along a leg. Shift-click turns back.
  const turnBtn = button('Turn', 'Turn the view a quarter turn (R). Shift for the other way');
  turnBtn.addEventListener('click', (ev) => handlers.turnView(ev.shiftKey ? -1 : 1));

  // A checkbox rather than a button: construction lines are a mode you leave
  // on while drafting, not an action you invoke.
  const constructionLabel = checkboxControl(
    've-show-construction',
    'Construction',
    initial.construction,
    'Show the draft construction lines and numbered points',
    (checked) => handlers.setShowConstruction(checked),
  );

  // Off by default: the comb is an instrument you reach for while shaping a
  // seam, not something to draft underneath.
  const combLabel = checkboxControl(
    've-show-comb',
    'Comb',
    initial.comb,
    'Draw a curvature comb along every curved seam. Read the spine through the quill tips: ' +
      'a step in it is a curvature jump, a crossing is an inflection, a spike is a near-cusp',
    (checked) => handlers.setShowComb(checked),
  );

  // On by default: a pattern piece has two lines on it and the one you sew on
  // is not the one you cut on, so hiding it by default would be showing half the
  // pattern. Off is for looking at the outline alone.
  const sewingLabel = checkboxControl(
    've-show-sewing',
    'Seam allowance',
    initial.sewing,
    'Show the line each piece is sewn on, a seam allowance inside the line it is cut on. ' +
      'The gap between the two is the allowance; where an edge is cut net the two coincide',
    (checked) => handlers.setShowSewingLines(checked),
  );

  // Off by default: the drafted overlay is the book's own layout. On lays the
  // pieces side by side, for reading each outline whole and clear of the
  // construction lines, which stay where they were drafted.
  const spreadLabel = checkboxControl(
    've-spread',
    'Spread',
    initial.spread,
    'Lay the pieces side by side instead of drafted over one another',
    (checked) => handlers.setSpread(checked),
  );

  // Off by default, and only the drafts whose book marks a grain move at all:
  // this is the cloth's layout rather than the book's, so it is somewhere to go
  // and look, not the view to draft in.
  const grainLabel = checkboxControl(
    've-grain',
    'Grain',
    initial.grain,
    'Lay the pieces out on the grain: each turned about its own grainline until that line runs plumb, ' +
      'then side by side. Only the marked grainlines are drawn — a piece’s other marks stay where they were drafted',
    (checked) => handlers.setGrain(checked),
  );

  // Off by default: the plate is the book lying open beside the bench — a
  // reference to glance at, not something to draft under.
  const plateLabel = checkboxControl(
    've-show-plate',
    'Plate',
    initial.plate,
    "Show the book's own plate for this draft in a side panel. Pinch zooms, two fingers pan, double-click resets",
    (checked) => handlers.setShowPlate(checked),
  );

  // A select rather than a button per paper: picking a paper is the click that prints.
  const printSelect = document.createElement('select');
  printSelect.className = 've-print';
  printSelect.title =
    'Download this draft full size as a PDF, at the measures and figures on screen: tiled with a test square and a map, or one sheet for a copyshop or plotter';
  for (const [value, label] of [
    ['', 'Print…'],
    ['a4', 'A4 tiles'],
    ['letter', 'Letter tiles'],
    ['a0', 'A0 tiles'],
    ['sheet', 'One sheet'],
  ] as const) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    printSelect.append(o);
  }
  printSelect.addEventListener('change', () => {
    const paper = printSelect.value as Paper | '';
    printSelect.value = '';
    if (paper !== '') handlers.print(paper);
  });

  viewGroup.append(fitBtn, turnBtn, constructionLabel, combLabel, sewingLabel, spreadLabel, grainLabel, plateLabel);

  // Filled by `update` from whatever joins the current draft offers, and
  // rebuilt whenever that set changes — a plain shape gets no checkboxes at
  // all, a trouser its four, a waistcoat its three.
  const joinGroup = div('ve-group');
  const joinChecks = new Map<JoinName, HTMLInputElement>();
  let lastJoins: readonly JoinOption[] | null = null;
  function rebuildJoins(joins: readonly JoinOption[]): void {
    joinGroup.replaceChildren();
    joinChecks.clear();
    for (const spec of joins) {
      const l = checkboxControl(`ve-join-${spec.name}`, spec.label, false, spec.hint, () =>
        handlers.toggleJoin(spec.name),
      );
      joinChecks.set(spec.name, l.querySelector('input')!);
      joinGroup.append(l);
    }
  }

  const spacer = div('ve-spacer');

  const sampleGroup = div('ve-group');
  const picker = document.createElement('select');
  enablePatternSearch(picker);
  picker.className = 've-select';
  picker.title = 'Show another draft';
  // Grouped by book, because two books can name a draft the same thing and the
  // picker is what the drafts are verified through.
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const f of samples) {
    const option = document.createElement('option');
    option.value = f.key;
    option.textContent = f.name;
    option.title = f.note;
    let group = groups.get(f.group);
    if (group === undefined) {
      group = document.createElement('optgroup');
      group.label = f.group;
      groups.set(f.group, group);
      picker.append(group);
    }
    group.append(option);
  }
  picker.addEventListener('change', () => handlers.loadSample(picker.value));
  // After the picker: it prints the draft picked there, and the picker stays the page's first select.
  sampleGroup.append(label('Sample', picker), picker, printSelect);

  element.append(toolGroup, sep(), viewGroup, sep(), joinGroup, spacer, sampleGroup, sep(), pageNav('/index.html'));

  return {
    element,
    update(state) {
      for (const [name, b] of toolButtons) {
        const active = name === state.activeTool;
        b.classList.toggle('is-active', active);
        // `aria-pressed` is what makes a group of buttons read as radio-style
        // to a screen reader; the class only makes it *look* that way.
        b.setAttribute('aria-pressed', String(active));
      }

      if (picker.value !== state.sampleKey) picker.value = state.sampleKey;

      // Rebuilt only when the option list itself changes — app.ts memoises it
      // per draft, so reference identity is the change signal.
      if (state.joins !== lastJoins) {
        lastJoins = state.joins;
        rebuildJoins(state.joins);
      }
      for (const [name, box] of joinChecks) box.checked = state.activeJoins.has(name);
    },
  };
}

export function createStatusBar(): StatusBar {
  const element = div('ve-status');
  const toolCell = span('ve-status__tool');
  const messageCell = span('ve-status__message');
  // Click copies the message — a hand-laid plate placement is feedback the
  // tailor pastes back, and hand-transcribing "1/2\", 5/16\"" invites typos.
  messageCell.title = 'Click to copy';
  messageCell.addEventListener('click', () => {
    const text = messageCell.textContent ?? '';
    if (text === '') return;
    void navigator.clipboard.writeText(text).then(() => {
      messageCell.classList.add('is-copied');
      setTimeout(() => messageCell.classList.remove('is-copied'), 700);
    });
  });
  const cursorCell = span('ve-status__cursor');
  element.append(toolCell, messageCell, span('ve-spacer'), cursorCell);

  return {
    element,
    update(view) {
      toolCell.textContent = TOOL_BUTTONS.find((t) => t.name === view.toolName)!.label;
      // `setStatus(null)` renders as empty, per the M4 wiring contract — no
      // placeholder text, so the bar does not flicker between two strings.
      messageCell.textContent = view.message ?? '';
      messageCell.classList.toggle('is-empty', view.message === null);
      cursorCell.textContent =
        view.cursor === null
          ? ''
          : `${formatWorldLength(view.cursor.x)}, ${formatWorldLength(view.cursor.y)}`;
    },
  };
}

function div(className: string): HTMLDivElement {
  const d = document.createElement('div');
  d.className = className;
  return d;
}

function span(className: string): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = className;
  return s;
}

function sep(): HTMLSpanElement {
  return span('ve-sep');
}

function button(html: string, title: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 've-btn';
  // Only ever fed the literal strings above, never user or scene data.
  b.innerHTML = html;
  b.title = title;
  return b;
}

/** A labelled checkbox for a mode that stays on rather than an action you invoke. */
function checkboxControl(
  id: string,
  text: string,
  checked: boolean,
  title: string,
  onChange: (checked: boolean) => void,
): HTMLLabelElement {
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.id = id;
  box.checked = checked;
  box.addEventListener('change', () => onChange(box.checked));
  const l = document.createElement('label');
  l.className = 've-check';
  l.htmlFor = id;
  l.title = title;
  l.append(box, document.createTextNode(text));
  return l;
}

function label(text: string, control: HTMLElement): HTMLLabelElement {
  const l = document.createElement('label');
  l.className = 've-label';
  l.textContent = text;
  const id = `ve-${text.toLowerCase()}`;
  control.id = id;
  l.htmlFor = id;
  return l;
}
