/**
 * App shell: the one place that owns mutable state.
 *
 * Everything below this file is pure or DOM-only — `geom` and `model` are
 * pure functions over immutable data, `view/render.ts` is a dumb projection of
 * (scene, viewport, overlay), and a `Tool` is a state machine that is *handed*
 * events. This module holds the three things that actually change over time —
 * the scene, the viewport, and the active tool — and is the only listener
 * registrar in the codebase.
 *
 * Two details in here are load-bearing and easy to get wrong:
 *
 *  1. **Pointer capture is set on pointerdown.** A measure drag that leaves
 *     the canvas must still deliver its `pointerup`, otherwise the tool stays
 *     armed and the next click keeps dragging.
 *
 *  2. **`pointermove` is forwarded with no button pressed.** The inspect
 *     tool's hover feedback is published from hover moves; gating moves on a
 *     pressed button would silently delete it.
 *
 * Screen space is the SVG element's CSS pixel box. The renderer never sets
 * `width` / `height` / `viewBox`, so an SVG with no `viewBox` has user units
 * equal to CSS pixels — which is exactly what `Viewport` assumes. A
 * `ResizeObserver` keeps `vp.width` / `vp.height` equal to that box; if it
 * drifts, every hit test drifts with it.
 */

import { bbox } from '../geom/path';
import type { Path, Point } from '../geom/types';
import type { Annotation, Piece, Scene } from '../model/types';
import { alignToGrain, annotationsOf, sceneOf, spreadAnnotations, spreadApart, worldPath } from '../model/scene';
import { ghostFor, type JoinGhost } from '../model/joinPreview';
import type { Overlay } from '../view/overlay';
import { draftPrintInput, printSheets, type Paper } from '../view/printSheets';
import { Renderer, type PlateOverlay } from '../view/render';
import type { ScreenPoint, Viewport } from '../view/types';
import {
  createViewport,
  fitToContent,
  panBy,
  readWheel,
  resize,
  screenToWorld,
  turnBy,
  zoomAt,
} from '../view/viewport';
import { createMeasureTool } from '../tools/measure';
import { createInspectTool, type InspectTarget } from '../tools/inspect';
import type { Tool, ToolContext, ToolName } from '../tools/types';
import { createStatusBar, createToolbar } from './toolbar';
import { createDraftPanel } from './draftPanel';
import { createFiguresPanel } from './figuresPanel';
import { createHeldPanel, type HeldView } from './heldPanel';
import { createSheetPanel } from './sheetPanel';
import { readSheet, sheetFileName, type MeasureSheet } from '../draft/measureSheet';
import { alteration, describeMove } from '../draft/alteration';
import { createInspectorPanel } from './inspectorPanel';
import { createPlatePanel } from './platePanel';
import { formatLength, formatWorldLength, setDisplayUnit, setWorldUnit } from '../units';
import { DRAFT_MODULES, getDraftModule } from '../draft/modules';
import { draftInHash, setDraftInHash, variationInHash } from '../pages';
import { createOneOffPanel } from './oneOffPanel';
import { oneOffModule } from '../draft/oneOff/module';
import { baseOf } from '../draft/oneOff/bases';
import { STYLES } from '../draft/oneOff/styles';
import type { Variation } from '../draft/oneOff/variation';
import type { DraftedPoint, DraftModule } from '../draft/registry';
import { SEAM_LABEL, type JoinDef, type JoinName, type Joins } from '../draft/joins';
import { grainlineRun } from '../draft/annotations';
import type { JoinOption } from './toolbar';

export type { ToolName } from '../tools/types';

