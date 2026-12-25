import { expect, it, vi } from 'vitest';
import { createNewtonDrape, newtonInWorker, NewtonMatrixCache, NEWTON_SCHEDULE, type FromWorker } from '../../src/drape/newton';

const setup = {
  rest: Float64Array.of(0, 0, .02, 0, 0, .02, .02, .02),
  start: Float32Array.of(0, .01, 0, .02, .01, 0, 0, .01, .02, .02, .015, .02),
  faces: Uint32Array.of(0, 1, 2, 2, 1, 3),
  panelOf: new Uint16Array(4),
  stitches: [], pins: [0, 1], creaseEdges: [], distance: (_: number, y: number) => y,
};
const cloth = { density: .3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 20000 };

it('reuses only released matrices with matching topology and fresh coefficients', async () => {
  const cache = new NewtonMatrixCache();
  const make = (mu: number, faces = setup.faces.slice()) =>
    createNewtonDrape({ ...setup, faces }, { ...cloth, mu }, NEWTON_SCHEDULE, undefined, undefined, cache);
  const a = make(30);
  a.step();
  const concurrent = make(30);
  expect(concurrent.diagnostics().reusedMatrix).toBe(false);
  a.destroy();
  const b = make(80);
  expect(b.diagnostics()).toMatchObject({ reusedMatrix: true, factorisations: 0 });
  expect(() => a.step()).toThrow(/destroyed/);
  a.destroy();
  const fresh = make(80);
  expect(fresh.diagnostics().reusedMatrix).toBe(false);
  for (let i = 0; i < 5; i++) {
    b.step();
    fresh.step();
    expect(await b.positions()).toEqual(await fresh.positions());
  }
  b.destroy();
  const full = make(80);
  expect(full.diagnostics().reusedMatrix).toBe(true);
  full.destroy();
  const flipped = make(80, Uint32Array.of(0, 1, 3, 0, 3, 2));
  expect(flipped.diagnostics().reusedMatrix).toBe(false);
  for (const d of [concurrent, fresh, flipped]) d.destroy();
});

