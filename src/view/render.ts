/**
 * Scene -> SVG DOM.
 *
 * This is the only file in `view/` that touches the DOM; `viewport.ts` stays
 * pure so the maths can be unit-tested headlessly.
 *
 * Two structural decisions carry the whole design:
 *
 *  1. **The viewport is one attribute.** Everything world-space lives under a
 *     single root `<g>` whose `transform` is the viewport. Pan and zoom
 *     therefore rewrite one string; no geometry is recomputed and nothing is
 *     rebuilt.
 *
 *  2. **A piece's path is drawn in local coordinates**, inside a per-piece
 *     `<g>` carrying `toSvgMatrix(piece.transform)`, so moving a piece
 *     rewrites one transform and no geometry.
 *
 * DOM nodes are reused between frames, keyed by `data-piece-id`, and created
 * or removed only when a piece really appears or disappears — a pan or a
 * hover fires a frame per pointermove and must not stutter. Nothing here
 * ever calls `innerHTML`.
 *
 * Screen-space marks (the inspect ring, the measure readout) sit in a layer
 * outside the root transform, so they keep a constant pixel size at every
 * zoom instead of ballooning with the geometry.
 */

import { toSvgD } from '../geom/path';
import { applyToPath, toSvgMatrix } from '../geom/mat';
import { curvatureCombRuns } from '../geom/comb';
import type { Path, Point } from '../geom/types';
import type { Annotation, Piece, PieceId, Scene } from '../model/types';
import { annotationsOf } from '../model/scene';
import type { JoinGhost } from '../model/joinPreview';
import type { Overlay } from './overlay';
import { frameToWorldMatrix, type PlateFrame } from './plateFrame';

/** The plate laid under the draft: which file, its frame, and how faded. */
export interface PlateOverlay {
  readonly href: string;
  readonly frame: PlateFrame;
  readonly opacity: number;
  /** The plate's natural pixel size — svg images default to zero, not natural. */
  readonly width: number;
  readonly height: number;
  /**
   * Hand placement, in world units, on top of the frame. The frame's scale is
   * proven and stays; where a plate draws a genuinely different garment (the
   * sleeve's Section B) the tailor lays it by hand — the seat ruler's rule,
   * placed and never fitted.
   */
  readonly nudge?: { readonly x: number; readonly y: number };
  /** Hand scaling on top of the frame, 1 = the frame's own scale. */
  readonly handScale?: number;
}
import type { Viewport } from './types';
import { unturnVector, viewMatrix, visibleWorldBounds, worldToScreen } from './viewport';
import { formatWorldLength } from '../units';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The whole visual language in one place, so M5's toolbar and status bar can
 * import it and match rather than guessing hex codes.
 *
 * Warm paper background, near-black outlines, a single burnt-orange accent
 * for whatever is being pointed out, and a red reserved for warnings.
 */
export const PALETTE = {
  background: '#faf8f4',
  gridMinor: '#e8e2d6',
  gridMajor: '#d6cdb9',
  // Fills are deliberately translucent: pattern pieces are routinely laid over
  // one another (a topside over an underside, a duplicate over its original),
  // and an opaque fill hides exactly the comparison you want to make.
  pieceFill: 'rgba(226, 216, 196, 0.45)',
  pieceStroke: '#33312c',
  accent: '#c2570c',
  handleFill: '#ffffff',
  warning: '#b4232a',
  construction: '#8a8578',
  sweep: '#a99c7d',
  // Cool against the warm paper, so a comb reads as an instrument laid over
  // the pattern rather than as part of the draft.
  comb: 'rgba(38, 110, 150, 0.45)',
  combSpine: '#1d5f85',
  // Same cool family as the comb: a ghost is an instrument for checking a
  // seam, not a piece, and must never be mistaken for one at a glance.
  ghostFill: 'rgba(38, 110, 150, 0.14)',
  ghostStroke: '#1d5f85',
  // The sewing line is part of the pattern, not an instrument laid over it, so
  // it stays in the piece's own ink — lightened, because it is the quieter of
  // the two lines a cutter reads off a pattern piece.
  sewing: 'rgba(51, 49, 44, 0.55)',
  text: '#33312c',
  textHalo: '#faf8f4',
} as const;

/** Stroke widths and handle radii, all in screen pixels. */
const METRICS = {
  pieceStrokeWidth: 1.4,
  gridStrokeWidth: 1,
  overlayStrokeWidth: 2,
  ringRadius: 6,
  tickRadius: 4,
  labelFontSize: 12,
  guideStrokeWidth: 1,
  guideDash: '7 3 2 3',
  sweepDash: '3 3',
  // A fold line is a marking on the cloth, so it is drawn solid and in the
  // piece's own ink, just lighter than the outline it sits inside.
  foldStrokeWidth: 1.1,
  markRadius: 2.5,
  markLabelDx: 5,
  markLabelDy: 5,
  measureLabelGap: 12,
  combStrokeWidth: 0.8,
  combSpineWidth: 1.4,
  ghostStrokeWidth: 1.4,
  ghostDash: '5 4',
  // Short and even, so the line the pieces are joined on reads as stitches
  // rather than as another edge — it is neither piece's outline, it is where
  // they are held together.
  stitchStrokeWidth: 1.2,
  stitchDash: '3 3',
} as const;

