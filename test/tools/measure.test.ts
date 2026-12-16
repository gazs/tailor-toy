import { describe, expect, it } from 'vitest';
import { createMeasureTool } from '../../src/tools/measure';
import type { Overlay } from '../../src/view/overlay';
import type { ScreenPoint, Viewport } from '../../src/view/types';
import type { ToolContext } from '../../src/tools/types';

function makeCtx(viewport: Viewport) {
  const overlays: (Overlay | null)[] = [];
  const statuses: (string | null)[] = [];

  const ctx: ToolContext = {
    viewport,
    setOverlay(o) {
      overlays.push(o);
    },
    setStatus(m) {
      statuses.push(m);
    },
  };

  return { ctx, overlays, statuses };
}

/** 2 px per inch, origin at the top-left, so screen maths is easy to read. */
const vp: Viewport = { scale: 2, tx: 0, ty: 0, width: 800, height: 600 , turns: 0};
const sp = (sx: number, sy: number): ScreenPoint => ({ sx, sy });

const lastMeasure = (overlays: (Overlay | null)[]): { a: { x: number; y: number }; b: { x: number; y: number } } => {
  const o = overlays[overlays.length - 1];
  if (o === null || o === undefined || o.kind !== 'measure') throw new Error(`expected a measure overlay, got ${o?.kind}`);
  return o;
};

describe('the measure tool', () => {
  it('draws a line from the press to the pointer, and reports its length', () => {
    const h = makeCtx(vp);
    const tool = createMeasureTool();

    tool.onPointerDown(sp(20, 40), h.ctx);
    // 6 px right, 8 px down at 2 px/in is 3in by 4in — a 5in hypotenuse.
    tool.onPointerMove(sp(26, 48), h.ctx);

    const m = lastMeasure(h.overlays);
    expect(m.a).toEqual({ x: 10, y: 20 });
    expect(m.b).toEqual({ x: 13, y: 24 });
    expect(h.statuses[h.statuses.length - 1]).toBe('5"');
  });

  it('leaves the measurement on screen after the drag ends', () => {
    const h = makeCtx(vp);
    const tool = createMeasureTool();

    tool.onPointerDown(sp(10, 10), h.ctx);
    tool.onPointerUp(sp(30, 10), h.ctx);

    const m = lastMeasure(h.overlays);
    expect(m.a).toEqual({ x: 5, y: 5 });
    expect(m.b).toEqual({ x: 15, y: 5 });
    expect(h.statuses[h.statuses.length - 1]).toBe('10"');
  });

  it('ignores moves when no drag is in progress', () => {
    const h = makeCtx(vp);
    const tool = createMeasureTool();
    tool.onPointerMove(sp(10, 10), h.ctx);
    expect(h.overlays).toEqual([]);
  });

  it('a fresh press replaces the previous measurement', () => {
    const h = makeCtx(vp);
    const tool = createMeasureTool();

    tool.onPointerDown(sp(0, 0), h.ctx);
    tool.onPointerUp(sp(40, 0), h.ctx);
    tool.onPointerDown(sp(100, 100), h.ctx);

    const m = lastMeasure(h.overlays);
    expect(m.a).toEqual({ x: 50, y: 50 });
    expect(m.b).toEqual({ x: 50, y: 50 });
  });

  it('cancel clears the line and the readout', () => {
    const h = makeCtx(vp);
    const tool = createMeasureTool();

    tool.onPointerDown(sp(0, 0), h.ctx);
    tool.onPointerMove(sp(40, 0), h.ctx);
    tool.onCancel(h.ctx);

    expect(h.overlays[h.overlays.length - 1]).toBeNull();
    expect(h.statuses[h.statuses.length - 1]).toBeNull();
    // And the cancelled drag leaves nothing behind.
    tool.onPointerMove(sp(80, 0), h.ctx);
    expect(h.overlays[h.overlays.length - 1]).toBeNull();
  });

  it('measures in world inches, not screen pixels', () => {
    // A zoomed-in view must not report a longer distance for the same cloth.
    const near = makeCtx({ ...vp, scale: 20 });
    const far = makeCtx({ ...vp, scale: 0.5 });
    for (const h of [near, far]) {
      const tool = createMeasureTool();
      const a = { sx: 100, sy: 100 };
      const b = { sx: 100 + 10 * h.ctx.viewport.scale, sy: 100 };
      tool.onPointerDown(a, h.ctx);
      tool.onPointerMove(b, h.ctx);
      expect(h.statuses[h.statuses.length - 1]).toBe('10"');
    }
  });

});
