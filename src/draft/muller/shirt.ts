import { invalidMeasureKeys } from '../measures';
/** Fundamentals Menswear, pp. 49–56 and 60. Centimetres, nape at the origin, y up. */
import type { Path, Point, Segment } from '../../geom/types';
import { add, dist, lerp, normalize, scale, sub } from '../../geom/vec';
import { runLength } from '../../geom/arclen';
import { buildAnnotations, type FoldSpec } from '../annotations';
import { flipOutline } from '../pieces';
import type { DraftedPoint } from '../registry';
import { tuned, type SeamFigure, type SeamTuning } from '../figures';

export const shirtExample = {
  bodyHeight: 177,
  chest: 100,
  waist: 90,
  neckGirth: 40,
  sleeveLength: 64,
  cuffLength: 23,
  cuffWidth: 7.5,
};
export type ShirtMeasures = typeof shirtExample;

const extension: SeamFigure = {
  key: 'shoulderExtension',
  label: 'Shoulder extension',
  unit: 'cm',
  value: 2.2,
  min: 2,
  max: 2.5,
  step: 0.05,
  basis: 'read',
  why: 'The unshifted shoulder runs about 2.2 cm beyond the back width on p. 53.',
};
const capDeduction: SeamFigure = {
  key: 'capDeduction',
  label: 'Cap height deduction',
  unit: 'cm',
  value: 4,
  min: 4,
  max: 6,
  step: 0.1,
  basis: 'read',
  why: 'Page 54 takes 4 cm off a third of the armhole for the high cap.',
};
export const shirtFigures = [extension, capDeduction];

const xy = (x: number, y: number): Point => ({ x, y });
const offset = (p: Point, x: number, y: number) => xy(p.x + x, p.y + y);
const line = (to: Point): Segment => ({ kind: 'line', to });
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
const lengthOf = (p: Path) => runLength(p.start, p.segments);
const normal = (v: Point) => xy(-v.y, v.x);

