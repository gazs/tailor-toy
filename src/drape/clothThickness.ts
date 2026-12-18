import { CM_PER_IN } from '../units';

/** Nominal single ply of worsted, shared by contact and display. */
export const HALF_CLOTH = 0.0003; // metres
export const CLOTH_INCHES = 2 * HALF_CLOTH * 100 / CM_PER_IN;

/** Running yard at the weight control's standard 58-inch width. */
export const REFERENCE_OZ = 14.25;

/** Estimate a single ply at constant bulk density. The finish alone
 * doesn't give us the actual loft or compression of the sample. */
export function thicknessInches(oz: number): number {
  return CLOTH_INCHES * (oz / REFERENCE_OZ);
}
