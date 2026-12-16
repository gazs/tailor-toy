/**
 * How the S.B. panel jacket is put together: **five joins**, because there are four body
 * pieces.
 *
 *   `shoulderSeam`     back to the side panel — the back shoulder is sewn to BOTH fronts,
 *                      and the join is taken at its scye end, SP / 21, which the armhole
 *                      crosses
 *   `sideSeam`         back to side-body; the armhole crosses it at BS / 8x
 *   `sidePanelSeam`    side-body to side panel; the armhole a third time, at 24
 *   `frontPanelSeam`   side panel to front panel — the panel seam, from the shoulder over
 *                      the bust point to the hem; the SHOULDER crosses it at 22 / 18
 *   `centreBackSeam`   the back to its own reflection, a mirror join and a real seam
 *                      here; the back neck crosses it at 0 and the hem at 5X
 *
 * Everything is net, so each side's sewing corner is its cut corner and the pieces lap by
 * nothing.
 *
 * **The side seam's two corners are ⅝in apart by construction**: the back's scye ends ⅜in
 * in front of 8x and the side-body's corner is the ¼in step behind it. The page draws it
 * so — Vol. I's *"⅜″ below the step"*, eased in — and the join is kept here for the armhole
 * break it reports, and withheld from the registry's list the way LAB's is, because
 * `test/draft/allowances.test.ts` asks every registered join's corners to land on each
 * other and these do not.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { halfway } from '../bookGeometry';
import type { Mat, Path, Point } from '../../geom/types';
import {
  breakAcross,
  insetCorner,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinOverlap,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { LADIES_JACKET_EXAMPLE_MEASURES, type LadiesJacketMeasures } from './ladiesMeasures';
import { draftPanelJacketPieces } from './panelJacketPieces';
import type { PanelJacketPoints } from './panelJacket';

export type PanelJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'frontPanelSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). */
export interface PanelJacketJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

/** Net: no turning on any edge. */
const NET = { by: 0, ontoAllowance: 0 };

export function panelJacketJoinSet(
  p: PanelJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<PanelJacketJoinName, PanelJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`panelJacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const sidebodyScye = edge('sidebody scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, never a flag.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['3'] });
  const inTheSidebody = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['26'], p['28']) });
  const inTheSidePanel = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['30'], p['X']) });
  const inTheFrontPanel = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['20'], p['C']) });

  // Net, so the corner is the drafted point itself: zero in along either edge.
  const cornerOf = (side: JoinSide, crossing: Path): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), 0, 0),
  });

  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('side panel shoulder')),
  });
  const side = joinSides({ onto: edge('back side seam'), moving: reverseRun(edge('sidebody back')) });
  const sidePanel = joinSides({ onto: edge('sidebody front'), moving: edge('side panel back') });
  const frontPanel = joinSides({ onto: reverseRun(edge('side panel front')), moving: edge('front panel back') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye),
        moving: cornerOf(inTheSidePanel(shoulder.moving), frontScye),
      },
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'side panel',
      crossingEdge: 'the armhole crosses here',
      toward: p['3'],
      lap: NET,
    },
    sideSeam: {
      sides: {
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye)),
        moving: cornerOf(inTheSidebody(side.moving), edge('sidebody step')),
      },
      crossing: { arriving: backScye, leaving: sidebodyScye },
      onto: 'back',
      moving: 'sidebody',
      crossingEdge: 'the armhole crosses here',
      toward: p['3'],
      lap: NET,
    },
    sidePanelSeam: {
      sides: {
        onto: cornerOf(inTheSidebody(sidePanel.onto), reverseRun(sidebodyScye)),
        moving: cornerOf(inTheSidePanel(sidePanel.moving), reverseRun(frontScye)),
      },
      // Both halves level at 24 by construction — the one armhole crossing settled outright.
      crossing: { arriving: sidebodyScye, leaving: reverseRun(frontScye) },
      onto: 'sidebody',
      moving: 'side panel',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['26'], p['28']),
      lap: NET,
    },
    frontPanelSeam: {
      sides: {
        onto: cornerOf(inTheSidePanel(frontPanel.onto), edge('side panel shoulder')),
        moving: cornerOf(inTheFrontPanel(frontPanel.moving), reverseRun(edge('front panel shoulder'))),
      },
      // The shoulder crosses the panel seam: along the side panel's shoulder to 22, and away
      // along the front panel's from 18 to the neck point.
      crossing: { arriving: reverseRun(edge('side panel shoulder')), leaving: reverseRun(edge('front panel shoulder')) },
      onto: 'side panel',
      moving: 'front panel',
      crossingEdge: 'the shoulder crosses here',
      toward: halfway(p['30'], p['X']),
      lap: NET,
    },
    centreBackSeam: {
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['8'] }, edge('back neck'));
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['8'],
      lap: NET,
    },
  };
}

/** The corner left in the crossing edge at each join, in degrees. */
export function panelJacketBreaks(
  m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES,
): Record<PanelJacketJoinName, number> {
  const { points, edges } = draftPanelJacketPieces(m);
  const set = panelJacketJoinSet(points, edges);
  const out = {} as Record<PanelJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [PanelJacketJoinName, PanelJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: PanelJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down. The side seam
 * is withheld, for the reason in the header: its two corners are ⅝in apart by the page's
 * own construction.
 */
export function panelJacketJoins(m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftPanelJacketPieces(m);
  const set = panelJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [PanelJacketJoinName, PanelJacketJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: PanelJacketJoin): JoinDef {
  const breakDeg = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  const overlap: JoinOverlap = {
    by: join.lap.by,
    ontoAllowance: join.lap.ontoAllowance,
    toward: flipPoint(join.toward),
  };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg,
    overlap,
  };
}
