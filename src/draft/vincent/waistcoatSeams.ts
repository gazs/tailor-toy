/**
 * The Vincent vest's shaped edges.
 *
 * The brief says "shape" six times and gives three figures for a shape: the ½in hollow at
 * F′, the 1in hollow of the forepart's bottom, and (in Lesson 8) the ⅜in hollow of the back
 * scye and the ¼in round of the forepart shoulder. Everything else a run needs is a
 * direction the construction fixes or a figure declared below, read off Diagrams 1 and 2
 * through `docs/sources/vincent/waistcoat/diagrams-1-2-frame.json` — a frame proved off the
 * plate's own construction lines to 0.085in.
 *
 * The armhole crosses two joins and is drafted as one curve across both: the back scye's
 * direction at J is a figure, the front scye's at I′ is carried across the shoulder seam
 * through the sewn transform, and at the side seam the back scye arrives square to its seam
 * and the front scye's arrival is carried across the same way.
 */

import { applyToVector, invert } from '../../geom/mat';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import { shapeBetween } from '../../geom/shaper';
import type { Path, Point, Segment } from '../../geom/types';
import { sub } from '../../geom/vec';
import { at } from '../bookGeometry';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { joinSide, sewnFlat, squareAcross, type JoinSide } from '../joins';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { BUTTON_STAND, type VincentWaistcoatPointId, type VincentWaistcoatPoints } from './singleBreastedWaistcoat';

type Run = SeamRun<VincentWaistcoatPointId>;
type P = VincentWaistcoatPoints;

/** *"Hollow ⅜in. and shape back scye"* — Lesson 8, p. 15, and Diagram 29's ⅜. The brief is silent. */
export const BACK_SCYE_HOLLOW = 0.375;

/** *"Add on a ¼in. of round"* to the forepart shoulder — Lesson 8, p. 16; Diagrams 32–33 write ¼ on it. */
export const FORE_SHOULDER_ROUND = 0.25;

/** *"Hollow ½in. at F"*. */
export const FRONT_SCYE_HOLLOW = 0.5;

/** *"B to N 2½ inches, and connect to M; hollow 1 inch."* */
export const FORE_HEM_HOLLOW = 1;

export const VINCENT_SEAM_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow',
    value: 0.15,
    min: 0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Lesson 8: "Make width of shoulder … 5 inches, and slightly hollow it". Diagram 1, traced at 60px columns, sags 0.15in off its B→J chord, deepest a third along',
  },
  {
    key: 'backScyeHollowAt',
    label: 'Back scye, where the ⅜in hollow is deepest',
    value: 0.39,
    min: 0.25,
    max: 0.55,
    step: 0.01,
    unit: 'x',
    basis: 'read',
    why: 'As a fraction of J→I from J. Diagram 29 writes the ⅜ 0.39 of the way down. Diagram 1 draws no hollow at all',
  },
  {
    key: 'backScyeOffPlumbAtJ',
    label: 'Back scye, off plumb leaving J',
    value: 22,
    min: 14,
    max: 32,
    step: 1,
    unit: 'deg',
    basis: 'guessed',
    why: 'Toward the centre back. Diagram 1 leaves J plumb but draws no hollow; Diagram 2\'s front scye leaves I′ as if the back left at 26°. The front scye at I′ is carried from this across the shoulder seam: under about 20° it goes straight at F′ and inflects, over about 24° the back bends tightest at J',
  },
  {
    key: 'frontEdgePlumbBelowK',
    label: 'Front edge, plumb on the stand below K′',
    value: 3.1,
    min: 2.9,
    max: 4.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Where the edge swung out from K′ reaches the button-stand line and runs plumb. Diagram 2 draws 3.1in',
  },
  {
    key: 'cutawayAboveM',
    label: 'Cut-away leaves the stand above M′',
    value: 3.9,
    min: 2.5,
    max: 5.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Note how the bottom points are cut away" — Lesson 8, with no figure. Diagram 2 leaves the stand line 3.9in above M′',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(VINCENT_SEAM_FIGURES, key, t);

/** A run's segments with the point it starts from, as a `Path`. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}

function converged(what: string, ...runs: { report: { converged: boolean } }[]): void {
  if (runs.some((r) => !r.report.converged)) throw new Error(`${what}: the run cannot meet its constraints`);
}

// -- the back ------------------------------------------------------------------

/**
 * The centre back seam, N → F → G → O.
 *
 * *"Rule from O to E, and from G shape back seam as shown through F N."* O→G is the ruled
 * line. G→F leaves G along it — Lesson 8: *"avoid getting a decided round on the seam
 * opposite point 9"* — and is plumb at F, the most suppressed point, so it is an S: it
 * moves 1¼in sideways between two near-plumb ends. F→N leaves F plumb and springs to N.
 * Drafted net, like every waistcoat here: O is the nape.
 */
export function centreBackSeam(p: P): Run {
  const ruled = sub(p['O'], p['G']);
  return buildRun(p, 'N', [
    {
      kind: 'curve',
      to: 'F',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }],
    },
    {
      kind: 'curve',
      to: 'G',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: ruled }],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'O' },
  ]);
}

