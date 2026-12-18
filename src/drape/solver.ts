/**
 * What a solver is handed (`Cloth`, `DrapeSetup`, `Schedule`) and what it gives back (`Drape`).
 */

export interface Cloth {
  /** Kilograms per square metre. Worsted suiting is about 0.28–0.34. */
  readonly density: number;
  /** Membrane: shear and bulk, N/m. */
  readonly mu: number;
  readonly lm: number;
  /**
   * Bending rigidity, N·m. Each hinge's weight is this times 3|e|²/(A₁+A₂), its edge and its
   * two triangles flat (discrete shells), so the cloth bends alike at any mesh spacing.
   */
  readonly bend: number;
  /** A pressed crease's hinges: this many times `bend`, pressed flat. */
  readonly creaseStiffness: number;
  /** Stitch spring, N/m. */
  readonly stitch: number;
  /** Seconds per step. */
  readonly timestep?: number;
  /**
   * Warp and weft, N/m: a pull along each thread when it is stretched, none when it is pushed
   * shorter. The membrane alone is the same every way, so a cloth soft in shear, as a weave
   * is, would be soft along its threads too. Threads run along the pattern's own axes.
   */
  readonly threads?: number;
}

export interface Schedule {
  /** Seconds sewn weightless with the pins holding. */
  readonly sew: number;
  /** Seconds over which the pins let go and the weight comes on. */
  readonly release: number;
}

export interface DrapeSetup {
  /** Flat rest, x,y per vertex, metres. */
  readonly rest: Float64Array;
  /** Where each vertex starts, x,y,z, metres. */
  readonly start: Float32Array;
  readonly faces: Uint32Array;
  /** Which panel each vertex is on. */
  readonly panelOf: Uint16Array;
  /** Vertex pairs sewn together. */
  readonly stitches: readonly (readonly [number, number])[];
  /**
   * Buttons: a point on one front held to the same point on the other, the two lying face to
   * face a cloth's thickness apart.
   */
  readonly ties?: readonly (readonly [number, number])[];
  /** Vertices held where they start while sewing. */
  readonly pins: readonly number[];
  readonly creaseEdges: readonly (readonly [number, number])[];
  /** Edges where the cloth is turned back on itself (`FOLD_ANGLE`). */
  readonly foldEdges?: readonly (readonly [number, number])[];
  /** Per face, its cloth's stretch stiffness over `cloth.mu` and `cloth.lm`; 1 when absent. */
  readonly faceStiffness?: Float32Array;
  /** Per face, its bending stiffness over `cloth.bend`; 1 when absent. */
  readonly faceBending?: Float32Array;
}

export interface Drape {
  readonly time: number;
  /** One step. */
  step(): void;
  /** Pin each vertex to its target (metres, x,y,z per vertex in order), at `stiffness` N/m. Optional free lengths (m) turn the pins into tension-only straps. */
  pin(vertices: readonly number[], targets: Float32Array, stiffness: number, slackLengths?: Float32Array): void;
  /**
   * Every vertex moved to `positions` (metres), at rest, and each fold pressed from then on
   * : a lapel and a collar turned once the garment is sewn. `sides`, one per
   * `foldEdges` entry, says which way each is pressed: the sign of its bend with the edge
   * running up the cloth (rest y rising) and the first face on its left; 0, the way it bends now.
   */
  turn?(positions: Float32Array, sides?: Int8Array): void;
  positions(): Promise<Float32Array>;
  diagnostics(): { maxSpeed: number; vtPairs: number; eePairs: number };
  destroy(): void;
}
