/**
 * The garment on the form under implicit Euler, each step's incremental
 * potential minimised by Newton iterations with a line search, each linear system solved
 * by a block Cholesky factor of a positive approximation to the Hessian. The energy is a stable neo-Hookean membrane, tension-only warp and weft,
 * discrete-shell hinges with pressed creases and stitch springs. The form is a penalty on its distance, with lagged friction.
 * Cloth on cloth: a vertex within reach of a triangle as a step starts is held to its side of
 * that triangle's plane, a cloth thickness off.
 *
 * Energy and gradient are exact. `Effort` sets how closely each step is solved: where the panels land while sewing and loading decides the final hang.
 */

import { rollGap, type RollContact } from './marsh';
import { HALF_CLOTH } from './clothThickness';
import { crownWindows, type SeamBend } from './seamBending';
import { collarContact, type Contact } from './collarContact';
import { PatternFitting } from './patternFitting';
import type { SewingCache } from './sewingCache';
import { eliminationPattern } from './elimination';
import { wasmContacts } from './wasmContacts';
import { CONTACT_STRIDE, wasmFactor } from './wasmFactor';
import type { Cloth, Drape, DrapeSetup, Schedule } from './solver';

export interface NewtonSetup extends DrapeSetup {
  /** The supplied pose already carries its weight after a fitting cut. */
  readonly alreadyDressed?: boolean;
  /** Cosine and sine of each panel's rotation from flat pattern to cloth. */
  readonly grainRotation?: readonly (readonly [number, number])[];
  /** Force a backend for comparisons. By default use WASM when available. */
  readonly factorBackend?: 'typescript' | 'wasm';
  readonly sharedTrouserForm?: boolean;
  /** Press fraction per crease edge, from ordinary cloth to a full crease. */
  readonly creaseStrength?: Float32Array;
  /** Front and rear brace ends linked by one shoulder web. */
  readonly bracePairs?: readonly (readonly [number, number])[];
  readonly figureInput?: import('./customFigure').FigureInput;
  readonly underlayers?: import('./layers').Shell[];
  /** The form's signed distance at (x, y, z), metres, negative inside. */
  readonly distance: (x: number, y: number, z: number) => number;
  /** Also sample form contact between vertices in faces touching these stitches. */
  readonly formEdgeSeeds?: readonly number[];
  /** Compressed interlining between cloth and padded stand, metres per vertex. */
  readonly formLoft?: Float32Array;
  /** Symmetric increment to the inverse relaxed stretch in paper axes, xx, xy, yy per face. */
  readonly inverseTakeUp?: Float32Array;
  /** Relaxed tape length divided by paper length, indexed by body panel. */
  readonly stayScale?: readonly number[];
  /** Ordered body-side stitch vertices. */
  readonly stayedEdges?: readonly (readonly number[])[];
  /** Rear pocket ply [back lip, bag interior, corresponding flat front lip]. */
  readonly pocketThreads?: readonly (readonly [number, number, number])[];
  /** Open back stay paths without a sleeve seam to support their curvature. */
  readonly openScyes?: readonly (readonly number[])[];
  readonly rollContacts?: readonly RollContact[];
  readonly headStrips?: readonly import('./marsh').HeadStrip[];
  readonly seamBending?: readonly SeamBend[];
  /** Temporary dressing guides. Depths of the front's sewing pins in metres, NaN elsewhere. */
  readonly support?: {
    readonly ventTacks?: readonly (readonly [number, number])[];
    readonly ventBasting?: readonly (readonly [back: number, side: number, dx: number, dy: number, dz: number])[];
    readonly depth: Float32Array;
    readonly divider?: { readonly limit: Float32Array; readonly direction: Int8Array };
  };
  /**
   * The comparison mesh: a narrower stencil on canvas, and fewer iterations while folds lie down.
   */
  readonly quick?: boolean;
  /** Local pleat number within each panel, zero outside a folded stack. */
  readonly pleatOf?: Uint8Array;
  /** Turned trouser hems, ordered along each calf’s outward direction. */
  readonly hemLayers?: { layer: Int8Array; radial: Float32Array };
  /** Inner front, its lapel, outer front, its lapel, from 1 to 4. Zero elsewhere. */
  readonly frontLayer?: Uint8Array;
  /** Negative stand, positive fall. Magnitude 2 near the nape of a centre-seamed collar, 1 elsewhere. Zero on the roll and elsewhere. */
  readonly collarLayer?: Int8Array;
  /** Both lips of the neck seam. */
  readonly neckline?: readonly number[];
  /** Elastic limit on opening the shaped stand. Span in metres, spring in N/m. */
  readonly collarSet?: readonly { a: number; b: number; span: number; stiffness: number; diagonal?: boolean }[];
  readonly collarStrips?: readonly { vertices: readonly number[]; width: number; fold: boolean }[];
  /** Both lips of the shoulder seams beneath the turned collar. */
  readonly collarShoulders?: readonly number[];
  /** Keep the free fall above the shoulder as the separate gorge closes. */
  readonly collarOverShoulders?: boolean;
  /** Vertices reinforced by the facing when the lapel or collar turns. */
  readonly faced?: Uint8Array;
  /** Reference surface for pad-stitched hinge angles, independent of stretch. */
  readonly paddedShape?: Float64Array;
  /** Local target bend in radians. Zero outside a lapel. */
  readonly rollAngle?: Float32Array;
  /** Target angle and bending multiplier at undercollar roll vertices. */
  readonly undercollarRoll?: { angle: Float32Array; stiffness: Float32Array; stand: Float64Array };
  /** Unpressed break-line vertices use ordinary panel bending. */
  readonly freeRoll?: Uint8Array;
  /** A second ply cut and pad-stitched to these triangles. */
  /** Fused before sewing, so the reinforcement resists wrinkles from the first step. */
  readonly fused?: boolean;
  readonly sleevePress?: Float32Array;
  readonly facingFaces?: Uint8Array;
  /** Extra cloth layers, weighted by the fraction of each triangle covered. */
  readonly extraPlies?: Float32Array;
  /** Canvas mass per unit cut area, kg/m² per triangle. */
  readonly interliningDensity?: Float32Array;
}

/**
 * Seconds per step. Implicit Euler is stable at any step and damps the motion; only where the
 * cloth comes to rest is read, and on the Müller waistcoat 1/5 rests where 1/100 does (centre
 * back top 150.0 against 150.2cm, neck point 149.0 against 149.1) in a fifth of the steps.
 */
export const NEWTON_TIMESTEP = 1 / 5;
/**
 * Sewn weightless for 0.6 s, weight on over 0.4 s: stiff stitches
 * solved exactly close the seams in a few steps, and the waistcoat rests by about 4 s.
 */
export const NEWTON_SCHEDULE = { sew: 0.6, release: 0.4 };
/** A coat or waistcoat has more seams to close. */
export const TORSO_SCHEDULE = { sew: 1, release: 0.4 };
/**
 * Smoothing by hand: seconds after sewing that the back is drawn down and outward along the
 * figure, as a tailor does on the stand. The closing seams crowd slack between the blades, and the
 * cloth would rest in those folds. The moulding comes before the hands let go; without it the
 * folds return. This, `DRAW` and `REACH` are guesses, judged on the coats.
 */
const HANDS = 2;
/** The draw each way, × the cloth's weight. */
const DRAW = 3;
/** How far the hands reach each side of the centre back, metres. */
const REACH = 5 * 0.0254;
/** How far the viewer's Smooth tool reaches round the pointer, metres: a flat hand. A guess. */
const PALM = 3 * 0.0254;
/**
 * The Smooth tool's draw, × the cloth's weight. A guess: at 10 a quick stroke hardly shows on the
 * lounge's sleeve, and at 50 it clears the creases it passes over.
 */
const STROKE = 40;
/** A hand on the dressed cloth: the vertex under it, and the way it draws, a unit vector or less. */
export interface Hand { readonly vertex: number; readonly pull: readonly [number, number, number] }
/**
 * How closely a step is solved: Newton iterations at most while sewing and after, the scale on
 * `STEP_DROP`, and the membrane Hessian's least eigenvalue, × shear. At zero that Hessian and the
 * contacts' go uncorrected. Tuned on the Müller waistcoat, MTOC lounge and CPG trousers against
 * runs of 50 to 300 iterations a step, and on the drape test.
 */
interface Effort { readonly sew: number; readonly step: number; readonly drop: number; readonly floor: number }
/**
 * Sewing and taking its weight. An error in the first step is still there at rest, and a looser
 * `drop` stops hanging cloth short of its drape. A low floor folds freely in few iterations.
 */
const HANGING: Effort = { sew: 25, step: 8, drop: 0.01, floor: 0.03 };
/** Once it has hung. A lower floor lets contacts coming and going keep a coarse mesh from resting. */
const SETTLING: Effort = { ...HANGING, drop: 0.1, floor: 0.3 };
/**
 * Until a turned lapel, collar or pleat lies down. The turn (`Drape.turn`) swings cloth over in
 * one jump, partly through what is beneath: solved closely, or with the corrected Hessian, it
 * closes on the tangle and keeps it. Fewer passes than `sew` leave a pleat's layers crossed.
 */
const LAYING: Effort = { sew: 8, step: 8, drop: 1, floor: 0 };
/** Seconds after sewing for a turned fold to lie down. */
const LAY = 1;
/**
 * Limits of the moulding: once, as the hands let go (`HANDS`), each face of a coat,
 * waistcoat, cape or shirt keeps some of the stretch and skew it has on the figure as its rest
 * shape. Nothing pushes on the cloth. On the reefer it is mostly skew, 1¼° on average in the body
 * and most round the blades and scyes; stretch averages ¼% and cancels to under 1/32in down the
 * back, so a short cut still shows. It can flatter how smoothly the cloth moulds there. Without it
 * the clean and the folded back rest at nearly the same energy, and the plain reefer bodice folds
 * below the waist at any mesh spacing or waist length tried. Guesses, judged on the coats and
 * waistcoats.
 */
const MOULD_STRETCH = 0.01;
/** Half the skew, radians: 3° between the threads. */
const MOULD_SKEW = 0.026;
/** Seconds after the vent basting lets go for the cloth to find its hang. */
const HANG = 2.6;
/**
 * Rest angle, degrees, of cloth pressed flat on itself: a pressed crease from the start, and a
 * fold once turned (`Drape.turn`) — a lapel turned back onto the front, a collar's fall onto its
 * stand; until then a fold is plain cloth. Short of 180° so the hinge never reads past ±180°
 * and flips; contact keeps the two layers `CONTACT_GAP` apart. How far a crease opens on the
 * figure is its stiffness against the cloth's weight, not this.
 */
const FOLD_ANGLE = 165;
/** A pleat pressed under the band leaves a little room for the cloth between layers. */
export const PLEAT_ANGLE = (175 * Math.PI) / 180;
/**
 * A fold's stiffness, × bending, as `creaseStiffness` is a crease's: a lapel is canvassed and
 * pressed on its roll. At the crease's 200 the jacket's weight opens it to 90°. Guessed.
 */
const FOLD_STIFFNESS = 2000;
const TOLERANCE = 1e-5;
const FORM_COMPRESSION = 1e-5;
/**
 * Predicted decrease (-gradient · direction), J per vertex, below which a step stops.
 * Take the proposed step before stopping. Give larger corrections a second
 * iteration to catch contacts made by the first. These are empirical.
 */
const STEP_DROP = 1e-6;
const SECOND_DROP = 3;
/** The form's push, N/m³: times a vertex's area, the spring holding it out of the form. */
const FORM_STIFFNESS = 1e7;
/** Cloth on the form. A guess: a lining sliding over a shirt. */
const FRICTION = 0.25;
/** Below this speed, m/s, friction is a spring rather than a constant drag (IPC's smoothing). */
const FRICTION_SPEED = 0.01;
/** Pin pull while sewing, N/m per vertex. */
const PIN_STIFFNESS = 20;
// Temporary, softer than the form. Calibrated against underarm crossings
// during the initial long sewing step on the two-piece lounge sleeve.
const SLEEVE_DIVIDER = 0.08 * FORM_STIFFNESS;
/** The threads' pull comes on over this much stretch, so its stiffness has no step at rest length. */
const THREAD_ONSET = 0.002;
const GRAVITY = 9.81;
/**
 * Cloth on cloth, metres: a vertex and a triangle closer than `CONTACT_REACH` as a step starts
 * are held `CONTACT_GAP` apart for that step, along the triangle's normal then.
 */
const CONTACT_REACH = 0.02;
/**
 * Two layers' middles apart, metres. More than two cloths' thickness: held apart only at the
 * vertices, two ½in meshes curved over the chest cross between them, and a lapel turned onto
 * its forepart shows the forepart through it in patches. At 0.6 mm patches over the chest; at
 * 2 mm, on the sleeved jacket, four along the roll line; at 3 mm none. A canvassed front with
 * its facing is about this thick. Guessed.
 */
const CONTACT_GAP = 0.003;
/** A button's two layers, metres apart: a cloth's thickness (as `solver.ts`'s). */
const TIE_GAP = 2 * HALF_CLOTH;

/** Smoothstep: 0 at `a`, 1 at `b`, C¹ between. */
export const smooth = (a: number, b: number, t: number): number => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** An undirected edge's key. */
export const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

/** φ, φ′, φ″ of a thread's stretch s: zero below rest length, s² past the onset, joined C². */
function thread(s: number): [number, number, number] {
  if (s <= 0) return [0, 0, 0];
  const d = THREAD_ONSET;
  return s < d ? [(s * s * s) / (3 * d), (s * s) / d, (2 * s) / d] : [s * s - d * s + (d * d) / 3, 2 * s - d, 2];
}

/** One released matrix per worker. Active solvers never share writable buffers. */
export class NewtonMatrixCache {
  constructor(private readonly spawn?: () => Worker) {}

  private spare: {
    n: number;
    faces: Uint32Array;
    links: Uint32Array;
    hingeCount: number;
    backend: NewtonSetup['factorBackend'];
    matrix: BlockCholesky;
  } | undefined;

  acquire(n: number, faces: Uint32Array, links: Uint32Array, hingeCount: number, backend: NewtonSetup['factorBackend']) {
    const spare = this.spare;
    this.spare = undefined;
    const same = (a: Uint32Array, b: Uint32Array) => a.length === b.length && a.every((v, i) => v === b[i]);
    // Compare the exact inputs to symbolic elimination. The comparison mesh can
    // have a full mesh's faces but different hinge links.
    const hit = spare && spare.n === n && spare.hingeCount === hingeCount && spare.backend === backend &&
      same(spare.faces, faces) && same(spare.links, links) ? spare : undefined;
    if (!hit) spare?.matrix.dispose();
    const entry = hit ?? { n, faces: faces.slice(), links, hingeCount, backend, matrix: new BlockCholesky(n, faces, links, hingeCount, backend, this.spawn) };
    // evaluate() clears all coefficients before assembly. The solve overwrites its RHS.
    entry.matrix.factorisations = 0;
    return {
      matrix: entry.matrix, reused: !!hit,
      release: () => {
        this.spare?.matrix.dispose();
        this.spare = entry;
      },
    };
  }
}

type Material = Pick<Cloth, 'density' | 'mu' | 'lm' | 'threads' | 'bend'>;

export interface AdjustableDrape extends Drape {
  /** Resume a dressed garment at rest, keeping pins and pressed folds. */
  adjustCloth(material: Material): void;
}

export interface WorkerDrape extends AdjustableDrape {
  /**
   * Smooth the dressed cloth by hand, as `HANDS` does the back. All it has passed over is drawn
   * until it lets go: with no places given, what it touched is moulded.
   */
  smooth(hands?: readonly Hand[]): void;
  adjustFigure(input: import('./customFigure').FigureInput): void;
  readonly fitting: PatternFitting;
  /** Queue one step and return its result in a single round trip. */
  stepAndPositions(interactive?: boolean): Promise<Float32Array>;
}

interface NewtonDrape extends AdjustableDrape {
  step(interactive?: boolean): void;
  adjustForm(distance: NewtonSetup['distance']): void;
  smooth(hands?: readonly Hand[]): void;
  /** Absolute flat x,y in metres in the original vertex order. Seams and figure stay fixed. */
  adjustPattern(rest: Float64Array): void;
  snapshot(): Float32Array;
  diagnostics(): ReturnType<Drape['diagnostics']> & {
    newtonIterations: number;
    retriedStep?: number;
    backend: 'wasm' | 'typescript';
    factorisations: number;
    skippedBending: number;
    /** Number of 3×3 Schur complement updates per factorisation. */
    blockUpdates: number;
    storedTargets: number;
    /** Target entries and any additional WASM column bases, in bytes. */
    targetBytes: number;
    reusedMatrix: boolean;
  };
}

