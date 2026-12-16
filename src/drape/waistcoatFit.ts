import type { DrapeMesh } from './mesh';
import type { Form } from './body';
import { IN } from './dress';

import { frontAlteration, hasAlteration, type WaistcoatBlock, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';
import { CM_PER_IN } from '../units';

const mmPerInch = IN * 1000;

/** Fixed material points on the lower V, common to every alteration of this cut. */
export function waistcoatFit(m: DrapeMesh, block: WaistcoatBlock) {
  const buttons = m.seams.find(s => s.join === 'fastening')!.pairs;
  const edges = new Set<number>();
  const n = m.panelOf.length;
  for (let f = 0; f < m.faces.length; f += 3) {
    for (let k = 0; k < 3; k++) {
      const a = m.faces[f + k]!, b = m.faces[f + (k + 1) % 3]!;
      const id = Math.min(a, b) * n + Math.max(a, b);
      if (!edges.delete(id)) edges.add(id);
    }
  }
  const adjacent = new Map<number, number[]>();
  for (const id of edges) {
    const a = Math.floor(id / n), b = id % n;
    adjacent.set(a, [...adjacent.get(a) ?? [], b]);
    adjacent.set(b, [...adjacent.get(b) ?? [], a]);
  }
  const boundary = new Set(adjacent.keys());
  // Dart legs are mesh boundaries but are sewn inside the garment. Walk
  // between the mouth vertices via the next stitch, keeping both lips.
  for (const seam of m.seams) {
    if (seam.join !== 'dart' || !seam.a.startsWith('front') || seam.pairs.length < 2) continue;
    const [start, end] = seam.pairs[0]!;
    const [next] = seam.pairs[1]!;
    for (const first of adjacent.get(start) ?? []) {
      let prev = start, v = first;
      const leg = new Set<number>();
      while (v !== start && v !== end && !leg.has(v)) {
        leg.add(v);
        const forward = adjacent.get(v)?.find(w => w !== prev);
        if (forward === undefined) break;
        prev = v;
        v = forward;
      }
      if (v === end && leg.has(next)) {
        for (const i of leg) boundary.delete(i);
        break;
      }
    }
  }
  const y = (v: number) => m.rest[2 * v + 1]! * mmPerInch;
  const fronts = buttons[0]!.map((top, side) => {
    const panel = m.panelOf[top]!;
    const sign = side === 0 ? 1 : -1;
    const x = (v: number) => sign * m.rest[2 * v]! * mmPerInch;
    // Sample the same original vertices for every cut. This band spans the
    // bulge around 74 mm above the button and excludes the overlap and scye.
    const opening = [...boundary].filter(v => m.panelOf[v] === panel && x(v) > x(top) - 75 &&
      y(v) - y(top) >= 34 && y(v) - y(top) <= 126).sort((a, b) => y(a) - y(b));
    return { opening, panel, sign };
  });

  return {
    material: m,
    cut(fit: WaistcoatFit) {
      // Transfers are triangulated directly in fitted coordinates.
      if (!hasAlteration(fit) || (fit.extra?.transfer && !fit.released)) return m;
      const rest = m.rest.slice();
      const move = frontAlteration(block, fit);
      for (const { panel, sign } of fronts) {
        for (let v = 0; v < n; v++) {
          if (m.panelOf[v] !== panel) continue;
          const p = move({ x: sign * rest[2 * v]! * CM_PER_IN, y: -rest[2 * v + 1]! * CM_PER_IN });
          rest[2 * v] = sign * p.x / CM_PER_IN;
          rest[2 * v + 1] = -p.y / CM_PER_IN;
        }
      }
      return { ...m, rest };
    },
    clearance(p: Float32Array, form: Form) {
      return fronts.map(({ opening }) => Math.max(...opening.map(v => mmPerInch * form.distance({
        x: p[3 * v]! / IN, y: p[3 * v + 1]! / IN, z: p[3 * v + 2]! / IN,
      }))));
    },
  };
}
