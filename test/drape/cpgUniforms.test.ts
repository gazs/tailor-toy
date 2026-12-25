import { flipPoint } from '../../src/draft/pieces';
import { greatcoatBackDetails } from '../../src/drape/greatcoatBackDetails';
import { defaultButtons, frontButtons } from '../../src/drape/buttons';
import { it, expect } from 'vitest';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { drapeGarment } from '../../src/drape/garments';
import { dist } from '../../src/geom/vec';
import { uniform } from '../../src/draft/cpg/uniforms/uniform';
import { buildMesh } from '../../src/drape/mesh';
import { collarPattern } from '../../src/drape/automaticCollar';
import { cutTopcollar } from '../../src/drape/facing';
import { blankPoint, trimBlank } from '../../src/drape/universalCollar';
import { jacketLayers, dress, useLocalLap, neckPoints, torsoSupport } from '../../src/drape/dress';

it.each(CPG_UNIFORMS.map((m) => m.key))(
  'sews the measured body, fitted sleeve and collar for %s',
  (key) => {
    const garment = drapeGarment(key);
    const { plan } = garment;
    const body = plan.panels.map((p) => p.label);
    expect(body).toEqual(expect.arrayContaining(['back', 'forepart', 'collar', 'topsleeve', 'undersleeve']));
    const fastening = plan.ties.flatMap((t) => t.at);
    const raf = key === 'cpg-raf-greatcoat';
    expect(fastening).toHaveLength(raf ? 3 : key === 'cpg-hunt-tail-coat' || key === 'cpg-naval-greatcoat' || key === 'cpg-raf-service-jacket' ? 4 : key === 'cpg-patrol-jacket' || key === 'cpg-army-no1-jacket' || key === 'cpg-naval-reefer-jacket' ? 5 : key === 'cpg-clerical-frock-coat' ? 6 : 2);
    if (raf || key === 'cpg-naval-greatcoat') {
      expect(fastening[1]![0].y - fastening[0]![0].y).toBeCloseTo(raf ? 4.125 : 3.5);
      if (raf) {
        expect(fastening[0]![0].x).toBeGreaterThan(fastening[1]![0].x);
        expect(garment.buttonMarks!.filter(q => q.buttonhole)).toHaveLength(4);
        for (const [a, b] of fastening) {
          expect(a.x - b.x).toBeCloseTo(45);
          expect(a.y).toBeCloseTo(b.y);
        }
      } else {
        const marks = garment.buttonMarks!;
        expect(marks.filter(q => q.buttonhole)).toHaveLength(6);
        expect(marks.filter(q => q.holeOnly)).toHaveLength(2);
        expect(fastening.map(([q]) => q.x)).toEqual(marks.filter(q => q.buttonhole && !q.holeOnly).map(q => q.x));
      }
    }
    for (const label of body) {
      expect(
        plan.seams.some((s) => s.a === label || s.b === label),
        label,
      ).toBe(true);
    }
    for (const join of ['shoulderSeam', 'sideSeam', 'armhole', 'forearmSeam', 'hindarmSeam', 'collar']) {
      const seams = plan.seams.filter((s) => s.join === join);
      expect(seams.length, join).toBeGreaterThanOrEqual(2);
      for (const seam of seams) expect(seam.pairs.length, join).toBeGreaterThan(1);
    }
    if (body.includes('skirt')) {
      expect(plan.seams.filter((s) => s.join === 'waistSeam')).toHaveLength(key === 'cpg-hunt-tail-coat' ? 8 : 6);
      expect(plan.panels.find((p) => p.label === 'back')!.ventEdge).toBeDefined();
    }
    const mod = CPG_UNIFORMS.find((m) => m.key === key)!;
    const diagram = Number(/^Diagrams? (\d+)/.exec(mod.source.at)![1]);
    const { darts } = uniform(diagram, mod.exampleMeasures);
    expect(darts.length).toBeGreaterThan(0);
    for (const panel of plan.panels.filter((p) => /^(back|forepart)( mirrored)?$/.test(p.label))) {
      const marks = darts.filter((d) => (d.kind === 'back') === panel.label.startsWith('back'));
      const expected = marks.map((d) => d.width).sort((a, b) => a - b);
      const sewn = plan.seams.filter((s) => s.join === 'dart' && s.a === panel.label && s.b === panel.label);
      const intake = sewn
        .map((s) => Math.max(...s.pairs.map(([a, b]) => dist(panel.points[a]!, panel.points[b]!))))
        .sort((a, b) => a - b);
      expect(intake).toHaveLength(expected.length);
      // Width at a curved edge is a chord, slightly shorter than the walked mouth.
      intake.forEach((w, i) => expect(Math.abs(w - expected[i]!)).toBeLessThan(1 / 64));
      const joined = panel.darts.filter((d) => d.junction !== undefined);
      expect(joined).toHaveLength(marks.filter((d) => d.kind === 'underarm').length);
      for (const d of joined) {
        expect(panel.points[d.apex!]).toEqual(panel.points[d.junction!]);
        expect(
          plan.seams.some(
            (s) => s.a === panel.label && s.join === 'armhole' && s.marks?.some((k) => s.pairs[k]![0] === d.junction),
          ),
        ).toBe(true);
      }
      for (const s of plan.seams.filter((s) => s.join === 'waistSeam' || s.join === 'collar')) {
        const side = s.a === panel.label ? 0 : s.b === panel.label ? 1 : undefined;
        if (side === undefined) continue;
        expect(s.pairs.some((pair) => panel.darts.some((d) => pair[side] > d.from && pair[side] < d.to))).toBe(false);
      }
    }
    const mesh = buildMesh(plan, garment.creases, 'comparison', garment.folds);
    if (!body.includes('sidebody')) {
      // A flat at the top of the side seam changes its segment indices.
      // The last pair must meet at the vent tack or hem corners.
      const side = mesh.seams.find(s => s.join === 'sideSeam' && s.a === 'back' && s.b === 'forepart')!;
      const [back, front] = side.pairs.at(-1)!;
      // The hem slopes, so one seam in from each side the levels differ slightly.
      expect(Math.abs(mesh.rest[2 * back + 1]! - mesh.rest[2 * front + 1]!)).toBeLessThan(1 / 16);
      if (diagram === 50) {
        expect(mesh.rest[2 * back + 1]).toBeCloseTo(6 - mod.exampleMeasures.fullLength! - 0.25);
        expect(mesh.vents).toHaveLength(2);
        expect(mesh.seams.filter(s => s.join === 'ventTack' && s.pairs.length > 1)).toHaveLength(2);
        expect(garment.pockets?.hip.map(([p]) => p)).toEqual(uniform(50, mod.exampleMeasures).hipWelt);
      } else expect(mesh.rest[2 * back + 1]).toBeLessThan(-mod.exampleMeasures.fullLength! + 1);
    }
    if (raf) {
      expect(defaultButtons(key, 'rafBlue')).toBe('brass');
      expect(frontButtons(garment, mesh)?.count).toBe(7);
    }
    const upright = ['cpg-clerical-frock-coat', 'cpg-patrol-jacket', 'cpg-army-no1-jacket'].includes(key);
    if (upright) {
      expect(garment.folds.collar).toBeUndefined();
    } else {
      // The roll must be square at CB and follow a curve into the gorge.
      const roll = garment.folds.collar![0]!;
      const first = roll[0]!, last = roll.at(-1)!, middle = roll[Math.floor(roll.length / 2)]!;
      expect(Math.abs(roll[1]!.y - first.y)).toBeLessThan(.03);
      expect(Math.abs(middle.y - (first.y + last.y) / 2)).toBeGreaterThan(.1);
      // Check the cut itself against the measured half blank. A circular
      // strip also matches both sewn lengths but misses these ordinates.
      const outline = plan.panels.find(p => p.label === 'collar')!.points;
      const width = key.endsWith('greatcoat') ? 4 : 3;
      const depth = Math.max(93.455, width * 25.4);
      const intersections = (x: number) => outline.flatMap((p, i) => {
        const q = outline[(i + 1) % outline.length]!;
        if ((p.x > x) === (q.x > x)) return [];
        return [p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x)];
      });
      for (const across of [1, 1 - width * 25.4 / depth]) {
        // The peaked jackets and Army fall are reshaped from the shoulder forward. Sample
        // the blank behind that join and still check the full neck edge.
        const stations = [48, 50, 53].includes(diagram) && across !== 1 ? [.25, .32] : [.25, .5];
        for (const u of stations) {
          const [a, b] = blankPoint(u, across);
          const y = (a / 93.455 - 1) * depth / 25.4;
          const cross = intersections(b / 25.4);
          expect(Math.min(...cross.map(v => Math.abs(v - y)))).toBeLessThan(.01);
        }
      }
      const tip = outline.reduce((a, b) => a.x > b.x ? a : b);
      const gorge = plan.seams.filter(s => s.a === 'collar' && s.join === 'collar').at(-1)!;
      const end = outline[gorge.pairs.at(-1)![0]]!;
      expect(tip.x).toBeGreaterThan(end.x);
      expect(tip.y).toBeLessThan(end.y);
      const jacket = jacketLayers(mesh, false);
      const top = cutTopcollar(mesh, jacket.faced!, Float32Array.from(mesh.rest))!;
      expect(top.sewnRevers).toBe(raf || key === 'cpg-army-greatcoat' || key === 'cpg-hunt-frock-coat' || key === 'cpg-hunt-tail-coat' || key === 'cpg-mess-jacket' || key === 'cpg-naval-reefer-jacket');
      expect(top.source.every(v => top.felt[v] === 1)).toBe(true);
      const pattern = collarPattern(mesh, jacket.collarLayer!, top)!;
      expect(trimBlank(mesh, pattern)?.panels).toHaveLength(2);
      // Check both sides of the shoulder mark against the sewn body.
      for (const seam of plan.seams.filter(s => s.a === 'collar' && s.join === 'collar')) {
        expect(seam.lengthA).toBeCloseTo(seam.lengthB, 4);
      }
    }
    const { start } = dress(garment.family, mesh, garment.form, garment.waist, useLocalLap(garment));
    expect(start.every(Number.isFinite)).toBe(true);
    const neck = neckPoints(mesh, garment.form);
    expect(neck.vertices.length).toBeGreaterThan(0);
    expect(neck.targets.every(Number.isFinite)).toBe(true);
    torsoSupport(mesh, garment.form, start, true);
  },
  30000,
);

