import { expect, it } from 'vitest';
import { loungeNeckline } from '../../src/drape/loungeSewing';
import { dist } from '../../src/geom/vec';
import { CM_PER_IN } from '../../src/units';
import { dress, collarSet, loungeStandStrips, foldSides, shapeCollar, jacketLayers, layCollarFall, turnFolds } from '../../src/drape/dress';
import { collarPattern } from '../../src/drape/automaticCollar';
import { cutTopcollar } from '../../src/drape/facing';
import { WINDOWPANE_REPEAT } from '../../src/drape/fabrics';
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
  expect(top.source.every(v => top.felt[v] === 1)).toBe(true);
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
    const origin = m.shawlFacing ? uv[2 * neck[0]!]! : 0;
    expect(top.flat[2 * i]).toBeCloseTo(origin);
    // Place a fall stitch halfway between the first two back stitches.
    const step = half ? -0.02 : 0.02;
    neck.forEach((v, j) => { positions[3 * v] = step * j; });
    positions[3 * b] = step / 2;
    checks.push([top.source.indexOf(b), origin + (uv[2 * neck[1]!]! - uv[2 * neck[0]!]!) / 2]);
  }
  const cb = new Set(centre.pairs.flat());
  const centreRim = top.rim.filter(([a, b]) => cb.has(top.source[a]!) && cb.has(top.source[b]!));
  if (m.shawlFacing) {
    expect(centreRim.length).toBeGreaterThan(0);
  } else {
    expect(centreRim).toHaveLength(0);
    const used = new Set(top.faces);
    for (const [a, b] of centre.pairs) {
      expect(used.has(top.source.indexOf(a))).toBe(true);
      expect(used.has(top.source.indexOf(b))).toBe(false);
    }
  }
  top.match(positions);
  for (const [i, u] of checks) expect(top.flat[2 * i]).toBeCloseTo(u, 4);
}, 20000);

it('bends a windowpane bar around both sides of the lounge collar', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { faced, collarLayer } = jacketLayers(m);
  const { uv } = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch, true);
  const top = cutTopcollar(m, faced!, uv)!;
  const repeat = WINDOWPANE_REPEAT;
  const checked = top.checkedFlat(repeat);
  for (const [i] of top.centreStitches!) expect(checked[2 * i]).toBeCloseTo(repeat / 2);
  const { sides } = collarPattern(m, collarLayer!, top)!;
  const bar = (v: number) => top.flat[2 * top.source.indexOf(v) + 1]!;
  for (const { hem, roll } of sides) {
    const panel = m.panels[m.panelOf[hem[0]!]!];
    const neck = m.seams.find(s => s.join === 'collar' && s.a === panel && s.b.startsWith('back'))!;
    const origin = uv[2 * neck.pairs[0]![1]]!;
    expect(origin).toBeCloseTo(repeat / 2);
    for (const v of hem) {
      const i = top.source.indexOf(v);
      expect(checked[2 * i]! - top.flat[2 * i]!).toBeCloseTo(origin, 5);
      expect(checked[2 * i + 1]).toBe(top.flat[2 * i + 1]);
    }
    const edge = bar(hem[0]!);
    expect(edge).toBeLessThan(0);
    expect(bar(roll[0]!)).toBeCloseTo(-edge);
    // Follow the long edge up to the corner, then turn up the short end.
    for (const v of hem.slice(0, -3)) expect(bar(v)).toBeCloseTo(edge, 5);
    expect(bar(hem.at(-1)!)).toBeGreaterThan(edge);
  }
});

it('continues the 1938 reefer gorge smoothly to the peak on both fronts', () => {
  const { plan } = drapeGarment('tc-db-reefer-jacket');
  expect(plan.peakedLapel).toBe(true);
  for (const label of ['forepart', 'forepart mirrored']) {
    const front = plan.panels.find(p => p.label === label)!;
    const seam = plan.seams.find(s => s.join === 'collar' && s.b === label)!;
    // The last inch crosses GE. A step out to the cut edge here adds
    // a quarter inch to the stand and buckles the fall beside the peak.
    const end = seam.pairs.slice(-6).map(([, i]) => front.points[i]!);
    const sewn = end.slice(1).reduce((sum, p, i) => sum + dist(end[i]!, p), 0);
    expect(sewn - dist(end[0]!, end.at(-1)!)).toBeLessThan(0.01);
  }
});

