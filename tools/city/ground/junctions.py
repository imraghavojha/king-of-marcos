"""Position masts on the nearest clear corner at the correct grade."""
from math import hypot
import numpy as np
import shapely as sh

non_motor={'footway','cycleway','path','steps','pedestrian','rail'}


def axis(line,q):
    d=line.project(q)
    a,b=line.interpolate(max(0,d-3)),line.interpolate(d+3)
    u,v=b.x-a.x,b.y-a.y
    length=max(.001,hypot(u,v))
    return u/length,v/length


class Clearance:
    def __init__(self,roads):
        self.rows=[r for r in roads if r['class'] not in non_motor]
        self.index=sh.STRtree([r['line'] for r in self.rows])
        self.radii=np.array([r['half'] for r in self.rows])
        self.paths=[]
        for r in self.rows:
            pts=np.asarray(r['points'])
            chain=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts[:,[0,2]],axis=0),axis=1))]
            self.paths.append((chain,pts[:,1]))

    def level(self,i,p):
        return np.interp(self.rows[i]['line'].project(p),*self.paths[i])

    def clear(self,points,heights,pad=.66):
        ok=np.ones(len(points),bool)
        ids,ways=self.index.query(points,predicate='dwithin',distance=self.radii.max()+pad)
        overlap=sh.distance(points[ids],self.index.geometries[ways])<self.radii[ways]+pad
        for i in np.unique(ways[overlap]):
            group=ids[overlap & (ways==i)]
            y=np.interp(sh.line_locate_point(self.rows[i]['line'],points[group]),*self.paths[i])
            ok[group[np.abs(y-heights[group])<2.4]]=False
        return ok

    def crossing(self,q):
        # Reject parallel siblings of a divided road and extensions of
        # the same road with a different compass prefix.
        candidates=[]
        for i in self.index.query(q,predicate='dwithin',distance=34):
            r=self.rows[i]
            if not r['name'] or r['tunnel'] or r['bridge']:continue
            # The two intermediate OSM spans reverse the letters. Both
            # adjoining spans and the garage at c40541 read Edward Gary.
            name='North Edward Gary Street' if r['name']=='North Edward Gray Street' else r['name']
            cost=r['line'].distance(q)+(9 if r['class']=='service' else 0)
            candidates.append((cost,str(r['id']),name,axis(r['line'],q)))
        if not candidates:return []
        candidates.sort()
        a=candidates[0]
        x,z=a[-1]
        for d,_,name,(u,v) in candidates[1:]:
            if abs(x*u+z*v)>.956 or name==a[2] or d>32:continue
            return [(a[2],x,z),(name,u,v)]
        return [(a[2],x,z)]

    def place(self,q,u,v,w,blocked,height,placed):
        # Search both verges, prioritising minimum displacement from the
        # original roadside station. Keep the arm perpendicular to the lane.
        for radius in [10,22,45]:
            along=np.arange(-radius,radius+.1,.5)
            s=np.r_[np.arange(.83,radius+.1,.5)+w,-np.arange(.83,radius+.1,.5)-w]
            a,b=np.meshgrid(along,s)
            a,b=a.ravel(),b.ravel()
            order=np.argsort(a*a+1.45*(b-w-.83)**2,kind='stable')
            for start in range(0,len(order),96):
                ids=order[start:start+96]
                x,z=q.x+u*a[ids]-v*b[ids],q.y+v*a[ids]+u*b[ids]
                y=np.asarray([height(i,j) for i,j in zip(x,z)])
                points=sh.points(x,z)
                ok=self.clear(points,y)
                bad,_=blocked.query(points,predicate='dwithin',distance=.52)
                ok[bad]=False
                for j in np.flatnonzero(ok):
                    if any(hypot(x[j]-m,z[j]-n)<2.4 for m,n in placed):continue
                    side=1 if b[ids[j]]>0 else -1
                    placed.append((x[j],z[j]))
                    return (x[j],y[j],z[j],u*side,v*side,0,w,abs(b[ids[j]]))
        raise ValueError(f'No clear mast station near {q}')