it.each(['cpg-hunt-tail-coat', 'cpg-hunt-frock-coat', 'cpg-mess-jacket', 'cpg-naval-reefer-jacket'])('joins the %s collar to the revers across the closed dart and meets both rolls at one stitch', key => {
  const { plan, folds } = drapeGarment(key);
  for (const suffix of ['', ' mirrored']) {
    const a = 'collar' + suffix, b = 'forepart' + suffix;
    const seams = plan.seams.filter(s => s.a === a && s.b === b);
    const neck = seams.find(s => s.join === 'collar')!;
    const gorge = seams.filter(s => s.join === 'gorge');
    expect(gorge).toHaveLength(key === 'cpg-mess-jacket' || key === 'cpg-naval-reefer-jacket' ? 3 : 2);
    if (key === 'cpg-mess-jacket' || key === 'cpg-naval-reefer-jacket') {
      expect(gorge[0]!.pairs.at(-1)).toEqual(gorge[1]!.pairs[0]);
      const ps = plan.panels.find(p => p.label === b)!.points;
      const mark = gorge[0]!.pairs[0]![1];
      let mouth = 0;
      for (let i = mark; i + 1 < ps.length && ps[i + 1]!.y < ps[i]!.y; i++)
        mouth += Math.hypot(ps[i]!.x - ps[i + 1]!.x, ps[i]!.y - ps[i + 1]!.y);
      expect(mouth).toBeCloseTo(Math.hypot(7 / 8, 1.25), 1);
    }
    for (const s of gorge) expect(s.lengthA).toBeCloseTo(s.lengthB, 4);
    const before = gorge.at(-2)!.pairs.at(-1)!, after = gorge.at(-1)!.pairs[0]!;
    expect(before[0]).toBe(after[0]);
    const front = plan.panels.find(p => p.label === b)!;
    expect(front.darts.some(d => d.from === after[1] && d.to === before[1])).toBe(true);
    const joint = neck.pairs.at(-1)!;
    expect(gorge.at(-1)!.pairs.at(-1)).toEqual(joint);
    for (const [side, piece] of [a, b].entries()) {
      const point = plan.panels.find(p => p.label === piece)!.points[joint[side]!]!;
      expect(dist(point, folds[piece]![0]!.at(-1)!)).toBeLessThan(.001);
    }
  }
});

