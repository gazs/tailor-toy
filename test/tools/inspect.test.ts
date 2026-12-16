/**
 * The Inspect tool.
 *
 * The harness is `measure.test.ts`'s, for the same reason it exists there: a tool is
 * handed events and a `ToolContext`, so it can be driven with no DOM at all.
 */

import { describe, expect, it } from 'vitest';
import { createInspectTool, type InspectTarget } from '../../src/tools/inspect';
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
const vp: Viewport = { scale: 2, tx: 0, ty: 0, width: 800, height: 600, turns: 0 };
const sp = (sx: number, sy: number): ScreenPoint => ({ sx, sy });

/** Two points 5in apart, so at 2 px/in they are 10 screen px apart — just outside SNAP_PX. */
const TARGETS: InspectTarget[] = [
  { at: { x: 10, y: 10 }, label: '16' },
  { at: { x: 15, y: 10 }, label: '29' },
];

function harness(targets: readonly InspectTarget[] = TARGETS, marksShown = true) {
  const picks: (number | null)[] = [];
  const tool = createInspectTool({
    targets: () => targets,
    onPick: (i) => picks.push(i),
    marksShown: () => marksShown,
  });
  return { tool, picks };
}

const lastOverlay = (overlays: (Overlay | null)[]): Overlay | null => overlays[overlays.length - 1] ?? null;
const lastStatus = (statuses: (string | null)[]): string | null => statuses[statuses.length - 1] ?? null;

describe('the inspect tool', () => {
  it('picks the point under the cursor and rings it', () => {
    const { ctx, overlays } = makeCtx(vp);
    const { tool, picks } = harness();

    tool.onPointerDown(sp(20, 20), ctx); // exactly on target 0

    expect(picks).toEqual([0]);
    const o = lastOverlay(overlays);
    expect(o?.kind).toBe('inspectPick');
    expect(o).toMatchObject({ at: { x: 10, y: 10 }, label: '16' });
  });

  it('picks nothing beyond SNAP_PX, and says so', () => {
    const { ctx, overlays, statuses } = makeCtx(vp);
    const { tool, picks } = harness();

    tool.onPointerDown(sp(200, 200), ctx);

    expect(picks).toEqual([null]);
    expect(lastOverlay(overlays)).toBeNull();
    expect(lastStatus(statuses)).toBe('no point there');
  });

  it('names the runner-up when two points are all but on top of each other', () => {
    // The failure this guards is reading the wrong instruction and believing it. These
    // drafts really do stack points — the corpulent draft's C lands on 1 for a
    // proportional figure — and at Fit zoom 8px is a lot of inches.
    const stacked: InspectTarget[] = [
      { at: { x: 10, y: 10 }, label: '22' },
      { at: { x: 10.25, y: 10 }, label: '25' }, // half a screen pixel away
    ];
    const { ctx, statuses } = makeCtx(vp);
    const { tool, picks } = harness(stacked);

    tool.onPointerDown(sp(20, 20), ctx);

    expect(picks).toEqual([0]);
    expect(lastStatus(statuses)).toContain('22');
    expect(lastStatus(statuses)).toContain('25 is here too');
  });

  it('tells you to turn Construction on when there is nothing to hit but there is a draft', () => {
    const { ctx, statuses } = makeCtx(vp);
    const { tool } = harness([], false);

    tool.onPointerDown(sp(20, 20), ctx);

    expect(lastStatus(statuses)).toBe('turn on Construction to inspect the drafted points');
  });

  it('clears the ring, the status AND the panel on cancel', () => {
    // Escape and a tool switch both come through here — `setTool` cancels the outgoing
    // tool — so a stale reading must not survive either.
    const { ctx, overlays, statuses } = makeCtx(vp);
    const { tool, picks } = harness();

    tool.onPointerDown(sp(20, 20), ctx);
    tool.onCancel(ctx);

    expect(lastOverlay(overlays)).toBeNull();
    expect(lastStatus(statuses)).toBeNull();
    expect(picks).toEqual([0, null]);
  });

  it('does nothing on hover — click only', () => {
    const { ctx, overlays, statuses } = makeCtx(vp);
    const { tool, picks } = harness();

    tool.onPointerMove(sp(20, 20), ctx);

    expect(picks).toEqual([]);
    expect(overlays).toEqual([]);
    expect(statuses).toEqual([]);
  });
});
