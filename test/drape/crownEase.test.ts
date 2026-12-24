import { expect, it } from 'vitest';
import { crownRuns } from '../../src/drape/coatSleeves';
import { cumulative, crownAmount, fittingMesh, initialShares, transferEase, moveUnder, underAmounts, refit, redistribute } from '../../src/drape/crownEase';
import { drapeGarment } from '../../src/drape/garments';
import { garmentMesh } from '../../src/drape/garmentCache';
import { loungeFittingStage, type DrapeMesh } from '../../src/drape/mesh';

it('keeps the walk monotone even when all fullness is in one section', () => {
  for (const rates of [[1,0,0], [0,1,0], [0,0,1]]) {
    expect(cumulative(rates, 0)).toBe(0);
    expect(cumulative(rates, 1)).toBe(1);
    for (let i=1; i<=100; i++) {
      expect(cumulative(rates, i/100)).toBeGreaterThanOrEqual(cumulative(rates, (i-1)/100) - 1e-12);
    }
  }
});

const jacket = drapeGarment('cpg-mess-jacket');
const standard = loungeFittingStage(garmentMesh(jacket, true, 0.5).mesh, 'without-collar');
const baseline = fittingMesh(jacket, {crown:null,under:null});
const point = (mesh: DrapeMesh, v: number) => [mesh.rest[2*v]!, mesh.rest[2*v+1]!];

it('starts with the existing fine taper and removes both collar halves', () => {
  const initial = fittingMesh(jacket, {crown:null,under:null});
  expect(initial.panels.some(p => p.includes('collar'))).toBe(false);
  const cap = (m: DrapeMesh) => crownRuns(m.seams).map(s => s.pairs.map(([,v]) => point(m,v)));
  expect(cap(initial)).toEqual(cap(standard));
  const lower = initial.seams.filter(s => s.join === 'armhole' && s.b === 'undersleeve');
  expect(lower.reduce((n,s) => n+s.pairs.length-1,0)).toBeGreaterThan(25);
  for (const s of lower) expect(new Set(s.pairs.map(p => p[1])).size).toBe(s.pairs.length);
  expect(Math.max(...underAmounts(initial))-Math.min(...underAmounts(initial))).toBeLessThan(0.02);
});

it.each([0, 0.25, 0.5, 1])('walks a front share of %s with FP and BP anchored', front => {
  const rates = [...Array(6).fill(front/6), ...Array(4).fill((1-front)/4)];
  const next = fittingMesh(jacket, {crown:rates, under:null});
  const pose = Float32Array.from({length: baseline.panelOf.length*3}, (_,i) => i);
  const { positions } = refit(baseline, next, pose);
  const runs = crownRuns(next.seams);
  expect(runs).toHaveLength(4);
  runs.forEach((run,i) => {
    const before = crownRuns(baseline.seams)[i]!;
    const isFront = run.a.startsWith('forepart');
    const pitch = isFront ? 0 : run.pairs.length-1;
    const shoulder = isFront ? run.pairs.length-1 : 0;
    expect(run.lengthB-run.lengthA).toBeCloseTo(crownAmount(baseline)*(isFront ? front : 1-front), 1);
    expect(run.pairs.length).toBe(before.pairs.length);
    run.pairs.forEach(([a,b],j) => {
      const [u,v] = before.pairs[j]!;
      expect(point(next,a)).toEqual(point(baseline,u));
      if (j===pitch) expect(point(next,b)).toEqual(point(baseline,v));
      if (j===shoulder) expect(point(next,b)).not.toEqual(point(baseline,v));
      expect(positions[3*b]).toBe(pose[3*v]);
    });
  });
});

it('redistributes across the shoulder and conserves the whole crown', () => {
  let rates = initialShares(baseline);
  for (const share of [1, 0.2, 0, 0.6]) {
    rates = [...redistribute(rates, 0, share)];
    expect(cumulative(rates, 1/rates.length)).toBeCloseTo(share, 10);
    expect(rates.reduce((a,b) => a+b)).toBeCloseTo(1, 10);
  }
  expect(redistribute(rates, 9, 1).slice(0,6)).toEqual(Array(6).fill(0));
});

