"""Generate swept solid quads shared between renderer and Rapier, and paint strokes."""
from math import hypot,ceil
import numpy as np
import json
from junctions import Clearance
from downtown import bay,street_details,returns,driveways
import shapely as sh

paths = {'footway','cycleway','path','steps','pedestrian'}
# Tint indices are shared with geometry.ts.
cement, steel, dark, white, yellow, timber, stone, rust = range(8)


def populate(roads,transport,water,read,solids,paint,props,height,out):
    def solid(a,b,c,d,depth,kind,mat=9,tint=cement):
        solids.append((*a,*b,*c,*d,depth,kind,mat,tint))

    def beam(a,b,width,depth,kind=4,mat=13,tint=steel):
        x,y,z = a
        u,h,v = b
        k = .5*width/max(1e-6,hypot(u-x,v-z))
        dx,dz = (z-v)*k,(u-x)*k
        solid((x+dx,y,z+dz),(u+dx,h,v+dz),(u-dx,h,v-dz),(x-dx,y,z-dz),depth,kind,mat,tint)

    def post(p,width,depth,kind=4,mat=13,tint=steel):
        x,y,z = p
        beam((x-width*.5,y,z),(x+width*.5,y,z),width,depth,kind,mat,tint)

    def stripe(a,b,width=.12,t=0):
        paint.append((a[0],a[-1],b[0],b[-1],width,t))

    auto = [r for r in roads if r['class'] not in paths|{'rail'} and not r['bridge']]
    placement=Clearance(roads)
    signs=[]
    placed=[]
    road_tree = sh.STRtree([r['line'] for r in auto])
    surfaces = sh.STRtree([r['line'].buffer(r['half']+.23,quad_segs=3) for r in auto])
    clearance = sh.STRtree([r['line'].buffer(r['half'],quad_segs=3) for r in roads if not r['bridge']])
    index = {r['id']:i for i,r in enumerate(auto)}
    cross = sh.STRtree([sh.Point(c['x'],c['z']) for c in transport['crossings']])
    blocked = sh.STRtree([sh.Polygon(b['footprint'][0],b['footprint'][1:]) for b in read('buildings')
                         if not b['underground']])

    portals = {}
    for r in roads:
        if r['elevationSource']=='portalEstimate':
            for x,y,z in r['points']: portals.setdefault((x,z),[]).append(y)
    for r in roads:
        l,w,k = r['line'],r['half'],r['class']
        if l.length<.03: continue
        bridge = r['bridge']
        elev = r['elevationSource']=='portalEstimate'
        idx = index.get(r['id'])
        motor = idx is not None or bridge and k not in paths|{'rail'}
        road = motor and k not in ('service','track')
        if r['name'] in ('Quad','Bobcat Trail') and k=='footway' and l.length>20:
            for d in np.arange(7,l.length-1,19):
                a,b = l.interpolate(d),l.interpolate(d+1)
                u,v = b.x-a.x,b.y-a.y
                for side in [-1,1]:
                    x,z = a.x-v*side*(w+.38),a.y+u*side*(w+.38)
                    if not len(blocked.query(sh.Point(x,z),predicate='dwithin',distance=.55)):
                        props.append((x,height(x,z),z,u,v,5,w,side))
        if not (road or bridge or elev or k in ('steps','rail','cycleway')): continue
        p = np.array(r['points'])
        dist = np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,[0,2]],axis=0),axis=1))]
        length = dist[-1]
        y0,y1 = height(*l.coords[0]),height(*l.coords[-1])
        stairs = k=='steps' and not bridge
        count = min(int(length/.21)+1, r['steps'] or max(1,round(abs(y1-y0)/.158))) if stairs else 0
        # Equal stations keep joints, sleepers and posts in phase through bends.
        spacing = .655 if k=='rail' else 1.65 if bridge else 3.0
        chain = np.linspace(0,length,1+(count or ceil(length/spacing)))
        if elev:
            # Preserve portal corners. A uniform resampling would shortcut
            # the right-angle turn under the building.
            chain = dist
            for pt in p:
                pt[1]=np.mean(portals[pt[0],pt[2]])
        xyz = np.stack([np.interp(chain,dist,col) for col in p.T],1)
        if bridge:
            # Match the paved landing at both ends without moving the span.
            for end,h in [(0,y0),(-1,y1)]:
                delta = np.clip(h-xyz[end,1],-.45,.45)
                xyz[:,1] += delta*np.maximum(0,1-abs(chain-chain[end])/min(8,length*.5))
        elif stairs:
            xyz[:,1] = np.linspace(y0,y1,len(xyz))
        else:
            if not elev: xyz[:,1] = [height(x,z) for x,_,z in xyz]
            elif r['id']=='w1098168950':
                # The survey picks up a deep open cut between portals.
                xyz[:,1] = np.interp(chain,[0,length],[p[0,1],p[-1,1]])
        if elev:
            for end,level in [(0,y0),(-1,y1)]:
                if len(portals[tuple(p[end,[0,2]])])==1 and abs(level-xyz[end,1])<.15: xyz[end,1]=level
        dx,dz = np.gradient(xyz[:,0]),np.gradient(xyz[:,2])
        mag = np.maximum(1.e-6,np.hypot(dx,dz))
        ux,uz = dx/mag,dz/mag

        if bridge or elev:
            # Cover the last submillimetre despite float32 world coordinates.
            for j,sign in [(0,-1),(-1,1)]:
                xyz[j,0] += sign*.001*ux[j]
                xyz[j,2] += sign*.001*uz[j]

        def at(i,s=0,rise=0,along=0,snap=False):
            x,y,z = xyz[i]
            x,z = x-uz[i]*s+ux[i]*along,z+ux[i]*s+uz[i]*along
            return (x,(height(x,z) if snap else y)+rise,z)

        def strip(i,left,right,h0,h1,depth,kind,mat=9,tint=cement,snap=False):
            solid(at(i,left,h0,snap=snap),at(i+1,left,h1,snap=snap),
                  at(i+1,right,h1,snap=snap),at(i,right,h0,snap=snap),depth,kind,mat,tint)

        for i in range(len(chain)-1):
            d = chain[i]
            if bridge or elev:
                if bridge:
                    stripe(at(i),at(i+1),w*2,4)
                heavy = w>=3 and k not in paths
                slab = .32 if heavy else .19
                crown = .012*w if heavy else .0
                for sign in (-1,1):
                    solid(at(i),at(i+1),at(i+1,sign*w,-crown),at(i,sign*w,-crown),slab,
                          0 if bridge else 7,r['mat'],dark if r['mat']==8 else cement)
                    if bridge:
                        if heavy:
                            strip(i,sign*(w-.37),sign*w,.76,.76,.88,4)
                            strip(i,sign*(w-.42),sign*w,.21,.21,.34,4)
                            strip(i,sign*(w-.44),sign*w,.8,.8,.055,4,13,steel)
                        else:
                            for h in (.51,1.08): strip(i,sign*(w-.1),sign*w,h,h,.07,4,13,dark)
                            post(at(i,sign*(w-.05),1.07),.078,1.08,4,13,dark)
                if bridge:
                    # T section girders and transverse pier caps.
                    for s in np.linspace(-w+.64,w-.64,max(2,round(2*w/2.65))):
                        girder = .18 if r['id']=='w30882167' else .93 if heavy else .31
                        strip(i,s-.155,s+.155,-slab,-slab,girder,8,9,stone)
                        strip(i,s-.31,s+.31,-slab-girder+.12,-slab-girder+.12,.18,8)
                    if heavy and (i==0 or i==len(chain)-2):
                        j = 0 if i==0 else -1
                        beam(at(j,-w,-slab),at(j,w,-slab),1.15,3.3,5,9,stone)
                    # Skew piers parallel to the lower road. Each station
                    # lies on a median between the loop, ramps and frontage.
                    interchange = {'w150364970':(44,56.5),'w160232124':(22.5,34.5)}
                    if r['id'] in interchange:
                        for pier in interchange[r['id']]:
                            if not d<=pier<chain[i+1]: continue
                            def bent(s,rise):
                                return at(i,s,rise,pier-d+s*.646)
                            beam(bent(-w+.25,-1.3),bent(w-.25,-1.3),1.42,.88,5,9,cement)
                            for s in (-w*.66,0,w*.66):
                                a = bent(s,-2.12)
                                post(a,1.17,a[1]-height(a[0],a[2])+.32,5,9,stone)
                                post(a,1.54,.4,5,9,cement)
                    elif heavy and d>=10 and d<=length-10 and int(d/23)>int(chain[i-1]/23):
                        if not len(surfaces.query(sh.Point(*xyz[i,[0,2]]),predicate='dwithin',distance=1.6)):
                            beam(at(i,-w+.28,-1.3),at(i,w-.28,-1.3),1.46,.86,5,9,cement)
                            for s in (-w*.57,w*.57):
                                a = at(i,s,-2.1)
                                if len(clearance.query(sh.Point(a[0],a[2]),predicate='dwithin',distance=.96)): continue
                                post(a,1.28,max(.5,a[1]-height(a[0],a[2])+.45),5,9,stone)
                                post(a,1.67,.47,5,9,cement)
            if stairs:
                y = y0+(y1-y0)*i/max(1,count-1)+.021
                strip(i,-w,w,y-xyz[i,1],y-xyz[i+1,1],.52,1,9,cement)
                # Cheeks. A long flat stair across a slope hung in the air on one side and sank into the hill on the other.
                for sign in (-1,1):
                    under=max(xyz[j,1]-height(*np.array(at(j,sign*(w+.28)))[[0,2]]) for j in (i,i+1))
                    strip(i,sign*w,sign*(w+.28),.17,.17,max(.8,.17+under+.4),1,9,stone)
                if count>2:
                    for s in (-w+.09,w-.09):
                        beam(at(i,s,.98),at(i+1,s,.98),.059,.059,4,13,dark)
                        if i%4==0 or i==count-1: post(at(i,s,.98),.057,1,4,13,dark)
                continue
            if k=='rail':
                level = cross.query(sh.Point(*xyz[i,[0,2]]),predicate='dwithin',distance=6).size>0
                if not level: beam(at(i,-1.26,.074),at(i,1.26,.074),.235,.105,6,12,timber)
                for side in (-.718,.718):
                    strip(i,side-.039,side+.039,.032 if level else .145,.032 if level else .145,.14,6,13,steel)
                continue
            if not road:
                if k=='cycleway' and int(d)%12<4: stripe(at(i),at(i+1),.1,1)
                continue
            point = sh.Point(*xyz[i,[0,2]])
            junction = not bridge and any(a!=idx and auto[a]['class']!='service' for a in surfaces.query(point,predicate='within'))
            if not junction:
                for lane in range(r['lanes']+1):
                    s = (lane*2/max(1,r['lanes'])-1)*(w-.56)
                    outer = lane in (0,r['lanes'])
                    centre = lane*2==r['lanes'] and not r['oneway']
                    if outer and k=='residential': continue
                    if not centre and not outer and int(d/3)%4: continue
                    if outer and not bridge:
                        verge=sh.LineString([(q[0],q[2]) for q in (at(i,s),at(i+1,s))])
                        if any(a!=idx and auto[a]['name']!=r['name'] for a in surfaces.query(verge,predicate='dwithin',distance=1.65)): continue
                    color = int(centre or (outer and r['oneway'] and lane==(0 if r['oneway']==1 else r['lanes'])))
                    for off in ((-.11,.11) if centre else (0,)):
                        if bridge:
                            y = .012-abs(s+off)*.012
                            strip(i,s+off-.067,s+off+.067,y,y,.015,6,9,yellow if color else white)
                        else: stripe(at(i,s+off),at(i+1,s+off),.135,color)
                if w>6.7 and not r['oneway'] and not bridge and 'link' not in k:
                    for side in [-1,1]:
                        if any(a!=idx and auto[a]['name']!=r['name'] for a in surfaces.query(point,predicate='dwithin',distance=w+1)): continue
                        stripe(at(i,side*(w-1.53)),at(i+1,side*(w-1.53)),.115)
            if bridge or elev or k.startswith('motorway') or k.endswith('link'): continue
            for sign in (-1,1):
                s = sign*(w+.1)
                p0,p1 = at(i,s),at(i+1,s)
                edge = sh.LineString([(p0[0],p0[2]),(p1[0],p1[2])])
                if bay(p0[0],p0[2]) and r['id']=='w30881934':continue
                if any(a!=idx for a in surfaces.query(edge,predicate='intersects')): continue
                if len(blocked.query(edge,predicate='intersects')): continue
                # Lower the kerb and walk together at mapped pedestrian crossings.
                ramp = []
                for j in [i,i+1]:
                    q = sh.Point(*xyz[j,[0,2]])
                    ramp.append(.018 if len(cross.query(q,predicate='dwithin',distance=2.2)) else .145)
                strip(i,sign*w,sign*(w+.19),*ramp,.31,2,snap=True)
                if r['sidewalk'] in ('both','right' if sign>0 else 'left') or (
                    r['sidewalk']=='unknown' and k in ('primary','secondary','tertiary') and
                    not len(blocked.query(edge,predicate='dwithin',distance=1.9))):
                    strip(i,sign*(w+.19),sign*(w+1.88),ramp[0]-.009,ramp[1]-.009,.27,3,9,cement,True)
                if sign==1 and i%14==5:
                    pt = at(i,w+2.24,snap=True)
                    if not len(blocked.query(sh.Point(pt[0],pt[2]),predicate='dwithin',distance=.6)):
                        props.append((*pt,ux[i],uz[i],1 if i%42==5 else 2,w,0))
                        if i%42==5: props.append((*at(i,w+2.28,along=1.65,snap=True),ux[i],uz[i],3,w,0))
    # Draw lanes perpendicular to the local carriageway at mapped crossings.
    for signal,nodes in enumerate([transport['crossings'],transport['signals']]):
        for n in nodes:
            q = sh.Point(n['x'],n['z'])
            r = auto[road_tree.nearest(q)]
            l,w = r['line'],r['half']
            if l.distance(q)>w+2: continue
            d = l.project(q)
            a,b = l.interpolate(max(0,d-1)),l.interpolate(d+1)
            u,v = b.x-a.x,b.y-a.y
            mag = max(.001,hypot(u,v))
            u,v = u/mag,v/mag

            def cp(along,s):
                x,z = q.x+u*along-v*s,q.y+v*along+u*s
                return x,height(x,z),z
            if signal:
                mast=placement.place(q,u,v,w,blocked,height,placed)
                signs.append(dict(id=n['id'],prop=len(props),roads=placement.crossing(q),original=[n['x'],n['z']]))
                props.append(mast)
                stripe(cp(-3,.2),cp(-3,w-.46),.43)
                if w>4:
                    stripe(cp(-14,1.66),cp(-10,1.66),.18)
                    stripe(cp(-10,1.66),cp(-10,.59),.18)
                    for dx in (-.46,.46): stripe(cp(-10+dx,1.05),cp(-10,.59),.17)
            elif n['kind']=='level_crossing':
                props.append((*cp(-5,w+.6),u,v,4,w,0))
            elif n['kind']!='unmarked':
                for s in np.arange(-w+.5,w-.2,.87): stripe(cp(-1.47,s),cp(1.47,s),.42)
    street_details(height,props,stripe)
    (out/'blades.json').write_text(json.dumps(signs,separators=(',',':')))
    # No secondary light or utility pole may masquerade as a signal
    # obstruction. Move those whose initial verge intersects another road.
    for i,p in enumerate(props):
        x,y,z,u,v,kind,w,a=p
        if kind not in (1,2,3,4):continue
        delta=np.arange(0,16,.65)
        xx,zz=x-v*delta,z+u*delta
        yy=np.array([height(x0,z0) for x0,z0 in zip(xx,zz)])
        points=sh.points(xx,zz)
        clear=placement.clear(points,yy,.47)
        bad,_=blocked.query(points,predicate='dwithin',distance=.32)
        clear[bad]=False
        free=np.flatnonzero(clear)
        if len(free):
            j=free[0];props[i]=(xx[j],yy[j],zz[j],u,v,kind,w,a)
    # Cable runs end on another crossarm. Leave isolated poles bare.
    poles = [(i,p) for i,p in enumerate(props) if p[5]==1]
    for i,p in poles:
        x,y,z,u,v,*_ = p
        candidates = [(hypot(a-x,b-z),j) for j,(a,_,b,*_) in poles
                      if 16 < (a-x)*u+(b-z)*v < 132 and abs((a-x)*v-(b-z)*u)<13]
        props[i] = (*p[:6],min(candidates)[1] if candidates else -1,0)
    parking(transport['parking'],surfaces,height,stripe,beam)
    # Drop kerb blocks, walk ends and wheel stops which cut across a
    # mapped route. This also opens the rail right of way at crossings.
    clear = sh.STRtree([r['line'] for r in roads if not r['bridge']])
    records = np.asarray(solids)
    offsets = np.flatnonzero(np.isin(records[:,13],[2,3,9]))
    faces = sh.polygons(records[offsets,:12].reshape(-1,4,3)[:,:,[0,2]])
    hits = clear.query(faces,predicate='dwithin',distance=.28)[0]
    remove = set(offsets[hits])
    # Mapped service roads are incomplete at the new strip parcels. Open
    # the traced entries through the entire raised walk before turning it.
    from pathlib import Path
    plans=json.loads(Path(__file__).with_name('forecourts.json').read_text())
    entries=sh.STRtree([sh.LineString(path) for site in plans.values() for path in site['roads']])
    remove.update(offsets[entries.query(faces,predicate='dwithin',distance=2.04)[0]])
    # Open narrow breaks in otherwise planted verges, with the return
    # lip following the swept kerb at both sides of the inferred entry.
    inferred=sh.STRtree(driveways(records))
    kerbs=records[offsets,13]!=9
    remove.update(offsets[kerbs][inferred.query(faces[kerbs],predicate='dwithin',distance=1.5)[0]])
    solids[:] = [s for i,s in enumerate(solids) if i not in remove]
    returns(solids,paint,height)
    barriers(read('barriers'),height,beam,post)
    river(water,height,beam,post,solid)
    clip_stairs(solids,roads)
    clip_tunnels(solids)


