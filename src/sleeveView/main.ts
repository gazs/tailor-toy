import { draftJacketPieces } from '../draft/mtoc/loungeJacketPieces';
import { draftSleevePieces } from '../draft/mtoc/sleevePieces';
import { cutLine } from '../draft/allowances';
import { flipPoint } from '../draft/pieces';
import { edgeLength } from '../geom/arclen';
import type { Path, Segment } from '../geom/types';
import { pageNav } from '../pages';
import './style.css';

const jacket = draftJacketPieces();
const sleeve = draftSleevePieces();
const world = (p: Path): Path => ({ start: flipPoint(p.start), segments: p.segments.map(s => s.kind === 'line' ? { kind: 'line', to: flipPoint(s.to) } : { kind: 'cubic', c1: flipPoint(s.c1), c2: flipPoint(s.c2), to: flipPoint(s.to) }) });
const rotate = (p: {x:number;y:number}) => ({x:-p.y,y:p.x});
const rotatePath = (p: Path): Path => ({start:rotate(p.start),segments:p.segments.map(s => s.kind === 'line' ? {kind:'line',to:rotate(s.to)} : {kind:'cubic',c1:rotate(s.c1),c2:rotate(s.c2),to:rotate(s.to)})});
const traced = [world(jacket.edges['front scye']!), rotatePath(world(sleeve.edges['top sleevehead']!))];
// Fit three cubic spans to the many short traced segments, keeping their end points.
function simplify(path: Path): Path {
  const segs=path.segments, count=segs.length, result: Segment[]=[];
  const at=(i:number,t:number) => { const s=segs[i]!, a=i?segs[i-1]!.to:path.start; if(s.kind==='line') return {x:a.x+(s.to.x-a.x)*t,y:a.y+(s.to.y-a.y)*t}; const u=1-t; return {x:u**3*a.x+3*u*u*t*s.c1.x+3*u*t*t*s.c2.x+t**3*s.to.x,y:u**3*a.y+3*u*u*t*s.c1.y+3*u*t*t*s.c2.y+t**3*s.to.y}; };
  for(let g=0;g<3;g++) { const lo=Math.floor(g*count/3), hi=Math.floor((g+1)*count/3); if(hi<=lo) continue; const a=at(lo,0), b=at(hi-1,1); let aa=0,ab=0,bb=0,ax=0,ay=0,bx=0,by=0;
    for(let k=1;k<40;k++){const t=k/40,z=t*(hi-lo), idx=Math.min(hi-1,lo+Math.floor(z)), p=at(idx,z-Math.floor(z)); const u=1-t, w1=3*u*u*t,w2=3*u*t*t, x=p.x-u**3*a.x-t**3*b.x,y=p.y-u**3*a.y-t**3*b.y; aa+=w1*w1;ab+=w1*w2;bb+=w2*w2;ax+=w1*x;ay+=w1*y;bx+=w2*x;by+=w2*y; }
    const d=aa*bb-ab*ab; result.push({kind:'cubic',c1:{x:(ax*bb-bx*ab)/d,y:(ay*bb-by*ab)/d},c2:{x:(bx*aa-ax*ab)/d,y:(by*aa-ay*ab)/d},to:b});
  } return {start:path.start,segments:result};
}
const original = [traced[0]!, simplify(traced[1]!)];
function steeperFront(): Path[] {
  const trial = structuredClone(original);
  // Widen the front slope gently toward FP, keeping its endpoints fixed.
  // Countermove the neighbouring handle to soften the join.
  const first = trial[1]!.segments[0]!, next = trial[1]!.segments[1]!;
  if (first.kind === 'cubic' && next.kind === 'cubic') {
    first.c1.x += 0.22;
    first.c2.x += 0.12;
    next.c1.x -= 0.12;
  }
  return trial;
}
let curves = steeperFront();
const outlines = [cutLine(jacket.rings['forepart']!), rotatePath(cutLine(sleeve.rings['topsleeve']!))];
const names = ['Forepart armhole', 'Topsleeve head'];
const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<header><div id="nav"></div><h1>Sleeve curves</h1><p>Explore the MTOC lounge jacket’s forepart and topsleeve.</p></header><p class="real-trial"><a href="/drape.html?sleeve-trial=0.25#mtoc-lounge-jacket">Open the recut and sewn 3D sleeve trial →</a></p><section class="preview"><div class="preview-heading"><div><strong>3D fitting preview</strong><span id="preview-status">Dressing the jacket…</span></div><small>Drag to orbit · scroll to pan</small></div><iframe id="drape-preview" title="3D jacket fitting preview" src="/drape.html?sleeve-preview#mtoc-lounge-jacket"></iframe></section><section class="intro"><div><strong>Shape the seam</strong><p>Click a coloured curve segment, then drag its round Bézier handles. The dashed line shows the original draft. The sleeve uses three fitted spans for simpler editing.</p><p>The steeper front trial is loaded; reset returns to the original. The 3D cloth settles after each edit. This is an approximate live fitting preview; edits are not saved to the draft.</p></div><div class="actions"><button id="trial">Try steeper front</button><button id="reset">Reset curves</button></div></section><div class="panels"></div><section class="reference"><h2>Book illustration · Diagram 24</h2><p>MTOC, Volume I · sleeve construction</p><a href="/docs/sources/mtoc/sleeve/diagram-24.png" target="_blank"><img src="/docs/sources/mtoc/sleeve/diagram-24.png" alt="MTOC Diagram 24 showing the coat scye and two-piece sleeve draft"></a><p>Open the illustration for a closer look.</p></section>`;
document.querySelector('#nav')!.append(pageNav('/sleeve-view.html'));
const panels = document.querySelector<HTMLElement>('.panels')!;
const frame = document.querySelector<HTMLIFrameElement>('#drape-preview')!;
function sendCurves() { frame.contentWindow?.postMessage({type:'sleeve-curves', originals:original, curves}, location.origin); }
frame.addEventListener('load', sendCurves);
window.addEventListener('message', e => { if(e.origin === location.origin && e.source === frame.contentWindow && e.data?.type === 'sleeve-status') document.querySelector('#preview-status')!.textContent=e.data.text; });
let selected = [0, 0];
const svgns = 'http://www.w3.org/2000/svg';
const svgEl = (tag: string, attrs: Record<string, string>) => { const e = document.createElementNS(svgns, tag); for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v); return e; };
function pathData(p: Path) { return `M ${p.start.x} ${p.start.y} ` + p.segments.map(s => s.kind === 'line' ? `L ${s.to.x} ${s.to.y}` : `C ${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.to.x} ${s.to.y}`).join(' '); }
function segmentPath(p: Path, i: number): Path { return { start: i ? p.segments[i-1]!.to : p.start, segments: [p.segments[i]!] }; }
function bounds(p: Path) { const pts = [p.start, ...p.segments.flatMap(s => s.kind === 'cubic' ? [s.c1,s.c2,s.to] : [s.to])]; const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y); return [Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)-Math.min(...xs)+4,Math.max(...ys)-Math.min(...ys)+4]; }
function draw(n: number) {
 const panel = panels.children[n] as HTMLElement;
 const svg = panel.querySelector('svg')!;
 svg.replaceChildren();
 const ring = n === 0 ? jacket.rings['forepart']! : sleeve.rings['topsleeve']!;
 const ringPath = (p: Path) => n === 0 ? p : rotatePath(p);
 const editedOutline: Path = { start: ringPath({start:ring.start,segments:[]}).start, segments: ring.stretches.flatMap((stretch, index) => index === (n === 0 ? 1 : 0) ? [...curves[n]!.segments] : [...ringPath({start:ring.start,segments:stretch.segments}).segments]) };
 svg.append(svgEl('path',{d:pathData(editedOutline),class:'outline'}));
 svg.append(svgEl('path',{d:pathData(traced[n]!),class:'original'}));
 const curve=curves[n]!;
 curve.segments.forEach((_,i) => { const d=pathData(segmentPath(curve,i)); const hit=svgEl('path',{d,class:'hit'}); hit.addEventListener('pointerdown',()=>{selected[n]=i;draw(n)}); svg.append(svgEl('path',{d,class:`curve ${i===selected[n]?'selected':''}`})); svg.append(hit); });
 const i=selected[n]!, s=curve.segments[i]!;
 if(s.kind==='cubic') {
  const start=i ? curve.segments[i-1]!.to : curve.start;
  for(const [key,anchor] of [['c1',start],['c2',s.to]] as const) {
   const p=s[key]; svg.append(svgEl('line',{x1:String(anchor.x),y1:String(anchor.y),x2:String(p.x),y2:String(p.y),class:'handle-line'}));
   const handle=svgEl('circle',{cx:String(p.x),cy:String(p.y),r:'.22',class:'handle',tabindex:'0','aria-label':`${names[n]} control handle ${key}`});
   handle.addEventListener('pointerdown',event=>{ event.preventDefault(); handle.setPointerCapture(event.pointerId); const move=(e:PointerEvent)=>{ const pt=svg.createSVGPoint(); pt.x=e.clientX;pt.y=e.clientY; const m=svg.getScreenCTM(); if(!m)return; const q=pt.matrixTransform(m.inverse()); const seg=curves[n]!.segments[i] as Extract<Segment,{kind:'cubic'}>; seg[key]={x:q.x,y:q.y}; draw(n); sendCurves(); }; const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end)}; window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end); });
   svg.append(handle);
  }
 }
 panel.querySelector('.length')!.textContent = `${edgeLength(curve).toFixed(2)}″`;
 const delta=edgeLength(curve)-edgeLength(original[n]!); panel.querySelector('.delta')!.textContent=`${delta>=0?'+':''}${delta.toFixed(2)}″ from original`;
}
for(let n=0;n<2;n++) { const panel=document.createElement('article'); panel.innerHTML=`<div class="panel-heading"><div><h2>${names[n]}</h2><span>Draft line length</span></div><div class="measure"><strong class="length"></strong><span class="delta"></span></div></div><svg role="img" aria-label="${names[n]} editable draft"></svg>`; panels.append(panel); const svg=panel.querySelector('svg')!; svg.setAttribute('viewBox',bounds(outlines[n]!).join(' ')); draw(n); }
document.querySelector('#reset')!.addEventListener('click',()=>{curves=structuredClone(original);draw(0);draw(1);sendCurves()});

document.querySelector('#trial')!.addEventListener('click',()=>{curves=steeperFront();draw(0);draw(1);sendCurves()});