it('keeps the mess fall smooth and closes the step at 28 onto the blade seam', () => {
  const { plan, folds } = drapeGarment('cpg-mess-jacket');
  expect(folds.collar![0]![0]!.y).toBeCloseTo(-1);
  const collar = plan.panels.find(p => p.label === 'collar')!.points;
  const notch = plan.seams.find(s => s.a === 'collar' && s.join === 'gorge')!.pairs[0]![0];
  for (let i = notch + 1; i < collar.length; i++) {
    expect(collar[i]!.x).toBeLessThanOrEqual(collar[i - 1]!.x);
  }
  const blade = plan.seams.find(s => s.a === 'back' && s.b === 'sidebody')!;
  const sleeve = plan.seams.find(s => s.a === 'sidebody' && s.join === 'armhole')!;
  expect(blade.lengthA).toBeCloseTo(blade.lengthB, 7);
  expect(blade.pairs[0]![1]).toBe(sleeve.pairs[0]![0]);
});

it('turns the mess lapel to 44 and places the two show rows independently of the fastening', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-mess-jacket')!;
  const { buttons, table } = uniform(48, mod.exampleMeasures);
  const { folds, buttonMarks } = drapeGarment(mod.key);
  const foot = table.find(t => t.id === '44')!.at;
  expect(folds.forepart![0]![0]).toEqual({ x: foot.x, y: -foot.y });
  expect(buttonMarks).toHaveLength(6);
  for (const mirrored of [true, false]) {
    expect(buttonMarks!.filter(q => q.mirrored === mirrored)).toEqual(buttons.map(p => ({ ...p, mirrored })));
  }
});

it('sews the RAF fall through 28 and meets the lapel roll on both fronts', () => {
  const { plan, folds } = drapeGarment('cpg-raf-greatcoat');
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-raf-greatcoat')!;
  const { table } = uniform(56, mod.exampleMeasures);
  const mark = table.find(t => t.id === '28')!.at;
  for (const suffix of ['', ' mirrored']) {
    const a = 'collar' + suffix, b = 'forepart' + suffix;
    const seams = plan.seams.filter(s => s.a === a && s.b === b);
    const neck = seams.find(s => s.join === 'collar')!;
    const runs = seams.filter(s => s.join === 'gorge');
    expect(runs).toHaveLength(2);
    for (const s of runs) expect(s.lengthA).toBeCloseTo(s.lengthB, 4);
    const joint = neck.pairs.at(-1)!;
    expect(runs[1]!.pairs.at(-1)).toEqual(joint);
    const outer = runs[0]!.pairs.at(-1)!, inner = runs[1]!.pairs[0]!;
    expect(outer[0]).toBe(inner[0]);
    const front = plan.panels.find(p => p.label === b)!;
    expect(front.darts.some(d => d.from === inner[1] && d.to === outer[1])).toBe(true);
    const foot = folds[b]![0]![0]!;
    expect(foot.y).toBeCloseTo(11.125);
    const side = plan.seams.find(s => s.join === 'sideSeam' && s.b === b)!;
    expect(side.marks!.some(i => Math.abs(front.points[side.pairs[i]![1]]!.y - 12.5) < .01)).toBe(true);
    const corner = front.points[runs[1]!.pairs[0]![1]]!;
    expect(dist(corner, { x: suffix ? -mark.x : mark.x, y: -mark.y })).toBeLessThan(.001);
    for (const [side, piece] of [a, b].entries()) {
      const q = plan.panels.find(p => p.label === piece)!.points[joint[side]!]!;
      expect(dist(q, folds[piece]![0]!.at(-1)!)).toBeLessThan(.001);
    }
  }
});

