import json, subprocess
a=['<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="615"><rect width="1480" height="615" fill="#faf9f4"/>']
for pts in json.load(open('section.json')):
 x,y,r=pts[0];u,v,s=pts[1];t=(r+s)/2
 c='#705b92' if t< -4.5 else '#067866' if t<0.5 else '#bc651c' if 4.125<t<5.125 else '#1d374b'
 a.append(f'<line x1="{740+x*112}" x2="{740+u*112}" y1="{530-(y+6)*112}" y2="{530-(v+6)*112}" stroke="{c}" stroke-width="5" stroke-linecap="round"/>')
open('section.svg','w').write(''.join(a)+'</svg>')
args=['magick','section.svg','-font','/System/Library/Fonts/Supplemental/Georgia.ttf','-pointsize','44','-fill','#1d374b','-annotate','+52+65','RAF greatcoat    /    Diagram 56','-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','26','-annotate','+54+118','Waist section through the 3D mesh before settling, viewed from above. The half-belt is omitted.']
for c,x,y,w in [('#067866',646,370,'Centre pleat'),('#bc651c',248,285,'Waist fold'),('#bc651c',1108,285,'Waist fold'),('#705b92',658,300,'Vent facing')]:
 args+=['-fill',c,'-annotate',f'+{x}+{y}',w]
subprocess.run(args+['raf-section.png'],check=True)
