"""Winter cover decisions and inferred paving in the survey's metre grid."""
import numpy as np
import shapely as sh
from scipy import ndimage as nd
from rasterio.features import rasterize, shapes, sieve
from cover import frame, raw, size, load, polygon, extent

# The original survey recorded half the four-lane carriageway here.
def half_width(r):
    if r['name']=='West Sessom Drive' and r['lanes']==4:
        return max(6.65,r['width']/2)
    return r['width']/2


def winter_land(land,natural,rows,cols,trees,transform):
    # The flight is from August. Reserve winter green for persistent,
    # strongly vegetated patches, in addition to mapped playing fields.
    data=np.load(raw,mmap_mode='r')
    r,g,_,n=data[:,rows[:,None],cols].astype('f4')
    strong=(natural==1)&(n-r>.397*(n+r+1))&(g>r+10)
    strong=nd.uniform_filter(strong.astype('f4'),3)>.5
    land[(land==0)&strong]=1
    land[(land==0)&(natural==3)]=3
    x,z,r=np.array([(t['x'],t['z'],t['radius']) for t in trees]).T
    # Include the half diagonal of a survey cell so the nearest-neighbour
    # fine mask cannot put a bright green corner under a tree crown.
    crowns=sh.buffer(sh.points(x,z),r+1.42,quad_segs=6)
    under=rasterize([(p,1) for p in crowns],out_shape=land.shape,transform=transform).astype(bool)
    land[under & np.isin(land,[0,1,5,7])]=2
    return under


def pavement(grid,roads,decks):
    # Reconstruct a single hard footprint across dark/light boundaries.
    # Inferred aprons use concrete. Asphalt requires a surveyed road, lot
    # or a mapped vehicle entrance. Vegetation and dark shadow vote neither.
    data=np.load(raw,mmap_mode='r')
    keep=np.zeros(extent,'u1')
    for lo in range(0,len(grid),512):
        hi=min(lo+512,len(grid))
        r,g,b,n=data[:,lo:hi].astype('f4')
        label=grid[lo:hi]
        sun=(r+g+b>333)&(n-r<.092*(n+r+1))
        keep[lo:hi]=((label==9)|(label==8))&sun
    # Form islands before generating contours. Remove the carriageway
    # first, or thin parallel slivers count as part of the whole network.
    exclusions=[decks]
    axes=[]
    for r in roads:
        if r['bridge'] or r['tunnel'] or r['mat']!=8:continue
        line=r['line'].simplify(.18)
        wide=r['name']=='West Sessom Drive' and r['lanes']==4
        exclusions.append(line.buffer(r['half']+(2.4 if wide else .12),quad_segs=4))
        axes.append(line)
    rasterize([(p,0) for p in exclusions],out=keep,transform=frame)
    # Fill isolated vehicle shadows, remove necks under 1.2 m and small
    # detached islands. Work citywide so tile borders cannot leave seams.
    keep=nd.binary_closing(keep,iterations=2)
    keep=nd.binary_opening(keep,structure=np.ones((3,3),bool)).astype('u1')
    keep=sieve(keep,12,connectivity=4)
    buildings=[polygon(b) for b in load('buildings') if not b['underground']]
    edges=[]
    for p in [*axes,*(b.exterior for b in buildings if isinstance(b,sh.Polygon))]:
        coords=np.asarray(p.coords)
        d=np.diff(coords,axis=0)
        valid=np.hypot(*d.T)>1.8
        if valid.any():edges.append(np.stack((coords[:-1][valid],coords[1:][valid]),axis=1))
    segments=np.concatenate(edges)
    basis=sh.STRtree(sh.linestrings(segments))
    lines=segments[:,1]-segments[:,0]
    # For each side constrain its direction to a nearby wall or street,
    # including a perpendicular return, within a 15 degree tolerance.
    bearings=np.arctan2(lines[:,1],lines[:,0])
    def straighten(ring):
        points=np.asarray(ring.coords)[:-1]
        if len(points)<3:return points
        end=np.roll(points,-1,axis=0)
        mid=(points+end)*.5
        angle=np.arctan2(*(end-points).T[::-1])
        nearest=basis.nearest(sh.points(mid))
        delta=(bearings[nearest]-angle+np.pi/4)%(np.pi/2)-np.pi/4
        angle+=np.where(np.abs(delta)<np.pi/12,delta,0)
        u=np.column_stack([np.cos(angle),np.sin(angle)])
        a=np.roll(mid,1,axis=0)
        v=np.roll(u,1,axis=0)
        det=u[:,0]*v[:,1]-u[:,1]*v[:,0]
        t=((a-mid)[:,0]*v[:,1]-(a-mid)[:,1]*v[:,0])/np.where(abs(det)>.2,det,1)
        new=mid+u*t[:,None]
        ok=(abs(det)>.2)&(np.linalg.norm(new-points,axis=1)<1.6)
        return np.where(ok[:,None],new,points)
    for geom,_ in shapes(keep,mask=keep.astype(bool),transform=frame):
        p=sh.geometry.shape(geom)
        if p.area<10:continue
        p=p.simplify(.99)
        holes=[straighten(r) for r in p.interiors if sh.Polygon(r).area>=4]
        p=sh.Polygon(straighten(p.exterior),holes)
        if not p.is_valid:p=p.buffer(0)
        # A rolled edge rounds convex corners and cleans remaining spikes.
        p=p.buffer(-.61,quad_segs=3).buffer(.61,quad_segs=3)
        for part in sh.get_parts(p):
            if part.area<10:continue
            part=sh.Polygon(part.exterior,[r for r in part.interiors if sh.Polygon(r).area>=4])
            if not part.is_valid:part=part.buffer(0)
            yield part,9
