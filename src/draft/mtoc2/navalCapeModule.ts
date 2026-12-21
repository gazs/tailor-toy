import type { Path, Point, Segment } from '../../geom/types';
import { add, scale, normalize, lerp, sub } from '../../geom/vec';
import { evalCubic, splitCubic } from '../../geom/bezier';
import { cubicTAtLength, cubicLength, edgeLength, trimRun } from '../../geom/arclen';
import { flatten, reverseRun } from '../../geom/path';
import { BUTTON_DIAMETER } from '../mtoc/loungeJacket';
import { makePiece } from '../../model/scene';
import { cutLine, sewingLinesOf, type AllowedRing } from '../allowances';
import { buildAnnotations, grainlinesToWorld } from '../annotations';
import { describePoints } from '../engine';
import { tuned, type SeamFigure, type SeamTuning } from '../figures';
import { flipJoinSide, flipOutline, flipRing } from '../pieces';
import type { DraftModule } from '../registry';
import { fairThrough } from '../seams';
import { capeExample, capePoints, capeRules, move, pitch, type CapeMeasures } from './navalCape';

type Points = ReturnType<typeof capePoints>;
const neck: SeamFigure = {
  key: 'capeNeck',
  label: 'Neck round',
  unit: 'x',
  value: 0.43,
  min: 0.25,
  max: 0.55,
  step: 0.01,
  basis: 'guessed',
  why: 'Fraction of the front neck span held horizontal at the throat and back neck span at the fold.',
};
const slope: SeamFigure = {
  key: 'capeSlope',
  label: 'Shoulder slope',
  unit: 'x',
  value: 0.2,
  min: 0.1,
  max: 0.32,
  step: 0.01,
  basis: 'guessed',
  why: 'Initial drop per inch from the back neck. Front starts flatter as drawn at 14.',
};
const line = (to: Point): Segment => ({ kind: 'line', to });
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
const ring = (start: Point, ...segments: Segment[]): AllowedRing => ({
  start,
  stretches: segments.map((segment) => ({ by: 0, segments: [segment] })),
});
const one = (start: Point, s: Segment): Path => ({ start, segments: [s] });
const round: SeamFigure = {
  key: 'capeRound',
  label: 'Button stand round',
  unit: 'in',
  min: 0.875,
  max: 1.75,
  step: 0.125,
  value: 1.25,
  basis: 'read',
  why: 'The outer round at S spans about 1¼ inches. The shorter front turns in about two thirds of that space.',
};
const inset: SeamFigure = {
  key: 'capeInset',
  label: 'Button inset',
  unit: 'in',
  min: 0.5,
  max: 1,
  step: 0.125,
  value: 0.625,
  basis: 'read',
  why: 'The four horizontal eyes end just inside the shorter front edge in Diagram 66.',
};
const spacing: SeamFigure = {
  key: 'capeSpacing',
  label: 'Button spacing',
  unit: 'in',
  min: 4.5,
  max: 6.5,
  step: 0.125,
  value: 6,
  basis: 'read',
  why: 'The first hole is about 1¼ inches below 28. The next three are about six inches apart.',
};

// Tangent circular round from the horizontal neck extension to the edge through 32–34.
export function capeStand(p: Points, right: boolean, t?: SeamTuning): Path {
  const corner = right ? p.S : move(p.S, -1.5);
  const down = normalize(sub(p[33], p[32]));
  const angle = Math.acos(down.x);
  const radius = tuned(round, t) * (right ? 1 : 2 / 3);
  const tangent = Math.min(radius * Math.tan(angle / 2), corner.x - p[28].x);
  const handle = (tangent * (4 / 3) * Math.tan(angle / 4)) / Math.tan(angle / 2);
  const start = move(corner, -tangent);
  const end = add(corner, scale(down, tangent));
  return {
    start,
    segments: [
      curve(move(start, handle), sub(end, scale(down, handle)), end),
      line(right ? move(p[34], 1.5) : p[34]),
      line(right ? p.T : move(p.T, -1.5)),
    ],
  };
}

const tipRound: SeamFigure = {
  key: 'capeTipRound',
  label: 'Collar tip round',
  unit: 'in',
  value: 0.25,
  min: 0.125,
  max: 0.5,
  step: 0.0625,
  basis: 'read',
  why: 'The ink turns about 28 pixels before the projected corner at 6, roughly ¼ inch along the fall.',
};

