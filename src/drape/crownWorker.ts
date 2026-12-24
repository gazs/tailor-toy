import { fittingMesh, refit, type Distribution } from './crownEase';
import type { ClothPose } from './clothCut';

export interface CrownRequest extends ClothPose {
  pattern: Parameters<typeof fittingMesh>[0];
  distribution: Distribution;
  revision: number;
}

self.onmessage = ({ data }: MessageEvent<CrownRequest>) => {
  const { pattern, mesh, positions, distribution, revision } = data;
  try {
    const pose = refit(mesh, fittingMesh(pattern, distribution), positions);
    self.postMessage({ pose, revision });
  } catch (error) {
    self.postMessage({ error: String(error), revision });
  }
};
