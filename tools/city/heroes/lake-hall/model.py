"""1929 hotel, terraces and the spring exhibit."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'strip-kit'))
from kit import *
g=Site(here);D=g.add
sand='stucco#ddcea9'
lip='clayTile#a75643'
rail='paint#d3d0c4'
recess='plaster#9e8762'
F=.23
def balustrade(p,x,y,z,w):
    for t in [.075,.71]:D(p,x,y,z+t,w,.23,.13,sand)
    for j in range(11):D(p,x+(j-5)*w/11,y,z+.38,.135,.19,.61,sand)
def railing(p,x,y,z,w):
    for h in [.16,.97]:D(p,x,y,z+h,w,.047,.048,rail)
    for j in range(16):D(p,x+(j-7.5)*w/16,y,z+.55,.022,.026,.9,rail)
# A raised sill along the uphill wall conceals the grade change.
for s in [0,1]:
    Z=F+3.43*s
    for i in range(19):
        l=-28.66+i*3.2;r=l+3.2;x=l+1.6
        front=6.03 if i in [8,9] else 3.82
        for u,v in [(-6.16,-2.9),(-2.9,.42),(.42,front)]:
            g.rect('hall floor',x,(u+v)/2,Z,r-l,v-u,.23 if s else 1.4,'woodFloor#a4724d' if s else 'tileFloor#bdab8b',s=s)
            if s:g.rect('roof',x,(u+v)/2,Z+3.43,r-l,v-u,.23,'gravelRoof#a37566','roof',2)
        door=not s and i in [1,8,9,17]
        p=g.bay('Terrace entry' if door else 'Lake window',(l,front),(r,front),Z,3.2,sand,'door' if door else 'window',s,rail,sill=.48 if s else .77,top=2.89 if s else 2.62,bars=(2,1),width=2.56)
        D(p,l,front+.135,Z+1.58,.35,.31,3.22,sand,bevel=.024)
        D(p,l,front+.16,Z+2.95,.54,.38,.14,cream)
        D(p,x,front+.22,Z+3.17,3.2,.68,.16,lip)
        D(p,x,front+.22,Z+.52 if s else Z+.73,3.04,.38,.11,rail)
        if door:
            D(p,x,front+.77,Z+2.87,3.2,1.71,.2,cream)
            g.light(x,front+.7,Z+2.64,'ffb26b',62,6,.025,p)
        if i in [8,9]:
            end=l if i==8 else r
            g.bay('Return',(end,3.82),(end,6.03),Z,3.2,sand,'',s)
        if i in [1,5,12,17]:
            D(p,x,front-1.25,Z+3.12,1.42,.47,.069,warm)
            g.light(x,front-1.25,Z+2.98,'ffca8d',92,6,0,p)
        back=g.bay('Upper path' if s and i in [8,9] else 'Hill window',(r,-6.12),(l,-6.12),Z,3.2,sand,'door' if s and i in [8,9] else 'window' if s else '',s,rail,sill=1.02,top=2.64)
        if not s:
            D(back,x,-4.39,1.68,3.2,3.52,3.33,'ashlar#9c895f')
        if s:
            cap=g.wall('Coping',(l,front),(r,front),Z+3.43,Z+3.82,'brick',sand,cream,.38,2,kind='parapet')
            if i in [0,1,5,6,11,12,17,18]:balustrade(cap,x,front,Z+3.82,3.2)
            else:D(cap,x,front,Z+4.18,3.2,.36,.74,sand)
            D(cap,x,front,Z+4.6,3.22,.48,.14,cream)
            D(cap,l,front,Z+4.19,.39,.51,1.18,cream)
            if i in [8,9]:
                for k in range(3):D(cap,x+(.31 if i==8 else -.31)*k,front,8.47+k*.29,3.21-.59*k,.49,.31,sand)
                if i==8:g.label(cap,'SPRING LOKE HALL',.14,front+.32,8.42,5.67,.39,navy,pi)
    for x0,x1,y0,y1,side in [(-34.11,-28.66,-2.39,5.31,-1),(32.14,34.56,-4.8,-2.08,1)]:
        x=x0 if side==-1 else x1
        g.rect('wing',(x0+x1)/2,(y0+y1)/2,Z,x1-x0,y1-y0,1.29 if not s else .23,tile,s=s)
        for a,b in [((x0,y1),(x1,y1)),((x1,y0),(x0,y0)),((x,y0),(x,y1))]:
            g.bay('End glass',a,b,Z,3.23,sand,'window',s,rail,bars=(3,1))
        for l,r in [(-6.16,y0),(y1,3.82)]:
            if r>l:g.bay('Shear wall',(x1 if side<0 else x0,l),(x1 if side<0 else x0,r),Z,3.22,sand,'',s)
        if s:g.rect('wing roof',(x0+x1)/2,(y0+y1)/2,Z+3.43,x1-x0,y1-y0,.25,lip,'roof',2)
    for x in [-20,11,23]:
        for l,r in [(-2.61,-1.14),(1.1,3.8)]:
            p=g.wall('Exhibit divider',(x,l),(x,r),Z,Z+3.2,'drywall',cream,cream,.14,s,kind='partition')
            p['inside']=1
# Stepped central roof head and flanking clay-tile eaves.
p=g.block('stair head',.71,1.15,7.09,5.52,3.74,3.31,sand,'brick','wall',3)
D(p,.71,1.15,10.47,5.91,4.17,.2,lip)
for i in range(3):D(p,.71,2.94,10.69+.32*i,5.41-i*1.22,.34,.35,cream)
for x in [4,23]:
    for j in range(22):
        top=F-(j+1)*.175
        y=7.12+.355*j
        step=g.rect('limestone step',x,y,top,3.08,.355,4.9-.175*j,'ashlar#c9bea0','stair')
        if j%2==0:
            for side in [-1,1]:
                u=x+side*1.5
                D(step,u,y,top+.5,.056,.056,.98,rail)
                g.rod(step,(u,y,top+1),(u,y+.71,top+.65),.043,rail)
    g.mark('Boat stair '+str(x),x,7,F)
for l,r in span(-29,32,3.5):
    x=(l+r)/2
    p=g.rect('retaining terrace',x,5.41,F,r-l,3.08,5.5,'ashlar#c4b48f')
    if min(abs(x-4),abs(x-23))>3.1:railing(p,x,6.91,F,r-l)
for l,r in span(-18,29,3.8):
    x=(l+r)/2
    p=g.rect('landing',x,16.11,-3.62,r-l,2.73,.32,'planks#867564',b='woodFloor')
    D(p,x,17.49,-3.86,r-l,.22,.39,'planks#544637')
    for side in [-1,1]:
        D(p,x,16.11+side*1.14,-5.44,.25,.25,4.53,wood)
        D(p,x,16.11+side*1.14,-3.17,.31,.31,.12,rail)
# The uphill grade breaks through the centre. Seat four broad treads on it.
for i in range(5):
    h=.455+i*.192
    g.rect('lobby tier',0,1.18-.81*i,h,10.8,.82,h,'ashlar#c4af92','stair')
# Discovery gallery, eroded arch and divided aquarium lights.
for side in [-1,1]:
    p=g.block('karst pier',side*2.01,-.49,F,1.37,1.65,3.17,'fieldstone#977042','limestone','partition',inside=1)
    for j in range(12):
        w=1.62+.21*sin(j*1.9)+max(0,j-7)*.39
        D(p,side*(2.05-max(0,j-7)*.222),-.47,.39+j*.256,w,1.98+.2*cos(j),.34,['ashlar#a77646','fieldstone#b69459','ledgestone#83603e'][j%3],.05*sin(j),.093)
    for j in range(3):
        x=side*(4.01+2.15*j)
        tank=g.block('aquarium',x,-2.22,F,2.08,.79,2.69,navy,'metalSheet','partition',inside=1)
        D(tank,x,-1.79,1.67,1.94,.08,1.47,'paint#409eb8!0.06')
        for k in range(11):D(tank,x-.89+.17*k,-1.727,1.04,.087,.053,.35+.17*sin(k),'paint#486543',.16*k)
        D(tank,x,-1.35,.83,1.34,.59,1.12,black,bevel=.035)
        D(tank,x,-1.35,1.42,1.28,.5,.045,cream)
        if j==0:g.light(x,-.94,2.14,'55c9ff',85,4,.06,tank)
for s in [-1,1]:
    out=g.block('central display',s*.84,-2.37,F,1.64,.35,2.97,black,'metalSheet','partition',inside=1)
    D(out,s*.84,-2.17,2.27,1.56,.082,1.59,'paint#38b4fe!0.86')
    g.light(s*.84,-1.76,2.2,'49adff',360,4,.05,out)
    g.light(s*2.2,1.36,2.94,'ffbb5c',204,4,.03,out)
g.mark('Lobby',0,2,F);g.mark('Exhibit',5,1,F);g.mark('Dock',4,16,-3.62)
g.route((0.98,6.65,F),(.98,2,F),(.25,1.12,.455),(.25,-1.57,1.22))
g.route((23,6.69,F),(23,14.75,-3.62),(23,16,-3.62))
# Survey c34991, separate annex on the uphill end.
for s in [0,1]:
    Z=s*2.91
    g.rect('annex floor',-41,3.2,Z,9.72,5.34,.23 if s else 2.4,tile,s=s)
    corners=[(-45.86,5.87),(-36.14,5.87),(-36.14,.53),(-45.86,.53)]
    for j,(a,b) in enumerate(zip(corners,corners[1:]+corners[:1])):
        g.bay('Annex',a,b,Z,2.73,sand,'door' if not s and j%2==0 else 'window',s,rail,width=2.4,top=2.41)
g.rect('annex roof',-41,3.2,5.85,9.98,5.68,.22,lip,'roof',2)
g.notes=['Lake-facing elevation follows TPW’s 2013 view. The uphill wall follows the steep survey grade. Interior, stair count, roof head, annex and dock are estimated. No amusement rides or theatre are restored.']
g.far=[((-32,-6,0),(32,4,8.18),sand),((-2,-2,8),(3,3,11.4),cream),((-29,4,-4.3),(32,7,.24),stone)]
g.save()
