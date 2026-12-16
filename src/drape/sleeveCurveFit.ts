import type { Path, Point } from '../geom/types';
import type { DrapeMesh } from './mesh';
import { unmirrored } from '../draft/sewingPlan';

/** Move nearby rest vertices with the edited curve, tapering into the panel interior. */
export function sleeveCurveFit(mesh: Pick<DrapeMesh, 'rest' | 'panelOf' | 'panels'>, originals: Path[], curves: Path[]): Float64Array {
  const result = mesh.rest.slice();
  const point = (path: Path, i: number, t: number): Point => {
    const s = path.segments[i]!, a = i ? path.segments[i - 1]!.to : path.start;
    if (s.kind === 'line') return { x: a.x + (s.to.x-a.x)*t, y: a.y + (s.to.y-a.y)*t };
    const u=1-t;
    return {x:u*u*u*a.x+3*u*u*t*s.c1.x+3*u*t*t*s.c2.x+t*t*t*s.to.x, y:u*u*u*a.y+3*u*u*t*s.c1.y+3*u*t*t*s.c2.y+t*t*t*s.to.y};
  };
  const samples = originals.map((path,n) => path.segments.flatMap((_,i) => Array.from({length:17},(_,k) => {
    const a=point(path,i,k/16), b=point(curves[n]!,i,k/16);
    // Editor coordinates are y-down. The editor rotates the sleeve crown up; the mesh lies alongside the body.
    return n === 0 ? {x:a.x,y:-a.y,dx:b.x-a.x,dy:a.y-b.y}
      : {x:30+a.x,y:-a.y,dx:b.x-a.x,dy:a.y-b.y};
  })));
  for (let v=0;v<mesh.panelOf.length;v++) {
    const label=mesh.panels[mesh.panelOf[v]!]!, name=unmirrored(label);
    const n=name==='forepart'?0:name==='topsleeve'?1:-1;
    if(n<0) continue;
    const sign=label.endsWith(' mirrored')?-1:1, x=mesh.rest[2*v]!*sign, y=mesh.rest[2*v+1]!;
    let closest=Infinity, chosen=samples[n]![0]!;
    for(const s of samples[n]!) { const d=(x-s.x)**2+(y-s.y)**2; if(d<closest){closest=d;chosen=s;} }
    const weight=Math.max(0,1-Math.sqrt(closest)/3)**2;
    result[2*v] = result[2*v]! + sign*chosen.dx*weight; result[2*v+1] = result[2*v+1]! + chosen.dy*weight;
  }
  return result;
}
