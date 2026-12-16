/**
 * The Inspect panel: what the book says about the point you just clicked.
 *
 * ---------------------------------------------------------------------------
 * WHY `book:` AND `reading:` ARE TREATED DIFFERENTLY
 * ---------------------------------------------------------------------------
 * This is the whole design of the panel, so it goes first.
 *
 * **`book:` is rendered verbatim and unformatted.** CLAUDE.md's first non-negotiable is
 * that every point carries the instruction *"exactly as printed (never edited)"*. Putting
 * it through a formatter is a way of editing it on screen — quietly, and in the one place
 * a reader is trusting it most. It gets a quoted block and a different face, and nothing
 * else happens to it.
 *
 * **`reading:` has its emphasis rendered.** The readings lean on it hard — 63 `**…**`
 * runs in the waistcoat table alone — and it is semantic rather than decorative:
 * *"¾in **up** from 10"*, *"the **waist line**"*, *"**Working** scale, not chest scale"*.
 * The emphasis marks the direction or the landmark the whole reading turns on, which is
 * exactly what a tailor checking a reading is scanning for. Stripping the asterisks would
 * delete the signal; leaving them raw would make it noise.
 *
 * The asymmetry between the two is not an inconsistency. It is the point: one is the
 * source, the other is this repo's commentary on it, and they should not look alike.
 *
 * ---------------------------------------------------------------------------
 * NO `innerHTML`
 * ---------------------------------------------------------------------------
 * `toolbar.ts` uses it and documents why that is safe there — *"only ever fed the literal
 * strings above, never user or scene data"*. Neither field here is a literal: both are
 * file data that grows with every draft, and a stray `<` in a book instruction should
 * appear as a `<`. Everything below is built from `document.createTextNode` and elements.
 */

import { formatWorldLength } from '../units';
import type { DraftedPoint } from '../draft/registry';

export interface InspectorHandlers {
  /** The user chose a point from the list rather than from the canvas. */
  select(index: number): void;
}

export interface InspectorPanel {
  readonly element: HTMLElement;
  /** Switch to another draft: its name, where it is in its book, and its points. */
  setDraft(name: string, sourceAt: string, points: readonly DraftedPoint[]): void;
  /** Show one point, by index into the array last given to `setDraft`, or nothing. */
  show(index: number | null): void;
}

export function createInspectorPanel(handlers: InspectorHandlers): InspectorPanel {
  const element = document.createElement('aside');
  element.className = 've-inspector';

  const draftName = el('div', 've-inspector__draft');
  const heading = el('div', 've-inspector__heading');
  const idCell = el('span', 've-inspector__id');
  const partCell = el('span', 've-inspector__part');
  const atCell = el('span', 've-inspector__at');
  heading.append(idCell, partCell, atCell);

  const bookLabel = el('div', 've-inspector__label');
  bookLabel.textContent = 'the book says';
  const bookCell = el('blockquote', 've-inspector__book');

  const readingLabel = el('div', 've-inspector__label');
  readingLabel.textContent = 'read here as';
  const readingCell = el('div', 've-inspector__reading');

  const empty = el('p', 've-inspector__empty');
  empty.textContent = 'Click a drafted point to read the instruction that placed it.';

  const detail = el('div', 've-inspector__detail');
  detail.append(heading, bookLabel, bookCell, readingLabel, readingCell);

  /**
   * The list of every point in book order.
   *
   * Its own `tabindex` and its own keydown handler, rather than a case in `app.ts`'s
   * global key switch: stepping the list is only meaningful while the list has focus,
   * and arrow keys belong to whatever is focused. Nothing in `app.ts` has to learn
   * about it.
   */
  const list = el('ol', 've-inspector__list');
  list.tabIndex = 0;

  let points: readonly DraftedPoint[] = [];
  let current: number | null = null;
  const rows: HTMLElement[] = [];

  list.addEventListener('keydown', (ev) => {
    const step = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
    if (step === 0 || points.length === 0) return;
    ev.preventDefault();
    const next = current === null ? (step > 0 ? 0 : points.length - 1) : clamp(current + step, points.length);
    handlers.select(next);
  });

  element.append(draftName, empty, detail, list);

  return {
    element,

    setDraft(name, sourceAt, next) {
      points = next;
      current = null;
      draftName.replaceChildren(text(name), el('span', 've-inspector__source', sourceAt));

      rows.length = 0;
      list.replaceChildren();
      next.forEach((p, i) => {
        const row = el('li', 've-inspector__row');
        row.append(el('span', 've-inspector__rowid', p.id), text(firstSentence(p.reading)));
        row.addEventListener('click', () => handlers.select(i));
        rows.push(row);
        list.append(row);
      });

      this.show(null);
    },

    show(index) {
      current = index;
      const p = index === null ? undefined : points[index];

      empty.hidden = p !== undefined;
      detail.hidden = p === undefined;
      // The list stays up with nothing selected: it is how you find a point you cannot
      // see, which is half of what the mode is for on a crowded draft.
      list.hidden = points.length === 0;

      rows.forEach((row, i) => row.classList.toggle('is-current', i === index));
      if (p === undefined) return;

      idCell.textContent = p.id;
      partCell.textContent = p.part;
      atCell.textContent = `(${formatWorldLength(p.at.x)}, ${formatWorldLength(p.at.y)})`;
      // Verbatim. See the header.
      bookCell.textContent = p.book;
      readingCell.replaceChildren(...emphasised(p.reading));

      rows[index ?? -1]?.scrollIntoView({ block: 'nearest' });
    },
  };
}

/**
 * `**bold**` and `*italic*` as DOM nodes.
 *
 * Fifteen lines rather than a markdown dependency, because two constructs is all the
 * readings use. The alternation tries `**` **first** — reversed, `*` would match the
 * opening pair of a `**bold**` run and leave the rest as debris.
 *
 * An unmatched asterisk falls through as text, which is the right way to degrade: a
 * reading with a typo in its emphasis should read slightly oddly, not disappear.
 */
function emphasised(source: string): Node[] {
  return source.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).flatMap<Node>((part) => {
    if (part === '') return [];
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return [el('strong', '', part.slice(2, -2))];
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return [el('em', '', part.slice(1, -1))];
    }
    return [text(part)];
  });
}

/** Enough of a reading to tell one row from another, with the emphasis markers dropped. */
function firstSentence(reading: string): string {
  const flat = reading.replace(/\*+/g, '');
  const stop = flat.search(/\.\s/);
  const head = stop === -1 ? flat : flat.slice(0, stop + 1);
  return head.length > 90 ? `${head.slice(0, 88)}…` : head;
}

function clamp(i: number, length: number): number {
  return Math.max(0, Math.min(length - 1, i));
}

function el(tag: string, className: string, content?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className !== '') node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function text(s: string): Text {
  return document.createTextNode(s);
}