export interface App {
  /** Tear down every listener and detach the DOM this app built. */
  dispose(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Empty margin around the content when fitting, in screen pixels. */
const FIT_PADDING_PX = 40;

/**
 * The view state the viewer was last in, remembered per tab.
 *
 * This is what stops a Vite hot reload — which is a full page load — from
 * yanking the view back to its defaults while a draft file is being edited.
 * All of it is *where you were looking*, not document state: it does not
 * belong in the `Scene`, and it goes when the tab does. Every field is
 * optional in storage and falls back to its default here, so a stale or
 * garbled blob is ignored rather than thrown on — a reload is exactly when
 * a draft may have just been renamed.
 *
 * Deliberately absent: which draft is open, which lives in the URL hash where
 * it can be kept and shared (`pages.ts#draftInHash`); zoom/pan (`redraft`
 * refits on every measure edit, and a reload should not preserve more than a
 * live edit does), the join selection and the plate's hand placement (both
 * reset in-session too), and the measures themselves (document state). The
 * turn survives because `fitAll` carries it through.
 */
/** The draft the URL names — `/#mtoc-morning-coat` — or the first one in the registry. */
function draftKeyInUrl(): string {
  return draftInHash(location.hash, DRAFT_MODULES.map((m) => m.key), DRAFT_MODULES[0]!.key);
}

/**
 * The draft the URL names, with its one-off document when it carries one
 * (`pages.ts#variationInHash`). A document that will not build falls back to its base, and
 * says why — the URL is the one place a document arrives from outside the program.
 */
function moduleInUrl(): { module: DraftModule<any>; doc: Variation | null; problems: string[] } {
  const base = getDraftModule(draftKeyInUrl());
  const raw = variationInHash(location.hash) as Variation | null;
  if (raw === null) return { module: base, doc: null, problems: [] };
  const doc: Variation = { ...raw, base: base.key };
  const built = oneOffModule(doc);
  if (built.module === undefined) return { module: base, doc: null, problems: built.problems };
  return { module: built.module, doc, problems: [] };
}

/** The dev server's one-off endpoints — `scripts/oneOff.mjs`. Rejects with the server's sentence. */
async function oneOffApi(action: 'save' | 'ask', body: unknown): Promise<unknown> {
  const res = await fetch(`/__oneoff/${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = (await res.json()) as { error?: string };
  if (!res.ok || json.error) throw new Error(json.error ?? `${action}: HTTP ${res.status}`);
  return json;
}

interface PersistedUi {
  readonly tool: ToolName;
  readonly construction: boolean;
  readonly comb: boolean;
  readonly sewing: boolean;
  readonly spread: boolean;
  readonly grain: boolean;
  readonly plate: boolean;
  readonly turns: number;
  readonly plateOverlay: boolean;
  readonly plateOpacity: number;
}

const UI_KEY = 've:ui';

function readUi(): PersistedUi {
  let raw: unknown = null;
  try {
    raw = JSON.parse(sessionStorage.getItem(UI_KEY) ?? 'null');
  } catch {
    // A garbled blob reads as no blob.
  }
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const bool = (v: unknown, dflt: boolean): boolean => (typeof v === 'boolean' ? v : dflt);
  return {
    tool: r.tool === 'inspect' ? 'inspect' : 'measure',
    construction: bool(r.construction, true),
    comb: bool(r.comb, false),
    sewing: bool(r.sewing, true),
    spread: bool(r.spread, false),
    grain: bool(r.grain, false),
    plate: bool(r.plate, false),
    turns: typeof r.turns === 'number' && Number.isInteger(r.turns) ? ((r.turns % 4) + 4) % 4 : 0,
    plateOverlay: bool(r.plateOverlay, false),
    plateOpacity:
      typeof r.plateOpacity === 'number' && Number.isFinite(r.plateOpacity)
        ? Math.min(1, Math.max(0.1, r.plateOpacity))
        : 0.5,
  };
}

export function createApp(root: HTMLElement): App {
  // -- DOM ------------------------------------------------------------------

  const canvas = document.createElement('div');
  canvas.className = 've-canvas';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 've-svg');
  canvas.append(svg);

  const ui = readUi();

  const statusBar = createStatusBar();
  const toolbar = createToolbar(
    // The picker groups by book — two books can name a draft the same thing,
    // and the picker is what the drafts are verified through.
    DRAFT_MODULES.map((m) => ({
      key: m.key,
      name: `${m.name} — ${m.source.at}`,
      note: m.note,
      group: m.source.bookTitle,
    })),
    {
      setTool,
      fit: fitAll,
      loadSample,
      setShowConstruction,
      setShowComb,
      setShowSewingLines,
      setSpread,
      setGrain,
      setShowPlate,
      turnView,
      toggleJoin,
      print,
    },
    {
      construction: ui.construction,
      comb: ui.comb,
      sewing: ui.sewing,
      spread: ui.spread,
      grain: ui.grain,
      plate: ui.plate,
    },
  );

  /**
   * The draft the measurements panel drives.
   *
   * **Not a constant.** It follows whichever sample is loaded, because a panel
   * hard-wired to one draft can only edit that one. Pinned to Normal Trousers, say,
   * changing a measure while looking at the Corpulent draft redrafts it as a Normal
   * one — and the Corpulent draft's own example measures, whose whole point is a
   * waist that has caught up with the seat, are rejected by Normal's validator
   * before they can be drawn.
   */
  const opened = moduleInUrl();
  let currentModule: DraftModule<any> = opened.module;
  /** The one-off document on screen, if the draft is one; what the URL and Save carry. */
  let currentDoc: Variation | null = opened.doc;
  let measures = { ...currentModule.exampleMeasures };

  /**
   * Custom measures remembered per draft, so flipping to the book's example
   * and back does not lose what was typed. In memory only — like the rest of
   * the panel state it is where you were looking, not document state.
   */
  const customMeasures = new Map<string, any>();

  const draftPanel = createDraftPanel(
    currentModule.fields,
    measures,
    {
      redraft(next, custom) {
        measures = next;
        if (custom) customMeasures.set(currentModule.key, next);
        redraft();
      },
      unitChanged(unit) {
        // The readouts that print raw world lengths — the measure tool and
        // the cursor — follow the display unit too. See `units.ts`.
        setDisplayUnit(unit);
        schedule();
      },
    },
    currentModule.units ?? 'in',
  );
  /**
   * The shape figures this draft declared, under the measures. Moving one redrafts, so a
   * bow is judged against the plate rather than by editing a constant and re-rendering —
   * `figuresPanel.ts` has the argument. It rides in the measures sidebar rather than
   * taking a toolbar toggle of its own: it is part of reading the draft, not a tool.
   */
  const figuresPanel = createFiguresPanel({
    tuningChanged() {
      redraft(false);
    },
  });
  /**
   * A pattern held for altering, and the panel that lists what moved since. Held in the
   * drafted layout; dropped when another draft loads, since point ids carry nothing
   * across drafts.
   */
  let held: {
    readonly measures: Record<string, number>;
    readonly tuning: string;
    readonly points: readonly DraftedPoint[];
    readonly pieces: readonly Piece[];
  } | null = null;
  const heldPanel = createHeldPanel({
    hold() {
      held = { measures: { ...measures }, tuning: JSON.stringify(figuresPanel.tuning()), ...lastDrafted };
      showHeld();
    },
    letGo() {
      held = null;
      showHeld();
    },
    select(id) {
      const i = inspectTargets.findIndex((t) => t.label === id);
      if (i >= 0) showInspected(i);
    },
  });
  draftPanel.element.append(heldPanel.element, figuresPanel.element);

  /** The customer at the head of the measures, and their sheet saved and opened as a file. */
  const sheetPanel = createSheetPanel({
    save(head) {
      const sheet: MeasureSheet = {
        kind: 'measure-sheet',
        version: 1,
        customer: head.customer,
        taken: head.taken,
        draft: currentDoc?.base ?? currentModule.key,
        ...(currentDoc === null ? {} : { doc: currentDoc }),
        units: currentModule.units ?? 'in',
        measures: { ...measures },
        figures: { ...figuresPanel.tuning() },
        notes: head.notes,
      };
      download(new Blob([JSON.stringify(sheet, null, 2) + '\n'], { type: 'application/json' }), sheetFileName(sheet));
    },
    open(text) {
      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        ctx.setStatus('Not opened: the file is not JSON');
        return;
      }
      const lookup = (s: MeasureSheet): DraftModule<any> | undefined =>
        s.doc === undefined ? DRAFT_MODULES.find((m) => m.key === s.draft) : oneOffModule(s.doc).module;
      const read = readSheet(raw, lookup);
      if (!read.ok) {
        ctx.setStatus(`Not opened: ${read.problems.join('; ')}`);
        return;
      }
      showModule(lookup(read.sheet)!, read.sheet.doc ?? null);
      figuresPanel.setTuning(read.sheet.figures);
      draftPanel.setCustom(read.measures);
      sheetPanel.fill(read.sheet);
      const who = read.sheet.customer === '' ? 'the sheet' : read.sheet.customer;
      ctx.setStatus([`Opened ${who}, measured ${read.sheet.taken || 'on no date'}`, ...read.warnings].join('; '));
    },
  });
  draftPanel.element.prepend(sheetPanel.element);
  /**
   * The one-off panel, under the figures: ask in words, read the document, apply it. A
   * document applied here becomes the draft on screen, the way the picker's choice does,
   * and goes into the URL beside its base's key.
   */
  const oneOffPanel = createOneOffPanel({
    apply(doc) {
      const built = oneOffModule(doc);
      if (built.module === undefined) return built.problems;
      try {
        showModule(built.module, doc);
      } catch (e) {
        return [`the document will not draw: ${(e as Error).message}`];
      }
      return [];
    },
    save: (slug, doc) => oneOffApi('save', { slug, doc }).then((r) => `written ${(r as { written: string }).written} — it is in the picker after a reload`),
    ask: (prompt, doc) => oneOffApi('ask', { prompt, doc }).then((r) => (r as { doc: Variation }).doc),
  });
  draftPanel.element.append(oneOffPanel.element);
  const stylesFor = (key: string): string[] => {
    const base = baseOf(key);
    return base === undefined ? [] : Object.entries(STYLES).filter(([, f]) => f.family === base.family).map(([k]) => k);
  };
  const oneOffPanelShow = (): void => {
    const baseKey = currentDoc?.base ?? currentModule.key;
    oneOffPanel.element.hidden = baseOf(baseKey) === undefined;
    oneOffPanel.setDraft(baseKey, currentDoc, stylesFor(baseKey));
  };
  oneOffPanelShow();
  figuresPanel.setDraft({
    ...(currentModule.figures ? { figures: currentModule.figures } : {}),
    ...(currentModule.drawn ? { drawn: currentModule.drawn } : {}),
    ...(currentModule.open ? { open: currentModule.open } : {}),
    units: currentModule.units ?? 'in',
  });

  setWorldUnit(currentModule.units ?? 'in');
  setDisplayUnit(currentModule.units ?? 'in');

  /**
   * The Inspect panel. Created here so the tool built below can close over it, and
   * appended into a stage beside the canvas rather than straight into the app grid —
   * `.ve-app`'s own comment warns that an extra child lands in the `1fr` row and squeezes
   * the canvas to nothing.
   *
   * A real column rather than a panel floating over the canvas, because a floating one
   * would break **Fit**: the svg would keep its full width, so Fit would fit the pattern
   * into a box a third of which the panel is sitting on top of — precisely the failure
   * Fit exists to prevent. With a column, the `ResizeObserver` below re-syncs the
   * viewport and `resize()` keeps the old centre centred, so nothing jumps.
   */
  const inspectorPanel = createInspectorPanel({ select: (i) => showInspected(i) });
  inspectorPanel.element.hidden = ui.tool !== 'inspect';

  /**
   * The plate laid under the pieces, when the panel's overlay is on and the
   * plate has a frame. Hidden while Spread is on — spread moves the pieces
   * off the book's layout, and an overlay under scattered pieces is a lie.
   */
  let plateOverlay: PlateOverlay | null = null;

  /**
   * The overlay's hand placement, in world units on top of the frame.
   * Alt-drag lays the plate, Alt-double-click puts it back on its frame — for
   * the plates that draw a genuinely different garment (the sleeve), where
   * where the plate sits is the tailor's judgment, not a fit's. The offset is
   * shown in the status bar so a good placement can be read off and recorded.
   */
  let plateNudge = { x: 0, y: 0 };
  /** Hand scaling on top of the frame, 1 = the frame's own scale. Alt-wheel. */
  let plateScale = 1;
  let plateDragFrom: ScreenPoint | null = null;

  /** The status line for a hand-laid plate: what to record in the frame file. */
  function platePlacementStatus(): string {
    const scalePart = plateScale === 1 ? '' : `, scaled ×${plateScale.toFixed(3)}`;
    return `plate laid ${formatWorldLength(plateNudge.x)}, ${formatWorldLength(plateNudge.y)} off its frame${scalePart}`;
  }

  /** The book's own plate beside the draft — toggled from the toolbar. */
  const platePanel = createPlatePanel(
    {
      overlayChanged(next) {
        // Unchanged means nothing to redraw — and the panel emits its initial
        // null during construction, before the raf state below exists.
        if (next === plateOverlay) return;
        plateOverlay = next;
        schedule();
      },
    },
    { overlayOn: ui.plateOverlay, opacity: ui.plateOpacity },
  );
  platePanel.element.hidden = !ui.plate;
  platePanel.setDraft(currentModule.source.plate, currentModule.source.at, currentModule.source.plateUnframed);

  const stage = document.createElement('div');
  stage.className = 've-stage';
  stage.append(canvas, platePanel.element, draftPanel.element, inspectorPanel.element);

  root.classList.add('ve-app');
  root.append(toolbar.element, stage, statusBar.element);

  const renderer = new Renderer(svg);

  // -- state ----------------------------------------------------------------

  /** Whether draught construction lines are drawn. View state, not part of the `Scene`. */
  let showConstruction = ui.construction;

  /**
   * Whether the curvature comb is drawn. Also view state: it says nothing
   * about the pattern, only about what is being looked at.
   */
  let showComb = ui.comb;

  /**
   * Whether to draw each piece's sewing line. On by default: it is part of the
   * pattern rather than an instrument laid over it, and a piece drawn without it
   * is only half of what a cutter reads.
   */
  let showSewingLines = ui.sewing;

  /**
   * Whether pieces are laid side by side instead of drafted over one another.
   * Off is the book's own layout; on is for reading each outline whole. Not
   * merely view state: toggling rebuilds the scene, so the pieces really are
   * where they appear and every tool agrees with the eye.
   */
  let spreadOn = ui.spread;

  /**
   * Whether the pieces are laid out on the grain rather than as drafted: each
   * turned about its own grainline until that line runs plumb, then laid apart
   * (`model/scene.ts#alignToGrain`). Like Spread it rebuilds the scene, so the
   * pieces really are where they appear; unlike Spread it turns them, so it
   * takes over from Spread while it is on.
   */
  let grainOn = ui.grain;

  /**
   * The grainlines of the draft on screen, by piece label, world space — what
   * the layout above turns each piece about. Empty for every draft whose book
   * marks no grain, which is all but the Müller jacket chapter's three.
   */
  let currentGrainlines: Readonly<Record<string, readonly [Point, Point]>> = {};

  /**
   * The joins the current draft offers to view flattened (inseam / side
   * seam), and which of them the user has turned on. Both are view state,
   * same as `showConstruction`; neither survives loading a draft with no
   * such join.
   */
  let currentJoins: Joins = {};
  /** The measures object `currentJoins` was built for — replaced, never mutated, on edit. */
  let joinsFor: unknown = null;
  let activeJoins = new Set<JoinName>();

  /**
   * Each drafted piece's sewing line, by label, in that piece's own local space
   * — see `DraftOutput.sewingLines`. View state like `currentJoins`: it belongs
   * to the draft on screen, not to the `Scene`.
   */
  let currentSewingLines: Readonly<Record<string, Path>> = {};

  /**
   * The drafted points behind whatever is on screen, and the same points as world-space
   * hit targets for the Inspect tool.
   *
   * View state in the same category as `currentJoins` and `currentSewingLines`, and held
   * here for the same reason: they belong to **the draft on screen**, not to the `Scene`.
   * Set from the same call that built the picture, so the two cannot drift.
   *
   * Only the world-space targets are kept here; the panel holds the `DraftedPoint`s it
   * was given, so there is no second copy to fall out of step with this one.
   */
  let inspectTargets: readonly InspectTarget[] = [];

  /** The points and pieces of the pattern on screen, in the drafted layout: what Hold keeps. */
  let lastDrafted: { readonly points: readonly DraftedPoint[]; readonly pieces: readonly Piece[] } = { points: [], pieces: [] };

  // Empty until the startup `redraft()` below the wiring — `redraft` is the
  // ONLY place a scene is built, startup included.
  let scene: Scene = sceneOf([]);

  // The remembered turn survives startup because `fitAll` fits around it.
  let vp: Viewport = { ...createViewport(1, 1), turns: ui.turns };
  let overlay: Overlay | null = null;
  let status: string | null = null;
  let cursorWorld: Point | null = null;

  const tools: Record<ToolName, Tool> = {
    measure: createMeasureTool(),
    // Supplied with closures rather than reading a `ToolContext` member, so nothing under
    // `tools/` gains a dependency on `draft/`. The tool knows positions and labels; the
    // mapping back to an instruction is this file's business.
    inspect: createInspectTool({
      // Empty when the marks are hidden, so you can only inspect what you can see. The
      // tool turns that into "turn on Construction" rather than a silent nothing.
      targets: () => (showConstruction ? inspectTargets : []),
      onPick: (i) => inspectorPanel.show(i),
      marksShown: () => showConstruction,
    }),
  };
  let activeName: ToolName = ui.tool;

  /** Set while a middle-drag or space-drag is panning, so tools see none of it. */
  let panFrom: ScreenPoint | null = null;
  let spaceHeld = false;

  let hasFitted = false;
  let frame = 0;

  // -- tool context ---------------------------------------------------------

  const ctx: ToolContext = {
    get viewport(): Viewport {
      return vp;
    },
    setOverlay(o) {
      overlay = o;
      schedule();
    },
    setStatus(message) {
      status = message;
      schedule();
    },
  };

  /**
   * The one place pieces become the scene on screen, so Spread cannot be
   * forgotten by one caller: the drafted layout goes in, and the current
   * toggle decides whether it is shown stacked or laid apart.
   */
  function install(pieces: readonly Piece[], annotations: readonly Annotation[]): void {
    if (grainOn && Object.keys(currentGrainlines).length > 0) {
      // Every other annotation is world-space and stays where it was drafted, so a
      // turned piece would carry marks belonging to where it used to lie. The
      // grainlines are the ones this layout knows how to move, so they are the ones
      // it draws — the rest come back with the toggle.
      const laid = alignToGrain(pieces, currentGrainlines);
      scene = sceneOf(
        laid.pieces,
        laid.grainlines.flatMap(([foot, head]) =>
          grainlineRun(foot, head).map(([a, b]): Annotation => ({ kind: 'guide', a, b, role: 'marking' })),
        ),
      );
    } else {
      scene = spreadOn
        ? sceneOf(spreadApart(pieces), spreadAnnotations(pieces, annotations))
        : sceneOf(pieces, annotations);
    }
    schedule();
  }

  // -- rendering ------------------------------------------------------------

  function schedule(): void {
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }

  /**
   * Ghosts for every join the user has turned on that the current draft
   * actually offers. Recomputed every frame, not cached: a ghost is only
   * correct relative to wherever its `onto`/`moving` pieces sit *right now* —
   * stacked, or laid apart by Spread.
   */
  function joinGhosts(scene: Scene): JoinGhost[] {
    const ghosts: JoinGhost[] = [];
    for (const name of activeJoins) {
      const def = currentJoins[name];
      if (def === undefined) continue;
      const ghost = ghostFor(
        scene,
        name,
        def,
        showSewingLines ? currentSewingLines[def.moving.pieceLabel] : undefined,
      );
      if (ghost !== null) ghosts.push(ghost);
    }
    return ghosts;
  }

  /**
   * The join checkboxes the current draft has earned: one per join it actually
   * declares, worded from the join's own record — which pieces it holds
   * together, and which edge crosses the stitching. Memoised on the `Joins`
   * reference, which only changes when a sample loads or redrafts.
   */
  let joinOptionsFor: Joins | null = null;
  let joinOptionsList: readonly JoinOption[] = [];
  function joinOptions(): readonly JoinOption[] {
    if (currentJoins === joinOptionsFor) return joinOptionsList;
    joinOptionsFor = currentJoins;
    joinOptionsList = (Object.entries(currentJoins) as [JoinName, JoinDef][]).map(([name, def]) => {
      const seam = SEAM_LABEL[name];
      const pieces =
        def.onto.pieceLabel === def.moving.pieceLabel
          ? `the ${def.onto.pieceLabel} sewn to its own mirror image`
          : `the ${def.moving.pieceLabel} sewn to the ${def.onto.pieceLabel}`;
      return {
        name,
        label: `Join: ${seam}`,
        hint: `View ${pieces} along the ${seam} and laid open flat — ${def.crossingEdge}`,
      };
    });
    return joinOptionsList;
  }

  /**
   * The held pattern's outlines, dashed under the redraft. Not while Spread or Grain is
   * on: those lay each draft out by its own size, so the two would not share a frame.
   */
  function heldGhosts(): JoinGhost[] {
    if (held === null || spreadOn || grainOn) return [];
    return held.pieces.map((p) => ({ key: `held:${p.id}`, path: p.path, transform: p.transform, stitch: null, net: null }));
  }

  /** What moved since the pattern was held, into the panel. */
  function showHeld(): void {
    if (held === null) {
      heldPanel.update(null);
      schedule();
      return;
    }
    const unit = currentModule.units ?? 'in';
    // Under this a move does not show at the readout's sixteenth of an inch or tenth of a cm.
    const least = unit === 'cm' ? 0.05 : 1 / 32;
    const was = held.measures;
    const changed = currentModule.fields
      .filter((f) => was[f.key] !== measures[f.key])
      .map((f) => `${f.label} ${formatLength(was[f.key]!, unit)} → ${formatLength(measures[f.key], unit)}`);
    if (held.tuning !== JSON.stringify(figuresPanel.tuning())) changed.push('figures moved');
    const a = alteration(held.points, lastDrafted.points, least);
    const view: HeldView = {
      changed,
      rows: a.moved.map((m) => ({ id: m.id, part: m.part, words: describeMove(m, least, formatWorldLength) })),
      still: a.still,
      added: a.added,
      gone: a.gone,
    };
    heldPanel.update(view);
    schedule();
  }

  function draw(): void {
    renderer.render(
      scene,
      vp,
      overlay,
      showConstruction,
      showComb,
      [...joinGhosts(scene), ...heldGhosts()],
      showSewingLines ? currentSewingLines : {},
      spreadOn || grainOn || plateOverlay === null
        ? null
        : { ...plateOverlay, nudge: plateNudge, handScale: plateScale },
    );
    toolbar.update({
      activeTool: activeName,
      sampleKey: currentModule.key,
      joins: joinOptions(),
      activeJoins,
    });
    statusBar.update({
      toolName: activeName,
      cursor: cursorWorld,
      message: status,
    });
  }

  // -- viewport -------------------------------------------------------------

  /** The SVG's CSS pixel box. `getBoundingClientRect` rather than `clientWidth` so a fractional layout size is not truncated. */
  function canvasSize(): { width: number; height: number } {
    const rect = svg.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }

  function syncViewportSize(): void {
    const { width, height } = canvasSize();
    if (width <= 0 || height <= 0) return;
    if (width === vp.width && height === vp.height) return;
    vp = resize(vp, width, height);
    schedule();
  }

  /**
   * World-space bounding box of every piece.
   *
   * `geom.bbox` is a *local* box, so each piece goes through `worldPath` first
   * — a moved or mirrored piece would otherwise be fitted at the position it
   * has never occupied.
   */
  function contentBbox(scene: Scene): { min: Point; max: Point } | null {
    let box: { min: Point; max: Point } | null = null;
    const grow = (b: { min: Point; max: Point }): void => {
      box =
        box === null
          ? b
          : {
              min: { x: Math.min(box.min.x, b.min.x), y: Math.min(box.min.y, b.min.y) },
              max: { x: Math.max(box.max.x, b.max.x), y: Math.max(box.max.y, b.max.y) },
            };
    };

    for (const piece of scene.pieces) grow(bbox(worldPath(piece)));

    // Annotations count as content: a construction line can stand clear of
    // every piece, and Fit should not crop it.
    for (const a of annotationsOf(scene)) {
      const pts = a.kind === 'guide' ? [a.a, a.b] : [a.at];
      for (const p of pts) grow({ min: p, max: p });
    }

    return box;
  }

  function fitAll(): void {
    const { width, height } = canvasSize();
    if (width <= 0 || height <= 0) return;
    const box = contentBbox(scene);
    // Fit around the turn that is already in force, rather than resetting it:
    // pressing Fit while looking along a leg should keep looking along it.
    vp =
      box === null
        ? { ...createViewport(width, height), turns: vp.turns }
        : fitToContent(box, width, height, FIT_PADDING_PX, vp.turns);
    schedule();
  }

  // -- tools ----------------------------------------------------------------

  function setTool(name: ToolName): void {
    if (name === activeName) return;
    // Cancel the *outgoing* tool before the new one is installed, or an
    // in-flight gesture survives the switch invisibly.
    cancelActiveTool();
    activeName = name;
    // The panel is dead weight in measure mode, and taking the column away gives
    // the canvas its width back. The ResizeObserver re-syncs the viewport either way.
    inspectorPanel.element.hidden = name !== 'inspect';
    ctx.setOverlay(null);
    ctx.setStatus(null);
  }

  function cancelActiveTool(): void {
    tools[activeName]!.onCancel(ctx);
    schedule();
  }

  /**
   * Point drafting space at world space: one y-negation, applied here so that nothing
   * under `tools/` or `view/` ever has to know drafting space exists.
   *
   * The same flip `draft/annotations.ts#toWorld` applies to the marks, which is why the
   * ring lands on the dot.
   */
  function applyPoints(points: readonly DraftedPoint[], name: string, sourceAt: string): void {
    inspectTargets = points.map((p) => ({ at: { x: p.at.x, y: -p.at.y }, label: p.id }));
    inspectorPanel.setDraft(name, sourceAt, points);
  }

  /** Show a point in the panel AND ring it on the canvas — the list and the canvas agree. */
  function showInspected(index: number | null): void {
    inspectorPanel.show(index);
    const target = index === null ? undefined : inspectTargets[index];
    overlay = target === undefined ? null : { kind: 'inspectPick', at: target.at, label: target.label };
    status = target === undefined ? null : `point ${target.label}`;
    schedule();
  }

  /**
   * Re-draft from the current module and measures and show the result — the
   * only place a scene is built, startup and the sample picker included.
   *
   * The view is refitted, because a change of measure can move the pattern
   * well outside the old frame. Refusing an invalid set rather than drafting
   * it keeps the last good pattern on screen. A shape-figure nudge is the
   * exception (`refit: false`): it moves a seam by fractions of an inch, and
   * the whole point of the slider is judging that seam zoomed in — refitting
   * would throw away exactly the view being judged from.
   */
  function redraft(refit = true): void {
    const problems = currentModule.validate(measures);
    draftPanel.update(measures, problems);
    if (problems.length > 0) {
      ctx.setStatus(problems[0] ?? null);
      return;
    }
    cancelActiveTool();
    figuresPanel.update(measures);
    // A draft throws where a construction cannot be met at these measures (a curve
    // asked for a tangent and a depth that no curve has). The last good pattern stays,
    // as for an invalid set, and the status says so: left unsaid, the old pattern on
    // screen reads as the new one.
    let drafted: ReturnType<typeof currentModule.draft>;
    let points: readonly DraftedPoint[];
    let joins = currentJoins;
    let grainlines: typeof currentGrainlines;
    try {
      drafted = currentModule.draft(measures, figuresPanel.tuning());
      points = currentModule.points(measures);
      // Joins take the measures and not the tuning, so a slider nudge cannot move them;
      // rebuilding them per nudge was half of every redraft, all of it thrown away.
      if (joinsFor !== measures) joins = currentModule.joins?.(measures) ?? {};
      grainlines = currentModule.grainlines?.(measures) ?? {};
    } catch (e) {
      ctx.setStatus(`Not drafted at these measures, the pattern shown is the last that was: ${(e as Error).message}`);
      return;
    }
    currentJoins = joins;
    joinsFor = measures;
    currentSewingLines = drafted.sewingLines ?? {};
    currentGrainlines = grainlines;
    applyPoints(points, currentModule.name, currentModule.source.at);
    lastDrafted = { points, pieces: drafted.pieces };
    showHeld();
    activeJoins = new Set();
    install(drafted.pieces, drafted.annotations);
    if (refit) fitAll();
    ctx.setStatus(null);
  }

  /**
   * Lay the pieces side by side, or put them back in the drafted overlay.
   *
   * Redrafts rather than sliding whatever is on screen: the drafted layout is
   * the one place the overlay is known, so "off" has somewhere exact to
   * return to. Edited measures survive.
   */
  function setSpread(on: boolean): void {
    spreadOn = on;
    redraft();
  }

  /**
   * Lay the pieces out on the grain, or put them back where the book drafts them.
   *
   * Redrafts for the same reason Spread does: the drafted layout is the one place
   * every piece's position is known, so "off" has somewhere exact to return to.
   */
  function setGrain(on: boolean): void {
    grainOn = on;
    redraft();
  }

  /**
   * Turn a join's flattened view on or off. View state, same category as
   * `setShowConstruction` — see `activeJoins`' own comment.
   */
  function toggleJoin(name: JoinName): void {
    const next = new Set(activeJoins);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    activeJoins = next;
    schedule();
  }

  /**
   * Turn the view by a quarter, keeping the zoom.
   *
   * Purely a view change: the pieces are untouched, and a redraft keeps it.
   * Turning the *pattern* would be a different feature and a worse answer to
   * "let me look at it sideways".
   */
  function turnView(delta: number): void {
    vp = turnBy(vp, delta);
    schedule();
  }

  /**
   * Download the draft full size (`view/printSheets.ts`), at the measures and figures on
   * screen, in the drafted layout whatever Spread or Grain shows.
   */
  function print(paper: Paper): void {
    if (currentModule.validate(measures).length > 0) return;
    let pdf: Uint8Array;
    // The customer's name goes on every sheet, as it is written on every piece of a paper pattern.
    const who = sheetPanel.head().customer;
    try {
      const input = draftPrintInput(currentModule, measures, figuresPanel.tuning());
      pdf = printSheets(who === '' ? input : { ...input, title: `${who}: ${input.title}` }, paper).pdf;
    } catch (e) {
      ctx.setStatus(`Not printed: ${(e as Error).message}`);
      return;
    }
    download(new Blob([pdf], { type: 'application/pdf' }), `${currentModule.key}-${paper}.pdf`);
  }

  function download(blob: Blob, name: string): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function setShowComb(show: boolean): void {
    showComb = show;
    schedule();
  }

  function setShowSewingLines(show: boolean): void {
    showSewingLines = show;
    schedule();
  }

  /** Show or hide the plate column. View state, same category as `showConstruction`. */
  function setShowPlate(show: boolean): void {
    platePanel.element.hidden = !show;
  }

  function setShowConstruction(show: boolean): void {
    showConstruction = show;
    schedule();
  }

  /**
   * Switch the picker to another draft: the panel takes that draft's own
   * worked example — each example is the figure its book page is written for,
   * and one draft's measures would often fail another's validator — and the
   * scene rebuilds through `redraft`.
   *
   * The one door every draft change goes through, startup included, so it is
   * where the URL is told which draft this is.
   */
  function loadSample(key: string): void {
    showModule(getDraftModule(key), null);
  }

  /** The one door for a change of draft — the picker's, the URL's and the one-off panel's. */
  function showModule(mod: DraftModule<any>, doc: Variation | null): void {
    setDraftInHash(doc?.base ?? mod.key, doc);
    if (mod.key !== currentModule.key) {
      held = null;
      currentModule = mod;
      currentDoc = doc;
      oneOffPanelShow();
      measures = { ...mod.exampleMeasures };
      draftPanel.setDraft(
        mod.fields,
        mod.exampleMeasures,
        mod.units ?? 'in',
        mod.chartSuggestions !== false,
        customMeasures.get(mod.key),
      );
      // The readouts that print raw world lengths — the measure tool and the
      // cursor — follow the draft's unit too. See `units.ts`.
      setWorldUnit(mod.units ?? 'in');
      setDisplayUnit(mod.units ?? 'in');
      platePanel.setDraft(mod.source.plate, mod.source.at, mod.source.plateUnframed);
      figuresPanel.setDraft({
        ...(mod.figures ? { figures: mod.figures } : {}),
        ...(mod.drawn ? { drawn: mod.drawn } : {}),
        ...(mod.open ? { open: mod.open } : {}),
        units: mod.units ?? 'in',
      });
      plateNudge = { x: 0, y: 0 };
      plateScale = 1;
    }
    redraft();
  }

  // -- pointer routing ------------------------------------------------------

  /** Event coordinates as CSS pixels relative to the SVG's own box. */
  function toScreen(ev: PointerEvent | WheelEvent): ScreenPoint {
    const rect = svg.getBoundingClientRect();
    return { sx: ev.clientX - rect.left, sy: ev.clientY - rect.top };
  }

  function onPointerDown(ev: PointerEvent): void {
    const p = toScreen(ev);
    // Capture first, unconditionally: a drag that ends outside the window must
    // still deliver pointerup, whether it is a tool gesture or a pan.
    svg.setPointerCapture(ev.pointerId);

    if (ev.button === 1 || spaceHeld) {
      panFrom = p;
      ev.preventDefault();
      return;
    }
    if (ev.button !== 0) return;

    // Alt-drag lays the plate overlay by hand; see `plateNudge`.
    if (ev.altKey && plateOverlay !== null && !spreadOn && !grainOn) {
      plateDragFrom = p;
      ev.preventDefault();
      return;
    }

    ev.preventDefault();
    tools[activeName]!.onPointerDown(p, ctx);
  }

  function onPointerMove(ev: PointerEvent): void {
    const p = toScreen(ev);
    cursorWorld = screenToWorld(vp, p);

    if (panFrom !== null) {
      vp = panBy(vp, p.sx - panFrom.sx, p.sy - panFrom.sy);
      panFrom = p;
      schedule();
      return;
    }

    if (plateDragFrom !== null) {
      const a = screenToWorld(vp, plateDragFrom);
      const b = screenToWorld(vp, p);
      plateNudge = { x: plateNudge.x + b.x - a.x, y: plateNudge.y + b.y - a.y };
      plateDragFrom = p;
      ctx.setStatus(platePlacementStatus());
      schedule();
      return;
    }

    // Deliberately not gated on a pressed button: the inspect tool's hover
    // feedback is published from hover moves.
    tools[activeName]!.onPointerMove(p, ctx);
    schedule();
  }

  function onPointerUp(ev: PointerEvent): void {
    const p = toScreen(ev);
    if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId);

    if (panFrom !== null) {
      panFrom = null;
      return;
    }
    if (plateDragFrom !== null) {
      plateDragFrom = null;
      return;
    }
    if (ev.button !== 0) return;
    tools[activeName]!.onPointerUp(p, ctx);
  }

  function onPointerCancel(ev: PointerEvent): void {
    if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId);
    panFrom = null;
    plateDragFrom = null;
    cancelActiveTool();
  }

  /**
   * Clear the cursor readout when the pointer really leaves. While a capture
   * is active the browser also fires boundary events for a pointer that is
   * merely dragging outside the element, and that is not a departure.
   */
  function onPointerLeave(ev: PointerEvent): void {
    if (panFrom !== null || svg.hasPointerCapture(ev.pointerId)) return;
    cursorWorld = null;
    schedule();
  }

  function onWheel(ev: WheelEvent): void {
    ev.preventDefault();
    const wheel = readWheel(ev);

    if (ev.altKey && plateOverlay !== null && !spreadOn && !grainOn) {
      // Alt-wheel scales the hand-laid plate about the FRAME'S ORIGIN — the
      // drafting origin, where the frames anchor (the sleeve's is point 0's
      // dot). Anchor the origin by dragging first, then scale: the anchored
      // point stays put while the rest grows onto or off the draft.
      plateScale = Math.min(2, Math.max(0.5, plateScale * wheel.zoom));
      ctx.setStatus(platePlacementStatus());
    } else if (wheel.pinch) {
      // Pinch gesture (or physical Ctrl+scroll) — browsers report both this way.
      vp = zoomAt(vp, toScreen(ev), wheel.zoom);
    } else {
      // Two-finger scroll — pan, following the same sign convention as page scrolling.
      vp = panBy(vp, -wheel.x, -wheel.y);
    }
    schedule();
  }

  /** Middle-click would otherwise open the browser's autoscroll widget. */
  function onAuxClick(ev: MouseEvent): void {
    if (ev.button === 1) ev.preventDefault();
  }

  function onContextMenu(ev: MouseEvent): void {
    ev.preventDefault();
  }

  // -- keyboard -------------------------------------------------------------

  /** True when the keystroke belongs to a text field rather than the canvas. */
  function isTyping(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable) return true;
    return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
  }