// Reject invalid edits before posting to the worker, so a bad drag cannot
// destroy the current drape. The original cut defines each face's winding.
function checkPattern(setup: Pick<NewtonSetup, 'rest' | 'faces'>, time: number,
  schedule: Schedule, next: Float64Array) {
  // Both solvers can preview a cut from the current pose once sewing is over.
  // A full check still starts from a fresh drape when the gesture ends.
  if (time < schedule.sew + schedule.release) throw new Error('Pattern edits require a dressed garment');
  if (next.length !== setup.rest.length || !next.every(Number.isFinite)) throw new Error('Invalid pattern coordinates');
  const { faces } = setup;
  for (let i = 0; i < faces.length; i += 3) {
    const a = 2 * faces[i]!, b = 2 * faces[i + 1]!, c = 2 * faces[i + 2]!;
    const det = (p: Float64Array) => (p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!)
      - (p[c]! - p[a]!) * (p[b + 1]! - p[a + 1]!);
    const ratio = det(next) / det(setup.rest);
    if (!Number.isFinite(ratio) || ratio <= 1e-8) throw new Error('Collapsed or inverted pattern face ' + i / 3);
  }
}

/** `onIterate` sees the positions after each Newton iteration, metres: a step part solved, for drawing. */
export function createNewtonDrape(setup: NewtonSetup, cloth: Cloth, schedule: Schedule, timestep = NEWTON_TIMESTEP, onIterate?: (X: Float64Array) => void, cache?: NewtonMatrixCache, sewing?: SewingCache): NewtonDrape {
  const n = setup.start.length / 3;
  const N = 3 * n;
  const turns = !!setup.faced || !!setup.pleatOf?.some(Boolean);
  const laidAt = turns ? schedule.sew + LAY - 1e-6 : 0;
  const moulding = !!setup.support;
  const mouldedAt = schedule.sew + HANDS;
  /** Lapel and collar: shaped by their roll instead of the moulding. */
  const turnedOver = (v: number) => !!setup.faced?.[v] || !!setup.collarLayer?.[v];
  const hungAt = schedule.sew + 2 * schedule.release + HANG - 1e-6;
  const faces = setup.faces;
  const F = faces.length / 3;
  let rest = setup.rest;
  let distance = setup.distance;

  // Rest frames, areas, masses.
  const dinv = new Float64Array(4 * F); // Dm⁻¹ row-major: [d00, d01, d10, d11], f_c = (x1−x0)·d0c + (x2−x0)·d1c
  const weight = new Float64Array(F);
  const area = new Float64Array(n);
  const extraArea = (setup.facingFaces || setup.extraPlies) && new Float64Array(n);
  const mass = new Float64Array(n);
  const interliningMass = setup.interliningDensity && new Float64Array(n);
  function updateMass(density: number) {
    for (let v = 0; v < n; v++) {
      mass[v] = (area[v]! + (extraArea?.[v] ?? 0)) * density + (interliningMass?.[v] ?? 0);
    }
  }
  /** Per face, the inverse of the stretch and skew moulded in: [xx, xy, yy]. */
  let moulded: Float64Array | undefined;
  function applyMould() {
    if (!moulded) return;
    for (let f = 0; f < F; f++) {
      const [xx, xy, yy] = [moulded[3*f]!, moulded[3*f+1]!, moulded[3*f+2]!];
      const [d00, d01, d10, d11] = [dinv[4*f]!, dinv[4*f+1]!, dinv[4*f+2]!, dinv[4*f+3]!];
      dinv.set([d00*xx + d01*xy, d00*xy + d01*yy, d10*xx + d11*xy, d10*xy + d11*yy], 4*f);
    }
  }
  function updateFaces() {
    area.fill(0);
    extraArea?.fill(0);
    interliningMass?.fill(0);
    for (let f = 0; f < F; f += 1) {
      const [a, b, c] = [faces[3 * f]!, faces[3 * f + 1]!, faces[3 * f + 2]!];
      const [ux, uy] = [rest[2 * b]! - rest[2 * a]!, rest[2 * b + 1]! - rest[2 * a + 1]!];
      const [vx, vy] = [rest[2 * c]! - rest[2 * a]!, rest[2 * c + 1]! - rest[2 * a + 1]!];
      const det = ux * vy - vx * uy;
      // Threads follow the layout's weft and warp. For pattern edges D
      // and cloth rotation R, (R D)⁻¹ = D⁻¹ Rᵀ. Keep the paper coordinates
      // for fitting and pressing. Translation and bar matching drop out.
      const rotation = setup.grainRotation?.[setup.panelOf[a]!];
      const take = setup.inverseTakeUp;
      if (take && (take[3*f] || take[3*f+2])) {
        // Dm⁻¹ (I + take) Rᵀ. The physical area below still uses the cut.
        const xx = 1 + take[3*f]!, xy = take[3*f+1]!, yy = 1 + take[3*f+2]!;
        const [c0, s0] = rotation ?? [1, 0];
        const a0 = xx*c0 - xy*s0, a1 = xx*s0 + xy*c0;
        const b0 = xy*c0 - yy*s0, b1 = xy*s0 + yy*c0;
        dinv.set([(vy*a0 - vx*b0)/det, (vy*a1 - vx*b1)/det,
          (ux*b0 - uy*a0)/det, (ux*b1 - uy*a1)/det], 4*f);
      } else if (rotation && rotation[1] !== 0) {
        const [cos, sin] = rotation;
        dinv.set([(vy * cos + vx * sin) / det, (vy * sin - vx * cos) / det,
          (-uy * cos - ux * sin) / det, (ux * cos - uy * sin) / det], 4 * f);
      } else {
        dinv.set([vy / det, -vx / det, -uy / det, ux / det], 4 * f);
      }
      const A = Math.abs(det) / 2;
      // With coincident stitch nodes the two membrane energies add.
      // Contact sees one exterior. Bending already includes the facing.
      const extra = (setup.facingFaces?.[f] ? 1 : 0) + (setup.extraPlies?.[f] ?? 0);
      weight[f] = A * (setup.faceStiffness?.[f] ?? 1) * (1 + extra);
      if (extra && extraArea) for (const v of [a, b, c]) extraArea[v] = extraArea[v]! + extra * A / 3;
      for (const v of [a, b, c]) {
        area[v]! += A / 3;
        if (interliningMass) interliningMass[v]! += setup.interliningDensity![f]! * A / 3;
      }
    }
    updateMass(cloth.density);
    applyMould();
  }
  updateFaces();

  // Hinges: each interior edge x2–x3 between the faces with x0 and x1 opposite.
  const edgeFace = new Map<string, [number, number, number, number]>();
  const hinges: number[] = [];
  const hingeFaces: number[] = [];
  for (let f = 0; f < F; f += 1) {
    for (let k = 0; k < 3; k += 1) {
      const u = faces[3 * f + k]!;
      const v = faces[3 * f + ((k + 1) % 3)]!;
      const w = faces[3 * f + ((k + 2) % 3)]!;
      const key = edgeKey(u, v);
      const other = edgeFace.get(key);
      if (other === undefined) edgeFace.set(key, [w, u, v, f]);
      else {
        hinges.push(other[0], w, other[1], other[2]);
        hingeFaces.push(other[3], f);
        edgeFace.delete(key); // Only boundary edges can form a seam hinge.
      }
    }
  }
  const seamStart = hinges.length / 4;
  // Share bending equally between the two stitched lips. Only pair
  // consecutive boundary edges within one run, never across an opening.
  const seamScale: number[] = [];
  const seamRest: (number | 'sewn' | 'pressed')[] = [];
  for (const { pairs, multiplier, restAngle } of setup.seamBending ?? []) {
    for (let j = 1; j < pairs.length; j++) {
      const [a, b] = pairs[j - 1]!, [c, d] = pairs[j]!;
      const left = edgeFace.get(edgeKey(a, c)), right = edgeFace.get(edgeKey(b, d));
      // The two lips may share a triangle or an opposite vertex at a dart tip.
      if (!left || !right || left[0] === right[0] || left[0] === b || left[0] === d ||
          right[0] === a || right[0] === c) continue;
      for (const [u, v] of [[left, right], [right, left]] as const) {
        hinges.push(u[0], v[0], u[1], u[2]);
        hingeFaces.push(u[3], v[3]);
        seamScale.push(multiplier / 2);
        // Swapping faces reverses the sign unless the edge axis also reverses.
        const flip = u === right && (left[1] === a) === (right[1] === b);
        seamRest.push(flip && typeof restAngle === 'number' ? -restAngle : restAngle);
      }
    }
  }
  const curvedSeams: number[] = [];
  const H = hinges.length / 4;
  const restLength = (a: number, b: number) => Math.hypot(rest[2 * a]! - rest[2 * b]!, rest[2 * a + 1]! - rest[2 * b + 1]!);
  const triArea = (a: number, b: number, c: number) =>
    Math.abs((rest[2 * b]! - rest[2 * a]!) * (rest[2 * c + 1]! - rest[2 * a + 1]!) - (rest[2 * c]! - rest[2 * a]!) * (rest[2 * b + 1]! - rest[2 * a + 1]!)) / 2;
  const hingeWeight = new Float64Array(H);
  const hingeRest = new Float64Array(H);
  const crease = new Map(setup.creaseEdges.map(([a, b], i) => [edgeKey(a, b), setup.creaseStrength?.[i] ?? 1]));
  const fold = new Set((setup.foldEdges ?? [])
    .filter(([a, b]) => !setup.freeRoll?.[a] && !setup.freeRoll?.[b])
    .map(([a, b]) => edgeKey(a, b)));
  const X = Float64Array.from(setup.start);
  const foldHinges: number[] = [];
  const standHinges: [number, number][] = [];
  const facedHinges: [number, number][] = [];
  // Keep reinforcement independent of the cut.
  // Repeated edits then use absolute dimensions, without accumulating ratios.
  const reinforcement = new Float64Array(H).fill(1);
  function reinforce(h: number, scale: number) {
    reinforcement[h] = reinforcement[h]! * scale;
    hingeWeight[h] = hingeWeight[h]! * scale;
  }
  function baseBending(h: number) {
    const [x0, x1, x2, x3] = [hinges[4 * h]!, hinges[4 * h + 1]!, hinges[4 * h + 2]!, hinges[4 * h + 3]!];
    const e = restLength(x2, x3);
    if (h >= seamStart) {
      const faceArea = (f: number) => triArea(faces[3 * f]!, faces[3 * f + 1]!, faces[3 * f + 2]!);
      return (cloth.bend * 3 * e * e * seamScale[h - seamStart]!) / (faceArea(hingeFaces[2 * h]!) + faceArea(hingeFaces[2 * h + 1]!));
    }
    return (cloth.bend * 3 * e * e) / (triArea(x0, x2, x3) + triArea(x1, x2, x3));
  }
  for (let h = 0; h < H; h += 1) {
    const [x0, x1, x2, x3] = [hinges[4 * h]!, hinges[4 * h + 1]!, hinges[4 * h + 2]!, hinges[4 * h + 3]!];
    hingeWeight[h] = baseBending(h);
    if (h >= seamStart) {
      const angle = seamRest[h - seamStart]!;
      if (typeof angle !== 'number') {
        curvedSeams.push(h);
        reinforce(h, 0);
      } else hingeRest[h] = angle;
      continue;
    }
    const bending = setup.faceBending ? (setup.faceBending[hingeFaces[2 * h]!]! + setup.faceBending[hingeFaces[2 * h + 1]!]!) / 2 : 1;
    const key = edgeKey(x2, x3);
    if (fold.has(key)) {
      foldHinges.push(h);
      // The roll has its own stiffness. Multiplying it by the facing
      // as well would count the same reinforcement twice.
      if (setup.faced || setup.fused) continue;
    }
    const roll = setup.undercollarRoll;
    if (roll && setup.collarLayer && [x0,x1,x2,x3].every(v => setup.collarLayer![v]! < 0 || roll.stiffness[v]! > 0)) {
      standHinges.push([h, dihedral(roll.stand, x0, x1, x2, x3, null)]);
    }
    // Canvas resists bending from the first step. Only the facing waits
    // for the lapel to turn and establish its prescribed roll.
    if (!setup.fused && bending !== 1 && !fold.has(key) && !crease.has(key) && setup.faced?.[x2] && setup.faced[x3]) {
      facedHinges.push([h, bending]);
    } else reinforce(h, bending);
    const press = crease.get(key);
    if (!press) continue;
    // Release both the rest angle and the extra stiffness. A softened
    // hinge with the full fold angle would still pinch the upper thigh.
    const sign = Math.sign(dihedral(X, x0, x1, x2, x3, null)) || 1;
    hingeRest[h] = (sign * FOLD_ANGLE * Math.PI) / 180 * press;
    reinforce(h, 1 + press * (cloth.creaseStiffness - 1));
  }

  const stitches = Uint32Array.from(setup.stitches.flat());
  const S = stitches.length / 2;
  // The diagonal is stitched through the back. Keep a cloth thickness
  // between the two surfaces there so the top does not poke through.
  const ventTacks = new Map(setup.support?.ventTacks);
  const tackSide = Int8Array.from({ length: S }, (_, s) => ventTacks.get(stitches[2 * s + 1]!) ?? 0);
  const ties = Uint32Array.from((setup.ties ?? []).flat());
  const B = ties.length / 2;

  // Pins: the sewing pins fade out; `pin()` adds permanent ones.
  const pinTarget = new Float64Array(N);
  const sewPin = new Uint8Array(n);
  for (const v of setup.pins) {
    sewPin[v] = 1;
    for (let k = 0; k < 3; k += 1) pinTarget[3 * v + k] = setup.start[3 * v + k]!;
    const depth = setup.support?.depth[v];
    if (depth !== undefined && Number.isFinite(depth)) pinTarget[3 * v + 2] = depth;
  }
  const pinStiffness = new Float64Array(n);
  const freeLength = new Float64Array(n);

  // Only stiff hinges need an explicit coupling between the opposite vertices.
  // The other five pairs already belong to the two faces.
  const coupled = new Uint8Array(H);
  const basting = setup.support?.ventBasting ?? [];
  const links = [...stitches, ...ties, ...(setup.bracePairs ?? []).flat()];
  for (const { a, b } of setup.collarSet ?? []) links.push(a, b);
  for (const [a, b] of setup.pocketThreads ?? []) links.push(a, b);
  for (const [a, b] of basting) links.push(a, b);
  for (let h = 0; h < H; h += 1) {
    const key = edgeKey(hinges[4 * h + 2]!, hinges[4 * h + 3]!);
    // In quick mode the canvas still contributes its full energy
    // and force, but only pressed lines need the wider matrix stencil.
    const stiff = (setup.faceBending?.[hingeFaces[2 * h]!] ?? 1) !== 1 ||
      (setup.faceBending?.[hingeFaces[2 * h + 1]!] ?? 1) !== 1;
    if (h >= seamStart) links.push(hinges[4 * h + 1]!, hinges[4 * h + 2]!, hinges[4 * h + 1]!, hinges[4 * h + 3]!);
    if (h >= seamStart || crease.has(key) || fold.has(key) || (stiff && !setup.quick)) {
      coupled[h] = 1;
      links.push(hinges[4 * h]!, hinges[4 * h + 1]!);
    }
  }
  // Each allowance follows its own uninterrupted stitch run. Only the
  // outer pair of a triple needs a new link on a contiguous boundary.
  const strips: { a: number; b: number; c: number; width: number }[] = [];
  function addStrip({ pairs, stripWidth, stripLip }: Pick<SeamBend, 'pairs' | 'stripWidth' | 'stripLip'>) {
    if (!stripWidth) return;
    for (const lip of [0, 1] as const) {
      if (stripLip !== undefined && stripLip !== lip) continue;
      for (let i = 1; i + 1 < pairs.length; i++) {
        const a = pairs[i - 1]![lip], b = pairs[i]![lip], c = pairs[i + 1]![lip];
        if (a === c || !edgeFace.has(edgeKey(a, b)) || !edgeFace.has(edgeKey(b, c))) continue;
        links.push(a, c);
        strips.push({ a, b, c, width: stripWidth });
      }
    }
  }
  setup.seamBending?.forEach(addStrip);
  for (const { vertices, widths } of setup.headStrips ?? []) {
    for (let i=1; i+1<vertices.length; i++) {
      const a = vertices[i-1]!, b = vertices[i]!, c = vertices[i+1]!;
      if (a === c || !edgeFace.has(edgeKey(a,b)) || !edgeFace.has(edgeKey(b,c))) continue;
      links.push(a,c);
      strips.push({a,b,c,width:widths[i]!});
    }
  }
  // Let the collar clear the lapels before engaging its canvas.
  const beforeTurn = strips.length;
  for (const { vertices, width, fold: onFold } of setup.collarStrips ?? []) {
    // Fold edges are internal to the panel, so they never appear in
    // the boundary map. Require consecutive edges of the same kind.
    const edges = onFold ? fold : edgeFace;
    for (let i = 1; i + 1 < vertices.length; i++) {
      const a = vertices[i - 1]!, b = vertices[i]!, c = vertices[i + 1]!;
      if (a === c || !edges.has(edgeKey(a, b)) || !edges.has(edgeKey(b, c))) continue;
      links.push(a, c);
      strips.push({ a, b, c, width });
    }
  }
  for (const {a,b,v} of setup.rollContacts ?? []) links.push(a,b,a,v,b,v);
  const curves = crownWindows(setup.seamBending ?? [], (a, b) => edgeFace.has(edgeKey(a, b)), setup.openScyes, setup.stitches);
  // Across a pitch a body stitch replaces two coincident sleeve points.
  // Its neighbours on the sleeve need explicit matrix links too.
  for (const { ids } of curves) {
    for (let i = 1; i < ids.length; i++) for (let j = 0; j < i; j++) {
      if (i-j > 1 || !edgeFace.has(edgeKey(ids[i]!, ids[j]!))) links.push(ids[i]!, ids[j]!);
    }
  }
  const edges = Uint32Array.from(links);
  let lease = cache?.acquire(n, faces, edges, H, setup.factorBackend);
  let matrix = lease?.matrix ?? new BlockCholesky(n, faces, edges, H, setup.factorBackend);
  for (const { ids, slots } of curves) {
    for (let i = 1; i < 4; i++) for (let j = 0; j < i; j++) slots.push(matrix.slot(ids[i]!, ids[j]!));
  }
  let released = false;
  // Lower triangle of vertex pairs in assembly order. Skip the absent
  // opposite pair (row 1, column 0) for plain hinges.
  function lowerPairs(ids: ArrayLike<number>, m: number): Int32Array {
    const slots = new Int32Array(ids.length * (m + 1) / 2);
    let slot = 0;
    for (let at = 0; at < ids.length; at += m) {
      for (let v = 0; v < m; v += 1) for (let u = 0; u <= v; u += 1) {
        slots[slot++] = m === 4 && v === 1 && u === 0 && !coupled[at / 4] ? -1 : matrix.slot(ids[at + v]!, ids[at + u]!);
      }
    }
    return slots;
  }
  const rolls = (setup.rollContacts ?? []).map(({a,b,v,t,rise,side}) => ({
    a,b,v,t,rise,side,ids:[a,b,v], slots:[a,b,v].flatMap((row,i) =>
      [a,b,v].slice(0,i+1).map(col => matrix.slot(row,col))),
  }));
  const rollGradient = new Float64Array(9);
  const allowances = strips.map(({ a, b, c, width }) => ({
    a, b, c, width, ab: matrix.slot(a, b), bc: matrix.slot(b, c), ac: matrix.slot(a, c),
  }));
  // A triangle spanning the front of the scye can cut through the
  // shoulder even with all three corners clear. Its edges already have
  // matrix slots. Count each shared edge once.
  const formEdges: { a: number; b: number; aa: number; ab: number; bb: number }[] = [];
  const edgeGradient = new Float64Array(3);
  if (setup.formEdgeSeeds?.length) {
    const seeds = new Set(setup.formEdgeSeeds), seen = new Set<string>();
    for (let i = 0; i < faces.length; i += 3) {
      if (!seeds.has(faces[i]!) && !seeds.has(faces[i + 1]!) && !seeds.has(faces[i + 2]!)) continue;
      for (let j = 0; j < 3; j++) {
        const a = faces[i + j]!, b = faces[i + (j + 1) % 3]!, key = edgeKey(a, b);
        if (seen.has(key)) continue;
        seen.add(key);
        formEdges.push({ a, b, aa: matrix.slot(a, a), ab: matrix.slot(a, b), bb: matrix.slot(b, b) });
      }
    }
  }
  const faceSlots = lowerPairs(faces, 3);
  const hingeSlots = lowerPairs(hinges, 4);
  const bastingSlots = basting.map(([a, b]) => matrix.slot(a, b));
  const stays: { a: number; b: number; length: number; rigidity: number; aa: number; ab: number; bb: number }[] = [];
  const stayed = new Set<string>();
  for (const run of setup.stayedEdges ?? []) {
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1]!, b = run[i]!, key = edgeKey(a, b);
      if (!edgeFace.has(key) || stayed.has(key)) continue;
      stayed.add(key);
      const length = restLength(a, b) * (setup.stayScale?.[setup.panelOf[a]!] ?? 1);
      stays.push({ a, b, length, rigidity: 1500, aa: matrix.slot(a, a), ab: matrix.slot(a, b), bb: matrix.slot(b, b) });
    }
  }
  for (const [a, b, front] of setup.pocketThreads ?? []) {
    const length = restLength(front, b);
    if (length > 0) stays.push({ a, b, length, rigidity: 12, aa: matrix.slot(a, a), ab: matrix.slot(a, b), bb: matrix.slot(b, b) });
  }
  const tangent = new Float64Array(3);
  const strapEnds = new Set(setup.bracePairs?.flat());
  const straps = setup.bracePairs?.map(([a,b]) => ({ a, b, aa:matrix.slot(a,a), ab:matrix.slot(a,b), bb:matrix.slot(b,b) }));
  const strapGradient = new Float64Array(6);
  function stretch(p: Float64Array, v: number, offset: number) {
    for (let j=0; j<3; j++) strapGradient[offset+j] = p[3*v+j]! - pinTarget[3*v+j]!;
    const length = Math.hypot(strapGradient[offset]!,strapGradient[offset+1]!,strapGradient[offset+2]!);
    if (length) for (let j=0; j<3; j++) strapGradient[offset+j]! /= length;
    return length - freeLength[v]!;
  }
  const stitchSlots = Int32Array.from({ length: S }, (_, q) => matrix.slot(stitches[2 * q]!, stitches[2 * q + 1]!));
  const collarSet = setup.collarSet?.map(s => ({ ...s, slot: matrix.slot(s.a, s.b) }));
  // A long stand loads the back neck through the diagonals. Limit
  // compression there without changing clearance or adding attraction.
  const loadedNeck = collarSet?.some(s => s.diagonal) ? new Set(setup.neckline) : undefined;
  function formStiffness(v: number) {
    return (turned && loadedNeck?.has(v) ? 8 : 1) * FORM_STIFFNESS * area[v]!;
  }
  const tieSlots = Int32Array.from({ length: B }, (_, q) => matrix.slot(ties[2 * q]!, ties[2 * q + 1]!));

  // Cloth near itself by construction is not contact: each vertex's two rings over faces and
  // stitches, so a seam or a dart does not push its own two sides apart.
  function contactNeighbours() {
    const ring: Set<number>[] = Array.from({ length: n }, () => new Set());
    const link = (a: number, b: number) => (ring[a]!.add(b), ring[b]!.add(a));
    for (let t = 0; t < F; t += 1) for (let k = 0; k < 3; k += 1) link(faces[3 * t + k]!, faces[3 * t + ((k + 1) % 3)]!);
    for (let q = 0; q < S; q += 1) link(stitches[2 * q]!, stitches[2 * q + 1]!);
    return ring.map((r, v) => {
      const out = new Set([v, ...r]);
      for (const u of r) for (const w of ring[u]!) out.add(w);
      return out;
    });
  }
  /** This step's contacts: vertex, triangle's three, their weights on the plane, and its normal toward the vertex. */
  const contacts: Contact[] = [];
  const collarEdges = setup.collarShoulders && setup.collarLayer
    ? collarContact(faces, setup.collarLayer, setup.collarShoulders, CONTACT_GAP, setup.collarOverShoulders ? setup.frontLayer : undefined)
    : undefined;
  // The lounge stand and fall both carry reinforcement. The kernel uses
  // this thickness for collar and pleat stacks only; pleats keep theirs.
  const layerHalf = collarEdges && !setup.pleatOf ? 2 * HALF_CLOTH : HALF_CLOTH;
  let packedContacts: Float64Array | undefined;

  const V = new Float64Array(N);
  const inertial = new Float64Array(N);
  const previous = new Float64Array(N);
  // Refresh even on a cache hit: identical connectivity can carry new material,
  // rest geometry or crease weights.
  let assembly = matrix.assembly;
  function uploadPattern() {
    if (!assembly) return;
    for (let v = 0; v < n; v++) assembly.contactStiffness[v] = FORM_STIFFNESS * area[v]!;
    assembly.dinv.set(dinv);
    assembly.weight.set(weight);
  }
  /**
   * Moulds the garment as it stands: its faces rest at their present stretch and skew, within the
   * limits. With `only`, the faces on those vertices; the rest keep the moulding they have.
   */
  function mould(only?: Float64Array) {
    const limit = (x: number, most: number) => Math.max(-most, Math.min(most, x));
    const before = moulded;
    if (before) {
      // Measure against the cut, not the last moulding.
      moulded = undefined;
      updateFaces();
    }
    moulded = new Float64Array(3 * F);
    for (let f = 0; f < F; f++) {
      if (only && !faces.subarray(3*f, 3*f + 3).some(v => only[v])) {
        moulded.set(before?.subarray(3*f, 3*f + 3) ?? [1, 0, 1], 3*f);
        continue;
      }
      const [a, b, c] = [3 * faces[3*f]!, 3 * faces[3*f+1]!, 3 * faces[3*f+2]!];
      if (faces.subarray(3*f, 3*f + 3).some(turnedOver)) {
        moulded.set([1, 0, 1], 3*f);
        continue;
      }
      const [d00, d01, d10, d11] = [dinv[4*f]!, dinv[4*f+1]!, dinv[4*f+2]!, dinv[4*f+3]!];
      let xx = 0, xy = 0, yy = 0; // C = FᵀF
      for (let k = 0; k < 3; k++) {
        const p = X[b+k]! - X[a+k]!, q = X[c+k]! - X[a+k]!;
        const x = p*d00 + q*d10, y = p*d01 + q*d11;
        xx += x*x; xy += x*y; yy += y*y;
      }
      // U = √C in closed form, for a 2 × 2.
      const J = Math.sqrt(Math.max(0, xx*yy - xy*xy)), trace = Math.sqrt(xx + yy + 2*J);
      const u = 1 + limit((xx + J) / trace - 1, MOULD_STRETCH);
      const v = 1 + limit((yy + J) / trace - 1, MOULD_STRETCH);
      const w = limit(xy / trace, MOULD_SKEW), det = u*v - w*w;
      moulded.set([v/det, -w/det, u/det], 3*f);
    }
    applyMould();
    uploadPattern();
    factorPhase = undefined;
  }
  uploadPattern();
  if (assembly) {
    assembly.faces.set(faces);
    assembly.hinges.set(hinges);
    assembly.faceSlots.set(faceSlots);
    assembly.hingeSlots.set(hingeSlots);
  }
  let hingesChanged = true;
  let grad = assembly?.grad ?? new Float64Array(N);
  // solve() returns the WASM positions buffer. Copy its direction into
  // the spent gradient before reusing positions for line-search trials.
  let trial = assembly?.positions ?? new Float64Array(N);
  let retriedStep: number | undefined;
  let nonnegativeBending = false;
  let skippedBending = 0;
  const dist = new Float64Array(n);
  const normal = new Float64Array(N);
  const lagForce = new Float64Array(n);
  const lagNormal = new Float64Array(N);
  let steps = setup.alreadyDressed ? Math.ceil((schedule.sew + 2 * schedule.release) / timestep) : 0;
  // The line search samples every vertex, including the corrected point
  // after projection. On acceptance only the new contact normals are missing.
  let samplesAtX: 'none' | 'distances' | 'complete' = 'none';
  let lastIterations = 0;
  let maxSpeed = 0;

  // A fitted, sampled distance field need not have unit gradient. Use
  // the actual derivative for penalty forces, a unit normal for friction.
  function formGradient(i: number, x: number, y: number, z: number, out = normal): void {
    const e = 1e-6;
    out[i] = (distance(x + e, y, z) - distance(x - e, y, z)) / (2 * e);
    out[i + 1] = (distance(x, y + e, z) - distance(x, y - e, z)) / (2 * e);
    out[i + 2] = (distance(x, y, z + e) - distance(x, y, z - e)) / (2 * e);
  }

  // Store effective distance so projection, friction, deferred probes and
  // both energy backends all see the same contact surface.
  function clothDistance(v: number, x: number, y: number, z: number) {
    return distance(x, y, z) - (setup.formLoft?.[v] ?? 0);
  }

  /** The hands' draw on the cloth behind (`HANDS`), along the figure, added to where the step is heading. */
  function drawBack(h: number): void {
    const k = h * h * GRAVITY * DRAW, g = new Float64Array(3);
    for (let v = 0; v < n; v += 1) {
      const [x, y, z] = [X[3 * v]!, X[3 * v + 1]!, X[3 * v + 2]!];
      if (z > 0 || Math.abs(x) > REACH || turnedOver(v)) continue;
      formGradient(0, x, y, z, g);
      const out = Math.sign(x), into = (out * g[0]! - g[1]!) / (g[0]! ** 2 + g[1]! ** 2 + g[2]! ** 2 || 1);
      inertial[3 * v]! += k * (out - into * g[0]!);
      inertial[3 * v + 1]! += k * (-1 - into * g[1]!);
      inertial[3 * v + 2]! -= k * into * g[2]!;
    }
  }

  /** How firmly the hand lies on each vertex, 0 to 1, and the way it draws it. Both last until it lets go. */
  const palm = new Float64Array(n), way = new Float64Array(N);
  let handOn = false;
  /** Lay the Smooth tool's hand on the cloth round a vertex. */
  function layHand({ vertex, pull }: Hand): void {
    const at = 3 * vertex, here = new Float64Array(3), g = new Float64Array(3);
    formGradient(0, X[at]!, X[at + 1]!, X[at + 2]!, here);
    for (let v = 0; v < n; v += 1) {
      const i = 3 * v;
      const away = Math.hypot(X[i]! - X[at]!, X[i + 1]! - X[at + 1]!, X[i + 2]! - X[at + 2]!);
      if (away >= PALM || turnedOver(v)) continue;
      const w = 1 - smooth(PALM / 2, PALM, away);
      if (w < palm[v]!) continue;
      formGradient(0, X[i]!, X[i + 1]!, X[i + 2]!, g);
      // A hand on the sleeve does not reach the side of the body facing it.
      if (g[0]! * here[0]! + g[1]! * here[1]! + g[2]! * here[2]! <= 0) continue;
      palm[v] = w;
      way.set(pull, i);
    }
  }
  /** Draw all the cloth the hand has passed over, along the figure as in `drawBack`. */
  function drawHand(h: number): void {
    if (!handOn) return;
    const g = new Float64Array(3);
    for (let v = 0; v < n; v += 1) {
      if (!palm[v]) continue;
      const i = 3 * v, k = h * h * GRAVITY * STROKE * palm[v]!;
      const [px, py, pz] = [way[i]!, way[i + 1]!, way[i + 2]!];
      formGradient(0, X[i]!, X[i + 1]!, X[i + 2]!, g);
      const into = (px * g[0]! + py * g[1]! + pz * g[2]!) / (g[0]! ** 2 + g[1]! ** 2 + g[2]! ** 2 || 1);
      inertial[i]! += k * (px - into * g[0]!);
      inertial[i + 1]! += k * (py - into * g[1]!);
      inertial[i + 2]! += k * (pz - into * g[2]!);
    }
  }

  function probe(P: Float64Array, withNormal: boolean, project = false): void {
    if (P === X && samplesAtX === 'complete') return;
    const reuse = P === X && samplesAtX === 'distances';
    samplesAtX = P !== X ? 'none' : withNormal ? 'complete' : 'distances';
    for (let v = 0; v < n; v += 1) {
      const i = 3 * v;
      const x = P[i]!, y = P[i + 1]!, z = P[i + 2]!;
      const d = reuse ? dist[v]! : clothDistance(v, x, y, z);
      dist[v] = d;
      if (withNormal && d < HALF_CLOTH) formGradient(i, x, y, z);
      // A full trial can hit a new part of the form absent from the
      // Hessian. Project to within 10 µm of the clearance, keeping a
      // little compression for friction. Test the corrected energy and
      // fall back to ordinary unprojected backtracking on rejection.
      if (!project || d >= HALF_CLOTH - FORM_COMPRESSION) continue;
      formGradient(i, x, y, z);
      const gx = normal[i]!, gy = normal[i + 1]!, gz = normal[i + 2]!;
      const r = (d - HALF_CLOTH + FORM_COMPRESSION) / Math.max(0.25, gx * gx + gy * gy + gz * gz);
      P[i] = x - r * gx;
      P[i + 1] = y - r * gy;
      P[i + 2] = z - r * gz;
      dist[v] = clothDistance(v, P[i]!, P[i + 1]!, P[i + 2]!);
    }
  }

  interface Phase {
    readonly h: number;
    readonly g: number;
    readonly stitch: number;
    readonly pin: number;
    /** Vent basting, 1 while sewing to 0 once hung. */
    readonly baste: number;
    /** The hands are on the back: the figure does not grip the cloth, but for lapel and collar. */
    readonly hands: boolean;
    readonly divide: boolean;
    readonly friction: number;
    readonly effort: Effort;
  }

  // A gradient-only evaluation must leave the existing factor intact.
  function evaluate(P: Float64Array, ph: Phase, mode: 'energy' | 'gradient' | 'hessian', project = false, ceiling?: number): number {
    const derivatives = mode !== 'energy';
    const assemble = mode === 'hessian';
    if (derivatives) {
      grad.fill(0);
      if (assemble) matrix.clear();
    }
    if (hingesChanged) {
      nonnegativeBending = hingeWeight.every(w => w >= 0);
      assembly?.rest.set(hingeRest);
      assembly?.bend.set(hingeWeight);
      hingesChanged = false;
    }
    const defer = ceiling !== undefined && nonnegativeBending && H > 0;
    if (defer) {
      // Backtracking never projects. Probe the preceding trial's contacts
      // first. A deferred vertex contributes zero penalty to the lower bound.
      for (let v = 0; v < n; v++) {
        const i = 3 * v;
        dist[v] = dist[v]! < HALF_CLOTH ? clothDistance(v, P[i]!, P[i + 1]!, P[i + 2]!) : Infinity;
      }
    } else probe(P, derivatives, project);
    let E = vertexEnergy(P, ph, derivatives, assemble);
    if (assembly && P !== assembly.positions) assembly.positions.set(P);
    const stretch = assembly
      ? assembly.membrane(derivatives, assemble, cloth.mu, cloth.lm, cloth.threads ?? 0, THREAD_ONSET)
      : membrane(P, derivatives, assemble);
    if (assemble && ph.effort.floor) correctMembrane(P, ph.effort.floor * cloth.mu);
    E += stretch;

    // Omitting nonnegative bending gives a lower bound even after rounding:
    // the same contact and spring terms are added in the same order. Only
    // reject here. A passing trial still needs the exact energy below.
    let contactEnergy: number | undefined;
    if (defer) {
      if (E > ceiling && ph.stitch >= 0) {
        skippedBending++;
        return E;
      }
      contactEnergy = contact(P, false, false, false);
      const lower = springs(E + contactEnergy, P, ph, false, false);
      if (lower > ceiling) {
        skippedBending++;
        return lower;
      }

      // A smaller step can hit a surface its predecessor missed. Complete
      // every sample before acceptance, preserving the original sum order
      // if any previously omitted penalty is nonzero.
      let newContact = false;
      for (let v = 0; v < n; v++) {
        if (dist[v] !== Infinity) continue;
        const i = 3 * v;
        dist[v] = clothDistance(v, P[i]!, P[i + 1]!, P[i + 2]!);
        if (dist[v]! < HALF_CLOTH) newContact = true;
      }
      if (newContact) {
        E = vertexEnergy(P, ph, false, false) + stretch;
        const updated = springs(E + contactEnergy, P, ph, false, false);
        if (updated > ceiling) {
          skippedBending++;
          return updated;
        }
      }
    }
    E += assembly ? assembly.bending(derivatives, assemble) : bending(P, derivatives, assemble);
    E += contactEnergy ?? contact(P, derivatives, assemble, ph.effort.floor > 0);
    return springs(E, P, ph, derivatives, assemble);
  }

  function vertexEnergy(P: Float64Array, ph: Phase, derivatives: boolean, assemble: boolean): number {
    let E = 0;
    // Split the rigidity between a gripping shoulder and free slip.
    // With slip, a change at either end changes the length of the whole
    // run. Its fixed contact arc cancels between fitted and current lengths.
    if (straps) for (const {a,b,aa,ab,bb} of straps) {
      if (!freeLength[a] || !freeLength[b]) continue;
      const extension = stretch(P,a,0) + stretch(P,b,3);
      if (extension <= 0) continue;
      const k = .25 * pinStiffness[a]!;
      E += .5 * k * extension * extension;
      if (!derivatives) continue;
      for (let j=0; j<3; j++) {
        grad[3*a+j]! += k * extension * strapGradient[j]!;
        grad[3*b+j]! += k * extension * strapGradient[3+j]!;
      }
      if (assemble) {
        matrix.addOuter(aa,strapGradient,0,0,k);
        matrix.addOuter(ab,strapGradient,0,3,k);
        matrix.addOuter(bb,strapGradient,3,3,k);
      }
    }
    const ih2 = 1 / (ph.h * ph.h);
    for (let v = 0; v < n; v += 1) {
      const m = mass[v]!;
      const span = freeLength[v]!;
      const kPin = span ? 0 : pinStiffness[v]! + (sewPin[v] ? ph.pin : 0);
      if (span) {
        // Elastic brace end. The transverse stiffness comes only from
        // tension. Include the exact tangent so a taut strap can swing.
        for (let j = 0; j < 3; j++) tangent[j] = P[3*v+j]! - pinTarget[3*v+j]!;
        const length = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
        if (length > span) {
          const k = pinStiffness[v]! * (strapEnds.has(v) ? .5 : 1), transverse = k * (length - span) / length;
          E += 0.5 * k * (length - span) ** 2;
          if (derivatives) for (let a = 0; a < 3; a++) {
            grad[3*v+a]! += transverse * tangent[a]!;
            if (assemble) for (let b = 0; b <= a; b++) {
              matrix.addDiagonal(v, a, b, (a === b ? transverse : 0) +
                (k - transverse) * tangent[a]! * tangent[b]! / (length * length));
            }
          }
        }
      }
      if (assemble) matrix.addIdentity(v, m * ih2 + kPin);
      for (let k = 0; k < 3; k += 1) {
        const i = 3 * v + k;
        const dx = P[i]! - inertial[i]!;
        E += 0.5 * m * ih2 * dx * dx;
        if (!derivatives && kPin === 0) continue;
        const dp = P[i]! - pinTarget[i]!;
        E += 0.5 * kPin * dp * dp;
        if (derivatives) {
          grad[i] = grad[i]! + m * ih2 * dx + kPin * dp;
        }
      }
      E += ph.g * m * P[3 * v + 1]!;
      if (derivatives) grad[3 * v + 1] = grad[3 * v + 1]! + ph.g * m;
      // The form.
      const gap = dist[v]! - HALF_CLOTH;
      if (gap < 0) {
        const k = formStiffness(v);
        E += 0.5 * k * gap * gap;
        if (derivatives) {
          for (let a = 0; a < 3; a += 1) {
            grad[3 * v + a] = grad[3 * v + a]! + k * gap * normal[3 * v + a]!;
            if (assemble) for (let b = 0; b <= a; b += 1) matrix.addDiagonal(v, a, b, k * normal[3 * v + a]! * normal[3 * v + b]!);
          }
        }
      }
      // Friction, its normal force and direction from the start of the step.
      const lam = lagForce[v]!;
      if (lam > 0 && (derivatives || ph.friction !== 0)) {
        const [nx, ny, nz] = [lagNormal[3 * v]!, lagNormal[3 * v + 1]!, lagNormal[3 * v + 2]!];
        let [ux, uy, uz] = [P[3 * v]! - previous[3 * v]!, P[3 * v + 1]! - previous[3 * v + 1]!, P[3 * v + 2]! - previous[3 * v + 2]!];
        const un = ux * nx + uy * ny + uz * nz;
        ux -= un * nx;
        uy -= un * ny;
        uz -= un * nz;
        const y = Math.hypot(ux, uy, uz);
        const eps = FRICTION_SPEED * ph.h;
        const c = ph.hands && !turnedOver(v) ? 0 : ph.friction * lam * (1 - palm[v]!);
        E += c * (y < eps ? -(y * y * y) / (3 * eps * eps) + (y * y) / eps + eps / 3 : y);
        if (derivatives) {
          const f1y = y < eps ? -y / (eps * eps) + 2 / eps : 1 / y;
          const s = c * f1y;
          const u = [ux, uy, uz];
          const nn = [nx, ny, nz];
          for (let a = 0; a < 3; a += 1) {
            grad[3 * v + a] = grad[3 * v + a]! + s * u[a]!;
            if (assemble) for (let b = 0; b <= a; b += 1) matrix.addDiagonal(v, a, b, s * ((a === b ? 1 : 0) - nn[a]! * nn[b]!));
          }
        }
      }
    }
    return E;
  }

  function springs(E: number, P: Float64Array, ph: Phase, derivatives: boolean, assemble: boolean): number {
    // A one-sided penalty during assembly only. The sleeve and coat
    // can move freely away from the plane. Release before gravity loads them.
    const divider = ph.divide && setup.support?.divider;
    if (divider) for (let v = 0; v < n; v++) {
      const sign = divider.direction[v]!;
      if (!sign) continue;
      const i = 3 * v;
      const gap = P[i]! - divider.limit[v]!;
      if (sign * gap >= 0) continue;
      const k = (stays.length ? 4 : 1) * SLEEVE_DIVIDER * area[v]!;
      E += 0.5 * k * gap * gap;
      if (derivatives) {
        grad[i] = grad[i]! + k * gap;
        if (assemble) matrix.addDiagonal(v, 0, 0, k);
      }
    }
    // Load the domette as the sewing pins release. Compression modulus
    // per unit depth is a fitting estimate (N/m³), integrated over cloth.
    if (ph.g) for (const roll of rolls) {
      const gap = rollGap(P, roll, derivatives ? rollGradient : undefined);
      if (gap >= 0) continue;
      const k = 4e6 * (ph.g / GRAVITY) * area[roll.v]!;
      E += 0.5 * k * gap * gap;
      if (!derivatives) continue;
      let slot = 0;
      for (let i = 0; i < 3; i++) {
        for (let axis = 0; axis < 3; axis++)
          grad[3 * roll.ids[i]! + axis]! += k * gap * rollGradient[3 * i + axis]!;
        if (assemble) for (let j = 0; j <= i; j++)
          matrix.addOuter(roll.slots[slot++]!, rollGradient, 3 * i, 3 * j, k);
      }
    }
    // Stay tape resists length changes along the edge only. Its Gauss–Newton
    // term leaves the edge free to rotate and follow the shoulder.
    for (const { a, b, length: l, rigidity, aa, ab, bb } of stays) {
      const k = rigidity / l; // trial axial rigidity EA in newtons
      for (let j = 0; j < 3; j++) tangent[j] = P[3 * a + j]! - P[3 * b + j]!;
      const length = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
      const extension = length - l;
      E += 0.5 * k * extension * extension;
      if (!derivatives || !length) continue;
      for (let j = 0; j < 3; j++) {
        tangent[j]! /= length;
        const g = k * extension * tangent[j]!;
        grad[3 * a + j]! += g;
        grad[3 * b + j]! -= g;
      }
      if (assemble) {
        matrix.addOuter(aa, tangent, 0, 0, k);
        matrix.addOuter(ab, tangent, 0, 0, -k);
        matrix.addOuter(bb, tangent, 0, 0, k);
      }
    }
    // Two successive differences of unit tangents, with the stitched
    // spacing set by the stayed armhole. Use a 1 inch smoothing length.
    for (const { ids, body, slots } of curves) {
      const l = restLength(...body[0]!), m = restLength(...body[1]!), r = restLength(...body[2]!);
      if (Math.min(l, m, r) < 1e-9) continue;
      const f = 2 / (l+m), g = 2 / (m+r);
      const w = [f/l, -f/l - (f+g)/m, (f+g)/m + g/r, -g/r];
      // Two quarter-inch allowances. The multiplier is fitted to the
      // drape, separate from the ordinary bending rigidity of the roll.
      const k = cloth.bend * 0.0127 * 300 * 0.0254 ** 2 / m;
      if (assemble) {
        let s = 0;
        for (let u = 1; u < 4; u++) for (let v = 0; v < u; v++) {
          matrix.addSpring(ids[u]!, ids[v]!, slots[s++]!, -k*w[u]!*w[v]!);
        }
      }
      for (let j = 0; j < 3; j++) {
        let d = 0;
        for (let i = 0; i < 4; i++) d += P[3*ids[i]! + j]! * w[i]!;
        E += 0.5*k*d*d;
        if (derivatives) for (let i = 0; i < 4; i++) grad[3*ids[i]! + j]! += k*d*w[i]!;
      }
    }
    // Integrate squared change of tangent along a nearly inextensible
    // strip. Use current paper lengths so pattern edits also update curvature.
    const activeStrips = turned ? allowances.length : beforeTurn;
    for (let strip = 0; strip < activeStrips; strip++) {
      const { a, b, c, width, ab, bc, ac } = allowances[strip]!;
      const l = restLength(a, b), r = restLength(b, c);
      if (l < 1e-9 || r < 1e-9) continue;
      const k = cloth.bend * width * 2 / (l + r);
      const u = 1 / l, w = 1 / r, v = -u - w;
      if (assemble) {
        // Together these three blocks give k [u v w]ᵀ [u v w] per axis.
        matrix.addSpring(a, b, ab, -k * u * v);
        matrix.addSpring(b, c, bc, -k * v * w);
        matrix.addSpring(a, c, ac, -k * u * w);
      }
      for (let j = 0; j < 3; j++) {
        const x = 3 * a + j, y = 3 * b + j, z = 3 * c + j;
        const d = (P[x]! - P[y]!) * u + (P[z]! - P[y]!) * w;
        E += 0.5 * k * d * d;
        if (derivatives) {
          grad[x] = grad[x]! + k * u * d;
          grad[y] = grad[y]! + k * v * d;
          grad[z] = grad[z]! + k * w * d;
        }
      }
    }
    // Midpoint contact shares force equally between the two endpoints.
    // Only the normal penalty acts here. Friction remains at the vertices.
    for (const { a, b, aa, ab, bb } of formEdges) {
      const u = 3 * a, v = 3 * b;
      const x = (P[u]! + P[v]!) / 2, y = (P[u + 1]! + P[v + 1]!) / 2, z = (P[u + 2]! + P[v + 2]!) / 2;
      const loft = setup.formLoft ? (setup.formLoft[a]! + setup.formLoft[b]!) / 2 : 0;
      const gap = distance(x, y, z) - HALF_CLOTH - loft;
      if (gap >= 0) continue;
      const k = FORM_STIFFNESS * (area[a]! + area[b]!) / 4;
      E += 0.5 * k * gap * gap;
      if (!derivatives) continue;
      formGradient(0, x, y, z, edgeGradient);
      for (let j = 0; j < 3; j++) {
        const force = 0.5 * k * gap * edgeGradient[j]!;
        grad[u + j] = grad[u + j]! + force;
        grad[v + j] = grad[v + j]! + force;
      }
      if (assemble) {
        matrix.addOuter(aa, edgeGradient, 0, 0, k / 4);
        matrix.addOuter(ab, edgeGradient, 0, 0, k / 4);
        matrix.addOuter(bb, edgeGradient, 0, 0, k / 4);
      }
    }
    // The shaped stand resists opening. Apply equal and opposite loads
    // to the cloth, with no attachment to the form or prescribed height.
    // As for button ties, bound the tangent stiffness by the axial one.
    if (turned && collarSet) for (const { a, b, span, stiffness, slot } of collarSet) {
      for (let j = 0; j < 3; j++) tangent[j] = P[3*a+j]! - P[3*b+j]!;
      const length = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
      if (length <= span) continue;
      const tension = stiffness * (length - span);
      E += 0.5 * tension * (length - span);
      if (!derivatives) continue;
      if (assemble) matrix.addSpring(a, b, slot, stiffness);
      for (let j = 0; j < 3; j++) {
        const g = tension * tangent[j]! / length;
        grad[3*a+j]! += g;
        grad[3*b+j]! -= g;
      }
    }
    // Stitches.
    for (let s = 0; s < S; s += 1) {
      const a = stitches[2 * s]!;
      const b = stitches[2 * s + 1]!;
      if (assemble) matrix.addSpring(a, b, stitchSlots[s]!, ph.stitch);
      for (let k = 0; k < 3; k += 1) {
        const side = tackSide[s]!;
        const offset = side && k !== 1 ? (k === 0 ? side : -1) * CONTACT_GAP / 2 : 0;
        const d = P[3 * a + k]! - P[3 * b + k]! - offset;
        E += 0.5 * ph.stitch * d * d;
        if (derivatives) {
          grad[3 * a + k] = grad[3 * a + k]! + ph.stitch * d;
          grad[3 * b + k] = grad[3 * b + k]! - ph.stitch * d;
        }
      }
    }
    // Hold the back outside the side body during sewing. Leave room
    // for contact to take over as the temporary guides fade away.
    if (ph.baste) for (let i = 0; i < basting.length; i++) {
      const [a, b] = basting[i]!;
      const stiffness = 500 * ph.baste;
      if (assemble) matrix.addSpring(a, b, bastingSlots[i]!, stiffness);
      for (let k = 0; k < 3; k++) {
        const offset = basting[i]![k + 2]!;
        const d = P[3 * a + k]! - P[3 * b + k]! - offset;
        E += 0.5 * stiffness * d * d;
        if (derivatives) {
          grad[3 * a + k] = grad[3 * a + k]! + stiffness * d;
          grad[3 * b + k] = grad[3 * b + k]! - stiffness * d;
        }
      }
    }
    // Buttons: the stitch's spring, resting `TIE_GAP` long. Its Hessian is taken as the
    // stitch's, stiffness times the identity, which is positive and close at that length.
    for (let s = 0; s < B; s += 1) {
      const a = ties[2 * s]!;
      const b = ties[2 * s + 1]!;
      if (assemble) matrix.addSpring(a, b, tieSlots[s]!, ph.stitch);
      const d = [P[3 * a]! - P[3 * b]!, P[3 * a + 1]! - P[3 * b + 1]!, P[3 * a + 2]! - P[3 * b + 2]!];
      const l = Math.hypot(d[0]!, d[1]!, d[2]!);
      const stretch = l - TIE_GAP;
      E += 0.5 * ph.stitch * stretch * stretch;
      if (derivatives) {
        for (let k = 0; k < 3; k += 1) {
          const g = l > 0 ? (ph.stitch * stretch * d[k]!) / l : 0;
          grad[3 * a + k] = grad[3 * a + k]! + g;
          grad[3 * b + k] = grad[3 * b + k]! - g;
        }
      }
    }
    return E;
  }

  // Scratch for the per-element loops, so they allocate nothing.
  const beta = new Float64Array(6);
  const K0 = new Float64Array(9);
  const K1 = new Float64Array(9);
  const f = new Float64Array(6);
  const dJ = new Float64Array(6);
  const g9 = new Float64Array(9);
  const tri = new Uint32Array(3);

  /** One thread's tension stiffness, a 3×3 on its column of F (fc at `o` in `f`). */
  function threadStiffness(Kc: Float64Array, o: number, l: number, q: number, r: number, th: number): void {
    const il = 1 / Math.max(l, 1e-10);
    const [tx, ty, tz] = [f[o]! * il, f[o + 1]! * il, f[o + 2]! * il];
    const a = 0.5 * th * r;
    const b = 0.5 * th * q * il;
    Kc[0] = (a - b) * tx * tx + b;
    Kc[1] = Kc[3] = (a - b) * tx * ty;
    Kc[2] = Kc[6] = (a - b) * tx * tz;
    Kc[4] = (a - b) * ty * ty + b;
    Kc[5] = Kc[7] = (a - b) * ty * tz;
    Kc[8] = (a - b) * tz * tz + b;
  }

  function membrane(P: Float64Array, derivatives: boolean, assemble: boolean): number {
    const { mu, lm } = cloth;
    const th = cloth.threads ?? 0;
    let E = 0;
    for (let t = 0; t < F; t += 1) {
      const a = (tri[0] = faces[3 * t]!);
      const b = (tri[1] = faces[3 * t + 1]!);
      const c = (tri[2] = faces[3 * t + 2]!);
      const d00 = dinv[4 * t]!;
      const d01 = dinv[4 * t + 1]!;
      const d10 = dinv[4 * t + 2]!;
      const d11 = dinv[4 * t + 3]!;
      for (let k = 0; k < 3; k += 1) {
        const e1 = P[3 * b + k]! - P[3 * a + k]!;
        const e2 = P[3 * c + k]! - P[3 * a + k]!;
        f[k] = e1 * d00 + e2 * d10;
        f[3 + k] = e1 * d01 + e2 * d11;
      }
      const nx = f[1]! * f[5]! - f[2]! * f[4]!;
      const ny = f[2]! * f[3]! - f[0]! * f[5]!;
      const nz = f[0]! * f[4]! - f[1]! * f[3]!;
      const J = Math.max(Math.sqrt(nx * nx + ny * ny + nz * nz), 1e-10);
      const l0 = Math.sqrt(f[0]! * f[0]! + f[1]! * f[1]! + f[2]! * f[2]!);
      const l1 = Math.sqrt(f[3]! * f[3]! + f[4]! * f[4]! + f[5]! * f[5]!);
      const [p0, q0, r0] = thread(l0 - 1);
      const [p1, q1, r1] = thread(l1 - 1);
      const w = weight[t]!;
      E += w * (0.5 * mu * (l0 * l0 + l1 * l1 - 2) - mu * (J - 1) + 0.5 * lm * (J - 1) * (J - 1) + 0.5 * th * (p0 + p1));
      if (!derivatives) continue;
      const [hx, hy, hz] = [nx / J, ny / J, nz / J];
      // ∂J/∂f0 = f1 × n̂, ∂J/∂f1 = n̂ × f0.
      dJ[0] = f[4]! * hz - f[5]! * hy;
      dJ[1] = f[5]! * hx - f[3]! * hz;
      dJ[2] = f[3]! * hy - f[4]! * hx;
      dJ[3] = hy * f[2]! - hz * f[1]!;
      dJ[4] = hz * f[0]! - hx * f[2]!;
      dJ[5] = hx * f[1]! - hy * f[0]!;
      const pr = lm * (J - 1) - mu;
      const t0 = (0.5 * th * q0) / Math.max(l0, 1e-10);
      const t1 = (0.5 * th * q1) / Math.max(l1, 1e-10);
      // β_vc: ∂f_c/∂x_v.
      beta[0] = -(d00 + d10);
      beta[1] = -(d01 + d11);
      beta[2] = d00;
      beta[3] = d01;
      beta[4] = d10;
      beta[5] = d11;
      for (let v = 0; v < 3; v += 1) {
        const b0 = beta[2 * v]!;
        const b1 = beta[2 * v + 1]!;
        for (let k = 0; k < 3; k += 1) {
          const P0 = w * (mu * f[k]! + pr * dJ[k]! + t0 * f[k]!);
          const P1 = w * (mu * f[3 + k]! + pr * dJ[3 + k]! + t1 * f[3 + k]!);
          const gi = 3 * tri[v]! + k;
          grad[gi] = grad[gi]! + b0 * P0 + b1 * P1;
          g9[3 * v + k] = b0 * dJ[k]! + b1 * dJ[3 + k]!;
        }
      }
      if (!assemble) continue;
      threadStiffness(K0, 0, l0, q0, r0, th);
      threadStiffness(K1, 3, l1, q1, r1, th);
      let slot = 6 * t;
      for (let v = 0; v < 3; v += 1) {
        for (let u = 0; u <= v; u += 1) {
          const bb0 = beta[2 * v]! * beta[2 * u]!;
          const bb1 = beta[2 * v + 1]! * beta[2 * u + 1]!;
          matrix.addMembrane(faceSlots[slot++]!, w, mu * (bb0 + bb1), lm, g9, 3 * v, 3 * u, bb0, bb1, K0, K1);
        }
      }
    }
    return E;
  }

  /**
   * Both backends assemble μI + λ dJ dJᵀ, which charges μ for turning or folding a triangle.
   * Add pr·∂²J, whose eigenvalues are ±pr in the triangle's plane, and keep each part above
   * the floor. Across the plane it is a 2×2 in the two deformation columns.
   */
  function correctMembrane(P: Float64Array, floor: number): void {
    const { mu, lm } = cloth;
    for (let t = 0; t < F; t += 1) {
      const a = 3 * faces[3 * t]!, b = 3 * faces[3 * t + 1]!, c = 3 * faces[3 * t + 2]!;
      const d00 = dinv[4 * t]!, d01 = dinv[4 * t + 1]!, d10 = dinv[4 * t + 2]!, d11 = dinv[4 * t + 3]!;
      const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!;
      const vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
      const fx = ux * d00 + vx * d10, fy = uy * d00 + vy * d10, fz = uz * d00 + vz * d10;
      const gx = ux * d01 + vx * d11, gy = uy * d01 + vy * d11, gz = uz * d01 + vz * d11;
      let nx = fy * gz - fz * gy, ny = fz * gx - fx * gz, nz = fx * gy - fy * gx;
      const J = Math.max(Math.sqrt(nx * nx + ny * ny + nz * nz), 1e-10);
      nx /= J; ny /= J; nz /= J;
      const pr = lm * (J - 1) - mu;
      const plus = Math.max(floor, mu + pr), minus = Math.max(floor, mu - pr);
      const inPlane = (plus + minus) / 2, turn = (plus - minus) / 2;
      const q = pr / J;
      const a00 = mu + q * (gx * gx + gy * gy + gz * gz), a11 = mu + q * (fx * fx + fy * fy + fz * fz);
      const a01 = -q * (fx * gx + fy * gy + fz * gz);
      const mean = (a00 + a11) / 2, half = (a00 - a11) / 2, radius = Math.sqrt(half * half + a01 * a01);
      const high = Math.max(floor, mean + radius), low = Math.max(floor, mean - radius);
      const scale = radius > 0 ? (high - low) / (2 * radius) : 0;
      const o00 = (high + low) / 2 + scale * half, o11 = (high + low) / 2 - scale * half, o01 = scale * a01;
      beta[0] = -(d00 + d10); beta[1] = -(d01 + d11);
      beta[2] = d00; beta[3] = d01; beta[4] = d10; beta[5] = d11;
      const w = weight[t]!;
      let slot = 6 * t;
      for (let v = 0; v < 3; v += 1) for (let u = 0; u <= v; u += 1) {
        const v0 = beta[2 * v]!, v1 = beta[2 * v + 1]!, u0 = beta[2 * u]!, u1 = beta[2 * u + 1]!;
        const same = v0 * u0 + v1 * u1;
        matrix.addPlane(faceSlots[slot++]!, w * (inPlane - mu) * same,
          w * (o00 * v0 * u0 + o11 * v1 * u1 + o01 * (v0 * u1 + v1 * u0) - inPlane * same),
          w * turn * (v0 * u1 - v1 * u0), nx, ny, nz);
      }
    }
  }

  const hg = new Float64Array(12);
  const ids = new Uint32Array(4);
  function bending(P: Float64Array, derivatives: boolean, assemble: boolean): number {
    let E = 0;
    for (let h = 0; h < H; h += 1) {
      for (let k = 0; k < 4; k += 1) ids[k] = hinges[4 * h + k]!;
      const theta = dihedral(P, ids[0]!, ids[1]!, ids[2]!, ids[3]!, derivatives ? hg : null);
      // The short way round: a fold pressed past ±180° reads its bend from the other side.
      let d = theta - hingeRest[h]!;
      if (d > Math.PI) d -= 2 * Math.PI;
      else if (d < -Math.PI) d += 2 * Math.PI;
      const w = hingeWeight[h]!;
      E += 0.5 * w * d * d;
      if (!derivatives || !Number.isFinite(theta)) continue;
      for (let a = 0; a < 4; a += 1) {
        for (let i = 0; i < 3; i += 1) {
          const gi = 3 * ids[a]! + i;
          grad[gi] = grad[gi]! + w * d * hg[3 * a + i]!;
        }
        if (!assemble) continue;
        // For ordinary cloth use a positive edge approximation to the
        // Hessian only. Penalise each opposite vertex's motion relative
        // to both edge ends along its face normal. Rigid translations
        // cost zero. Energy and gradient still use the full dihedral.
        if (!coupled[h]) {
          if (a < 2) {
            for (let b = 2; b < 4; b += 1) {
              const base = 10 * h + (b * (b + 1)) / 2;
              matrix.addOuter(hingeSlots[base + a]!, hg, 3 * a, 3 * a, -w);
              matrix.addOuter(hingeSlots[base + b]!, hg, 3 * a, 3 * a, w);
            }
            matrix.addOuter(hingeSlots[10 * h + 2 * a]!, hg, 3 * a, 3 * a, 2 * w);
          }
          continue;
        }
        for (let b = 0; b <= a; b += 1) {
          matrix.addOuter(hingeSlots[10 * h + (a * (a + 1)) / 2 + b]!, hg, 3 * a, 3 * b, w);
        }
      }
    }
    return E;
  }

  const c4 = new Float64Array(4);
  const n3: [number, number, number] = [0, 0, 0];
  const ids4 = new Uint32Array(4);
  /** Each contact contributes ½k·g² when signed separation falls short of the gap by g. */
  function contact(P: Float64Array, derivatives: boolean, assemble: boolean, corrected: boolean): number {
    let E = 0;
    // The kernel handles vertex/face contacts. Edge contacts use the same
    // four-node penalty below on both backends.
    if (packedContacts && assembly) E = assembly.contact(packedContacts, derivatives, assemble);
    for (const { v, tri, w, n: nn, gap, edgeFraction = 0 } of contacts) {
      [ids4[0], ids4[1], ids4[2], ids4[3]] = [v, tri[0], tri[1], tri[2]];
      [c4[0], c4[1], c4[2], c4[3]] = [1 - edgeFraction, -w[0], -w[1], -w[2]];
      let g = -gap;
      for (let a = 0; a < 4; a += 1) for (let k = 0; k < 3; k += 1) g += c4[a]! * nn[k]! * P[3 * ids4[a]! + k]!;
      if (g >= 0) continue;
      const kc = FORM_STIFFNESS * area[v]!;
      E += 0.5 * kc * g * g;
      if (!derivatives) continue;
      // Each vertex's own block alone: the pairs across a contact are off the factor's pattern.
      // The line search sees the whole energy.
      for (let a = 0; a < 4; a += 1) {
        for (let k = 0; k < 3; k += 1) grad[3 * ids4[a]! + k] = grad[3 * ids4[a]! + k]! + kc * g * c4[a]! * nn[k]!;
        if (!assemble) continue;
        matrix.addContact(ids4[a]!, nn, kc * c4[a]! * c4[a]!);
      }
    }
    if (assemble && corrected) boundContacts(P);
    return E;
  }

  /**
   * The pairs left out above would hold a contact's four vertices together. Without them the
   * blocks alone are too soft: each iteration overshoots and the next comes back. Raise each
   * from c² to |c|·Σ|c|, the least diagonal that bounds the whole contact from above.
   */
  function boundContacts(P: Float64Array): void {
    const bound = (v: number, gap: number) => {
      let g = -gap;
      for (let a = 0; a < 4; a += 1) for (let k = 0; k < 3; k += 1) g += c4[a]! * n3[k]! * P[3 * ids4[a]! + k]!;
      if (g >= 0) return;
      const kc = FORM_STIFFNESS * area[v]!;
      const sum = Math.abs(c4[0]!) + Math.abs(c4[1]!) + Math.abs(c4[2]!) + Math.abs(c4[3]!);
      for (let a = 0; a < 4; a += 1) matrix.addContact(ids4[a]!, n3, kc * Math.abs(c4[a]!) * (sum - Math.abs(c4[a]!)));
    };
    const hits = packedContacts;
    if (hits && assembly) for (let i = 0; i < hits.length; i += CONTACT_STRIDE) {
      const v = hits[i]!, t = 3 * hits[i + 1]!, wb = hits[i + 3]!, wc = hits[i + 4]!;
      ids4[0] = v; ids4[1] = faces[t]!; ids4[2] = faces[t + 1]!; ids4[3] = faces[t + 2]!;
      c4[0] = 1; c4[1] = -(1 - wb - wc); c4[2] = -wb; c4[3] = -wc;
      n3[0] = hits[i + 5]!; n3[1] = hits[i + 6]!; n3[2] = hits[i + 7]!;
      bound(v, hits[i + 2]!);
    }
    for (const { v, tri, w, n: nn, gap, edgeFraction = 0 } of contacts) {
      ids4[0] = v; ids4[1] = tri[0]; ids4[2] = tri[1]; ids4[3] = tri[2];
      c4[0] = 1 - edgeFraction; c4[1] = -w[0]; c4[2] = -w[1]; c4[3] = -w[2];
      n3[0] = nn[0]; n3[1] = nn[1]; n3[2] = nn[2];
      bound(v, gap);
    }
  }

  // Hash each vertex once. A contact must lie in the prism obtained by
  // extruding a face along its normal by ±reach. Its box is much tighter
  // than padding by the full reach on all axes.
  // Reuse a power-of-two bucket table. Colliding cells share a chain, but
  // comparing the original keys preserves the exact per-cell traversal order.
  const bits = Math.ceil(Math.log2(Math.max(1, 4 * n)));
  let near: Set<number>[] | undefined;
  let search: ReturnType<typeof wasmContacts> | undefined;
  if (assembly) {
    try {
      search = wasmContacts(setup, contactNeighbours, bits, CONTACT_REACH, CONTACT_GAP, layerHalf, assembly.contactWorker);
    } catch (error) {
      if (setup.factorBackend === 'wasm') throw error;
    }
  }
  let buckets: Int32Array, cellKey: Float64Array, nextVertex: Int32Array;
  const bucket = (id: number) => Math.imul(id, 0x9e3779b1) >>> (32 - bits);
  // A step can push the return through the outer leg. Preserve their
  // order across the fold, but leave edge-on contacts and opposing
  // surfaces between the legs to the usual closest-side rule.
  function reverseHem(v: number, a: number, b: number, c: number, nx: number, nz: number) {
    const { layer, radial } = setup.hemLayers!;
    const side = layer[v]!;
    if (!side || side * (layer[a]! + layer[b]! + layer[c]!) >= 0) return false;
    if (radial[2*v]! * radial[2*a]! + radial[2*v+1]! * radial[2*a+1]! < 0) return false;
    return side * (radial[2*v]! * nx + radial[2*v+1]! * nz) < -0.35;
  }
  // A turned collar's fall lies farther from the figure than the coat. The turn can swing a point of
  // it under the coat, where the closest-side rule would hold it. Only while it is laid: kept on, the
  // evening coat's collar never rests. The lapel is sewn to the fall, not under it.
  const fallen = new Float64Array(3);
  const isLapel = (v: number) => !!setup.frontLayer?.[v] && setup.frontLayer[v]! % 2 === 0;
  function underCoat(P: Float64Array, v: number, a: number, b: number, c: number, nx: number, ny: number, nz: number) {
    const collar = setup.collarLayer;
    if (!laying || !collar) return false;
    const point = collar[v]! > 0, face = collar[a]! > 0 && collar[b]! > 0 && collar[c]! > 0;
    if (point === face || (point ? collarPanel.has(setup.panelOf[a]!) || isLapel(a) || isLapel(b) || isLapel(c)
      : collarPanel.has(setup.panelOf[v]!) || isLapel(v))) return false;
    formGradient(0, P[3 * v]!, P[3 * v + 1]!, P[3 * v + 2]!, fallen);
    return (point ? 1 : -1) * (nx * fallen[0]! + ny * fallen[1]! + nz * fallen[2]!) < -0.25;
  }
  const collarPanel = new Set(Array.from(setup.panelOf).filter((_, v) => setup.collarLayer?.[v]));
  // The fronts keep their order (`frontLayer`) no longer than the collar: where two turned lapels
  // cross at the neck it can drive them against each other, and the coat creeps without end.
  let turned = false, laying = false, laid = false;
  function findContacts(P: Float64Array): void {
    contacts.length = 0;
    packedContacts = search?.(P, turned, !laid);
    if (packedContacts && assembly) {
      if (laying && setup.collarLayer) {
        const hits = packedContacts;
        for (let i = 0; i < hits.length; i += CONTACT_STRIDE) {
          const t = 3 * hits[i+1]!;
          if (underCoat(P, hits[i]!, faces[t]!, faces[t+1]!, faces[t+2]!, hits[i+5]!, hits[i+6]!, hits[i+7]!)) {
            for (let j = i+5; j <= i+7; j++) hits[j] = -hits[j]!;
          }
        }
      }
      if (setup.hemLayers) {
        const hits = packedContacts;
        for (let i = 0; i < hits.length; i += CONTACT_STRIDE) {
          const t = 3 * hits[i+1]!;
          if (reverseHem(hits[i]!, faces[t]!, faces[t+1]!, faces[t+2]!, hits[i+5]!, hits[i+7]!)) {
            for (let j = i+5; j <= i+7; j++) hits[j] = -hits[j]!;
          }
        }
      }
      packedContacts = assembly.stageContacts(packedContacts);
      if (turned) collarEdges?.(P, contacts);
      return;
    }
    near ??= contactNeighbours();
    buckets ??= new Int32Array(2 ** bits);
    cellKey ??= new Float64Array(n);
    nextVertex ??= new Int32Array(n);
    const layers = laid ? undefined : setup.frontLayer;
    const collar = turned && setup.collarLayer;
    const cell = CONTACT_REACH;
    const key = (i: number, j: number, k: number) => ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512);
    buckets.fill(-1);
    for (let v = 0; v < n; v += 1) {
      const id = key(Math.floor(P[3 * v]! / cell), Math.floor(P[3 * v + 1]! / cell), Math.floor(P[3 * v + 2]! / cell));
      const slot = bucket(id);
      cellKey[v] = id;
      nextVertex[v] = buckets[slot]!;
      buckets[slot] = v;
    }
    const lo = new Int32Array(3);
    const hi = new Int32Array(3);
    for (let t = 0; t < F; t += 1) {
      const a = faces[3 * t]!, b = faces[3 * t + 1]!, c = faces[3 * t + 2]!;
      const x = P[3 * a]!, y = P[3 * a + 1]!, z = P[3 * a + 2]!;
      const ux = P[3 * b]! - x, uy = P[3 * b + 1]! - y, uz = P[3 * b + 2]! - z;
      const vx = P[3 * c]! - x, vy = P[3 * c + 1]! - y, vz = P[3 * c + 2]! - z;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-12) continue;
      const d11 = ux * ux + uy * uy + uz * uz;
      const d12 = ux * vx + uy * vy + uz * vz;
      const d22 = vx * vx + vy * vy + vz * vz;
      const det = d11 * d22 - d12 * d12;
      if (det <= 0) continue;
      const ply = collar ? collar[a]! + collar[b]! + collar[c]! : 0;
      for (let r = 0; r < 3; r += 1) {
        const pad = r === 2 && (layers?.[a] || ply) ? cell : cell * Math.abs(r === 0 ? nx : r === 1 ? ny : nz) / l;
        const p = P[3 * a + r]!, q = P[3 * b + r]!, u = P[3 * c + r]!;
        lo[r] = Math.floor((Math.min(p, q, u) - pad) / cell);
        hi[r] = Math.floor((Math.max(p, q, u) + pad) / cell);
      }
      for (let i = lo[0]!; i <= hi[0]!; i += 1)
        for (let j = lo[1]!; j <= hi[1]!; j += 1)
          for (let k = lo[2]!; k <= hi[2]!; k += 1) {
            const cellId = key(i, j, k);
            for (let v = buckets[bucket(cellId)]!; v >= 0; v = nextVertex[v]!) {
              if (cellKey[v] !== cellId) continue;
              const dx = P[3 * v]! - x, dy = P[3 * v + 1]! - y, dz = P[3 * v + 2]! - z;
              // Match opposing fronts along the outward axis. A wrinkled
              // free edge can rotate its local normal through the other
              // front, reversing the direction of an ordinary contact.
              if (layers && layers[v] && layers[a] && setup.panelOf[v] !== setup.panelOf[a] && Math.abs(nz) > 1e-4 * l) {
                const wb = (dx * vy - dy * vx) / nz;
                const wc = (ux * dy - uy * dx) / nz;
                if (wb < 0 || wc < 0 || wb + wc > 1) continue;
                const gap = dz - wb * uz - wc * vz;
                if (Math.abs(gap) <= CONTACT_REACH) {
                  contacts.push({ gap: CONTACT_GAP, v, tri: [a, b, c], w: [1 - wb - wc, wb, wc], n: [0, 0, Math.sign(layers[v]! - layers[a]!)] });
                }
                continue;
              }
              // Across the middle four inches the fall lies behind the stand,
              // including across the join between the two collar halves. Project
              // along the back axis so a flipped triangle cannot reverse the order.
              if (collar && Math.abs(collar[v]!) === 2 && collar[v]! * ply < 0 &&
                  Math.abs(P[3 * v]!) < 0.0508 && Math.abs(nz) > 0.25 * l) {
                const wb = (dx * vy - dy * vx) / nz;
                const wc = (ux * dy - uy * dx) / nz;
                if (wb >= 0 && wc >= 0 && wb + wc <= 1 && Math.abs(dz - wb * uz - wc * vz) < CONTACT_REACH) {
                  contacts.push({ gap: 4 * layerHalf, v, tri: [a, b, c], w: [1 - wb - wc, wb, wc], n: [0, 0, -Math.sign(collar[v]!)] });
                  continue;
                }
              }
              // A face's own vertices are always in its two-ring exclusion.
              // Keep the separate collar rules at the roll.
              if ((!collar || !collar[v]) && (v === a || v === b || v === c)) continue;
              const r1 = dx * ux + dy * uy + dz * uz;
              const r2 = dx * vx + dy * vy + dz * vz;
              const wb = (d22 * r1 - d12 * r2) / det;
              const wc = (d11 * r2 - d12 * r1) / det;
              if (wb < 0 || wc < 0 || wb + wc > 1) continue;
              const height = (dx * nx + dy * ny + dz * nz) / l;
              if (Math.abs(height) > CONTACT_REACH) continue;
              // The stand and fall can be less than two mesh edges
              // apart. Their inside faces meet, even beside the roll.
              if (collar && collar[v] && setup.panelOf[v] === setup.panelOf[a] &&
                  collar[v]! * (collar[a]! + collar[b]! + collar[c]!) < 0) {
                // Allow for the topcloth and the felt undercollar.
                // As the collar rolls, either side of the local tangent
                // plane can face the other ply. Keep the side from the
                // start of the step: a fixed sign can pull separated
                // pieces through one another from the full contact reach.
                const side = Math.sign(height) || -1;
                contacts.push({ gap: 4 * layerHalf, v, tri: [a, b, c], w: [1 - wb - wc, wb, wc], n: [side * nx / l, side * ny / l, side * nz / l] });
                continue;
              }
              if (near[v]!.has(a) || near[v]!.has(b) || near[v]!.has(c)) continue;
              // Within one front, the turned lapel lies over its own
              // chest. Keep the ordinary contact side at edge-on folds.
              let side = Math.sign(height);
              if (turned && layers?.[v] && layers[a] && Math.abs(nz) > 0.25 * l) {
                const order = layers[v]! - Math.max(layers[a]!, layers[b]!, layers[c]!);
                if (order) side = Math.sign(order * nz);
              }
              if (setup.hemLayers && reverseHem(v, a, b, c, side*nx/l, side*nz/l)) side = -side;
              if (underCoat(P, v, a, b, c, side*nx/l, side*ny/l, side*nz/l)) side = -side;
              if (!side) continue;
              // Within the same pleat the three layers are already ordered.
              // The larger safety gap for unrelated panels would prise them apart.
              const stack = setup.pleatOf;
              const id = stack?.[v];
              const same = stack && id && setup.panelOf[a] === setup.panelOf[v] &&
                (stack[a] === id || stack[b] === id || stack[c] === id);
              const gap = same ? 2 * HALF_CLOTH : CONTACT_GAP;
              contacts.push({ gap, v, tri: [a, b, c], w: [1 - wb - wc, wb, wc], n: [side * nx / l, side * ny / l, side * nz / l] });
            }
          }
    }
    if (turned) collarEdges?.(P, contacts);
  }

  // Once loads are constant, a step starting and ending at rest
  // repeats exactly until a pin or hinge changes.
  let stationary = false;
  let vtPairs = 0, eePairs = 0;
  // Only a step with no accepted iterate leaves a factor at the next
  // step's starting geometry, including its contact set and friction anchors.
  let factorPhase: Phase | undefined;
  // A saved fit comes back moulded as it was saved.
  if (setup.alreadyDressed && moulding) mould();
  function resume() {
    V.fill(0);
    maxSpeed = 0;
    stationary = false;
    factorPhase = undefined;
  }

  function step(interactive = false): void {
    if (released) throw new Error('Drape has been destroyed');
    if (stationary) {
      steps++;
      lastIterations = 0;
      return;
    }
    const wasStill = maxSpeed === 0;
    const h = timestep;
    const t = (steps + 1) * h;
    const { sew, release } = schedule;
    // Moving the panels onto the body sets the eventual hang. Only stop
    // early and project trials once the stitches have drawn up.
    const sewn = steps * h >= sew;
    const smoothing = moulding && !moulded && t > sew + 1e-6;
    const ph: Phase = {
      h,
      // The stayed scye can pull the undersleeve through the body
      // as gravity comes on. Keep the temporary guide through loading,
      // then let go before judging the drape.
      divide: !!setup.support?.divider && steps * h < sew + (stays.length ? 1.5 * release : 0),
      // Vents stay basted until the hands let go: their draw would open them.
      baste: basting.length ? 1 - smooth(mouldedAt, mouldedAt + release, t) : 0,
      g: GRAVITY * smooth(sew, sew + release, t),
      stitch: S || B ? cloth.stitch * smooth(0, 0.5, t) : 0,
      pin: PIN_STIFFNESS * (1 - smooth(sew - release, sew, t)),
      // Friction comes in with gravity: while the stitches drag the panels together over the
      // form, it would hold the cloth wherever they left it.
      hands: smoothing,
      friction: FRICTION * smooth(sew, sew + release, t),
      effort: steps * h < laidAt ? LAYING : steps * h < hungAt ? HANGING : SETTLING,
    };
    for (let i = 0; i < N; i += 1) {
      previous[i] = X[i]!;
      inertial[i] = X[i]! + h * V[i]!;
    }
    if (smoothing) drawBack(h);
    drawHand(h);
    laid = steps * h >= schedule.sew + LAY - 1e-6;
    laying = turned && !laid;
    // Replay only the initial weightless steps. Reconstruct velocity from
    // the same two double-precision positions as in an ordinary step.
    const cached = sewing?.lookup(steps, steps * h < sew);
    if (cached) {
      X.set(cached.positions);
      vtPairs = cached.pairs;
      eePairs = 0;
      samplesAtX = 'none';
      factorPhase = undefined;
      lastIterations = 0;
    } else {
      if (!solveStep(ph, sewn, interactive)) {
        // Retry before advancing time, computing velocity or recording sewing.
        // Symbolic ordering and slots depend only on the unchanged mesh.
        X.set(previous);
        samplesAtX = 'none';
        factorPhase = undefined;
        if (!assembly || setup.factorBackend) throw new Error('Unstable Newton step');
        matrix.dispose();
        lease = undefined; // never put the failed factor back in the cache
        matrix = new BlockCholesky(n, faces, edges, H, 'typescript');
        assembly = undefined;
        search = undefined;
        grad = new Float64Array(N);
        trial = new Float64Array(N);
        retriedStep = steps + 1;
        if (!solveStep(ph, sewn, interactive)) {
          X.set(previous);
          samplesAtX = 'none';
          factorPhase = undefined;
          throw new Error('Unstable Newton step after retry');
        }
      }
      eePairs = 0;
      if (collarEdges) for (const hit of contacts) if (hit.edgeFraction !== undefined) eePairs++;
      vtPairs = (packedContacts?.length ?? 0) / CONTACT_STRIDE + contacts.length - eePairs;
      sewing?.save(X, vtPairs);
    }
    // Capture local curvature once, after drawing up the stitches and
    // before gravity loads the garment. Cached sewing follows the same path.
    if (curvedSeams.length && t >= sew) {
      for (const h of curvedSeams) {
        const angle = seamRest[h - seamStart] === 'pressed' ? 0 : dihedral(X, hinges[4 * h]!, hinges[4 * h + 1]!, hinges[4 * h + 2]!, hinges[4 * h + 3]!, null);
        if (!Number.isFinite(angle)) continue;
        hingeRest[h] = angle;
        reinforcement[h] = 1;
        hingeWeight[h] = baseBending(h);
      }
      curvedSeams.length = 0;
      hingesChanged = true;
      factorPhase = undefined;
    }
    maxSpeed = 0;
    for (let v = 0; v < n; v += 1) {
      for (let k = 0; k < 3; k += 1) V[3 * v + k] = (X[3 * v + k]! - previous[3 * v + k]!) / h;
      maxSpeed = Math.max(maxSpeed, Math.hypot(V[3 * v]!, V[3 * v + 1]!, V[3 * v + 2]!));
    }
    stationary = wasStill && maxSpeed === 0 && steps * h >= sew && t >= Math.max(0.5, sew + release) && !ph.baste && (!moulding || !!moulded);
    if (moulding && !moulded && t >= mouldedAt - 1e-6) mould();
    steps += 1;
  }

  function solveStep(ph: Phase, sewn: boolean, interactive: boolean): boolean {
    // Allow the incoming motion plus at least a full implicit gravity step
    // (39 cm at the standard timestep). Sewing can move whole unjoined panels.
    const reach = sewn ? maxSpeed * ph.h + Math.max(0.5, GRAVITY * ph.h * ph.h) : Number.MAX_VALUE;
    findContacts(X);
    // Friction's normal force and direction, from where the step starts.
    probe(X, true);
    for (let v = 0; v < n; v += 1) {
      const gap = dist[v]! - HALF_CLOTH;
      lagForce[v] = gap < 0 ? -formStiffness(v) * gap : 0;
      if (gap < 0) {
        const length = Math.hypot(normal[3 * v]!, normal[3 * v + 1]!, normal[3 * v + 2]!);
        lagForce[v] = lagForce[v]! * length;
        for (let k = 0; k < 3; k += 1) lagNormal[3 * v + k] = normal[3 * v + k]! / (length || 1);
      }
    }

    // Inertia and gravity change the gradient even at unchanged positions.
    // The timestep is fixed. All other stiffness changes invalidate factorPhase.
    const reuse = factorPhase && ph.stitch === factorPhase.stitch && ph.pin === factorPhase.pin
      && ph.friction === factorPhase.friction && ph.hands === factorPhase.hands && ph.baste === factorPhase.baste && ph.divide === factorPhase.divide
      && ph.effort === factorPhase.effort;
    factorPhase = undefined;
    let it = 0;
    // Return after one energy-checked correction while editing. The next
    // ordinary step resumes convergence with the latest targets.
    const limit = interactive && steps * ph.h >= schedule.sew + schedule.release ? 1
      : sewn ? ph.effort.step : ph.effort.sew;
    const drop = STEP_DROP * ph.effort.drop;
    iterations: for (; it < limit; it += 1) {
      const assemble = it !== 0 || !reuse;
      const E = evaluate(X, ph, assemble ? 'hessian' : 'gradient');
      if (!Number.isFinite(E)) return false;
      // A zero right-hand side gives a zero correction for every factor.
      if (grad.every(value => value === 0)) break;
      if (assemble) matrix.factor(() => evaluate(X, ph, 'hessian'));
      if (it === 0) factorPhase = ph;
      const solution = matrix.solve(grad);
      const p = grad;
      let pmax = 0;
      let slope = 0;
      for (let i = 0; i < N; i += 1) {
        const delta = -solution[i]!;
        pmax = Math.max(pmax, Math.abs(delta));
        slope += grad[i]! * delta;
        p[i] = delta;
      }
      if (!Number.isFinite(pmax) || !Number.isFinite(slope)) return false;
      if (pmax < TOLERANCE || !(slope < 0)) break;
      let alpha = 1;
      let rejected = 2;
      for (;;) {
        for (let i = 0; i < N; i += 1) trial[i] = X[i]! + alpha * p[i]!;
        const ceiling = E + 1e-4 * alpha * slope;
        // Most full trials pass. Only pay for the extra bound after a rejection.
        const Et = evaluate(trial, ph, 'energy', sewn && alpha === 1, alpha < 1 ? ceiling : undefined);
        if (Et <= ceiling) {
          // Only backtracks after sewing can skip sizes. Bisect the gap
          // on the original power-of-two grid, keeping a tested step
          // even when the contact energy is not monotone.
          let haveDistances = true;
          while (rejected > 2 * alpha) {
            // The interval spans at most four halvings.
            const candidate = alpha * (rejected >= 8 * alpha ? 4 : 2);
            for (let i = 0; i < N; i++) trial[i] = X[i]! + candidate * p[i]!;
            const bound = E + 1e-4 * candidate * slope;
            haveDistances = evaluate(trial, ph, 'energy', false, bound) <= bound;
            if (haveDistances) alpha = candidate;
            else rejected = candidate;
          }
          // A failed refinement overwrites both positions and distances.
          // Backtracked trials never project, so reconstruct the accepted one.
          if (!haveDistances) {
            for (let i = 0; i < N; i++) trial[i] = X[i]! + alpha * p[i]!;
          }
          factorPhase = undefined;
          // The contact model is local. Even a finite, energy-decreasing
          // candidate cannot move the dressed cloth metres in a single step.
          // Check the actual projected coordinates, not just the direction.
          for (let i = 0; i < N; i++) {
            if (!(Math.abs(trial[i]! - previous[i]!) <= reach)) return false;
          }
          X.set(trial);
          samplesAtX = haveDistances ? 'distances' : 'none';
          // A single correction is already returned in the step result.
          if (limit > 1) onIterate?.(X);
          // During sewing the line search can shrink a large direction to
          // almost no motion. Keep the accepted correction, but avoid another
          // factorisation for a sub-tolerance move with little energy gain.
          const stalled = !sewn && it > 0 && alpha * pmax < TOLERANCE
            && -alpha * slope < n * STEP_DROP;
          if (stalled || (sewn && -slope < n * drop * (it === 0 ? 1 : SECOND_DROP))) {
            it += 1;
            break iterations;
          }
          break;
        }
        if (alpha < 1e-4) break iterations;
        // Deep backtracks near contact often reject many
        // successive halvings. Retain the original minimum trial.
        rejected = alpha;
        alpha = sewn && alpha <= 1 / 8 ? Math.max(alpha / 16, 1 / 16384) : alpha / 2;
      }
    }
    lastIterations = it;
    return true;
  }

  return {
    get time() {
      return steps * timestep;
    },
    step,
    adjustForm(next) {
      if (released || steps * timestep < schedule.sew + schedule.release)
        throw new Error('Figure adjustments require a dressed garment');
      distance = next;
      samplesAtX = 'none';
      resume();
    },
    smooth(hands) {
      if (released || steps * timestep < schedule.sew + schedule.release)
        throw new Error('Smoothing requires a dressed garment');
      if (!hands && !handOn) return;
      handOn = !!hands;
      stationary = false;
      factorPhase = undefined; // The grip under the palm has changed.
      hands?.forEach(layHand);
      if (handOn) return;
      if (moulding && moulded) mould(palm);
      palm.fill(0);
    },
    adjustPattern(next) {
      if (released) throw new Error('Drape has been destroyed');
      checkPattern(setup, steps * timestep, schedule, next);
      rest = next.slice();
      updateFaces();
      uploadPattern();
      for (let h = 0; h < H; h++) hingeWeight[h] = baseBending(h) * reinforcement[h]!;
      hingesChanged = true;
      resume();
    },
    adjustCloth(material) {
      if (released || steps * timestep < schedule.sew + schedule.release) {
        throw new Error('Cloth adjustments require a dressed garment');
      }
      const { density, mu, lm, threads = 0, bend } = material;
      if (!(cloth.bend > 0 && bend > 0)) throw new Error('Cannot rescale zero bending rigidity');
      // All hinge weights include bend, even after pressing.
      if (bend !== cloth.bend) {
        const scale = bend / cloth.bend;
        for (let h = 0; h < H; h++) hingeWeight[h] = hingeWeight[h]! * scale;
        hingesChanged = true;
      }
      if (density !== cloth.density) {
        updateMass(density);
      }
      cloth = { ...cloth, density, mu, lm, threads, bend };
      resume();
    },
    pin(vertices, targets, stiffness, slackLengths) {
      stationary = false;
      vertices.forEach((v, k) => {
        // Moving a pin target changes only the right-hand side.
        if (sewPin[v] || pinStiffness[v] !== stiffness || freeLength[v] || slackLengths) factorPhase = undefined;
        freeLength[v] = slackLengths?.[k] ?? 0;
        sewPin[v] = 0;
        pinStiffness[v] = stiffness;
        for (let c = 0; c < 3; c += 1) pinTarget[3 * v + c] = targets[3 * k + c]!;
      });
    },
    turn(positions, sides) {
      hingesChanged = true;
      stationary = false;
      factorPhase = undefined;
      X.set(positions);
      samplesAtX = 'none';
      V.fill(0);
      const side = new Map((setup.foldEdges ?? []).map(([a, b], i) => [edgeKey(a, b), sides?.[i] ?? 0]));
      // Each fold pressed toward its angle on its side (`Drape.turn`), else the side it now bends to.
      for (const h of foldHinges) {
        const [x0, x2, x3] = [hinges[4 * h]!, hinges[4 * h + 2]!, hinges[4 * h + 3]!];
        const want = side.get(edgeKey(x2, x3)) ?? 0;
        const [u, v] = rest[2 * x2 + 1]! < rest[2 * x3 + 1]! ? [x2, x3] : [x3, x2];
        const left = (rest[2 * v]! - rest[2 * u]!) * (rest[2 * x0 + 1]! - rest[2 * u + 1]!) - (rest[2 * v + 1]! - rest[2 * u + 1]!) * (rest[2 * x0]! - rest[2 * u]!) > 0;
        const sign = want !== 0 ? want * (u === x2 ? 1 : -1) * (left ? 1 : -1) : Math.sign(dihedral(X, x0, hinges[4 * h + 1]!, x2, x3, null)) || 1;
        const laid = want !== 0 && setup.pleatOf?.[x2] && setup.pleatOf[x3];
        const collarRoll = setup.undercollarRoll;
        if (collarRoll && collarRoll.stiffness[x2]! && collarRoll.stiffness[x3]!) {
          hingeRest[h] = sign * (collarRoll.angle[x2]! + collarRoll.angle[x3]!) / 2;
          reinforce(h, (collarRoll.stiffness[x2]! + collarRoll.stiffness[x3]!) / 2);
          continue;
        }
        const roll = setup.rollAngle && (setup.rollAngle[x2]! + setup.rollAngle[x3]!) / 2;
        if (setup.sleevePress) {
          const press = (setup.sleevePress[x2]! + setup.sleevePress[x3]!)/2;
          hingeRest[h] = sign * PLEAT_ANGLE * press;
          reinforce(h, 1 + 150 * press * press);
          continue;
        }
        hingeRest[h] = sign * (laid ? PLEAT_ANGLE : roll || (FOLD_ANGLE * Math.PI) / 180);
        reinforce(h, FOLD_STIFFNESS);
      }
      foldHinges.length = 0;
      for (const [h, a] of standHinges) hingeRest[h] = a;
      standHinges.length = 0;
      // The stand can be reinforced too, but only the fall is padded.
      const onPadding = (v: number) => setup.faced?.[v] && (setup.collarLayer?.[v] ?? 0) >= 0;
      for (const [h, bending] of facedHinges) {
        reinforce(h, bending);
        const [a, b, c, d] = [hinges[4 * h]!, hinges[4 * h + 1]!, hinges[4 * h + 2]!, hinges[4 * h + 3]!];
        if (setup.paddedShape && onPadding(a) && onPadding(b) && onPadding(c) && onPadding(d)) {
          hingeRest[h] = dihedral(setup.paddedShape, a, b, c, d, null);
        }
      }
      facedHinges.length = 0;
      turned = true;
    },
    // A worker can transfer its own copy immediately without a UI timer.
    snapshot: () => Float32Array.from(X),
    // Through a timer, so a caller looping on step and positions lets the page draw.
    positions: () => new Promise((resolve) => setTimeout(() => resolve(Float32Array.from(X)), 0)),
    diagnostics: () => ({ maxSpeed, vtPairs, eePairs, backend: assembly ? 'wasm' : 'typescript', ...(retriedStep && { retriedStep }), newtonIterations: lastIterations, factorisations: matrix.factorisations, skippedBending, blockUpdates: matrix.blockUpdates, storedTargets: matrix.storedTargets, targetBytes: matrix.targetBytes, reusedMatrix: lease?.reused ?? false }),
    destroy() {
      if (!released) lease?.release();
      released = true;
    },
  };
}

