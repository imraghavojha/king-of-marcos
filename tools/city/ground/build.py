"""Run from the repo root with tools/heavy.sh tools/geo/.venv/bin/python tools/city/ground/build.py."""
import json
import math
import os
from pathlib import Path
import numpy as np
from PIL import Image
from rasterio.features import rasterize
from affine import Affine
from scipy import ndimage as nd
import shapely as sh

geo = Path('data/geo')
out = Path(os.environ.get('GROUND_OUT','assets/built/city/ground'))
out.mkdir(parents=True, exist_ok=True)


def read(key):
    from cover import load
    return load(key)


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
    # One exposed shelf at a steep cut. Putting sand around every rock
    # contour left a second, artificial band on the toe of each slope.
    shelf=nd.gaussian_filter(slope,1.0)>.385
    land[shelf&(land==0)] = 7
    from cover import source
    from winter import winter_land,pavement,half_width
    # Keep the exported grade and floor cuts stable. Widen the pavement,
    # lane offsets, kerbs and signal clearances together.
    for r in roads:
        if r['mat']==8:r['half']=half_width(r)
    from downtown import frontage,connections,forecourts
    naip=source()
    cols=np.minimum((np.arange(W)*step/.6).astype(int),naip.shape[1]-1)
    rows=np.minimum((np.arange(H)*step/.6).astype(int),naip.shape[0]-1)
    natural=naip[rows[:,None],cols]
    # Material IDs for pavement come exclusively from the same cleaned
    # contours consumed by the renderer. Never turn a roof into a patio.
    trees = read('trees')
    # The steep banks here are engineered fill. Do not turn lidar slope
    # thresholds into concentric rock and dirt bands on the shoulders.
    interchange=sh.Polygon([(2434,-432),(2502,-448),(2569,-504),(2620,-470),
                            (2651,-397),(2595,-380),(2532,-324),(2469,-316),
                            (2484,-365),(2434,-389)])
    banks=mask(interchange)&(lake==-32768)
    land[banks]=0
    natural[banks]=0
    crowns=winter_land(land,natural,rows,cols,trees,transform)
    uses = {'grass':5,'pitch':1,'field':1,'plaza':9,'sand':3,'construction':6,'parking':8,'parking_space':8}
    parcels = [(polygon(p['polygon']),uses[p['kind']]) for p in read('landuse') if p['kind'] in uses]
    burn(parcels)
    land[crowns & np.isin(land,[0,1,5])]=2
    # Material resolution near feet independent of terrain resolution.
    dense = np.empty(((H-1)*8+1,(W-1)*8+1), "u1")
    dense[:] = land[((np.arange(len(dense))+4)//8)[:,None],(np.arange(dense.shape[1])+4)//8]
    # NAIP sees the elevated slab. Exclude its projection and rely on
    # surveyed routes for the independent lower layer at the interchange.
    decks=sh.union_all([r['line'].buffer(r['half']+2.5) for r in roads
                        if r['bridge'] and r['class'] in ('motorway','motorway_link','primary','secondary')])
    classified=list(pavement(naip,roads,decks.union(interchange)))
    # Resolved land, continuous aprons, then precise mapped rights of way.
    drive=[]
    for r in roads:
        if r['class']!='service' or r['bridge'] or r['tunnel'] or r['mat']!=8:continue
        pts=np.asarray(r['points'])
        y=np.clip(((pts[:,2]-Z)/.6).astype(int),0,naip.shape[0]-1)
        x=np.clip(((pts[:,0]-X)/.6).astype(int),0,naip.shape[1]-1)
        labels=naip[y,x]
        light=np.sum(labels==9)>np.sum(labels==8)
        drive.append((r['line'].simplify(.045).buffer(r['half'],quad_segs=5),9 if light else 8))
    others=[p for p in paths if p[1]!=8]
    apron=list(connections(roads))
    main=[(r['line'].simplify(.04).buffer(r['half'],quad_segs=5),r['mat']) for r in roads
          if r['mat']==8 and r['class']!='service' and not r['bridge'] and not r['tunnel']]
    # One material per surveyed parking face. A row of parked white cars
    # on dark asphalt must not become a string of concrete islands.
    faces=[p for p,m in parcels if m==8]
    ids=rasterize([(p,i+1) for i,p in enumerate(faces)],out_shape=(H,W),transform=transform,dtype='int32')
    pale=np.bincount(ids[natural==9],minlength=len(faces)+1)
    dark=np.bincount(ids[natural==8],minlength=len(faces)+1)
    lots=[(p,9 if pale[i]>dark[i] else 8) for i,p in enumerate(faces,1)]
    plaza=[p for p in parcels if p[1]==9]
    marks=classified+drive+lots+plaza+list(forecourts())+apron+frontage(roads)+others+main
    # The first and last aerial rows of the planted breaks are obscured
    # by canopies. Place the openings outside the painted parking row.
    for x in [-229.8,-184.5,-135.5]:
        z=693-.146*(x+246)-10.3
        well=sh.Point(x,z).buffer(1.31,quad_segs=6)
        marks.append((well,2))
    # In the downtown concrete aprons keep a square of mulch around
    # mapped trunks. Do not carve into the surveyed traffic corridor.
    from cover import centre
    roadsides=sh.STRtree([p for p,_ in main+others+drive])
    for tree in trees:
        x,z=tree['x'],tree['z']
        if math.hypot(x-centre.x,z-centre.y)>400 or tree['height']<5:continue
        if len(roadsides.query(sh.Point(x,z),predicate='dwithin',distance=1.16)):continue
        if naip[int((z-Z)/.6),int((x-X)/.6)] not in (8,9):continue
        u=min(1.04,.55+tree['radius']*.07)
        hole=sh.Polygon([(x+a+.146*b,z-.146*a+b) for a,b in [(-u,-u),(u,-u),(u,u),(-u,u)]])
        marks.append((hole,2))
    # Sloped, non-drivable approach faces carry jointed concrete. Never
    # override a road, plaza or the channel with this treatment.
    approach=[r['line'].buffer(r['half']+10) for r in roads if r['elevationSource']=='approach'
              and r['class'] in ('motorway','secondary','primary','motorway_link')]
    smoothed=np.maximum(slope,nd.gaussian_filter(slope,1.15))
    embankment=mask(sh.union_all(approach)) & (smoothed>.145) & (lake==-32768)
    from rasterio.features import shapes
    protection=sh.STRtree([p for p,_ in main+others])
    for geom,_ in shapes(embankment.astype('u1'),mask=embankment,transform=transform):
        bank=sh.geometry.shape(geom).buffer(3.7).buffer(-3.05).simplify(1.45)
        if bank.area<6:continue
        near=protection.query(bank)
        bank=bank.difference(sh.union_all(protection.geometries[near]))
        for part in sh.get_parts(bank):
            if isinstance(part,sh.Polygon) and part.area>2:marks.append((part,15))

    # Slabs on a hillside become a bank. A mapped walk may climb if it is no wider than four metres.
    from steep import banks
    keep=[p for p,_ in main+drive+lots+apron]+[p for p,_ in others if p.area/max(p.length/2,1)<4.2]
    marks=banks(marks,keep,terrain,step,X,Z,[polygon(b['footprint']) for b in read('buildings') if b['footprint'] and not b['underground']],out)
    print('Cover polygons',len(classified),'combined marks',len(marks),flush=True)
    from finish import finish
    finish(out, marks, roads, water, terrain)
    # 15 selects a vertical finish on the bank. The walking surface is concrete.
    rasterize([(p,9 if m==15 else m) for p,m in marks],out=dense,transform=Affine(.25,0,X-.125,0,.25,Z-.125))
    land[:] = dense[::8,::8]
    fraction=np.sum(land==1)/np.sum(np.isin(land,[0,1,5]))
    print('Green share of open turf',round(float(fraction),5),'under crowns',int(np.sum(crowns&(land==1))),flush=True)
    assert fraction<.1 and not np.any(crowns&(land==1))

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
    populate(roads,transport,water,read,solids,paint,furniture,height,out)
    save(rows,spans)
    if not os.environ.get('GROUND_MAP_ONLY'):
        from texture import bake
        bake(out)