  function onKeyDown(ev: KeyboardEvent): void {
    if (isTyping(ev.target)) return;

    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;

    switch (ev.key) {
      case 'Escape':
        cancelActiveTool();
        return;
      case ' ':
        if (!spaceHeld) {
          spaceHeld = true;
          canvas.classList.add('is-panning');
        }
        ev.preventDefault();
        return;
      default:
        break;
    }

    switch (ev.key.toLowerCase()) {
      case 'm':
        setTool('measure');
        break;
      case 'i':
        setTool('inspect');
        break;
      case 'f':
        fitAll();
        break;
      case 'r':
        turnView(ev.shiftKey ? -1 : 1);
        break;
      default:
        break;
    }
  }

  function onKeyUp(ev: KeyboardEvent): void {
    if (ev.key !== ' ') return;
    spaceHeld = false;
    canvas.classList.remove('is-panning');
  }

  /** A lost window focus must not leave the canvas stuck in space-pan mode. */
  function onBlur(): void {
    spaceHeld = false;
    canvas.classList.remove('is-panning');
  }

  // -- wiring ---------------------------------------------------------------

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', onPointerCancel);
  svg.addEventListener('pointerleave', onPointerLeave);
  // Non-passive: a zoom must be able to cancel the page's own scroll.
  svg.addEventListener('wheel', onWheel, { passive: false });
  // Alt-double-click puts a hand-laid plate back on its frame.
  svg.addEventListener('dblclick', (ev) => {
    if (!ev.altKey || plateOverlay === null) return;
    plateNudge = { x: 0, y: 0 };
    plateScale = 1;
    ctx.setStatus(null);
    schedule();
  });
  svg.addEventListener('auxclick', onAuxClick);
  svg.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  /**
   * Written once, on the way out — `pagehide` fires on every navigation,
   * a Vite reload included, and a sessionStorage write is synchronous. One
   * writer reading live state means nothing to keep in step during the
   * session. See `PersistedUi` for what is remembered and what is not.
   */
  function saveUi(): void {
    const plate = platePanel.uiState();
    const state: PersistedUi = {
      tool: activeName,
      construction: showConstruction,
      comb: showComb,
      sewing: showSewingLines,
      spread: spreadOn,
      grain: grainOn,
      plate: !platePanel.element.hidden,
      turns: vp.turns,
      plateOverlay: plate.overlayOn,
      plateOpacity: plate.opacity,
    };
    sessionStorage.setItem(UI_KEY, JSON.stringify(state));
  }
  window.addEventListener('pagehide', saveUi);

