import { expect, it } from 'vitest';
import { loungeNeckline } from '../../src/drape/loungeSewing';
import { dist } from '../../src/geom/vec';
import { CM_PER_IN } from '../../src/units';
import { collarSet, loungeStandStrips, foldSides, shapeCollar, jacketLayers, layCollarFall, turnFolds } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { collarFallStrips } from '../../src/drape/interlining';
import { buildMesh } from '../../src/drape/mesh';
import { clothLayout } from '../../src/drape/onTheCloth';

it.each([
  ['lab-lounge-jacket', 0.5],
  ['mtoc-lounge-jacket', 0.5],
  ['mtoc-dinner-jacket', 0.5],
  ['mtoc-shawl-dinner-jacket', 0.5],
  ['tc-db-reefer-jacket', 0.5],
  ['mtoc-west-end-sb-lounge', 0.5],
  ['cpg18-sb-jacket', 0.5],
  ['mtoc-db-dinner-jacket', 0.5],
  ['mtoc-db-overcoat', 0.75],
  ['muller-two-button-jacket-sleeved', 0.5],
  ['muller-roll-collar-jacket-sleeved', 0.375],
] as const)('%s carries the collar roll to the centre stitch and matches both back panels', (key, spacing) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const { faced, collarLayer, neckline } = jacketLayers(m);
  if (['mtoc-lounge-jacket', 'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket', 'mtoc-shawl-dinner-jacket'].includes(key)) {
    const lounge = key === 'mtoc-lounge-jacket';
    const set = collarSet(m, neckline!, g.form.levels.nape, 1, lounge);
    const upper = new Set<number>();
    if (lounge) {
      const edges = collarFallStrips(m, neckline!, 1);
      expect(edges).toHaveLength(2);
      expect(collarFallStrips(m, neckline!, 0)).toEqual([]);
      const centre = m.seams.find(s => s.join === 'centreBackSeam' && s.a === 'collar')!;
      for (const [side, { vertices }] of edges.entries()) {
        expect(centre.pairs.some(pair => pair[side] === vertices[0])).toBe(true);
        expect(vertices.every(v => collarLayer![v]! > 0)).toBe(true);
        expect(vertices.slice(1).every(v => !m.seams.some(s => s.pairs.some(pair => pair.includes(v))))).toBe(true);
      }
      const strips = loungeStandStrips(m, neckline!, 1);
      expect(strips.filter(s => !s.fold)).toHaveLength(4);
      expect(strips.filter(s => s.fold)).toHaveLength(2);
      for (const { vertices, fold } of strips) {
        expect(vertices.length).toBeGreaterThan(2);
        if (fold) {
          for (const v of vertices) {
            expect(collarLayer![v]).toBe(0);
            upper.add(v);
          }
          expect(vertices.slice(1, -1).every(v => set.some(s => s.a === v || s.b === v))).toBe(true);
        } else {
          expect(vertices.every(v => neckline!.includes(v))).toBe(true);
        }
      }
      expect(loungeStandStrips(m, neckline!, 0)).toEqual([]);
      expect(loungeStandStrips(m, neckline!, 0.5).map(s => s.width)).toEqual(strips.map(s => s.width / 2));
      const first = strips[0]!.vertices;
      const interrupted = neckline!.filter(v => v !== first[4]);
      expect(loungeStandStrips(m, interrupted, 1)[0]!.vertices).toEqual(first.slice(0, 4));
    }
    expect(set.length).toBeGreaterThan(0);
    const diagonals = set.filter(s => s.diagonal);
    if (lounge || key === 'mtoc-shawl-dinner-jacket') {
      const ends = ['forepart', 'forepart mirrored'].map(label =>
        m.seams.filter(s => s.join === 'collar' && s.b === label)
          .flatMap(s => s.pairs).filter(([v]) => neckline!.includes(v)).at(-1)![0]);
      expect(ends).toHaveLength(2);
      for (const end of ends) {
        const links = diagonals.filter(s => s.a === end || s.b === end);
        expect(links.length).toBeGreaterThan(1);
        for (const { a, b } of links) {
          const rear = a === end ? b : a;
          expect(collarLayer![rear]).toBe(upper.has(rear) ? 0 : -2);
        }
      }
    } else {
      expect(diagonals).toHaveLength(0);
    }
    for (const { a, b, span, stiffness } of set) {
      expect(m.panels[m.panelOf[a]!]).toBe('collar');
      expect(m.panels[m.panelOf[b]!]).toBe('collar mirrored');
      expect(upper.has(a) || collarLayer![a]! < 0).toBe(true);
      expect(upper.has(b) || collarLayer![b]! < 0).toBe(true);
      expect(span).toBeGreaterThan(0);
      expect(stiffness).toBeGreaterThan(0);
    }
    expect(collarSet(m, neckline!, g.form.levels.nape, 0)).toEqual([]);
  }
  const { uv } = clothLayout(m, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch);
  const top = cutTopcollar(m, faced!, uv)!;
  expect(new Set(top.facingId)).toEqual(new Set([3]));
  expect(top.flat.every(Number.isFinite)).toBe(true);
  // Topcloth covers the stand all the way to the neck seam. Only the
  // fall carries the inward padding, even on the mirrored half.
  const covered = new Set(top.source);
  expect(m.panelOf.every((panel, v) => covered.has(v) ===
    (m.panels[panel]!.replace(' mirrored', '') === top.piece))).toBe(true);
  expect(top.roll!.length).toBeGreaterThan(0);
  for (const [fall, crown, stand] of top.roll!) {
    expect(top.source[crown]).toBe(top.source[fall]);
    expect(top.source[stand]).toBe(top.source[fall]);
    expect(new Set([fall, crown, stand]).size).toBe(3);
  }
  expect(top.felt.some(x => x === 1)).toBe(true);
  const take = new Float32Array(m.faces.length);
  shapeCollar(m, key, collarLayer!, take);
  const shaped = new Set<number>();
  for (let i = 0; i < take.length; i += 3) if (take[i]) {
    const triangle = m.faces.subarray(i, i + 3);
    expect(triangle.every(v => covered.has(v))).toBe(true);
    expect(triangle.filter(v => collarLayer![v]! > 0).length)
      .toBeGreaterThan(triangle.filter(v => collarLayer![v]! < 0).length);
    shaped.add(Math.sign(take[i + 1]!));
  }
  const step = ['mtoc-lounge-jacket', 'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket'].includes(key);
  expect(shaped).toEqual(new Set(step ? [-1, 1] : []));
  const centre = m.seams.find((s) => s.join === 'centreBackSeam' && s.a === top.piece)!;
  const positions = new Float32Array(3 * m.panelOf.length);
  const checks: [number, number][] = [];
  for (const half of [0, 1] as const) {
    const seam = centre.pairs.map((pair) => pair[half]);
    const [a, b] = m.foldEdges.find(([v]) => seam.includes(v))!;
    // The solver can bend only a real hinge, with triangles on both sides.
    let adjacent = 0;
    for (let i = 0; i < m.faces.length; i += 3) {
      const face = m.faces.subarray(i, i + 3);
      if (face.includes(a) && face.includes(b)) adjacent++;
    }
    expect(adjacent).toBe(2);
    expect(top.source).toContain(a);
    const back = half ? 'back mirrored' : 'back';
    const neck = m.seams.find((s) => s.join === 'collar' && s.b === back)!.pairs.map(([, v]) => v);
    const ends = [seam[0]!, seam.at(-1)!];
    expect(ends.every(v => covered.has(v))).toBe(true);
    expect(ends.filter(v => faced![v])).toHaveLength(1);
    const tip = ends.find(v => faced![v])!;
    const i = top.source.indexOf(tip);
    expect(top.flat[2 * i]).toBeCloseTo(uv[2 * neck[0]!]!);
    // Place a fall stitch halfway between the first two back stitches.
    const step = half ? -0.02 : 0.02;
    neck.forEach((v, j) => { positions[3 * v] = step * j; });
    positions[3 * b] = step / 2;
    checks.push([top.source.indexOf(b), (uv[2 * neck[0]!]! + uv[2 * neck[1]!]!) / 2]);
  }
  top.match(positions);
  for (const [i, u] of checks) expect(top.flat[2 * i]).toBeCloseTo(u, 4);
}, 20000);

