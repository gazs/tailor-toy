/// <reference types="vite/client" />
/**
 * Lay a tailor's shaper on a draft by hand, and get back which portion of it that is.
 *
 * ---------------------------------------------------------------------------
 * WHY THERE IS A HAND ON THIS AT ALL
 * ---------------------------------------------------------------------------
 * Drawing a seam with one of the tailor's shapers has been possible here for a while:
 * `curveStick.ts#placeOnStick` lays an arc-length interval of a shaper between two drafted
 * points by a similarity — slide, swing, one uniform scale, all three fixed by the two
 * points, nothing solved. What has been missing is the tailor's own way of *choosing* the
 * interval.
 *
 * The only thing that picks one today is `armholeRuler.ts#matchPortion`, and its own header
 * forbids drawing with it: *"that is a fitting, and the tailor has ruled that fitting is the
 * wrong model for placing a shaper."* The tailor's account is the opposite of a fit:
 *
 * > In reality, the shaper is placed to the fixed points, eg 11, 24, and moved around and
 * > rotated until the shape we are looking for can be drawn.
 *
 * That is what this page does, and it is the only thing it does. The shaper hangs off the
 * cursor, the keys swing it and size it and slide it along its own edge, and space locks a
 * portion in. A shape is built up out of several, because a shaper is put down more than once.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS THE TAILOR'S AND WHAT IS NOT
 * ---------------------------------------------------------------------------
 * The **placement** is, and nothing else. The frame is the plate's committed
 * `<image>-frame.json`, written off that plate's own construction grid, and this page only
 * reads it — a second copy of the fit is `docs/mistakes.md` §17 waiting to happen. Nothing
 * here fits anything, and there is no button that would.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS DRAWN, AND WHAT IS WRITTEN DOWN
 * ---------------------------------------------------------------------------
 * The heavy stretch on the screen is the shaper WHERE IT LIES — the laid outline itself,
 * between the two arcs the ends fall at. That is what a tailor is looking at when they move an
 * instrument over a draft, and it is the tailor's own ruling: *"the one that is over it"*.
 *
 * The call that gets written down is the other thing: `placeOnStick` pulls that same stretch
 * onto the two NAMED points, because a seam has to end on the points a draft can name and
 * `seams.ts` will not take a stretch ending nowhere. The two are one line once the shaper is on
 * the pins, and the readout carries the distance between them — `the call pulls it 0.118in onto
 * the points` — so what a paste would draw is never a silent difference from what was on the
 * screen. That figure is the one to watch: a page that drew one shape while recording another
 * quietly is `docs/mistakes.md` §58, and printing the gap is what keeps this side of it.
 *
 * The faint whole-shaper outline is drawn off the same placement, so the heavy stretch lies on
 * it by construction rather than by agreement.
 *
 * ---------------------------------------------------------------------------
 * WHAT COMES OUT
 * ---------------------------------------------------------------------------
 * A JSON beside the plate and, in the panel, the line to paste into a draft. Nothing is
 * wired into a draft automatically: a draft declares its own figures with a stated reading,
 * and a tool that edited them would have put itself inside the source of truth.
 */

import { createPlateView } from '../plate/plateView';
import { PALETTE } from '../view/render';
import { flatten, reverseRun } from '../geom/path';
import { closestOnPolyline } from '../geom/intersect';
import type { Path, Point } from '../geom/types';
import { loadStick, placeOnStick, stickFor, stickPointAt, stickSamples, type Stick } from '../draft/curveStick';
import { fairChain, type Fillet } from '../draft/shaperChain';
import { RULER_STICK } from '../draft/armholeRuler';
import { SEAT_STICK } from '../draft/seatStick';
import { REEFER_SCYE_STICK } from '../draft/tailorAndCutter/reeferScyeStick';
import { ENTRIES as COATS } from '../draft/coatCatalog';
import { laidSamples, nearestSample, reachOf, spanAcross, spanOf, touchingPoints, withinReach, type Hit, type Sample } from './touching';
import {
  besidePlate,
  type Stage,
  type StageRun,
  draftPicker,
  openStage,
  OPENABLE,
  saveBeside,
  stageRuns,
} from '../plate/draftStage';
import { frameFileFor, toDraft as stageToDraft, toPx as stageToPx, type PlateFrame } from '../view/plateFrame';
import { against, drawnLinesFor, type DrawnLine } from './drawnLines';
import { drawingFile, saveDrawing } from './drawing';
import { draftInHash, pageNav, setDraftInHash } from '../pages';
import { CM_PER_IN } from '../units';
import { forget, newTrail, redo as redoStep, remember, settle, undo as undoStep } from './history';
import type { DraftModule } from '../draft/registry';
import frontEdge from '../../docs/sources/shapers/front-edge/curve.json';
import '../plate/style.css';

