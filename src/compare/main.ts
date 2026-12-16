/// <reference types="vite/client" />
/**
 * The compare view: every trouser draft's **joined-up seat seam**, on one body, drawn
 * over one another — and the instruments for judging the shape.
 *
 * The seat seam is one curve — `draft/seatSeam.ts` has the argument — running from the
 * back waist, through the fork, up to the fly waist, and each draft cuts it at the fork
 * to give each piece its half. `seatSeamOf` puts it back together. Nothing else in the
 * repo draws it whole, and it is the one run that decides whether a pair of trousers
 * sits.
 *
 * What is normalized before the curves are laid over one another, and nothing else is:
 * the fork goes to the origin (the crotch line is what the books agree about),
 * centimeters become inches, and the German block's mirrored page layout is turned to
 * face the same way. All three are `seatSeamOf`'s doing and are argued there.
 *
 * The **rise differs between the systems and is meant to**: Müller is a contemporary
 * fit sitting below the anatomical waist, where the English drafts put the trouser
 * waist at the anatomical waist. That is why the curves are registered at the fork and
 * the difference is read upward from it.
 *
 * Three instruments, because a seam is judged by more than its outline:
 *
 *  - **the comb** (`geom/comb.ts`), which shows an unfair curve as a kink or a step in
 *    the spine long before the outline does. `worstCurvatureJump` is the number behind
 *    it, printed in the legend;
 *  - **zoom and pan**, because the fault is at the fork and the run is a yard long;
 *  - **sliders on the declared figures** — and only the figures a draft *decided*, never
 *    one its book printed. Each says whether it was read or guessed. See `SeamFigure`.
 */

import { PALETTE } from '../view/render';
import { readWheel } from '../view/viewport';
import { runLength } from '../geom/arclen';
import { curvatureCombRuns, worstCurvatureJump, type Quill } from '../geom/comb';
import { bbox, toSvgD } from '../geom/path';
import type { Path, Point } from '../geom/types';
import type { SeamTuning } from '../draft/seatSeam';
import { formatInches } from '../units';
import { COMMON, ENTRIES, ONE_BODY, seatSeamOf, type Entry } from '../draft/trouserCatalog';
import { RULER_CAVEAT, RULER_LENGTH_CM, RULER_SOURCE, placedRuler } from './ruler';
import { flyKnots, flyShaperRun, shaperResidual, type FlyRun } from './flyShaper';
import {
  BACK_REACH_CM,
  FLY_REACH_CM,
  crotchRuns,
  laidShaper,
  type LaidShaper,
} from './seatShaper';
import './style.css';
import { pageNav } from '../pages';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * One colour per draft, grouped by book: CPG warm, MTOC blue, First Course green,
 * Müller violet. Grouping the hues means a curve's book can be read off the drawing
 * before its name is looked up in the legend, which is most of what is being asked of
 * the picture.
 */
const COLOURS = [
  '#b4232a', '#d2691e', '#8a3324',
  '#1d5f85', '#3f88ad', '#6fa8c4',
  '#2e6b3e', '#5a9a54', '#8fb45c',
  '#5b3f93', '#7d5fbd', '#a184d6', '#c0a8e6',
];

/**
 * The comb, scaled for this picture rather than for the editor's.
 *
 * `comb.ts`'s defaults are drawn against a pattern piece a yard across; here the whole
 * frame is about 17in and the fork's curvature is the tightest thing in it, so the
 * default gain throws quills clear over the seam and the instrument hides what it is
 * for. A third of the gain and a shorter clip keeps the spine readable at the fork,
 * which is the place being judged.
 */
const COMB = { spacing: 0.15, gain: 2.5, maxLength: 2.5 } as const;

/** How the four German drafts get their measures. */
type MullerFigure = 'one-body' | 'own-chart';

interface Frame {
  readonly min: Point;
  readonly max: Point;
}

interface Curve {
  readonly entry: Entry;
  readonly colour: string;
  readonly path: Path;
  readonly d: string;
  /** The seam's own length, waist to waist over the fork, in inches. */
  readonly rise: number;
  /** Where the two ends stand above the crotch line. */
  readonly backTop: number;
  readonly flyTop: number;
  /** The comb, in runs, so no spine bridges a ruled stretch. */
  readonly comb: Quill[][];
  /** The worst curvature step within a run — the number behind "is that spine smooth". */
  readonly jump: number;
  /** The fly half's own construction points: the fork, the knots, where the straight begins. */
  readonly fly: FlyRun;
  /** The p.19 ruler laid across this draft's own crotch run, both halves. */
  readonly crotch: LaidShaper;
}

