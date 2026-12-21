import type { Point, Segment } from '../../geom/types';
import { add, dist, lerp, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { cutLine, seamOverlap, sewingLinesOf, type AllowedRing } from '../allowances';
import { buildAnnotations, grainlinesToWorld } from '../annotations';
import { describePoints } from '../engine';
import { tuned, type SeamFigure, type SeamTuning } from '../figures';
import { insetCorner } from '../joins';
import { SEAM_ALLOWANCE } from '../measures';
import { dartMouth, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import type { DraftModule } from '../registry';
import { skirtExample, skirtPoints, skirtRules, square, unit, validateSkirt, type SkirtMeasures } from './basicSkirt';

type Points = ReturnType<typeof skirtPoints>;
const hipShape: SeamFigure = {
  key: 'hipShape', label: 'Side shaping above the hip', unit: 'x',
  min: 0.15, max: 0.65, value: 0.33, step: 0.01, basis: 'guessed',
  why: 'Diagram 24 blends each side into the common straight seam at the hip. The handle is a fraction of the waist-to-hip span.',
};

const line = (to: Point): Segment => ({ kind: 'line', to });
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
const net = (...segments: Segment[]) => ({ by: 0, segments });
const seam = (...segments: Segment[]) => ({ by: SEAM_ALLOWANCE, segments });

export function skirtPanels(p: Points, m: SkirtMeasures, tuning?: SeamTuning) {
  // From the waist to H, then straight to the hem. Tangent to the common seam at H.
  const side = (waist: Point) => seam(
    curve(lerp(waist, p.H, 1/3), lerp(p.H, p[7], tuned(hipShape, tuning)), p.H),
    line(p[8]),
  );
  // Square to each fold and to the shared seam at 8, so the hem runs through the join.
  function hem(end: Point, waist: Point, sign: number) {
    const arm = sign * dist(p[8], end) / 3;
    return net(curve(
      add(p[8], scale(square(unit(p[8], p[7])), arm)),
      sub(end, scale(square(unit(end, waist)), arm)), end,
    ));
  }
  const width = (dist(p[2], p[10]) - m.waist / 4 - SEAM_ALLOWANCE) / 2;
  function dart(from: Point, to: Point) {
    const [near, far] = dartMouth({ from, to }, from, width, p[2]);
    return [seam(line(near)), net(line(to), line(far))];
  }
  const front: AllowedRing = { start: p[1], stretches: [
    seam(line(p[9])), side(p[9]), hem(p[5], p[1], -1), net(line(p[1])),
  ] };
  const back: AllowedRing = { start: p[2], stretches: [
    ...dart(p[11], p['11a']), ...dart(p[12], p['12a']),
    seam(line(p[10])), side(p[10]), hem(p[6], p[2], 1), net(line(p[2])),
  ] };
  return { front, back };
}

function annotations(p: Points) {
  return buildAnnotations(p, {
    labelled: skirtRules.map(r => r.id).filter(id => id !== 'H' && id !== '11a' && id !== '12a'),
    guides: [['0','2'], ['0','5'], ['1','2'], ['2','6'], ['3','4'], ['5','6'], ['7','8'],
      ['1','9'], ['2','10'], ['9','H'], ['10','H'], ['11','11a'], ['12','12a']],
  });
}

export const BASIC_SKIRT_MODULE: DraftModule<SkirtMeasures> = {
  key: 'mtoc2-basic-skirt',
  name: 'Two-piece skirt (MTOC Vol. II)',
  source: {
    book: 'mtoc2', bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. II',
    at: 'Phillip Dellafera, Chapter XII, Diagram 24, pp. 101–103',
    plate: 'docs/sources/mtoc2/basic-skirt/diagram-24.png',
  },
  note: 'Cut front and back on the fold. Sew two darts on each half back. The waist and side seams include ¼″. Add side inlays and a hem turning when cutting.',
  fields: [
    { key: 'waist', label: 'Waist', hint: 'Full waist, taken close.' },
    { key: 'hip', label: 'Hips', hint: 'Full measure, moderately easy at the fullest part.' },
    { key: 'frontLength', label: 'Front length', hint: 'From waist to hem down centre front.' },
    { key: 'backLength', label: 'Back length', hint: 'From waist to hem down centre back.' },
  ],
  chartSuggestions: false,
  exampleMeasures: skirtExample,
  validate: validateSkirt,
  figures: [hipShape],
  open: [
    'The side shaping above the hip is drawn freehand in Diagram 24. Check the blend into the straight seam at hip level.',
    'The normal figure uses equal side lengths. Adjustments for unequal left and right sides are outside this foundation.',
  ],
  drawn: [
    { label: '1–3 hip depth', plate: 7.82, drafted: m => dist(skirtPoints(m)[1], skirtPoints(m)[3]) },
    { label: '2–10 back before darts', plate: 9.62, drafted: m => dist(skirtPoints(m)[2], skirtPoints(m)[10]) },
    { label: '11 to dart tip', plate: 5.35, drafted: m => dist(skirtPoints(m)[11], skirtPoints(m)['11a']) },
  ],
  points: m => describePoints(skirtRules, skirtPoints(m)),
  skeleton: m => annotations(skirtPoints(m)),
  draft(m, tuning) {
    const p = skirtPoints(m);
    const rings = skirtPanels(p, m, tuning);
    return {
      pieces: Object.entries(rings).map(([label, ring]) => makePiece(flipOutline(cutLine(ring)), { label })),
      sewingLines: sewingLinesOf({ front: flipRing(rings.front), back: flipRing(rings.back) }),
      annotations: annotations(p),
    };
  },
  grainlines(m) {
    const p = skirtPoints(m);
    return grainlinesToWorld({ front: [p[5], p[1]], back: [p[6], p[2]] });
  },
  joins(m) {
    const p = skirtPoints(m);
    const at = p[8], along = sub(p.H, at);
    function panel(pieceLabel: string, body: Point, sign: number) {
      const inset = insetCorner(at, along, scale(square(along), sign), SEAM_ALLOWANCE, 0);
      return { pieceLabel, side: flipJoinSide({ at, along, body, inset }) };
    }
    return { sideSeam: {
      onto: panel('front', p[3], -1), moving: panel('back', p[4], 1),
      crossingEdge: 'hem', overlap: seamOverlap(flipPoint(p[3])),
    } };
  },
};