for (const [name, value] of Object.entries(PALETTE)) {
  document.documentElement.style.setProperty(`--ve-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value);
}

/**
 * The shapers in `docs/sources/shapers/`, each as the `Stick` a draft would place.
 *
 * The armhole shaper is taken as `RULER_STICK` and not re-loaded from its JSON: that file
 * stores the run front end first and `armholeRuler.ts` reverses it, so an arc position only
 * means the same thing here as in a draft if it is the same object.
 *
 * `closed` says whether an interval may wrap: both long curves are one closed outline with
 * two working sides, where the armhole and front-edge shapers are open runs and past the end
 * is the end. `caps` are the stretches an interval must not cross — the tight end cap of a
 * stick is not a working edge. Both READMEs name them; the same figures are in
 * `scripts/side-seam-sweep.ts`.
 *
 * `printedFace` is which value of `flip` lays the shaper the way it is printed, and the two
 * shapers differ. The long curves and the front edge are loaded from files that store y UP,
 * which is the drafting space these are placed in, so `false` is the printed face. The
 * armhole shaper is not: `armholeRuler.ts` negates its y on the way in, so laying it
 * unflipped puts the underarm at the top — which is why the morning coat, the one draft
 * that draws with it, passes `true`. Starting a shaper on the wrong face is the sort of thing
 * a tailor spots in a second and a number never mentions.
 *
 * The **five lapel templates** are in the drawer too, at the end. They are not curve rulers —
 * each is a whole lapel's outline, three or four edges with two of them dead straight — and
 * which of their edges is laid on what is not settled on any of the five sheets
 * (`docs/sources/shapers/square-lapel-1/README.md` has the argument). They are here because
 * this page is where that gets settled: a portion laid by hand over the plate is the answer
 * the question wants, and a shaper that cannot be picked up cannot be tried.
 */
interface Shaper {
  readonly id: string;
  readonly label: string;
  readonly stick: Stick;
  readonly closed: boolean;
  readonly caps: readonly (readonly [number, number])[];
  /** The `flip` that lays this shaper the way it is printed. */
  readonly printedFace: boolean;
  /** How a draft would write this placement down, once it is chosen. */
  readonly call: 'placeRulerPortion' | 'placeStick' | 'placeSeatPortion' | 'placeReeferScyePortion' | null;
  /** A whole-lapel outline rather than a curve stick: kept behind a divider in the drawer, and no number key reaches it. */
  readonly lapel: boolean;
}

const SHAPERS: readonly Shaper[] = [
  {
    id: 'armhole',
    label: 'armhole shaper',
    stick: RULER_STICK,
    closed: false,
    caps: [],
    printedFace: true,
    call: 'placeRulerPortion',
    lapel: false,
  },
  {
    id: 'long-curve-1',
    label: 'Long Curve 1',
    stick: stickFor('long-curve-1'),
    closed: true,
    caps: [
      [0.9, 2.5],
      [29, 33],
    ],
    printedFace: false,
    call: 'placeStick',
    lapel: false,
  },
  {
    id: 'long-curve-2',
    label: 'Long Curve 2',
    stick: stickFor('long-curve-2'),
    closed: true,
    caps: [
      [53, 100],
      [0, 1.7],
      [26.2, 28],
    ],
    printedFace: false,
    call: 'placeStick',
    lapel: false,
  },
  // The caps are read off each shaper's own radius profile and are named in its README: a
  // stretch under about 2½in of radius, at an end, where the outline turns round rather
  // than draws. The long curves' were read by hand and are left as they were.
  {
    id: 'arm-curve',
    label: 'Arm Curve',
    stick: stickFor('arm-curve'),
    closed: true,
    caps: [
      [53.1, 2.6],
      [26.4, 29.6],
    ],
    printedFace: false,
    call: 'placeStick',
    lapel: false,
  },
  {
    id: 'collar-curve-1',
    label: 'Collar Curve 1',
    stick: stickFor('collar-curve-1'),
    closed: true,
    caps: [
      [4.7, 6.5],
      [19.2, 21.1],
    ],
    printedFace: false,
    call: 'placeStick',
    lapel: false,
  },
  {
    id: 'collar-curve-2',
    label: 'Collar Curve 2',
    stick: stickFor('collar-curve-2'),
    closed: true,
    caps: [
      [2.3, 5.0],
      [15.1, 17.0],
    ],
    printedFace: false,
    call: 'placeStick',
    lapel: false,
  },
  // No draft places this one yet, so there is no call to print for it.
  {
    id: 'front-edge',
    label: 'front edge',
    stick: loadStick(frontEdge.topEndFirst),
    closed: false,
    caps: [],
    printedFace: false,
    call: null,
    lapel: false,
  },
  // The one in the drawer that is not a printed template: a line printed in a book, traced. Its label
  // says so because the readout prints it every frame, and its scale means something
  // different from the other four's — `seatStick.ts` sets out both.
  {
    id: 'muller-seat-seam',
    label: 'Müller p.19 seat seam — a drawn line, not a printed template',
    stick: SEAT_STICK,
    closed: false,
    caps: [],
    printedFace: false,
    call: 'placeSeatPortion',
    lapel: false,
  },
  // The other drawn line: the 1938 reefer's front scye, off the one English plate that holds
  // its scale, read as the boundary of the hole's own interior. In the drawer to be laid
  // over an armhole beside the printed shaper — `reeferScyeStick.ts` says what its scale
  // means, and `placeReeferScyePortion` is how a draft lays a portion of it.
  {
    id: 'tc-reefer-front-scye',
    label: 'T&C 1938 reefer front scye — a drawn line, not a printed template',
    stick: REEFER_SCYE_STICK,
    closed: false,
    caps: [],
    printedFace: false,
    call: 'placeReeferScyePortion',
    lapel: false,
  },
  // The five lapel templates, last because they are the ones with a question on them. No
  // caps: their corners are corners, not the rounded ends a curve stick is capped with, and
  // an interval crossing one is a thing a tailor can see rather than be warned about.
  ...(
    [
      ['peak-lapel-1', 'Peak Lapel 1'],
      ['peak-lapel-2', 'Peak Lapel 2'],
      ['square-lapel-1', 'Square Lapel 1'],
      ['square-lapel-2', 'Square Lapel 2'],
      ['french-lapel', 'French Lapel'],
    ] as const
  ).map(([id, label]) => ({
    id,
    label: `${label} — a whole lapel, and which edge lies where is not settled`,
    stick: stickFor(id),
    closed: true,
    caps: [],
    printedFace: false,
    call: 'placeStick' as const,
    lapel: true,
  })),
];

/**
 * How strongly the plate starts out being drawn under the draft.
 *
 * Faint, and this page is the one that should be: on the picker the engraved ink is the
 * subject, here it is the ground a shaper is laid over and the drawing on top of it is what
 * is being judged. The plate at full strength buries a construction line under an engraving
 * of the same weight.
 *
 * On a slider rather than fixed, because the page is asked two different questions. Placing
 * a shaper wants the draft to read and the plate to stay out of the way; checking the portion
 * against the engraved line — which is how this page is calibrated — wants the ink back.
 */
const PLATE_OPACITY = 0.3;
/** The draft's construction lines, its pieces, the placed portion and a locked one, in that order of loudness. */
const GUIDE_WIDTH = 1;
const DRAFT_WIDTH = 2;
const PORTION_WIDTH = 4;
const LOCKED_WIDTH = 3.5;
/** The fillets, in a colour of their own: what is on the screen there is not the shaper's own edge. */
const FILLET_COLOUR = '#8a4fbd';
/**
 * The tailor's own drawn line, in a colour of its own again.
 *
 * It is neither shaper nor draft nor engraving but a fourth kind of thing — a statement of the
 * shape wanted — and mistaking it for any of the others would be mistaking the answer for the
 * question. Drawn under the shaper, because it is what the shaper is being laid against.
 */
const DRAWN_COLOUR = '#0f8f8f';
const DRAWN_WIDTH = 3;

/** How near a drafted point an end has to fall before it is that point. */
const SNAP_IN = 0.25;
/**
 * How much of each lay a fillet takes, either side of a join, to start with.
 *
 * A **guess**, and the only chosen figure this page has: no book states it, and a draft
 * that pastes a `fairChain` call has to declare it as its own with its own reasoning. On a
 * slider because the right amount is a judgement made with the plate in front of you — too
 * little and the corner survives as a tight spot, too much and the shaper stops drawing the
 * edge. Zero turns the fairing off, which is what a join landing on a drafted point wants.
 */
const TRIM_IN = 0.25;
/** The shortest stretch of shaper that is a stretch. Below this the similarity has no chord. */
const MIN_PORTION_IN = 0.3;
/**
 * How finely the laid shaper is sampled — for drawing it, and for asking which points it is on.
 *
 * A fifth of the snapping tolerance, so a point is caught wherever on the shaper it falls and
 * the arc position it is caught at is right to half a step. That is a fortieth of an inch of
 * shaper, well under the width of a pencil line, and the portion's ends are the drafted points
 * themselves in any case — the arc positions only say which stretch of shaper was used.
 */
const SAMPLE_IN = 0.05;
/** How near the drawn outline a press has to fall to take hold of the shaper, in screen pixels. */
const GRAB_PX = 14;
/** How big the ring round the point a finger is on is drawn, in screen pixels. */
const PIVOT_PX = 13;

/** One end of a portion: a drafted point, or a place on the paper that is not one. */
type Anchor = { readonly id: string; readonly at: Point } | { readonly at: Point };

interface Locked {
  readonly chain: string;
  readonly shaper: string;
  readonly from: number;
  readonly to: number;
  readonly flip: boolean;
  readonly a: Anchor;
  readonly b: Anchor;
  /** The size the two ends lay the shaper at, which they determine rather than choose. */
  readonly scale: number;
  /** The run as drawn, draft space, for the kink between one portion and the next. */
  readonly run: readonly Point[];
  /** The same run as the shaper's own cubics, which is what `fairChain` trims and blends. */
  readonly path: Path;
  /**
   * When this was locked, counting up.
   *
   * A chain grows from either end, so the newest lay is not the last of the array — it is
   * the last of these, which is what says the order they were put down in.
   */
  readonly seq: number;
  /** Which end of the chain it was laid on. */
  readonly end: ChainEnd;
  /**
   * How far this lay fell from the tailor's own drawn line, where one was being laid against.
   *
   * Taken at the moment of locking rather than at the moment of saving: the box may be moved
   * to another line afterwards, and a figure recomputed against a line this lay was never
   * judged by would be a number with nobody behind it.
   */
  readonly against?: { line: string; what: string; mean: number; worst: number; counted: number; of: number };
}

/**
 * Which end of the chain the shaper is growing from.
 *
 * Both ends of an edge are live at once: the middle of a scye is often the part a tailor is
 * surest of, and a chain that only ever grew forward could not be carried back past where
 * its first lay started.
 */
type ChainEnd = 'head' | 'tail';

/**
 * The edges a draft names for itself, armhole first.
 *
 * Off `coatCatalog.ts`, which is where what a coat IS lives: its armhole's edges in the
 * order they are walked, and the seams its pieces are sewn by. So the edge being drawn is
 * picked from the draft's own vocabulary rather than typed, and a chain is named the same
 * thing here as in `draft:anatomy` and the catalog's own `breaks`.
 *
 * Empty for a trouser — nothing in this repo names a trouser's edges as a list, and
 * offering a made-up one would be putting words in the books' mouths. Those get the box.
 */
function edgesOf(key: string): readonly string[] {
  const coat = COATS.find((c) => c.key === key);
  if (coat === undefined) return [];
  const edges = new Set<string>(coat.armhole);
  for (const p of coat.pairs) {
    edges.add(p.a);
    edges.add(p.b);
  }
  return [...edges];
}

/** What the edge picker offers when the draft's own list does not have the answer. */
const SOMETHING_ELSE = '— something else —';

/** The draft the URL names — `/shaper.html#mtoc-morning-coat` — or the first one there is. */
function draftInUrl(): DraftModule<unknown> {
  const key = draftInHash(location.hash, OPENABLE.map((m) => m.key), OPENABLE[0]!.key);
  return OPENABLE.find((m) => m.key === key) ?? OPENABLE[0]!;
}

const state = {
  module: draftInUrl(),
  frame: null as PlateFrame | null,
  image: null as HTMLImageElement | null,
  /** How big the made sheet is, where there is no image for the view to fit to. */
  extent: undefined as readonly [number, number] | undefined,
  /** The draft's own pieces and points, in plate pixels — recomputed only when it changes. */
  pieceRuns: [] as StageRun[],
  points: [] as { id: string; at: Point }[],
  shaper: 0,
  penAt: 2,
  cutAt: 7,
  pen: { x: 0, y: 0 } as Point,
  /**
   * Which gesture chooses the portion: laying to the pinned points, or walking the far cut
   * along the shaper with `w`/`s`. The box in the panel swaps them; `placement()` sets out both.
   */
  snapCut: true,
  /**
   * The drafted point a finger is on, which the shaper swings about instead of being carried.
   *
   * Set by pressing on a point the shaper is lying on, cleared by picking the shaper up anywhere
   * else. It is not a second copy of where the shaper is — that is `pen` and `penAt`, which the
   * finger sets — only which point those two came off, so the page can say and draw it.
   */
  pivot: null as string | null,
  /**
   * The points the run has to pass through, named before the shaper is laid against them.
   *
   * The portion is taken between them and no others, whether or not the shaper is on them yet:
   * `placeOnStick` puts a portion's ends on the two points it is given exactly, so what a pin
   * costs while the shaper is still off it is a realised scale further from 1 and a distance on
   * the readout to close up. Two are the ends; any pinned between them are the waypoints the run
   * is judged against. With fewer than two the span falls back to the points the shaper touches.
   */
  pins: [] as string[],
  /** Every line the tailor has clicked on this draft, off `clicked-*.json` beside its plate. */
  lines: [] as DrawnLine[],
  /** Which of them this edge is being drawn against, by file name. Empty for none. */
  against: '',
  /**
   * What the hand is doing: laying a shaper, or drawing a line by hand.
   *
   * The two were separate pages and separate commands, which meant two tabs on the same draft
   * and two chances for them to be different drafts. They are one job: draw the line the edge
   * should take, lay a shaper against it, read how far off it is.
   */
  mode: 'lay' as 'lay' | 'draw',
  /** The clicks of the line being drawn, in plate pixels, in the order they were put down. */
  clicks: [] as [number, number][],
  /** The tailor's own words for what is being drawn, which names the file. */
  what: 'the edge',
  swingDeg: 0,
  scale: 1,
  flip: SHAPERS[0]!.printedFace,
  chain: '',
  plateOpacity: PLATE_OPACITY,
  locked: [] as Locked[],
  /** Which end of the current chain the next lay joins on to. `o` switches it. */
  end: 'tail' as ChainEnd,
  /** How much is taken off each side of a join before the clothoid bridges it. A guess. */
  trim: TRIM_IN,
  seq: 0,
  said: '',
  /** The lay a row of the table is being hovered for, by `seq`, lit on the canvas. */
  lit: null as number | null,
  legendOpen: false,
};

/**
 * Everything that decides what is on the screen: where the shaper is, how it is held, and what
 * is already locked down.
 *
 * Read off `placement()` and `repaint()` — the seven numbers of the similarity, the gesture
 * choosing the portion, the finger, the pinned points, and the board. Restore these and the
 * page draws exactly what it drew. The draft's own points, its plate and its frame are not
 * here: they belong to the draft, and a trail never crosses from one draft to another.
 */
interface Placed {
  readonly shaper: number;
  readonly penAt: number;
  readonly cutAt: number;
  readonly pen: Point;
  readonly swingDeg: number;
  readonly scale: number;
  readonly flip: boolean;
  readonly snapCut: boolean;
  readonly pivot: string | null;
  readonly pins: readonly string[];
  readonly chain: string;
  readonly end: ChainEnd;
  readonly locked: readonly Locked[];
  readonly seq: number;
}

/** What the hand has done to this board, in order. Cleared when the instrument or the job changes. */
const trail = newTrail<Placed>();

function held(): Placed {
  return {
    shaper: state.shaper,
    penAt: state.penAt,
    cutAt: state.cutAt,
    pen: state.pen,
    swingDeg: state.swingDeg,
    scale: state.scale,
    flip: state.flip,
    snapCut: state.snapCut,
    pivot: state.pivot,
    pins: [...state.pins],
    chain: state.chain,
    end: state.end,
    locked: state.locked,
    seq: state.seq,
  };
}

/**
 * Put the board back to a step of the trail.
 *
 * The live drag state goes with it: `working` holds the swing and the arc position the drag
 * started from, and left standing over a restore the next pointermove would work those stale
 * bases and snap the shaper away again.
 */
function putBack(p: Placed): void {
  state.shaper = p.shaper;
  state.penAt = p.penAt;
  state.cutAt = p.cutAt;
  state.pen = p.pen;
  state.swingDeg = p.swingDeg;
  state.scale = p.scale;
  state.flip = p.flip;
  state.snapCut = p.snapCut;
  state.pivot = p.pivot;
  state.pins = [...p.pins];
  state.chain = p.chain;
  state.end = p.end;
  state.locked = [...p.locked];
  state.seq = p.seq;
  working = null;
  pressedThePin = false;
  inert = false;
  buildPanel();
  repaint();
}

/** Remember where the board was before a gesture changes it. */
function mark(kind: string): void {
  remember(trail, held(), kind, performance.now());
}

function walkBack(): void {
  const back = undoStep(trail, held());
  state.said = back === null ? 'nothing to undo' : '';
  if (back !== null) putBack(back);
  else buildPanel();
}

function walkOn(): void {
  const on = redoStep(trail, held());
  state.said = on === null ? 'nothing to redo' : '';
  if (on !== null) putBack(on);
  else buildPanel();
}

const root = document.querySelector<HTMLDivElement>('#shaper');
if (root === null) throw new Error('#shaper container not found in shaper.html');
root.className = 'pp-app sh-app';
const bar = document.createElement('div');
bar.className = 'sh-bar';
const canvasHost = document.createElement('div');
canvasHost.className = 'pp-stage';
const side = document.createElement('div');
side.className = 'pp-panel';
root.append(bar, canvasHost, side);

const view = createPlateView(canvasHost, {
  // A click on the paper carries the shaper over to it, holding it by whatever part of it was
  // last taken hold of. The shaper is otherwise moved by dragging, and a shaper dragged off the
  // window would be a shaper there is no way back to.
  onPlace: (px) => {
    if (state.frame === null) return;
    if (state.mode === 'draw') {
      state.clicks.push([Math.round(px[0]), Math.round(px[1])]);
      buildPanel();
      repaint();
      return;
    }
    mark('place');
    state.pivot = null;
    state.pen = toDraft(px);
    repaint();
  },
  onPickNearest: () => {},
  // The cursor says what a press would do before it is made: a point can be pinned or held, the
  // outline can be taken hold of, and the paper pans.
  onHover: (px) => {
    canvasEl.style.cursor = cursorAt(px);
  },
  // Drawing a line has no shaper in hand, so every press is a click or a pan.
  onGrab: (px, alt) => (state.mode === 'draw' ? false : grabCard(px, alt)),
  onDrag: (px) => dragCard(px),
  // A press on the point that was already pinned, which never became a drag, lifts the finger.
  // Pressing a pin to work against it and pressing it to let it go are the same gesture on a
  // table; what tells them apart is whether the hand then moved.
  onDrop: (moved) => {
    working = null;
    inert = false;
    if (!moved && pressedThePin) state.pivot = null;
    pressedThePin = false;
    // The hand is off the paper: whatever it does next is a step of its own, however soon.
    settle(trail);
    repaint();
  },
});

const canvasEl = canvasHost.querySelector<HTMLCanvasElement>('canvas')!;

/** The placement as it was last drawn, for the hover to ask without working it out again. */
let last: ReturnType<typeof placement> = null;

function cursorAt(px: [number, number] | null): string {
  if (px === null || last === null || state.frame === null || state.mode === 'draw') return '';
  const p = toDraft(px);
  const reach = GRAB_PX * draftPerPx();
  if (nearest(state.points, p, reach) !== null) return 'pointer';
  if (nearest(last.laid, p, reach) !== null) return 'grab';
  return '';
}

/** Draft space (y up, the point table's own) → this plate's pixels. */
function toPx(p: Point): [number, number] {
  return stageToPx(state.frame!, p);
}

/** …and back. */
function toDraft(px: [number, number]): Point {
  return stageToDraft(state.frame!, px);
}

function shaper(): Shaper {
  return SHAPERS[state.shaper]!;
}

/**
 * A drag in progress that is working the shaper against a pinned point rather than carrying it.
 *
 * `angle0` and `r0` are left open until the cursor is far enough out to mean a direction — a
 * press lands on the point itself, where the direction from it is whatever a pixel of jitter
 * says, and both dials would jump.
 */
let working: { at: Point; angle0: number | null; r0: number; swing0: number; arc0: number } | null = null;
/** Whether the press that started this drag was on the point that was already pinned. */
let pressedThePin = false;
/** A press that only put a pin in or took one out: the drag it starts moves nothing. */
let inert = false;

/**
 * **Pick the shaper up by the part of it under the press.**
 *
 * A shaper on a table is taken hold of somewhere in particular, and where the hand is on it
 * decides what the rest of it does when the hand moves: the same shaper held at its tip and at
 * its middle swings quite differently. So a press on the outline sets the pen there — the
 * point the shaper hangs from and swings about — and the drag carries it.
 *
 * **A press on a drafted point the shaper is lying on puts a finger down on it.** The shaper is
 * seated exactly on that point and worked against it — *"placed to the fixed points, eg 11,
 * 24, and moved around and rotated"* — as TWO DIALS, because a shaper held at one point has two
 * freedoms and a swing alone is only one of them. Turning the cursor round the pin swings the
 * shaper; pulling away from the pin or pushing toward it THREADS it, running a different stretch
 * of shaper through the same fixed point.
 *
 * **While the finger is down, the whole shaper is a handle for it.** A drag begun anywhere on
 * the outline works the same two dials, and a long way from the pin is the better lever —
 * which is how a shaper is actually held down at one point and swung by its far end. So the
 * finger is lifted deliberately and not by accident: by pressing that same point again without
 * moving, or by `esc`, or by clicking the paper. Nothing else takes it off.
 *
 * **Alt-pressing a drafted point PINS it** — names it as a point the run has to pass through —
 * and alt-pressing it again takes the pin off. Nothing moves. This one is asked of every drafted
 * point rather than only the ones the shaper is lying on, because the whole use of a pin is to
 * be put down BEFORE the shaper is anywhere near it.
 *
 * Answers false where the press is not on the shaper, which leaves that drag to the view to pan
 * with. The reach is in screen pixels rather than inches on the paper: at a low zoom the shaper
 * is a thin line and should still be catchable, and at a high one the two sides of a stick are
 * far enough apart on the screen that the hand can say which of them it means.
 */
function grabCard(px: [number, number], alt: boolean): boolean {
  const now = placement();
  if (now === null) return false;
  const p = toDraft(px);
  const reach = GRAB_PX * draftPerPx();
  const onPoint = nearest(now.hits, p, reach);
  // Every drafted point, not only the touched ones, and taken as a grab rather than left to the
  // view so the press does not fall through to a click on the paper and carry the shaper over.
  // Alt or the right button: on a Mac the alt-click is easy to miss and the right button has
  // nothing else to do here.
  if (alt) {
    const onAny = nearest(state.points, p, reach);
    if (onAny === null) return false;
    const id = onAny.id;
    // Named after the point, so two pinned one after the other are two steps.
    mark(`pin:${id}`);
    state.pins = state.pins.includes(id) ? state.pins.filter((d) => d !== id) : [...state.pins, id];
    inert = true;
    repaint();
    return true;
  }
  // A press on a touched point pins it — or, where it is already the pinned one, offers to
  // lift it should the hand not go on to move.
  if (onPoint !== null) {
    // The press and the drag it becomes are one thing done, so one step is taken before it.
    mark('drag');
    pressedThePin = state.pivot === onPoint.id;
    state.pivot = onPoint.id;
    state.penAt = onPoint.arc;
    state.pen = onPoint.at;
    working = { at: onPoint.at, angle0: null, r0: 0, swing0: state.swingDeg, arc0: onPoint.arc };
    repaint();
    return true;
  }
  const onShaperAt = nearest(now.laid, p, reach);
  if (onShaperAt === null) return false;
  pressedThePin = false;
  // Anywhere on the shaper, with a finger already down: the same two dials about that point.
  // Nothing about the shaper moves on the press — it is pinned, and the drag says how it turns
  // and how it feeds.
  const pinned = state.pivot === null ? undefined : now.hits.find((h) => h.id === state.pivot);
  if (pinned !== undefined) {
    mark('drag');
    working = { at: pinned.at, angle0: null, r0: 0, swing0: state.swingDeg, arc0: state.penAt };
    return true;
  }
  mark('drag');
  state.pivot = null;
  working = null;
  state.penAt = onShaperAt.arc;
  state.pen = p;
  repaint();
  return true;
}

/** The nearest of a set of places on the shaper to `p`, within `reach`. */
function nearest<T extends { at: Point }>(of: readonly T[], p: Point, reach: number): T | null {
  let best: T | null = null;
  let far = reach;
  for (const s of of) {
    const d = Math.hypot(s.at.x - p.x, s.at.y - p.y);
    if (d < far) {
      far = d;
      best = s;
    }
  }
  return best;
}

/**
 * Carry the shaper, or work it against the point a finger is on.
 *
 * Against a pin the cursor is two dials rather than a place the shaper follows: **turning round
 * the pin swings it, pulling away from the pin threads it**. A paper unit of pull runs a unit
 * of shaper through the pin, because that is the size the shaper is drawn at — so what the hand
 * sees moving past its finger is what it asked for. `state.pen` never moves, so the pinned
 * point stays under the outline while a different stretch of shaper comes to lie on it.
 *
 * Pulling away draws the shaper OUT through the pin, the way a tape pulls: the shaper comes with
 * the hand rather than running against it.
 */
function dragCard(px: [number, number]): void {
  if (state.frame === null || inert) return;
  const p = toDraft(px);
  if (working === null) {
    state.pen = p;
    repaint();
    return;
  }
  const dx = p.x - working.at.x;
  const dy = p.y - working.at.y;
  const r = Math.hypot(dx, dy);
  // Under a few pixels out there is no direction to read, and the shaper would spin on jitter.
  if (r < 4 * draftPerPx()) return;
  const angle = Math.atan2(dy, dx);
  if (working.angle0 === null) {
    working.angle0 = angle;
    working.r0 = r;
  }
  state.swingDeg = working.swing0 + ((angle - working.angle0) * 180) / Math.PI;
  state.penAt = onCard(working.arc0 - (r - working.r0) / state.scale);
  repaint();
}

/** One screen pixel in the draft's own units, for a reach that means the same at every zoom. */
function draftPerPx(): number {
  const f = state.frame!;
  return 1 / (Math.hypot(f.sx, f.syx ?? 0) * view.scale);
}

/**
 * The shaper in hand walked once, in its own frame, and kept.
 *
 * The outline does not change while the shaper is being moved about — a swing, a size or a
 * step along it is a map over these — and walking it is the one expensive thing this page
 * does per frame. Kept per shaper rather than recomputed, which is what turned a keypress
 * from a second's wait back into nothing.
 */
const WALKED = new Map<string, { arc: number; at: Point }[]>();
function walkedCard(): { arc: number; at: Point }[] {
  const c = shaper();
  const had = WALKED.get(c.id);
  if (had !== undefined) return had;
  const walk = stickSamples(c.stick, SAMPLE_IN);
  WALKED.set(c.id, walk);
  return walk;
}

/**
 * Take a different shaper out of the drawer.
 *
 * It comes out the way it is printed, whichever `flip` that is — the same thing reaching for
 * a fresh shaper does on a table. Asking for the one already in hand does nothing, so a tailor
 * who has turned a shaper over and then touches its own key does not find it turned back.
 *
 * The two arc positions are re-clamped because a position past the end of a shorter shaper is
 * not a position on it; a closed shaper wraps instead. `onCard` knows which.
 */
function takeCard(i: number): void {
  if (i < 0 || i >= SHAPERS.length || i === state.shaper) return;
  // The trail is of one instrument's moves; there is nothing to walk back into with another
  // shaper in hand.
  forget(trail);
  // A different shaper is not lying on the point the finger was on, whatever that point was.
  state.pivot = null;
  state.shaper = i;
  state.flip = shaper().printedFace;
  state.penAt = offCaps(onCard(state.penAt));
  state.cutAt = onCard(state.cutAt);
}

/** An arc position moved just past any end cap it falls in: a shaper fresh out of the drawer is held by a working edge. */
function offCaps(s: number): number {
  const L = shaper().stick.length;
  const round = (d: number): number => ((d % L) + L) % L;
  for (const [c0, c1] of shaper().caps) if (round(s - c0) < round(c1 - c0)) return onCard(c1 + 0.1);
  return s;
}

/** How wide and tall a shaper's icon is drawn, and the margin left round it. */
const ICON = { w: 62, h: 34, pad: 3 };

/**
 * A shaper turned to lie along its own length, for the icon.
 *
 * Three of the five are long thin slivers standing on end in their own files, and fitted to
 * a wide box as they come they draw as a stroke a few pixels across with no shape in them at
 * all. Turned flat there is room for the bend, which is the whole of what the icon is for.
 *
 * The angle is the run's principal axis — the direction its points scatter furthest — which
 * needs no special case for a closed outline, where the two ends coincide and a chord would
 * say nothing.
 *
 * Only the icon does this. Nothing about the placement is rotated: the shaper is laid on the
 * draft by `placeOnStick` in the shaper's own frame, and this is a picture on a button.
 */
function laidFlat(pts: readonly Point[]): Point[] {
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (const p of pts) {
    xx += (p.x - cx) ** 2;
    yy += (p.y - cy) ** 2;
    xy += (p.x - cx) * (p.y - cy);
  }
  const a = -0.5 * Math.atan2(2 * xy, xx - yy);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return pts.map((p) => ({
    x: cos * (p.x - cx) - sin * (p.y - cy),
    y: sin * (p.x - cx) + cos * (p.y - cy),
  }));
}

/**
 * One shaper's icon outline, as an SVG path — worked out once and kept.
 *
 * The drawer is rebuilt whenever the panel is, which is on every keypress, and an icon is a
 * picture of a shaper that never changes. Walking fifteen of them afresh each time was the
 * whole of a tenth of a second's wait on an arrow key.
 */
const ICON_PATHS = new Map<string, string>();

/**
 * One shaper drawn small: its own outline, walked and fitted to the icon box.
 *
 * The shape is the shaper's whole run at even arc spacing — the same walk the placement is
 * sampled from, so what is on the button is the thing that gets laid rather than a picture
 * of it. One uniform scale, so a long thin shaper looks long and thin.
 *
 * Each shaper is fitted to its own box, which loses how big they are relative to each other.
 * That is the right thing to lose here: what the icon is for is telling one shaper from
 * another at a glance, and the sizes on this page are the *realised* ones a placement comes
 * back with, which the readout prints and no icon could stand for.
 */
function shaperIcon(c: Shaper): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${ICON.w} ${ICON.h}`);
  svg.setAttribute('width', String(ICON.w));
  svg.setAttribute('height', String(ICON.h));
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICON_PATHS.get(c.id) ?? iconPath(c));
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

/** The shaper's outline fitted to the icon box, worked out the once. */
function iconPath(c: Shaper): string {
  const steps = 160;
  const pts = laidFlat(stickSamples(c.stick, c.stick.length / steps).map((s) => s.at));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const box = { w: ICON.w - 2 * ICON.pad, h: ICON.h - 2 * ICON.pad };
  const k = Math.min(box.w / Math.max(Math.max(...xs) - x0, 1e-9), box.h / Math.max(Math.max(...ys) - y0, 1e-9));
  // Centred in the box, and y down: the sticks are held in drafting space, where y is up.
  const ox = ICON.pad + (box.w - (Math.max(...xs) - x0) * k) / 2;
  const oy = ICON.pad + (box.h - (Math.max(...ys) - y0) * k) / 2;
  const d = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${(ox + (p.x - x0) * k).toFixed(1)} ${(ICON.h - oy - (p.y - y0) * k).toFixed(1)}`)
    .join(' ');
  const out = c.closed ? `${d} Z` : d;
  ICON_PATHS.set(c.id, out);
  return out;
}

