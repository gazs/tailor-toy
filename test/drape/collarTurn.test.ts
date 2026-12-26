import { expect, it } from 'vitest';
import { collarPattern, fitCollar } from '../../src/drape/automaticCollar';
import { dress, IN, jacketLayers, turnFolds } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { garmentMesh } from '../../src/drape/garmentCache';
import { clothLayout } from '../../src/drape/onTheCloth';

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Edges of the stand that pass through the fall. */
function cuts(faces: Uint32Array, layer: Int8Array, p: ArrayLike<number>) {
  const at = (v: number): V => [p[3 * v]!, p[3 * v + 1]!, p[3 * v + 2]!];
  const stand: number[][] = [], fall: number[][] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const f = [...faces.subarray(i, i + 3)], plies = f.map((v) => layer[v]!);
    if (plies.some((x) => x > 0) && plies.every((x) => x >= 0)) fall.push(f);
    if (plies.some((x) => x < 0) && plies.every((x) => x <= 0)) stand.push(f);
  }
  let count = 0;
  for (const s of stand) for (let j = 0; j < 3; j++) {
    const i = s[j]!, k = s[(j + 1) % 3]!, o = at(i), d = sub(at(k), o);
    if (fall.some(([a, b, c]) => {
      if ([a, b, c].some((v) => v === i || v === k)) return false;
      const e = sub(at(b!), at(a!)), f = sub(at(c!), at(a!)), h = cross(d, f), det = dot(e, h);
      if (Math.abs(det) < 1e-15) return false;
      const q = sub(o, at(a!)), r = cross(q, e), u = dot(q, h) / det, v = dot(d, r) / det, t = dot(f, r) / det;
      return u > 0 && v > 0 && u + v < 1 && t > 0 && t < 1;
    })) count++;
  }
  return count;
}

it.each(['mtoc-lounge-jacket', 'mtoc-reefer-jacket', 'tc-db-reefer-jacket', 'first-course-lounge-jacket',
  'muller-roll-collar-jacket-sleeved', 'lab-lounge-jacket', 'srjm-jacket', 'cpg-blouse-jacket', 'cpg-split-sac-overcoat', 'cpg-deep-scye-raglan',
  'cpg-raf-greatcoat', 'cpg-mess-jacket'])('%s stands its collar up and lays the fall outside it', (key) => {
  const g = drapeGarment(key);
  const { mesh } = garmentMesh(g, true, 0.5);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const jacket = jacketLayers(mesh), layer = jacket.collarLayer!;
  const neck = mesh.seams.filter((s) => s.join === 'collar').flatMap((s) => s.pairs.map(([v]) => v));
  const level = neck.reduce((y, v) => y + start[3 * v + 1]!, 0) / neck.length;
  // A stand that has sunk under its fall, as sewing can leave it.
  layer.forEach((ply, v) => { if (ply && !neck.includes(v)) start[3 * v + 1] = level + (start[3 * v + 1]! - level) / 4; });
  turnFolds(mesh, g.form, start);
  expect(cuts(mesh.faces, layer, start)).toBeLessThan(3);

  const top = cutTopcollar(mesh, jacket.faced!, clothLayout(mesh, g.grain, 1, g.waist, g.sleeveMatch).uv)!;
  const pose = Float32Array.from(start, (x) => x * IN);
  const { positions } = fitCollar(mesh, layer, collarPattern(mesh, layer, top)!, pose);
  expect(cuts(mesh.faces, layer, positions)).toBe(0);
}, 30000);
