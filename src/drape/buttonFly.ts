import type { DrapeMesh } from './mesh';

// Dellafera, MTOC I pp. 275–278, Diagrams 75–76. The faced left
// front covers the buttonholes. The right catch is a separate panel.
export const CATCH = 'button catch';
export const FLY_WIDTH = 1.75;
export const FLY_SETBACK = 1 / 8;

export function buttonFly(m: DrapeMesh): DrapeMesh {
  const seam = m.seams.find(s => s.join === 'flySeam')!;
  const x = (v: number) => m.rest[2*v]!, y = (v: number) => m.rest[2*v+1]!;
  const run = [...seam.pairs];
  if (y(run[0]![0]) < y(run.at(-1)![0])) run.reverse();
  // Keep the tack inside the 3½″ fork stay. The exact notch and
  // four button positions are fitting choices for Diagram 69.
  const tack = run.findIndex(([v]) => y(v) <= y(run.at(-1)![0]) + 3.25);
  if (tack < 6) throw Error('Insufficient fly length for button catch');
  const opening = run.slice(0, tack + 1);
  const rest = [...m.rest], faces = [...m.faces], panelOf = [...m.panelOf];
  const attachment: [number, number][] = [], buttons: [number, number][] = [];
  const add = (u: number, h: number) => {
    rest.push(u, h);
    return panelOf.push(m.panels.length) - 1;
  };
  const left = m.panels.indexOf(seam.b);
  const intervals = new Set(Array.from({length: 4}, (_, i) => Math.round((i + .5) * (tack - 1) / 4)));
  let length = 0;
  for (const [i, [right, cover]] of opening.entries()) {
    const a = add(x(cover), y(cover));
    attachment.push([right, a]);
    if (i) {
      const prev = opening[i-1]![1];
      length += Math.hypot(x(cover)-x(prev), y(cover)-y(prev));
    }
    if (i === tack) {
      faces.push(a-3, a-2, a, a-2, a-1, a);
      break;
    }
    // Lay the catch behind the left front. Register each button to
    // an actual cloth vertex so closing it introduces no initial shear.
    const width = (FLY_WIDTH - FLY_SETBACK) * (i === tack-1 ? .7 : 1);
    let u = x(cover) - .625, h = y(cover);
    if (intervals.has(i)) {
      let best = Infinity, hole = -1;
      m.panelOf.forEach((panel, v) => {
        if (panel !== left) return;
        const d = Math.hypot(x(v)-u, y(v)-h);
        if (d < best && x(cover)-x(v) > .25 && x(cover)-x(v) < width-.2 && Math.abs(y(v)-h) < .45) {
          best = d;
          hole = v;
        }
      });
      if (hole < 0) throw Error('No cloth at fly buttonhole');
      u = x(hole);
      h = y(hole);
      buttons.push([hole, a+1]);
    }
    add(u, h);
    add(x(cover)-width, y(cover));
    if (i) for (const b of [a-3, a-2]) faces.push(b, b+1, b+3, b+1, b+4, b+3);
  }
  return {
    ...m, panels: [...m.panels, CATCH], missing: {...m.missing, [CATCH]: 0},
    rest: Float64Array.from(rest), faces: Uint32Array.from(faces), panelOf: Uint16Array.from(panelOf),
    flyOpening: opening,
    seams: [
      ...m.seams.map(s => s === seam ? {...s, pairs: run.slice(tack), lengthA: s.lengthA-length, lengthB: s.lengthB-length} : s),
      {join: 'buttonCatch', a: seam.a, b: CATCH, pairs: attachment, lengthA: length, lengthB: length},
      {join: 'fastening', a: seam.b, b: CATCH, pairs: buttons, lengthA: 0, lengthB: 0},
    ],
  };
}

// Diagram 79. Topstitch only the outer left cloth. Keep the holes
// concealed inside against the button catch.
export function flyStitching(mesh: DrapeMesh, source: readonly number[], size: number) {
  const edge = mesh.flyOpening!.map(([, v]) => ({ x: mesh.rest[2*v]!, y: mesh.rest[2*v+1]! }));
  const tack = edge.at(-1)!;
  const left = Math.min(...edge.map(p => p.x)) - FLY_WIDTH - .5;
  const top = edge[0]!.y + .5;
  const atlas = document.createElement('canvas');
  const scale = 96;
  const width = Math.ceil((Math.max(...edge.map(p => p.x)) - left + .5) * scale);
  atlas.width = width * 2;
  atlas.height = Math.ceil((top - tack.y + .5) * scale);
  const ctx = atlas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  ctx.setTransform(scale, 0, 0, -scale, -left*scale, top*scale);
  ctx.beginPath();
  for (const p of edge) {
    if (p.y - tack.y > 1.5) ctx.lineTo(p.x - FLY_WIDTH, p.y);
  }
  ctx.quadraticCurveTo(tack.x - FLY_WIDTH, tack.y + .2, tack.x, tack.y);
  ctx.strokeStyle = '#646464';
  ctx.lineWidth = .04;
  ctx.stroke();
  ctx.setLineDash([.08, .05]);
  ctx.strokeStyle = '#aaaaaa';
  ctx.lineWidth = .02;
  ctx.stroke();
  const uv = new Float32Array(size*3);
  const panel = mesh.panels.indexOf('topside mirrored');
  source.forEach((v, i) => {
    if (mesh.panelOf[v] === panel) uv.set([(mesh.rest[2*v]! - left)*scale/width,
      (top - mesh.rest[2*v+1]!)*scale/atlas.height, 1], 3*i);
  });
  return { atlas, uv };
}
