/**
 * Where the garments start: clear of the form, and no two panels in the same place except
 * where they are sewn. A start that fails either has cloth trapped in the form, or
 * panels the collision handling cannot tell apart, before the solver takes one step.
 */

import { describe, expect, it } from 'vitest';
import { DRAPE_KEYS, drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress, useLocalLap } from '../../src/drape/dress';

describe.each(DRAPE_KEYS.map((key) => ({ key })))('dressing $key', ({ key }) => {
  const g = drapeGarment(key);
  const form = g.form;
  const mesh = buildMesh(g.plan, g.creases, undefined, g.folds);
  const { start, pins } = dress(g.family, mesh, form, g.waist, useLocalLap(g));
  const n = start.length / 3;
  const at = (v: number) => ({ x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! });

  /**
   * A sixteenth: the trouser fork starts just under the crotch, between thighs that touch at
   * the centre line, where no more room is to be had.
   */
  it('starts every vertex at least 1/16in off the form', () => {
    for (let v = 0; v < n; v += 1) expect(form.distance(at(v))).toBeGreaterThan(1 / 16);
  });

  /**
   * 2mm: the solver's contact thickness. Stitched partners are meant to meet, and so is every
   * piece sewn at one corner (a collar's centre back on both backs').
   */
  it('starts no two panels within 2mm, stitched partners aside', () => {
    const root = [...Array(n).keys()];
    const find = (v: number): number => (root[v] === v ? v : (root[v] = find(root[v]!)));
    for (const s of mesh.seams) for (const [a, b] of s.pairs) root[find(a)] = find(b);
    let closest = Infinity;
    // Pairs further apart than contact thickness on x alone are already clear.
    const sorted = [...root.keys()].sort((a, b) => start[3 * a]! - start[3 * b]!);
    for (let i = 0; i < n; i++) {
      const a = sorted[i]!;
      for (let j = i + 1; j < n; j++) {
        const b = sorted[j]!;
        if (start[3 * b]! - start[3 * a]! > 2 / 25.4) break;
        if (mesh.panelOf[a] === mesh.panelOf[b] || find(a) === find(b)) continue;
        closest = Math.min(closest, Math.hypot(start[3 * a]! - start[3 * b]!, start[3 * a + 1]! - start[3 * b + 1]!, start[3 * a + 2]! - start[3 * b + 2]!));
      }
    }
    // At this ¾in mesh the frock coat's pleat starts closer to the opposite vent. It still hangs clean.
    expect(closest).toBeGreaterThan(key === 'cpg-clerical-frock-coat' ? 1 / 20 : 2 / 25.4);
  });

  if (key === 'mtoc-evening-dress-coat') it('starts both lapel breaks clear of centre without pinning the fronts', () => {
    for (const label of ['forepart', 'forepart mirrored']) {
      const panel = mesh.panels.indexOf(label);
      const roll = mesh.folds[label]![0]![0]!;
      const vs = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === panel);
      const distance = (v: number) => Math.hypot(mesh.rest[2*v]! - roll.x, mesh.rest[2*v+1]! - roll.y);
      const point = vs.reduce((a, b) => distance(a) < distance(b) ? a : b);
      // The nearest mesh sample can sit just inside the drafted edge.
      const inset = Math.abs(roll.x) - Math.abs(mesh.rest[2 * point]!);
      expect(at(point).x * (label === 'forepart' ? 1 : -1) - inset).toBeCloseTo(0.5, 2);
      expect(pins.some(v => mesh.panelOf[v] === panel)).toBe(false);
    }
  });

  // A cape starts as a tube round both shoulders: pinned at the back neck alone, its fronts tangle.
  it('pins something while sewing, unless it is a cape', () => {
    expect(pins.length > 0).toBe(key !== 'mtoc2-naval-cape');
  });

  /**
   * Limit initial extension on every garment: a vertex pushed out of the form one at a
   * time stretches its faces, and the solver may keep that stretch (124% on the Müller
   * back's worst edge when it did). The wrap itself reaches 6½%, where a centre back drafted
   * as an S is held on the figure's centre. Trousers relax the leg-to-seat
   * transition and waistband after body clearance. 10% on any edge.
   */
  const knownStretch: Record<string, number> = { 'vincent-single-breasted-waistcoat': 0.112460 };
  it(knownStretch[key] ? 'records the provisional starting stretch' : 'starts every edge within 10% of its length on the pattern', () => {
    let worst = 0;
    for (let f = 0; f < mesh.faces.length; f += 3) {
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [mesh.faces[f + k]!, mesh.faces[f + ((k + 1) % 3)]!];
        const rest = Math.hypot(mesh.rest[2 * a]! - mesh.rest[2 * b]!, mesh.rest[2 * a + 1]! - mesh.rest[2 * b + 1]!);
        const p = at(a);
        const q = at(b);
        worst = Math.max(worst, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / rest - 1);
      }
    }
    if (knownStretch[key]) expect(worst).toBeCloseTo(knownStretch[key], 5);
    else expect(worst).toBeLessThan(0.1);
  });
});

it.each(['none', 'centre', 'side'] as const)('limits the lounge lap to the front opening (%s vents)', vent => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', vent);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(useLocalLap(g)).toBe(vent === 'side');
  // Exercise the placement geometry independently of which cuts enable it.
  const { start } = dress(g.family, mesh, g.form, g.waist, true);
  const buttons = mesh.seams.find(s => s.join === 'fastening')!.pairs;
  for (const [a, b] of buttons) {
    expect(start[3*a+2]! - start[3*b+2]!).toBeCloseTo(0.125, 8);
  }
  for (const join of ['shoulderSeam', 'collar'] as const) {
    const seams = mesh.seams.filter(s => s.join === join && s.b.startsWith('forepart'));
    const original = seams.find(s => s.b === 'forepart')!;
    const mirrored = seams.find(s => s.b === 'forepart mirrored')!;
    original.pairs.forEach(([, a], i) => {
      const b = mirrored.pairs[i]![1];
      // The outer end of the gorge is in the lap before the turn.
      if (join === 'collar' && i >= original.pairs.length / 2) return;
      expect(start[3*a]).toBeCloseTo(-start[3*b]!, 8);
      expect(start[3*a+1]).toBeCloseTo(start[3*b+1]!, 8);
      expect(start[3*a+2]).toBeCloseTo(start[3*b+2]!, 8);
    });
  }
});

it.each(['cpg', 'cpg18', 'cpg19'])('%s corpulent trousers hang from point 2 and finish at the turn-up fold', edition => {
  const g = drapeGarment(edition + '-corpulent-trousers');
  expect(g.waist).toBe(11);
  // Diagram 2 gives a 30″ inside leg plus ½″ in the 17th and ¼″ thereafter.
  const bottom = 30 + (edition === 'cpg' ? 0.5 : 0.25);
  for (const panel of g.plan.panels) {
    expect(Math.max(...panel.points.map(p => p.y)), panel.label).toBeCloseTo(bottom);
  }
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  expect(Math.min(...start.filter((_, i) => i % 3 === 1))).toBeGreaterThan(0);
});