it('edits the lower run independently while keeping its signed total and both pitches', () => {
  const before = underAmounts(baseline);
  const sum = (xs: number[]) => xs.reduce((a,b) => a+b, 0);
  const after = moveUnder(before, 0, 0.45);
  expect(sum(after)).toBeCloseTo(sum(before), 9);
  const next = fittingMesh(jacket, { crown:null, under:after.map((v,i) => v-before[i]!) });
  const measured = underAmounts(next);
  expect(measured[0]!).toBeGreaterThan(before[0]! + 0.1);
  expect(sum(measured)).toBeCloseTo(sum(before),1);
  expect(initialShares(next)).toEqual(initialShares(baseline));
  for (const [i,s] of next.seams.entries()) {
    if (s.b !== 'undersleeve' || s.join !== 'armhole') continue;
    if (s.a === 'sidebody') continue;
    const j = s.a === 'back' ? 0 : s.pairs.length-1;
    expect(point(next,s.pairs[j]![1])).toEqual(point(baseline,baseline.seams[i]!.pairs[j]![1]));
  }
});

it('exchanges ease directly between adjacent sections, including across the shoulder', () => {
  const start = initialShares(baseline);
  for (const [from,to] of [[5,6],[5,4],[7,6]] as const) {
    const next = transferEase(start, from, to, start[to]! + 0.02);
    expect(next[to]).toBeCloseTo(start[to]! + 0.02, 12);
    expect(next[from]).toBeCloseTo(start[from]! - 0.02, 12);
    for (let i=0; i<start.length; i++) {
      if (i !== from && i !== to) expect(next[i]).toBe(start[i]);
    }
    expect(transferEase(start, from, to, 1)[from]).toBe(0);
    expect(transferEase(start, from, to, -1)[to]).toBe(0);
  }
});

it('respects both signed limits on an undersleeve exchange', () => {
  const next = transferEase([0.46,-0.2,0.03], 0, 1, -0.28, true);
  expect(next[0]).toBeCloseTo(0.48);
  expect(next[1]).toBeCloseTo(-0.22);
  expect(next[2]).toBe(0.03);
});

it('tilts the span across the shoulder in either direction without moving outside sections', () => {
  const start = Array(10).fill(0.1);
  for (const [from,to] of [[3,6],[6,3]] as const) {
    const direction = Math.sign(to-from);
    for (const sign of [1,-1]) {
      const next = transferEase(start, from, to, 0.1+sign*0.06);
      expect(next.slice(0,3)).toEqual(start.slice(0,3));
      expect(next.slice(7)).toEqual(start.slice(7));
      [-0.06,-0.02,0.02,0.06].forEach((change,i) => {
        expect(next[from+direction*i]).toBeCloseTo(0.1+sign*change, 12);
      });
    }
  }
});

it('continues past empty sections while conserving the selected span', () => {
  const start = [0.2,0,0.1,0.3,0.05,0.35];
  const next = transferEase(start,1,4,0.25);
  expect(next[1]).toBe(0);
  expect(next[4]).toBeCloseTo(0.25);
  expect(next.reduce((a,b) => a+b)).toBeCloseTo(1);
  expect(next.every(v => v>=0)).toBe(true);
  expect(transferEase(start,1,4,1)[4]).toBeCloseTo(0.45);
});

import { crownPresets } from '../../src/drape/crownPresets';

it('scales the LAB bands and isolates Sytner’s front basting change', () => {
  const presets = crownPresets(baseline);
  for (const i of [1,6]) {
    const rates = presets[i]!.shares!;
    expect(cumulative(rates,0.3)).toBeCloseTo(1/6,10);
    expect(cumulative(rates,0.6)).toBeCloseTo(2/3,10);
  }
  expect(presets[2]!.shares!.at(-1)).toBeLessThan(0.02);
  const [balanced, low, high] = presets.slice(3,6).map(p => p.shares!);
  expect(low!.slice(6)).toEqual(high!.slice(6));
  expect(cumulative(low!,0.3)).toBeGreaterThan(cumulative(balanced!,0.3));
  expect(cumulative(high!,0.3)).toBeLessThan(cumulative(balanced!,0.3));
});

it('sews every preset on the original pitches with independent lower ease', () => {
  const signatures = new Set<string>();
  for (const {shares} of crownPresets(baseline)) {
    if (shares) {
      expect(shares.every(x => x >= 0)).toBe(true);
      expect(shares.reduce((a,b) => a+b,0)).toBeCloseTo(1,10);
    }
    const m = fittingMesh(jacket, {crown:shares,under:null});
    expect(underAmounts(m)).toEqual(underAmounts(baseline));
    const cap = (mesh: DrapeMesh) => crownRuns(mesh.seams).filter(s => s.b==='topsleeve')
      .flatMap(s => s.pairs.map(([,v]) => point(mesh,v)));
    expect(cap(m)[0]).toEqual(cap(baseline)[0]);
    expect(cap(m).at(-1)).toEqual(cap(baseline).at(-1));
    signatures.add(JSON.stringify(cap(m)));
  }
  expect(signatures.size).toBe(crownPresets(baseline).length);
}, 20000);