type GuideRole = Extract<Annotation, { kind: 'guide' }>['role'];

/**
 * Ink and dash per guide role, as exhaustive records so that adding a role to
 * `Annotation` fails to compile here rather than drawing in some default.
 *
 * The two working roles are dashed and in the construction greys — a cutter's
 * pencil lines. A fold is solid and in the piece's own ink, because it is not a
 * working line: it stays on the finished cloth, like the dart it sits beside.
 * A marking — a pocket mouth, a welt, a vent, a pitch tick — is drawn the same
 * way and for the same reason.
 */
const GUIDE_STROKE: Record<GuideRole, string> = {
  construction: PALETTE.construction,
  sweep: PALETTE.sweep,
  fold: PALETTE.pieceStroke,
  marking: PALETTE.pieceStroke,
  optional: PALETTE.pieceStroke,
};

const GUIDE_DASH: Record<GuideRole, string> = {
  construction: METRICS.guideDash,
  sweep: METRICS.sweepDash,
  fold: 'none',
  marking: 'none',
  optional: METRICS.guideDash,
};

/**
 * Grid spacings in inches, finest first.
 *
 * A tailor's rule is divided in halves down to sixteenths and then in whole
 * inches, feet and yards — never in decades. The renderer picks the finest
 * step from this ladder whose on-screen spacing still reads as a grid, so
 * zooming in reveals eighths rather than an arbitrary 0.1in.
 */
const GRID_STEPS_IN: readonly number[] = [1 / 8, 1 / 4, 1 / 2, 1, 2, 6, 12, 36, 144];

/** Below this many pixels the grid stops reading as a grid, so the step moves up the ladder. */
const GRID_MIN_PX = 7;

/**
 * Length of `a`->`b` as a fractional-inch label.
 *
 * Lives here because the measure tool puts this in the status bar and the
 * renderer draws it on the canvas, and the two must not be able to disagree.
 */
export function measurementLabel(a: Point, b: Point): string {
  return formatWorldLength(Math.hypot(b.x - a.x, b.y - a.y));
}

/**
 * Which annotations the "Construction" toggle leaves on screen.
 *
 * Off, it clears the working lines and the numbered points — that is what the
 * toggle is for, looking at the pattern rather than at how it was drafted. What
 * the finished piece carries stays: fold lines, the markings beside them (a pocket
 * mouth, a welt, a vent, a pitch tick) and the buttons. A pleat is part of the
 * pattern exactly as the dart cut into the underside's waist is, a pocket is part
 * of it the same way, and switching off construction lines is not a request to
 * lose either. (It also means Spread moves a piece away from them, since
 * annotations are world-space — the same standing limitation every guide has.)
 */
export function shownAnnotations(scene: Scene, showConstruction: boolean): readonly Annotation[] {
  const all = annotationsOf(scene);
  if (showConstruction) return all;
  return all.filter((a) => a.kind === 'button' || (a.kind === 'guide' && a.role !== 'construction' && a.role !== 'sweep'));
}

interface PieceNodes {
  group: SVGGElement;
  outline: SVGPathElement;
  lastTransform: string;
  /** Path identity, so a static scene never re-serialises its `d` strings. */
  lastPath: Path | null;
}

interface SewingNodes {
  path: SVGPathElement;
  lastTransform: string;
  lastLine: Path | null;
}

interface GhostNodes {
  /** Untransformed, so world-space parts of the ghost can live in it. */
  group: SVGGElement;
  /** Carries the ghost's own local -> world transform; the outline is in it. */
  placed: SVGGElement;
  outline: SVGPathElement;
  net: SVGPathElement;
  stitch: SVGLineElement;
  lastTransform: string;
  lastD: string;
  lastNetD: string;
}

export class Renderer {
  private readonly svg: SVGSVGElement;
  private readonly root: SVGGElement;
  private readonly plateLayer: SVGGElement;
  private readonly plateImage: SVGImageElement;
  private lastPlateHref: string | null = null;
  private readonly gridLayer: SVGGElement;
  private readonly annotationLayer: SVGGElement;
  private readonly combLayer: SVGGElement;
  private readonly piecesLayer: SVGGElement;
  private readonly ghostLayer: SVGGElement;
  private readonly sewingLayer: SVGGElement;
  private readonly overlayWorldLayer: SVGGElement;
  private readonly screenLayer: SVGGElement;
  private readonly overlayScreenLayer: SVGGElement;

  private readonly gridPool: ElementPool<'line'>;
  private readonly guidePool: ElementPool<'line'>;
  private readonly markPool: ElementPool<'circle'>;
  private readonly markTextPool: ElementPool<'text'>;
  private readonly buttonPool: ElementPool<'path'>;
  private readonly combPool: ElementPool<'line'>;
  private readonly combSpinePool: ElementPool<'polyline'>;
  private readonly overlayLinePool: ElementPool<'line'>;
  private readonly overlayCirclePool: ElementPool<'circle'>;
  private readonly overlayTextPool: ElementPool<'text'>;