const state = {
  mode: 'overlay' as 'overlay' | 'grid',
  mullerFigure: 'one-body' as MullerFigure,
  hidden: new Set<string>(),
  showComb: false,
  /** Null means "fit to what is shown"; anything else is where the view has been dragged. */
  frame: null as Frame | null,
  /** Slider positions, by draft name then figure key. Empty = the committed reading. */
  tuning: {} as Record<string, Record<string, number>>,
  /** The p.19 ruler: shown or not, and how it is placed — scaled and swung about the fork. */
  ruler: false,
  rulerScale: 1,
  rulerSwing: 0,
  /**
   * Which shaper is laid on the drafts, if any.
   *
   * `fly` is the swept clothoid, fork to hipline, on the fly alone; `crotch` is Müller's
   * p.19 drawn seam used as the ruler across the whole crotch run, over the seat and up
   * the fly both. They answer the same question at different widths.
   */
  shaper: 'off' as 'off' | 'fly' | 'crotch',
  // The one shape that passes within an eighth of an inch of every English draft's own
  // point on the fly, found by sweeping both numbers against all nine at once.
  k0: 0.65,
  k1: 1.35,
  /** How much of the p.19 ruler each half uses, in centimeters of ruler from its fork. */
  backReach: BACK_REACH_CM,
  flyReach: FLY_REACH_CM,
};

function measuresFor(e: Entry, m: MullerFigure): any {
  return e.family === 'muller' && m === 'own-chart' ? COMMON.muller : ONE_BODY[e.family];
}

/** The committed reading, one object, so a draft with no slider moved keeps its identity across redraws. */
const UNTUNED: SeamTuning = {};

/**
 * What each draft's curve was last built from, and the curve. A redraw for a checkbox or
 * a pan builds nothing; a slider rebuilds the one draft whose tuning object changed.
 */
const LAST_CURVE = new Map<string, { measures: unknown; tuning: SeamTuning; backReach: number; flyReach: number; curve: Curve }>();

function curves(): Curve[] {
  return ENTRIES.map((entry, i) => {
    const measures = measuresFor(entry, state.mullerFigure);
    const tuning: SeamTuning = state.tuning[entry.name] ?? UNTUNED;
    const last = LAST_CURVE.get(entry.name);
    if (last !== undefined && last.measures === measures && last.tuning === tuning && last.backReach === state.backReach && last.flyReach === state.flyReach) {
      return last.curve;
    }
    const curve = curveOf(entry, i, measures, tuning);
    LAST_CURVE.set(entry.name, { measures, tuning, backReach: state.backReach, flyReach: state.flyReach, curve });
    return curve;
  });
}

function curveOf(entry: Entry, i: number, measures: any, tuning: SeamTuning): Curve {
  const path = seatSeamOf(entry, measures, tuning);
  const comb = curvatureCombRuns(path, COMB);
  return {
    entry,
    colour: COLOURS[i % COLOURS.length]!,
    path,
    // `toSvgD` always terminates with `Z`, which on an open run draws a chord from the
    // fly waist back to the back waist. Strip it: this is a seam, not a ring.
    d: toSvgD(path).replace(/\s*Z\s*$/, ''),
    rise: runLength(path.start, path.segments),
    backTop: path.start.y,
    flyTop: (path.segments[path.segments.length - 1]?.to ?? path.start).y,
    comb,
    jump: worstCurvatureJump(comb),
    fly: flyKnots(entry, measures, path, tuning),
    crotch: laidShaper(crotchRuns(entry, measures, path, tuning), state.backReach, state.flyReach),
  };
}

// ---------------------------------------------------------------------------
// DRAWING
// ---------------------------------------------------------------------------

function el<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** One frame for every cell, so the grid's cells are comparable and not each auto-fitted. */
function fitted(shown: readonly Curve[]): Frame {
  const boxes = shown.map((c) => bbox(c.path));
  const pad = 1;
  return {
    min: {
      x: Math.min(0, ...boxes.map((b) => b.min.x)) - pad,
      y: Math.min(0, ...boxes.map((b) => b.min.y)) - pad,
    },
    max: {
      x: Math.max(0, ...boxes.map((b) => b.max.x)) + pad,
      y: Math.max(0, ...boxes.map((b) => b.max.y)) + pad,
    },
  };
}

