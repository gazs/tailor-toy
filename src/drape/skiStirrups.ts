import type { Form } from './body';
import { IN } from './dress';
import type { DrapeMesh } from './mesh';
import type { Surface } from './glView';
import { CM_PER_IN } from '../units';

// Diagram 7 trial. Each stirrup pulls on the lowest tack of each catch.
// The viewer's last has a raised arch just ahead of the heel (z = 1.3).
// Keep the ¾″ webbing in that space. Dimensions and tension are estimates.
export function skiStirrups(mesh: DrapeMesh, form: Form) {
  const across = CM_PER_IN * form.stretch.scale[0]!;
  const up = CM_PER_IN * form.stretch.form[1]! / form.stretch.his[1]!;
  const vertices: number[] = [];
  const targets: number[] = [];
  const side = (leg: number, edge: number) => leg * (4.43 + edge * 1.68) * across;
  for (const leg of [1, -1]) {
    const panel = leg > 0 ? 'topside' : 'topside mirrored';
    const anchors = mesh.seams.filter(s => s.join === 'fastening' && s.a === panel)
      .map(s => s.pairs[0]![0])
      .sort((a, b) => leg * (mesh.rest[2*a]! - mesh.rest[2*b]!));
    if (anchors.length !== 2) return;
    for (const [i, v] of anchors.entries()) {
      vertices.push(v);
      targets.push(side(leg, i ? 1 : -1), 0.32 * up, 1.85 * across);
    }
  }
  return {
    vertices,
    targets: Float32Array.from(targets, d => d * IN),
    lengths: new Float32Array(4).fill(0.95 * up * IN),
    stiffness: 55,
    surface(p: Float32Array): Surface {
      const positions: number[] = [], faces: number[] = [];
      for (const [i, leg] of [1, -1].entries()) {
        const first = positions.length / 3;
        function row(x: number, y: number, z: number) {
          const v = positions.length / 3;
          positions.push(x, y, z - 0.375 * across, x, y, z + 0.375 * across);
          if (v > first) faces.push(v-2, v-1, v, v, v-1, v+1);
        }
        function attachment(edge: number) {
          const v = vertices[2*i + (edge > 0 ? 1 : 0)]!;
          row(p[3*v]!, p[3*v+1]!, p[3*v+2]!);
        }
        attachment(-1);
        for (const edge of [-1, 1]) {
          const x = side(leg, edge);
          const bend = leg * edge * across;
          for (const step of edge < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]) {
            const t = step * Math.PI / 6;
            row(x - 0.16 * bend * (1 - Math.cos(t)), (0.48 - 0.16 * Math.sin(t)) * up, 1.85 * across);
          }
        }
        attachment(1);
      }
      return { positions: Float32Array.from(positions), faces: Uint32Array.from(faces),
        colours: new Float32Array(positions.length).fill(0.13) };
    },
  };
}
