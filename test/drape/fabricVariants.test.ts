import { expect, it, vi } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { clothChoices, FABRICS } from '../../src/drape/fabrics';
import { drapeUSDZ } from '../../src/drape/quickLook';

vi.mock('../../src/drape/fabricTile', () => ({
  SWATCH_INCHES: 3,
  fabricPNG: () => Uint8Array.of(1, 2, 3),
}));

it('shares swatches while each garment keeps its own selection and binding', async () => {
  const surface = {
    positions: Float32Array.of(0,0,0, 3,0,0, 0,3,0),
    faces: Uint32Array.of(0,1,2),
    colours: new Float32Array(9),
    flat: Float32Array.of(0,0, 3,0, 0,3),
  };
  const model = drapeUSDZ([
    { surface, fabric: FABRICS.chalk!.fabric },
    { surface, fabric: FABRICS.flannel!.fabric },
  ]);
  const files = unzipSync(new Uint8Array(await model.arrayBuffer()));
  const scene = strFromU8(files['drape.usda']!);
  expect(scene).toContain('string Fabric1 = "ChalkStripe"');
  expect(scene).toContain('string Fabric2 = "Flannel"');
  expect(scene.match(/def Mesh/g)).toHaveLength(2);
  expect(scene.match(/primvars:st = \[\(0.000000,0.000000\),\(1.000000,0.000000\)/g)).toHaveLength(2);
  expect(Object.keys(files)).toHaveLength(1 + clothChoices.length);
  for (const [name] of clothChoices) {
    expect(files[name + '.png']).toBeDefined();
    expect(scene.split('rel material:binding = </Drape/' + name + '>')).toHaveLength(3);
  }
});
