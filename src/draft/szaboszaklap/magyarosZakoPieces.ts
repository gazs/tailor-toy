/**
 * The magyaros zakó as cut: the back on the fold, the side piece, the forepart with the
 * skirt grown on to its front, and the stand collar; and how they are joined.
 *
 * - **Net.** Every edge is the line it is sewn on or finished to, and seams are added in
 *   the cutting.
 * - **The waist seam** is a cut from the side seam to the front dart. The forepart's bottom
 *   and the side piece's are sewn to the top of the skirt; in front of the dart the cloth
 *   runs through.
 * - **The back runs free of the skirt below t1 and T2**, a vent at each blade seam, as the
 *   magazine's back view draws it.
 */

import type { Path, Point } from '../../geom/types';
import { edgeLength } from '../../geom/arclen';
import { apply, applyToPath, fromTranslate } from '../../geom/mat';
import { add, lerp, normalize, scale, sub } from '../../geom/vec';
import { flatten, reverseRun, startTangent } from '../../geom/path';
import type { Mat } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { CM_PER_IN } from '../../units';
import { cutLine, type AllowedRing } from '../allowances';
import { buildAnnotations } from '../annotations';
import { at, halfway } from '../bookGeometry';
import { figureIn, type SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { breakAcross, insetCorner, joinSides, sewnFlat, type JoinSide, type Joins } from '../joins';
import { fittedStandCollar } from '../mtoc2/standCollar';
import { flipJoinSide, flipOutline, flipPoint, flipRing, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { MAGYAROS_FIGURES, collarSpan, draftMagyaros, type MagyarosEdges, type MagyarosPointId, type MagyarosPoints } from './magyarosZako';
import { MAGYAROS_EXAMPLE_MEASURES, type MagyarosMeasures } from './measures';

/** Each piece's edges in drawing order. A list is the two legs of a dart. */
export const OUTLINES = {
  back: ['back neck', 'back shoulder', 'back scye', 'back blade seam', 'back vent', 'back hem', 'centre back fold'],
  sidebody: ['sidebody blade seam', 'sidebody waist', 'sidebody side seam', 'sidebody scye'],
  forepart: [
    'forepart shoulder', 'front scye', 'forepart side seam', 'forepart waist',
    ['dart rear, above', 'dart front, above'], ['dart front, below', 'dart rear, below'],
    'skirt waist, front', ['skirt dart'], 'skirt waist, back', 'skirt vent', 'skirt hem', 'front edge', 'front neck',
  ],
} as const satisfies Record<string, readonly (string | readonly string[])[]>;

/**
 * The stand, from the centre back fold forward, net, y up, its neck edge at the length of
 * the neck it is sewn to. The page gives no draft of it, so the shape is MTOC Vol. II's
 * Section A (`mtoc2/standCollar.ts`), in centimetres and at this draft's height.
 */
export function magyarosCollar(p: MagyarosPoints, e: MagyarosEdges, t?: SeamTuning): Path {
  const { back, front } = collarSpan(p, e);
  const height = figureIn(MAGYAROS_FIGURES, 'standHeight', t);
  const inches = fittedStandCollar((back + front) / CM_PER_IN, back / CM_PER_IN, height / CM_PER_IN);
  return applyToPath({ a: CM_PER_IN, b: 0, c: 0, d: CM_PER_IN, e: 0, f: 0 }, inches);
}

/** The seven frogs on the centre front, evenly spaced: counted on the cover, the first at the collar's foot and the last below the waist cut. */
export function frogs(p: MagyarosPoints, e: MagyarosEdges): Point[] {
  const edge = flatten(e['front edge']!, 0.01).filter((q) => q.y > p.U.y - 6);
  const top = p.m.y - 2, foot = p.U.y - 5;
  return Array.from({ length: 7 }, (_, i) => {
    const y = top + ((foot - top) * i) / 6;
    const near = edge.reduce((b, q) => (Math.abs(q.y - y) < Math.abs(b.y - y) ? q : b));
    // Below U the edge is one ruled stretch, so its x there is U's to within a millimetre.
    return at((y < p.U.y ? p.Ue.x : near.x) + (p.m.x - p.me.x), y);
  });
}

export interface DraftedMagyaros {
  readonly points: MagyarosPoints;
  readonly edges: MagyarosEdges;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
}

const GUIDES: readonly (readonly [MagyarosPointId, MagyarosPointId])[] = [
  ['Ob', 'Rb'], ['Ob', 'O'], ['H2', 'H3'], ['Ad', 'T1'], ['Rb', 'R'], ['O', 'At'], ['At', 'R'], ['At', 'c'], ['R', 'Rh'], ['Hb', 'L'], ['Hb', 'hb'], ['hb', 'H1'],
  ['H1', 'S'], ['a', 'r1'], ['R', 'A1'], ['H3', 'A1'], ['H4', 'm'], ['H4', 'Rb'], ['5', 'f1'], ['U', 'T'], ['H3', 'i'], ['T2', 'G'], ['G', 'g'], ['g', 'L3'], ['U', 'L5'], ['L4', 'L'],
];

export const draftMagyarosPieces: (m?: MagyarosMeasures, t?: SeamTuning) => DraftedMagyaros = lastAnswer(
  (m: MagyarosMeasures = MAGYAROS_EXAMPLE_MEASURES, t?: SeamTuning): DraftedMagyaros => {
    const { points: p, edges } = draftMagyaros(m, t);
    const body = Object.fromEntries(
      Object.entries(OUTLINES).map(([label, names]): [string, AllowedRing] => [
        label,
        { start: edges[names[0] as string]!.start, stretches: names.map((name) => typeof name === 'string'
          ? { segments: edges[name]!.segments, by: 0 }
          : { segments: name.flatMap((leg) => edges[leg]!.segments), by: 0, dart: 'wedge' }) },
      ]),
    );
    // Laid over the back with its fold on the back's own line, the way round the back lies.
    const stand = applyToPath({ a: -1, b: 0, c: 0, d: 1, e: p.Hb.x, f: p.Hb.y + 8 }, magyarosCollar(p, edges, t));
    const drafted: Record<string, AllowedRing> = { ...body, collar: { start: stand.start, stretches: stand.segments.map((s) => ({ segments: [s], by: 0 })) } };
    return {
      points: p, edges,
      rings: Object.fromEntries(Object.entries(drafted).map(([k, r]) => [k, flipRing(r)])),
      pieces: Object.entries(drafted).map(([label, r]) => makePiece(flipOutline(cutLine(r)), { label })),
      annotations: buildAnnotations(p, {
        labelled: Object.keys(p) as MagyarosPointId[],
        guides: GUIDES,
        sweeps: [['R', 'A'], ['R', 'a1']],
        folds: [{ kind: 'between', from: stand.start, to: apply(fromTranslate(0, figureIn(MAGYAROS_FIGURES, 'standHeight', t)), stand.start) }],
        markings: [['P', 'Pb'], ...centreLine(p, edges)],
        optionals: spareDart(p),
        notches: [['5', 'At'], ['r1', 'R']],
        buttons: frogs(p, edges),
      }),
    };
  },
);

/**
 * The dashed dart under the arm, for a bigger surplus or a closer waist: "alkalmazzunk még egy
 * bevágást ábránkon a hónalj alatti szaggatott vonalak szerint". Marked, not cut. No figures:
 * the plate starts it a third of the way from At to R and draws it 1.1 wide, 0.7 behind c.
 */
function spareDart(p: MagyarosPoints): [Point, Point][] {
  const top = lerp(p.At, p.R, 1 / 3), waist = normalize(sub(p.T, p.T1));
  return [0.7, 1.8].map((d) => [top, add(p.c, scale(waist, d))]);
}

/** m–M–U–L5, the front edge less its 1½. */
function centreLine(p: MagyarosPoints, e: MagyarosEdges): [Point, Point][] {
  const top = flatten(e['front edge']!, 0.02).slice(0, -1).filter((q) => q.y >= p.Ue.y - 1e-6).map((q) => at(q.x + p.m.x - p.me.x, q.y));
  const all = [p.L5, ...top];
  return all.slice(1).map((q, i) => [all[i]!, q]);
}

// ---------------------------------------------------------------------------
// THE JOINS
// ---------------------------------------------------------------------------

export type MagyarosJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'centreBackSeam';
export interface MagyarosJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

/** A join's side with its body landmark and its sewing corner, both edges carrying `by`. */
export const sewnCorner = (s: JoinSide, body: Point, crossing: Path, by: number): JoinSide => ({
  ...s, body, inset: insetCorner(s.at, s.along, startTangent(crossing.start, crossing.segments), by, by),
});

/** `sideSeam` is the blade seam, back to side piece; `sidePanelSeam` the page's oldalvarrás. */
export function magyarosJoinSet(p: MagyarosPoints, e: MagyarosEdges): Record<MagyarosJoinName, MagyarosJoin> {
  const side = sewnCorner;
  const inBack = halfway(p.Hb, p['3']), inSide = halfway(p.r3, p.t2), inFore = halfway(p.At, p.M);
  const backScye = e['back scye']!, sideScye = e['sidebody scye']!, frontScye = e['front scye']!, neck = e['back neck']!;
  const shoulder = joinSides({ onto: reverseRun(e['back shoulder']!), moving: reverseRun(e['forepart shoulder']!) });
  const blade = joinSides({ onto: e['back blade seam']!, moving: e['sidebody blade seam']! });
  const under = joinSides({ onto: reverseRun(e['sidebody side seam']!), moving: e['forepart side seam']! });
  const fold = side(mirrorJoinSides(reverseRun(e['centre back fold']!)).onto, inBack, neck, 0);
  const lap = { by: 0, ontoAllowance: 0 };
  const crossingEdge = 'the armhole crosses here';
  return {
    shoulderSeam: {
      sides: { onto: side(shoulder.onto, inBack, backScye, 0), moving: side(shoulder.moving, inFore, frontScye, 0) },
      crossing: { arriving: reverseRun(backScye), leaving: frontScye }, onto: 'back', moving: 'forepart', crossingEdge, toward: inBack, lap,
    },
    sideSeam: {
      sides: { onto: side(blade.onto, inBack, reverseRun(backScye), 0), moving: side(blade.moving, inSide, reverseRun(sideScye), 0) },
      crossing: { arriving: backScye, leaving: reverseRun(sideScye) }, onto: 'back', moving: 'sidebody', crossingEdge, toward: inBack, lap,
    },
    sidePanelSeam: {
      sides: { onto: side(under.onto, inSide, sideScye, 0), moving: side(under.moving, inFore, reverseRun(frontScye), 0) },
      crossing: { arriving: reverseRun(sideScye), leaving: reverseRun(frontScye) }, onto: 'sidebody', moving: 'forepart', crossingEdge, toward: inSide, lap,
    },
    centreBackSeam: {
      sides: { onto: fold, moving: fold },
      crossing: mirrorCrossingEdges(neck), onto: 'back', moving: 'back', crossingEdge: 'the back neck crosses here', toward: inBack, lap,
    },
  };
}

export const magyarosSewnAlong = (j: MagyarosJoin): Mat => sewnFlat(j.sides.onto, j.sides.moving);

/**
 * The joins for the Viewer, y down. **The blade seam is withheld**, as the patrol back's is
 * (`mtoc2/no1DressJacketJoins.ts`): it leaves the scye nearly level, so the pieces' middles do
 * not lie either side of its first inches. The catalog holds its crossing.
 */
export function magyarosJoins(m: MagyarosMeasures): Joins {
  const { points, edges } = draftMagyarosPieces(m);
  const { sideSeam: _, ...shown } = magyarosJoinSet(points, edges);
  return joinDefs(shown);
}

/** Joins in drafting space as the Viewer takes them. */
export function joinDefs(set: Readonly<Record<string, MagyarosJoin>>): Joins {
  return Object.fromEntries(Object.entries(set).map(([name, j]) => [name, {
    onto: { pieceLabel: j.onto, side: flipJoinSide(j.sides.onto) },
    moving: { pieceLabel: j.moving, side: flipJoinSide(j.sides.moving) },
    crossingEdge: j.crossingEdge,
    breakDeg: breakAcross(j.crossing.arriving, j.crossing.leaving, magyarosSewnAlong(j)),
    overlap: { ...j.lap, toward: flipPoint(j.toward) },
  }]));
}

/** Half the finished waist: the line T–U less the cuts and the skirt left out. */
export function finishedWaist(m: MagyarosMeasures, t?: SeamTuning): number {
  const { edges, points: p } = draftMagyarosPieces(m, t);
  const cloth = m.belly / 12 + edgeLength(edges['sidebody waist']!) + edgeLength(edges['forepart waist']!) + (p.i.x - p.U.x);
  return 2 * cloth;
}
