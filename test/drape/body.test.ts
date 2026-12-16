import { describe, expect, it } from 'vitest';
import { proportionsForChest } from '../../src/draft/proportions';
import { hisAcrossBackTape, hisJacketMeasures, hisWaistcoatTapes, GRID, formLandmarks, scaleGirth, formForHim, withShoulderPads, FORM_GRID_BINDING, formForTorso, formForTrousers, formWgsl, type Form, type Vec3 } from '../../src/drape/body';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import { NO_DART_EXAMPLE_MEASURES } from '../../src/draft/muller/noDartTrousers';
import { WAISTCOAT_EXAMPLE_MEASURES } from '../../src/draft/waistcoatMeasures';
import { CM_PER_IN } from '../../src/units';
import { drapeGarment } from '../../src/drape/garments';

/**
 * The tape's girth at y: round the convex hull of the section, as a tape bridges the hollows.
 * The section is found along rays out from its centre.
 */
function sliceGirth(form: Form, y: number): number {
  const c = form.centres(y)[0]!;
  const pts: [number, number][] = [];
  for (let i = 0; i < 720; i++) {
    const t = (2 * Math.PI * i) / 720;
    const at = (r: number) => form.distance({ x: c.x + r * Math.cos(t), y, z: c.z + r * Math.sin(t) });
    let lo = 0;
    while (at(lo + 0.1) < 0) lo += 0.1;
    let hi = lo + 0.1;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (at(mid) < 0) lo = mid;
      else hi = mid;
    }
    pts.push([c.x + lo * Math.cos(t), c.z + lo * Math.sin(t)]);
  }
  return hullPerimeter(pts);
}

/** Andrew's monotone chain. */
function hullPerimeter(points: [number, number][]): number {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2]!, h[h.length - 1]!, q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const hull = [...half(p), ...half([...p].reverse())];
  return hull.reduce((sum, q, i) => sum + Math.hypot(q[0] - hull[(i + 1) % hull.length]![0], q[1] - hull[(i + 1) % hull.length]![1]), 0);
}

const cpg = formForTrousers(EXAMPLE_MEASURES, 0);
const muller = formForTrousers(NO_DART_EXAMPLE_MEASURES, 0);
const vest = formForTorso(WAISTCOAT_EXAMPLE_MEASURES);

describe('bare Revised Table form', () => {
  const form = formForHim();
  const { waist, chest, seat, nape, armpit, fork } = form.levels;
  const chart = proportionsForChest(36);
  const matches = (actual: number, expected: number) => {
    expect(Math.abs(actual - expected)).toBeLessThan(1 / 16);
  };

  it('matches the chart on the collision surface before clothing allowances', () => {
    matches(sliceGirth(form, chest.y), 36);
    matches(sliceGirth(form, waist.y), chart.waist);
    matches(sliceGirth(form, seat.y), chart.seat);
    matches(sliceGirth(form, nape.y + 1.5), chart.neck);
    matches(nape.y - armpit.y, chart.scyeDepth);
    matches(hisWaistcoatTapes().tapes.find(t => t.label === 'natural waist')!.length / CM_PER_IN, chart.naturalWaist);
    matches(fork.y - 1, chart.insideLeg);
    matches(waist.y - 1, chart.outsideLeg);
  });

  it('holds a 5 cm blade-to-waist plumb gap without pushing the waist past the chest', () => {
    // Müller, Fundamentals Menswear p. 124. A vertical rule rests on
    // the most prominent blade, away from the hollow over the spine.
    const extent = (y: number, direction: number) => {
      let depth = 0;
      for (let x = 0; x <= 9; x += 0.1) {
        while (form.distance({ x, y, z: direction * depth }) < 0) depth += 0.01;
      }
      return depth;
    };
    let blade = 0;
    for (let y = armpit.y; y < nape.y; y += 0.1) blade = Math.max(blade, extent(y, -1));
    expect(Math.abs((blade - extent(waist.y, -1)) * CM_PER_IN - 5)).toBeLessThan(0.15);
    expect(extent(waist.y, 1)).toBeLessThan(extent(chest.y, 1));
  });

  it('takes the jacket half-back over the blade to the cut armhole', () => {
    const tape = hisAcrossBackTape();
    const first = tape.path[0]!;
    const last = tape.path[tape.path.length - 1]!;
    expect(first.x).toBe(0);
    expect(last.y).toBeCloseTo((nape.y + armpit.y) / 2);
    expect(last.z).toBeLessThan(0);
    expect(Math.abs(form.distance(last))).toBeLessThan(0.001);
    expect(tape.length / CM_PER_IN).toBeGreaterThan(last.x);
    matches(tape.length / CM_PER_IN, chart.acrossBack);
    expect(hisJacketMeasures().xBack).toBe(chart.acrossBack);
  });
});

