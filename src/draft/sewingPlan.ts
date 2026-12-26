/**
 * Which point on one piece is sewn to which point on another — the pattern stated as
 * something a machine can sew rather than something a tailor can read.
 *
 * The Drape page (`src/drape/`) sews from it; `test/draft/sewingPlan.test.ts` checks it.
 * The pairing stands without the drape: which stitch on one edge meets which on the
 * other is what any assembly view needs.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS IS FOR, AND WHAT IT IS NOT
 * ---------------------------------------------------------------------------
 * `joins.ts` answers *"does the crossing edge run smoothly over the stitching?"* — a
 * question about one corner, which is why a `JoinSide` is a corner and a direction and
 * nothing more. This file answers a different one: *"laid end to end, which stitch on
 * this edge meets which stitch on that one?"* — the whole seam, both sides, paired.
 *
 * It is **not** a new reading of any book. Every run it uses is one a draft already
 * built and already exposes: `trouserJoinGeometry`'s `inseamEdges` and `sideSeamEdges`
 * hand back a whole run per side, and `seatSeamEdge` / `flySeamEdge` the single run of
 * each mirror join; a waistcoat's are `draftWaistcoatPieces`' own `edges`. This walks
 * those and nothing else. What a garment adds that no draft draws — a band the book
 * leaves to the trade, the buttons — its caller supplies and labels as its own.
 *
 * ---------------------------------------------------------------------------
 * THE ONE THING HERE THAT IS A GUESS, AND IT IS A BIG ONE
 * ---------------------------------------------------------------------------
 * Two edges sewn to each other are frequently **not the same length**, and in this repo
 * that is the normal case rather than the exceptional one: `test/draft/inseams.test.ts`
 * expects every trouser's two inseams to match and none of the English drafts does, by
 * an eighth to a quarter of an inch, all of it in the fork stretch.
 *
 * Pairing by **normalized arc length** — the fraction of the way along, on each side —
 * spreads that difference evenly down the seam, or between its balance marks where the
 * plan gives some. `UNIFORM_EASE` says why that is a
 * guess and what would replace it. A tailor does not work that way: MTOC, on the
 * sleeve, says the under-half is *"eased in slightly between the marks"*, and
 * `sleevePieces.ts#sleeveEase` records where the sleeve's ease sits rather than one
 * figure smeared along the head. Marks are what bound ease: a seam given balance marks
 * (`GarmentJoins.seams[].marks`) is sewn mark to mark, and spread only within each span.
 *
 * So: the pairing is a **reading**, and anything downstream of it is a picture of that
 * reading and not of the draft.
 *
 * ---------------------------------------------------------------------------
 * WHICH LINE IT SEWS ON
 * ---------------------------------------------------------------------------
 * The **sewing** line, each edge its allowance inside the line it is cut on, as a seam is
 * sewn: `panelOf` builds every piece on it (`geom/offset.ts#insetStretches`). A net step
 * between two seamed edges, the allowances made visible, is not on it: the two sewing lines
 * meet where they cross.
 */

import { runLength, runPointAtLength } from '../geom/arclen';
import { applyToPath } from '../geom/mat';
import { insetStretches } from '../geom/offset';
import { endTangent, startTangent } from '../geom/path';
import type { Path, Point, Segment } from '../geom/types';
import { dist, sub } from '../geom/vec';
import type { AllowedRing } from './allowances';
import type { JoinEdges, JoinName } from './joins';
import { FLIP } from './pieces';

/**
 * How finely a seam is cut up, in the draft's own units.
 *
 * A quarter inch. Fine enough that a knee curve is a curve rather than a chord, coarse
 * enough that a trouser leg is a few hundred points rather than a few thousand. It is a
 * sampling density and nothing about the trade decides it — halve it if a seam looks
 * faceted, and nothing but file size changes.
 */
const SEWING_SAMPLE = 0.25;

/**
 * **A guess, and the one to argue with first.** The two sides of a seam are paired by the
 * fraction of the way along each, so where they differ in length the difference is spread
 * evenly from one end to the other.
 *
 * What is wrong with it: ease is put somewhere on purpose. MTOC's sleeve is *"eased in
 * slightly **between the marks**"* — bounded by two notches, not smeared over the whole
 * head — and `sleeveEase` reports the sleeve's split (over the top against under the arm)
 * for exactly that reason.
 *
 * Balance marks bound it: a seam given marks pairs mark to mark and spreads only within
 * each span. The trousers on the Drape page carry them at the knee and seat (or hip) lines.
 */
export const UNIFORM_EASE = true;

/**
 * A piece cut up into points, ready to be a mesh.
 *
 * `points` walks the outline once and does **not** repeat the first point at the end;
 * the ring closes from the last back to the first. Every drafted corner of the outline
 * is one of these points exactly — which is what lets a seam name a span of them.
 */
export interface Panel {
  /** End of the horizontal hook and its matching corner at the hem. */
  readonly ventHook?: readonly [number, number];
  /** Free edge of the covering back, from tack to hem. */
  readonly ventEdge?: readonly [number, number];
  /** The other side's, on a back cut whole with a vent each side. */
  readonly ventEdgeMirrored?: readonly [number, number];
  /** Corners of a grown-on vent underlap, in outline order from the tack to the hem. */
  readonly underlap?: readonly [number, number, number, number];
  readonly label: string;
  readonly points: readonly Point[];
  /**
   * Every dart cut into this piece, as the index range of outline that is folded away.
   * When supplied, the apex index is kept even on coarse meshes. A junction
   * names the same point on a sewn edge where the dart terminates.
   *
   * `from` and `to` are the dart's two **mouth** corners, and it is sewn by pairing inward
   * from both at once — which is one description covering the two shapes a dart comes in
   * here, and they are quite different on the page:
   *
   *  - a **fish**, cut as a lens hanging off a point of the edge, so the outline leaves the
   *    edge and returns to the very same place. `from` and `to` are then one point.
   *    CPG Diagram 1's back waist.
   *  - a **V notch**, cut into the edge between two separate corners with the tip between
   *    them. Müller's two back darts.
   *
   * It has to be here rather than left to a caller to notice: a dart is a hole in the cloth
   * *and* a seam, and a plan that mentions neither hands a solver a waist inches too big.
   */
  readonly darts: readonly { readonly from: number; readonly to: number; readonly apex?: number; readonly junction?: number; readonly waist?: number }[];
  /**
   * The outline is the line the piece is **sewn** on, each edge taken in by its allowance
   * (`allowances.ts#sewingLine`): cut-line edges sewn together would hang a garment a seam
   * bigger at every seam. A seam still names its ends by the drafted corners, the cut line's:
   * each corner is here with the outline point it became, and `inset` is how far in the
   * outline lies from the cut line at most.
   */
  readonly drafted?: readonly { readonly cut: Point; readonly index: number }[];
  readonly inset?: number;
}