it('sets both Diagram 34 sleeves to the RAF pitch marks and walks the sewn underscye', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-raf-greatcoat')!;
  const { plan } = drapeGarment(mod.key);
  const { table } = uniform(56, mod.exampleMeasures);
  for (const suffix of ['', ' mirrored']) {
    for (const join of ['forearmSeam', 'hindarmSeam']) {
      const seam = plan.seams.find(s => s.join === join && s.a === 'topsleeve' + suffix)!;
      expect(seam.marks).toHaveLength(1);
      const elbow = seam.pairs[seam.marks![0]!]!;
      for (const k of [0, 1] as const) {
        // A mirror keeps the original point indices and omits the cut metadata.
        const panel = plan.panels.find(p => p.label === (k ? 'undersleeve' : 'topsleeve'))!;
        expect(elbow[k]).toBe(panel.drafted![join === 'forearmSeam' ? 1 : 4]!.index);
      }
    }
    for (const [piece, id] of [['back', 'S'], ['forepart', 'front pitch']] as const) {
      const mark = table.find(p => p.id === id)!.at;
      const walk = [0, 0];
      const expected = { x: suffix ? -mark.x : mark.x, y: -mark.y };
      for (const sleeve of ['topsleeve', 'undersleeve']) {
        const seam = plan.seams.find(s => s.join === 'armhole' && s.a === piece + suffix && s.b === sleeve + suffix)!;
        const first = (piece === 'forepart') === (sleeve === 'topsleeve');
        for (const k of [0, 1] as const) {
          const panel = plan.panels.find(p => p.label === (k ? seam.b : seam.a))!;
          const points = seam.pairs.map(q => panel.points[q[k]]!);
          // One seam in, a little more where the scye meets the side seam.
          if (!k) expect(Math.abs(dist(points.at(first ? 0 : -1)!, expected) - 0.28)).toBeLessThan(.04);
          if (sleeve === 'undersleeve') {
            walk[k] = walk[k]! + points.slice(1).reduce((l, p, i) => l + dist(points[i]!, p), 0);
          }
        }
      }
      expect(Math.abs(walk[1]! - walk[0]!)).toBeLessThan(.0625);
    }
  }
});

it.each(['cpg-naval-greatcoat', 'cpg-raf-greatcoat', 'cpg-army-greatcoat'])('carries the returns and buttoned belt on both back panels of %s', key => {
  const g = drapeGarment(key);
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
  // Contact needs more than one triangle across a folded layer.
  const fine = buildMesh(g.plan, g.creases, 0.5, g.folds);
  const backs = (m: typeof mesh) => m.panelOf.filter(p => m.panels[p]!.startsWith('back')).length;
  expect(backs(mesh)).toBe(backs(fine));
  const shell = new Float32Array(mesh.panelOf.length * 3);
  mesh.panelOf.forEach((_, i) => shell.set([mesh.rest[2*i]!, mesh.rest[2*i+1]!, 0], 3*i));
  const panels = new Set<string>();
  const update = greatcoatBackDetails(key, mesh, g.waist!, (panel, p) => {
    panels.add(mesh.panels[panel]!);
    return [p.x, p.y];
  }, new Float32Array(shell.length).fill(1))!;
  const surface = update(shell);
  if (key === 'cpg-army-greatcoat') {
    expect(panels).toEqual(new Set(['back', 'back mirrored', 'forepart', 'forepart mirrored']));
    expect(defaultButtons(key, 'khaki')).toBe('brass');
    expect(frontButtons(g, mesh)?.count).toBe(8);
    expect(g.buttonMarks!.filter(m => m.holeOnly)).toHaveLength(2);
    expect(g.pockets?.style).toBe('flap');
    for (const suffix of ['', ' mirrored']) {
      const collar = 'collar' + suffix, front = 'forepart' + suffix;
      const joins = g.plan.seams.filter(s => s.a === collar && s.b === front);
      const gorge = joins.filter(s => s.join === 'gorge');
      expect(gorge).toHaveLength(2);
      for (const seam of gorge) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 4);
      // The free collar end spreads across the shoulder, clear of the lapel.
      const outline = g.plan.panels.find(p => p.label === collar)!.points;
      const notch = outline[gorge[0]!.pairs[0]![0]]!;
      const tip = outline.reduce((a, b) => Math.abs(a.x) > Math.abs(b.x) ? a : b);
      expect(notch.y - tip.y).toBeGreaterThan(2.75);
      expect(Math.abs(tip.x - notch.x)).toBeLessThan(1.5);
      const joint = joins.find(s => s.join === 'collar')!.pairs.at(-1)!;
      expect(gorge[1]!.pairs.at(-1)).toEqual(joint);
      const q = g.plan.panels.find(p => p.label === front)!.points[joint[1]]!;
      expect(dist(q, g.folds[front]![0]!.at(-1)!)).toBeLessThan(.001);
    }
    const box = g.plan.backPleat!;
    expect(box.shortReturn!.end).toBeLessThan(box.shortReturn!.vent);
    const joins = mesh.seams.filter(s => s.join === 'centreBackSeam' && s.a === 'back');
    expect(joins).toHaveLength(2);
    expect(Math.max(...joins.map(s => s.lengthA))).toBeCloseTo(box.shortReturn!.end);
  } else expect(panels).toEqual(new Set(['back', 'back mirrored']));
  expect(surface.faces.length).toBeGreaterThan(0);
  expect(surface.positions.every(Number.isFinite)).toBe(true);
  const moved = update(shell.map((x, i) => i % 3 === 2 ? x + 1 : x));
  expect(moved.positions.every((x, i) => Math.abs(x - surface.positions[i]! - (i % 3 === 2 ? 1 : 0)) < 1e-5)).toBe(true);
});

