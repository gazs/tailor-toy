/**
 * The dress form a draft is hung on: a real man's body, stretched to the draft's measures.
 *
 * The man is MakeHuman’s young man (CC0), baked by `scripts/male-form.py` and fitted to the
 * Revised Table’s 36-inch column by `scripts/calibrate-form.py` in
 * `male/`: a signed distance on a 1 cm grid (to the millimetre, held at 12.7 cm), his arms cut off at the shoulder joint and his
 * neck stopped short of the head, as a dress form is; and a table of his sections, every
 * half centimetre of height, as a tape would take them (convex hull girth), with his
 * landmark heights (the table's girths are sampled at grid edges; the form is scaled by the grid's own,
 * `hisGirth`). His shape is his own: the flat front, the hollow of the back, the seat
 * standing behind the waist, the legs apart as he stands.
 *
 * Stretched to the measures in two ways, and only these:
 *
 * - **Heights**, piecewise linear through the floor, the crotch (to the fork), the natural
 *   waist (to the draft's waist) and the nape.
 * - **Across**, at each height his width and depth scaled together about his centre line,
 *   so his girth is the measure at the seat (where his hip is widest), the waist and the chest; between them the
 *   scale runs linearly with height, below the seat it is the seat's and above the chest
 *   the chest's.
 *
 * Drafted to his own measures (`hisMullerMeasures`, `HIS_FIGURE`) the stretch is none, and
 * the form is simply him.
 *
 * Distance is his, scaled by the across-scale at that height: exact in where the surface is,
 * within the two scales' ratio (a few per cent) in how far off it a point is, which the
 * contact never reads beyond a few millimetres.
 *
 * Frame: **inches**, y up, origin on the floor, z forward, x to the figure's left. Müller
 * measures (cm) are converted at the builder.
 */

