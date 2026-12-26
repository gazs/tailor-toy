import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { plainFrontPress, trouserMaking } from '../../src/drape/trouserMaking';
import { fitBraces } from '../../src/drape/braces';
import { createNewtonDrape } from '../../src/drape/newton';
import { IN } from '../../src/drape/dress';

function cut(key: string) {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, .75, g.folds, g.pleatFolds);
  return { g, m };
}

it.each(['mtoc-plain-top-trousers', 'mtoc-pleated-top-trousers', 'mtoc-west-end-trousers', 'cpg-normal-trousers'])(
  'makes up the two halves of %s on their own sewing lines', key => {
    const { g, m } = cut(key);
    const { bands, density, plies, stayedEdges, seams } = trouserMaking(m, g)!;
    expect(seams.filter(s => s.join === 'inseam' || s.join === 'sideSeam')
      .every(s => s.construction?.kind === 'pressedOpen')).toBe(true);
    expect(stayedEdges).toHaveLength(4);
    expect(seams.filter(s => s.join === 'sideSeam')).toHaveLength(4);
    const sewn = new Set(seams.filter(s => s.join === 'sideSeam').flatMap(s => s.pairs.flat()));
    for (const run of stayedEdges) {
      expect(sewn.has(run[0]!)).toBe(true);
      expect(sewn.has(run.at(-1)!)).toBe(true);
      expect(run.slice(1,-1).some(v => sewn.has(v))).toBe(false);
      // Each tack takes the nearest stitch, so the mouth is right to one stitch.
      expect(Math.abs(Math.abs(m.rest[2*run[0]!+1]! - m.rest[2*run.at(-1)!+1]!) - 6.5)).toBeLessThan(.75);
    }
    expect(density.every(Number.isFinite)).toBe(true);
    expect(plies.every(Number.isFinite)).toBe(true);
    for (const [name, band] of Object.entries(bands)) {
      const panels = new Set<string>();
      band.coverage.forEach((f,t) => {
        if (f > 0) panels.add(m.panels[m.panelOf[m.faces[3*t]!]!]!);
      });
      if (name === 'fly' && m.flyOpening) expect(panels).toEqual(new Set(['button catch', 'topside mirrored']));
      else if (name === 'fork' || name === 'fly' || name === 'bag') expect(panels).toEqual(new Set(['topside','topside mirrored']));
      else if (name === 'hem' && g.turnUp) expect(panels.size).toBe(0);
      else if (name === 'waist' && !m.braces.length) expect(panels.size).toBe(2);
      else expect(panels.size).toBe(4);
    }
    for (const v of m.braces) expect(bands.waist.margin[v]).toBeGreaterThan(0);
    const live = m.seams.filter(s => s.join !== 'inseam');
    expect(trouserMaking(m, g, live)!.seams.some(s => s.join === 'inseam')).toBe(false);
  });

it.each([.5, .75])('carries each pocket lip into its own bag at %s inch spacing', spacing => {
  const g = drapeGarment('mtoc-west-end-trousers');
  const m = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds);
  const { threads, bands, openings } = trouserMaking(m, g)!;
  const panel = (v: number) => m.panels[m.panelOf[v]!]!;
  const sides = m.seams.filter(s => s.join === 'sideSeam');
  for (const seam of sides) {
    const front = new Map(seam.pairs);
    const links = threads.filter(([, , a]) => panel(a) === seam.a);
    expect(links.length).toBeGreaterThan(8);
    for (const [back, interior, a] of links) {
      expect(openings.has(a)).toBe(true);
      expect(front.get(a)).toBe(back);
      expect(panel(interior)).toBe(seam.a);
      expect(front.has(interior)).toBe(false);
      expect(bands.bag.margin[interior]).toBeGreaterThanOrEqual(0);
    }
    const unpicked = trouserMaking(m, g, m.seams.filter(s => s !== seam))!;
    expect(unpicked.threads.some(([, , a]) => panel(a) === seam.a)).toBe(false);
    expect(unpicked.threads.length).toBeGreaterThan(0);
  }
});

it('sews both Diagram 69 pleats into each waistband half without braces', () => {
  const { g, m } = cut('mtoc-west-end-trousers');
  expect(m.braces).toHaveLength(0);
  for (const label of ['topside', 'topside mirrored']) {
    const widths = g.pleatFolds[label]!.map(({ ridge, under }) =>
      Math.hypot(ridge.x - under.x, ridge.y - under.y));
    expect(widths).toEqual([expect.closeTo(1.75), expect.closeTo(1.25)]);
    const seam = m.seams.find(s => s.join === 'waistband' && s.b === label)!;
    const sewn = new Set(seam.pairs.map(([, v]) => v));
    const starts = m.foldEdges.filter(([a], i) =>
      m.panels[m.panelOf[a]!] === label && a !== m.foldEdges[i - 1]?.[1]);
    expect(starts).toHaveLength(4);
    for (const [v] of starts) expect(sewn.has(v)).toBe(true);
  }
});

