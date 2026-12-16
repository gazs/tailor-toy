/// <reference types="vite/client" />
/**
 * Entry point.
 *
 * Two jobs and nothing else: publish `PALETTE` to CSS so the chrome and the
 * canvas share one set of colours, and mount the app on `#app`.
 *
 * The palette is exported from `view/render.ts` and turned into custom
 * properties here rather than being retyped in the stylesheet — one source of
 * truth for the visual language.
 */

import { PALETTE } from './view/render';
import { createApp } from './ui/app';
import './ui/style.css';

function publishPalette(): void {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(PALETTE)) {
    // `pieceStroke` -> `--ve-piece-stroke`
    style.setProperty(`--ve-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, value);
  }
}

function mount(): void {
  const container = document.querySelector<HTMLDivElement>('#app');
  if (container === null) throw new Error('#app container not found in index.html');
  publishPalette();
  createApp(container);
}

mount();
