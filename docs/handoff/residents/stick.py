import json,sys
from PIL import Image,ImageDraw
d=json.load(open(sys.argv[1]));P=d['parent'];S=95
rows=d['out'];n=max(len(r['shots']) for r in rows)
W=n*250;im=Image.new('RGB',(W,len(rows)*225),'white');g=ImageDraw.Draw(im)
KEEP=set(range(0,12))|{12}|set(range(13,28))
for j,r in enumerate(rows):
  g.text((4,j*225+2),r['name'],fill='black')
  for i,s in enumerate(r['shots']):
    p=[s['p'][k*3:k*3+3] for k in range(len(P))]
    for v,(ox) in enumerate((70,185)):
      X=i*250+ox;Y=j*225+212
      def q(k):
        x,y,z=p[k]
        return (X+(z if v==0 else x)*S, Y-y*S) if v==0 else (X+x*S,Y-y*S)
      g.line((X-45,Y,X+45,Y),fill='#ccc')
      for k in range(28):
        if P[k]<0: continue
        c='red' if k in(6,7,8,9,10,11,12,20,21,22,23) else 'blue' if k>=13 and k<28 else 'black'
        g.line((*q(P[k]),*q(k)),fill=c,width=2)
      h=q(5);g.ellipse((h[0]-10,h[1]-20,h[0]+10,h[1]+3),outline='black')
im.save(sys.argv[2])
