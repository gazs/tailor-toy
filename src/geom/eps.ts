/**
 * Tolerance constants shared across the geometry core. Centralised so every
 * "is this basically zero / basically the same point / basically snapped"
 * decision uses the same number instead of a scattered magic literal.
 */

/**
 * General-purpose numeric epsilon for floating point comparisons in world
 * units (inches) — e.g. treating two points as coincident, or a cross
 * product as zero (collinear). Deliberately tiny relative to any real
 * tailoring dimension; it exists to absorb floating-point error, not to
 * express a real-world tolerance.
 */
export const EPS = 1e-9;

/**
 * Pointer snapping radius, in **screen pixels** (not world inches), so
 * snapping feels consistent regardless of zoom level. Used by the inspect
 * tool's point pick.
 */
export const SNAP_PX = 8;

/**
 * Flattening tolerance in inches: the maximum a polyline approximation of a
 * curve may deviate from the true curve. At 1/1000in this is an order of
 * magnitude finer than a pencil line, so area, containment and bounding-box
 * results computed from a flattened path are exact for any practical purpose.
 */
export const FLATTEN_TOL = 0.001;
