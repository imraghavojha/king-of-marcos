"""Parametric campus parts. Plan x,y in hero.json axes, elevations absolute.
Emit glTF directly so repeated shelf bays and sign outlines need no DCC install.
"""
from math import sin,cos,pi,sqrt,hypot,ceil,atan2,tau
from pathlib import Path
from struct import pack
from collections import defaultdict
import json

stone='ashlar#d8cfc0'
brick='brickTan#c4a27c'
cream='concrete#cdb99b'
cement='concrete#afa99f'
chalk='drywall#e7e3da'
ceiling='ceilingTile#ebeae6'
maroon='paint#812c46'
red='canvas#922e3b'
gold='paint#ca9946'
oak='lumber#b68046'
cherry='lumber#a65c34'
dark='paint#303237'
bronze='seamMetal#5b4a3f'
iron='paint#34373d'
chrome='steel#c0bdb8'
paper='paint#e5dfd3'
glass='glass#536880'
tile='tileFloor#b5b3ae'
carpet='carpet#999897'
led='paint#ffeecf'
roof='membrane#955648'
granite='granite#735751'
def xy(x,y,a,u,v):
    return x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)
def intervals(a,b,step):
    n=max(1,ceil((b-a)/step))
    return [(a+(b-a)*i/n,a+(b-a)*(i+1)/n) for i in range(n)]
def ring(x,y,r,n=16):
    return [(x+r*cos(tau*i/n),y+r*sin(tau*i/n)) for i in range(n)]
def edges(p):
    return zip(p,p[1:]+p[:1])

# Hand-drawn single-stroke capitals in a 4 x 6 em.
glyph=dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-',
['003640 1242','00063645443303 3342413000','4536160501103041','00062645412000','46060040 0343','460600 0343','45361605011030414323','0006 0343 4046','0646 2620 0040','064641301001','0006 0246 1340','060040','0006234640','00064046','100105163645413010','00063645443303','100105163645413010 2240','00063645443303 2340','453616050413334241301001','0646 2620','060110304146','062046','0600234046','0640 0046','062346 2320','06460040','100105163645413010','052620 0040','0516364544030040','06163645443323 3342413000','4046 360242','460603334241301001','453616050110304142331302','064620','130405163645443313021030414233','011030414536160504133344','1011','0343']))
glyph['A']='002640 1131'

