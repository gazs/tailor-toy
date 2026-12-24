import type { DrapeMesh } from './mesh';

// Draw the flat sewing lines from the same indexed vertices used by the solver.
export function showSewing(panel: HTMLElement, mesh: DrapeMesh, body: boolean) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sewing-map';
  dialog.innerHTML = `<form method="dialog"><strong>Left armscye · Sewing lines</strong><button>Close</button></form>
    <nav aria-label="Inspect seam"></nav><div class="drawing"></div>
    <div class="key">Dashed lines connect matching stitches. <span>Gold marks the interfacing from shoulder through 27 to underarm seam 26. It follows the full edge length with no draw-in.</span></div>
    <p></p>`;
  panel.append(dialog);
  const { rest, panels, panelOf, faces } = mesh;
  const seams = mesh.seams.filter(s => !s.a.includes('mirrored') && !s.b.includes('mirrored'));
  const joins = [
    ['Side · 26','sidebody','forepart'],
    ['Blade · 27','back','sidebody'],
    ['Shoulder','back','forepart'],
    ['Front crown','forepart','topsleeve'],
    ['Back crown','back','topsleeve'],
    ['BP → 27','back','undersleeve'],
    ['27 → 26','sidebody','undersleeve'],
    ['26 → FP','forepart','undersleeve'],
  ] as const;
  const x = (v:number) => rest[2*v]!, y = (v:number) => -rest[2*v+1]!;
  const boundary = new Map<number, [number,number]>();
  for (let i=0; i<faces.length; i+=3) for (let j=0; j<3; j++) {
    const a=faces[i+j]!, b=faces[i+(j+1)%3]!;
    const key=Math.min(a,b)*panelOf.length+Math.max(a,b);
    if (!boundary.delete(key)) boundary.set(key,[a,b]);
  }
  const names: Record<string,string> = {back:'Back',sidebody:'Sidebody',forepart:'Forepart',topsleeve:'Top sleeve',undersleeve:'Undersleeve'};
  const draw = (index:number) => {
    const [,a,b] = joins[index]!;
    const pieces = index<3 ? ['back','sidebody','forepart'] : a==='forepart' ? [b,a] : [a,b];
    dialog.querySelector('span')!.hidden = !pieces.includes('back') && !pieces.includes('sidebody');
    const offsets = new Map<number,number>();
    let width=0, labels='';
    for (const piece of pieces) {
      const p=panels.indexOf(piece);
      const xs = Array.from(panelOf, (n,v)=>n===p && y(v)<12 ? x(v) : NaN).filter(Number.isFinite);
      const left=Math.min(...xs), right=Math.max(...xs);
      offsets.set(p,width+1-left);
      labels += `<text x="${width+1+(right-left)/2}" y="-2.1">${names[piece]}</text>`;
      width+=right-left+2;
    }
    const pt=(v:number)=>[x(v)+offsets.get(panelOf[v]!)!,y(v)];
    const line=(vs:readonly number[],color:string,size:number,dash=false)=>
      `<path d="M${vs.map(pt).join('L')}" stroke="${color}" stroke-width="${size}" ${dash?'stroke-dasharray=".12 .12"':''}/>`;
    let edges='', stitches='', marks='';
    for (const [u,v] of boundary.values()) if (offsets.has(panelOf[u]!)) edges+=line([u,v],'#657570',.052);
    for (const s of seams) {
      if (s.join==='armhole' && offsets.has(panelOf[s.pairs[0]![0]]!)) {
        edges+=line(s.pairs.map(pair=>pair[0]),s.a==='back' || s.a==='sidebody'?'#c38119':'#859f98',.13);
      }
      if (s.a!==a || s.b!==b) continue;
      for (const [u,v] of s.pairs) {
        if (Math.min(y(u),y(v))>12) continue;
        stitches+=line([u,v],'#997560',.036,true);
        for (const vertex of [u,v]) {
          const [cx,cy]=pt(vertex);
          marks+=`<circle cx="${cx}" cy="${cy}" r=".085" fill="#006d62"/>`;
        }
      }
      for (const side of [0,1] as const) edges+=line(s.pairs.map(pair=>pair[side]),'#006d62',.09);
    }
    const points = new Map<number,string>();
    for (const s of seams.filter(s=>s.join==='armhole')) {
      const ends = s.b==='topsleeve' ? (s.a==='back'?['S','BP']:['FP','S']) : (s.a==='back'?['BP','27']:s.a==='sidebody'?['27','26']:['26','FP']);
      for (const k of [0,1]) for (const v of (k===0 ? s.pairs[0]! : s.pairs.at(-1)!)) if (offsets.has(panelOf[v]!)) points.set(v,ends[k]!);
    }
    for (const [v,label] of points) {
      const [cx,cy]=pt(v) as [number,number];
      const offset = label==='27' ? .66 : -.28;
      const dx = label==='27' ? -.59 : label==='BP' ? .48 : 0;
      marks+=`<circle cx="${cx}" cy="${cy}" r=".105" fill="#a64223"/><text x="${cx+dx}" y="${cy+offset}">${label==='BP'?'BP · 17':label}</text>`;
    }
    dialog.querySelector('.drawing')!.innerHTML=`<svg viewBox="0 -3 ${width} 15" role="img" aria-label="${names[a]} sewn to ${names[b]}">${edges}${stitches}${marks}${labels}</svg>`;
    dialog.querySelector('p')!.textContent=[
      'At 26 the sidebody and forepart meet at the first side seam stitch, directly on the armscye.',
      'The blade seam meets the armscye at 27. BP is set at the level of 17, ¼″ above 27 on the paper draft.',
      'The shoulder seam joins the back to the forepart at S. The front pitch is marked FP.',
      'The front crown runs from FP to the shoulder (S).',
      'The back crown runs from the shoulder (S) to BP.',
      'The hindarm seam ends at BP. The undersleeve continues down the back to the blade seam at 27.',
      'The undersleeve meets the sidebody from 27 to the side seam at 26.',
      'The undersleeve continues along the forepart from 26 to FP.',
    ][index]!;
    dialog.querySelectorAll('nav button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  };
  joins.slice(0,body?3:joins.length).forEach(([name],i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>draw(i);
    dialog.querySelector('nav')!.append(button);
  });
  dialog.onclose=()=>dialog.remove();
  draw(0);
  dialog.showModal();
}
