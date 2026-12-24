import { frontCount, backCount, type Rates } from './crownEase';
import { crownRuns, isCoatFront } from './coatSleeves';
import type { DrapeMesh } from './mesh';

export interface CrownPreset {
  name: string;
  note: string;
  shares: Rates | null;
}

const sum = (values: Rates) => values.reduce((a,b) => a+b,0);
const scale = (values: Rates, total = 1) => values.map(v => total*v/sum(values));

// Sytner VI, pp.31–32 describes the faults. The split and the weights
// are trial settings, with the rear held fixed across all three studies.
const sytner = (weights: Rates) => [...scale(weights, 2/3), ...scale([4,3,2,1], 1/3)];
export const balancedTrial = {
  name: 'Sytner · Balanced trial',
  shares: sytner([1,2,4,5,5,3]),
  note: 'Keep fullness above the front pitch and below the very top. The ⅔ front split is a trial setting.',
};

export const smoothCrown = {
  name: 'Fit · Smooth crown', shares: scale([1,2,3,7,13,19, 21,19,14,1]),
  note: 'CPG fitting trial. Taper above FP, carry fullness across the shoulder and leave the last section at BP nearly plain.'
};

// Marsh marks the rounds on a flat lightweight sleeve at 20:10.
// Section weights are our CPG interpretation, not percentages he gives.
export const marshTrial = {
  name: 'Lee Marsh · Two curves',
  shares: scale([0,0,6,16,22,10, 10,21,15,0]),
  plainShoulder: 0.25,
  note: 'Lightweight trial · 54% front, 46% back. Ease the two curves. Leave ¼″ plain each side of the shoulder seam and sew plain at the pitches.',
};

// The CPG sleeve has no marks corresponding exactly to LAB 2/3 or MTOC
// P/S. These mappings are fitting trials. All arrays walk FP to BP.
export function crownPresets(mesh: DrapeMesh): CrownPreset[] {
  const runs = crownRuns(mesh.seams).filter(s => s.b === 'topsleeve');
  const front = runs.find(s => isCoatFront(s.a))!.lengthA;
  const back = runs.find(s => s.a === 'back')!.lengthA;
  // LAB calculations.png, 40″ chest. Preserve the ¼ : ¾ : ½ proportions.
  const lab = (weights: Rates) => [
    ...scale(weights.slice(0,3), 1/6),
    ...scale(weights.slice(3,frontCount), 1/2),
    ...scale(weights.slice(frontCount), 1/3),
  ];
  // MTOC I, Diagram 24A, p.125. Reuse the viewer's estimates for P and S.
  // Map FP to A and BP to E. Integrate the relative rate along the scye,
  // since a rear section is shorter than a front section.
  const p = 0.56*front, b = front+back-0.75, s = front+0.55*(b-front);
  const walk = (x: number) => Math.min(x,b) + 3*Math.max(0, Math.min(x,s)-p);
  const at = (i: number) => i <= frontCount ? front*i/frontCount : front+back*(i-frontCount)/backCount;
  const broad = Array.from({length:frontCount+backCount}, (_,i) => walk(at(i+1))-walk(at(i)));

  return [
    { name: 'CPG · Original fit', shares: null,
      note: 'Viewer baseline. CPG gives the cut without prescribing an ease split.' },
    { name: 'LAB · Three bands', shares: lab(broad.map(() => 1)),
      note: 'Scaled ¼ : ¾ : ½. Mark 2 is estimated halfway up the front and mark 3 at the shoulder.' },
    { name: 'MTOC · Broad crown', shares: scale(broad),
      note: 'Diagram 24A. Estimated 4× rate between P and S, light at the ends, last ¾″ toward BP plain.' },
    balancedTrial,
    { name: 'Sytner 54 · Too low', shares: sytner([1,9,6,2,1,1]),
      note: 'Fault study, photo 54. Concentrate fullness low on the front to look for a hollow or kink.' },
    { name: 'Sytner 55 · Too high', shares: sytner([0,0,1,2,6,11]),
      note: 'Fault study, photo 55. Move fullness to the top to look for lost drape at the front.' },
    { name: 'LAB + MTOC · Tapered', shares: lab([1,2,3, 4,5,6, 6,5,3,1]),
      note: 'Combined trial. Keep LAB’s three totals and taper toward both pitches.' },
    smoothCrown,
    marshTrial,
  ];
}
