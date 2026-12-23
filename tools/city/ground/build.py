"""Run from the repo root with tools/geo/.venv/bin/python tools/city/ground/build.py."""
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image
from rasterio.features import rasterize
from affine import Affine
from scipy import ndimage as nd
import shapely as sh

geo = Path('data/geo')
out = Path('assets/built/city/ground')
out.mkdir(parents=True, exist_ok=True)


def read(key):
    return json.loads((geo / (key+'.json')).read_bytes())


def grid(key):
    g = read(key)
    field = np.fromfile(geo/g['file'], '<i2').reshape(g['height'], g['width'])
    return [g[k] for k in ('x','z','width','height','step')], field


fine, original = grid('terrain')
skirt, far = grid('skirt')
X,Z,W,H,step = fine
terrain = original.astype('f4')*.01
transform = Affine(step, 0, X-step/2, 0, step, Z-step/2)
transport = read('roads')
roads = transport['roads']
water = read('water')
walk = {'path','footway','cycleway','pedestrian','steps'}
land = np.zeros_like(original, 'u1')
lake = np.full_like(original, -32768)
solids, paint, furniture = [], [], []


def polygon(a):
    return sh.Polygon(a[0],a[1:]).buffer(0)


def burn(items, dest=land):
    if items:
        rasterize(items, out=dest, transform=transform)


def mask(poly):
    return rasterize([poly],out_shape=(H,W),transform=transform,dtype='uint8').astype(bool)


def height(x,z):
    a,b = (x-X)/step,(z-Z)/step
    i,j = min(W-2,max(0,int(a))),min(H-2,max(0,int(b)))
    u,v = a-i,b-j
    l,r = float(terrain[j,i]),float(terrain[j,i+1])
    m,n = float(terrain[j+1,i]),float(terrain[j+1,i+1])
    return l+u*(r-l)+v*(m-l) if u+v <= 1 else n+(1-u)*(m-n)+(1-v)*(r-n)


def hydrology():
    # Original DEM flattens all channels at water minus 8cm. Retain that
    # stage independently, then carve a walkable littoral shelf and bed.
    for body in water['polygons']:
        wet = mask(polygon(body['polygon']))
        if not wet.any(): continue
        z,x = np.where(wet)
        if body['level'] is None:
            stage = np.array([np.median(original[j,wet[j]])+8 for j in np.unique(z)])
            stage = nd.median_filter(stage,5,mode='nearest')
            stage = np.interp(z,np.unique(z),stage)
        else:
            stage = body['level']*100
        lake[z,x] = np.rint(stage)
        if body['id']=='r5423170':
            # The DEM blends across both sides of the vertical retaining
            # wall. Restore a bank shoulder above water on the dry side.
            jj,ii=np.where(nd.binary_dilation(wet,iterations=2)&~wet)
            use=(Z+jj*step>42)&(Z+jj*step<183)
            jj,ii=jj[use],ii[use]
            distance=sh.distance(sh.points(X+ii*step,Z+jj*step),polygon(body['polygon']))
            # Leave space under the coping. At 2 m station spacing a raised
            # dry vertex right on the edge pokes through on the wet side.
            bank_y=np.interp(distance,[0,.9,1.75],[-42.87,-42.28,-41.69])
            terrain[jj,ii]=np.where(distance<1.75,bank_y,np.maximum(terrain[jj,ii],bank_y))

        d = nd.distance_transform_edt(wet)[z,x]*step
        depth = np.minimum(3.7 if body['kind']=='lake' else 1.95, .22*d) * (1+.09*np.cos(x*.47+z*.22))
        if body['id']=='r5423170':
            # Shallow gravel shelves, a deeper, gently meandering thalweg.
            S=Z+z*step
            fade=np.clip(np.minimum(S-36,210-S)/20,0,1)
            depth *= 1+fade*(.16*np.sin(.59*x+.18*z)-.06)
        terrain[z,x] = stage*.01-depth
        land[nd.binary_dilation(wet,iterations=2)] = 4
        land[z,x] = np.where(depth>1.15,3,7)
    channel = mask(sh.union_all([sh.LineString([(x,z) for x,y,z in r['points']]).buffer(r['width']/2)
                                for r in water['lines'] if r['kind']=='stream']))
    channel &= lake == -32768
    lake[channel] = original[channel]
    terrain[channel] -= .32
    land[channel] = 4