it('leaves clearance for the back when first turning the reefer collar', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const centre = m.seams.find(s => s.join === 'centreBackSeam' && s.a === 'collar')!;
  const p = new Float64Array(m.panelOf.length * 3);
  const tips: number[] = [];
  // Start upright with the roll horizontal and both centre edges at x=0.
  for (const { side, on, along, across } of foldSides(m)) {
    const own = m.panelOf[side[0]!], turned = new Set(side);
    const roll = on.find(v => centre.pairs.some(pair => pair.includes(v)));
    if (roll === undefined) continue;
    const tip = side.filter(v => centre.pairs.some(pair => pair.includes(v)))
      .sort((a, b) => Math.abs(across(b)) - Math.abs(across(a)))[0]!;
    tips.push(tip);
    for (let v = 0; v < m.panelOf.length; v++) {
      if (m.panelOf[v] !== own) continue;
      const x = centre.pairs.some(pair => pair.includes(v)) ? 0 : 8 * (along(v) - along(roll));
      p.set([x, 60 + (turned.has(v) ? 1 : -1) * Math.abs(across(v)), -6], 3 * v);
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

it.each(['lab-lounge-jacket', 'muller-two-button-jacket-sleeved', 'muller-three-button-jacket', 'mtoc-dinner-jacket'])('%s protects both shoulders under the turned one-piece collar', key => {
  const g = drapeGarment(key);
  const m = buildMesh({ ...g.plan, frontEase: 'fine-taper' }, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seams = m.seams.filter(s => s.join === 'shoulderSeam');
  expect(seams).toHaveLength(2);
  expect(jacketLayers(m).collarShoulders).toEqual(seams.flatMap(s => s.pairs.flat()));
  expect(jacketLayers(m).collarOverShoulders).toBe(true);
  expect(g.plan.mirrorGrid).toBe(true);
  expect(jacketLayers(m, false, true).collarShoulders).toBeUndefined();
});

it('protects the shoulders under a fall with a separately cut stand', () => {
  const g = drapeGarment('muller-roll-collar-jacket-sleeved');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(jacketLayers(m).collarShoulders).toEqual(
    m.seams.filter(s => s.join === 'shoulderSeam').flatMap(s => s.pairs.flat()));
});

it.each(['none', 'side'] as const)('protects both shoulder lips on the lounge with vent setting %s', vent => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', vent);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seams = mesh.seams.filter(s => s.join === 'shoulderSeam');
  expect(seams).toHaveLength(2);
  expect(jacketLayers(mesh, true).collarShoulders).toEqual(seams.flatMap(s => s.pairs.flat()));
  expect(jacketLayers(mesh, true, true).collarShoulders).toBeUndefined();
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

it.each(['lab-lounge-jacket', 'tc-db-reefer-jacket', 'mtoc-dinner-jacket', 'mtoc-shawl-dinner-jacket'])('matches the %s stand to the net neckline on each side of the shoulder', key => {
  const { plan } = drapeGarment(key);
  const neck = loungeNeckline(plan);
  const points = plan.panels.find(p => p.label === 'collar')!.points;
  const runs = plan.seams.filter(s => s.join === 'collar' && s.a === 'collar');
  const dart = key === 'mtoc-dinner-jacket' || key === 'mtoc-shawl-dinner-jacket';
  const lengths = dart ? [neck.back, neck.toDart, neck.front - neck.toDart] : [neck.back, neck.front];
  expect(runs.map(s => s.b)).toEqual(dart ? ['back', 'forepart', 'forepart'] : ['back', 'forepart']);
  for (const [index, run] of runs.entries()) {
    if (index) expect(runs[index - 1]!.pairs.at(-1)![0]).toBe(run.pairs[0]![0]);
    let length = 0;
    for (let i = run.pairs[0]![0]; i < run.pairs.at(-1)![0]; i++) {
      length += dist(points[i]!, points[i + 1]!);
    }
    expect(length).toBeCloseTo(lengths[index]!, 2);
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

it.each([
  'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket', 'mtoc-shawl-dinner-jacket', 'mtoc-reefer-jacket', 'mtoc-db-overcoat',
  'mtoc-morning-coat', 'mtoc-evening-dress-coat', 'cpg-dress-coat',
])('sews the %s gorge dart before attaching the collar', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, m, g.form, g.waist);
  const folds = foldSides(m);
  for (const label of ['forepart', 'forepart mirrored']) {
    const front = folds.find(f => m.panels[m.panelOf[f.on[0]!]!] === label)!;
    const runs = m.seams.filter(s => (s.join === 'collar' || s.join === 'gorge') && s.b === label);
    const neck = new Set(runs.flatMap(s => s.pairs.map(([, v]) => v)));
    const dart = m.seams.find(s => s.join === 'dart' && s.a === label &&
      s.pairs.some(([a, b]) => neck.has(a) && neck.has(b)))!;
    expect(dart.pairs.length).toBeGreaterThan(1);
    for (const [a, b] of dart.pairs) {
      expect(start.slice(3 * a, 3 * a + 3)).toEqual(start.slice(3 * b, 3 * b + 3));
      expect(front.side.includes(a)).toBe(front.side.includes(b));
    }
  }
});

// Compare the free edges after aligning the last half inch of stitching.
// The separate gorge seam runs from the notch back to the roll.
function peakOpening(key: string, peakDrop?: number) {
  const { plan } = drapeGarment(key, peakDrop === undefined ? undefined : { peakDrop });
  const gorge = plan.seams.find(s => s.join === 'gorge' && s.b === 'forepart');
  const seam = gorge ?? plan.seams.filter(s => s.join === 'collar' && s.b === 'forepart').at(-1)!;
  const pairs = gorge ? [...seam.pairs].reverse() : seam.pairs;
  function turn(side: 0 | 1) {
    const panel = plan.panels.find(p => p.label === (side ? seam.b : seam.a))!;
    const points = panel.points;
    const i = pairs.at(-1)![side];
    const before = points[pairs.at(-3)![side]]!;
    const step = Math.sign(i - pairs.at(-2)![side]);
    // On the naval greatcoat the dart opens exactly at the notch.
    const dart = panel.darts.find(d => d.from === i);
    const free = dart?.to ?? i;
    const at = points[i]!, start = points[free]!, after = points[free + step]!;
    return Math.atan2(after.y - start.y, after.x - start.x) - Math.atan2(at.y - before.y, at.x - before.x);
  }
  const opening = (turn(1) - turn(0)) * 180 / Math.PI;
  return { opening, plan, seam };
}

it.each([
  ['mtoc-reefer-jacket', 1.8], ['mtoc-reefer-jacket', 1], ['mtoc-reefer-jacket', 2.5],
  ['mtoc-db-dinner-jacket', 1.28], ['mtoc-db-dinner-jacket', 0], ['mtoc-db-dinner-jacket', 2.5],
  ['mtoc-dinner-jacket', 0.9], ['mtoc-dinner-jacket', 0], ['mtoc-dinner-jacket', 2.5],
] as const)('keeps a narrow opening beside the %s peak at a %sin drop', (key, peakDrop) => {
  const { opening } = peakOpening(key, peakDrop);
  const target = 4;
  expect(opening).toBeGreaterThan(0);
  expect(Math.abs(opening - target)).toBeLessThan(2.5);
});

it.each([
  'mtoc-evening-dress-coat', 'mtoc-morning-coat', 'mtoc-dinner-jacket',
  'mtoc-db-dinner-jacket', 'mtoc-reefer-jacket', 'mtoc-db-overcoat',
])('turns the same stitches on the %s collar and lapel', key => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, undefined, g.folds, g.pleatFolds, g.fine);
  const folds = foldSides(m);
  for (const suffix of ['', ' mirrored']) {
    const label = 'forepart' + suffix;
    const seams = m.seams.filter(s => s.join === 'collar' && s.b === label);
    const fold = (name: string) => folds.find(f => m.panels[m.panelOf[f.on[0]!]!] === name)!;
    const front = fold(label), collar = fold('collar' + suffix);
    const [a, b] = seams[0]!.pairs[0]!;
    // The curved roll is sampled as a polyline. Compare shoulder
    // heights within 1/64 inch, then check every stitch individually.
    expect(Math.abs(Math.abs(collar.across(a)) - Math.abs(front.across(b)))).toBeLessThan(1 / 64);
    for (const seam of seams) for (const [v, w] of seam.pairs) {
      expect(collar.side.includes(v)).toBe(front.side.includes(w));
    }
  }
});

it.each(['mtoc-morning-coat', 'mtoc-evening-dress-coat'])('%s uses a close formal collar beyond D', key => {
  const { opening, plan } = peakOpening(key);
  expect(plan.peakedLapel).toBe(true);
  expect(opening).toBeGreaterThan(0);
  expect(opening).toBeLessThan(4.5);
});

it.each([
  'mtoc-db-overcoat', 'mtoc-reefer-jacket', 'mtoc-morning-coat', 'mtoc-evening-dress-coat', 'tc-db-reefer-jacket',
  'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket',
])('%s sizes the collar end to the exposed peak', key => {
  const { plan, seam } = peakOpening(key);
  expect(seam.join).toBe('gorge');
  const stand = plan.seams.filter(s => s.join === 'collar' && s.b === seam.b).at(-1)!;
  expect(seam.pairs.at(-1)).toEqual(stand.pairs.at(-1));
  const [start] = seam.pairs.at(-1)!;
  const [stop] = seam.pairs[0]!;
  const points = plan.panels.find(p => p.label === seam.a)!.points;
  const tip = points[stop + 1]!;
  expect(dist(points[stop]!, tip)).toBeCloseTo(0.125, 5);
  // The fall sweeps back at an acute angle to the rising seam.
  const fall = points[stop + 2]!, base = points[start]!;
  expect((base.x - tip.x) * (fall.x - tip.x) + (base.y - tip.y) * (fall.y - tip.y)).toBeGreaterThan(0);
  const front = plan.panels.find(p => p.label === seam.b)!.points;
  // Compare the actual panel edges. The cut lengths alone miss the
  // quarter inch of gorge allowance that extends the seam at D.
  const mouth = seam.pairs[0]![1];
  const corner = seam.pairs.at(-1)![1];
  expect(dist(front[corner]!, front[mouth]!)).toBeCloseTo(dist(base, points[stop]!), 5);
  let peak = mouth;
  while (peak > 0 && dist(front[mouth]!, front[peak - 1]!) > dist(front[mouth]!, front[peak]!)) peak--;
  expect(dist(front[corner]!, front[peak]!)).toBeCloseTo(dist(front[corner]!, front[mouth]!) + dist(front[mouth]!, front[peak]!), 5);
  expect(dist(front[mouth]!, front[peak]!)).toBeCloseTo(Math.hypot(7 / 8, 1.25), 4);
});

it.each([
  'mtoc-db-overcoat', 'tc-db-reefer-jacket',
  'cpg-direct-sb-jacket', 'cpg-corpulent-sb-jacket', 'cpg-db-jacket', 'cpg-sb-dinner-jacket',
  'cpg-db-tuxedo', 'cpg-dress-coat', 'cpg-corpulent-dress-coat', 'cpg-morning-coat',
  'cpg-corpulent-morning-coat', 'cpg-block-overcoat', 'cpg-db-ulster', 'cpg-guards-coat',
  'cpg-corpulent-chesterfield', 'cpg-mess-jacket', 'cpg-naval-reefer-jacket', 'cpg-naval-greatcoat',
])('the %s collar follows the exposed peak after sewing', key => {
  const { opening } = peakOpening(key);
  expect(opening).toBeGreaterThan(0);
  expect(opening).toBeLessThan(11);
});

// The tailor drew this collar end as a notch, although the lapel edge rises like a peak.
it('the cpg-hunt-tail-coat collar opens off its lapel edge as a notch', () => {
  expect(peakOpening('cpg-hunt-tail-coat').opening).toBeCloseTo(28, 1);
});
