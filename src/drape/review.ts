// Review belongs to one fitting, independently of the solver or outfit.
const prefix = 'tailor-toy.drape.review.v1.';
const reviewed = new Set<string>();
const sessionOnly = new Set<string>();

export function loadReviews(keys: readonly string[]) {
  for (const key of keys) {
    try {
      if (localStorage.getItem(prefix + key) === 'reviewed') reviewed.add(key);
    } catch {
      // A restricted browser can still show and change status for this session.
    }
  }
}

export function reviewName(key: string, name: string) {
  return name + (reviewed.has(key) ? ' · Reviewed' : ' · Draft');
}

function refresh(key: string) {
  for (const option of document.querySelectorAll<HTMLOptionElement>('#outfit option[data-fitting]')) {
    if (option.value === key) option.text = reviewName(key, option.dataset.fitting!);
  }
  for (const row of document.querySelectorAll<HTMLElement>('.fitting-review')) {
    if (row.dataset.key === key) paint(row, key);
  }
}

function paint(row: HTMLElement, key: string) {
  const done = reviewed.has(key);
  row.dataset.reviewed = String(done);
  row.querySelector('span')!.textContent = (done ? 'Reviewed' : 'Draft') + (sessionOnly.has(key) ? ' · session only' : '');
  row.querySelector('button')!.textContent = done ? 'Return to draft' : 'Mark reviewed';
}

export function reviewControl(key: string) {
  const row = document.createElement('div');
  row.className = 'fitting-review';
  row.dataset.key = key;
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.title = 'Review this fitting on this browser. Applies across outfits.';
  toggle.onclick = () => {
    if (reviewed.has(key)) reviewed.delete(key);
    else reviewed.add(key);
    try {
      if (reviewed.has(key)) localStorage.setItem(prefix + key, 'reviewed');
      else localStorage.removeItem(prefix + key);
      sessionOnly.delete(key);
    } catch {
      sessionOnly.add(key);
    }
    refresh(key);
  };
  row.append('Review', status, toggle);
  paint(row, key);
  return row;
}

window.addEventListener('storage', event => {
  if (event.key === null) {
    for (const key of reviewed) {
      reviewed.delete(key);
      refresh(key);
    }
    return;
  }
  if (!event.key.startsWith(prefix)) return;
  const key = event.key.slice(prefix.length);
  if (event.newValue === 'reviewed') reviewed.add(key);
  else reviewed.delete(key);
  sessionOnly.delete(key);
  refresh(key);
});
