import type { DrapeMesh } from './mesh';
import type { DrapeGarment } from './garments';
import { unmirrored } from '../draft/sewingPlan';

/** Paint in the flat mesh frame. A separate tile per panel keeps labels
 * legible on both halves and prevents overlapping drafts sharing ink. */
export function draftPrint(mesh: DrapeMesh, garment: DrapeGarment) {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 2048;
  const ctx = atlas.getContext('2d')!;
  const uv = new Float32Array(mesh.panelOf.length * 2);
  const tiles: ((x: number, y: number) => [number, number])[] = [];
  const cols = Math.ceil(Math.sqrt(mesh.panels.length * 2));
  const width = Math.floor(atlas.width / cols);
  const height = Math.floor(atlas.height / Math.ceil(mesh.panels.length / cols));
  const paper = '#fff5da';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  mesh.panels.forEach((name, panel) => {
    const vertices: number[] = [];
    mesh.panelOf.forEach((p, i) => { if (p === panel) vertices.push(i); });
    if (!vertices.length) return;
    const sign = name.endsWith(' mirrored') ? -1 : 1;
    const X = (i: number) => sign * mesh.rest[i*2]!;
    const Y = (i: number) => -mesh.rest[i*2+1]!;
    const xs = vertices.map(X), ys = vertices.map(Y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const bands = /^(topside|underside)( mirrored)?$/.test(name) && garment.turnUp;
    const hem = Math.max(...ys);
    const x1 = Math.max(...xs), y1 = hem + (bands ? bands.reduce((a,b) => a+b, 0) : 0);
    const scale = Math.min((width-20)/(x1-x0), (height-20)/(y1-y0));
    const left = panel % cols * width, top = Math.floor(panel/cols) * height;
    tiles[panel] = (x,y) => [(left+10+(sign*x-x0)*scale)/atlas.width, (top+10+(-y-y0)*scale)/atlas.height];
    for (const i of vertices) uv.set(tiles[panel]!(mesh.rest[2*i]!,mesh.rest[2*i+1]!),2*i);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.translate(left+10-x0*scale, top+10-y0*scale);
    ctx.scale(scale, scale);
    const line = (x: number, y: number, u: number, v: number, colour: string, weight: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = weight;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
    };
    // The grid is in real inches, independent of the draft's native units.
    for (let x = Math.ceil(x0); x <= x1; x++) line(x,y0,x,y1,'#c1cebf',0.035);
    for (let y = Math.ceil(y0); y <= y1; y++) line(x0,y,x1,y,'#c1cebf',0.035);
    if (bands) {
      let fold = hem;
      for (const depth of bands) {
        line(x0,fold,x1,fold,'#167078',0.06);
        fold += depth;
      }
    }
    const piece = unmirrored(name);
    const marks = garment.draftPrint?.[piece] ?? [];
    for (const a of marks) {
      if (a.kind !== 'guide') continue;
      ctx.setLineDash(a.role === 'sweep' ? [0.22,0.09] : []);
      line(a.a.x,a.a.y,a.b.x,a.b.y,a.role === 'construction' ? '#167078' : '#39516d',0.055);
    }
    ctx.setLineDash([]);
    for (const s of mesh.seams) {
      const k = s.a === name ? 0 : s.b === name ? 1 : undefined;
      if (k === undefined || s.join === 'fastening') continue;
      for (let j=1; j<s.pairs.length; j++) {
        const a = s.pairs[j-1]![k], b = s.pairs[j]![k];
        line(X(a),Y(a),X(b),Y(b),'#815931',0.085);
      }
    }
    // Query the actual triangulated panel, including dart openings and crops.
    const mask = new Path2D();
    for (let i=0; i<mesh.faces.length; i+=3) {
      const a=mesh.faces[i]!, b=mesh.faces[i+1]!, c=mesh.faces[i+2]!;
      if (mesh.panelOf[a] !== panel) continue;
      mask.moveTo(X(a),Y(a)); mask.lineTo(X(b),Y(b)); mask.lineTo(X(c),Y(c)); mask.closePath();
    }
    const inside = (x: number, y: number) =>
      ctx.isPointInPath(mask,left+10+(x-x0)*scale,top+10+(y-y0)*scale);
    const used: [number,number,number][] = [];
    // Draw text at normal canvas font sizes, then scale down to inches.
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const a of marks) {
      if (a.kind !== 'mark') continue;
      const {x,y} = a.at;
      const on = inside(x,y);
      const w = Math.max(0.22, ctx.measureText(a.label).width/200+0.06);
      // The forearm rolls away just beyond point 2. Keep the number
      // towards the crown so it can be read from the front quarter.
      const pitch = piece === 'topsleeve' && a.label === '2';
      let at: [number,number] | undefined;
      // Offset labels inward from cut-edge marks. Preserve the true dot
      // wherever possible, with an open ring at the seam for an offcut.
      for (let r=0.48; r<=1.55 && !at; r+=0.17) {
        for (let j=0; j<16; j++) {
          const u=x+r*Math.cos(j*Math.PI/8), v=y+r*Math.sin(j*Math.PI/8);
          if (pitch && (u > x-1.04 || v > y)) continue;
          if (used.some(([px,py,pw])=>Math.abs(px-u)<pw+w && Math.abs(py-v)<0.59)) continue;
          if ([u-w,u+w].every(h=>inside(h,v-0.26)&&inside(h,v+0.26))) { at=[u,v]; break; }
        }
      }
      if (!at) continue;
      const [u,v] = at;
      let t=0;
      if (!on) {
        while (t<1 && !inside(x+(u-x)*t,y+(v-y)*t)) t+=0.025;
        if (t*Math.hypot(u-x,v-y)>0.48) continue;
        t+=0.08/Math.hypot(u-x,v-y);
      }
      const px=x+(u-x)*t, py=y+(v-y)*t;
      used.push([u,v,w]);
      line(px,py,u,v,'#a13520',0.045);
      ctx.beginPath(); ctx.arc(px,py,0.095,0,Math.PI*2);
      ctx.fillStyle=on ? '#b62e18' : paper; ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(u,v);
      const roll = garment.folds[piece]?.[0];
      const atRoll = roll?.[0], endRoll = roll?.at(-1);
      const turned = piece === 'collar' || (piece === 'forepart' && atRoll && endRoll &&
        (u-atRoll.x)*(endRoll.y-atRoll.y) < (v-atRoll.y)*(endRoll.x-atRoll.x));
      ctx.scale((turned ? sign : -sign)/100,0.01);
      ctx.strokeStyle=paper; ctx.lineWidth=10.5;
      ctx.strokeText(a.label,0,0);
      ctx.fillStyle='#8e1e11'; ctx.fillText(a.label,0,0);
      ctx.restore();
    }
    ctx.restore();
  });
  return { atlas, uv, point: (panel: number, p: { x: number; y: number }) => tiles[panel]!(p.x,p.y) };
}