import { CM_PER_IN } from '../units';
import type { SeamFigure, SeamTuning } from '../draft/figures';
import { tuned } from '../draft/figures';
import type { Measures } from '../draft/measures';
import type { MullerJacketMeasures, MullerMeasures, MullerWaistcoatMeasures } from '../draft/mullerMeasures';
import { proportionAt } from '../draft/proportions';
import { SIZE_CHARTS, suggestFromChart } from '../draft/sizeCharts';
import type { WaistcoatMeasures } from '../draft/waistcoatMeasures';
import { JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../draft/jacketMeasures';
import man from './male/form.json';
import { shoeSection } from './shoeLast';
import sdfBase64 from './male/sdf';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type LevelName = 'fork' | 'seat' | 'waist' | 'chest' | 'armpit' | 'nape' | 'neckTop';

export interface Level {
  /** Height above the floor. */
  readonly y: number;
  /** The tape's girth at that height: round the section's convex hull. */
  readonly girth: number;
  /** Half-width (x) and half-depth (z) of the section, and its centre front to back. */
  readonly a: number;
  readonly b: number;
  readonly z: number;
}

/** The man stretched: his heights to the form's, and the across-scale at his heights. */
export interface Stretch {
  /** His heights (cm) and the form's (in), the knots of a piecewise-linear map. */
  readonly his: readonly number[];
  readonly form: readonly number[];
  /** His heights (cm) and the across-scale there (in per cm). */
  readonly at: readonly number[];
  readonly scale: readonly number[];
}

export interface Form {
  /** Height of the shoulder reference section on each side of a custom figure. */
  shoulderLevel?(side: number): number;
  /** Skin below the shoulder pads, when this is a padded collision surface. */
  readonly unpadded?: Form;
  readonly levels: Readonly<Record<LevelName, Level>>;
  /** One thigh just under the crotch, at |x|: its centre and the radius of its girth. */
  readonly thigh: { readonly x: number; readonly r: number };
  readonly stretch: Stretch;
  /** The centre of each section at height y: the torso's, or below the crotch each leg's. */
  centres(y: number): { x: number; z: number }[];
  /** Signed distance in inches, negative inside. */
  distance(p: Vec3): number;
  /**
   * The distance, the unit outward normal (the distance's gradient at `p`) and the closest
   * point on the form: within ¼in of the surface, on it to a twentieth of an inch.
   */
  closest(p: Vec3): { distance: number; point: Vec3; normal: Vec3 };
}

/** Compare the same cut on a wider or narrower MakeHuman form.
 * Heights stay fixed. Scale both horizontal axes, including any pads. */
export function scaleGirth(form: Form, scale: number): Form {
  if (scale === 1) return form;
  const local = ({ x, y, z }: Vec3) => ({ x: x / scale, y, z: z / scale });
  const levels = { ...form.levels };
  for (const key of Object.keys(levels) as LevelName[]) {
    const { girth, a, b, y, z } = levels[key];
    levels[key] = { y, girth: girth * scale, a: a * scale, b: b * scale, z: z * scale };
  }
  return {
    levels,
    ...(form.unpadded && { unpadded: scaleGirth(form.unpadded, scale) }),
    thigh: { x: form.thigh.x * scale, r: form.thigh.r * scale },
    stretch: { ...form.stretch, scale: form.stretch.scale.map((k) => k * scale) },
    centres: (y) => form.centres(y).map(({ x, z }) => ({ x: x * scale, z: z * scale })),
    distance: (p) => form.distance(local(p)) * scale,
    closest(p) {
      const { distance, normal, point } = form.closest(local(p));
      const length = Math.hypot(normal.x, normal.y * scale, normal.z) || 1;
      return {
        distance: distance * scale,
        normal: { x: normal.x / length, y: normal.y * scale / length, z: normal.z / length },
        point: { x: point.x * scale, y: point.y, z: point.z * scale },
      };
    },
  };
}

// ---------------------------------------------------------------------------
// THE GUESSES
// ---------------------------------------------------------------------------

export const HEM_HEIGHT: SeamFigure = {
  key: 'hemHeight', label: 'hem above floor', value: 1, min: 0, max: 2, step: 0.125, unit: 'in', basis: 'guessed',
  why: 'The leg and side lengths end at the hem, which rests on a shoe about an inch off the floor.',
};

export const FORM_FIGURES: readonly SeamFigure[] = [HEM_HEIGHT];

// ---------------------------------------------------------------------------
// THE MAN
// ---------------------------------------------------------------------------

interface Section { girth: number; halfWidth: number; halfDepth: number; x: number; z: number }
const SECTIONS = man.sections as { y: number; torso?: Section; leg?: Section }[];
const TORSO = SECTIONS.filter((s) => s.torso !== undefined).map((s) => ({ y: s.y, ...s.torso! }));
const LEG = SECTIONS.filter((s) => s.leg !== undefined).map((s) => ({ y: s.y, ...s.leg! }));
const HIS = man.levels;

/** His grid, cm: x fastest, then y, then z. */
export const GRID = (() => {
  const raw = atob(sdfBase64);
  const values = new Float32Array(raw.length);
  // Sign-extend each byte directly into the scaled grid, avoiding an intermediate Int8Array.
  for (let i = 0; i < raw.length; i++) values[i] = ((raw.charCodeAt(i) << 24) >> 24) * man.grid.scale;
  const [nx, ny, nz] = man.grid.size as [number, number, number];
  if (values.length !== nx * ny * nz) throw new Error(`male/sdf.ts: ${values.length} values for a ${nx}×${ny}×${nz} grid`);
  const origin = man.grid.origin as [number, number, number];
  const step = man.grid.step;
  const barefoot = values.slice();
  for (let k = 0; k < nz; k++) {
    const shoeDistance = shoeSection((origin[2] + k * step) / CM_PER_IN);
    for (let j = 0; j < ny && origin[1] + j * step < 16; j++) {
      const y = (origin[1] + j * step) / CM_PER_IN;
      for (let i = 0; i < nx; i++) {
        const x = (origin[0] + i * step) / CM_PER_IN;
        const index = (k * ny + j) * nx + i;
        values[index] = Math.min(values[index]!, shoeDistance(x, y) * CM_PER_IN);
      }
    }
  }
  return { origin, step, nx, ny, nz, values, barefoot };
})();

// Sample bare ankles for display. The viewer adds the detailed shoes separately.
export function barefootDistance({ stretch }: Form, x: number, y: number, z: number) {
  const k = stretch.scale[0]!;
  return hisDistance(x / k, y * stretch.his[1]! / stretch.form[1]!, z / k, GRID.barefoot) * k;
}

// Most probes are interior. Capture the grid geometry once and keep
// clamping and the distance beyond the grid out of the interpolation path.
const { origin: [x0, y0, z0], step, nx, ny, nz } = GRID;
const sy = nx, sz = nx * ny;
function hisDistance(x: number, y: number, z: number, values = GRID.values): number {
  const gx = (x - x0) / step, gy = (y - y0) / step, gz = (z - z0) / step;
  if (gx >= 0 && gx < nx - 1 && gy >= 0 && gy < ny - 1 && gz >= 0 && gz < nz - 1) {
    return interpolateGrid(values, gx, gy, gz, gx | 0, gy | 0, gz | 0);
  }
  return outsideGrid(values, gx, gy, gz);
}

function outsideGrid(values: Float32Array, gx: number, gy: number, gz: number) {
  const cx = Math.min(Math.max(gx, 0), nx - 1);
  const cy = Math.min(Math.max(gy, 0), ny - 1);
  const cz = Math.min(Math.max(gz, 0), nz - 1);
  const outside = Math.hypot(gx - cx, gy - cy, gz - cz) * step;
  const ix = Math.min(Math.floor(cx), nx - 2), iy = Math.min(Math.floor(cy), ny - 2), iz = Math.min(Math.floor(cz), nz - 2);
  return interpolateGrid(values, cx, cy, cz, ix, iy, iz) + outside;
}

function interpolateGrid(values: Float32Array, cx: number, cy: number, cz: number, ix: number, iy: number, iz: number) {
  const fx = cx - ix, fy = cy - iy, fz = cz - iz;
  // Scalar on purpose: this is the solver's form lookup, hundreds of thousands of calls a step.
  const o = (iz * ny + iy) * nx + ix;
  const a00 = values[o]! + (values[o + 1]! - values[o]!) * fx;
  const a10 = values[o + sy]! + (values[o + sy + 1]! - values[o + sy]!) * fx;
  const a01 = values[o + sz]! + (values[o + sz + 1]! - values[o + sz]!) * fx;
  const a11 = values[o + sz + sy]! + (values[o + sz + sy + 1]! - values[o + sz + sy]!) * fx;
  const b0 = a00 + (a10 - a00) * fy, b1 = a01 + (a11 - a01) * fy;
  return b0 + (b1 - b0) * fz;
}

// The unscaled grid is shared by all forms. Bound the cache because a
// custom waistband can request a different measurement height on each edit.
const girths = new Map<number, number>();

/**
 * His torso's girth at height y, cm, as a tape takes it: round the convex hull of the
 * grid's own section, found along rays from the section's centre. The grid's, not the
 * mesh's, so the form's girth is the measure to the grid's own rounding.
 */
function hisGirth(y: number): number {
  const cached = girths.get(y);
  if (cached !== undefined) return cached;
  const girth = perimeter(hisSection(y), true);
  if (girths.size >= 128) girths.clear();
  girths.set(y, girth);
  return girth;
}

/** His section at height y as the tape lies round it: its convex hull, (x, z) cm. */
function hisSection(y: number): [number, number][] {
  const c = interpolateRows(TORSO, y);
  const pts: [number, number][] = [];
  for (let i = 0; i < 360; i++) {
    const t = (2 * Math.PI * i) / 360;
    const dx = Math.cos(t), dz = Math.sin(t);
    const at = (r: number) => hisDistance(r * dx, y, c.z + r * dz);
    let lo = 0;
    while (at(lo + 0.25) < 0) lo += 0.25;
    let hi = lo + 0.25;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (at(mid) < 0) lo = mid;
      else hi = mid;
    }
    pts.push([lo * dx, c.z + lo * dz]);
  }
  return hull(pts);
}

