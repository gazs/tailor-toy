import { figureValues, customFigure, figureFields, type FigureInput } from '../drape/customFigure';
import type { Form } from '../drape/body';

// Each row spans one thousandth of stature, from the crown down.
// Horizontal coordinates are also in thousandths of stature, positive to the right.
type Span = [number, number];
export type Profile = Span[];
export type Sample = { front: Profile; side: Profile; height: number };
export type Girths = { chest: number; waist: number; seat: number };

export function profile(mask: ArrayLike<number>, w: number, h: number, threshold: number): Profile {
  const rows: Span[][] = [];
  for (let y = 0; y < h; y++) {
    const runs: Span[] = [];
    for (let x = 0; x < w; ) {
      if (mask[y * w + x]! < threshold) {
        x++;
        continue;
      }
      const start = x++;
      while (x < w && mask[y * w + x]! >= threshold) x++;
      if (x - start >= w * 0.008) runs.push([start, x]);
    }
    rows.push(runs);
  }
  const top = rows.findIndex((r) => r.length);
  const size = rows.length - [...rows].reverse().findIndex((r) => r.length) - top;
  if (top < 0 || size < h * 0.45) throw Error('Need one full-length, upright figure filling the frame.');
  const mid = rows[top + Math.floor(size * 0.37)]!;
  const torso = mid.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
  const centre = (torso[0] + torso[1]) / 2;
  return Array.from({ length: 1000 }, (_, i) => {
    const runs = rows[top + Math.floor((size * i) / 1000)]!;
    const run = runs.find(([a, b]) => a <= centre && b >= centre) ?? runs[0];
    if (!run) throw Error('Gap in silhouette. Check contrast and framing.');
    return [Math.round(((run[0] - centre) * 1000) / size), Math.round(((run[1] - centre) * 1000) / size)];
  });
}

const width = ([a, b]: Span) => b - a;
export function estimate(s: Sample): Girths {
  function ellipse(i: number) {
    const a = (width(s.front[i]!) * s.height) / 2000,
      b = (width(s.side[i]!) * s.height) / 2000;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  }
  function band(i: number, count: number, quantile: number) {
    return Array.from({ length: count }, (_, j) => ellipse(i + j)).sort((a, b) => a - b)[
      Math.floor(count * quantile)
    ]!;
  }
  // Find the arm/torso split before estimating the upper chest.
  let split = 255;
  while (split < 360 && width(s.front[split]!) > 270) split++;
  return { chest: band(split, 15, 0.5), waist: band(355, 70, 0.2), seat: band(460, 80, 0.8) };
}

// Project the torso's actual collision surface. Sample radial intersections
// rather than assuming that the back is deepest at the spine.
function section(form: Form, y: number) {
  const centre = form.centres(y)[0]!.z;
  let back = Infinity,
    front = -Infinity,
    half = 0;
  for (let i = 0; i <= 20; i++) {
    const dx = Math.sin((i * Math.PI) / 20),
      dz = Math.cos((i * Math.PI) / 20);
    let lo = 0,
      hi = 16;
    for (let j = 0; j < 11; j++) {
      const r = (lo + hi) / 2;
      if (form.distance({ x: r * dx, y, z: centre + r * dz }) < 0) lo = r;
      else hi = r;
    }
    half = Math.max(half, lo * dx);
    back = Math.min(back, centre + lo * dz);
    front = Math.max(front, centre + lo * dz);
  }
  return { back, front, half };
}

