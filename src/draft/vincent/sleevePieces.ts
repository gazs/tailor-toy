/**
 * The Vincent sleeve's two pieces — the **topsleeve** and the **undersleeve** — the joins
 * between them, its construction lines, and the checks it can be held to.
 *
 * Drafted one over the other on one frame. The undersleeve is the topsleeve less what lies
 * above its own cap 7 → 5: the forearm, the cuff and the hindarm below the elbow are the same
 * lines on both.
 *
 * Seams ¼in, the cap's included — *"allowing for three seams, two on the back and one on the
 * sleevehead"*. The cuff is a finished edge and net: the length is taken to the wrist.
 */

import { edgeLength } from '../../geom/arclen';
import { reverseRun, startTangent } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { buildAnnotations } from '../annotations';
import { cutLine, FINISHED_EDGE, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { breakAcross, insetCorner, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { copy, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, type VincentLoungeMeasures } from './loungeMeasures';
import { VINCENT_SLEEVE_POINTS, draftVincentSleeve, type VincentSleevePointId, type VincentSleevePoints, type VincentSleeveScye } from './sleeve';
import { sleeveBodies, sleeveSewn, vincentSleeveEdges } from './sleeveSeams';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedVincentSleevePieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: VincentSleevePoints;
  readonly scye: VincentSleeveScye;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export const draftVincentSleevePieces: (m?: VincentLoungeMeasures, t?: SeamTuning) => DraftedVincentSleevePieces = lastAnswer(draftEach);

function draftEach(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES, t?: SeamTuning): DraftedVincentSleevePieces {
  const { points: p, scye } = draftVincentSleeve(m, t);
  const edges = vincentSleeveEdges(p, t);
  const top: AllowedRing = {
    start: copy(p['9']),
    stretches: [
      { segments: edges['top sleeve cap']!.segments, by: A },
      { segments: edges['forearm']!.segments, by: A },
      { segments: edges['cuff']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['top sleeve hindarm']!).segments, by: A },
    ],
  };
  const under: AllowedRing = {
    start: copy(p['7']),
    stretches: [
      { segments: edges['under sleeve cap']!.segments, by: A },
      { segments: edges['forearm']!.segments, by: A },
      { segments: edges['cuff']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['under sleeve hindarm']!).segments, by: A },
    ],
  };
  return {
    pieces: [
      makePiece(flipOutline(cutLine(top)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(top), 'undersleeve': flipRing(under) },
    annotations: vincentSleeveAnnotations(p),
    points: p,
    scye,
    edges,
  };
}

/**
 * The forearm seam and the hindarm seam, each taken at the cap end, where the sleeve's own
 * armhole crosses it. The forearm is one drafted line for both pieces, so the undersleeve
 * opens against the topsleeve by the plain reflection in it; at the hindarm 9 lands on 7.
 */
export function vincentSleeveJoinSet(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES): {
  readonly joins: Joins;
  readonly breaks: { readonly forearmSeam: number; readonly hindarmSeam: number };
} {
  const { points: p, edges } = draftVincentSleevePieces(m);
  const e = (name: string): Path => edges[name]!;
  const { sides } = sleeveSewn(p);
  const b = sleeveBodies(p);
  const leaving = (path: Path): Point => startTangent(path.start, path.segments);
  const corner = (side: JoinSide, crossing: Point): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, crossing, A, A),
  });
  const def = (onto: JoinSide, moving: JoinSide, arriving: Path, leavingEdge: Path): JoinDef => {
    const breakDeg = breakAcross(arriving, leavingEdge, sewnFlat(onto, moving));
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve cap crosses here',
      overlap: { by: 2 * A, ontoAllowance: A, toward: flipPoint(b.top) },
      breakDeg,
    };
  };
  // At 5: the top cap arrives (9 → 5) and the undersleeve cap leaves (5 → 7).
  const forearmSeam = def(
    corner(sides.forearmTop, leaving(reverseRun(e('top sleeve cap')))),
    corner(sides.forearmUnder, leaving(reverseRun(e('under sleeve cap')))),
    e('top sleeve cap'),
    reverseRun(e('under sleeve cap')),
  );
  // At 9 and 7: the undersleeve cap arrives at 7 (5 → 7) and the top cap leaves 9.
  const hindarmSeam = def(
    corner(sides.hindarmTop, leaving(e('top sleeve cap'))),
    corner(sides.hindarmUnder, leaving(e('under sleeve cap'))),
    reverseRun(e('top sleeve cap')),
    e('under sleeve cap'),
  );
  return {
    joins: { forearmSeam, hindarmSeam },
    breaks: { forearmSeam: forearmSeam.breakDeg!, hindarmSeam: hindarmSeam.breakDeg! },
  };
}


