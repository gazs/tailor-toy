import { describe, expect, it } from 'vitest';
import {
  MAX_SCALE,
  MIN_SCALE,
  createViewport,
  fitToContent,
  panBy,
  resize,
  screenToWorld,
  turnBy,
  turnVector,
  unturnVector,
  viewMatrix,
  visibleWorldBounds,
  worldToScreen,
  zoomAt,
} from '../../src/view/viewport';
import type { Point } from '../../src/geom/types';
import type { ScreenPoint, Viewport } from '../../src/view/types';

const nearPoint = (p: Point, q: Point, digits = 9) => {
  expect(p.x).toBeCloseTo(q.x, digits);
  expect(p.y).toBeCloseTo(q.y, digits);
};

const nearScreen = (p: ScreenPoint, q: ScreenPoint, digits = 9) => {
  expect(p.sx).toBeCloseTo(q.sx, digits);
  expect(p.sy).toBeCloseTo(q.sy, digits);
};

const vpOf = (scale: number, tx: number, ty: number, turns = 0): Viewport => ({
  scale,
  tx,
  ty,
  width: 800,
  height: 600,
  turns,
});

describe('createViewport', () => {
  it('starts at 1 px/mm with the world origin at the canvas centre', () => {
    const vp = createViewport(800, 600);
    expect(vp.scale).toBe(1);
    expect(vp.width).toBe(800);
    expect(vp.height).toBe(600);
    nearScreen(worldToScreen(vp, { x: 0, y: 0 }), { sx: 400, sy: 300 });
  });

  it('never produces a degenerate canvas', () => {
    const vp = createViewport(0, -5);
    expect(vp.width).toBeGreaterThan(0);
    expect(vp.height).toBeGreaterThan(0);
  });
});

describe('worldToScreen / screenToWorld', () => {
  const scales = [0.02, 0.35, 1, 2.5, 17.5, 100];
  const pans: Array<[number, number]> = [
    [0, 0],
    [400, 300],
    [-1234.5, 987.25],
    [1e5, -1e5],
  ];
  const points: Point[] = [
    { x: 0, y: 0 },
    { x: 300, y: 400 },
    { x: -125.75, y: 62.5 },
    { x: 1e-3, y: -1e-3 },
  ];

  it('round-trips world -> screen -> world at every scale and pan', () => {
    for (const scale of scales) {
      for (const [tx, ty] of pans) {
        const vp = vpOf(scale, tx, ty);
        for (const p of points) {
          nearPoint(screenToWorld(vp, worldToScreen(vp, p)), p, 6);
        }
      }
    }
  });

  it('round-trips screen -> world -> screen at every scale and pan', () => {
    for (const scale of scales) {
      for (const [tx, ty] of pans) {
        const vp = vpOf(scale, tx, ty);
        for (const sp of [
          { sx: 0, sy: 0 },
          { sx: 799, sy: 599 },
          { sx: 123.25, sy: 456.75 },
        ]) {
          nearScreen(worldToScreen(vp, screenToWorld(vp, sp)), sp, 6);
        }
      }
    }
  });

  it('applies the documented formula: scale then translate', () => {
    const vp = vpOf(2, 100, 50);
    nearScreen(worldToScreen(vp, { x: 10, y: 20 }), { sx: 120, sy: 90 });
  });

  it('never flips y: increasing world y increases screen y', () => {
    const vp = vpOf(3, 10, 10);
    expect(worldToScreen(vp, { x: 0, y: 1 }).sy).toBeGreaterThan(worldToScreen(vp, { x: 0, y: 0 }).sy);
  });

});

describe('zoomAt', () => {
  const focus: ScreenPoint = { sx: 610, sy: 145 };

  it('keeps the world point under the focus fixed', () => {
    for (const factor of [1.1, 0.9, 2, 0.5, 1.0001]) {
      const vp = vpOf(1.7, 33, -71);
      const before = screenToWorld(vp, focus);
      const zoomed = zoomAt(vp, focus, factor);
      nearPoint(screenToWorld(zoomed, focus), before, 9);
      expect(zoomed.scale).toBeCloseTo(1.7 * factor, 12);
    }
  });

  it('keeps the focus fixed across a long chain of zooms', () => {
    let vp = createViewport(800, 600);
    const before = screenToWorld(vp, focus);
    for (let i = 0; i < 40; i++) vp = zoomAt(vp, focus, i % 2 === 0 ? 1.2 : 1.05);
    nearPoint(screenToWorld(vp, focus), before, 6);
  });

  it('clamps the scale rather than letting a wheel spin destroy the view', () => {
    let vp = createViewport(800, 600);
    for (let i = 0; i < 500; i++) vp = zoomAt(vp, focus, 1.2);
    expect(vp.scale).toBe(MAX_SCALE);
    for (let i = 0; i < 1000; i++) vp = zoomAt(vp, focus, 0.8);
    expect(vp.scale).toBe(MIN_SCALE);
  });

  it('keeps the focus fixed even when the zoom is clamped', () => {
    const vp = vpOf(MAX_SCALE, 12, 34);
    const before = screenToWorld(vp, focus);
    const zoomed = zoomAt(vp, focus, 4);
    expect(zoomed.scale).toBe(MAX_SCALE);
    nearPoint(screenToWorld(zoomed, focus), before, 9);
  });

  it('ignores a nonsensical factor', () => {
    const vp = vpOf(2, 1, 2);
    expect(zoomAt(vp, focus, 0)).toEqual(vp);
    expect(zoomAt(vp, focus, Number.NaN)).toEqual(vp);
  });


  it('does not mutate its input', () => {
    const vp = vpOf(1, 400, 300);
    zoomAt(vp, focus, 3);
    expect(vp).toEqual(vpOf(1, 400, 300));
  });
});