it('keeps the naval pleat cloth in the mesh and tacks the small pleat only at the waist', () => {
  const g = drapeGarment('cpg-naval-greatcoat');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const centre = mesh.seams.find(s => s.join === 'centreFold' && s.a !== s.b)!;
  expect(centre.pairs).toHaveLength(1);
  for (const v of centre.pairs[0]!) {
    expect(mesh.rest[2*v]).toBeCloseTo(0);
    expect(mesh.rest[2*v+1]).toBeCloseTo(g.waist!);
  }
  for (const label of ['back', 'back mirrored']) {
    const pi = mesh.panels.indexOf(label);
    const sign = label === 'back' ? 1 : -1;
    const x = (i: number) => sign * mesh.rest[i * 2]!;
    const vs = Array.from(mesh.panelOf.keys()).filter(i => mesh.panelOf[i] === pi);
    expect(Math.min(...vs.map(x))).toBeCloseTo(-6);
    expect(mesh.creaseEdges.filter(([a]) => mesh.panelOf[a] === pi && x(a) < 0).length).toBeGreaterThan(60);
    const tacks = mesh.seams.filter(s => s.a === label && s.b === label && s.join === 'centreFold' && s.pairs.length === 1);
    expect(tacks).toHaveLength(1);
    const [a,b] = tacks[0]!.pairs[0]!;
    expect(mesh.rest[2*a+1]).toEqual(g.waist);
    expect(mesh.rest[2*b+1]).toEqual(g.waist);
    expect(x(a) - x(b)).toBeCloseTo(1);
    // The inch of cloth doubles back before the solver draws up the tack.
    expect(Math.abs(start[3*a]! - start[3*b]!)).toBeLessThan(0.25);
    const waist = vs.filter(v => Math.abs(mesh.rest[2*v+1]! - g.waist!) < 0.4);
    const across = (v: number) => sign * start[3*v]!;
    expect(Math.max(...waist.filter(v => x(v) < 0).map(across))).toBeGreaterThan(2);
    expect(Math.abs(across(waist.reduce((a,b) => x(a) < x(b) ? a : b)))).toBeLessThan(0.1);
  }
});

it('folds the RAF back on the double above the waist and leaves the vent free below', () => {
  const g = drapeGarment('cpg-raf-greatcoat');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const centre = mesh.seams.filter(s => s.join === 'centreFold' && s.a !== s.b);
  const tacks = centre.flatMap(s => s.pairs.map(([v]) => mesh.rest[2*v+1]!));
  expect(tacks).toContain(g.waist);
  expect(Math.min(...tacks.filter(y => y !== g.waist))).toBe(-3.75);
  const seam = mesh.seams.find(s => s.join === 'centreBackSeam' && s.a === 'back')!;
  expect(seam.pairs.every(([v]) => mesh.rest[2*v+1]! > g.waist!)).toBe(true);
  for (const label of ['back', 'back mirrored']) {
    const pi = mesh.panels.indexOf(label);
    const sign = label === 'back' ? 1 : -1;
    const x = (v: number) => sign * mesh.rest[2*v]!;
    const vs = Array.from(mesh.panelOf.keys()).filter(v => mesh.panelOf[v] === pi);
    expect(Math.min(...vs.map(x))).toBeCloseTo(-6.5);
    expect(mesh.seams.some(s => s.join === 'dart' && s.a === label)).toBe(false);
    const neck = mesh.seams.filter(s => s.join === 'centreFold' && s.a === label && s.b === label)
      .flatMap(s => s.pairs).filter(([v]) => mesh.rest[2*v+1] === -3.75);
    expect(neck.map(([a,b]) => [x(a), x(b)])).toEqual([[0.625,-0.625], [-0.625,-1.625]]);
    const tack = mesh.seams.find(s => s.join === 'centreFold' && s.a === label && s.b === label && s.pairs.length === 1)!;
    const [a,b] = tack.pairs[0]!;
    expect((x(a) + x(b)) / 2).toBeCloseTo((0.5 + 8.75) / 2);
    expect(x(a) - x(b)).toBeCloseTo(1);
    expect(mesh.rest[2*a+1]).toBe(g.waist);
    expect(Math.abs(start[3*a]! - start[3*b]!)).toBeLessThan(0.25);
    const lower = vs.filter(v => mesh.rest[2*v+1]! < -25 && x(v) < 0);
    // The lower box doubles back to centre and the facing turns again.
    const reach = (v: number) => sign * start[3*v]!;
    expect(Math.max(...lower.filter(v => Math.abs(x(v) + 2) < 0.01).map(reach))).toBeGreaterThan(2);
    expect(Math.min(...lower.filter(v => x(v) < -3.9).map(reach))).toBeLessThan(0.1);
    expect(Math.max(...lower.filter(v => x(v) < -6).map(reach))).toBeGreaterThan(1.5);
  }
});

