/**
 * The S.B. panel jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PAGE SAYS ABOUT SHAPE
 * ---------------------------------------------------------------------------
 * *"Shape the back scye, as shown"*, *"Curve the scye from 21 through 23 and 24 round to
 * 8x"*, *"Shape the front panels, as shown"*, *"Shape the side panels, as shown"*, *"Shape
 * lines of revers to taste"*. No hollow, no bow, no figure — and unlike LAB's notes there
 * is a plate to scale to read them against, so the style figures in `panelJacket.ts` are
 * read off it and every curve here is drawn from its two ends.
 *
 * What the **construction** settles, and so needs no figure:
 *
 * - **the back neck leaves 0 square to the centre back seam**, a mirror join;
 * - **the back scye is plumb at D**: D and 25 are on the 8–9 vertical and the run's
 *   furthest point back — the extremum rule;
 * - **every seam is plumb at the waist**, 12, 26, 28, 30, X and 20 — and STRAIGHT there:
 *   the waist is the inflection of an hourglass seam, the run in from above handing over
 *   to the run out over the hip (`waistToHip`);
 * - **the armhole is plumb at 23**, its frontmost point, and crosses the side panel seam at
 *   24 on one bearing, the side-body's underarm being made to arrive on the side panel's;
 * - **the two edges of the side-body/side-panel seam leave 24 straight**, so the wedge
 *   between them is the suppression and nothing else;
 * - **every seam is ruled from the hip to the bottom**, plumb on all but the side panel's
 *   back edge, and the bow from the waist arrives on that ruling — so there is no corner
 *   anywhere below the bust line.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE IS ONE RUN AND IT CROSSES THREE SEAMS
 * ---------------------------------------------------------------------------
 * Back: SP → D → 25 → BS. Side-body: 8x → 24, the underarm. Side panel: 24 → 23 → 21.
 * The back scye's last quarter inch turns forward to BS, ⅜in past the side-body's step
 * at 8x, and the side-body's underarm leaves 8x on the same bearing; so the direction is
 * taken from the underarm — drawn first, straight off 8x and level at 24, no figure —
 * and handed back to the back scye, the way LAB's is handed forward. Between the side-body and the side panel
 * both halves are level at 24 and there is nothing to carry.
 */

import type { Path, Point, Segment } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import { buildRun, endTangent, startTangent, type SeamRun, type Stretch } from '../seams';
import { lapelEdgeStretches } from '../mtoc/loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { PanelJacketPointId, PanelJacketPoints } from './panelJacket';

// -- the shapes -----------------------------------------------------------------------

