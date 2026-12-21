/**
 * The SRJM jacket's three pattern pieces — **back**, **sidebody**, **forepart** — and
 * what is marked on them.
 *
 * *"A 3/8 seam allowance is included in the block / Except for the front edge,hem,neck &
 * back seam."* So a seam edge below is the CUT line with ⅜in of allowance inside it,
 * and those four are net (`by: 0`). The ⅜in step at 18 is net too: it is the width by
 * which one allowance stands past the other, not a turning of its own.
 *
 * **The sidebody's front edge carries the seam like every other seam edge.** The
 * sentence does not except it, and the tailor: *"there should be a seam marked on the
 * 43-40-39 side"* — the drawn 37 → 40 → 39 is the cut line, and its sewing line leaves
 * the chest line at 43, ⅜in behind 37. `srjmSeamOverlaps` prints how the two cut edges
 * stand on the paper.
 */

import { edgeLength } from '../../geom/arclen';
import { flatten, reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, sewingLine, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { SRJM_JACKET_EXAMPLE_MEASURES, SRJM_SEAM_ALLOWANCE, type SrjmJacketMeasures } from './srjmMeasures';
import { DART_WIDTH, draftSrjmJacket, type SrjmJacketPoints } from './jacket';
import { srjmJacketEdges } from './jacketSeams';
import { draftSrjmJacketAnnotations } from './jacketAnnotations';

const A = SRJM_SEAM_ALLOWANCE;
const NET = 0;

export interface DraftedSrjmJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: SrjmJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

/**
 * This draft's lapel: the crease from 56 up to the collar-stand point CS, the point at
 * LP where the front edge meets line 3, the notch at G where the gorge crosses the break
 * line on that same line, and the three edges it is drawn on. The handout states none
 * of it — its last front step is *"square down front edge to hem"* — and the photograph
 * draws all of it: the front edge carried up to line 3, and a heavy top edge along
 * line 3 from the break line to it, and the edge rolling out from 56 to the point. Point
 * and notch are level with each other, which is a notched lapel whose top edge does not
 * fall.
 */
export function srjmLapel(p: SrjmJacketPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['56'], p['CS']],
    point: p['LP'],
    notch: p['G'],
    edges: [edges['front edge']!, edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

export function draftSrjmJacketPieces(
  m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedSrjmJacketPieces {
  const p = draftSrjmJacket(m, t).points;
  const edges = srjmJacketEdges(p, t);
  const e = (name: string): Path => edges[name]!;

  // Neck out to 11, shoulder to 16, scye down to 18, side seam to 24, hem home to 9,
  // and the centre back up to 0.
  const back: AllowedRing = {
    start: copy(p['0']),
    stretches: [
      { segments: e('back neck').segments, by: NET },
      { segments: e('back shoulder').segments, by: A },
      { segments: e('back scye').segments, by: A },
      { segments: e('back side seam').segments, by: A },
      { segments: e('back hem').segments, by: NET },
      { segments: e('centre back seam').segments, by: NET },
    ],
  };

  // The net step 18 → 18S, the underarm round to 37, its front edge down to 39, the hem back to 19, and
  // its back edge up to 18.
  const sidebody: AllowedRing = {
    start: copy(p['18']),
    stretches: [
      { segments: e('sidebody step').segments, by: NET },
      { segments: e('sidebody scye').segments, by: A },
      { segments: e('sidebody front').segments, by: A },
      { segments: e('sidebody hem').segments, by: NET },
      { segments: e('sidebody back').segments, by: A },
    ],
  };

  // Shoulder 32 → 34, scye round to 37, the ⅜in stub to 43, side seam down to 42, hem to
  // 58, the round up to 57, the front edge up to the lapel point, the lapel's top edge
  // back to the notch at G, and the gorge home to 32.
  const forepart: AllowedRing = {
    start: copy(p['32']),
    stretches: [
      { segments: e('forepart shoulder').segments, by: A },
      { segments: e('front scye').segments, by: A },
      { segments: e('forepart step').segments, by: A },
      { segments: e('forepart side seam').segments, by: A },
      { segments: e('pocket step').segments, by: NET },
      { segments: e('forepart below pocket').segments, by: A },
      { segments: e('forepart hem').segments, by: NET },
      { segments: e('front round').segments, by: NET },
      { segments: e('front edge').segments, by: NET },
      // Built point-down, as the shared rule draws it; the ring walks it up.
      { segments: reverseRun(e('lapel edge')).segments, by: NET },
      { segments: e('lapel top').segments, by: NET },
      { segments: e('gorge').segments, by: NET },
    ],
  };

  const lapel = srjmLapel(p, edges);
  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(sidebody)), { label: 'sidebody' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), sidebody: flipRing(sidebody), forepart: flipRing(forepart) },
    annotations: [...draftSrjmJacketAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/** The armhole as its three stretches add up: back 16 → 18, sidebody 18S → 37, front 34 → 37. Neither step is armhole. */
export function srjmScyeLength(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): {
  back: number;
  sidebody: number;
  front: number;
  total: number;
} {
  const { edges } = draftSrjmJacketPieces(m);
  const back = edgeLength(edges['back scye']!);
  const sidebody = edgeLength(edges['sidebody scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, sidebody, front, total: back + sidebody + front };
}

/** The three sewn pairs, and how far apart their lengths come out. Printed, not asserted. */
export function srjmSeamPairs(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly a: number;
  readonly b: number;
}[] {
  const { edges } = draftSrjmJacketPieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    { label: 'shoulder: back 11→16 against forepart 32→34', a: L('back shoulder'), b: L('forepart shoulder') },
    { label: 'side seam: back 18→24 against sidebody 19→18', a: L('back side seam'), b: L('sidebody back') },
    { label: 'side panel: sidebody 37→39 against forepart 43→49 and 48→42', a: L('sidebody front'), b: L('forepart side seam') + L('forepart below pocket') },
  ];
}

/**
 * The handout's own two checks, run as written, and the chest for good measure.
 *
 * > Now measure ½ waist across 7,23,20,38,26 excluding Dart & seams on 23,20,38.
 * > Adjust through points where needed to ½ waist measurement 17.7/8.
 * > Now measure ½ Hip across 8 Hip line. Adjust ... to ½ Hip measurement 20 ½.
 *
 * Keep the numbered construction check separate from the sewn widths. Point 38
 * cancels out of the former. The latter includes the gap between the shaped edges
 * either side of 38 and both allowances on each of the two joins.
 */
export interface SrjmJacketChecks {
  readonly waistSpans: readonly { readonly label: string; readonly at: number }[];
  readonly waistChecked: number;
  readonly waistIntended: number;
  readonly waistHalfNet: number;
  readonly hipChecked: number;
  readonly hipIntended: number;
  readonly chestHalfNet: number;
}

// Each body piece has one continuous span below the armhole. The rings are
// already flipped into the viewer's y-down coordinates. Stop at centre front
// so the button wrap contributes nothing to girth.
function sewnWidth(points: readonly Point[], y: number, centreFront: number): number {
  const xs: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!;
    if ((a.y > y) !== (b.y > y)) xs.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
  }
  if (xs.length < 2) throw new Error(`SRJM: no sewn width at ${y}in`);
  return Math.min(centreFront, Math.max(...xs)) - Math.min(...xs);
}

export function srjmJacketChecks(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): SrjmJacketChecks {
  const { points: p, rings } = draftSrjmJacketPieces(m);
  const panels = Object.values(rings).map((ring) => flatten(sewingLine(ring), 0.0005));
  const halfWidth = (y: number) => panels.reduce((sum, panel) => sum + sewnWidth(panel, y, p['25'].x), 0);
  const waistSpans = [
    { label: '7 → 23   the back', at: p['23'].x - p['7'].x },
    { label: '20 → 38  the sidebody', at: p['38'].x - p['20'].x },
    { label: '38 → 26  the forepart, less the ½in dart', at: p['26'].x - p['38'].x - DART_WIDTH },
  ];
  const waistChecked = waistSpans.reduce((n, s) => n + s.at, 0) - 3 * A;
  return {
    waistSpans,
    waistChecked,
    waistIntended: m.halfWaist + A,
    waistHalfNet: halfWidth(-p['4'].y) - DART_WIDTH,
    hipChecked: halfWidth(-p['5'].y),
    hipIntended: m.hip / 2,
    // The sewn underarm lies one allowance below the construction line.
    chestHalfNet: halfWidth(-p['1'].y + A),
  };
}

/**
 * How the drafted cut edges of neighbouring pieces stand against each other on the
 * paper, positive where they overlap and negative where they gap.
 */
export function srjmSeamOverlaps(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly by: number;
}[] {
  const p = draftSrjmJacket(m).points;
  return [
    { label: 'side panel at the chest: sidebody 37 over forepart 43', by: p['37'].x - p['43'].x },
    { label: 'side panel 1in above the waist: sidebody 40 over forepart 41', by: p['40'].x - p['41'].x },
    { label: 'side panel at the pocket line: sidebody 48 over forepart 49', by: p['48'].x - p['49'].x },
    { label: 'side panel at the hem: sidebody 39 over forepart 42', by: p['39'].x - p['42'].x },
    { label: 'side seam at the waist: back 23 over sidebody 20', by: p['23'].x - p['20'].x },
    { label: 'side seam at the hem: back 24 over sidebody 19', by: p['24'].x - p['19'].x },
  ];
}
