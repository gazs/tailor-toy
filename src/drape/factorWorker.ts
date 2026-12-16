import { factorLane, type FactorJob } from './parallelFactor';

self.onmessage = ({ data }: MessageEvent<FactorJob>) => {
  const run = factorLane(data);
  const { control } = data;
  let epoch = 0;
  Atomics.store(control, 1, 1);
  for (;;) {
    Atomics.wait(control, 0, epoch);
    epoch = Atomics.load(control, 0);
    const ok = run(epoch);
    Atomics.store(control, 1, ok ? epoch + 1 : -1);
    Atomics.notify(control, 1);
    if (!ok) return;
  }
};