export const PANEL_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck, depth below its chord 0 → 7',
    value: 0.2,
    // 0.15 to 0.29 is the whole of what builds: level at 0 and a fixed chord to 7 leave that
    // much depth before the curve inflects.
    min: 0.15,
    max: 0.29,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate\'s neck leaves 0 level and rises to 7 on a curve about 0.2in below the chord',
  },
  {
    key: 'backSideBow',
    label: 'Back side seam, bow off its chord BS → 12, toward the back',
    value: 0.3,
    min: 0.05,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate\'s line from the step to 12 stands about 0.3in behind its chord — it leaves the top steeply and eases toward the waist, turning a corner of about 14° at 12 as the plate does',
  },
  {
    key: 'sidebodyBackBow',
    label: 'Side-body back edge, bow off its chord 8XS → 26, toward the back',
    value: 0.25,
    // 0.15 to 0.28 builds — plumb at 26 with a chord leaning 4° forward pins it nearly
    // shut. The plate's 0.4 is outside it, which says the plate's line does not arrive
    // plumb at 26 or does not leave the step on this bearing; on the list.
    min: 0.15,
    max: 0.28,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate draws the side-body\'s back edge on the back\'s own line down past 8 and parts from it an inch and a half below the bust line, arriving plumb at 26 — about 0.4in behind the chord at its fullest',
  },
  {
    key: 'underarmHollow',
    label: 'Front scye, depth off its chord 23 → 24, toward the front',
    value: 0.56,
    // 0.55 is the floor — below it the run leaving 23 plumb has to inflect to reach 24 — and
    // it is also the value at which the run arrives at 24 dead LEVEL, which is what the
    // plate draws: the bottom of the U on the bust line. Deeper, the underarm dips below 24.
    min: 0.56,
    max: 0.8,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Curve the scye … through 23 and 24": plumb at 23, and round to 24 on a quarter-oval whose depth the plate draws at about half an inch. Its arrival at 24 is what the side-body\'s underarm is made to meet',
  },
  {
    key: 'frontScyeHollow',
    label: 'Front scye, hollow between 21 and 23',
    value: 0.45,
    // 0.39 to 0.78 builds, plumb at 23 fixing the floor.
    min: 0.39,
    max: 0.78,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Curve the scye from 21 through 23" — plumb at 23, the frontmost point; the plate hollows the run between them about half an inch',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(PANEL_JACKET_FIGURES, key, t);

const PLUMB: Point = { x: 0, y: -1 };

/** The unit direction from `a` to `b`. */
function dirTo(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

type Run = SeamRun<PanelJacketPointId>;

/**
 * A seam from the **waist to the hip**, the way the plate draws every one of them: it
 * leaves the waist plumb and STRAIGHT — the waist is the inflection of an hourglass seam,
 * where the curve running in from above hands over to the curve running out over the
 * hip — and arrives at the hip plumb, so the ruled run to the bottom takes over with no
 * corner. Two tangents and a zero curvature at the start are the three constraints
 * `shapeBetween` takes; the S is asked for outright because that is what the seam is.
 * `up` walks it the other way, hip to waist, for the edges built upward.
 */
function waistToHip(to: PanelJacketPointId, up = false, arrive?: Point): Stretch<PanelJacketPointId> {
  const dir = up ? { x: 0, y: 1 } : PLUMB;
  return {
    kind: 'curve',
    to,
    shape: [
      { kind: 'tangent', end: 'start', dir },
      { kind: 'tangent', end: 'end', dir: arrive ?? dir },
      { kind: 'curvature', end: up ? 'end' : 'start', kappa: 0 },
    ],
    opts: { allowInflection: true },
  };
}

// -- the back ----------------------------------------------------------------------------

/** The back neck, 0 → 7: level at 0, because the centre back is a mirror join. */
export function backNeck(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '7',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: figure('backNeckSag', t), toward: p['10'] },
      ],
    },
  ]);
}

/** The back shoulder, 7 → SP, ruled *"from 7 through 11"* — 11 is on the line by construction. */
export function backShoulder(p: PanelJacketPoints): Run {
  return buildRun(p, '7', [{ kind: 'line', to: 'SP' }]);
}

/**
 * The bearing the side panel's scye arrives at 24 on: the quarter-oval from 23 — plumb
 * there — round to 24, `underarmHollow` off its chord toward the front. Built from the
 * points alone so the point table can ask for it before the seams exist.
 */
export function scyeArrivalAt24(p23: Point, p24: Point, hollow: number): Point {
  const run = shapeBetween(p23, p24, [
    { kind: 'tangent', end: 'start', dir: PLUMB },
    { kind: 'depth', by: hollow, toward: { x: p23.x, y: p24.y } },
  ]);
  return endTangent(p23, run.segments);
}

/**
 * The side-body's underarm as a shape: straight off 8x and arriving at 24 on the bearing
 * the side panel's scye arrives there with, reversed — so the armhole crosses that seam
 * with no corner by construction.
 */
function underarmShape(p8X: Point, p23: Point, p24: Point, hollow: number): Segment[] {
  const arrive = scyeArrivalAt24(p23, p24, hollow);
  return shapeBetween(p8X, p24, [
    { kind: 'flat', end: 'start' },
    { kind: 'tangent', end: 'end', dir: { x: -arrive.x, y: -arrive.y } },
  ]).segments;
}

/**
 * The bearing the side-body's underarm leaves 8x with — what the back scye arrives at BS
 * on, and what 25 is placed with.
 */
export function underarmDeparture(p8X: Point, p23: Point, p24: Point, hollow: number): Point {
  return startTangent(p8X, underarmShape(p8X, p23, p24, hollow));
}

/**
 * The lower back scye, D → BS: plumb at D and arriving on the underarm's departure. One
 * bow, and 25 is a mark on it — the point table finds it with `pointOnSegmentsAtY`.
 */
