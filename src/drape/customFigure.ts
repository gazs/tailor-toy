import { CPG_CORPULENT_BODY } from '../draft/measures';
import { LADIES_JACKET_EXAMPLE_MEASURES } from '../draft/mtoc2/ladiesMeasures';
import { cpgChestForSeat, ladiesProportions, MTOC_ROWS } from '../draft/sizeCharts';
import type { SeamTuning } from '../draft/figures';
import { proportionsForChest } from '../draft/proportions';
import { CM_PER_IN as CM } from '../units';
import {
  closestOn,
  formForHim,
  formForTrousers,
  HIS_FIGURE,
  hull,
  perimeter,
  withShoulderPads,
  type DraftFigure,
  type Form,
  type FormSettings,
  type Level,
  type Tape,
  type Vec3,
} from './body';

// Lengths and signed displacements are inches. No garment allowances.
// Height sets the proportions of missing lengths only (the head is absent).
export const figureFields = {
  chest: ['Chest', 30, 50],
  waist: ['Waist', 22, 56],
  seat: ['Seat', 28, 56],
  neck: ['Neck', 11, 22],
  height: ['Stature', 55, 84],
  naturalWaist: ['Nape to waist', 13, 22],
  scyeDepth: ['Scye depth', 6, 14],
  insideLeg: ['Inside leg', 22, 40],
  outsideLeg: ['Outside leg', 31, 54],
  acrossBack: ['Half back', 6, 12],
  acrossChest: ['Half chest', 5, 13],
  frontShoulder: ['Front shoulder', 9, 20],
  overshoulder: ['Over shoulder', 13, 26],
  thigh: ['Thigh', 15, 32],
  knee: ['Knee', 10, 22],
  calf: ['Calf', 9, 22],
  hollow: ['Back waist gap', 0, 4],
  stance: ['Erect ↔ stooping', -2, 2],
  blades: ['Flat ↔ prominent blades', -0.75, 0.75],
  round: ['Upper back round', -1, 1],
  forward: ['Neck forward', -1, 1.5],
  slope: ['Sloping ↔ square', -1.5, 1.5],
  shoulderWidth: ['Shoulder width per side', -1, 1],
  shoulderPitch: ['Shoulders forward', -1, 1],
  low: ['Low left ↔ low right', -1.5, 1.5],
  rearWidth: ['Rear underarm fill per side', 0, 0.875],
  rearExtension: ['Extend fill down', 0, 1],
  chestDepth: ['Chest depth change', -1.5, 1.5],
  abdomen: ['Abdomen projection', -1.5, 2],
  seatShape: ['Flat ↔ full seat', -1.5, 1.5],
  bow: ['Knock knees ↔ bow', -1, 1],
} as const;
export type FigureKey = keyof typeof figureFields;
type FigureValues = Record<FigureKey, number>;
export type FigureInput = Partial<FigureValues> & { chart?: 'mtoc' | DraftFigure | undefined };

export function figureTitle(chart: FigureInput['chart']) {
  switch (chart) {
    case 'women': return 'Women’s · 36″ bust';
    case 'corpulentWaistcoat': return 'Corpulent waistcoat · 44″ waist';
    case 'corpulentDress': return 'Corpulent dress coat · 42″ waist';
    case 'corpulentMorning': return 'Corpulent morning coat and Chesterfield · 42″ waist';
    case 'corpulentJacket': return 'Corpulent jacket · 44″ waist';
    case 'corpulent': return 'Corpulent · 48″ waist';
    case 'mtoc': return 'MTOC · 36″';
    default: return 'Standard';
  }
}

// The MTOC jacket balances at 2″ forward of the original form. Slider
// values are relative to that stance. Saved v1 figures use absolute inches.
export const mtocStance = 2;

/** Optional posture for the 36″ MTOC lounge, pitch B. Keep measurements
 * and chart selection with the wearer. See docs/sources/sytner. */
export const backFitPosture = {
  stance: 0.75 - mtocStance, forward: 0.75, shoulderPitch: -0.5, shoulderWidth: 0.375,
  blades: -0.375, round: 0.375, slope: -0.375, abdomen: -0.875, seatShape: -0.625,
  chestDepth: -1, rearWidth: 0.75, rearExtension: 1,
} as const satisfies FigureInput;

type Point = [number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
function smooth(t: number) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}

