import {drapeGarment} from '../../src/drape/garments'
import {buildMesh} from '../../src/drape/mesh'
import {dress} from '../../src/drape/dress'
const g=drapeGarment('cpg-naval-greatcoat')
const m=buildMesh(g.plan,g.creases,'comparison',g.folds)
const {start}=dress(g.family,m,g.form,g.waist)
const parts=[]
for(let i=0;i<m.faces.length;i+=3){
 const ids=m.faces.slice(i,i+3)
 const label=m.panels[m.panelOf[ids[0]]]
 if(!label.startsWith('back'))continue
 const points=[]
 for(let j=0;j<3;j++){
 const a=ids[j],b=ids[(j+1)%3]
 const t=(g.waist-.001-m.rest[2*a+1])/(m.rest[2*b+1]-m.rest[2*a+1])
 if(t>=0&&t<=1){
 const lerp=(x,y)=>x+t*(y-x)
 points.push([lerp(start[3*a],start[3*b]),lerp(start[3*a+2],start[3*b+2]),lerp(m.rest[2*a],m.rest[2*b])*(label==='back'?1:-1)])
 }
 }
 if(points.length===2&&points.every(p=>p[2]<7.5))parts.push(points)
}
console.log(JSON.stringify(parts))