  // A hash typed in, or arrived at from another page's link. `setDraftInHash` replaces the
  // entry rather than adding one, so this never fires for the page's own writing.
  window.addEventListener('hashchange', () => {
    const next = moduleInUrl();
    if (next.problems.length > 0) ctx.setStatus(`the one-off in the URL will not build: ${next.problems[0]}`);
    showModule(next.module, next.doc);
  });

  const observer = new ResizeObserver(() => {
    syncViewportSize();
    // The first observation is the first time the element has a real size, so
    // it is also the earliest moment "fit to the viewport" means anything.
    if (!hasFitted && vp.width > 1 && vp.height > 1) {
      hasFitted = true;
      fitAll();
    }
  });
  observer.observe(svg);

  syncViewportSize();
  // Opened with no hash, or one naming a draft that has been renamed away: the URL is made to
  // say which draft this actually is, so it can be kept and shared from the moment it comes up.
  setDraftInHash(currentDoc?.base ?? currentModule.key, currentDoc);
  if (opened.problems.length > 0) ctx.setStatus(`the one-off in the URL will not build: ${opened.problems[0]}`);
  redraft();
  if (!hasFitted && vp.width > 1 && vp.height > 1) {
    hasFitted = true;
    fitAll();
  }
  draw();

  return {
    dispose(): void {
      observer.disconnect();
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointercancel', onPointerCancel);
      svg.removeEventListener('pointerleave', onPointerLeave);
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('auxclick', onAuxClick);
      svg.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', saveUi);
      if (frame !== 0) cancelAnimationFrame(frame);
      renderer.dispose();
      toolbar.element.remove();
      canvas.remove();
      statusBar.element.remove();
      root.classList.remove('ve-app');
    },
  };
}
