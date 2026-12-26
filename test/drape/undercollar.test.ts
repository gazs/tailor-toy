import { jacketLayers } from '../../src/drape/dress';
import { draftVincentJacketPieces } from '../../src/draft/vincent/loungeJacketPieces';
import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { pressFall, undercollarGrain, undercollarRoll, softenStand, easeLoungeCollar } from '../../src/drape/undercollar';

function cut(key: string) {
  const g = drapeGarment(key);
  return buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
}

it('fits the Vincent collar to the inset neck and gorge, leaving the lapel step net', () => {
  const { rings, points } = draftVincentJacketPieces();
  const [step, gorge] = rings.forepart!.stretches.slice(-2);
  expect(step!.by).toBe(0);
  const notch = step!.segments.at(-1)!.to;
  expect(notch.x).toBeCloseTo(points.NP.x, 5);
  expect(notch.y).toBeCloseTo(-points.NP.y, 5);
  expect(gorge!.by).toBe(0.25);
  expect(rings.back!.stretches[0]!.by).toBe(0.25);

  const { plan } = drapeGarment('vincent-lounge-jacket');
  for (const [panel, length] of [['back', 2.345], ['forepart', 6.135]] as const) {
    const seam = plan.seams.find(s => s.join === 'collar' && s.b === panel)!;
    expect(seam.lengthB).toBeCloseTo(length, 2);
    expect(seam.lengthA).toBeCloseTo(seam.lengthB, 3);
  }
});

it.each(['mtoc-lounge-jacket', 'mtoc-shawl-dinner-jacket', 'lab-lounge-jacket',
  'tc-db-reefer-jacket', 'muller-two-button-jacket-sleeved', 'cpg-sb-jacket',
  'cpg-db-ulster', 'cpg-blouse-jacket'])('%s cuts only the paired undercollar on bias', key => {
  const mesh = cut(key);
  const axes = undercollarGrain(mesh, key)!;
  const seam = mesh.seams.find(s => s.a === 'collar' && s.join === 'centreBackSeam')!;
  for (const side of [0, 1] as const) {
    const a = seam.pairs[0]![side], b = seam.pairs.at(-1)![side];
    const [c, s] = axes[mesh.panelOf[a]!]!;
    const x = mesh.rest[2*b]! - mesh.rest[2*a]!;
    const y = mesh.rest[2*b+1]! - mesh.rest[2*a+1]!;
    expect(c*x - s*y).toBeCloseTo(Math.hypot(x,y) / Math.SQRT2, 7);
    expect(s*x + c*y).toBeCloseTo((side ? -1 : 1) * (c*x - s*y), 7);
  }
  mesh.panels.forEach((label, i) => {
    if (!label.includes('collar')) expect(axes[i]).toEqual([1, 0]);
  });
});

it.each(['muller-basic-shirt', 'mtoc2-naval-cape', 'muller-roll-collar-jacket-sleeved'])(
  '%s has no separate sewn undercollar mesh', key => {
    expect(undercollarGrain(cut(key), key)).toBeUndefined();
  });

it.each(['mtoc-lounge-jacket','cpg-sb-jacket','lab-lounge-jacket'])(
  '%s allows the fall to open at the shoulder without moving the neckline', key => {
    const mesh = cut(key);
    const original = mesh.rest.slice();
    const stitches = mesh.seams.map(s => s.pairs.map(pair => [...pair]));
    const radius = drapeGarment(key).form.levels.nape.girth / (2 * Math.PI);
    const roll = undercollarRoll(mesh, radius)!;
    expect(mesh.rest).toEqual(original);
    expect(mesh.seams.map(s => s.pairs)).toEqual(stitches);
    const profiles = ['collar','collar mirrored'].map(label => {
      const panel = mesh.panels.indexOf(label);
      const row = [...new Set(mesh.foldEdges.filter(([a]) => mesh.panelOf[a] === panel).flat())];
      const first = row[0]!, last = row.at(-1)!;
      expect(roll.angle[first]).toBeGreaterThan(roll.angle[last]!);
      expect(roll.stiffness[first]).toBeGreaterThan(roll.stiffness[last]!);
      expect(roll.stiffness[last]).toBeGreaterThan(0);
      const back = mesh.seams.find(s => s.a === label && s.join === 'collar' && s.b.startsWith('back'))!;
      const nape = back.pairs[0]![0], shoulder = back.pairs.at(-1)![0];
      expect(roll.stand[3*nape+2]).toBeCloseTo(0);
      expect(roll.stand[3*shoulder+2]).toBeGreaterThan(0);
      return row.map(v => [roll.angle[v], roll.stiffness[v]]);
    });
    expect(profiles[0]).toEqual(profiles[1]);
    expect(mesh.panelOf.every((panel,i) => mesh.panels[panel]!.includes('collar') ||
      (!roll.angle[i] && !roll.stiffness[i]))).toBe(true);
  },
);