describe('reference tapes on the displayed figure', () => {
  it('uses the trouser form’s stretched waist, seat and crotch', () => {
    const { tapes, marks } = formLandmarks(cpg, 'trousers');
    expect(tapes.map(t => t.label)).toEqual(['waist', 'seat']);
    expect(marks[0]?.at).toEqual({ x: 0, y: cpg.levels.fork.y, z: cpg.levels.fork.z });
    for (const tape of tapes) {
      expect(tape.closed).toBe(true);
      expect(tape.length / CM_PER_IN).toBeCloseTo(sliceGirth(cpg, tape.path[0]!.y), 1);
      for (const point of tape.path) expect(Math.abs(cpg.distance(point))).toBeLessThan(0.001);
    }
  });

  it('scales torso paths and readings together in comparison views', () => {
    const form = scaleGirth(vest, 1.1);
    const { tapes, marks } = formLandmarks(form, 'torso');
    expect(marks[0]?.at.y).toBe(form.levels.nape.y);
    const names = ['chest', 'waist', 'seat'] as const;
    expect(tapes.map(t => t.label)).toEqual(names);
    for (const [i, name] of names.entries()) {
      const tape = tapes[i]!;
      expect(tape.length / CM_PER_IN).toBeCloseTo(vest.levels[name].girth * 1.1);
      for (const point of tape.path) expect(Math.abs(form.distance(point))).toBeLessThan(0.001);
    }
  });
});

describe('the form at each measured level', () => {
  it('CPG trousers: the waist and seat slices are the measures', () => {
    expect(sliceGirth(cpg, cpg.levels.waist.y)).toBeCloseTo(EXAMPLE_MEASURES.waist, 1);
    expect(sliceGirth(cpg, cpg.levels.seat.y)).toBeCloseTo(EXAMPLE_MEASURES.seat, 1);
  });

  it('Müller trousers: the waistband and hip slices are the measures, in inches', () => {
    expect(sliceGirth(muller, muller.levels.waist.y)).toBeCloseTo(NO_DART_EXAMPLE_MEASURES.waistband / CM_PER_IN, 1);
    expect(sliceGirth(muller, muller.levels.seat.y)).toBeCloseTo(NO_DART_EXAMPLE_MEASURES.hip / CM_PER_IN, 1);
  });

  it('waistcoat: the waist and chest slices are the measures, the waist a natural waist below the nape', () => {
    expect(sliceGirth(vest, vest.levels.waist.y)).toBeCloseTo(WAISTCOAT_EXAMPLE_MEASURES.waist, 1);
    expect(sliceGirth(vest, vest.levels.chest.y)).toBeCloseTo(WAISTCOAT_EXAMPLE_MEASURES.chest, 1);
    expect(vest.levels.nape.y - vest.levels.waist.y).toBeCloseTo(WAISTCOAT_EXAMPLE_MEASURES.naturalWaist, 9);
  });

  it('trousers: the fork is a leg above the hem, the waist a side seam less the band', () => {
    const banded = formForTrousers(EXAMPLE_MEASURES, 1.75);
    expect(banded.levels.waist.y - banded.levels.fork.y).toBeCloseTo(EXAMPLE_MEASURES.sideseam - EXAMPLE_MEASURES.leg - 1.75, 9);
    // The crotch itself is at the fork: inside just above, outside just below.
    const y = cpg.levels.fork.y;
    const z = cpg.levels.fork.z;
    expect(cpg.distance({ x: 0, y: y + 0.05, z })).toBeLessThan(0);
    expect(cpg.distance({ x: 0, y: y - 0.3, z })).toBeGreaterThan(0);
  });
});

/**
 * A seeded spread of points within `band` of the surface, below the nape: above it is the
 * neck's cut top, a sharp edge where no garment comes.
 */
function nearSurface(form: Form, count: number, band: number): Vec3[] {
  let s = 12345;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const top = form.levels.nape.y;
  const out: Vec3[] = [];
  while (out.length < count) {
    const p = { x: (rnd() - 0.5) * 24, y: rnd() * top, z: (rnd() - 0.5) * 16 };
    if (Math.abs(form.distance(p)) < band) out.push(p);
  }
  return out;
}

