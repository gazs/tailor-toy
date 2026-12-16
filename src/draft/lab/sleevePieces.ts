/**
 * The LAB sleeve's **two pieces** — the top sleeve the sheet draws, and the under sleeve
 * read off its marks — their edges, the joins between them, and the checks the
 * calculations page asks for.
 *
 * ---------------------------------------------------------------------------
 * TWO PIECES, ONE DRAWN AND ONE READ
 * ---------------------------------------------------------------------------
 * The top sleeve closes on the sheet's own four edges: cap 1 → 4, hindarm 4 → 14 → 10,
 * cuff 10 → 9, forearm 9 → 12 → 1. Its cap is the *"Front armhole + 1½""* the
 * calculations page gives the top half.
 *
 * The under sleeve is the sheet's three cap marks — 4X, 15, 16 — read with the tailor's
 * own method for the hindarm and the sewn seams for the head (`sleeve.ts#labSleeveEdges`
 * says how): head 1 → 16, the notch's step out to 16X, hindarm 16X → 10 (the top's, swung
 * about the cuff corner), the top's forearm, and its own cuff squared to that hindarm. Its head's length is the page's other figure, *"Back
 * armhole + 1"*, which nothing in the construction was given — so it is the check, and
 * `labSleeveChecks` prints it.
 *
 * ---------------------------------------------------------------------------
 * CUT LINES, NOT NET
 * ---------------------------------------------------------------------------
 * *"includes 1/4" seams in the usual places"* is the `jacket` tab's first line and the
 * sheet's whole allowance rule; the `sleeve` tab adds *"2 seams"* to the cuff width in
 * so many words, which only reads if the drafted width is the cut one. So every edge
 * here carries ¼in, and the sewing line is inside it.
 */

