/**
 * **The second LAB sleeve — the brown-paper draft numbered 50–58, lettered A to K.**
 *
 * The London Academy of Bespoke's other sleeve, and the only source in this repo whose
 * whole instruction is **written on the pattern itself**: two blocks of pencil down the
 * middle of the paper, photographed as `docs/sources/lab/sleeve/draft-50s.jpg`. Nothing
 * of it is in the Google Sheet at all, so unlike every other LAB draft here there is no
 * transcription standing between the reading and the handwriting.
 *
 * ---------------------------------------------------------------------------
 * IT IS THE SAME SLEEVE AS THE OTHER ONE
 * ---------------------------------------------------------------------------
 * Point for point, step for step, in a different alphabet:
 *
 * | this draft | `lab-sleeve` | the step |
 * | --- | --- | --- |
 * | 50 | 0 | the origin, on *"axis line 5"* — at the coat's chest line |
 * | A | 1 | the front pitch station — its stand above that line, off the coat |
 * | 51 | 2 | the back pitch station — 10's stand, half the depth of scye |
 * | 52 | 3 | the crown line — 2in beyond 51 |
 * | D | 4 | *"front arm hole less ¾"*, swung onto the back pitch line |
 * | 53 | 5 | *"half of D to 51 less ¼"* |
 * | 53X | 3X | *"square up to 53X"* |
 * | 54 | 6 | where the crown's chord back to the front pitch crosses that line |
 * | B | 7 | *"¾"* inside it — the head's hollow |
 * | E | 9 | the cuff's forearm corner, on a line *"½ up from axis 5"* |
 * | F | 10 | the cuff's hindarm corner, the cuff width swung |
 * | 56 | 11 | the elbow, *"½ of E to A"* |
 * | 9 | 12 | *"½" to 5/8""* — the forearm's hollow at the elbow |
 * | 57 | 13 | where the elbow line crosses the hindarm line |
 * | H | 14 | *"1 to 1½""* — the elbow's round |
 *
 * Which is why it is drafted separately rather than folded into the other: two sheets
 * of one school's teaching, and the differences between them are the interesting part.
 * They are three, and all three are this sheet giving a **range** where the other gives a
 * figure — ½ to ⅝ at the elbow's hollow, 1 to 1½ at its round, and a cuff of *"narrow 10,
 * normal 11 to 11½"* against the other's calculated 11. Each is drafted at the amount its
 * sister states, so the two come out on one figure and can be laid over each other.
 *
 * ---------------------------------------------------------------------------
 * AND IT IS A FRAGMENT
 * ---------------------------------------------------------------------------
 * Its numbering **starts at 50**, so the steps before it are on paper this repo does not
 * have — and two of them are needed:
 *
 * - **47, 49 and 50 are marks on the coat**, and the first three steps measure between
 *   them. Read as heights above the coat's chest line, which is what `axis 1 to A` in the
 *   step beside them says outright: 50 → A the front pitch's stand, 50 → 51 the back
 *   pitch's. 47 stays unplaced, so 50 → 52 is drafted as the gap `crownOverBackPitch`
 *   rather than as a height. A reading, and it sets the whole width of the sleeve.
 * - ***"E is found"*** — placed by a step that is not on this sheet. Taken from the sister
 *   sheet's *"8-4 = SLEEVE LEN − XBACK + ¼""*, swung from D.
 * - ***"C from D = 13 to 0 + ½" of seam"*** — and **C cannot be placed**. The coat's own
 *   13 → 0 is 9.12in, which swung from D lands C right off the sleeve; the photograph
 *   puts it about 3½in from D, on the crown line above 53X. So the two steps that use C
 *   — the chord the head's hollow is measured off, and the pivot the cuff width is swung
 *   about — are taken on 53X and D instead, which is what the sister sheet uses for both.
 *   **The ¾in goes with C, not with the pivot**: *"make from C + ¾""* is three quarters
 *   about C, and about D it is a different step, so with C gone the swing is the sister
 *   sheet's plain one — D → F is D → E.
 */