export function lowerBackScye(pD: Point, pBS: Point, arrive: Point): Segment[] {
  return shapeBetween(pD, pBS, [
    { kind: 'tangent', end: 'start', dir: PLUMB },
    { kind: 'tangent', end: 'end', dir: arrive },
  ]).segments;
}

/** Where a run of cubics crosses the height `y` — sampled, for a mark on a seam. */
export function pointOnSegmentsAtY(start: Point, segments: readonly Segment[], y: number): Point {
  let best: Point = start;
  let bestErr = Math.abs(start.y - y);
  let from = start;
  for (const seg of segments) {
    if (seg.kind === 'line') {
      for (let i = 1; i <= 64; i++) {
        const u = i / 64;
        const q = { x: from.x + (seg.to.x - from.x) * u, y: from.y + (seg.to.y - from.y) * u };
        if (Math.abs(q.y - y) < bestErr) {
          best = q;
          bestErr = Math.abs(q.y - y);
        }
      }
    } else {
      for (let i = 1; i <= 256; i++) {
        const u = i / 256;
        const v = 1 - u;
        const q = {
          x: v ** 3 * from.x + 3 * v * v * u * seg.c1.x + 3 * v * u * u * seg.c2.x + u ** 3 * seg.to.x,
          y: v ** 3 * from.y + 3 * v * v * u * seg.c1.y + 3 * v * u * u * seg.c2.y + u ** 3 * seg.to.y,
        };
        if (Math.abs(q.y - y) < bestErr) {
          best = q;
          bestErr = Math.abs(q.y - y);
        }
      }
    }
    from = seg.to;
  }
  return best;
}

/**
 * The back scye, SP → D → BS. Straight off the shoulder point and plumb at D — the
 * plate's run between them is very nearly straight — then one bow from D, still plumb,
 * turning forward to BS on the bearing the side-body's underarm leaves 8x with, so the
 * armhole runs on across the side seam. 25, the lowered pitch, is a mark on that bow. No
 * figure anywhere on it.
 */
export function backScye(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'SP', [
    {
      kind: 'curve',
      to: 'D',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    {
      kind: 'placed',
      to: 'BS',
      segments: lowerBackScye(p['D'], p['BS'], underarmDeparture(p['8X'], p['23'], p['24'], figure('underarmHollow', t))),
    },
  ]);
}

/**
 * The back's side seam, BS → 12 → 13 → BH. One bow from the step to the waist, standing
 * behind its chord with its curvature run out by 12, then ruled to the hip and plumb to
 * the bottom. The plate turns a corner of about 14° at 12 and so does this. The plate draws it and the side-body's
 * back edge as ONE line from the step down past 8, parting an inch and a half below the
 * bust line — 8 is the across-back point, and neither edge is drafted through it.
 */
export function backSideSeam(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'BS', [
    {
      kind: 'curve',
      to: '12',
      shape: [
        { kind: 'depth', by: figure('backSideBow', t), toward: p['3'] },
        { kind: 'flat', end: 'end' },
      ],
    },
    { kind: 'line', to: '13' },
    { kind: 'line', to: 'BH' },
  ]);
}

/** The back's bottom, BH → 5X, along line 5. */
export function backHem(p: PanelJacketPoints): Run {
  return buildRun(p, 'BH', [{ kind: 'line', to: '5X' }]);
}

/** The centre back seam, 5X → 3X → 0: one straight line, *"drawn from 0 to 3x and continued straight … to the bottom"*. */
export function centreBackSeam(p: PanelJacketPoints): Run {
  return buildRun(p, '5X', [
    { kind: 'line', to: '3X' },
    { kind: 'line', to: '0' },
  ]);
}

// -- the side-body -----------------------------------------------------------------------

/** The ¼in step, 8XS → 8x, level. Net, as every step here is. */
export function sidebodyStep(p: PanelJacketPoints): Run {
  return buildRun(p, '8XS', [{ kind: 'line', to: '8X' }]);
}

/**
 * The side-body's underarm, 8x → 24: the U. **Straight off 8x** — the curvature runs out
 * at the step, which is what lets the back scye's hook be gentle: it arrives at BS on the
 * bearing this run leaves 8x with — and arriving at 24 on the side panel's own bearing
 * there, so the armhole crosses the side panel seam with no corner. No figure of its own.
 */
