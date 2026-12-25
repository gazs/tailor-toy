import type { DrapeMesh } from './mesh';

/** Physical thread axes only. The visible topcloth has its own layout.
 * Use the chord of the curved centre seam, in the solver's y-up rest
 * coordinates. Opposite hands map the two chords to +/-45 degrees.
 * Preserve the solver's existing draft axes on every other panel. */
export function undercollarGrain(mesh: DrapeMesh, key: string) {
  if (key === 'muller-basic-shirt') return;
  // Excludes collars cut on a fold and the separate Müller upper and
  // stand, where the felt has no mesh of its own.
  const centre = mesh.seams.find(s => s.join === 'centreBackSeam' &&
    s.a === 'collar' && s.b === 'collar mirrored');
  if (!centre || centre.pairs.length < 2) return;
  const axes = mesh.panels.map((): [number, number] => [1, 0]);
  for (const side of [0, 1] as const) {
    const a = centre.pairs[0]![side], b = centre.pairs.at(-1)![side];
    const dx = mesh.rest[2*b]! - mesh.rest[2*a]!;
    const dy = mesh.rest[2*b+1]! - mesh.rest[2*a+1]!;
    if (!(Math.hypot(dx, dy) > 1e-8)) return;
    const angle = (side ? -1 : 1) * Math.PI / 4 - Math.atan2(dy, dx);
    axes[mesh.panelOf[a]!] = [Math.cos(angle), Math.sin(angle)];
  }
  return axes;
}

/** A pressed stand follows a cylinder around the nape, then leaves it
 * on the tangent at the shoulder. This reference surface supplies only
 * rest dihedrals. No vertex is held at a prescribed position or height.
 * The radius and mesh distances are in inches. */
export function undercollarRoll(mesh: DrapeMesh, radius: number, yielding = false) {
  const { rest, panelOf, panels } = mesh;
  if (!(radius > 0 && Number.isFinite(radius))) return;
  let halves = 0;
  const stand = new Float64Array(panelOf.length*3);
  const angle = new Float32Array(panelOf.length), stiffness = angle.slice();
  const length = (a: number, b: number) =>
    Math.hypot(rest[2*a]! - rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!);
  for (const label of ['collar', 'collar mirrored']) {
    const panel = panels.indexOf(label);
    const back = mesh.seams.find(s => s.join === 'collar' && s.a === label && (s.b === 'back' || s.b === 'back mirrored'));
    if (!back?.pairs.length) continue;
    const edges = mesh.foldEdges.filter(([v]) => panelOf[v] === panel);
    // Separate creases or an unpicked section do not define one roll.
    if (edges.some(([v], i) => i > 0 && v !== edges[i-1]![1])) continue;
    const row = [...new Set(edges.flat())];
    if (row.length < 3) continue;
    const [nape, shoulder] = [back.pairs[0]![0], back.pairs.at(-1)![0]];
    if (length(row.at(-1)!, nape) < length(row[0]!, nape)) row.reverse();
    const arc = [0];
    for (let i = 1; i < row.length; i++) arc.push(arc[i-1]! + length(row[i-1]!, row[i]!));
    const at = row.reduce((p, v, i) => length(v, shoulder) < length(row[p]!, shoulder) ? i : p, 0);
    const start = 0.55 * arc[at]!, span = arc.at(-1)! - start;
    if (!(span > 0)) continue;
    const dx = rest[2*shoulder]! - rest[2*nape]!, dy = rest[2*shoulder+1]! - rest[2*nape+1]!;
    const run = Math.hypot(dx,dy);
    if (!(run > 0)) continue;
    halves++;
    const tx = dx/run, ty = dy/run;
    panelOf.forEach((piece,v) => {
      if (piece !== panel) return;
      const x = rest[2*v]! - rest[2*nape]!, y = rest[2*v+1]! - rest[2*nape+1]!;
      const along = x*tx+y*ty;
      const a = Math.min(along,run)/radius;
      const free = Math.max(0,along-run);
      const shift = radius*Math.sin(a) + free*Math.cos(a) - along;
      stand.set([x+tx*shift,y+ty*shift,radius*(1-Math.cos(a))+free*Math.sin(a)],3*v);
    });
    // The roll of a full-height front stand ends above the neck seam.
    // Keep the turn right through to this free tip.
    const tip = row.at(-1)!;
    const toSeam = Math.min(...mesh.seams.filter(s => s.a === label && s.join === 'collar')
      .flatMap(s => s.pairs.map(([v]) => length(tip, v))));
    const closed = yielding && toSeam > .7 * length(nape, row[0]!);
    // Long rolls wrap well past the shoulder. Preserve more of the
    // back turn there so the felt cannot kick out at the gorge. The
    // transition length and exponent are fitted estimates, in radians
    // of neck arc and dimensionless power respectively.
    // A sewn revers fixes the end of the roll on the gorge. Use the
    // full line there, since clipping away the boundary triangles can
    // otherwise change the press with mesh spacing.
    const line = mesh.folds[label]?.[0];
    const reach = line && mesh.seams.some(s => s.join === 'gorge' && s.a === label)
      ? line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - line[i]!.x, p.y - line[i]!.y), 0)
      : arc.at(-1)! + Math.min(toSeam, length(tip, row.at(-2)!)) / 2;
    const release = closed ? 0 : yielding ? Math.min(1, (radius * 2.15 / reach) ** 9) : 1;
    // Estimated roll set. The canvas yields towards the lapel, unlike
    // the hard crease used for a pleat. Both hands use the same arc law.
    row.forEach((v,i) => {
      const t = Math.max(0, (arc[i]! - start) / span);
      const u = t*t*(3-2*t) * release;
      // The worked bias roll opens into the lapel. Keep the pressed back and
      // release the last hinges progressively to avoid lifting the gorge.
      angle[v] = (158 - (yielding ? 45 : 8)*u) * Math.PI/180;
      stiffness[v] = yielding ? 60 * (1 - 0.95*u) : 240 * (1 - 0.75*u);
    });
  }
  return halves === 2 ? { angle, stiffness, stand } : undefined;
}