it('fits six brace ends to the front waist level without levelling the fishtail', () => {
  const { g, m } = cut('mtoc-plain-top-trousers');
  const p = new Float32Array(m.panelOf.length * 3);
  for (const v of m.braces) p.set([m.rest[2*v]! * IN, m.rest[2*v+1]! * IN, .05], 3*v);
  const { targets, lengths } = fitBraces(m, g, p)!;
  expect(lengths).toHaveLength(6);
  m.braces.forEach((v,i) => {
    const h = (m.rest[2*v+1]! - g.waist! + g.form.levels.waist.y) * IN;
    expect(lengths[i]).toBeCloseTo(Math.hypot(targets[3*i]! - p[3*v]!, targets[3*i+1]! - h, targets[3*i+2]! - .05), 6);
  });
});

it('a slack strap cannot push, and a taut one supports weight', async () => {
  const start = Float32Array.of(.1, 0, 0, .1, .01, 0, .1, 0, .01);
  const solve = async (span?: number) => {
    const d = createNewtonDrape({
      start, rest: Float64Array.of(0,0,.01,0,0,.01), faces: Uint32Array.of(0,1,2),
      panelOf: new Uint16Array(3), stitches: [], pins: [], creaseEdges: [], distance: () => 1,
    }, { density: .3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 }, { sew: 0, release: .05 }, .05);
    try {
      d.turn!(start.slice());
      if (span) d.pin([0,1,2], start.map((x,i) => i%3 === 1 ? x+.4 : x), 300, new Float32Array(3).fill(span));
      d.step();
      return (await d.positions())[1]!;
    } finally { d.destroy(); }
  };
  const free = await solve();
  expect(free).toBeLessThan(0);
  expect(await solve(.8)).toBeCloseTo(free, 7);
  expect(await solve(.4)).toBeGreaterThan(free/2);
});

it.each(['mtoc-plain-top-trousers', 'first-course-plain-top-trousers',
  'cpg-normal-trousers', 'cpg18-normal-trousers', 'cpg19-normal-trousers'])(
  'releases both front creases at the fork on %s and keeps the backs sharp', key => {
    const { g, m } = cut(key);
    const strength = plainFrontPress(m, g)!;
    expect(strength.length).toBe(m.creaseEdges.length);
    const fork = -g.creases.underside![0]![0]!.y;
    expect(fork).toBeLessThan(g.waist! - 5);
    for (const panel of ['topside', 'topside mirrored']) {
      const profile: number[] = [];
      m.creaseEdges.forEach(([a,b], i) => {
        const label = m.panels[m.panelOf[a]!]!;
        if (label.startsWith('underside')) expect(strength[i]).toBe(1);
        if (label !== panel) return;
        const top = m.rest[2*a+1]!, bottom = m.rest[2*b+1]!;
        if (!profile.length) expect(top).toBeCloseTo(fork, 5);
        expect(top).toBeLessThanOrEqual(fork);
        const depth = fork - (top+bottom)/2;
        if (depth >= 2.5) expect(strength[i]).toBe(1);
        else expect(strength[i]).toBeLessThan(1);
        profile.push(strength[i]!);
      });
      expect(profile[0]).toBeLessThan(.1);
      expect(profile.at(-1)).toBe(1);
      expect(profile).toEqual([...profile].sort((a,b) => a-b));
    }
  });

it('keeps pleat folds separate and skips unpressed legs', () => {
  const { g, m } = cut('mtoc-pleated-top-trousers');
  expect(m.foldEdges.length).toBeGreaterThan(0);
  expect(plainFrontPress(m,g)).toBeUndefined();
  const plain = drapeGarment('mtoc-plain-top-trousers');
  expect(plainFrontPress(buildMesh(plain.plan),plain)).toBeUndefined();
});

it.each(['cpg-breeches-trousers', 'cpg-jodhpurs-trousers'])('keeps the calf closed below the pocket on %s', key => {
  const { g, m } = cut(key);
  const { stayedEdges, openings, seams } = trouserMaking(m, g)!;
  expect(stayedEdges).toHaveLength(4);
  for (const s of m.seams.filter(s => s.join === 'sideSeam' && s.b.startsWith('underside calf'))) {
    expect(s.pairs.some(([v]) => openings.has(v))).toBe(false);
    expect(seams.find(run => run.join === 'sideSeam' && run.b === s.b)?.pairs).toEqual(s.pairs);
  }
});

it('supports both lips of Vincent’s sewn seat down to the fork, releasing them when unpicked', () => {
  const { g, m } = cut('vincent-fly-front-trousers');
  const seat = m.seams.find(s => s.join === 'seatSeam')!;
  const made = trouserMaking(m, g)!;
  expect(made.seams.find(s => s.join === 'seatSeam')?.construction?.kind).toBe('pressedOpen');
  expect(made.seatContact).toEqual(seat.pairs.flat());
  const height = (v: number) => m.rest[2*v + 1]!;
  const ordered = [...seat.pairs].sort(([a], [b]) => height(a) - height(b));
  for (const v of ordered[0]!) expect(made.seatLoft![v]! / IN).toBeCloseTo(0.25, 6);
  for (const v of ordered.at(-1)!) expect(made.seatLoft![v]).toBe(0);
  const open = trouserMaking(m, g, m.seams.filter(s => s !== seat))!;
  expect(open.seatContact).toHaveLength(0);
  expect(open.seatLoft).toBeUndefined();
});