/**
 * The drawer, across the top: every shaper there is, and which one is in hand.
 *
 * The shapers were reachable only by cycling with `c`, which is fine for two and a guessing
 * game for five — and nothing on the screen said what the other four were. A button each and
 * a number key each, so a shaper is picked rather than arrived at.
 *
 * The buttons carry the **shape** and not the name, because that is what a shaper is known by
 * on a table: two of the five are called Long Curve 1 and Long Curve 2, which tells a tailor
 * nothing and their outlines tell them at once. The names are on the tooltips, and the
 * readout under the panel names the shaper in hand in full — including the Müller line's
 * caveat that it is not a printed template at all, which is a sentence and not a picture.
 */
function buildBar(): void {
  bar.replaceChildren();
  SHAPERS.forEach((c, i) => {
    if (c.lapel && !SHAPERS[i - 1]!.lapel) {
      const gap = document.createElement('span');
      gap.className = 'sh-gap';
      gap.textContent = 'lapels';
      bar.append(gap);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.title = c.label;
    b.setAttribute('aria-label', c.label);
    b.setAttribute('aria-pressed', String(i === state.shaper));
    // The curve sticks carry a number key each; the lapel templates are clicked, which is what
    // the legend says: a button with no number on it is one no number reaches.
    if (!c.lapel && i < 9) {
      const key = document.createElement('b');
      key.textContent = String(i + 1);
      b.append(key);
    }
    b.append(shaperIcon(c));
    b.addEventListener('click', () => {
      takeCard(i);
      // Or the button keeps the keyboard, and the next space bar presses it again instead of
      // locking the portion in.
      b.blur();
      buildBar();
      repaint();
    });
    bar.append(b);
  });
  const face = document.createElement('span');
  // The one thing about the shaper in hand that a button cannot show, and the one a tailor
  // would see at a glance on the table.
  face.textContent = state.flip === shaper().printedFace ? '' : 'turned over';
  bar.append(face);
}

function unit(): string {
  return state.module.units ?? 'in';
}

/**
 * Draft units per shaper inch.
 *
 * Every shaper here is a printed inch template. A cm draft lays it at 2.54 of its own units to
 * the inch, so every figure this page states in the draft's units — the snap, the fillet, the
 * size a fresh shaper starts at — scales with it. The realised scale `placeOnStick` returns
 * stays draft units per shaper unit, which is the geometric fact a call carries; `sized`
 * divides it back so that "near 1" means printed size on every draft and not only the inch ones.
 */
function perInch(): number {
  return unit() === 'cm' ? CM_PER_IN : 1;
}

function snapIn(): number {
  return SNAP_IN * perInch();
}

/** A realised scale, said against printed size. */
function sized(scale: number): string {
  if (perInch() === 1) return `scale ${scale.toFixed(3)}`;
  return `scale ${(scale / perInch()).toFixed(3)} of printed size (${scale.toFixed(3)}cm per shaper inch)`;
}

/** An arc position kept on the shaper: a closed stick wraps, an open run stops at its end. */
function onCard(s: number): number {
  const L = shaper().stick.length;
  if (shaper().closed) return ((s % L) + L) % L;
  return Math.min(Math.max(s, 0), L - 1e-9);
}

/** The nearest drafted point within the snap, or the place itself. */
function snap(p: Point): Anchor {
  let best: { id: string; at: Point } | null = null;
  let far = snapIn();
  for (const q of state.points) {
    const d = Math.hypot(q.at.x - p.x, q.at.y - p.y);
    if (d < far) {
      far = d;
      best = q;
    }
  }
  return best ?? { at: p };
}

/** The portion the hand has arrived at: its two ends, its interval, and what it draws. */
interface Portion {
  readonly a: Anchor;
  readonly b: Anchor;
  readonly from: number;
  readonly to: number;
  /** The run the written-down call draws: this stretch of shaper laid on the two named points. */
  readonly run: Point[];
  /** The same stretch WHERE IT LIES, which is what the hand is looking at while it places. */
  readonly asLaid: Point[];
  readonly path: Path;
  readonly scale: number;
}

/**
 * A pinned point: where the shaper runs nearest it, and how far off that is.
 *
 * `off` is the whole instrument for placing by hand. It is a distance on the paper in the draft's
 * own units, it falls as the shaper comes onto the point, and at zero the shaper is through the
 * point the tailor named. `on` is the place on the shaper itself that is nearest — where the
 * drawn stretch actually starts, as against `at`, which is where the written-down call will put
 * it. The two are the same thing once the shaper is on the pin.
 */
interface Pin {
  readonly id: string;
  readonly at: Point;
  readonly on: Point;
  readonly arc: number;
  readonly off: number;
}

/** The pinned points, in the order the shaper meets them. */
function pinsOn(laid: readonly Sample[]): Pin[] {
  const out: Pin[] = [];
  for (const id of state.pins) {
    const p = state.points.find((q) => q.id === id);
    if (p === undefined) continue;
    const near = nearestSample(laid, p.at);
    if (near === null) continue;
    out.push({ id, at: p.at, on: near.at, arc: near.arc, off: near.off });
  }
  return out.sort((a, b) => a.arc - b.arc);
}

/**
 * The stretch of the LAID shaper between two arc positions, as it lies on the paper.
 *
 * What the hand is drawing round is the instrument where it is, not a copy of that stretch
 * re-fitted onto the drafted points — so this is what goes on the screen while the shaper is
 * being moved. `placeOnStick` still says what gets written down and what a draft will draw, and
 * the readout carries the distance between the two.
 *
 * The interval runs forward from `from`, wrapping past the shaper's own start where it has to,
 * which is the same convention `placeOnStick` walks.
 */
function laidBetween(laid: readonly Sample[], from: number, to: number, length: number, a: Point, b: Point): Point[] {
  const run: Point[] = [a];
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const inside = (arc: number): boolean => (arc > lo && arc < hi) || (arc + length > lo && arc + length < hi);
  for (const s of laid) if (inside(s.arc)) run.push(s.at);
  // Walked the other way where the ends were swapped for the chain, so the samples come back in
  // the order the run is drawn in.
  if (to < from) run.reverse();
  run.push(b);
  return run;
}

/**
 * The placement as it stands: where the whole shaper is lying, which drafted points it passes
 * through, and the portion drawn between two of them by the same call that gets written down.
 *
 * **Two gestures arrive at the same portion**, and `state.snapCut` says which is in hand.
 *
 * *Snapping* is the tailor's own: the shaper is swung and sized until its outline runs through
 * the points meant. **Which points those are is said first, by pinning them**, and the portion
 * is the stretch between the two outermost pins — whether or not the shaper has come onto them
 * yet, because the ends of a portion are the drafted points and `placeOnStick` puts them there
 * exactly. With fewer than two pinned the span falls back to the points the shaper touches, so
 * the page is never dead while the first pin is being put down. The pen
 * is then only where the shaper is being held — so it is **not** snapped here, or the shaper
 * would jump out of the hand while the ends were coming from the pinned points anyway.
 *
 * *Cutting* is the older one, kept behind `x`: `a` is the pen after snapping and `b` the far
 * end after snapping, so a snap moves the chord and with it the size the shaper is realised at.
 *
 * Either way the line recorded is `placeOnStick(from, to, p['15'], p['N'], flip)` and that is
 * what has to be on the screen. The shaper comes back laid whether there is a portion or not:
 * with none it is the very thing the hand moves until there is one.
 */
function placement(): { laid: Sample[]; hits: Hit[]; pinned: Pin[]; portion: Portion | null; why: string | null } | null {
  if (state.frame === null) return null;
  const { stick, closed } = shaper();
  const hold = onCard(state.penAt);
  const held = state.snapCut ? { at: state.pen } : snap(state.pen);
  const head = stickPointAt(stick, hold);
  const r = (state.swingDeg * Math.PI) / 180;
  const carry = (p: Point): Point => {
    const dx = p.x - head.x;
    const dy = (state.flip ? -1 : 1) * (p.y - head.y);
    return {
      x: held.at.x + state.scale * (Math.cos(r) * dx - Math.sin(r) * dy),
      y: held.at.y + state.scale * (Math.sin(r) * dx + Math.cos(r) * dy),
    };
  };
  // The whole shaper faint under the portion, so which stretch is in use is visible. Drawn off
  // `carry` rather than through `placeOnStick`: if the two ever disagreed it would be a
  // disagreement on the screen. The same samples answer which points the shaper touches, so the
  // step is the tolerance's rather than the drawing's — well under the width of a pencil line.
  const laid = laidSamples(walkedCard(), carry);
  const hits = state.snapCut ? touchingPoints(laid, state.points, snapIn()) : [];
  // The pinned points, each at the arc where the shaper runs nearest it and with how far off
  // that is. Unbounded, unlike `touchingPoints`: a pin is put down before the shaper is anywhere
  // near it, and the distance is what the hand closes up.
  const pinned = pinsOn(laid);
  // Two pins or more are the choice, and the run is the shortest stretch through all of them.
  // Fewer, and the span is taken from what the shaper is lying on, bounded by the working edge
  // the hand is holding, as it was before any pin was put down.
  const spanning = pinned.length >= 2 ? pinned.map((p) => ({ id: p.id, at: p.at, arc: p.arc })) : hits;
  // **Nothing is drawn until the shaper is on the pins.** Where it lies inches off one, the arc
  // it runs nearest that pin is not a reading of anything: the ends are the drafted points either
  // way, so what comes back is a long stretch of shaper stretched between two points it was never
  // laid to — a balloon hanging off the draft at two or three times the size. The pins keep their
  // rings and their distances while it is off, which is what the hand places by; the run appears
  // when the shaper is actually through the points named.
  const far = pinned.filter((p) => p.off > snapIn());
  const ends =
    !state.snapCut
      ? { a: held, b: snap(carry(stickPointAt(stick, onCard(state.cutAt)))), from: hold, to: onCard(state.cutAt) }
      : pinned.length >= 2 && far.length > 0
        ? null
        : spannedEnds(spanning, pinned.length >= 2, hold, stick.length, closed);
  if (ends === null) {
    if (pinned.length >= 2 && far.length > 0) {
      return {
        laid,
        hits,
        pinned,
        portion: null,
        why: `the shaper is not on ${far.map((p) => p.id).join(' or ')} yet — ${far
          .map((p) => `${p.off.toFixed(2)}${unit()}`)
          .join(', ')} off`,
      };
    }
    const reach = reachOf(hold, stick.length, shaper().caps);
    const near =
      pinned.length >= 2
        ? spanning.length
        : spanning.filter((h) => withinReach(h.arc, hold, stick.length, closed, reach)).length;
    return {
      laid,
      hits,
      pinned,
      portion: null,
      why:
        reach.forward === 0
          ? 'the shaper is being held by an end cap, which is not a working edge'
          : near < 2
            ? spanning.length < 2
              ? pinned.length === 1
                ? 'one point is pinned; a portion needs two to be taken between'
                : 'the shaper is on fewer than two drafted points, and none are pinned'
              : pinned.length >= 2
                ? 'only one of the pinned points is on the working edge the shaper is held by'
                : 'only one of the points it is on is on the working edge it is held by'
            : 'those two are the same spot on the shaper',
    };
  }
  // A stretch running over a tight end draws with a part of the shaper that is not a working
  // edge, so it is refused rather than drawn with a warning under it. The reach above has
  // already stopped this for every shaper that names its caps; what is left is a closed shaper
  // that names none, where the hand is the only judge and this cannot fire.
  if (crossesCap(ends.from, ends.to)) {
    return { laid, hits, pinned, portion: null, why: 'that stretch runs over an end cap, which is not a working edge' };
  }
  try {
    const { segments, scale } = placeOnStick(stick, ends.from, ends.to, ends.a.at, ends.b.at, state.flip);
    const path: Path = { start: ends.a.at, segments };
    // What is drawn while the hand is placing is the shaper WHERE IT LIES — the stretch of the
    // laid outline itself, ends and all — rather than that stretch re-fitted onto the drafted
    // points. A shaper on the paper is the thing being judged; a copy of it pulled a quarter of
    // an inch onto the points is a different shape, and on a lay across a corner a very different
    // one. `path` and `run` stay the call's own, which is what gets locked and written down, and
    // the readout says how far the two are apart.
    const feet = pinned.length >= 2 ? new Map(pinned.map((p) => [p.id, p.on])) : new Map<string, Point>();
    const foot = (x: Anchor, dflt: Point): Point => ('id' in x ? (feet.get(x.id) ?? dflt) : dflt);
    const asLaid = laidBetween(laid, ends.from, ends.to, stick.length, foot(ends.a, ends.a.at), foot(ends.b, ends.b.at));
    return {
      laid,
      hits,
      pinned,
      portion: { ...ends, run: flatten(path, 0.01), asLaid, path, scale },
      why: null,
    };
  } catch {
    return { laid, hits, pinned, portion: null, why: 'the shaper cannot be laid here' };
  }
}

/**
 * The two ends of the stretch through the given points, put the way round the chain wants.
 *
 * **Pinned points are spanned the short way, touched ones the hand's way.** A pin is named, so
 * the run is the shortest stretch of shaper passing through all of them and where the hand
 * happens to be holding the outline does not come into it. Points found by touching are the
 * hand's own stretch of working edge, so there the hold and its caps are what bound the span.
 *
 * `a` is the end the next lock joins on by, so where one of the two is the chain's own live
 * end it goes first — that is what keeps `fairChain`'s lays running head to tail, whichever
 * end of the chain the hand is growing from.
 */
function spannedEnds(hits: readonly Hit[], arePins: boolean, hold: number, length: number, closed: boolean): { a: Anchor; b: Anchor; from: number; to: number } | null {
  const span = arePins
    ? spanAcross(hits, length, closed, MIN_PORTION_IN)
    : spanOf(hits, hold, length, closed, MIN_PORTION_IN, reachOf(hold, length, shaper().caps));
  if (span === null) return null;
  const live = chainEnds().find((c) => c.end === state.end)?.anchor;
  const liveId = live !== undefined && 'id' in live ? live.id : null;
  const backwards = span.to.id === liveId && span.from.id !== liveId;
  // Turning the lay round swaps the interval with it, which is the same stretch of shaper walked
  // the other way — and keeps the running interval `spanOf` handed over rather than falling
  // back on the two hits' own arc positions, which is what crossing the shaper's start needs.
  const [a, b] = backwards ? [span.to, span.from] : [span.from, span.to];
  const [from, to] = backwards ? [span.toArc, span.fromArc] : [span.fromArc, span.toArc];
  return { a: { id: a.id, at: a.at }, b: { id: b.id, at: b.at }, from, to };
}

/**
 * The drafted pieces and the draft's own construction lines, laid on the plate through that
 * plate's frame.
 *
 * Under everything, because it is the thing being questioned — the plate and the tailor are
 * the evidence, the draft is the reading of them. Piece paths and annotations are both
 * **world** space, which is drafting space with y flipped once (`pieces.ts`'s FLIP), so both
 * come back through the flip before the frame.
 *
 * The **guides** are here because without them the page draws only what a piece's outline
 * cuts, and a draft's squared horizontals and verticals, its sweeps, its pleat creases and
 * its pocket mouths are none of them edges — they live in `annotations` as straight pairs.
 * A shaper is laid to points on those lines as often as to points on an edge (the seat angle
 * line, the crotch line, a pitch mark), so a page that hid them was hiding half the draft.
 */
function readDraft(stage: Stage): void {
  state.pieceRuns = stageRuns(stage, { guide: GUIDE_WIDTH, draft: DRAFT_WIDTH, dashed: false });
  state.points = [...stage.points];
}

function asPx(run: readonly Point[]): [number, number][] {
  return run.map(toPx);
}

/** The drawn line this edge is being laid against, where the tailor has named one. */
function chosenLine(): DrawnLine | null {
  return state.lines.find((l) => l.file === state.against) ?? null;
}

/** A small circle, for marking the point a finger is on. */
function ringAround(at: Point, r: number): Point[] {
  return Array.from({ length: 33 }, (_, i) => {
    const a = (i * Math.PI * 2) / 32;
    return { x: at.x + r * Math.cos(a), y: at.y + r * Math.sin(a) };
  });
}

/** One edge as it now stands: its lays in order, run together and faired at every join. */
interface Chain {
  readonly name: string;
  readonly lays: readonly Locked[];
  /** What the shaper drew: one run for a chain that meets, one per lay for one that does not. */
  readonly draw: readonly Path[];
  readonly fillets: readonly Fillet[];
  /** The fillets alone, to be drawn over the run in their own colour. */
  readonly blends: readonly Path[];
  /** Set where two lays were locked on ends that do not touch, so nothing was run together. */
  readonly gap: boolean;
}

/**
 * Every named edge on the board, each faired by the trim as it stands.
 *
 * The chains come out in the order their first lay was put down, and each one's lays in the
 * order they are drawn — which growing from the head keeps true, because a head lay is
 * stored turned round and spliced in front rather than appended.
 */
function chains(): Chain[] {
  const names: string[] = [];
  for (const l of state.locked) if (!names.includes(l.chain)) names.push(l.chain);
  return names.map((name) => {
    const lays = chainLays(name);
    try {
      const faired = fairChain(
        lays.map((l) => l.path),
        state.trim,
      );
      return {
        name,
        lays,
        draw: [{ start: faired.start, segments: faired.segments }],
        fillets: faired.fillets,
        blends: faired.fillets.flatMap((f) => (f.blend === null ? [] : [f.blend])),
        gap: false,
      };
    } catch {
      // Two lays locked on ends that do not touch — the pen was moved off the last far end
      // before the next was laid. Draw them as the separate lays they are and say so: a gap
      // is a thing the tailor needs to see, not something for this page to paper over.
      return { name, lays, draw: lays.map((l) => l.path), fillets: [], blends: [], gap: true };
    }
  });
}

function repaint(): void {
  const now = placement();
  const runs: { points: readonly [number, number][]; colour: string; dashed?: boolean; width?: number }[] = [
    ...state.pieceRuns,
  ];
  for (const chain of chains()) {
    // The edge in hand at full strength, every other edge on the board faded: with three of
    // them down there is otherwise no telling which lay belongs to which.
    const mine = chain.name === chainName();
    for (const run of chain.draw) {
      runs.push({ points: asPx(flatten(run, 0.01)), colour: mine ? '#1f7a4d' : 'rgba(31,122,77,0.3)', width: LOCKED_WIDTH });
    }
    // The fillets over the top in their own colour: the stretch the shaper did not draw, and the
    // one figure on this page that was chosen rather than read, should not be mistakable
    // for the drawing the shaper did.
    for (const f of chain.blends) {
      runs.push({ points: asPx(flatten(f, 0.01)), colour: mine ? FILLET_COLOUR : 'rgba(138,79,189,0.3)', width: LOCKED_WIDTH });
    }
  }
  // The lay whose row is under the mouse, so the row and the stroke are visibly one thing.
  const lit = state.locked.find((l) => l.seq === state.lit);
  if (lit !== undefined) runs.push({ points: asPx(lit.run), colour: '#c2570c', width: LOCKED_WIDTH + 2 });
  // The drawn line under the shaper and over the draft: it is what the shaper is being laid
  // against, so it must be visible while the shaper is moved and never on top of it.
  const line = chosenLine();
  if (line !== null) runs.push({ points: asPx(line.points), colour: DRAWN_COLOUR, width: DRAWN_WIDTH });
  if (state.mode === 'draw' && state.clicks.length > 0) {
    runs.push({ points: state.clicks, colour: DRAWN_COLOUR, width: DRAWN_WIDTH });
  }
  if (now !== null && state.mode === 'lay') {
    // The whole shaper whether there is a portion or not: with none, it is the very thing the
    // hand moves until the outline runs through the points meant.
    runs.push({ points: asPx(now.laid.map((s) => s.at)), colour: 'rgba(51,49,44,0.3)', width: 1.5 });
    // The stretch as it lies, not the call's copy of it pulled onto the points: what the hand is
    // moving is the instrument, and the two are the same drawing once it is on the pins.
    if (now.portion !== null) runs.push({ points: asPx(now.portion.asLaid), colour: '#c2570c', width: PORTION_WIDTH });
    // The finger, where one is down: a ring round the point the shaper is swinging about. Drawn
    // rather than said, because which point it is is the thing the hand needs to see.
    const held = now.hits.find((h) => h.id === state.pivot);
    if (held !== undefined) runs.push({ points: asPx(ringAround(held.at, PIVOT_PX * draftPerPx())), colour: '#c2570c', width: 2 });
    // A leader from each pin the shaper is not on yet to the nearest point of the shaper: the
    // gap the hand is closing, drawn where the hand is looking rather than said in the panel.
    for (const p of now.pinned) {
      if (p.off > snapIn()) runs.push({ points: asPx([p.at, p.on]), colour: '#c2570c', width: 1, dashed: true });
    }
  }
  last = now;
  const ends = now?.portion ?? null;
  view.setScene({
    image: state.image,
    imageOpacity: state.plateOpacity,
    ...(state.extent === undefined ? {} : { extent: state.extent }),
    // The two ends of the portion, so it is obvious which drafted point each has taken, and
    // both ends of the chain being built, so which one the shaper is about to leave from is on
    // the screen rather than in a mode to be remembered.
    //
    // Snapping names every point the shaper is lying on by its own id, the two the portion is
    // taken between drawn as picked: which points the shaper has caught is the whole question
    // that gesture is asking, and `pen` and `cut` would be two labels over the top of them.
    landmarks: [
      // Numbered `#1` rather than `1`, because several English drafts have a point *called* 1
      // and a collision would draw a residual leader between two unrelated marks. The last is
      // selected, so it is obvious which one backspace would take.
      ...(state.mode === 'draw'
        ? state.clicks.map((px, i) => ({
            id: `#${i + 1}`,
            px,
            selected: i === state.clicks.length - 1,
            suspect: false,
          }))
        : []),
      ...chainEnds().map((c) => ({ id: c.end, px: toPx(c.at), selected: c.end === state.end, suspect: false })),
      ...(state.mode === 'draw'
        ? []
        : state.snapCut
        ? [
            // The pinned points first, so a pin the shaper is nowhere near is still on the
            // screen: a ring until the shaper comes onto it, a dot once it is there.
            ...(now?.pinned ?? []).map((p) => ({
              // The distance on the label while the shaper is off the pin: the figure the hand
              // is closing up, beside the ring it belongs to.
              id: p.off > snapIn() ? `${p.id}  ${p.off.toFixed(2)}${unit()}` : p.id,
              px: toPx(p.at),
              selected: ends !== null && (anchorName(ends.a) === p.id || anchorName(ends.b) === p.id),
              suspect: false,
              hollow: p.off > snapIn(),
            })),
            ...(now?.hits ?? [])
              .filter((h) => !state.pins.includes(h.id))
              .map((h) => ({
                id: h.id,
                px: toPx(h.at),
                selected: ends !== null && (anchorName(ends.a) === h.id || anchorName(ends.b) === h.id),
                suspect: false,
              })),
          ]
        : ends === null
          ? []
          : [
              { id: 'pen', px: toPx(ends.a.at), selected: true, suspect: false },
              { id: 'cut', px: toPx(ends.b.at), selected: false, suspect: false },
            ]),
    ],
    predicted: Object.fromEntries(state.points.map((p) => [p.id, toPx(p.at)])),
    isLandmark: () => false,
    runs,
  });
  paintReadout(now);
}

let readout: HTMLPreElement | null = null;

function anchorName(a: Anchor): string {
  return 'id' in a ? a.id : '—';
}

/**
 * Whether the interval runs over a stretch of shaper that is not a working edge.
 *
 * Read round the loop, because both an interval and a cap may cross the shaper's own start —
 * the interval when the points it spans straddle it, a cap because that is where several
 * shapers' tight ends happen to fall. Two arcs on a ring overlap when either one's start lies
 * inside the other, which needs no cases.
 */
function crossesCap(from: number, to: number): boolean {
  const L = shaper().stick.length;
  const start = Math.min(from, to);
  const len = Math.abs(to - from);
  const inArc = (x: number, s: number, l: number): boolean => (((x - s) % L) + L) % L < l;
  return shaper().caps.some(([c0, c1]) => {
    const capLen = (((c1 - c0) % L) + L) % L;
    return inArc(c0, start, len) || inArc(start, c0, capLen);
  });
}


function paintReadout(now: ReturnType<typeof placement>): void {
  if (readout === null) return;
  if (state.mode === 'draw') {
    readout.textContent = [
      `drawing  ${state.what}`,
      `${state.clicks.length} point${state.clicks.length === 1 ? '' : 's'} clicked` +
        (state.clicks.length < 2 ? ' — two is the fewest that is a line' : ''),
    ].join('\n');
    return;
  }
  if (now === null) {
    readout.textContent = 'no frame beside this plate — there is nowhere to lay a shaper';
    return;
  }
  const u = unit();
  const nudge = (x: Anchor, want: Point): string =>
    'id' in x ? `${Math.hypot(x.at.x - want.x, x.at.y - want.y).toFixed(3)}${u} onto ${x.id}` : 'free';
  const lines = [
    // Named against the shaper's own printed face, not against the raw boolean: "turned over"
    // has to mean what it does to a piece of shaper on a table.
    `${shaper().label}${state.flip === shaper().printedFace ? '' : ', turned over'}`,
    state.snapCut ? 'laying the shaper to the pinned points' : 'walking the far cut with w/s',
  ];
  if (state.snapCut) {
    // What the hand places by: one distance per pin, falling as the shaper comes onto it. The
    // two outermost are the portion's own ends; any pinned between them are waypoints, and their
    // figure is how far the drawn run passes from them rather than how far the shaper does.
    if (now.pinned.length === 0) {
      lines.push('nothing pinned — alt-click or right-click the points this run has to pass through');
    } else {
      const ends = now.portion;
      const strayFrom = (p: Pin): number =>
        ends === null ? p.off : closestOnPolyline(ends.asLaid, p.at).dist;
      const isEnd = (p: Pin): boolean =>
        ends !== null && (anchorName(ends.a) === p.id || anchorName(ends.b) === p.id);
      // With no run drawn there is nothing to be off, so the figure is plainly how far the
      // shaper is from the pin — which is the one the hand is closing up in that state.
      const said = (p: Pin): string =>
        ends === null || isEnd(p)
          ? `${p.id} ${p.off.toFixed(3)}${u}`
          : `${p.id} ${strayFrom(p).toFixed(3)}${u} off the run`;
      lines.push(`pinned  ${now.pinned.map(said).join('   ')}   (t takes them all off)`);
    }
    lines.push(now.hits.length === 0 ? 'touching  nothing' : `touching  ${now.hits.map((h) => h.id).join(', ')}`);
    if (state.pivot !== null) lines.push(`swinging about  ${state.pivot}`);
  }
  const p = now.portion;
  if (p === null) {
    lines.push(`no portion — ${now.why ?? 'the shaper cannot be laid here'}`);
  } else {
    lines.push(
      `portion  ${p.from.toFixed(2)} → ${p.to.toFixed(2)}   (${Math.abs(p.to - p.from).toFixed(2)}${u} of shaper)`,
      `laid at  ${sized(p.scale)}   swing ${state.swingDeg.toFixed(1)}°`,
      state.snapCut ? `ends  ${anchorName(p.a)} → ${anchorName(p.b)}` : `pen  ${anchorName(p.a)}  ${nudge(p.a, state.pen)}`,
      ...(state.snapCut ? [] : [`cut  ${anchorName(p.b)}`]),
      `run  ${runLength(p.asLaid).toFixed(2)}${u}`,
    );
    // The drawn stretch is the shaper where it lies; the call pulls that stretch onto the two
    // named points. Once the shaper is on them the two are one line, and this says so — a figure
    // worth watching, because what a draft pastes is the call, not the drawing.
    const pulled = strayBetween(p.asLaid, p.run);
    if (pulled > 0.005) lines.push(`the call pulls it  ${pulled.toFixed(3)}${u} onto the points`);
    // What the shaper drew, against what the tailor drew. The check on the SHAPE, where the
    // realised scale above is the check on the size.
    const line = chosenLine();
    if (line !== null) {
      const off = against(line.points, p.run);
      lines.push(
        off === null
          ? 'against your line   nowhere near it — the portion and the line do not overlap'
          : `against your line   mean ${off.mean.toFixed(3)}${u}  worst ${off.worst.toFixed(3)}${u}` +
            `   over ${off.counted}/${off.of} of it`,
      );
    }
  }
  lines.push(
    `next lock joins the ${state.end} of ${chainName()}` +
      `${chainLays(chainName()).length === 0 ? ' — nothing locked under that name yet' : ''}`,
  );
  if (p !== null) {
    // Snapping refuses a stretch over a cap outright rather than drawing one, so what is left
    // for this line is the cut walked by hand, where the figure is the tailor's to answer for.
    if (crossesCap(p.from, p.to)) lines.push('⚠ crosses an end cap — not a working edge');
    if (!('id' in p.a) || !('id' in p.b)) {
      lines.push('⚠ an end is on no drafted point: a portion needs two to be placed by');
    }
  }
  readout.textContent = lines.join('\n');
}

function runLength(run: readonly Point[]): number {
  return run.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - run[i]!.x, p.y - run[i]!.y), 0);
}