export function perimeter(points: readonly (readonly [number, number])[], closed: boolean): number {
  let sum = 0;
  for (let i = 1; i < points.length + (closed ? 1 : 0); i++) {
    const [a, b] = [points[i - 1]!, points[i % points.length]!];
    sum += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  return sum;
}

/** Andrew's monotone chain: the points' convex hull, counter-clockwise. */
export function hull(points: readonly [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: readonly number[], a: readonly number[], b: readonly number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const half = (list: readonly [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2]!, h[h.length - 1]!, q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}


/** Where his crotch is on the centre line, cm: the lowest point of the centre plane inside him. */
const CROTCH = (() => {
  for (let y = HIS.crotch - 3; y < HIS.crotch + 3; y += 0.02) {
    for (let z = -10; z <= 10; z += 0.1) if (hisDistance(0, y, z) < 0) return { y, z };
  }
  throw new Error(`male: no crotch on the centre line`);
})();

/**
 * Where his hip is widest, cm: where a hip or seat girth is taken, *"horizontally over the
 * widest part of the hip"* (Müller p. 7). Searched from just above the crotch to below the waist.
 */
const HIP_Y = (() => {
  let best = HIS.seat;
  for (let y = CROTCH.y + 1; y <= HIS.waist - 3; y += 0.5) if (hisGirth(y) > hisGirth(best)) best = y;
  return best;
})();

/** His chest and natural waist (nape to waist), inches: what a trouser form takes off the table otherwise. */
export const HIS_FIGURE = {
  height: man.stature / CM_PER_IN,
  chest: hisGirth(HIS.chest) / CM_PER_IN,
  naturalWaist: (HIS.nape - HIS.waist) / CM_PER_IN,
};

/**
 * Müller's trouser measures taken off him, cm, so a draft cut to them hangs on him unstretched.
 * `bandWidth` is the band's; Wbg is his girth halfway up it, its seam at his natural waist.
 * Side length and inseam end at the top of the sole, `sole` (cm) off the floor. The hem
 * width is style and is passed through.
 */
export function hisMullerMeasures(bandWidth: number, sole: number, hem: number): MullerMeasures {
  const r = (v: number) => Math.round(v * 10) / 10;
  return {
    waistband: r(hisGirth(HIS.waist + bandWidth / 2)),
    hip: r(hisGirth(HIP_Y)),
    hem,
    sideLength: r(HIS.waist - sole),
    inseam: r(CROTCH.y - sole),
  };
}

/**
 * What is between him and the tape for a braces top: the waist *"is taken over the
 * trousers"*, the seat *"held fairly loosely"* (First Course). Guessed: no book gives a figure.
 */
export const CLOTHES_UNDER_TROUSER_TAPES: SeamFigure = {
  key: 'clothesUnderTrouserTapes', label: 'clothes under the trouser tapes', value: 0.5, min: 0, max: 1.5, step: 0.125, unit: 'in', basis: 'guessed',
  why: 'A braces top is measured over the trousers (First Course). Shirt and trouser cloth, about 2mm: 2π × 2mm is ½in of girth, on the waist and the seat.',
};

export const KNEE_FRACTION = man.joints['l-knee'][1]! / CROTCH.y;

/** The garter sits just below the knee. Allow a half inch over the bare leg. */
export function hisPlusFourMeasures(rise: number, tuning?: SeamTuning) {
  const { waist, seat, sideseam, leg } = hisEnglishTrouserMeasures(rise, 0, 0, 0, tuning);
  const girth = interpolateRows(LEG, man.joints['l-knee'][1]! - CM_PER_IN).girth;
  // Measure to the knee joint with ½in for making up. The garter wraps below it.
  const forkToSmall = leg * (1 - KNEE_FRACTION) + 0.5;
  return { waist, seat, sideseam, leg, forkToSmall, small: Math.round(girth / CM_PER_IN * 8) / 8 + 0.5 };
}

/**
 * The English trouser measures taken off him, inches. The waist and seat at his natural waist
 * and widest section, over the clothes (`CLOTHES_UNDER_TROUSER_TAPES`). The side seam from
 * `rise` above his waist, where the draft's top line is, and both lengths to the top of the
 * sole, `sole` cm off the floor.
 */
export function hisEnglishTrouserTapes(rise: number, sole: number, tuning?: SeamTuning) {
  const r = (v: number) => Math.round(v * 8) / 8;
  const over = tuned(CLOTHES_UNDER_TROUSER_TAPES, tuning);
  return {
    waist: r(hisGirth(HIS.waist) / CM_PER_IN + over),
    seat: r(hisGirth(HIP_Y) / CM_PER_IN + over),
    sideseam: r((HIS.waist - sole) / CM_PER_IN + rise),
    leg: r((CROTCH.y - sole) / CM_PER_IN),
  };
}

export function hisEnglishTrouserMeasures(rise: number, sole: number, knee: number, bottom: number, tuning?: SeamTuning): Measures {
  return { ...hisEnglishTrouserTapes(rise, sole, tuning), knee, bottom };
}

/**
 * His length down the centre back from `top` to `bottom` (cm heights), as a tape laid down
 * the spine takes it: on the skin over the blades, bridging the hollow of the back (the
 * envelope of his centre-line section on the back side).
 */
function hisBackLength(bottom: number, top: number): number {
  return perimeter(hisBackChain(bottom, top), false);
}

/** The tape down his centre back from `top` to `bottom`: (y, z) cm, bottom first. */
function hisBackChain(bottom: number, top: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let y = bottom; ; y = Math.min(top, y + 0.25)) {
    const c = interpolateRows(TORSO, y).z;
    let z = c;
    while (hisDistance(0, y, z - 0.05) < 0) z -= 0.05;
    pts.push([y, z]);
    if (y === top) break;
  }
  // The lower convex chain in (y, z): the envelope furthest back.
  const chain: [number, number][] = [];
  for (const q of pts) {
    while (chain.length >= 2) {
      const [o, a] = [chain[chain.length - 2]!, chain[chain.length - 1]!];
      if ((a[0] - o[0]) * (q[1] - o[1]) - (a[1] - o[1]) * (q[0] - o[0]) <= 0) chain.pop();
      else break;
    }
    chain.push(q);
  }
  return chain;
}

/**
 * What the shirt, the trouser top and the waistcoat put between him and the tape: MTOC takes
 * the chest and waist *"under the coat"* (p. 46), and Fig. 7 (p. 45) draws both tapes over
 * the waistcoat. The form is bare, so the clothes go on the measure. Girth added is 2π × the
 * thickness. Guessed: the book gives no figure for it.
 */
export const CLOTHES_AT_CHEST: SeamFigure = {
  key: 'clothesAtChest', label: 'clothes under the chest tape', value: 0.375, min: 0, max: 1, step: 0.125, unit: 'in', basis: 'guessed',
  why: 'Taken over the waistcoat (MTOC p. 46, Fig. 7). Shirt and waistcoat, cloth and lining, about 1½mm: 2π × 1½mm is ⅜in of girth.',
};

export const CLOTHES_AT_WAIST: SeamFigure = {
  key: 'clothesAtWaist', label: 'clothes under the waist tape', value: 1.25, min: 0, max: 2.5, step: 0.125, unit: 'in', basis: 'guessed',
  why: 'Taken over the waistcoat, at the natural waist where the trousers are braced (MTOC p. 46, Fig. 7). Shirt tucked in, the trouser band with its canvas and curtain, and the waistcoat, about 5mm: 2π × 5mm is 1¼in of girth.',
};

/**
 * MTOC's waistcoat measures taken off him, inches (pp. 45–47).
 *
 * - **Chest**: *"close under the arms and over the shoulder-blades"*, level (Fig. 5's 10–10
 *   is at A, the depth of scye). Taken at the underarm level, nine inches below the nape on the
 *   calibrated form.
 * - **Waist**: *"taken in much the same way"*, at 11 on Fig. 5, level with 0, the natural
 *   waist: his hollowest section, which is also where his back is hollowest.
 * - **Natural waist**: nape to waist down the back, *"in the hollowest part of the figure"*.
 *
 * Both girths have the clothes added (`CLOTHES_AT_CHEST`, `CLOTHES_AT_WAIST`). The opening
 * and the length are style, and are passed through.
 */
export function hisWaistcoatMeasures(opening: number, length: number, tuning?: SeamTuning): WaistcoatMeasures {
  const r = (v: number) => Math.round(v * 8) / 8;
  return {
    chest: r(hisGirth(HIS.armpit) / CM_PER_IN + tuned(CLOTHES_AT_CHEST, tuning)),
    waist: r(hisGirth(HIS.waist) / CM_PER_IN + tuned(CLOTHES_AT_WAIST, tuning)),
    naturalWaist: r(hisBackLength(HIS.waist, HIS.nape) / CM_PER_IN),
    opening,
    length,
  };
}

/** MTOC Diagram 15, point 13: halfway down the scye. The arm has
 * been cut off, so approximate the posterior arm fold by the rear edge
 * of the cut face (within 2 mm of its lateral extreme). The tape bridges
 * the spinal hollow between the blades, starting at the midline. */
export function hisAcrossBackTape(): Tape {
  const y = (HIS.nape + HIS.armpit) / 2;
  const section = hisSection(y);
  const right = Math.max(...section.map(([x]) => x));
  const rear = section.slice(0, section.findIndex(([x]) => x >= right - 0.2) + 1);
  const i = rear.findIndex(([x]) => x >= 0);
  const [x0, z0] = rear[i - 1]!;
  const [x1, z1] = rear[i]!;
  const path: [number, number][] = [[0, z0 - x0 * (z1 - z0) / (x1 - x0)], ...rear.slice(i)];
  return { label: 'across back', length: perimeter(path, false), path: path.map(([x, z]) => inches(x, y, z)), closed: false };
}

/**
 * MTOC's jacket measures taken off him, inches (p. 95): the chest, waist and natural waist as
 * `hisWaistcoatMeasures` takes them, over the waistcoat, and the seat as the trousers take it,
 * over them. The full length is style, the book's.
 *
 * The two sleeve lengths still use the example graded by the table since the form has no arms.
 */
export function hisJacketMeasures(tuning?: SeamTuning): JacketMeasures {
  const r = (v: number) => Math.round(v * 8) / 8;
  const { chest, waist, naturalWaist } = hisWaistcoatMeasures(0, 0, tuning);
  const ex = JACKET_EXAMPLE_MEASURES;
  const byTable = (example: number) => r((example * proportionAt('sleeveLength', chest)) / proportionAt('sleeveLength', ex.chest));
  return {
    chest,
    waist,
    naturalWaist,
    seat: r(hisGirth(HIP_Y) / CM_PER_IN + tuned(CLOTHES_UNDER_TROUSER_TAPES, tuning)),
    fullLength: ex.fullLength,
    xBack: r(hisAcrossBackTape().length / CM_PER_IN),
    toElbow: byTable(ex.toElbow),
    toCuff: byTable(ex.toCuff),
  };
}

/**
 * Müller's waistcoat measures taken off him, cm (p. 7). Taken *"over the clothes"* with the
 * tape *"snug around the body to make up for that"*, so nothing is added for them.
 *
 * - **Body height**: *"from the highest point of the head to the sole of the foot"*: his stature.
 * - **Chest girth**: *"horizontally over the fullest part of the chest (bust points)"*: his
 *   chest level.
 * - **Waist girth**: *"horizontally in the waist indentation above the hip bone"*: his
 *   hollowest section.
 * - **Back waist length**: measured per p. 9, approximated with a centre-back
 *   tape instead of deriving it from stature.
 */
export function hisMullerWaistcoatMeasures(): MullerWaistcoatMeasures {
  const r = (v: number) => Math.round(v * 10) / 10;
  return {
    bodyHeight: r(man.stature),
    chest: r(hisGirth(HIS.chest)),
    waist: r(hisGirth(HIS.waist)),
    backWaistLength: r(hisBackLength(HIS.waist, HIS.nape)),
  };
}

/**
 * Müller's jacket measures taken off him, cm (p. 7), as `hisMullerWaistcoatMeasures` takes
 * them, and the hip as `hisMullerMeasures`. The sleeve length is passed through: the body
 * does not use it.
 */
export function hisMullerJacketMeasures(sleeveLength: number): MullerJacketMeasures {
  const r = (v: number) => Math.round(v * 10) / 10;
  return { bodyHeight: r(man.stature), chest: r(hisGirth(HIS.chest)), waist: r(hisGirth(HIS.waist)), hip: r(hisGirth(HIP_Y)), sleeveLength };
}

// ---------------------------------------------------------------------------
// WHERE THE TAPE WENT: each measure taken off him as a path, for the Drape page to draw
// ---------------------------------------------------------------------------

/** A measure as the tape lay on him: its length, cm, and its path, inches in the form's frame. */
export interface Tape {
  readonly label: string;
  readonly length: number;
  readonly path: readonly Vec3[];
  readonly closed: boolean;
}

/** A point on him a measure starts or ends at, inches in the form's frame. */
export interface Mark {
  readonly label: string;
  readonly at: Vec3;
}

const inches = (x: number, y: number, z: number): Vec3 => ({ x: x / CM_PER_IN, y: y / CM_PER_IN, z: z / CM_PER_IN });

function girthTape(label: string, y: number): Tape {
  const h = hisSection(y);
  return { label, length: perimeter(h, true), path: h.map(([x, z]) => inches(x, y, z)), closed: true };
}

function backTape(label: string, bottom: number, top: number): Tape {
  const chain = hisBackChain(bottom, top);
  return { label, length: perimeter(chain, false), path: chain.map(([y, z]) => inches(0, y, z)), closed: false };
}

/** A height taken plumb, as a rule stood beside him at (x, z) cm. */
function plumbTape(label: string, x: number, z: number, bottom: number, top: number): Tape {
  return { label, length: top - bottom, path: [inches(x, bottom, z), inches(x, top, z)], closed: false };
}

/** His nape on the skin of his centre back. */
function napeMark(): Mark {
  let z = interpolateRows(TORSO, HIS.nape).z;
  while (hisDistance(0, HIS.nape, z - 0.05) < 0) z -= 0.05;
  return { label: 'nape', at: inches(0, HIS.nape, z) };
}

/** Reference measurements on the displayed figure, without clothing or drafting allowances. */
export function formLandmarks(form: Form, family: 'torso' | 'trousers' | 'skirt'): { tapes: Tape[]; marks: Mark[] } {
  const { levels, stretch } = form;
  const across = (y: number) => linear(stretch.at, stretch.scale, y, false);
  const ring = (label: 'chest' | 'waist' | 'seat', height: number): Tape => {
    const { y, girth } = levels[label];
    const k = across(height);
    const path = hisSection(height).map(([x, z]) => ({ x: x * k, y, z: z * k }));
    return { label, path, length: girth * CM_PER_IN, closed: true };
  };
  const tapes = [ring('waist', HIS.waist), ring('seat', HIP_Y)];
  if (family === 'skirt') return { tapes, marks: [] };
  if (family === 'trousers') {
    const { y, z } = levels.fork;
    return { tapes, marks: [{ label: 'crotch', at: { x: 0, y, z } }] };
  }
  tapes.unshift(ring('chest', HIS.chest));
  const z = napeMark().at.z * CM_PER_IN * across(HIS.nape);
  return { tapes, marks: [{ label: 'nape', at: { x: 0, y: levels.nape.y, z } }] };
}

/** Where `hisMullerWaistcoatMeasures` took each measure. */
export function hisMullerWaistcoatTapes(): { tapes: Tape[]; marks: Mark[] } {
  return {
    tapes: [
      plumbTape('Bh', 30, 0, 0, man.stature),
      girthTape('Cg', HIS.chest),
      girthTape('Wg', HIS.waist),
      backTape('Bwl', HIS.waist, HIS.nape),
    ],
    marks: [napeMark()],
  };
}

/** Where `hisWaistcoatMeasures` took each measure, on the skin: the clothes are added to the girths after. */
export function hisWaistcoatTapes(): { tapes: Tape[]; marks: Mark[] } {
  return {
    tapes: [girthTape('chest, before clothes', HIS.armpit), girthTape('waist, before clothes', HIS.waist), backTape('natural waist', HIS.waist, HIS.nape)],
    marks: [napeMark()],
  };
}

export function hisJacketTapes(): { tapes: Tape[]; marks: Mark[] } {
  const { tapes, marks } = hisWaistcoatTapes();
  return { tapes: [...tapes, girthTape('seat, before clothes', HIP_Y), hisAcrossBackTape()], marks };
}

/** Where `hisMullerMeasures` took each measure: the side length down his side, the inseam from his crotch. */
export function hisMullerTapes(bandWidth: number, sole: number): { tapes: Tape[]; marks: Mark[] } {
  // Beside him at his widest, the hip: a rule stood at his side.
  const side = interpolateRows(TORSO, HIP_Y);
  return {
    tapes: [
      girthTape('Wbg', HIS.waist + bandWidth / 2),
      girthTape('Hg', HIP_Y),
      plumbTape('Sl', side.halfWidth + 1, side.z, sole, HIS.waist),
      plumbTape('Is', 0, CROTCH.z, sole, CROTCH.y),
    ],
    marks: [{ label: 'crotch', at: inches(0, CROTCH.y, CROTCH.z) }],
  };
}

// Only the settings are needed to reconstruct a garment's form in the
// standalone viewer and solver worker. The distance functions stay local.
export type DraftFigure = 'women' | 'corpulent' | 'corpulentJacket' | 'corpulentWaistcoat' | 'corpulentDress' | 'corpulentMorning';
export type FormSettings = 'plain' | DraftFigure | { pads: number; chart?: 'mtoc' } | { measures: MullerMeasures; bandOver: number };

/** The form that is simply him: every height and girth his own, nothing stretched. */
export function formForHim(): Form {
  const i = (v: number) => v / CM_PER_IN;
  return buildForm({
    chest: i(hisGirth(HIS.chest)),
    waist: i(hisGirth(HIS.waist)),
    seat: i(hisGirth(HIP_Y)),
    forkY: i(CROTCH.y),
    waistY: i(HIS.waist),
    naturalWaist: i(HIS.nape - HIS.waist),
  });
}

export const SHOULDER_PAD: SeamFigure = {
  key: 'shoulderPad', label: 'shoulder pad', value: 0.25, min: 0, max: 0.75, step: 0.0625, unit: 'in', basis: 'guessed',
  why: 'Müller p. 82: the jacket block\'s shoulder slope "corresponds to a finished suit jacket with a normal shoulder pad"; the book gives no pad. The tailor\'s ¼in at the armhole edge.',
};

/**
 * The form with a shoulder pad on each side, laid as on a stand: a crescent whose thick
 * edge follows the armhole round the shoulder end, trimmed to it, and whose bowed thin
 * edge lies toward the neck. The shape is a tailored pad's (MacCulloch & Wallis, 24 by
 * 14 cm): the armhole edge 9½in, the pad 5½in deep at its widest, near the round front end,
 * tapering to a point down the back. Longer on the back, per the tailor.
 *
 * The armhole edge is the rim of his arm's cut, found round an axis along the top of the
 * shoulder; "toward the neck" is straight in from it.
 *
 * GUESSED: how much of the edge lies in front of the top of the shoulder (`FRONT`).
 */
export function withShoulderPads(form: Form, thickness: number, axisZ = 0.7): Form {
  if (thickness <= 0) return form;
  const LENGTH = 24 / CM_PER_IN, DEPTH = 14 / CM_PER_IN, FRONT = 3.5;
  // The axis: along the shoulder, under its top.
  const Y = (form.levels.armpit.y + form.levels.nape.y) / 2 + 0.5, Z = axisZ;
  const ray = (x: number, a: number) => {
    for (let r = 0; r <= 8; r += 0.1) if (form.distance({ x, y: Y + r * Math.cos(a), z: Z + r * Math.sin(a) }) < 0) return true;
    return false;
  };
  // The rim, every 3° round the axis, front positive: how far out the body goes that way.
  const STEP = Math.PI / 60;
  const angles = Array.from({ length: 101 }, (_, i) => (i - 50) * STEP);
  const rimX = angles.map((a) => {
    let lo = 0, hi = 12;
    for (let k = 0; k < 14; k += 1) { const m = (lo + hi) / 2; if (ray(m, a)) lo = m; else hi = m; }
    return lo;
  });
  const rimR = angles.map((a, i) => {
    let r = 8;
    while (r > 0 && form.distance({ x: rimX[i]! - 0.05, y: Y + r * Math.cos(a), z: Z + r * Math.sin(a) }) > 0) r -= 0.05;
    return r;
  });
  // Measure over a section just inside the cut. At the cut itself the
  // rays can hit the same point for a whole quadrant on a sloping shoulder.
  // Leave room for both tips within the sampled sector on small stands.
  const sectionX = rimX[50]! * 0.72;
  const radius = angles.map(a => {
    const cos = Math.cos(a), sin = Math.sin(a);
    let r = 8;
    const outside = (r: number) => form.distance({ x: sectionX, y: Y + r * cos, z: Z + r * sin }) > 0;
    while (r > 0 && outside(r)) r -= 0.1;
    for (let h = 0.05; h > 0.001; h /= 2) if (!outside(r + h)) r += h;
    return Math.max(0, r);
  });
  const arc = [0];
  for (let i = 1; i < angles.length; i++) {
    const r = radius[i]!, prev = radius[i - 1]!;
    const step = Math.hypot(r - prev, 2 * Math.sqrt(r * prev) * Math.sin(STEP / 2));
    arc.push(arc[i - 1]! + Math.max(step, (i <= 50 ? LENGTH - FRONT : FRONT) / 49));
  }
  const top = arc[50]!;
  const at = (table: number[], a: number) => {
    const f = Math.min(angles.length - 1.001, Math.max(0, a / STEP + 50));
    const i = Math.floor(f);
    return table[i]! + (table[i + 1]! - table[i]!) * (f - i);
  };
  // Bracket the pad by the two sampled rays just beyond its ends.
  // When the wedge spans less than half a turn, two cross products can
  // reject points outside it without atan2. Keep the exact arc test below.
  const start = angles.slice().reverse().find(a => top - at(arc, a) + FRONT > LENGTH);
  const end = angles.find(a => top - at(arc, a) + FRONT < 0);
  const bounded = start !== undefined && end !== undefined && end - start < Math.PI;
  const startY = Math.cos(start ?? 0), startZ = Math.sin(start ?? 0);
  const endY = Math.cos(end ?? 0), endZ = Math.sin(end ?? 0);
  const outer = Math.max(...rimX);
  const pad = (p: Vec3): number => {
    const dy = p.y - Y, dz = p.z - Z;
    if (p.y < form.levels.armpit.y || Math.abs(p.x) > outer || (bounded && (startY * dz < startZ * dy || endY * dz > endZ * dy))) return form.distance(p);
    const a = Math.atan2(dz, dy);
    const t = (top - at(arc, a) + FRONT) / LENGTH;
    if (t <= 0 || t >= 1) return form.distance(p);
    // Broad rounded front, long fine rear wing. The cut edge scoops
    // inward between the two tips of the crescent.
    const crown = 4 * t * (1 - t);
    const width = DEPTH * Math.sqrt(t) * (1 - t) * (1.35 + 1.25 * crown);
    const rim = at(rimX, a) - 0.35 * crown;
    const inward = rim - Math.abs(p.x);
    if (inward < 0 || inward >= width) return form.distance(p);
    // Past the rim it is trimmed; nearer the axis than the rim is the face his arm is cut on.
    // Taper the last pad thickness at the cut face. A step here traps
    // cloth vertices just inside the rim when the shoulder settles.
    // A cut through the arm can expose the axis itself. Keep the pad
    // on the rounded shoulder, clear of the flat end of that cut.
    const cut = Math.max(at(rimR, a) - thickness, 0.62 * at(radius, a));
    const edge = Math.min(inward, Math.hypot(dy, dz) - cut, p.y - form.levels.armpit.y);
    // The filling feathers into both ends and towards the neck.
    const along = t < FRONT / LENGTH ? t * LENGTH / FRONT : (1 - t) * LENGTH / (LENGTH - FRONT);
    const loft = thickness * along * along * (3 - 2 * along);
    const across = inward / width;
    return form.distance(p) - Math.max(0, Math.min(edge, loft * (1 - across) ** 2 * (1 + 2 * across)));
  };
  return {
    ...form,
    unpadded: form,
    distance: pad,
    closest: (p) => {
      const c = form.closest(p);
      const d = pad(p);
      return { distance: d, normal: c.normal, point: { x: p.x - d * c.normal.x, y: p.y - d * c.normal.y, z: p.z - d * c.normal.z } };
    },
  };
}

// ---------------------------------------------------------------------------
// BUILDERS
// ---------------------------------------------------------------------------

type EnglishTrouser = Pick<Measures, 'waist' | 'seat' | 'sideseam' | 'leg'>;
type MullerTrouser = Pick<MullerMeasures, 'waistband' | 'hip' | 'sideLength' | 'inseam'>;

/**
 * A form for a trouser draft. `band` is the draft's finished waistband width
 * (`trouserCatalog.ts`), taken off the side length to find the waist. Müller's side length
 * already stops at the bottom of the band, and its catalog band is 0.
 *
 * `bandOver` is the height of a band sewn on at the waist: the waist girth is measured where
 * the band sits, so the form has the waist girth halfway up it.
 *
 * Müller's hip and waistband stand in for the seat and the waist, as `trouserCatalog.ts`'s
 * `figure` maps them; the chest and natural waist are `figure`'s, or else read off the CPG
 * table at that seat.
 */
export function formForTrousers(
  m: EnglishTrouser | MullerTrouser,
  band: number,
  tuning?: SeamTuning,
  bandOver = 0,
  figure?: { chest: number; naturalWaist: number },
): Form {
  const t = 'hip' in m
    ? { waist: m.waistband / CM_PER_IN, seat: m.hip / CM_PER_IN, side: m.sideLength / CM_PER_IN, leg: m.inseam / CM_PER_IN }
    : { waist: m.waist, seat: m.seat, side: m.sideseam, leg: m.leg };
  const cpg = SIZE_CHARTS.find((c) => c.key === 'cpg')!;
  const chest = figure?.chest ?? suggestFromChart(cpg, 'seat', t.seat, 'in', ['seat', 'chest'])!.values.chest!;
  const hem = tuned(HEM_HEIGHT, tuning);
  return buildForm({
    chest,
    waist: t.waist,
    seat: t.seat,
    forkY: hem + t.leg,
    waistY: hem + t.side - band,
    waistTaken: bandOver / 2,
    ...(figure === undefined ? {} : { naturalWaist: figure.naturalWaist }),
  });
}

/**
 * A form for a waistcoat: the chest and waist measured, the waist's height off the nape by
 * the natural waist. The seat and the leg and side lengths that stand the form on the floor
 * come from the table at the chest.
 */
export function formForTorso(m: Pick<WaistcoatMeasures, 'chest' | 'waist' | 'naturalWaist'>, tuning?: SeamTuning): Form {
  const hem = tuned(HEM_HEIGHT, tuning);
  return buildForm({
    chest: m.chest,
    waist: m.waist,
    seat: proportionAt('seat', m.chest),
    forkY: hem + proportionAt('insideLeg', m.chest),
    waistY: hem + proportionAt('outsideLeg', m.chest),
    naturalWaist: m.naturalWaist,
  });
}

interface FormInputs {
  readonly chest: number;
  readonly waist: number;
  readonly seat: number;
  readonly forkY: number;
  readonly waistY: number;
  /** Nape to waist; the table's at the chest when absent. */
  readonly naturalWaist?: number;
  /** How far above the waist the waist girth is taken. */
  readonly waistTaken?: number;
}

function buildForm(f: FormInputs): Form {
  const napeY = f.waistY + (f.naturalWaist ?? proportionAt('naturalWaist', f.chest));
  if (!(f.forkY < f.waistY)) throw new Error(`form: the fork (${f.forkY}in) is not below the waist (${f.waistY}in)`);
  const his = [0, CROTCH.y, HIS.waist, HIS.nape];
  const form = [0, f.forkY, f.waistY, napeY];
  const toHis = (y: number) => linear(form, his, y, true);
  const toForm = (y: number) => linear(his, form, y, true);
  const torso = (y: number): Section => interpolateRows(TORSO, y);
  const waistAt = toHis(f.waistY + (f.waistTaken ?? 0));
  const at = [HIP_Y, waistAt, HIS.chest];
  const scale = [f.seat / hisGirth(HIP_Y), f.waist / hisGirth(waistAt), f.chest / hisGirth(HIS.chest)];
  if (!(at[0]! < at[1]! && at[1]! < at[2]!)) throw new Error('form: the waist is not between his seat and his chest');
  const stretch: Stretch = { his, form, at, scale };
  const across = (y: number) => linear(at, scale, y, false);

  const levelAt = (hisY: number, y = toForm(hisY)): Level => {
    const s = torso(hisY);
    const k = across(hisY);
    return { y, girth: hisGirth(hisY) * k, a: s.halfWidth * k, b: s.halfDepth * k, z: s.z * k };
  };
  const levels: Record<LevelName, Level> = {
    fork: { ...levelAt(HIS.crotch, f.forkY), z: CROTCH.z * across(CROTCH.y) },
    seat: levelAt(HIP_Y),
    waist: levelAt(HIS.waist, f.waistY),
    chest: levelAt(HIS.chest),
    armpit: levelAt(HIS.armpit),
    nape: levelAt(HIS.nape, napeY),
    neckTop: levelAt(HIS.neckTop),
  };
  const leg = interpolateRows(LEG, CROTCH.y - 2);
  const thigh = { x: leg.x * across(CROTCH.y), r: (leg.girth * across(CROTCH.y)) / (2 * Math.PI) };

  const distance = (p: Vec3): number => {
    const y = toHis(p.y);
    const k = across(y);
    return hisDistance(p.x / k, y, p.z / k) * k;
  };
  const centres = (y: number) => {
    const h = toHis(y);
    const k = across(h);
    if (h >= CROTCH.y) return [{ x: 0, z: torso(h).z * k }];
    const l = interpolateRows(LEG, h);
    return [{ x: -l.x * k, z: l.z * k }, { x: l.x * k, z: l.z * k }];
  };
  return { levels, thigh, stretch, centres, distance, closest: closestOn(distance) };
}

/** Share the same numerical projection with non-uniformly shaped figures. */
export function closestOn(distance: Form['distance']): Form['closest'] {
  const gradient = (p: Vec3): Vec3 => {
    const e = 1e-3;
    const gx = distance({ ...p, x: p.x + e }) - distance({ ...p, x: p.x - e });
    const gy = distance({ ...p, y: p.y + e }) - distance({ ...p, y: p.y - e });
    const gz = distance({ ...p, z: p.z + e }) - distance({ ...p, z: p.z - e });
    const len = Math.hypot(gx, gy, gz) || 1;
    return { x: gx / len, y: gy / len, z: gz / len };
  };
  /** Down the gradient until on the surface: the distance is not exactly Euclidean, so one step falls short. */
  return (p: Vec3) => {
    const d = distance(p);
    const normal = gradient(p);
    let point = p;
    let dk = d;
    for (let k = 0; k < 6 && Math.abs(dk) > 0.005; k++) {
      const n = k === 0 ? normal : gradient(point);
      point = { x: point.x - dk * n.x, y: point.y - dk * n.y, z: point.z - dk * n.z };
      dk = distance(point);
    }
    return { distance: d, normal, point };
  };
}

/** Piecewise linear through the knots; past the ends the end segment run on, or the end value held. */
function linear(xs: readonly number[], ys: readonly number[], x: number, extend: boolean): number {
  const n = xs.length;
  if (!extend) {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[n - 1]!) return ys[n - 1]!;
  }
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]!) i++;
  return ys[i]! + ((x - xs[i]!) * (ys[i + 1]! - ys[i]!)) / (xs[i + 1]! - xs[i]!);
}

