import {draftSbJacketPieces} from '../../src/draft/cpg18/sbJacketPieces'
import {CPG_JACKETS} from '../../src/draft/cpg/jackets'
import {construct} from '../../src/draft/cpg/jackets/construction'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
import {uniform} from '../../src/draft/cpg/uniforms/uniform'
import {reverseRun} from '../../src/geom/path'
import {applyToPath,fromScale} from '../../src/geom/mat'
const d=draftSbJacketPieces(), out:any={14:[d.edges['back scye'],d.edges['front scye'],d.edges['back step'],d.edges['forepart step']]}
for(const mod of [...CPG_JACKETS,...CPG_UNIFORMS]){
 const n=Number(mod.source.at.match(/\d+/)?.[0]);if([14,15,27].includes(n)||n>26&&n!==60&&![48,49,50,52,54].includes(n))continue
 if(n<32||n===60){
 const r=construct(n,mod.exampleMeasures),{back:b,forepart:f}=r.paths
 out[n]=[{start:b.segments[1].to,segments:b.segments.slice(2,n===26?4:5)},{start:f.segments[0].to,segments:f.segments.slice(1,r.armEnd+(n===26?0:1))}]
 }else{
 const r=uniform(n,mod.exampleMeasures)
 const take=(id,i,j)=>{let p=r.pieces.find(q=>q.label===id).path;return applyToPath(fromScale(1,-1),{start:i?p.segments[i-1].to:p.start,segments:p.segments.slice(i,j)})}
 out[n]=[take('back',2,r.backEndIndex+([50,54].includes(n)?1:0)),reverseRun(take('forepart',0,r.armEnd??3))]
 if(r.pieces.some(p=>p.label==='sidebody'))out[n].push(take('sidebody',1,3))
 const f=r.pieces.find(p=>p.label==='forepart').path;out[n].push(take('forepart',f.segments.length-1,f.segments.length)) }
}
console.log(JSON.stringify(out))