/**
 * An SVG in drafting space: y up, one user unit to the inch.
 *
 * The `scale(1, -1)` on the group is the only place the flip happens — everything drawn
 * inside is in the book's own orientation, so a coordinate read here reads the way the
 * draft table prints it. Strokes carry `vector-effect` so a curve is a line of constant
 * width whatever the frame's scale is.
 */
function stage(frame: Frame): { svg: SVGSVGElement; world: SVGGElement } {
  const w = frame.max.x - frame.min.x;
  const h = frame.max.y - frame.min.y;
  const svg = el('svg', {
    viewBox: `${frame.min.x} ${-frame.max.y} ${w} ${h}`,
    preserveAspectRatio: 'xMidYMid meet',
  });
  const world = el('g', { transform: 'scale(1, -1)' });

  // A one-inch grid, and the two lines the whole picture is registered on: the crotch
  // line and the centre of the fork.
  const grid = el('g', { class: 'cp-grid' });
  for (let x = Math.ceil(frame.min.x); x <= frame.max.x; x++) {
    grid.append(el('line', { x1: x, y1: frame.min.y, x2: x, y2: frame.max.y }));
  }
  for (let y = Math.ceil(frame.min.y); y <= frame.max.y; y++) {
    grid.append(el('line', { x1: frame.min.x, y1: y, x2: frame.max.x, y2: y }));
  }
  world.append(grid);

  const axes = el('g', { class: 'cp-axes' });
  axes.append(el('line', { x1: frame.min.x, y1: 0, x2: frame.max.x, y2: 0 }));
  axes.append(el('line', { x1: 0, y1: frame.min.y, x2: 0, y2: frame.max.y }));
  world.append(axes);

  svg.append(world);
  return { svg, world };
}

function drawn(c: Curve): SVGGElement {
  const group = el('g', {});

  if (state.showComb) {
    // Quills first, so the seam itself is never hidden under its own instrument.
    const teeth = el('g', { class: 'cp-comb', stroke: c.colour });
    for (const run of c.comb) {
      for (const q of run) {
        teeth.append(el('line', { x1: q.at.x, y1: q.at.y, x2: q.tip.x, y2: q.tip.y }));
      }
      // The spine, per run: a step in it is a step in curvature, and it must never
      // bridge a ruled stretch — which is why the comb comes back in runs.
      teeth.append(
        el('polyline', {
          class: 'cp-spine',
          points: run.map((q) => `${q.tip.x},${q.tip.y}`).join(' '),
          stroke: c.colour,
        }),
      );
    }
    group.append(teeth);
  }

  if (state.shaper === 'fly') {
    const run = flyShaperRun(c.fly, state.k0, state.k1);
    if (run !== null) {
      group.append(
        el('polyline', {
          class: 'cp-shaper',
          points: run.map((p) => `${p.x},${p.y}`).join(' '),
          stroke: c.colour,
        }),
      );
    }
    // The draft's own points on the fly, which the shaper is judged against.
    for (const k of c.fly.knots) {
      group.append(el('circle', { class: 'cp-knot', cx: k.x, cy: k.y, r: 0.09, fill: c.colour }));
    }
  }

  if (state.shaper === 'crotch') {
    // Both halves of the ruler as placed, and the two handovers it was placed to — the
    // only points in the picture that are the draft's rather than the drawing's.
    for (const half of [c.crotch.back, c.crotch.fly]) {
      group.append(
        el('polyline', {
          class: 'cp-shaper',
          points: half.map((p) => `${p.x},${p.y}`).join(' '),
          stroke: c.colour,
        }),
      );
      const end = half[half.length - 1]!;
      group.append(el('circle', { class: 'cp-knot', cx: end.x, cy: end.y, r: 0.09, fill: c.colour }));
    }
  }

  const path = el('path', { d: c.d, class: 'cp-seam', stroke: c.colour });
  const label = el('title', {});
  label.textContent = `${c.entry.name} — seam ${inches(c.rise)}, worst curvature step ${c.jump.toFixed(3)}/in`;
  path.append(label);
  group.append(path);
  return group;
}

