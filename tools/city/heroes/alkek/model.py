"""Alkek, using the library's floor maps with north to the right."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from campus import *
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'buildings'))
from sign_names import NAMES
from random import Random
rng=Random(125)
g=Campus(__file__)
Z=[-3,3.18,8.6,13,17.4,21.8,26.2,31.8]
L,R=-23.45,20.6
S,N=-53.25,49.5
A,B=-14,11
ink='paint#32363e'
trav='paint#dfd5c6'
terr='granite#bcbab8'
plaza='concreteWorn#a18f7a'
color=['paint#926246','paint#b7a276','paint#454946','paint#6c3037','paint#40616a','paint#535066']
core=[(-19,-43,-1),(16,-43,-1),(-19,39.5,1),(16,39.5,1)]
def hole(x,y,s,w=2.2,run=4.3):
    return x-w,min(y,y+s*(run+2.3)),x+w,max(y,y+s*(run+2.3))
def facade(f,a,b,z,H,style='slot'):
    if style=='slot':
        g.wall(f,a,b,z,H,ink,.27,'curtainWall',window=(.72,H-z-1.51,.047),step=5.4,bars=1.21)
    elif style=='lid':
        g.wall(f,a,b,z,H,stone,.38,window=(.12,1.22,.12),step=5.9)
    else:g.wall(f,a,b,z,H,stone,.38,step=5.8)
def end(f,y,s,z,H):
    for l,r in [(L,-14),(11,R)]:
        facade(f,(l,y),(r,y),z,H,'solid')
    Y=y-s*4.15
    for x in (-14,11):
        facade(f,(x,y),(x,Y),z,H,'solid')
    facade(f,(-14,Y),(11,Y),z,H)
    for x in (-6.8,4):
        g.column(f,x,y-s*.96,z,H,.88)
def shelves(f,x,y,z,w):
    p=g.part('Range','partition','woodPost',f,x,y,z+1.11,w,2.22,.62,inside=True,health=135,mass=225)
    g.shelves.append([len(g.parts)-1,*g.world(x,y,z),w])
    p.box(x,y,z,w,.37,2.18,'paint#4e4136')
    for s in (-1,1):
        p.box(x+s*(w-.05)/2,y,z,.066,.65,2.22,'paint#c5bba1')
        p.box(x+s*(w+.024)/2,y,z+1.63,.012,.34,.16,paper)
    for j in range(6):
        p.box(x,y,z+.08+j*.35,w,.635,.035,'paint#c5bba1')
    for i in range(1,round(w)):
        p.box(x-w/2+i,y,z,.027,.63,2.18,'paint#c5bba1')
    p.box(x,y,z+2.18,w,.65,.05,cream)
def lift(f,z,H):
    for x,s in [(5,-1),(10,1)]:
        p=g.block('Lift bank',f,x,17,z,2.25,8,H-z,trav,build='concrete')
        for y in (14.45,17,19.55):
            p.box(x-s*1.14,y,z,.09,1.98,2.55,iron)
            for side in [-1,1]:p.box(x-s*1.205,y+side*.433,z,.065,.85,2.43,chrome)
            p.box(x-s*1.2,y,z+2.7,.12,.46,.24,iron)
            p.text(x-s*1.27,y,z+2.74,str(f+1),.15,led,-s*pi/2)
    g.spot('Six lifts L'+str(f+1),7.5,17,z)
def portal(y,s):
    for l,r in [(L,-8.5),(5.5,R)]:
        g.wall(1,(l,y),(r,y),3.18,8.6,trav,window=(.18,3.45,.075))
    for l,r in [(-8.5,-5.5),(-5.5,-3.25),(-3.25,.25),(.25,2.5),(2.5,5.5)]:
        p=g.wall(1,(l,y),(r,y),3.18,8.6,trav,door=r-l-.26 if l not in (2.5,-8.5) else 0,window=(.07,2.8,.05) if l in (2.5,-8.5) else None)
    a=0 if s>0 else pi
    p.text(-1.5,y-.17*s,6.87,'ALBERT B. ALKEK LIBRARY' if s>0 else 'TEACHING THEATER',.38,dark,a)
    g.exit(p,-1.5,y+.24*s,6.3,a+pi)
    if s>0:
        p.tube(-1.5,y,5.93,1.71,.19,iron,28)
        p.tube(-1.5,y,3.18,.075,2.76,chrome)
        for a in [0,pi/2]:
            g.panes.append([g.parts.index(p),-1.5,y,3.18,3.24,2.71,a,1])
            for t in (-1,1):
                p.tube(-1.5+1.59*t*cos(a),y+1.59*t*sin(a),3.18,.04,2.72,chrome,8)
            p.box(-1.5,y,4.18,3.22,.05,.056,iron,a)
            p.box(-1.5,y,3.19,3.22,.06,.135,iron,a)
        for x in [-4.38,-1.5,1.38]:
            p.box(x,13,3.197,2.39,3.48,.01,maroon)
        for x in [-5.65,-3.05,.05,2.65]:
            p.box(x,13.7,3.18,.14,1.02,.26,paper)
            p.box(x,13.7,3.44,.043,.92,1.29,chrome)
        g.spot('Library swing door',-4.4,y,3.18)
    else:g.spot('Theatre lobby',-1.5,y,3.18)
for f,z in enumerate(Z):
    isroof=f==7
    hh=[hole(x,y,s) for x,y,s in core] if 2<=f<=6 else []
    if 1<=f<=3:hh.append(hole(14.6,23,1,2.4,5.4))
    options=dict(holes=hh,inside=f not in [0,1,7],kind='roof' if isroof else 'floor',step=7.9)
    top=[carpet,terr,carpet,carpet,'carpet#94877a',cement,'tileFloor#ba7950','membrane#e0dcd0'][f]
    under='paint#36232a' if f==1 else ceiling
    for y,Y in [(S,A),(B,N)]:
        for x,X in [(L,-14),(-14,11),(11,R)]:
            g.floor(f,x,y+(4.15 if x==-14 and y==S else 0),X,Y-(4.15 if x==-14 and Y==N else 0),z,top,under,**options)
    inset=0 if f<=1 else 7.3-(f-2)*.48
    g.floor(f,L+inset,A,R-inset,B,z,plaza if f==1 else top,under,**options)
    if isroof:break
    H=Z[f+1]
    for x,s in [(L,1),(R,-1)]:
        for y,Y in [(S,A),(B,N)]:
            if f==1 and x==R and y==B:
                # Glazed wall beside the gates, then the high strip over the reading room.
                g.wall(f,(x,y),(x,22),z,H,trav,.23,'curtainWall',window=(.13,H-z-.59,.11))
                g.wall(f,(x,22),(x,Y),z,H,trav,.23,'limestone',window=(3.92,.82,.09))
            elif f==1 and x==L and y==S:
                facade(f,(x,y),(x,Y),z,H)
            elif f==0 and x==R and y==B:
                g.wall(f,(x,y),(x,18),z,H,stone,door=3)
                facade(f,(x,18),(x,Y),z,H,'solid')
            else:facade(f,(x,y),(x,Y),z,H,'lid' if f==6 else 'solid')
            if f==6:
                p=g.block('Cap',7,x-.57*s,(y+Y)/2,31.69,2.12,Y-y,.14,stone,'parapet','limestone',inside=False)
                p.box(x-.78*s,(y+Y)/2,27.72,1.74,Y-y,4.01,stone)
        if f>=2:
            for y in [A,B]:
                facade(f,(x,y),(x+s*inset,y),z,H,'solid')
            facade(f,(x+s*inset,A),(x+s*inset,B),z,H)
        if f==0:g.wall(f,(x,A),(x,B),-3.86,H,stone)
    for y,s in [(S,1),(N,-1)]:end(f,y,s,z,H)
    for x in [-11.9,9.2]:
        for y in [-39,-27,-16,25,36]:
            if f>1 and f<6 and y not in (-27,25):continue
            if f==1 and y<0:continue
            g.column(f,x,y,z,H,.42,trav,True)
    for x in (-20.3,17.5):
        for y in (-6.75,3.75):
            if f<5:
                col=g.column(f,x,y,z,H,.98)
                if f==1:
                    col.tube(x,y,5.36,.995,3.2,maroon,24,caps=False)
                    for a in [0,pi]:
                        col.text(x+cos(a)*1.025,y,6.37,NAMES['TXST'],.25,gold,a+pi/2)
                        col.text(x+cos(a)*1.025,y,6.03,'125',.23,gold,a+pi/2)
                        col.star(x+cos(a)*1.025,y,7.35,.38,gold,a+pi/2)
    if f==1:
        for x in [-9,6]:
            for y in [-8.3,5.3]:g.column(f,x,y,z,H,.85)
        for y in (A,-8.3,5.3,B):
            p=g.nearest(1,-1,y)
            p.box(-1.4,y,7.98,44,1.09,.39,'concrete#8e8173')
        for x in [-20.3,-9,6,17.5]:
            g.nearest(1,x,0).box(x,-1.5,7.97,1.07,25,.39,'concrete#8e8173')
    if f<3:g.stair(f,14.6,23,z,H,w=2.4,run=5.4,label='Open stair')
    if 1<=f<=5:
        for x,y,s in core:
            g.stair(f,x,y,z,H,side=s,label='Emergency')
    if f>=1:
        for x,y,s in core:
            for dx in [-2.36,2.36]:
                g.wall(f,(x+dx,y),(x+dx,y+s*7),z,H,trav,.17,'block',True)
            g.wall(f,(x-2.4,y+s*7),(x+2.4,y+s*7),z,H,trav,.17,'block',True)
            if f==1:g.exit(g.nearest(f,x,y),x,y-.1*s,z+2.82,0 if s==1 else pi)
    lift(f,z,H)
    for y in range(-44,45,8):
        for x in [-16,-8,0,8,16]:
            if (abs(y)<14 and abs(x)>10) or any(l<x<r and b<y<t for l,b,r,t in hh):continue
            if f==1 and -10<y<11:continue
            if f==1 and y<-14:continue
            g.light(f,x,y,H-.24)
    if f in [2,4]:
        for first,count in [(-39,9),(-10,8),(23,9)]:
            for i in range(count):
                y=first+i*2.5
                for x in [-6.65,4.05]:
                    if f==2 and y>20 and x<0:continue
                    shelves(f,x+.38 if f==2 and y>=23 else x,y,z,7.92)
        for x in [-14,11.5]:
            for y in [-37,-32,-26,-21]:
                g.table(f,x,y,z,2.4,1.15,2)
        for x in [-10,-5,0,5]:
            p=g.table(f,x,-45,z,2.8,.9,1)
            p.box(x,-45,z+.75,2.78,.09,.53,oak)
            for s in [-1,1]:p.box(x+s*1.35,-45,z+.75,.06,.9,.52,oak)
        for i in range(4):
            for x in [-21,16]:
                y=-38+i*4.6
                g.room(f,x,y,x+3.8,y+4.35,z,Z[f+1],door=1.9,glazed=True)
                g.table(f,x+1,y+2.1,z,1.52,.75,1,m='lumber#643a37')
        for x in [-16,12.3]:
            if f==2 and x>0:continue
            for y in [28,33,37.1]:
                p=g.table(f,x,y,z,2.3,1.2,1)
                p.box(x,y,z+.75,2.3,.07,.54,oak)
                for u in (-1.12,1.12):p.box(x+u,y,z+.75,.06,1.21,.56,oak)
                p.box(x,y,z+1.29,2.3,.083,.047,cherry)
        for y in [A+3,B-3]:
            for x in [-15 if f==4 else -14.7,12]:
                g.block('Window seat',f,x,y,z,.83,4,.46,red)
        g.spot('Stacks south',-1.3,-29,z)
        g.spot('Bridge aisle',-1.3,1,z)
        g.spot('Carrels',-5,-43,z)
        # Staff shortcut between lift lobby and north-west escape stair.
        g.wall(f,(-18.15,14),(-18.15,22),z,H,trav,.16,'block',True)
        g.wall(f,(-18.15,25),(-18.15,36),z,H,trav,.16,'block',True)
        g.spot('Staff passage',-20,23,z)
        g.route('Staff passage',(-15,23,z),(-20,23,z),(-20,38.2,z))
        g.spot('East window seat',11,8,z)
        g.spot('Study room',-18.8,-36,z)
        g.route('Central aisle',(-1.3,-42,z),(-1.3,42,z))
        g.route('Cross stacks',(-13,-35.25,z),(10,-35.25,z))
        if f==2:
            g.room(f,-11,24,-2.5,40,z,H,door=3)
            for y in [27,32,37]:g.table(f,-7,y,z,4,1.2,2,True)
    if f in (0,1,2,3,4,6):
        g.vending(f,-21.5,18,z)
        g.spot('Vending',-21.5,16,z)
# Projecting cap and recessed, horizontally banded glazing
for x,s in [(L,1),(R,-1)]:
    p=g.nearest(7,x,0)
    p.box(x+1.62*s,-1.5,29.13,6.31,25,2.68,stone)
    for f in range(2,7):
        h=Z[f]
        v=x+s*(7.3-(f-2)*.48)
        p.box(v-s*.26,-1.5,h-.16,.52,25,1.09,ink)
        p.box(v-s*.53,-1.5,h+.88,.13,25,.068,iron)
        for i in range(21):
            p.box(v-s*.12,A+.65+i*1.19,h+.9,.082,.06,2.87,'paint#7a838d')
# Crown and sloping annex
for x,y,w,d,h in [(-7,27,12,20,3.66),(6,38,8,10,2.1),(-8,-32,12,21,2.8),(7,-22,9,17,2.1),(-2,1,14,9,1.4)]:
    g.block('Penthouse',7,x,y,31.8,w,d,h,'membrane#d1cec4','parapet','concrete',inside=False)
g.floor(0,R,10.4,31.65,52.15,-3,tile,inside=False)
for x in (R,31.65):
    if x!=R:facade(0,(x,10.4),(x,52.15),-3.9,8.46,'lid')
g.wall(0,(R,10.4),(31.65,10.4),-3,8.46,stone,door=2.6)
g.wall(0,(R,52.15),(31.65,52.15),-3.9,8.46,stone)
g.floor(2,R,10.4,31.65,52.15,8.6,'seamMetal#8f4438',inside=False,kind='roof')
p=g.nearest(2,27,30)
p.box(27,31,8.6,2.7,32,.28,ink)
p.text(31.84,30,6.14,'ALBERT B. ALKEK LIBRARY',.47,dark,pi/2)
p.box(31.86,31,2.9,.14,35,1.32,ink)
for i in range(24):p.box(31.94,14+i*1.46,2.92,.075,.057,1.28,'paint#576172')
p.box(31.82,31,7.89,.54,42,.54,stone)
g.spot('Altek One entrance',26.13,10.4,-3)
# Seal and stanchions
p=g.nearest(1,-1.5,-1.5)
for r,m,z in [(5.1,terr,3.19),(2.64,granite,3.2),(2.48,'granite#c69e87',3.21)]:
    p.tube(-1.5,-1.5,z,r,0,m,48)
for i in range(10):
    def tip(n):
        r=1.65 if n%2==0 else .72
        return (-1.5+r*cos(n*pi/5),-1.5+r*sin(n*pi/5),3.226)
    p.face(granite,(-1.5,-1.5,3.226),tip(i),tip(i+1))
for t,q in edges(ring(-1.5,-1.5,2.86,12)):
    p.tube(*t,3.2,.042,.81,chrome,6)
    mid=tuple((a+b)/2 for a,b in zip(t,q))
    p.bar((*t,3.96),(*mid,3.8),.026,.03,iron)
    p.bar((*mid,3.8),(*q,3.96),.026,.03,iron)
g.spot('Breezeway seal',-1.5,-1.5,3.18)
portal(B,1)
portal(A,-1)
# Grid of coffers terminating at the deep longitudinal beams.
for x in [i*3.2-20.5 for i in range(13)]:
    g.nearest(1,x,0).box(x,-1.5,8.18,.145,24.84,.19,cream)
for y in [i*3.1-13.9 for i in range(9)]:
    g.nearest(1,0,y).box(-1.42,y,8.17,43.8,.132,.195,cream)
# Plaza and flights towards the brick circle
g.floor(0,-41,A,L,B,3.14,plaza,inside=False)
g.floor(0,R,A,23,B,3.18,granite,inside=False)
g.floor(0,33,A,36,B,-.94,cement,inside=False)
for x,X,z,H,m in [(33,23,-.94,3.18,granite),(44,36,-3.69,-.94,cement)]:
    for y in [-9.35,-1.5,6.35]:
        p=g.slope(0,(x,y),(X,y),z,H,7.8,m,True,False,rails=False)
        for v in [y-3.8,y+3.8]:
            g.rails.append([g.parts.index(p),(x,v,z+.84),(X,v,H+.84)])
            for i in range(6):
                p.box(x+(X-x)*i/5,v,z+(H-z)*i/5,.087,.087,.74,iron)
        if y==-1.5:
            for v in [-1.5]:
                g.rails.append([g.parts.index(p),(x,v,z+.87),(X,v,H+.87)])
                for i in range(6):p.box(x+(X-x)*i/5,v,z+(H-z)*i/5,.045,.045,.86,iron)
    for v in [-13.35,-5.4,2.4,10.35]:
        p=g.slope(0,(x,v),(X,v),z+.52,H+.52,.56,stone,False,False,rails=False)
        p.bar((x,v,z-.55),(X,v,H-.55),.54,1.07,stone)
        p.bar((x,v,z+.68),(X,v,H+.68),.3,.12,iron)
p=g.nearest(0,30,0)
g.floor(0,44,A,68,B,-3.69,plaza,inside=False)
g.slope(0,(78,-1.5),(68,-1.5),-5.36,-3.69,25,plaza,False,False,rails=False)
for r,m,h in [(12.2,cement,-3.68),(11.77,'brickRed#995d4b',-3.664)]:p.tube(55,-1.5,h-.06,r,0,m,48)
g.route('Brick circle',(66,0,-3.69),(45,0,-3.69))
for y in (-13.8,10.8):
    g.wall(0,(45,y),(67,y),-6.1,-2.51,brick,.42,'brick')
    for k in range(5):p.box(47+4.36*k,y,-2.52,4.4,.45,.098,cream)
for y in [-14,11]:
    g.wall(0,(32 if y>0 else 23,y),(49,y),-4.95,-2.33,brick,.57,'brick')
p.tube(-35,6,3.14,3.4,.97,brick,32)
p.tube(-35,6,4.1,3.16,.05,'paint#595541',32)
for x,y in ring(-35,6,1.45,4):p.tube(x,y,4.14,.85,7.9,'paint#3d5137',9,.11)
g.floor(0,23,6,32,10.4,-3,plaza,inside=False)
g.floor(0,32,6,42,10.4,-3,plaza,inside=False)
g.route('East gallery',(26.13,8,-3),(26.13,14.5,-3),(18,14.5,-3),(14,14.5,-3))
for x in (46,52,58,64):
    for y in (-11.94,8.94):
        p.box(x,y,-3.675,6,.47,.022,cream)
g.spot('Brick circle',56.5,-4,-3.69)
g.route('Mission spawn to stairs',(56.5,-4,-3.69),(50,0,-3.69),(45,0,-3.69),(44,0,-3.69))
for x,y,z in [(39,-18,-1.25),(48,-19,-2.05),(34,16,-1.0),(54,16,-2.7)]:
    p=g.nearest(0,x,y)
    p.tube(x,y,-5,3.14,z+5,brick,22)
    p.tube(x,y,z,3.21,.14,cream,22)
    p.tube(x,y,z+.14,2.95,.055,'paint#524734',22)
    for i in range(27):p.tube(x+2.45*cos(i*2.4),y+2.45*sin(i*2.4),z+.15,.37,.67+.22*sin(i),'paint#5b7441',6,.26)
g.spot('Quad steps',44,0,-3.69)
g.route('East ascent',(44,0,-3.69),(36,0,-.94),(33,0,-.94),(23,0,3.18),(10,0,3.18))
g.route('From plaza to desk',(-39,-3,3.14),(-22,-3,3.18),(-5,-3,3.18),(-4.4,6,3.18),(-4.4,17,3.18))
for side in (-1,1):
    y=-1.5+side*14.1
    for i in range(1 if side>0 else 0,4):
        p=g.block('Retaining',0,27+i*6,y,-5,6,2,6.8-i*.97,brick,'wall','brick',inside=False)
        p.box(27+i*6,y,1.8-i*.97,6.06,2.1,.1,cream)
    for x in [43,55]:
        p.tube(x,y,-3.7,.095,4.33,iron,10)
        p.tube(x,y,.52,.15,.56,paper,8,.33)
        p.tube(x,y,1.08,.39,.28,dark,8,.036)
        p.box(x,y-.52,-1.9,.06,.87,1.77,maroon)
        p.star(x+.048,y-.52,-.92,.31,gold,pi/2)
# Service desk, picture frieze, coffee shop, learning commons
for x in [-7,2.2]:g.column(1,x,18,3.18,8.6,.79,stone,True)
p=g.part('Ask','partition','woodPost',1,-2,24,3.72,7,1.08,4.3,inside=True)
for i in range(32):
    def ellipse(k,h,scale=1):
        return (-2+3.5*cos(k*tau/32)*scale,24+2.2*sin(k*tau/32)*scale,h)
    for b,t,m,s in [(3.18,4.21,cherry,1),(4.21,4.31,paper,1.025),(6.38,7.91,'paint#bb8443',1.35)]:
        p.face(m,ellipse(i,b,s),ellipse(i+1,b,s),ellipse(i+1,t,s),ellipse(i,t,s))
    # Recessed soffit below the illuminated western frieze.
    p.face('paint#e2d3b7',ellipse(i,6.38,1.35),ellipse(i,6.38,.98),ellipse(i+1,6.38,.98),ellipse(i+1,6.38,1.35))
    p.face(cherry,ellipse(i,6.29,1.36),ellipse(i+1,6.29,1.36),ellipse(i+1,6.4,1.36),ellipse(i,6.4,1.36))
p.face(paper,*[ellipse(i,4.31,1.025) for i in range(32)])
for i in range(12):
    a=tau*i/12
    p.tube(-2+4*cos(a),24+2.61*sin(a),6.27,.079,.06,led,8)
    p.tube(-2+4.35*cos(a),24+2.84*sin(a),7.92,.023,.5,iron,6)
p.box(-2,23,4.48,1.42,.14,.36,paper)
p.text(-2,22.918,4.608,'WELCOME',.121,maroon)
for x in [-3,0]:
    p.box(x,22.76,4.38,.38,.38,.17,oak)
    for i in range(8):p.tube(x+.12*cos(i),22.76+.1*sin(i),4.46,.056,.25+.1*sin(i),'paint#507450',5,.016)
for x in [-4,-2,0]:
    p.box(x,23,4.31,.12,.21,.21,iron)
    p.box(x,23,4.46,.62,.095,.38,iron)
for x in (-5,-2,1):
    g.light(1,x,20.26,7.98,2350,6)
    g.light(1,x,14.8,8.12,1550,6)
for x in (-15,-6,4,14):
    for y in [-5,2]:g.light(1,x,y,8.11,2100,8)
for x in [-16,-11]:
    for y in [18,22,26,30]:g.light(1,x,y,8.15,1630,6)
g.spot('Ask Altek',-2,20,3.18)
p=g.block('Coffee slats',1,-13,16,3.18,4.7,.35,3.52,oak)
for i in range(25):p.box(-15.28+i*.19,15.79,3.18,.08,.12,3.52,cherry)
p.box(-15,16,6.7,11.8,1.55,.23,dark)
p.box(-10.69,15.63,3.18,.69,.28,3.52,oak)
for i,c in enumerate(NAMES['STARBUCKS']):p.text(-10.69,15.478,6.27-i*.316,c,.238,iron)
g.block('Bar',1,-16,23,3.18,1.33,10,1.13,cherry).box(-16,23,4.31,1.47,10.2,.07,paper)
for y in range(19,29,2):
    p.tube(-14.7,y,3.18,.07,.73,chrome,8)
    p.tube(-14.7,y,3.91,.29,.07,iron,10)
g.spot('Coffee',-13,23,3.18)
g.route('Lobby to public stair',(-4.4,17,3.18),(-4.4,20,3.18),(2.25,21.39,3.18),(13.4,21.6,3.18))
# Glass lobby kiosks, linear carpet inlays and the popular-reading endcaps
for x in [-9.6,3.46]:
    p=g.nearest(1,x,17)
    p.box(x,17,3.2,.43,.4,.94,dark)
    p.box(x,17,4.14,.83,.1,.46,iron)
    p.box(x,16.94,4.17,.73,.023,.39,'paint#577592')
for i in range(22):
    x=-11.1+i*.81
    p=g.nearest(1,x,30)
    p.box(x,32,3.185,.052,rng.uniform(1.1,4.5),.008,rng.choice([maroon,gold,carpet]))
for x in [-14.9,-11.5]:
    shelves(1,x,34,3.18,2.53)
    shelves(1,x,37,3.18,2.53)
for x in [-8,-2,5]:
    for y in [32,38,42]:g.table(1,x,y,3.18,3.1,1.21,2,True)
for x in [11,15.2]:
    for y in [30.8,34.45]:
        g.room(1,x,y,x+4,y+3.48,3.18,8.6,glazed=True)
        g.table(1,x+1,y+1.74,3.18,1.5,.83,1)
for f,z in [(0,-3),(3,13)]:
    for x in [-12,-6,0,6]:
        for y in [-35,-31,-27,-23,0,5,28,34]:g.table(f,x,y,z,3.4,1.18,2,True)
    p=g.nearest(f,-6,-38)
    for u in [-11.18,4.18]:p.box(u,-39.86,z,11.5,.07,4.13,'paint#d5bb7a')
    for x in [-10,3]:
        p.box(x,-39.8,z+1.13,4.4,.08,2.41,paper)
        p.box(x,-39.77,z+3.54,4.68,.14,.12,iron)
    p.box(-3.5,-39.8,z+2.81,3.81,.12,1.32,'paint#d5bb7a')
    g.room(f,-17,-40,10,-20,z,Z[f+1],door=3.8,glazed=f==0)
    p=g.block('Help',f,-5,10,z,9,1,1,cherry)
    p.box(-5,10,z+1,9.16,1.17,.07,paper)
    p.box(-5,10,z+3.1,10,.35,.78,maroon)
    p.text(-5,9.81,z+3.26,'Alkek One' if f==0 else 'THE STUDS',.41,paper)
    g.spot('Workstations',-3,2,z)
# Teaching theatre, low stage and paired banks
for x in [-13,10]:
    g.wall(1,(x,-42),(x,-21),3.18,8.6,cherry,.2,'block',True)
g.block('Stage',1,-1.5,-41,3.18,17,5,.45,cherry)
g.block('Screen',1,-1.5,-43,3.18,13,.23,4.78,paper)
for y in range(-37,-21,2):
    for x in (-7,4):
        p=g.block('Seat row',1,x,y,3.18,7.6,.44,.46,iron)
        for i in range(12):g.furniture.append([g.parts.index(p),x-3.5+i*.63,y,3.18,pi,0,0,0,'theatre'])
g.route('Theatre stair approach',(-1.5,-16,3.18),(16,-16,3.18),(16,-42,3.18))
g.spot('Teaching theatre stage',-1.5,-40,3.63)
for x in [-13,10]:
    g.wall(6,(x,-35),(x,33),26.2,31.8,trav,.24,'block',True)
    for y in range(-31,32,8):
        if x<0 or y!=17:g.block('Cases',6,x*.74,y,26.2,1.27,4,1.22,cherry)
        g.nearest(6,x,y).box(-1.5,y,30.96,23,.43,.67,'lumber#603e32')
for y in [-35,33]:
    g.wall(6,(-13,y),(10,y),26.2,31.8,trav,.26,'block',True,door=5)
for x in [-12,5]:
    for y in range(-37,40,12):g.block('Renovation',5,x,y,21.8,3.4,1.5,.77,chalk)
g.spot('Wittlife gallery',-1.5,31,26.2)
g.spot('Bell rope from top landing',14.6,22.3,13)
g.spot('Bell cord at return flight',15.8,26,11.78)
for y in [A-19.6,B+19.3]:
    g.far.box(-1.4,y,-3.8,44,39,31.5,stone)
    g.far.box(-1.4,y,26.42,44.1,39,1.4,ink)
    g.far.box(-1.4,y,27.82,47,39,4,stone)
g.far.box(-1.4,-1.5,8.36,31,25,23.4,ink)
g.far.box(26,31,-3.8,11,42,12.4,stone)
g.save()
