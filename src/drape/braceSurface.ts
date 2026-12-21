import type { Vec3 } from './body';
import { button, delta, mix, move, norm, type Braces } from './braces';
import { rgb, type Surface } from './glView';

const unit = (p: Vec3) => {
  const s = 1/(norm(p) || 1);
  return {x:p.x*s,y:p.y*s,z:p.z*s};
};
const cross = (a: Vec3,b: Vec3) => ({ x:a.y*b.z-a.z*b.y, y:a.z*b.x-a.x*b.z, z:a.x*b.y-a.y*b.x });
const web = rgb('#743146'), edge = rgb('#381a29'), stripe = rgb('#dfbd8a');
const hide = rgb('#743e26'), welt = rgb('#432217'), horn = rgb('#241917'), brass = rgb('#d8ac5c');

export function braceSurface(fit: Braces) {
  const positions: number[] = [], colours: number[] = [], faces: number[] = [], gloss: number[] = [];
  function vertex(p: Vec3, c: number[]) {
    positions.push(p.x,p.y,p.z);
    colours.push(...c);
    gloss.push(c === brass ? .9 : c === horn ? .55 : .06);
    return gloss.length-1;
  }
  function frame(path: Vec3[], i: number) {
    const p = path[i]!, normal = fit.normal(p);
    // Average the direction over several rows on the shoulder so
    // adjacent strips do not twist at a change in body contour.
    const span = path.length > 20 ? 3 : 1;
    const along = unit(delta(path[Math.min(i+span,path.length-1)]!,path[Math.max(i-span,0)]!));
    return {p, normal, along, across:unit(cross(along,normal))};
  }
  function ribbon(path: Vec3[], leather = false) {
    const cuts = leather ? [-1,-.8,0,.8,1] : [-1,-.94,-.83,-.71,-.65,0,.65,.71,.83,.94,1];
    const yarn = leather ? [welt,hide,hide,hide,welt] : [edge,edge,stripe,web,web,web,web,web,stripe,edge,edge];
    path.forEach((point,i) => {
      const {across,normal} = frame(path,i);
      const width = leather ? .19+.1*Math.max(0,1-i/3) : .625;
      for (let j=0;j<cuts.length;j++) {
        const p = move(point,across,width*cuts[j]!);
        const v = vertex(fit.outside(move(p,normal,leather ? .065 : .01),leather ? .1 : .06),yarn[j]!);
        const a = v-cuts.length;
        if (i && j) faces.push(a-1,a,v, a-1,v,v-1);
      }
    });
  }
  function patch(path: Vec3[], i: number, width: number, height: number, c: number[], offset: number, round = false) {
    const {p,normal,across} = frame(path,i);
    // Hardware lies flat on the surface even when the tab arches away.
    const along = unit(cross(normal,across));
    const centre = move(p,normal,offset);
    const id = vertex(centre,c), n = round ? 20 : 4;
    for (let j=0;j<n;j++) {
      const angle = (j + (round ? 0 : .5))*2*Math.PI/n;
      const r = round ? .5 : Math.SQRT1_2;
      vertex(move(move(centre,along,height*r*Math.sin(angle)),across,width*r*Math.cos(angle)),c);
      faces.push(id,id+1+j,id+1+(j+1)%n);
    }
  }
  const [rear,...front] = fit.branches;
  for (const branch of fit.branches) {
    const {path} = branch;
    ribbon(path);
    patch(path,0,1.34,.7,hide,.07);
    patch(path,0,1.04,.085,brass,.1);
    if (front.includes(branch)) {
      // A sliding brass adjuster with the web showing through its frame.
      patch(path,14,1.46,.81,brass,.09);
      patch(path,14,1.22,.6,web,.11);
      patch(path,14,1.26,.12,brass,.135);
    }
  }
  patch(rear!.path,rear!.path.length-1,1.85,1.8,hide,.13,true);
  patch(rear!.path,rear!.path.length-1,.26,.26,brass,.16,true);
  const fixed = [positions.length,faces.length,gloss.length] as const;
  let previous: Float32Array | undefined, surface: Surface;
  return (P: Float32Array): Surface => {
    if (previous === P) return surface;
    previous = P;
    // Only the leather ends below the forks follow the moving cloth.
    positions.length = colours.length = fixed[0];
    faces.length = fixed[1];
    gloss.length = fixed[2];
    for (const {ids,path} of fit.branches) for (const v of ids) {
      const p = button(P,v);
      // Lift the leather over the edge of the cloth above the button.
      const outward = fit.normal(p);
      // The raised back peaks stand proud of the lumbar hollow.
      // Bring the tab out early, then ease it back to the web.
      const raised = ids === rear!.ids && fit.highBack;
      const tab = Array.from({length:15}, (_,i) => {
        const t = i/14;
        const q = mix(p,path[0]!,t);
        const lift = raised ? (.07+6*t)*(1-t)**3 : 1.2*t*(1-t)**2;
        return fit.outside(move(q,outward,lift),.075);
      });
      ribbon(tab,true);
      patch(tab,0,.65,.7,hide,.095,true);
      patch(tab,0,.46,.46,horn,.13,true);
      patch(tab,0,.16,.16,stripe,.15,true);
    }
    surface = {positions:Float32Array.from(positions), faces:Uint32Array.from(faces),
      colours:Float32Array.from(colours), gloss:Float32Array.from(gloss)};
    return surface;
  };
}
