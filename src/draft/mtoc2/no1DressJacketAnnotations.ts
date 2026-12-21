/**
 * The No. 1 Dress Jacket's construction lines, darts, pockets and buttons, as scene
 * annotations. Checked against `docs/sources/mtoc2/no1-dress-jacket/diagram-71.png`
 * through its frame — press P, tick Overlay.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Path, Point } from '../../geom/types';
import { at } from '../bookGeometry';
import { flatten } from '../../geom/path';
import { figureIn, type SeamTuning } from '../figures';
import { patchRun } from '../pockets';
import {
  BREAST_POCKET,
  BUTTON_DIAMETER,
  NO1_DRESS_STYLE_FIGURES,
  POCKET_BACK_KICK,
  BUTTON_STAND,
  FRONT_DART_WIDTH,
  FRONT_DART_TOP_BELOW_CHEST,
  frontButtons,
  underArmDartWidth,
  type No1DressPointId,
  type No1DressPoints,
} from './no1DressJacket';

/**
 * The neck dart: *"allowing for a ½″ dart being taken out"* gives its width and nothing
 * else. It leaves the neckline 1.67in in front of 23's vertical, where the plate draws it,
 * and points at 22 on the chest line — the tailor: a dart points toward the prominence —
 * closing half an inch above the breast pocket's flap, as the plate's does.
 */
const NECK_DART = { width: 0.5, from23: 1.67, pointAboveFlap: 0.5 };

/**
 * The flaps are *"three-point"*: the plate draws them hanging to a point at each corner and
 * one in the middle, scalloped between — an M upside down. Depths read off the plate.
 */
const FLAP = { breast: 2.2, side: 2.6, scallop: 0.25 };

/** The pockets' bottom corners are rounded on the plate — about half an inch. */
const POCKET_CORNER = 0.5;

const LABELLED: readonly No1DressPointId[] = [
  '0', '1', '2', '3', '4', '5',
  '6', '7', '8', '9', '10', '11', '12', 'A', '13', '14', '15',
  'X', '16', '17', 'M', 'N', '28', '29', 'V29', 'V29X', '29H',
  '18', '19', '20', '21', '22', '23', '24', '25', '26', 'SK',
  'B', 'C', 'D', 'E', '27', '30', 'V30', 'V30X', '30H', 'K', 'H', 'UP', 'FP',
  '31', '32', '33', 'F', 'G',
];

const GUIDES: readonly (readonly [No1DressPointId, No1DressPointId])[] = [
  ['0', '5'], // the centre back, on the fold
  ['0', '23'], // the line squared from 0
  ['1', '9'], // line 1
  ['2', '21'], // the chest line
  ['3', 'B'], // the waist line
  ['4', '29'], // the seat line
  ['5', 'C'], // the bottom line
  ['10', 'A'], // "square up to locate 9, 10, and 11" — 12 and A are on it too
  ['17', '4S'], // "16 from 8 = 1″, square down to bottom"
  ['21', 'D'], // the centre line
  ['23', '22'], // "Square up from 22 to locate 23"; 31 is on it
  ['20', '26'],
];

const SWEEPS: readonly (readonly [No1DressPointId, No1DressPointId])[] = [
  ['23', '9'], // "Draw a line from 23 to 9" — 24 is marked on it
  ['24', '25'],
  ['25', '26'], // the guide line the scye is hollowed behind
  ['31', '33'], // the line "on a slight slope"
];

/** Where a drawn run crosses the vertical `x` — sampled. */
function crossingAtX(path: Path, x: number): Point | undefined {
  const pts = flatten(path, 0.005);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
    const u = (x - a.x) / (b.x - a.x);
    return { x, y: a.y + (b.y - a.y) * u };
  }
  return undefined;
}

type Pair = readonly [No1DressPointId | Point, No1DressPointId | Point];

/** A polyline as marking pairs. */
function chain(pts: readonly Point[]): [Point, Point][] {
  return pts.slice(1).map((q, i) => [pts[i]!, q] as const);
}