function interpolateRows(rows: readonly ({ y: number } & Section)[], y: number): Section {
  let i = 0;
  while (i < rows.length - 2 && y > rows[i + 1]!.y) i++;
  const p = rows[i]!;
  const q = rows[i + 1]!;
  const t = Math.min(1, Math.max(0, (y - p.y) / (q.y - p.y)));
  const mix = (k: keyof Section) => p[k] + t * (q[k] - p[k]);
  return { girth: mix('girth'), halfWidth: mix('halfWidth'), halfDepth: mix('halfDepth'), x: mix('x'), z: mix('z') };
}

/**
 * The form's crotch length up to height `top`, as a tape takes it on the centre line: from
 * the front at `top` down through the crotch and up the back, bridging every hollow (the
 * convex hull of the centre-line section). Split at the crotch, the lowest point, where a
 * trouser's inseam meets its fork.
 */
export function crotchTape(form: Form, top: number): { front: number; back: number } {
  const edge = (y: number, c: number, dir: number): number => {
    let z = 0;
    while (form.distance({ x: 0, y, z: c + dir * (z + 0.05) }) < 0) z += 0.05;
    return c + dir * z;
  };
  const fork = form.levels.fork;
  const pts: [number, number][] = [[fork.z, fork.y]];
  for (let y = fork.y + 0.05; y <= top; y += 0.1) {
    const c = form.centres(y)[0]!.z;
    if (form.distance({ x: 0, y, z: c }) >= 0) continue;
    pts.push([edge(y, c, 1), y], [edge(y, c, -1), y]);
  }
  const h = hull(pts);
  const low = h.reduce((best, q, i) => (q[1] < h[best]![1] ? i : best), 0);
  const walk = (step: number): { length: number; z: number } => {
    let length = 0;
    let i = low;
    for (;;) {
      const j = (i + step + h.length) % h.length;
      length += Math.hypot(h[j]![0] - h[i]![0], h[j]![1] - h[i]![1]);
      i = j;
      if (h[i]![1] >= top - 0.1 || i === low) return { length, z: h[i]![0] };
    }
  };
  const a = walk(1);
  const b = walk(-1);
  return a.z > b.z ? { front: a.length, back: b.length } : { front: b.length, back: a.length };
}