export const controls = [
  'stance',
  'round',
  'chestDepth',
  'outsideLeg',
  'hollow',
  'abdomen',
  'lowerAbdomen',
  'seatShape',
] as const;
export function fit(s: Sample, tapes?: Girths, calibrate = !!tapes) {
  tapes ??= estimate(s);
  const defaults = figureValues({ height: s.height / 2.54, chest: tapes.chest / 2.54 });
  const input = {
    outsideLeg: defaults.outsideLeg,
    naturalWaist: defaults.naturalWaist,
    height: s.height / 2.54,
    chest: tapes.chest / 2.54,
    waist: tapes.waist / 2.54,
    seat: tapes.seat / 2.54,
    stance: 0,
    round: 0,
    chestDepth: 0,
    hollow: defaults.hollow,
    abdomen: 0,
    lowerAbdomen: 0,
    seatShape: 0,
  } satisfies FigureInput;
  const scale = input.height / 1000;
  function project(values: typeof input) {
    const { form } = customFigure(values);
    return Array.from({ length: 33 }, (_, j) => {
      const i = 165 + j * 10;
      return { i, ...section(form, (1000 - i) * scale) };
    });
  }
  const neutral = project(input);
  function evaluate(values: typeof input, offset: number, magnification: number) {
    const rows = (values === input ? neutral : project(values)).map(({ i, back, front, half }) => {
      const pixel = Math.round(330 + (i - 330) * magnification + offset);
      const [a, b] = s.side[pixel]!;
      const w = (width(s.front[pixel]!) * scale) / (2 * magnification);
      // Above the axilla the arms merge into the front outline.
      const useWidth = i >= 265 && w * magnification < input.height * 0.14;
      return {
        i,
        pixel,
        back,
        front,
        half,
        a: (a * scale) / magnification,
        b: (b * scale) / magnification,
        w,
        useWidth,
      };
    });
    const shift = rows.reduce((v, r) => v + r.a + r.b - r.back - r.front, 0) / (2 * rows.length);
    const errors = rows.flatMap((r) => [
      r.back + shift - r.a,
      r.front + shift - r.b,
      ...(r.useWidth ? [r.half - r.w] : []),
    ]);
    const mae = (25.4 * errors.reduce((t, x) => t + Math.abs(x), 0)) / errors.length;
    const belly = rows.filter((r) => r.i >= 335 && r.i <= 425);
    const bellyErrors = belly.map((r) => Math.abs(r.front + shift - r.b));
    const backErrors = rows
      .filter((r) => r.i >= 195 && r.i <= 425)
      .map((r) => Math.abs(r.back + shift - r.a));
    const bellyMax = Math.max(...bellyErrors) * 25.4;
    const score =
      errors.reduce((t, x) => t + Math.min(x * x, 2 * Math.abs(x)), 0) +
      controls.reduce((t, k) => t + 0.35 * (values[k] - input[k]) ** 2, 0);
    return {
      magnification,
      offset,
      values,
      rows,
      shift,
      mae,
      bellyMax,
      backMax: Math.max(...backErrors) * 25.4,
      registration: score * magnification ** 2,
      score:
        score +
        backErrors.reduce((sum, e) => sum + 2 * e * e, 0) +
        bellyErrors.reduce((sum, e) => sum + 4 * e * e, 0),
    };
  }
  // Align height independently of the pose controls, using the same
  // registration for both the baseline and the fitted comparison.
  // Use one isotropic image scale across both views. Stature alone
  // gives no independent scale check, so only calibrate against tapes.
  const scales = calibrate ? Array.from({ length: 25 }, (_, i) => 0.88 + i * 0.01) : [1];
  const baseline = Array.from({ length: 17 }, (_, i) => 5 * i - 15)
    .flatMap((offset) => scales.map((m) => evaluate(input, offset, m)))
    .reduce((a, b) => (a.registration <= b.registration ? a : b));
  let best = baseline;
  function consider(next: typeof input) {
    // Moving the belt must leave the nape and crotch in place.
    const rise = next.outsideLeg - input.outsideLeg;
    next.naturalWaist = input.naturalWaist - rise;
    if (Math.abs(rise) > 2 || next.naturalWaist - defaults.scyeDepth < 4.1) return;
    try {
      const candidate = evaluate(next, baseline.offset, baseline.magnification);
      if (candidate.score < best.score) best = candidate;
    } catch (error) {
      if (
        !(
          error instanceof Error &&
          /Cannot fit|Reduce the projection|Back length|must be between|Outside leg must/.test(error.message)
        )
      )
        throw error;
    }
  }
  // Start from coupled changes as well. A higher belt by itself can
  // worsen the fit until fullness below the belt is added.
  for (const rise of [1, 2])
    for (const fullness of [0.75, 1.5])
      consider({ ...input, outsideLeg: input.outsideLeg + rise, abdomen: 0.75, lowerAbdomen: fullness });
  for (const step of [0.75, 0.75, 0.375, 0.1875, 0.09375])
    for (const key of controls) {
      const start = best.values;
      for (const sign of [-1, 1]) {
        const v = start[key] + step * sign;
        if (v >= figureFields[key][1] && v <= figureFields[key][2]) consider({ ...start, [key]: v });
      }
    }
  return { baseline, best };
}
