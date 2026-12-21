import { CM_PER_IN } from '../units';
import type { Form } from './body';
import type { Camera, ScreenPoint, Surface, SurfaceHit } from './glView';

export type Point = [number, number, number];
const delta = (a: Point, b: Point): Point => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a: Point, b: Point) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a: Point, b: Point): Point =>
  [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

/** Follow each sampled triangle as it moves. A missing sample or a large
 * depth jump means the visible section has broken, so don't measure air. */
export function surfaceTape(hits: readonly (SurfaceHit | null)[], surfaces: readonly Surface[], view?: Camera, acrossSeams = false) {
  const samples: Point[] = [];
  for (const hit of hits) {
    // A seam may leave a sliver of background between adjacent panels.
    // Bound the bridge in actual inches between the two contact points.
    if (!hit && acrossSeams) continue;
    if (!hit) return;
    const surface = surfaces.find(s => s.faces === hit.surface.faces);
    if (!surface) return;
    const { triangle: [a,b,c], u, w } = hit;
    const p = surface.positions;
    const at = (k: number) => (1-u-w)*p[3*a+k]! + u*p[3*b+k]! + w*p[3*c+k]!;
    const point: [number, number, number] = [at(0), at(1), at(2)];
    const prev = samples.at(-1);
    if (prev) {
      const step = Math.hypot(point[0]-prev[0], point[1]-prev[1], point[2]-prev[2]);
      // Samples are about 1/12 inch apart in the view. Allow steep slopes.
      if (!(step <= (acrossSeams ? 1.5 : 0.75))) return;
    }
    samples.push(point);
  }

  // Tighten around the outer convex chain in the original viewing section.
  // High points support the tape, while hollows below it are bridged.
  if (samples.length < 2) return { points: samples, length: 0 };
  const { azimuth = 0, elevation = 0, midY = 0, distance } = view ?? {};
  const first = samples[0]!;
  const r = (distance ?? 1)*Math.cos(elevation);
  const eye: Point = [-Math.sin(azimuth)*r, (distance ?? 1)*Math.sin(elevation), Math.cos(azimuth)*r];
  if (distance) eye[1] += midY;
  const normal = cross(delta(samples.at(-1)!, first), distance ? delta(eye,first) : eye);
  const points: Point[] = [];
  for (const p of samples) {
    while (points.length >= 2) {
      const a = points.at(-2)!, b = points.at(-1)!;
      if (dot(cross(delta(b,a), delta(p,b)), normal) < 0) break;
      points.pop();
    }
    points.push(p);
  }
  const length = points.reduce((sum,p,i) => i ? sum + Math.hypot(...delta(p,points[i-1]!)) : 0, 0);
  return { points, length };
}

/** Project each graduation at its physical distance along the tightened tape. */
export function tapeSvg(points: Point[], project: (p: Point) => ScreenPoint, metric: boolean, offset = 0) {
  if (points.length < 2) return '';
  const path = points.map(p => project(p).join(',')).join(' ');
  const divisions = metric ? 10 : 8;
  const pitch = 1 / (divisions * (metric ? CM_PER_IN : 1));
  const marks: string[] = [];
  let along = offset, tick = Math.floor(offset / pitch) + 1;
  let lastLabel = project(points[0]!);
  const end = project(points.at(-1)!);
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1]!, b = points[i]!;
    const [dx,dy,dz] = delta(b,a);
    const length = Math.hypot(dx,dy,dz);
    if (!length) continue;
    const [ax,ay] = project(a), [bx,by] = project(b);
    const angle = Math.atan2(by-ay,bx-ax)*180/Math.PI;
    const spacing = Math.hypot(bx-ax,by-ay)*pitch/length;
    for (; tick*pitch <= along+length; tick++) {
      const major = tick % divisions === 0, half = tick % (divisions/2) === 0;
      if (!major && !half && spacing < 2 && (metric || tick%2 || spacing < 1)) continue;
      if (!major && spacing*divisions < 6) continue;
      const t = (tick*pitch-along)/length;
      const [x,y] = project([a[0]+t*dx,a[1]+t*dy,a[2]+t*dz]);
      const label = major && Math.hypot(x-lastLabel[0],y-lastLabel[1]) >= 17 && Math.hypot(x-end[0],y-end[1]) >= 12;
      if (label) lastLabel = [x,y];
      const size = major ? 6 : half ? 4 : 2.5;
      marks.push(`<g transform="translate(${x} ${y}) rotate(${angle})">
        <path d="M0 -9v${size}" stroke="#392c16" stroke-width="${major ? 1.4 : 1}"/>
        ${label ? `<text transform="translate(0 3) rotate(${Math.abs(angle)>90 ? 180 : 0})" text-anchor="middle" dominant-baseline="central"
          style="stroke:none;fill:#392c16;font:700 9px system-ui">${tick/divisions}</text>` : ''}
      </g>`);
    }
    along += length;
  }
  return `<g class="measuring-tape" fill="none" stroke-linejoin="round">
    <polyline points="${path}" stroke="#49361e" stroke-width="20"/>
    <polyline points="${path}" stroke="#ffda71" stroke-width="18"/>
    ${marks.join('')}</g>`;
}

/** Trace towards the actual eye, including perspective. Ignore grazing
 * contacts with the skin so a tape resting on it remains legible. */
export function behindBody(form: Form, view: Camera) {
  const {azimuth, elevation, distance, midY} = view;
  const r = Math.cos(elevation);
  const forward: Point = [-Math.sin(azimuth)*r,Math.sin(elevation),Math.cos(azimuth)*r];
  return (p: Point) => {
    let direction = forward;
    if (distance) {
      const ray = delta([forward[0]*distance, midY+forward[1]*distance, forward[2]*distance],p);
      const d = Math.hypot(...ray);
      direction = [ray[0]/d,ray[1]/d,ray[2]/d];
    }
    for (let t = 0.15; t < 32;) {
      const x=p[0]+direction[0]*t, y=p[1]+direction[1]*t, z=p[2]+direction[2]*t;
      const gap=form.distance({x,y,z});
      if (gap < -0.06) return true;
      t += Math.max(0.2,gap*0.85);
    }
    return false;
  };
}

/** Split at visibility changes without restarting the graduation scale. */
export function renderTape(points: Point[], project: (p: Point) => ScreenPoint, metric: boolean,
  hidden: (p: Point) => boolean) {
  if (points.length < 2) return '';
  const front: string[] = [], back: string[] = [];
  let run = [points[0]!], covered = hidden(points[0]!), offset = 0, length = 0;
  function flush() {
    if (run.length < 2) return;
    if (covered) {
      const path = run.map(p => project(p).join(',')).join(' ');
      back.push(`<polyline class="tape-behind" points="${path}" fill="none" stroke="#ffdb76" opacity=".65" stroke-width="5" stroke-dasharray="6 5"/>`);
    } else front.push(tapeSvg(run,project,metric,offset));
    offset = length;
    run = [run.at(-1)!];
  }
  for (let i=1; i<points.length; i++) {
    const a=points[i-1]!, b=points[i]!, diff=delta(b,a);
    const span=Math.hypot(...diff), steps=Math.max(1,Math.ceil(span/0.25));
    for (let j=1; j<=steps; j++) {
      const t=j/steps;
      const p: Point = [a[0]+t*diff[0],a[1]+t*diff[1],a[2]+t*diff[2]];
      const next = hidden(p);
      length += span/steps;
      run.push(p);
      if (next !== covered) { flush(); covered = next; }
    }
  }
  flush();
  return back.join('')+front.join('');
}