/**
 * The worst distance from one run to the other.
 *
 * To the LINE, not to its nearest station: the call's run comes back from `flatten` with as few
 * points as its tolerance allows — three, on a stretch that is nearly straight — and a
 * vertex-to-vertex measure against that reads most of a segment as a disagreement. It said 0.75in
 * of an armhole lay whose real distance was a tenth of that.
 */
function strayBetween(from: readonly Point[], to: readonly Point[]): number {
  let worst = 0;
  for (const p of from) worst = Math.max(worst, closestOnPolyline(to, p).dist);
  return worst;
}

/** The line a draft would write, for the panel to print rather than the reader to assemble. */
function callFor(l: Locked): string {
  const c = SHAPERS.find((k) => k.id === l.shaper)!;
  const ends = `p['${anchorName(l.a)}'], p['${anchorName(l.b)}'], ${l.flip}`;
  const at = `// ${l.from.toFixed(2)} → ${l.to.toFixed(2)}, scale ${l.scale.toFixed(3)}`;
  if (c.call === 'placeRulerPortion') return `placeRulerPortion(${l.from.toFixed(2)}, ${l.to.toFixed(2)}, ${ends})  ${at}`;
  if (c.call === 'placeSeatPortion') return `placeSeatPortion(${l.from.toFixed(2)}, ${l.to.toFixed(2)}, ${ends})  ${at}`;
  if (c.call === 'placeReeferScyePortion') return `placeReeferScyePortion(${l.from.toFixed(2)}, ${l.to.toFixed(2)}, ${ends})  ${at}`;
  if (c.call === 'placeStick') return `placeStick('${l.shaper}', ${l.from.toFixed(2)}, ${l.to.toFixed(2)}, ${ends})  ${at}`;
  return `// no draft places the ${c.label} shaper yet — it needs a loader first  ${at}`;
}