import { fitThrough } from '../../geom/fit';
import { alongAt, roundIntoHindarm } from './sleeve';
import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { buildAnnotations } from '../annotations';
import { cutLine, type AllowedRing } from '../allowances';
import { along, at, dist, down, halfway, rayMeetsLine, right, tapeMeetsArc, tapeMeetsLine, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import { tuned, type SeamTuning } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import { LAB_SEAM_ALLOWANCE } from './labMeasures';
import {
  CROWN_OVER_BACK_PITCH,
  LAB_SLEEVE_EXAMPLE_MEASURES,
  labSleeveScale,
  type LabSleeveMeasures,
  type LabSleeveScale,
} from './sleeveMeasures';

export type LabFrontSleevePointId =
  | '50' | 'A' | '51' | '52' | 'D' | '53' | '53X' | '54' | 'B'
  | 'E' | 'F' | '56' | '9' | '57' | 'H';

export interface LabFrontSleeveDerived extends LabSleeveScale {
  /** A → D: *"front arm hole less ¾"*. */
  readonly capChord: number;
  /** D → E, off the sister sheet: sleeve length − across-back + ¼in. */
  readonly toCuff: number;
  /** *"Top sleeve has 1½" ease"*, written along the foot of the paper. */
  readonly topSleeve: number;
}

export type PointDef = GenericPointDef<LabFrontSleevePointId, LabSleeveMeasures, LabFrontSleeveDerived>;
export type DraftCtx = GenericDraftCtx<LabFrontSleevePointId, LabSleeveMeasures, LabFrontSleeveDerived>;
export type LabFrontSleevePoints = GenericDraftPoints<LabFrontSleevePointId>;

/** *"9 from 56 = ½" to 5/8""* — drafted at the ½ its sister sheet states flat. */
const FOREARM_AT_ELBOW = 0.5;

/** *"H from 57 = 1 to 1½""* — likewise, the 1. */
const HINDARM_AT_ELBOW = 1;

/** *"B from 54 = ¾"* — the head's hollow inside its own chord. */
const CAP_HOLLOW = 0.75;

export const LAB_FRONT_SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: '50',
    part: 'frame',
    book: 'AXIS LINE 5',
    reading:
      'The origin, on the fifth axis — the coat\'s own four are its chest, waist, seat and hem lines, so this sleeve is laid out on the same sheet below them. Everything on the head is stepped from it toward the cap and the sleeve\'s length the other way, as on the sister sheet.',
    resolve: () => at(0, 0),
  },
  {
    id: 'A',
    part: 'frame',
    book: 'A " 50 = AXIS 1 TO A. SQUARE LINE ACROSS',
    reading:
      'The **front pitch station**, and the amount is taken on the coat: from `axis 1`, its chest line, up to where the front pitch stands. The pitch is the diagonal from 20 and 20 stands on that line, so the stand is small — ⅓in as this repo strikes the diagonal, against the tailor\'s *"about ½"*. *"Square line across"* is the pitch line itself. A is the head\'s forearm corner — every swing on this sheet is made from it.',
    resolve: (c) => right(c.p('50'), c.d.pitchStand.front),
  },
  {
    id: '51',
    part: 'frame',
    book: '51 FROM 50 = 49 TO 50',
    reading:
      'The **back pitch station**. 49 and 50 are marks on the coat that this repo does not have — the sheet\'s numbering starts at 50 and the steps that place them are on paper that is not here. Read as the back pitch\'s own stand above the chest line, the same rule the step above it takes: 10 is the back pitch and it sits at half the depth of scye, 4½in at a 36in chest. A reading, and it moves the whole width of the sleeve.',
    resolve: (c) => right(c.p('50'), c.d.pitchStand.back),
  },
  {
    id: '52',
    part: 'frame',
    book: '52 " 50 = 49 TO 47',
    reading:
      'The **crown line**, stepped from 50 like the two before it. 47 is on the missing paper, so what is drafted is the gap between this line and 51 — the slider `crownOverBackPitch`, committed at 2in; the cap sheet draws it at 1.67in measured against its own chord. The sheet never says in so many words what stands on this line, but 53X is squared out to it and the photograph puts C on it too.',
    resolve: (c) => right(c.p('51'), tuned(CROWN_OVER_BACK_PITCH, c.t)),
  },
  {
    id: 'D',
    part: 'cap',
    book: 'D FROM A = FRONT ARM HOLE LESS 3/4',
    reading:
      'The head\'s **hindarm corner**: the front armhole less ¾in, swung from A onto the back pitch line. The sister sheet writes the same step as *"0-4 front pitch to back pitch − ¾"*, which is what says the ¾ comes off a pitch-to-pitch measure and that the swing is made from the front pitch.',
    resolve: (c) => tapeMeetsLine(c.p('A'), c.d.capChord, c.p('51'), up(c.p('51'), 1), up(c.p('51'), 10)),
  },
  {
    id: '53',
    part: 'cap',
    book: '53 FROM D = HALF OF D TO 51 LESS 1/4',
    reading:
      'Stepped **from D**: half of D to 51, **less** a quarter inch. So 53 stands that quarter inch on D\'s side of the midpoint, not past it — the distance the sheet names is the one from D. It sets where across the sleeve the crown stands, a quarter inch back of half the width, toward the hindarm.',
    resolve: (c) => along(c.p('D'), c.p('51'), dist(c.p('D'), c.p('51')) / 2 - 0.25),
  },
  {
    id: '53X',
    part: 'cap',
    book: 'SQUARE UP TO 53X',
    reading:
      'The **crown**: squared from 53 out to the crown line. *"Up"* on a sheet drafted lying down is along the sleeve.',
    resolve: (c) => at(c.p('52').x, c.p('53').y),
  },
  {
    id: '54',
    part: 'cap',
    book: 'DRAW LINE FROM C TO A. WHERE LINE CROSSES LINE D TO 51 MARK 54',
    reading:
      'Where the crown\'s chord back to the front pitch corner crosses the back pitch line. **The chord is drawn from 53X here and not from C**, because C cannot be placed — see the file header. The sister sheet draws its own chord *"from 3X to 1"*, 3X being this 53X, and takes its 6 off it in the same words.',
    resolve: (c) =>
      rayMeetsLine(c.p('53X'), { x: c.p('A').x - c.p('53X').x, y: c.p('A').y - c.p('53X').y }, c.p('51'), up(c.p('51'), 1)),
  },
  {
    id: 'B',
    part: 'cap',
    book: 'B FROM 54 = 3/4',
    reading:
      '¾in from 54 toward 51, so the head passes that much inside its own chord where it crosses the back pitch line. *"Draw front sleeve"* is the next line, and this is the point it is drawn through.',
    resolve: (c) => down(c.p('54'), CAP_HOLLOW),
  },
  {
    id: 'E',
    part: 'length',
    book: 'RULE A LINE 1/2 UP FROM AXIS 5. E IS FOUND',
    reading:
      'The cuff\'s **forearm corner**, on a line half an inch above the axis — that half inch being the sleeve\'s forward hang, which the sister sheet writes as *"½" for sleeve hang"*. **How far down the sleeve is not on this sheet**: *"E is found"* refers back to a step before 50. Taken from the sister sheet — the length measure less the across-back and a quarter inch, swung from the head\'s hindarm corner.',
    resolve: (c) => tapeMeetsLine(c.p('D'), c.d.toCuff, at(-1, 0.5), at(1, 0.5), at(-10, 0.5)),
  },
  {
    id: 'F',
    part: 'length',
    book: 'F FROM E = CUFF WIDTH NARROW 10, NORMAL 11 TO 11 1/2. MEASURE FROM C TO E AND MAKE FROM C + 3/4"',
    reading:
      'The cuff\'s **hindarm corner**: the cuff width from E, landing on a swing about D. **The pivot is D and not C**, C being unplaceable — and with the pivot moved the ¾ has to go with it: *"make from C + ¾""* adds three quarters about C, which is not three quarters about D. So this is the sister sheet\'s plain pivot, *"pivot from 4, 9 to 10"*, and D → F is D → E. Cuff width is a girth here, *"normal 11 to 11½"*, which is 5½ to 5¾ on the pattern; drafted at the 5½ the sister sheet calculates (¼ scale + ½in + 2 seams).',
    resolve: (c) => tapeMeetsArc(c.p('E'), c.d.cuffWidth, c.p('D'), c.p('E'), up(c.p('E'), 10)),
  },
  {
    id: '56',
    part: 'elbow',
    book: '56 = 1/2 OF E TO A. SQUARE ACROSS FROM A TO E LINE',
    reading:
      'The **elbow**, halfway between the cuff\'s forearm corner and the head\'s, and so **on the line the forearm runs between** — which is what *"square across from A to E line"* names, and what makes the ½in at 9 the seam\'s own hollow rather than a step off a construction line. The sister sheet halves 0 to 8 in words and draws its 11 on the 0 → 9 line; the two land 0.075in apart.',
    resolve: (c) => halfway(c.p('A'), c.p('E')),
  },
  {
    id: '9',
    part: 'elbow',
    book: '9 FROM 56 = 1/2" TO 5/8',
    reading:
      'The forearm seam\'s hollow at the elbow, across the sleeve. Drafted at ½in, the figure its sister sheet gives flat; ⅝ is the other end of this sheet\'s range.',
    resolve: (c) => up(c.p('56'), FOREARM_AT_ELBOW),
  },
  {
    id: '57',
    part: 'elbow',
    book: 'RULE LINE BETWEEN F AND D. WHERE THE LINE CROSSES LINE 56,9 MAKE 57',
    reading:
      'Where the hindarm construction line — corner to corner, F to D — crosses the elbow line. A point on a guide: the edge itself passes an inch outside it, at H.',
    resolve: (c) => rayMeetsLine(c.p('56'), { x: 0, y: 1 }, c.p('D'), c.p('F')),
  },
  {
    id: 'H',
    part: 'elbow',
    book: 'H FROM 57 = 1 TO 1 1/2"',
    reading:
      'The elbow\'s **round**, and the hindarm edge runs through it. Drafted at the 1in its sister sheet gives flat.',
    resolve: (c) => up(c.p('57'), HINDARM_AT_ELBOW),
  },
];

