from PIL import Image,ImageDraw,ImageFont
import json,os
os.chdir('work/scyes')
before,after=[json.load(open(f+'.json')) for f in ['before','after']]
im=Image.new('RGB',(1800,1880),'#faf9f4')
d=ImageDraw.Draw(im)
import subprocess
cmd=["magick","armholes.png"]
def text(x,y,t,sz=26,color='#172e40',font='Arial'):
 cmd.extend(["-font","/System/Library/Fonts/Supplemental/"+font+".ttf","-fill",color,"-pointsize",str(sz),"-annotate",f"+{x}+{y+sz}",t])
text(55,32,'CPG jacket armholes',54,font='Georgia')
text(56,110,'Diagram 15   /   Paper outlines at the same scale',28)
for x,c,label in [(990,'#d37b49','Previous draft'),(1350,'#006f72','Revised draft')]:
 d.line((x,85,x+70,85),c,6);text(x+88,67,label,28)
labels=['Basis','Standard SB  /  D27 base','Direct SB','Corpulent SB','Double-breasted','Dinner jacket','DB tuxedo','Roll-collar tuxedo','Blazer','Hacking','Semi-fitting hacking','Casual sports','Pivot blouse','Mess','Patrol','Naval reefer','Army No. 1','RAF service','Draped SB']
for i,(n,runs) in enumerate(after.items()):
 x,y=40+345*(i%5),185+415*(i//5)
 text(x+10,y,n+'    '+labels[i],22,font='Arial Bold')
 base=runs[0]['segments'][0]['to']['x']
 def pt(q):return (x+61+(q["x"]-base)*34,y+10-q['y']*34)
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
 if n=='26':pass
text(1430,1430,'Diagram 15',23,font='Arial Bold')
im.paste(Image.open('ref.png').resize((300,307)),(1420,1478))
im.save('armholes.png')
subprocess.run(cmd+["armholes.png"],check=True)
Image.open("armholes.png").resize((900,940)).save("preview.png")
