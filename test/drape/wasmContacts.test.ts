import { expect, it } from 'vitest';
import { CONTACT_STRIDE, wasmFactor } from '../../src/drape/wasmFactor';
import { wasmContacts } from '../../src/drape/wasmContacts';

it('grows the buffer for a dense stack and preserves face and vertex order on reuse', () => {
  const layers = 24, n = 3 * layers;
  const faces = Uint32Array.from({ length: n }, (_, i) => i);
  const near = Array.from(faces, v => new Set([v]));
  const search = wasmContacts({ faces, panelOf: new Uint16Array(n) }, near, 9, 0.02, 0.003, 0.001);
  const p = new Float64Array(3 * n);
  for (let i = 0; i < layers; i++) {
    const z = i / 4096;
    p.set([0, 0, z, 1 / 64, 0, z, 0, 1 / 64, z], 9 * i);
  }
  for (let pass = 0; pass < 2; pass++) {
    const contacts = search(p, false)!;
    expect(contacts).toHaveLength(n * (layers - 1) * CONTACT_STRIDE);
    // Each record holds vertex, face, gap, two weights and the normal.
    expect([...contacts.slice(0, CONTACT_STRIDE)]).toEqual([n - 1, 0, 0.003, 0, 1, 0, 0, 1]);
    expect(contacts.at(-CONTACT_STRIDE)).toBe(0);
    expect(contacts.at(1 - CONTACT_STRIDE)).toBe(layers - 1);
  }
});

it('applies collar, pleat and front ordering rules on either side of the turn', () => {
  const mesh = {
    faces: Uint32Array.of(0, 1, 2), panelOf: Uint16Array.of(0, 0, 0, 0, 0, 1),
    collarLayer: Int8Array.of(-1, -1, -1, 1, 0, 0),
    pleatOf: Uint8Array.of(1, 1, 1, 0, 1, 0),
    frontLayer: Uint8Array.of(2, 2, 2, 0, 3, 1),
  };
  const near = Array.from(mesh.panelOf, (_, i) => new Set([i]));
  near[3]!.add(0);
  const search = wasmContacts(mesh, near, 5, 0.02, 0.003, 0.001);
  const p = Float64Array.of(0, 0, 0, 0.01, 0, 0, 0, 0.01, 0,
    0.002, 0.002, 0, 0.002, 0.002, -0.001, 0.002, 0.002, 0.001);
  function pairs(turned: boolean, ordered = true) {
    const data = search(p, turned, ordered)!;
    const result = [];
    for (let i = 0; i < data.length; i += CONTACT_STRIDE) result.push([data[i], data[i + 2], data[i + 7]]);
    return result;
  }
  expect(pairs(false)).toEqual([[4, 0.002, -1], [5, 0.003, -1]]);
  expect(pairs(true)).toEqual([[4, 0.002, 1], [5, 0.003, -1], [3, 0.004, -1]]);
  // Once the folds are laid each front keeps the side it is on.
  expect(pairs(true, false).find(([v]) => v === 5)).toEqual([5, 0.003, 1]);
});

it.each([1, 9])('accumulates %i packed contacts without touching the factor in gradient mode', count => {
  // Reversed diagonal order makes a vertex index different from its matrix slot.
  const { assembly: a, values } = wasmFactor(Uint32Array.of(0, 1, 2, 3, 4),
    Uint32Array.of(0, 1, 2, 3), new Uint32Array(4), 0, 1);
  a.faces.set([0, 1, 2]);
  a.diagonal.set([27, 18, 9, 0]);
  a.contactStiffness[3] = 8;
  const records = new Float64Array(count * CONTACT_STRIDE);
  for (let i = 0; i < count; ++i) records.set([3, 0, 0.5, 0.25, 0.25, 0, 0, 1], i * CONTACT_STRIDE);
  const data = a.stageContacts(records);
  values.fill(1);
  a.grad.fill(2);
  expect(a.contact(data, false, false)).toBe(count);
  expect(a.grad.every(x => x === 2)).toBe(true);
  expect(a.contact(data, true, false)).toBe(count);
  expect(values.every(x => x === 1)).toBe(true);
  const gradient = [2, 2, 2 + 2 * count, 2, 2, 2 + count, 2, 2, 2 + count, 2, 2, 2 - 4 * count];
  expect([...a.grad]).toEqual(gradient);
  a.grad.fill(2);
  expect(a.contact(data, true, true)).toBe(count);
  expect([...a.grad]).toEqual(gradient);
  expect([...values.filter((_, i) => i % 9 === 8)]).toEqual([8, 0.5, 0.5, 2].map(k => 1 + k * count));
  a.positions[11] = 1;
  expect(a.contact(data, true, true)).toBe(0);
  expect([...a.grad]).toEqual(gradient);
});

it('carries fractional energy across batches and resets it for each trial', () => {
  const { assembly: a } = wasmFactor(Uint32Array.of(0, 1, 2, 3, 4),
    Uint32Array.of(0, 1, 2, 3), new Uint32Array(4), 0, 1);
  a.faces.set([0, 1, 2]);
  a.contactStiffness[3] = 2;
  // Four contacts per batch, then one more. The first sum is less than one.
  const records = new Float64Array(5 * CONTACT_STRIDE);
  for (let i = 0; i < 5; i++) records.set([3, 0, 0.002, 0.25, 0.25, 0, 0, 1], i * CONTACT_STRIDE);
  const contacts = a.stageContacts(records);
  expect(a.contact(contacts, false, false)).toBeCloseTo(5 * 0.002 ** 2, 16);
  a.positions[11] = 0.001;
  expect(a.contact(contacts, false, false)).toBeCloseTo(5 * 0.001 ** 2, 16);
});
