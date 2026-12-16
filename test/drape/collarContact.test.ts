import { expect, it } from 'vitest';
import { collarContact, edgeContact, type Contact } from '../../src/drape/collarContact';

// The collar spans the shoulder with a 1 mm gap. All four endpoints
// are more than a cloth thickness away from the other edge.
const p = Float64Array.of(-0.01, 0, 0.001, 0.01, 0, 0.001, 0, -0.015, 0, 0, 0.005, 0);
it('resolves an interior crossing between the collar and shoulder samples', () => {
  const hit = edgeContact(p, 0, 1, 2, 3, 0.003)!;
  expect(hit.edgeFraction).toBeCloseTo(0.5);
  expect(hit.w[2]).toBeCloseTo(0.75);
  expect(hit.n[2]).toBeCloseTo(1);
  const weights = [1 - hit.edgeFraction!, ...hit.w.map(w => -w)];
  expect(weights.reduce((sum, w) => sum + w, 0)).toBeCloseTo(0);
  expect(weights.reduce((sum, w, i) => sum + w * p[3*i + 2]!, 0) - hit.gap).toBeCloseTo(-0.002);
  expect(edgeContact(p, 1, 0, 3, 2, 0.003)!.n[2]).toBeCloseTo(1);
});

it('checks each fall edge just once and skips the stand, distant and parallel edges', () => {
  const faces = Uint32Array.of(0, 1, 4, 1, 0, 5, 2, 3, 6);
  const layers = Int8Array.of(2, 2, 0, 0, 0, 0, 0);
  const hits: Contact[] = [];
  collarContact(faces, layers, [2, 3], 0.003)(p, hits);
  expect(hits).toHaveLength(1);
  layers[0] = -2;
  collarContact(faces, layers, [2, 3], 0.003)(p, hits);
  expect(hits).toHaveLength(1);
  expect(edgeContact(p, 0, 1, 0, 1, 0.003)).toBeUndefined();
  const far = p.slice();
  far[2] = far[5] = 0.05;
  expect(edgeContact(far, 0, 1, 2, 3, 0.003)).toBeUndefined();
});