def road_material(r):
    if r['class']=='rail': return 11
    if r['surface'] in ('unpaved','dirt','gravel','fine_gravel','compacted','ground'): return 3
    if r['name'] in ('Quad','Bobcat Trail'): return 10
    if r['surface']=='wood': return 12
    if r['class'] in walk or r['surface']=='concrete': return 9
    return 8


def shape_roads():
    paths = []
    # Blend crown elevations with a common junction solution at each
    # ground vertex. Grade-separated crossings do not vote on the lower Y.
    weighted = np.zeros_like(terrain)
    weights = np.zeros_like(terrain)
    influence = np.zeros_like(terrain)
    for r in roads:
        pts = np.array(r['points'])
        l = sh.LineString(pts[:,[0,2]])
        r['line'] = l
        r['mat'] = road_material(r)
        radius = r['width']/2
        if r['name']=='Quad' and r['class']!='steps': radius = max(radius,3.8)
        if r['name']=='Bobcat Trail' and r['class']!='steps': radius = max(radius,2.9)
        r['half'] = radius
        if r['bridge'] or r['elevationSource']=='portalEstimate': continue
        paths.append((l.simplify(.04).buffer(radius,quad_segs=5),r['mat']))
        if r['class'] in walk and r['elevationSource']!='approach': continue
        a,b,c,d = l.bounds
        lo,hi = max(0,int((a-X-radius-5)/step)),min(W,int((c-X+radius+6)/step))
        top,end = max(0,int((b-Z-radius-5)/step)),min(H,int((d-Z+radius+6)/step))
        j,i = np.mgrid[top:end,lo:hi]
        p = sh.points(X+i*step,Z+j*step)
        # Work only near the road. Long diagonals otherwise generate large
        # bounding boxes with millions of needless GEOS projections.
        j,i = j.ravel(),i.ravel()
        if len(i)>4000:
            valid = rasterize([l.buffer(radius+5)],out_shape=(end-top,hi-lo),
                              transform=transform*Affine.translation(lo,top)).ravel()>0
            j,i,p = j[valid],i[valid],p.ravel()[valid]
        else: p = p.ravel()
        dist = l.distance(p)
        use = (dist < radius+3.5) & (lake[j,i]==-32768)
        j,i,dist = j[use],i[use],dist[use]
        chain = np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts[:,[0,2]],axis=0),axis=1))]
        y = nd.gaussian_filter1d(pts[:,1],1.25,mode='nearest')
        y[0],y[-1] = pts[0,1],pts[-1,1]
        target = np.interp(l.project(p[use]),chain,y)-.017*np.minimum(radius,dist)
        edge = np.clip((radius+3.5-dist)/3.5,0,1)
        w = edge**2/(.8+dist**2)
        weighted[j,i] += target*w
        weights[j,i] += w
        influence[j,i] = np.maximum(influence[j,i],edge)
    terrain[:] += influence*(weighted/np.maximum(weights,1.e-8)-terrain)
    # Suppress lidar spikes across irregular junction footprints.
    terrain[:] += influence**2*.55*(nd.gaussian_filter(terrain,.8)-terrain)
    # Smooth the lidar's one-cell zigzags on traversed footways while
    # preserving mapped steps, sharp banks and the road crowns.
    footprint = np.zeros_like(land)
    burn([(p,1) for p,m in paths if m in (9,10)],footprint)
    smooth = nd.maximum_filter(footprint,size=3).astype(bool) & (lake==-32768) & (influence<.3)
    smoothed = nd.gaussian_filter(terrain,1.01)
    terrain[smooth] = smoothed[smooth]
    # Taper into road junctions instead of a hard mask at one edge of a path.
    blend = nd.gaussian_filter(smooth.astype('f4'),.83)
    terrain[:] += (nd.gaussian_filter(terrain,.91)-terrain)*blend*(lake==-32768)
    # Restore the surveyed portal datum where the blended DEM would
    # otherwise leave a kerb-sized lip at a bridge or tunnel landing.
    approaches = {(x,z) for r in roads if not r['bridge'] and r['elevationSource']!='portalEstimate'
                  for x,y,z in r['points']}
    for r in roads:
        if not r['bridge'] and r['elevationSource']!='portalEstimate': continue
        for x,y,z in (r['points'][0],r['points'][-1]):
            if (x,z) not in approaches: continue
            i,j = int((x-X)/step),int((z-Z)/step)
            rows,cols = np.mgrid[j-4:j+5,i-4:i+5]
            distance = np.hypot(X+cols*step-x,Z+rows*step-z)
            weight = np.clip((8-distance)/5,0,1)
            terrain[rows,cols] += weight*(y-height(x,z))
    return sorted(paths,key=lambda pair:pair[1] in (8,11))


