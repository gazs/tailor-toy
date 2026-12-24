import json
a=['<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="570"><rect width="1480" height="570" fill="#faf9f4"/>']
for pts in json.load(open('section.json')):
 x,y,r=pts[0];u,v,s=pts[1];t=(r+s)/2
 c='#067866' if t<0 else '#bc651c' if 4<t<5 else '#1d374b'
 a.append(f'<line x1="{740+x*102}" x2="{740+u*102}" y1="{500-(y+6)*102}" y2="{500-(v+6)*102}" stroke="{c}" stroke-width="5" stroke-linecap="round"/>')
open('section.svg','w').write(''.join(a)+'</svg>')