/**
 * The hipline, on the fly side only.
 *
 * Where the girth is taken and where the J ends: MTOC p. 38 and First Course p. 7 take the
 * seat *"about 3in above the fork"*, and Müller's hipline is 1/10 of ½ Hg + 3 cm, which at
 * size 50 is 8.1 cm — 3.19in, the same height reached independently. Drawn from the fork
 * forward rather than across the whole frame, because it is the front the tailor reads it
 * against and a full-width rule would compete with the crotch line.
 *
 * One line per distinct height among the drafts on screen, so the two systems' hiplines
 * are seen to differ by the sixth of an inch they actually differ by, rather than averaged.
 */
function hiplines(shown: readonly Curve[], frame: Frame): SVGGElement {
  const group = el('g', { class: 'cp-hipline' });
  const heights = [...new Set(shown.map((c) => +c.fly.hipline.y.toFixed(3)))].filter((y) => y > 0).sort((a, b) => a - b);
  heights.forEach((y, i) => {
    group.append(el('line', { x1: 0, y1: y, x2: frame.max.x, y2: y }));
    // Staggered, because the two systems' hiplines are a sixth of an inch apart and their
    // labels would otherwise sit on top of each other.
    const label = el('text', {
      x: frame.max.x - 0.15,
      y: -(y + 0.12 + i * 0.5),
      'text-anchor': 'end',
      transform: 'scale(1,-1)',
    });
    label.textContent = `hipline ${formatInches(y, 16)}`;
    group.append(label);
  });
  return group;
}

/** The p.19 ruler as currently placed, drawn as an instrument rather than as a seam. */
function rulerPath(): SVGPathElement {
  const d = toSvgD(placedRuler(state.rulerScale, state.rulerSwing)).replace(/\s*Z\s*$/, '');
  const path = el('path', { d, class: 'cp-ruler' });
  const label = el('title', {});
  label.textContent = `${RULER_SOURCE} — ${RULER_LENGTH_CM} cm as drawn`;
  path.append(label);
  return path;
}

/**
 * The trackpad, answering exactly as the editor's canvas does: **two fingers pan, pinch
 * zooms about the pointer** — `view/viewport.ts#readWheel`, which every page reads a wheel
 * event through so that none can drift from the others. A viewer that answers a pinch differently from the one next to it is a viewer
 * the hand has to relearn.
 *
 * What is *not* shared is the `Viewport` itself: that type is a quarter turn, a scale
 * and a translate over the editor's y-down world, and this page is y-up with an SVG
 * that already carries the mapping. `getScreenCTM` gives the exact screen-to-drafting-
 * space transform including the letterboxing `preserveAspectRatio` adds, so the frame is
 * moved directly and there is no second copy of the view state to keep in step.
 *
 * Dragging pans too, which the editor also allows; on a trackpad it is the same gesture
 * with the fingers down.
 */
function makeNavigable(svg: SVGSVGElement, world: SVGGElement, redraw: () => void): void {
  const at = (ev: { clientX: number; clientY: number }): Point => {
    const ctm = world.getScreenCTM();
    if (ctm === null) return { x: 0, y: 0 };
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  /** A screen-pixel delta as a drafting-space one: the CTM's scale, without its shift. */
  const spanOf = (pxX: number, pxY: number): Point => {
    const ctm = world.getScreenCTM();
    if (ctm === null) return { x: 0, y: 0 };
    const inverse = ctm.inverse();
    const origin = new DOMPoint(0, 0).matrixTransform(inverse);
    const moved = new DOMPoint(pxX, pxY).matrixTransform(inverse);
    return { x: moved.x - origin.x, y: moved.y - origin.y };
  };

  const shifted = (frame: Frame, dx: number, dy: number): Frame => ({
    min: { x: frame.min.x + dx, y: frame.min.y + dy },
    max: { x: frame.max.x + dx, y: frame.max.y + dy },
  });

  svg.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const frame = state.frame;
      if (frame === null) return;

      const wheel = readWheel(ev);
      if (wheel.pinch) {
        // Pinch gesture (or physical Ctrl+scroll) — browsers report both this way.
        // The frame is the inverse of a zoom: magnifying shrinks what is framed, so the
        // reciprocal of the editor's factor keeps the two pinches turning the same way.
        const focus = at(ev);
        const k = 1 / wheel.zoom;
        state.frame = {
          min: { x: focus.x + (frame.min.x - focus.x) * k, y: focus.y + (frame.min.y - focus.y) * k },
          max: { x: focus.x + (frame.max.x - focus.x) * k, y: focus.y + (frame.max.y - focus.y) * k },
        };
      } else {
        // Two-finger scroll — pan. The frame moves *with* the fingers' scroll direction,
        // which is what makes the drawing move against them, as a page does.
        const span = spanOf(wheel.x, wheel.y);
        state.frame = shifted(frame, span.x, span.y);
      }
      redraw();
    },
    { passive: false },
  );

  svg.addEventListener('pointerdown', (ev) => {
    const from = at(ev);
    svg.setPointerCapture(ev.pointerId);
    const move = (m: PointerEvent): void => {
      const frame = state.frame;
      if (frame === null) return;
      // Where the grab point has moved to under the *current* frame, which is the shift
      // to undo. Recomputed each move, so a fast drag cannot drift.
      const now = at(m);
      state.frame = shifted(frame, from.x - now.x, from.y - now.y);
      redraw();
    };
    const up = (): void => {
      svg.removeEventListener('pointermove', move);
      svg.removeEventListener('pointerup', up);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
  });
}

