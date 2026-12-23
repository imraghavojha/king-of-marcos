"""Street edge operations in world metres. North bays measured in NAIP."""
import numpy as np
import shapely as sh
from math import hypot
from cover import centre,load,polygon

road_kinds={'primary','secondary','tertiary','residential','unclassified','trunk'}
shops={'retail','mixed_use','bar','commercial','office','bank','cafe','restaurant','entertainment','fast_food','fuel','service','medical','motel','garage'}
square=sh.Polygon([(-236,698),(-126,682),(-114,765),(-228,783)])
# Relative to the north edge of the eastbound Hopkins centreline.
bays=[(-220,-191),(-175,-140)]


# Street furniture fixed to the Square hero parcels. Keep concrete around
# their surveyed world-space bases, with a rounded end facing the traffic.
def planter_breaks():
    pieces=[]
    for x,z,w in [(-211.86,676.71,2.4),(-195.52,674.43,2.4),(-190.08,673.61,2.6),
                  (-176.07,672.27,.7),(-170.50,671.65,2.4),(-167.82,670.65,.76),
                  (-163.18,670.58,2.2),(-145.35,666.75,2.2)]:
        p=sh.Polygon([(x+u+v*.146,z-.146*u+v) for u,v in
                      [(-w/2,-3),(w/2,-3),(w/2,.55),(-w/2,.55)]])
        pieces.append(p.buffer(.36,quad_segs=4))
    return sh.union_all(pieces)


def bay(x,z):
    return 651<z<695 and any(left-1<x<right+1 for left,right in bays) and z<693-.146*(x+246)


def frontage(roads):
    streets=[r for r in roads if r['class'] in road_kinds and not r['bridge'] and not r['tunnel']]
    strips=[r['line'].buffer(r['half'],quad_segs=4) for r in streets]
    tree=sh.STRtree(strips)
    fills=[]
    for r,poly in zip(streets,strips):
        if poly.distance(centre)>410:continue
        road=r['line'].intersection(centre.buffer(412))
        if road.is_empty:continue
        # Edge-to-edge pavement under the raised walk and its ramp landings.
        fills.append((road.buffer(r['half']+2.15,quad_segs=5).difference(square),9))
    for b in load('buildings'):
        if b['underground'] or b['use'] not in shops:continue
        wall=polygon(b)
        if wall.is_empty:continue
        downtown=wall.distance(centre)<405
        if not downtown and b['use']=='garage':continue
        # A narrow overlap into the foundation closes registration gaps
        # between orthophoto roof lean and the actual wall plane.
        fills.append((wall.buffer(1.38 if downtown else .88,join_style='mitre').difference(wall.buffer(-.4)),9))
        if not downtown:continue
        for i in tree.query(wall,predicate='dwithin',distance=13.5):
            l=streets[i]['line']
            for a,c in zip(wall.exterior.coords,list(wall.exterior.coords)[1:]):
                if hypot(c[0]-a[0],c[1]-a[1])<1.1:continue
                points=sh.points([a,c])
                if np.max(sh.distance(points,strips[i]))>14:continue
                ends=sh.get_coordinates(sh.line_interpolate_point(l,sh.line_locate_point(l,points)))
                if np.linalg.norm(ends[0]-ends[1])<.66*hypot(c[0]-a[0],c[1]-a[1]):continue
                shape=sh.Polygon([a,c,ends[1],ends[0]]).buffer(.14,join_style='mitre')
                if shape.area>1:fills.append((shape.difference(square),9))
    # Four commercial faces. Keep the courthouse lawn and paths on the
    # opposite side of the carriageway intact.
    for ring in [[(-241,674),(-126,657),(-121,675),(-243,693)],
                 [(-241,704),(-230,785),(-249,789),(-260,704)],
                 [(-228,787),(-112,772),(-110,790),(-227,805)],
                 [(-120,681),(-106,769),(-88,768),(-99,681)]]:
        fills.append((sh.Polygon(ring),9))
    # Each bay has an angled approach and a separate brick-edged tree well.
    for left,right in bays:
        def pos(x,r):return x,693-.146*(x+246)-r
        fills.append((sh.Polygon([pos(left-1,6.5),pos(right+1,6.5),pos(right,11.9),pos(left-2,11.9)]),8))
    fills.append((planter_breaks(),9))
    # Ribbon visible along the north storefronts. Restrict brick to the
    # accent course, leaving the main pedestrian route broom concrete.
    for y in [12.15,14.21]:
        fills.append((sh.LineString([(-233,691-y),(-131,676-y)]).buffer(.14,cap_style='flat'),10))
    return [(p,m) for p,m in fills if not p.is_empty]