/** What `newtonInWorker` posts to `newtonWorker.ts`, in order. */
export type ToWorker =
  | { type: 'init'; frames?: boolean; key: string; girthScale: number; setup: Omit<NewtonSetup, 'distance'>; cloth: Cloth; schedule: Schedule }
  | { type: 'adjustFigure'; input: import('./customFigure').FigureInput }
  | { type: 'adjustPattern'; rest: Float64Array }
  | { type: 'adjustCloth'; material: Material }
  | { type: 'smooth'; hands?: readonly Hand[] }
  | { type: 'step' }
  | { type: 'pin'; vertices: readonly number[]; targets: Float32Array; stiffness: number; slackLengths?: Float32Array }
  | { type: 'turn'; positions: Float32Array; sides?: Int8Array }
  | { type: 'positions' | 'stepAndPositions'; interactive?: boolean };
/** Each command gets a positions result or a ready acknowledgement after any frames. */
export type FromWorker =
  | { type: 'ready' }
  | { type: 'positions'; positions: Float32Array; time: number; diagnostics: ReturnType<Drape['diagnostics']> }
  | { type: 'frame'; positions: Float32Array };

// Viewer resets destroy and replace a drape synchronously. Keep an idle worker
// only until the end of this turn, so a final destroy still frees its memory.
let spareWorker: Worker | undefined;