/**
 * What a seam joins. A draft's own join, a dart (a piece sewn to itself), the band sewn
 * to the waist, or a **fastening** — the two halves held where they button, which is not
 * a seam in the cloth but holds like one while the garment is worn.
 */
export type SewnJoin = JoinName | 'buttonCatch' | 'kneeGore' | 'centreFold' | 'garter' | 'buckle' | 'dart' | 'waistband' | 'fastening' | 'collar' | 'gorge' | 'pocket' | 'armhole' | 'collarStand' | 'yoke' | 'cuff' | 'wrist';

/** Making-up decisions independent of the paper outline and stitch spacing. */
export interface SeamConstruction {
  readonly kind: 'plain' | 'pressedOpen' | 'flatFelled' | 'dart' | 'shaped' | 'free';
  /** Override the construction's stiffness in multiples of cloth bending rigidity. */
  readonly multiplier?: number;
  /** Signed radians about the first lip, or retain the local angle at the end of sewing. */
  readonly restAngle?: number | 'sewn';
}

/** One seam, both sides, paired stitch for stitch. */
export interface SewnSeam {
  readonly construction?: SeamConstruction;
  readonly join: SewnJoin;
  /** The two panels' labels. The same label twice is a **mirror join** — see `trouserJoins`. */
  readonly a: string;
  readonly b: string;
  /** Indices into each panel's `points`, in seam order, one pair per stitch. */
  readonly pairs: readonly (readonly [number, number])[];
  /** Each side's drafted length, so a caller can see what the pairing had to absorb. */
  readonly lengthA: number;
  readonly lengthB: number;
  /** Which of `pairs` are the balance marks, in seam order, where the seam was given some. */
  readonly marks?: readonly number[];
  /** Distribute stitches by arc length between each pair of balance marks. The mesh does so on every long seam. */
  readonly evenStitches?: boolean;
}

/**
 * Two points held together that are not on either outline — a button through its hole.
 * Each in its own panel's coordinates; the mesh puts a vertex at each. `braces` are the
 * buttons the braces hang from, a pair left and right, held from above rather than together.
 */
export interface SewnTie {
  readonly join: 'fastening' | 'braces';
  readonly a: string;
  readonly b: string;
  readonly at: readonly (readonly [Point, Point])[];
}

export interface BackPleat {
  /** Diagram 53 closes the return under the belt, above a separate vent. */
  readonly shortReturn?: { chest: number; suppression: number; end: number; vent: number };
  /** A shaped centre line and a separate lower vent return on Diagram 56. */
  readonly vent?: { chest: number; suppression: number; release: number; returnX: number };
  /** Depths below O and widths of the cut extension on one half, in inches. */
  readonly start: number;
  readonly top: number;
  readonly hem: number;
  readonly length: number;
  readonly waist: number;
  readonly waistPleat: number;
  readonly waistLength: number;
  readonly intake: number;
}

export interface SewingPlan {
  readonly buttonFly?: boolean;
  /** A continuous topcollar and facing over the sewn gorge. */
  readonly shawlFacing?: boolean;
  /** Allow the rising lapel tip to clear the collar during the initial turn. */
  readonly peakedLapel?: boolean;
  /** Free corner of the forepart in draft coordinates (y up). */
  readonly lapelPoint?: Point;
  readonly backPleat?: BackPleat;
  /** Centre line of an open forepart, for placement without fastening the fronts. */
  readonly openFrontX?: number;
  /** Visible fall below the knee in inches, with the bottom turned back to a garter. */
  readonly fallBelowKnee?: number;
  /** Additional clearance at the raised underside fork, in inches. */
  readonly underForkEase?: number;
  /** Diagram 24 rear pitch. Walk each undersleeve across the joined scye. */
  readonly sleevePitch?: 'B' | 'E';
  /** Ease the longer back shoulder into the hollow, keeping its ends nearly plain. */
  readonly easeBackShoulder?: boolean;
  /** Walk the undersleeve continuously between pitches across the side seam. */
  readonly walkUndersleeve?: boolean;
  /** Bias the rear crown ease toward B without changing the shoulder match. */
  readonly easeTowardB?: boolean;
  /** Crown trials at pitch B. Both fine variants keep every cap stitch. */
  readonly frontEase?: 'toward-shoulder' | 'fine-shoulder' | 'fine-taper';
  /** Sample the interiors of mirrored pieces from the corresponding edge. */
  readonly mirrorGrid?: boolean;
  readonly panels: readonly Panel[];
  readonly seams: readonly SewnSeam[];
  readonly ties: readonly SewnTie[];
  /** The draft's own, so nothing downstream has to guess what a coordinate means. */
  readonly units: 'in' | 'cm';
}

/** A run on one piece, in **drafting space** (y up), which is where every join accessor computes. */
export interface PieceRun {
  readonly piece: string;
  readonly run: Path;
  /**
   * How far the run's ends may lie from an outline point. Zero, the default, for a whole
   * edge, whose ends are drafted corners; a run cut short inside an edge (a slit) ends
   * between samples, and snaps to the nearest one.
   */
  readonly within?: number;
}

/**
 * A garment's joins, stated once for one side of the body. Every piece is cut twice, a
 * pair, and the plan sews the second side as the mirror of the first.
 */
export interface GarmentJoins {
  /** Pieces with open slits that resemble V darts. Explicit darts still sew. */
  readonly skipNotchDarts?: readonly string[];
  /** Between two pieces, walked from the corner the join is aligned at (`joins.ts`). */
  readonly seams: readonly { readonly join: SewnJoin; readonly construction?: SeamConstruction; readonly onto: PieceRun; readonly moving: PieceRun; readonly marks?: BalanceMarks }[];
  /** A piece sewn to its own reflection: the fly, the seat seam, a centre back. */
  readonly mirrors: readonly { readonly join: SewnJoin; readonly construction?: SeamConstruction; readonly edge: PieceRun }[];
  /** Points on one piece held to the same points on its reflection: buttons on the centre front. */
  readonly ties?: readonly { readonly piece: string; readonly at: readonly Point[] }[];
}