  private readonly pieces = new Map<PieceId, PieceNodes>();
  private readonly ghosts = new Map<string, GhostNodes>();
  private readonly sewingLines = new Map<PieceId, SewingNodes>();
  private lastRootTransform = '';
  private lastGridKey = '';
  private lastCombPieces: readonly Piece[] | null = null;
  private lastAnnSource: readonly Annotation[] | undefined | null = null;
  private lastAnnShow: boolean | null = null;
  private lastAnnScale = 0;
  private lastAnnTurns = -1;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    this.svg.style.backgroundColor = PALETTE.background;

    this.root = el('g');
    this.root.setAttribute('class', 've-root');
    this.gridLayer = el('g');
    this.gridLayer.setAttribute('class', 've-grid');
    // The plate image, when a frame places one: above the grid (the scan is
    // opaque paper and would hide it), below everything drafted — the draft
    // is the subject, the engraving the witness under it.
    this.plateLayer = el('g');
    this.plateLayer.setAttribute('class', 've-plate-layer');
    this.plateImage = el('image');
    this.plateLayer.append(this.plateImage);
    // ABOVE the pieces, not behind them. Pieces carry an opaque fill, so a
    // construction line drawn underneath is simply invisible — which defeats
    // the entire purpose of being able to check the draft against the diagram.
    this.annotationLayer = el('g');
    this.annotationLayer.setAttribute('class', 've-annotations');
    this.piecesLayer = el('g');
    this.piecesLayer.setAttribute('class', 've-pieces');
    this.combLayer = el('g');
    this.combLayer.setAttribute('class', 've-comb');
    // Above the pieces so it is never hidden under an opaque fill, below the
    // comb and the ghosts: a sewing line is part of the pattern, and those two
    // are instruments laid over it.
    this.sewingLayer = el('g');
    this.sewingLayer.setAttribute('class', 've-sewing');
    // Above everything else world-space: a ghost is what the user turned the
    // join view on to look at, so it must never be hidden under a piece,
    // a construction line, or the comb.
    this.ghostLayer = el('g');
    this.ghostLayer.setAttribute('class', 've-ghosts');
    this.overlayWorldLayer = el('g');
    this.overlayWorldLayer.setAttribute('class', 've-overlay-world');
    this.root.append(
      this.gridLayer,
      this.plateLayer,
      this.piecesLayer,
      this.sewingLayer,
      this.annotationLayer,
      this.combLayer,
      this.ghostLayer,
      this.overlayWorldLayer,
    );

    // Screen-space layer: NOT under the viewport transform, so its contents
    // are already in CSS pixels and keep a constant size under zoom.
    this.screenLayer = el('g');
    this.screenLayer.setAttribute('class', 've-screen');
    this.overlayScreenLayer = el('g');
    this.overlayScreenLayer.setAttribute('class', 've-overlay-screen');
    this.screenLayer.append(this.overlayScreenLayer);

    this.svg.append(this.root, this.screenLayer);

