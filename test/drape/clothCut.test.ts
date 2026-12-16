import { expect, it } from 'vitest';
import { cutCloth, type ClothPose } from '../../src/drape/clothCut';

function sheet(): ClothPose {
  const rest = new Float64Array(98);
  const triangles: number[] = [];
  for (let i = 0; i < 49; i++) {
    rest.set([i%7, Math.floor(i/7)], 2*i);
    if (i < 42 && i%7 < 6) triangles.push(i,i+1,i+8, i,i+8,i+7);
  }
  return {
    mesh: {
      rest, faces: Uint32Array.from(triangles), panelOf: new Uint16Array(49),
      panels: ['front'], seams: [], braces: [], creaseEdges: [], foldEdges: [],
      foldSides: new Int8Array(), pleats: {}, folds: {}, missing: {},
    },
    positions: Float32Array.from({length: 147}, (_,i) => i/10),
  };
}

it('opens two lips with shared tips and unchanged triangle shapes and draped positions', () => {
  const original = sheet();
  for (const [a,b] of [[22,26],[26,22],[8,40],[10,38]] as const) {
    const {mesh, positions} = cutCloth(original,a,b);
    expect(mesh.panelOf.length).toBe(52);
    expect(mesh.faces).toHaveLength(original.mesh.faces.length);
    const edges = new Map<string,number>();
    mesh.faces.forEach((v,i) => {
      const w = mesh.faces[i-i%3+(i+1)%3]!;
      const id = [v,w].sort().join(',');
      edges.set(id,(edges.get(id) ?? 0)+1);
      const source = original.mesh.faces[i]!;
      expect(mesh.rest.slice(2*v,2*v+2)).toEqual(original.mesh.rest.slice(2*source,2*source+2));
      expect(positions.slice(3*v,3*v+3)).toEqual(original.positions.slice(3*source,3*source+3));
      if (source === a || source === b) expect(v).toBe(source);
    });
    expect([...edges.values()].filter(count => count === 1)).toHaveLength(24+8);
    expect(Math.max(...edges.values())).toBe(2);
  }
  expect(original.mesh.faces).toEqual(sheet().mesh.faces);
});

it('keeps cuts on one panel and refuses cuts with no free interior', () => {
  const original = sheet();
  expect(() => cutCloth(original,22,23)).toThrow(/longer/);
  original.mesh.panelOf[26] = 1;
  expect(() => cutCloth(original,22,26)).toThrow(/same panel/);
  expect(() => cutCloth(original,8,12,[2,9,16,23,30,37,44])).toThrow(/clear/);
});
