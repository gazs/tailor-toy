import { customFigure } from '../src/drape/customFigure.ts';
import { sampleForm } from '../src/drape/formGeometry.ts';
import { surfaceNets } from '../src/geom/surfaceNets.ts';

export function mannequin(body, spread = 0.24) {
  const { form } = customFigure(body);
  const h = body.height;
  const top = form.levels.neckTop.y;
  const shoulder = (form.levels.nape.y + form.levels.armpit.y) / 2;
  const z = form.centres(shoulder)[0].z;
  let edge = 0;
  while (edge < 18 && form.distance({ x: edge, y: shoulder, z }) < 0) edge += 0.1;
  const neck = form.centres(top - 0.5)[0].z;
  const u = h / 69;
  const arms = surfaceNets(
    (x, y, depth) => {
      const t = (shoulder - y) / u;
      const dx = (Math.abs(x) - edge) / u - 0.5 - spread * Math.max(0, t);
      const dz = (depth - z) / u - Math.max(0, t - 10) * 0.22;
      return Math.hypot(dx, dz, Math.max(0, -t, t - 27)) - Math.max(1, 2.05 - 0.045 * Math.max(0, t));
    },
    [-24, shoulder - 31 * u, z - 5],
    [24, shoulder + 4, z + 9],
    0.35,
  );
  const head = surfaceNets(
    (x, y, d) => {
      const dy = (y - top) / (h - top),
        dz = (d - neck) / u;
      return Math.min(
        Math.hypot(x / u / 3, (dy - 0.51) / 0.49, (dz - 0.9) / 3.8) - 1,
        Math.hypot(x / u / 2.1, dy / 0.32, dz / 2.1) - 1,
        Math.hypot(x / u / 0.6, (dy - 0.38) / 0.095, (dz - 4.45) / 0.85) - 1,
      );
    },
    [-5, top - 5, neck - 6],
    [5, h + 1, neck + 8],
    0.22,
  );
  return [sampleForm(form), head, arms];
}

// Level pinhole camera. Distance is in statures and focal length in frame heights. Depth-buffer the actual triangles
// so a near arm can obscure the far shoulder in a profile.
export function draw(canvas, meshes, height, view, yaw, distance = 2, focal = 1.78) {
  const w = canvas.width,
    h = canvas.height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const pixels = image.data;
  pixels.fill(245);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  const depth = new Float32Array(w * h);
  const theta = ((yaw - (view === 'side' ? 90 : 0)) * Math.PI) / 180;
  const c = Math.cos(theta),
    s = Math.sin(theta);
  for (const { positions: p, faces } of meshes) {
    const screen = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const k = 1 / (distance * height - s * p[i] - c * p[i + 2]);
      screen[i] = w / 2 + h * focal * k * (c * p[i] - s * p[i + 2]);
      screen[i + 1] = h / 2 + h * focal * k * (height / 2 - p[i + 1]);
      screen[i + 2] = k;
    }
    for (let i = 0; i < faces.length; i += 3) {
      const a = 3 * faces[i],
        b = 3 * faces[i + 1],
        d = 3 * faces[i + 2];
      const x = screen[a],
        y = screen[a + 1],
        bx = screen[b],
        by = screen[b + 1],
        dx = screen[d],
        dy = screen[d + 1];
      const det = (bx - x) * (dy - y) - (dx - x) * (by - y);
      if (det >= 0) continue;
      const X = p[b] - p[a],
        Y = p[b + 1] - p[a + 1],
        Z = p[b + 2] - p[a + 2],
        U = p[d] - p[a],
        V = p[d + 1] - p[a + 1],
        W = p[d + 2] - p[a + 2];
      const nx = Y * W - Z * V,
        ny = Z * U - X * W,
        nz = X * V - Y * U;
      const light =
        88 +
        116 *
          Math.max(
            0,
            ((0.65 * s - 0.42 * c) * nx + 0.62 * ny + (0.65 * c + 0.42 * s) * nz) / Math.hypot(nx, ny, nz),
          );
      const right = Math.min(w - 1, Math.max(x, bx, dx)),
        bottom = Math.min(h - 1, Math.max(y, by, dy));
      for (let j = Math.max(0, Math.ceil(Math.min(y, by, dy))); j <= bottom; j++) {
        for (let k = Math.max(0, Math.ceil(Math.min(x, bx, dx))); k <= right; k++) {
          const m = ((k - x) * (dy - y) - (j - y) * (dx - x)) / det,
            n = ((j - y) * (bx - x) - (k - x) * (by - y)) / det;
          if (m < 0 || n < 0 || m + n > 1) continue;
          const z = (1 - m - n) * screen[a + 2] + m * screen[b + 2] + n * screen[d + 2];
          const index = j * w + k;
          if (z <= depth[index]) continue;
          depth[index] = z;
          pixels[4 * index] = light * 0.73;
          pixels[4 * index + 1] = light * 0.89;
          pixels[4 * index + 2] = light;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
