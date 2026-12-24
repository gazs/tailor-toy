import { expect, it } from 'vitest';
import { draftPanelJacketPieces } from '../../src/draft/mtoc2/panelJacketPieces';
import { insidePolygon } from '../../src/geom/triangulate';
import { lerp } from '../../src/geom/vec';
import { ENTRIES as coats } from '../../src/draft/coatCatalog';
import { DRAPE_KEYS, drapeDraft, drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { backNeckStay, backScyeStay, canvasLayers, canvasView, hemBands, hemHeights, shoulderPads, sleeveContact, sleeveHeadRoll, sleeveHeadShape, shapeLoungeChest } from '../../src/drape/interlining';

it('keeps both tapered wings clear of the underarm and against the bare shoulder', () => {
  const { form } = drapeGarment('mtoc-lounge-jacket');
  const bare = form.unpadded!;
  expect(shoulderPads(bare)).toBeUndefined();
  const pads = shoulderPads(form)!;
  expect(shoulderPads(form)).toBe(pads);
  const peak = [0, 0];
  let error = 0,
    bottom = Infinity;
  for (let i = 0; i < pads.positions.length; i += 6) {
    const p = { x: pads.positions[i]!, y: pads.positions[i + 1]!, z: pads.positions[i + 2]! };
    const q = { x: pads.positions[i + 3]!, y: pads.positions[i + 4]!, z: pads.positions[i + 5]! };
    const side = Number(p.x > 0);
    peak[side] = Math.max(peak[side]!, bare.distance(p));
    error = Math.max(error, Math.abs(bare.distance(q)), Math.abs(form.distance(p)));
    bottom = Math.min(bottom, p.y);
  }
  for (const loft of peak) expect(loft).toBeCloseTo(0.25, 1);
  expect(error).toBeLessThan(0.01);
  expect(bottom).toBeGreaterThan(form.levels.armpit.y + 3);
  expect(bottom).toBeLessThan(form.levels.nape.y - 4);
}, 15000);

it.each(DRAPE_KEYS.filter(key => coats.some(c => c.key === drapeDraft(key))))(
  'canvasses both fronts of %s', key => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const layers = canvasLayers(g, mesh);
    for (const label of [g.canvas!.piece, g.canvas!.piece + ' mirrored']) {
      const panel = mesh.panels.indexOf(label);
      const front = layers.filter((_, t) => mesh.panelOf[mesh.faces[3 * t]!] === panel);
      expect(front).toContain(1);
      expect(front).toContain(2);
    }
  }, 15000,
);

it.each(['mtoc-lounge-jacket', 'muller-two-button-jacket-sleeved', 'mtoc2-sb-panel-jacket', 'mtoc2-no1-dress-jacket', 'mtoc-morning-coat'])(
  'clips both canvas layers and follows the cloth in %s',
  (key) => {
    const g = drapeGarment(key);
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    expect(new Set(canvasLayers(g, m))).toEqual(new Set([0, 1, 2]));
    const view = canvasView(m, g);
    const P = new Float32Array(3 * m.panelOf.length);
    const a = view(P);
    expect(a.faces.length).toBeGreaterThan(0);
    expect(view(P)).toBe(a);
    const b = view(P.map(() => 0.0254));
    expect(b.faces).toBe(a.faces);
    expect(b.positions.every((v) => Math.abs(v - 1) < 1e-5)).toBe(true);
  },
  15000,
);

