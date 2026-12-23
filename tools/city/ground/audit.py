"""Post-build audit of compiled material IDs and actual, float32 mast bases."""
import csv
import json
import os
import subprocess
from pathlib import Path
import numpy as np
import shapely as sh
from PIL import Image, ImageDraw
from cover import load, raw
from winter import half_width

root=Path(os.environ.get('GROUND_OUT','assets/built/city/ground'))
report=Path(os.environ.get('GROUND_REVIEW','refs/shots/terrain/v4'))
report.mkdir(exist_ok=True,parents=True)


def bases():
    # Test against every segment, including service roads, ramps, tunnel
    # portals and bridges. Do not trust the builder's nearest-road index.
    seg=[]
    ids=[]
    for r in load('roads')['roads']:
        if r['class'] in ('footway','steps','cycleway','path','pedestrian','rail'):continue
        for a,b in zip(r['points'],r['points'][1:]):
            seg.append((*a,*b,half_width(r)))
            ids.append(r['id'])
    x,y,z,u,h,v,w=np.asarray(seg).T
    dx,dz=u-x,v-z
    divisor=np.maximum(.00001,dx**2+dz**2)
    def distance(a,b,c):
        t=np.clip(((a-x)*dx+(c-z)*dz)/divisor,0,1)
        d=np.hypot(a-x-t*dx,c-z-t*dz)-w
        d[np.abs(b-y-t*(h-y))>=2.4]=np.inf
        i=d.argmin()
        return round(float(d[i]),3),ids[i]
    props=np.fromfile(root/'props.bin','<f4').reshape(-1,8)
    masts=props[props[:,5]==0,:3]
    signs=json.loads((root/'blades.json').read_text())
    assert len(masts)==len(signs)==len(load('roads')['signals'])
    audit=[]
    for s,(a,b,c) in zip(signs,masts):
        d,r=distance(a,b,c)
        audit.append(dict(id=s['id'],x=float(a),y=float(b),z=float(c),edge=d,nearest=r,roads=[i[0] for i in s['roads']]))
    prior=Path('refs/shots/terrain/v4/prior-props.bin')
    source=Path('refs/review/art/SIGNALS.csv')
    if source.exists() and prior.exists():
        old=np.fromfile(prior,'<f4').reshape(-1,8)
        old=old[old[:,5]==0,:3]
        with source.open() as f:
            for row in list(csv.reader(f))[1:]:
                q=np.asarray(row[2:5],float)
                delta=np.linalg.norm(old-q,axis=1)
                assert delta.min()<.01
                audit[delta.argmin()]['critic']=row[1]
    (report/'signals.json').write_text(json.dumps(audit,indent=1))
    print('Masts',len(audit),'minimum edge distance',min(a['edge'] for a in audit),
          'of which critic',sum('critic' in a for a in audit),'two names',sum(len(a['roads'])==2 for a in audit))
    assert min(a['edge'] for a in audit)>.5