it('leaves clearance for the back when first turning the reefer collar', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const centre = m.seams.find(s => s.join === 'centreBackSeam' && s.a === 'collar')!;
  const p = new Float64Array(m.panelOf.length * 3);
  const tips: number[] = [];
  // Start upright with the roll horizontal and both centre edges at x=0.
  for (const { side, on, along, across } of foldSides(m)) {
    const roll = on.find(v => centre.pairs.some(pair => pair.includes(v)));
    if (roll === undefined) continue;
    const tip = side.filter(v => centre.pairs.some(pair => pair.includes(v)))
      .sort((a, b) => Math.abs(across(b)) - Math.abs(across(a)))[0]!;
    tips.push(tip);
    for (const v of [...side, ...on]) {
      const x = centre.pairs.some(pair => pair.includes(v)) ? 0 : 8 * (along(v) - along(roll));
      p.set([x, 60 + Math.abs(across(v)), -6], 3 * v);
    }
  }
  expect(tips).toHaveLength(2);
  turnFolds(m, g.form, p);
  for (const v of tips) {
    expect(p[3 * v + 1]).toBeLessThan(60);
    expect(p[3 * v + 2]).toBeLessThan(-6.8);
  }
});

it.each(['lab-lounge-jacket', 'mtoc-lounge-jacket', 'mtoc-single-breasted-blazer', 'muller-two-button-jacket-sleeved'])('%s starts both collar falls outside the stand and leaves the roll fixed', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { collarLayer } = jacketLayers(m);
  const fall = new Set<number>();
  const p = new Float64Array(3 * m.panelOf.length);
  // Counter-clockwise flat stand at z=0, with the fall just through it.
  m.panelOf.forEach((_, v) => {
    if (collarLayer![v]! > 0) fall.add(v);
    p.set([m.rest[2*v]!, m.rest[2*v+1]!, fall.has(v) ? 0.01 : 0], 3*v);
  });
  const before = p.slice();
  layCollarFall(m, p, fall);
  const moved = new Set<string>();
  m.panelOf.forEach((panel, v) => {
    if (p[3*v+2] === before[3*v+2]) return;
    expect(fall.has(v)).toBe(true);
    expect(p[3*v+2]).toBeLessThan(0);
    moved.add(m.panels[panel]!);
  });
  expect(moved).toEqual(new Set(['collar', 'collar mirrored']));
  const settled = p.slice();
  layCollarFall(m, p, fall);
  expect(p).toEqual(settled);
});

