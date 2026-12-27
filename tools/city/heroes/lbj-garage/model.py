"""Open decks, both ends of the bus loop and the southeast pedestrian exits."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'alkek'))
from campus import *
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'buildings'))
from sign_names import NAMES
g=Campus(__file__)
Z=[14.05,17.67,21.29,24.91]
blue='paint#385774'
worn='concreteWorn#b7b3a8'
band='concrete#c9bba6'
towers=[(-10,-36,-1),(6.5,38,1)]
def parapet(f,a,b,z):
    g.wall(f,a,b,z-.2,z+.89,band,.28,'concrete',step=5.9,name='Spandrel')
    for l,r in intervals(0,hypot(a[0]-b[0],a[1]-b[1]),5.9):
        angle=atan2(b[1]-a[1],b[0]-a[0])
        p=g.nearest(f,*xy(*a,angle,l,0))
        p.box(*xy(*a,angle,(l+r)/2,0),z+1.08,r-l,.073,.081,iron,angle)
        p.box(*xy(*a,angle,l,0),z+.87,.065,.065,.24,iron,angle)
for f,z in enumerate(Z):
    H=Z[f+1] if f<3 else 28.43
    holes=[(-3.8,-17,3.8,17)] if f else []
    for x,y,s in towers:
        if f:holes.append((x-2.3,min(y,y+s*6.6),x+2.3,max(y,y+s*6.6)))
    for x,y,X,Y in [(-20.43,-40.18,-15,42.78),(-15,-44.98,12.27,47.31),(12.27,-44.89,17.77,-2.89),(12.27,5.61,17.74,42.84)]:
        g.floor(f,x,y,X,Y,z,worn,worn,holes=holes,inside=False,step=7.6,th=.29)
    if f<3:
        for x in [-19.92,-4.31,4.31,16.98]:
            for y in [-39,-31,-23,-15,-7,1,9,17,25,33,41]:
                if x>16 and y==1:continue
                p=g.block('Pier',f,x,y,z,.61,.83,H-z,cement,'column','concrete',inside=False)
                p.box(x,y,z+1,.63,.85,.63,[maroon,blue,gold][f])
                p.text(x,y-.435,z+1.14,str(f+1),.32,paper)
                p.text(x,y+.435,z+1.14,str(f+1),.32,paper,pi)
                for side in (-1,1):
                    p.box(x+side*.321,y,z+.1,.045,.87,.82,'paint#d1a44a')
                    for k in range(3):p.box(x+side*.352,y,z+.21+k*.26,.019,.89,.105,iron)
                if abs(x)==4.31:p.box(x*2.59,y,H-.54,13.68,.51,.27,cement)
        for x in [-10,9]:
            for y in range(-32,36,9):g.light(f,x,y,H-.4,460,7)
            p=g.nearest(f,x,0)
            p.box(x+2,0,H-.65,.09,78,.09,'paint#a34b39')
            p.box(x+2.3,0,H-.56,.068,78,.068,chrome)
            for y in range(-38,40,4):
                p.box(x+2.14,y,H-.68,.51,.054,.035,iron)
                p.box(x+2.37,y,H-.68,.04,.038,.44,iron)
            for y in [-27,26]:
                p.box(x,y,H-.97,4.55,.15,.63,maroon)
                p.text(x,y-.078,H-.85,'EXIT',.33,paper)
                p.text(x,y+.078,H-.85,'UP',.33,paper,pi)
        g.slope(f,(0,-17),(0,17),z,H,7.6,worn,False,False,support=next(q for q in g.parts if q.attrs["storey"]==f and q.name.startswith("Pier.") and q.center[:2]==(-4.31,-15)))
        p=g.nearest(f,0,-22)
        for x in (-3.2,3.2):
            p.box(x,-21,H-.46,.028,.03,.27,iron)
        p.box(0,-21,H-.986,6.71,.153,.564,maroon)
        p.text(0,-21.082,H-.863,'UP   '+str(f+2),.28,paper)
        for x in (-2.46,2.46):
            p.box(x,-21.084,H-.72,.052,.041,.327,paper)
            for side in [-1,1]:p.face(paper,(x,-21.113,H-.49),(x+side*.164,-21.113,H-.68),(x,-21.113,H-.645))
        g.spot('Ramp foot',0,-19,z)
        g.spot('Ramp crest',0,19,H)
        g.route('Vehicle ramp',(0,-19,z),(0,-17,z),(0,17,H),(0,19,H))
    for x,y,s in towers:
        if f<3:g.stair(f,x,y,z,H,w=2.3,side=s,inside=False,label='Tower')
        for k in [-1,1]:
            X=x+k*2.54
            g.wall(f,(X,y-s*2.6),(X,y+s*7.25),z,H,brick,.34,'brick',window=(.91,1.97,.38))
        p=g.wall(f,(x-2.7,y-s*2.6),(x+2.7,y-s*2.6),z,H,cream,.28,'block',door=3.95)
        g.exit(p,x,y-s*2.88,z+2.93,0 if s==1 else pi)
        p=g.wall(f,(x-2.7,y+s*7.25),(x+2.7,y+s*7.25),z,H,brick,.3,'brick',window=(.53,2.39,.32),step=6)
        # Keep the number on the 72.5 cm jamb, clear of the stair opening.
        p.box(x+2.34,y-s*2.77,z+.88,.60,.04,1.4,blue)
        p.text(x+2.34,y-s*2.795,z+1.26,str(f+1),.62,paper,0 if s==1 else pi)
        if f==3:g.floor(4,x-2.95,min(y-s*2.9,y+s*7.5),x+2.95,max(y-s*2.9,y+s*7.5),28.43,bronze,inside=False,kind='roof')
    for y in (-44.98,47.31):parapet(f,(-15,y),(12.27,y),z)
    for y,Y in [(-40.18,-13),(-7,42.78)] if f==0 else [(-40.18,42.78)]:parapet(f,(-20.43,y),(-20.43,Y),z)
    for y,Y in [(-44.89,-29),(-21,-2.89),(5.61,42.84)] if f==0 else [(-44.89,-2.89),(5.61,42.84)]:
        parapet(f,(17.76,y),(17.76,Y),z)
    for y in (-2.89,5.61):parapet(f,(12.27,y),(17.76,y),z)
    if f:parapet(f,(12.27,-2.89),(12.27,5.61),z)
    for y in [-40.18,42.78]:parapet(f,(-20.43,y),(-15,y),z)
    for x,y,Y in [(-15,-44.98,-40.18),(-15,42.78,47.31),(12.27,42.78,47.31)]:parapet(f,(x,y),(x,Y),z)
    for y in [-44.89,42.84]:parapet(f,(12.27,y),(17.76,y),z)
    for x in [-17.11,14.4]:
        for i in range(-12,14):
            y=2.79*i
            if x>0 and (-6<y<8 or (f==0 and -31<y<-18)):continue
            p=g.nearest(f,x,y)
            p.box(x,y,z+.013,5.67,.095,.008,paper)
            p.box(x+(-1.85 if x<0 else 1.85),y+1.33,z,.22,1.71,.13,cement)
    for x in [-8,8]:
        for y in [-14,0,14]:
            p=g.nearest(f,x,y)
            p.box(x,y,z+.015,.23,2.81,.01,paper)
            for k in (-1,1):p.box(x+.36*k,y+.96,z+.015,.23,1.22,.01,paper,k*.69)
    for x in [-9.6,9.6]:
        for v in range(-32,37,4):
            p=g.nearest(f,x,v)
            p.box(x,v,z+.021,.138,1.86,.005,'paint#d6ac51')
    for y in (-31,28):
        p=g.nearest(f,0,y)
        p.box(0,y,z+.021,6.4,.22,.005,paper)
    g.spot('Overlook',16,-16,z)
    g.route('Deck walk',(9,-26,z),(9,14,z),(9,26,z))
    g.far.box(-1,0,z-.41,37.5,88,1.2,cement)
for x in [-19,0,16]:
    for y in range(-40,41,8):g.far.box(x,y,13,.82,.82,12,cream)
for x,y,s in towers:g.far.box(x,y+2*s,13,5.7,10,15.43,brick)
# Exterior skirt and pedestrian stairs. East approach leads to the surveyed service road.
g.wall(0,(-20,-40),(-20,42),10.5,13.78,cement,.28,'concrete')
g.wall(0,(-15,47),(12,47),10.5,13.78,cement,.28,'concrete')
g.slope(0,(22,-25),(17.55,-25),13.45,14.05,7.94,worn,False,False,rails=False)
g.slope(0,(18,1.35),(12.25,1.35),13.1,14.05,8.27,worn,True,False)
g.spot('Loop steps',18,1.35,13.1)
g.spot('Siege bridge landing',16,-10.4,24.91)
g.route('East access',(22,-25,13.45),(17.55,-25,14.05),(10,-25,14.05))
# Road surface is supplied by ground. Follow its surveyed bends, including the island.
for x,y,z,angle in [(27,3,13.08,.21),(23.1,-15.3,13.49,.04),(35.8,-37,13.94,0),(43.9,-42,13.91,-.23)]:
    s=g.part('Shelter','column','steelColumn',0,x,y,z+1.53,.2,3.06,.18,angle)
    s.box(x,y,z-.19,3.62,9,.24,worn,angle)
    for v in [-3.96,0,3.96]:
        a,b=xy(x,y,angle,-1.06,v)
        p=g.block('Stop post',0,a,b,z,.19,.19,3.03,iron,'column','steelColumn',angle,False)
        p.box(*xy(x,y,angle,0,v),z+2.79,3.94,.14,.16,iron,angle)
        p.box(a,b,z+1.8,.22,.22,.32,maroon,angle)
    for v in (-2,2):
        g.panes.append([g.parts.index(s),*xy(x,y,angle,-1.15,v),z+.46,3.86,1.78,angle+pi/2,0])
        for h in [.43,2.21]:s.box(*xy(x,y,angle,-1.15,v),z+h,.17,3.98,.083,iron,angle)
        s.box(*xy(x,y,angle,-.05,v),z+2.78,1.83,.25,.091,led,angle)
    s.box(*xy(x,y,angle,-.97,-3.19),z+.93,.084,1.08,1.29,paper,angle)
    for i in range(5):
        s.box(*xy(x,y,angle,-.92,-3.19),z+1.05+.2*i,.031,.95,.06,[gold,maroon,blue,maroon,blue][i],angle)
    for v in [-2,2]:
        s.box(*xy(x,y,angle,-.45,v),z+.46,.61,3.2,.104,iron,angle)
        s.box(*xy(x,y,angle,-.72,v),z+.57,.089,3.2,.48,iron,angle)
        for k in [-1,1]:s.box(*xy(x,y,angle,-.45,v+k),z,.47,.094,.48,chrome,angle)
    for i in range(8):
        t=(i-4)*.5
        def point(u,v):return (*xy(x,y,angle,u,v),z+3.41-.091*u*u)
        s.face(bronze,point(t,-4.65),point(t+.5,-4.65),point(t+.5,4.65),point(t,4.65))
        s.face(cream,point(t,4.65),point(t+.5,4.65),point(t+.5,-4.65),point(t,-4.65))
    s.box(*xy(x,y,angle,1.87,0),z+2.57,.18,9.32,.47,maroon,angle)
    s.text(*xy(x,y,angle,1.98,0),z+2.68,NAMES['TEXAS STATE'],.242,paper,angle+pi/2)
    g.lights.append([*g.world(x,y,z+2.68),435,6])
    g.spot('Shelter',*xy(x,y,angle,.72,0),z+.05)
g.spot('Boarding',29,-20,13.4)
g.spot('Bus entry',32,10.5,12.7)
g.spot('Loop turn',31,-51.7,13.9)
g.spot('Siege approach',44,-9,13.6)
g.spot('Siege tower stop',20.4,-8.6,13.32)
g.save()