describe('fitToContent', () => {
  const bbox = { min: { x: -100, y: 50 }, max: { x: 200, y: 450 } }; // 300 x 400 mm

  it('puts the whole bbox on screen inside the padding, and centres it', () => {
    const pad = 24;
    const vp = fitToContent(bbox, 800, 600, pad);

    const tl = worldToScreen(vp, bbox.min);
    const br = worldToScreen(vp, bbox.max);

    expect(tl.sx).toBeGreaterThanOrEqual(pad - 1e-9);
    expect(tl.sy).toBeGreaterThanOrEqual(pad - 1e-9);
    expect(br.sx).toBeLessThanOrEqual(800 - pad + 1e-9);
    expect(br.sy).toBeLessThanOrEqual(600 - pad + 1e-9);

    // Centred: the bbox centre lands on the canvas centre.
    const centre = worldToScreen(vp, {
      x: (bbox.min.x + bbox.max.x) / 2,
      y: (bbox.min.y + bbox.max.y) / 2,
    });
    nearScreen(centre, { sx: 400, sy: 300 }, 9);

    // ...and it is a *fit*, i.e. tight on the limiting axis (height here:
    // 600-48 = 552 px over 400 mm = 1.38, vs 752/300 = 2.506).
    expect(vp.scale).toBeCloseTo(552 / 400, 12);
  });

  it('is tight on the limiting axis for a wide bbox too', () => {
    const wide = { min: { x: 0, y: 0 }, max: { x: 1000, y: 100 } };
    const vp = fitToContent(wide, 800, 600, 20);
    expect(vp.scale).toBeCloseTo(760 / 1000, 12);
  });

  it('defaults the padding and still keeps the bbox on screen', () => {
    const vp = fitToContent(bbox, 640, 480);
    const tl = worldToScreen(vp, bbox.min);
    const br = worldToScreen(vp, bbox.max);
    expect(tl.sx).toBeGreaterThan(0);
    expect(tl.sy).toBeGreaterThan(0);
    expect(br.sx).toBeLessThan(640);
    expect(br.sy).toBeLessThan(480);
  });

  it('centres a degenerate (single point) bbox without an infinite scale', () => {
    const dot = { min: { x: 7, y: 9 }, max: { x: 7, y: 9 } };
    const vp = fitToContent(dot, 800, 600);
    expect(Number.isFinite(vp.scale)).toBe(true);
    expect(vp.scale).toBeLessThanOrEqual(MAX_SCALE);
    nearScreen(worldToScreen(vp, { x: 7, y: 9 }), { sx: 400, sy: 300 }, 9);
  });

  it('clamps the fit scale for a microscopic bbox', () => {
    const tiny = { min: { x: 0, y: 0 }, max: { x: 1e-6, y: 1e-6 } };
    expect(fitToContent(tiny, 800, 600).scale).toBe(MAX_SCALE);
  });
});

describe('panBy', () => {
  it('moves content with the pointer and leaves the scale alone', () => {
    const vp = vpOf(2.5, 100, 200);
    const panned = panBy(vp, 30, -40);
    expect(panned.scale).toBe(2.5);
    nearScreen(worldToScreen(panned, { x: 0, y: 0 }), { sx: 130, sy: 160 });
  });

  it('is exactly invertible', () => {
    const vp = vpOf(0.3, 1, 2);
    expect(panBy(panBy(vp, 17, -9), -17, 9)).toEqual(vp);
  });
});

describe('resize', () => {
  it('keeps the world point at the canvas centre at the new canvas centre', () => {
    const vp = vpOf(3, 111, 222);
    const centreBefore = screenToWorld(vp, { sx: 400, sy: 300 });
    const resized = resize(vp, 1000, 400);
    expect(resized.width).toBe(1000);
    expect(resized.height).toBe(400);
    expect(resized.scale).toBe(3);
    nearPoint(screenToWorld(resized, { sx: 500, sy: 200 }), centreBefore, 9);
  });
});