describe('normals and closest points', () => {
  for (const [name, form] of [['cpg', cpg], ['vest', vest]] as const) {
    it(`${name}: normals are unit and point out`, () => {
      for (const p of nearSurface(form, 400, 1)) {
        const { distance, normal } = form.closest(p);
        expect(Math.hypot(normal.x, normal.y, normal.z)).toBeCloseTo(1, 9);
        const step = { x: p.x + 0.02 * normal.x, y: p.y + 0.02 * normal.y, z: p.z + 0.02 * normal.z };
        expect(form.distance(step)).toBeGreaterThan(distance);
      }
    });

    /** A twentieth: trilinear on a centimetre grid is not exactly a distance, so two steps fall that short. */
    it(`${name}: within a quarter inch, the closest point is on the surface`, () => {
      for (const p of nearSurface(form, 400, 0.25)) {
        expect(Math.abs(form.distance(form.closest(p).point))).toBeLessThan(0.05);
      }
    });
  }
});

describe('continuity', () => {
  /** Along a run in fine steps, no step changes the distance by more than the step. */
  const maxSlope = (form: Form, a: Vec3, b: Vec3): number => {
    const n = 4000;
    let worst = 0;
    let prev = form.distance(a);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const d = form.distance({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) });
      worst = Math.max(worst, Math.abs(d - prev) / (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / n));
      prev = d;
    }
    return worst;
  };

  it('through the crotch', () => {
    const y = cpg.levels.fork.y;
    expect(maxSlope(cpg, { x: 0.5, y: y - 4, z: 0 }, { x: 0.5, y: y + 4, z: 0 })).toBeLessThan(1.5);
    expect(maxSlope(cpg, { x: -9, y: y + 0.5, z: 0 }, { x: 9, y: y - 0.5, z: 0 })).toBeLessThan(1.5);
    expect(maxSlope(cpg, { x: 3, y: y + 1, z: -8 }, { x: 3, y: y - 1, z: 8 })).toBeLessThan(1.5);
  });

  it('over the shoulder and down the cut arm', () => {
    const top = vest.levels.nape.y;
    expect(maxSlope(vest, { x: 0, y: top + 2, z: 0.5 }, { x: 12, y: top - 6, z: 0.5 })).toBeLessThan(1.5);
    expect(maxSlope(vest, { x: 7, y: top + 2, z: 1 }, { x: 7, y: vest.levels.chest.y - 2, z: 1 })).toBeLessThan(1.5);
    expect(maxSlope(vest, { x: 5, y: top - 3, z: -8 }, { x: 5, y: top - 3, z: 8 })).toBeLessThan(1.5);
  });
});

describe('formWgsl', () => {
  it('defines sdBody, every helper prefixed form_, and reads only the grid', () => {
    const src = formWgsl(vest);
    expect(src).toContain('fn sdBody(');
    const fns = [...src.matchAll(/\bfn (\w+)/g)].map((m) => m[1]);
    expect(fns.filter((name) => name !== 'sdBody').every((name) => name!.startsWith('form_'))).toBe(true);
    expect([...src.matchAll(/@binding\((\d+)\)/g)].map((m) => Number(m[1]))).toEqual([FORM_GRID_BINDING]);
    expect(src).not.toMatch(/var<uniform>/);
  });
});

describe('drafted to his own measures', () => {
  it('the Müller drape hangs on him unstretched: every scale and height is his, in inches', () => {
    const { stretch } = drapeGarment('muller-no-dart-trousers').form;
    // Measures are rounded to the millimetre, so a scale may be a part in a thousand off.
    for (const k of stretch.scale) expect(k * CM_PER_IN).toBeCloseTo(1, 2);
    stretch.his.forEach((y, i) => expect(stretch.form[i]!).toBeCloseTo(y / CM_PER_IN, 1));
  });
});

describe('body distance probes', () => {
  it('adds the outside distance from a grid edge in both horizontal axes', () => {
    const form = formForHim();
    const x = (GRID.origin[0] + (GRID.nx - 1) * GRID.step) / CM_PER_IN;
    const z = GRID.origin[2] / CM_PER_IN;
    const y = form.levels.waist.y;
    const edge = form.distance({ x, y, z });
    expect(form.distance({ x: x + 3, y, z: z - 4 })).toBeCloseTo(edge + 5, 10);
  });

  it('keeps the shoulder padding local to the upper body', () => {
    const form = formForHim();
    const padded = withShoulderPads(form, 0.25);
    for (const x of [-8, -6, 0, 6, 8]) {
      const p = { x, y: form.levels.waist.y, z: 0 };
      expect(padded.distance(p)).toBe(form.distance(p));
    }
    const shoulder = { x: 6, y: 60, z: 0.7 };
    expect(padded.distance(shoulder)).toBeLessThan(form.distance(shoulder));
    // The rear tip wraps below the shoulder axis, but the front stops above it.
    for (const x of [-7, 7]) {
      const rear = { x, y: 56, z: -2 };
      const front = { x, y: 56, z: 3.4 };
      expect(padded.distance(rear)).toBeLessThan(form.distance(rear));
      expect(padded.distance(front)).toBe(form.distance(front));
    }
  });
});