/**
 * `createNewtonDrape` in a worker (`newtonWorker.ts`), as a `Drape`: steps are queued and run
 * off the page's thread; `positions` waits on them; `time` is as of the last positions. The
 * worker builds the form from the draft's `key` at the requested girth.
 * `onFrame` receives intermediate positions during longer Newton steps.
 */
export function newtonInWorker(girthScale: number, key: string, setup: Omit<NewtonSetup, 'distance'>, cloth: Cloth, schedule: Schedule, onFrame?: (P: Float32Array) => void): WorkerDrape {
  const url = new URL('./newtonWorker.ts', import.meta.url);
  const worker = spareWorker ?? new Worker(url, { type: 'module' });
  spareWorker = undefined;
  let destroyed = false;
  let failure: Error | undefined;
  let pending = 0;
  let pendingCut: Float64Array | undefined;
  const post = (m: ToWorker): void => {
    if (destroyed) throw new Error('Newton worker is closed');
    if (failure) {
      // The viewer handles errors while awaiting positions().
      if (m.type === 'positions' || m.type === 'stepAndPositions') throw failure;
      return;
    }
    // Pointer events can outpace a solve. Only the last valid cut before
    // the next command matters. Flush here to preserve command ordering.
    if (pendingCut) {
      worker.postMessage({ type: 'adjustPattern', rest: pendingCut } satisfies ToWorker);
      pendingCut = undefined;
      pending++;
    }
    if (m.type !== 'positions' && m.type !== 'stepAndPositions') pending++;
    worker.postMessage(m);
  };
  // A restored pose is editable before the worker returns its first frame.
  let time = setup.alreadyDressed ? schedule.sew + 2 * schedule.release : 0;
  let diagnostics: ReturnType<Drape['diagnostics']> = { maxSpeed: 0, vtPairs: 0, eePairs: 0 };
  const waiting: { resolve(p: Float32Array): void; reject(e: Error): void }[] = [];
  function requestPositions(type: 'positions' | 'stepAndPositions', interactive = false): Promise<Float32Array> {
    return new Promise((resolve, reject) => {
      post(interactive ? { type, interactive } : { type });
      waiting.push({ resolve, reject });
    });
  }
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'ready') { pending--; return; }
    if (data.type === 'frame') return onFrame?.(data.positions);
    time = data.time;
    diagnostics = data.diagnostics;
    waiting.shift()?.resolve(data.positions);
  };
  worker.onerror = (e) => {
    e.preventDefault();
    failure = new Error(`Newton worker: ${e.message}`);
    for (const w of waiting.splice(0)) w.reject(failure);
  };
  let fitting: PatternFitting | undefined;
  post({ type: 'init', frames: !!onFrame, key, girthScale, setup, cloth, schedule });
  return {
    get time() {
      return time;
    },
    step: () => post({ type: 'step' }),
    get fitting() {
      return fitting ??= new PatternFitting(setup.rest, rest => {
        if (destroyed) throw new Error('Newton worker is closed');
        if (failure) throw failure;
        checkPattern(setup, time, schedule, rest);
        pendingCut = rest;
      });
    },
    adjustFigure: (input) => post({ type: 'adjustFigure', input }),
    smooth: (hands) => post({ type: 'smooth', ...(hands && { hands }) }),
    adjustCloth: (material) => post({ type: 'adjustCloth', material }),
    pin: (vertices, targets, stiffness, slackLengths) => post({ type: 'pin', vertices, targets, stiffness, ...(slackLengths && { slackLengths }) }),
    turn: (positions, sides) => post({ type: 'turn', positions, ...(sides === undefined ? {} : { sides }) }),
    positions: () => requestPositions('positions'),
    stepAndPositions: interactive => requestPositions('stepAndPositions', interactive),
    diagnostics: () => diagnostics,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      worker.onmessage = worker.onerror = null;
      if (failure || pending || waiting.length || spareWorker) {
        worker.terminate();
        for (const w of waiting.splice(0)) w.reject(new Error('Drape destroyed'));
        return;
      }
      spareWorker = worker;
      queueMicrotask(() => {
        if (spareWorker === worker) {
          spareWorker = undefined;
          worker.terminate();
        }
      });
    },
  };
}

