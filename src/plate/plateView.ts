/**
 * The plate, drawn: the scan, the landmarks placed on it, and — the point of the
 * whole page — where the fit says *every* point of the draft should fall.
 *
 * ---------------------------------------------------------------------------
 * WHY THE PREDICTED POINTS ARE DRAWN AT ALL
 * ---------------------------------------------------------------------------
 * The error this tool exists to catch is clicking the neighbouring dot: 3 for A, 22
 * for 23, 16 for C, 12 for 24. Each of those pairs is 50-100px apart on a 3150px
 * plate, and none of them is distinguishable at fit-to-window zoom. Drawing the fit's
 * own prediction for every drafted point — labelled, including the points that are not
 * landmarks — puts the answer beside the dot before the click: if the cross labelled A
 * is sitting on the dot you are about to call 3, you can see it.
 *
 * ---------------------------------------------------------------------------
 * ZOOM, AND THE LOUPE
 * ---------------------------------------------------------------------------
 * A dot is about 20px across at 600dpi and the plate is 3150 x 4430, so fit-to-window
 * is roughly 0.2x — a dot is four pixels and the confusable pairs are a dozen apart.
 * Clicking accurately at that zoom is not possible, which is exactly how four
 * landmarks came to be wrong. So there is a way to get close, and a loupe pinned in the
 * corner showing 8x around the cursor with a crosshair, so the precise click can be made
 * without first navigating there.
 *
 * **Pinch zooms about the cursor; two fingers dragged pans; a press and drag pans too.**
 * The tailor's rule for every page here, and the reason the sensitivity comes from
 * `view/viewport.ts` rather than from a number in this file: four surfaces now read a
 * trackpad, and one that answers a pinch differently from the others is one the hand has
 * to relearn.
 *
 * The scene is drawn twice per frame, once for the canvas and once inside the loupe's
 * clip, from the same `drawScene` — a loupe that draws a different scene from the one
 * it magnifies would be its own small lie.
 */

import { PALETTE } from '../view/render';
import { readWheel } from '../view/viewport';

export type ViewLandmark = {
  id: string;
  px: [number, number];
  selected: boolean;
  /** plate.py suspects this dot belongs to another point. */
  suspect: boolean;
  /** Drawn as a ring rather than a dot: a landmark the page is showing but not counting. */
  hollow?: boolean;
};

export type PlateScene = {
  image: HTMLImageElement | null;
  /**
   * How strongly the plate is drawn, 0–1. Full by default, which is what the landmark
   * picker wants — there the engraved ink is the subject. A page where the plate is the
   * *background* to something being drawn over it turns it down instead, so the drawing
   * reads first.
   */
  imageOpacity?: number;
  /**
   * How big the drawing is, in the same pixels, when there is no image to take it from.
   *
   * A draft whose plate cannot carry a frame is still drawn — its pieces, its points and a
   * shaper laid on them — and `fitToWindow` needs something to fit. This is that.
   */
  extent?: readonly [number, number];
  landmarks: ViewLandmark[];
  /** Every point the draft resolves, where the fit puts it, in plate pixels. */
  predicted: Record<string, [number, number]>;
  /** Which of those are in the landmark set — the rest are drawn quieter. */
  isLandmark: (id: string) => boolean;
  /**
   * Runs of plate pixels drawn as polylines, under everything else.
   *
   * The Shaper page's: what has been clicked so far, the draft's pieces and guides, the laid
   * shaper. Dots alone will not do for either — a seam is judged as a *line*, and
   * a dozen dots down a plate read as a dozen dots.
   */
  runs?: readonly { points: readonly [number, number][]; colour: string; dashed?: boolean; width?: number }[];
};

type Transform = { scale: number; tx: number; ty: number };

const LOUPE_SIZE = 230;
const LOUPE_SCALE = 8;
const MIN_SCALE = 0.05;
const MAX_SCALE = 24;
/** A press that moves less than this many pixels is a click, not a pan. */
const DRAG_SLOP = 4;

export type PlateViewHandlers = {
  /** A click on the plate, in image pixels, rounded — landmark files hold integers. */
  onPlace: (px: [number, number]) => void;
  /** Shift-click: adopt the nearest landmark as the selected one. */
  onPickNearest: (px: [number, number]) => void;
  /** Live readout of where the cursor is, for the "nearest predicted point" line. */
  onHover: (px: [number, number] | null) => void;
  /**
   * A press the page may claim for itself: answer true and the drag is yours.
   *
   * The shaper page picks a shaper up by whatever part of it is under the press, which is a
   * drag on the same button the view pans with. The page is the only one that knows whether
   * there is anything there to take hold of, so it is asked first — and while it holds the
   * drag the view neither pans nor reports a click.
   */
  onGrab?: (px: [number, number], alt: boolean) => boolean;
  onDrag?: (px: [number, number]) => void;
  /** `moved` is false where the press never became a drag — a press *on* a thing, not of it. */
  onDrop?: (moved: boolean) => void;
};