it('walks the patrol sleeve on the sewn scye and closes the stand separately', () => {
  const { plan, pockets, buttonMarks } = drapeGarment('cpg-patrol-jacket');
  const cut = (label: string) => plan.panels.find(p => p.label === label)!.drafted!.map(d => d.cut);
  const top = cut('topsleeve'), under = cut('undersleeve');
  // Diagram 15 locates 7 one twelfth of the scye above the baseline.
  expect(-top[3]!.y * 12).toBeCloseTo(16.96, 2);
  expect(dist(under[0]!, under[4]!)).toBeCloseTo(6.853, 2);
  expect(under[1]!.y).toBeLessThan(under[0]!.y);
  expect(under[3]!.y).toBeLessThan(under[4]!.y);
  expect(plan.seams.some(s => s.join === 'fastening' && s.a === 'collar' && s.b === 'collar mirrored')).toBe(true);
  expect(buttonMarks).toHaveLength(5);
  expect(pockets?.style).toBe('patch');
});

it('fastens the clerical stand at 54 and leaves the button extension free', () => {
  const key = 'cpg-clerical-frock-coat';
  const mod = CPG_UNIFORMS.find(m => m.key === key)!;
  const { buttons, table } = uniform(47, mod.exampleMeasures);
  const { plan, buttonMarks } = drapeGarment(key);
  const front = plan.panels.find(p => p.label === 'forepart')!;
  const neck = plan.seams.filter(s => s.join === 'collar' && s.a === 'collar' && s.b === 'forepart');
  const last = neck.at(-1)!.pairs.at(-1)![1];
  expect(dist(flipPoint(front.points[last]!), table.find(t => t.id === '54')!.at)).toBeLessThan(1e-5);
  for (const seam of neck) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 4);
  expect(plan.seams.some(s => s.join === 'fastening' && s.a === 'collar' && s.b === 'collar mirrored')).toBe(true);
  expect(buttonMarks!.map(({ x, y }) => ({ x, y }))).toEqual(buttons);
});

it.each(['cpg-hunt-frock-coat', 'cpg-clerical-frock-coat'])(
  'hangs the full %s fronts from the waist without lifting them onto the tail slope',
  key => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
    const { start } = dress(g.family, mesh, g.form, g.waist, useLocalLap(g));
    const corners: number[] = [];
    for (const suffix of ['', ' mirrored']) {
      const label = 'skirt' + suffix;
      const waist = g.plan.seams.filter(s => s.b === label && s.join === 'waistSeam');
      const hunting = key === 'cpg-hunt-frock-coat';
      if (hunting) expect(waist.reduce((ease, s) => ease + s.lengthB - s.lengthA, 0)).toBeCloseTo(0.125, 5);
      expect(g.plan.panels.find(p => p.label === label)!.darts).toHaveLength(hunting ? 1 : 0);
      const seam = mesh.seams.filter(s => s.a === 'forepart' + suffix && s.b === label).at(-1)!;
      const [body, corner] = seam.pairs.at(-1)!;
      corners.push(corner);
      const x = (v: number) => Math.abs(mesh.rest[2*v]!);
      const y = (v: number) => mesh.rest[2*v+1]!;
      expect(start[3*corner+1]).toBeCloseTo(start[3*body+1]!, 5);
      let count = 0;
      mesh.panelOf.forEach((id, v) => {
        if (mesh.panels[id] !== label || x(v) < x(corner) - 1 || y(v) > y(corner) - 9) return;
        expect(start[3*v+1]! - start[3*corner+1]!).toBeCloseTo(y(v) - y(corner), 5);
        count++;
      });
      expect(count).toBeGreaterThan(0);
    }
    expect(start[3*corners[0]!+2]).toBeGreaterThan(start[3*corners[1]!+2]!);
  },
);

