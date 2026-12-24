import {drapeGarment} from '../../src/drape/garments'
for (const key of ['block-overcoat','db-chesterfield','db-ulster','guards-coat','corpulent-chesterfield','naval-greatcoat','army-greatcoat','raf-greatcoat']){
 const {panels,seams}=drapeGarment('cpg-'+key).plan
 console.log(key,seams.filter(s=>s.join==='armhole'&&!s.a.includes('mirrored')).map(({a,b,pairs})=>{
 const walk=(name,i)=>{const ps=panels.find(p=>p.label===name).points;return pairs.slice(1).reduce((sum,p,j)=>{const q=ps[p[i]],r=ps[pairs[j][i]];return sum+Math.hypot(q.x-r.x,q.y-r.y)},0)}
 return a[0]+b[0]+(walk(b,1)-walk(a,0)).toFixed(4)
 }))
}