/** A three-point flap hanging `deep` from its mouth `left` → `right`: points at the corners and the middle, scalloped between. */
function flap(left: Point, right: Point, deep: number): [Point, Point][] {
  const low = (q: Point): Point => at(q.x, q.y - deep);
  const lerp = (a: Point, b: Point, u: number): Point => at(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
  const mid = lerp(left, right, 0.5);
  const scallop = (a: Point, b: Point): Point[] =>
    Array.from({ length: 9 }, (_, i) => {
      const q = lerp(low(a), low(b), i / 8);
      return at(q.x, q.y + FLAP.scallop * Math.sin((Math.PI * i) / 8));
    });
  return [[left, right], [right, low(right)], ...chain([...scallop(right, mid), ...scallop(mid, left).slice(1)]), [low(left), left]];
}

export function patrolPockets(p: No1DressPoints, t?: SeamTuning) {
  // The breast pocket, in the diagram's proportions: square, its pleat 1½ wide, its bottom
  // corners rounded, a button on the flap's point.
  const bp = BREAST_POCKET;
  const bTop = p['BPT'].y;
  const bw = figureIn(NO1_DRESS_STYLE_FIGURES, 'breastPocketWidth', t);
  const bL = at(p['BPT'].x - bw / 2, bTop);
  const bR = at(p['BPT'].x + bw / 2, bTop);
  const breast = patchRun({ back: bL, front: bR }, { depth: bp.deep, backKick: 0, cornerRound: POCKET_CORNER });
  const hip = patchRun({ back: p.SPB, front: p.SPF }, {
    depth: p.SPF.y - p.SBF.y, backKick: POCKET_BACK_KICK, cornerRound: POCKET_CORNER,
  });
  const pleats = [-bp.pleat / 2, 0, bp.pleat / 2].map(dx => [
    at(p.BPT.x + dx, bTop - FLAP.breast), at(p.BPT.x + dx, bTop - bp.deep),
  ] as const);
  return { breast, hip, pleats, breastFlap: flap(bL, bR, FLAP.breast),
    sideFlap: flap(p.SPB, p.SPF, FLAP.side), button: at(p.BPT.x, bTop - FLAP.breast + 0.5) };
}

export function patrolNeckDart(p: No1DressPoints, neck: Path) {
  const bTop = p.BPT.y;
  const mid = crossingAtX(neck, p['23'].x + NECK_DART.from23);
  const l = crossingAtX(neck, p['23'].x + NECK_DART.from23 - NECK_DART.width / 2);
  const r = crossingAtX(neck, p['23'].x + NECK_DART.from23 + NECK_DART.width / 2);
  if (mid !== undefined && l !== undefined && r !== undefined) {
    const u = (bTop + NECK_DART.pointAboveFlap - mid.y) / (p['22'].y - mid.y);
    const tip = at(mid.x + (p['22'].x - mid.x) * u, mid.y + (p['22'].y - mid.y) * u);
    return { l, r, tip };
  }
  throw Error('No. 1 Dress neck dart misses the neckline');
}

export function patrolBodyDarts(p: No1DressPoints) {
  // The under-arm dart: H, UP, and its front leg's point at the waist in front of UW (the
  // tailor). The back leg runs straight from H to UP, a few inches under the pocket's mouth;
  // the front leg leaves H, opens to `underArmDartWidth` at the waist and closes at UP.
  const front = at(p['UW'].x + underArmDartWidth(p), p['UW'].y);
  // The single-seam front dart at K, ½in at the waist, on the line from 22 through K — a dart
  // points to the prominence (the tailor) — from under the breast pocket's flap down to the
  // side pocket's mouth.
  const onKLine = (y: number): Point => at(p['K'].x + ((p['22'].x - p['K'].x) * (y - p['K'].y)) / (p['22'].y - p['K'].y), y);
  const kTop = onKLine(p['22'].y - FRONT_DART_TOP_BELOW_CHEST);
  const mouthAt = (x: number): number => p['SPB'].y + ((p['SPF'].y - p['SPB'].y) * (x - p['SPB'].x)) / (p['SPF'].x - p['SPB'].x);
  const kFoot = onKLine(mouthAt(onKLine(mouthAt(p['K'].x)).x));
  const left = at(p.K.x - FRONT_DART_WIDTH / 2, p.K.y);
  const right = at(p.K.x + FRONT_DART_WIDTH / 2, p.K.y);
  return [
    { tipUp: p.H, tipDown: p.UP, belly: p.UW, width: underArmDartWidth(p), legs: [p.UW, front] },
    { tipUp: kTop, tipDown: kFoot, belly: p.K, width: FRONT_DART_WIDTH, legs: [left, right] },
  ] as const;
}

export function draftNo1DressAnnotations(p: No1DressPoints, edges: Readonly<Record<string, Path>>, t?: SeamTuning): Annotation[] {
  const folds: FoldSpec<No1DressPointId>[] = [];
  const markings: Pair[] = [];

  const [under, dart] = patrolBodyDarts(p);
  folds.push({ kind: 'between', from: under.tipUp, to: under.tipDown });
  for (const d of [under, dart]) {
    for (const leg of d === under ? [under.legs[1]] : dart.legs) {
      folds.push({ kind: 'between', from: d.tipUp, to: leg }, { kind: 'between', from: leg, to: d.tipDown });
    }
  }

  const pockets = patrolPockets(p, t);
  markings.push(...pockets.breast, ...pockets.breastFlap, ...pockets.hip, ...pockets.sideFlap);
  for (const [from, to] of pockets.pleats) folds.push({ kind: 'between', from, to });

  const neck = edges['front neck'];
  if (neck) {
    const { l, r, tip } = patrolNeckDart(p, neck);
    folds.push({ kind: 'between', from: l, to: tip }, { kind: 'between', from: r, to: tip });
  }

  // Below each vent's top the side seam's own line is the vent's fold.
  for (const name of ['sidebody vent fold', 'forepart vent fold']) {
    const fold = edges[name];
    if (fold === undefined) continue;
    const pts = flatten(fold, 0.02);
    for (let i = 1; i < pts.length; i++) folds.push({ kind: 'between', from: pts[i - 1]!, to: pts[i]! });
  }

  // The right forepart's edge, advanced 1in for the button-stand.
  const edge = edges['front edge'];
  if (edge !== undefined) {
    const pts = flatten(edge, 0.02);
    for (let i = 1; i < pts.length; i++) {
      markings.push([at(pts[i - 1]!.x + BUTTON_STAND, pts[i - 1]!.y), at(pts[i]!.x + BUTTON_STAND, pts[i]!.y)]);
    }
  }

  return buildAnnotations(p, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds,
    markings,
    // The two pitches: the back one at 12, the front one on the scye ¾in above 20.
    notches: [['12', '13'], ['FP', '20']],
    notchLength: 0.25,
    buttons: [...frontButtons(p), pockets.button],
    buttonDiameter: BUTTON_DIAMETER,
  });
}