import { runLength } from '../../geom/arclen';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { buildAnnotations } from '../annotations';
import { cutLine, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { breakAcross, breakDeg, insetCorner, joinSideAtTangent, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { copy, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import { LAB_SEAM_ALLOWANCE } from './labMeasures';
import {
  draftLabSleeve,
  labSleeveEdges,
  type LabSleeveDerived,
  type LabSleevePointId,
  type LabSleevePoints,
} from './sleeve';
import { LAB_SLEEVE_EXAMPLE_MEASURES, type LabSleeveMeasures } from './sleeveMeasures';

const A = LAB_SEAM_ALLOWANCE;

export interface DraftedLabSleeve {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: LabSleevePoints;
  readonly d: LabSleeveDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export function draftLabSleevePieces(
  m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedLabSleeve {
  const { points: p, d } = draftLabSleeve(m, tuning);
  const edges = labSleeveEdges(p, tuning);

  const top: AllowedRing = {
    start: copy(p['1']),
    stretches: [
      { segments: edges['cap']!.segments, by: A },
      { segments: edges['hindarm']!.segments, by: A },
      { segments: edges['hem']!.segments, by: A },
      { segments: reverseRun(edges['forearm']!).segments, by: A },
    ],
  };
  // Walked the same way round: head 1 -> 16, the seam step out to 16X, hindarm down to 10, its
  // own squared cuff, the shared forearm.
  const under: AllowedRing = {
    start: copy(p['1']),
    stretches: [
      { segments: edges['under head']!.segments, by: A },
      { segments: edges['under step']!.segments, by: 0 },
      { segments: edges['under hindarm']!.segments, by: A },
      { segments: edges['under hem']!.segments, by: A },
      { segments: reverseRun(edges['forearm']!).segments, by: A },
    ],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(top)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(top), 'undersleeve': flipRing(under) },
    annotations: labSleeveAnnotations(p),
    points: p,
    d,
    edges,
  };
}

/** What the calculations page's figures come out at, and what the outlines turn at. */
export function labSleeveChecks(m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES): {
  readonly cap: number;
  readonly capWanted: number;
  readonly underHead: number;
  readonly underHeadWanted: number;
  readonly capEasePercent: number;
  readonly atFrontPitch: number;
  readonly atBackPitch: number;
  /** The armhole seam's corner at the forearm seam, the two heads sewn and opened. */
  readonly acrossForearmSeam: number;
  /** ...and at the hindarm seam. Both are 0 by construction: the under head is built to continue the cap. */
  readonly acrossHindarmSeam: number;
} {
  const { edges, d } = draftLabSleevePieces(m);
  const len = (name: string): number => runLength(edges[name]!.start, edges[name]!.segments);
  const cap = len('cap');
  const underHead = len('under head');
  const sewn = labSleeveSeams(edges);
  return {
    cap,
    capWanted: d.topSleeve,
    underHead,
    underHeadWanted: d.underSleeve,
    // Both halves of the head together, as drawn, over the armhole they go into.
    capEasePercent: ((cap + underHead - d.armhole.net) / d.armhole.net) * 100,
    acrossForearmSeam: breakAcross(reverseRun(edges['cap']!), edges['under head']!, sewn.forearm),
    acrossHindarmSeam: breakAcross(edges['cap']!, reverseRun(edges['under head']!), sewn.hindarm),
    // What the outline turns at the two pitches. The head is given a direction at each end
    // — the sheet's drawn line to the crown at 1, `capIntoHindarm` at 4 — so these report
    // what those two settle rather than what a free end left behind.
    // Round the outline the cap is walked 1 -> 4, so the forearm is walked 9 -> 1 and
    // arrives at 1 running against its own drawn direction.
    atFrontPitch: breakDeg(negate(leaves(edges['forearm']!)), leaves(edges['cap']!)),
    atBackPitch: breakDeg(arrives(edges['cap']!), leaves(edges['hindarm']!)),
  };
}

function negate(v: { x: number; y: number }): { x: number; y: number } {
  return { x: -v.x, y: -v.y };
}

/** The true tangent an edge leaves on, not the chord of its first span. */
function leaves(path: Path): { x: number; y: number } {
  return startTangent(path.start, path.segments);
}

function arrives(path: Path): { x: number; y: number } {
  return endTangent(path.start, path.segments);
}

/**
 * The two seams the under sleeve is sewn to the top by, each as the transform that opens
 * the under piece flat against the top — `sewnFlat` — taken at the end the heads cross.
 * The forearm is ONE drafted line for both pieces, so its two sides coincide and the
 * transform is the plain reflection in it; the hindarms are two lines meeting at the cuff.
 */
function labSleeveSeams(edges: Readonly<Record<string, Path>>): { forearm: Mat; hindarm: Mat } {
  const side = (name: string): JoinSide => joinSideAtTangent(edges[name]!);
  return {
    forearm: sewnFlat(side('forearm'), side('forearm')),
    hindarm: sewnFlat(side('hindarm'), side('under hindarm')),
  };
}

/**
 * The two seams the under sleeve is sewn to the top by, **each taken at the head end** —
 * the corner the armhole crosses, which is the one thing about a two-piece sleeve that
 * cannot be checked flat. The sleeve's own armhole is the cap, the under head and two
 * stitchings, and it is one fair curve only if it is fair across both: the tailor on
 * Vol. I's sleeve, *"it should be a continous shape when sewn up"*. The ladies' and the
 * Tailor & Cutter's sleeves report the same two joins for the same reason. Both breaks
 * read 0 by construction, since the under head takes its two directions from the cap
 * carried across the seams.
 *
 * The forearm is ONE drafted line for both pieces, so the corners at 1 coincide and
 * `sewnFlat` opens the under piece by the plain reflection in it. At the hindarm the
 * top's corner 4 lands on the apex 16 — the sewing lines meet there, the top's ¼in inside
 * its edge and the under's ¼in inside its head and the balance of the seam inside a
 * hindarm line the apex already stands part of a seam in from.
 */
export function labSleeveJoins(m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES): Joins {
  const { points: p, edges } = draftLabSleevePieces(m);
  const e = (name: string): Path => edges[name]!;
  const inTheTop: Point = { x: p['11'].x, y: (p['12'].y + p['14'].y) / 2 };
  const inTheUnder: Point = { x: p['11'].x, y: (p['12'].y + p['14'].y) / 2 - 0.5 };
  const leaving = (path: Path): Point => startTangent(path.start, path.segments);
  const corner = (side: JoinSide, body: Point, crossing: Point, alongBy: number, crossingBy: number): JoinSide => ({
    ...side,
    body,
    inset: insetCorner(side.at, side.along, crossing, alongBy, crossingBy),
  });
  const def = (onto: JoinSide, moving: JoinSide, arriving: Path, leavingEdge: Path): JoinDef => ({
    onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
    moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
    crossingEdge: 'the sleeve head crosses here',
    overlap: { by: 2 * A, ontoAllowance: A, toward: flipPoint(inTheTop) },
    breakDeg: breakAcross(arriving, leavingEdge, sewnFlat(onto, moving)),
  });

  // At 1, both walked down the forearm: the cap arrives (walked 4 -> 1) and the under
  // head leaves (1 -> 16). Each sewing corner is a seam inside both of its edges.
  // At the TANGENT, as the heads' directions were carried across: a chord of the forearm's
  // first inch lies about a degree off it, and that degree would show as a break.
  const forearm = { onto: joinSideAtTangent(e('forearm')), moving: joinSideAtTangent(e('forearm')) };
  const forearmSeam = def(
    corner(forearm.onto, inTheTop, leaving(e('cap')), A, A),
    corner(forearm.moving, inTheUnder, leaving(e('under head')), A, A),
    reverseRun(e('cap')),
    e('under head'),
  );

  // At the top, both walked down toward the cuff: the cap arrives at 4 (walked 1 -> 4)
  // and the under head leaves 16 (walked 16 -> 1). The under's sewing corner is taken
  // from the apex, which already stands `lap` inside the hindarm's line.
  const hindarm = { onto: joinSideAtTangent(e('hindarm')), moving: joinSideAtTangent(e('under hindarm')) };
  const lap = lapAcross(p['16X'], p['16'], hindarm.moving.along);
  const underHeadLeaves16 = negate(endTangent(e('under head').start, e('under head').segments));
  const hindarmSeam = def(
    corner(hindarm.onto, inTheTop, negate(endTangent(e('cap').start, e('cap').segments)), A, A),
    {
      ...hindarm.moving,
      body: inTheUnder,
      inset: insetCorner(p['16'], hindarm.moving.along, underHeadLeaves16, A - lap, A),
    },
    e('cap'),
    reverseRun(e('under head')),
  );
  return { forearmSeam, hindarmSeam };
}

/** How far the notch's apex stands square inside the seam's line — what the step reaches across it. */
function lapAcross(corner: Point, apex: Point, alongSeam: Point): number {
  const n = Math.hypot(alongSeam.x, alongSeam.y);
  return Math.abs(((apex.x - corner.x) * -alongSeam.y + (apex.y - corner.y) * alongSeam.x) / n);
}

/** Every point the draft names — the sheet numbers all of them. */
const LABELLED: readonly LabSleevePointId[] = [
  '0', '1', '2', '3', '3X', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '4X', '15', '16X', '16', '16N',
];

/** The lines squared across the sleeve, and the length line everything is stepped on. */
const GUIDES: readonly (readonly [LabSleevePointId, LabSleevePointId])[] = [
  ['8', '3'], // the forearm/length line, 0 to 8 one way and out to the crown line the other
  ['2', '4'], // the back pitch line, which 5, 6, 7 and 16 all stand on
  ['11', '14'], // the elbow line, squared up from halfway along 0 to 8
];

/** The swings and chords: none of these is an edge. */
const SWEEPS: readonly (readonly [LabSleevePointId, LabSleevePointId])[] = [
  ['1', '4'], // "front pitch to back pitch − ¾", swung onto the back pitch line; 4X is 1¼ back along it
  ['1', '16'], // ...and the under sleeve's, the 1 → 4X radius
  ['10', '16X'], // the top's hindarm pivoted about the cuff corner, which is what lands 16 and 16X
  ['1', '3X'], // the crown's chord back to the cap's forearm corner; 6 is where it crosses
  ['5', '3X'], // squared across from 5 to the crown line
  ['4', '10'], // the hindarm construction line, which 13 stands on
  ['4', '8'], // the sleeve's length, swung from the cap's hindarm corner
];

export function labSleeveAnnotations(points: LabSleevePoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The notch's second leg at the under sleeve's back corner: from the apex 16 back to
    // the hindarm's line produced. The first leg, 16X -> 16, is in the outline; together
    // they are the V the sheet pencils there and the two engraved sleeves draw.
    markings: [['16', '16N']],
    // The two pitch marks, which is what the sleeve is hung by. Both are corners of the
    // pattern rather than marks along an edge, so each tick is cut square ACROSS the
    // sleeve into the piece — MTOC's S19 — and not along the seam it stands at.
    notches: [
      ['1', { x: points['1'].x, y: points['1'].y + 1 }],
      ['4', { x: points['4'].x, y: points['4'].y - 1 }],
    ],
  });
}
