"""Low limestone shelves, ribbonweed and the objects at the sand vents."""
from kit import *

def build(g):
    rng=random.Random(1191)
    sites=[(794,-477,-42.30),(706,-432,-42.51),(652,-379,-42.52),(636,-367,-42.37),(624,-353,-42.15),(590,-286,-42.13),(538,-260,-42.72),(542,-185,-42.16)]
    for i,(x,z,y) in enumerate(sites):
        loc=lambda u,v,h:g.local(x+u,z+v,y+h)
        p=g.rect('spring shelf',*loc(0,0,-.15),4,3,.34,'ashlar#a9a591')
        verts=[];faces=[];slots=[]
        def face(points,slot):
            ids=list(range(len(verts),len(verts)+len(points)))
            verts.extend([p.matrix_basis.inverted() @ Vector(loc(*v)) for v in points]);faces.append(ids);slots.append(slot)
        def oval(u,v,h,w,d,t,mat,n=13):
            rim=[(u+w*cos(2*pi*j/n)*rng.uniform(.87,1.15),v+d*sin(2*pi*j/n)*rng.uniform(.87,1.15),h+rng.uniform(-.045,.045)) for j in range(n)]
            for a,b in zip(rim,rim[1:]+rim[:1]):
                face([b,a,(u,v,h+t)],mat)
                face([a,b,(*b[:2],h-.61),(*a[:2],h-.61)],min(mat+1,3))
        oval(0,0,.074,3.6,2.12,.21,0,23)
        for j in range(10):
            u=rng.uniform(-6,6);v=rng.choice([-1,1])*rng.uniform(2.4,4.6)
            oval(u,v,.15+.17*(j%3),rng.uniform(.63,2.11),rng.uniform(.46,1.29),.13,2,8)
        for j in range(3):
            u,v=j*.82-.85,cos(j*4)*.41
            oval(u,v,.29,.48,.31,.035,1)
            oval(u,v,.36,.29,.15,.024,3)
        for j in range(120):
            u=rng.uniform(-8,8);v=rng.choice([-1,1])*rng.uniform(2.2,6)
            for k in range(3):
                start=(u+rng.uniform(-.23,.23),v+rng.uniform(-.23,.23),-.09)
                length=rng.uniform(.57,1.92);size=rng.uniform(.045,.12)
                mid=(start[0]-.24,start[1]+size,length*.69)
                end=(start[0]-.98,start[1]+size*2,length*.78)
                face([start,(u+size,v,0),(mid[0]+size,mid[1],mid[2]),mid],4+k%2)
                face([mid,(mid[0]+size,mid[1],mid[2]),end],4+k%2)
        mesh=bpy.data.meshes.new('spring')
        mesh.from_pydata(verts,[],faces)
        for m in ('concreteWorn#dedbc4','concrete#f1e7ce','fieldstone#aca282','ledgestone#615d4a','canvas#485626','canvas#74843e'):mesh.materials.append(g.material(m))
        for f,j in zip(mesh.polygons,slots):f.material_index=j
        g._object('boil',mesh,p)
        def rod(a,b,r,m):g.rod(p,loc(*a),loc(*b),r,m,6)
        if i==0:
            # An abandoned bicycle, half silted.
            for u in [-.67,.67]:
                for j in range(14):
                    def wheel(k):return (u+.36*cos(k*pi/7),.79+.35*sin(k*pi/7),.48+.065*sin(k*pi/7))
                    rod(wheel(j),wheel(j+1),.032,black)
                    rod(wheel(j),(u,.79,.48),.009,steel)
                rod((u,.79,.48),(0,.55,.53),.039,red);rod((u,.79,.48),(.22,1.12,.48),.033,red)
            rod((0,.55,.53),(.22,1.12,.48),.04,red)
        elif i==1:
            # The theatre was removed. Only cut-off, oxidized footings are suggested.
            for j in range(5):
                u=j*1.34-2.6
                g.add(p,*loc(u,1.12,.17),.65,.64,.55,stone,-g.info['yaw'])
                for q in [-1,1]:rod((u+q*.16,1.12,.39),(u+q*.14,1.12,.59),.055,'rust#805338')
        elif i in [2,3,4]:
            # Matching ranks of stirrups. Nothing remains of the horses.
            for j in range(4):
                u=-2.16+j*1.44
                for q in [-1,1]:
                    v=q*.71
                    rod((u-.18,v,.53),(u+.18,v,.53),.034,'rust#9d7443')
                    for a in [-.18,.18]:
                        rod((u+a,v,.53),(u+a,v,.75),.029,brass)
                        rod((u+a,v,.75),(u,v,.92),.028,brass)
                    rod((u,v,.92),(u,v,1.33+j*.13),.024,wood)
        else:
            g.add(p,*loc(.4,.38,.42),1.26,.43,.09,'paint#c18d30',.42,.04)
            for j in range(4):rod((-.9+j*.36,-.6,.41),(-.95+j*.37,-.55,.55),.055,steel)
        g.mark('Vent '+str(i+1),*loc(0,0,.39))
    g.notes+=['Theatre removal is documented. The cut fasteners are a conjectural trace at vent 2. Bathymetry, spring vents, bicycle, litter and the descending rows of empty stirrups are visual staging along the mission route.']
