/**
 * **The drafts page**: every registered draft on one page, grouped by book, with a filter.
 *
 * The pickers on the other pages are one `<select>` each, and a select stops being a way to
 * find anything once it scrolls. Here each draft is a row: its name and place in the book,
 * "no plate" where it has none framed, the note on hover. The name opens the Viewer; the
 * row's other links open the same draft on the Shaper or the Plate page.
 *
 * The garment chips are read off the key's last word (`…-trousers`, `…-sleeve`), which is
 * the naming every key follows; anything else in a coat family is a coat.
 */

import { DRAFT_MODULES } from '../draft/modules';
import type { DraftModule } from '../draft/registry';
import { PALETTE } from '../view/render';
import { draftInHash, pageNav } from '../pages';
import './style.css';

const GARMENTS = ['trousers', 'waistcoat', 'shirt', 'skirt', 'cape', 'coat', 'sleeve', 'one-off'] as const;
type Garment = (typeof GARMENTS)[number];

function garmentOf(key: string): Garment {
  if (key.startsWith('oneoff:')) return 'one-off';
  if (key.endsWith('-trousers')) return 'trousers';
  if (key.endsWith('-shirt')) return 'shirt';
  if (key.endsWith('-cape')) return 'cape';
  if (key.endsWith('-skirt')) return 'skirt';
  if (key.endsWith('-waistcoat')) return 'waistcoat';
  if (key.endsWith('-sleeve')) return 'sleeve';
  return 'coat';
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

for (const [name, value] of Object.entries(PALETTE)) {
  document.documentElement.style.setProperty(`--ve-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value);
}

const modules = DRAFT_MODULES as readonly DraftModule<unknown>[];
const current = draftInHash(location.hash, modules.map((m) => m.key), '');

const root = document.getElementById('drafts')!;
root.className = 'dr-app';

const header = el('header', 'dr-header');
const filter = el('input', 'dr-filter');
filter.type = 'search';
filter.placeholder = 'Filter';
filter.title = '/ focuses the filter; Enter opens the first draft shown';
filter.autofocus = true;
const chips = el('div', 'dr-chips');
header.append(pageNav('/drafts.html'), filter, chips);

const active = new Set<Garment>();
for (const g of GARMENTS) {
  const b = el('button', 'dr-chip', g);
  b.type = 'button';
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    if (active.has(g)) active.delete(g);
    else active.add(g);
    b.setAttribute('aria-pressed', String(active.has(g)));
    apply();
  });
  chips.append(b);
}

const list = el('main', 'dr-list');
root.append(header, list);

interface Card {
  readonly m: DraftModule<unknown>;
  readonly garment: Garment;
  readonly haystack: string;
  readonly node: HTMLElement;
}

const cards: Card[] = [];
const sections: { node: HTMLElement; cards: Card[] }[] = [];
const byBook = new Map<string, DraftModule<unknown>[]>();
for (const m of modules) {
  const group = byBook.get(m.source.bookTitle) ?? [];
  group.push(m);
  byBook.set(m.source.bookTitle, group);
}

for (const [book, ms] of byBook) {
  const section = el('section', 'dr-book');
  section.append(el('h2', 'dr-book-title', book));
  const rows = el('ul', 'dr-rows');
  section.append(rows);
  const mine: Card[] = [];
  for (const m of ms) {
    const node = el('li', 'dr-row');
    node.title = m.note;
    if (m.key === current) node.classList.add('is-current');

    const open = el('a', 'dr-name', m.name);
    open.href = `/index.html#${m.key}`;
    const at = el('span', 'dr-at', m.source.at);
    if (m.workingDraft) at.append(el('span', 'dr-flag', 'working draft'));
    if (m.source.plate === undefined || m.source.plateUnframed !== undefined) at.append(el('span', 'dr-flag', 'no plate'));
    const alts = el('span', 'dr-alts');
    for (const [href, name] of [['/shaper.html', 'shaper'], ['/plate.html', 'plate']] as const) {
      const a = el('a', '', name);
      a.href = `${href}#${m.key}`;
      alts.append(a);
    }

    node.append(open, alts, at);
    rows.append(node);
    const card: Card = {
      m,
      garment: garmentOf(m.key),
      haystack: [m.key, m.name, m.source.at, m.source.bookTitle, m.note].join(' ').toLowerCase(),
      node,
    };
    mine.push(card);
    cards.push(card);
  }
  sections.push({ node: section, cards: mine });
  list.append(section);
}

function visible(c: Card, words: readonly string[]): boolean {
  return (active.size === 0 || active.has(c.garment)) && words.every((w) => c.haystack.includes(w));
}

function apply(): void {
  const words = filter.value.toLowerCase().split(/\s+/).filter((w) => w !== '');
  for (const s of sections) {
    let any = false;
    for (const c of s.cards) {
      const v = visible(c, words);
      c.node.hidden = !v;
      any ||= v;
    }
    s.node.hidden = !any;
  }
}

filter.addEventListener('input', apply);
filter.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const first = cards.find((c) => !c.node.hidden);
  if (first !== undefined) location.href = `/index.html#${first.m.key}`;
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== filter) {
    e.preventDefault();
    filter.focus();
  }
});

apply();
cards.find((c) => c.m.key === current)?.node.scrollIntoView({ block: 'center' });
