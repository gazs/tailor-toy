/**
 * Inspect tool: click a drafted point and read the instruction that placed it.
 *
 * The reason this application has a viewer at all: it is for the tailor to **verify** the
 * work, a checking instrument rather than the product. Every drafted point carries the
 * book's instruction verbatim and a plain-English reading of it; this puts them a click
 * away from the dot itself.
 *
 * Like `measure.ts`, it **changes nothing** — `ToolContext` gives a tool no way
 * to touch the scene.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS FILE KNOWS NOTHING ABOUT DRAFTS
 * ---------------------------------------------------------------------------
 * `src/tools/`, `src/view/` and `src/model/` contain no imports from `src/draft/`, and
 * that is worth keeping: the viewer is generic machinery that a drafter feeds, not a
 * drafting application with a viewer bolted on.
 *
 * So this tool deals in `InspectTarget` — a world-space position and a label — and reports
 * back an **index**. `ui/app.ts` owns the mapping from that index to the drafted point,
 * and owns the drafting-space-to-world flip. Nothing here has heard of `DraftedPoint`,
 * `PointDef`, or the fact that drafting space is y-up.
 *
 * The same reasoning says why the targets arrive as a supplier rather than a constructor
 * argument: the tool is built once at startup and the draft on screen changes underneath
 * it.
 *
 * One deliberate limit: **annotations stay inert** (`model/types.ts`:
 * *"Annotations are inert: never picked, never snapped to"*). This hit-tests
 * the draft's own points instead, which is the same set — every draft labels
 * every id in its table — and leaves the doctrine alone.
 */

import { SNAP_PX } from '../geom/eps';
import type { Point } from '../geom/types';
import type { ScreenPoint, Viewport } from '../view/types';
import { worldToScreen } from '../view/viewport';
import type { Tool, ToolContext } from './types';

/**
 * Distance from a screen point to a world point, in screen pixels. Through
 * `worldToScreen`, not by repeating its algebra: a quarter-turned view would
 * otherwise measure this distance in the wrong frame.
 */
function screenDistToWorldPoint(vp: Viewport, sp: ScreenPoint, world: Point): number {
  const s = worldToScreen(vp, world);
  return Math.hypot(s.sx - sp.sx, s.sy - sp.sy);
}

/**
 * One thing that can be clicked, in **world** space.
 *
 * `label` is shown on the canvas beside the ring and used to name a near-miss in the
 * status bar; the tool never interprets it.
 */
export interface InspectTarget {
  readonly at: Point;
  readonly label: string;
}

export interface InspectDeps {
  /**
   * The targets as they stand now — re-read on every click, because the draft on screen
   * changes and this tool is built once.
   *
   * Empty is a legitimate answer with two different meanings, and the tool says which:
   * the construction marks are switched off.
   */
  targets(): readonly InspectTarget[];
  /** Which target was picked, by index into that same array, or null for none. */
  onPick(index: number | null): void;
  /** Whether the construction marks are currently drawn, for the "turn them on" hint. */
  marksShown(): boolean;
}

/**
 * How close a second target has to be, in screen pixels, before it is worth warning
 * about.
 *
 * **The likeliest way this feature disappoints.** At Fit zoom, `SNAP_PX` is a lot of
 * inches, and these drafts genuinely put points on top of each other — the corpulent
 * draft's C collapses onto 1 for a proportional figure, and half a dozen points sit on
 * the fork line together. Picking the nearest is right, but picking it *silently* means
 * reading the wrong instruction and believing it, which is precisely the failure this
 * whole repo is arranged against.
 *
 * So a runner-up this close is named in the status bar. Two points a quarter of a
 * millimetre apart on screen are not distinguishable by aim, and the user needs to know
 * that rather than to aim harder.
 */
const AMBIGUOUS_PX = 2;

export function createInspectTool(deps: InspectDeps): Tool {
  function show(index: number | null, ctx: ToolContext): void {
    const targets = deps.targets();

    if (index === null) {
      ctx.setOverlay(null);
      ctx.setStatus(emptyMessage(targets, deps.marksShown()));
      deps.onPick(null);
      return;
    }

    const hit = targets[index];
    if (hit === undefined) return;
    ctx.setOverlay({ kind: 'inspectPick', at: hit.at, label: hit.label });
    ctx.setStatus(`point ${hit.label}`);
    deps.onPick(index);
  }

  return {

    onPointerDown(p, ctx) {
      const targets = deps.targets();

      // Nearest target by index, keeping the runner-up so a near-tie can be
      // named rather than silently resolved.
      let best = -1;
      let bestDist = Infinity;
      let runnerUp = -1;
      let runnerUpDist = Infinity;
      for (let i = 0; i < targets.length; i++) {
        const d = screenDistToWorldPoint(ctx.viewport, p, targets[i]!.at);
        if (d > SNAP_PX) continue;
        if (d < bestDist) {
          runnerUp = best;
          runnerUpDist = bestDist;
          best = i;
          bestDist = d;
        } else if (d < runnerUpDist) {
          runnerUp = i;
          runnerUpDist = d;
        }
      }

      if (best < 0) {
        show(null, ctx);
        return;
      }

      show(best, ctx);
      if (runnerUp >= 0 && runnerUpDist - bestDist <= AMBIGUOUS_PX) {
        ctx.setStatus(
          `point ${targets[best]!.label} — but ${targets[runnerUp]!.label} is here too, ` +
            `${(runnerUpDist - bestDist).toFixed(1)}px away`,
        );
      }
    },

    // Click only: no hover preview. Sweeping a draft with the panel flickering through
    // thirty readings is noise, and the tailor asked for the quiet version.
    onPointerMove() {},
    onPointerUp() {},

    onCancel(ctx) {
      ctx.setOverlay(null);
      ctx.setStatus(null);
      // Clears the panel too, so Escape and a mode switch both leave nothing stale —
      // `setTool` cancels the outgoing tool for exactly this.
      deps.onPick(null);
    },
  };
}

function emptyMessage(targets: readonly InspectTarget[], marksShown: boolean): string {
  if (targets.length > 0) return 'no point there';
  return marksShown ? 'no point there' : 'turn on Construction to inspect the drafted points';
}