/** What happened where two lays meet: the corner, and what the fillet did about it. */
function joinRow(chain: Chain, join: number): string {
  if (chain.gap) return '⚠ these two do not meet — nothing was run together';
  const f = chain.fillets[join];
  if (f === undefined) return '';
  const corner = `${f.cornerDeg.toFixed(1)}° between them`;
  if (f.why !== null) return `${corner} — ${f.why}`;
  if (f.blend === null) return `${corner} — not faired`;
  const u = unit();
  return `${corner} — filleted, ${f.trimmed.toFixed(2)}${u} off each side, R ${f.radius!.toFixed(2)}${u}`;
}

/**
 * The lines a draft would write for one edge.
 *
 * With no fillet that is the lays, one call each, as it always was. With one it is a single
 * `fairChain` over them, because a *trimmed* lay stops at a place with no name and
 * `seams.ts` wants every stretch to end on a named point — so the faired edge goes into a
 * seam run as one `placed` stretch, not as three.
 */
function codeFor(chain: Chain): string {
  const calls = chain.lays.map(callFor);
  const drawable = chain.lays.every((l) => SHAPERS.find((c) => c.id === l.shaper)?.call !== null);
  if (chain.gap) return [`// ${chain.name} — these lays do not meet; nothing is run together`, ...calls].join('\n');
  if (!drawable || chain.fillets.every((f) => f.blend === null)) return [`// ${chain.name}`, ...calls].join('\n');
  const u = unit();
  return [
    `// ${chain.name}`,
    'fairChain([',
    // The comma goes before the trailing comment, not after it, or the paste does not parse.
    ...calls.map((c) => `  ${c.replace(/\)(\s+\/\/)/, '),$1')}`),
    `], ${state.trim.toFixed(2)})  // fillet ${state.trim.toFixed(2)}${u} each side — a guess, no book states it`,
  ].join('\n');
}