export function sidebodyScye(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '8X', [
    { kind: 'placed', to: '24', segments: underarmShape(p['8X'], p['23'], p['24'], figure('underarmHollow', t)) },
  ]);
}

/**
 * The side-body's front edge, 24 → 28 → 29 → 29H. Leaves 24 straight, bows to plumb at
 * the waist, turns out to the hip and runs plumb to the bottom.
 */
export function sidebodyFront(p: PanelJacketPoints): Run {
  return buildRun(p, '24', [
    { kind: 'curve', to: '28', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    waistToHip('29'),
    { kind: 'line', to: '29H' },
  ]);
}

/** The side-body's bottom, 29H → 27H. */
export function sidebodyHem(p: PanelJacketPoints): Run {
  return buildRun(p, '29H', [{ kind: 'line', to: '27H' }]);
}

/**
 * The side-body's back edge, 27H → 27 → 26 → 8XS, walked upward. Ruled from the bottom to
 * the hip, the hourglass turn in to the waist, then one bow from 26 — plumb there — up to
 * the corner at 8XS, standing behind its chord the way the plate's line does, on the
 * back's own line for its top two inches.
 */
export function sidebodyBack(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '27H', [
    { kind: 'line', to: '27' },
    waistToHip('26', true),
    {
      kind: 'curve',
      to: '8XS',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 0, y: 1 } },
        { kind: 'depth', by: figure('sidebodyBackBow', t), toward: p['3'] },
      ],
    },
  ]);
}

// -- the side panel ------------------------------------------------------------------------

/** The side panel's shoulder, 22 → 21. Ruled. */
export function sidePanelShoulder(p: PanelJacketPoints): Run {
  return buildRun(p, '22', [{ kind: 'line', to: '21' }]);
}

/**
 * The front scye, 21 → 23 → 24: hollowed to 23, plumb there (the frontmost point), then
 * the quarter-oval round to 24 — `underarmHollow` off its chord — whose arrival the
 * side-body's underarm is made to meet. The front pitch FP lies on the second stretch.
 */
export function frontScye(p: PanelJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '21', [
    {
      kind: 'curve',
      to: '23',
      shape: [
        { kind: 'depth', by: figure('frontScyeHollow', t), toward: p['19'] },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    {
      kind: 'curve',
      to: '24',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'depth', by: figure('underarmHollow', t), toward: p['14'] }],
    },
  ]);
}

/** The side panel's back edge, 24 → 30 → 31 → 31H: the mirror of `sidebodyFront`, except that its run below the hip keeps the lean. */
export function sidePanelBack(p: PanelJacketPoints): Run {
  return buildRun(p, '24', [
    { kind: 'curve', to: '30', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    // The one seam that does not drop plumb from its hip point: the plate runs it on past
    // 31 to the bottom on the same lean, so the bow from the waist arrives at 31 on the
    // bearing of the ruled run below it.
    waistToHip('31', false, dirTo(p['31'], p['31H'])),
    { kind: 'line', to: '31H' },
  ]);
}

/** The side panel's bottom, 31H → FH. */
export function sidePanelHem(p: PanelJacketPoints): Run {
  return buildRun(p, '31H', [{ kind: 'line', to: 'FH' }]);
}

/**
 * The side panel's front edge — its side of the **panel seam** — FH → X → A → 19 → 22,
 * walked upward. From the bottom the edge runs up straight into X, plumb at the waist,
 * then bows in to meet the ruled line 22 → 19 → A on its own bearing at A; above A the
 * seam is one straight line to 19, and the dart's leg from 19 to 22.
 */
export function sidePanelFront(p: PanelJacketPoints): Run {
  return buildRun(p, 'FH', [
    { kind: 'curve', to: 'X', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    {
      // Plumb at X and running into the 22 → 19 → A line at A, which leans the other way:
      // the seam bows in to the waist below the bust's own line, and the small S between
      // them is the shape — the bust convex above A, the waist hollow below it.
      kind: 'curve',
      to: 'A',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: dirTo(p['A'], p['19']) }],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: '19' },
    { kind: 'line', to: '22' },
  ]);
}