export function draftLabFrontSleeve(
  m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): { points: LabFrontSleevePoints; d: LabFrontSleeveDerived } {
  const base = labSleeveScale(m, t);
  const d: LabFrontSleeveDerived = {
    ...base,
    capChord: base.armhole.front - 0.75,
    toCuff: m.sleeveLength - base.xBack + 0.25,
    topSleeve: base.armhole.front + 1.5,
  };
  return { points: resolvePoints(LAB_FRONT_SLEEVE_POINTS, m, d, 'draftLabFrontSleeve', t), d };
}

/**
 * The head, A → B → 53X → D — built exactly as the sister sheet's is, and for the same
 * reasons: out of A along the line this sheet draws to 53X (*"draw line to from C to A"*,
 * taken on 53X because C cannot be placed), tangent to the crown line at 53X, and from
 * there the one arc through D. See `sleeve.ts#labSleeveHead`.
 */
function head(p: LabFrontSleevePoints): Path {
  return {
    start: { ...p['A'] },
    segments: [
      ...fitThrough([p['A'], p['B'], p['53X']], {
        startTangent: alongAt(p['A'], p['53X'], dist(p['A'], p['B'])),
        endTangent: { x: 0, y: dist(p['B'], p['53X']) },
      }),
      ...roundIntoHindarm(p['53X'], p['D']),
    ],
  };
}

