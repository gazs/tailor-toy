import {draftSbJacketPieces} from '../../src/draft/cpg18/sbJacketPieces'
import {CPG_JACKETS} from '../../src/draft/cpg/jackets'
import {construct} from '../../src/draft/cpg/jackets/construction'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
import {uniform} from '../../src/draft/cpg/uniforms/uniform'
const d=draftSbJacketPieces()
console.log(JSON.stringify(Object.entries(d.edges).filter(([k])=>k.includes('scye')),(_,v)=>typeof v==='number'?+v.toFixed(3):v))
for(const mod of [...CPG_JACKETS,...CPG_UNIFORMS]){
 const n=Number(mod.source.at.match(/\d+/)?.[0]);if([14,15,27].includes(n))continue
 const r=(n<32||n===60?construct:uniform)(n,mod.exampleMeasures)
 console.log(n,mod.key,r.paths?.forepart?.segments.slice(0,4).map(s=>[+s.to.x.toFixed(2),+s.to.y.toFixed(2)]))
}
