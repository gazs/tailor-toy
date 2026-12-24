/**
 * **The pages this repo has, and the strip that links them.**
 *
 * One Vite app with an html file per page, served by `npm run dev`, and the pages link to each
 * other: moving between them is the actual workflow — draw a line on a plate, lay a shaper
 * against it, then look at the finished pieces.
 */

import './pageNav.css';

export interface PageLink {
  readonly href: string;
  readonly name: string;
  /** What it is FOR, one line, because a name alone does not say which one to open. */
  readonly what: string;
}

export const PAGES: readonly PageLink[] = [
  { href: '/drafts.html', name: 'Drafts', what: 'every draft by book, with a filter' },
  { href: '/index.html', name: 'Viewer', what: 'the drafted pieces, the plate under them, and what each point was read from' },
  { href: '/shaper.html', name: 'Shaper', what: 'draw a line by hand, and lay a tailor’s shaper against it' },
  { href: '/plate.html', name: 'Plate', what: 'say which engraved dot is which point, and fit the frame everything else reads' },
  { href: '/compare.html', name: 'Compare', what: 'every trouser’s seat seam on one body, drawn over each other' },
  { href: '/sleeve-comparison.html', name: 'Sleeve comparison', what: 'compare original and recut sleeves on the figure' },
  { href: '/drape.html?sleeve-fit#cpg-mess-jacket', name: 'Sleeve fit', what: 'distribute crown ease on the collarless CPG mess jacket' },
  { href: '/sleeve-view.html', name: 'Sleeve curves', what: 'explore the forepart armhole and topsleeve head' },
  { href: '/drape.html', name: 'Drape', what: 'the garment sewn up and hung on a figure, each seam as hung against the pattern' },
  { href: '/diary/', name: 'Diary', what: 'development notes and photographs' },
];

/**
 * **The draft a page URL names**, or the fallback where it names none this app has.
 *
 * `/#mtoc-morning-coat`, `/shaper.html#mtoc-morning-coat`: the hash is the whole answer to
 * which draft a page is showing, so a URL can be kept, shared and reloaded. Validated here
 * rather than by the caller because `getDraftModule` throws on a key it does not know, and a
 * typed hash is the one place a key arrives from outside the program.
 */
export function draftInHash(hash: string, keys: readonly string[], fallback: string): string {
  const key = decodeURIComponent(hash.replace(/^#/, '').split('?')[0]!);
  return keys.includes(key) ? key : fallback;
}

/**
 * **A one-off in the URL**: `/#mtoc-lounge-jacket?v=<base64url of the document>`. The key
 * before the `?` is the base, which is what every other page opens — a one-off is drawn
 * by the Viewer, and the Shaper and the Plate lay their instruments on the base it was cut
 * from. `null` where the hash carries no document, or one that does not parse.
 */
export function variationInHash(hash: string): unknown {
  const tail = hash.split('?')[1];
  if (tail === undefined) return null;
  const v = new URLSearchParams(tail).get('v');
  if (v === null) return null;
  try {
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

export function encodeVariation(doc: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(doc));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Say which draft this page is on.
 *
 * `replaceState`, so picking a draft is not a history step: back leaves the page, rather than
 * walking the tailor through every draft they looked at on the way.
 */
export function setDraftInHash(key: string, doc: unknown = null): void {
  const tail = doc === null ? '' : `?v=${encodeVariation(doc)}`;
  history.replaceState(null, '', `${location.pathname}${location.search}#${key}${tail}`);
  document.querySelectorAll<HTMLElement>('.page-nav').forEach(nav => refreshPageNav(nav));
}

// Drape stores the whole outfit in the URL, starting with the innermost
// garment. Viewer should open the pattern currently being fitted.
export function refreshPageNav(nav: HTMLElement, viewerDraft?: string): void {
  for (const link of nav.querySelectorAll<HTMLAnchorElement>('a')) {
    if (link.pathname === '/diary/' || link.search === '?sleeve-fit') continue;
    const hash = viewerDraft && link.pathname === '/index.html' ? '#' + viewerDraft : location.hash;
    link.href = link.pathname + hash;
  }
}

/**
 * The strip, with the page you are on marked rather than linked.
 *
 * `current` is matched on the end of the path so that `/` and `/index.html` are the same page,
 * which is what the dev server serves for both.
 *
 * Keep real hrefs up to date for keyboard navigation, copying and opening in a new tab.
 */
export function pageNav(current: string): HTMLElement {
  const nav = document.createElement('nav');
  nav.className = 'page-nav';
  const here = current === '/' || current === '' ? '/index.html' : current;
  for (const p of PAGES) {
    if (p.href === here) {
      const span = document.createElement('span');
      span.className = 'page-nav-here';
      span.textContent = p.name;
      span.title = p.what;
      nav.append(span);
      continue;
    }
    const a = document.createElement('a');
    a.href = p.href;
    a.textContent = p.name;
    a.title = p.what;
    nav.append(a);
  }
  refreshPageNav(nav);
  return nav;
}
