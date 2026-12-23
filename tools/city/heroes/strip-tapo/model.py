"""Quartermaster's court. Local x across, +y through the store."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'strip-kit'))
from kit import *
g=Site(here)
D=g.add
violet='paint#7846af'
neon='paint#be72ff!0.29'
letters='paint#fff4e7!0.11'
vinyl='paint#7a3039'
walnut='woodFloor#614533'
paper='paint#e3cc98'
F=.26
H=3.63
g.notes=['The short northwest face and lane use the mission approach. The plan, signs, fixtures and stock are fictional. The survey gives a flat 7.09 m cap without a measured facade. The blade reaches 7.1 m and the freestanding sign rises higher.','The two pairs of doors stand open against the jambs. Mission 03 can remove the leaves without removing the lintels. Add the hatch foot to mission ladders for climbing.']
for j,(l,r) in enumerate([(-9.5,-6),(-6,-3),(-3,0),(0,3.2),(3.2,6.6),(6.6,9.5)]):
    for u,v in [(-6.4,-3.2),(-3.2,0),(0,3.2),(3.2,6.4)]:
        x,y=(u+v)/2,(l+r)/2
        g.rect('quarry',x,y,F,v-u,r-l,.62,'tileFloor#b09374' if j<3 else 'tileFloor#975a43')
        if j==5 and u==0:
            for a,b,c,d in [(0,3.2,l,7.3),(0,3.2,8.9,r),(0,.7,7.3,8.9),(2.3,3.2,7.3,8.9)]:
                hatch=g.rect('hatch curb',(a+b)/2,(c+d)/2,H+.22,b-a,d-c,.22,roof,'roof',1,'steelDeck')
            for xx in [.8,2.2]:D(hatch,xx,8.1,3.99,.1,1.6,.28,steel)
            D(hatch,1.5,8.92,4.63,1.6,.14,1.58,steel)
            g.block('hatch ladder',1.5,8.83,F,.08,.08,3.93,steel,'steelColumn')
            for xx in [1.16,1.84]:D(hatch,xx,8.75,2.23,.055,.05,4,steel)
            for n in range(13):D(hatch,1.5,8.73,.51+n*.29,.7,.05,.04,steel)
            g.mark('Roof hatch foot',1.5,8.45,F)
        else:
            cap=g.rect('deck',x,y,H+.22,v-u,r-l,.22,roof,'roof',1,'steelDeck')
            if j in [0,2,3,4] and u in [-3.2,0]:
                D(cap,x,y,H-.035,1.27,.4,.07,black)
                D(cap,x,y,H-.08,1.2,.34,.04,cool)
                if u==0:g.light(x-.8,y,H-.27,'ffdbb2' if j<3 else 'e7f8ff',72 if j<3 else 123,5.8,.025,cap)
            if j==4 and u in [-6.4,3.2]:
                D(cap,x,y,4.31,2.3,1.74,.91,steel,bevel=.035)
                for i in range(9):D(cap,x,y-.89,3.99+i*.075,1.99,.05,.033,black)
                g.rod(cap,(x,y,4.76),(x,y,4.82),.69,black,20)
def facade(A,B,style,n,**kwargs):
    p=g.bay(n,A,B,F,H-F,cream,style,top=2.79,**kwargs)
    x,y,_=p.location;a=p.rotation_euler.z;w=math.dist(A,B)
    for h,d,t,m in [(3.34,.31,.35,navy),(3.18,.37,.05,neon),(3.6,.34,.06,steel)]:
        D(p,x,y,h,w,d,t,m,a)
    if style=='window':
        for offset in [-.11,.11]:
            D(p,x-sin(a)*offset,y+cos(a)*offset,2.44,w-.36,.075,.073,black,a)
        for side in [-1,1]:
            u=(w/2-.19)*side
            D(p,x+cos(a)*u,y+sin(a)*u,1.78,.115,.39,2.55,black,a)
        D(p,x,y,.74,w-.23,.44,.085,stone,a,.017)
    if style!='door':D(p,x,y,.45,w,.31,.37,'ledgestone#806c5c',a)
    parapet=g.wall('parapet',A,B,H,H+1.04,'studStucco',cream,stone,.23,1,kind='parapet')
    D(parapet,x,y,4.7,w,.34,.08,black,a)
    return p
for q in [-1,1]:
    for i,(u,v) in enumerate([(-6.4,-3.8),(-3.8,-1.55),(-1.55,1.55),(1.55,4.1),(4.1,6.4)]):
        door=i==2
        x=(u+v)/2;y=q*9.48
        n='Storefront' if q<0 else 'Loading door'
        p=facade((u if q>0 else v,y),(v if q>0 else u,y),'door' if door else ('window' if q<0 else ''),n if door else 'store bay')
        if door:
            leaves=[]
            for sign in [-1,1]:
                doorpanel=g.block(n+' leaf',sign*1.04,y+.54*q,F,.07,1.06,2.75,black,'metalDoor','door',supports=p.name)
                leaves.append(doorpanel.name)
                D(doorpanel,1.04*sign,y+q*.54,1.62,.08,.98,2.47,steel if q>0 else 'glass#809ba3')
                D(doorpanel,.95*sign,y+.74*q,1.4,.06,.61,.05,steel)
            slot=72 if q<0 else 44
            g.slots.update({slot:leaves[0],slot+1:leaves[1]})
            g.groups[n]=leaves
            D(p,0,y+q*.76,3.21,4.35,1.73,.2,navy,bevel=.035)
            D(p,0,y+q*1.64,3.2,4.27,.04,.11,neon)
            g.light(0,y+q,2.98,'bb74ff',243,9,.06,p)
            if q<0:
                blade=g.block('blade',0,-9.49,H,4.36,.58,3.39,violet,'studStucco','wall',1)
                D(blade,0,-9.52,7.06,4.52,.74,.1,black)
                g.light(0,-10.46,4,'b954ff',182,7,.07,blade)
                g.label(blade,'TAPO BELL',0,-9.83,4.46,3.97,.54,letters)
                # Bell in a tilted, open arch. Raised clapper and crown.
                for a,b in zip(range(0,180,12),range(12,192,12)):
                    pts=[(.86*cos(t*pi/180),-9.83,5.64+.86*sin(t*pi/180)) for t in (a,b)]
                    g.rod(blade,*pts,.053,neon)
                g.rod(blade,(-.87,-9.9,5.29),(.87,-9.9,5.61),.09,letters)
                g.rod(blade,(0,-9.9,5.45),(-.12,-9.9,6.18),.64,letters,16,.31)
                g.rod(blade,(0,-9.9,5.12),(0,-9.9,5.29),.16,letters)
        if q>0 and i!=2:
            for z in range(9):D(p,x,y+.16,1.97+z*.09,1.54,.1,.052,steel)
    for i,(l,r) in enumerate([(-9.48,-6.4),(-6.4,-3.2),(-3.2,.35),(.35,2.15),(2.15,5.25),(5.25,9.48)]):
        x=q*6.37
        style='window' if i<2 or (q<0 and i==2) else ''
        if q<0 and i==4:style='pass'
        if q>0 and i==2:style='door'
        p=facade((x,r if q>0 else l),(x,l if q>0 else r),style,'Side entrance' if style=='door' else 'side',sill=.32)
        if style=='pass':
            g.mark('Drive-up window',x,3.7,.58)
            D(p,-6.65,3.7,.55,.69,2.72,.08,steel)
            D(p,-6.99,3.7,3.42,1.35,3.45,.16,navy)
            for i in range(19):
                v=2.32+i*.15
                D(p,-6.58+.042*sin(i*1.5),v,2.8,.055,.165,1.2+.16*cos(i/3),'canvas#86303a')
            D(p,-6.68,3.7,2.84,.06,.14,.96,paper)
            D(p,-6.68,3.7,2.99,.06,.69,.15,paper)
            g.light(-7,3.65,2.5,'ffae65',83,5,.08,p)
# Court and vinyl booths
def prop(n,x,y,w,d,t,m,b='woodPost',z=F,**kw):
    return g.block(n,x,y,z,w,d,t,m,b,'partition',inside=1,**kw)
for i in range(4):
    y=-7.09+1.3*i
    p=prop('banquet pedestal',-1.55,y,.43,.62,.73,black)
    D(p,-1.55,y,1.03,1.36,1.292,.09,oak,bevel=.03)
    D(p,-1.55,y,.95,1.3,1.27,.07,brass)
    for side in [-1,1]:
        x=-1.55+side*.93
        if side==1 and i in [1,2]:continue
        seat=prop('booth',x,y,.53,1.24,.43,walnut)
        D(seat,x,y,.74,.56,1.23,.15,vinyl,bevel=.057)
        D(seat,x+side*.23,y,1.02,.13,1.24,.65,vinyl,bevel=.045)
    for j in range(2):
        x=-1.87+j*.64
        g.rod(p,(x,y-.29,1.08),(x,y-.29,1.112),.152,paper,14)
        g.rod(p,(x,y-.29,1.11),(x,y-.29,1.16),.118,'paint#b6793b',14,.112)
        g.rod(p,(x,y-.29,1.16),(x,y-.29,1.19),.112,'paint#d6964b',14,.066)
        D(p,x+.206,y-.29,1.094,.067,.24,.017,steel,.23)
    g.rod(p,(-1.56,y+.19,1.075),(-1.56,y+.19,1.24),.051,violet,10,.071)
    g.rod(p,(-1.56,y+.19,1.24),(-1.56,y+.19,1.38),.036,paper)
    g.rod(p,(-1.56,y+.19,1.38),(-1.54,y+.19,1.48),.029,'paint#ff9f43!0.8',6,.001)
    g.light(-1.56,y+.19,1.5,'ff922e',1.7,2,.44,p,False)
    if i==2:
        D(p,-1.32,y+.37,1.11,.72,.41,.068,walnut,.18)
        for s in [-1,1]:D(p,-1.32+s*.17,y+.37+s*.03,1.15,.33,.37,.017,paper,.18)
throne=prop('high seat',-1.54,-2.14,1.23,.81,.5,walnut)
D(throne,-1.54,-2.15,.83,1.3,.8,.16,vinyl,bevel=.055)
D(throne,-1.54,-1.79,1.61,1.25,.21,2.1,vinyl,bevel=.07)
for i in range(-4,5):
    x=-1.54+.15*i
    D(throne,x,-1.92,2.41,.11,.055,.89-.11*abs(i),brass,bevel=.02)
for s in [-1,1]:D(throne,-1.54+.59*s,-2.15,1.04,.14,.9,.51,oak,bevel=.034)
for y in [-7.7,-5.2,-2.7]:
    p=prop('window table',-5.42,y,.2,.22,.75,steel)
    D(p,-5.42,y,1.04,1.26,1.02,.08,oak,bevel=.03)
    for s in [-1,1]:
        seat=prop('window bench',-5.44,y+.9*s,1.33,.54,.44,walnut)
        D(seat,-5.44,y+.95*s,.75,1.34,.56,.15,vinyl,bevel=.04)
        D(seat,-5.44,y+1.16*s,1.03,1.34,.13,.82,vinyl,bevel=.04)
# Restrooms face the clear aisle. Office and cold storage have independent openings.
def room(n,x0,y0,x1,y1,facing,m='drywall#dfd5ba'):
    for i,(a,b) in enumerate([((x0,y1),(x1,y1)),((x1,y1),(x1,y0)),((x1,y0),(x0,y0)),((x0,y0),(x0,y1))]):
        if abs(a[0])>6.18 and a[0]==b[0] or abs(a[1])>9.26 and a[1]==b[1]:continue
        p=g.bay(n if i==facing else n+' divider',a,b,F,H-F,m,'door' if i==facing else '',width=1.73,top=2.39,b='drywall',th=.13,back=m)
        p['inside']=1;p['panel']='partition'
    g.mark(n+' room',(x0+x1)/2,(y0+y1)/2,F)
for i in range(2):
    y=-8.87+i*2.69
    room('Lavatory '+str(i+1),3.44,y,6.23,y+2.65,3,tile)
    p=prop('cistern',5.93,y+.6,.37,.52,.88,white)
    g.rod(p,(5.5,y+.59,F),(5.5,y+.59,.69),.14,white,12,.3)
    D(p,5.67,y+2.22,1.08,1.04,.54,.15,white,bevel=.045)
    D(p,5.73,y+2.55,1.81,.91,.04,.95,steel)
room('Office',3.33,6.69,6.23,9.34,2)
p=prop('desk',5.76,8.15,.64,1.86,.76,oak)
D(p,5.67,8.11,1.31,.14,.7,.47,black)
D(p,5.58,8.11,1.31,.02,.63,.4,'paint#689899!0.015')
for i,n in enumerate(['Walk-in cooler','Freezer']):
    x=-6.26+2.64*i
    room(n,x,6.58,x+2.61,9.34,2,steel)
    p=prop('cold rack',x+1.32,8.98,2.21,.49,.21,steel)
    for j in range(4):
        D(p,x+1.32,8.98,.56+.5*j,2.2,.53,.06,steel)
        for k in range(4):D(p,x+.55+k*.51,8.98,.78+.5*j,.48,.4,.35,paper if i else white,bevel=.016)
# L counter, pass and suspended tally boards
for x,w in [(-4.06,4.38),(3.1,2.5)]:
    p=prop('counter',x,.59,w,.8,1,walnut,'studSiding')
    D(p,x,.56,1.3,w+.09,1,.095,'granite#524853',bevel=.03)
    for k in range(int(w/.108)):
        D(p,x-w/2+.067+k*.108,.181,.85,.055,.046,.81,oak)
    D(p,x,.166,.53,w,.04,.1,brass)
    D(p,x,.12,1.17,w,.04,.047,neon)
    for j in [-.48,.48]:
        D(p,x+j,.52,1.54,.44,.19,.38,black,bevel=.024)
        D(p,x+j,.41,1.57,.39,.04,.23,'paint#8bc6ce!0.026')
    for j in range(2):
        X=x+(j-.5)*w/2
        board=prop('rations',X,.63,w/2-.04,.14,.91,black,'metalSheet',z=2.51,supports=p.name)
        D(board,X,.54,2.97,w/2-.12,.04,.82,'paint#f7d7a9!0.015')
        for t in range(3):
            for r in range(2+j):
                for k in range(4):
                    u=X-w*.19+.32*r+.056*k;v=2.72+t*.25
                    D(board,u,.51,v,.023,.02,.16,vinyl)
                g.rod(board,(u-.21,.49,v-.07),(u+.05,.49,v+.07),.014,vinyl,5)
        for s in [-1,1]:D(board,X+s*w*.17,.61,3.46,.035,.035,.33,steel)
prop('return',-5.83,1.56,.81,1.18,1.04,steel)
for i,(x,y,col) in enumerate([(-3.61,-1.27,paper),(5.72,1.13,'paint#80854c'),(5.74,2.46,'paint#cb7141')]):
    p=prop('stock '+str(i),x,y,1.08,1.01,.16,wood)
    for j in range(5 if i==0 else 4):
        for k in [-1,1]:
            u=x+.27*k;h=.64+j*.438
            D(p,u,y,h,.525,.97,.426,col,bevel=.014)
            D(p,u,y-.49,h,.28,.022,.17,white)
            for r in range(5):D(p,u-.09+r*.04,y-.503,h,.012,.01,.09,black)
    for s in [-1,1]:D(p,x+s*.32,y-.51,1.46,.066,.055,2.11,vinyl)
    if i==0:g.groups['Cases']=[p.name]
# Stainless cook line, hood and pass. A separate, destructible rack carries the weight.
for i in range(3):
    y=2.12+i*1.59
    p=prop('prep line',-3.5,y,.93,1.54,.9,steel,'metalSheet')
    D(p,-3.5,y,1.21,1,1.58,.08,steel,bevel=.025)
    for j in range(4):
        D(p,-3.012,y, .44+.19*j,.05,1.42,.17,steel)
        D(p,-2.964,y,.47+.19*j,.04,.86,.023,black)
    for j in range(3):
        D(p,-3.51,y-.47+j*.47,1.29,.71,.4,.08,black,bevel=.02)
        for t in range(5):D(p,-3.75+.12*t,y-.47+j*.47,1.35,.04,.4,.032,steel)
    D(p,-3.48,y,3.15,1.41,1.58,.74,steel,bevel=.05)
    for j in range(10):D(p,-3.48,y-.72+j*.156,2.77,1.22,.067,.04,black)
    D(p,-2.86,y,2.74,.09,1.49,.04,warm)
p=prop('wash station',5.75,4.48,.92,2.44,.98,steel,'metalSheet')
for i in [-1,1]:
    D(p,5.73,4.48+.56*i,1.26,.79,1.02,.066,black,bevel=.032)
    g.rod(p,(6.1,4.48+.55*i,1.27),(6.1,4.48+.55*i,1.76),.036,steel)
    D(p,5.91,4.48+.55*i,1.75,.42,.05,.05,steel)
rack=prop('hoard',.95,5.25,4.51,1.48,.13,steel,'steelDeck',2.73,supports=p.name)
for i in range(7):
    for j in [-1,1]:D(rack,-.96+.63*i,5.25+j*.34,3.11,.6,.62,.48,paper if i%2 else wood,bevel=.02)
for i in [-1,1]:
    for j in [-1,1]:D(rack,.95+i*2.15,5.25+j*.68,3.18,.04,.04,.9,black)
g.rod(rack,(-1.26,5.83,2.79),(-2,6,2.17),.047,brass)
for i in range(22):g.rod(rack,(4,6.3,1.36+.095*i),(4+.037*(-1)**i,6.3,1.46+.095*i),.028,brass,6)
D(rack,4,6.3,1.35,.3,.08,.06,red)
g.groups['Overhead rack']=[rack.name]
for n,x,y in [('Dining aisle',0,-4.8),('Booth throne',-1.55,-2.14),('Ledger',-1.35,-4.12),('Porter',4.6,-1.5),('Stack',-3.5,-1.4),('Service pass',0,2),('Prep',1,5),('Chain',4,6.3),('Latch',-2,6)]:
    g.mark(n,x,y,F)
# Paved loop, curb noses and parking stripes
for u,v,l,r in [(-16,16,-21,-9.5),(-16,-6.4,-9.5,9.5),(6.4,16,-9.5,9.5),(-16,16,9.5,15)]:
    for a,b in span(u,v,5):
        for c,d in span(l,r,5):
            slab=g.rect('lot',(a+b)/2,(c+d)/2,.17 if d<=-9 else .13,b-a,d-c,.41,'concreteWorn#646365')
for i in range(8):
    x=-10.85+3.12*i
    D(slab,x,-17.77,.185,.102,5.44,.025,white)
    if i!=3:D(slab,x+1.56,-15.76,.24,1.71,.19,.14,stone,bevel=.046)
for s in [-1,1]:
    walk=g.rect('sidewalk',s*7.12,0,.265,1.44,19,.47,stone)
    for j in range(9):D(walk,s*7.12,-8+j*2,.27,1.41,.027,.012,black)
    for y in [-8,7]:
        p=g.block('bollard',s*7.53,y,.22,.15,.15,.91,brass,'steelColumn')
        D(p,s*7.53,y,1,.17,.17,.1,black)
g.rect('loading apron',0,10.32,F,4.1,1.69,.48,stone)
g.rect('front apron',0,-10.35,F,15.65,1.7,.45,stone)
p=g.sign(-12.9,-18,'TAPO BELL',letters,10.1,0,violet,'b163ff')
D(p,-12.9,-18,8.36,4.35,.52,.69,neon)
g.label(p,'DRIVE THRU',-12.9,-18.3,8.36,3.94,.44,black)
for x in [-14.9,14.9]:
    p=g.block('street light',x,-12,0,.18,.18,7.21,steel,'steelColumn')
    D(p,x,-12.61,7.2,.28,1.4,.17,steel)
    D(p,x,-13.08,7.08,.44,.85,.09,cool)
    g.light(x,-13,6.96,'ffe3c1',1150,18,0,p)
p=g.block('order speaker',-11.61,9.16,.11,.85,.53,1.58,navy,'metalSheet')
D(p,-11.6,9.16,2.1,2.12,.35,1.69,violet)
for i in range(3):
    D(p,-12.27+.67*i,9.355,2.11,.58,.05,1.47,letters)
    for j in range(6):D(p,-12.27+.67*i,9.394,1.62+.18*j,.47,.022,.058,walnut)
g.route((0,-21,.17),(0,-9.5,F),(0,-4.8,F),(0,2,F),(0,5,F),(0,10,.13))
g.route((9,-1.42,.19),(4.6,-1.42,F),(1.05,-1.42,F),(1.05,5,F),(4,6.2,F))
g.far=[((-6.4,-9.5,0),(6.4,9.5,4.7),cream),((-2.18,-9.8,3.6),(2.18,-9,7.1),violet),((-13.12,-18.2,0),(-12.68,-17.8,10),white),((-15.7,-18.3,9),(-10.1,-17.7,11.2),violet)]
sys.path.insert(0,str(here.parent/"strip-gate"))
from toll import gate
gate(g)
g.save()
