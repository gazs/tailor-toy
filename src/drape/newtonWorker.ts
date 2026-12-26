/**
 * Newton's drape (`newton.ts`) off the page's thread, so a step (a second or more of CPU)
 * leaves the page answering. Driven by `newtonInWorker`.
 *
 * The form's distance is a closure and cannot be posted, so the worker builds the garment's
 * form itself from the draft key and comparison scale.
 */

import { formForHim, scaleGirth } from './body';
import { customFigure, dressFigure, formFromSettings } from './customFigure';
import { SewingCache } from './sewingCache';
import { dressedDistance } from './layers';
import { IN } from './dress';
import { viewerData } from './viewerData';
import { createNewtonDrape, NewtonMatrixCache, type FromWorker, type ToWorker } from './newton';

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<ToWorker>) => void) | null;
  postMessage(message: FromWorker, transfer: Transferable[]): void;
};
// Only the solver worker may block waiting for a second factorisation lane.
const cache = new NewtonMatrixCache(self.crossOriginIsolated && navigator.hardwareConcurrency >= 4 &&
  typeof SharedArrayBuffer !== 'undefined' && typeof Worker !== 'undefined'
  ? () => new Worker(new URL('./factorWorker.ts', import.meta.url), { type: 'module' })
  : undefined);
const sewing = new SewingCache();
let drape: ReturnType<typeof createNewtonDrape> | null = null;
let adjusting = false;
// Long Newton steps still get progress frames. Short steps already send
// their final positions, so avoid copying and transferring each iterate.
let lastFrame = 0;
let init: Extract<ToWorker, { type: 'init' }>;

scope.onmessage = ({ data: m }) => {
  if (m.type === 'init') {
    init = m;
    sewing.begin(m);
    adjusting = false;
    drape?.destroy();
    drape = null;
    const settings = viewerData[m.key]!.form;
    const body = m.setup.figureInput
      ? dressFigure(customFigure(m.setup.figureInput).form, settings)
      : m.setup.sharedTrouserForm ? formForHim() : formFromSettings(settings);
    const form = scaleGirth(body, m.girthScale);
    const distance = dressedDistance(
      (x, y, z) => form.distance({ x: x / IN, y: y / IN, z: z / IN }) * IN,
      m.setup.underlayers ?? [],
    );
    drape = createNewtonDrape({ ...m.setup, distance }, m.cloth, m.schedule, undefined, m.frames === false || m.setup.quick ? undefined : (X) => {
      // During an adjustment the viewer draws each completed step.
      const now = performance.now();
      if (adjusting || now - lastFrame < 50) return;
      lastFrame = now;
      const positions = Float32Array.from(X);
      scope.postMessage({ type: 'frame', positions }, [positions.buffer]);
    }, cache, sewing);
  } else if (m.type === 'adjustFigure') {
    const body = dressFigure(customFigure(m.input).form, viewerData[init.key]!.form);
    const form = scaleGirth(body, init.girthScale);
    drape!.adjustForm((x, y, z) => form.distance({ x: x / IN, y: y / IN, z: z / IN }) * IN);
    adjusting = true;
  } else if (m.type === 'adjustPattern') {
    // Only available after the cached sewing prefix has finished.
    drape!.adjustPattern(m.rest);
    adjusting = true;
  } else if (m.type === 'adjustCloth') {
    sewing.change(m);
    drape!.adjustCloth(m.material);
    adjusting = true;
  } else if (m.type === 'smooth') {
    drape!.smooth(m.hands);
  } else if (m.type === 'step' || m.type === 'stepAndPositions') {
    lastFrame = performance.now();
    drape!.step(m.type === 'stepAndPositions' && m.interactive);
  } else if (m.type === 'pin') {
    sewing.change(m);
    drape!.pin(m.vertices, m.targets, m.stiffness, m.slackLengths);
  } else if (m.type === 'turn') {
    sewing.change(m);
    drape!.turn!(m.positions, m.sides);
  }
  if (m.type === 'stepAndPositions' || m.type === 'positions') {
    const positions = drape!.snapshot();
    scope.postMessage({ type: 'positions', positions, time: drape!.time, diagnostics: drape!.diagnostics() }, [positions.buffer]);
    return;
  }
  scope.postMessage({ type: 'ready' }, []);
};
