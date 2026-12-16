/**
 * Hold a pattern, change the measures, read what to move: the cutter's way of taking a
 * paper pattern already in hand (a stock block, last season's pattern, the one a fitting
 * marked up) to new measures, instead of drafting afresh.
 *
 * **Hold** keeps the pattern on screen. After that every redraft is laid over it, the held
 * outline dashed underneath, and this panel lists each drafted point that moved and by
 * how much, as it would be marked on the paper (`draft/alteration.ts`). Clicking a row
 * rings the point on the canvas. **Let go** drops it; so does loading another draft.
 *
 * Built from text nodes, as `inspectorPanel.ts` says why.
 */

export interface HeldRow {
  readonly id: string;
  readonly part: string;
  readonly words: string;
}

export interface HeldView {
  /** What changed since the pattern was held, in words: "chest 36" → 38"". */
  readonly changed: readonly string[];
  readonly rows: readonly HeldRow[];
  readonly still: number;
  readonly added: readonly string[];
  readonly gone: readonly string[];
}

export interface HeldPanelHandlers {
  hold(): void;
  letGo(): void;
  /** A row was clicked: ring that point. */
  select(id: string): void;
}

export interface HeldPanel {
  readonly element: HTMLElement;
  /** Null when nothing is held. */
  update(view: HeldView | null): void;
}

export function createHeldPanel(handlers: HeldPanelHandlers): HeldPanel {
  const element = el('section', 've-held');
  const heading = el('h3', 've-figures__heading');
  heading.textContent = 'Alter from this pattern';
  const button = el('button', 've-figures__reset') as HTMLButtonElement;
  button.type = 'button';
  const note = el('p', 've-figures__why');
  const list = el('ol', 've-held__moves');
  element.append(heading, note, button, list);

  let holding = false;
  button.addEventListener('click', () => (holding ? handlers.letGo() : handlers.hold()));

  function update(view: HeldView | null): void {
    holding = view !== null;
    button.textContent = holding ? 'Let go' : 'Hold';
    list.replaceChildren();
    if (view === null) {
      note.textContent =
        'Hold the pattern on screen, then change the measures: the held outline stays dashed underneath and each point that moved is listed, as marked on the paper.';
      return;
    }
    const tail = [
      `${view.still} point${view.still === 1 ? '' : 's'} stayed put`,
      ...(view.added.length > 0 ? [`new: ${view.added.join(', ')}`] : []),
      ...(view.gone.length > 0 ? [`gone: ${view.gone.join(', ')}`] : []),
    ].join('; ');
    note.textContent =
      view.changed.length === 0
        ? 'Held. Change a measure or a figure to see what moves.'
        : `${view.changed.join(', ')}. Moves as drafted, from the construction lines; ${tail}.`;
    for (const row of view.rows) {
      const item = el('li', 've-held__move');
      const id = el('button', 've-held__id') as HTMLButtonElement;
      id.type = 'button';
      id.textContent = row.id;
      id.title = `Ring ${row.id} (${row.part}) on the pattern`;
      id.addEventListener('click', () => handlers.select(row.id));
      item.append(id, document.createTextNode(` ${row.words}`));
      list.append(item);
    }
  }

  update(null);
  return { element, update };
}

function el(tag: string, className: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = className;
  return e;
}
