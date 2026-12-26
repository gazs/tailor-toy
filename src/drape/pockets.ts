import type { Point } from '../geom/types';
import type { DrapeMesh } from './mesh';
import { CM_PER_IN } from '../units';

/** The same y-up outline as the flat draft, in the book's units. */
export interface CoatPockets {
  /** Frogs, in cm: where each crosses the centre front, and how far out its cord runs (`frogging.ts`). */
  readonly braid?: readonly { readonly at: Point; readonly reach: number }[];
  readonly patrol?: ReturnType<typeof import('../draft/mtoc2/no1DressJacketAnnotations').patrolPockets>;
  readonly style: 'flap' | 'patch' | 'jets' | 'welts';
  readonly hip: readonly (readonly [Point, Point])[];
  readonly pleat?: readonly Point[];
  readonly flapButtons?: readonly Point[];
  readonly patchFlap?: readonly Point[];
  readonly breastFlap?: readonly Point[];
  readonly belt?: readonly Point[];
  readonly buckle?: readonly Point[];
  readonly breast?: readonly Point[];
}

/** Project the side body into the front's draft along their sewn edge.
 * Müller and LAB both carry the flap across this seam. */
export function pocketCoordinates(mesh: DrapeMesh, source: readonly number[], size: number) {
  const { rest, panels, panelOf } = mesh;
  // Both lips of the cut meet the same side stitch. Register the upper
  // lip on the lower (entry) edge, where the flap is drafted.
  const entry = new Map(mesh.seams.filter(s => s.join === 'pocket').flatMap(s => s.pairs));
  const matches = mesh.seams.filter(s => (s.a === 'side panel' && s.b === 'front') || (s.a === 'sidebody' && s.b === 'forepart'))
    .flatMap(s => s.pairs).map(([a, upper]) => {
      const b = entry.get(upper) ?? upper;
      return {
        y: rest[2*a+1]!, dx: rest[2*b]! - rest[2*a]!, dy: rest[2*b+1]! - rest[2*a+1]!,
      };
    }).sort((a,b) => a.y - b.y);
  const uv = new Float32Array(size * 3);
  source.forEach((vertex, i) => {
    const v = entry.get(vertex) ?? vertex;
    const label = panels[panelOf[v]!]!;
    const mirror = label.endsWith(' mirrored');
    const piece = label.replace(/ mirrored$/, '');
    let x = rest[2*v]! * (mirror ? -1 : 1), y = rest[2*v+1]!;
    if ((piece === 'side panel' || piece === 'sidebody') && matches.length) {
      const k = matches.findIndex(m => m.y >= y);
      const b = matches[k] ?? matches[matches.length-1]!;
      const a = matches[k-1] ?? b;
      const t = b.y === a.y ? 0 : (y-a.y)/(b.y-a.y);
      x += a.dx + t*(b.dx-a.dx);
      y += a.dy + t*(b.dy-a.dy);
    } else if (piece !== 'front' && piece !== 'forepart') return;
    uv.set([x, y, mirror ? -1 : 1], 3*i);
  });
  return uv;
}

/** A modulating texture keeps checks and weave continuous under the raised
 * edges. Use one half per front so the breast welt appears only on the left. */
export function pocketTexture(pockets: CoatPockets, metric: boolean, mesh: DrapeMesh, source: readonly number[], size: number, raised = false) {
  const { hip, breast, breastFlap } = pockets;
  const points = [...hip.flat(), ...(breast ?? []), ...(breastFlap ?? [])];
  const unit = metric ? CM_PER_IN : 1;
  const resolution = 64;
  const scale = resolution / unit;
  const left = Math.min(...points.map(p => p.x)) - unit;
  const top = Math.max(...points.map(p => p.y)) + unit;
  const width = Math.ceil((Math.max(...points.map(p => p.x)) + unit - left) * scale);
  const atlas = document.createElement('canvas');
  atlas.width = width * 2;
  atlas.height = Math.ceil((top - Math.min(...points.map(p => p.y)) + unit) * scale);
  const ctx = atlas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, atlas.width, atlas.height);

  function draw(ring: readonly Point[], mouth: readonly Point[], underFlap = false) {
    // A breast welt sits close to the cloth. Keep the dark line at its opening.
    const welt = ring === breast && pockets.style !== 'patch';
    const path = new Path2D();
    for (const p of ring) path.lineTo(p.x, p.y);
    path.closePath();
    ctx.save();
    ctx.shadowColor = welt ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.68)';
    ctx.shadowOffsetY = resolution * (welt ? 0.025 : 0.09);
    ctx.shadowBlur = resolution * (welt ? 0.04 : 0.08);
    ctx.fillStyle = underFlap ? '#808080' : '#878787';
    ctx.fill(path);
    ctx.restore();
    if (!underFlap) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = welt ? '#666' : '#444';
      ctx.lineWidth = (welt ? 0.025 : 0.055) * unit;
      ctx.stroke(path);
      ctx.save();
      ctx.clip(path);
      ctx.translate(0, -ctx.lineWidth);
      ctx.strokeStyle = welt ? '#999' : '#aaa';
      ctx.stroke(path);
      ctx.restore();
    }
    ctx.beginPath();
    for (const p of mouth) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = '#202020';
    ctx.lineWidth = (underFlap ? 0.14 : 0.085) * unit;
    ctx.stroke();
  }
  // A jetted run ends with a separate slit after the closed outline.
  const jets = pockets.style === 'jets';
  for (const side of [0, 1]) {
    ctx.setTransform(scale, 0, 0, -scale, side * width - left * scale, top * scale);
    if (hip.length) draw((jets ? hip.slice(0,-1) : hip).map(([p]) => p), jets ? hip.at(-1)! : hip[0]!, raised);
    if (pockets.patchFlap) draw(pockets.patchFlap, pockets.patchFlap.slice(2));
    if ((side === 0 || breastFlap || pockets.patrol || pockets.style === 'welts') && breast) draw(breast, breast.slice(0,2));
    if (pockets.pleat) draw(pockets.pleat, []);
    if (breastFlap && pockets.style === 'flap') {
      if (side === 0) draw(breastFlap, breastFlap.slice(0, 2), raised);
    } else if (breastFlap) draw(breastFlap, breastFlap.slice(2));
    if (pockets.patrol) {
      const { pleats, breastFlap, sideFlap } = pockets.patrol;
      for (const [a, b] of pleats) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 0.055;
        ctx.stroke();
      }
      for (const flap of [breastFlap, sideFlap]) draw(flap.map(([a]) => a), flap[0]!);
    }
  }
  const uv = pocketCoordinates(mesh, source, size);
  for (let i = 0; i < uv.length; i += 3) {
    if (!uv[i+2]) continue;
    uv[i] = (uv[i]! * unit - left) * scale / width;
    uv[i+1] = (top - uv[i+1]! * unit) * scale / atlas.height;
  }
  return { atlas, uv };
}