it.each(['lab-lounge-jacket', 'muller-two-button-jacket-sleeved', 'muller-three-button-jacket'])('%s protects both shoulders under the turned one-piece collar', key => {
  const g = drapeGarment(key);
  const m = buildMesh({ ...g.plan, frontEase: 'fine-taper' }, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seams = m.seams.filter(s => s.join === 'shoulderSeam');
  expect(seams).toHaveLength(2);
  expect(jacketLayers(m).collarShoulders).toEqual(seams.flatMap(s => s.pairs.flat()));
  expect(jacketLayers(m).collarOverShoulders).toBe(true);
  expect(g.plan.mirrorGrid).toBe(true);
  expect(jacketLayers(m, false, true).collarShoulders).toBeUndefined();
});

it('leaves a separately cut stand out of one-piece collar contact', () => {
  const g = drapeGarment('muller-roll-collar-jacket-sleeved');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(jacketLayers(m).collarShoulders).toBeUndefined();
});

it.each(['none', 'side'] as const)('protects both shoulder lips on the lounge with vent setting %s', vent => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', vent);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seams = mesh.seams.filter(s => s.join === 'shoulderSeam');
  expect(seams).toHaveLength(2);
  expect(jacketLayers(mesh, true).collarShoulders).toEqual(seams.flatMap(s => s.pairs.flat()));
  expect(jacketLayers(mesh, true, true).collarShoulders).toBeUndefined();
  expect(jacketLayers(mesh).collarShoulders).toBeUndefined();
});

it('keeps the facing and overlap but releases both roll shapes when raised', () => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', 'side');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const down = jacketLayers(mesh, true);
  const up = jacketLayers(mesh, true, true);
  const seam = mesh.seams.filter(s => s.join === 'collar').flatMap(s => s.pairs);
  const guided = new Set(down.neckline);
  expect(guided.size).toBe(down.neckline!.length);
  expect(guided.size).toBeGreaterThan(0);
  for (const [a, b] of seam) {
    if (down.collarLayer![a]! > 0 || [2, 4].includes(down.frontLayer![b]!)) {
      expect(guided.has(a)).toBe(false);
      expect(guided.has(b)).toBe(false);
    } else if (down.collarLayer![a]! < 0) {
      expect(guided.has(a) && guided.has(b)).toBe(true);
    }
  }
  expect(up.neckline).toBeUndefined();
  expect(down.paddedShape).toBeDefined();
  expect(down.collarLayer).toBeDefined();
  expect(up.paddedShape).toBeUndefined();
  expect(up.collarLayer).toBeUndefined();
  expect(up.collarShoulders).toBeUndefined();
  expect(up.frontLayer).toEqual(down.frontLayer);
  expect(up.faced).toEqual(down.faced);
  expect(up.rollAngle).toEqual(down.rollAngle);
});

it.each(['lab-lounge-jacket', 'tc-db-reefer-jacket'])('matches the %s stand to the net neckline on each side of the shoulder', key => {
  const { plan } = drapeGarment(key);
  const neck = loungeNeckline(plan);
  const points = plan.panels.find(p => p.label === 'collar')!.points;
  const runs = plan.seams.filter(s => s.join === 'collar' && s.a === 'collar');
  expect(runs.map(s => s.b)).toEqual(['back', 'forepart']);
  expect(runs[0]!.pairs.at(-1)![0]).toBe(runs[1]!.pairs[0]![0]);
  for (const run of runs) {
    let length = 0;
    for (let i = run.pairs[0]![0]; i < run.pairs.at(-1)![0]; i++) {
      length += dist(points[i]!, points[i + 1]!);
    }
    expect(length).toBeCloseTo(run.b === 'back' ? neck.back : neck.front, 2);
  }
});

it('keeps the reinforced nape on the fold at finer mesh spacing', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.375, g.folds, g.pleatFolds, g.fine);
  const { neckline } = jacketLayers(m, true);
  const rolls = loungeStandStrips(m, neckline!, 1).filter(s => s.fold);
  expect(rolls).toHaveLength(2);
  const next = new Map(m.foldEdges);
  for (const { vertices } of rolls) {
    let length = 0;
    for (let i = 1; i < vertices.length; i++) {
      const a = vertices[i - 1]!, b = vertices[i]!;
      expect(next.get(a)).toBe(b);
      length += Math.hypot(m.rest[2*b]! - m.rest[2*a]!, m.rest[2*b+1]! - m.rest[2*a+1]!);
    }
    expect(length).toBeGreaterThan(1.9);
    expect(length).toBeLessThanOrEqual(2.35);
  }
});
