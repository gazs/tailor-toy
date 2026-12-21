import { unmirrored } from '../draft/sewingPlan';
import type { Form, Mark } from './body';
import type { DrapeGarment } from './garments';
import type { DrapeMesh } from './mesh';

/** Find the actual skin on the centre plane, not the widest part of a section. */
export function axisMarks(form: Form): Mark[] {
  const marks: Mark[] = [];
  for (const name of ['nape','chest','waist','seat'] as const) {
    const {y,z,b} = form.levels[name];
    const distance = (offset: number) => form.distance({x:0,y,z:z+offset});
    if (distance(0) > 0) continue;
    for (const side of [-1,1]) {
      if (name === 'nape' && side > 0) continue;
      let lo = 0, hi = b + 2;
      if (distance(side*hi) < 0) continue;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi)/2;
        if (distance(side*mid) < 0) lo = mid;
        else hi = mid;
      }
      const label = name === 'nape' ? name : name + ' at centre ' + (side < 0 ? 'back' : 'front');
      marks.push({label, at:{x:0,y,z:z+side*hi}});
    }
  }
  return marks;
}

export interface DraftAnchor {
  label: string;
  panel: string;
  vertices: [number,number?,number?];
  landmark: boolean;
  weights: number[];
}

/** Bind marks in the same flat coordinates as the printed draft.
 * Offcuts have no cloth beneath them and cannot hold a tape endpoint. */
export function draftAnchors(mesh: DrapeMesh, garment: DrapeGarment) {
  const anchors: DraftAnchor[] = [];
  const {faces, rest, panelOf} = mesh;
  const vertex = (v: number, label: string) => anchors.push({
    panel:unmirrored(mesh.panels[panelOf[v]!]!), label, landmark:true, vertices:[v], weights:[1],
  });
  const y = (v: number) => rest[2*v+1]!;
  for (const seam of mesh.seams) {
    if (!seam.pairs.length) continue;
    if (seam.join === 'shoulderSeam') {
      const a = seam.pairs[0]![0], b = seam.pairs.at(-1)![0];
      vertex(y(a) < y(b) ? a : b, 'shoulder point');
      vertex(y(a) < y(b) ? b : a, 'side neck');
    }
    if (seam.join === 'forearmSeam' || seam.join === 'hindarmSeam') {
      const a = seam.pairs[0]![0], b = seam.pairs.at(-1)![0];
      vertex(y(a) < y(b) ? a : b, 'sleeve hem');
    }
    if (seam.join !== 'centreBackSeam' || seam.a !== 'back') continue;
    const row = seam.pairs.map(([v]) => v);
    const top = row.reduce((a,b) => y(a)>y(b) ? a : b);
    const waist = garment.waist;
    if (waist === undefined) continue;
    if (Math.abs(y(top)-waist-garment.form.levels.nape.y+garment.form.levels.waist.y) < 2) vertex(top,'nape');
    for (let i = 1; i < row.length; i++) {
      const a = row[i-1]!, b = row[i]!;
      const t = (waist-y(a))/(y(b)-y(a));
      if (!(t >= 0 && t <= 1)) continue;
      anchors.push({panel:seam.a,label:'draft waist at centre back',landmark:true,vertices:[a,b],weights:[1-t,t]});
      break;
    }
  }
  mesh.panels.forEach((panel,id) => {
    const piece = unmirrored(panel);
    for (const mark of garment.draftPrint?.[piece] ?? []) {
      if (mark.kind !== 'mark') continue;
      const x = panel === piece ? mark.at.x : -mark.at.x, y = -mark.at.y;
      for (let i=0; i<faces.length; i+=3) {
        const a=faces[i]!, b=faces[i+1]!, c=faces[i+2]!;
        if (panelOf[a] !== id) continue;
        const ax=rest[2*a]!, ay=rest[2*a+1]!;
        const bx=rest[2*b]!-ax, by=rest[2*b+1]!-ay;
        const cx=rest[2*c]!-ax, cy=rest[2*c+1]!-ay;
        const det=bx*cy-by*cx;
        if (!det) continue;
        const u=((x-ax)*cy-(y-ay)*cx)/det, v=(bx*(y-ay)-by*(x-ax))/det;
        if (Math.min(u,v,1-u-v) < -1e-6) continue;
        anchors.push({panel:piece,label:piece+' '+mark.label,landmark:false,vertices:[a,b,c],weights:[1-u-v,u,v]});
        break;
      }
    }
  });
  return anchors;
}

export function anchorPoint(anchor: DraftAnchor, positions: Float32Array) {
  const at = (k: number) => anchor.weights.reduce((total,weight,i) =>
    total + weight*positions[3*anchor.vertices[i]!+k]!, 0);
  return {x:at(0),y:at(1),z:at(2)};
}