/**
 * A trouser's four joins, as its own pieces file exposes them, in **drafting space**
 * (y up) — which is where every join accessor computes.
 *
 * The two mirror joins are one run each: the piece is sewn to its own reflection, so
 * there is no second edge to give.
 */
interface TrouserSewingEdges {
  readonly inseam: JoinEdges;
  readonly sideSeam: JoinEdges;
  readonly flySeam: Path;
  readonly seatSeam: Path;
  /** Balance marks on the inseam and side seam, each seam taking those its two runs both reach. */
  readonly marks?: BalanceMarks;
}

/**
 * Balance marks, as **drafting heights** (y up): a notch where each of the two runs crosses
 * the height, sewn notch to notch. Heights, because the marks a trouser carries are its
 * construction lines (knee, seat), which both pieces are drafted on. A height one run does
 * not reach is passed over. A pair is one notch at a height of its own on each run, `onto`
 * first: two edges whose marks are not level, as a sleeve's forearm with ease between them.
 */
export type BalanceMarks = readonly (number | readonly [onto: number, moving: number])[];

// A collar cut on the fold still has a centre stitch row in the split mesh.
export function isCollarCentre(s: { join: string; a: string }) {
  return s.a.includes('collar') && (s.join === 'centreBackSeam' || s.join === 'centreFold');
}

/** How a mirrored panel is named. One place, because seams and panels both spell it. */
export const mirroredLabel = (label: string): string => `${label} mirrored`;
/** The piece a panel is cut from: its label less `mirroredLabel`'s suffix. */
export const unmirrored = (label: string): string => label.replace(/ mirrored$/, '');

/** A quarter INCH whatever the draft works in, so a metric draft is not sampled ten times as finely for no reason but its units. */
const spacingFor = (units: 'in' | 'cm'): number => SEWING_SAMPLE * (units === 'cm' ? 2.54 : 1);

/**
 * The sewing plan for any garment cut in pairs: every ring twice, every join on both
 * sides of the body, every dart, every mirror join and tie once.
 */
export function garmentSewingPlan(
  rings: Readonly<Record<string, AllowedRing>>,
  joins: GarmentJoins,
  units: 'in' | 'cm' = 'in',
  spacing: number = spacingFor(units),
): SewingPlan {
  const halves = Object.keys(rings).map((label) => panelOf(label, rings[label], spacing, joins.skipNotchDarts?.includes(label)));
  const byLabel = new Map(halves.map((p) => [p.label, p]));
  const panel = (label: string): Panel => {
    const found = byLabel.get(label);
    if (found === undefined) throw new Error(`sewingPlan: the draft has no "${label}" piece to sew`);
    return found;
  };
  const world = (p: Path): Path => applyToPath(FLIP, p);
  const worldPoint = (p: Point): Point => ({ x: p.x, y: -p.y });

  return {
    panels: [...halves, ...halves.map(mirrorPanel)],
    seams: [
      ...joins.seams.flatMap((s) => {
        const seam = pairedSeam(s.join, panel(s.onto.piece), world(s.onto.run), panel(s.moving.piece), world(s.moving.run), s.onto.within ?? 0, s.moving.within ?? 0, s.marks);
        const made = s.construction ? { ...seam, construction: s.construction } : seam;
        return [made, onOtherSide(made)];
      }),
      ...joins.mirrors.map((m) => {
        const seam = mirrorSeam(m.join, panel(m.edge.piece), world(m.edge.run));
        return m.construction ? { ...seam, construction: m.construction } : seam;
      }),
      ...halves.flatMap((p) => [p, mirrorPanel(p)]).flatMap(dartSeams),
    ],
    ties: (joins.ties ?? []).map((t) => {
      panel(t.piece);
      return {
        join: 'fastening' as const,
        a: t.piece,
        b: mirroredLabel(t.piece),
        at: t.at.map((p) => {
          const w = worldPoint(p);
          return [w, { x: -w.x, y: w.y }] as const;
        }),
      };
    }),
    units,
  };
}

/**
 * The sewing plan for a pair of trousers: four panels and six seams.
 *
 * Four panels because a draft hands back one topside and one underside and a man has two
 * legs. Six seams because the two long joins happen once per leg and the two mirror joins
 * hold the legs to each other — which is `trouserJoins`' table, and the assembly order in
 * `joins.ts`, taken literally:
 *
 *   inseam, side seam   topside to underside, each leg   -> one tube per leg
 *   fly seam            topside to the other topside     -> the rise, at the front
 *   seat seam           underside to the other underside -> the rise, at the back
 */
export function trouserSewingPlan(
  rings: Readonly<Record<string, AllowedRing>>,
  edges: TrouserSewingEdges,
  units: 'in' | 'cm' = 'in',
  spacing: number = spacingFor(units),
): SewingPlan {
  // Only the two leg pieces: a band, where a draft draws one, is `bandedTrouserSewingPlan`'s.
  const legs = { topside: need(rings, 'topside'), underside: need(rings, 'underside') };
  const top = (run: Path): PieceRun => ({ piece: 'topside', run });
  const under = (run: Path): PieceRun => ({ piece: 'underside', run });
  return garmentSewingPlan(
    legs,
    {
      seams: [
        { join: 'inseam', onto: top(edges.inseam.onto), moving: under(edges.inseam.moving), ...(edges.marks === undefined ? {} : { marks: edges.marks }) },
        { join: 'sideSeam', onto: top(edges.sideSeam.onto), moving: under(edges.sideSeam.moving), ...(edges.marks === undefined ? {} : { marks: edges.marks }) },
      ],
      mirrors: [
        { join: 'flySeam', edge: top(edges.flySeam) },
        { join: 'seatSeam', edge: under(edges.seatSeam) },
      ],
    },
    units,
    spacing,
  );
}

function need(rings: Readonly<Record<string, AllowedRing>>, label: string): AllowedRing {
  const ring = rings[label];
  if (ring === undefined) throw new Error(`trouserSewingPlan: the draft has no "${label}" piece to sew`);
  return ring;
}

// ---------------------------------------------------------------------------
// A STRAIGHT BAND, SEWN ON
// ---------------------------------------------------------------------------

