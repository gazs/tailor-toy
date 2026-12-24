import {sleeve} from '../../src/draft/cpg/overcoats/sleeves'
import {measureSetIn,setInRing} from '../../src/draft/cpg/overcoats/setIn'
import {edgeLength} from '../../src/geom/arclen'
import {insetStretches} from '../../src/geom/offset'
import {lerp} from '../../src/geom/vec'
import data from './after.json'
for(const [n,[b,f]] of Object.entries(data)){
 if(+n>32&&+n<50){b.segments.pop();f.segments.pop()}
 if(+n===51||+n===53)b.segments.pop()
 const fit=measureSetIn(f,b,+n<50?undefined:{frontX:+n===56?14.3:f.segments[0].to.x-.625,backY:+n===56?-4.875:-4.75})
 const s=sleeve(34,{chest:36,scye:fit.scye,forearm:19,cuff:14},fit)
 const cap=(label,t)=>{
 const path=s.outline(label),seg=path.segments[6],a=path.segments[5].to,z=seg.to
 if(label==="undersleeve"&&t===1) console.log(n,(z.x-a.x).toFixed(3),(a.y-z.y).toFixed(3),fit.under.toFixed(3),((a.y-z.y)/(z.x-a.x)).toFixed(3))
 const rim=setInRing({...path,segments:path.segments.map((q,i)=>i!==6||label==='topsleeve'?q:{...q,c1:lerp(lerp(a,z,.38),seg.c1,t),c2:lerp(lerp(a,z,.67),seg.c2,t)})})
 const r=insetStretches(rim.start,rim.stretches)
 if(n==="33"&&label==="undersleeve"&&t===1) console.log(r.stretches.slice(5).map((q,i)=>[q.segments.length,edgeLength({start:r.stretches[4+i].segments.at(-1).to,segments:q.segments}),q.segments.at(-1).to]))
 return edgeLength({start:r.stretches[4].segments.at(-1).to,segments:r.stretches.slice(5).flatMap(q=>q.segments)})
 }
 console.log(n,(cap('topsleeve',1)-fit.scye+fit.under).toFixed(3),[0,.5,1,1.5].map(t=>(cap('undersleeve',t)-fit.under).toFixed(3)))
}
