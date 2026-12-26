import { expect, it } from 'vitest';
import { draftVincentTrousers } from '../../src/draft/vincent/flyFrontTrousers';
import { hisEnglishTrouserMeasures } from '../../src/drape/body';
import { lerp } from '../../src/geom/vec';
import { bracePairs, fitBraces, shirtUnderBraces } from '../../src/drape/braces';
import { braceSurface } from '../../src/drape/braceSurface';
import { dress, IN } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { createNewtonDrape } from '../../src/drape/newton';

it.each(['mtoc-plain-top-trousers','cpg-normal-trousers'])('routes %s over both shoulders to a single Y', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan,g.creases);
  const p = Float32Array.from(dress(g.family,m,g.form,g.waist).start, x=>x*IN);
  const fit = fitBraces(m,g,p)!;
  const [tail, ...front] = fit.branches;
  expect(bracePairs(m)).toHaveLength(4);
  expect(front).toHaveLength(2);
  const { nape, armpit } = g.form.levels;
  const sides = new Set<number>();
  for (const {path} of front) {
    const crest = path.reduce((a,b) => a.y>b.y ? a : b);
    expect(crest.y).toBeGreaterThan(nape.y-2);
    expect(Math.abs(crest.x)).toBeGreaterThan(nape.a);
    sides.add(Math.sign(crest.x));
    expect(path[0]!.z).toBeGreaterThan(armpit.z);
    expect(path.at(-1)!.z).toBeLessThan(armpit.z);
    expect(path.at(-1)).toEqual(tail!.path.at(-1));
    expect(Math.min(...path.map(pt=>g.form.distance(pt)))).toBeGreaterThan(0);
  }
  expect(sides.size).toBe(2);
  const draw = braceSurface(fit);
  const surface = draw(p);
  expect(surface.positions.every(Number.isFinite)).toBe(true);
  expect(surface.faces.every(v => v*3 < surface.positions.length)).toBe(true);
  const moved = p.slice();
  moved[3*m.braces[0]!+1]! -= IN;
  const next = draw(moved);
  expect(next.positions.some((x,i) => Math.abs(x-surface.positions[i]!) > .8)).toBe(true);
  expect(next.faces).toEqual(surface.faces);
});

it('seats the blouse under the back web and leaves the rest of the shirt free', () => {
  const g = drapeGarment('mtoc-plain-top-trousers');
  const m = buildMesh(g.plan, g.creases);
  const p = Float32Array.from(dress(g.family,m,g.form,g.waist).start, x=>x*IN);
  const fit = fitBraces(m,g,p,true)!;
  const q = fit.branches[0]!.path[5]!;
  const shirt = Float32Array.of(q.x,q.y,q.z-.5, q.x,q.y,q.z, 4,q.y,q.z).map(x=>x*IN);
  const grip = shirtUnderBraces(fit,p,shirt,g.form,[1]);
  expect(grip.vertices).toEqual([0]);
  expect(grip.targets[2]!).toBeGreaterThan(q.z*IN);
  const free = shirt.slice(6);
  grip.seat(shirt);
  expect(shirt[2]!).toBeGreaterThan(q.z*IN);
  expect(shirt.slice(6)).toEqual(free);
});

it('transmits front tension around the shoulder to the back button', async () => {
  const start = Float32Array.of(.1,0,0, .1,.01,0, .1,0,.01, -.1,0,0, -.1,.01,0, -.1,0,.01);
  const d = createNewtonDrape({
    start, rest:Float64Array.of(0,0,.01,0,0,.01, 0,0,.01,0,0,.01),
    faces:Uint32Array.of(0,1,2,3,4,5), panelOf:Uint16Array.of(0,0,0,1,1,1),
    stitches:[], pins:[], creaseEdges:[], distance:()=>1, bracePairs:[[0,3]],
  }, { density:.3, mu:30, lm:6000, bend:2e-6, creaseStiffness:1, stitch:0 }, {sew:.2,release:.4},.05);
  try {
    // Disconnected patches, gravity off, only the front end drawn long.
    d.pin([1,2],start.slice(3,9),1e4);
    d.pin([0,3],Float32Array.of(.1,.12,0,-.1,.1,0),300,Float32Array.of(.1,.1));
    d.step();
    expect((await d.positions())[10]).toBeGreaterThan(.0001);
  } finally { d.destroy(); }
});

it.each(['cpg-breeches-trousers', 'cpg-jodhpurs-trousers', 'vincent-fly-front-trousers'])(
  'supports %s on two front pairs and one button per raised back peak', key => {
    const g = drapeGarment(key);
    const m = buildMesh(g.plan, g.creases);
    const p = Float32Array.from(dress(g.family, m, g.form, g.waist).start, x => x * IN);
    const fit = fitBraces(m, g, p)!;
    expect(fit.branches.map(b => b.ids.length)).toEqual([2, 2, 2]);
    expect(fit.highBack).toBe(true);
    const pairs = bracePairs(m);
    expect(pairs).toHaveLength(4);
    expect(new Set(pairs.flat()).size).toBe(6);
    for (const { path } of fit.branches.slice(1)) {
      // The contact solver must not push the web sideways over the shoulder.
      for (const q of path.slice(13, 45)) expect(q.x).toBeCloseTo(path[12]!.x, 5);
    }
  },
);

it('fits Vincent at J and supports the fishtails along Z–Y', () => {
  const g = drapeGarment('vincent-fly-front-trousers');
  const { points: p } = draftVincentTrousers(hisEnglishTrouserMeasures(2, 2.54, 18, 17));
  expect(g.waist).toBeCloseTo(p.J.y, 9);
  const ties = g.plan.ties.filter(t => t.join === 'braces');
  const front = ties.find(t => t.a === 'topside')!;
  const back = ties.find(t => t.a === 'underside')!;
  // The plan is y-down. The front buttons run from M towards K.
  expect(front.at.map(([q]) => p.M.x - q.x)).toEqual([1, 4.5]);
  const rear = lerp(p.Z, p.Y, 0.625 / 1.5);
  const [left, right] = back.at[0]!;
  expect(left.x).toBeCloseTo(rear.x, 9);
  expect(left.y).toBeCloseTo(-rear.y, 9);
  expect(right).toEqual({ x: -left.x, y: left.y });
});
