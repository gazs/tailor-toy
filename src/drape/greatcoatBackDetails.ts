import { greatcoatBelt } from '../draft/cpg/uniforms/backPleat';
import type { Point } from '../geom/types';
import type { DrapeMesh } from './mesh';
import { vertexNormals, type Surface } from './glView';
import { support } from './flaps';

// The shoulder seam runs from neck to sleeve. Work in the unmirrored
// forepart, measuring down square to the seam for the width of the strap.
export function shoulderStrap(mesh: DrapeMesh, side: number) {
  const label = side > 0 ? 'forepart' : 'forepart mirrored';
  const seam = mesh.seams.find(s => s.join === 'shoulderSeam' && s.b === label);
  if (!seam?.pairs.length) return;
  const neck = seam.pairs[0]![1], arm = seam.pairs.at(-1)![1];
  const x = (v: number) => side * mesh.rest[2*v]!, y = (v: number) => mesh.rest[2*v+1]!;
  const dx = x(neck) - x(arm), dy = y(neck) - y(arm);
  const length = Math.hypot(dx, dy);
  const at = (along: number, down: number) => ({
    x: x(arm) + (dx * along + dy * down) / length,
    y: y(arm) + (dy * along - dx * down) / length,
  });
  const tip = length - 0.75;
  return { at, tip, button: at(tip - 0.875, 0.875), panel: mesh.panels.indexOf(label) };
}

// Surface-mounted trim follows the shell. Both pleats are in the cloth mesh.
export function greatcoatBackDetails(
  key: string, mesh: DrapeMesh, waist: number,
  onCloth: (panel: number, point: Point) => [number, number], colours: Float32Array,
) {
  const beltSpec = greatcoatBelt(key);
  if (!beltSpec) return;
  const { beltHalf, beltWidth, button } = beltSpec;
  const { rest, panelOf, panels } = mesh;
  const coords = new Float32Array(3 * panelOf.length);
  const points: Point[] = [], lift: number[] = [], rgb: number[] = [], uv: number[] = [], indices: number[] = [];
  const anchors: { a: number; b: number; c: number; u: number; v: number }[] = [];
  const bridge: [number, number][] = [];
  const lips: number[] = [];
  for (const side of [1, -1]) {
    let panel = panels.indexOf(side > 0 ? 'back' : 'back mirrored');
    const start = points.length;
    let swatch = 0;
    panelOf.forEach((id, v) => {
      if (id !== panel) return;
      coords.set([side * rest[2*v]!, rest[2*v+1]!, side], 3*v);
      swatch = 3*v;
    });
    // Sample from centre towards side and from top to bottom.
    function strip(cols: number, rows: number, sample: (u: number, v: number) => number[]) {
      const first = points.length;
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
        const [x, y, h, shade = 1] = sample(i/cols, j/rows) as [number, number, number, number?];
        const k = points.length;
        points.push({ x, y });
        lift.push(h);
        uv.push(...onCloth(panel, { x: x * side, y }));
        for (let c = 0; c < 3; c++) rgb.push(colours[swatch+c]! * shade);
        if (i && j) {
          const a = k - cols - 2, b = a + 1, c = k - 1;
          if (side > 0) indices.push(a,b,c, c,b,k);
          else indices.push(a,c,b, c,k,b);
        }
      }
      return first;
    }
    // The lined half-belt bridges the waist folds.
    const belt = strip(40, 12, (u,v) => {
      const y = waist + beltWidth * (.5 - Math.min(1, Math.max(0, (12*v-1)/10)));
      const centre = 'centre' in beltSpec ? beltSpec.centre : mesh.backPleat?.vent?.suppression ?? mesh.backPleat?.shortReturn?.suppression ?? 0;
      const inset = mesh.backPleat?.shortReturn ? 0.75 * Math.min(1, 2 * v) : 0;
      const x = centre + u * (beltHalf - inset - centre);
      if (v === 0 || v === 1) return [x,y,.025,.42];
      return [x, y, .19 + .04*Math.sin(Math.PI*v), v < .1 || v > .9 ? .85 : 1];
    });
    for (let j = 0; j <= 12; j++) {
      const a = belt + j*41;
      if (side > 0) lips.push(a);
      else bridge.push([lips[j]!, a]);
    }
    // Both dummy holes run inwards from the buttons.
    strip(6, 1, (u,v) => [button - (1-u)*1.125, waist + (v-.5)*.055, .245, .32]);
    const bound = support(mesh, coords, side, points.slice(start));
    if (!bound) return;
    anchors.push(...bound);
    const strap = mesh.backPleat?.shortReturn && shoulderStrap(mesh, side);
    if (strap) {
      panel = strap.panel;
      coords.fill(0);
      panelOf.forEach((id, v) => {
        if (id !== panel) return;
        coords.set([side * rest[2*v]!, rest[2*v+1]!, side], 3*v);
        swatch = 3*v;
      });
      const first = points.length;
      strip(32, 12, (u,v) => {
        const down = 1.75 * v;
        const q = strap.at(u * (strap.tip - Math.abs(down - 0.875)), down);
        const edge = v === 0 || v === 1 || u === 1;
        return [q.x, q.y, edge ? 0.045 : 0.13, edge ? 0.52 : 1];
      });
      strip(6, 1, (u,v) => {
        const q = strap.at(strap.tip - 0.875 - 0.75*u, 0.875 + (v-0.5)*0.06);
        return [q.x, q.y, 0.14, 0.32];
      });
      const shoulder = support(mesh, coords, side, points.slice(first));
      if (!shoulder) return;
      anchors.push(...shoulder);
    }
  }
  const faces = Uint32Array.from(indices), flat = Float32Array.from(uv), colour = Float32Array.from(rgb);
  const insideOut = new Uint8Array(anchors.length).fill(1);
  const normal = new Float32Array(panelOf.length*3);
  return (shell: Float32Array): Surface => {
    vertexNormals(shell, mesh.faces, normal);
    const positions = new Float32Array(anchors.length*3);
    anchors.forEach(({a,b,c,u,v},i) => {
      const at = (p: Float32Array, k: number) => (1-u-v)*p[3*a+k]! + u*p[3*b+k]! + v*p[3*c+k]!;
      const strap = panels[panelOf[a]!]!.startsWith('forepart');
      const z = strap ? -at(normal,1) : at(normal,2);
      const amount = (z > 0 ? -1 : 1)*lift[i]! / (Math.hypot(at(normal,0),at(normal,1),z) || 1);
      for (let k=0;k<3;k++) positions[3*i+k] = at(shell,k) + amount*at(normal,k);
    });
    for (const [a,b] of bridge) for (let k=0;k<3;k++)
      positions[3*a+k] = positions[3*b+k] = (positions[3*a+k]! + positions[3*b+k]!)/2;
    return { positions, faces, flat, colours: colour, insideOut };
  };
}
