"""Four-band ground interpretation of the 2024-08-22 NAIP survey.

Only material IDs and simplified outlines leave this step. Colour never
enters the runtime texture, except for the separate low-pass tone field.
"""
from pathlib import Path
import json
import numpy as np
import shapely as sh
from affine import Affine
from rasterio.features import rasterize, shapes, sieve
from scipy import ndimage as nd

geo=Path('data/geo')
raw=Path('data/raw/naip.npy')
info=json.loads((geo/'ortho/index.json').read_bytes())
size=info['pixelSize']
X,Z=info['x'],info['z']
frame=Affine(size,0,X,0,size,Z)
extent=(info['height'],info['width'])
centre=sh.Point(-180,731)

def polygon(record):
    p=record['polygon'] if 'polygon' in record else record['footprint']
    return sh.Polygon(p[0],p[1:]).buffer(0)

corrections=Path('tools/city/buildings/overrides.json')

def load(key):
    records=json.loads((geo/(key+'.json')).read_bytes())
    if key=='buildings':
        # Torn down since the survey. What the photograph shows there is the
        # ground, not a roof.
        gone=set(json.loads(corrections.read_bytes())['remove'])
        for b in records:b['underground']=b['underground'] or b['id'] in gone
    return records

def classify():
    data=np.load(raw,mmap_mode='r',allow_pickle=False)
    assert data.shape==(4,*extent)
    surfaces=np.zeros(extent,'u1')
    excluded=np.zeros(extent,'u1')
    houses=[polygon(b) for b in load('buildings') if not b['underground']]
    water=[polygon(b) for b in load('water')['polygons']]
    trees=np.asarray([(t['x'],t['z'],t['radius']) for t in load('trees')])
    crowns=sh.buffer(sh.points(trees[:,:2]),trees[:,2]*.88,quad_segs=3)
    rasterize([(p,1) for p in crowns]+[(p,2) for p in houses]+[(p,3) for p in water],
              transform=frame,out=excluded)
    # Work in overlapping bands to bound peak memory. No tile-relative
    # thresholds: adjacent flight strips must agree on the same road.
    for start in range(0,extent[0],320):
        lo=max(start-38,0)
        stop=min(extent[0],start+320)
        hi=min(stop+38,extent[0])
        r,g,b,n=data[:,lo:hi].astype('f4')
        ndvi=(n-r)/(n+r+1)
        grey=(r+g+b)/3
        warm=r-b
        ex=excluded[lo:hi]
        crown=(ex==1)&(ndvi>.12)
        shadow=(grey<78)|((b-r>12)&(grey<115))|crown
        visible=~shadow&(ex<2)
        # Positive NIR contrast and strong red/blue separation distinguish
        # sun-baked straw from the nearly neutral grey of aprons.
        hard=(ndvi<.053)&(warm<np.maximum(19,grey*.157))&(g-r<13)
        bare=(~hard)&(ndvi<.098)&(warm>18)
        lawn=(ndvi>.244)&(g>r+4)
        bright=grey>167
        def fill(field,default):
            vote=field.astype('f4')
            for radius,weight in windows:
                missing=shadow&(weight>.09)
                local=nd.uniform_filter((field&visible).astype('f4'),radius)
                vote[missing]=local[missing]/weight[missing]
            vote[shadow&(windows[0][1]<.018)]=default
            return vote
        windows=[(65,nd.uniform_filter(visible.astype('f4'),65)),(25,nd.uniform_filter(visible.astype('f4'),25)),(9,nd.uniform_filter(visible.astype('f4'),9))]
        paved=fill(hard,0)
        # Treat very dark and blue-grey shadows in paved surroundings as
        # paving, but leave continuous tree cover as duff elsewhere.
        paved=nd.uniform_filter(paved,3)>.47
        paved=nd.binary_closing(paved,iterations=2)
        bright=nd.uniform_filter(fill(bright,0),9)>.54
        soil=nd.uniform_filter(fill(bare,0),5)>.54
        turf=nd.uniform_filter(fill(lawn,0),7)>.53
        answer=np.zeros(ex.shape,'u1')
        answer[turf]=1
        answer[soil]=3
        answer[crown]=2
        answer[paved]=8
        answer[paved&bright]=9
        answer[ex==2]=12 # transient roof exclusion
        answer[ex==3]=14
        surfaces[start:stop]=answer[start-lo:stop-lo]
    # Keep the outline true to the facade. Close the last 0.6 m at the
    # building edge to avoid a grass line from orthorectification parallax.
    surfaces=sieve(surfaces,18,connectivity=4)
    surfaces[excluded==2]=12
    surfaces[excluded==3]=14
    print('NAIP by class (m2)',dict(enumerate((np.bincount(surfaces.ravel())*size**2).astype(int).tolist())),flush=True)
    return surfaces

def contours(grid):
    # A city-wide connected street component would otherwise be drawn on
    # every mask page. Clip simplified chains to neighbourhoods.
    for j in range(0,len(grid),256):
        for i in range(0,grid.shape[1],256):
            part=grid[j:j+256,i:i+256]
            hard=(part==8)|(part==9)
            features=list(shapes(part,mask=hard,transform=frame*Affine.translation(i,j)))
            if not features:continue
            pieces=[sh.geometry.shape(g) for g,_ in features]
            cleaned=sh.coverage_simplify(pieces,.86)
            for p,(_,value) in zip(cleaned,features):
                if p.area<1:continue
                if not p.is_valid:p=p.buffer(0)
                yield p,int(value)

def source():
    # No cached labels are shipped. Reuse the local intermediate until a
    # contributing file changes, like the other survey steps.
    cache=Path('refs/shots/terrain/v4/cover.npy')
    dependencies=[raw,Path(__file__),corrections,*(geo/(x+'.json') for x in ('trees','buildings','water','ortho/index'))]
    if cache.exists() and cache.stat().st_mtime>max(p.stat().st_mtime for p in dependencies):
        return np.load(cache,mmap_mode='r',allow_pickle=False)
    cache.parent.mkdir(parents=True,exist_ok=True)
    data=classify()
    np.save(cache,data)
    return data

if __name__=='__main__':
    grid=source()
    p=list(contours(grid))
    print(len(p),'polygons',sum(sh.get_num_coordinates(g) for g,_ in p),'points')
