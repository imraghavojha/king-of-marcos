"""Sewell's two bridges, coping, seating, stage and temporary army works."""
from kit import *
from business import ring_slab

def landscape(g):
    def pos(x,z,y):return g.local(x,z,y)
    def add(p,x,z,y,w,d,t,m,a=0,bevel=0):
        g.add(p,*pos(x,z,y),w,d,t,m,a-g.info['yaw'],bevel)
    def deck(n,x,z,y,w,d,t,m=stone,k='floor',a=0,**kw):
        return g.rect(n,*pos(x,z,y),w,d,t,m,k,a=a-g.info['yaw'],**kw)
    def line(n,A,B,height,width,m=stone,kind='wall',build='concrete',**kw):
        x,z,h=A;u,v,j=B
        return g.block(n,*pos((x+u)/2,(z+v)/2,(h+j)/2),hypot(u-x,v-z),width,height,m,build,kind,a=atan2(z-v,u-x)-g.info['yaw'],**kw)
    data=lambda key:json.loads((ROOT/'data/geo'/key).read_text())
    roads=data('roads.json')['roads']
    for road in roads:
        if road['id'] not in ['w30881899','w30881904']:continue
        pts=road['points']
        g.mark('Bridge '+road['id'],*pos(pts[0][0],pts[0][2],pts[0][1]))
        g.route(*(pos(x,z,h) for x,h,z in pts))
        for i,((x,y,z),(u,h,v)) in enumerate(zip(pts,pts[1:])):
            a=atan2(z-v,u-x)
            L=hypot(u-x,v-z)
            for q in [-1,1]:
                cosA,sinA=cos(a),sin(a)
                def pt(t,dy,r=1.14):
                    return (x+(u-x)*t+q*r*sinA,z+(v-z)*t+q*r*cosA,y+(h-y)*t+dy)
                rail='paint#774945'
                p=line('bridge pickets',pt(0,0),pt(1,0),1.09,.059,rail,'rail','railing')
                p.data.clear_geometry()
                for k in range(8):
                    t=k/8
                    add(p,*pt(t,.55),.039,.042,1.14,rail,a)
                for ht,r,w,m in [(.98,1.14,.059,rail),(.74,1.055,.039,steel),(.11,1.14,.043,rail),(-.17,1.06,.18,stone)]:
                    g.rod(p,pos(*pt(-.021,ht,r)),pos(*pt(1.021,ht,r)),w,m,8)
                if i==4 and q==1:
                    for side in [1,-1]:
                        add(p,*pt(.5,.7),1.19,.066,.67,'paint#7c303a',a)
                        for j,text in enumerate(['PLEESE','NO JUMPING','FROM BRIDGE']):
                            g.label(p,text,*pos(*pt(.5,.899-j*.199,1.14+.051*side)),.6 if j==0 else 1.037,.135,white,a+(pi if side==1 else 0))
    # Survey bank polygon. The edge follows the slotted concrete, including the abrupt elbow.
    ring=next(p for p in data('water.json')['polygons'] if p['id']=='r5423170')['polygon'][0]
    for a,b in zip(ring,ring[1:]+ring[:1]):
        if any(not (390<x<490 and 80<z<222) for x,z in (a,b)):continue
        if math.dist(a,b)>34:continue
        for l,r in span(0,1,4.45/math.dist(a,b)):
            x,z=[u+(v-u)*(l+r)/2 for u,v in zip(a,b)]
            angle=atan2(a[1]-b[1],b[0]-a[0])
            L=math.dist(a,b)*(r-l)
            p=g.block('bank',*pos(x,z,-44.21),L+.026,1.21,2.65,'concreteWorn#c3b9a3','concrete','wall',a=angle-g.info['yaw'])
            add(p,x,z,-42.23,L,1.24,.24,'concreteWorn#737451',angle)
            add(p,x,z,-41.6,L,1.29,.13,'ashlar#d1bea1',angle)
    for x,z,a,count in [(436.7,164.4,-1.201,4),(445,143.13,.461,3),(421.59,163.55,-1.18,3),(461.47,109.14,1.39,4)]:
        for j in range(count):
            # step toward water
            u=x+sin(a)*(.46*j);v=z+cos(a)*(.46*j)
            deck('river step',u,v,-41.34-.18*j,7.83,.49,1.53,'ashlar#cfbea4','stair',a)
        g.mark('Steps '+str(z),*pos(x,z,-41.34))
    # Apron and stage on the mapped pink plaza. Omit slivers under the bridge approaches.
    plaza=next(p for p in data('landuse.json') if p['id']=='w1441552073')
    ring_slab(g,[pos(x,z,-41.42)[:2] for x,z in plaza['polygon'][0]],-41.42-g.info['origin'][1],.67,'tileFloor#bc8074','floor',0)
    for j in range(4):
        x=452+j*2.36
        p=deck('platform',x,169,-40.82,2.36,5.76,.66,'planks#91654e',b='woodFloor')
        add(p,x,171.74,-41.13,2.34,.18,.59,wood)
        if j in [0,3]:
            for v in [166.32,171.67]:
                add(p,x,v,-39.45,.12,.12,3.78,steel)
                add(p,x,v,-37.54,.41,.39,.16,warm)
                g.light(*pos(x,v,-37.75),'ffdaa0',182,8,.02,p)
        add(p,x,169,-37.61,2.36,5.95,.14,'canvas#c3b399')
    for v in [165.41,172.59]:
        for j in [-1,0,1]:
            deck('stage step',455.54+3.12*j,v,-41.12,3.12,1.46,.61,stone,'stair')
    g.mark('Stage',*pos(455.54,169,-40.82))
    g.route(pos(455.54,163.8,-41.42),pos(455.54,169,-40.82),pos(455.54,174.1,-41.42))
    for j,(x,z,h) in enumerate([(446,106,-41.21),(439,101,-41.16),(489,128,-41.165),(480,140,-41.19),(467,163,-41.42),(411,151,-40.11),(410,147,-39.95)]):
        p=line('picnic table',(x-.98,z,h),(x+.98,z,h),.78,.73,wood,'partition','woodPost')
        p.data.clear_geometry()
        for q in [-1,1]:
            add(p,x,z+.78*q,h+.48,2.09,.29,.095,wood,bevel=.018)
            for s in [-1,1]:
                g.rod(p,pos(x+.68*s,z+q*.68,h-.12),pos(x+.68*s,z-q*.27,h+.73),.064,steel)
        for k in [-1,0,1]:add(p,x,z+k*.24,h+.78,2.15,.227,.1,wood,bevel=.015)
        if j%2==0:
            add(p,x+2.17,z,h+.32,.11,.11,1.15,steel)
            add(p,x+2.17,z,h+.92,.75,.54,.32,black)
            for t in range(12):add(p,x+1.85+t*.057,z,h+1.09,.022,.53,.034,steel)
        g.mark('Tables '+str(j+1),*pos(x,z,h))
    # Two adjacent sand courts on w1441552069.
    for q in [-1,1]:
        a=-.306;x=380+6.95*q*cos(a);z=157.45-6.95*q*sin(a)
        def point(u,v,h):return x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a),h
        for l,r in span(-6.98,6.98,4):
            for low,high in span(-9.69,9.69,4):
                p=deck('sand court',*point((l+r)/2,(low+high)/2,-39.29),r-l,high-low,.67,'concreteWorn#d2bb8b',a=a)
        for side in [-1,1]:
            add(p,*point(4.49*side,0,-39.27),.069,17.98,.027,white,a)
            add(p,*point(0,8.99*side,-39.27),9,.072,.027,white,a)
            g.rod(p,pos(*point(5*side,0,-39.77)),pos(*point(5*side,0,-36.58)),.073,navy)
        for i in range(10):add(p,*point(0,0,-36.92-.098*i),9.95,.015,.016,black if i else white,a)
        for i in range(84):add(p,*point((i-41.5)*.118,0,-37.36),.014,.014,.94,black,a)
        g.mark('Court '+str(q),*pos(x,z,-39.29))
    # Three independent crib sections. Each severed stringer frees the dock and steel sheet above it.
    for j in range(3):
        x=420.3+4.6*j
        anchor=line('bleacher crib',(x-2.29,155.63,-43.73),(x+2.29,155.63,-43.73),2.42,.42,'rust#80624c','column','steelColumn')
        g.groups['Stage '+str(j+1)]=[anchor.name]
        anchor['set']='span-'+str(j+1)
        for row in range(6):
            add(anchor,x,155.44-.23*row,-42.91+.312*row,4.58,.55,.145,steel)
            for q in [-1,1]:
                g.rod(anchor,pos(x+q*1.79,155.66,-43.51),pos(x+q*1.79,154.13,-41.28),.095,black)
        for t in [-1,1]:
            X=x+t*1.15
            plate=line('road plate',(X-1.13,155.93,-43.87),(X+1.13,155.93,-43.87),2.52,.17,'rust#694539','wall','metalSheet',supports=anchor.name)
            plate['set']=anchor['set']
            for dx in [-.94,0,.94]:add(plate,X+dx,156.04,-42.54,.061,.12,2.69,steel)
            for k in range(4):add(plate,X,155.99,-43.22+k*.54,2.23,.16,.092,black)
            raft=deck('salvaged dock',X,158.39,-41.43,2.30,4.21,.29,'planks#856b52',b='woodFloor',supports=plate.name)
            raft['set']=anchor['set']
            for u in [-.84,.84]:
                g.rod(raft,pos(X+u,156.38,-42),pos(X+u,160.36,-42),.37,'paint#426271',12)
                for k in [157.11,159.64]:g.rod(raft,pos(X+u,k,-42),pos(X+u,k+.114,-42),.399,steel,12)
            for u in [-.9,.9]:add(raft,X+u,158.39,-41.416,.075,4.2,.035,steel)
            for k in [-1.83,1.83]:add(raft,X,158.39+k,-41.39,2.19,.095,.062,brass)
        g.mark('Crib '+str(j+1),*pos(x,155.63,-41.53))
    for x in [416.89,433.15]:
        deck('ramp',x,158.39,-41.42,2.35,4.21,.42,steel,b='steelDeck',set='ramps')
    g.mark('Pontoon',*pos(425,158.39,-41.43))
    g.route(pos(416.21,158.39,-41.42),pos(433.89,158.39,-41.42))
    g.notes+=['The bridge chords and coping follow the map. Stage, furniture and pontoon are staged. Damage the three crib panels independently. Each supports the two steel plates and two floats above it. Water drawdown remains a mission and terrain event.']