def surfaces(paths):
    # Lightness modulation only. At ~20m low pass no photographic detail survives.
    src = read('ortho/index')
    mosaic = Image.new('L',(src['width'],src['height']))
    for j in range(src['rows']):
        for i in range(src['columns']):
            with Image.open(geo/'ortho'/src['pattern'].format(column=i,row=j)) as tile:
                mosaic.paste(tile.convert('L'),(i*src['tileSize'],j*src['tileSize']))
    tone = np.asarray(mosaic.resize((W//4,H//4),Image.Resampling.BOX))
    nd.gaussian_filter(tone,1.2).tofile(out/'tone.bin')
    slope = np.hypot(*np.gradient(terrain,step))
    land[(slope>.39)&(land==0)] = 7
    land[(slope>.24)&(slope<=.39)&(land==0)] = 3
    trees = read('trees')
    x,z,r = np.array([(t['x'],t['z'],t['radius']*.86) for t in trees if t['evergreen']]).T
    burn([(p,2) for p in sh.buffer(sh.points(x,z),r,quad_segs=2)])
    uses = {'grass':5,'pitch':1,'field':1,'plaza':9,'sand':3,'construction':6,'parking':8,'parking_space':8}
    parcels = [(polygon(p['polygon']),uses[p['kind']]) for p in read('landuse') if p['kind'] in uses]
    burn(parcels)
    # Material resolution near feet independent of terrain resolution.
    dense = np.empty(((H-1)*8+1,(W-1)*8+1), "u1")
    dense[:] = land[((np.arange(len(dense))+4)//8)[:,None],(np.arange(dense.shape[1])+4)//8]
    marks = parcels+paths
    from finish import finish
    finish(out, marks, roads, water, terrain)
    rasterize(marks,out=dense,transform=Affine(.25,0,X-.125,0,.25,Z-.125))
    land[:] = dense[::8,::8]
    spans = []
    offsets = [0]
    for row in dense:
        at = np.unique(np.r_[0,np.flatnonzero(row[1:]!=row[:-1])+1,np.arange(0,len(row),4095)])
        spans.append((at.astype('<u4')<<8)|row[at])
        offsets.append(offsets[-1]+len(at))
    return np.array(offsets,'<u4'),np.concatenate(spans)


def save(rows,spans):
    # Water is sparse. Encode constant runs including dry stretches.
    wet = lake.ravel()
    start = np.unique(np.r_[0,np.flatnonzero(wet[1:]!=wet[:-1])+1,np.arange(0,len(wet),65535)])
    runs = np.column_stack([np.diff(np.r_[start,len(wet)]),wet[start]]).astype('<u2')
    # 12-bit span delta + 4-bit surface. Split longer runs before packing.
    assert (np.diff((spans>>8).astype(int)).max()<4096)
    packed = ((np.diff(spans>>8,prepend=0).clip(min=0)<<4)|(spans&15)).astype('<u2')
    fields = [np.rint(terrain*100).astype('<i2'),far,runs,land]
    header = np.array([0x31444d53,0,*fine,*skirt,len(rows),len(spans),len(runs),0],'<i4')
    with (out/'height.part').open('wb') as f:
        header.tofile(f)
        for a in fields: a.tofile(f)
        f.write(bytes((-f.tell())%4))
        rows.tofile(f)
        packed.tofile(f)
        f.write(bytes((-f.tell())%4))
        np.array(solids,'<f4').tofile(f)
        header[1] = f.tell()
        f.seek(0)
        header.tofile(f)
    (out/'height.part').replace(out/'height.bin')
    np.array(paint,'<f4').tofile(out/'paint.bin')
    np.array(furniture,'<f4').tofile(out/'props.bin')
    print('bytes',header[1],'solids',len(solids),'markings',len(paint),'props',len(furniture))


if __name__ == '__main__':
    hydrology()
    print('water')
    paths = shape_roads()
    print('roads')
    rows,spans = surfaces(paths)
    print('surfaces',len(spans))
    terrain[:] = np.rint(terrain*100)/100
    from structures import populate
    populate(roads,transport,water,read,solids,paint,furniture,height)
    save(rows,spans)
    from texture import bake
    bake(out)