/** The context, non-null. Narrowing a `const` does not survive into the hoisted
 *  function declarations below, so the check happens where it can be typed away. */
function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('plate view: no 2d context');
  return ctx;
}

export function createPlateView(container: HTMLElement, handlers: PlateViewHandlers) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pp-canvas';
  container.append(canvas);
  const ctx = context2d(canvas);

  let scene: PlateScene = { image: null, landmarks: [], predicted: {}, isLandmark: () => false };
  let view: Transform = { scale: 1, tx: 0, ty: 0 };
  let cursor: { x: number; y: number } | null = null;

  const toImage = (clientX: number, clientY: number): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [(clientX - r.left - view.tx) / view.scale, (clientY - r.top - view.ty) / view.scale];
  };

  function resize(): void {
    const r = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function fitToWindow(): void {
    const r = container.getBoundingClientRect();
    const image = scene.image;
    const [w, h] = image !== null ? [image.naturalWidth, image.naturalHeight] : (scene.extent ?? [0, 0]);
    if (w === 0 || h === 0 || r.width === 0) return;
    const scale = Math.min(r.width / w, r.height / h) * 0.98;
    view = { scale, tx: (r.width - w * scale) / 2, ty: (r.height - h * scale) / 2 };
    draw();
  }

  /** Put an image pixel in the middle of the window at `scale`, keeping the zoom honest. */
  function centreOn(px: [number, number], scale = Math.max(view.scale, 3)): void {
    const r = container.getBoundingClientRect();
    view = { scale, tx: r.width / 2 - px[0] * scale, ty: r.height / 2 - px[1] * scale };
    draw();
  }

  function zoomAbout(clientX: number, clientY: number, factor: number): void {
    const before = toImage(clientX, clientY);
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
    const r = canvas.getBoundingClientRect();
    view = {
      scale,
      tx: clientX - r.left - before[0] * scale,
      ty: clientY - r.top - before[1] * scale,
    };
    draw();
  }

  function drawScene(t: Transform): void {
    const at = (p: [number, number]): [number, number] => [p[0] * t.scale + t.tx, p[1] * t.scale + t.ty];

    if (scene.image !== null) {
      // Smoothing off: the plate is 1-bit, and an interpolated dot centre is a
      // guess about where the ink is. At high zoom the pixels should be squares.
      ctx.imageSmoothingEnabled = t.scale < 1;
      ctx.globalAlpha = scene.imageOpacity ?? 1;
      ctx.drawImage(scene.image, t.tx, t.ty, scene.image.naturalWidth * t.scale, scene.image.naturalHeight * t.scale);
      ctx.globalAlpha = 1;
    }

    ctx.lineWidth = 1;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';

    // Predicted positions first, so a landmark's own marker sits on top of them.
    for (const [id, p] of Object.entries(scene.predicted)) {
      const [x, y] = at(p);
      const known = scene.isLandmark(id);
      ctx.strokeStyle = known ? PALETTE.ghostStroke : PALETTE.combSpine;
      ctx.globalAlpha = known ? 0.55 : 0.95;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
      ctx.stroke();
      ctx.fillStyle = PALETTE.combSpine;
      ctx.fillText(id, x + 9, y - 8);
      ctx.globalAlpha = 1;
    }

    for (const run of scene.runs ?? []) {
      if (run.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = run.colour;
      ctx.lineWidth = run.width ?? 2;
      if (run.dashed === true) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      // Through `at`, like everything else drawn here: the canvas carries no world
      // transform, each item is converted as it is drawn.
      const [x0, y0] = at(run.points[0]!);
      ctx.moveTo(x0, y0);
      for (const q of run.points.slice(1)) {
        const [qx, qy] = at(q);
        ctx.lineTo(qx, qy);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const l of scene.landmarks) {
      const [x, y] = at(l.px);
      const predicted = scene.predicted[l.id];
      if (predicted !== undefined) {
        // The residual, drawn at true length: a long leader is a landmark to doubt.
        const [qx, qy] = at(predicted);
        ctx.strokeStyle = l.suspect ? PALETTE.warning : PALETTE.accent;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(qx, qy);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const r = l.selected ? 8 : 6;
      const ink = l.suspect ? PALETTE.warning : PALETTE.accent;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = l.hollow === true ? PALETTE.background : ink;
      ctx.fill();
      ctx.lineWidth = l.selected ? 3 : 1.5;
      ctx.strokeStyle = l.hollow === true ? ink : PALETTE.textHalo;
      ctx.stroke();
      ctx.lineWidth = 1;

      ctx.fillStyle = PALETTE.textHalo;
      ctx.fillRect(x + 9, y + 1, ctx.measureText(l.id).width + 4, 15);
      ctx.fillStyle = l.suspect ? PALETTE.warning : PALETTE.text;
      ctx.fillText(l.id, x + 11, y + 9);
    }
  }

  function drawLoupe(): void {
    // With no image the loupe still magnifies the draft: on a sheet with no plate it is the
    // only magnifier there is for putting a pin on a point.
    if (cursor === null) return;
    const r = container.getBoundingClientRect();
    const box = { x: r.width - LOUPE_SIZE - 12, y: r.height - LOUPE_SIZE - 12 };
    const centre = toImage(cursor.x, cursor.y);

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, LOUPE_SIZE, LOUPE_SIZE);
    ctx.clip();
    ctx.fillStyle = PALETTE.background;
    ctx.fill();
    drawScene({
      scale: LOUPE_SCALE,
      tx: box.x + LOUPE_SIZE / 2 - centre[0] * LOUPE_SCALE,
      ty: box.y + LOUPE_SIZE / 2 - centre[1] * LOUPE_SCALE,
    });
    // Crosshair at the exact pixel a click would take.
    ctx.strokeStyle = PALETTE.warning;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x + LOUPE_SIZE / 2, box.y);
    ctx.lineTo(box.x + LOUPE_SIZE / 2, box.y + LOUPE_SIZE);
    ctx.moveTo(box.x, box.y + LOUPE_SIZE / 2);
    ctx.lineTo(box.x + LOUPE_SIZE, box.y + LOUPE_SIZE / 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = PALETTE.pieceStroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, LOUPE_SIZE, LOUPE_SIZE);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${LOUPE_SCALE}x  ${Math.round(centre[0])}, ${Math.round(centre[1])}`, box.x + 6, box.y + 12);
  }

  function draw(): void {
    const r = container.getBoundingClientRect();
    ctx.fillStyle = PALETTE.background;
    ctx.fillRect(0, 0, r.width, r.height);
    drawScene(view);
    drawLoupe();
  }

  // -- input ---------------------------------------------------------------

  let press: { x: number; y: number; moved: number; tx: number; ty: number; grabbed: boolean } | null = null;

  // Pointer events rather than mouse ones, so a pen or a finger works the page the same way;
  // `touch-action: none` keeps the browser from scrolling under a drag.
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    // The right button counts as alt: what alt does on this page is name a point, and the right
    // button has nothing else to do here.
    const grabbed = handlers.onGrab?.(toImage(e.clientX, e.clientY), e.altKey || e.button === 2) ?? false;
    press = { x: e.clientX, y: e.clientY, moved: 0, tx: view.tx, ty: view.ty, grabbed };
  });

  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    cursor = { x: e.clientX, y: e.clientY };
    if (press !== null) {
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      press.moved = Math.max(press.moved, Math.hypot(dx, dy));
      if (press.grabbed) handlers.onDrag?.(toImage(e.clientX, e.clientY));
      else if (press.moved > DRAG_SLOP) view = { ...view, tx: press.tx + dx, ty: press.ty + dy };
    }
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    handlers.onHover(inside ? toImage(e.clientX, e.clientY) : null);
    if (inside || press !== null) draw();
  });

  window.addEventListener('pointerup', (e) => {
    if (press === null) return;
    const wasClick = press.moved <= DRAG_SLOP;
    const grabbed = press.grabbed;
    press = null;
    if (grabbed) {
      handlers.onDrop?.(!wasClick);
      return;
    }
    // A right click on the bare paper is not a click on it.
    if (!wasClick || e.button === 2) return;
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    const [x, y] = toImage(e.clientX, e.clientY);
    const px: [number, number] = [Math.round(x), Math.round(y)];
    if (e.shiftKey) handlers.onPickNearest(px);
    else handlers.onPlace(px);
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const wheel = readWheel(e);
    if (wheel.pinch) {
      // A pinch, which browsers report as a ctrl-wheel — and a physical ctrl-scroll, which
      // is the same gesture on a mouse.
      zoomAbout(e.clientX, e.clientY, wheel.zoom);
    } else {
      // Two fingers dragged: pan, with page scrolling's own sign.
      view = { scale: view.scale, tx: view.tx - wheel.x, ty: view.ty - wheel.y };
      draw();
    }
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  new ResizeObserver(resize).observe(container);
  resize();

  return {
    setScene(next: PlateScene): void {
      const first = scene.image === null && next.image !== null;
      scene = next;
      if (first) fitToWindow();
      else draw();
    },
    fitToWindow,
    centreOn,
    zoomBy(factor: number): void {
      const r = canvas.getBoundingClientRect();
      zoomAbout(r.left + r.width / 2, r.top + r.height / 2, factor);
    },
    get scale(): number {
      return view.scale;
    },
  };
}