// The stand follows Vol. II p. 145 even where Green's individual cut
// differs (15½″ back length on p. 131). Keep shape controls separate.
function draftDefaults(source: FigureInput['chart'], overrides: FigureInput): FigureInput {
  if (source === 'women') {
    const chest = overrides.chest ?? LADIES_JACKET_EXAMPLE_MEASURES.bust;
    const proportions = ladiesProportions(chest);
    return { chest, ...proportions, height: 65, chestDepth: -1.25, neck: 13,
      scyeDepth: 8, shoulderWidth: -0.5, acrossChest: 6.75,
      thigh: 20.9 * proportions.seat / 38, seatShape: -0.5 };
  }
  if (source === 'corpulentDress' || source === 'corpulentMorning') {
    // Diagrams 29, 31 and 44. The latter two use the same wearer.
    return { chest: 40, waist: 42, seat: 42, naturalWaist: source === 'corpulentDress' ? 17 : 17.25, abdomen: 0.625 };
  }
  if (source === 'corpulentJacket' || source === 'corpulentWaistcoat') {
    // Diagrams 11 and 17. Infer the waistcoat seat from p. 12. Keep the 42″ column for the frame and limbs.
    // MTOC pp. 26–27. Most growth is in front, with some at the sides.
    // The fitted ⅝″ depth adjustment is an estimate, separate from girth.
    return { chest: 42, waist: 44, seat: 44, naturalWaist: source === 'corpulentWaistcoat' ? 18 : 17.5, abdomen: 0.625 };
  }
  if (source === 'corpulent') {
    // CPG p. 12 supplies the column by seat. Diagram 2 supplies the
    // exceptional waist and both leg lengths. Braces sit 2″ below the top.
    const { waist, seat, sideseam, leg } = CPG_CORPULENT_BODY;
    return { chest: cpgChestForSeat(overrides.seat ?? seat), waist, seat,
      outsideLeg: sideseam - 2, insideLeg: leg, abdomen: 1.5 };
  }
  return {};
}

export function figureValues({ chart: source, ...overrides }: FigureInput): FigureValues {
  const input = { ...draftDefaults(source, overrides), ...overrides };
  const chest = input.chest ?? 36;
  const chart = proportionsForChest(
    chest,
    source === 'mtoc' ? { ...MTOC_ROWS, overshoulder: MTOC_ROWS.overShoulder } : undefined,
  );
  // Nominal height for this column. Scale the default trunk and legs
  // together when only the customer's overall height is known.
  const stature = chart.outsideLeg + chart.naturalWaist + 10.5;
  const h = (input.height ?? stature) / stature;
  const values = {
    chest,
    waist: chart.waist,
    seat: chart.seat,
    neck: chart.neck,
    height: stature,
    naturalWaist: chart.naturalWaist * h,
    scyeDepth: chart.scyeDepth * h,
    outsideLeg: chart.outsideLeg * h,
    insideLeg: chart.insideLeg * h,
    acrossBack: chart.acrossBack,
    acrossChest: chart.acrossChest,
    frontShoulder: chart.frontShoulder * h,
    overshoulder: chart.overshoulder * h,
    thigh: (20.9 * chart.seat) / 38,
    knee: chart.tightKnee,
    calf: chart.tightCalf,
    hollow: source === 'mtoc' ? 1.2 : 5 / CM,
    stance: 0,
    blades: 0,
    round: 0,
    forward: 0,
    slope: 0,
    low: 0,
    shoulderWidth: 0,
    shoulderPitch: 0,
    rearWidth: 0,
    rearExtension: 0,
    chestDepth: 0,
    abdomen: source === 'mtoc' ? -5 / 16 : 0,
    seatShape: 0,
    bow: 0,
    ...input,
  };
  return values;
}

function validate(m: FigureValues, baseline: number) {
  for (const key of Object.keys(figureFields) as FigureKey[]) {
    const [label, lower, max] = figureFields[key];
    // Older saved figures can be more erect than the new slider range.
    const min = key === 'stance' ? lower - baseline : lower;
    if (!Number.isFinite(m[key]) || m[key] < min || m[key] > max)
      throw Error(`${label} must be between ${min} and ${max} inches.`);
  }
  const rise = m.outsideLeg - m.insideLeg;
  if (rise < 6 || rise > 20) throw Error('Outside leg must exceed inside leg by 6–20 inches.');
  if (m.naturalWaist - m.scyeDepth < 4) throw Error('Leave at least 4 inches between the underarm and waist.');
  if (Math.abs(m.slope) + Math.abs(m.low) / 2 > m.scyeDepth / 4)
    throw Error('Reduce the combined shoulder slope and drop.');
}

function radialSamples(form: Pick<Form, 'distance' | 'centres'>, y: number, count = 144): Point[] {
  const centre = form.centres(y).at(-1)!;
  const points: Point[] = [];
  for (let i = 0; i < count; i++) {
    const dx = Math.cos((i * 2 * Math.PI) / count),
      dz = Math.sin((i * 2 * Math.PI) / count);
    let lo = 0,
      hi = 0.2;
    const inside = (r: number) => form.distance({ x: centre.x + dx * r, y, z: centre.z + dz * r }) < 0;
    while (hi < 24 && inside(hi)) {
      lo = hi;
      hi += 0.2;
    }
    for (let j = 0; j < 13; j++) {
      const mid = (hi + lo) / 2;
      if (inside(mid)) lo = mid;
      else hi = mid;
    }
    points.push([centre.x + dx * lo, centre.z + dz * lo]);
  }
  return points;
}

function ring(form: Pick<Form, 'distance' | 'centres'>, y: number, count = 144) {
  return hull(radialSamples(form, y, count));
}

// Taut tape down the centre back. Retain the lower convex chain to
// bridge hollows. The end points are always on the actual surface.
function backChain(form: Pick<Form, 'distance' | 'centres'>, waist: number, nape: number) {
  const points: Point[] = [];
  for (let i = 0; i <= 96; i++) {
    const y = mix(waist, nape, i / 96);
    let hi = form.centres(y)[0]!.z,
      lo = hi - 20;
    for (let j = 0; j < 17; j++) {
      const z = (lo + hi) / 2;
      if (form.distance({ x: 0, y, z }) < 0) hi = z;
      else lo = z;
    }
    while (points.length >= 2) {
      const [a, b] = points.at(-2)!,
        [c, d] = points.at(-1)!;
      if ((c - a) * (hi - b) > (d - b) * (y - a)) break;
      points.pop();
    }
    points.push([y, hi]);
  }
  return points;
}