function render(host: HTMLElement, all: readonly Curve[], redraw: () => void): void {
  const shown = all.filter((c) => !state.hidden.has(c.entry.name));
  host.replaceChildren();
  if (shown.length === 0) return;

  const frame = state.frame ?? fitted(shown);
  state.frame = frame;

  if (state.mode === 'overlay') {
    const { svg, world } = stage(frame);
    svg.classList.add('cp-stage');
    world.append(hiplines(shown, frame));
    if (state.ruler) world.append(rulerPath());
    for (const c of shown) world.append(drawn(c));
    makeNavigable(svg, world, redraw);
    host.append(svg);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'cp-cells';
  for (const c of shown) {
    const cell = document.createElement('figure');
    cell.className = 'cp-cell';
    // Every cell takes the SAME frame, so the curves are still to one scale and still
    // registered on the fork — the grid is the overlay pulled apart, not separately
    // fitted drawings.
    const { svg, world } = stage(frame);
    world.append(drawn(c));
    const caption = document.createElement('figcaption');
    caption.innerHTML = `<span class="cp-swatch" style="background:${c.colour}"></span>${c.entry.name}`;
    cell.append(svg, caption);
    grid.append(cell);
  }
  host.append(grid);
}

// ---------------------------------------------------------------------------
// THE PANEL
// ---------------------------------------------------------------------------

function inches(v: number): string {
  return formatInches(v, 8);
}

/** How far a draft's own fly points sit from the shaper as placed, in sixteenths. */
function residualText(c: Curve): string {
  const r = shaperResidual(c.fly, state.k0, state.k1);
  return r === null ? '—' : formatInches(r, 32);
}

/** The columns each shaper mode replaces the two end heights with. */
function shaperCells(c: Curve): string[] {
  if (state.shaper === 'fly') return [residualText(c)];
  if (state.shaper === 'crotch') {
    return [formatInches(c.crotch.backOff, 32), formatInches(c.crotch.flyOff, 32), c.crotch.twistDeg.toFixed(1)];
  }
  return [inches(c.backTop), inches(c.flyTop)];
}

function shaperHeadings(): string {
  if (state.shaper === 'fly') return '<th>off pts</th>';
  if (state.shaper === 'crotch') return '<th>back off</th><th>fly off</th><th>twist°</th>';
  return '<th>back</th><th>fly</th>';
}

function legend(all: readonly Curve[], onChange: () => void): HTMLElement {
  const table = document.createElement('table');
  table.className = 'cp-legend';
  table.innerHTML =
    '<thead><tr><th></th><th>draft</th><th>seam</th>' + shaperHeadings() + '<th>step</th></tr></thead>';
  const body = document.createElement('tbody');

  for (const c of all) {
    const row = document.createElement('tr');
    const on = !state.hidden.has(c.entry.name);
    row.className = on ? '' : 'is-off';

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = on;
    box.addEventListener('change', () => {
      if (box.checked) state.hidden.delete(c.entry.name);
      else state.hidden.add(c.entry.name);
      onChange();
    });

    const cells = [
      c.entry.name,
      inches(c.rise),
      ...shaperCells(c),
      c.jump.toFixed(2),
    ];
    const first = document.createElement('td');
    first.append(box);
    row.append(first);
    for (const [i, text] of cells.entries()) {
      const td = document.createElement('td');
      if (i === 0) {
        // Clicking the name works one draft at a time — the shape is settled per draft and
        // twelve other curves on top of the one being judged is not a way to judge it. The
        // checkboxes are still there for the comparisons.
        td.className = 'cp-solo';
        td.title = 'show only this one';
        td.addEventListener('click', () => {
          state.hidden = new Set(all.map((q) => q.entry.name).filter((n) => n !== c.entry.name));
          state.frame = null;
          onChange();
        });
        const swatch = document.createElement('span');
        swatch.className = 'cp-swatch';
        swatch.style.background = c.colour;
        td.append(swatch);
      }
      td.append(text);
      row.append(td);
    }
    body.append(row);
  }

  table.append(body);
  return table;
}

/**
 * A slider per declared figure, for the drafts currently shown.
 *
 * Each carries its `basis` on its face. A **guessed** figure is one the repo chose and
 * is what these sliders are for; a **read** one was measured off the book's own figure,
 * so moving it is arguing with the drawing — worth doing to see how much the shape
 * depends on the reading, not worth leaving moved without saying why.
 */
function figures(all: readonly Curve[], onChange: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'cp-figures';

  const shown = all.filter((c) => !state.hidden.has(c.entry.name) && c.entry.figures.length > 0);
  if (shown.length === 0) {
    const none = document.createElement('p');
    none.className = 'cp-note';
    none.textContent =
      'No figures to sweep in what is shown. A seat seam with none is one whose shape is entirely its point table’s — the books settle it.';
    wrap.append(none);
    return wrap;
  }

  for (const c of shown) {
    const block = document.createElement('section');
    block.className = 'cp-figblock';
    const head = document.createElement('h2');
    head.innerHTML = `<span class="cp-swatch" style="background:${c.colour}"></span>${c.entry.name}`;
    block.append(head);

    for (const f of c.entry.figures) {
      const held = state.tuning[c.entry.name]?.[f.key];
      const value = held ?? f.value;
      const moved = held !== undefined && held !== f.value;

      const row = document.createElement('div');
      row.className = 'cp-fig';

      const label = document.createElement('label');
      label.innerHTML =
        `<span class="cp-figname">${f.label}</span>` +
        `<span class="cp-basis is-${f.basis}">${f.basis}</span>` +
        `<b class="${moved ? 'is-moved' : ''}">${value.toFixed(f.unit === 'in' ? 3 : 2)}${f.unit}</b>`;

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(f.min);
      slider.max = String(f.max);
      slider.step = String(f.step);
      slider.value = String(value);
      slider.addEventListener('input', () => {
        // Replaced, never mutated: the seam built for a tuning is kept by that object's identity.
        state.tuning[c.entry.name] = { ...state.tuning[c.entry.name], [f.key]: Number(slider.value) };
        onChange();
      });

      const why = document.createElement('p');
      why.className = 'cp-why';
      why.textContent = f.why;

      row.append(label, slider, why);
      block.append(row);
    }

    if (state.tuning[c.entry.name] !== undefined) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'cp-reset';
      reset.textContent = 'back to the committed figures';
      reset.addEventListener('click', () => {
        delete state.tuning[c.entry.name];
        onChange();
      });
      block.append(reset);
    }

    wrap.append(block);
  }

  return wrap;
}