/**
 * The four edges, drawn as the sister sheet's are — the two sheets are one method.
 *
 * The head leaves A along the line this sheet draws to 53X (*"draw line to from C to A"*,
 * taken on 53X because C cannot be placed), and goes into D at `capIntoHindarm` off the
 * hindarm seam. The sister sheet's front run is the tailor's shaper lay between 1 and 7
 * instead, and its head comes out 0.21in longer. See `sleeve.ts#labSleeveHead`.
 */
export function labFrontSleeveEdges(p: LabFrontSleevePoints): Readonly<Record<string, Path>> {
  return {
    cap: head(p),
    hindarm: { start: { ...p['D'] }, segments: fitThrough([p['D'], p['H'], p['F']]) },
    hem: { start: { ...p['F'] }, segments: [{ kind: 'line', to: { ...p['E'] } }] },
    forearm: { start: { ...p['A'] }, segments: fitThrough([p['A'], p['9'], p['E']]) },
  };
}

export function draftLabFrontSleevePieces(
  m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): {
  pieces: Piece[];
  annotations: Annotation[];
  points: LabFrontSleevePoints;
  d: LabFrontSleeveDerived;
  rings: Readonly<Record<string, AllowedRing>>;
  edges: Readonly<Record<string, Path>>;
} {
  const { points: p, d } = draftLabFrontSleeve(m, tuning);
  const edges = labFrontSleeveEdges(p);
  const A = LAB_SEAM_ALLOWANCE;
  const ring: AllowedRing = {
    start: copy(p['A']),
    stretches: [
      { segments: edges['cap']!.segments, by: A },
      { segments: edges['hindarm']!.segments, by: A },
      { segments: edges['hem']!.segments, by: A },
      { segments: reverseRun(edges['forearm']!).segments, by: A },
    ],
  };
  return {
    pieces: [makePiece(flipOutline(cutLine(ring)), { label: 'front sleeve' })],
    rings: { 'front sleeve': flipRing(ring) },
    annotations: labFrontSleeveAnnotations(p),
    points: p,
    d,
    edges,
  };
}

const LABELLED: readonly LabFrontSleevePointId[] = [
  '50', 'A', '51', '52', 'D', '53', '53X', '54', 'B', 'E', 'F', '56', '9', '57', 'H',
];

const GUIDES: readonly (readonly [LabFrontSleevePointId, LabFrontSleevePointId])[] = [
  ['E', '52'], // axis line 5, and the crown line's foot on it
  ['51', 'D'], // the back pitch line — "line D to 51"
  ['56', 'H'], // the elbow line, "squared across from A to E line"
];

const SWEEPS: readonly (readonly [LabFrontSleevePointId, LabFrontSleevePointId])[] = [
  ['A', 'D'], // "front arm hole less 3/4", swung
  ['A', '53X'], // the chord 54 is found on
  ['53', '53X'], // "square up to 53X"
  ['D', 'F'], // "rule line between F and D"
  ['D', 'E'], // the length, swung from the hindarm corner
];

export function labFrontSleeveAnnotations(points: LabFrontSleevePoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The two pitch marks, each cut square across the sleeve into the piece.
    notches: [
      ['A', { x: points['A'].x, y: points['A'].y + 1 }],
      ['D', { x: points['D'].x, y: points['D'].y - 1 }],
    ],
  });
}