describe('visibleWorldBounds', () => {
  it('reports the world rectangle the canvas covers', () => {
    const vp = vpOf(2, 400, 300);
    const b = visibleWorldBounds(vp);
    nearPoint(b.min, { x: -200, y: -150 });
    nearPoint(b.max, { x: 200, y: 150 });
  });
});

describe('turning the view', () => {
  it('lays the draft on its side with the top to the LEFT', () => {
    // The thing actually asked for. World y is DOWN, so the waist is at small
    // y and the hem at large y; one quarter turn must put the waist to the
    // left of the hem on screen and keep them level.
    const vp = vpOf(10, 400, 300, 1);
    const waist = worldToScreen(vp, { x: 0, y: 0 });
    const hem = worldToScreen(vp, { x: 0, y: 40 });
    expect(hem.sx).toBeGreaterThan(waist.sx);
    expect(hem.sy).toBeCloseTo(waist.sy, 9);
  });

  it('inverts exactly, not merely closely', () => {
    // The reason quarter turns and not arbitrary rotation: every case is a
    // swap and a negation, so this is bit-for-bit rather than within epsilon.
    const p = { x: 0.1 + 0.2, y: -17.379 };
    for (const t of [0, 1, 2, 3, 7, -1, -6]) {
      expect(unturnVector(t, turnVector(t, p))).toEqual(p);
    }
  });

  it('round-trips screen and world at every turn', () => {
    for (const turns of [0, 1, 2, 3]) {
      const vp = vpOf(7.5, 123, -45, turns);
      const world = { x: -3.25, y: 11.75 };
      nearPoint(screenToWorld(vp, worldToScreen(vp, world)), world);
    }
  });

  it('pivots about the canvas centre, so the drawing does not fly off', () => {
    const vp = vpOf(10, 400, 300, 0);
    const centre = { sx: vp.width / 2, sy: vp.height / 2 };
    const held = screenToWorld(vp, centre);
    const turned = turnBy(vp, 1);
    expect(turned.turns).toBe(1);
    expect(turned.scale).toBe(vp.scale); // turning the paper, not re-fitting it
    nearPoint(screenToWorld(turned, centre), held);
  });

  it('comes back to where it started after four turns', () => {
    const vp = vpOf(10, 400, 300, 0);
    let turned = vp;
    for (let i = 0; i < 4; i++) turned = turnBy(turned, 1);
    expect(turned.turns).toBe(0);
    nearScreen(worldToScreen(turned, { x: 5, y: -2 }), worldToScreen(vp, { x: 5, y: -2 }));
  });

  it('fits a tall pattern by its turned extent', () => {
    // Turned on its side, a 10x40 pattern needs the canvas WIDTH to take its
    // 40in length. Fitting the unturned box would pick the wrong scale and
    // leave it overflowing.
    const box = { min: { x: 0, y: 0 }, max: { x: 10, y: 40 } };
    const upright = fitToContent(box, 800, 600, 0, 0);
    const sideways = fitToContent(box, 800, 600, 0, 1);
    expect(upright.scale).toBeCloseTo(600 / 40, 9);
    expect(sideways.scale).toBeCloseTo(800 / 40, 9);
    // Either way the pattern is centred on the canvas.
    for (const vp of [upright, sideways]) {
      nearScreen(worldToScreen(vp, { x: 5, y: 20 }), { sx: 400, sy: 300 });
    }
  });

  it('keeps the visible bounds the right way up when turned', () => {
    // Two corners would be enough with no turn and inside-out with one, which
    // would hand the grid an empty rectangle and draw nothing.
    for (const turns of [0, 1, 2, 3]) {
      const b = visibleWorldBounds(vpOf(2, 400, 300, turns));
      expect(b.max.x).toBeGreaterThan(b.min.x);
      expect(b.max.y).toBeGreaterThan(b.min.y);
    }
  });

  it('gives the renderer a matrix that agrees with worldToScreen', () => {
    // Two routes to the screen — the SVG root transform and the hit-testing
    // path — and they must not be able to disagree.
    for (const turns of [0, 1, 2, 3]) {
      const vp = vpOf(6, 90, -20, turns);
      const m = viewMatrix(vp);
      for (const p of [{ x: 0, y: 0 }, { x: 4, y: -9 }, { x: -2.5, y: 13 }]) {
        const s = worldToScreen(vp, p);
        expect(m.a * p.x + m.c * p.y + m.e).toBeCloseTo(s.sx, 9);
        expect(m.b * p.x + m.d * p.y + m.f).toBeCloseTo(s.sy, 9);
      }
    }
  });

  it('keeps zoom anchored under the pointer when turned', () => {
    const vp = vpOf(10, 400, 300, 1);
    const focus = { sx: 250, sy: 180 };
    const before = screenToWorld(vp, focus);
    nearPoint(screenToWorld(zoomAt(vp, focus, 2.5), focus), before);
  });
});
