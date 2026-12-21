import type { Form } from './body';
import type { DrapeGarment } from './garments';
import { onScreen, type Camera, type ScreenPoint, type Surface, type SurfaceHit } from './glView';
import type { DrapeMesh } from './mesh';
import { behindBody, renderTape, surfaceTape, type Point } from './surfaceTape';
import { anchorPoint, axisMarks, draftAnchors, type DraftAnchor } from './tapeSnaps';

interface Scene {
  cam: Camera;
  form: Form;
  garment: DrapeGarment;
  mesh: DrapeMesh;
  hidden: Set<string>;
  surfaces: Surface[];
  cloth: Surface;
  showBody: boolean;
}
type Mark = { hit: SurfaceHit; name: string };
type Span = { hits: (SurfaceHit | null)[]; view: Camera };
type Route = { marks: Mark[]; spans: Span[]; placing: boolean };
const empty = (): Route => ({marks:[],spans:[],placing:true});
type Target = { screen: ScreenPoint; depth: number; name: string; anchor?: DraftAnchor; key: boolean };
const dist = (a: ScreenPoint,b: ScreenPoint) => Math.hypot(a[0]-b[0],a[1]-b[1]);

export function measureTool(canvas: HTMLCanvasElement, enabled: HTMLInputElement, scene: () => Scene,
  pick: (cam: Camera, a: ScreenPoint, b: ScreenPoint) => (SurfaceHit | null)[],
  draw: () => void, len: (n: number) => string) {
  const tools = document.getElementById('measure-tools')!;
  const readout = document.getElementById('ruler-readout')!;
  const button = (name: string) => document.querySelector<HTMLButtonElement>('#tape-'+name)!;
  const snap = button('snap'), undo = button('undo'), finish = button('finish');
  let route = empty(), preview: Route | undefined;
  let handles: ScreenPoint[] = [], line: ScreenPoint[] = [];
  let targets: Target[] = [];
  let hover: Mark | undefined, frame = 0;
  let drag: {id:number; start:ScreenPoint; ends:ScreenPoint[]; index:number; before:Route;
    initial:Route; moved:boolean} | undefined;
  const axes = new WeakMap<Form,ReturnType<typeof axisMarks>>();
  const bindings = new WeakMap<DrapeMesh,ReturnType<typeof draftAnchors>>();
  const pressed = (b: HTMLButtonElement) => b.getAttribute('aria-pressed') === 'true';
  const toggle = (b: HTMLButtonElement) => b.setAttribute('aria-pressed',String(!pressed(b)));
  const cursor = (ev: PointerEvent): ScreenPoint => {
    const box=canvas.getBoundingClientRect();
    return [ev.clientX-box.left,ev.clientY-box.top];
  };
  function clearHover() {
    cancelAnimationFrame(frame);
    preview = hover = undefined;
  }
  function reset() {
    clearHover();
    drag = undefined;
    route = empty();
    handles = line = [];
    tools.hidden = !enabled.checked;
    readout.textContent = '';
    canvas.style.cursor = enabled.checked ? 'crosshair' : '';
  }
  snap.onclick = () => { toggle(snap); clearHover(); draw(); };
  undo.onclick = () => {
    clearHover();
    route = {marks:route.marks.slice(0,-1), spans:route.spans.slice(0,-1), placing:true};
    draw();
  };
  finish.onclick = () => {
    clearHover();
    route = {...route,placing:!route.placing};
    draw();
  };
  window.addEventListener('keydown', ev => {
    if (!enabled.checked || drag || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey ||
        (ev.target instanceof Element && ev.target.closest('input:not(#ruler), textarea, select, button, [contenteditable]'))) return;
    if (ev.key === 'Enter' && !finish.disabled) finish.click();
    else if (ev.key === 'Backspace' && !undo.disabled) undo.click();
    else if (ev.key === 'Escape') { reset(); draw(); }
    else return;
    ev.preventDefault();
  });

  function updateTargets(s: Scene, hidden: (p:Point) => boolean) {
    targets = [];
    if (!pressed(snap)) return;
    const add = (name:string, at: {x:number;y:number;z:number}, anchor?:DraftAnchor) => {
      const key = !anchor || anchor.landmark;
      if (key && hidden([at.x,at.y,at.z])) return;
      if (anchor && !Number.isFinite(at.x+at.y+at.z)) return;
      const [x,y,depth] = onScreen(s.cam,canvas,at.x,at.y,at.z);
      if (targets.some(t => t.name === name && dist(t.screen,[x,y]) < 5)) return;
      targets.push({name,depth,screen:[x,y],key,...(anchor && {anchor})});
    };
    if (!axes.has(s.form)) axes.set(s.form,axisMarks(s.form));
    const front = Math.cos(s.cam.azimuth) > 0;
    for (const m of axes.get(s.form)!) {
      if (front === (m.label === 'nape' || m.label.endsWith('back'))) continue;
      add(m.label,m.at);
    }
    if (!s.surfaces.includes(s.cloth)) return;
    if (!bindings.has(s.mesh)) bindings.set(s.mesh,draftAnchors(s.mesh,s.garment));
    for (const a of bindings.get(s.mesh)!) {
      if (!s.hidden.has(a.panel)) add(a.label,anchorPoint(a,s.cloth.positions),a);
    }
  }

  function locate(at: ScreenPoint, ev: PointerEvent, onlySnap = false): Mark | undefined {
    const {cam,cloth} = scene();
    const radius = ev.pointerType === 'touch' ? 17 : 11;
    if (!ev.altKey && pressed(snap)) {
      const close = targets.filter(t => dist(t.screen,at) <= radius)
        .sort((a,b) => dist(a.screen,at)-dist(b.screen,at) + 5*(Number(b.key)-Number(a.key)));
      for (const t of close.slice(0,4)) {
        const hit = pick(cam,t.screen,t.screen)[0];
        if (t.anchor) {
          if (hit && hit.depth-t.depth > (t.key ? 1.3 : 0.4)) continue;
          // The renderer appends crease/facing duplicates after the original
          // vertices. Bind directly to the cut, even at a hem's silhouette.
          const {vertices,weights} = t.anchor;
          const [a,b=a,c=a] = vertices;
          const {x,y,z} = anchorPoint(t.anchor,cloth.positions);
          return {name:t.name,hit:{surface:cloth,on:'cloth',vertex:a,point:[x,y,z],depth:t.depth,
            triangle:[a,b,c],u:weights[1] ?? 0,w:weights[2] ?? 0}};
        }
        if (hit && Math.abs(hit.depth-t.depth) <= 1.6) return {hit,name:t.name};
      }
    }
    if (onlySnap) return;
    const hit = pick(cam,at,at)[0];
    return hit ? {hit,name:''} : undefined;
  }
  const project = (cam:Camera,p:Point):ScreenPoint => {
    const [x,y] = onScreen(cam,canvas,...p);
    return [x,y];
  };
  function span(a: Mark,b: Mark): Span {
    const {cam,surfaces} = scene();
    const at = (m:Mark) => project(cam,surfaceTape([m.hit],surfaces)?.points[0] ?? m.hit.point);
    const hits = pick(cam,at(a),at(b));
    hits[0] = a.hit;
    hits[hits.length-1] = b.hit;
    return {hits,view:cam};
  }
  function append(base:Route, mark:Mark): Route {
    const prev = base.marks.at(-1);
    return {marks:[...base.marks,mark],spans:prev ? [...base.spans,span(prev,mark)] : [],placing:true};
  }
  canvas.addEventListener('pointerleave', () => {
    if (preview || hover || frame) { clearHover(); frame = 0; draw(); }
  });
  canvas.addEventListener('pointermove', ev => {
    if (!enabled.checked || drag || ev.buttons || ev.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      const extending = route.placing && route.marks.length > 0;
      const p = cursor(ev);
      hover = handles.some(h => dist(h,p)<9) ? undefined : locate(p,ev,!extending);
      preview = extending && hover ? append(route,hover) : undefined;
      draw();
    });
  });
  function nearLine([x,y]:ScreenPoint) {
    return line.some(([bx,by],i) => {
      if (!i) return false;
      const [ax,ay] = line[i-1]!;
      const dx = bx-ax, dy = by-ay;
      const t = Math.max(0, Math.min(1, ((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1)));
      return Math.hypot(x-ax-t*dx,y-ay-t*dy)<11;
    });
  }
  function down(ev: PointerEvent) {
    if (!enabled.checked || ev.button !== 0 || ev.shiftKey || drag) return false;
    clearHover();
    draw();
    const start = cursor(ev), before = route;
    let index = handles.findIndex(p => dist(p,start)<(ev.pointerType==='touch' ? 16 : 9));
    if (index < 0 && !nearLine(start)) {
      const mark = locate(start,ev);
      if (!mark) return false;
      route = append(route.placing ? route : empty(),mark);
      index = route.marks.length-1;
    }
    draw();
    drag = {id:ev.pointerId,start,ends:handles.slice(),index,before,initial:route,moved:false};
    canvas.style.cursor = 'grabbing';
    return true;
  }
  function move(ev: PointerEvent) {
    if (!drag || drag.id !== ev.pointerId) return;
    const {start,ends,index,initial} = drag;
    const p = cursor(ev);
    if (!drag.moved && dist(start,p)<3) return;
    drag.moved = true;
    const dx=p[0]-start[0], dy=p[1]-start[1];
    if (initial.marks.length === 1 && !drag.before.marks.includes(initial.marks[0]!)) {
      const mark = locate(p,ev);
      if (!mark) return;
      route = {...append(initial,mark),placing:false};
    } else {
      const marks = initial.marks.slice();
      for (let i=0; i<ends.length; i++) {
        if (index !== -1 && i !== index) continue;
        const [x,y] = ends[i]!;
        const mark = locate([x+dx,y+dy],ev);
        if (!mark) return;
        marks[i] = mark;
      }
      const spans = initial.spans.map((old,i) => index < 0 || index === i || index === i+1
        ? span(marks[i]!,marks[i+1]!) : old);
      route = {marks,spans,placing:initial.placing};
    }
    draw();
  }
  function end(cancel = false) {
    cancelAnimationFrame(frame);
    if (drag && cancel) route=drag.before;
    else if (drag && !drag.moved && drag.before === route && route.marks.length>1 &&
      drag.index === route.marks.length-1) route = {...route,placing:!route.placing};
    drag = undefined;
    canvas.style.cursor = enabled.checked ? 'crosshair' : '';
    draw();
  }

  function svg() {
    if (!enabled.checked) return '';
    const s = scene(), metric = s.garment.plan.units === 'cm';
    const screen = (p:Point) => project(s.cam,p);
    const hidden = s.showBody ? behindBody(s.form,s.cam) : () => false;
    undo.disabled = !route.marks.length;
    finish.disabled = route.marks.length < 2;
    finish.setAttribute('aria-pressed',String(!route.placing));
    finish.title = route.placing ? 'Finish tape' : 'Continue from last point';
    finish.setAttribute('aria-label',finish.title);
    updateTargets(s,hidden);
    const current = preview ?? route;
    const points:Point[] = [];
    let length = 0, gap = false;
    for (const part of current.spans) {
      const tape = surfaceTape(part.hits,s.surfaces,part.view,true);
      if (!tape) { gap=true; break; }
      length += tape.length;
      points.push(...tape.points.slice(points.length ? 1 : 0));
    }
    const pins = current.marks.map(m => surfaceTape([m.hit],s.surfaces)?.points[0]);
    if (pins.some(p => !p)) { reset(); return ''; }
    handles = pins.slice(0,route.marks.length).map(p => screen(p!));
    line = gap ? [] : points.map(screen);
    const labels = current.marks.map(m => m.name).filter(Boolean);
    const value = gap ? 'Gap · add a point near the edge' : current.spans.length ? len(length) : '';
    const hint = !current.marks.length ? 'Pick points or drag. Shift-drag to orbit.'
      : current.placing ? current.marks.length === 1 ? 'Pick the next point' : 'Tap last point to finish' : '';
    readout.textContent = [value,labels.join(' → '),hint].filter(Boolean).join(' · ');
    let out = route.placing && !drag ? targets.filter(t => t.key).map(t =>
      `<path data-snap="${t.name}" transform="translate(${t.screen.join(' ')})" d="M0 -4 4 0 0 4 -4 0Z" fill="#16594f" stroke="white" opacity=".85"/>`).join('') : '';
    if (!gap) out += renderTape(points,screen,metric,hidden);
    const dot = (p:Point,name:string) => {
      const [x,y]=screen(p);
      return `<circle cx="${x}" cy="${y}" r="5" fill="${name?'#15675a':'#905320'}" opacity="${hidden(p)?0.4:1}" stroke="#fff5d2" stroke-width="2"/>`;
    };
    pins.forEach((p,i) => { out += dot(p!,current.marks[i]!.name); });
    if (hover?.name) {
      const [x,y]=screen(hover.hit.point);
      out += `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#15675a" stroke-width="2"/>
        <text x="${x+10}" y="${y-12}" fill="#15463b" font-size="12" font-weight="600">${hover.name}</text>`;
    }
    return out;
  }
  return {reset,down,move,end,svg,get pointer(){return drag?.id;}};
}