function buildPanel(): void {
  buildBar();
  side.replaceChildren(pageNav('/shaper.html'), panelHead());
  // What just happened — written, failed, read back, nothing to undo — where it is seen without
  // scrolling, not at the foot of a panel taller than the window.
  if (state.said !== '') {
    const said = document.createElement('p');
    said.className = 'pp-note sh-said';
    said.textContent = state.said;
    side.append(said);
  }

  side.append(
    draftPicker(state.module.key, (found) => openDraft(found)),
    modeRow(),
    edgeRow(),
    edgeNote(),
    fadeRow(),
    ...(state.mode === 'draw' ? drawRows() : []),
    snapRow(),
    ...(state.lines.length > 0 ? [againstRow()] : []),
  );

  readout = document.createElement('pre');
  readout.className = 'pp-status';
  readout.style.whiteSpace = 'pre-wrap';
  side.append(readout);

  side.append(keysLegend());
  if (state.locked.length > 0) side.append(laysList());
  side.append(saveButton(), saveNote());

  // The readout is filled by `repaint`, which follows every call to this. Working the
  // placement out here as well would make a keypress cost two of them.
}

function panelHead(): HTMLElement {
  const head = document.createElement('div');
  head.className = 'pp-head';
  head.innerHTML =
    '<h1>Place the shaper</h1>' +
    '<p>Move the shaper until the stretch you want to draw lies where it should, then lock it ' +
    'in. Build a shape out of several. Underneath: the plate, the draft’s construction lines ' +
    'in grey, its pieces in blue, its own points as small marks.</p>';
  return head;
}

/**
 * Which job the hand is on. Drawing a line and laying a shaper against it are one piece of
 * work. At the top, because it is the first thing decided.
 */