// Section A has its own scale. Register each ink line to its own ends.
// At half the width the neck, roll and fall have dropped 39%, 41% and
// 36% of their total drops. Leave the fold square and steepen throughout.
function profile(a: Point, b: Point, drop: number) {
  return { p0: a, c1: move(a, (b.x - a.x) * 0.08), c2: { x: (a.x + b.x) / 2, y: lerp(a, b, drop).y }, p3: b };
}

export function capeFall(p: Points, t?: SeamTuning): Path {
  const outer = profile(p.A5, p.A6, 0.24);
  const [fall] = splitCubic(outer, cubicTAtLength(outer, cubicLength(outer) - tuned(tipRound, t)));
  // Intersect the tangent at the end of the long sweep with the line
  // from 3 to 6. Equal tangent lengths give a circular nose inside 6.
  const incoming = normalize(sub(fall.p3, fall.c2));
  const outgoing = normalize(sub(p.A3, p.A6));
  const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
  const run = cross(sub(p.A6, fall.p3), outgoing) / cross(incoming, outgoing);
  const corner = add(fall.p3, scale(incoming, run));
  const end = add(corner, scale(outgoing, run));
  const turn = Math.atan2(Math.abs(cross(incoming, outgoing)), incoming.x * outgoing.x + incoming.y * outgoing.y);
  const arm = (((run * 4) / 3) * Math.tan(turn / 4)) / Math.tan(turn / 2);
  return {
    start: p.A5,
    segments: [
      curve(fall.c1, fall.c2, fall.p3),
      curve(add(fall.p3, scale(incoming, arm)), sub(end, scale(outgoing, arm)), end),
      line(p.A3),
    ],
  };
}

export function capeCut(m: CapeMeasures, t?: SeamTuning, right = true) {
  const p = capePoints(m, t);
  const h = tuned(neck, t),
    k = tuned(slope, t);
  const backNeck = one(p[0], curve(move(p[0], p[5].x * h), lerp(p[0], p[5], 0.72), p[5]));
  const frontNeck = one(p[14], curve(move(p[14], 1, -2), move(p[28], -h * (p[28].x - p[14].x)), p[28]));
  function side(start: Point, shoulder: Point, round: Point, chest: Point, hem: Point, dir: Point): Path {
    return {
      start,
      segments: [...fairThrough([start, shoulder, round, chest], { start: dir, end: sub(hem, chest) }), line(hem)],
    };
  }
  const backSide = side(p[5], p[8], p[26], p[20], p[22], { x: 1, y: -k });
  const frontSide = side(p[14], p[15], p[25], p[19], p[21], { x: -1, y: -k / 2 });
  const back = ring(p[0], ...backNeck.segments, ...backSide.segments, line(p[3]), line(p[0]));
  const stand = capeStand(p, right, t);
  const front = ring(
    p[14],
    ...frontNeck.segments,
    line(stand.start),
    ...stand.segments,
    line(p[35]),
    curve(lerp(p[35], move(p[21], 0, -1), 0.5), move(p[21], 6, -1), p[21]),
    ...reverseRun(frontSide).segments,
  );
  // Walk the collar from its fold and split it in the proportion of the neck seams.
  const baseCurve = profile(p.A0, p.A2, 0.3);
  const base = one(p.A0, curve(baseCurve.c1, baseCurve.c2, p.A2));
  const l = edgeLength(base),
    split = (l * edgeLength(backNeck)) / (edgeLength(backNeck) + edgeLength(frontNeck));
  const standBack = trimRun(base.start, base.segments, 0, l - split);
  const standFront = trimRun(base.start, base.segments, split, 0);
  const collar = ring(
    p.A0,
    ...standBack.segments,
    ...standFront.segments,
    line(p.A3),
    ...reverseRun(capeFall(p, t)).segments,
    line(p.A0),
  );
  const buttons = [0, 1, 2, 3].map((i) => {
    const y = p[28].y - 1.25 - i * tuned(spacing, t);
    return move(lerp(p[32], p[33], (y - p[32].y) / (p[33].y - p[32].y)), -tuned(inset, t));
  });
  return {
    p,
    rings: { back: flipRing(back), front: flipRing(front), collar: flipRing(collar) },
    buttons,
    backNeck,
    frontNeck,
    standBack,
    standFront,
    backSide,
    frontSide,
  };
}
// Section A shows the break bowed like the neck seam. Square it to
// the fold, tapering the stand from 1¼ inches at A4 to ¾ at A3.
export function capeRoll(p: Points) {
  const roll = profile(p.A4, p.A3, 0.34);
  return Array.from({ length: 25 }, (_, i) => evalCubic(roll, i / 24));
}