// -- the front panel -------------------------------------------------------------------------

/** The front panel's shoulder, 17 → 18. Ruled, on the shoulder line. */
export function frontPanelShoulder(p: PanelJacketPoints): Run {
  return buildRun(p, '17', [{ kind: 'line', to: '18' }]);
}

/**
 * The front panel's back edge — the other side of the panel seam — 18 → 19 → A → 20 → FH.
 * One straight line from the shoulder through the bust point to A, then a bow to plumb at
 * the waist and out again to the hem corner, straight by the bottom.
 */
export function frontPanelBack(p: PanelJacketPoints): Run {
  return buildRun(p, '18', [
    { kind: 'line', to: '19' },
    { kind: 'line', to: 'A' },
    {
      // The same small S as the side panel's leg: the line over the bust leans forward and
      // the seam has to come in to plumb at the waist.
      kind: 'curve',
      to: '20',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }],
      opts: { allowInflection: true },
    },
    { kind: 'curve', to: 'FH', shape: [{ kind: 'tangent', end: 'start', dir: PLUMB }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The front panel's bottom, FH → FEH. */
export function frontPanelHem(p: PanelJacketPoints): Run {
  return buildRun(p, 'FH', [{ kind: 'line', to: 'FEH' }]);
}

/** The front edge below the break, FEH → BK: ruled, parallel to the centre front line. */
export function frontEdge(p: PanelJacketPoints): Run {
  return buildRun(p, 'FEH', [{ kind: 'line', to: 'BK' }]);
}

/** The revers' edge, LP → LB → BK, by the shared lapel rule. */
export function lapelEdge(p: PanelJacketPoints): Run {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', 'BK'));
}

/** The lapel's top edge, LP → N. Ruled. */
export function lapelTopEdge(p: PanelJacketPoints): Run {
  return buildRun(p, 'LP', [{ kind: 'line', to: 'N' }]);
}

/** The gorge — the collar's seam — N → 32. Ruled. */
export function gorge(p: PanelJacketPoints): Run {
  return buildRun(p, 'N', [{ kind: 'line', to: '32' }]);
}

/**
 * The front neck, 32 → 17: a quarter-oval — leaves 32 along the gorge line, so the top
 * of the front is one run from the notch round to the neck point, and arrives at 17
 * plumb. Two tangents and two points, no figure.
 */
export function frontNeck(p: PanelJacketPoints): Run {
  return buildRun(p, '32', [
    {
      kind: 'curve',
      to: '17',
      shape: [
        { kind: 'tangent', end: 'start', dir: dirTo(p['N'], p['32']) },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
      ],
    },
  ]);
}

// -- everything, by name -----------------------------------------------------------------------

export function panelJacketEdges(p: PanelJacketPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  return {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p), p['7']),
    'back scye': asPath(backScye(p, t), p['SP']),
    'back side seam': asPath(backSideSeam(p, t), p['BS']),
    'back hem': asPath(backHem(p), p['BH']),
    'centre back seam': asPath(centreBackSeam(p), p['5X']),
    'sidebody step': asPath(sidebodyStep(p), p['8XS']),
    'sidebody scye': asPath(sidebodyScye(p, t), p['8X']),
    'sidebody front': asPath(sidebodyFront(p), p['24']),
    'sidebody hem': asPath(sidebodyHem(p), p['29H']),
    'sidebody back': asPath(sidebodyBack(p, t), p['27H']),
    'side panel shoulder': asPath(sidePanelShoulder(p), p['22']),
    'front scye': asPath(frontScye(p, t), p['21']),
    'side panel back': asPath(sidePanelBack(p), p['24']),
    'side panel hem': asPath(sidePanelHem(p), p['31H']),
    'side panel front': asPath(sidePanelFront(p), p['FH']),
    'front panel shoulder': asPath(frontPanelShoulder(p), p['17']),
    'front panel back': asPath(frontPanelBack(p), p['18']),
    'front panel hem': asPath(frontPanelHem(p), p['FH']),
    'front edge': asPath(frontEdge(p), p['FEH']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'lapel top edge': asPath(lapelTopEdge(p), p['LP']),
    gorge: asPath(gorge(p), p['N']),
    'front neck': asPath(frontNeck(p), p['32']),
  };
}