def parking(lots,tree,height,stripe,beam):
    for lot in lots:
        polygon = sh.Polygon(lot['polygon'][0],lot['polygon'][1:]).buffer(0)
        if polygon.area<30: continue
        corners = np.array(polygon.minimum_rotated_rectangle.exterior.coords)
        a,b,c = corners[:3]
        w,h = np.linalg.norm(b-a),np.linalg.norm(c-b)
        u,v = (b-a)/w,(c-b)/h
        if w<h: u,v,w,h = v,u,h,w
        sh.prepare(polygon)
        for i in np.arange(1,w-2.8,2.72):
            for j in np.arange(.7,h-5.2,16.8):
                for start,sign in [(j,1),(j+16,-1)]:
                    points = np.array([a+(i+dx)*u+(start+sign*dy)*v
                                       for dx,dy in [(0,0),(0,5),(2.7,0),(2.7,5)]])
                    if not sh.contains_xy(polygon,*points.T).all(): continue
                    if len(tree.query(sh.LineString([points[0],points[1]]),predicate='intersects')): continue
                    stripe(points[0],points[1],.11)
                    p,q = points[0]+.51*u+v*sign*.79,points[0]+2.18*u+v*sign*.79
                    beam((p[0],height(*p)+.115,p[1]),(q[0],height(*q)+.115,q[1]),.155,.18,9,9,cement)


