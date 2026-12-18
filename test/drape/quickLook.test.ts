import { it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { drapeUSDZ } from '../../src/drape/quickLook';

const surface = {
  positions: Float32Array.of(0,0,0, 1,0,0, 0,1,0, 0,0,1, 999,999,999),
  faces: Uint32Array.of(0,1,2),
  extraFaces: Uint32Array.of(1,2,3),
  colours: new Float32Array(15),
};

it('packages an aligned uncompressed stage in inches, with visible faces and seam strips', async () => {
  const blob = drapeUSDZ([{ surface, fabric: { colour: '#ff0000' } }]);
  expect(blob.type).toBe('model/vnd.usdz+zip');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  expect(bytes[8]).toBe(0);
  expect(strFromU8(bytes.slice(64, 73))).toBe('#usda 1.0');
  const scene = strFromU8(unzipSync(bytes)['drape.usda']!);
  expect(scene).toContain('metersPerUnit = 0.0254');
  expect(scene).toContain('faceVertexIndices = [0,1,2,1,2,3]');
  expect(scene).toContain('inputs:diffuseColor = (1.00000,0.00000,0.00000)');
  expect(scene).not.toContain('999.00000');
});

it('rejects empty or non-finite snapshots', () => {
  expect(() => drapeUSDZ([])).toThrow(/Show/);
  expect(() => drapeUSDZ([{ surface: { ...surface, positions: Float32Array.of(NaN) } }])).toThrow(/Reset/);
});

it.each([0, 1])('exports the exterior and reverse of a cloth panel with turn flag %i', async turned => {
  // The outside is +Z. The viewer's unturned panel faces inward.
  const cloth = {
    ...surface,
    faces: Uint32Array.from(turned ? [0,1,2] : [0,2,1]),
    extraFaces: new Uint32Array(),
    insideOut: new Uint8Array(5).fill(turned),
  };
  const blob = drapeUSDZ([{ surface: cloth }]);
  const scene = strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))['drape.usda']!);
  expect(scene).toContain('points = [(0.00000,0.00000,0.00000),(1.00000,0.00000,0.00000),(0.00000,1.00000,0.00000)');
  expect(scene).toContain('faceVertexIndices = [0,1,2,3,5,4]');
  expect(scene).toContain('normals = [(0.00000,0.00000,1.00000)');
  expect(scene).toContain('(0.00000,0.00000,-1.00000)]');
  expect(scene).toContain('doubleSided = false');
});

it('exports glossy shoe uppers with low roughness', async () => {
  const blob = drapeUSDZ([{ surface: { ...surface, gloss: new Float32Array(5).fill(.9) } }]);
  const scene = strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))['drape.usda']!);
  expect(scene).toContain('inputs:roughness = 0.10');
});

it('keeps a lining back separate from the selected cloth', async () => {
  const cloth = { ...surface, tailoring: Float32Array.of(0, 2, 2, 2, 0) };
  const blob = drapeUSDZ([{ surface: cloth, fabric: { colour: '#ff0000' } }]);
  const scene = strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))['drape.usda']!);
  expect(scene).toContain('inputs:diffuseColor = (1.00000,0.00000,0.00000)');
  expect(scene).toContain('inputs:roughness = 0.45');
  expect(scene.match(/def Mesh/g)).toHaveLength(2);
});