/**
 * The back neck, O → B. It leaves O square to the ruled O→G — the centre back is a mirror
 * join — and runs out its curvature at B. *"Go up ¾in. to B and shape back neck."* No
 * figure: the two ends settle it, and Diagram 1's 0.18in sag is the check.
 */
export function backNeck(p: P): Run {
  const down = sub(p['G'], p['O']);
  return buildRun(p, 'O', [
    {
      kind: 'curve',
      to: 'B',
      shape: [
        { kind: 'tangent', end: 'start', dir: squareAcross(down, sub(p['B'], p['O'])) },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/** The back shoulder, B → J, hollowed `backShoulderHollow` into the piece. */
export function backShoulder(p: P, t?: SeamTuning): Run {
  const by = fig('backShoulderHollow', t);
  if (by < 1e-6) return buildRun(p, 'B', [{ kind: 'line', to: 'J' }]);
  return buildRun(p, 'B', [
    {
      kind: 'curve',
      to: 'J',
      shape: [
        { kind: 'depth', by, toward: p['C'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The back side seam, H → L → M. *"Draw sideseam, H L M."* H→L is ruled: Diagram 1 stands
 * 0.11in off its chord at one row and nothing in either text bends it. Below the waist it
 * leaves L along that line and springs out to M, curvature run out there.
 */
export function backSideSeam(p: P): Run {
  return buildRun(p, 'H', [
    { kind: 'line', to: 'L' },
    { kind: 'curve', to: 'M', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The bottom of the back, M → N: *"shape bottom of back as shown"*. Square to the centre back at N, flat at M. */
export function backHem(p: P): Run {
  const cb = centreBackSeam(p);
  const upTheSeam = startTangent(p['N'], cb.stretches[0]!.segments);
  return buildRun(p, 'M', [
    {
      kind: 'curve',
      to: 'N',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: squareAcross(upTheSeam, sub(p['N'], p['M'])) },
      ],
    },
  ]);
}

/** Where the back scye is hollowest: ⅜in behind the line J→I, `backScyeHollowAt` down it. */
export function backScyeHollow(p: P, t?: SeamTuning): Point {
  const j = p['J'];
  const i = p['I'];
  const f = fig('backScyeHollowAt', t);
  return at(j.x + (i.x - j.x) * f - BACK_SCYE_HOLLOW, j.y + (i.y - j.y) * f);
}

/**
 * The back scye, J → H. *"Square I with J, and shape back scye"*; Lesson 8 hollows it ⅜in
 * off that line. One fair run through the hollow, two ends pinned: leaving J
 * `backScyeOffPlumbAtJ` back from plumb, arriving at H square to the side seam, which is
 * what lets the forepart's scye cross the side seam with no corner.
 */
export function backScye(p: P, t?: SeamTuning): Path {
  const a = (fig('backScyeOffPlumbAtJ', t) * Math.PI) / 180;
  const leavingJ = { x: -Math.sin(a), y: -Math.cos(a) };
  const side = backSideSeam(p);
  const seamAtH = startTangent(p['H'], side.segments);
  const arrivingH = squareAcross(seamAtH, sub(p['H'], p['I']));
  return {
    start: { ...p['J'] },
    segments: fairThrough([p['J'], backScyeHollow(p, t), p['H']], { start: leavingJ, end: arrivingH }),
  };
}

// -- the forepart --------------------------------------------------------------

/** The forepart shoulder, H′ → I′, rounded ¼in up out of the piece. */
export function forepartShoulder(p: P): Run {
  const mid = { x: (p['H′'].x + p['I′'].x) / 2, y: (p['H′'].y + p['I′'].y) / 2 };
  return buildRun(p, 'H′', [
    {
      kind: 'curve',
      to: 'I′',
      shape: [
        { kind: 'depth', by: FORE_SHOULDER_ROUND, toward: at(mid.x, mid.y + 10) },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The forepart side seam, O′ → B′ → N′. *"A to B is 1 inch, and shape sideseam."* It leaves
 * O′ plumb — O′A′ is squared down — and is plumb again at B′, its hollowest point, so it is
 * an S, as Diagram 2 draws it. Below the waist it springs back to N′.
 */
export function forepartSideSeam(p: P): Run {
  const plumb = { x: 0, y: -1 };
  return buildRun(p, 'O′', [
    {
      kind: 'curve',
      to: 'B′',
      shape: [{ kind: 'tangent', end: 'start', dir: plumb }, { kind: 'tangent', end: 'end', dir: plumb }],
      opts: { allowInflection: true },
    },
    { kind: 'curve', to: 'N′', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The forepart's bottom, N′ → M′, hollowed the stated 1in up into the piece, running straight into the point. */
export function forepartHem(p: P): Run {
  return buildRun(p, 'N′', [
    {
      kind: 'curve',
      to: 'M′',
      shape: [
        { kind: 'depth', by: FORE_HEM_HOLLOW, toward: p['P′'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/** The inverse of the transform that lays `moving` onto `onto`, for carrying a direction back. */
function unsewn(onto: JoinSide, moving: JoinSide): (v: Point) => Point {
  const inv = invert(sewnFlat(onto, moving));
  if (inv === null) throw new Error('waistcoatSeams: the sewn transform is singular');
  return (v) => applyToVector(inv, v);
}

/** The direction the front scye leaves I′, carried from the back scye's arrival at J across the shoulder seam. */
function scyeLeavingI(p: P, t?: SeamTuning): Point {
  const back = backScye(p, t);
  const arrivingJ = startTangent(back.start, back.segments);
  const onto: JoinSide = { ...joinSide(reverseRun(asPath(backShoulder(p, t), p['B']))), body: p['C'] };
  const moving: JoinSide = { ...joinSide(reverseRun(asPath(forepartShoulder(p), p['H′']))), body: p['D′'] };
  return unsewn(onto, moving)({ x: -arrivingJ.x, y: -arrivingJ.y });
}

/** The direction the front scye arrives at O′, carried from the back scye's arrival at H across the side seam. */
function scyeArrivingO(p: P, t?: SeamTuning): Point {
  const back = backScye(p, t);
  const arrivingH = endTangent(back.start, back.segments);
  const onto: JoinSide = { ...joinSide(asPath(backSideSeam(p), p['H'])), body: p['C'] };
  const moving: JoinSide = { ...joinSide(asPath(forepartSideSeam(p), p['O′'])), body: p['D′'] };
  const leavingO = unsewn(onto, moving)(arrivingH);
  return { x: -leavingO.x, y: -leavingO.y };
}

/**
 * The front scye, I′ → F′ → E′ → O′. *"Square up from C 1½in., and connect to I, and
 * hollow ½in. at F."* One fair run through F′ and E′, its two ends carried across the joins.
 */
export function frontScye(p: P, t?: SeamTuning): Path {
  return {
    start: { ...p['I′'] },
    segments: fairThrough([p['I′'], p['F′'], p['E′'], p['O′']], { start: scyeLeavingI(p, t), end: scyeArrivingO(p, t) }),
  };
}

/** Where the front edge reaches the button stand and turns plumb. */
function standFromK(p: P, t?: SeamTuning): Point {
  return at(p['D′'].x + BUTTON_STAND, p['K′'].y - fig('frontEdgePlumbBelowK', t));
}

/** Where the cut-away leaves the button stand for M′. */
function standToM(p: P, t?: SeamTuning): Point {
  return at(p['D′'].x + BUTTON_STAND, p['M′'].y + fig('cutawayAboveM', t));
}

/**
 * The front edge, H′ → H¾ → K′ → the stand → M′.
 *
 * - **H′ → H¾**, the ¾in filled up toward the front at the neck: straight along H′J′.
 * - **H¾ → K′**, the opening: *"shape opening to K"*. Diagram 2 draws it straight.
 * - **K′ → the stand**, leaving K′ along the opening and arriving plumb on the button-stand
 *   line `frontEdgePlumbBelowK` lower.
 * - **down the stand**, ruled: *"Add on ¾in. button-stand"*.
 * - **the cut-away**, leaving the stand plumb `cutawayAboveM` above M′, curvature run out at
 *   M′.
 */
export function frontEdge(p: P, t?: SeamTuning): Path {
  const plumb = { x: 0, y: -1 };
  const a = standFromK(p, t);
  const b = standToM(p, t);
  const swing = shapeBetween(p['K′'], a, [
    { kind: 'tangent', end: 'start', dir: sub(p['K′'], p['H¾']) },
    { kind: 'tangent', end: 'end', dir: plumb },
  ]);
  const cut = shapeBetween(b, p['M′'], [
    { kind: 'tangent', end: 'start', dir: plumb },
    { kind: 'flat', end: 'end' },
  ]);
  converged('frontEdge', swing, cut);
  return {
    start: { ...p['H′'] },
    segments: [
      { kind: 'line', to: { ...p['H¾'] } },
      { kind: 'line', to: { ...p['K′'] } },
      ...swing.segments,
      { kind: 'line', to: { ...b } },
      ...cut.segments,
    ],
  };
}

/** The centre line, J′ → D′ → P′ → L′ — drawn, not an edge. */
export function centreLine(p: P): Path {
  return {
    start: { ...p['J′'] },
    segments: [
      { kind: 'line', to: { ...p['D′'] } },
      { kind: 'line', to: { ...p['P′'] } },
      { kind: 'line', to: { ...p['L′'] } },
    ],
  };
}