/**
 * Placing the ruler: a scale and a swing about the fork, and nothing that fits it.
 *
 * The tailor's account of how a shaper is used is that it is *placed* — laid to the fixed
 * points and moved around until the shape wanted can be drawn — so these are handles, not
 * a least-squares button. Scale because the German seam was drawn at a rise a third
 * shorter than the English ones; swing because a ruler is turned until the stretch being
 * judged lies along it.
 */
function rulerControls(onChange: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'cp-figblock';

  const rows: [string, number, number, number, number, (v: number) => void][] = [
    ['scale', 0.6, 1.8, 0.01, state.rulerScale, (v) => { state.rulerScale = v; }],
    ['swing°', -30, 30, 0.5, state.rulerSwing, (v) => { state.rulerSwing = v; }],
  ];
  for (const [label, min, max, step, value, set] of rows) {
    const row = document.createElement('div');
    row.className = 'cp-fig';
    const head = document.createElement('label');
    head.innerHTML = `<span class="cp-figname">${label}</span><b>${value.toFixed(2)}</b>`;
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(min); slider.max = String(max); slider.step = String(step);
    slider.value = String(value);
    slider.addEventListener('input', () => { set(Number(slider.value)); onChange(); });
    row.append(head, slider);
    wrap.append(row);
  }

  const why = document.createElement('p');
  why.className = 'cp-why';
  why.textContent = `${RULER_SOURCE}. ${RULER_LENGTH_CM} cm as drawn. ${RULER_CAVEAT}`;
  wrap.append(why);
  return wrap;
}

