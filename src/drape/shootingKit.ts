import type { SewingPlan } from '../draft/sewingPlan';
import { distanceToSegment } from '../geom/triangulate';
import type { Form } from './body';
import { garterHeight } from './dress';
import type { Surface } from './glView';
import type { DrapeMesh } from './mesh';

/** Fit the hose to the actual calf. Preserve the source figure for other
 * outfits. Store a radial vector so the knitted ribs have no angular seam. */
export function shootingSocks(body: Surface, form: Form): Surface {
  const top = garterHeight(form);
  const positions = body.positions.slice();
  // Also tint the figure mesh for the solid-colour USDZ export.
  const colours = body.colours.slice();
  const flat = new Float32Array(2 * positions.length / 3);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!, y = positions[i+1]!, z = positions[i+2]!;
    if (y > top + 1) continue;
    const centres = form.centres(y);
    const c = x < 0 ? centres[0]! : centres.at(-1)!;
    const dx = x - c.x, dz = z - c.z;
    const radius = Math.hypot(dx, dz) || 1;
    flat.set([dx / radius, dz / radius], 2*i/3);
    if (y <= top) {
      const stripe = Math.abs(top - y - 4.4);
      colours.set(stripe < 0.13 ? [0.41, 0.122, 0.105] : Math.abs(stripe - 0.23) < 0.055
        ? [0.78, 0.59, 0.32] : top - y < 5 ? [0.36, 0.386, 0.245] : [0.265, 0.284, 0.18], i);
    }
    if (y <= top && y > 3) {
      const loft = y > top - 5 ? 0.085 : 0.045;
      positions[i] = x + loft * dx / radius;
      positions[i+2] = z + loft * dz / radius;
    }
  }
  return { ...body, positions, colours, flat, sockTop: top };
}

// The solver closes the catch at zero separation. Allow for the doubled
// cloth in the drawing, tapering to the fly where the lap starts.
export function dressOverlap(mesh: DrapeMesh, positions: Float32Array, source: readonly number[], thickness: number) {
  const band = mesh.panels.indexOf('waistband');
  source.forEach((v, i) => {
    if (mesh.panelOf[v] !== band || mesh.rest[2*v]! >= 0) return;
    const lift = Math.min(1, -mesh.rest[2*v]! * 2) * (0.10 + 2 * thickness);
    const angle = Math.atan2(positions[3*i]!, positions[3*i+2]!);
    positions[3*i] = positions[3*i]! + lift * Math.sin(angle);
    positions[3*i+2] = positions[3*i+2]! + lift * Math.cos(angle);
  });
}

// In the waistband's lip channel store distances to the three finished
// edges. Keeping them separate avoids a dark line across corner triangles.
export function bandEdges(plan: SewingPlan, mesh: DrapeMesh, source: readonly number[], lip: Float32Array) {
  const overlap = plan.panels.find(p => p.label === 'waistband')?.points.some(p => p.x < -0.1);
  for (const panel of plan.panels) {
    if (!panel.label.startsWith('waistband')) continue;
    const pi = mesh.panels.indexOf(panel.label);
    const sign = panel.label === 'waistband' ? 1 : -1;
    const edges = panel.points.map((a, j) => {
      const b = panel.points[(j+1)%panel.points.length]!;
      const dx = sign * (b.x - a.x);
      const channel = Math.abs(dx) < Math.abs(b.y - a.y) ? 2 : dx > 0 ? 0 : 1;
      return { a, b, channel };
    });
    source.forEach((v, i) => {
      if (mesh.panelOf[v] !== pi) return;
      const q = { x: mesh.rest[2*v]!, y: -mesh.rest[2*v+1]! };
      const d = [10, 10, 10, -1];
      for (const { a, b, channel } of edges) {
        // The covered centre front is continuous beneath the extension.
        if (overlap && sign < 0 && channel === 2 && Math.abs(a.x) < 0.1) continue;
        d[channel] = Math.min(d[channel]!, distanceToSegment(q, a, b));
      }
      lip.set(d, 4*i);
    });
  }
}

/** Brass slides on the garters and a clasp on the extended waist. The book
 * specifies a buckle but gives no dimensions for the metalwork. */
