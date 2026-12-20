import { it, expect } from 'vitest';
import { customFigure } from '../../src/drape/customFigure';
import { level, render, surface } from '../../src/photoFit/camera';
import { fit } from '../../src/photoFit/fit';

it('rechecks a misleading side view and exposes the stance disagreement on figure 126', () => {
  const body = {
    height: 71.28694796282798,
    chest: 36.88619374576956,
    waist: 32.2443133094348,
    seat: 36.49248354625888,
    stance: -1.431619009701535,
    round: 0.5739095844328403,
    chestDepth: -0.9640789623372257,
    outsideLeg: 42.87897501237645,
    naturalWaist: 17.773830198517235,
    hollow: 2.9373515751212835,
    abdomen: -0.2466066248016432,
    lowerAbdomen: -0.5717802207218483,
    seatShape: -0.5028836405836046,
  };
  const mesh = surface(customFigure(body).form, body.height, 36);
  const sample = {
    height: body.height * 2.54,
    front: render(mesh, 'front', {
      ...level,
      yaw: 1.204402819275856,
      pitch: -14.315205670427531,
      roll: -0.6365292007103562,
      distance: 2.1657113389810547,
    }),
    side: render(mesh, 'side', {
      ...level,
      yaw: -14.587612012401223,
      pitch: -7.8029029606841505,
      roll: -9.968593600206077,
      distance: 2.440982808242552,
    }),
    tilt: { front: { pitch: -15, roll: 0 }, side: { pitch: -7, roll: -11 } },
  };
  const { best, stanceSpread } = fit(sample, {
    chest: body.chest * 2.54,
    waist: body.waist * 2.54,
    seat: body.seat * 2.54,
  });
  expect(best.values.stance).toBeLessThan(0);
  expect(best.side.camera.yaw).toBeLessThan(0);
  expect(best.mae).toBeLessThan(0.8);
  expect(stanceSpread).toBeGreaterThan(10);
}, 120000);
