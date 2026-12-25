// Lee Marsh, https://youtu.be/Mdxycv3bgp0?t=816 (mark), 15:30 (outline),
// 24:24 (cut). Walk back along the existing peak, in inches, from the
// tip (3⅛, 4⅝) to the collar meeting mark (4, 3⅜). Keep the coat's width.
export const PEAK_MOUTH = Math.hypot(4 - 3.125, 4.625 - 3.375);

// Fitting allowances, not measurements from Marsh. Keep the last eighth
// beyond the seam and give the free edge a little clearance when turned.
export const FREE_TIP = 0.125;
export const TIP_CLEARANCE = 4 * Math.PI / 180;

export function peakReach(top: number) {
  // Retain a stitch on unusually short, adjusted peaks.
  return Math.max(0.25, top - PEAK_MOUTH);
}