def barriers(data,height,beam,post):
    for b in data:
        h,kind = b['height'],b['kind']
        if kind=='hedge': h=.44
        if len(b['points'])==1:
            if kind=='kerb': h=.15
            x,_,z = b['points'][0]
            post((x,height(x,z)+h,z),.17,h+.1,6,13,yellow if kind!='bollard' else dark)
            if 'gate' in kind:
                beam((x,height(x,z)+h,z),(x+2,height(x,z)+h,z),.06,.12,6,13,white)
            continue
        for (x,_,z),(u,_,v) in zip(b['points'],b['points'][1:]):
            a,c = (x,height(x,z)+h,z),(u,height(u,v)+h,v)
            if kind=='fence':
                post(a,.075,h+.08,6,13,dark)
                for f in (.28,.62,1):
                    beam((x,a[1]-h*(1-f),z),(u,c[1]-h*(1-f),v),.05,.055,6,13,dark)
            else: beam(a,c,.43 if kind=='hedge' else .23,h+.25,2 if kind=='kerb' else 6,9,stone)


def river(data,height,beam,post,solid):
    bank = next(p['polygon'][0] for p in data['polygons'] if p['id']=='r5423170')
    # Adjacent wall sections share a mitred cross-section, including the
    # coping. Positive offsets face inland on this ring.
    ring = sh.LinearRing(bank).segmentize(1.35)
    vertices = np.asarray(ring.coords)[:-1]
    edge = np.roll(vertices,-1,axis=0)-vertices
    normals = np.column_stack((-edge[:,1],edge[:,0]))/np.linalg.norm(edge,axis=1)[:,None]
    if ring.is_ccw: normals *= -1
    mitre = normals+np.roll(normals,1,axis=0)
    mitre /= np.maximum(.72,(mitre*normals).sum(1))[:,None]
    def at(i,d,y):
        x,z = vertices[i]+mitre[i]*d
        return x,y,z
    for i,(x,z) in enumerate(vertices):
        if not 43<z<182: continue
        j=(i+1)%len(vertices)
        for w,y,t,tint in [(.22,-41.66,2.05,stone),(.30,-41.59,.16,cement)]:
            solid(at(i,w,y),at(j,w,y),at(j,-w,y),at(i,-w,y),t,6,9,tint)
        # Wrap the bank back to the DEM. The apron follows the same mitres
        # as the coping, and its outside edge lands on the survey surface.
        def toe(k):
            u,_,v=at(k,1.94,0)
            return (u,height(u,v)+.009,v)
        solid(at(i,.275,-41.617),at(j,.275,-41.617),toe(j),toe(i),1.15,3,5,21)  # turfed backfill
    # Seating terraces along the east bank and steel swimming ladders.
    for j in range(6):
        x,z = 474.8+j*.52,64-j*.09
        beam((x,-41.61+j*.235,z),(x+1.45,-41.61+j*.235,z+10.1),.54,1.65,1,9,cement)
    for x,z in [(462,86),(459.4,68),(472.9,53)]:
        for dz in (0,.59):
            post((x,-40.94,z+dz),.06,2.65)
        for j in range(7): beam((x,-41.21-j*.3,z),(x,-41.21-j*.3,z+.59),.05,.052)
    for l in data['lines']:
        if l['kind'] not in ('dam','weir'): continue
        for (x,y,z),(u,h,v) in zip(l['points'],l['points'][1:]):
            crest = -38.79 if l['kind']=='weir' else max(y,h)
            beam((x,crest,z),(u,crest,v),1.1,4,6,9,stone)