def street_details(height,props,stripe):
    u,v=.98951,-.14447
    reserve=planter_breaks().buffer(.05)
    for left,right in bays:
        for i,x in enumerate(np.linspace(left,right,1+round((right-left)/3.35))):
            z=693-.146*(x+246)
            line=sh.LineString([(x-2.18,z-11.63),(x+.78,z-7.38)])
            for chunk in sh.get_parts(line.difference(reserve)):
                if chunk.length>1:stripe(chunk.coords[0],chunk.coords[-1],.11)
            if i%2==1:
                a,b=x-2.1,z-12.38
                props.append((a,height(a,b),b,u,v,6,0,0))
    for x in [-229.8,-184.5,-135.5]:
        z=693-.146*(x+246)-10.3
        props.append((x,height(x,z),z,u,v,7,0,0))
    # Meter pairs at the south and west shop edges.
    for x in [-211,-202,-193,-166,-157,-148,-139,-130]:
        z=791.1-.149*(x+232)+9.2
        props.append((x,height(x,z),z,u,v,6,0,0))


def sidewalk(r,sign):
    return r['sidewalk'] in ('both','right' if sign>0 else 'left') or (
        r['sidewalk']=='unknown' and r['class'] in ('primary','secondary','tertiary'))


def connections(roads):
    # The sidewalk underlay remains continuous through the lowered concrete
    # at driveway crossings. Through streets and mapped paths win at junctions.
    for r in roads:
        if r['class'] not in road_kinds or r['bridge'] or r['tunnel']:continue
        for side in [-1,1]:
            if not sidewalk(r,side):continue
            # Carry concrete under the full kerb, including the 19 cm
            # uncovered at the low end of a return. The carriageway is
            # drawn last to give it one common, continuous edge.
            path=r['line'].simplify(.04).offset_curve(side*(r['half']+.89),quad_segs=5)
            for segment in sh.get_parts(path):
                if segment.length>1:yield segment.buffer(1.005,quad_segs=5),9