def compare():
    # Decode the actual shipped run table, independent of the Python masks.
    f=root/'height.bin'
    head=np.fromfile(f,'<i4',16)
    _,_,x,z,w,h,_,_,_,sw,sh0,_,nr,ns,nw,_=head
    offset=(64+3*w*h+2*sw*sh0+4*nw+3)//4*4
    rows=np.fromfile(f,'<u4',nr,offset=offset)
    spans=np.fromfile(f,'<u2',ns,offset=offset+4*nr)
    cameras=json.loads(Path('refs/review/art/CAMERAS.json').read_bytes())
    image=np.load(raw,mmap_mode='r')
    palette=np.asarray([(177,153,95),(92,149,73),(94,118,63),(178,135,91),(98,69,39),(155,162,84),(163,91,50),(180,172,153),
                         (60,65,68),(207,205,195),(180,100,69),(142,122,97),(125,96,70),(130,130,130),(40,145,190),(202,193,181)],'u1')
    sites=['R02','R05','R07','R09','R14','R15','R16','R20','R27','R34','R38','R51','R52','R55','R59','R62','R63','R65','R66','R71']
    if report.name=='v5':sites=['R16','R51','R52','R55','R59']
    points=[[round(cameras[k]['from'][i]) for i in (0,2)] for k in sites]
    def sample(path):
        decoded=subprocess.check_output(['node',Path(__file__).with_name('surface-check.mjs'),path],input=json.dumps(points).encode())
        return np.frombuffer(decoded,'u1').reshape(len(sites),260,384)
    upper=sample(f)
    baseline=report/'prior.bin'
    before=sample(baseline) if baseline.is_file() else None
    building=load('buildings')
    shapes=[sh.Polygon(b['footprint'][0],b['footprint'][1:]) for b in building if not b['underground']]
    tree=sh.STRtree(shapes)
    scores=[]
    for i,k in enumerate(sites):
        if i%10==0:sheet=Image.new('RGB',(1600,1430),'#13171a')
        cx,_,cz=cameras[k]['from']
        cx,cz=round(cx),round(cz)
        ix,iz=round((cx-x)/.6),round((cz-z)/.6)
        ux,uz=round((cx-x)*4),round((cz-z)*4)
        photo=Image.fromarray(image[:3,iz-54:iz+54,ix-80:ix+80].transpose(1,2,0))
        ids=[]
        for row in range(uz-130,uz+130):
            values=spans[rows[row]:rows[row+1]]
            ids.append((values&15)[np.searchsorted(np.cumsum(values>>4),np.arange(ux-192,ux+192),side='right')-1])
        ids=np.array(ids)
        # A disagreement should mean a top solid or water overlay.
        altered=int(np.count_nonzero(ids!=upper[i]))
        ids=upper[i]
        # Exclude roofs from quantitative coverage. Use the same footprint
        # and preserve courtyards in both years of the comparison.
        view=sh.box(cx-49,cz-33,cx+49,cz+33)
        roofs=sh.union_all(tree.geometries[tree.query(view)])
        y0,x0=np.mgrid[-130:130,-192:192]
        outside=~sh.contains_xy(roofs,cx+x0/4,cz+y0/4)
        def picture(values):
            rgb=palette[values]
            rgb[~outside]=[68,62,79]
            return Image.fromarray(rgb)
        def coverage(values):
            return round(float(np.isin(values[outside],[8,9,10]).mean()),3)
        canvas=picture(ids)
        px,py=i%2*800,(i%10)//2*286
        sheet.paste(photo.resize((384,260)),(px,py+23))
        sheet.paste(canvas,(px+390,py+23))
        ImageDraw.Draw(sheet).text((px+3,py+4),f'{k}   {cx} / {cz}     {cameras[k]["title"]}    |    survey / compiled',fill='white')
        scores.append(dict(camera=k,x=cx,z=cz,upperOverrides=altered,paved=coverage(ids)))
        if before is not None:
            scores[-1]['previous']=coverage(before[i])
            if i%5==0:delta=Image.new('RGB',(1170,1430),'#13171a')
            h0=(i%5)*286
            for column,tile in enumerate([photo.resize((384,260)),picture(before[i]),canvas]):
                delta.paste(tile,(column*390,h0+23))
                label=[k+'   '+cameras[k]['title']+'   /   NAIP','Previous shared surface','New shared surface'][column]
                ImageDraw.Draw(delta).text((column*390+3,h0+4),label,fill='white')
            if i%5==4:delta.save(report/f'ground-{i//5+1}.jpg',quality=93)
        if i%10==9 or i==len(sites)-1:sheet.save(report/f'comparison-{i//10+1}.jpg',quality=91)
    (report/'sites.json').write_text(json.dumps(scores,indent=1))
    print('Compared',len(scores),'views')

if __name__=='__main__':
    compare()
    bases()