it('leaves the original fold alone without a neck radius or matching roll lines', () => {
  const mesh = cut('mtoc-lounge-jacket');
  expect(undercollarRoll(mesh, 0)).toBeUndefined();
  const panel = mesh.panels.indexOf('collar mirrored');
  const foldEdges = mesh.foldEdges.filter(([v]) => mesh.panelOf[v] !== panel);
  expect(undercollarRoll({ ...mesh, foldEdges }, 2.5)).toBeUndefined();
});

it('softens both stands while retaining the fall and coat bending stiffness', () => {
  const mesh = cut('cpg-sb-jacket');
  const layer = jacketLayers(mesh).collarLayer!;
  const bend = new Float32Array(mesh.faces.length / 3).fill(60);
  softenStand(mesh, layer, bend);
  const changed = new Set<string>();
  const retained = new Set<string>();
  bend.forEach((value, t) => {
    const label = mesh.panels[mesh.panelOf[mesh.faces[3*t]!]!]!;
    if (value === 60) retained.add(label);
    else {
      expect(value).toBe(30);
      changed.add(label);
    }
  });
  expect(changed).toEqual(new Set(['collar', 'collar mirrored']));
  for (const label of changed) expect(retained.has(label)).toBe(true);
});

it('lets both LAB stands give while retaining the fall support and all stitches', () => {
  const mesh = cut('lab-lounge-jacket');
  const memory = mesh.rest.slice();
  const seams = mesh.seams.map(s => s.pairs.map(pair => [...pair]));
  const stiffness = new Float32Array(mesh.faces.length / 3).fill(1);
  const bending = new Float32Array(stiffness.length).fill(60);
  const layer = jacketLayers(mesh).collarLayer!;
  softenStand(mesh, layer, bending);
  easeLoungeCollar(mesh, layer, stiffness, bending);
  const stands = new Set<string>(), falls = new Set<string>();
  stiffness.forEach((value, t) => {
    const panel = mesh.panels[mesh.panelOf[mesh.faces[3*t]!]!]!;
    if (value === 1 && bending[t] === 60) return;
    if (bending[t] === 60) {
      falls.add(panel);
      expect(value).toBeCloseTo(0.08);
    } else {
      stands.add(panel);
      expect(value).toBeCloseTo(0.04);
      expect(bending[t]).toBe(24);
    }
  });
  expect(stands).toEqual(new Set(['collar', 'collar mirrored']));
  expect(falls).toEqual(stands);
  expect(mesh.rest).toEqual(memory);
  expect(mesh.seams.map(s => s.pairs)).toEqual(seams);
});

it('releases the LAB roll gradually towards each lapel', () => {
  const mesh = cut('lab-lounge-jacket');
  const roll = undercollarRoll(mesh, 2.5, true)!;
  for (const name of ['collar', 'collar mirrored']) {
    const row = mesh.foldEdges.filter(([a]) => mesh.panels[mesh.panelOf[a]!] === name);
    const first = row[0]![0], last = row.at(-1)![1];
    expect(roll.angle[first]! * 180 / Math.PI).toBeCloseTo(158);
    expect(roll.angle[last]! * 180 / Math.PI).toBeCloseTo(113);
    expect(roll.stiffness[first]).toBeCloseTo(60);
    expect(roll.stiffness[last]).toBeCloseTo(3);
    for (const [a,b] of row) expect(roll.stiffness[b]).toBeLessThanOrEqual(roll.stiffness[a]!);
  }
});

it('presses both LAB falls without reshaping the stand or the roll', () => {
  const mesh = cut('lab-lounge-jacket');
  const jacket = jacketLayers(mesh);
  const layer = jacket.collarLayer!, pad = jacket.paddedShape!;
  const before = pad.slice(), take = new Float32Array(mesh.faces.length);
  const bending = new Float32Array(mesh.faces.length/3).fill(60);
  pressFall(mesh, layer, pad, take, bending);
  const changed = new Set<string>();
  for (let v = 0; v < layer.length; v++) {
    if (pad[3*v+2] === before[3*v+2]) continue;
    expect(layer[v]).toBeGreaterThan(0);
    changed.add(mesh.panels[mesh.panelOf[v]!]!);
  }
  expect(changed).toEqual(new Set(['collar', 'collar mirrored']));
  expect(bending.some(b => b < 60)).toBe(true);
  for (let t = 0; t < bending.length; t++) {
    if (bending[t] === 60 && !take[3*t] && !take[3*t+1] && !take[3*t+2]) continue;
    const [a,b,c] = mesh.faces.slice(3*t, 3*t+3);
    expect(layer[a!]! + layer[b!]! + layer[c!]!).toBeGreaterThan(0);
    expect(bending[t]).toBeGreaterThan(0);
  }
});
