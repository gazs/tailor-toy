import { it, expect } from 'vitest';
import { CPG_OVERCOATS } from '../../src/draft/cpg/overcoats';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress, neckPoints, torsoSupport } from '../../src/drape/dress';

it.each(CPG_OVERCOATS.map((m) => m.key))(
  'bastes the coat, vent and paired sleeves of %s',
  (key) => {
    const g = drapeGarment(key);
    const { plan } = g;
    expect(plan.panels).toHaveLength(10);
    expect(plan.ties[0]!.at.length).toBeGreaterThanOrEqual(2);
    expect(plan.panels.find((p) => p.label === 'back')?.ventEdge).toBeDefined();
    for (const name of ['forearmSeam', 'hindarmSeam', 'sideSeam', 'armhole', 'collar']) {
      const seams = plan.seams.filter((s) => s.join === name);
      expect(seams.length).toBeGreaterThanOrEqual(2);
      for (const seam of seams) expect(seam.pairs.length).toBeGreaterThan(1);
    }
    for (const side of ['', ' mirrored']) {
      const collar = plan.panels.find(p => p.label === 'collar' + side)!;
      const front = plan.panels.find(p => p.label === 'forepart' + side)!;
      const roll = g.folds[collar.label]![0]!.at(-1)!;
      const lapel = g.folds[front.label]?.[0];
      const joins = plan.seams.filter(s => s.a === collar.label && s.b === front.label);
      if (lapel) {
        // The stand and gorge must meet where both folds end.
        const stitch = joins.find(s => s.join === 'collar')!.pairs.at(-1)!;
        expect(joins.find(s => s.join === 'gorge')!.pairs.at(-1)).toEqual(stitch);
        expect(collar.points[stitch[0]]).toEqual(roll);
        const at = front.points[stitch[1]]!, end = lapel.at(-1)!;
        expect(Math.hypot(at.x - end.x, at.y - end.y)).toBeLessThan(1e-6);
      } else {
        // Closed raglans carry the full two-inch fall to the front.
        const tip = collar.points.reduce((a, b) => Math.abs(a.x) > Math.abs(b.x) ? a : b);
        expect(roll.y - tip.y).toBeCloseTo(2);
      }
    }
    const mesh = buildMesh(plan, g.creases, 'comparison', g.folds);
    expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
    const { start } = dress(g.family, mesh, g.form, g.waist);
    expect(start.every(Number.isFinite)).toBe(true);
    expect(neckPoints(mesh, g.form).targets.every(Number.isFinite)).toBe(true);
    // A split raglan's front and back halves meet along the outside
    // of the shoulder. A quarter turn here traps the sleeve behind the back.
    if (mesh.seams.some(s => s.join === 'collar' && s.b === 'undersleeve')) {
      for (const suffix of ['', ' mirrored']) {
        const meanX = (join: string) => {
          const run = mesh.seams.find(s => s.join === join && s.a === 'topsleeve' + suffix)!;
          return run.pairs.reduce((sum, [v]) => sum + Math.abs(start[3*v]!), 0) / run.pairs.length;
        };
        expect(meanX('hindarmSeam')).toBeGreaterThan(meanX('forearmSeam'));
      }
    }
    torsoSupport(mesh, g.form, start, true);
  },
  30000,
);

it.each([
  'cpg-raglan-overcoat',
  'cpg-three-piece-raglan-sleeve',
  'cpg-two-piece-raglan-sleeve',
  'cpg-deep-scye-raglan',
  'cpg-pivot-raglan-sleeve',
])('runs the %s sleeve through to the neck', key => {
  const { seams } = drapeGarment(key).plan;
  expect(seams.some(s => s.join === 'shoulderSeam')).toBe(false);
  for (const side of ['', ' mirrored']) {
    const horns = seams.filter(s => s.join === 'collar' && s.a === 'collar' + side && s.b.includes('sleeve'));
    expect(horns).toHaveLength(2);
    expect(horns[0]!.pairs.at(-1)![0]).toBe(horns[1]!.pairs[0]![0]);
    const top = 'topsleeve' + side;
    // Diagram 38's seam from crown to neck is a dart in the joined
    // upper panel. Sewing it twice also distorts the cloth alignment.
    if (key === 'cpg-raglan-overcoat' || key === 'cpg-three-piece-raglan-sleeve') {
      expect(seams.filter(s => s.a === top && s.b === top).map(s => s.join)).toEqual(['dart']);
    }
  }
});