// Both adjustments requested on p. 53 and p. 60 are monotone in the horizontal span.
function matchLength(target: number, measure: (width: number) => number, lo: number, hi: number) {
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (measure(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

class Sheet {
  points: DraftedPoint[] = [];
  outlines: Record<string, Path> = {};
  paths: Record<string, Path> = {};
  sewingLines: Record<string, Path> = {};
  guides: [string, string][] = [];
  markings: [Point, Point][] = [];
  folds: FoldSpec<string>[] = [];
  buttons: Point[] = [];

  mark(part: string, book: string, reading: string) {
    return (id: string, at: Point) => {
      this.points.push({ id, at, part, book, reading });
      return at;
    };
  }

  piece(label: string, start: Point, ...segments: Segment[]) {
    this.outlines[label] = { start, segments };
    this.paths[label] = this.sewingLines[label] = flipOutline({ start, segments });
  }

  annotations() {
    const points = Object.fromEntries(this.points.map((p) => [p.id, p.at]));
    // Keep close-set cuff and collar details clear at Fit. Inspect still has every point.
    return buildAnnotations(points, {
      ...this,
      labelled: [
        'N', 'Sd', 'Bwl', 'Lg', 'Bw', 'Sw', 'Ad', 'CF', 'Cg', 'Wg', 'side', 'sideHem',
        'backNeck', 'frontNeck', 'backPitch', 'frontPitch', 'yokeTip', 'intake',
        'A', 'Ch', 'Slg', 'backCap', 'capHalf', 'slitTop', 'frontWrist', 'backWrist',
        'overlap', 'binding', 'placket', 'tip', 'fall', 'standCB',
      ],
      buttonDiameter: 1.2,
    });
  }
}

function body(sheet: Sheet, m: ShirtMeasures, tuning?: SeamTuning) {
  const c = m.chest;
  const depth = c / 10 + 14;
  const waist = m.bodyHeight / 4 + 1;
  const hem = m.bodyHeight / 2 - 14.5;
  const bw = (c <= 112 ? c / 5 - 1 : c / 10 + 10.5) + 1.25;
  const sw = c / 10 + 5.5;
  const width = c / 2 + 5.5;
  const pitch = -bw - sw;
  const grid = sheet.mark(
    'body',
    'From this point, measure the scye depth, the back waist length and the finished length downward on the vertical line.',
    'Square across from the nape baseline using the slim fit column on p. 49.',
  );
  const n = grid('N', xy(0, 0));
  grid('Sd', xy(0, -depth));
  grid('Bwl', xy(0, -waist));
  const cb = grid('Lg', xy(0, -hem));
  const front = sheet.mark(
    'front',
    'Measure the chest width to the left and square the centre front up and down.',
    'The centre front is half the chest plus the full 5.5 cm of slim fit ease to the left of N.',
  );
  front('CF', xy(-width, -1));
  front('Cg', xy(-width, -depth));
  front('Wg', xy(-width, -waist));
  const cf = front('frontHem', xy(-width, -hem));
  const back = sheet.mark(
    'back',
    'On the chest line, measure the back width to the left and square up from this point.',
    'Use the second back width formula above 112 cm chest. Add 1.25 cm ease.',
  );
  back('Bw', xy(-bw, -depth));
  back('backTop', xy(-bw, 0));
  const fp = sheet.mark(
    'front',
    'On the front pitch line, measure the armhole depth upward from the chest line.',
    'The front pitch is one scye width beyond Bw. Armhole depth is Sd less 1 cm.',
  );
  fp('Ad', xy(pitch, -1));
  fp('Sw', xy(pitch, -depth));
  const side = sheet.mark(
    'body',
    'Square down from the halfway point to the hemline for the sideseam.',
    'Bisect the finished half chest and raise the side hem by 5 cm.',
  );
  const under = side('side', xy(-width / 2, -depth));
  const high = side('sideHem', xy(under.x, 5 - hem));

  // Fig. 4 adds 1 cm to Nw at the back. Adjust that width to walk the two
  // neck curves to Ng; the front still passes through the 1.8 cm offset.
  const nw = m.neckGirth / 6;
  const fn = sheet.mark(
    'front',
    'From the intersection with the centre front measure the neck width (Nw) to the right and the neck width (Nw) plus 2 cm downward.',
    'Lay off one sixth neck girth across and the same plus 2 cm down from the Ad level.',
  );
  const f0 = fn('frontCorner', xy(nw - width, -1));
  const throat = fn('throat', xy(-width, -3 - nw));
  const mid = sheet.mark(
    'front',
    'Mark the halfway point on the guideline for the front neckline and square down 1.8 cm.',
    'Take the perpendicular towards the lower right of the diagonal.',
  )('neckGuide', add(lerp(throat, f0, 0.5), scale(normal(normalize(sub(throat, f0))), 1.8)));
  const slope = sheet.mark(
    'front',
    'Measure 4 cm for the front shoulder slope and connect the neckline corner and the shoulder slope with a guideline.',
    'Drop 4 cm at the front pitch line from Ad.',
  )('slope', xy(pitch, -5));
  const fd = normalize(sub(slope, f0));
  const f = sheet.mark(
    'front',
    'Draw a parallel line 2 cm below the front shoulder seam.',
    'Shift perpendicular to the shoulder and follow the short neck extension drawn in fig. 4.',
  )('frontNeck', add(f0, add(scale(normal(fd), -2), scale(fd, 0.28))));
  const frontNeck: Path = {
    start: throat,
    segments: [
      curve(offset(throat, 1.2, 0.18), offset(mid, -1, -0.95), mid),
      curve(offset(mid, 1, 0.95), offset(f, -0.5, -1.45), f),
    ],
  };
  function backNeck(w: number) {
    const corner = xy(-w, 2);
    const direction = normalize(xy(w - bw, -4));
    const end = add(corner, scale(normal(direction), -2));
    const path = { start: n, segments: [curve(xy(-w * 0.59, 0), offset(corner, 1.3, -1.6), corner), line(end)] };
    return { corner, direction, end, path };
  }
  const w = matchLength(m.neckGirth / 2 - lengthOf(frontNeck), (x) => lengthOf(backNeck(x).path), 1, bw - 1);
  const bn = backNeck(w);
  const neck = sheet.mark(
    'yoke',
    'If necessary, adjust the shape of the neckline to achieve the required length.',
    'Adjust Nw + 1 at the back to give exactly half Ng over the shifted necklines.',
  );
  neck('backCorner', bn.corner);
  const b = neck('backNeck', bn.end);
  const shoulder = dist(bn.corner, xy(-bw, -2)) + tuned(extension, tuning);
  const bs = sheet.mark(
    'yoke',
    'Draw a parallel line 2 cm above the back shoulder line.',
    'Extend the sloping shoulder past the width line and shift it 2 cm square to itself.',
  )('backShoulder', add(b, scale(bn.direction, shoulder)));
  const fs = sheet.mark(
    'front',
    'Measure the back shoulder seam and transfer this measurement to the new front shoulder seam.',
    'Walk the shifted back shoulder along the lowered front guideline.',
  )('frontShoulder', add(f, scale(fd, shoulder)));
  const yoke = sheet.mark(
    'yoke',
    'Mark the yoke at the centre back 7 cm wide and square out to the left.',
    'Square across to the upper armhole. Its intersection is read from fig. 4 relative to Bw.',
  );
  const y = yoke('yokeCB', xy(0, -7));
  const tip = yoke('yokeTip', xy(-bw - 1.25, -7));
  const top = sheet.mark(
    'back',
    'Mark 1.5 cm intake at the armhole for contouring and draw the back yoke line.',
    'Leave the 1.5 cm gap out of Ac. The lower end is 0.14 cm inwards in fig. 4.',
  )('intake', offset(tip, 0.14, -1.5));
  const bp = sheet.mark(
    'back',
    'Measure 2 cm from the 1/4-scye-depth point to the left.',
    'Move left of Bw at one quarter depth above the chest.',
  )('backPitch', xy(-bw - 2, -0.75 * depth));
  const pf = sheet.mark(
    'front',
    'Plot the front armhole from the shoulder seam to the ¼-scye-depth point and further to the side seam.',
    'Use the front pitch line at the same level as the back pitch.',
  )('frontPitch', xy(pitch, bp.y));
  // Tangents and handle lengths read from the changes of direction in p. 53 paths 70, 72, 73.
  const upper = curve(offset(bs, 0.62, -2), offset(tip, -0.35, 2.3), tip);
  const lower = [
    curve(offset(top, 0.13, -3), offset(bp, 0.8, 3.1), bp),
    curve(offset(bp, -0.9, -3.49), offset(under, 2.9, 0.75), under),
  ];
  const arm = [
    curve(offset(fs, -0.7, -3.8), offset(pf, -0.15, 3.5), pf),
    curve(offset(pf, 0.21, -4.9), offset(under, -4.35, -0.4), under),
  ];
  sheet.piece('yoke', n, ...bn.path.segments, line(bs), upper, line(y), line(n));
  // Fig. 4 gives 1–3 cm total taper. Preserve its size 50 waist ease where possible.
  const suppression = Math.max(1, Math.min(3, width - m.waist / 2 - 7.5)) / 2;
  function skirt(sign: number, end: Point, part: string) {
    const waistPoint = sheet.mark(
      part,
      'Taper the sideseam at the waist and draw the sideseam slightly curved.',
      'Share 1–3 cm total taper equally. Retaining 15 cm full waist ease is a guess from size 50.',
    )(part + 'Waist', xy(under.x + sign * suppression, -waist));
    const bend = sheet.mark(
      part,
      'Mark the halfway point on the front and back hemline and measure 2 cm toward the centre front and centre back.',
      'The flat portion of the hem ends 2 cm beyond the quarter width towards the centre.',
    )(part + 'Bend', xy((high.x + end.x) / 2 + sign * 2, -hem));
    return [
      curve(lerp(under, waistPoint, 0.4), offset(waistPoint, 0, 4), waistPoint),
      curve(offset(waistPoint, 0, -4), lerp(waistPoint, high, 0.6), high),
      curve(offset(high, sign * 6, -0.65), offset(bend, -sign * 6, 0), bend),
      line(end),
    ];
  }
  sheet.piece('back', y, curve(xy(-10, -7), offset(top, 5, 0.85), top), ...lower, ...skirt(1, cb, 'back'), line(y));
  sheet.piece('front', throat, ...frontNeck.segments, line(fs), ...arm, ...skirt(-1, cf, 'front'), line(throat));
  sheet.guides.push(
    ['N', 'Lg'],
    ['Sd', 'Cg'],
    ['Bwl', 'Wg'],
    ['Lg', 'frontHem'],
    ['CF', 'frontHem'],
    ['Bw', 'backTop'],
    ['N', 'backTop'],
    ['Ad', 'Sw'],
    ['Ad', 'CF'],
    ['side', 'sideHem'],
    ['backPitch', 'frontPitch'],
    ['frontCorner', 'throat'],
    ['frontCorner', 'slope'],
    ['yokeCB', 'yokeTip'],
  );
  return {
    armhole: runLength(bs, [upper]) + runLength(top, lower) + runLength(fs, arm),
    neckline: lengthOf(bn.path) + lengthOf(frontNeck),
    shoulder,
    width,
  };
}

function sleeve(sheet: Sheet, m: ShirtMeasures, ac: number, tuning?: SeamTuning) {
  const diagonal = ac / 2 - 0.3;
  const deduction = tuned(capDeduction, tuning);
  const height = ac / 3 - deduction;
  const half = Math.sqrt(diagonal ** 2 - height ** 2);
  const hem = (m.cuffLength + 4 + 0.5) / 2;
  const drop = m.sleeveLength - (m.cuffWidth * 2) / 3;
  const x = Math.max(31, half + 8, hem + 5);
  const axis = sheet.mark(
    'sleeve',
    'From the starting point (A) measure the sleeve cap height (Ch) and the sleeve length (SlLg) downward.',
    'Use one third of the walked armhole less the cap deduction. Take the full sleeve length before shortening.',
  );
  const a = axis('A', xy(x, 0));
  axis('Ch', xy(x, -height));
  axis('Slg', xy(x, -m.sleeveLength));
  const width = sheet.mark(
    'sleeve',
    'Measure the sleeve width to both sides from the starting point diagonal to the biceps line and draw guidelines to these points.',
    'Swing half Ac less 0.3 cm from A to the biceps line.',
  );
  const l = width('frontBiceps', xy(x - half, -height));
  const r = width('backBiceps', xy(x + half, -height));
  const aux = sheet.mark(
    'sleeve',
    'Mark auxiliary points and short guidelines for the sleeve cap line as shown in the illustration.',
    'Use half the front diagonal and one third of that half from A. Raise the back halfway point 2 cm square to its line.',
  );
  const mid = aux('capHalf', lerp(a, l, 0.5));
  const front = aux('frontCap', add(lerp(a, l, 1 / 6), scale(normal(normalize(sub(a, l))), 1.2 - (deduction - 4) / 4)));
  const back = aux('backCap', add(lerp(a, r, 0.5), scale(normal(normalize(sub(r, a))), 2)));
  const cap = [
    curve(offset(l, half * 0.22, height * 0.12), offset(mid, -3, -2.9), mid),
    curve(offset(mid, 2.1, 2.03), offset(front, -2, -0.85), front),
    curve(offset(front, 1.4, 0.595), offset(a, -1.3, 0), a),
    curve(offset(a, 3.4, 0), offset(back, -3.1, 2.15), back),
    curve(offset(back, 3.2, -2.22), offset(r, -3.2, 2.1), r),
  ];
  const seam = sheet.mark(
    'sleeve',
    'Lengthen the sleeve seams 0.7 cm and draw the hemline slightly curved.',
    'Shorten by two thirds cuff width, then extend each seam 0.7 cm along its own slant.',
  );
  const corner = (p: Point, sign: number) => {
    const end = xy(x + sign * hem, -drop);
    return add(end, scale(normalize(sub(end, p)), 0.7));
  };
  const left = seam('frontWrist', corner(l, -1));
  const right = seam('backWrist', corner(r, 1));
  const wrist = seam('wrist', xy(x, -drop));
  // Quadratic hem y = -drop - sag (x / reach)^2, expressed as two cubic spans.
  const reach = right.x - x;
  const sag = -drop - right.y;
  const onHem = (dx: number) => offset(wrist, dx, -sag * (dx / reach) ** 2);
  sheet.piece(
    'sleeve',
    l,
    ...cap,
    line(right),
    curve(offset(wrist, (2 * reach) / 3, -sag / 3), offset(wrist, reach / 3, 0), wrist),
    curve(offset(wrist, -reach / 3, 0), offset(wrist, (-2 * reach) / 3, -sag / 3), left),
    line(l),
  );
  const pleat = sheet.mark(
    'sleeve',
    'Mark the pleats as shown with 2 cm intake.',
    'Two 2 cm pleats, 1.5 cm between them, starting at the centre line.',
  );
  pleat('pleat1', onHem(2));
  pleat('pleat2', onHem(3.5));
  pleat('pleatEnd', onHem(5.5));
  sheet.folds.push(
    { kind: 'pleat', from: 'wrist', to: 'pleat1', depth: -6.75 },
    { kind: 'pleat', from: 'pleat2', to: 'pleatEnd', depth: -6.75 },
  );
  const slit = sheet.mark(
    'sleeve',
    'Mark the slit 12 cm long on the back sleeve hemline.',
    'Place the slit 6.5 cm in from the nominal back hem corner, midway in the printed range.',
  );
  const foot = slit('slit', onHem(hem - 6.5));
  sheet.markings.push([foot, slit('slitTop', offset(foot, 0, 12))]);
  sheet.guides.push(
    ['A', 'Slg'],
    ['A', 'frontBiceps'],
    ['A', 'backBiceps'],
    ['frontBiceps', 'backBiceps'],
    ['frontWrist', 'frontBiceps'],
    ['backWrist', 'backBiceps'],
  );
  return { x, half, drop, height, diagonal, hemWidth: 2 * hem, capLength: runLength(l, cap) };
}

function cuff(sheet: Sheet, m: ShirtMeasures, x: number) {
  const edge = sheet.mark(
    'cuff',
    'Add 1 cm overlap and underlap as shown on the illustration.',
    'Extend both ends beyond the finished cuff length, keeping the fastening lines 1 cm inside.',
  );
  const left = edge('overlap', xy(x, -4));
  const right = edge('underlap', offset(left, m.cuffLength + 2, 0));
  const mitre = sheet.mark('cuff', 'Mitre the cuff corners.', 'Cut both lower corners off on a 2 by 2 cm diagonal.');
  const bottom = -4 - m.cuffWidth;
  const a = mitre('leftMitre', xy(x, bottom + 2));
  const b = mitre('leftBase', xy(x + 2, bottom));
  const c = mitre('rightBase', xy(right.x - 2, bottom));
  const d = mitre('rightMitre', xy(right.x, bottom + 2));
  sheet.piece('cuff', left, ...[right, d, c, b, a, left].map(line));
  const fastening = sheet.mark(
    'cuff',
    'Mark the button and buttonhole positions.',
    'Measure 2.7 cm from the lower edge and 3 cm between centres as in the diagram.',
  );
  for (const [i, dy] of [2.7, 5.7].entries()) {
    const hole = fastening('hole' + (i + 1), xy(x + 1, bottom + dy));
    sheet.markings.push([hole, offset(hole, 2, 0)]);
    sheet.buttons.push(fastening('button' + (i + 1), xy(right.x - 1, hole.y)));
  }
  sheet.guides.push(['overlap', 'underlap'], ['leftBase', 'rightBase']);
  const strips = sheet.mark(
    'slit',
    'Draft the slit binding and the slit overlap.',
    'Page 56 shows a 4 × 16 cm binding and a 7 × 20 cm overlap including two 1 cm turnings.',
  );
  for (const [name, dx, w, h] of [
    ['binding', 0, 4, 16],
    ['placket', 11, 7, 20],
  ] as const) {
    const start = strips(name, xy(x + dx, Math.min(-16, bottom - 3)));
    const end = strips(name + 'End', offset(start, w, -h));
    sheet.piece(
      name === 'binding' ? 'slit binding' : 'slit overlap',
      start,
      line(offset(start, w, 0)),
      line(end),
      line(offset(start, 0, -h)),
      line(start),
    );
    if (name === 'placket') {
      const inside = offset(start, 1, 0);
      sheet.sewingLines['slit overlap'] = flipOutline({
        start: inside,
        segments: [line(offset(start, 6, 0)), line(offset(end, -1, 0)), line(offset(end, -6, 0)), line(inside)],
      });
      for (const k of [1, 6]) sheet.markings.push([offset(start, k, 0), offset(start, k, -h)]);
      sheet.folds.push({ kind: 'between', from: offset(start, 3.5, 0), to: offset(start, 3.5, -h) });
    }
  }
}

function collar(sheet: Sheet, neck: number, x: number, y: number) {
  const base = sheet.mark(
    'stand',
    'On a horizontal baseline measure ½ of the neckline length and square up at the centre front and centre back.',
    'Adjust at the centre back until the curved stand edge to centre front walks to half the measured neck.',
  );
  const cb = base('standCB', xy(x, y));
  const start = offset(cb, 0, 0.7);
  function neckEdge(w: number) {
    const quarter = offset(cb, -0.75 * w, 0);
    const cf = offset(cb, -w, 0.94);
    const path = {
      start,
      segments: [
        curve(offset(start, -w * 0.3, 0), offset(quarter, 3, 0), quarter),
        curve(offset(quarter, -1.5, 0), offset(cf, 1.4, -0.35), cf),
      ],
    };
    return { path, cf, quarter };
  }
  const w = matchLength(neck, (t) => lengthOf(neckEdge(t).path), neck - 1, neck);
  const { path, cf, quarter } = neckEdge(w);
  base('standFront', offset(cb, -w, 0));
  base('neckCB', start);
  base('neckCF', cf);
  sheet.mark(
    'stand',
    'Mark 1/4 of the horizontal baseline.',
    'One quarter of the span from centre front.',
  )('quarter', quarter);
  const end = sheet.mark(
    'stand',
    'Add 1.75 cm at the centre front for the overlap.',
    'Raise the outer end of the overlap 1.4 cm above the baseline.',
  )('standEnd', offset(cb, -w - 1.75, 1.4));
  const band = sheet.mark(
    'stand',
    'Draw the centre front of the collar stand perpendicular to the collar line.',
    'Stand 3 cm at centre front normal to the neckline and 3.5 cm at centre back.',
  );
  const join = band('standTop', add(cf, scale(normalize(xy(0.25, 1)), 3)));
  const top = band('standBack', offset(start, 0, 3.5));
  const bandEdge = curve(offset(join, 6, -0.1), offset(top, -6, 0), top);
  sheet.piece(
    'collar stand',
    start,
    ...path.segments,
    line(end),
    curve(offset(end, 0.5, 2), offset(join, -1.5, 0), join),
    bandEdge,
    line(start),
  );
  const hole = sheet.mark(
    'stand',
    'Mark the position for the buttonhole on the collar stand.',
    'Centre the fastening halfway up the 3 cm front of the stand.',
  )('standButton', lerp(cf, join, 0.5));
  sheet.markings.push([offset(hole, -0.25, 0.0625), offset(hole, 1.65, -0.4125)]);
  const fall = sheet.mark(
    'collar',
    'Measure 1.2 cm for the roundness of the collar and then the collar width.',
    'Use the classic 4.2 cm fall at centre back, 6.5 cm at the front with 1 cm tip extension.',
  );
  const inner = fall('collarBack', offset(top, 0, 1.2));
  const outer = fall('fall', offset(inner, 0, 4.2));
  const tip = fall('tip', offset(join, -1, 6.5));
  sheet.piece(
    'collar',
    join,
    line(tip),
    curve(offset(tip, 7, -0.6), offset(outer, -6, 0), outer),
    line(inner),
    curve(offset(inner, -6, 0), offset(join, 6, 0.88), join),
  );
  sheet.guides.push(['standCB', 'standFront'], ['neckCF', 'standTop'], ['standCB', 'fall'], ['standTop', 'tip']);
  return lengthOf(path);
}

export function validateShirt(m: ShirtMeasures): string[] {
  const errors: string[] = [];
  for (const key of invalidMeasureKeys(m, Object.keys(shirtExample))) {
    errors.push(`${key} must be a positive length in cm.`);
  }
  if (m.chest / 10 + 14 >= m.bodyHeight / 4 + 1 || m.bodyHeight / 4 + 1 >= m.bodyHeight / 2 - 19.5)
    errors.push('The waistline must fall between the chest and raised hem.');
  if (m.cuffLength <= 19.5) errors.push('Allow room for both pleats before the sleeve slit.');
  if (m.cuffWidth <= 6.3) errors.push('The cuff must fit both buttons above the mitres.');
  if (m.sleeveLength - (m.cuffWidth * 2) / 3 <= m.chest / 10 + 18)
    errors.push('The shortened sleeve must accommodate the cap and 12 cm slit.');
  if (m.neckGirth < 30 || m.neckGirth > m.chest / 2 + 4)
    errors.push('Check the neck girth against the chest for this normal-size block.');
  if (m.waist >= m.chest + 9) errors.push('The tapered waist must leave positive ease.');
  return errors;
}

export function draftShirt(m: ShirtMeasures, tuning?: SeamTuning) {
  // The figures panel probes spans before the new measurement fields arrive.
  // Reject missing values before a NaN reaches adaptive arc-length integration.
  const errors = validateShirt(m);
  if (errors.length) throw new Error(errors.join(' '));
  const sheet = new Sheet();
  const block = body(sheet, m, tuning);
  const arm = sleeve(sheet, m, block.armhole, tuning);
  cuff(sheet, m, Math.max(57, arm.x + Math.max(arm.half, arm.hemWidth / 2) + 4));
  const standLength = collar(sheet, block.neckline, arm.x + 11, Math.min(-76, -arm.drop - 15));
  return { sheet, block, arm, standLength };
}
