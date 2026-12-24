import {drapeGarment} from '../../src/drape/garments'
import {buildMesh} from '../../src/drape/mesh'
import {dress} from '../../src/drape/dress'
const g=drapeGarment('cpg-naval-greatcoat')
for(const sp of ['comparison',.5,.75,1] as const){
const mesh=buildMesh(g.plan,g.creases,sp,g.folds)
const edges=new Set<string>()
for(let i=0;i<mesh.faces.length;i++){const a=mesh.faces[i],b=mesh.faces[i%3===2?i-2:i+1];edges.add([Math.min(a,b),Math.max(a,b)].join())}
const miss=mesh.creaseEdges.filter(([a,b])=>!edges.has([Math.min(a,b),Math.max(a,b)].join()))
console.log(sp,mesh.creaseEdges.length,miss.length,mesh.missing.back)
}
const m=buildMesh(g.plan,g.creases,'comparison',g.folds)
const {start}=dress(g.family,m,g.form,g.waist)
for(const s of m.seams.filter(s=>s.join==='centreFold' && s.pairs.length===1))console.log(s.a,s.b,s.pairs[0].map(i=>[m.rest[2*i],m.rest[2*i+1],...start.slice(3*i,3*i+3)]))
