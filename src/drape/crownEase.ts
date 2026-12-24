import { buildMesh, loungeFittingStage, type DrapeMesh } from './mesh';
import type { DrapeGarment } from './garments';
import { crownRuns } from './coatSleeves';
import { transferWaistcoatPose } from './waistcoatRemesh';

// Sections in sewing order from FP to BP. Null restores the book mesh.
export type Rates = readonly number[];
export interface Distribution {
  crown: Rates | null;
  plainShoulder?: number;
  // Changes in inches from the original undersleeve, BP to FP.
  under: Rates | null;
}
export const frontCount = 6, backCount = 4;

function zones(n: number, walk: (t: number) => number) {
  return Array.from({length:n}, (_,i) => walk((i+1)/n) - walk(i/n));
}

export function crownAmount(mesh: DrapeMesh) {
  return crownRuns(mesh.seams).filter(s => s.b === 'topsleeve')
    .reduce((sum,s) => sum + s.lengthB - s.lengthA, 0);
}

export function initialShares(mesh: DrapeMesh) {
  const runs = crownRuns(mesh.seams).filter(s => s.b === 'topsleeve');
  const ease = (name: string) => {
    const run = runs.find(s => s.a === name)!;
    return run.lengthB - run.lengthA;
  };
  const front = ease('forepart'), back = ease('back');
  return [
    ...zones(frontCount, t => front*t*t*(0.3 + 0.7*t)),
    ...zones(backCount, t => back*t*(1.5 - 0.5*t)),
  ].map(x => x/(front+back));
}

// Tilt only the selected span. A linear change centred on the free
// sections sums to zero. When one reaches a limit, hold it there and
// continue tilting the remaining sections. Two dots give a direct swap.
export function transferEase(rates: Rates, partner: number, zone: number, target: number, under = false) {
  if (partner === zone) return rates;
  const min = under ? -0.28 : 0, max = under ? 0.48 : 1;
  const result = [...rates];
  const direction = Math.sign(zone-partner);
  const free = Array.from({length: Math.abs(zone-partner)+1}, (_,i) => partner+i*direction);
  const goal = Math.max(min, Math.min(max, target));
  while (free.length > 1) {
    const delta = goal-result[zone]!;
    if (Math.abs(delta) < 1e-12) break;
    const centre = free.reduce((sum,i) => sum+i, 0)/free.length;
    const changes = free.map(i => delta*(i-centre)/(zone-centre));
    let step = 1, stop = -1;
    changes.forEach((change,k) => {
      if (!change) return;
      const limit = change > 0 ? max : min;
      const fraction = (limit-result[free[k]!]!)/change;
      if (fraction < step) { step = fraction; stop = k; }
    });
    free.forEach((i,k) => {
      result[i] = Math.max(min, Math.min(max, result[i]! + step*changes[k]!));
    });
    if (stop < 0 || free[stop] === zone) break;
    free.splice(stop,1);
  }
  return result;
}

export function redistribute(rates: Rates, index: number, target: number) {
  const share = Math.max(0, Math.min(1, target));
  const rest = 1 - rates[index]!;
  return rates.map((v,i) => i === index ? share :
    (1-share) * (rest > 1e-9 ? v/rest : 1/(rates.length-1)));
}

// Interpolate the cumulative walk through the exact section totals. Cubic
// differences recover the original taper. Limit slopes at sharp transitions
// so the sleeve never walks backwards, even across an empty section.
export function cumulative(rates: Rates, t: number) {
  const n = rates.length;
  if (t <= 0 || t >= 1) return t;
  const slope = (i: number) => {
    const j = Math.max(0, Math.min(n-3, i-1));
    const a = rates[j]!, b = rates[j+1]!, c = rates[j+2]!;
    const d = [11*a-7*b+2*c, 2*a+5*b-c, -a+5*b+2*c, 2*a-7*b+11*c][i-j]! / 6;
    return Math.max(0, Math.min(d, 3*(rates[i-1] ?? 1), 3*(rates[i] ?? 1)));
  };
  const i = Math.floor(n*t), u = n*t-i;
  const start = rates.slice(0,i).reduce((a,b) => a+b, 0);
  return start + rates[i]!*u*u*(3-2*u) + u*(1-u)*((1-u)*slope(i) - u*slope(i+1));
}

export const underCount = 3;

// One continuous walk from BP across the blade seam to 26. The two
// pieces share a sleeve stitch but have unrelated flat coordinates.
export function lowerWalk(mesh: DrapeMesh, front: boolean) {
  const body: number[] = [], sleeve: number[] = [], walk: number[] = [], excess: number[] = [];
  const distance = (x:number,y:number) => Math.hypot(mesh.rest[2*x]!-mesh.rest[2*y]!,
    mesh.rest[2*x+1]!-mesh.rest[2*y+1]!);
  for (const name of front ? ['forepart'] : ['back','sidebody']) {
    const run = mesh.seams.find(s => s.join === 'armhole' && s.b === 'undersleeve' && s.a === name)!;
    run.pairs.forEach(([a,b],i) => {
      if (!i && sleeve.length) return;
      const prev = run.pairs[i-1];
      const step = prev ? distance(a,prev[0]) : 0;
      body.push(a);
      sleeve.push(b);
      walk.push((walk.at(-1) ?? 0) + step);
      excess.push((excess.at(-1) ?? 0) + (prev ? distance(b,prev[1]) - step : 0));
    });
  }
  return {body,sleeve,walk,excess};
}

