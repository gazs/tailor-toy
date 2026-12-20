import { customFigure } from '../drape/customFigure';
import { level, render, surface, type Camera } from './camera';
import type { Sample } from './fit';

export const truth = {
  height: 70,
  chest: 40,
  waist: 35,
  seat: 41,
  stance: 0.75,
  round: 0.375,
  abdomen: 1,
  lowerAbdomen: 0.75,
};
export const tapes = { chest: truth.chest * 2.54, waist: truth.waist * 2.54, seat: truth.seat * 2.54 };
export function synthetic(front: Partial<Camera>, side: Partial<Camera>): Sample {
  const lines = surface(customFigure(truth).form, truth.height, 36);
  return {
    height: truth.height * 2.54,
    front: render(lines, 'front', { ...level, ...front }),
    side: render(lines, 'side', { ...level, ...side }),
  };
}
