import { solve } from './solve';
import { figureValues, customFigure, figureFields, type FigureInput } from '../drape/customFigure';
import {
  align,
  compare,
  surface,
  level,
  minDistance,
  maxDistance,
  distanceWeight,
  type Camera,
  type Hint,
  type Tilt,
  type View,
} from './camera';

// Each row spans one thousandth of stature, from the crown down.
// Horizontal coordinates are also in thousandths of stature, positive to the right.
type Span = [number, number];
export type Profile = Span[];
export type Sample = {
  front: Profile;
  side: Profile;
  height: number;
  distanceCm?: number;
  hints?: Partial<Record<View, Hint>>;
  tilt?: Partial<Record<View, Tilt>>;
};
export type Girths = { chest: number; waist: number; seat: number };

export const minClearance = 0.8;
export function inspectMask(mask: ArrayLike<number>, w: number, h: number, threshold: number) {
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
  if (!mid.length) throw Error('Gap in silhouette. Check contrast and framing.');
  const torso = mid.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
  const centre = (torso[0] + torso[1]) / 2;
  // In the front pose the arms should be separate runs on either side
  // of the torso. Require sustained clearance rather than a single hole.
  let clear = 0;
  const outline = Array.from({ length: 1000 }, (_, i): Span => {
    const runs = rows[top + Math.floor((size * i) / 1000)]!;
    const run = runs.find(([a, b]) => a <= centre && b >= centre) ?? runs[0];
    if (!run) throw Error('Gap in silhouette. Check contrast and framing.');
    if (i >= 355 && i < 425) {
      const gap = size * 0.003;
      const arm = size * 0.012;
      if (
        runs.some(([a, b]) => b - a >= arm && b + gap <= run[0]) &&
        runs.some(([a, b]) => b - a >= arm && a - gap >= run[1])
      )
        clear++;
    }
    return [Math.round(((run[0] - centre) * 1000) / size), Math.round(((run[1] - centre) * 1000) / size)];
  });
  return { outline, clearance: clear / 70 };
}

