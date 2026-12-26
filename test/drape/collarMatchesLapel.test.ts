import { expect, it } from 'vitest';
import { DRAPE_KEYS, drapeGarment } from '../../src/drape/garments';
import type { Point } from '../../src/geom/types';

// A peak's collar lies along the rising lapel edge. A notch stands open. The lapel is read
// off the forepart as cut, so neither depends on a flag. The limits are this check's own.
const DEG = 180 / Math.PI;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const sweep = (at: Point, a: Point, b: Point) =>
  ((Math.atan2(b.y - at.y, b.x - at.x) - Math.atan2(a.y - at.y, a.x - at.x)) * DEG + 720) % 360;

function collarFit(key: string) {
  const { plan, folds } = drapeGarment(key);
  const collar = plan.panels.find(p => p.label === 'collar');
  if (!collar || plan.shawlFacing) return;
  const seams = plan.seams.filter(s => s.a === 'collar' && (s.join === 'collar' || s.join === 'gorge') && !/back|sleeve|mirrored/.test(s.b));
  const front = plan.panels.find(p => p.label === seams[0]?.b);
  if (!front || !folds[front.label]) return;
  const inch = plan.units === 'cm' ? 2.54 : 1;
  // The outline point `reach` inches along from `i`, so a short seam step does not turn the edge.
  const along = (ps: readonly Point[], i: number, by: 1 | -1, reach: number) => {
    let k = i, walked = 0;
    while (walked < reach * inch) { const n = (k + by + ps.length) % ps.length; walked += gap(ps[k]!, ps[n]!); k = n; }
    return ps[k]!;
  };
  const area = (ps: readonly Point[]) => ps.reduce((sum, p, i) => { const q = ps[(i + 1) % ps.length]!; return sum + p.x * q.y - q.x * p.y; }, 0);
  const inside = (ps: readonly Point[], i: number, back = 0.01, ahead = 0.01) =>
    sweep(ps[i]!, along(ps, i, -1, back), along(ps, i, 1, ahead));
  // Uniform fronts run the other way round. Turn them to match the collar's own direction.
  const c = collar.points, reversed = area(c) * area(front.points) < 0;
  const f = reversed ? [...front.points].reverse() : front.points;
  const index = (i: number) => reversed ? f.length - 1 - i : i;
  const sewn = [...new Set(seams.flatMap(s => s.pairs.map(([a]) => a)))].sort((a, b) => a - b);
  const notch = sewn.filter(i => Math.abs(inside(c, i) - 180) > 15).at(-1);
  if (notch === undefined) return;
  // A dart at the notch divides the forepart's corner between its two lips.
  const lips = new Set(seams.flatMap(s => s.pairs.filter(([a]) => a === notch).map(([, b]) => index(b))));
  for (const d of front.darts) {
    const [from, to] = [index(d.from), index(d.to)];
    if (lips.has(from)) lips.add(to);
    else if (lips.has(to)) lips.add(from);
  }
  // Along the front the lapel comes before the gorge.
  const first = Math.min(...lips), last = Math.max(...lips);
  // Take the lapel's top edge past any short seam step at the notch.
  const [near, far] = [along(f, first, -1, 0.4), along(f, first, -1, 1)];
  const top = { x: f[first]!.x + far.x - near.x, y: f[first]!.y + far.y - near.y };
  const corner = [...lips].reduce((sum, i) =>
    sum + sweep(f[i]!, i === first ? top : along(f, i, -1, 0.01), along(f, i, 1, i === last ? 0.2 : 0.01)), 0);
  const fall = c.slice(sewn.at(-1)! + 1);
  const from = fall.findIndex((_, i) => Math.abs(inside(c, sewn.at(-1)! + 1 + i) - 180) > 40);
  const edge = fall.slice(from);
  // Count the bends from the tip to the centre back, ignoring anything under 8°.
  let bends = 0, way = 0, run = 0;
  for (let i = 1; i < edge.length - 1 && gap(edge[i]!, edge.at(-1)!) > 0.3 * inch; i++) {
    const turn = sweep(edge[i]!, edge[i - 1]!, edge[i + 1]!) - 180;
    if (Math.abs(turn) > 70) break;
    run = Math.sign(run) === Math.sign(turn) ? run + turn : turn;
    if (Math.abs(run) > 8 && Math.sign(run) !== way) { way = Math.sign(run); bends++; }
  }
  // Müller's outline ends at the notch, so it has no fall to read here.
  const end = edge[0] ? gap(c[notch]!, edge[0]) / inch : 0;
  return { end, rise: corner - 180, open: 360 - corner - inside(c, notch, 0.2, 0.6), bends };
}

