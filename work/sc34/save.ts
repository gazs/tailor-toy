import {body,example} from '../../src/draft/cpg/overcoats/body'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
import {uniform} from '../../src/draft/cpg/uniforms/uniform'
import {reverseRun} from '../../src/geom/path'
import {applyToPath,fromScale} from '../../src/geom/mat'
const out:any={}
for(const n of [32,33,42,43,44] as const){
const r=body(n,example(n)),b=r.d.outline('back'),f=r.d.outline('forepart'),i=f.segments.findIndex(s=>s.to===r.tip)+1
out[n]=[{marks:[r.scyeBack,r.d.points.find(q=>q.id==='P').at],start:b.segments[1].to,segments:b.segments.slice(2,4+r.sideStep)},{start:r.tip,segments:f.segments.slice(i,i+3+r.sideStep)}]
}
for(const n of [51,53,56]){
 const r=uniform(n,CPG_UNIFORMS.find(m=>m.source.at.includes(' '+n))!.exampleMeasures)
 const take=(id,i,j)=>{let p=r.pieces.find(q=>q.label===id).path;return applyToPath(fromScale(1,-1),{start:i?p.segments[i-1].to:p.start,segments:p.segments.slice(i,j)})}
 out[n]=[{...take("back",2,n===56?3:4),marks:[n===56?'S':'back pitch','front pitch'].map(id=>r.table.find(q=>q.id===id).at)},reverseRun(take("forepart",0,3))]; if(n!==56){const l=r.pieces.find(p=>p.label==="forepart").path.segments.length;out[n].push(take("forepart",l-1,l))}
}
console.log(JSON.stringify(out))
