from PIL import Image,ImageDraw,ImageFont
import json,os
os.chdir('work/sc34')
before,after=[json.load(open(f+'.json')) for f in ['before','after']]
im=Image.new('RGB',(1800,1770),'#faf9f4')
d=ImageDraw.Draw(im)
import subprocess
cmd=["magick","armholes.png"]
def text(x,y,t,sz=26,color='#172e40',font='Arial'):
 cmd.extend(["-font","/System/Library/Fonts/Supplemental/"+font+".ttf","-fill",color,"-pointsize",str(sz),"-annotate",f"+{x}+{y+sz}",t])
text(55,32,'CPG overcoat armholes',54,font='Georgia')
text(56,110,'Diagram 34A   /   Paper outlines at the same scale',28)
for x,c,label in [(990,'#d37b49','Previous draft'),(1350,'#006f72','Revised draft')]:
 d.line((x,85,x+70,85),c,6);text(x+88,67,label,28)
labels=["Jacket block","DB Chesterfield","Belted Ulster","Guards coat","Corpulent Chesterfield","Naval greatcoat","Army greatcoat","RAF greatcoat"]
for i,(n,runs) in enumerate(after.items()):
 x,y=60+575*(i%3),179+520*(i//3)
 text(x+10,y,n+'    '+labels[i],22,font='Arial Bold')
 base=runs[0]['segments'][0]['to']['x']
 def pt(q):return (x+112+(q["x"]-base)*42,y+16-q['y']*42)
 for row,c,w in [(before[n],'#d37b49',5),(runs,'#006f72',4)]:
  for r in row:
   a=pt(r['start']);pts=[a]
   for seg in r['segments']:
    b=pt(seg['to'])
    if 'c1'in seg:
     h,k=map(pt,[seg['c1'],seg['c2']])
     for j in range(1,51):
      t=j/50;u=1-t
      pts.append(tuple(u**3*A+3*t*u*u*H+3*t*t*u*K+t**3*B for A,H,K,B in zip(a,h,k,b)))
    else:pts.append(b)
    a=b
   d.line(pts,c,w)
 for q in runs[0]['marks']:
  xx,yy=pt(q)
  d.ellipse((xx-9,yy-9,xx+9,yy+9),'#152f50','#faf9f4',2)
d.ellipse((1015,122,1032,139),'#152f50')
text(1076,113,'Front and back pitches',25)
text(1290,1220,'Diagram 34A',23,font='Arial Bold')
im.paste(Image.open('ref.png').resize((454,445)),(1280,1270))
im.save('armholes.png')
subprocess.run(cmd+["armholes.png"],check=True)
Image.open("armholes.png").resize((900,885)).save("preview.png")