it('joins 34 to 38 at the pleat head and keeps the tail folds clear of the centre vent', () => {
  const garment = drapeGarment('cpg-clerical-frock-coat');
  const { plan } = garment;
  const mesh = buildMesh(plan, garment.creases, 'comparison', garment.folds);
  const { start } = dress(garment.family, mesh, garment.form, garment.waist, useLocalLap(garment));
  expect(mesh.vents).toHaveLength(1);
  const support = torsoSupport(mesh, garment.form, start, true);
  expect(support.ventBasting.map(([v]) => v)).toEqual(mesh.vents![0]!.edge.slice(1));
  for (const suffix of ['', ' mirrored']) {
    const back = 'back' + suffix, skirt = 'skirt' + suffix, side = 'sidebody' + suffix;
    const seam = mesh.seams.find(s => s.a === back && s.b === skirt && s.join === 'sideSeam')!;
    const tack = mesh.seams.find(s => s.a === back && s.b === skirt && s.join === 'centreFold')!;
    const blade = mesh.seams.filter(s => s.a === back && s.b === side).at(-1)!;
    const waist = mesh.seams.find(s => s.a === side && s.b === skirt)!;
    const [at34, at38] = blade.pairs.at(-1)!;
    expect(waist.pairs[0]![0]).toBe(at38);
    expect(tack.pairs[0]).toEqual([at34, waist.pairs[0]![1]]);
    expect(tack.pairs.at(-1)![0]).toBe(seam.pairs[0]![0]);
    const turn = mesh.seams.find(s => s.a === skirt && s.b === skirt && s.join === 'centreFold')!;
    expect(turn.pairs[0]).toEqual([seam.pairs[0]![1], tack.pairs.at(-1)![1]]);
    for (const label of [back, skirt]) {
      expect(mesh.missing[label]).toBe(0);
      const press = mesh.creaseEdges.filter(([v]) => mesh.panels[mesh.panelOf[v]!] === label);
      const levels = press.flat().map(v => mesh.rest[2*v + 1]!);
      expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(21);
    }
    for (const [i, j] of seam.pairs) {
      const gap = Math.hypot(...[0, 1, 2].map(k => start[3*i+k]! - start[3*j+k]!));
      expect(gap).toBeLessThan(0.1);
    }
    const front = plan.seams.filter(s => s.a === 'forepart' + suffix && s.b === skirt && s.join === 'waistSeam');
    expect(front[0]!.lengthB).toBeGreaterThan(front[0]!.lengthA);
    expect(front[1]!.lengthB).toBeCloseTo(front[1]!.lengthA, 5);
  }
});

it('joins the hunting tails at 34/37, with a separate centre vent and three working rows', () => {
  const garment = drapeGarment('cpg-hunt-tail-coat');
  const { plan, buttonMarks } = garment;
  const panel = (name: string) => plan.panels.find(p => p.label === name)!;
  const back = panel('back');
  const centre = plan.seams.find(s => s.a === 'back' && s.join === 'centreBackSeam')!;
  expect(centre.pairs.at(-1)![0]).toBe(back.ventEdge![0]);
  for (const suffix of ['', ' mirrored']) {
    const seam = (a: string, b: string) => plan.seams.filter(s => s.a === a + suffix && s.b === b + suffix);
    const tail = seam('back', 'skirt')[0]!;
    const blade = seam('back', 'sidebody').at(-1)!;
    const waist = seam('sidebody', 'skirt')[0]!;
    expect(tail.pairs[0]).toEqual([blade.pairs.at(-1)![0], waist.pairs[0]![1]]);
    expect(waist.pairs[0]![0]).toBe(blade.pairs.at(-1)![1]);
    const points = panel('back' + suffix).points;
    for (const [i] of tail.pairs) expect(Math.abs(points[i]!.x)).toBeCloseTo(2);
    const front = seam('forepart', 'skirt');
    expect(front[1]!.lengthA).toBeCloseTo(front[1]!.lengthB, 5);
    expect(front[2]!.pairs[0]).toEqual(front[1]!.pairs.at(-1));
    expect(front[2]!.lengthA).toBeCloseTo(1);
    expect(front[2]!.lengthB).toBeCloseTo(1);
    const skirt = panel('skirt' + suffix).points;
    const end = front[2]!.pairs.at(-1)![1];
    expect(skirt[end + 1]!.y).toBeCloseTo(skirt[end]!.y);
  }
  expect(buttonMarks).toHaveLength(6);
  for (const [i, tie] of plan.ties[0]!.at.slice(0, 3).entries()) {
    const [button, eye] = buttonMarks!.slice(i * 2, i * 2 + 2);
    expect(eye!.buttonhole).toBe(true);
    expect(eye!.y).toBe(button!.y);
    expect(eye!.x - button!.x).toBeCloseTo(4.5 + 0.5 * i);
    expect(tie).toEqual([{ x: eye!.x, y: -eye!.y }, { x: -button!.x, y: -button!.y }]);
  }
  const [eye, button] = plan.ties[0]!.at[0]!;
  expect(plan.ties[0]!.at[3]).toEqual([{ x: -button.x, y: button.y }, { x: -eye.x, y: eye.y }]);
  expect(defaultButtons(garment.key, 'scarlet')).toBe('brass');
  const mesh = buildMesh(plan, garment.creases, 'comparison', garment.folds);
  const hook = mesh.seams.find(s => s.join === 'ventTack' && s.a === 'back')!;
  const centrePoint = mesh.vents![0]!.edge[0]!;
  expect(hook.b).toBe('back mirrored');
  expect(hook.pairs.length).toBeGreaterThan(1);
  expect(mesh.rest[2*centrePoint]! - mesh.rest[2*hook.pairs[0]![0]]!).toBeCloseTo(1);
  for (const [cover, under] of hook.pairs) {
    expect(mesh.rest[2*cover+1]).toBe(mesh.rest[2*centrePoint+1]);
    expect(mesh.rest[2*under+1]).toBe(mesh.rest[2*cover+1]);
  }
  // The sewing guides carry the tail as far past centre as it is cut.
  const { start } = dress(garment.family, mesh, garment.form, garment.waist);
  const reach = torsoSupport(mesh, garment.form, start).ventBasting
    .map(([, under, across]) => mesh.rest[2*under]! + across / 0.0254 - mesh.rest[2*mesh.vents![0]!.underlap[0]!]!);
  expect(Math.min(...reach)).toBeCloseTo(-1, 4);
  const layout = frontButtons(garment, mesh)!;
  const positions = new Float32Array(mesh.panelOf.length * 3);
  expect(layout.toggle(0)).toBe('0110');
  expect(layout.toggle(2)).toBe('1101');
  expect(frontButtons(garment, mesh, '011')!.ties).toEqual([layout.ties[1], layout.ties[2]]);
  const count = (...hidden: string[]) => layout.surface(positions, new Set(hidden)).positions.length / (24 * 6 * 3);
  expect(count()).toBe(12);
  expect(count('topsleeve')).toBe(8);
  expect(count('topsleeve', 'forepart')).toBe(2);
});

