import { it, expect } from 'vitest';
import { crownRuns } from '../../src/drape/coatSleeves';
import { marshTrial } from '../../src/drape/crownPresets';
import { foldedSection, marshHead, rollGap } from '../../src/drape/marsh';
import { crownSection, crownAmount, fittingMesh, underAmounts } from '../../src/drape/crownEase';
import { drapeGarment } from '../../src/drape/garments';
const jacket = drapeGarment('cpg-mess-jacket');
const mesh = fittingMesh(jacket, {crown:null, under:null});

it('puts the two peaks on the rounds and keeps the shoulder and pitches plain', () => {
  const w = marshTrial.shares;
  expect(w.slice(0,2)).toEqual([0,0]);
  for (const x of [6.75,7,7.25]) expect(crownSection(x,7,10,marshTrial.plainShoulder)).toBe(6);
  expect(crownSection(7-7/6,7,10,marshTrial.plainShoulder)).toBeCloseTo(5);
  expect(crownSection(7.75,7,10,marshTrial.plainShoulder)).toBeCloseTo(7);
  expect(w[4]).toBeGreaterThan(w[5]!);
  expect(w[7]).toBeGreaterThan(w[6]!);
  expect(w.at(-1)).toBe(0);
  expect(w[4]).toBeGreaterThan(w[3]!);
  expect(w[7]).toBeGreaterThan(w[8]!);
  const fit = fittingMesh(jacket, {crown:w, plainShoulder:marshTrial.plainShoulder, under:null});
  // Re-spacing stitches changes chord lengths on the same paper curve.
  expect(Math.abs(crownAmount(fit)-crownAmount(mesh))).toBeLessThan(0.002);
  expect(underAmounts(fit)).toEqual(underAmounts(mesh));
  const f = crownRuns(fit.seams).find(r => r.a === 'forepart')!;
  expect(f.lengthB - f.lengthA).toBeCloseTo(0.54*crownAmount(mesh),2);
});

it('keeps canvas on the bodice and runs the caught fold across the shoulder to the hindarm', () => {
  const head = marshHead(mesh), bare = marshHead(mesh,0);
  expect(head.strips.length).toBe(bare.strips.length+2);
  expect(head.canvas).toEqual(bare.canvas);
  expect(bare.loft.every(x => !x)).toBe(true);
  expect(bare.bending.every(x => x===1)).toBe(true);
  expect(head.bending.some(x => x>1)).toBe(true);
  expect(head.bending.every((x,i) => x===1 ||
    mesh.panels[mesh.panelOf[mesh.faces[i*3]!]!]!.startsWith('topsleeve'))).toBe(true);
  for (const suffix of ['', ' mirrored']) {
    const front = crownRuns(mesh.seams).find(s=>s.a==='forepart'+suffix)!;
    const back = crownRuns(mesh.seams).find(s=>s.a==='back'+suffix)!;
    const fp = front.pairs[0]![1], bp = back.pairs.at(-1)![1];
    const top = front.pairs.at(-1)![1];
    expect(head.bite[fp]).toBeCloseTo(1/16);
    expect(head.bite[top]).toBeCloseTo(0.25);
    expect(head.bite[bp]).toBeCloseTo(0.25);
    expect(head.loft[fp]).toBe(0);
    expect(head.loft[bp]).toBeGreaterThan(0);
    const strip = head.strips.find(r => r.vertices[0]===fp)!;
    expect(strip.vertices.at(-1)).toBe(bp);
    expect(strip.vertices.filter(v=>v===top)).toHaveLength(1);
    expect(strip.widths).toHaveLength(strip.vertices.length);
    for (const [a,b] of [...front.pairs,...back.pairs]) {
      expect(head.canvas[a]).toBeCloseTo(1);
      expect(head.canvas[b]).toBe(0);
      expect(head.loft[a]).toBe(0);
    }
  }
});

it('steps down from a doubled fold to the two staggered free edges', () => {
  const profile = [0.25,0.8,1.25,1.625].map(d=>foldedSection(d,0.25));
  expect(profile[0]).toBeCloseTo(0.0254/8,7);
  expect(profile[1]).toBeCloseTo(0.0254/16,7);
  expect(profile[2]).toBeCloseTo(0.0254/32,7);
  expect(profile[3]).toBe(0);
});