/**
 * A straight band and where it goes: `length` from the centre front to the centre back,
 * `width` deep, both in the draft's units.
 *
 * The band panel is the band as sewn — no inlay, no extension. Those are cut on for
 * letting out and for the fastening's lap, and neither changes where the band holds.
 */
export interface BandSpec {
  readonly width: number;
  readonly length: number;
  /**
   * Pleats on the topside's waist edge, each from one mouth to the other, drafting space.
   * Folded, not cut: folded on its halfway line, one mouth laid on the other, and its two
   * layers caught into the band flat beside it, each at its own place (`lay`).
   */
  readonly pleats?: readonly { readonly from: Point; readonly to: Point }[];
  /** Which way the pleats lie; forward unless said. */
  readonly lay?: PleatLay;
}

/**
 * **Forward**: each pleat's fold faces the fly, its folded cloth lying under toward the side
 * seam. **Reverse**: the fold faces the side seam, the cloth lying toward the fly. A style,
 * not a reading: the drafts here draw the mouths and the fold line and not which way it lies.
 */
export type PleatLay = 'forward' | 'reverse';

/**
 * Trousers with a band sewn on: the four leg panels, then a band each side, its lower edge
 * sewn to the waist from the centre front to the centre back.
 *
 * The waist is the topside's top edge (fly to side seam) then the underside's waist edge
 * (side seam to centre back), as the draft's `waistCrossingEdges` hands them over. A dart
 * sews shut before the band goes on, so along the waist the inside of each dart measures
 * nothing: both mouths meet the band at one point. A pleat's mouths the same; its cloth is
 * folded flat beside them (`BandSpec.lay`).
 * The rest pairs by `UNIFORM_EASE`.
 *
 * The band's centre back is seamed to the other band, the seat seam carried up; its centre
 * front ends are held together, the fastening.
 */
export function bandedTrouserSewingPlan(
  rings: Readonly<Record<string, AllowedRing>>,
  edges: TrouserSewingEdges & { readonly waist: { readonly arriving: Path; readonly leaving: Path } },
  band: BandSpec,
  units: 'in' | 'cm' = 'in',
  spacing: number = spacingFor(units),
): SewingPlan {
  const legs = trouserSewingPlan(rings, edges, units, spacing);
  const { width: w, length: l } = band;
  // In the panels' own space (y down), the lower edge first, centre front to centre back.
  const ring: AllowedRing = {
    start: { x: 0, y: 0 },
    stretches: [
      { segments: [{ kind: 'line', to: { x: l, y: 0 } }], by: 0 },
      { segments: [{ kind: 'line', to: { x: l, y: -w } }], by: 0 },
      { segments: [{ kind: 'line', to: { x: 0, y: -w } }], by: 0 },
      { segments: [{ kind: 'line', to: { x: 0, y: 0 } }], by: 0 },
    ],
  };
  const bandPanel = panelOf('waistband', ring, spacing);
  const at = (p: Point): number => indexOf(bandPanel, p, 'start');
  const lower = walk(bandPanel.points.length, at({ x: 0, y: 0 }), at({ x: l, y: 0 }), +1);
  const cb = walk(bandPanel.points.length, at({ x: l, y: 0 }), at({ x: l, y: -w }), +1);
  const cf = walk(bandPanel.points.length, at({ x: 0, y: 0 }), at({ x: 0, y: -w }), -1);

  const panel = (label: string): Panel => legs.panels.find((p) => p.label === label)!;
  const world = (p: Path): Path => applyToPath(FLIP, p);
  const top = panel('topside');
  const under = panel('underside');
  const topSpan = spanOf(top, world(edges.waist.arriving));
  const pleats = (band.pleats ?? []).map(({ from, to }) => {
    const [a, b] = [from, to].map((q) => topSpan.indexOf(indexOf(top, { x: q.x, y: -q.y }, 'start', spacing)));
    if (a! < 0 || b! < 0) throw new Error('sewingPlan: a pleat mouth is not on the waist edge');
    return { from: Math.min(a!, b!), to: Math.max(a!, b!) };
  });
  const waist = [
    { panel: top, span: topSpan, pleats },
    { panel: under, span: spanOf(under, world(edges.waist.leaving)), pleats: [] },
  ];
  // A pleat folds like a dart along the waist: by position in the span, as `sewnAlong` reads darts by index.
  const sewn = waist.map(({ panel: p, span, pleats: f }) => sewnAlong({ ...p, darts: [...p.darts, ...f.map((q) => ({ from: span[q.from]!, to: span[q.to]! }))] }, span));
  const total = sewn.reduce((sum, s) => sum + s.length, 0);

  const bandSeams: SewnSeam[] = [];
  let before = 0;
  for (const [k, { panel: p, span }] of waist.entries()) {
    const { along, length } = sewn[k]!;
    // The band's share of this piece, by the fraction of the sewn waist it covers.
    const startT = before / total;
    const endT = (before + length) / total;
    before += length;
    const onBand = lower.filter((_, i) => {
      const t = i / (lower.length - 1);
      return t >= startT - 1e-9 && t <= endT + 1e-9;
    });
    const pairs = onBand.map((bi) => {
      const t = ((bi / (lower.length - 1)) * total - (startT * total)) / length;
      return [bi, span[nearestKept(along, t)]!] as const;
    });
    // Both mouths meet the band where the waist reaches them; between, each layer of the folded
    // pleat lies as far along the band, toward the side seam or the fly, as it is from its mouth.
    const toward = band.lay === 'reverse' ? -1 : 1;
    for (const q of waist[k]!.pleats) {
      const at = startT + along[q.from]!.t * (endT - startT);
      const width = polylineLength(p, span.slice(q.from, q.to + 1));
      for (let j = q.from; j <= q.to; j += 1) {
        const s = polylineLength(p, span.slice(q.from, j + 1));
        const f = at + (toward * Math.min(s, width - s)) / total;
        const bi = lower[Math.min(lower.length - 1, Math.max(0, Math.round(f * (lower.length - 1))))]!;
        if (!pairs.some(([b, r]) => b === bi && r === span[j])) pairs.push([bi, span[j]!] as const);
      }
    }
    // In band order, so the seam still walks the band once.
    pairs.sort((x, y) => x[0] - y[0]);
    const seam: SewnSeam = {
      join: 'waistband',
      a: 'waistband',
      b: p.label,
      pairs,
      lengthA: (endT - startT) * l,
      lengthB: length,
    };
    bandSeams.push(seam, onOtherSide(seam));
  }

  const bandLength = (span: number[]): number => polylineLength(bandPanel, span);
  return {
    ...legs,
    panels: [...legs.panels, bandPanel, mirrorPanel(bandPanel)],
    seams: [
      ...legs.seams,
      ...bandSeams,
      { join: 'seatSeam', a: 'waistband', b: mirroredLabel('waistband'), pairs: cb.map((i) => [i, i] as const), lengthA: bandLength(cb), lengthB: bandLength(cb) },
      { join: 'fastening', a: 'waistband', b: mirroredLabel('waistband'), pairs: cf.map((i) => [i, i] as const), lengthA: bandLength(cf), lengthB: bandLength(cf) },
    ],
  };
}