/**
 * The hinge angle between faces (x0, x2, x3) and (x1, x3, x2) about x2–x3; with `out`, its gradient (x0, x1, x2, x3, three each).
 */
export function dihedral(P: ArrayLike<number>, i0: number, i1: number, i2: number, i3: number, out: Float64Array | null): number {
  const [x0x, x0y, x0z] = [P[3 * i0]!, P[3 * i0 + 1]!, P[3 * i0 + 2]!];
  const [x1x, x1y, x1z] = [P[3 * i1]!, P[3 * i1 + 1]!, P[3 * i1 + 2]!];
  const [x2x, x2y, x2z] = [P[3 * i2]!, P[3 * i2 + 1]!, P[3 * i2 + 2]!];
  const [x3x, x3y, x3z] = [P[3 * i3]!, P[3 * i3 + 1]!, P[3 * i3 + 2]!];
  // N1 = (x2 − x0) × (x3 − x0), N2 = (x3 − x1) × (x2 − x1), e = x3 − x2.
  const [ax, ay, az] = [x2x - x0x, x2y - x0y, x2z - x0z];
  const [bx, by, bz] = [x3x - x0x, x3y - x0y, x3z - x0z];
  const [cx, cy, cz] = [x3x - x1x, x3y - x1y, x3z - x1z];
  const [dx, dy, dz] = [x2x - x1x, x2y - x1y, x2z - x1z];
  const N1x = ay * bz - az * by;
  const N1y = az * bx - ax * bz;
  const N1z = ax * by - ay * bx;
  const N2x = cy * dz - cz * dy;
  const N2y = cz * dx - cx * dz;
  const N2z = cx * dy - cy * dx;
  const [ex, ey, ez] = [x3x - x2x, x3y - x2y, x3z - x2z];
  const el = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const s1 = N1x * N1x + N1y * N1y + N1z * N1z;
  const s2 = N2x * N2x + N2y * N2y + N2z * N2z;
  if (s1 === 0 || s2 === 0) return NaN;
  // sin θ = ê · (n̂1 × n̂2), cos θ = n̂1 · n̂2.
  const crx = N1y * N2z - N1z * N2y;
  const cry = N1z * N2x - N1x * N2z;
  const crz = N1x * N2y - N1y * N2x;
  const theta = Math.atan2((ex * crx + ey * cry + ez * crz) / el, N1x * N2x + N1y * N2y + N1z * N2z);
  if (out !== null) {
    const a0 = ((x0x - x3x) * ex + (x0y - x3y) * ey + (x0z - x3z) * ez) / el;
    const a1 = ((x1x - x3x) * ex + (x1y - x3y) * ey + (x1z - x3z) * ez) / el;
    const b0 = ((x0x - x2x) * ex + (x0y - x2y) * ey + (x0z - x2z) * ez) / el;
    const b1 = ((x1x - x2x) * ex + (x1y - x2y) * ey + (x1z - x2z) * ez) / el;
    const q1 = [N1x / s1, N1y / s1, N1z / s1];
    const q2 = [N2x / s2, N2y / s2, N2z / s2];
    for (let c = 0; c < 3; c += 1) {
      out[c] = -el * q1[c]!;
      out[3 + c] = -el * q2[c]!;
      out[6 + c] = -a0 * q1[c]! - a1 * q2[c]!;
      out[9 + c] = b0 * q1[c]! + b1 * q2[c]!;
    }
  }
  return theta;
}