export function underAmounts(mesh: DrapeMesh) {
  return [false,true].flatMap(front => {
    const {walk,excess} = lowerWalk(mesh, front);
    return zones(underCount, t => {
      const d = t*walk.at(-1)!;
      const k = Math.max(1,walk.findIndex(x => x >= d));
      return excess[k-1]! + (excess[k]!-excess[k-1]!)*(d-walk[k-1]!)/(walk[k]!-walk[k-1]!);
    });
  });
}

// Allow local shortage as well as fullness. Balance the change equally
// over the remaining sections, respecting a minimum stitch spacing.
export function moveUnder(values: Rates, index: number, amount: number) {
  const result = [...values];
  let remaining = Math.max(-0.28,Math.min(0.48,amount)) - values[index]!;
  for (let step = 0; step < values.length && Math.abs(remaining)>1e-10; step++) {
    const free = result.map((_,i) => i).filter(i => i !== index &&
      (remaining > 0 ? result[i]! > -0.28 : result[i]! < 0.48));
    if (!free.length) break;
    const delta = remaining/free.length;
    for (const i of free) {
      const old = result[i]!;
      result[i] = Math.max(-0.28, Math.min(0.48,old-delta));
      remaining -= old-result[i]!;
      result[index] = result[index]! + old-result[i]!;
    }
  }
  return result;
}

// Hold the seam plain for a short distance on either side. Blend back to
// the original stitch rate at the adjacent section boundaries, preserving
// the amount in each section, even for unequal front and back lengths.
export function crownSection(x: number, shoulder: number, total: number, plain = 0) {
  const front = x <= shoulder;
  const width = front ? shoulder/frontCount : (total-shoulder)/backCount;
  const u = Math.abs(x-shoulder)/width;
  const gap = Math.min(0.5,plain/width);
  const q = Math.max(0,(u-gap)/(1-gap));
  const distance = !gap || u >= 1 ? u : q*q*(2+gap-(1+gap)*q);
  return frontCount + (front ? -distance : distance);
}

export function fittingMesh(g: Pick<DrapeGarment, 'plan' | 'creases' | 'folds' | 'pleatFolds' | 'fine'>, {crown,under,plainShoulder}: Distribution, stage: 'bodice' | 'without-collar' | 'full' = 'without-collar', resolution: number | 'comparison' = 0.5) {
  const mesh = buildMesh({ ...g.plan, frontEase: 'fine-taper' }, g.creases, resolution, g.folds, g.pleatFolds, g.fine,
    crown ? (x, shoulder, total) => {
      const section = crownSection(x,shoulder,total,plainShoulder);
      return cumulative(crown, Math.min(1, section/crown.length));
    } : undefined,
    (x, side, total) => {
      if (!under) return 0;
      const section = underCount*(x <= side ? x/side : 1+(x-side)/(total-side));
      return under.reduce((sum,delta,i) => sum + delta*Math.max(0,Math.min(1,section-i)),0);
    });
  // The draft lengths describe the original matches. Moving a stitch
  // across the shoulder or side seam changes the lengths on each side.
  // Measure the sewn runs without modifying the source pattern.
  const fit = stage === 'full' ? mesh : loungeFittingStage(mesh, stage);
  const { rest } = fit;
  const seams = fit.seams.map(run => {
    if (run.join !== 'armhole') return run;
    const length = (lip: 0 | 1) => run.pairs.reduce((sum, pair, i) => {
      if (!i) return sum;
      const a = 2 * run.pairs[i-1]![lip], b = 2 * pair[lip];
      return sum + Math.hypot(rest[b]! - rest[a]!, rest[b+1]! - rest[a+1]!);
    }, 0);
    return { ...run, lengthA: length(0), lengthB: length(1) };
  });
  return { ...fit, seams };
}

export function refit(previous: DrapeMesh, next: DrapeMesh, pose: Float32Array) {
  const positions = transferWaistcoatPose(previous, next, pose);
  // Carry each stitch with its scye match. The material coordinate
  // changes under the stitch, but the sewn seam should never pop open.
  const arms = (mesh: DrapeMesh) => mesh.seams.filter(s => s.join === 'armhole');
  const before = arms(previous);
  arms(next).forEach((run, i) => {
    run.pairs.forEach(([, v], j) => {
      const from = before[i]!.pairs[j]![1];
      positions.set(pose.subarray(3*from, 3*from+3), 3*v);
    });
  });
  return { mesh: next, positions };
}