def clip_stairs(solids,roads):
    # Split fan-shaped landings, retaining the higher tread where two
    # flights touch. Trim against through paths and driveways at the sides.
    routes = [r['line'] for r in roads if r['class']!='steps' and not r['bridge']]
    tree = sh.STRtree(routes)
    stairs = [s for s in solids if s[13]==1]
    solids[:] = [s for s in solids if s[13]!=1]
    faces = [sh.Polygon([(s[j],s[j+2]) for j in range(0,12,3)]).buffer(0) for s in stairs]
    flights = sh.STRtree(faces)
    for i,(s,face) in enumerate(zip(stairs,faces)):
        cuts = [faces[j] for j in flights.query(face,predicate='intersects')
                if (stairs[j][1],j)>(s[1],i) and face.intersection(faces[j]).area>.0001]
        for j in tree.query(face,predicate='dwithin',distance=.12):
            cuts.append(routes[j].buffer(.19,quad_segs=2))
        if not cuts:
            solids.append(s)
            continue
        area = face.difference(sh.union_all(cuts))
        for tri in sh.constrained_delaunay_triangles(area).geoms:
            if tri.area<.0001: continue
            a,b,c,_ = [(x,s[1],z) for x,z in tri.exterior.coords]
            solids.append((*a,*b,*c,*c,*s[12:]))


def clip_tunnels(solids):
    # Remove duplicate floors where tunnel branches share a portal. Interpolate
    # heights on each source triangle to keep the resulting ramps watertight.
    spans = [s for s in solids if s[13]==7]
    solids[:] = [s for s in solids if s[13]!=7]
    occupied = sh.Polygon()
    for s in spans:
        face = np.array(s[:12]).reshape(4,3)
        for points in [face[[0,1,2]],face[[2,3,0]]]:
            tri = sh.Polygon(points[:,[0,2]])
            if tri.area<.00001: continue
            vis = tri.difference(occupied)
            row = np.linalg.solve(np.c_[points[:,[0,2]],np.ones(3)],points[:,1])
            for t in sh.constrained_delaunay_triangles(vis).geoms:
                if t.area<.00001: continue
                a,b,c,_ = [(x,row@[x,z,1],z) for x,z in t.exterior.coords]
                solids.append((*a,*b,*c,*c,*s[12:]))
            occupied = occupied.union(tri)
