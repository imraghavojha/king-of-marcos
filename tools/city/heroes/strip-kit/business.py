"""Frontage businesses. Shells follow survey rings, fitted interiors are invented."""
from kit import *
from mathutils.geometry import tessellate_polygon

shop={
 'burger':('IN-N-OUT BIRGER','paint#dd352e!0.12',white,'ff4531',(-14,17)),
 'chicken':('Chick-fil-E','paint#c62c35!0.1','brickRed#934c3b','f44338',(11,21)),
 'coffee':("SHIPLEY'S DONOTS",'paint#f36831!0.14','brickTan#bd9376','ff9831',(-11,14)),
 'drive':('SONIK','paint#f6c64a!0.12','seamMetal#ced2d1','ffb934',(-9,18)),
 'exxen':('Exxen','paint#e53432!0.11',cream,'ff6050',(-12,19)),
 'stripes':('7-ELevan'.upper(),'paint#39a973!0.12','brickTan#bf946e','79ff9d',(-16,19)),
}
def ring_slab(g,ring,z,t,m,k,s):
    # Triangular prisms retain the street corners and service projections.
    vs=[Vector((*pt,0)) for pt in ring]
    for tri in tessellate_polygon([vs]):
        xy=[vs[i] if isinstance(i,int) else i for i in tri]
        if (xy[1]-xy[0]).cross(xy[2]-xy[0]).z<0:xy.reverse()
        lo,hi=[[f(v[i] for v in xy) for i in range(2)] for f in (min,max)]
        cx,cy=[(l+h)/2 for l,h in zip(lo,hi)]
        pts=[(v.x-cx,v.y-cy,h) for h in [-t/2,t/2] for v in xy]
        mesh=bpy.data.meshes.new('corner')
        mesh.from_pydata(pts,[],[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
        mesh.materials.append(g.material(m));mesh.materials.append(g.material('ceilingTile#e1e1d3'))
        mesh.polygons[0].material_index=1
        p=g._object(k,mesh,None)
        p.location=(cx,cy,z-t/2)
        p['panel']=k;p['build']='slab' if not s else 'steelDeck';p['storey']=s
        p['size']=[hi[0]-lo[0],hi[1]-lo[1],t]
        p['outline']=[u for v in pts[:3] for u in v[:2]]
def canopy(g,ring,color,gas):
    center=tuple(sum(v[i] for v in ring)/4 for i in range(2))
    i=max(range(4),key=lambda j:math.dist(ring[j],ring[(j+1)%4]))
    a,b=ring[i],ring[(i+1)%4]
    L=math.dist(a,b);w=math.dist(a,ring[i-1]);ang=atan2(b[1]-a[1],b[0]-a[0])
    def at(u,v):return (center[0]+u*cos(ang)-v*sin(ang),center[1]+u*sin(ang)+v*cos(ang))
    top=4.9 if gas else 3.12
    for l,r in span(-L/2,L/2,5.9):
        u=(l+r)/2;x,y=at(u,0)
        p=g.block('island post',x,y,g.base-.4,.29,.29,top-g.base,white,'steelColumn',a=ang)
        cap=g.rect('pump canopy',x,y,top,r-l,w,.49,white,'roof',1,'steelDeck',ang)
        for v in [-1,1]:
            g.add(cap,*at(u,v*w/2),top-.28,r-l,.063,.27,color,ang)
            g.add(cap,*at(u,v*w*.33),top-.52,1.7,.29,.055,cool,ang)
            g.add(p,*at(u+v*.95,0),.83,.84,.43,1.65,red if gas else black,ang,.03)
            for s in [-1,1]:
                g.add(p,*at(u+v*.95,s*.235),1.16,.71,.037,.79,black,ang)
                g.add(p,*at(u+v*.95,s*.26),1.34,.57,.02,.26,'paint#bbdabe!0.02',ang)
                for j in range(4):g.add(p,*at(u+v*.95+(j-1.5)*.135,s*.27),1,.11,.02,.075,brass,ang)
            if gas:
                for j in range(10):
                    def tube(i):return (*at(u+v*(1.32+.5*sin(i*pi/10)),0),1.27-i*.08)
                    g.rod(p,tube(j),tube(j+1),.027,black,5)
        g.add(p,x,y,.04,3.68,1.11,.27,stone,ang,.07)
        g.light(x,y,top-.68,'d5edff',355,9,.02,cap)
    g.mark('Canopy '+str(len(g.places)),*center)
def build(folder):
    g=Site(folder)
    code=folder.name[6:];brand,color,mat,light,post=shop[code]
    gas=code in ('exxen','stripes')
    ring=g.footprints[0];z=.144;h=g.info['eave']
    if code=='drive':
        ring=[(-3.25,13.34),(3.14,13.34),(3.14,-13.48),(-3.25,-13.48)]
        for x in [-5.53,5.51]:canopy(g,[(x-2.23,-17.4),(x+2.23,-17.4),(x+2.23,17.4),(x-2.23,17.4)],color,False)
    if len(g.footprints)>1:canopy(g,g.footprints[1],color,gas)
    if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(ring,ring[1:]+ring[:1]))>0:ring=ring[::-1]
    ring_slab(g,ring,z,z-g.base,tile,'floor',0)
    ring_slab(g,ring,h+.2,.2,roof,'roof',1)
    edges=list(zip(ring,ring[1:]+ring[:1]))
    door_edges=[max(range(len(edges)),key=lambda i:s*(edges[i][1][0]-edges[i][0][0])) for s in [1,-1]]
    for j,(A,B) in enumerate(edges):
        L=math.dist(A,B)
        a=atan2(B[1]-A[1],B[0]-A[0])
        count=max(1,round(L/3.28))
        for i in range(count):
            P,Q=[tuple(u+(v-u)*k/count for u,v in zip(A,B)) for k in [i,i+1]]
            x,y=[(u+v)/2 for u,v in zip(P,Q)]
            door=j in door_edges and i==count//2
            window=L/count>1.3 and (cos(a)>.12 or abs(cos(a))<.2 and i%3!=2)
            p=g.bay('Entrance' if door else 'bay',P,Q,z,h-z,mat,'door' if door else 'window' if window else '',sill=.58,top=h-.55)
            for t,d,H,m in [(h-.2,.31,.28,color),(h+.15,.38,.37,white),(h+.39,.44,.13,black)]:
                g.add(p,x,y,t,L/count,d,H,m,a)
            if door:
                g.rect('stoop',x-sin(a)*.84,y+cos(a)*.84,z,2.6,2,.59,stone,a=a)
                g.add(p,x-sin(a)*.87,y+cos(a)*.87,h-.34,3.61,2,.22,color,a,.04)
                g.light(x-sin(a)*1.23,y+cos(a)*1.23,h-.64,light,188,7,.065,p)
                if j==door_edges[0]:
                    g.add(p,x,y,h+.94,5.88,.36,1.43,white,a,.06)
                    g.label(p,brand,x-sin(a)*.22,y+cos(a)*.22,h+.98,5.39,.69,color,a+pi)
            if not door and i%2==0 and window:
                g.add(p,x,y,.43,L/count,.31,.51,'brickRed#9b4438' if code=='chicken' else 'ledgestone#9a8469',a)
        g.far.append(((min(A[0],B[0])-.1,min(A[1],B[1])-.1,0),(max(A[0],B[0])+.1,max(A[1],B[1])+.1,h+.28),mat))
    p=g.sign(*post,brand,color,12.9 if code=='burger' else 9.7,face=navy if code=='drive' else white,light=light)
    x,y=post
    if gas:
        g.add(p,x,y,7.29,3.85,.46,2.64,'paint#324774')
        for j in [0,1]:g.label(p,['2.89','3.09'][j],x,y-.27,7.81-j,2.86,.84,['paint#ff5349!0.12','paint#69ef88!0.12'][j])
    if code=='burger':
        for q in [-1,1]:
            g.rod(p,(x-3.1,y+.42*q,12.1),(x+2.76,y+.42*q,13.84),.12,'paint#ffc83c!0.12')
            g.rod(p,(x+1.74,y+.42*q,13.54),(x+3.4,y+.42*q,14.12),.48,'paint#ffc83c!0.12',6,.025)
    if code=='chicken':canopy(g,[(12,-7),(16,-7),(16,10),(12,10)],red,False)
    # Each shop has a pass behind its counter and a second way around the till.
    for j in range(3):
        x,y=([-1.91,j*2.7-3] if code=='drive' else [-5.8+j*2.38,0])
        w,d=(.87,2.59) if code=='drive' else (2.31,.87)
        p=g.block('till',x,y,z,w,d,1.01,wood,'studSiding','partition',inside=1)
        g.add(p,x,y,1.2,w+.11,d+.11,.092,steel,bevel=.03)
        g.add(p,x,y,1.47,.53,.26,.44,black,bevel=.022)
        g.add(p,x,y+.14,1.5,.46,.04,.23,'paint#95d8de!0.025')
        if code=='coffee':
            for k in range(6):g.rod(p,(x-.87+k*.29,y+.32,1.24),(x-.87+k*.29,y+.32,1.47),.068,white,10,.082)
        if not gas and code!='drive':
            for k in [0,1]:
                u,v=x+8.25,y+2.3+2.61*k
                if code=='chicken' and u>9:continue
                t=g.block('table',u,v,z,.29,.29,.75,steel,'woodPost','partition',inside=1)
                g.add(t,u,v,.93,1.38,.9,.08,oak,bevel=.03)
                for s in [-1,1]:
                    g.add(t,u,v+.81*s,.46,1.4,.47,.61,navy,bevel=.035)
                    g.add(t,u,v+1.01*s,.85,1.4,.12,.79,red,bevel=.04)
        if gas:
            u=3.54
            p=g.block('cold case',u,j*2.07-2,z,1.07,1.99,1.86,black,'metalSheet','partition',inside=1)
            for k in range(4):
                g.add(p,u-.51,j*2.07-2,.51+k*.4,.3,1.94,.045,steel)
                for l in range(9):
                    g.add(p,u-.54,j*2.07-2.84+l*.21,.69+k*.4,.23,.18,.26,[brass,red,white,navy][k])
    for j in [-1,1]:
        t=g.block('extract',j*1.8,1,h+.2,1.61,1.82,1.23,steel,'metalSheet','column',2)
        for k in range(9):g.add(t,j*1.8,1.94,h+.41+k*.09,1.39,.08,.04,black)
        g.add(t,j*1.8,1,h-.09,1.39,.34,.066,cool,inside=True)
        g.light(j*1.8,1,h-.3,'ffdaac',175,7,.02,t)
    g.mark('Dining or sales floor',1,2,z)
    g.mark('Till',-1,0,z)
    g.notes=['Survey footprint. Unseen elevations, interiors, sign height, lighting and equipment positions are estimated.']
    if code=='coffee':g.notes+=['The mapped doughnut shop is used for coffee service. The adjacent therapy tenant is not partitioned.']
    g.save()
