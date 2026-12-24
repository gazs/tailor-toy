import './patternSearch.css';

const normalize = (text: string) => text.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Keep the select as the source of truth, including dynamically filtered layers.
export function enablePatternSearch(menu: HTMLSelectElement) {
  if (!HTMLElement.prototype.showPopover) return;
  menu.onmousedown = e => {
    if (e.button === 0) e.preventDefault();
  };
  menu.onclick = () => openSearch(menu, '');
  menu.onkeydown = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const open = ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key);
    if (!open && e.key.length !== 1) return;
    e.preventDefault();
    e.stopPropagation();
    openSearch(menu, open ? '' : e.key);
  };
}

function openSearch(menu: HTMLSelectElement, initial: string) {
  menu.focus({ preventScroll: true });
  const panel = document.createElement('div');
  panel.popover = 'auto';
  panel.className = 'pattern-search';
  panel.innerHTML = `
    <input role="combobox" aria-label="Search patterns" placeholder="Search patterns or books…"
      autocomplete="off" spellcheck="false" aria-expanded="true" aria-autocomplete="list"
      aria-controls="pattern-results">
    <div id="pattern-results" role="listbox" aria-label="Patterns"></div>
    <div role="status" hidden>No matching patterns</div>`;
  const input = panel.querySelector('input')!;
  const results = panel.querySelector<HTMLElement>('[role=listbox]')!;
  const empty = panel.querySelector<HTMLElement>('[role=status]')!;
  input.value = initial;

  const bounds = menu.getBoundingClientRect();
  const width = Math.min(Math.max(bounds.width, 360), innerWidth - 16);
  const below = innerHeight - bounds.bottom;
  const above = below < 300 && bounds.top > below;
  panel.style.width = width + 'px';
  panel.style.left = Math.max(8, Math.min(bounds.left, innerWidth - width - 8)) + 'px';
  panel.style[above ? 'bottom' : 'top'] = (above ? innerHeight - bounds.top : bounds.bottom) + 4 + 'px';
  panel.style.maxHeight = Math.min(400, (above ? bounds.top : below) - 12) + 'px';

  const choices = Array.from(menu.options).filter(o => o.value && !o.disabled && !o.hidden).map(option => {
    const book = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : '';
    return { option, book, search: normalize([book, option.label, option.value].join(' ')) };
  });
  let rows: HTMLElement[] = [];
  let active = -1;
  function highlight(index: number) {
    rows[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const row = rows[index];
    if (!row) return input.removeAttribute('aria-activedescendant');
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({ block: 'nearest' });
  }

  function choose(option: HTMLOptionElement) {
    panel.hidePopover();
    if (option.selected || !menu.contains(option) || menu.disabled) return;
    menu.value = option.value;
    menu.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function filter() {
    const query = normalize(input.value);
    const terms = query.split(' ');
    results.replaceChildren();
    rows = [];
    let current = 0;
    let lastBook = '';
    for (const { option, book, search } of choices) {
      if (!terms.every(term => search.includes(term))) continue;
      if (book && book !== lastBook) {
        const heading = document.createElement('strong');
        heading.textContent = book;
        results.append(heading);
        lastBook = book;
      }
      const row = document.createElement('div');
      row.id = 'pattern-result-' + rows.length;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-label', [option.label, book].filter(Boolean).join(', '));
      row.textContent = option.label;
      row.title = option.title;
      row.onclick = () => choose(option);
      if (option.selected) current = rows.length;
      results.append(row);
      rows.push(row);
    }
    empty.hidden = rows.length > 0;
    results.scrollTop = 0;
    highlight(query ? 0 : current);
  }

  input.oninput = filter;
  input.onkeydown = e => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Tab') return panel.hidePopover();
    if (e.key === 'Escape') {
      e.preventDefault();
      panel.hidePopover();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      rows[active]?.click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(Math.max(0, Math.min(rows.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1))));
    }
  };
  panel.onmousedown = e => { if (e.target !== input) e.preventDefault(); };
  panel.ontoggle = () => {
    if (!panel.matches(':popover-open')) panel.remove();
  };
  document.body.append(panel);
  panel.showPopover();
  input.focus();
  filter();
}
