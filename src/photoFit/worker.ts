import { fit } from './fit';
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: fit(data.sample, data.tapes, !!data.tapes, data.angles, data.retry) });
  } catch (error) {
    self.postMessage({ error: (error as Error).message });
  }
};