it('canvasses both morning coat fronts through the cutaway skirt and rounds the shield into the roll', () => {
  const g = drapeGarment('mtoc-morning-coat');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layers = canvasLayers(g, m);
  const { margin } = hemBands(m);
  const waist = m.seams.filter(s => s.join === 'waistSeam');
  expect(waist).toHaveLength(4);
  for (const seam of waist) {
    for (const [v] of seam.pairs) expect(margin[v]).toBeLessThan(0);
  }
  const skirtLayers = new Map<string, Set<number>>();
  for (const [t, layer] of layers.entries()) {
    const panel = m.panelOf[m.faces[t * 3]!]!;
    const label = m.panels[panel]!;
    if (label.startsWith('skirt')) {
      if (!skirtLayers.has(label)) skirtLayers.set(label, new Set());
      skirtLayers.get(label)!.add(layer);
      continue;
    }
    const front = m.panels[panel]!.startsWith('forepart');
    if (Boolean(layer) !== front) throw Error('Unexpected canvas coverage on ' + m.panels[panel]);
  }
  for (const label of ['skirt', 'skirt mirrored']) expect(skirtLayers.get(label)).toEqual(new Set([0, 1]));
  // Every stitch beneath the forepart is backed. Follow the cutaway
  // through the seat and the lower sweep at 40, clear of the tail seam.
  const skirt = g.canvas!.sidePanel!;
  expect(skirt.piece).toBe('skirt');
  for (const seam of waist.filter(s => s.a.startsWith('forepart'))) {
    for (const [, v] of seam.pairs.slice(1)) {
      expect(insidePolygon(skirt.main, { x: Math.abs(m.rest[2*v]!), y: m.rest[2*v+1]! })).toBe(true);
    }
  }
  expect(insidePolygon(skirt.main, { x: 10, y: -26 })).toBe(true);
  expect(insidePolygon(skirt.main, { x: 8, y: -37 })).toBe(true);
  expect(insidePolygon(skirt.main, { x: 3, y: -26 })).toBe(false);
  // At chest level the hair canvas reaches the bridle. Below it
  // the centre stays supported while both ends of the shield recede.
  const shield = g.canvas!.chest;
  const [foot, neck] = m.folds.forepart![0]!;
  const x = lerp(foot!, neck!, (-9.25 - foot!.y) / (neck!.y - foot!.y)).x;
  expect(insidePolygon(shield, { x: x - 0.1, y: -9.25 })).toBe(true);
  expect(insidePolygon(shield, { x: x + 0.1, y: -9.25 })).toBe(false);
  expect([13, 16, 20].map(x => insidePolygon(shield, { x, y: -10.75 }))).toEqual([false, true, false]);
});

it('canvasses both halves of the panel jacket and keeps the shield above the bust', () => {
  const g = drapeGarment('mtoc2-sb-panel-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layers = canvasLayers(g, m);
  const shields = new Set<string>();
  for (const [t, layer] of layers.entries()) {
    const ids = m.faces.subarray(t * 3, t * 3 + 3);
    const label = m.panels[m.panelOf[ids[0]!]!]!;
    const y = ids.reduce((sum, v) => sum + m.rest[2 * v + 1]!, 0) / 3;
    const covered = label.startsWith('front panel') || (label.startsWith('side panel') && y > -15.5);
    if (Boolean(layer) !== covered) throw Error(`Unexpected canvas on ${label} at ${y}`);
    if (layer === 2) {
      shields.add(label);
      expect(y).toBeGreaterThan(-7.5);
    }
  }
  expect(shields).toEqual(new Set(['front panel', 'front panel mirrored', 'side panel', 'side panel mirrored']));
});

it('matches the chest shield across the two legs of the shoulder dart', () => {
  const { points: p } = draftPanelJacketPieces();
  const canvas = drapeGarment('mtoc2-sb-panel-jacket').canvas!;
  const coverage = (edge: typeof p['18'], shield: typeof canvas.chest) =>
    Array.from({ length: 100 }, (_, i) => insidePolygon(shield, lerp(edge, p['19'], i / 100)));
  const front = coverage(p['18'], canvas.chest);
  expect(front).toEqual(coverage(p['22'], canvas.sidePanel!.chest));
  expect(front[5]).toBe(true);
  expect(front[95]).toBe(false);
});

it('ends both lounge canvas layers at the underarm dart on both halves', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layers = canvasLayers(g, m);
  const flat = new Float32Array(m.panelOf.length * 3);
  for (let v = 0; v < m.panelOf.length; v++) {
    flat[3 * v] = m.rest[2 * v]! * 0.0254;
    flat[3 * v + 1] = m.rest[2 * v + 1]! * 0.0254;
  }
  // Point 20 on the worked lounge is 10½ inches from the origin.
  const { positions } = canvasView(m, g)(flat);
  const edges = [Infinity, Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!, side = Number(x > 0);
    edges[side] = Math.min(edges[side]!, Math.abs(x));
  }
  for (const x of edges) expect(x).toBeCloseTo(10.5, 4);
  const checks = [0, 0];
  for (const [t, layer] of layers.entries()) {
    const ids = m.faces.subarray(t * 3, t * 3 + 3);
    const label = m.panels[m.panelOf[ids[0]!]!]!;
    if (!label.startsWith('forepart')) continue;
    const x = ids.reduce((sum, v) => sum + Math.abs(m.rest[2 * v]!), 0) / 3;
    if (x >= 10.5) continue;
    const side = Number(label === 'forepart'); checks[side] = checks[side]! + 1;
    expect(layer).toBe(0);
  }
  for (const count of checks) expect(count).toBeGreaterThan(0);
});


