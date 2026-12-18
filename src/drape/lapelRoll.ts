// The drafted break runs from the fastening to the gorge. Leave the
// bottom two thirds free to bend under the cloth and interlining.
export const ROLL_END = 2 / 3;
export const ROW_PITCH = 0.125; // pattern inches
export const ROW_COUNT = 8; // each side of the break line

// Estimated, pending a measured canvas sample. The calibrated stiffness
// multiplier is for this thickness. Approximate the change in the canvas
// contribution with plate bending at constant material modulus.
export const CANVAS_MM = 0.6;
export function canvasBending(multiplier: number, mm: number) {
  return 1 + (multiplier - 1) * (mm / CANVAS_MM) ** 3;
}

// Representative weights: Bias Bespoke Cera hymo, William Clark 656
// hair canvas and 5719 collar canvas. Thicknesses are estimates.
export const CANVASES = {
  canvasMM: { mm: CANVAS_MM, gsm: 170 },
  chestMM: { mm: 0.7, gsm: 250 },
  collarMM: { mm: 0.45, gsm: 175 },
};
export type CanvasSettings = Record<keyof typeof CANVASES, number>;

export function canvasWeight(key: keyof CanvasSettings, mm: number) {
  const sample = CANVASES[key];
  return sample.gsm * mm / sample.mm;
}