it('lifts above the seam then pushes outwards on both arms only with the roll attached', () => {
  const { contacts } = marshHead(mesh);
  expect(marshHead(mesh,0).contacts).toHaveLength(0);
  for (const suffix of ['', ' mirrored']) {
    const arm = contacts.filter(c => mesh.panels[mesh.panelOf[c.v]!] === 'topsleeve'+suffix);
    // At 3/16″ spacing the first row lifts straight up and the next
    // already turns out. Check the radial component across the fold.
    expect(arm.some(c => !c.side && c.rise > 0.004)).toBe(true);
    expect(arm.some(c => c.rise * Math.sqrt(1-c.side*c.side) > 0.005)).toBe(true);
    expect(arm.some(c => (suffix ? -c.side : c.side) > 0.9)).toBe(true);
    expect(arm.every(c => c.v !== c.a && c.v !== c.b && c.rise > 0)).toBe(true);
  }
  const stitch = {a:0,b:1,v:2,t:0.5,side:0,rise:0.006};
  const p = Float64Array.of(0,0,0.005, 0,0,-0.005, 0.003,0,0);
  expect(rollGap(p,stitch)).toBeCloseTo(-0.006,8);
  p[7] = 0.008;
  expect(rollGap(p,stitch)).toBeGreaterThan(0);
});

it('balances roll pressure against both stitches as their tangent rotates', () => {
  const c = {a:0,b:1,v:2,t:0.3,side:0.6,rise:0.005};
  const p = Float64Array.of(0,0,0.006, 0.002,0.004,-0.005, 0.003,0.001,0.001);
  const g = new Float64Array(9);
  rollGap(p,c,g);
  for (let i=0; i<9; i++) {
    const d = 1e-7, q = p.slice();
    q[i]! += d;
    const high = rollGap(q,c);
    q[i]! -= 2*d;
    expect(g[i]).toBeCloseTo((high-rollGap(q,c))/(2*d),6);
  }
  for (let j=0; j<3; j++) expect(g[j]! + g[j+3]! + g[j+6]!).toBeCloseTo(0,10);
});

it('keeps both crowns and the collar on the main drape cut while varying the bite', () => {
  const distribution = {crown:marshTrial.shares, plainShoulder:marshTrial.plainShoulder, under:null};
  const full = fittingMesh(jacket,distribution,'full');
  expect(full.panels).toContain('collar');
  const fit = fittingMesh(jacket,distribution);
  // Collar removal renumbers vertices and measures seam lengths along stitch chords.
  // Compare the actual material coordinates on both sides of every stitch.
  const runs = (m: typeof full) => crownRuns(m.seams).map(s =>
    s.pairs.map(pair => pair.map(v => [m.rest[2*v], m.rest[2*v+1]])));
  expect(runs(full)).toEqual(runs(fit));
  const shoulders = crownRuns(full.seams).filter(s=>s.a.startsWith('forepart')).map(s=>s.pairs.at(-1)![1]);
  expect(shoulders).toHaveLength(2);
  let previous = 0;
  for (const amount of [0,1/16,1/8,3/16,1/4,5/16,3/8]) {
    const roll = marshHead(full,amount);
    for (const v of shoulders) expect(roll.bite[v]).toBeCloseTo(amount);
    const peak = Math.max(0,...roll.contacts.map(c=>c.rise));
    if (amount) expect(peak).toBeGreaterThan(previous);
    else expect(peak).toBe(0);
    previous = peak;
  }
  expect(runs(full)).toEqual(runs(fit));
});


it('keeps lateral support across the shallow settings while lowering the crown', () => {
  const standard = marshHead(mesh,1/4);
  const bearing = standard.contacts.filter(c=>Math.abs(c.side)>0.9 && c.rise>0.008);
  expect(bearing.length).toBeGreaterThan(0);
  for (const amount of [1/16,1/8,3/16]) {
    const shallow = marshHead(mesh,amount);
    const outward = new Set(shallow.contacts.filter(c=>Math.abs(c.side)>0.9).map(c=>c.v));
    expect(bearing.every(c=>outward.has(c.v))).toBe(true);
    const lift = (head: typeof shallow) => Math.max(...head.contacts.filter(c=>!c.side).map(c=>c.rise));
    expect(lift(shallow)).toBeLessThan(lift(standard));
  }
});

it('supports the front turn beside each shoulder with a regular first row of cloth', () => {
  const m = fittingMesh(jacket, {crown:marshTrial.shares,plainShoulder:marshTrial.plainShoulder,under:null});
  for (const suffix of ['', ' mirrored']) {
    const panel = m.panels.indexOf('topsleeve'+suffix);
    expect(m.missing[m.panels[panel]!]).toBe(0);
    const front = crownRuns(m.seams).find(s=>s.a==='forepart'+suffix)!;
    // The first row follows the stitch midpoints one local grid step in.
    for (let i=front.pairs.length-5; i<front.pairs.length-1; i++) {
      const a = front.pairs[i]![1], b = front.pairs[i+1]![1];
      const x = (m.rest[2*a]!+m.rest[2*b]!)/2;
      const y = (m.rest[2*a+1]!+m.rest[2*b+1]!)/2;
      const supported = m.panelOf.some((id,v) => id === panel && m.rest[2*v+1]! < y &&
        Math.abs(Math.hypot(m.rest[2*v]!-x,m.rest[2*v+1]!-y)-0.1875) < 1e-5);
      expect(supported).toBe(true);
    }
  }
});