it('walks the RAF service gorge and leaves the vent free below its tack', () => {
  const key = 'cpg-raf-service-jacket';
  const g = drapeGarment(key);
  const mod = CPG_UNIFORMS.find(m => m.key === key)!;
  const { table, buttons, patches } = uniform(54, mod.exampleMeasures);
  const at = (id: string) => table.find(t => t.id === id)!.at;
  const back = g.plan.panels.find(p => p.label === 'back')!;
  const [tack, foot] = back.ventEdge!;
  expect(dist(flipPoint(back.points[tack]!), at('vent'))).toBeLessThan(1e-6);
  expect(dist(flipPoint(back.points[foot]!), at('7'))).toBeLessThan(1e-6);
  expect(g.plan.panels.find(p => p.label === 'back mirrored')!.underlap).toBeDefined();
  expect(g.folds.forepart![0]![0]).toEqual(flipPoint(at('46')));
  const gorge = g.plan.seams.find(s => s.join === 'gorge')!;
  expect(gorge.lengthA).toBeCloseTo(gorge.lengthB, 5);
  expect(g.pockets?.pleat).toEqual(patches!.pleat);
  expect(g.pockets?.flapButtons).toHaveLength(2);
  expect(defaultButtons(key, 'rafBlue')).toBe('brass');
  expect(g.buttonMarks!.map(({ x, y }) => ({ x, y }))).toEqual(buttons);
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
  expect(frontButtons(g, mesh)?.count).toBe(4);
});

it('unfolds the No. 1 back and carries the flapped and pleated pockets into the fitting', () => {
  const g = drapeGarment('cpg-army-no1-jacket');
  const back = g.plan.panels.find(p => p.label === 'back')!;
  expect(g.plan.panels.some(p => p.label === 'back mirrored')).toBe(false);
  expect(g.plan.seams.some(s => s.a === 'back' && s.join === 'centreBackSeam')).toBe(false);
  expect(back.points.some(q => q.x < -1)).toBe(true);
  expect(back.points.some(q => q.x > 1)).toBe(true);
  expect(g.pockets?.pleat).toHaveLength(4);
  expect(g.pockets?.breastFlap?.length).toBeGreaterThan(4);
  expect(g.pockets?.patchFlap?.length).toBeGreaterThan(4);
  expect(defaultButtons(g.key, 'navy')).toBe('brass');
});

it.each(['cpg-army-no1-jacket', 'cpg-naval-reefer-jacket'])(
  'bastes both vent margins when the forepart is walked upwards on %s', key => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds);
    const { start } = dress(g.family, mesh, g.form, g.waist, useLocalLap(g));
    const { ventBasting } = torsoSupport(mesh, g.form, start);
    expect(mesh.vents).toHaveLength(2);
    for (const { edge, underlap } of mesh.vents!) {
      const [, top, bottom, foot] = underlap as [number, number, number, number];
      const guided = ventBasting.filter(([a]) => mesh.panelOf[a] === mesh.panelOf[edge[0]!]!);
      for (let v = top - 1; v >= bottom; v--) expect(guided.some(([, b]) => b === v)).toBe(true);
      const hem = guided.find(([a]) => a === edge.at(-1))!;
      expect(mesh.rest[2 * hem[1] + 1]).toBeCloseTo(mesh.rest[2 * foot + 1]!, 1);
      expect(Math.abs(mesh.rest[2 * hem[1]]! - mesh.rest[2 * foot]!)).toBeLessThan(0.5);
    }
  },
);

it('orders the fronts of a coat closed to the neck, down through its skirt', () => {
  const g = drapeGarment('cpg-clerical-frock-coat');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const { frontLayer, collarLayer, faced } = jacketLayers(mesh);
  expect(collarLayer ?? faced).toBeUndefined();
  for (const [label, layer] of [['forepart', 3], ['forepart mirrored', 1], ['skirt', 3], ['skirt mirrored', 1]] as const)
    expect(Math.max(...frontLayer!.filter((_, v) => mesh.panels[mesh.panelOf[v]!] === label))).toBe(layer);
});
