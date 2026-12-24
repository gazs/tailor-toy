import {uniform} from '../../src/draft/cpg/uniforms/uniform'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
const r=uniform(51,CPG_UNIFORMS.find(m=>m.key==='cpg-naval-greatcoat')!.exampleMeasures)
console.log(JSON.stringify({back:r.pieces.find(p=>p.label==='back').path,plate:r.table.filter(q=>['48','49','50','37','4'].includes(q.id)),marks:r.annotations.filter(q=>q.kind==='guide' && q.a.x<8 && q.b.x<8)}))