    this.gridPool = new ElementPool(this.gridLayer, 'line');
    this.guidePool = new ElementPool(this.annotationLayer, 'line');
    this.markPool = new ElementPool(this.annotationLayer, 'circle');
    this.markTextPool = new ElementPool(this.annotationLayer, 'text');
    this.buttonPool = new ElementPool(this.annotationLayer, 'path');
    this.combPool = new ElementPool(this.combLayer, 'line');
    this.combSpinePool = new ElementPool(this.combLayer, 'polyline');
    this.overlayLinePool = new ElementPool(this.overlayWorldLayer, 'line');
    this.overlayCirclePool = new ElementPool(this.overlayScreenLayer, 'circle');
    this.overlayTextPool = new ElementPool(this.overlayScreenLayer, 'text');
  }

  render(
    scene: Scene,
    vp: Viewport,
    overlay: Overlay | null,
    showAnnotations = true,
    showComb = false,
    ghosts: readonly JoinGhost[] = [],
    sewingLines: Readonly<Record<string, Path>> = {},
    plate: PlateOverlay | null = null,
  ): void {
    this.renderViewport(vp);
    this.renderGrid(vp);
    this.renderPlate(plate);
    if (
      scene.annotations !== this.lastAnnSource ||
      showAnnotations !== this.lastAnnShow ||
      vp.scale !== this.lastAnnScale ||
      vp.turns !== this.lastAnnTurns
    ) {
      this.lastAnnSource = scene.annotations;
      this.lastAnnShow = showAnnotations;
      this.lastAnnScale = vp.scale;
      this.lastAnnTurns = vp.turns;
      this.renderAnnotations(shownAnnotations(scene, showAnnotations), vp);
    }
    this.renderPieces(scene);
    this.renderSewingLines(scene, sewingLines);
    this.renderComb(showComb ? scene : null);
    this.renderGhosts(ghosts);
    this.renderOverlay(overlay, vp);
  }

  // -- the plate under the draft ---------------------------------------------

  /**
   * The book's plate laid under the pieces through its calibration frame.
   *
   * The `<image>` lives in its own world layer, so the viewport transform is
   * free; the frame supplies the image's own `matrix()`. Width and height are
   * the plate's natural pixels (svg images default to zero, not to natural
   * size) — the caller has them because the plate panel already loaded the
   * same file.
   */
  private renderPlate(plate: PlateOverlay | null): void {
    if (plate === null) {
      if (this.lastPlateHref !== null) {
        this.plateImage.removeAttribute('href');
        this.plateLayer.setAttribute('display', 'none');
        this.lastPlateHref = null;
      }
      return;
    }
    this.plateLayer.removeAttribute('display');
    if (plate.href !== this.lastPlateHref) {
      this.plateImage.setAttribute('href', plate.href);
      this.plateImage.setAttribute('width', String(plate.width));
      this.plateImage.setAttribute('height', String(plate.height));
      this.lastPlateHref = plate.href;
    }
    const nudge = plate.nudge ?? { x: 0, y: 0 };
    this.plateImage.setAttribute(
      'transform',
      `translate(${nudge.x} ${nudge.y}) scale(${plate.handScale ?? 1}) ` +
        `matrix(${frameToWorldMatrix(plate.frame).join(' ')})`,
    );
    this.plateImage.setAttribute('opacity', String(plate.opacity));
  }

  // -- sewing lines ----------------------------------------------------------

  /**
   * The line each piece is sewn on, a seam allowance inside the line it is cut
   * on — `draft/allowances.ts` decides how far in, edge by edge.
   *
   * Matched to pieces by **label**, so it survives a piece being moved, turned
   * or mirrored (all of which live in the transform).
   *
   * Drawn inside the piece's own transform, exactly as the outline is, so the
   * two cannot drift apart by a rounding error.
   */
  private renderSewingLines(scene: Scene, lines: Readonly<Record<string, Path>>): void {
    const live = new Set<PieceId>();

    for (const piece of scene.pieces) {
      const line = piece.label === undefined ? undefined : lines[piece.label];
      if (line === undefined) continue;
      live.add(piece.id);

      let nodes = this.sewingLines.get(piece.id);
      if (nodes === undefined) {
        const path = el('path');
        path.setAttribute('fill', 'none');
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('stroke', PALETTE.sewing);
        path.setAttribute('stroke-width', String(METRICS.stitchStrokeWidth));
        path.setAttribute('stroke-dasharray', METRICS.stitchDash);
        nodes = { path, lastTransform: '', lastLine: null };
        this.sewingLines.set(piece.id, nodes);
        this.sewingLayer.append(path);
      }

      const transform = toSvgMatrix(piece.transform);
      if (transform !== nodes.lastTransform) {
        nodes.path.setAttribute('transform', transform);
        nodes.lastTransform = transform;
      }
      if (line !== nodes.lastLine) {
        nodes.path.setAttribute('d', toSvgD(line));
        nodes.lastLine = line;
      }
    }

    for (const [id, nodes] of this.sewingLines) {
      if (live.has(id)) continue;
      nodes.path.remove();
      this.sewingLines.delete(id);
    }
  }

  // -- join preview ghosts --------------------------------------------------

  /**
   * Ghost copies of a piece laid open flat along a seam (`model/joinPreview.ts`),
   * drawn distinctly from a real piece — translucent, dashed, in the comb's
   * cool ink rather than the pattern's own — so a preview is never mistaken
   * for a piece that is actually there. Never added to `scene.pieces`, so
   * nothing that walks the pieces — the fit bbox, the curvature comb,
   * `model/joinPreview.ts`'s own lookup — ever sees a ghost.
   *
   * The pieces are shown lapped by their seam allowance, so a ghost *overlaps*
   * the piece it is joined to rather than butting it. The line they are sewn on
   * is drawn down that lap, which is what says the overlap is allowance and not
   * a mistake.
   */
  private renderGhosts(ghosts: readonly JoinGhost[]): void {
    const live = new Set<string>();

    for (const ghost of ghosts) {
      live.add(ghost.key);
      const nodes = this.ensureGhost(ghost.key);
      this.updateGhost(nodes, ghost);
    }

    for (const [key, nodes] of this.ghosts) {
      if (live.has(key)) continue;
      nodes.group.remove();
      this.ghosts.delete(key);
    }
  }

  private ensureGhost(key: string): GhostNodes {
    const existing = this.ghosts.get(key);
    if (existing !== undefined) return existing;

    const group = el('g');
    group.setAttribute('data-ghost-key', key);
    const placed = el('g');
    const outline = el('path');
    outline.setAttribute('vector-effect', 'non-scaling-stroke');
    outline.setAttribute('stroke-linejoin', 'round');
    outline.setAttribute('fill', PALETTE.ghostFill);
    outline.setAttribute('stroke', PALETTE.ghostStroke);
    outline.setAttribute('stroke-width', String(METRICS.ghostStrokeWidth));
    outline.setAttribute('stroke-dasharray', METRICS.ghostDash);
    // The ghost's own sewing line, drawn inside its transform like the outline.
    // In the ghost's ink rather than the pattern's, because it belongs to the
    // preview: what it is there to show is that it lands on the other piece's.
    const net = el('path');
    net.setAttribute('fill', 'none');
    net.setAttribute('vector-effect', 'non-scaling-stroke');
    net.setAttribute('stroke-linejoin', 'round');
    net.setAttribute('stroke', PALETTE.ghostStroke);
    net.setAttribute('stroke-width', String(METRICS.stitchStrokeWidth));
    net.setAttribute('stroke-dasharray', METRICS.stitchDash);
    placed.append(outline, net);

    // The stitching is already in world space — it belongs to the join, not to
    // either piece — so it sits outside `placed` and takes no transform.
    const stitch = el('line');
    stitch.setAttribute('vector-effect', 'non-scaling-stroke');
    stitch.setAttribute('stroke', PALETTE.ghostStroke);
    stitch.setAttribute('stroke-width', String(METRICS.stitchStrokeWidth));
    stitch.setAttribute('stroke-dasharray', METRICS.stitchDash);
    group.append(placed, stitch);

    const nodes: GhostNodes = { group, placed, outline, net, stitch, lastTransform: '', lastD: '', lastNetD: '' };
    this.ghosts.set(key, nodes);
    this.ghostLayer.append(group);
    return nodes;
  }

  private updateGhost(nodes: GhostNodes, ghost: JoinGhost): void {
    const transform = toSvgMatrix(ghost.transform);
    if (transform !== nodes.lastTransform) {
      nodes.placed.setAttribute('transform', transform);
      nodes.lastTransform = transform;
    }
    const d = toSvgD(ghost.path);
    if (d !== nodes.lastD) {
      nodes.outline.setAttribute('d', d);
      nodes.lastD = d;
    }

    const netD = ghost.net === null ? '' : toSvgD(ghost.net);
    if (netD !== nodes.lastNetD) {
      if (netD === '') nodes.net.setAttribute('visibility', 'hidden');
      else {
        nodes.net.removeAttribute('visibility');
        nodes.net.setAttribute('d', netD);
      }
      nodes.lastNetD = netD;
    }

    if (ghost.stitch === null) {
      nodes.stitch.setAttribute('visibility', 'hidden');
      return;
    }
    nodes.stitch.removeAttribute('visibility');
    nodes.stitch.setAttribute('x1', String(ghost.stitch.a.x));
    nodes.stitch.setAttribute('y1', String(ghost.stitch.a.y));
    nodes.stitch.setAttribute('x2', String(ghost.stitch.b.x));
    nodes.stitch.setAttribute('y2', String(ghost.stitch.b.y));
  }

  // -- curvature comb --------------------------------------------------------

  /**
   * Quills along every curved seam, with a spine joining their tips.
   *
   * Drawn in world space, above the pieces, and combed **after** each piece's
   * transform is applied — the transforms here are rigid, so curvature is the
   * same either way, but a piece that has been moved or mirrored must still
   * get its comb in the right place.
   *
   * Read the spine, not the quills: a step in it is a curvature jump, a
   * crossing is an inflection, a spike is a near-cusp.
   */
  private renderComb(scene: Scene | null): void {
    if (scene === null) {
      if (this.lastCombPieces !== null) {
        this.lastCombPieces = null;
        this.combPool.take(0);
        this.combSpinePool.take(0);
      }
      return;
    }

    // The solve below is per-quill Gauss–Legendre quadrature over every curved
    // seam of every piece — worth skipping on the many redraws (panning,
    // zooming, hovering a tool) where the pieces themselves have not changed
    // since last time.
    if (scene.pieces === this.lastCombPieces) return;
    this.lastCombPieces = scene.pieces;

    const runs = scene.pieces.flatMap((piece) =>
      curvatureCombRuns(applyToPath(piece.transform, piece.path)),
    );
    const quills = runs.flat();

    const lines = this.combPool.take(quills.length);
    quills.forEach((q, i) => {
      const line = lines[i]!;
      setLine(line, q.at.x, q.at.y, q.tip.x, q.tip.y);
      line.setAttribute('stroke', PALETTE.comb);
      line.setAttribute('stroke-width', String(METRICS.combStrokeWidth));
      line.setAttribute('vector-effect', 'non-scaling-stroke');
    });

    // One spine per unbroken run of curve. Joining tips across a ruled stretch
    // — or across two pieces — would draw a line through empty paper and read
    // as a fault that is not there.
    const spines = this.combSpinePool.take(runs.length);
    runs.forEach((run, i) => {
      const spine = spines[i]!;
      spine.setAttribute('points', run.map((q) => `${q.tip.x},${q.tip.y}`).join(' '));
      spine.setAttribute('fill', 'none');
      spine.setAttribute('stroke', PALETTE.combSpine);
      spine.setAttribute('stroke-width', String(METRICS.combSpineWidth));
      spine.setAttribute('vector-effect', 'non-scaling-stroke');
    });
  }

  // -- annotations ---------------------------------------------------------

  /**
   * Construction lines and numbered points from a draft.
   *
   * Drawn in world space under the viewport transform, so they stay glued to
   * the pattern, but with non-scaling strokes so they stay hairlines at any
   * zoom. Deliberately inert: never picked, never snapped to.
   *
   * Guarded like the comb: ~500 attribute writes for a full trouser draft, so
   * a pan (which changes only the root transform) skips it. The pixel-derived
   * mark radius and the counter-rotated labels mean scale and turns are part
   * of the key.
   */
  private renderAnnotations(annotations: readonly Annotation[], vp: Viewport): void {
    const guides = annotations.filter((a) => a.kind === 'guide');
    const marks = annotations.filter((a) => a.kind === 'mark');
    const buttons = annotations.filter((a) => a.kind === 'button');

    const lines = this.guidePool.take(guides.length);
    guides.forEach((g, i) => {
      const line = lines[i]!;
      setLine(line, g.a.x, g.a.y, g.b.x, g.b.y);
      line.setAttribute('stroke', GUIDE_STROKE[g.role]);
      const marking = g.role === 'fold' || g.role === 'marking' || g.role === 'optional';
      line.setAttribute('stroke-width', String(marking ? METRICS.foldStrokeWidth : METRICS.guideStrokeWidth));
      // Set explicitly for every role, folds included: the pool recycles nodes
      // between roles, and a fold that inherited a dash would read as a guide.
      line.setAttribute('stroke-dasharray', GUIDE_DASH[g.role]);
      line.setAttribute('vector-effect', 'non-scaling-stroke');
    });

    // A button is drawn at the size it will be sewn on — world space, no pixel
    // conversion — because that size is part of what the drawing says. The stroke
    // is the piece's own ink, like the markings it sits among.
    const buttonNodes = this.buttonPool.take(buttons.length);
    buttons.forEach((b, i) => {
      const node = buttonNodes[i]!;
      node.setAttribute('d', buttonPath(b.at, b.diameter / 2));
      node.setAttribute('fill', 'none');
      node.setAttribute('stroke', PALETTE.pieceStroke);
      node.setAttribute('stroke-width', String(METRICS.foldStrokeWidth));
      node.setAttribute('vector-effect', 'non-scaling-stroke');
    });

    // Marks sit in world space so they track the geometry, but their radius and
    // label offset are converted from pixels so they do not balloon on zoom.
    //
    // The offset is un-turned, so that a label always sits up and to the right
    // of its mark **on screen**, whichever way the paper is turned. The label
    // itself then counter-rotates about that anchor: everything in this layer
    // is under the view transform, so without it the numbers would lie on
    // their sides the moment the view was turned.
    const r = METRICS.markRadius / vp.scale;
    const offset = unturnVector(vp.turns, {
      x: METRICS.markLabelDx / vp.scale,
      y: -METRICS.markLabelDy / vp.scale,
    });
    const upright = vp.turns === 0 ? null : String(vp.turns * 90);
    const named = [
      ...marks,
      ...guides.filter((g) => g.role === 'optional').map((g) => ({ at: g.b, label: 'optional' })),
    ];
    const dots = this.markPool.take(marks.length);
    const labels = this.markTextPool.take(named.length);
    marks.forEach((m, i) => {
      const dot = dots[i]!;
      dot.setAttribute('cx', String(m.at.x));
      dot.setAttribute('cy', String(m.at.y));
      dot.setAttribute('r', String(r));
      dot.setAttribute('fill', PALETTE.construction);
    });
    named.forEach((m, i) => {
      const label = labels[i]!;
      const lx = m.at.x + offset.x;
      const ly = m.at.y + offset.y;
      label.textContent = m.label;
      label.setAttribute('x', String(lx));
      label.setAttribute('y', String(ly));
      if (upright === null) label.removeAttribute('transform');
      else label.setAttribute('transform', `rotate(${upright} ${lx} ${ly})`);
      label.setAttribute('fill', PALETTE.construction);
      label.setAttribute('stroke', PALETTE.textHalo);
      label.setAttribute('stroke-width', String(3 / vp.scale));
      label.setAttribute('paint-order', 'stroke');
      label.setAttribute('font-size', String(METRICS.labelFontSize / vp.scale));
      label.setAttribute('font-family', 'ui-monospace, monospace');
    });
  }

  /** Detach every node this renderer created. The svg element itself is left alone. */
  dispose(): void {
    this.root.remove();
    this.screenLayer.remove();
    this.pieces.clear();
  }

  // -- viewport ------------------------------------------------------------

  private renderViewport(vp: Viewport): void {
    // The viewport is a scale plus a translate, which is exactly what
    // `Mat` expresses; funnelling it through `toSvgMatrix` keeps one
    // serialisation of an affine transform in the codebase.
    const t = toSvgMatrix(viewMatrix(vp));
    if (t !== this.lastRootTransform) {
      this.root.setAttribute('transform', t);
      this.lastRootTransform = t;
    }
  }

  // -- grid ----------------------------------------------------------------

  /**
   * A faint inch grid for scale. The step climbs the ladder as you zoom out
   * so the line count stays bounded (and the grid stays legible) instead of
   * turning into a solid wash when zoomed all the way out.
   */
  private renderGrid(vp: Viewport): void {
    // The finest step that still reads as a grid; the coarsest is the floor,
    // so an extreme zoom-out gives a sparse grid rather than a solid wash.
    const step =
      GRID_STEPS_IN.find((s) => s * vp.scale >= GRID_MIN_PX) ??
      GRID_STEPS_IN[GRID_STEPS_IN.length - 1]!;

    const bounds = visibleWorldBounds(vp);
    const key = `${step}|${vp.scale}|${vp.tx}|${vp.ty}|${vp.width}|${vp.height}|${vp.turns}`;
    if (key === this.lastGridKey) return;
    this.lastGridKey = key;

    const x0 = Math.floor(bounds.min.x / step) * step;
    const y0 = Math.floor(bounds.min.y / step) * step;
    const cols = Math.floor((bounds.max.x - x0) / step) + 1;
    const rows = Math.floor((bounds.max.y - y0) / step) + 1;

    const lines = this.gridPool.take(Math.max(0, cols) + Math.max(0, rows));
    let n = 0;
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * step;
      // Whole inches (or feet, once the step reaches an inch) are drawn darker
      // so the eye can count without measuring.
      styleGridLine(lines[n++]!, x, bounds.min.y, x, bounds.max.y, isMajorGrid(x, step));
    }
    for (let j = 0; j < rows; j++) {
      const y = y0 + j * step;
      styleGridLine(lines[n++]!, bounds.min.x, y, bounds.max.x, y, isMajorGrid(y, step));
    }
  }

  // -- pieces --------------------------------------------------------------

  private renderPieces(scene: Scene): void {
    const live = new Set<PieceId>();

    for (let i = 0; i < scene.pieces.length; i++) {
      const piece = scene.pieces[i]!;
      live.add(piece.id);
      const nodes = this.ensurePiece(piece);
      this.updatePiece(nodes, piece);

      // Array order is z-order. Only touch the DOM when the order actually
      // differs, so a static scene does no work at all.
      const at = this.piecesLayer.childNodes[i];
      if (at !== nodes.group) this.piecesLayer.insertBefore(nodes.group, at ?? null);
    }

    for (const [id, nodes] of this.pieces) {
      if (live.has(id)) continue;
      nodes.group.remove();
      this.pieces.delete(id);
    }
  }

  private ensurePiece(piece: Piece): PieceNodes {
    const existing = this.pieces.get(piece.id);
    if (existing !== undefined) return existing;

    const group = el('g');
    group.setAttribute('data-piece-id', piece.id);
    const outline = el('path');
    outline.setAttribute('vector-effect', 'non-scaling-stroke');
    outline.setAttribute('stroke-linejoin', 'round');
    outline.setAttribute('fill', PALETTE.pieceFill);
    outline.setAttribute('stroke', PALETTE.pieceStroke);
    outline.setAttribute('stroke-width', String(METRICS.pieceStrokeWidth));
    group.append(outline);

    const nodes: PieceNodes = {
      group,
      outline,
      lastTransform: '',
      lastPath: null,
    };
    this.pieces.set(piece.id, nodes);
    return nodes;
  }

  private updatePiece(nodes: PieceNodes, piece: Piece): void {
    const transform = toSvgMatrix(piece.transform);
    if (transform !== nodes.lastTransform) {
      nodes.group.setAttribute('transform', transform);
      nodes.lastTransform = transform;
    }

    // Identity, not string compare: paths are immutable and shared, so a
    // static scene costs no serialisation at all.
    if (piece.path !== nodes.lastPath) {
      nodes.outline.setAttribute('d', toSvgD(piece.path));
      nodes.lastPath = piece.path;
    }
  }

  // -- overlay -------------------------------------------------------------

  /**
   * Transient tool feedback, above everything, rebuilt from scratch every
   * frame — it is a handful of nodes and it has no identity worth diffing.
   *
   * Overlay coordinates are world space (see `overlay.ts`), so world-space
   * parts go under the root transform and screen-space marks are projected
   * with `worldToScreen`.
   */
  private renderOverlay(overlay: Overlay | null, vp: Viewport): void {
    if (overlay === null) {
      this.clearOverlay();
      return;
    }

    switch (overlay.kind) {
      case 'measure': {
        const [line] = this.overlayLinePool.take(1);
        setLine(line!, overlay.a.x, overlay.a.y, overlay.b.x, overlay.b.y);
        line!.setAttribute('stroke', PALETTE.accent);
        line!.setAttribute('stroke-width', String(METRICS.overlayStrokeWidth));
        line!.setAttribute('stroke-linecap', 'round');
        line!.setAttribute('vector-effect', 'non-scaling-stroke');

        // Ticks at both ends, so it reads as a measurement rather than a cut.
        const ends = this.overlayCirclePool.take(2);
        for (const [i, p] of [overlay.a, overlay.b].entries()) {
          const sp = worldToScreen(vp, p);
          const c = ends[i]!;
          setCircle(c, sp.sx, sp.sy, METRICS.tickRadius);
          c.setAttribute('fill', PALETTE.handleFill);
          c.setAttribute('stroke', PALETTE.accent);
          c.setAttribute('stroke-width', '2');
        }

        // The label sits clear of the line on its upper side, in screen space
        // so it stays the same size and stays horizontal at any zoom. The
        // length is computed here from the same two points that were drawn, so
        // the number and the line can never disagree.
        const sa = worldToScreen(vp, overlay.a);
        const sb = worldToScreen(vp, overlay.b);
        const mid = { sx: (sa.sx + sb.sx) / 2, sy: (sa.sy + sb.sy) / 2 };
        const dx = sb.sx - sa.sx;
        const dy = sb.sy - sa.sy;
        const len = Math.hypot(dx, dy);
        // Normal to the line, always pointing up the screen.
        let nx = len < 1e-6 ? 0 : -dy / len;
        let ny = len < 1e-6 ? -1 : dx / len;
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }

        const [label] = this.overlayTextPool.take(1);
        label!.setAttribute('x', String(mid.sx + nx * METRICS.measureLabelGap));
        label!.setAttribute('y', String(mid.sy + ny * METRICS.measureLabelGap));
        label!.setAttribute('text-anchor', 'middle');
        label!.setAttribute('font-family', 'ui-monospace, monospace');
        label!.setAttribute('font-size', String(METRICS.labelFontSize));
        label!.setAttribute('fill', PALETTE.text);
        label!.setAttribute('stroke', PALETTE.textHalo);
        label!.setAttribute('stroke-width', '3');
        label!.setAttribute('paint-order', 'stroke');
        label!.textContent = measurementLabel(overlay.a, overlay.b);
        break;
      }

      case 'inspectPick': {
        // `take(0)` on the pool this case does not use, as every case above does:
        // the pools recycle between frames, so a case that forgets leaves the previous
        // overlay's line on screen under the new one.
        this.overlayLinePool.take(0);

        const sp = worldToScreen(vp, overlay.at);
        const [ring] = this.overlayCirclePool.take(1);
        setCircle(ring!, sp.sx, sp.sy, METRICS.ringRadius);
        // Hollow rather than filled: the drafted mark is drawn underneath and the ring
        // is there to say "this one", not to hide it.
        ring!.setAttribute('fill', 'none');
        ring!.setAttribute('stroke', PALETTE.accent);
        ring!.setAttribute('stroke-width', '2');

        const [label] = this.overlayTextPool.take(1);
        label!.setAttribute('x', String(sp.sx + METRICS.ringRadius + 6));
        label!.setAttribute('y', String(sp.sy - METRICS.ringRadius - 4));
        label!.setAttribute('font-family', 'ui-sans-serif, system-ui, sans-serif');
        label!.setAttribute('font-size', String(METRICS.labelFontSize));
        label!.setAttribute('font-weight', '600');
        label!.setAttribute('fill', PALETTE.accent);
        label!.setAttribute('stroke', PALETTE.textHalo);
        label!.setAttribute('stroke-width', '3');
        label!.setAttribute('paint-order', 'stroke');
        label!.textContent = overlay.label;
        break;
      }
    }
  }

  private clearOverlay(): void {
    this.overlayLinePool.take(0);
    this.overlayCirclePool.take(0);
    this.overlayTextPool.take(0);
  }
}

