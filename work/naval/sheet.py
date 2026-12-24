import json,subprocess,os
os.chdir('work/naval')
r=json.load(open('draft.json'))
navy='#1d374b'
teal='#067866'
a=['<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="1110" viewBox="-9 -5 42 31.5"><rect x="-9" y="-5" width="42" height="31.5" stroke="none" fill="#faf9f4"/>']
def xy(p):return f"{p['x']} {p['y']}"
def path(d,c=navy,w=.065,fill='none',dash=''):
 a.append(f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="{fill}" {dash}/>')
for b in r['pieces'][:2]:
 q=b['path'];d='M '+xy(q['start'])
 for e in q['segments']:d+=(' C '+xy(e['c1'])+' '+xy(e['c2'])+' ' if e['kind']=='cubic' else ' L ')+xy(e['to'])
 path(d+' Z',navy,.09,'#e5ebee')
path('M0 1.5 H-3.5 L-6 46.25 H0 Z','none',0,'#bddfd8')
path('M0 15.875 H6.75 V18.125 H0 Z','none',0,'#d0dce2')
path('M23.375 0 V24','#93a5ae',.035,dash='stroke-dasharray=".18 .18"')
for q in r['annotations']:
 if q['kind']!='guide' or q['role']=='construction' or q['a']['x']<-6:continue
 fold=q['role']=='fold'
 path('M '+xy(q['a'])+' L '+xy(q['b']),teal if fold else navy,.08 if fold else .055,dash='stroke-dasharray=".28 .12"' if fold else '')
for q in r['buttons']:
 a.append(f'<circle cx="{q["x"]}" cy="{-q["y"]}" r=".5" stroke="{navy}" stroke-width=".055" fill="#c79c5a"/>')
a.append('</svg>')
open('sheet.svg','w').write(''.join(a))
cmd=['magick','sheet.svg','-font','/System/Library/Fonts/Supplemental/Georgia.ttf','-pointsize','45','-fill',navy,'-annotate','+52+64','Naval greatcoat    /    Diagram 51','-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','24','-annotate','+54+111','Upper back and forepart     •     Green lines indicate folds','-font','/System/Library/Fonts/Supplemental/Arial Bold.ttf','-pointsize','22']
for q in r['table']:
 k=q['id'];p=q['at']
 d={'49':(-37,-7),'48':(8,-8),'37':(-38,7),'38':(-36,25),'39':(-36,8),'42':(10,25),'44':(6,-14),'45':(10,4),'46':(10,4),'13':(5,4),'12':(5,4)}.get(k)
 if d:cmd+=['-annotate',f'+{int((p["x"]+9)*1480/42+d[0])}+{int((5-p["y"])*1480/42+d[1])}',k]
subprocess.run(cmd+['sheet.png'],check=True)
