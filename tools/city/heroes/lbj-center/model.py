"""LBJ. Plan right is +y (NE), down is +x (SE)."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'alkek'))
from campus import *
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'buildings'))
from sign_names import NAMES
g=Campus(__file__)
Z=[5.12,9.56,14.27,18.78,23.22,27.65]
wall=g.wall
def bay(f,a,b,z,H,style='office',m=brick):
    win={'office':(.88,1.93,.71),'shop':(.22,H-z-.67,.11),'plain':None,'clerestory':(H-z-1.75,1.21,.24)}[style]
    return wall(f,a,b,z,H,m,.3,'brick',window=win,step=3.74 if style=='office' else 5.55)
def entrance(f,a,b,z,H,w=3.3):
    p=wall(f,a,b,z,H,iron,.3,'curtainWall',door=w)
    angle=atan2(b[1]-a[1],b[0]-a[0])
    x,y=(a[0]+b[0])/2,(a[1]+b[1])/2
    g.exit(p,*xy(x,y,angle,0,-.23),z+3,angle)
    g.spot('Door L'+str(f+1),x,y,z)
    return p
def partition(f,a,b,z,H,m=chalk,door=0):
    return wall(f,a,b,z,H,m,.2,'drywall',True,door=door)
def sign(p,x,y,z,w,h,label,m=dark,a=0):
    p.box(x,y,z,w,.32,h,cream,a)
    p.text(*xy(x,y,a,0,-.175),z+.27*h,label,min(.45*h,w/(len(label)+2)),m,a)
def tables(f,X,Y,z,nx,ny):
    for i in range(nx):
        for j in range(ny):g.table(f,X+3.8*i,Y+3.75*j,z,1.4,1.04,1)
def seats(f,x,y,z,n=8):
    p=g.part('Banquet','partition','woodPost',f,x,y,z+.38,2,.76,2,inside=True,health=85)
    p.tube(x,y,z+.70,1.01,.064,paper,14)
    p.tube(x,y,z,.115,.7,iron,6)
    g.furniture.append([len(g.parts)-1,x,y,z,2,2,n,0,'banquet'])
def drum(x,y,z,H,r,f):
    pts=[(x+r*cos(pi+i*pi/20),y+r*sin(pi+i*pi/20)) for i in range(21)]
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        p=wall(f,a,b,z,H,bronze,.3,'metalSheet')
        p.box(*a,z,.25,.25,H-z,'paint#715d51')
        p.face(roof,(x,y,H),(*a,H),(*b,H))
        p.face(ceiling,(x,y,H-.1),(*b,H-.1),(*a,H-.1))
        p.box(*a,H-.12,.32,.32,.28,iron)
def vault(f,x,X,y,z,r,h):
    p=g.nearest(f,(x+X)/2,y)
    pts=[(y+r*cos(pi*i/18),z+h*sin(pi*i/18)) for i in range(19)]
    for (a,b),(u,v) in zip(pts,pts[1:]):
        p.face('seamMetal#a8947b',(x,a,b),(X,a,b),(X,u,v),(x,u,v))
        p.face('paint#42546a',(X,y,z),(X,a,b),(X,u,v))
        p.face('paint#42546a',(x,y,z),(x,u,v),(x,a,b))
        for s in [x,X]:p.bar((s,a,b),(s,u,v),.29,.15,bronze)
stairs=[(1,4,32,16,2.25,4.6,'Offices'),(0,3,6.4,-26.2,2.65,4.25,'Vault'),(0,2,36,21,2.5,4.45,'Lair'),(1,4,-13,27,2.1,4.4,'Service')]
for f,z in enumerate(Z):
    H=Z[f+1] if f<5 else 28
    holes=[(x-w,y,x+w,y+run+2.3) for a,b,x,y,w,run,label in stairs if a<f<=b]
    top=['woodFloor#96857a',tile,'carpet#50525a','carpet#867d78','carpet#89898c',roof][f]
    opts=dict(m=top,holes=holes,inside=0<f<5,kind='roof' if f==5 else 'floor',step=7.7)
    if f==3:opts['holes']=holes+[(-16,-19,12,9),(16,-19,49,9)]
    g.floor(f,-20.16,4.45,50.29,43.12,z,**opts)
    if f<=4:
        if f==4:opts.update(m=roof,inside=False,kind='roof')
        g.floor(f,-20.16,-17.16,22.18,4.45,z,**opts)
        g.floor(f,-22.56,-31.3,22.18,-17.16,z,**opts)
        g.floor(f,22.18,-31.3,28.63,-21.46,z,**opts)
        if f in [2,3,4]:
            g.floor(f,22.18,-21.46,50.29,4.45,z,**{**opts,'inside':f==3})
        if f in [1,2,3]:
            opts.update(inside=False,kind='roof' if f==3 else 'floor',m=roof if f==3 else ('woodFloor#ad8969' if f==1 else tile))
            g.floor(f,-24.84,-68.45,-14.55,-31.3,z,**opts)
            g.floor(f,-14.55,-77.87,46.77,-31.3,z,clip=lambda x,y:9.94+.7506*(y+80.37)-x,**opts)
    if f==5:break
    # Office wings and the wall by the loading apron
    for x in [-20.16,50.29]:
        start=4.45 if f<2 or f==4 else (-21.46 if x>0 else 4.45)
        if f==2 and x<0:
            bay(f,(x,start),(x,12),z,H)
            entrance(f,(x,12),(x,19),z,H)
            bay(f,(x,19),(x,43.12),z,H)
        elif f in [0,1] and x>0:
            bay(f,(x,start),(x,30),z,H,'shop')
            entrance(f,(x,30),(x,37),z,H)
            bay(f,(x,37),(x,43.12),z,H,'shop')
        else:bay(f,(x,start),(x,43.12),z,H)
    if f==0:
        bay(f,(-20.16,43.12),(-14,43.12),z,H)
        entrance(f,(-14,43.12),(-7,43.12),z,H)
        bay(f,(-7,43.12),(50.29,43.12),z,H)
    else:bay(f,(-20.16,43.12),(50.29,43.12),z,H)
    if f==4:bay(f,(-20.16,4.45),(50.29,4.45),z,H)
    if f<4:
        if f==2:
            bay(f,(-20.16,-17.16),(-20.16,-10),z,H)
            entrance(f,(-20.16,-10),(-20.16,-2),z,H,4.6)
            bay(f,(-20.16,-2),(-20.16,4.45),z,H)
        else:bay(f,(-20.16,-17.16),(-20.16,4.45),z,H)
        if f==2:
            entrance(f,(-22.56,-31.3),(-22.56,-23),z,H)
            bay(f,(-22.56,-23),(-22.56,-17.16),z,H,'plain')
        else:bay(f,(-22.56,-31.3),(-22.56,-17.16),z,H,'plain')
        bay(f,(-22.56,-17.16),(-20.16,-17.16),z,H,'plain')
        if f<2:
            bay(f,(22.18,-21.46),(22.18,4.45),z,H,'shop',iron)
            if f==0:
                bay(f,(22.18,4.45),(31,4.45),z,H,'shop')
                entrance(f,(31,4.45),(38,4.45),z,H)
                bay(f,(38,4.45),(50.29,4.45),z,H,'shop')
            else:bay(f,(22.18,4.45),(50.29,4.45),z,H,'shop')
            bay(f,(22.18,-21.46),(28.63,-21.46),z,H,'plain')
        if f==1:entrance(f,(28.63,-31.3),(28.63,-21.46),z,H,6.75)
        else:bay(f,(28.63,-31.3),(28.63,-21.46),z,H,'shop',iron)
        if f==0:bay(f,(-22.56,-31.3),(28.63,-31.3),z,H,'plain')
        if f==3:
            for u,v in [(-22.56,0),(0,18)]:partition(f,(u,-31.3),(v,-31.3),z,H,brick,door=3.5)
            bay(f,(18,-31.3),(28.63,-31.3),z,H,'plain')
    for a,b,x,y,w,run,label in stairs:
        if a<=f<b:g.stair(f,x,y,z,H,w,run,label=label)
    for x in [-17.5,-6,12.8,24,40,47]:
        for y in [-29,-18,-5,11,25,38]:
            if (y<5 and x>21) or (f==4 and y<5) or (f in [2,3] and -19<=y<10) or (x==-6 and y==-29):continue
            g.column(f,x,y,z,H,.44,cream,True)
    for y in range(-26,43,8):
        for x in range(-15,50,8):
            if (x>22 and y<5) or (f==4 and y<5) or (f in [2,3] and -20<y<10):continue
            if any(l<x<r and b<y<t for l,b,r,t in holes):continue
            g.light(f,x,y,H-.26,730,7,pi/2 if y!=-26 else 0)
    for x in [-16,47]:
        if f==3 and x>0:continue
        p=g.block('Lift',f,x,35,z,3,3.4,H-z,brick,build='block')
        for s in [-1,1]:p.box(x+s*.48,33.23,z,.94,.16,2.48,chrome)
    g.vending(f,17,31,z)
    g.spot('Lift bank',-16,32,z)
    g.spot('Vending',17,29,z)
# Front. Faceted wedge parapet rises towards the east end.
for f in [2,3]:
    z=Z[f]
    for a,b in intervals(28.63,50.29,3.25):
        H=Z[3] if f==2 else 23.4+(a-28.63)*.154
        p=wall(f,(a,-21.46),(b,-21.46),z,H,iron,.2,'curtainWall',window=(.065,H-z-.13,.07),bars=1.17)
        for h in range(2,int(H-z),2):p.box((a+b)/2,-21.58,z+h,b-a,.12,.085,iron)
        if f==3:p.bar((a,-21.46,H),(b,-21.46,H+(b-a)*.154),.35,.34,iron)
for f in [2,3]:
    z=Z[f]
    p=wall(f,(28.6,-31.29),(28.6,-21.46),z,Z[f+1],iron,.23,'curtainWall',window=(.08,Z[f+1]-z-.21,.07),bars=1.2)
    p.box(28.78,-26.35,z+2.2,.11,9.8,.088,iron)
for x in (29.6,39.7,48.8):
    g.column(0,x,-19.7,4.6,14.04,.68,cement)
p=g.block('Star fin',0,32.42,-21.38,4.6,.73,5.65,19.16,'paint#591d2b','wall','metalSheet',inside=False)
p.star(32.84,-22.75,18.9,1.39,gold,pi/2)
p.box(31.1,-25.05,13.39,3.55,12.81,1.42,'paint#591d2b')
p.text(32.92,-25.8,13.82,'LBJ STUDENT CENTER',.46,paper,pi/2)
p.box(31.1,-25.05,13.25,3.61,12.92,.18,bronze)
g.floor(1,28.63,-30.86,36,-21.46,9.56,cement,inside=False,support=p)
g.slope(1,(43,-26.2),(36,-26.2),8.25,9.56,9.2,cement,True,False,p)
g.spot('Front steps',43,-26,8.25)
g.route('Front to hall',(43,-26.2,8.25),(36,-26.2,9.56),(28,-26.2,9.56),(11,-26.2,9.56))
# Mall gallery and bookstore wedge
a,b=(9.94,-80.37),(46.77,-31.3)
angle=atan2(b[1]-a[1],b[0]-a[0])
for f in (1,2):
    z,H=Z[f:f+2]
    bay(f,(-24.84,-68.45),(-24.84,-31.3),z,H)
    bay(f,(-24.84,-68.45),(-14.55,-68.45),z,H,'plain')
    bay(f,(-14.55,-68.45),(-14.55,-77.87),z,H,'plain')
    bay(f,(-14.55,-77.87),(9.94,-77.87),z,H,'plain')
    bay(f,(28.63,-31.3),(46.77,-31.3),z,H,'plain')
    if f==1:
        bay(0,a,b,4.39,z,'plain',cream)
        bay(f,a,b,z,H,'office',cream)
    else:
        aa=xy(*a,angle,0,3.8)
        bb=xy(*b,angle,0,3.8)
        for i,(l,r) in enumerate(intervals(0,61.35,5.2)):
            if i in [2,9]:entrance(f,xy(*aa,angle,l,0),xy(*aa,angle,r,0),z,H,2.8)
            else:bay(f,xy(*aa,angle,l,0),xy(*aa,angle,r,0),z,H,'shop')
        for l,r in intervals(0,61.35,4.52):
            x,y=xy(*a,angle,l,.38)
            p=g.column(f,x,y,z,H,.16,paper)
            p.box(*xy(*a,angle,(l+r)/2,.35),z+1.06,r-l,.11,.09,iron,angle)
            for j in range(12):
                p.box(*xy(*a,angle,l+j*(r-l)/12,.35),z,.036,.04,1.07,iron,angle)
            p.box(*xy(*a,angle,(l+r)/2,1.71),H-.19,r-l,5.1,.3,bronze,angle)
        g.spot('Gallery',*xy(*a,angle,30,1.87),z)
    for y in [-65,-55,-45,-35]:
        for x in range(-19,36,9):
            if x>6+.75*(y+80):continue
            if y<-68 and x<-14:continue
            g.column(f,x,y,z,H,.33,cream,True)
            g.light(f,x+1,y,H-.25)
# The drum and the long barrel-vaulted stair hall
drum(-6,-49,18.78,24.67,15.8,3)
for u,v in [(-21.8,-6),(-6,9.8)]:
    p=wall(3,(u,-49),(v,-49),18.78,24.67,cherry,.3,'block',door=3.2)
    p.attrs['supports']=g.nearest(3,(u+v)/2,-49).name
p.text(-6,-49.2,22.85,NAMES['TEXAS STATE'].replace(' ', '   '),.59,paper)
p.star(-6,-49.23,23.15,.46)
for j in range(8):
    r=6+j*1.13
    n=int(pi*r/.695)
    for i in range(n):
        t=pi+(i+1)*pi/(n+1)
        if abs(t-1.5*pi)*r<1.12:continue
        x,y=-6+r*cos(t),-49+r*sin(t)
        if j:p.box(x,y,18.78,.69,.85,j*.125,'carpet#6b6463',t-pi/2)
        g.furniture.append([g.parts.index(p),x,y,18.78+j*.125,t+pi/2,0,0,0,'theatre'])
for x in [-16,-11,-6,-1,4]:
    for y in [-51,-55,-59]:
        if hypot(x+6,y+49)<14.6:g.lights.append([*g.world(x,y,23.91),1920,9])
g.spot('Teaching theatre',-6,-53,18.78)
vault(4,-22.45,28.63,-26.16,23.22,5.05,3.5)
for x in (-11,2,15):
    g.block('Plant',5,x,23,27.65,9,12,4.75,'corrugated#928d81','parapet','metalSheet',inside=False)
# Level 2 gallery, information and bookstore
for y in [-31.25,-21.23]:
    for x in (-2,13.7):
        p=g.block('Pier',1,x,y,9.56,1.31,1.09,4.71,brick,'column','brick')
        p.text(x,y+(.57 if y< -25 else -.57),11.7,'2',.71,paper,pi if y< -25 else 0)
p=partition(1,(9.9,-21.3),(28.63,-21.3),9.56,14.27,maroon)
for j in range(10):p.box(10+j*2,-21.42,9.56,.023,.03,4.52,iron)
p.box(19,-21.42,11.79,18.8,.025,.027,iron)
p=partition(1,(13.8,-31.25),(28.6,-31.25),9.56,14.27)
for x in [16,20,24]:
    p.box(x,-31.106,10.04,1.86,.07,2.7,paper)
    p.star(x,-31.061,11.76,.63,gold,pi)
    p.text(x,-31.06,10.63,NAMES['TEXAS STATE'],.143,paper,pi)
# Luminous strips are flush with the suspended ceiling over the arrival hall.
p.box(19.4,-26.28,13.19,18.4,9.84,.11,ceiling)
for x in [11,15,19,23,27]:
    for y in [-29,-26,-23]:
        g.nearest(1,x,y).box(x,y,13.095,2.8,.135,.065,iron,.14)
        g.lights.append([*g.world(x,y,12.91),1810,6])
for x in [-9,-5,0,5,9]:
    for y in [-28,-24]:g.light(1,x,y,13.84,2350,6)
# Fixed transom, sidelights and the two outer door leaves folded onto the jambs.
p=g.nearest(1,27,-26)
for y in [-29.64,-23.12]:
    p.box(28.38,y,9.56,.98,.085,2.74,iron)
    p.box(28.34,y,10.56,1.03,.152,.063,chrome)
for y in [-29.49,-28.22,-24.54,-23.27]:
    p.box(28.52,y,9.56,.11,.079,2.78,iron)
p.box(28.52,-26.38,12.04,.12,6.44,.11,iron)
g.exit(p,28.39,-26.41,12.57,-pi/2)
for x in (18.8,20,21.2):
    p.box(x,-21.5,9.56,1.19,.06,2.94,'paint#374455')
    p.box(x-.56,-21.54,9.56,.075,.05,2.94,iron)
    p.box(x,-21.594,10.61,1.09,.068,.075,chrome)
    p.box(x,-21.57,11.95,1.09,.064,.075,iron)
for y in [-29,-28,-24.74,-23.74]:
    g.panes.append([g.parts.index(p),28.51,y,9.59,.94,2.44,pi/2,0])
    p.box(28.45,y,10.55,.11,.96,.068,chrome)
    p.box(28.44,y,9.6,.08,.96,.13,iron)
for y in [-29,-26,-23]:g.light(1,31,y,13.15,1630,5)
p=partition(1,(-1.6,-31.25),(13.8,-31.25),9.56,14.27,'ledgestone#ceb997',door=4.65)
for x in [.5,11.8]:
    for k in (-1,1):
        p.box(x+1.82*k,-31.12,9.72,.09,.18,2.58,iron)
        p.box(x,-31.12,10.97+k*1.23,3.71,.18,.099,iron)
    g.panes.append([g.parts.index(p),x,-31.008,9.93,3.58,2.29,0,0])
    p.box(x,-30.99,11.2,3.6,.12,.075,chrome)
for x,s in [(3.83,1),(8.37,-1)]:
    for h in (9.58,10.71,12.21):p.box(x,-30.69,h,.09,1.06,.086,iron,.22*s)
    p.box(x-.1*s,-30.16,9.58,.09,.09,2.68,iron)
    p.box(x,-30.69,10.66,.18,.68,.045,chrome,.22*s)
for x in [3.54,8.66]:p.box(x,-31.21,9.56,.15,.23,3.09,iron)
partition(1,(-22.5,-31.25),(-1.6,-31.25),9.56,14.27,cream,door=3.2)
for x in [-17,-10,-3,4,11,18]:
    for y in [-63,-57,-51,-45,-39]:
        if x>6+.75*(y+80):continue
        p=g.block('Rack',1,x,y,9.56,3.2,.76,.36,oak)
        for j in range(9):
            u=x-1.38+j*.34
            p.box(u,y,10,.25,.64,1.19,red if (j+1)%4 else paper)
            p.box(u,y,10.91,.22,.89,.29,red if (j+1)%4 else paper)
g.spot('Store',6,-35,9.56)
g.column(1,-3,-21.6,9.56,14.27,.65,maroon,True)
p=g.block('Information',1,-6,-29.2,9.56,5.8,2.8,1.09,cherry)
p.tube(-6,-29.2,9.56,2.17,1.14,cherry,24)
p.tube(-6,-29.2,10.7,2.22,.069,iron,24)
p.tube(-6,-29.2,12.55,2.39,1.46,iron,24)
p.text(-6,-26.77,13.06,'Information',.27,paper,pi)
g.spot('Information',-6,-25,9.56)
g.route('Desk from main doors',(26,-28.2,9.56),(10,-28.2,9.56),(-1.8,-28.2,9.56),(-4,-25,9.56))
g.route('Vault landing to ballroom',(7.725,-27.2,14.27),(14,-27.2,14.27),(14,-5,14.27),(9,-5,14.27))
# Market and concessions
for i,(x,label) in enumerate([(-16,NAMES['GLOBAL']),(-7,NAMES['MADE'].title()),(2,NAMES['BURGER 512'])]):
    p=g.block('Concession',1,x,-12,9.56,6.8,1.28,1.17,cherry)
    p.box(x,-12,10.73,7,1.42,.085,paper)
    sign(p,x,-12,12.33,7,1.22,label)
for x in [29,33,37,41]:
    p=g.block('Gondola',1,x,34,9.56,1.2,5,1.53,iron,build='metalSheet')
    for k in range(4):
        p.box(x,34,9.78+k*.33,1.37,5,.052,paper)
        for j in range(8):p.box(x,31.91+j*.59,9.84+k*.33,1.26,.46,.21,[gold,red,oak,'paint#397e78'][(j+k)%4])
    sign(p,x,31.45,11.09,1.66,.48,'CANDY' if x==29 else NAMES['CRUNCH'],maroon)
p=g.nearest(1,32,35)
for x in range(26,44):
    for y in range(29,39):
        p.face([maroon,paper,cream][(x+y)%3],(x,y,9.575),(x+1,y,9.575),(x+1,y+1,9.575))
sign(p,34,39,12.48,14,1.21,'1898 Market')
g.spot('Market',31,30,9.56)
tables(1,24,9,9.56,6,2)
for x in [1,8,15]:
    for y in [8,13,18]:
        p=g.block('Bench',1,x,y,9.56,3.9,1,.47,gold)
        p.box(x,y+.36,10.03,3.9,.21,.52,iron)
g.spot('Lair',29,19.4,9.56)
# Lower lounge and amphitheatre
g.room(0,-16,-19,3,4,5.12,9.56,door=4)
for x in [-12,-6]:
    for y in [-15,-9,-3]:
        p=g.table(0,x,y,5.12,2.74,1.53,0,m='paint#386a59')
        p.box(x,y,5.867,2.77,1.55,.045,'paint#366e68')
    for k in (-1,0,1):p.box(x,y+k*.75,5.912,2.72,.019,.005,paper)
    p.box(x,y,5.912,.036,1.63,.16,dark)
    p.box(x,y,6.072,.041,1.63,.014,paper)
    for k in (-1,1):p.box(x+k*1.25,y,5.27,.063,1.5,.059,iron)
for y in [-15,-10,-5,0]:
    p=g.block('Booth',0,.9,y,5.12,.97,3,.45,gold)
    p.box(1.25,y,5.57,.21,3,.82,gold)
p=g.nearest(0,-6,0)
p.box(-10,3.76,7.31,6.73,.17,3.3,iron)
p.box(-10,3.62,7.32,6.54,.12,3.08,'paint#496278')
p.box(-6.5,-7.5,9.12,19,23,.14,dark)
for k in range(-15,4,3):p.box(-6.5,k,8.97,18.85,.26,.16,iron)
for y in [-13,-7,-1]:
    for x in [-12,-6]:g.lights.append([*g.world(x,y,8.78),940,5.5])
for x in [-10,-5,0]:
    g.table(0,x,1.52,5.12,1.84,.92,1)
for y in [-15,-10,-5,0]:
    for x in [-.62,-1.57]:
        g.table(0,x,y,5.12,.86,1.28,1,m=paper)
g.spot('Georgy lounge',-4,0,5.12)
tables(0,24,10,5.12,5,3)
p=g.block('Chicken counter',0,34,38,5.12,18,1.45,1.13,cherry)
sign(p,34,38,8.04,18,1.04,NAMES['CHICK-FIL-A'][:-1].capitalize()+NAMES['CHICK-FIL-A'][-1],'paint#b23946!0.4')
g.spot('Food court',33,30,5.12)
g.floor(0,22.18,-21.46,33,4.45,5.12,'woodFloor#615650',inside=False)
g.floor(0,33,1.2,38.4,4.45,5.12,cement,inside=False)
g.route('Amphitheatre to food court',(30,2.6,5.12),(34.5,2.6,5.12),(34.5,7.2,5.12))
for i in range(6):
    r=10+i*1.42
    for j in range(-6,6):
        t=(j+.5)*.107
        x,y=22+r*cos(t),-8+r*sin(t)
        p=g.block('Turf',0,x,y,4.54,1.49,r*.111,.9+i*.39,cream,'wall','concrete',t,False)
        p.box(x,y,5.44+i*.39,1.19,r*.107,.032,'carpet#697d42',t)
for u in [24,28,32,36,40]:
    for v in [-14,-10,-6,-2]:
        g.lights.append([*g.world(u,v,13.56),1950,10])
for y in [-14,-1]:
    g.column(0,34,y,4.48,14.04,.51,cream)
g.spot('Amphitheatre',26,-7,5.12)
# Level 3 double-height ballrooms
for x,X,name in [(-16,12,'Wood ballroom'),(16,49,'Grand ballroom')]:
    m=cherry if x<0 else chalk
    for b in [-19,9]:partition(2,(x,b),(X,b),14.27,23.22,m,door=4)
    for u in [x,X]:
        p=partition(2,(u,-19),(u,9),14.27,23.22,m,door=3.6)
        for v in [-13,3]:p.box(u,v,14.27,.27,11,1.02,dark)
    for u in range(x+4,X-1,5):
        for v in range(-15,9,5):
            for dx in [-1.22,1.22]:
                for dy in [-1.22,1.22]:
                    g.lights.append([*g.world(u+dx,v+dy,20.46),1610,10.5])
            p=g.nearest(2,u,v)
            p.box(u,v,20.76,4.65,4.65,.32,paper)
            p.box(u,v,20.71,3.98,3.98,.05,ceiling)
            if x>0:
                for t in [-1,1]:
                    p.tube(u+t*.95,v,20.33,.021,.42,chrome,6)
            if x>0:
                seats(2,u,v,14.27,6)
                for a,b in edges(ring(u,v,1.06,16)):p.bar((*a,20.27),(*b,20.27),.099,.095,led)
            elif u>-11:
                for j in range(4):
                    p.box(u,v-1.49+j,14.27,.56,.52,.45,iron)
                    p.box(u+.22,v-1.49+j,14.72,.11,.53,.49,red)
    if x<0:
        p=g.block('Dais',2,-13.8,-5,14.27,3.9,12,.51,cherry)
        p.box(-15.7,-5,14.78,.5,11,4.4,cream)
        for v in [-14,4]:p.box(-15.7,v,17,.3,5,3.5,paper)
    g.spot(name,(x+X)/2,-5,14.27)
g.spot('Ballroom link',14,-4,14.27)
g.route('Ballroom link',(14,-18,14.27),(14,8,14.27))
for f in (2,3,4):
    z,H=Z[f:f+2]
    for x in [-8,4,19,39]:
        g.room(f,x,20,x+10,30,z,H,door=2.46,glazed=True)
        seats(f,x+2.65,24,z,5)
        seats(f,x+7.4,24,z,5)
    g.spot('Conference L'+str(f+1),-3,24,z)
g.floor(2,-26,-10,-20.16,-2,14.27,cement,inside=False,support=g.nearest(2,-19,-7))
g.route('Garage entrance',(-25,-6,14.27),(-21,-6,14.27),(-18,-6,14.27))
# Stepped mall. Lighting and paving bays follow the diagonal promenade.
g.slope(0,(69,-26.16),(43,-26.16),7.55,8.25,9.25,'concreteWorn#b49f8a',False,False,rails=False)
g.floor(0,69,-34,84,-19,7.55,'concreteWorn#b49f8a',inside=False)
# The flight ends on the plaza (4.8 m there), and the level stands on walls: it used to hang up to four metres over the ground.
flight=g.slope(0,(91.7,-26),(84,-26),4.8,7.55,8,cement,True,False)
for y in (-30.2,-21.8):
    flight.bar((91.9,y,3.45),(84,y,6.27),.4,3.0,brick)
    flight.bar((91.9,y,5.02),(84,y,7.84),.5,.1,cream)
for A,B in (((84,-34),(84,-30.4)),((84,-21.6),(84,-19)),((69,-34),(84,-34)),((84,-19),(69,-19))):
    g.wall(0,A,B,1.9,7.98,brick,.38,'brick')
    p=g.parts[-1]
    p.bar((*A,8.02),(*B,8.02),.5,.1,cream)
g.route('Mall entry',(71.5,-28.95,7.55),(69,-26.16,7.55),(43,-26.16,8.25))
for y in [-31,-21.32]:
    p=g.slope(0,(69,y),(43,y),8.43,9.13,.43,cream,False,False,rails=False)
    p.bar((69,y,5.31),(43,y,6.01),.42,3.12,brick)
    p.bar((69,y,8.47),(43,y,9.17),.18,.074,iron)
for i in range(4):
    p=g.nearest(0,75,-29)
    for y in [-29,-23.3]:
        u=45+i*6.1
        p.bar((u,y,8.27-(u-43)*.7/26),(u+4.55,y,8.27-(u+4.55-43)*.7/26),1.87,.009,'brickRed#a45f4b')
# Mall planters and the round lamp bed
for x,y,h,r in [(77,-29,7.55,4.5),(54,-39,8.2,2.8),(67,-15,7.82,2.2),(48,-48,8.67,2.5),(26,-73,10.7,2.3),(40,-63,9.57,2.75)]:
    p=g.part('Planter','wall','brick',0,x,y,h-.3,2*r,2.4,2*r)
    p.tube(x,y,h-1.5,r,2.4,brick,32)
    p.tube(x,y,h+.91,r-.13,.035,'paint#59523a',32)
    if r>4:
        p.tube(x,y,h+.9,.124,4.78,iron,12)
        p.tube(x,y,h+5.55,.21,.61,led,8,.37)
        p.tube(x,y,h+6.16,.45,.23,dark,8,.04)
        g.spot('Mall lamp bed',x-r-1,y,h)
# What grows in them, as real plants (tools/models/vegetation/planting.py). Two trees with room for their roots, low evergreens round their feet.
import json
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'models/vegetation'))
from planting import Bed
info=json.loads((Path(__file__).parent/'hero.json').read_text())
bed=Bed(info['origin'],info['yaw'],23)
for k,(x,y,h,r) in enumerate([(77,-29,7.55,4.5),(54,-39,8.2,2.8),(67,-15,7.82,2.2),(48,-48,8.67,2.5),(26,-73,10.7,2.3),(40,-63,9.57,2.75)]):
    z=h+.9-info['origin'][1]
    if r>4:
        for i in range(26):bed.put('pansy',*xy(x,y,i*2.4,1.0+1.7*sqrt(i/26),0),z,size=1.5+.4*(i%3)/2)
        for i in range(17):bed.put('box' if i%4 else 'nandina',*xy(x,y,i*2*pi/17,r-.85,0),z,size=.5+.1*(i%3))
    else:
        bed.put(('liveoak','myrtle')[k%2],x,y,z-.05,size=(.62,1.25)[k%2]*(1+.06*(k%3)))
        for i in range(11):bed.put(('yaupon','nandina','border','border')[i%4],*xy(x,y,i*2*pi/11+.2*(i%2),r-.62-.45*(i%3)*.5,0),z,size=(.6,.62,1.2,1.1)[i%4])
    bed.put('mulch',x,y,z,size=1.2)
bed.save(Path(__file__).parent)
g.far.box(15,23,5,70,39,22.65,brick)
g.far.box(1,-13,5,43,36,18.2,brick)
g.far.box(36,-9,14,28,25,9.27,'paint#344659')
g.far.box(29,-30,9.5,1,13,14.3,maroon)
g.far.tube(-6,-49,9,16,15.6,bronze,20)
g.far.box(0,-49,7,41,37,11.8,brick)
g.save()