export function profile(mask: ArrayLike<number>, w: number, h: number, threshold: number): Profile {
  return inspectMask(mask, w, h, threshold).outline;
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
export function fit(s: Sample, tapes?: Girths, calibrate = !!tapes, angles = true, retry = true) {
  const distance = angles && s.distanceCm !== undefined ? s.distanceCm / s.height : undefined;
  if (
    distance !== undefined &&
    (!Number.isFinite(distance) || distance < minDistance || distance > maxDistance)
  )
    throw Error('Check the phone distance. Use between 45% and 400% of your height.');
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
  const neutral = surface(customFigure(input).form, input.height);
  function cameras(lines: typeof neutral, previous = { front: level, side: level }) {
    function adjust(view: View) {
      const hint = angles ? (s.hints?.[view] ?? {}) : {};
      return align(
        lines,
        view,
        s[view],
        previous[view],
        hint,
        angles,
        calibrate,
        angles ? s.tilt?.[view] : undefined,
        distance,
      ).camera;
    }
    return { front: adjust('front'), side: adjust('side') };
  }
  const current = cameras(neutral);
  function evaluate(values: typeof input, lines: typeof neutral, c: Record<View, Camera>) {
    const front = compare(lines, 'front', s.front, c.front),
      side = compare(lines, 'side', s.side, c.side);
    if (!front || !side) throw Error('Torso outside projection');
    const mm = s.height / 100;

    return {
      values,
      front,
      side,
      mae: (mm * (front.absolute + side.absolute)) / (2 * (front.rows.length + side.rows.length)),
      bellyMax: side.belly * mm,
      backMax: side.back * mm,
    };
  }
  const dimensions: [keyof Camera, number, number, number][] = [];
  if (angles)
    dimensions.push(
      ['roll', 10, -15, 15],
      ['yaw', 10, -15, 15],
      ['pitch', 10, -15, 15],
      ['distance', 1, minDistance, maxDistance],
    );
  dimensions.push(['offset', 20, -40, 60]);
  if (calibrate) dimensions.push(['zoom', 0.05, 0.88, 1.12]);
  const views = ['front', 'side'] as const;
  const initial = [
    ...controls.map(() => 0),
    ...views.flatMap((v) => dimensions.map(([k, unit]) => (current[v][k] - level[k]) / unit)),
  ];
  // Reuse the expensive body surface for all camera perturbations.
  const cache = new Map<string, typeof neutral>();
  cache.set(controls.map(() => 0).join(), neutral);
  function sample(x: number[]) {
    const values = { ...input };
    for (const [i, k] of controls.entries()) {
      const v = input[k] + x[i]!;
      if (v < figureFields[k][1] || v > figureFields[k][2]) return;
      values[k] = v;
    }
    const rise = values.outsideLeg - input.outsideLeg;
    values.naturalWaist -= rise;
    if (Math.abs(rise) > 2 || values.naturalWaist - defaults.scyeDepth < 4.1) return;
    const c = { front: { ...level }, side: { ...level } };
    const error = x.slice(0, controls.length).map((v) => v * 2);
    let index: number = controls.length;
    for (const view of views)
      for (const [key, unit, min, max] of dimensions) {
        const value = level[key] + unit * x[index++]!;
        c[view][key] = Math.max(min, Math.min(max, value));
        const hint = key === 'yaw' || key === 'roll' ? s.hints?.[view]?.[key] : undefined;
        const measured = key === 'pitch' || key === 'roll' ? s.tilt?.[view]?.[key] : undefined;
        // Allow measurement error. A one-degree difference has the same
        // cost as a 5/1000 stature residual on a single silhouette edge.
        if (key === 'distance' && distance !== undefined) error.push(distanceWeight * (value - distance));
        else
          error.push(
            measured === undefined
              ? ((value - (hint ?? level[key])) / unit) * (hint === undefined ? 2 : 5)
              : 5 * (value - measured),
          );
        error.push(((value - c[view][key]) / unit) * 40);
      }
    try {
      const key = x.slice(0, controls.length).join();
      let lines = cache.get(key);
      if (!lines) {
        lines = surface(customFigure(values).form, input.height);
        if (cache.size > 14) cache.clear();
        cache.set(key, lines);
      }
      const model = evaluate(values, lines, c);
      for (const view of views)
        for (const r of model[view].rows) {
          const residual = (v: number) => v / Math.sqrt(1 + Math.abs(v) / 15);
          error.push(residual(r.left - r.a), residual(r.right - r.b));
        }
      return { model, c, error };
    } catch (e) {
      if (
        !(
          e instanceof Error &&
          /Torso outside projection|Cannot fit|Reduce the projection|Back length|must be between|Outside leg must/.test(
            e.message,
          )
        )
      )
        throw e;
    }
  }
  let winner = solve(initial, sample);
  let stanceSpread: number | undefined;
  // A nearly symmetric torso can match from either side of a true
  // profile. Revisit the other basin when the first fit leaves a gap.
  if (angles && retry && needsRetry(winner.model.mae)) {
    const alternate = initial.slice();
    dimensions.forEach(([key, unit], i) => {
      const index = controls.length + dimensions.length + i;
      if (key === 'yaw')
        alternate[index] =
          (-(Math.sign(winner.c.side.yaw) || 1) * Math.max(6, Math.abs(winner.c.side.yaw))) / unit;
      else if (key === 'roll' || key === 'pitch')
        alternate[index] = (s.tilt?.side?.[key] ?? winner.c.side[key]) / unit;
      else if (key === 'distance' && distance !== undefined)
        alternate[index] = (distance - level.distance) / unit;
      else alternate[index] = 0;
    });
    if (sample(alternate)) {
      const second = solve(alternate, sample);
      stanceSpread = 25.4 * Math.abs(second.model.values.stance - winner.model.values.stance);
      const cost = (errors: number[]) => errors.reduce((sum, e) => sum + e * e, 0);
      if (cost(second.error) < cost(winner.error)) winner = second;
    }
  }
  const { model: best, c } = winner;
  return { baseline: evaluate(input, neutral, c), best, stanceSpread };
}

export const needsRetry = (outlineMm: number) => outlineMm > 0.8;
