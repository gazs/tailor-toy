import json,os,subprocess
os.chdir('work/naval')
q=json.load(open('paper.json'))
b=q['back']
def xy(p):return f"{p['x']} {p['y']}"
d='M '+xy(b['start'])
for e in b['segments']:
 d+=(' C '+xy(e['c1'])+' '+xy(e['c2'])+' ' if e['kind']=='cubic' else ' L ')+xy(e['to'])
a=f'''<svg xmlns="http://www.w3.org/2000/svg" width="510" height="1020" viewBox="-9 -3 25.5 51"><rect stroke="none" x="-9" y="-3" width="25.5" height="51" fill="#faf9f4"/>
<path d="{d} Z" stroke="none" fill="#ebeff2" />
<path d="M0 1.5 H-3.5 L-6 46.25 H0 Z" stroke="none" fill="#b8dcd5"/>
<path d="M0 15.875 H6.75 V18.125 H0Z" stroke="none" fill="#ced8df"/>
<path d="{d} Z" fill="none" stroke="#182f44" stroke-width="0.12"/>
<circle cx="6" cy="17" r=".43" fill="#b68b45" stroke="#172f44" stroke-width=".07"/>'''
for m in q['marks']:
 if m['a']['x']< -6 or m['role']=='construction':continue
 style='stroke="#007268" stroke-width=".11" stroke-dasharray=".36 .17"' if m['role']=='fold' else 'stroke="#224669" stroke-width=".07"'
 a+=f'<path d="M {xy(m["a"])} L {xy(m["b"])}" {style}/>'
open('proof.svg','w').write(a+'</svg>')
cmd=['magick','proof.svg','-font','/System/Library/Fonts/Supplemental/Arial Bold.ttf','-pointsize','16','-fill','#182f44']
for x,y,t in [(80,82,'49'),(188,85,'48'),(29,980,'50'),(189,979,'4'),(227,369,'37'),(51,134,'3½″'),(20,928,'6″')]:
 cmd+=['-annotate',f'+{x}+{y}',t]
subprocess.run(cmd+['paper.png'],check=True)