/** Let the sewn stand bend around the neck while the fall retains its
 * canvas support. Leave the membrane and the shared roll hinge alone. */
export function softenStand(mesh: DrapeMesh, layer: Int8Array, bending: Float32Array) {
  const { faces, panels, panelOf } = mesh;
  for (let t = 0; t < bending.length; t++) {
    const a = faces[3*t]!, b = faces[3*t+1]!, c = faces[3*t+2]!;
    const label = panels[panelOf[a]!];
    if (label !== 'collar' && label !== 'collar mirrored') continue;
    if (layer[a]! + layer[b]! + layer[c]! > 0) continue;
    bending[t] = Math.max(1, bending[t]! * 0.5);
  }
}

/** Effective stiffness estimates for a sewn bias collar. Let the bias
 * stand give around the whole neck. The fall keeps its bending support.
 * The flat cut, bias axes and both sides of the seam remain unchanged. */
export function easeLoungeCollar(mesh: DrapeMesh, layer: Int8Array, membrane: Float32Array, bending: Float32Array) {
  const { faces, panelOf, panels } = mesh;
  for (let t = 0; t < membrane.length; t++) {
    const a = faces[3*t]!, b = faces[3*t+1]!, c = faces[3*t+2]!;
    const label = panels[panelOf[a]!];
    if (label !== 'collar' && label !== 'collar mirrored') continue;
    const fall = layer[a]! + layer[b]! + layer[c]! > 0;
    membrane[t] = membrane[t]! * (fall ? 0.08 : 0.04);
    if (!fall) bending[t] = Math.max(1, bending[t]! * 0.8);
  }
}

/** Trial press for the LAB bias fall. Measure inches from the nape along
 * the roll chord. Taper both the length added along the shoulder and the
 * reduction in bending support towards the free edge. The stand, seam
 * and roll itself retain their original rest shape. */
export function pressFall(mesh: DrapeMesh, layer: Int8Array, pad: Float64Array,
  take: Float32Array, bending: Float32Array) {
  const { rest, faces, panelOf, panels } = mesh;
  const ramp = (x: number) => Math.min(1, Math.max(0, x));
  const weight = new Float64Array(layer.length);
  for (const name of ['collar', 'collar mirrored']) {
    const panel = panels.indexOf(name);
    const axis = mesh.folds[name]?.[0];
    if (panel < 0 || !axis?.length) continue;
    const a = axis[0]!, b = axis.at(-1)!;
    const len = Math.hypot(b.x-a.x, b.y-a.y);
    if (!len) continue;
    const tx = (b.x-a.x)/len, ty = (b.y-a.y)/len;
    for (let v = 0; v < layer.length; v++) {
      if (panelOf[v] !== panel) continue;
      const x = rest[2*v]! - a.x, y = rest[2*v+1]! - a.y;
      const along = x*tx+y*ty, d = Math.abs(x*ty-y*tx);
      const shoulder = ramp((along-0.3)/1.1) * ramp((4-along)/1.2);
      weight[v] = shoulder * ramp((d-0.25)/1.3);
      if (layer[v]! > 0) {
        const curl = 1.2 * shoulder + ramp((along-3.5)/1.4);
        pad[3*v+2] = pad[3*v+2]! - curl * Math.max(0, d-0.35)**2 / 2;
      }
    }
    for (let t = 0; t < bending.length; t++) {
      const i = faces[3*t]!, j = faces[3*t+1]!, k = faces[3*t+2]!;
      if (panelOf[i] !== panel || layer[i]! + layer[j]! + layer[k]! <= 0) continue;
      const w = (weight[i]! + weight[j]! + weight[k]!)/3;
      const inv = 1/(1 + 0.12*w) - 1;
      take[3*t] = inv*tx*tx;
      take[3*t+1] = inv*tx*ty;
      take[3*t+2] = inv*ty*ty;
      bending[t] = bending[t]! * (1 - 0.8*w);
    }
  }
}