/**
 * A symmetric positive-definite matrix over the cloth's coordinates, held as 3×3 blocks per
 * vertex pair on the pattern of its Cholesky factor (vertices in elimination order),
 * factored in place.
 */
class BlockCholesky {
  private readonly n: number;
  /** Vertex → elimination position. */
  private readonly position: Uint32Array;
  /** Each column's blocks, from `start[k]`: its diagonal, then the blocks below it. */
  private readonly start: Uint32Array;
  /** Each block's row position. */
  private readonly rows: Uint32Array;
  /** Per column, the blocks its elimination updates, one per pair of blocks below its diagonal. */
  private readonly updateStart: Uint32Array;
  private readonly updates: Uint8Array | Uint32Array;
  /** Assembly is row-major. Shared WASM pairs rows in the completed factor. */
  private values: Float64Array;
  /** First scalar of each diagonal block, indexed by the original vertex. */
  private readonly diagonal: Uint32Array;
  /** Factorisations so far. */
  factorisations = 0;

  get assembly() { return this.kernel?.assembly; }

  readonly blockUpdates: number;

  get targetBytes(): number {
    return this.updates.byteLength + (this.kernel?.baseBytes ?? 0);
  }

  get storedTargets(): number {
    return this.updates.length;
  }

  dispose() { this.kernel?.dispose(); }