function modeRow(): HTMLElement {
  const row = document.createElement('div');
  row.className = 'pp-add';
  for (const [key, label] of [
    ['lay', 'lay a shaper'],
    ['draw', 'draw a line'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(state.mode === key));
    b.addEventListener('click', () => {
      state.mode = key;
      b.blur();
      buildPanel();
      repaint();
    });
    row.append(b);
  }
  return row;
}

function edgeRow(): HTMLElement {
  const edges = edgesOf(state.module.key);
  const named = edges.includes(state.chain);
  const edgeBox = document.createElement('div');
  edgeBox.className = 'pp-add';

  if (edges.length > 0) {
    const chainPick = document.createElement('select');
    // Every edge the draft names, and beside the ones already begun how many lays are on
    // them. A pattern is drawn an edge at a time over several sittings, and which of them
    // are already down belongs in the control that switches between them.
    for (const name of [...edges, SOMETHING_ELSE]) {
      const on = chainLays(name).length;
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = on === 0 ? name : `${name} — ${on} lay${on === 1 ? '' : 's'}`;
      opt.selected = named ? name === state.chain : name === SOMETHING_ELSE;
      chainPick.append(opt);
    }
    chainPick.addEventListener('change', () => {
      // Another edge is another job; the moves that drew this one are not steps to walk back
      // into from there.
      forget(trail);
      state.chain = chainPick.value === SOMETHING_ELSE ? '' : chainPick.value;
      // Stand on the end of whatever was switched to, so the next lock carries that edge on
      // rather than starting adrift from wherever the last one was left.
      standOn('tail');
      buildPanel();
      repaint();
    });
    const wrap = document.createElement('label');
    wrap.textContent = 'drawing ';
    wrap.append(chainPick);
    edgeBox.append(wrap);
  }

  if (edges.length === 0 || !named) {
    const chain = document.createElement('input');
    chain.value = state.chain;
    chain.style.width = '100%';
    chain.placeholder = edges.length === 0 ? 'name this edge — e.g. topside side seam' : 'name it';
    chain.addEventListener('input', () => {
      state.chain = chain.value;
    });
    edgeBox.append(chain);
  }
  return edgeBox;
}

function edgeNote(): HTMLElement {
  const whatFor = document.createElement('p');
  whatFor.className = 'pp-note';
  whatFor.textContent = 'One name per edge. Lays sharing a name chain into one run; the scale check runs across all.';
  return whatFor;
}

function fadeRow(): HTMLElement {
  const fade = document.createElement('div');
  fade.className = 'pp-add';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.05';
  slider.value = String(state.plateOpacity);
  slider.style.width = '160px';
  slider.title = 'How strongly the plate is drawn. Down to place the shaper, up to judge it against the ink';
  // Repaints the canvas only. Rebuilding the panel from here would replace this very input
  // mid-drag and the slider would let go of the mouse.
  slider.addEventListener('input', () => {
    state.plateOpacity = Number(slider.value);
    repaint();
  });
  // No slider where there is no plate to fade: an input that moves nothing is a worse answer
  // than none, and the note above already says why the ground is bare.
  if (state.image !== null) {
    const fadeLabel = document.createElement('label');
    fadeLabel.textContent = 'plate ';
    fadeLabel.append(slider);
    fade.append(fadeLabel);
  }

  // How much of each lay the fillet eats. Same slider rules as the plate's: input repaints,
  // and the panel is rebuilt on release so the tables catch up without the drag letting go.
  const trim = document.createElement('input');
  trim.type = 'range';
  trim.min = '0';
  trim.max = String(1.5 * perInch());
  trim.step = '0.05';
  trim.value = String(state.trim);
  trim.style.width = '160px';
  trim.title =
    'How much is taken off each side of a join before a clothoid bridges it. A guess — no ' +
    'book states one. Zero leaves the lays end to end with their corner, which is what a ' +
    'join landing on a drafted point wants';
  trim.addEventListener('input', () => {
    state.trim = Number(trim.value);
    repaint();
  });
  trim.addEventListener('change', () => {
    buildPanel();
    repaint();
  });
  const trimLabel = document.createElement('label');
  trimLabel.textContent = ` fillet ${state.trim.toFixed(2)}${unit()} `;
  trimLabel.append(trim);
  fade.append(trimLabel);
  return fade;
}

/** Drawing mode's two rows: what is being drawn, and how. */
function drawRows(): HTMLElement[] {
  const noteRow = document.createElement('div');
  noteRow.className = 'pp-add';
  const what = document.createElement('input');
  what.type = 'text';
  what.value = state.what;
  what.size = 28;
  what.title = 'What is being drawn, in your own words. It names the file.';
  what.addEventListener('input', () => {
    state.what = what.value;
    buildPanel();
  });
  const label = document.createElement('label');
  label.append(document.createTextNode('drawing '), what);
  noteRow.append(label);

  const how = document.createElement('p');
  how.className = 'pp-note';
  how.innerHTML =
    '<code>click</code> along the edge as it should run, one point per click &nbsp; ' +
    '<code>backspace</code> take the last one back<br>' +
    '<code>enter</code> save &nbsp; and the line is picked up as the one to lay against<br><br>' +
    `Saved beside the plate as <code>${drawingFile(state.module, state.what).split('/').pop()}</code>, ` +
    `in the draft's own ${unit() === 'cm' ? 'centimetres' : 'inches'}, y up — the same space as ` +
    'the point table. The clicks are yours; the frame is the committed one and this page ' +
    'fits nothing.';
  return [noteRow, how];
}

function snapRow(): HTMLElement {
  const row = document.createElement('div');
  row.className = 'pp-add';
  row.hidden = state.mode === 'draw';
  const snapBox = document.createElement('input');
  snapBox.type = 'checkbox';
  snapBox.checked = state.snapCut;
  snapBox.title =
    'Pin the points the run has to pass through, then swing and size the shaper until it lies on ' +
    'them. Off, the older gesture: the far cut is walked along the shaper with w and s';
  snapBox.addEventListener('change', () => {
    state.snapCut = snapBox.checked;
    buildPanel();
    repaint();
  });
  const snapLabel = document.createElement('label');
  snapLabel.append(snapBox, document.createTextNode(' lay to the pinned points (off: walk the far cut with w/s)'));
  row.append(snapLabel);
  return row;
}

/**
 * Which drawn line this edge is being laid against. Nothing on file says which of a draft's
 * lines belongs to which edge, and guessing by name would be putting words in the tailor's
 * mouth — so it is chosen, and defaults to none.
 */
function againstRow(): HTMLElement {
  const row = document.createElement('div');
  row.className = 'pp-add';
  const box = document.createElement('select');
  const none = document.createElement('option');
  none.value = '';
  none.textContent = '— no line —';
  box.append(none);
  for (const l of state.lines) {
    const opt = document.createElement('option');
    opt.value = l.file;
    opt.textContent = l.what;
    opt.title = l.file;
    opt.selected = l.file === state.against;
    box.append(opt);
  }
  box.addEventListener('change', () => {
    state.against = box.value;
    buildPanel();
    repaint();
  });
  const label = document.createElement('label');
  label.append(document.createTextNode('against '), box);
  row.append(label);
  return row;
}

/**
 * Folded by default: fifteen lines of keys between the readout and the lays table put the
 * table and the save below the fold on every rebuild.
 */
function keysLegend(): HTMLElement {
  const keys = document.createElement('details');
  keys.className = 'pp-note sh-keys';
  keys.hidden = state.mode === 'draw';
  keys.open = state.legendOpen;
  keys.addEventListener('toggle', () => {
    state.legendOpen = keys.open;
  });
  const cutKeys = state.snapCut
    ? ''
    : '<code>w s</code> move the far cut<br>';
  keys.innerHTML =
    '<summary>keys — alt-click or right-click pins, space locks, ⌘Z undoes</summary>' +
    '<code>drag the shaper</code> pick it up wherever you take hold of it, and it swings ' +
    'about there &nbsp; <code>click the paper</code> carry it over<br>' +
    '<code>press a point it is lying on</code> a finger on that point: the shaper seats on it ' +
    'and stays there<br>' +
    '<code>then drag anywhere on the shaper</code> two dials about that point — <b>turn</b> ' +
    'round it to swing, <b>pull away or push in</b> to thread the shaper through it<br>' +
    '<code>alt-click or right-click a drafted point</code> pin it — the run is taken between ' +
    'the pinned points, near the shaper or not &nbsp; <code>t</code> take them all off<br>' +
    '<code>press that point again</code> or <code>esc</code> lift the finger &nbsp; ' +
    'until then the arrows work about it too<br>' +
    '<code>drag elsewhere</code> pan the plate<br>' +
    '<code>← →</code> swing &nbsp; <code>q e</code> a quarter turn &nbsp; ' +
    '<code>↑ ↓</code> scale<br>' +
    '<code>a d</code> slide the pen along the shaper<br>' +
    cutKeys +
    '<code>shift</code> five times the step &nbsp; <code>alt</code> an eighth of it<br>' +
    '<code>f</code> turn the shaper over &nbsp; <code>1…8</code> the curve sticks &nbsp; ' +
    '<code>click</code> any shaper, lapels included<br>' +
    '<code>o</code> grow from the chain’s other end<br>' +
    '<code>space</code> lock this portion &nbsp; <code>⌘Z</code> undo a move, a lock or a delete &nbsp; ' +
    '<code>⇧⌘Z</code> redo ' +
    '&nbsp; <code>enter</code> save';
  return keys;
}

function laysList(): HTMLElement {
  const list = document.createElement('div');
  list.className = 'pp-list';
  const scales = state.locked.map((l) => l.scale / perInch());
  const spread = Math.max(...scales) - Math.min(...scales);

  // One row per lay, hovered to light it on the canvas and crossed off to take it away.
  // Undo covers a lay put down this sitting; a lay read back from the file has nothing else.
  const table = document.createElement('div');
  table.className = 'pp-status';
  const note = (text: string): void => {
    const j = document.createElement('div');
    j.className = 'sh-join';
    j.textContent = text;
    table.append(j);
  };
  const built = chains();
  for (const chain of built) {
    chain.lays.forEach((l, i) => {
      if (i > 0) note(joinRow(chain, i - 1));
      const row = document.createElement('div');
      row.className = 'sh-lay';
      const text = document.createElement('span');
      text.textContent =
        `${l.chain}  ${anchorName(l.a)} → ${anchorName(l.b)}  ${l.from.toFixed(2)}→${l.to.toFixed(2)}  ${sized(l.scale)}` +
        (l.against === undefined ? '' : `  off your line ${l.against.mean.toFixed(3)}/${l.against.worst.toFixed(3)}`);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'pp-del';
      del.textContent = '×';
      del.title = 'take this lay off the board';
      del.addEventListener('click', () => {
        mark('delete');
        settle(trail);
        state.locked = state.locked.filter((k) => k !== l);
        state.lit = null;
        buildPanel();
        repaint();
      });
      row.addEventListener('mouseenter', () => {
        state.lit = l.seq;
        repaint();
      });
      row.addEventListener('mouseleave', () => {
        state.lit = null;
        repaint();
      });
      row.append(text, del);
      table.append(row);
    });
  }
  note(
    spread <= 0.02
      ? `one shaper, one size: spread ${spread.toFixed(3)}`
      : `⚠ spread ${spread.toFixed(3)} — portions at different sizes are different shapers`,
  );
  list.append(table);

  const code = document.createElement('pre');
  code.className = 'pp-status';
  code.style.whiteSpace = 'pre-wrap';
  code.textContent = built.map(codeFor).join('\n\n');
  list.append(code);
  return list;
}

function saveButton(): HTMLElement {
  const save = document.createElement('button');
  save.className = 'pp-add';
  save.textContent = 'save the portions';
  save.disabled = state.locked.length === 0;
  save.addEventListener('click', () => void write());
  return save;
}

function saveNote(): HTMLElement {
  const why = document.createElement('p');
  why.className = 'pp-note';
  why.innerHTML =
    `Saved beside the plate as <code>${saveFile().split('/').pop()}</code>, and read back from ` +
    'it when this draft is opened — so an edge begun today is still on the board tomorrow, ' +
    'and saving a second edge does not take the first one with it. The interval is in ' +
    'inches along the shaper; the two ends are the draft’s own points.<br><br>' +
    `Frame: <code>${frameFileFor(state.module.source.plate ?? '').split('/').pop()}</code>, ` +
    'committed beside the plate. This page fits nothing — the placement is yours and the ' +
    'frame is the plate’s.';
  return why;
}

/** The name a lay would be filed under right now — the box may be empty. */
function chainName(): string {
  return state.chain.trim() === '' ? 'unnamed edge' : state.chain.trim();
}

/** Where in `state.locked` a chain's lays are, in the order they are drawn. */
function chainSlice(name: string): { first: number; last: number } | null {
  const first = state.locked.findIndex((l) => l.chain === name);
  if (first < 0) return null;
  let last = first;
  for (let i = first; i < state.locked.length; i++) if (state.locked[i]!.chain === name) last = i;
  return { first, last };
}

/** The chain's lays, head first. */
function chainLays(name: string): Locked[] {
  return state.locked.filter((l) => l.chain === name);
}

/** Where the current chain starts and stops — both live, and `o` says which one grows. */
function chainEnds(): { end: ChainEnd; at: Point; anchor: Anchor }[] {
  const lays = chainLays(chainName());
  const head = lays[0];
  const tail = lays[lays.length - 1];
  if (head === undefined || tail === undefined) return [];
  return [
    { end: 'head', at: head.a.at, anchor: head.a },
    { end: 'tail', at: tail.b.at, anchor: tail.b },
  ];
}

function lock(): void {
  const p = placement()?.portion;
  if (p === undefined || p === null) return;
  const name = chainName();
  const where = chainSlice(name);
  const atHead = state.end === 'head' && where !== null;
  const line = chosenLine();
  const off = line === null ? null : against(line.points, p.run);
  const judged = line === null || off === null ? null : { line: line.file, what: line.what, ...off };
  // Laying at the head means the hand walked the shaper OUTWARD from where the chain starts,
  // so the record is stored turned round — ends swapped and interval swapped — and put in
  // front of the chain's first lay. `placeOnStick` walks the shaper the other way when
  // `from > to`, and the same two shaper points laid on the same two draft points on the same
  // face is the same similarity: the stored call redraws this exact run.
  const entry: Locked = {
    chain: name,
    shaper: shaper().id,
    from: atHead ? p.to : p.from,
    to: atHead ? p.from : p.to,
    flip: state.flip,
    a: atHead ? p.b : p.a,
    b: atHead ? p.a : p.b,
    scale: p.scale,
    run: atHead ? [...p.run].reverse() : p.run,
    path: atHead ? reverseRun(p.path) : p.path,
    seq: ++state.seq,
    end: atHead ? 'head' : 'tail',
    ...(judged === null ? {} : { against: judged }),
  };
  const at = where === null ? state.locked.length : atHead ? where.first : where.last + 1;
  state.locked = [...state.locked.slice(0, at), entry, ...state.locked.slice(at)];
  // Walking the cut, the pen jumps to the portion's far end and pins there, so the next
  // stretch carries on from where this one stopped — which is how a shape gets built out of
  // several lays. The far end is the same one either way: the hand's own cut, not the
  // chain's new head.
  //
  // Snapping wants the opposite, and wants NOTHING moved. There the ends come from the pinned
  // points, and the next stretch carries on because the hand pins the points it runs between —
  // while `penAt` is where the shaper is being held, so stepping it along would slide the shaper
  // out from under the hand at the moment of locking.
  if (!state.snapCut) {
    const span = p.to - p.from;
    const nextPen = onCard(p.to);
    state.penAt = nextPen;
    state.cutAt = onCard(nextPen + span);
    state.pen = p.b.at;
  }
  // This stretch is drawn. The pin at its outer end stays: it is the one point the next stretch
  // must pass through, and the hand would only put it straight back.
  state.pins = 'id' in p.b ? [p.b.id] : [];
  buildPanel();
  repaint();
}

/**
 * Hang the shaper off the chain's other end instead.
 *
 * The interval is set to walk the shaper away from the chain rather than back over it — so the
 * very next lock carries the edge on in the new direction with the same bite of shaper — and,
 * where the far cut is being walked by hand, the pen goes to that end and pins on it.
 */
function growFromOtherEnd(): void {
  standOn(state.end === 'tail' ? 'head' : 'tail');
}

/**
 * Put the hand on one end of the current chain, ready to carry it on from there.
 *
 * The interval is set to walk the shaper away from the chain rather than back over it — so the
 * very next lock carries the edge on in the new direction with the same bite of shaper — and,
 * where the far cut is being walked by hand, the pen goes to that end and pins on it.
 * Nothing to stand on where the chain is empty; the end is still remembered, so the first
 * lay of a new edge starts the way it was left.
 */
function standOn(want: ChainEnd): void {
  state.pivot = null;
  state.end = want;
  const lays = chainLays(chainName());
  const lay = want === 'head' ? lays[0] : lays[lays.length - 1];
  if (lay === undefined) return;
  const span = Math.abs(state.cutAt - state.penAt);
  // At the head the shaper is walked backwards from the chain's own first arc position; at
  // the tail, forwards from its last. Walking the cut, the pen goes to the chain's outer
  // point; snapping, the shaper is left where it is and the hand carries it to that point.
  if (!state.snapCut) state.pen = (want === 'head' ? lay.a : lay.b).at;
  state.shaper = Math.max(0, SHAPERS.findIndex((c) => c.id === lay.shaper));
  state.flip = lay.flip;
  state.penAt = onCard(want === 'head' ? lay.from : lay.to);
  state.cutAt = onCard(state.penAt + (want === 'head' ? -span : span));
}

/**
 * One file per draft, holding every edge.
 *
 * Not one per edge: the check that matters is one shaper at one size across the whole
 * garment, so the portions that have to be compared belong in the same file.
 */
function saveFile(): string {
  return besidePlate(state.module, 'shaper-portions.json');
}

/**
 * Write the line the hand has drawn, and pick it up again as a line to lay against.
 *
 * Reloading the draft's lines afterwards and choosing the new one is the point of the two
 * modes being one page: a line is drawn in order to lay a shaper against it, so the page hands
 * it straight back rather than making the tailor find it in a box.
 */
async function writeDrawing(): Promise<void> {
  const m = state.module;
  const out = await saveDrawing(
    m,
    state.what,
    state.clicks,
    state.clicks.map((px) => toDraft(px)),
  );
  state.said = out.written !== undefined ? `written: ${out.written}` : `failed: ${out.error}`;
  if (out.written !== undefined) {
    // Handed back from what is in hand rather than re-read: `drawnLinesFor` reads a glob
    // resolved when the page was built, so a file written a second ago is not in it until the
    // page reloads. Waiting for that would be the tailor drawing a line and not finding it.
    const file = drawingFile(m, state.what).split('/').pop() ?? '';
    const drawn: DrawnLine = {
      file,
      draft: m.key,
      what: `${state.what} — clicked by hand`,
      points: state.clicks.map((px) => toDraft(px)),
    };
    state.lines = [...state.lines.filter((l) => l.file !== file), drawn].sort((a, b) => a.file.localeCompare(b.file));
    state.against = file;
    state.mode = 'lay';
  }
  buildPanel();
  repaint();
}

/** One portion as the file holds it — everything needed to lay the shaper back down. */
interface SavedPortion {
  chain: string;
  shaper: string;
  from: number;
  to: number;
  flip: boolean;
  a: string;
  b: string;
  aAt?: [number, number];
  bAt?: [number, number];
  end?: ChainEnd;
  against?: { line: string; what: string; mean: number; worst: number; over: string };
}

/**
 * The portions already on file for this draft, laid back down.
 *
 * Without this the board is empty every time the page is opened, and — worse — saving a
 * second edge would write the file whole and take the first one with it. An armhole is
 * three edges across three pieces and they are not drawn in one sitting.
 *
 * A lay is rebuilt by re-running the very call that was written down, which is the same
 * rule the rest of the page keeps: nothing here redraws a portion its own way. Ends come
 * back off `aAt`/`bAt` where the file has them and off the drafted point of that name
 * otherwise, which is what the files written before those existed carry.
 */
async function loadPortions(): Promise<void> {
  const res = await fetch(`/${saveFile()}`);
  // A draft with no portions file yet is the ordinary case, and the dev server answers it
  // with the page's own HTML at 200 rather than a 404 — so the content type is the test,
  // not the status. Parsing that as JSON throws, and this runs before the panel is built.
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return;
  const doc = (await res.json()) as { draft?: string; portions?: SavedPortion[]; chains?: { trimIn?: number }[] };
  if (doc.draft !== undefined && doc.draft !== state.module.key) {
    state.said = `${saveFile()} holds ${doc.draft}, not this draft — left alone`;
    return;
  }
  const at = (p: SavedPortion, which: 'a' | 'b'): Anchor | null => {
    const name = p[which];
    const xy = which === 'a' ? p.aAt : p.bAt;
    const known = state.points.find((q) => q.id === name);
    if (xy !== undefined) return known === undefined ? { at: { x: xy[0], y: xy[1] } } : { id: name, at: { x: xy[0], y: xy[1] } };
    return known === undefined ? null : { id: name, at: known.at };
  };
  const back: Locked[] = [];
  let dropped = 0;
  for (const p of doc.portions ?? []) {
    const found = SHAPERS.findIndex((c) => c.id === p.shaper);
    const a = at(p, 'a');
    const b = at(p, 'b');
    if (found < 0 || a === null || b === null) {
      dropped++;
      continue;
    }
    try {
      const { segments, scale } = placeOnStick(SHAPERS[found]!.stick, p.from, p.to, a.at, b.at, p.flip);
      const path: Path = { start: a.at, segments };
      back.push({
        chain: p.chain,
        shaper: p.shaper,
        from: p.from,
        to: p.to,
        flip: p.flip,
        a,
        b,
        scale,
        run: flatten(path, 0.01),
        path,
        seq: ++state.seq,
        end: p.end ?? 'tail',
        // The figure the lay was judged by comes back with it, or the column is empty tomorrow.
        ...(p.against === undefined
          ? {}
          : {
              against: {
                line: p.against.line,
                what: p.against.what,
                mean: p.against.mean,
                worst: p.against.worst,
                counted: Number(p.against.over.split('/')[0]),
                of: Number(p.against.over.split('/')[1]),
              },
            }),
      });
    } catch {
      dropped++;
    }
  }
  if (back.length === 0) return;
  state.locked = back;
  state.trim = doc.chains?.[0]?.trimIn ?? state.trim;
  state.chain = back[back.length - 1]!.chain;
  standOn('tail');
  state.said =
    `${back.length} portion${back.length === 1 ? '' : 's'} read back from ${saveFile().split('/').pop()}` +
    `${dropped === 0 ? '' : ` — ${dropped} could not be laid back down`}`;
}

async function write(): Promise<void> {
  const file = saveFile();
  const body = {
    file,
    doc: {
      draft: state.module.key,
      source: `${state.module.source.bookTitle}, ${state.module.source.at}`,
      what: 'portions of a tailor\'s shaper, placed by hand over the plate',
      units: `${unit()} — the interval is measured along the shaper, the ends are in the draft's own space, y up`,
      frame: frameFileFor(state.module.source.plate ?? ''),
      measures: state.module.exampleMeasures,
      portions: chains().flatMap((c) =>
        c.lays.map((l) => ({
          chain: l.chain,
          shaper: l.shaper,
          from: Number(l.from.toFixed(4)),
          to: Number(l.to.toFixed(4)),
          flip: l.flip,
          a: anchorName(l.a),
          b: anchorName(l.b),
          // The two ends as places as well as names, so the board comes back exactly when
          // the page is opened again — including a lay with an end on no drafted point,
          // which has a name of `—` and nothing else to find it by.
          aAt: [Number(l.a.at.x.toFixed(4)), Number(l.a.at.y.toFixed(4))],
          bAt: [Number(l.b.at.x.toFixed(4)), Number(l.b.at.y.toFixed(4))],
          scale: Number(l.scale.toFixed(4)),
          end: l.end,
          // What the shaper drew against what the tailor drew, where a line was being laid
          // against — the check on the shape, carried with the lay rather than left on screen.
          ...(l.against === undefined
            ? {}
            : {
                against: {
                  line: l.against.line,
                  what: l.against.what,
                  mean: Number(l.against.mean.toFixed(4)),
                  worst: Number(l.against.worst.toFixed(4)),
                  over: `${l.against.counted}/${l.against.of}`,
                },
              }),
          call: callFor(l),
        })),
      ),
      // What was done at the joins, without which the file records a shape one trim length
      // away from the one that was on the screen. The trim is a guess and says so.
      chains: chains().map((c) => ({
        name: c.name,
        trimIn: Number(state.trim.toFixed(4)),
        trimIsAGuess: 'no book states how much of a lay a fillet takes; chosen against the plate',
        joins: c.fillets.map((f) => ({
          after: f.after,
          cornerDeg: Number(f.cornerDeg.toFixed(2)),
          trimmed: Number(f.trimmed.toFixed(4)),
          ...(f.radius === null ? {} : { radius: Number(f.radius.toFixed(3)) }),
          ...(f.why === null ? {} : { notFaired: f.why }),
        })),
        call: codeFor(c),
      })),
    },
  };
  const out = await saveBeside(file, body.doc);
  state.said = out.written !== undefined ? `written: ${out.written}` : `failed: ${out.error}`;
  buildPanel();
}

/** Typing in the chain's name must not swing the shaper. */
function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (el === null) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/**
 * How much one press moves the shaper: the ordinary step, five of them, or an eighth of one.
 *
 * One base times one factor rather than three independent tables, so that a shifted press
 * is exactly five ordinary presses — including the scale, where five multiplications is
 * `1.02 ** 5` and not `1.10`.
 */
function stepFactor(e: KeyboardEvent): number {
  return e.shiftKey ? 5 : e.altKey ? 0.125 : 1;
}

window.addEventListener('keydown', (e) => {
  if (isTyping(e.target)) return;
  // Drawing a line takes only two keys of its own. The shaper's controls are meaningless with
  // no shaper in hand, and a key that did nothing would be a lie about the mode.
  if (state.mode === 'draw') {
    if (e.code === 'Backspace' && state.clicks.length > 0) {
      e.preventDefault();
      state.clicks.pop();
      buildPanel();
      repaint();
    } else if (e.code === 'Enter' && state.clicks.length > 1) {
      e.preventDefault();
      void writeDrawing();
    }
    return;
  }
  // Everything here is read off `e.code` — the physical key — rather than `e.key`, which
  // carries the modifiers with it: shift makes `a` into `A` and alt on a Mac makes it `å`,
  // and both would fall straight through this switch while the legend promised otherwise.
  //
  // The standard undo, and the same one the Plate page takes, with redo on its own shift.
  // Before the modifier bail below, which is there to keep the browser's own chords out of the
  // shaper's controls.
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
    e.preventDefault();
    if (e.shiftKey) walkOn();
    else walkBack();
    return;
  }
  if (e.metaKey || e.ctrlKey) return;
  // A shaper by its own number, as the toolbar labels them. After the modifier bail, so ⌘1
  // still belongs to the browser's tabs. A number past the end of the drawer does nothing.
  const digit = /^Digit([1-9])$/.exec(e.code);
  if (digit !== null) {
    if (SHAPERS[Number(digit[1]) - 1]?.lapel === true) return;
    takeCard(Number(digit[1]) - 1);
    e.preventDefault();
    buildBar();
    repaint();
    return;
  }
  const step = stepFactor(e);
  const swing = 2 * step;
  const along = 0.25 * step;
  const grow = 1.02 ** step;
  // Keeping at least a stretch between the pen and the cut: a portion with no length has no
  // chord to place along, and `placeOnStick` says so rather than guessing.
  const keepApart = (): void => {
    if (Math.abs(state.cutAt - state.penAt) >= MIN_PORTION_IN) return;
    state.cutAt = onCard(state.penAt + Math.sign(state.cutAt - state.penAt || 1) * MIN_PORTION_IN);
  };
  // Where the board was before this key, remembered AFTER the switch: a key the switch does not
  // handle, and a `w` while snapping, both leave without a step to their name. The key's own
  // code is the gesture, so a held arrow is one step and a different key starts another.
  const before = held();
  switch (e.code) {
    case 'ArrowLeft': state.swingDeg -= swing; break;
    case 'ArrowRight': state.swingDeg += swing; break;
    case 'ArrowUp': state.scale *= grow; break;
    case 'ArrowDown': state.scale /= grow; break;
    case 'KeyA': state.penAt = onCard(state.penAt - along); keepApart(); break;
    case 'KeyD': state.penAt = onCard(state.penAt + along); keepApart(); break;
    // The far cut is the other gesture's alone: while the portion is coming from the points
    // the shaper is on, a key that moved a figure nothing reads would be a lie about the mode.
    case 'KeyW': if (state.snapCut) return; state.cutAt = onCard(state.cutAt + along); keepApart(); break;
    case 'KeyS': if (state.snapCut) return; state.cutAt = onCard(state.cutAt - along); keepApart(); break;
    case 'KeyF': state.flip = !state.flip; break;
    // A quarter turn, which the arrows would take forty-five presses to reach. The shaper a
    // tailor wants is often the one in hand stood on its end.
    case 'KeyQ': state.swingDeg -= 90; break;
    case 'KeyE': state.swingDeg += 90; break;
    case 'KeyO': growFromOtherEnd(); break;
    // Its own key rather than a second job for `esc`, which lifts the finger: a hand holding a
    // finger down should not have to lift it to take the pins off.
    case 'KeyT': state.pins = []; break;
    case 'Escape': state.pivot = null; break;
    case 'Space': lock(); break;
    case 'Enter': if (state.locked.length > 0) void write(); break;
    default: return;
  }
  remember(trail, before, e.code, performance.now());
  e.preventDefault();
  // The drawer and the readout are all a move changes; the panel is rebuilt by the keys that
  // change it, which are lock and save. Rebuilding it on every arrow made a select let go.
  buildBar();
  repaint();
});