const base = formForHim();
const L = base.levels;
const seat = L.seat.y,
  waist = L.waist.y,
  chest = L.chest.y,
  nape = L.nape.y;
const blade = (chest + nape) / 2,
  neck = nape + 1.5,
  fork = L.fork.y;
const calf = 39 / CM,
  knee = 50 / CM,
  thigh = 70 / CM;
const levels = [0, 9, calf, knee, thigh, fork, seat, waist, chest, blade, nape, neck];
const sections = levels.map((y) => (y <= 9 || y === fork || y === nape ? [] : ring(base, y, 360)));
const section = (y: number) => sections[levels.indexOf(y)]!;
const girth = (y: number) => perimeter(section(y), true);

// Smooth, symmetric sections in polar coordinates. Radii in mm every 10°
// from centre front to centre back, based on three girth-normalised
// INKREATE sections (docs/sources/inkreate). Keep a shallow spinal groove.
const waistRadii = [111, 112, 114, 115, 116, 118, 123, 131, 139, 145, 148, 150, 148, 143, 135, 126, 117, 110, 106];

const seatRadii = [126, 127, 128, 131, 138, 150, 165, 174, 175, 171, 165, 161, 158, 155, 150, 143, 134, 126, 122];

function torsoContour(y: number, radii: number[]) {
  const centre = base.centres(y)[0]!.z;
  const source = radialSamples(base, y, 360);
  const ratios: number[] = [];
  const points = source.map(([x, z], i): Point => {
    // radialSamples starts at the side, with centre front at sample 90.
    const degree = Math.min(Math.abs(i - 90), 360 - Math.abs(i - 90));
    const j = Math.floor(degree / 10), t = degree / 10 - j;
    // Reflect the neighbouring samples for a zero tangent at each centre.
    const at = (k: number) => radii[k < 0 ? -k : k > 18 ? 36 - k : k]!;
    const a = at(j), b = at(j + 1);
    const r = mix(a, b, smooth(t)) + t * (1 - t) *
      ((1 - t) * (b - at(j - 1)) - t * (at(j + 2) - a)) / 2;
    const scale = r / (10 * CM * Math.hypot(x, z - centre));
    ratios[degree] = scale;
    return [x * scale, centre + (z - centre) * scale];
  });
  const outline = hull(points);
  const depths = outline.map(p => p[1]);
  return { outline, ratios, depth: Math.max(...depths) - Math.min(...depths), girth: perimeter(outline, true) };
}
const tailoredWaist = torsoContour(waist, waistRadii);
// On the reference forms the buttock tape is 177–202 mm below the
// waist. Keep the same fraction of the rise when leg lengths change.
const hipLine = waist - 7.5;
const tailoredSeat = torsoContour(hipLine, seatRadii);

// The scale depends only on direction, so the collision query can invert
// the exact same deformation used to preview a moving slider.
function torsoScale(x: number, z: number, waistWeight: number, seatWeight: number) {
  const angle = Math.atan2(Math.abs(x), z) * (180 / Math.PI);
  const i = Math.min(179, Math.floor(angle));
  const w = tailoredWaist.ratios, s = tailoredSeat.ratios;
  return 1 + (mix(w[i]!, w[i + 1]!, angle - i) - 1) * waistWeight +
    (mix(s[i]!, s[i + 1]!, angle - i) - 1) * seatWeight;
}

// Use the back and front edges of the cut arm face as scye proxies.
// Anchor them on the source section so they follow a change in width.
function halfTape(front: boolean) {
  const points = section(blade);
  const side = Math.max(...points.map((p) => p[0]));
  const chain = front ? [...points].reverse() : points;
  const end = chain.findIndex(([x]) => x >= side - 0.2 / CM);
  const start = chain.findIndex(([x]) => x >= 0);
  const [x, z] = chain[start - 1]!,
    [u, v] = chain[start]!;
  return [[0, mix(z, v, -x / (u - x))] as Point, ...chain.slice(start, end + 1)];
}
const halfBack = halfTape(false),
  halfFront = halfTape(true);