it('includes both top sleeves in the extra form-contact sampling', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seeds = new Set(sleeveContact(mesh));
  for (let v = 0; v < mesh.panelOf.length; v++) {
    const name = mesh.panels[mesh.panelOf[v]!]!;
    expect(seeds.has(v)).toBe(name === 'topsleeve' || name === 'topsleeve mirrored');
  }
});

it('feathers both sleeve rolls and compresses the wadding at the stitches', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const roll = sleeveHeadRoll(mesh);
  const peak = new Map<string, number>();
  for (const [v, h] of roll.loft.entries()) {
    const panel = mesh.panels[mesh.panelOf[v]!]!;
    if (h > 0) peak.set(panel, Math.max(h, peak.get(panel) ?? 0));
  }
  expect([...peak.keys()].sort()).toEqual(['topsleeve', 'topsleeve mirrored']);
  for (const h of peak.values()) {
    expect(h).toBeGreaterThan(0.0025);
    expect(h).toBeLessThanOrEqual(0.003176);
  }
  for (const s of mesh.seams) {
    if (s.join !== 'armhole') continue;
    for (const [, v] of s.pairs) expect(roll.loft[v]).toBeCloseTo(0, 8);
  }
  expect(Math.max(...roll.bending)).toBeGreaterThan(2);
  expect(Math.max(...roll.bending)).toBeLessThanOrEqual(55);
  const pose = new Float32Array(3 * mesh.panelOf.length);
  expect(canvasView(mesh, g, roll)(pose).faces.length).toBeGreaterThan(canvasView(mesh, g)(pose).faces.length);
});


it('takes up fullness along both topsleeves without changing the pattern or body', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const paper = mesh.rest.slice();
  const take = sleeveHeadShape(mesh);
  expect(mesh.rest).toEqual(paper);
  const active = new Set<string>();
  for (let k = 0; k < mesh.faces.length; k += 3) {
    const xx = take[k]!, xy = take[k+1]!, yy = take[k+2]!;
    if (xx === 0 && yy === 0 && xy === 0) continue;
    active.add(mesh.panels[mesh.panelOf[mesh.faces[k]!]!]!);
    // Rank one with positive trace leaves the transverse direction unchanged.
    expect(xx + yy).toBeGreaterThan(0);
    expect(xx * yy - xy * xy).toBeCloseTo(0, 6);
  }
  expect([...active].sort()).toEqual(['topsleeve', 'topsleeve mirrored']);
  expect(sleeveHeadShape({ ...mesh, seams: [] }).every(x => x === 0)).toBe(true);
});