/**
 * Keeps a parent element stocked with exactly `n` children of one tag,
 * creating on growth and removing on shrink. This is what makes a frame cost
 * attribute writes rather than allocations.
 */
class ElementPool<K extends keyof SVGElementTagNameMap> {
  private readonly parent: SVGElement;
  private readonly tag: K;
  private readonly nodes: SVGElementTagNameMap[K][] = [];

  constructor(parent: SVGElement, tag: K) {
    this.parent = parent;
    this.tag = tag;
  }

  take(n: number): SVGElementTagNameMap[K][] {
    while (this.nodes.length < n) {
      const node = document.createElementNS(SVG_NS, this.tag);
      this.parent.appendChild(node);
      this.nodes.push(node);
    }
    while (this.nodes.length > n) {
      const node = this.nodes.pop();
      node?.remove();
    }
    return this.nodes;
  }
}

function el<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, tag);
}

function setLine(line: SVGLineElement, x1: number, y1: number, x2: number, y2: number): void {
  line.setAttribute('x1', String(x1));
  line.setAttribute('y1', String(y1));
  line.setAttribute('x2', String(x2));
  line.setAttribute('y2', String(y2));
}

/**
 * A button: the circle and the cross through it, as one path so that a button is
 * one node in the pool rather than three.
 *
 * Two half-arcs rather than a `<circle>` because the cross has to share the node.
 */