// ---------------------------------------------------------------------------
// WGSL
// ---------------------------------------------------------------------------

/** The binding the form's grid is read from, in the solver's step-preparing kernel. */
export const FORM_GRID_BINDING = 8;

/**
 * The form's distance as WGSL: `fn sdBody(p: vec3<f32>) -> f32`, point and result in
 * **metres**, the form's frame. His grid (`GRID.values`, cm) is read from a storage buffer at
 * `FORM_GRID_BINDING`; the stretch is written out as literals. Helpers are prefixed `form_`.
 */
export function formWgsl(form: Form): string {
  const f = (v: number): string => {
    const t = v.toPrecision(9);
    return /[.e]/.test(t) ? t : `${t}.0`;
  };
  const { his, form: ys, at, scale } = form.stretch;
  /** Piecewise linear as WGSL: the segments as an if-chain, extended or held past the ends. */
  const pw = (name: string, xs: readonly number[], vs: readonly number[], extend: boolean) => {
    const seg = (i: number) => `${f(vs[i]!)} + (x - ${f(xs[i]!)}) * ${f((vs[i + 1]! - vs[i]!) / (xs[i + 1]! - xs[i]!))}`;
    const n = xs.length;
    const body = xs.slice(1, -1).map((x, k) => `  if (x <= ${f(x)}) { return ${seg(k)}; }`);
    return `fn ${name}(x: f32) -> f32 {
${extend ? '' : `  if (x <= ${f(xs[0]!)}) { return ${f(vs[0]!)}; }\n  if (x >= ${f(xs[n - 1]!)}) { return ${f(vs[n - 1]!)}; }\n`}${body.join('\n')}
  return ${seg(n - 2)};
}`;
  };
  const { origin, step, nx, ny, nz } = GRID;
  return `// The dress form (src/drape/body.ts): his grid, stretched. Inches inside, metres at sdBody.

@group(0) @binding(${FORM_GRID_BINDING}) var<storage, read> form_grid: array<f32>;

${pw('form_his_y', ys, his, true)}

${pw('form_across', at, scale, false)}

fn form_cell(i: i32, j: i32, k: i32) -> f32 {
  return form_grid[(k * ${ny} + j) * ${nx} + i];
}

// His signed distance, cm.
fn form_his(q: vec3<f32>) -> f32 {
  let n = vec3<f32>(${f(nx - 1)}, ${f(ny - 1)}, ${f(nz - 1)});
  let g = (q - vec3<f32>(${f(origin[0])}, ${f(origin[1])}, ${f(origin[2])})) / ${f(step)};
  let c = clamp(g, vec3<f32>(0.0), n);
  let outside = length(g - c) * ${f(step)};
  let i = min(vec3<i32>(floor(c)), vec3<i32>(n) - vec3<i32>(1));
  let t = c - vec3<f32>(i);
  let x00 = mix(form_cell(i.x, i.y, i.z), form_cell(i.x + 1, i.y, i.z), t.x);
  let x10 = mix(form_cell(i.x, i.y + 1, i.z), form_cell(i.x + 1, i.y + 1, i.z), t.x);
  let x01 = mix(form_cell(i.x, i.y, i.z + 1), form_cell(i.x + 1, i.y, i.z + 1), t.x);
  let x11 = mix(form_cell(i.x, i.y + 1, i.z + 1), form_cell(i.x + 1, i.y + 1, i.z + 1), t.x);
  return mix(mix(x00, x10, t.y), mix(x01, x11, t.y), t.z) + outside;
}

fn sdBody(pm: vec3<f32>) -> f32 {
  let p = pm / ${f(METRES_PER_INCH)};
  let y = form_his_y(p.y);
  let k = form_across(y);
  return form_his(vec3<f32>(p.x / k, y, p.z / k)) * k * ${f(METRES_PER_INCH)};
}
`;
}

const METRES_PER_INCH = CM_PER_IN / 100;