const fits = DRAPE_KEYS.flatMap(key => { const fit = collarFit(key); return fit ? [{ key, ...fit }] : []; });
const PEAK_RISE = 25;
// The 18th-edition collar takes Diagram 25's figures on a wide lapel. The greatcoats follow photographs.
// The hunt tail coat's opening is the tailor's own line.
const NARROW = ['cpg-hunt-tail-coat', 'cpg18-sb-jacket', 'cpg-army-greatcoat', 'cpg-raf-greatcoat', 'cpg-raf-greatcoat-sleeve'];

it.each(fits.filter(f => f.rise > PEAK_RISE))('lays the $key collar along its peak', ({ key, end, open, bends }) => {
  // Diagram 58B's 2″ less two seams. The ulster and naval greatcoat have deeper falls.
  if (key.startsWith('cpg-') && !['cpg-db-ulster', 'cpg-naval-greatcoat'].includes(key)) expect(end).toBeCloseTo(1.5, 1);
  expect(Math.abs(open)).toBeLessThan(6);
  expect(bends).toBeLessThan(3);
});

it.each(fits.filter(f => f.rise <= PEAK_RISE))('opens the $key collar at its notch', ({ key, open, bends }) => {
  expect(open).toBeGreaterThan(NARROW.includes(key) ? 25 : 40);
  expect(open).toBeLessThan(85);
  expect(bends).toBeLessThan(3);
});

it('reads both kinds of lapel', () => {
  const peaks = fits.filter(f => f.rise > PEAK_RISE).map(f => f.key);
  for (const key of ['cpg-db-ulster', 'mtoc-reefer-jacket']) expect(peaks).toContain(key);
  for (const key of ['cpg-hunt-tail-coat', 'cpg-sb-blazer', 'mtoc-lounge-jacket', 'muller-two-button-jacket-sleeved']) expect(peaks).not.toContain(key);
});

it.each(['srjm-jacket', 'cpg-split-sac-overcoat'])('%s uses the Marsh notch template and ends both rolls on the same stitch', key => {
  const { plan, folds, facing } = drapeGarment(key);
  for (const side of ['', ' mirrored']) {
    const collar = plan.panels.find(p => p.label === 'collar' + side)!;
    const front = plan.panels.find(p => p.label === 'forepart' + side)!;
    const joins = plan.seams.filter(s => s.a === collar.label && s.b === front.label);
    const gorge = joins.find(s => s.join === 'gorge')!;
    const [a, b] = gorge.pairs.at(-1)!;
    expect(joins.find(s => s.join === 'collar')!.pairs.at(-1)).toEqual([a, b]);
    expect(gap(collar.points[a]!, folds[collar.label]![0]!.at(-1)!)).toBeLessThan(1e-6);
    expect(gap(front.points[b]!, folds[front.label]![0]!.at(-1)!)).toBeLessThan(1e-6);
    const notch = front.points[gorge.pairs[0]![1]]!;
    expect(gap({ x: Math.abs(facing!.point.x), y: -facing!.point.y }, { x: Math.abs(notch.x), y: notch.y })).toBeCloseTo(1.375, 5);
  }
  expect(collarFit(key)!.end).toBeCloseTo(1.25, 2);
});

it('joins the Müller upper collar roll to the lapel roll above the separate stand', () => {
  const { plan, folds } = drapeGarment('muller-roll-collar-jacket-sleeved');
  for (const side of ['', ' mirrored']) {
    const upper = plan.panels.find(p => p.label === 'upper collar' + side)!;
    const front = plan.panels.find(p => p.label === 'front' + side)!;
    const gorge = plan.seams.filter(s => s.join === 'gorge' && s.a === upper.label && s.b === front.label);
    expect(gorge).toHaveLength(2);
    const [a, b] = gorge[0]!.pairs.at(-1)!;
    expect(gorge[1]!.pairs[0]).toEqual([a, b]);
    expect(gap(upper.points[a]!, folds[upper.label]![0]![0]!)).toBeLessThan(1e-6);
    expect(gap(front.points[b]!, folds[front.label]![0]!.at(-1)!)).toBeLessThan(1e-6);
  }
});