  private readonly kernel: ReturnType<typeof wasmFactor> | undefined;

  constructor(n: number, faces: Uint32Array, links: Uint32Array, hingeCount: number, backend: NewtonSetup['factorBackend'], spawn?: () => Worker) {
    this.n = n;
    const { position, below } = eliminationPattern(n, faces, links);
    this.position = position;
    this.start = new Uint32Array(n + 1);
    const rows: number[] = [];
    for (let k = 0; k < n; k += 1) {
      this.start[k] = rows.length;
      rows.push(k, ...below[k]!.map((v) => this.position[v]!).sort((a, b) => a - b));
    }
    this.start[n] = rows.length;
    this.diagonal = Uint32Array.from(position, k => 9 * this.start[k]!);
    this.rows = Uint32Array.from(rows);
    // Eliminating k makes its d lower neighbours a clique. The first, j,
    // therefore has at least the remaining d-1 rows below it. If it has
    // exactly those rows, its entire update list is the tail of k's list
    // after the d updates to j itself. Share those indices, never the values.
    this.updateStart = new Uint32Array(n);
    let count = 0;
    let work = 0;
    let maxDepth = 0;
    for (let k = 0; k < n; k++) {
      const d = below[k]!.length;
      maxDepth = Math.max(maxDepth, d);
      const pairs = d * (d + 1) / 2;
      work += pairs;
      // Inherited offsets are always positive. Zero means allocate a new list.
      if (!this.updateStart[k]) {
        this.updateStart[k] = count;
        count += pairs;
      }
      if (d > 1) {
        const j = this.rows[this.start[k]! + 1]!;
        if (below[j]!.length === d - 1) this.updateStart[j] = this.updateStart[k]! + d;
      }
    }
    this.blockUpdates = work;
    // Every update to j lands between its diagonal and its last lower block.
    // Shared suffixes still refer to the same destination columns.
    // WASM caches a base per block. Only pack when that still saves space.
    const baseBytes = backend === 'typescript' ? 0 : this.rows.byteLength;
    const TargetArray = maxDepth <= 255 && 3 * count > baseBytes ? Uint8Array : Uint32Array;
    let kernel;
    if (backend !== 'typescript') {
      try {
        // Small matrices rarely amortise the helper wake-up.
        kernel = wasmFactor(this.start, this.rows, this.updateStart, count, faces.length / 3, hingeCount,
          TargetArray, work >= 1_000_000 ? spawn : undefined);
      } catch (error) {
        // A browser policy can disallow WASM, or the matrix can exceed wasm32 memory.
        if (backend === 'wasm') throw error;
      }
    }
    kernel?.setVertexOrder(position);
    kernel?.assembly.diagonal.set(this.diagonal);
    this.kernel = kernel;
    const updates = kernel?.updates ?? new TargetArray(count);
    let next = 0;
    for (let k = 0; k < n; k += 1) {
      if (this.updateStart[k]! < next) continue; // Already filled by an earlier column.
      // Store the updates by destination column to write nearby
      // blocks consecutively, especially in the dense tail of the factor.
      const end = this.start[k + 1]!;
      for (let b = this.start[k]! + 1; b < end; b += 1) {
        const j = this.rows[b]!;
        let target = this.start[j]!;
        const base = TargetArray === Uint8Array ? target : 0;
        for (let a = b; a < end; a += 1) {
          const i = this.rows[a]!;
          // Elimination makes these rows a clique. Each must occur
          // in column j and both lists are in increasing row order.
          while (this.rows[target]! < i) target += 1;
          updates[next++] = target - base;
        }
      }
    }
    this.updates = updates;
    this.values = kernel?.values ?? new Float64Array(9 * rows.length);
  }

