/**
 * Tool interface.
 *
 * A `Tool` is a self-contained pointer-event handler (measure / inspect).
 * It owns its own transient drag state internally; the app shell just
 * forwards pointer events and calls `onCancel` when switching tools or on
 * Escape. A tool never changes the scene — it answers through
 * `ctx.setOverlay` and `ctx.setStatus`.
 *
 * This file contains types only. No functions, no classes, no constants.
 */

import type { ScreenPoint, Viewport } from '../view/types';
import type { Overlay } from '../view/overlay';

export type ToolName = 'measure' | 'inspect';

export interface ToolContext {
  readonly viewport: Viewport;
  /** Transient overlay state, cleared on tool switch. */
  setOverlay(o: Overlay | null): void;
  /**
   * Transient user-facing message for the status bar — a hint about what the
   * tool expects next. Pass null to clear. Tools report refusals here
   * instead of throwing: an empty click is normal user input, not an
   * exceptional condition.
   */
  setStatus(message: string | null): void;
}

export interface Tool {
  onPointerDown(p: ScreenPoint, ctx: ToolContext): void;
  onPointerMove(p: ScreenPoint, ctx: ToolContext): void;
  onPointerUp(p: ScreenPoint, ctx: ToolContext): void;
  onCancel(ctx: ToolContext): void; // Escape key or tool switch
}