export function plusFourHardware(mesh: DrapeMesh, p: Float32Array, hideGarters = false, hideBand = false): Surface | undefined {
  if (!mesh.fallBelowKnee) return;
  const positions: number[] = [], faces: number[] = [];
  const steps = 10;
  for (const label of ['garter', 'garter mirrored', 'waistband']) {
    const clasp = label === 'waistband';
    if (clasp ? hideBand : hideGarters) continue;
    const ends = clasp
      ? mesh.seams.find(s => s.a === label && s.join === 'fastening')?.pairs
        .map(([v]) => v).filter(v => mesh.rest[2*v]! < -0.1) ?? []
      : mesh.seams.filter(s => s.a === label && s.join === 'buckle').map(s => s.pairs[0]![0]);
    if (ends.length !== 2) continue;
    const a = 3*ends[0]!, b = 3*ends[1]!;
    const side = label === 'garter' ? 1 : -1;
    const height = Math.hypot(p[a]! - p[b]!, p[a+1]! - p[b+1]!, p[a+2]! - p[b+2]!);
    if (!height) continue;
    const up = [0,1,2].map(i => (p[a+i]! - p[b+i]!) / height);
    const centre = [0,1,2].map(i => (p[a+i]! + p[b+i]!) / 2);
    // The two slide frames face outwards on the calves. The smaller
    // waist clasp faces forwards on the curve of the front overlap.
    const h = clasp ? 0.20 : height/2 + 0.045;
    const halfWidth = clasp ? 0.23 : 0.3;
    const angle = clasp ? Math.atan2(centre[0]!, centre[2]!) : side * Math.PI/2;
    const nx = Math.sin(angle), nz = Math.cos(angle);
    const wire = clasp ? 0.035 : 0.047;
    // Round stock bent around the four corners, with a centre bar
    // over the tab. The tab and buckle move with the solver's stitches.
    function tube(path: number[][], closed: boolean) {
      const base = positions.length / 3;
      path.forEach(([x, y], j) => {
        const prev = path[j ? j-1 : closed ? path.length-1 : 0]!;
        const next = path[j+1] ?? path[closed ? 0 : j]!;
        const angle = Math.atan2(next[1]! - prev[1]!, next[0]! - prev[0]!);
        for (let i = 0; i < steps; i++) {
          const phi = i * 2*Math.PI/steps;
          const r = wire * Math.cos(phi);
          const out = (clasp ? 0.065 : 0.12) + wire * Math.sin(phi);
          const across = x! - r * Math.sin(angle);
          const vertical = y! + r * Math.cos(angle);
          positions.push(
            centre[0]! + vertical * up[0]! + nx * out - nz * across,
            centre[1]! + vertical * up[1]!,
            centre[2]! + vertical * up[2]! + nz * out + nx * across,
          );
          if (j === path.length - 1 && !closed) continue;
          const v = base + j*steps, w = base + (j+1)%path.length*steps;
          const k = (i+1)%steps;
          faces.push(v+i, w+i, v+k, v+k, w+i, w+k);
        }
      });
    }
    const outline: number[][] = [];
    for (let corner = 0; corner < 4; corner++) {
      for (let j = 0; j <= 4; j++) {
        const t = (corner + j / 4) * Math.PI/2;
        outline.push([(corner === 0 || corner === 3 ? halfWidth : -halfWidth) + 0.1*Math.cos(t),
          (corner < 2 ? 1 : -1) * (h - 0.1) + 0.1*Math.sin(t)]);
      }
    }
    tube(outline, true);
    tube([[0, -h], [0, h]], false);
  }
  if (!positions.length) return;
  return { positions: Float32Array.from(positions), faces: Uint32Array.from(faces), colours: new Float32Array(positions.length) };
}

/** The lowest dressed row marks the turn on each panel. In the flat
 * pattern the return (-1) lies below it and the outside (+1) above.
 * Keep a local outward direction even as the pleats gather. */
export function hemLayers(mesh: DrapeMesh, start: ArrayLike<number>, form: Form) {
  const layer = new Int8Array(mesh.panelOf.length);
  const radial = new Float32Array(2 * layer.length);
  const turns = mesh.panels.map(() => -1);
  mesh.panelOf.forEach((pi, v) => {
    if (!/^(topside|underside)/.test(mesh.panels[pi]!)) return;
    const low = turns[pi]!;
    if (low < 0 || start[3*v+1]! < start[3*low+1]!) turns[pi] = v;
  });
  const knee = garterHeight(form);
  mesh.panelOf.forEach((pi, v) => {
    const turn = turns[pi]!;
    const y = start[3*v+1]!;
    if (turn < 0 || y > knee + 2) return;
    layer[v] = mesh.rest[2*v+1]! < mesh.rest[2*turn+1]! ? -1 : 1;
    const x = start[3*v]!;
    const c = form.centres(y).at(x < 0 ? 0 : -1)!;
    const dx = x - c.x, dz = start[3*v+2]! - c.z;
    const r = Math.hypot(dx, dz) || 1;
    radial.set([dx/r, dz/r], 2*v);
  });
  return { layer, radial };
}
