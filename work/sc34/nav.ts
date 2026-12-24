import {uniform} from '../../src/draft/cpg/uniforms/uniform'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
const m=CPG_UNIFORMS.find(m=>m.key==='cpg-naval-greatcoat')!.exampleMeasures,r=uniform(51,m)
console.log(m,r.buttons,r.rows,r.darts)
