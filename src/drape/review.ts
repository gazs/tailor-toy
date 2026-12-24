// Review belongs to one fitting, independently of the solver or outfit.
const prefix = 'tailor-toy.drape.review.v1.';
const reviewed = new Set<string>();
const sessionOnly = new Set<string>();

let reviewsChanged: (() => void) | undefined;

export function loadReviews(keys: readonly string[], onChange: () => void) {
  reviewsChanged = onChange;
  for (const key of keys) {
    try {
      if (localStorage.getItem(prefix + key) === 'reviewed') reviewed.add(key);
    } catch {
      // A restricted browser can still show and change status for this session.
    }
  }
}

export function isReviewed(key: string) {
  return reviewed.has(key);
}

function refresh(key?: string) {
  reviewsChanged?.();
  for (const row of document.querySelectorAll<HTMLElement>('.fitting-review')) {
    if (!key || row.dataset.key === key) paint(row, row.dataset.key!);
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
    reviewed.clear();
    refresh();
    return;
  }
  if (!event.key.startsWith(prefix)) return;
  const key = event.key.slice(prefix.length);
  if (event.newValue === 'reviewed') reviewed.add(key);
  else reviewed.delete(key);
  sessionOnly.delete(key);
  refresh(key);
});
