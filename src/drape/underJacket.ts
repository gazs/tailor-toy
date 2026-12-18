import type { Form } from './body';
import type { DrapeMesh } from './mesh';
import type { Shell } from './layers';
import { unmirrored } from '../draft/sewingPlan';
import { CM_PER_IN } from '../units';

const IN = CM_PER_IN / 100;
function fade(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** One-way approximation for a light shirt under a structured coat. The
 * original drape stays intact. Use this same fitted copy for collisions,
 * drawing and export. Dimensions below are inches on the bare form. */
export function shirtUnderJacket(shell: Shell, mesh: Pick<DrapeMesh, 'panels' | 'panelOf'>, form: Form, tucked = true): Shell {
  const p = shell.positions;
  const positions = p.slice();
  const { waist, armpit, nape, seat, fork } = form.levels;
  const parts = mesh.panels.map(unmirrored);
  const part = (v: number) => parts[mesh.panelOf[v]!]!;
  const sleeve = Uint8Array.from(mesh.panelOf, (_, v) => Number(part(v) === 'sleeve' || part(v) === 'cuff'));
  // Estimate the hanging sleeve centreline independently on each arm.
  // Fit through the full tube, away from the cap and mitred cuff ends.
  const axes = [-1, 1].map((side) => {
    const points: { x: number; y: number; z: number }[] = [];
    for (let v = 0; v < sleeve.length; v++) {
      if (!sleeve[v] || side * p[3 * v]! <= 0) continue;
      points.push({ x: p[3 * v]! / IN, y: p[3 * v + 1]! / IN, z: p[3 * v + 2]! / IN });
    }
    const bottom = Math.min(...points.map((q) => q.y));
    const at = (level: number) => {
      const band = points.filter((q) => Math.abs(q.y - level) < 1);
      const mid = (k: 'x' | 'z') => (Math.min(...band.map((q) => q[k])) + Math.max(...band.map((q) => q[k]))) / 2;
      return band.length ? { x: mid('x'), z: mid('z') } : undefined;
    };
    const low = bottom + 2,
      high = armpit.y - 2;
    const wrist = at(low),
      top = at(high);
    if (!wrist || !top || high <= low) return;
    return (y: number) => {
      const t = (high - y) / (high - low);
      return { x: top.x + (wrist.x - top.x) * t, z: top.z + (wrist.z - top.z) * t, bottom };
    };
  });
  for (let v = 0; v < mesh.panelOf.length; v++) {
    const x = p[3 * v]! / IN,
      y = p[3 * v + 1]! / IN,
      z = p[3 * v + 2]! / IN;
    const piece = part(v);
    // Leave the exposed collar, stand and trapped tails alone. Blend out
    // at the shirt opening so the buttoned front retains its roll.
    if (piece === 'collar' || piece === 'collar stand') continue;
    const cap = fade(armpit.y - 4, armpit.y + 2, y);
    let X = x,
      Y = y,
      Z = z;
    if (sleeve[v]) {
      const axis = axes[x > 0 ? 1 : 0]?.(y);
      if (axis) {
        // With no arms on the form, take up the loose sleeve around its
        // axis and allow the elbow to hang closer to the side. Shift the
        // entire stiff cuff together, gathering length above it.
        const lower = 1 - fade(axis.bottom + 3, armpit.y, y);
        const squeeze = 0.42 * fade(axis.bottom + 2.8, axis.bottom + 5, y) * (1 - fade(armpit.y, armpit.y + 4, y));
        X -= (x - axis.x) * squeeze + Math.sign(x) * (2.4 * lower + (1 - lower) * (1 - cap));
        Z -= (z - axis.z) * squeeze;
        Y += 1.65 * lower;
      }
    }
    // A loose shirt can balloon behind the waist, trapping the coat
    // inside the fold. Take up the excess down to the seat, releasing
    // the free hem below it. Tucked tails already fit the waistband.
    const aboveBand = fade(waist.y, waist.y + 1, y);
    const pressure = sleeve[v] ? cap : tucked ? aboveBand : fade(fork.y, seat.y, y);
    const ease = sleeve[v] || tucked ? 0.035 : 0.035 + 0.2 * (1 - aboveBand);
    if (pressure > 0) {
      const open = piece === 'front' ? fade(nape.y - 12, nape.y - 3, y) * (1 - fade(1, 4, Math.abs(x))) : 0;
      // Sleeve heads can extend beyond the useful distance field of
      // the armless form. Walk toward the torso before taking a normal.
      if (sleeve[v]) {
        const limit = armpit.a + 3;
        X = Math.sign(X) * Math.min(Math.abs(X), limit + 3 * (1 - cap));
      }
      const { distance, normal, point } = form.closest({ x: X, y: Y, z: Z });
      const push = distance > ease ? pressure * (1 - open) * 0.96 : 0;
      X += push * (point.x + ease * normal.x - X);
      Y += push * (point.y + ease * normal.y - Y);
      Z += push * (point.z + ease * normal.z - Z);
    }
    positions.set([X * IN, Y * IN, Z * IN], 3 * v);
  }
  // At the sleeve head the shoulder normal, not the tube axis, is
  // the direction that pushes a coat outwards.
  return { positions, faces: shell.faces, sleeve, clearance: 0.002, shoulder: armpit.y * IN };
}

/** The coat collides at mesh vertices. Across the curved upper arm its
 * triangular faces can cut inside that envelope. Allow up to 5 mm for
 * those chords, limited to the air still available above the form. */
export function insideCoatSleeves(shell: Shell, form: Form): Float32Array {
  const p = shell.positions.slice();
  const pit = form.levels.armpit.y;
  for (let v = 0; v < p.length / 3; v++) {
    if (!shell.sleeve?.[v]) continue;
    const x = p[3 * v]! / IN,
      y = p[3 * v + 1]! / IN,
      z = p[3 * v + 2]! / IN;
    const strength = fade(pit - 6, pit - 2, y) * (1 - fade(pit + 2, pit + 5, y));
    if (!strength) continue;
    const { distance, normal } = form.closest({ x, y, z });
    const allowance = Math.min(0.005, Math.max(0, distance * IN - 0.0005)) * strength;
    p[3 * v] = p[3 * v]! - allowance * normal.x;
    p[3 * v + 1] = p[3 * v + 1]! - allowance * normal.y;
    p[3 * v + 2] = p[3 * v + 2]! - allowance * normal.z;
  }
  return p;
}

/** The frozen trousers cannot yield to the jacket. Take up loose cloth
 * around the waist and seat on a copy, fading out before the fork. */
export function trousersUnderJacket(shell: Shell, form: Form): Shell {
  const positions = shell.positions.slice();
  const { seat, fork, waist } = form.levels;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]! / IN, y = positions[i + 1]! / IN, z = positions[i + 2]! / IN;
    if (y <= fork.y) continue;
    const { distance, normal } = form.closest({ x, y, z });
    const pressure = fade(fork.y, seat.y, y) * (0.45 + 0.45 * fade(seat.y, waist.y, y));
    const shift = pressure * Math.max(0, distance - 0.08) * IN;
    positions[i] = positions[i]! - normal.x * shift;
    positions[i + 2] = positions[i + 2]! - normal.z * shift;
  }
  return { ...shell, positions, bridgeLegs: true, clearance: 0.002 };
}