function annotations(p: Points, buttons: Point[] = [], t?: SeamTuning) {
  const roll = capeRoll(p);
  const left = flatten(capeStand(p, false, t), 0.003);
  return buildAnnotations(p, {
    labelled: capeRules.map((r) => r.id),
    buttons,
    buttonDiameter: BUTTON_DIAMETER,
    markings: left.slice(1).map((to, i) => [left[i]!, to]),
    guides: [
      ['0', '3'],
      ['0', '4'],
      ['4', '5'],
      ['1', '32'],
      ['2', '33'],
      ['3', '34'],
      ['6', '7'],
      ['7', '8'],
      ['8', '15'],
      ['12', '13'],
      ['13', '27'],
      ['27', '11'],
      ['16', '18'],
      ['19', '18'],
      ['18', '20'],
      ['19', '15'],
      ['20', '8'],
      ['23', '25'],
      ['24', '26'],
      ['11', '29'],
      ['11', '31'],
      ['31', '35'],
      ['A0', 'A1'],
      ['A1', 'A2'],
    ],
    folds: roll.slice(1).map((to, i) => ({ kind: 'between', from: roll[i]!, to })),
  });
}
export const NAVAL_CAPE_MODULE: DraftModule<CapeMeasures> = {
  key: 'mtoc2-naval-cape',
  name: 'Naval officer’s cape (MTOC Vol. II)',
  source: {
    book: 'mtoc2',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. II',
    at: 'Chapter XIX, Diagram 66, pp. 212–214',
    plate: 'docs/sources/mtoc2/naval-cape/diagram-66.png',
  },
  note: 'Cut back and collar on folds. Use the outer edge on the right only. On the left trim to 32–34. Worked length 40″, regulation 36″. Add allowances. Line in white alpaca with two 10″ square inside pockets and fit clasp and chain.',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Full chest over waistcoat.' },
    { key: 'acrossBack', label: 'Across back', hint: 'Half width before the extra inch.' },
    { key: 'waistLength', label: 'Waist length', hint: 'Nape to waist.' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to hem.' },
  ],
  exampleMeasures: capeExample,
  chartSuggestions: false,
  figures: [neck, slope, pitch, tipRound, round, inset, spacing],
  open: [
    'Check Neck round and Shoulder slope against the plate. Confirm half back and net treatment. Check Button spacing, Button inset and Button stand round against Diagram 66.',
    'Check Collar point angle, Collar tip round and the chord measure against the walked neckline.',
  ],
  drawn: [
    { label: '6–7 across', plate: 8.3, drafted: (m) => capePoints(m)[7].x },
    { label: '3–22 back hem', plate: 17, drafted: (m) => capePoints(m)[22].x },
  ],
  validate(m) {
    if (
      Object.keys(capeExample).some(
        (a) => !(m[a as keyof CapeMeasures] > 0 && Number.isFinite(m[a as keyof CapeMeasures])),
      ) ||
      m.waistLength <= m.chest / 6 + 10 ||
      m.fullLength < m.waistLength + 7
    )
      return ['Check chest, back width and lengths. Leave room below chest and waist.'];
    const p = capePoints(m);
    return !Number.isFinite(p[15].x) || p[8].x >= p[15].x || p[28].x <= p[14].x
      ? ['Check across back against chest.']
      : [];
  },
  points: (m) => describePoints(capeRules, capePoints(m)),
  skeleton: (m) => annotations(capePoints(m)),
  draft(m, t) {
    const { rings, p, buttons } = capeCut(m, t);
    return {
      pieces: Object.entries(rings).map(([label, r]) => makePiece(flipOutline(cutLine(flipRing(r))), { label })),
      sewingLines: sewingLinesOf(rings),
      annotations: annotations(p, buttons, t),
    };
  },
  grainlines(m) {
    const p = capePoints(m);
    return grainlinesToWorld({ back: [p[3], p[0]], front: [p[29], p[11]], collar: [p.A0, p.A5] });
  },
  joins(m) {
    const p = capePoints(m);
    const panel = (pieceLabel: string, at: Point, chest: Point, body: Point) => ({
      pieceLabel,
      side: flipJoinSide({ at, along: sub(chest, at), body }),
    });
    return {
      sideSeam: {
        onto: panel('back', p[22], p[20], p[2]),
        moving: panel('front', p[21], p[19], p[30]),
        crossingEdge: 'hem',
        overlap: { by: 0, ontoAllowance: 0, toward: { x: 0, y: -p[2].y } },
      },
    };
  },
};