  clear(): void {
    if (this.kernel?.clear) this.kernel.clear();
    else this.values.fill(0);
  }

  /** The block at row position `i` of column `j`, `i` below `j`: found in the column's sorted rows. */
  private block(i: number, j: number): number {
    let [lo, hi] = [this.start[j]! + 1, this.start[j + 1]! - 1];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.rows[mid]! < i) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /** Packed block index with low bits for transpose (1) or diagonal (2). */
  slot(va: number, vb: number): number {
    const [pa, pb] = [this.position[va]!, this.position[vb]!];
    if (pa === pb) return 4 * this.start[pa]! + 2;
    return pa > pb ? 4 * this.block(pa, pb) : 4 * this.block(pb, pa) + 1;
  }

  addDiagonal(v: number, row: number, col: number, value: number): void {
    const t = this.diagonal[v]!;
    this.values[t + 3 * row + col]! += value;
    if (row !== col) this.values[t + 3 * col + row]! += value;
  }

  addIdentity(v: number, value: number): void {
    const t = this.diagonal[v]!;
    this.values[t]! += value;
    this.values[t + 4]! += value;
    this.values[t + 8]! += value;
  }

  addSpring(a: number, b: number, slot: number, stiffness: number): void {
    this.addIdentity(a, stiffness);
    this.addIdentity(b, stiffness);
    // The cross block is a scaled identity in either orientation.
    const t = 9 * (slot >> 2);
    this.values[t]! -= stiffness;
    this.values[t + 4]! -= stiffness;
    this.values[t + 8]! -= stiffness;
  }

  addContact(v: number, normal: readonly number[], weight: number): void {
    const t = this.diagonal[v]!;
    for (let i = 0; i < 3; i++) {
      const w = weight * normal[i]!;
      for (let j = 0; j < 3; j++) this.values[t + 3 * i + j]! += w * normal[j]!;
    }
  }

  /** Write each membrane row directly, preserving the order of the two gradient factors. */
  addMembrane(slot: number, w: number, diagonal: number, lm: number, g: Float64Array,
              a: number, b: number, bb0: number, bb1: number, K0: Float64Array, K1: Float64Array): void {
    const L = this.values;
    const base = 9 * (slot >> 2);
    const stride = slot & 1 ? 3 : 1;
    const x = g[b]!, y = g[b + 1]!, z = g[b + 2]!;
    for (let i = 0; i < 3; i += 1) {
      const h = lm * g[a + i]!;
      const j = 3 * i;
      const t = base + (slot & 1 ? i : j);
      L[t] = L[t]! + w * ((i === 0 ? diagonal : 0) + h * x + bb0 * K0[j]! + bb1 * K1[j]!);
      L[t + stride] = L[t + stride]! + w * ((i === 1 ? diagonal : 0) + h * y + bb0 * K0[j + 1]! + bb1 * K1[j + 1]!);
      L[t + 2 * stride] = L[t + 2 * stride]! + w * ((i === 2 ? diagonal : 0) + h * z + bb0 * K0[j + 2]! + bb1 * K1[j + 2]!);
    }
  }

  /** Add s·I + p·n nᵀ + c·[n]×, transposed with the slot. */
  addPlane(slot: number, s: number, p: number, c: number, x: number, y: number, z: number): void {
    const L = this.values, t = 9 * (slot >> 2);
    if (slot & 1) c = -c;
    const xy = p * x * y, xz = p * x * z, yz = p * y * z;
    L[t]! += s + p * x * x;
    L[t + 1]! += xy + c * z;
    L[t + 2]! += xz - c * y;
    L[t + 3]! += xy - c * z;
    L[t + 4]! += s + p * y * y;
    L[t + 5]! += yz + c * x;
    L[t + 6]! += xz + c * y;
    L[t + 7]! += yz - c * x;
    L[t + 8]! += s + p * z * z;
  }

  /** Accumulate a hinge's rank-one update directly in storage order. */
  addOuter(slot: number, g: Float64Array, a: number, b: number, w: number): void {
    const A = this.values;
    const t = 9 * (slot >> 2);
    if (slot & 1) [a, b] = [b, a];
    const x = w * g[a]!, y = w * g[a + 1]!, z = w * g[a + 2]!;
    const u = g[b]!, v = g[b + 1]!, r = g[b + 2]!;
    A[t] = A[t]! + x * u;
    A[t + 1] = A[t + 1]! + x * v;
    A[t + 2] = A[t + 2]! + x * r;
    A[t + 3] = A[t + 3]! + y * u;
    A[t + 4] = A[t + 4]! + y * v;
    A[t + 5] = A[t + 5]! + y * r;
    A[t + 6] = A[t + 6]! + z * u;
    A[t + 7] = A[t + 7]! + z * v;
    A[t + 8] = A[t + 8]! + z * r;
  }

  /** Factors the assembled matrix in place. Unrolled: this is most of a Newton step. */
  factor(reassemble: () => void): void {
    const { values: L, start, updates, updateStart, n } = this;
    this.factorisations += 1;
    if (this.kernel) return this.kernel.run(values => {
      this.values = values;
      reassemble();
    });
    for (let k = 0; k < n; k += 1) {
      const s0 = start[k]!;
      const s1 = start[k + 1]!;
      const d = 9 * s0;
      // The diagonal block's own Cholesky factor, lower.
      const a00 = Math.sqrt(Math.max(L[d]!, 1e-12));
      const a10 = L[d + 3]! / a00;
      const a20 = L[d + 6]! / a00;
      const a11 = Math.sqrt(Math.max(L[d + 4]! - a10 * a10, 1e-12));
      const a21 = (L[d + 7]! - a20 * a10) / a11;
      const a22 = Math.sqrt(Math.max(L[d + 8]! - a20 * a20 - a21 * a21, 1e-12));
      L[d] = a00;
      L[d + 1] = 0;
      L[d + 2] = 0;
      L[d + 3] = a10;
      L[d + 4] = a11;
      L[d + 5] = 0;
      L[d + 6] = a20;
      L[d + 7] = a21;
      L[d + 8] = a22;
      // Each block below: B Lₖₖ⁻ᵀ, row by row.
      for (let b = s0 + 1; b < s1; b += 1) {
        const o = 9 * b;
        for (let r = 0; r < 3; r += 1) {
          const x0 = L[o + 3 * r]! / a00;
          const x1 = (L[o + 3 * r + 1]! - a10 * x0) / a11;
          const x2 = (L[o + 3 * r + 2]! - a20 * x0 - a21 * x1) / a22;
          L[o + 3 * r] = x0;
          L[o + 3 * r + 1] = x1;
          L[o + 3 * r + 2] = x2;
        }
      }
      // The blocks it updates: (i, j) less Lᵢₖ Lⱼₖᵀ.
      let u = updateStart[k]!;
      for (let b = s0 + 1; b < s1; b += 1) {
        const base = updates instanceof Uint8Array ? start[this.rows[b]!]! : 0;
        const ob = 9 * b;
        const q0 = L[ob]!, q1 = L[ob + 1]!, q2 = L[ob + 2]!, q3 = L[ob + 3]!, q4 = L[ob + 4]!, q5 = L[ob + 5]!, q6 = L[ob + 6]!, q7 = L[ob + 7]!, q8 = L[ob + 8]!;
        for (let a = b; a < s1; a += 1) {
          const oa = 9 * a;
          const p0 = L[oa]!, p1 = L[oa + 1]!, p2 = L[oa + 2]!, p3 = L[oa + 3]!, p4 = L[oa + 4]!, p5 = L[oa + 5]!, p6 = L[oa + 6]!, p7 = L[oa + 7]!, p8 = L[oa + 8]!;
          const t = 9 * (base + updates[u]!);
          u += 1;
          L[t] = L[t]! - (p0 * q0 + p1 * q1 + p2 * q2);
          L[t + 1] = L[t + 1]! - (p0 * q3 + p1 * q4 + p2 * q5);
          L[t + 2] = L[t + 2]! - (p0 * q6 + p1 * q7 + p2 * q8);
          L[t + 3] = L[t + 3]! - (p3 * q0 + p4 * q1 + p5 * q2);
          L[t + 4] = L[t + 4]! - (p3 * q3 + p4 * q4 + p5 * q5);
          L[t + 5] = L[t + 5]! - (p3 * q6 + p4 * q7 + p5 * q8);
          L[t + 6] = L[t + 6]! - (p6 * q0 + p7 * q1 + p8 * q2);
          L[t + 7] = L[t + 7]! - (p6 * q3 + p7 * q4 + p8 * q5);
          L[t + 8] = L[t + 8]! - (p6 * q6 + p7 * q7 + p8 * q8);
        }
      }
    }
  }

  /** The factor's own solution for `b`, cloth coordinates. */
  solve(b: Float64Array): Float64Array {
    if (this.kernel) {
      this.kernel.rhs.set(b);
      this.kernel.solve();
      return this.kernel.rhs;
    }
    const rhs = this.permute(b);
    this.applyFactor(rhs);
    return this.unpermute(rhs);
  }

  private permute(b: Float64Array): Float64Array {
    const out = new Float64Array(b.length);
    for (let v = 0; v < this.n; v += 1) for (let c = 0; c < 3; c += 1) out[3 * this.position[v]! + c] = b[3 * v + c]!;
    return out;
  }

  private unpermute(x: Float64Array): Float64Array {
    const out = new Float64Array(x.length);
    for (let v = 0; v < this.n; v += 1) for (let c = 0; c < 3; c += 1) out[3 * v + c] = x[3 * this.position[v]! + c]!;
    return out;
  }

  /** (LLᵀ)⁻¹ r, elimination order. */
  private applyFactor(y: Float64Array): void {
    const L = this.values;
    for (let k = 0; k < this.n; k += 1) {
      const d = 9 * this.start[k]!;
      const y0 = y[3 * k]! / L[d]!;
      const y1 = (y[3 * k + 1]! - L[d + 3]! * y0) / L[d + 4]!;
      const y2 = (y[3 * k + 2]! - L[d + 6]! * y0 - L[d + 7]! * y1) / L[d + 8]!;
      y[3 * k] = y0;
      y[3 * k + 1] = y1;
      y[3 * k + 2] = y2;
      for (let b = this.start[k]! + 1; b < this.start[k + 1]!; b += 1) {
        const o = 9 * b;
        const i = this.rows[b]!;
        for (let rr = 0; rr < 3; rr += 1) y[3 * i + rr] = y[3 * i + rr]! - (L[o + 3 * rr]! * y0 + L[o + 3 * rr + 1]! * y1 + L[o + 3 * rr + 2]! * y2);
      }
    }
    for (let k = this.n - 1; k >= 0; k -= 1) {
      const d = 9 * this.start[k]!;
      let [s0, s1, s2] = [y[3 * k]!, y[3 * k + 1]!, y[3 * k + 2]!];
      for (let b = this.start[k]! + 1; b < this.start[k + 1]!; b += 1) {
        const o = 9 * b;
        const i = this.rows[b]!;
        const [x0, x1, x2] = [y[3 * i]!, y[3 * i + 1]!, y[3 * i + 2]!];
        s0 -= L[o]! * x0 + L[o + 3]! * x1 + L[o + 6]! * x2;
        s1 -= L[o + 1]! * x0 + L[o + 4]! * x1 + L[o + 7]! * x2;
        s2 -= L[o + 2]! * x0 + L[o + 5]! * x1 + L[o + 8]! * x2;
      }
      const x2 = s2 / L[d + 8]!;
      const x1 = (s1 - L[d + 7]! * x2) / L[d + 4]!;
      const x0 = (s0 - L[d + 3]! * x1 - L[d + 6]! * x2) / L[d]!;
      y[3 * k] = x0;
      y[3 * k + 1] = x1;
      y[3 * k + 2] = x2;
    }
  }
}
