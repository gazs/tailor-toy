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

// CPG Diagram 58B, p. 126: "9 is two seams in front of the lapel, mark up 2ins. to 10".
// GUESSED: the two ¼″ seams come off the 2″, leaving 1½″ finished from the notch.
export const CPG_PEAK_END = 2 - 2 * 0.25;

/** The finished collar end on a CPG peak, always short of the lapel point. */
export function cpgPeakEnd(top: number) {
  return Math.min(CPG_PEAK_END, top - FREE_TIP);
}