it('follows both sloping 1938 cuffs and displays the selected hem triangles', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const heights = hemHeights(m);
  const corners = new Set<number>();
  for (const seam of m.seams) {
    if (seam.join !== 'forearmSeam' && seam.join !== 'hindarmSeam') continue;
    const cuff = seam.join === 'forearmSeam' ? seam.pairs.at(-1)! : seam.pairs[0]!;
    for (const v of cuff) {
      expect(heights[v]).toBeCloseTo(0, 6);
      corners.add(v);
    }
  }
  expect(corners.size).toBe(8);
  const { margin, coverage } = hemBands(m);
  for (const v of corners) expect(margin[v]).toBeCloseTo(1.5, 6);
  expect(coverage.some(c => c > 0 && c < 1)).toBe(true);
  expect(coverage.every(c => c >= 0 && c <= 1)).toBe(true);
});

it('clips a cuff triangle at the same 1½ inch line used for its bending weight', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const mesh = { ...m, panels: ['undersleeve'], panelOf: m.panelOf.slice(0, 3).fill(0),
    seams: [], vents: [], rest: Float64Array.of(0, 0, 2, 0, 0, 3), faces: Uint32Array.of(0, 1, 2) };
  const bands = hemBands(mesh);
  expect(bands.coverage[0]).toBeCloseTo(0.75);
  const pose = Float32Array.of(0, 0, 0, 2, 0, 0, 0, 3, 0).map(x => x * 0.0254);
  const shown = canvasView(mesh, g, undefined, bands)(pose);
  expect(shown.faces.length).toBe(6);
  const ys = Array.from(shown.positions).filter((_, i) => i % 3 === 1);
  expect(ys.sort((a, b) => a - b)).toEqual([0, 0, 1.5, 1.5]);
});

it('cuts the stay around both back necks and shows the same strip in the structure view', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(backNeckStay(m, 0)).toBeUndefined();
  const stay = backNeckStay(m, 1.5)!;
  const necks = m.seams.filter(s => s.join === 'collar' && s.b.startsWith('back'));
  expect(necks).toHaveLength(2);
  for (const { pairs } of necks) for (const [collar, back] of pairs) {
    expect(stay.margin[back]).toBeCloseTo(1.5);
    expect(stay.margin[collar]).toBeLessThan(0);
  }
  const panels = new Set<string>();
  stay.coverage.forEach((area, t) => {
    if (area) panels.add(m.panels[m.panelOf[m.faces[3*t]!]!]!);
  });
  expect(panels).toEqual(new Set(['back', 'back mirrored']));
  expect(stay.coverage.some(a => a > 0 && a < 1)).toBe(true);
  const p = new Float32Array(3 * m.panelOf.length);
  const view = canvasView(m, g, undefined, undefined, stay)(p);
  expect(view.faces.length).toBeGreaterThan(canvasView(m, g)(p).faces.length);
}, 15000);

it('shares a quarter inch of draw-in across both runs of each back scye', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const stay = backScyeStay(m, 5/8, 1/4)!;
  expect(backScyeStay(m, 0, 1/4)).toBeUndefined();
  expect(backScyeStay(m, 5/8, 0)!.scale.every(s => s === 1)).toBe(true);
  for (const [panel, label] of m.panels.entries()) {
    if (!['back', 'back mirrored'].includes(label)) {
      expect(stay.scale[panel]).toBe(1);
      continue;
    }
    const runs = m.seams.filter(s => s.join === 'armhole' && s.a === label);
    expect(runs).toHaveLength(2);
    let drawn = 0;
    for (const run of runs) {
      for (const [i, [v, sleeve]] of run.pairs.entries()) {
        expect(stay.margin[v]).toBeCloseTo(5/8);
        expect(stay.margin[sleeve]).toBeLessThan(0);
        if (!i) continue;
        const prev = run.pairs[i-1]![0];
        const length = Math.hypot(m.rest[2*v]! - m.rest[2*prev]!, m.rest[2*v+1]! - m.rest[2*prev+1]!);
        drawn += length * (1 - stay.scale[panel]!);
      }
    }
    expect(drawn).toBeCloseTo(1/4, 6);
  }
  expect(stay.coverage.some(c => c > 0 && c < 1)).toBe(true);
}, 15000);

