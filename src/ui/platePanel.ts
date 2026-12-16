/**
 * The plate panel: the book's own engraving beside the drafted result.
 *
 * A sidebar column like the Inspect panel, toggled from the toolbar. The
 * panel itself is a reference view — the book lying open on the bench. When
 * the plate has a committed calibration frame (`<image>-frame.json` beside
 * it, see `view/plateFrame.ts`), the panel additionally offers the
 * **overlay**: the plate laid under the drafted pattern in the canvas at
 * the frame's scale, with an opacity slider. The frame's `from` field says
 * what kind of claim the frame makes — proven from the plate's own
 * construction lines, or fitted to this repo's drafted points — and the
 * panel shows which, because the two are different kinds of evidence.
 *
 * One kind of plate can never have a frame — a photograph taken at an angle
 * of a paper draft is distorted by neither a scale nor an offset — and its
 * module says so with `source.plateUnframed`. There the Overlay box is shown
 * **disabled with the reason on it** rather than hidden: a missing checkbox
 * reads as "this draft has no plate", and the plate is right there.
 *
 * The image and frame are fetched at their repo paths off the dev server,
 * the way the Shaper page fetches its plate — the viewer is a dev checking
 * instrument, and a production build (which does not carry `docs/`) simply
 * shows the no-plate message.
 *
 * Zoom: the plates are 600 dpi scans, unreadable at fit-width. The gestures
 * are the main viewer's, deliberately — `viewport.ts` states the rule: a
 * viewer that answers a pinch differently from the other is a viewer the
 * hand has to relearn. So ctrl/pinch zooms about the cursor, a plain wheel
 * pans, drag pans, double-click resets to fit. The transform is on the
 * `<img>` alone; nothing outside the panel is touched.
 */

import { readWheel } from '../view/viewport';
import { frameFileFor, parsePlateFrame, type PlateFrame } from '../view/plateFrame';
import type { PlateOverlay } from '../view/render';

/** What the Overlay box does, when it is live. */
const OVERLAY_HELP =
  'Lay the plate under the drafted pattern in the canvas, at the calibration frame’s scale. ' +
  'Alt-drag on the canvas lays it by hand, Alt-wheel scales it (the placement shows in the status bar); Alt-double-click puts it back on its frame';

export interface PlatePanelHandlers {
  /** The overlay to draw under the pieces changed — or went away (null). */
  overlayChanged(overlay: PlateOverlay | null): void;
}

export interface PlatePanel {
  readonly element: HTMLElement;
  /**
   * Switch to another draft: its plate path (repo-relative), its source line, and — for a
   * plate that cannot carry a frame at all — why (`registry.ts#DraftSource.plateUnframed`).
   */
  setDraft(plate: string | undefined, caption: string, unframed?: string): void;
  /** The overlay settings that outlive a draft switch, for remembering across reloads. */
  uiState(): { overlayOn: boolean; opacity: number };
}