def returns(solids,paint,height):
    # Generate after clipping so even the cut ends left by mapped paths,
    # gates or facades receive the ramp. Both ends share a single joint.
    sides=[]
    stations={}
    def key(x,z):return (round(x,2),round(z,2))
    for i,s in enumerate(solids):
        if s[13] not in (2,3):continue
        for j in [0,3]:
            k=key(s[j],s[j+2])
            stations[k]=stations.get(k,0)+1
        sides.append(i)
    def lip(a,b,c,d):
        def edge(p,q):
            v=(p-q)[[0,2]]
            return p[[0,2]]+v*(.161/max(.01,np.linalg.norm(v)))
        paint.append((*edge(a,d),*edge(b,c),.32,2))
    for i in sides:
        s=solids[i]
        a,b,c,d=np.asarray(s[:12]).reshape(4,3)
        head=stations[key(a[0],a[2])]==1
        tail=stations[key(b[0],b[2])]==1
        if not (head or tail):
            if s[13]==2:lip(a,b,c,d)
            continue
        # Roll down to 14 mm, turn the edge away from the road and close
        # the throat with a scored flush apron. Keep the other end fixed.
        w=np.linalg.norm((d-a)[[0,2]])
        if w<.045:continue
        def corner(t):
            first=a+(b-a)*t
            last=d+(c-d)*t
            turn=max((1-2*t) if head else 0,(2*t-1) if tail else 0)
            off=(last-first)[[0,2]]
            length=max(.01,np.linalg.norm(off))
            unit=off/length
            lift=(1-turn)**2
            if s[13]==2:
                shift=unit*1.65*(1-np.sqrt(max(0,1-turn**2)))
                first[[0,2]]+=shift
                last[[0,2]]+=shift
            else:
                first[[0,2]]+=unit*min(1.65,length-.036)*(1-np.sqrt(max(0,1-turn**2)))
            for p in (first,last):
                if turn>0:
                    u,v=p[[0,2]]
                    p[1]=height(u,v)+.014+lift*(.125 if s[13]==2 else .116)
            return first,last
        a0,d0=corner(0)
        pieces=[]
        for t in ([.09,.25,.5] if head else [.5])+([.75,.91,1] if tail else [1]):
            b1,c1=corner(t)
            if s[13]==2:lip(a0,b1,c1,d0)
            pieces.append((*a0,*b1,*c1,*d0,*s[12:]))
            a0,d0=b1,c1
        solids[i]=pieces[0]
        solids.extend(pieces[1:])


def forecourts():
    """The seven strip-kit traces also need to exist in the simulation.
    Keep a data-only export so a clean build doesn't require height.bin.
    """
    import json
    from pathlib import Path
    plans=json.loads(Path(__file__).with_name('forecourts.json').read_text())
    for key,site in plans.items():
        # Keep the islands circumscribed by the traced lanes. Give the
        # canopy, pump, order and window approaches continuous paving.
        apron=sh.Polygon(site['apron']).buffer(0)
        yield apron,9 if key in ('coffee','burger','chicken','exxen') else 8
        for road in site['roads']:
            yield sh.LineString(road).buffer(2.05,quad_segs=6),8
        if 'concrete' in site:yield sh.Polygon(site['concrete']),9


def driveways(records):
    """Find short paved breaks in a grass verge, in the street's local frame.

    Do this against the raw classification before adding mapped sidewalks.
    Continuous commercial aprons need explicit access lines. Otherwise
    a long paved sidewalk could remove a whole block of kerb.
    """
    from cover import X,Z,size,source
    survey=source()
    edge=records[records[:,13]==2,:12].reshape(-1,4,3)[:,:,[0,2]]
    mid=(edge[:,0]+edge[:,1])*.5
    forward=edge[:,1]-edge[:,0]
    outward=edge[:,3]-edge[:,0]
    forward/=np.maximum(.001,np.linalg.norm(forward,axis=1,keepdims=True))
    outward/=np.maximum(.001,np.linalg.norm(outward,axis=1,keepdims=True))
    def hard(along,across):
        p=mid+along*forward+across*outward
        i,j=np.floor((p-[X,Z])/size).astype(int).T
        value=survey[j.clip(0,len(survey)-1),i.clip(0,survey.shape[1]-1)]
        return (value==8)|(value==9)
    # A car-width run leading at least five metres into the lot.
    visible=np.mean([hard(t,r) for t in (-.94,0,.94) for r in (.63,1.5,2.4,3.2,4.1,5.2)],axis=0)
    valid=visible>=.83
    valid&=np.hypot(*(mid-[centre.x,centre.y]).T)>160
    for side in (-1,1):
        flank=np.mean([hard(side*t,r) for t in (4.4,6.5,8.7) for r in (1.2,2.4,3.8)],axis=0)
        valid&=flank<.56
    print('Inferred driveway stations',np.count_nonzero(valid),flush=True)
    return sh.linestrings(np.stack([mid[valid]-.25*outward[valid],mid[valid]+2.2*outward[valid]],axis=1))