it('solves the bodice with open armholes and no sleeve or collar vertices', () => {
  const body = fittingMesh(jacket, {crown:null, under:null}, 'bodice');
  expect(body.panels).toEqual(baseline.panels.filter(name => !name.includes('sleeve')));
  expect(body.seams.some(s => s.join === 'armhole')).toBe(false);
  expect(body.panelOf.length).toBe(baseline.panelOf.filter(i => !baseline.panels[i]!.includes('sleeve')).length);
});

it('joins the two lower scye ends directly at point 26 on both halves', () => {
  for (const suffix of ['', ' mirrored']) {
    const side = 'sidebody' + suffix, front = 'forepart' + suffix;
    const seam = baseline.seams.find(s => s.a === side && s.b === front && s.join === 'sideSeam')!;
    const scye = (piece: string) => baseline.seams.find(s =>
      s.a === piece && s.b === 'undersleeve' + suffix && s.join === 'armhole')!;
    expect(seam.pairs[0]).toEqual([scye(side).pairs.at(-1)![0], scye(front).pairs[0]![0]]);
  }
});

it.each([0, 0.25])('reinforces the full back scye with %s inches of draw-in, with or without sleeves', async draw => {
  const { backScyeStay } = await import('../../src/drape/interlining');
  expect(jacket.backStays).toBe(true);
  for (const mesh of [baseline, fittingMesh(jacket, {crown:null, under:null}, 'bodice')]) {
    const band = backScyeStay(mesh, 1, draw, true)!;
    expect(band.coverage.some(c => c > 0)).toBe(true);
    for (const name of ['back', 'back mirrored']) {
      const panel = mesh.panels.indexOf(name);
      const side = mesh.panels.indexOf(name.replace('back','sidebody'));
      const length = band.lengths.get(panel)! + band.lengths.get(side)!;
      expect(length).toBeCloseTo(7.04, 2);
      expect(band.scale[side]).toBe(band.scale[panel]);
      expect(length * (1 - band.scale[panel]!)).toBeCloseTo(draw, 6);
      const edge = band.edges.find(e => mesh.panelOf[e[0]!] === side)!;
      const seam = mesh.seams.find(s => s.a === mesh.panels[side] && s.join === 'sideSeam')!;
      expect(edge.at(-1)).toBe(seam.pairs[0]![0]);
    }
  }
});

it('places BP at the half-depth line and carries the undersleeve across the blade seam', () => {
  for (const suffix of ['', ' mirrored']) {
    const run = (a:string,b:string) => baseline.seams.find(s => s.a === a+suffix && s.b === b+suffix)!;
    const bp = run('back','topsleeve').pairs.at(-1)!;
    const lower = run('back','undersleeve');
    const blade = run('back','sidebody').pairs[0]!;
    expect(point(baseline,bp[0])[1]).toBeCloseTo(-4.5, 6);
    expect(lower.pairs[0]![0]).toBe(bp[0]);
    expect(lower.pairs.at(-1)![0]).toBe(blade[0]);
    expect(lower.lengthA).toBeGreaterThan(0.24);
    expect(lower.lengthB).toBeGreaterThan(0.24);
    expect(run('sidebody','undersleeve').pairs[0]).toEqual([blade[1],lower.pairs.at(-1)![1]]);
    expect(run('topsleeve','undersleeve').pairs.length).toBeGreaterThan(1);
    expect(baseline.seams.find(s=>s.join==='hindarmSeam' && s.a==='topsleeve'+suffix)!.pairs[0])
      .toEqual([bp[1],lower.pairs[0]![1]]);
  }
});

it('carries curvature across both pitches using real sewn edges', async () => {
  const { seamBending, crownWindows } = await import('../../src/drape/seamBending');
  const runs = seamBending(baseline.seams, 0, true, undefined, true);
  const edges = new Set<string>();
  const key = (a:number,b:number) => [Math.min(a,b),Math.max(a,b)].join(',');
  baseline.faces.forEach((a,i,faces) => edges.add(key(a,faces[i%3===2 ? i-2 : i+1]!)));
  const windows = crownWindows(runs, (a,b) => edges.has(key(a,b)));
  for (const run of crownRuns(baseline.seams)) {
    const bp = run.a.startsWith('back');
    const pitch = run.pairs.at(bp ? -1 : 0)![0];
    const crossing = windows.filter(w => w.ids[1]===pitch || w.ids[2]===pitch);
    expect(crossing,run.a).toHaveLength(2);
  }
});