export function createPlatePanel(
  handlers: PlatePanelHandlers,
  initial?: { overlayOn: boolean; opacity: number },
): PlatePanel {
  const element = document.createElement('aside');
  element.className = 've-plate';
  element.hidden = true;

  const caption = document.createElement('div');
  caption.className = 've-plate__caption';

  const port = document.createElement('div');
  port.className = 've-plate__port';

  const img = document.createElement('img');
  img.className = 've-plate__img';
  img.alt = 'The plate this draft was read from';
  img.draggable = false;

  const empty = document.createElement('p');
  empty.className = 've-plate__empty';
  empty.textContent = 'No plate on file for this draft.';

  // -- the overlay controls, shown only when the plate has a frame -----------

  let frame: PlateFrame | null = null;
  /** Set when this draft's plate cannot carry a frame — the reason, for the disabled row. */
  let unframedWhy: string | undefined;
  let overlayOn = initial?.overlayOn ?? false;
  let opacity = initial?.opacity ?? 0.5;
  /** Guards the async frame fetch against a draft switched under it. */
  let fetchToken = 0;

  const overlayCheck = document.createElement('input');
  overlayCheck.type = 'checkbox';
  overlayCheck.id = 've-plate-overlay';
  overlayCheck.checked = overlayOn;
  overlayCheck.addEventListener('change', () => {
    overlayOn = overlayCheck.checked;
    emitOverlay();
  });
  const overlayLabel = document.createElement('label');
  overlayLabel.className = 've-check';
  overlayLabel.title = OVERLAY_HELP;
  {
    const span = document.createElement('span');
    span.textContent = 'Overlay';
    overlayLabel.append(overlayCheck, span);
  }

  const opacitySlider = document.createElement('input');
  opacitySlider.type = 'range';
  opacitySlider.min = '0.1';
  opacitySlider.max = '1';
  opacitySlider.step = '0.05';
  opacitySlider.value = String(opacity);
  opacitySlider.title = 'How strongly the plate shows through';
  opacitySlider.addEventListener('input', () => {
    opacity = Number(opacitySlider.value);
    emitOverlay();
  });

  const provenance = document.createElement('span');
  provenance.className = 've-plate__provenance';

  const overlayRow = document.createElement('div');
  overlayRow.className = 've-plate__overlay-row';
  overlayRow.append(overlayLabel, opacitySlider, provenance);
  overlayRow.hidden = true;

  function emitOverlay(): void {
    handlers.overlayChanged(
      overlayOn && frame !== null && img.complete && img.naturalWidth > 0
        ? {
            href: img.src,
            frame,
            opacity,
            width: img.naturalWidth,
            height: img.naturalHeight,
          }
        : null,
    );
  }

  /** Frame fetched and image loaded — show the controls and re-emit. */
  function syncOverlayControls(): void {
    const shown = img.complete && img.naturalWidth > 0;
    const ready = frame !== null && shown;
    // A plate that CANNOT carry a frame shows the row DISABLED rather than going quiet.
    // A missing checkbox reads as "this draft has no plate", and there is a plate — it is
    // on the screen. Greyed out with the reason on it says the true thing instead: the
    // drawing is here, and it cannot be laid under the work. A plate that merely has no
    // frame FILE keeps the old behaviour, because there the row's absence is the bug
    // `test/plate/overlayReady.test.ts` exists to catch.
    const cannot = !ready && shown && unframedWhy !== undefined;
    overlayRow.hidden = !ready && !cannot;
    overlayCheck.disabled = cannot;
    opacitySlider.disabled = cannot;
    overlayCheck.checked = cannot ? false : overlayOn;
    if (cannot) {
      provenance.textContent = 'no frame';
      provenance.title = unframedWhy ?? '';
      overlayLabel.title = unframedWhy ?? '';
    } else {
      overlayLabel.title = OVERLAY_HELP;
      if (frame !== null) {
        // Which kind of claim the frame makes — the tailor should see it. Matched at
        // the START of the sentence, because `plate.py frame --construction` opens its
        // own note with "not a landmark fit" and a substring test called that one
        // landmark-fitted — the opposite of what it says.
        const from = frame.from ?? '';
        provenance.textContent = from.startsWith('landmark fit') ? 'landmark-fitted' : 'grid-proven';
        provenance.title = from;
      }
    }
    emitOverlay();
  }

  img.addEventListener('load', syncOverlayControls);

  port.append(img);
  element.append(caption, overlayRow, port, empty);

  // -- zoom and pan, a transform on the image alone --------------------------

  let scale = 1;
  let tx = 0;
  let ty = 0;

  function apply(): void {
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  function reset(): void {
    scale = 1;
    tx = 0;
    ty = 0;
    apply();
  }

  port.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const wheel = readWheel(ev);
    if (wheel.pinch) {
      // Pinch (or physical Ctrl+scroll) — zoom, keeping the point under the
      // cursor under the cursor.
      const rect = port.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const next = Math.min(12, Math.max(1, scale * wheel.zoom));
      tx = px - ((px - tx) * next) / scale;
      ty = py - ((py - ty) * next) / scale;
      scale = next;
      if (scale === 1) {
        tx = 0;
        ty = 0;
      }
    } else {
      // Two-finger scroll — pan, same sign convention as page scrolling.
      tx -= wheel.x;
      ty -= wheel.y;
    }
    apply();
  });

  let dragging: { x: number; y: number } | null = null;
  port.addEventListener('pointerdown', (ev) => {
    dragging = { x: ev.clientX - tx, y: ev.clientY - ty };
    port.setPointerCapture(ev.pointerId);
  });
  port.addEventListener('pointermove', (ev) => {
    if (dragging === null) return;
    tx = ev.clientX - dragging.x;
    ty = ev.clientY - dragging.y;
    apply();
  });
  port.addEventListener('pointerup', () => {
    dragging = null;
  });
  port.addEventListener('dblclick', reset);

  // -- content ---------------------------------------------------------------

  function showEmpty(on: boolean): void {
    port.hidden = on;
    empty.hidden = !on;
  }

  img.addEventListener('error', () => showEmpty(true));

  return {
    element,
    uiState() {
      return { overlayOn, opacity };
    },
    setDraft(plate, sourceAt, unframed) {
      caption.textContent = sourceAt;
      reset();
      frame = null;
      unframedWhy = unframed;
      overlayRow.hidden = true;
      emitOverlay();
      const token = ++fetchToken;
      if (plate === undefined) {
        img.removeAttribute('src');
        showEmpty(true);
        return;
      }
      showEmpty(false);
      img.src = `/${plate}`;
      // The frame lives beside the plate by convention — `<image>-frame.json`,
      // whatever the image's extension, which is how the Shaper page and
      // `test/plate/overlayReady.test.ts` both name it. A 404 (or the dev
      // server's index.html standing in for one) just means no overlay is
      // offered. The token guards against a draft switched while the fetch was
      // in flight.
      void fetch(`/${frameFileFor(plate)}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((raw) => {
          if (token !== fetchToken) return;
          frame = raw === null ? null : parsePlateFrame(raw);
          syncOverlayControls();
        });
    },
  };
}
