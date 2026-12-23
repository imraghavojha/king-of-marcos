"""Private reference sheets. Run at the repo root after survey.mjs."""
import json,math
from PIL import Image,ImageDraw
from pathlib import Path
from functools import lru_cache
out=Path('refs/shots/landmarks')
@lru_cache(None)
def tile(i,j):
 return Image.open(f'data/geo/ortho/{i}_{j}.jpg')
def aerial(v):
 h=v['info'];x,y,z=h['origin'];a=h['yaw']
 r=h['footprints'][0];size=max(max(abs(j)for j in p) for p in r)*2+32
 s=322/size
 loc=round((x+2250)/.6),round((z+1440)/.6)
 m=Image.new('RGB',(700,700))
 for i in range((loc[0]-350)//1024,(loc[0]+350)//1024+1):
  for j in range((loc[1]-350)//1024,(loc[1]+350)//1024+1):
   if 0<=i<11 and 0<=j<5:m.paste(tile(i,j),(350+i*1024-loc[0],350+j*1024-loc[1]))
 m=m.rotate(-a*180/math.pi,resample=Image.Resampling.BILINEAR)
 w=size/1.2
 m=m.crop((350-w,350-w,350+w,350+w)).resize((322,322))
 d=ImageDraw.Draw(m)
 for ring in h['footprints']:
  d.line([(161+i*s,161-j*s)for i,j in ring+[ring[0]]],fill='#30ebda')
  for i,(x,y) in enumerate(ring):
   X,Y=ring[(i+1)%len(ring)]
   if math.hypot(X-x,Y-y)>9:d.text((154+(x+X)*s/2,154-(y+Y)*s/2),str(i),fill='yellow',stroke_width=1,stroke_fill='#191818')
 return m
def sheets(files,group,n=4):
 for start in range(0,len(files),n*3):
  batch=files[start:start+n*3];o=Image.new('RGB',(322*n,342*math.ceil(len(batch)/n)))
  for i,(a,label) in enumerate(batch):
   x=i%n*322;y=i//n*342;a.thumbnail((320,320));o.paste(a,(x,y));ImageDraw.Draw(o).text((x,y+323),label)
  o.save(out/f'aerial/{group}{start}.jpg',quality=89)
seen=set()
for group in ['west','central','town','river']:
 rows=[]
 for v in json.load(open(out/'survey.json')):
  if v['group']!=group:continue
  if group=='river' and v['type'] in seen:continue
  seen.add(v['type']);a=aerial(v);a.save(out/('aerial/'+v['key']+'.jpg'));rows.append((a,v['key']))
 sheets(rows,group)
files=list(Path('refs/places/west-campus/photos').glob('*.jpg'))
sheets([(Image.open(p),p.stem)for p in sorted(files)],'photos')