export function customFigure(input: FigureInput) {
  const m = figureValues(input);
  const baseline = input.chart === 'mtoc' ? mtocStance : 0;
  validate(m, baseline);
  // Vincent pp. 13–14, 18. Direct shoulder tapes pass over clothes and
  // terminate at the armhole. Use differences from the proportional pair
  // as balance cues on this armless form, not as exact skin constraints.
  const ref = figureValues({ chart: input.chart, chest: m.chest, height: m.height });
  const frontDelta = m.frontShoulder - ref.frontShoulder;
  const overDelta = m.overshoulder - ref.overshoulder;
  const balance = (overDelta - frontDelta) / 2;
  const shoulderRise = (overDelta + frontDelta) / 3;
  if (Math.abs(balance) > 2 || Math.abs(shoulderRise + m.slope) + Math.abs(m.low) / 2 > m.scyeDepth / 4)
    throw Error('Check shoulder lengths and slope against the selected chest.');
  const hip = m.seat / girth(seat),
    bust = m.chest / girth(chest);
  const collar = m.neck / girth(neck);
  const leg = m.insideLeg + 1,
    belt = m.outsideLeg + 1;
  let top = belt + m.naturalWaist;
  const tailored = input.chart === 'mtoc';
  const seatLine = tailored ? hipLine : seat;
  const knots = tailored ? levels.map(y => y === seat ? seatLine : y) : levels;
  // The 40″ and 42″ columns have different rises. Keep the 9″ seat
  // drop of Diagrams 17 and 44 on the examples and scale with the rise.
  const jacket = input.chart === 'corpulentJacket' || input.chart === 'corpulentWaistcoat'
    || input.chart === 'corpulentMorning' || input.chart === 'corpulentDress';
  const seatY = jacket ? mix(leg, belt, 1 - 9 / (input.chart === 'corpulentMorning' || input.chart === 'corpulentDress' ? 13 : 13.5))
    : mix(leg, belt, (seatLine - fork) / (waist - fork));
  // Ankle and foot sizes stay fixed. Knot heights above the fork follow
  // the supplied vertical measurements independently of horizontal scale.
  function height(y: number) {
    if (y <= fork) return (y * leg) / fork;
    if (jacket && y <= seatLine) return mix(leg, seatY, (y - fork) / (seatLine - fork));
    if (jacket && y <= waist) return mix(seatY, belt, (y - seatLine) / (waist - seatLine));
    if (y <= waist) return mix(leg, belt, (y - fork) / (waist - fork));
    if (y <= chest) return mix(belt, top - m.scyeDepth, (y - waist) / (chest - waist));
    if (y <= nape) return top + ((y - nape) * m.scyeDepth) / (nape - chest);
    return top + y - nape;
  }
  function source(y: number) {
    if (y <= leg) return (y * fork) / leg;
    if (jacket && y <= seatY) return mix(fork, seatLine, (y - leg) / (seatY - leg));
    if (jacket && y <= belt) return mix(seatLine, waist, (y - seatY) / (belt - seatY));
    if (y <= belt) return mix(fork, waist, (y - leg) / (belt - leg));
    if (y <= top - m.scyeDepth) return mix(waist, chest, (y - belt) / (top - m.scyeDepth - belt));
    if (y <= top) return nape + ((y - top) * (nape - chest)) / m.scyeDepth;
    return nape + y - top;
  }

  const waistSpan = tailored ? tailoredWaist.depth : 2 * L.waist.b;
  // Fit width at fixed depth by measuring the transformed convex section.
  function fit(y: number, target: number, depth: number) {
    const outline = tailored && y === waist ? tailoredWaist.outline
      : tailored && y === seatLine ? tailoredSeat.outline : section(y);
    let lo = 0.35,
      hi = 2.2;
    for (let i = 0; i < 18; i++) {
      const sx = (lo + hi) / 2;
      const length = perimeter(
        outline.map(([x, z]) => [x * sx, z * depth]),
        true,
      );
      if (length < target) lo = sx;
      else hi = sx;
    }
    if (lo < 0.36 || hi > 2.19) throw Error('Reduce the projection for this girth.');
    return lo;
  }
  // Anchor the seat on its front when adjusting projection. Moving
  // the centre 13 mm forward leaves the front 20–25 mm behind the waist.
  const seatOffset = tailored ? (1.3 / CM) * (m.seat / 38) : 0;
  const seatFront = Math.max(...(tailored ? tailoredSeat.outline : section(seat)).map(p => p[1]));
  const seatScale = tailored ? m.seat / tailoredSeat.girth : hip;
  const seatDepth = seatScale + m.seatShape / (tailored ? tailoredSeat.depth : 2 * L.seat.b);
  const waistDepth = m.waist / (tailored ? tailoredWaist.girth : girth(waist)) + m.abdomen / waistSpan;
  const seatWidth = fit(seatLine, m.seat, seatDepth),
    waistWidth = fit(waist, m.waist, waistDepth);
  const legScales = [1, 1, m.calf / girth(calf), m.knee / girth(knee), m.thigh / girth(thigh), hip];
  // Vary front-to-back depth at fixed chest tape, keeping the rear tangent
  // in place so that the control does not double as a posture adjustment.
  const chestZ = section(chest).map(([, z]) => z);
  const depthChange = m.chestDepth / (Math.max(...chestZ) - Math.min(...chestZ));
  let ribWidth = depthChange ? fit(chest, m.chest, bust + depthChange) - bust : 0;
  const ribShift = -Math.min(...chestZ) * depthChange;
  const pivot = base.centres(blade)[0]!.z;
  const frontWeight = (z: number) => smooth(0.5 + (z - pivot) / 4);
  let backWidth = bust,
    frontWidth = bust;
  const upperWidth = (z: number) => mix(backWidth, frontWidth, frontWeight(z));
  // Change the two blade prominences independently of spine curvature.
  // Taper to zero at the nape, chest, centre back and arm cuts.
  function bladeShift(x: number, z: number, h: number) {
    if (!m.blades || h <= chest || h >= nape || z >= pivot) return 0;
    const d = Math.abs(x);
    return m.blades * smooth(d / 3.5) * smooth((7.5 - d) / 2.8) *
      smooth((pivot - z) / 2) * smooth((h - chest) / (blade - chest)) * smooth((nape - h) / (nape - blade));
  }
  // The original centre hollow is 27 mm deep at the blade level.
  // The three IBV sections measure 9–12 mm (docs/sources/inkreate).
  // Fill inside the taut back tape, leaving its supports and the neck alone.
  const fill = input.chart === 'mtoc' ? (16 / (10 * CM)) * (m.chest / 36) : 0;
  function backFill(x: number, z: number, h: number) {
    if (!fill || z >= pivot || Math.abs(x) >= 3.6 || h >= nape || h <= waist) return 0;
    const t = (h - chest) / (nape - chest);
    return fill * smooth((pivot - z) / 2) * smooth(1 - Math.abs(x) / 3.6) *
      smooth((t + 0.22) / 0.55) * smooth((1 - t) / 0.37);
  }
  function across(path: Point[]) {
    return path.map(([x, z]): Point => [x * upperWidth(z), z * bust - bladeShift(x, z, blade)]);
  }
  for (let i = 0; i < 8; i++) {
    backWidth *= m.acrossBack / perimeter(across(halfBack), false);
    frontWidth *= m.acrossChest / perimeter(across(halfFront), false);
  }
  if ([backWidth, frontWidth].some((k) => !Number.isFinite(k) || k < 0.55 * bust || k > 1.6 * bust))
    throw Error('Check the half widths against the chest.');
  // Stance is the nape displacement relative to the waist. Bend progressively
  // through the thorax and carry its tangent into the neck.
  function bend(y: number) {
    const t = Math.max(0, (y - waist) / (nape - waist));
    return (baseline + m.stance) * (t <= 1 ? t * t : 2 * t - 1);
  }
  let lumbar = 0;
  const rounding = (y: number) =>
    -m.round * smooth((y - waist) / (blade - waist)) * smooth((nape - y) / (nape - blade));
  // All coefficients are in the source frame. Tabulation keeps each solver
  // probe to one interpolation, including at the asymmetrical shoulders.
  const anchor = [1, 1, 1, 1, 1, hip, seatWidth, waistWidth, bust, bust, bust, collar];
  const depths = [...anchor];
  depths[6] = seatDepth;
  depths[7] = waistDepth;
  const shoulderScale = (nape - chest) / m.scyeDepth;
  const shoulder = (shoulderRise + m.slope) * shoulderScale;
  const halfDrop = (m.low * shoulderScale) / 2;
  // The outer shoulder sits roughly 56% of the way from blade to nape
  // on this form. Keep the span positive even at maximum drop.
  const shoulderSpan = 0.56 * (nape - blade);
  const row = (y: number) => {
    let i = 0;
    while (i < knots.length - 2 && y > knots[i + 1]!) i++;
    const t = clamp((y - knots[i]!) / (knots[i + 1]! - knots[i]!));
    // Round the abdomen into the seat and ribs without a ridge at the belt.
    const blend = (input.chart === 'corpulent' || jacket) && y >= seatLine && y <= chest ? smooth(t) : t;
    const at = (v: number[]) => mix(v[i]!, v[i + 1]!, blend);
    const centre = base.centres(y).at(-1)!;
    const upper = smooth((y - chest) / (blade - chest)) * smooth((nape - y) / (nape - blade));
    const spine = smooth((y - waist) / (nape - waist));
    const rear = smooth((y - fork) / (seatLine - fork)) * smooth((waist - y) / (waist - seatLine));
    const lower = smooth((y - seatLine) / (waist - seatLine)) * smooth((chest - y) / (chest - waist));
    const ribs = smooth((y - waist) / (chest - waist)) * smooth((blade - y) / (blade - chest));
    // Ease the sharp return above the lumbar hollow. Carry the section
    // forward between the two girth tapes without changing its perimeter.
    const lumbarArc = input.chart === 'mtoc' && y > waist && y < chest
      ? (1 / CM) * (m.naturalWaist / 16.5) * Math.sin(Math.PI * (y - waist) / (chest - waist)) ** 2
      : 0;
    // The source buttocks project another 5.5 mm below the MTOC tape.
    // Taper depth from the front, keeping the tape and fork fixed. An
    // 8 mm reduction at mid-rise lets the back recede into the thighs.
    const below = tailored ? clamp((seatLine - y) / (seatLine - fork)) : 0;
    const trim = (0.8 / CM) * (m.seat / 38) * 4 * below * (1 - below) / tailoredSeat.depth;
    const shift =
      lumbarArc +
      ribShift * ribs +
      bend(y) +
      balance * spine +
      m.forward * smooth((y - blade) / (neck - blade)) +
      rounding(y) -
      rear * seatFront * (seatDepth - seatScale) +
      rear * seatOffset +
      trim * seatFront +
      lower * (lumbar + m.abdomen / 2);
    const dx = m.bow * smooth((y - 9) / (knee - 9)) * smooth((fork - y) / (fork - knee));
    // Carry the width up to the underarm, then taper it away before
    // the half-back and half-chest tapes at blade height.
    const widthWeight = smooth((y - waist) / (chest - waist)) * smooth((blade - y) / ((blade - chest) / 3));
    // Remove the old low hip bulge below the new seat line, blending
    // back into the original legs at the fork.
    const underSeat = tailored && y > fork && y < seatLine
      ? 0.025 * hip * Math.sin(Math.PI * Math.sqrt((seatLine - y) / (seatLine - fork))) ** 2
      : 0;
    const sx = at(anchor) + ribWidth * widthWeight - underSeat,
      sz = at(depths) + depthChange * ribs - trim;
    const legScale = y < fork ? at(legScales) : sx;
    // Keep each leg's medial edge away from the other as girth changes.
    const span = y < fork ? mix(1, hip, smooth((y - 9) / (fork - 9))) : sx;
    const xShift =
      y < fork ? Math.max(-1.25 * smooth((thigh - y) / (thigh - knee)), centre.x * (span - legScale) + dx) : 0;
    const dz = y < fork ? centre.z * (span - legScale) : shift;
    return [
      legScale,
      y < fork ? legScale : sz,
      dz,
      upper,
      xShift,
      centre.x * legScale + xShift,
      centre.z * (y < fork ? legScale : sz) + dz,
      tailored ? lower : 0,
      centre.z,
      tailored ? rear : 0,
    ];
  };
  const rows: number[][] = [];
  const density = 24;
  function rebuild() {
    for (let i = 0; i <= Math.ceil((neck + 3) * density); i++) rows[i] = row(i / density);
  }
  rebuild();
  const index = (y: number) => Math.max(0, Math.min(rows.length - 1.001, y * density));
  function centres(y: number) {
    const h = source(y),
      r = index(h),
      i = Math.floor(r);
    const z = mix(rows[i]![6]!, rows[i + 1]![6]!, r - i);
    if (h >= fork) return [{ x: 0, z }];
    const x = mix(rows[i]![5]!, rows[i + 1]![5]!, r - i);
    return [
      { x: -x, z },
      { x, z },
    ];
  }
  // Fill the rear edge of the arm cut between the half-back and
  // chest tapes. Keep both levels, the spine and the front unchanged.
  const unit = m.chest / 36;
  // The blade tape is halfway down the scye. Move only the start of
  // the lower taper, leaving the amplitude and both tape levels fixed.
  const rearTaper = 0.55 - 2 * m.rearExtension / m.scyeDepth;
  function rearShift(x: number, h: number, dz: number) {
    if (!m.rearWidth || h <= chest || h >= blade) return 0;
    const t = (blade - h) / (blade - chest);
    return m.rearWidth * smooth(t / 0.4) * smooth((1 - t) / rearTaper) *
      smooth((0.65 - dz / unit) / 2.8) * smooth((x - 3 * unit) / (2.8 * unit + m.rearWidth));
  }
  // Two rounded prominences on the front only. Fade into the rib cage
  // below the bust and into the fixed half-chest tape above it.
  const women = input.chart === 'women';
  function bustProjection(x: number, h: number) {
    const u = (Math.abs(x) / unit - 3.2) / 3.65;
    const v = (h - chest) / (h < chest ? 4 : blade - chest);
    return 1.7 * unit * Math.max(0, 1 - u * u - v * v) ** 2;
  }
  function distance({ x, y, z }: Vec3) {
    const h = source(y),
      r = index(h),
      i = Math.floor(r);
    const a = rows[i]!,
      b = rows[i + 1]!,
      t = r - i;
    const sz = mix(a[1]!, b[1]!, t);
    // Translate the outer shoulder above the fixed blade tape. Take
    // the height in the untilted shoulder frame so narrowing and pitch
    // still reach the tip when the shoulder is lowered.
    const drop = shoulder + Math.sign(x) * halfDrop;
    const tip = h > blade && (m.shoulderWidth || m.shoulderPitch)
      ? smooth((Math.abs(x) / bust - 3) / 3.5) *
        smooth((h - blade) / ((shoulderSpan + drop) * 0.75)) *
        smooth((neck - h) / 2)
      : 0;
    let localZ = (z - mix(a[2]!, b[2]!, t) - tip * m.shoulderPitch) / sz;
    if (women && h > chest - 4 && h < blade && localZ > 0)
      localZ -= bustProjection(x, h) * smooth(localZ / 4) / sz;
    const sx = mix(a[0]!, b[0]!, t) + mix(a[3]!, b[3]!, t) * (upperWidth(localZ) - bust);
    const lateral = mix(a[4]!, b[4]!, t);
    if (m.rearWidth) x -= Math.sign(x) * rearShift(Math.abs(x), h, z - mix(a[6]!, b[6]!, t));
    const localX = (x - Math.max(-1, Math.min(1, x * 2)) * lateral - Math.sign(x) * tip * m.shoulderWidth) / sx;
    if (tailored && h > fork && h < chest) {
      const centre = mix(a[8]!, b[8]!, t);
      const radialZ = localZ - centre + backFill(localX, localZ, h) / sz;
      const scale = torsoScale(localX, radialZ, mix(a[7]!, b[7]!, t), mix(a[9]!, b[9]!, t));
      return base.distance({ x: localX / scale, y: h, z: centre + radialZ / scale }) *
        Math.sqrt(sx * sz) * scale;
    }
    // Invert the vertical stretch from the fixed half-width tape to the
    // shoulder tip. Evaluating the lift at the destination height instead
    // would attenuate a lowered shoulder and exaggerate a raised one.
    const offset = smooth((Math.abs(localX) - 3) / 4) * drop;
    const lift = offset * clamp((h - blade) / (shoulderSpan + offset));
    const backZ = localZ + (bladeShift(localX, localZ, h) + backFill(localX, localZ, h)) / sz;
    return base.distance({ x: localX, y: h - lift, z: backZ }) * Math.sqrt(sx * sz);
  }
  const surface = { centres, distance };
  // Fit the tape over both bust points, bridging the centre hollow.
  if (women) {
    for (let i = 0; i < 4; i++) {
      const measured = perimeter(ring(surface, height(chest), 240), true);
      ribWidth += (m.chest - measured) / (4 * L.chest.a);
      rebuild();
    }
  }
  // Plumb line at the blades, then solve the curved back length. Moving
  // the waist in z does not change its tape circumference.
  const rearAt = (h: number) => Math.min(...ring(surface, height(h), 80).map((p) => p[1]));
  // A fixed blade-to-waist gap would drag the pelvis with the shoulders.
  // Calibrate the default on the unbent trunk. A measured gap takes priority.
  let rear = Infinity,
    neutralRear = Infinity;
  for (let h = chest; h <= nape; h += 0.25) {
    const z = rearAt(h);
    rear = Math.min(rear, z);
    neutralRear = Math.min(neutralRear, z - bend(h) - rounding(h));
  }
  // Hold the pelvis fixed when the blade projects further from the spine.
  // Reference the original rear tangent at each section for the lumbar shift.
  if (m.blades) {
    const amount = m.blades;
    m.blades = 0;
    neutralRear = Infinity;
    for (let h = chest; h <= nape; h += 0.25)
      neutralRear = Math.min(neutralRear, rearAt(h) - bend(h) - rounding(h));
    m.blades = amount;
  }
  const naturalGap = 5 / CM + neutralRear - rear;
  // The 36″ lounge stance measured 1.38258″ before the balance adjustment.
  // Apply the difference so a blank field still follows posture and blades.
  if (input.hollow === undefined) m.hollow = tailored ? m.hollow + (naturalGap - 1.38258) : naturalGap;
  if (m.hollow !== naturalGap) {
    // Move the back alone. Refit width at the new depth to keep the waist
    // tape fixed, leaving front projection under the abdomen control.
    depths[7] = waistDepth + (naturalGap - m.hollow) / waistSpan;
    anchor[7] = fit(waist, m.waist, depths[7]!);
    rebuild();
  }
  lumbar = rear + m.hollow - rearAt(waist);
  rebuild();
  for (let i = 0; i < 4; i++) top += m.naturalWaist - perimeter(backChain(surface, belt, top), false);
  if (top - belt < m.scyeDepth + 2) throw Error('Back length is too short for this posture.');
  const chain = backChain(surface, belt, top);
  const tapes: Tape[] = [];
  function level(h: number, label?: string): Level {
    const y = height(h),
      points = ring(surface, y, 240);
    const x = points.map((p) => p[0]),
      z = points.map((p) => p[1]);
    const girth = perimeter(points, true);
    if (label) tapes.push({ label, closed: true, length: girth * CM, path: points.map(([x, z]) => ({ x, y, z })) });
    return {
      y,
      girth,
      a: (Math.max(...x) - Math.min(...x)) / 2,
      b: (Math.max(...z) - Math.min(...z)) / 2,
      z: (Math.max(...z) + Math.min(...z)) / 2,
    };
  }
  const chestLevel = level(chest, 'chest'),
    waistLevel = level(waist, 'waist'),
    seatLevel = level(seatLine, 'seat');
  level(neck, 'neck');
  for (const [h, label] of [
    [thigh, 'thigh'],
    [knee, 'knee'],
    [calf, 'calf'],
  ] as const)
    level(h, label);
  tapes.push({
    label: 'natural waist',
    closed: false,
    length: perimeter(chain, false) * CM,
    path: chain.map(([y, z]) => ({ x: 0, y, z })),
  });
  for (const [path, label] of [
    [halfBack, 'half back'],
    [halfFront, 'half chest'],
  ] as const) {
    const points = across(path);
    const y = height(blade),
      shift = centres(y)[0]!.z - pivot * bust;
    tapes.push({
      label,
      closed: false,
      length: perimeter(points, false) * CM,
      path: points.map(([x, z]) => ({ x, y, z: z + shift })),
    });
  }
  for (const [i, key] of (
    ['chest', 'waist', 'seat', 'neck', 'thigh', 'knee', 'calf', 'naturalWaist', 'acrossBack', 'acrossChest'] as const
  ).entries()) {
    const actual = tapes[i]!.length / CM;
    if (!Number.isFinite(actual) || Math.abs(actual - m[key]) > 0.1)
      throw Error('Cannot fit ' + figureFields[key][0] + ' within 0.1 inch. Check related measurements.');
  }
  // Map a cached bare source mesh through the same transforms inverted by
  // distance(). Only used while dragging. The final surface is resampled.
  function previewPositions(source: Float32Array) {
    const out = new Float32Array(source.length);
    for (let i = 0; i < source.length; i += 3) {
      const x = source[i]!, y = source[i + 1]!, z = source[i + 2]!;
      const side = Math.sign(x);
      const drop = shoulder + side * halfDrop;
      const h = y + smooth((Math.abs(x) - 3) / 4) * drop * clamp((y - blade) / shoulderSpan);
      const [sx, sz, dz, upper, shift, , centreZ, weight, centre, rearWeight] = row(h);
      if (weight || rearWeight) {
        const scale = torsoScale(x, z - centre!, weight!, rearWeight!);
        out[i] = x * scale * sx!;
        out[i + 1] = height(h);
        out[i + 2] = centreZ! + (z - centre!) * scale * sz! - backFill(x * scale, z, h);
        continue;
      }
      const baseX = x * (sx! + upper! * (upperWidth(z) - bust));
      let move = 0;
      if (h > blade) {
        const weight = smooth((h - blade) / ((shoulderSpan + drop) * 0.75)) * smooth((neck - h) / 2);
        for (let j = 0; j < 3; j++)
          move = weight * smooth((Math.abs(baseX + side * move * m.shoulderWidth) / bust - 3) / 3.5);
      }
      out[i] = baseX + side * (shift! + move * m.shoulderWidth);
      out[i + 1] = height(h);
      out[i + 2] = z * sz! + dz! + move * m.shoulderPitch - bladeShift(x, z, h) - backFill(x, z, h);
      if (women && h > chest - 4 && h < blade && z > 0) {
        const projection = bustProjection(baseX, h);
        let shiftZ = 0;
        for (let j = 0; j < 8; j++) shiftZ = projection * smooth((z + shiftZ / sz!) / 4);
        out[i + 2] = out[i + 2]! + shiftZ;
      }
      if (m.rearWidth && h > chest && h < blade) {
        // Invert the same monotone map for the live bare surface.
        const u = Math.abs(out[i]!);
        let lo = u, hi = u + m.rearWidth;
        for (let j = 0; j < 14; j++) {
          const mid = (lo + hi) / 2;
          if (mid - rearShift(mid, h, out[i + 2]! - centreZ!) < u) lo = mid;
          else hi = mid;
        }
        out[i] = side * lo;
      }
    }
    return out;
  }
  const form: Form = {
    shoulderLevel: side => height(blade + (shoulderSpan + shoulder + side * halfDrop) * (4 / 9) / 0.56),
    levels: {
      chest: chestLevel,
      armpit: chestLevel,
      waist: waistLevel,
      seat: seatLevel,
      nape: level(nape),
      neckTop: { ...level(neck), y: height(L.neckTop.y) },
      fork: { ...L.fork, y: leg, z: L.fork.z * hip, a: L.fork.a * hip, b: L.fork.b * hip, girth: L.fork.girth * hip },
    },
    thigh: { x: centres(height(fork - 0.8))[1]!.x, r: base.thigh.r * hip },
    stretch: {
      his: [0, fork * CM, seatLine * CM, waist * CM, chest * CM, nape * CM],
      form: [0, leg, seatY, belt, top - m.scyeDepth, top],
      at: [0],
      scale: [1 / CM],
    },
    centres,
    distance,
    closest: closestOn(distance),
  };
  const last = chain.at(-1)!;
  const marks = [
    { label: 'nape', at: { x: 0, y: top, z: last[1] } },
    { label: 'crotch', at: { x: 0, y: leg, z: form.levels.fork.z } },
  ];
  return { form, tapes, marks, values: m, previewPositions };
}