export function buttonPath(at: Point, r: number): string {
  const { x, y } = at;
  return (
    `M ${x - r} ${y} A ${r} ${r} 0 0 1 ${x + r} ${y} A ${r} ${r} 0 0 1 ${x - r} ${y} ` +
    `M ${x - r} ${y} L ${x + r} ${y} M ${x} ${y - r} L ${x} ${y + r}`
  );
}

function setCircle(c: SVGCircleElement, cx: number, cy: number, r: number): void {
  c.setAttribute('cx', String(cx));
  c.setAttribute('cy', String(cy));
  c.setAttribute('r', String(r));
}

function styleGridLine(
  line: SVGLineElement,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  major: boolean,
): void {
  setLine(line, x1, y1, x2, y2);
  line.setAttribute('stroke', major ? PALETTE.gridMajor : PALETTE.gridMinor);
  line.setAttribute('stroke-width', String(METRICS.gridStrokeWidth));
  line.setAttribute('vector-effect', 'non-scaling-stroke');
}

/**
 * True when `v` falls on an emphasised grid line, tolerant of the float error
 * accumulated in `x0 + i * step`.
 *
 * Sub-inch steps emphasise the whole inch; an inch or coarser emphasises the
 * foot. That keeps the emphasis on a unit the user actually thinks in, rather
 * than on an arbitrary multiple of whatever step the zoom happened to pick.
 */
function isMajorGrid(v: number, step: number): boolean {
  const big = step < 1 ? 1 : 12;
  const r = Math.abs(v / big - Math.round(v / big));
  return r < 1e-6;
}