/**
 * The fly shaper's two numbers: the curvature it is set down with at the fork and the
 * curvature it is lifted at, where the centre front takes over.
 *
 * Both are dimensionless — curvature × the run's own length — so one setting is the same
 * shape on a draft whose fly is two inches and on one whose fly is six. That is what makes
 * a single ruler a fair thing to ask of every book at once.
 */
function shaperControls(onChange: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'cp-figblock';
  const rows: [string, string, number, (v: number) => void][] = [
    ['at the fork', 'k0', state.k0, (v) => { state.k0 = v; }],
    ['at the hipline', 'k1', state.k1, (v) => { state.k1 = v; }],
  ];
  for (const [label, key, value, set] of rows) {
    const row = document.createElement('div');
    row.className = 'cp-fig';
    const head = document.createElement('label');
    head.innerHTML = `<span class="cp-figname">${label}</span><span class="cp-basis">${key}</span><b>${value.toFixed(2)}</b>`;
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0'; slider.max = '4'; slider.step = '0.05';
    slider.value = String(value);
    slider.addEventListener('input', () => { set(Number(slider.value)); onChange(); });
    row.append(head, slider);
    wrap.append(row);
  }
  const why = document.createElement('p');
  why.className = 'cp-why';
  why.textContent =
    'One clothoid, laid from each draft\u2019s fork to where its own seam crosses the hipline — the two ' +
    'ends are the draft\u2019s, the shape between them is yours. “off pts” is how far that draft\u2019s own ' +
    'points on the fly sit from the ruler as placed. At 0.65 and 1.35 no English draft is more than an ' +
    'eighth of an inch off its own points. Müller states no point between fork and centre front, so it ' +
    'has none to be off by.';
  wrap.append(why);
  return wrap;
}

/**
 * The p.19 ruler's two handles: how much of it each half uses, in centimeters of ruler.
 *
 * Not a shape — the shape is the drawing's and is not adjustable here. What a cutter
 * chooses is *which stretch of the shaper to lay down*, and that is these two. The
 * defaults are where the drawn seam stops being straight at each end, which is a reading
 * off the trace; `seatShaper.ts` has the measurement.
 */
function crotchControls(onChange: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'cp-figblock';
  const rows: [string, number, (v: number) => void][] = [
    ['back of the fork', state.backReach, (v) => { state.backReach = v; }],
    ['fly side', state.flyReach, (v) => { state.flyReach = v; }],
  ];
  for (const [label, value, set] of rows) {
    const row = document.createElement('div');
    row.className = 'cp-fig';
    const head = document.createElement('label');
    head.innerHTML = `<span class="cp-figname">${label}</span><b>${value.toFixed(1)} cm</b>`;
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '2'; slider.max = '24'; slider.step = '0.2';
    slider.value = String(value);
    slider.addEventListener('input', () => { set(Number(slider.value)); onChange(); });
    row.append(head, slider);
    wrap.append(row);
  }
  const why = document.createElement('p');
  why.className = 'cp-why';
  why.textContent =
    'Müller p.19’s drawn seam, cut at its own fork and each half laid against the SAME LENGTH of the ' +
    'draft’s own seam — the same stretch of ruler against the same stretch of cloth. “back off” and ' +
    '“fly off” are how far that draft’s own run strays from the ruler over that stretch; “twist°” is how ' +
    'far the two halves had to be turned relative to each other to get there, which is the corner the ' +
    'ruler would leave at the fork. Müller’s own four come out near zero, which is what says the ' +
    'instrument works. The drawn seam is slackest AT the fork and tightest 11 cm behind it and 5 cm above ' +
    'it — the opposite of a spline pinned at the fork, which dumps its curvature there.';
  wrap.append(why);
  return wrap;
}