/**
 * Each point of a waist span as a fraction of the waist **as sewn**: inside a dart the
 * outline is folded away, so from one mouth to the other measures nothing, and those
 * points are marked so nothing is sewn to them.
 */
function sewnAlong(panel: Panel, span: readonly number[]): { along: { t: number; kept: boolean }[]; length: number } {
  const inside = (i: number): boolean => panel.darts.some((d) => i > d.from && i < d.to);
  const sewnStep = (i: number, j: number): boolean => !(inside(i) || inside(j) || (panel.darts.some((d) => (i === d.from && j === d.to) || (i === d.to && j === d.from))));
  const cumulative: number[] = [0];
  for (let k = 1; k < span.length; k += 1) {
    const i = span[k - 1]!;
    const j = span[k]!;
    cumulative.push(cumulative[k - 1]! + (sewnStep(i, j) ? dist(panel.points[i]!, panel.points[j]!) : 0));
  }
  const length = cumulative[cumulative.length - 1]!;
  return { along: span.map((i, k) => ({ t: cumulative[k]! / length, kept: !inside(i) })), length };
}

function nearestKept(along: readonly { t: number; kept: boolean }[], t: number): number {
  let best = -1;
  let bestDist = Infinity;
  along.forEach((a, i) => {
    if (!a.kept) return;
    const d = Math.abs(a.t - t);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

// ---------------------------------------------------------------------------
// CUTTING A PIECE UP
// ---------------------------------------------------------------------------

/**
 * A ring, sampled stretch by stretch rather than all at once.
 *
 * Stretch by stretch because that is what puts a point **exactly** on every drafted
 * corner. Sampling the whole ring at a uniform spacing would step over most of them, and
 * a seam could then only name a span approximately — which is the sort of nearly-right
 * that this repo has been bitten by before.
 *
 * Each stretch contributes its own end and not its own start, so no corner is emitted
 * twice; the ring's first point is `ring.start`, and the last stretch's end lands back on
 * it and is dropped.
 */
export function panelOf(label: string, cut: AllowedRing | undefined, spacing = SEWING_SAMPLE, skipNotchDarts = false): Panel {
  if (cut === undefined) throw new Error(`sewingPlan: the draft has no "${label}" piece to sew`);
  const ring = insetStretches(cut.start, cut.stretches);

  const points: Point[] = [copy(ring.start)];
  const darts: Panel['darts'][number][] = [];
  const drafted: { cut: Point; index: number }[] = [{ cut: copy(cut.start), index: 0 }];
  let from = copy(ring.start);
  let cutFrom = cut.start;
  for (const [s, stretch] of ring.stretches.entries()) {
    const at = points.length - 1;
    let steps = 0;
    // Sample opposite legs in pairs. Even a shallow angle at the waist
    // must retain its exact suppression, including asymmetric military darts.
    const dart = cut.stretches[s]!.dart;
    const parts = dart ? stretch.segments.map(seg => [seg]) : cornersApart(from, stretch.segments);
    if (dart && parts.length !== (dart === 'fish' ? 6 : 2)) throw Error('Unexpected dart outline on ' + label);
    const counts: number[] = [];
    for (const [i, part] of parts.entries()) {
      const len = runLength(from, part);
      const n = dart && i >= parts.length / 2 ? counts[parts.length - 1 - i]! : Math.max(1, Math.round(len / spacing));
      counts.push(n);
      for (let k = 1; k <= n; k += 1) points.push(runPointAtLength(from, part, (len * k) / n));
      steps += n;
      from = copy(part[part.length - 1]!.to);
    }
    // A stretch that ends where it began is a fish: the outline leaves the edge, goes round
    // the lens and comes back to the same point. `fishtailBack.ts#fishLensStretch` builds
    // exactly this, and asking the stretch is exact where sweeping the points for a
    // coincidence would need a tolerance and could catch an unrelated near-miss.
    if (dart || (dist(from, points[at]!) < CORNER_TOL && steps > 2)) {
      darts.push({ from: at, to: points.length - 1,
        ...(dart && { apex: at + steps / 2 }),
        ...(dart === 'fish' && { waist: at + counts[0]! + counts[1]! }) });
    }
    const segs = cut.stretches[s]!.segments;
    if (segs.length > 0) cutFrom = segs[segs.length - 1]!.to;
    drafted.push({ cut: copy(cutFrom), index: points.length - 1 });
  }

  // A closed ring's last stretch ends where its first began. Two points in the same
  // place would be a zero-length edge in the mesh, so the duplicate goes.
  const end = points[points.length - 1];
  if (points.length > 1 && end !== undefined && dist(end, points[0]!) < CORNER_TOL) {
    points.pop();
    for (const d of drafted) if (d.index === points.length) d.index = 0;
  }

  // Where the allowance changes, a net stretch between seamed ones (the step at the top of a
  // side seam, a sleeve's notch) is the allowances made visible, and the two sewing lines
  // cross beside it: they meet where they cross, and the loop between goes.
  const changes = drafted.slice(0, -1).filter((_, s) => cut.trueCorners?.includes(s) || cut.stretches[s]!.by !== cut.stretches[(s + cut.stretches.length - 1) % cut.stretches.length]!.by);
  const met = meetWhereTheyCross(points, changes.map((d) => d.index), STEP_WINDOW);
  for (const d of drafted) d.index = met.remap(d.index);
  const metDarts = darts.map((d) => ({ from: met.remap(d.from), to: met.remap(d.to),
    ...(d.apex !== undefined && { apex: met.remap(d.apex) }),
    ...(d.waist !== undefined && { waist: met.remap(d.waist) }) }));

  const inset = Math.max(0, ...cut.stretches.map((q) => q.by));
  return { label, points: met.points, darts: skipNotchDarts ? metDarts : [...metDarts, ...notchDarts(met.points, metDarts)], drafted, inset };
}

/** How many outline points either side of an allowance change a crossing is looked for in. */
const STEP_WINDOW = 6;

/**
 * A closed outline with the loops round `at` cut out: for each index, the outermost pair of
 * edges within `window` points either side that properly cross, the points between replaced
 * by the crossing. `remap` takes an old index to its new one; a removed point goes to the
 * crossing.
 */
function meetWhereTheyCross(points: readonly Point[], at: readonly number[], window: number): { points: Point[]; remap: (k: number) => number } {
  const n = points.length;
  const removed = new Set<number>();
  const moved = new Map<number, Point>();
  const into = new Map<number, number>();
  const pt = (k: number): Point => points[((k % n) + n) % n]!;
  const side = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  for (const b of at) {
    let best: { i: number; j: number; at: Point } | undefined;
    for (let i = b - window; i < b; i += 1) {
      for (let j = b + window; j > i + 1 && j >= b; j -= 1) {
        const [p, q, r, t] = [pt(i), pt(i + 1), pt(j), pt(j + 1)];
        const [s1, s2, s3, s4] = [side(p, q, r), side(p, q, t), side(r, t, p), side(r, t, q)];
        if (!(s1 * s2 < 0 && s3 * s4 < 0)) continue;
        if (best === undefined || j - i > best.j - best.i) {
          const u = s3 / (s3 - s4);
          best = { i, j, at: { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u } };
        }
      }
    }
    if (best === undefined) continue;
    const keep = (((best.i + 1) % n) + n) % n;
    moved.set(keep, best.at);
    for (let k = best.i + 2; k <= best.j; k += 1) {
      const w = ((k % n) + n) % n;
      removed.add(w);
      into.set(w, keep);
    }
  }
  const out: Point[] = [];
  const index = new Map<number, number>();
  for (let k = 0; k < n; k += 1) {
    if (removed.has(k)) continue;
    index.set(k, out.length);
    out.push(copy(moved.get(k) ?? points[k]!));
  }
  return { points: out, remap: (k) => index.get(k) ?? index.get(into.get(k)!)! };
}

/**
 * A stretch cut at every joint where it turns a real corner, so each corner is a point of
 * its own: a V dart's tip, drafted inside one stretch (the waistcoat back's hem notch), is
 * otherwise cut off by a chord and stops looking like a tip. A smooth joint stays inside
 * its piece, so a curve flattened into many short lines is not sampled segment by segment.
 */
function cornersApart(start: Point, segments: readonly Segment[]): Segment[][] {
  const parts: Segment[][] = [[]];
  let from = start;
  segments.forEach((seg, i) => {
    parts[parts.length - 1]!.push(seg);
    const next = segments[i + 1];
    if (next !== undefined) {
      const into = endTangent(from, [seg]);
      const outOf = startTangent(seg.to, [next]);
      if (into.x * outOf.x + into.y * outOf.y < Math.cos((MOUTH_TURN * Math.PI) / 180)) parts.push([]);
    }
    from = seg.to;
  });
  return parts.filter((part) => part.length > 0);
}

/**
 * How sharply the outline has to double back for a vertex to be a dart's **tip**, and how
 * sharply it has to turn again for a vertex to be the dart's **mouth**, in degrees.
 *
 * Detection thresholds, not tailoring. They are far apart on purpose and the gap is wide:
 * on Müller's back the two tips turn 159°, and the sharpest thing that is *not* a tip
 * anywhere on that piece turns 101° the other way. Nothing here is near a boundary.
 */
const TIP_TURN = 120;
const MOUTH_TURN = 25;

/**
 * The darts a piece has cut into an edge as a **V**, found from the outline's own shape.
 *
 * A dart tip is the one thing on a pattern piece that doubles back: the outline runs in to
 * a point and comes straight out again, so the tip is a reflex corner far sharper than any
 * corner a seam makes. Walking out from it to the first real corner on each side lands on
 * the two mouth corners, and lands **symmetrically** — which is the check that it found a
 * dart and not a coincidence, since a dart's two sides are sewn to each other and so are
 * the same length.
 *
 * Found from the geometry rather than declared by each draft, because a draft that has to
 * remember to declare its darts is a draft that will one day forget, and the failure is
 * silent: a waist inches too big and a drape that merely looks loose.
 */
function notchDarts(
  points: readonly Point[],
  already: readonly { from: number; to: number }[],
): { from: number; to: number }[] {
  const n = points.length;
  const turnAt = (i: number): number => {
    const a = points[(i - 1 + n) % n]!;
    const b = points[i]!;
    const c = points[(i + 1) % n]!;
    const into = sub(b, a);
    const outOf = sub(c, b);
    return (Math.atan2(into.x * outOf.y - into.y * outOf.x, into.x * outOf.x + into.y * outOf.y) * 180) / Math.PI;
  };

  const turns = points.map((_, i) => turnAt(i));
  // Which way the ring winds, so "doubles back" can be told from "turns a corner" without
  // the caller having to know how this piece happened to be built.
  const winding = Math.sign(turns.reduce((sum, t) => sum + t, 0)) || 1;

  const out: { from: number; to: number }[] = [];
  for (let tip = 0; tip < n; tip += 1) {
    if (turns[tip]! * winding > -TIP_TURN) continue;
    // A **fish**'s far point doubles back just as sharply as a V's tip does, so without
    // this the lens gets found twice — once as the closed stretch it is and once as a
    // notch — and the solver is handed the same dart to sew two ways.
    if (already.some((dart) => tip >= dart.from && tip <= dart.to)) continue;
    out.push({ from: walkToCorner(turns, tip, -1), to: walkToCorner(turns, tip, +1) });
  }
  return out;
}

/**
 * From a dart tip, the first vertex either side that turns like a corner rather than a seam,
 * either way: a mouth on a pocket line turns back along it (Müller's jacket front).
 */
function walkToCorner(turns: readonly number[], tip: number, by: 1 | -1): number {
  const n = turns.length;
  for (let step = 1; step < n; step += 1) {
    const i = (tip + by * step + n * step) % n;
    if (Math.abs(turns[i]!) > MOUTH_TURN) return i;
  }
  throw new Error('sewingPlan: a dart tip with no mouth — the outline doubles back and never returns');
}

function mirrorPanel(panel: Panel): Panel {
  // Index order is kept, so a seam's span means the same thing on both copies — which is
  // what makes a mirror join a pairing of like index with like index, and a dart's index
  // range mean the same dart.
  return {
    label: mirroredLabel(panel.label),
    points: panel.points.map((p) => ({ x: -p.x, y: p.y })),
    darts: panel.darts,
  };
}

/**
 * A fish sewn shut: the two sides of the lens brought together, tip to tip.
 *
 * Paired inward from both ends at once, because both ends are the *same* point on the
 * waist edge — the fish hangs off it — so walking in from either is walking down one side
 * of it. The pairing stops before the two walks meet, which is the fish's far point; that
 * one stitch has nothing to pair with and is the bottom of the dart.
 *
 * Only a dart cut as a lens is here. A dart folded rather than cut takes nothing out of
 * the outline and has nothing to sew (`firstCourse/pleatedTrousers.ts` says it of pleats,
 * and it is the same distinction).
 */
function dartSeams(panel: Panel): SewnSeam[] {
  return panel.darts.map((dart) => {
    if (dart.from > dart.to) {
      throw new Error('sewingPlan: a dart wrapping the start of the outline is not handled');
    }
    const pairs: (readonly [number, number])[] = [];
    for (let k = 0; dart.from + k < dart.to - k; k += 1) pairs.push([dart.from + k, dart.to - k] as const);
    const half = polylineLength(panel, pairs.map(([i]) => i));
    return {
      join: 'dart' as const,
      a: panel.label,
      b: panel.label,
      pairs,
      lengthA: half,
      lengthB: half,
      ...(dart.waist !== undefined && { marks: [dart.waist - dart.from] }),
    };
  });
}

// ---------------------------------------------------------------------------
// FINDING A SEAM ON A PIECE
// ---------------------------------------------------------------------------

/**
 * How close a run's end has to be to a panel point to be that point.
 *
 * They are not near each other, they are the *same drafted point* reached two ways, so
 * this is a floating-point tolerance and not a fit. It being tight is the check that the
 * run given really is an edge of the ring given.
 */
const CORNER_TOL = 1e-6;

/**
 * The panel points a run passes over, in the run's own direction.
 *
 * A join's run is always a contiguous piece of its piece's outline, so this is a walk and
 * not a search: find both ends among the panel's points, then step round the ring from
 * one to the other. **Which way round** is decided by measuring — both directions are
 * walked and the one whose length matches the run's own wins.
 *
 * Direction cannot be assumed, and the inseam is why. The ring is built with the topside's
 * inseam running 12 -> 9, but `inseamEdges` hands it over walked from the fork, 9 -> 12,
 * because a join is described from the corner it is aligned at. Reading it the ring's way
 * round would pair each leg's crotch to the other's ankle.
 */
function spanOf(panel: Panel, run: Path, within = 0): number[] {
  const n = panel.points.length;
  const end = runEnd(run);
  const want = runLength(run.start, run.segments);
  const err = (span: number[]): number => Math.abs(polylineLength(panel, span) - want);
  // An outline that comes back to a point (a pocket mouth beside its dart) has that corner
  // more than once: every copy is tried, each way round.
  const spans = copiesOf(panel, run.start, 'start', within).flatMap((from) =>
    copiesOf(panel, end, 'end', within).flatMap((to) => [walk(n, from, to, +1), walk(n, from, to, -1)]),
  );

  // The tolerance is the sampling: a polyline through points a quarter inch apart cuts
  // every corner a little, so it reads *short* of the true arc by a little. Anything
  // beyond a tenth of the run means the wrong way round or the wrong edge entirely.
  const slack = Math.max(0.05, want * 0.1) + 2 * within + 4 * (panel.inset ?? 0);
  const best = spans.reduce((x, y) => (err(y) < err(x) ? y : x));
  if (err(best) > slack) {
    throw new Error(
      `sewingPlan: the run given is not an edge of "${panel.label}" — ` +
        `it measures ${want.toFixed(3)}, the outline between its ends measures ` +
        `${polylineLength(panel, best).toFixed(3)}`,
    );
  }
  return best;
}

/**
 * Every outline point as near `at` as the nearest, within `CORNER_TOL` of it. `at` is in
 * drafted (cut-line) terms: a drafted corner answers with the outline point it became.
 */
function copiesOf(panel: Panel, at: Point, which: 'start' | 'end', within: number): number[] {
  const corners = cornersAt(panel, at, within);
  if (corners.length > 0) return corners;
  const best = dist(panel.points[indexOf(panel, at, which, within)]!, at);
  return panel.points.flatMap((p, i) => (dist(p, at) <= best + CORNER_TOL ? [i] : []));
}

/** The outline points the drafted corners nearest `at` became, if any lies within reach. */
function cornersAt(panel: Panel, at: Point, within: number): number[] {
  const near = (panel.drafted ?? []).filter((d) => dist(d.cut, at) <= Math.max(CORNER_TOL, within));
  if (near.length === 0) return [];
  const best = Math.min(...near.map((d) => dist(d.cut, at)));
  return [...new Set(near.filter((d) => dist(d.cut, at) <= best + CORNER_TOL).map((d) => d.index))];
}

function indexOf(panel: Panel, at: Point, which: 'start' | 'end', within = 0): number {
  const corner = cornersAt(panel, at, within);
  if (corner.length > 0) return corner[0]!;
  // Off the drafted corners, a point of the cut line lies its edge's allowance off the outline.
  within = Math.max(within, 1.5 * (panel.inset ?? 0));
  let best = -1;
  let bestDist = Infinity;
  panel.points.forEach((p, i) => {
    const d = dist(p, at);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  if (bestDist > Math.max(CORNER_TOL, within)) {
    throw new Error(
      `sewingPlan: a seam's ${which} (${at.x.toFixed(4)}, ${at.y.toFixed(4)}) is not a corner of ` +
        `"${panel.label}" — nearest outline point is ${bestDist.toFixed(6)} away. ` +
        'Either the run belongs to the other piece, or it is not a whole edge of this one.',
    );
  }
  return best;
}

/** Indices from `from` to `to` stepping `by` round a ring of `n`, both ends included. */
function walk(n: number, from: number, to: number, by: 1 | -1): number[] {
  const out: number[] = [from];
  let i = from;
  while (i !== to) {
    i = (i + by + n) % n;
    out.push(i);
    if (out.length > n) throw new Error('sewingPlan: walked the whole outline without arriving');
  }
  return out;
}

function polylineLength(panel: Panel, span: readonly number[]): number {
  let total = 0;
  for (let i = 1; i < span.length; i += 1) total += dist(panel.points[span[i - 1]!]!, panel.points[span[i]!]!);
  return total;
}

// ---------------------------------------------------------------------------
// PAIRING THE TWO SIDES
// ---------------------------------------------------------------------------

/**
 * One seam between two different pieces.
 *
 * Both runs are handed over walked from the corner the join is aligned at — which is
 * `joins.ts`' own convention, `JoinSide.along` pointing away from `JoinSide.at` — so
 * pairing them front to front is pairing the crotch to the crotch and the ankle to the
 * ankle. Nothing here has to work out which end is which.
 */
function pairedSeam(join: SewnJoin, a: Panel, runA: Path, b: Panel, runB: Path, withinA = 0, withinB = 0, marks: BalanceMarks = []): SewnSeam {
  const spanA = spanOf(a, runA, withinA);
  const spanB = spanOf(b, runB, withinB);
  // Each mark as a place in each span, kept where both runs reach it and strictly inside both.
  const cuts = marks
    .map((y) => [markIn(a, spanA, typeof y === 'number' ? y : y[0]), markIn(b, spanB, typeof y === 'number' ? y : y[1])] as const)
    .filter((c): c is readonly [number, number] => c[0] !== null && c[1] !== null)
    .sort((p, q) => p[0] - q[0]);
  const bounds = [[0, 0] as const, ...cuts, [spanA.length - 1, spanB.length - 1] as const];
  const pairs: (readonly [number, number])[] = [];
  const at: number[] = [];
  for (let k = 1; k < bounds.length; k += 1) {
    const [a0, b0] = bounds[k - 1]!;
    const [a1, b1] = bounds[k]!;
    if (b1 <= b0) throw new Error(`sewingPlan: the balance marks on the ${join} come in a different order on ${a.label} and ${b.label}`);
    const span = pairUp(a, spanA.slice(a0, a1 + 1), b, spanB.slice(b0, b1 + 1));
    pairs.push(...(k === 1 ? span : span.slice(1)));
    if (k < bounds.length - 1) at.push(pairs.length - 1);
  }
  return {
    join,
    a: a.label,
    b: b.label,
    pairs,
    lengthA: runLength(runA.start, runA.segments),
    lengthB: runLength(runB.start, runB.segments),
    ...(at.length > 0 ? { marks: at } : {}),
  };
}

/**
 * A mirror join: one run, sewn to its own reflection.
 *
 * The mirrored panel keeps its index order, so the same span on both sides pairs like
 * with like and there is no second run to walk. The two lengths are equal by
 * construction, which is why a mirror seam can never be the one that puckers.
 */
function mirrorSeam(join: SewnJoin, panel: Panel, run: Path): SewnSeam {
  const span = spanOf(panel, run);
  const length = runLength(run.start, run.segments);
  return {
    join,
    a: panel.label,
    b: mirroredLabel(panel.label),
    pairs: span.map((i) => [i, i] as const),
    lengthA: length,
    lengthB: length,
  };
}

/** The same seam again on the other side of the body — both panels mirrored, the pairing unchanged. */
function onOtherSide(seam: SewnSeam): SewnSeam {
  return { ...seam, a: mirroredLabel(seam.a), b: mirroredLabel(seam.b) };
}

/**
 * Pair two spans by the fraction of the way along each — `UNIFORM_EASE`, which is where
 * the argument about this lives.
 *
 * Stepped over the **shorter** span's point count so that no point on either side is
 * asked to hold two stitches, and the ends are pinned: fraction 0 to fraction 0, 1 to 1.
 * Distance along is measured on each side's own polyline, so a seam that is longer on one
 * piece has its extra taken up gradually rather than all at one end.
 */
function pairUp(a: Panel, spanA: readonly number[], b: Panel, spanB: readonly number[]): (readonly [number, number])[] {
  const steps = Math.min(spanA.length, spanB.length);
  if (steps < 2) throw new Error('sewingPlan: a seam needs at least two stitches');

  const alongA = fractions(a, spanA);
  const alongB = fractions(b, spanB);
  const pairs: (readonly [number, number])[] = [];
  for (let k = 0; k < steps; k += 1) {
    const t = k / (steps - 1);
    pairs.push([spanA[nearest(alongA, t)]!, spanB[nearest(alongB, t)]!] as const);
  }
  return pairs;
}

/**
 * Where a span crosses a drafting height (y up; the panel is y down): the index into the
 * span of the outline point nearest the crossing, or null when the span does not cross it
 * or crosses it at an end.
 */
function markIn(panel: Panel, span: readonly number[], height: number): number | null {
  const y = (k: number): number => -panel.points[span[k]!]!.y - height;
  for (let k = 1; k < span.length; k += 1) {
    if (y(k - 1) * y(k) > 0) continue;
    const at = Math.abs(y(k - 1)) <= Math.abs(y(k)) ? k - 1 : k;
    return at === 0 || at === span.length - 1 ? null : at;
  }
  return null;
}

/** Each point of a span as a fraction of the span's own length, 0 at one end and 1 at the other. */
function fractions(panel: Panel, span: readonly number[]): number[] {
  const cumulative: number[] = [0];
  for (let i = 1; i < span.length; i += 1) {
    cumulative.push(cumulative[i - 1]! + dist(panel.points[span[i - 1]!]!, panel.points[span[i]!]!));
  }
  const total = cumulative[cumulative.length - 1]!;
  if (total <= 0) throw new Error('sewingPlan: a seam of no length cannot be paired');
  return cumulative.map((s) => s / total);
}

function nearest(sorted: readonly number[], t: number): number {
  let best = 0;
  let bestDist = Infinity;
  sorted.forEach((s, i) => {
    const d = Math.abs(s - t);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

// ---------------------------------------------------------------------------
// ODDS AND ENDS
// ---------------------------------------------------------------------------

const copy = (p: Point): Point => ({ x: p.x, y: p.y });

function runEnd(run: Path): Point {
  const last = run.segments[run.segments.length - 1];
  return copy(last === undefined ? run.start : last.to);
}