/**
 * Open another draft: the board is not this one's, and the URL says which it is.
 *
 * Everything else draft-scoped is cleared inside `openPlate` — the frame, the plate, the
 * points, the pinned ones, the edge name, the chosen line.
 */
function openDraft(found: DraftModule<unknown>): void {
  state.module = found;
  state.locked = [];
  state.said = '';
  setDraftInHash(found.key);
  void openPlate();
}

async function openPlate(): Promise<void> {
  state.frame = null;
  state.image = null;
  state.extent = undefined;
  state.pieceRuns = [];
  state.points = [];
  // Point ids belong to the draft they were read off; a pin must not survive into the next.
  state.pins = [];
  // Nor do the moves: a step of the trail names points and a board this draft does not have.
  forget(trail);
  const m = state.module;
  const stage = await openStage(m);
  state.frame = stage.frame;
  state.extent = stage.extent;
  if (stage.noPlate !== null) {
    state.said = `${stage.noPlate} Drawn on its own paper, with nothing under the shaper but the draft.`;
  }
  readDraft(stage);
  state.lines = drawnLinesFor(m.key, m.source.plate);
  // A line chosen against one draft must not survive into the next.
  state.against = '';
  // The draft's own first edge, which for every coat is the back scye — this page's own
  // reason to exist. A name typed against one draft must not survive into the next.
  state.chain = edgesOf(m.key)[0] ?? '';
  // Printed size and the starting fillet, in this draft's units.
  state.scale = perInch();
  state.swingDeg = 0;
  state.trim = TRIM_IN * perInch();
  // Reading the board back must never stop the page coming up: a file that is malformed, or
  // from another draft, or not there at all, leaves an empty board and a note.
  try {
    await loadPortions();
  } catch (err) {
    state.said = `could not read ${saveFile().split('/').pop()}: ${String(err)}`;
  }
  // Start on the live end of the edge in hand, or failing one in the middle of the draft — not
  // at whatever point the table lists first, with a thirty-inch shaper laid across the plate.
  state.pen = chainEnds().find((c) => c.end === state.end)?.at ?? centreOf(state.points);
  state.image = stage.image;
  buildPanel();
  repaint();
  view.fitToWindow();
}

/** The middle of the draft's points, for a shaper with nowhere better to start. */
function centreOf(points: readonly { at: Point }[]): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  const xs = points.map((p) => p.at.x);
  const ys = points.map((p) => p.at.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

// A hash typed in, or arrived at from another page's link. `setDraftInHash` replaces the entry
// rather than adding one, so this never fires for the page's own writing.
window.addEventListener('hashchange', () => {
  const found = draftInUrl();
  if (found.key !== state.module.key) openDraft(found);
});

// Opened with no hash, or one naming a draft that has been renamed away: the URL is made to say
// which draft this actually is, so it can be kept and shared from the moment it comes up.
setDraftInHash(state.module.key);
void openPlate();
