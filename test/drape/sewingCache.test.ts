import { expect, it, vi } from 'vitest';
import { NEWTON_SCHEDULE, type FromWorker, type ToWorker } from '../../src/drape/newton';

it('replays only the matching sewing steps in a reset worker', async () => {
  let reply: FromWorker;
  const worker = {
    onmessage: (_event: { data: ToWorker }) => {},
    postMessage: (data: FromWorker) => { reply = data; },
  };
  vi.stubGlobal('self', worker);
  try {
    await import('../../src/drape/newtonWorker');
    const send = (command: ToWorker) => worker.onmessage({ data: structuredClone(command) });
    const step = () => {
      send({ type: 'stepAndPositions' });
      if (reply.type !== 'positions') throw new Error('No positions');
      const { diagnostics } = reply;
      if (!('factorisations' in diagnostics) || typeof diagnostics.factorisations !== 'number') {
        throw new Error('Missing Newton diagnostics');
      }
      return { positions: reply.positions, time: reply.time, maxSpeed: diagnostics.maxSpeed, factorisations: diagnostics.factorisations };
    };
    const init = {
      type: 'init', key: 'muller-basic-waistcoat', girthScale: 1, schedule: NEWTON_SCHEDULE,
      cloth: { density: .3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 20000 },
      setup: {
        settle: true, rest: Float64Array.of(0, 0, .02, 0, 0, .02, .02, .02),
        start: Float32Array.of(0, 2, 0, .02, 2, 0, 0, 2, .02, .02, 2.005, .02),
        faces: Uint32Array.of(0, 1, 2, 2, 1, 3), panelOf: new Uint16Array(4),
        stitches: [], pins: [0, 1], creaseEdges: [],
      },
    } as const;
    const pin = (x: number) => send({ type: 'pin', vertices: [0], targets: Float32Array.of(x, 2, 0), stiffness: 100 });
    send(init);
    const original = Array.from({ length: 6 }, step);
    expect(original[2]!.factorisations).toBeGreaterThan(0);
    send(init);
    for (const [i, expected] of original.entries()) {
      const actual = step();
      expect(actual.positions).toEqual(expected.positions);
      expect(actual.maxSpeed).toBe(expected.maxSpeed);
      expect(actual.time).toBe(expected.time);
      if (i < 3) expect(actual.factorisations).toBe(0);
    }

    send(init);
    expect(step().factorisations).toBe(0);
    pin(.001);
    const changed = step();
    expect(changed.factorisations).toBeGreaterThan(0);
    expect(changed.positions).not.toEqual(original[1]!.positions);
    expect(step().factorisations).toBeGreaterThan(changed.factorisations);
    send(init);
    step();
    pin(.001);
    expect(step().factorisations).toBe(0);
    send(init);
    step();
    pin(.002);
    expect(step().factorisations).toBeGreaterThan(0);

    send({ ...init, cloth: { ...init.cloth, mu: 31 } });
    expect(step().factorisations).toBeGreaterThan(0);
    send(init);
    expect(step().factorisations).toBeGreaterThan(0);
    init.setup.start[10] = 2.01;
    send(init);
    expect(step().factorisations).toBeGreaterThan(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
