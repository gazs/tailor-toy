import {uniform} from '../../src/draft/cpg/uniforms/uniform'
import {CPG_UNIFORMS} from '../../src/draft/cpg/uniforms'
const r=uniform(56,CPG_UNIFORMS.find(m=>m.key==='cpg-raf-greatcoat')!.exampleMeasures)
const {pieces,annotations,table,buttons}=r
console.log(JSON.stringify({pieces,annotations,table,buttons}))