function switcher(
  options: readonly (readonly [string, string])[],
  current: string,
  onPick: (value: string) => void,
): HTMLElement {
  const group = document.createElement('div');
  group.className = 'cp-radio';
  for (const [value, label] of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.className = value === current ? 'is-on' : '';
    button.addEventListener('click', () => onPick(value));
    group.append(button);
  }
  return group;
}

function mount(root: HTMLElement): void {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(PALETTE)) {
    style.setProperty(`--ve-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value);
  }

  root.className = 'cp-app';
  const canvas = document.createElement('div');
  canvas.className = 'cp-canvas';
  const side = document.createElement('aside');
  side.className = 'cp-side';

  function draw(): void {
    const all = curves();
    render(canvas, all, draw);
    side.replaceChildren(pageNav('/compare.html'));

    const head = document.createElement('div');
    head.className = 'cp-head';
    head.innerHTML =
      '<h1>The seat seam, joined up</h1>' +
      '<p>Back waist &rarr; fork &rarr; fly waist, as one seam. Every trouser on one body ' +
      '(waist 32, seat 38, side 44, leg 31), registered on the <b>crotch line</b> and drawn in inches. ' +
      'Two fingers pan, pinch zooms — as in the editor. Dragging pans too.</p>';
    side.append(head);

    side.append(
      switcher([['overlay', 'Overlay'], ['grid', 'Grid']], state.mode, (v) => {
        state.mode = v as typeof state.mode;
        draw();
      }),
    );
    side.append(
      switcher(
        [['one-body', 'Müller: this body'], ['own-chart', 'Müller: its own size 50']],
        state.mullerFigure,
        (v) => {
          state.mullerFigure = v as MullerFigure;
          draw();
        },
      ),
    );
    side.append(
      switcher([['off', 'Seam only'], ['on', 'Curvature comb']], state.showComb ? 'on' : 'off', (v) => {
        state.showComb = v === 'on';
        draw();
      }),
    );
    side.append(
      switcher([['off', 'No ruler'], ['on', 'Müller p.19 ruler']], state.ruler ? 'on' : 'off', (v) => {
        state.ruler = v === 'on';
        draw();
      }),
    );
    if (state.ruler) side.append(rulerControls(draw));
    side.append(
      switcher(
        [['off', 'As drafted'], ['fly', 'One fly shaper'], ['crotch', 'p.19 across the fork']],
        state.shaper,
        (v) => {
          state.shaper = v as typeof state.shaper;
          draw();
        },
      ),
    );
    if (state.shaper === 'fly') side.append(shaperControls(draw));
    if (state.shaper === 'crotch') side.append(crotchControls(draw));

    const refit = document.createElement('button');
    refit.type = 'button';
    refit.className = 'cp-reset';
    refit.textContent = 'fit to what is shown';
    refit.addEventListener('click', () => {
      state.frame = null;
      draw();
    });
    side.append(refit);

    side.append(legend(all, draw));

    const note = document.createElement('p');
    note.className = 'cp-note';
    note.innerHTML =
      '<b>seam</b> is the whole run, waist to waist over the fork; <b>back</b> and <b>fly</b> are how far ' +
      'each end stands above the crotch line; <b>step</b> is the worst curvature jump inside a run, in 1/in — the number behind “is that spine smooth”, ' +
      'never compared across a ruled stretch.<br><br>' +
      'The German drafts take the English measures converted at 2.54, name for name — a convenience, not a ' +
      'claim the words mean the same thing. On this body their rise comes out longer than their own size-50 ' +
      'chart’s, because that system sits below the anatomical waist where the English drafts sit on it; the ' +
      'other switch above puts them back on their own chart. Their page layout is mirrored, and is turned ' +
      'here to face the same way as the English nine.';
    side.append(note);

    side.append(figures(all, draw));
  }

  root.append(canvas, side);
  draw();
}

const host = document.querySelector<HTMLDivElement>('#compare');
if (host === null) throw new Error('#compare container not found in compare.html');
mount(host);