it.each(['muller-basic-jacket', 'mtoc-morning-coat', 'vincent-lounge-jacket'])(
  'stays both back neck and scyes with a front canvas on %s', key => {
    const g = drapeGarment(key);
    expect(g.canvas).toBeDefined();
    expect(g.backStays).toBe(true);
    const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const neck = backNeckStay(mesh, 5/8)!;
    const scye = backScyeStay(mesh, 5/8, 1/4)!;
    expect(scye.open).toHaveLength(mesh.panels.includes('topsleeve') ? 0 : 2);
    expect(neck.open).toHaveLength(mesh.panels.includes('collar') ? 0 : 2);
    for (const label of ['back', 'back mirrored']) {
      const panel = mesh.panels.indexOf(label);
      expect(neck.lengths.get(panel)).toBeGreaterThan(2);
      expect(neck.lengths.get(panel)).toBeLessThan(5);
      const length = scye.lengths.get(panel)!;
      expect(length).toBeGreaterThan(2);
      expect(length).toBeLessThan(10);
      const side = label.replace('back', mesh.panels.includes('sidebody') ? 'sidebody' : 'side panel');
      const fullLength = length + (scye.lengths.get(mesh.panels.indexOf(side)) ?? 0);
      expect((1 - scye.scale[panel]!) * fullLength).toBeCloseTo(0.25, 6);
    }
    const p = new Float32Array(3 * mesh.panelOf.length);
    const view = canvasView(mesh, g, undefined, undefined, neck, scye)(p);
    expect(view.faces.length).toBeGreaterThan(0);
    expect(view.positions.every(Number.isFinite)).toBe(true);
  }, 30000,
);

it('keeps back stays off shirts and waistcoats', () => {
  for (const key of ['muller-basic-shirt', 'mtoc-single-breasted-waistcoat']) {
    expect(drapeGarment(key).backStays).toBe(false);
  }
});

it('works length out of both lounge chest pieces without shortening the lapel or sleeve', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layers = canvasLayers(g, m);
  const before = sleeveHeadShape(m), after = before.slice();
  shapeLoungeChest(m, layers, after);
  const peak = new Map<string, number>();
  for (let i = 0; i < after.length; i++) {
    if (after[i] === before[i]) continue;
    expect(i % 3).toBe(2);
    expect(layers[(i - 2) / 3]).toBe(2);
    const panel = m.panels[m.panelOf[m.faces[i]!]!]!;
    peak.set(panel, Math.max(peak.get(panel) ?? 0, after[i]! - before[i]!));
  }
  expect([...peak.keys()].sort()).toEqual(['forepart', 'forepart mirrored']);
  expect(peak.get('forepart')).toBeGreaterThan(0.01);
  expect(peak.get('forepart')).toBeCloseTo(peak.get('forepart mirrored')!, 3);
});

it.each(['cpg-hunt-tail-coat', 'cpg-morning-coat', 'cpg-corpulent-morning-coat', 'cpg-dress-coat', 'cpg-corpulent-dress-coat', 'mtoc-evening-dress-coat'])(
  'stays both tail seams and turns the skirt edges of %s', key => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
    const { linen, margin } = hemBands(mesh, key);
    for (const suffix of ['', ' mirrored']) {
      const seam = mesh.seams.find(s => s.a === 'back' + suffix && s.b === 'skirt' + suffix)!;
      for (const [a, b] of seam.pairs) {
        expect(linen!.margin[a]).toBeGreaterThan(0);
        expect(linen!.margin[b]).toBeGreaterThan(0);
      }
      const waist = mesh.seams.filter(s => s.b === 'skirt' + suffix && s.join === 'waistSeam');
      const front = waist.at(-1)!.pairs.at(-1)![1];
      expect(margin[front]).toBeCloseTo(1.25);
      expect(linen!.margin[front]).toBeLessThan(0);
    }
  },
);