export function dressFigure(form: Form, settings: FormSettings) {
  if (typeof settings !== 'object' || !('pads' in settings) || !settings.pads) return form;
  // Sample each shoulder independently. The stock pad builder finds
  // the positive-x rim and mirrors it, which assumes level shoulders.
  const at = (form.levels.armpit.y + form.levels.nape.y) / 2;
  const z = form.centres(at)[0]!.z;
  const left = withShoulderPads(form, settings.pads, z);
  const right = withShoulderPads({ ...form, distance: (p) => form.distance({ ...p, x: -p.x }) }, settings.pads, z);
  const distance = (p: Vec3) => (p.x >= 0 ? left.distance(p) : right.distance({ ...p, x: -p.x }));
  return { ...form, unpadded: form, distance, closest: closestOn(distance) };
}

let bookFigure: ReturnType<typeof customFigure> | undefined;
export function mtocStandard() {
  return (bookFigure ??= customFigure({ chart: 'mtoc', chest: 36 }));
}

export function draftLandmarks(chart: DraftFigure) {
  const { marks, tapes } = draftFigure(chart);
  return { marks, tapes };
}

const draftFigures = new Map<DraftFigure, ReturnType<typeof customFigure>>();
export function draftFigure(chart: DraftFigure) {
  if (!draftFigures.has(chart)) draftFigures.set(chart, customFigure({ chart }));
  return draftFigures.get(chart)!;
}

export function formFromSettings(settings: FormSettings, tuning?: SeamTuning): Form {
  if (settings === 'plain') return formForHim();
  if (typeof settings === 'string') return draftFigure(settings).form;
  if ('pads' in settings)
    return settings.chart === 'mtoc'
      ? dressFigure(mtocStandard().form, settings)
      : withShoulderPads(formForHim(), settings.pads);
  return formForTrousers(settings.measures, 0, tuning, settings.bandOver, HIS_FIGURE);
}