/** Both caps against the coat's drafted armhole — *"Plenty of fulness will be found in this sleevehead"* — and the two seam pairs. */
export function vincentSleeveChecks(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES): {
  readonly topCap: number;
  readonly underCap: number;
  readonly armhole: number;
  readonly easePercent: number;
  readonly topHindarm: number;
  readonly underHindarm: number;
} {
  const { edges, scye } = draftVincentSleevePieces(m);
  const topCap = edgeLength(edges['top sleeve cap']!);
  const underCap = edgeLength(edges['under sleeve cap']!);
  return {
    topCap,
    underCap,
    armhole: scye.armhole,
    easePercent: ((topCap + underCap - scye.armhole) / scye.armhole) * 100,
    topHindarm: edgeLength(edges['top sleeve hindarm']!),
    underHindarm: edgeLength(edges['under sleeve hindarm']!),
  };
}

const LABELLED: readonly VincentSleevePointId[] = VINCENT_SLEEVE_POINTS.map((d) => d.id);

const GUIDES: readonly (readonly [VincentSleevePointId, VincentSleevePointId])[] = [
  ['O', '5'], // O to 5, the width of scye
  ['1', '9'], // squared across from 1, the width of topsleeve
  ['O', '4.5'], // squared off from O
  ['5', '2.5'], // squared in from 5
  ['EH', 'EF'], // the elbow line, 1in less than ¼ breast
  ['CF', '32.5'], // the cuff, ruled square to 21½ → 32½
];

const SWEEPS: readonly (readonly [VincentSleevePointId, VincentSleevePointId])[] = [
  ['9', '4.5'], // "connect 9 to 4½"
  ['4.5', '5'], // "and 4½ to 5"
  ['EH', '9'], // the pivot at the elbow, swept in from 9 ...
  ['EH', '7'], // ... to 7
  ['5', '7'], // the width of undersleeve
  ['EH', '32.5'], // the arm of the square on 21½, 32½
];

/**
 * The cuff's vent and its buttons, as p. 31 draws them: *"The cuff is generally stitched up
 * about 3½ inches and finished with two holes and buttons"* — the hindarm left open 3½in up
 * from 32½ (a tick at the top), and two buttons ½in in from the hindarm, 1.15in and 2.7in up,
 * where the plate draws them. Added at the tailor's word: "if its on the illustration then
 * add it".
 */
const VENT_LENGTH = 3.5;
const CUFF_BUTTONS_UP = [1.15, 2.7];
const CUFF_BUTTON_IN = 0.5;
/** 24 ligne, the trade's sleeve button. */
const CUFF_BUTTON_DIAMETER = 24 / 40;

function cuffVent(points: VincentSleevePoints): { buttons: Point[]; tick: [Point, Point] } {
  const a = points['32.5'];
  const e = points['EH'];
  const len = Math.hypot(e.x - a.x, e.y - a.y);
  const u = { x: (e.x - a.x) / len, y: (e.y - a.y) / len };
  // Square to the hindarm, into the sleeve (toward the forearm side of the cuff).
  let n = { x: -u.y, y: u.x };
  const c = points['CF'];
  if ((c.x - a.x) * n.x + (c.y - a.y) * n.y < 0) n = { x: -n.x, y: -n.y };
  const up = (d: number, inward: number): Point => ({ x: a.x + u.x * d + n.x * inward, y: a.y + u.y * d + n.y * inward });
  return { buttons: CUFF_BUTTONS_UP.map((d) => up(d, CUFF_BUTTON_IN)), tick: [up(VENT_LENGTH, 0), up(VENT_LENGTH, 0.25)] };
}

export function vincentSleeveAnnotations(points: VincentSleevePoints): Annotation[] {
  const vent = cuffVent(points);
  return buildAnnotations(points, {
    markings: [vent.tick],
    buttons: vent.buttons,
    buttonDiameter: CUFF_BUTTON_DIAMETER,
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The two pitches the sleeve is hung by, ticked square across into the topsleeve.
    notches: [
      ['9', { x: points['9'].x + 1, y: points['9'].y }],
      ['5', { x: points['5'].x - 1, y: points['5'].y }],
    ],
  });
}
