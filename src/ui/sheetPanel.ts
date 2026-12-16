/**
 * The customer at the head of the measures: name, the day measured, the fitting's notes,
 * and the measure sheet saved and opened as a file (`draft/measureSheet.ts`). The draft,
 * the measures and the figures moved come from the rest of the sidebar.
 */

export interface SheetHead {
  readonly customer: string;
  readonly taken: string;
  readonly notes: string;
}

export interface SheetPanelHandlers {
  save(head: SheetHead): void;
  /** A file was chosen; its text, unparsed. */
  open(text: string): void;
}

export interface SheetPanel {
  readonly element: HTMLElement;
  /** Fill the fields from an opened sheet. */
  fill(head: SheetHead): void;
  /** What the fields hold now. */
  head(): SheetHead;
}

export function createSheetPanel(handlers: SheetPanelHandlers): SheetPanel {
  const element = document.createElement('section');
  element.className = 've-sheet';

  const customer = document.createElement('input');
  customer.type = 'text';
  customer.id = 've-sheet-customer';
  customer.placeholder = 'Customer';
  customer.title = 'Who these measures are for; printed on every sheet of the pattern';

  const taken = document.createElement('input');
  taken.type = 'date';
  taken.id = 've-sheet-taken';
  taken.value = today();
  taken.title = 'The day the measures were taken';

  const notes = document.createElement('textarea');
  notes.id = 've-sheet-notes';
  notes.rows = 2;
  notes.placeholder = 'Notes: figure, fitting, cloth';

  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'Save sheet';
  save.title = 'Download the customer, draft, measures, figures and notes as one file';
  const head = (): SheetHead => ({ customer: customer.value.trim(), taken: taken.value, notes: notes.value });
  save.addEventListener('click', () => handlers.save(head()));

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.hidden = true;
  file.addEventListener('change', () => {
    const chosen = file.files?.[0];
    if (chosen === undefined) return;
    void chosen.text().then((text) => {
      file.value = '';
      handlers.open(text);
    });
  });
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'Open sheet';
  open.title = 'Open a saved measure sheet: its draft, measures and figures';
  open.addEventListener('click', () => file.click());

  const buttons = document.createElement('div');
  buttons.className = 've-sheet__buttons';
  buttons.append(save, open, file);
  element.append(customer, taken, notes, buttons);

  return {
    element,
    fill(head) {
      customer.value = head.customer;
      taken.value = head.taken;
      notes.value = head.notes;
    },
    head,
  };
}

/** Today in the tailor's own time zone, `YYYY-MM-DD`. */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