class Part:
    def __init__(self,name,center=(0,0,0),a=0,pitch=0,**attrs):
        self.name=name
        self.center=center
        self.a=a
        self.pitch=pitch
        self.attrs=attrs
        self.faces=defaultdict(list)
    def face(self,mat,*pts):
        self.faces[mat].append(pts)
    def box(self,x,y,z,w,d,h,m,a=0,top=None,bottom=None):
        """Centre on plan, base at z. Zero depth makes a double-sided card."""
        if min(w,d,h)<0: raise ValueError((self.name,x,y,z,w,d,h))
        p=[xy(x,y,a,u*w/2,v*d/2) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        if w*d:
            self.face(top or m,*[(*q,z+h) for q in p])
            if h:self.face(bottom or m,*[(*q,z) for q in reversed(p)])
        if h:
            for q,r in edges(p):
                if q!=r:self.face(m,(*q,z),(*r,z),(*r,z+h),(*q,z+h))
    def tube(self,x,y,z,r,h,m,n=12,r2=None,caps=True):
        p=ring(x,y,r,n)
        t=ring(x,y,r if r2 is None else r2,n)
        if caps:
            self.face(m,*[(*q,z+h) for q in t])
            if h:self.face(m,*[(*q,z) for q in reversed(p)])
        if h:
            for (u,v),(s,b) in zip(edges(p),edges(t)):
                self.face(m,(*u,z),(*v,z),(*b,z+h),(*s,z+h))
    def bar(self,p,q,w,h,m):
        x,y,z=p
        a,b,c=q
        angle=atan2(b-y,a-x)
        for side in (-1,1):
            s,t=xy(x,y,angle,0,side*w/2)
            u,v=xy(a,b,angle,0,side*w/2)
            self.face(m,(s,t,z),(u,v,c),(u,v,c+h),(s,t,z+h)) if side<0 else self.face(m,(u,v,c),(s,t,z),(s,t,z+h),(u,v,c+h))
            self.face(m,(*xy(x,y,angle,0,-w/2),z+h),(*xy(a,b,angle,0,-w/2),c+h),(*xy(a,b,angle,0,w/2),c+h),(*xy(x,y,angle,0,w/2),z+h)) if side==1 else None
    def text(self,x,y,z,label,h,m=dark,a=0):
        # Faces local -y. Height measured from baseline.
        for i,ch in enumerate(label.upper()):
            for line in glyph.get(ch,'').split():
                pts=[((i*6-3*len(label)+1+int(u))*h/6,int(v)*h/6) for u,v in zip(line[::2],line[1::2])]
                for (l,b),(r,t) in zip(pts,pts[1:]):
                    f=.064*h/hypot(r-l,t-b)
                    u,v=(r-l)*f,(t-b)*f
                    self.face(m,*[(*xy(x,y,a,s,0),z+k) for s,k in [(l-u+v,b-v-u),(r+u+v,t+v-u),(r+u-v,t+v+u),(l-u-v,b-v+u)]])
    def star(self,x,y,z,r,m=gold,a=0):
        for i in range(10):
            def tip(k):
                t=pi/2+k*pi/5
                s=r*(.42 if k%2 else 1)
                return (*xy(x,y,a,s*cos(t),0),z+s*sin(t))
            self.face(m if i%2 else 'paint#e8c77e',(x,y,z),tip(i),tip(i+1))

class Campus:
    def __init__(self,path):
        self.root=Path(path).resolve().parent
        self.info=json.loads((self.root/'hero.json').read_text())
        self.parts=[]
        self.far=Part('far')
        self.lights=[]
        self.panes=[]
        self.furniture=[]
        self.rails=[]
        self.surfaces=[]
        self.shelves=[]
        self.places=[]
        self.paths=[]
        self.floors={}
    def world(self,x,y,z):
        X,H,Z=self.info['origin']
        u,v=xy(0,0,self.info['yaw'],x,y)
        return [round(X+u,3),round(z,3),round(Z-v,3)]
    def spot(self,label,x,y,z):
        self.places.append((label,*self.world(x,y,z)))
    def route(self,name,*points):
        self.paths.append([name,[self.world(*p) for p in points]])
    def part(self,name,kind,build,f,x,y,z,w,h,d,a=0,pitch=0,inside=False,support=None,**attrs):
        # The city pack rounds positions and half extents to 1/1024 m.
        # Give slabs 6 mm bearing past the seam to avoid cracks in groundHeight.
        if kind in ('floor','stair','roof'):
            w+=.012
            h+=.012
        if support:attrs['supports']=support.name
        if inside:attrs['inside']=1
        p=Part(f'{name}.{len(self.parts)}',(x,y,z),a,pitch,panel=kind,build=build,storey=f,size=[w,h,d],**attrs)
        self.parts.append(p)
        return p
    def nearest(self,f,x,y):
        return min(self.floors[f],key=lambda p:(p.center[0]-x)**2+(p.center[1]-y)**2)
    def block(self,name,f,x,y,z,w,d,h,mat,kind='partition',build='drywall',a=0,inside=True,**props):
        p=self.part(name,kind,build,f,x,y,z+h/2,w,h,d,a,inside=inside,**props)
        p.box(x,y,z,w,d,h,mat,a)
        return p
    def column(self,f,x,y,z,H,r=.47,m=stone,inside=False):
        p=self.part('Pier','column','concrete',f,x,y,(z+H)/2,2*r,H-z,2*r,inside=inside)
        finish='paint#e7e2d9' if m in (stone,'paint#dfd5c6') else m
        p.tube(x,y,z,r,H-z,finish,28 if r>.6 else 12,caps=False)
        if m==stone:p.tube(x,y,z,r+.03,.23,granite,16,caps=False)
        return p
    def wall(self,f,A,B,z,H,m=stone,depth=.28,build='limestone',inside=False,window=None,door=0,bars=1.3,step=5,back=None,name='Bay'):
        """window = (sill, height, jamb). door = clear width in a single bay."""
        x,y=A
        dx,dy=B[0]-x,B[1]-y
        a=atan2(dy,dx)
        last=None
        length=hypot(dx,dy)
        for l,r in intervals(0,length,length if door else step):
            u,v=xy(x,y,a,(l+r)/2,0)
            w=r-l
            h=H-z
            p=self.part(name,'partition' if inside else 'wall',build,f,u,v,z+h/2,w,h,depth,a,inside=inside)
            def strip(lo,hi,b,t,mat=m):
                if t-b<.001 or hi-lo<.001:return
                p.box(*xy(u,v,a,(lo+hi)/2,0),b,hi-lo,depth,t-b,mat,a)
            if window or door:
                sill,rise,jamb=window or (0,min(2.8,h-.1),(w-door)/2)
                assert 0<=jamb<w/2 and sill+rise<=h+.001,(w,h,window,door)
                W=w-2*jamb
                p.attrs['opening']=[-W/2,sill-h/2,W/2,sill+rise-h/2]
                strip(-w/2,-W/2,z,H)
                strip(W/2,w/2,z,H)
                strip(-W/2,W/2,z,z+sill)
                strip(-W/2,W/2,z+sill+rise,H)
                b=z+sill
                if door:
                    for side in [-1,1]:
                        p.box(*xy(u,v,a,side*(W/2+.035),0),b,.09,depth+.04,rise,iron,a)
                    p.box(u,v,b+rise,W,depth+.04,.075,iron,a)
                else:
                    pane=self.part('Glazing','window','glass',f,u,v,b+rise/2,W,rise,.04,a,inside=inside,support=p)
                    # Keep glass collision and removable frames. Use actual transparent panes
                    # instead of the city shader's imaginary room behind each window.
                    self.panes.append([len(self.parts)-1,u,v,b,W,rise,a,int(inside)])
                    count=max(1,round(W/bars))
                    for i in range(count+1):
                        pane.box(*xy(u,v,a,W*(i/count-.5),.034),b,.085,.0,rise,iron,a)
                    for top in (b,b+rise-.055):
                        pane.box(*xy(u,v,a,0,.036),top,W,.0,.075,iron,a)
            else:
                strip(-w/2,w/2,z,H)
                if back:p.box(*xy(u,v,a,0,-depth/2-.002),z,w,0,h,back,a)
            last=p
        return last
    def room(self,f,x,y,X,Y,z,H,m=chalk,door=1.8,glazed=False):
        for b in [y,Y]:
            self.wall(f,(x,b),(X,b),z,H,m,.15,'drywall',True,door=door)
        for l in (x,X):
            self.wall(f,(l,y),(l,Y),z,H,m,.15,'drywall',True,(.52,H-z-.82,.12) if glazed else None)
    def floor(self,f,x,y,X,Y,z,m=carpet,under=ceiling,holes=(),inside=True,kind='floor',step=7,th=.24,support=None,clip=None):
        """Rectangular bays clipped against stairs and a diagonal facade."""
        self.floors.setdefault(f,[])
        cuts=[x,X]
        for l,b,r,t in holes:
            if b<Y and t>y:cuts.extend(k for k in (l,r) if x<k<X)
        for left,right in zip(sorted(set(cuts)),sorted(set(cuts))[1:]):
            spans=[(y,Y)]
            for l,b,r,t in holes:
                if l<right and r>left:
                    spans=[(u,v) for a,c in spans for u,v in [(a,min(c,b)),(max(t,a),c)] if v-u>.01]
            for L,R in intervals(left,right,step):
                for low,high in spans:
                    for b,t in intervals(low,high,step):
                        poly=[(L,b),(R,b),(R,t),(L,t)]
                        if clip:
                            out=[]
                            for A,B in edges(poly):
                                u,v=clip(*A),clip(*B)
                                if u>=0:out.append(A)
                                if u*v<0:out.append(tuple(i+(j-i)*u/(u-v) for i,j in zip(A,B)))
                            poly=out
                            if len(poly)<3:continue
                        u,v=(L+R)/2,(b+t)/2
                        p=self.part('Plate',kind,'slab',f,u,v,z-th/2,R-L,t-b,th,inside=inside,support=support)
                        if clip:p.attrs['outline']=[k for i,j in poly for k in (i-u,j-v)]
                        self.surfaces.append([len(self.parts)-1,f,z,m,poly])
                        p.face(m,*[(*q,z) for q in poly])
                        p.face(under,*[(*q,z-th) for q in reversed(poly)])
                        for A,B in edges(poly):p.face(cement,(*A,z-th),(*B,z-th),(*B,z),(*A,z))
                        self.floors[f].append(p)
    def slope(self,f,A,B,z,H,width,mat=cement,steps=True,inside=True,support=None,rails=True):
        # Local +y points uphill. Offset the centre normal to the top plane.
        dx,dy=B[0]-A[0],B[1]-A[1]
        run=hypot(dx,dy)
        a=atan2(-dx,dy)
        pitch=atan2(H-z,run)
        assert abs(pitch)<.6633
        x,y=(A[0]+B[0])/2,(A[1]+B[1])/2
        u,v=xy(x,y,a,0,.10*sin(pitch))
        p=self.part('Flight','stair','slab',f,u,v,(H+z)/2-.10*cos(pitch),width,hypot(run,H-z),.2,a,pitch,inside,support)
        n=ceil(abs(H-z)/.17) if steps else 1
        for i in range(n):
            lo,hi=z+(H-z)*i/n,z+(H-z)*(i+1)/n
            def pt(j,d,h):return (*xy(*A,a,d*width/2,j*run/n),h)
            c=hi if steps else lo
            p.face(mat,pt(i,-1,c),pt(i,1,c),pt(i+1,1,hi),pt(i+1,-1,hi))
            if steps:
                p.face(mat,pt(i,-1,lo),pt(i,1,lo),pt(i,1,hi),pt(i,-1,hi))
                p.face('concrete#d1c3aa',pt(i,-1,hi+.005),pt(i,1,hi+.005),pt(i+.14,1,hi+.005),pt(i+.14,-1,hi+.005))
            for k in [-1,1]:
                face=[pt(i,k,lo-.19),pt(i+1,k,hi-.19),pt(i+1,k,hi),pt(i,k,c)]
                p.face(mat,*(face if k==1 else reversed(face)))
        p.face(cement,pt(0,1,z-.19),pt(0,-1,z-.19),pt(n,-1,H-.19),pt(n,1,H-.19))
        if rails:
            for s in [-.97,.97]:
                self.rails.append([len(self.parts)-1,pt(0,s,z+.94),pt(n,s,H+.94)])
                for j in [0,.5,1]:p.box(*pt(j*n,s,z+(H-z)*j),.055,.055,.93,iron,a)
        return p
    def stair(self,f,x,y,z,H,w=2.2,run=4.3,side=1,inside=True,label='Stair'):
        Y=y+side*run
        m=(z+H)/2
        base=self.nearest(f,x,y)
        if not f and not inside:
            base=self.block("Stringer",0,x,Y+side*1.99,z,.48,.42,m-z,cement,"column","concrete",inside=False)
        self.slope(f,(x-w/2,y),(x-w/2,Y),z,m,w,support=base,inside=inside)
        self.floor(f,x-w,min(Y,Y+side*2.3),x+w,max(Y,Y+side*2.3),m,cement,cement,inside=inside,support=base)
        self.slope(f,(x+w/2,Y),(x+w/2,y),m,H,w,support=base,inside=inside)
        self.spot(label+' up',x-w/2,y-side,z)
        self.spot(label+' down',x+w/2,y-side,H)
        self.route(label,(x-w/2,y-side,z),(x-w/2,y,z),(x-w/2,Y,m),(x-w/2,Y+side,m),(x+w/2,Y+side,m),(x+w/2,Y,m),(x+w/2,y,H),(x+w/2,y-side,H))
    def light(self,f,x,y,h,cd=680,radius=7,angle=0):
        if self.info['slug']=='lbj-garage' or cd>=1680 and h>20:
            self.lights.append([*self.world(x,y,h-.13),cd,radius])
    def exit(self,p,x,y,h,a=0):
        p.box(x,y,h,.69,.095,.29,paper,a)
        p.text(*xy(x,y,a,0,-.05),h+.065,'EXIT',.15,'paint#ec3832!0.8',a)
    def vending(self,f,x,y,z):
        p=self.block('Vending',f,x,y,z,1.24,.87,1.98,maroon,build='metalSheet')
        p.box(x,y-.45,z+.43,.95,.05,1.36,dark)
        for i in range(5):
            for j in range(4):
                p.box(x-.325+j*.165,y-.49,z+.53+i*.24,.128,.09,.18,[red,gold,chrome,'paint#507f91'][(i+j)%4])
        p.box(x+.355,y-.49,z+1,.15,.055,.35,chrome)
        p.box(x,y-.46,z+.18,.69,.065,.14,dark)
    def table(self,f,x,y,z,w=2.6,d=1.05,seats=2,pc=False,m=oak):
        p=self.part('Table','partition','woodPost',f,x,y,z+.37,w,.74,d,inside=True,health=95)
        self.furniture.append([len(self.parts)-1,x,y,z,w,d,seats,int(pc),'desk'])
        p.box(x,y,z+.704,w-.035,d-.035,.032,m)
        for s in (-1,1):
            for t in (-1,1):
                p.box(x+s*(w/2-.12),y+t*(d/2-.12),z,.058,.058,.71,iron if pc else m)
        return p
    def grid(self):
        slug=self.info['slug']
        levels={'alkek':[-3,3.18,8.6,13,17.4,21.8,26.2,31.8],
                'lbj-center':[5.12,9.56,14.27,18.78,23.22,27.65],
                'lbj-garage':[14.05,17.67,21.29,24.91]}[slug]
        # Bake to a regular ceiling grid with omissions for voids and outdoor decks.
        placed=set()
        for idx,f,z,m,poly in self.surfaces:
            if f>=len(levels)-1 or z!=levels[f] or self.parts[idx].attrs['panel']=='roof':continue
            if slug=='alkek' and (f==5 or (f==1 and m.startswith('concreteWorn'))):continue
            if slug=='lbj-center' and (f==1 and m.startswith('concrete') or f==3 and m==roof):continue
            pitch=4.8 if slug=='lbj-garage' else 2.56
            for i in range(ceil(min(x for x,y in poly)/pitch),ceil(max(x for x,y in poly)/pitch)):
                for j in range(ceil(min(y for x,y in poly)/pitch),ceil(max(y for x,y in poly)/pitch)):
                    x,y=i*pitch,j*pitch
                    if (i,j,f) in placed:continue
                    if any((b[0]-a[0])*(y-a[1])<(b[1]-a[1])*(x-a[0])-.001 for a,b in edges(poly)):continue
                    if slug=='alkek':
                        if x>20.6 or x<-23.45 or (abs(y+1.5)<12.5 and abs(x+1.4)>14):continue
                        if f<3 and 11.8<x<17.4 and 22<y<31:continue
                        if f<6 and (x<-16 or x>13) and (y<-42 or y>39):continue
                    if slug=='lbj-center':
                        if (f in (2,3) and -19<y<9) or (f==1 and -31<y<-21 and x>10):continue
                        if f==2 and y<-31 and x>6+.75*(y+80):continue
                        if f==0 and x>22 and y<4:continue
                    if slug=='lbj-garage' and abs(x)<4 and abs(y)<18:continue
                    placed.add((i,j,f))
                    height=levels[f+1]-.47
                    reach=6.2 if slug=='lbj-garage' else (9.3 if height-z>4.6 else 7.0)
                    # Keep the ends of the long lenses behind the two limestone skins.
                    if slug=='alkek':x=max(-22.50,min(19.65,x))
                    self.lights.append([*self.world(x,y,height),1250 if slug!='lbj-garage' else 640,reach])
    def save(self):
        self.grid()
        g=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],materials=[],meshes=[],accessors=[],bufferViews=[])
        buf=bytearray()
        mats={}
        def add(k,obj):
            g[k].append(obj)
            return len(g[k])-1
        def vec(data,dtype,n):
            length=len(data)
            start=len(buf)
            buf.extend(pack('<'+str(length)+dtype,*data))
            view=add('bufferViews',dict(buffer=0,byteOffset=start,byteLength=len(buf)-start))
            meta={} if n==1 else dict(min=[min(data[i::3]) for i in range(3)],max=[max(data[i::3]) for i in range(3)])
            return add('accessors',dict(bufferView=view,componentType=5126 if dtype=='f' else 5125,count=length//n,type='VEC3' if n==3 else 'SCALAR',**meta))
        for p in self.parts+[self.far]:
            X,Y,Z=p.center
            ca,sa=cos(p.a),sin(p.a)
            cp,sp=cos(p.pitch),sin(p.pitch)
            prim=[]
            def local(x,y,z):
                u,v,w=x-X,y-Y,z-Z
                q=v*ca-u*sa
                return (u*ca+v*sa,w*cp-q*sp,-q*cp-w*sp)
            for mat,faces in p.faces.items():
                if mat not in mats:
                    c=mat.split('#')[1][:6]
                    rgb=[(int(c[i:i+2],16)/255)**2.2 for i in [0,2,4]]
                    mats[mat]=add('materials',dict(name=mat,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],metallicFactor=0)))
                pos,nor,idx=[],[],[]
                for face in faces:
                    pts=[local(*q) for q in face]
                    (x,y,z),(a,b,c),(d,e,f)=pts[:3]
                    u,v,w=a-x,b-y,c-z
                    l,j,k=d-x,e-y,f-z
                    nx,ny,nz=v*k-w*j,w*l-u*k,u*j-v*l
                    t=hypot(nx,ny,nz)
                    if t<1e-9:continue
                    i=len(pos)//3
                    for q in pts:
                        pos.extend(q)
                        nor.extend((nx/t,ny/t,nz/t))
                    for r in range(2,len(pts)):idx.extend((i,i+r-1,i+r))
                if idx:prim.append(dict(material=mats[mat],indices=vec(idx,'I',1),attributes=dict(POSITION=vec(pos,'f',3),NORMAL=vec(nor,'f',3))))
            c,s=cos(p.a/2),sin(p.a/2)
            l,t=cos(p.pitch/2),sin(p.pitch/2)
            node=dict(name=p.name,translation=[X,Z-self.info['origin'][1],-Y],rotation=[c*t,s*l,-s*t,c*l],extras=p.attrs)
            if prim:node['mesh']=add('meshes',dict(primitives=prim))
            g['scenes'][0]['nodes'].append(add('nodes',node))
        g['buffers']=[dict(byteLength=len(buf))]
        data=json.dumps(g,separators=(',',':')).encode()
        data+=b' '*(-len(data)%4)
        glb=pack('<4sIII4s',b'glTF',2,28+len(data)+len(buf),len(data),b'JSON')+data+pack('<I4s',len(buf),b'BIN\0')+buf
        (self.root/'model.glb').write_bytes(glb)
        (self.root/'fixtures.json').write_text(json.dumps(dict(lights=self.lights,shelves=self.shelves,routes=self.paths,panes=self.panes,furniture=self.furniture,rails=self.rails,surfaces=self.surfaces),separators=(',',':'))+'\n')
        (self.root/'PLACES.md').write_text('# '+self.info['name']+'\n\nWorld metres at foot level, x east, y up, z south.\n\n| Place | x | y | z |\n|---|---:|---:|---:|\n'+''.join('| %s | %.2f | %.2f | %.2f |\n'%p for p in self.places))