it('hands an idle worker to a synchronous reset and cancels busy workers', async () => {
  const workers: FakeWorker[] = [];
  class FakeWorker {
    constructor() { workers.push(this); }
    onmessage?: (e: { data: FromWorker }) => void;
    postMessage = vi.fn();
    terminate = vi.fn();
    ready() { this.onmessage!({ data: { type: 'ready' } }); }
  }
  vi.stubGlobal('Worker', FakeWorker);
  try {
    const make = () => newtonInWorker(1, 'test', setup, cloth, NEWTON_SCHEDULE, vi.fn());
    const a = make();
    workers[0]!.ready();
    const result = a.stepAndPositions();
    expect(workers[0]!.postMessage.mock.calls.map(([m]) => m.type)).toEqual(['init', 'stepAndPositions']);
    const diagnostics = { maxSpeed: 1, vtPairs: 2, eePairs: 0 };
    workers[0]!.onmessage!({ data: { type: 'positions', positions: setup.start, time: .2, diagnostics } });
    expect(await result).toBe(setup.start);
    expect(a.time).toBe(.2);
    expect(a.diagnostics()).toEqual(diagnostics);
    a.destroy();
    const b = make();
    expect(workers).toHaveLength(1);
    workers[0]!.ready();
    b.step();
    const answer = b.positions();
    b.destroy();
    await expect(answer).rejects.toThrow(/destroyed/);
    expect(workers[0]!.terminate).toHaveBeenCalledOnce();
    const c = make();
    workers[1]!.ready();
    c.destroy();
    await Promise.resolve();
    expect(workers[1]!.terminate).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each(['wasm', 'typescript'] as const)('retunes a dressed %s garment without replaying sewing', async factorBackend => {
  const garment = { ...setup, factorBackend, foldEdges: [[1, 2]] as const, facingFaces: Uint8Array.of(1, 0) };
  const next = { ...cloth, density: .5, bend: 4e-6, mu: 55, lm: 4500, threads: 1800 };
  const warm = createNewtonDrape(garment, cloth, NEWTON_SCHEDULE);
  const reference = createNewtonDrape(garment, next, NEWTON_SCHEDULE);
  expect(() => warm.adjustCloth(next)).toThrow(/dressed garment/);
  // Compare from exactly the same folded geometry, pin targets and schedule.
  for (const d of [warm, reference]) {
    for (let i = 0; i < 11; i++) d.step();
    d.turn!(setup.start, Int8Array.of(1));
    d.pin([0], setup.start.slice(0, 3), 300);
  }
  const time = warm.time;
  warm.adjustCloth(next);
  expect(warm.time).toBe(time);
  expect(await warm.positions()).toEqual(setup.start);
  for (let i = 0; i < 3; i++) {
    warm.step();
    reference.step();
    expect(await warm.positions()).toEqual(await reference.positions());
  }
  expect(await warm.positions()).not.toEqual(setup.start);
  warm.destroy();
  reference.destroy();
});

it.each(['wasm', 'typescript'] as const)('reuses a %s factor only while geometry and stiffness stay fixed', factorBackend => {
  const start = setup.start.slice();
  start[10] = start[1]!; // Flat at rest, with only gravity loading the pins.
  const garment = { ...setup, factorBackend, pins: [], start };
  const make = () => createNewtonDrape(garment, cloth, { sew: 0, release: 0.1 });
  const cached = make(), fresh = make();
  const vertices = [0, 1, 2, 3];
  const targets = start.slice();
  function advance(stiffness: number) {
    // Force a rebuild on the reference solver without changing its final pins.
    fresh.pin(vertices, targets, 0);
    for (const d of [cached, fresh]) {
      d.pin(vertices, targets, stiffness);
      d.step();
    }
    expect(cached.snapshot()).toEqual(fresh.snapshot());
    return cached.diagnostics().factorisations;
  }
  expect(advance(1000)).toBe(1);
  expect(cached.snapshot()).toEqual(start);
  targets[0] = 1e-6;
  expect(advance(1000)).toBe(1);
  expect(advance(2000)).toBe(2);
  targets[0] = 0.001;
  advance(2000);
  expect(cached.snapshot()).not.toEqual(start);
  expect(cached.diagnostics().factorisations).toBe(fresh.diagnostics().factorisations - 2);
  cached.destroy();
  fresh.destroy();
});

it('skips factorisation with an exactly zero force vector', () => {
  const s = 1 / 32;
  const d = createNewtonDrape({
    ...setup, pins: [], rest: Float64Array.of(0, 0, s, 0, 0, s),
    start: Float32Array.of(0, 1, 0, s, 1, 0, 0, 1, s),
    faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
  }, cloth, NEWTON_SCHEDULE);
  d.step();
  expect(d.diagnostics().factorisations).toBe(0);
  d.destroy();
});

it('does not share a matrix between quick and full solves of a canvassed front', () => {
  // The same faces, but only the full mesh couples the canvas hinge.
  const cache = new NewtonMatrixCache();
  for (const [quick, reused] of [[true, false], [false, false], [false, true], [true, false]] as const) {
    const d = createNewtonDrape({ ...setup, quick, faceBending: Float32Array.of(3, 5) },
      cloth, NEWTON_SCHEDULE, undefined, undefined, cache);
    expect(d.diagnostics().reusedMatrix).toBe(reused);
    d.destroy();
  }
});

it.each([
  ['wasm', true], ['typescript', true], ['wasm', false], ['typescript', false],
] as const)('refits %s from its current pose with fresh rest geometry (quick %s)', (factorBackend, quick) => {
  const altered = setup.rest.slice();
  altered[6] = .022;
  altered[7] = .019;
  for (const folded of [false, true]) {
    const cut = { ...setup, quick, factorBackend, faceBending: Float32Array.of(3, 5),
      facingFaces: Uint8Array.of(1, 0), foldEdges: folded ? [[1, 2] as const] : [] };
    const warm = createNewtonDrape(cut, cloth, NEWTON_SCHEDULE);
    const fresh = createNewtonDrape({ ...cut, rest: altered }, cloth, NEWTON_SCHEDULE);
    expect(() => warm.adjustPattern(altered)).toThrow(/dressed garment/);
    for (const d of [warm, fresh]) {
      for (let i = 0; i < 11; i++) d.step();
      // Give both cuts identical pose, folds, canvas stiffness and permanent pin.
      d.turn!(setup.start, Int8Array.of(1));
      d.pin([0], setup.start.slice(0, 3), 300);
    }
    const time = warm.time;
    const input = altered.slice();
    warm.adjustPattern(input);
    input.fill(0);
    expect(warm.time).toBe(time);
    expect(warm.snapshot()).toEqual(setup.start);
    expect(() => warm.adjustPattern(altered.slice(2))).toThrow(/coordinates/);
    expect(() => warm.adjustPattern(altered.map(() => NaN))).toThrow(/coordinates/);
    for (const x of [0, -.01]) {
      const invalid = altered.slice();
      invalid[2] = x;
      expect(() => warm.adjustPattern(invalid)).toThrow(/inverted/);
    }
    for (let i = 0; i < 4; i++) {
      warm.step();
      fresh.step();
      expect(warm.snapshot()).toEqual(fresh.snapshot());
    }
    expect(warm.snapshot()).not.toEqual(setup.start);
    warm.destroy();
    fresh.destroy();
  }
});

it('queues only the last valid pattern before a worker step and accounts for its acknowledgement', async () => {
  const messages: { type: string; rest?: Float64Array }[] = [];
  let reply: (data: FromWorker) => void;
  const terminate = vi.fn();
  vi.stubGlobal('Worker', class {
    onmessage?: (e: { data: FromWorker }) => void;
    constructor() { reply = data => this.onmessage!({ data }); }
    postMessage(m: { type: string }) { messages.push(m); }
    terminate = terminate;
  });
  try {
    const d = newtonInWorker(1, 'test', { ...setup }, cloth, NEWTON_SCHEDULE, vi.fn());
    reply!({ type: 'ready' });
    const fit = d.fitting;
    expect(() => fit.preview(setup.rest)).toThrow(/dressed garment/);
    const result = d.positions();
    const frame = { type: 'positions', positions: setup.start, time: 3, diagnostics: { maxSpeed: 0, vtPairs: 0, eePairs: 0 } } as const;
    reply!(frame);
    await result;
    const cut = fit.committed;
    cut[6] = .021;
    fit.preview(cut);
    cut[6] = .022;
    fit.preview(cut);
    expect(() => fit.preview(cut.fill(0))).toThrow(/inverted/);
    fit.commit();
    const next = d.stepAndPositions();
    expect(messages.map(m => m.type)).toEqual(['init', 'positions', 'adjustPattern', 'stepAndPositions']);
    expect(messages[2]!.rest![6]).toBe(.022);
    reply!({ type: 'ready' });
    reply!(frame);
    await next;
    d.destroy();
    expect(terminate).not.toHaveBeenCalled();
    expect(() => fit.undo()).toThrow(/closed/);
    await Promise.resolve();
    expect(terminate).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('wakes a settled garment on the new collision form without sewing again', () => {
  const d = createNewtonDrape({ ...setup }, cloth, NEWTON_SCHEDULE);
  expect(() => d.adjustForm(setup.distance)).toThrow(/dressed/);
  for (let i = 0; i < 15; i++) d.step();
  const before = d.snapshot(), time = d.time;
  d.adjustForm((_, y) => y - 0.003);
  expect(d.snapshot()).toEqual(before);
  d.step();
  expect(d.time).toBeGreaterThan(time);
  expect(d.snapshot()[1]!).toBeGreaterThan(before[1]! + 0.001);
  d.destroy();
});

it('resumes a fitting cut with gravity active and dressing guides released', async () => {
  const resumed = createNewtonDrape({ ...setup, alreadyDressed: true }, cloth, NEWTON_SCHEDULE);
  expect(resumed.time).toBeGreaterThanOrEqual(NEWTON_SCHEDULE.sew + 2 * NEWTON_SCHEDULE.release);
  resumed.step();
  expect((await resumed.positions()).every(Number.isFinite)).toBe(true);
  resumed.destroy();
});

it('recomputes a finite runaway step without advancing time or poisoning the next solve', () => {
  const cache = new NewtonMatrixCache();
  const acquire = vi.spyOn(cache, 'acquire');
  const input = { ...setup, quick: true, alreadyDressed: true };
  const frames: Float64Array[] = [];
  const live = createNewtonDrape(input, cloth, NEWTON_SCHEDULE, undefined, p => frames.push(p.slice()), cache);
  const reference = createNewtonDrape({ ...input, factorBackend: 'typescript' }, cloth, NEWTON_SCHEDULE);
  const matrix: ReturnType<NewtonMatrixCache['acquire']>['matrix'] = acquire.mock.results[0]!.value.matrix;
  // A faulty finite energy can pass the descent test even for a kilometre
  // displacement. Inject both faults before the trial is committed.
  vi.spyOn(matrix.assembly!, 'membrane').mockReturnValueOnce(1e45);
  const badSolve = vi.spyOn(matrix, 'solve').mockImplementationOnce((b: Float64Array) => b.map(x => Math.sign(x) * 4900));
  for (let i = 0; i < 5; i++) {
    live.step();
    reference.step();
    expect(live.time).toBe(reference.time);
    expect(live.snapshot()).toEqual(reference.snapshot());
    expect(live.diagnostics().maxSpeed).toBe(reference.diagnostics().maxSpeed);
  }
  expect(badSolve).toHaveBeenCalledOnce();
  expect(live.diagnostics().retriedStep).toBeDefined();
  expect(frames.length).toBeGreaterThan(0);
  expect(frames.every(p => p.every(x => Math.abs(x) < 1))).toBe(true);
  live.destroy();
  reference.destroy();
  const next = createNewtonDrape(input, cloth, NEWTON_SCHEDULE, undefined, undefined, cache);
  expect(next.diagnostics().reusedMatrix).toBe(false);
  next.destroy();
});

it('limits live corrections for one step and resumes normal solving on release', () => {
  const d = createNewtonDrape({ ...setup, alreadyDressed: true }, cloth, NEWTON_SCHEDULE);
  try {
    d.pin([3], Float32Array.of(.04, .04, .03), 300);
    d.step(true);
    expect(d.diagnostics().newtonIterations).toBe(1);
    expect(d.snapshot()).not.toEqual(setup.start);
    d.pin([3], new Float32Array(3), 0);
    d.step();
    expect(d.diagnostics().newtonIterations).toBeGreaterThan(1);
    expect(d.snapshot().every(Number.isFinite)).toBe(true);
  } finally {
    d.destroy();
  }
});

it('presses a coat into the shape it stands in, up to 1% of stretch', () => {
  // A right-angled face skewed 2° and stretched 5% down the warp, falling free of the form.
  const skew = Math.sin(2 * Math.PI / 180) * .02;
  const settle = (extra: object) => {
    const d = createNewtonDrape({
      ...setup, rest: Float64Array.of(0, 0, .02, 0, 0, .02), faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      start: Float32Array.of(0, 1, 0, .02, 1, 0, skew, 1.021, 0), pins: [], distance: () => 1, alreadyDressed: true, ...extra,
    }, cloth, NEWTON_SCHEDULE);
    for (let i = 0; i < 3; i++) d.step();
    const p = d.snapshot(), a = [p[3]! - p[0]!, p[4]! - p[1]!, p[5]! - p[2]!], b = [p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!];
    d.destroy();
    const [u, v] = [Math.hypot(...a), Math.hypot(...b)];
    return { warp: v / .02, skew: Math.asin((a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (u * v)) * 180 / Math.PI };
  };
  const support = { depth: new Float32Array(3).fill(NaN) };
  const loose = settle({}), coat = settle({ support, faced: new Uint8Array(3) }), lapel = settle({ support, faced: new Uint8Array(3).fill(1) });
  expect(loose.warp).toBeCloseTo(1, 3);
  expect(loose.skew).toBeCloseTo(0, 1);
  expect(coat.warp).toBeCloseTo(1.01, 3);
  expect(coat.skew).toBeCloseTo(2, 0);
  expect(lapel.warp).toBeCloseTo(1, 3);
});
