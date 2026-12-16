import type { Form } from './body';
import type { DrapeMesh } from './mesh';
import { IN } from './dress';
import { unmirrored } from '../draft/sewingPlan';

/** A fitting guide for the one-way layer solver. Hold shirt tails against the
 * figure while gathering the waist, before freezing it for the trousers.
 * Lift the tails once to release fullness above the band. */
export function tuckTargets(mesh: DrapeMesh, positions: Float32Array, form: Form, liftInches = 0) {
  const vertices: number[] = [];
  const targets: number[] = [];
  const release: number[] = [];
  const waist = form.levels.waist.y;
  const panels = mesh.panels.map((name) => ['front', 'back'].includes(unmirrored(name)));
  for (let v = 0; v < mesh.panelOf.length; v++) {
    if (!panels[mesh.panelOf[v]!]) continue;
    const x = positions[3 * v]! / IN,
      original = positions[3 * v + 1]! / IN,
      z = positions[3 * v + 2]! / IN;
    const rise = original + liftInches - waist - 1.1;
    // Feed the first inch outwards as it comes over the waistband.
    // Leave the shirt above the lip free to settle under its own weight.
    const y = original + liftInches - 0.9 * Math.max(0, rise);
    if (rise > liftInches) continue;
    if (rise > 0) release.push(v);
    vertices.push(v);
    targets.push(...onForm(form, x, y, z, 0.035 + 0.8 * Math.max(0, rise)));
  }
  return { vertices, release, targets: Float32Array.from(targets) };
}

/** Fit the trapped tails to the actual top edge, including a raised
 * brace back or a grown-on band. Heights and positions are in metres. */
export function seatTuck(guide: ReturnType<typeof tuckTargets>, trousers: Float32Array, form: Form) {
  const { waist } = form.levels;
  const angle = (x: number, z: number) => Math.atan2(x, z - waist.z * IN);
  const rim: { at: number; y: number }[] = [];
  for (let i = 0; i < trousers.length; i += 3) {
    const y = trousers[i + 1]!;
    if (y > (waist.y - 1) * IN) rim.push({ at: angle(trousers[i]!, trousers[i + 2]!), y });
  }
  const free = new Set(guide.release);
  const vertices: number[] = [],
    targets: number[] = [];
  guide.vertices.forEach((v, i) => {
    if (free.has(v)) return;
    const x = guide.targets[3 * i]!,
      y = guide.targets[3 * i + 1]!,
      z = guide.targets[3 * i + 2]!;
    const at = angle(x, z);
    let top = (waist.y - 1) * IN;
    for (const q of rim) {
      const d = Math.abs(at - q.at);
      top = Math.max(top, q.y - Math.min(d, 2 * Math.PI - d) * 3 * IN);
    }
    // Hold the last tucked row just inside the rim. Blend the shift
    // through the tails and leave the hem at the original lift.
    const shift = Math.max(-1.4, Math.min(1.4, top / IN - waist.y - 1.25));
    const level = y / IN + shift * Math.min(1, Math.max(0, (y / IN - waist.y + 5) / 6));
    vertices.push(v);
    targets.push(...onForm(form, x / IN, level, z / IN, 0.035));
  });
  return { vertices, targets: Float32Array.from(targets) };
}

/** Project a horizontal ray in form inches and return solver metres. */
function onForm(form: Form, x: number, y: number, z: number, gap: number) {
  const centre = form.centres(y)[0]!.z;
  // Stop at the shirt surface. The waistband is drawn over it.

  let lo = 0,
    hi = 1.5;
  for (let i = 0; i < 14; i++) {
    const k = (lo + hi) / 2;
    if (form.distance({ x: x * k, y, z: centre + (z - centre) * k }) < gap) lo = k;
    else hi = k;
  }
  return [x * hi * IN, y * IN, (centre + (z - centre) * hi) * IN];
}