it.each([
  'cpg-overcoat-sleeve', 'cpg-block-overcoat', 'cpg-db-chesterfield', 'cpg-db-ulster',
  'cpg-guards-coat', 'cpg-corpulent-chesterfield', 'cpg-army-greatcoat',
  'cpg-naval-greatcoat', 'cpg-raf-greatcoat',
])('sets the Diagram 34 sleeve with a net wrist and matched elbows on %s', (key) => {
  const { plan } = drapeGarment(key);
  for (const join of ['forearmSeam', 'hindarmSeam']) {
    const seams = plan.seams.filter(s => s.join === join);
    expect(seams).toHaveLength(2);
    for (const seam of seams) expect(seam.marks).toHaveLength(1);
  }
  const scye = plan.seams.filter(s => s.join === 'armhole' && !s.a.includes('mirrored'));
  expect(scye).toHaveLength(4);
  // Keep the fullness above the pitches on every set-in coat.
  for (const seam of scye.filter(s => s.b === 'undersleeve')) {
    const walk = (label: string, side: 0 | 1) => {
      const points = plan.panels.find(p => p.label === label)!.points;
      return seam.pairs.slice(1).reduce((sum, pair, i) => {
        const a = points[seam.pairs[i]![side]]!, b = points[pair[side]]!;
        return sum + Math.hypot(b.x - a.x, b.y - a.y);
      }, 0);
    };
    expect(Math.abs(walk(seam.a, 0) - walk(seam.b, 1))).toBeLessThan(1 / 16);
  }
  const circumference = scye.reduce((n, seam) => n + seam.lengthA, 0);
  const crown = plan.panels.find(p => p.label === 'topsleeve')!.drafted!;
  expect(Math.min(...crown.map(p => p.cut.y))).toBeCloseTo(-circumference / 12, 5);
  for (const label of ['topsleeve', 'undersleeve']) {
    const panel = plan.panels.find(p => p.label === label)!;
    const a = panel.drafted![2]!, b = panel.drafted![3]!;
    for (const q of panel.points.slice(a.index, b.index + 1)) {
      const area = (q.y - a.cut.y) * (b.cut.x - a.cut.x) - (q.x - a.cut.x) * (b.cut.y - a.cut.y);
      expect(area).toBeCloseTo(0, 5);
    }
  }
});

it('sets the Diagram 34 sleeve at both Chesterfield pitches with the fullness above them', () => {
  const { panels, seams } = drapeGarment('cpg-db-chesterfield').plan;
  for (const suffix of ['', ' mirrored']) {
    let crownEase = 0;
    for (const part of ['forepart', 'back']) {
      const front = part === 'forepart';
      const a = part + suffix;
      const points = panels.find(p => p.label === a)!.points;
      for (const top of [true, false]) {
        const b = (top ? 'topsleeve' : 'undersleeve') + suffix;
        const { pairs } = seams.find(s => s.join === 'armhole' && s.a === a && s.b === b)!;
        const pitch = points[pairs[front === top ? 0 : pairs.length - 1]![0]]!;
        // One seam in from the drafted pitch.
        expect(Math.hypot(Math.abs(pitch.x) - (front ? 14.125 : 9), pitch.y - (front ? 9.5 : 4.75))).toBeCloseTo(0.25, 2);
        const walk = (label: string, side: 0 | 1) => {
          const ps = panels.find(p => p.label === label)!.points;
          return pairs.slice(1).reduce((sum, pair, i) => {
            const from = ps[pairs[i]![side]]!, to = ps[pair[side]]!;
            return sum + Math.hypot(to.x - from.x, to.y - from.y);
          }, 0);
        };
        const ease = walk(b, 1) - walk(a, 0);
        if (top) crownEase += ease;
        else expect(Math.abs(ease)).toBeLessThan(1 / 32);
      }
    }
    expect(Math.abs(crownEase - 2)).toBeLessThan(1 / 8);
  }
});

it('sews both Chesterfield collar falls from the notch through 47 and 51 to the roll', () => {
  const { plan } = drapeGarment('cpg-db-chesterfield');
  for (const side of ['', ' mirrored']) {
    const front = plan.panels.find(p => p.label === 'forepart' + side)!;
    const join = (name: string) => plan.seams.find(s => s.join === name && s.a === 'collar' + side && s.b === front.label)!;
    const gorge = join('gorge').pairs;
    expect(gorge.at(-1)).toEqual(join('collar').pairs.at(-1));
    const a = front.points[gorge[0]![1]]!, b = front.points[gorge.at(-1)![1]]!;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2);
  }
});

it('continues the Chesterfield collar along both peaks without sewing the tips down', () => {
  const { plan } = drapeGarment('cpg-db-chesterfield');
  for (const side of ['', ' mirrored']) {
    const runs = plan.seams.filter(s => s.join === 'gorge' && s.a === 'collar' + side);
    expect(runs).toHaveLength(2);
    const [inner, outer] = runs;
    expect(outer!.pairs.at(-1)).toEqual(inner!.pairs[0]);
    const ps = plan.panels.find(p => p.label === 'forepart' + side)!.points;
    const a = ps[outer!.pairs[0]![1]]!, b = ps[outer!.pairs.at(-1)![1]]!;
    expect(outer!.lengthA).toBeCloseTo(outer!.lengthB, 5);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(outer!.lengthB, 1);
    expect(outer!.lengthB).toBeCloseTo(1.375, 1);
  }
});

it('sizes the fronts of civilian and service overcoats at 40 ligne, including sleeve previews', () => {
  const keys = [...CPG_OVERCOATS.map(m => m.key), 'cpg-naval-greatcoat',
    'cpg-army-greatcoat', 'cpg-raf-greatcoat', 'mtoc-db-overcoat'];
  for (const key of keys) expect(drapeGarment(key).frontButtonDiameter, key).toBe(1);
  expect(drapeGarment('cpg-raf-service-jacket').frontButtonDiameter).toBeUndefined();
});
