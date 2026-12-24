import {drapeGarment} from '../../src/drape/garments'
import {buildMesh} from '../../src/drape/mesh'
for(const key of ['cpg-naval-greatcoat','cpg-raf-greatcoat','cpg-army-greatcoat']){
const g=drapeGarment(key),mesh=buildMesh(g.plan,g.creases,'comparison',g.folds)
console.log(key,g.waist)
const pt=i=>[mesh.rest[i*2],mesh.rest[i*2+1]].map(x=>+x.toFixed(2))
for(const s of mesh.seams.filter(s=>s.a==='back'))console.log(s.join,s.b,s.pairs[0].map(pt),s.pairs.at(-1).map(pt))
const b=g.plan.panels.find(p=>p.label==='back')
console.log(b.drafted.map(v=>[+v.cut.x.toFixed(2),+v.cut.y.toFixed(2)]))
}
