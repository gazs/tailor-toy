/**
 * The ONE-OFF panel: ask for a change in words, read the document that comes back, edit
 * it, apply it, keep it in the URL, save it as a file.
 *
 * The document is the thing on screen, not the prompt. A request goes to the dev server
 * (`scripts/oneOff.mjs`), which asks the model for a document and drafts it once before
 * answering — validated is not drawable — and the answer lands in the textarea, NOT on
 * the drawing: Apply is the tailor's, so a wrong reading never redraws the coat quietly.
 */

import type { Variation } from '../draft/oneOff/variation';

export interface OneOffPanelHandlers {
  /** Draw the document. Returns what is wrong with it, empty when it drew. */
  apply(doc: Variation): string[];
  /** Write it beside the other saved one-offs, under this slug. Resolves to a sentence. */
  save(slug: string, doc: Variation): Promise<string>;
  /** Ask in words; resolves to the document the model proposes. */
  ask(prompt: string, doc: Variation): Promise<Variation>;
}

export interface OneOffPanel {
  readonly element: HTMLElement;
  /** The draft on screen: its base key and, when it is a one-off, its document. */
  setDraft(baseKey: string, doc: Variation | null, styles: readonly string[]): void;
}

export function createOneOffPanel(handlers: OneOffPanelHandlers): OneOffPanel {
  const element = document.createElement('section');
  element.className = 've-figures ve-oneoff';

  const heading = document.createElement('h3');
  heading.className = 've-figures__heading';
  heading.textContent = 'One-off';

  const prompt = document.createElement('textarea');
  prompt.className = 've-oneoff__prompt';
  prompt.rows = 2;
  prompt.placeholder = 'Ask in words: "make the lapel a peak like the dinner jacket, one button"';

  const askButton = document.createElement('button');
  askButton.type = 'button';
  askButton.textContent = 'Ask';

  const doc = document.createElement('textarea');
  doc.className = 've-oneoff__doc';
  doc.rows = 10;
  doc.spellcheck = false;

  const applyButton = document.createElement('button');
  applyButton.type = 'button';
  applyButton.textContent = 'Apply';
  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.textContent = 'Save…';

  const stylesLine = document.createElement('div');
  stylesLine.className = 've-oneoff__styles';

  const status = document.createElement('pre');
  status.className = 've-oneoff__status';

  const buttons = document.createElement('div');
  buttons.className = 've-oneoff__buttons';
  buttons.append(applyButton, saveButton);
  const askRow = document.createElement('div');
  askRow.className = 've-oneoff__buttons';
  askRow.append(askButton);

  element.append(heading, prompt, askRow, doc, buttons, stylesLine, status);

  let baseKey = '';

  const say = (lines: readonly string[], bad = false): void => {
    status.textContent = lines.join('\n');
    status.classList.toggle('is-bad', bad);
  };

  const parsed = (): Variation | null => {
    try {
      const v = JSON.parse(doc.value) as Variation;
      if (typeof v !== 'object' || v === null || typeof v.base !== 'string') throw new Error('the document needs a "base"');
      return v;
    } catch (e) {
      say([`not a document: ${(e as Error).message}`], true);
      return null;
    }
  };

  applyButton.addEventListener('click', () => {
    const v = parsed();
    if (v === null) return;
    const problems = handlers.apply(v);
    say(problems.length === 0 ? ['drawn'] : problems, problems.length > 0);
  });

  saveButton.addEventListener('click', () => {
    const v = parsed();
    if (v === null) return;
    const slug = window.prompt('Save as (letters, digits, dashes):', v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    if (!slug) return;
    say(['saving…']);
    handlers.save(slug, v).then((line) => say([line]), (e: unknown) => say([String((e as Error).message ?? e)], true));
  });

  askButton.addEventListener('click', () => {
    const v = parsed() ?? { base: baseKey, name: '' };
    if (!prompt.value.trim()) return;
    askButton.disabled = true;
    say(['asking…']);
    handlers
      .ask(prompt.value.trim(), v)
      .then((next) => {
        doc.value = JSON.stringify(next, null, 2);
        say(['a document came back — read it, then Apply']);
      })
      .catch((e: unknown) => say([String((e as Error).message ?? e)], true))
      .finally(() => {
        askButton.disabled = false;
      });
  });

  return {
    element,
    setDraft(key, current, styles) {
      baseKey = key;
      doc.value = JSON.stringify(current ?? { base: key, name: '', styles: [] }, null, 2);
      stylesLine.textContent = styles.length > 0 ? `styles for this base: ${styles.join(', ')}` : 'no styles are written for this base';
      say([]);
    },
  };
}
