"""Run with Blender -b --factory-startup -P tools/models/weapons/build.py.
Dimensions in metres. Meshes grouped by animated part, then packed as indexed triangles.
"""
import bmesh
from mathutils import Vector
from math import sin, cos, tau
from pathlib import Path
import gzip
import random
import struct
import json

OUT = Path(__file__).resolve().parents[3] / 'src/client/combat'
dims = json.loads((OUT / 'sockets.json').read_text())
steel, blue, black, silver, wood, rubber, brass, amber, olive, red, ivory, glass = range(12)
palette = '6b7074 505962 2a2b30 aeb1af a25b32 3d4044 c9934d d7a55b 616441 b73524 d1c8ac 234651'.split()
rng = random.Random(113)
parts = {}
part = 'body'


def mesh(points, faces, material, bevel=0, smooth=False):
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in points]
    for f in faces:
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, clamp_overlap=True, affect='EDGES')
    bm.normal_update()
    target, indices = parts.setdefault(part, ({}, []))
    col = bytes.fromhex(palette[material])
    for f in bm.faces:
        wear = 0
        if bevel and material not in (rubber, black, wood) and max(abs(n) for n in f.normal) < .97:
            wear = rng.uniform(0, .37)
        face = []
        for vert in f.verts:
            x,y,z = vert.co
            a,b,c = vert.normal if smooth and abs(f.normal.y)<.5 else f.normal
            factor = (1 + .06*sin(x*630+z*572+y*172)) if material != wood else 1
            data = struct.pack('<3h3b4B', round(x*20000), round(z*20000), round(-y*20000),
                               round(a*127), round(c*127), round(-b*127),
                               *(min(255,round(i*factor+(178-i)*wear)) for i in col), material)
            face.append(target.setdefault(data,len(target)))
        for i in range(2,len(face)):
            indices.extend((face[0],face[i-1],face[i]))
    bm.free()


def skin(rings, mat, bevel=0, smooth=False):
    n = len(rings[0])
    size = n*len(rings)
    faces = [list(range(n)),list(range(size-n,size))]
    for start in range(0,size-n,n):
        for i in range(n):
            j,k = start+i,start+(i+1)%n
            faces.append((j,k,k+n,j+n))
    mesh(sum(rings,[]),faces,mat,bevel,smooth)


def profile(coords,w,mat,x=0,b=.001):
    skin([[(u,y,z) for y,z in coords] for u in (x-w/2,x+w/2)],mat,b)


def box(y,z,l,h,w,mat=blue,x=0,b=.0015):
    profile([(y-l/2,z-h/2),(y+l/2,z-h/2),(y+l/2,z+h/2),(y-l/2,z+h/2)],w,mat,x,min(b,min(w,l,h)*.22))


def rod(p,q,r,m=steel,n=12,t=None):
    d = (Vector(q)-Vector(p)).normalized()
    u = d.orthogonal().normalized()
    v = d.cross(u)
    skin([[Vector(e)+(u*cos(i*tau/n)+v*sin(i*tau/n))*s for i in range(n)] for e,s in [(p,r),(q,t if t is not None else r)]],m,smooth=abs(d.y)>.99)


def tube(a,b,z,r,m=blue,x=0,n=16,t=None):
    rod((x,a,z),(x,b,z),r,m,n,t)


def pin(y,z,w,r=.004):
    rod((-w,y,z),(w,y,z),r,steel)
    box(y,z,r*1.25,.00085,w*2+.0002,black,b=0)


def grip(m):
    profile([(-.023,.049),(.026,.042),(.009,-.048),(-.008,-.061),(-.04,-.055)],.031,m,b=.004)
    for i in range(10):
        box(-.012+i*.0018,-.045+i*.007,.033,.002,.032,black if m!=wood else steel,b=.00045)
    pin(-.022,-.044,.017,.003)
    profile([(.01,-.004),(.059,-.004),(.072,.006),(.074,.034),(.068,.034),(.065,.01),(.057,.003),(.012,.003)],.012,blue)
    for side in (-1,1):
        box(.004,.027,.021,.008,.002,steel,side*.017)
    pin(.001,.028,.019,.003)
    profile([(.032,.036),(.045,.035),(.037,.02),(.04,.009),(.032,.013)],.009,silver)


def scope():
    z=H+.068
    for y in (-.018,.086):
        box(y,H+.035,.022,.059,.026)
        tube(y-.007,y+.007,z,.019,steel)
    tube(-.128,.124,z,.014)
    tube(-.142,-.077,z,.022,black)
    for i in range(7):
        tube(-.14+i*.006,-.137+i*.006,z,.023,steel)
    tube(-.143,-.142,z,.017,glass)
    tube(.124,.169,z,.014,blue,t=.032)
    tube(.169,.21,z,.032,black)
    tube(.21,.211,z,.027,glass)
    rod((0,.038,z),(0,.038,z+.029),.013)
    rod((0,.038,z),(.028,.038,z),.011)
    for i in range(16):
        a=i*tau/16
        box(.038+sin(a)*.013,z+.023,.0015,.011,.0015,silver,cos(a)*.013,b=0)


def barrel(start,r=.012,x=0):
    tube(start,L-.029,H,r,blue,x,24)
    tube(L-.029,L,H,r+.002,steel,x,24)
    tube(L,L+.0003,H,r*.76,black,x,24)
    box(L-.028,H+r+.006,.013,.014,.004,steel,x)
    box(L-.029,H+r+.013,.005,.004,.004,red,x)


def longgun():
    global part
    old = name in ('leverAction','pumpShotgun','doubleBarrel','huntingRifle','crossbow')
    m=wood if old else rubber
    if old or name=='autoShotgun':
        profile([(-.318,.009),(-.176,.031),(-.049,.015),(.012,.046),(.066,.042),(.045,.006),
                 (.01,-.02),(-.035,-.017),(-.105,-.028),(-.32,-.092)],.044,m,b=.006)
        box(-.322,-.041,.013,.105,.047,rubber)
        profile([(.01,-.014),(.067,-.014),(.087,-.004),(.092,.02),(.085,.02),(.081,.002),(.064,-.008),(.011,-.008)],.014,blue)
        box(.052,.004,.008,.026,.01,silver)
    else:
        grip(m)
        tube(-.302,-.04,H-.005,.019,steel)
        profile([(-.308,H+.01),(-.106,H+.01),(-.126,H-.03),(-.265,H-.093),(-.303,H-.118)],.05,rubber,b=.004)
        box(-.309,H-.051,.019,.145,.054,black)
        for i in range(12):
            box(-.32,H-.11+i*.011,.004,.004,.049,steel,b=0)
        pin(-.271,H-.07,.026)
    box(.068,H-.015,.245,.067,.051 if not old else .044,blue,b=.005)
    box(.071,H+.014,.227,.017,.038,steel)
    box(.074,H,.107,.023,.003,black,.026)
    for side in (-1,1):
        box(.051,H-.018,.164,.004,.002,steel,.026*side)
        box(.011,H-.023,.037,.008,.004,black,.026*side)
        pin(.013,H-.023,.03,.0035)
        if not old:
            for j in range(6):
                box(.13+j*.007,H-.011,.004,.031,.002,black,.026*side,b=.0003)
    box(-.03,H+.022,.015,.008,.057,steel)
    for y in (-.029,.013,.145,.174):
        pin(y,H-.027,.027,.003)
    if name=='crossbow':
        box(.32,.044,.65,.052,.05,wood)
        for side in (-1,1):
            rod((0,.59,.058),(side*.245,.56,.058),.021,blue,t=.013)
            rod((side*.245,.56,.058),(side*.423,.425,.059),.013,steel,t=.006)
            rod((side*.423,.425,.059),(0,.037,.082),.002,ivory)
            box(.381,.07,.53,.011,.009,steel,.014*side)
        part='bolt'
        tube(.043,L,H,.005,wood)
        tube(L-.029,L,H,.009,silver,t=.0003)
        box(.094,H+.008,.081,.015,.002,red)
        return
    if name in ('huntingRifle','battleRifle','fiftyCal'):
        scope()
    else:
        for side in (-1,1):
            box(-.036,H+.029,.022,.016,.009,blue,side*.013)
        box(-.036,H+.024,.02,.004,.032)
    if name=='doubleBarrel':
        part='break'
        for x in (-.013,.013):
            barrel(.116,.0125,x)
        box(.325,H-.027,.281,.036,.052,wood,b=.007)
        box(.466,H+.01,.656,.006,.008)
        return
    barrel(.157,.027 if name=='grenadeLauncher' else .016 if name=='fiftyCal' else .012)
    if name in ('leverAction','autoShotgun','pumpShotgun'):
        tube(.13,L-.07,H-.031,.013)
        tube(L-.1,L-.069,H-.031,.015,steel)
        box(L-.128,H-.015,.026,.028,.019)
    if name=='leverAction':
        part='lever'
        for a,b in zip([(.09,0),(.067,-.039),(-.055,-.044),(-.077,-.019)],[ (.067,-.039),(-.055,-.044),(-.077,-.019),(.04,-.012)]):
            rod((0,*a),(0,*b),.005,steel)
        part='body'
    if name in ('carbine','battleRifle','fiftyCal','beltFed'):
        for i in range(29):
            box(-.03+i*.015,H+.026,.01,.008,.024,steel,b=.0007)
        if name=='carbine':
            box(.017,H+.036,.07,.013,.039)
            for x in (-.015,.015):
                box(.016,H+.054,.018,.038,.006,blue,x)
            box(.016,H+.073,.018,.006,.033)
        if name in ('fiftyCal','beltFed'):
            for s in (-1,1):
                rod((s*.017,.479,H-.005),(s*.074,.706,H-.056),.009,steel)
                box(.707,H-.056,.036,.017,.025,rubber,s*.074)
        if name=='fiftyCal':
            box(L-.053,H,.1,.059,.075,steel,b=.004)
            for i in range(3):
                box(L-.027-i*.027,H,.014,.041,.076,black)
        part='magazinePart'
        if name=='beltFed':
            box(.107,-.023,.136,.15,.115,olive,b=.008)
            part='belt'
            for i in range(11):
                a=i*.176
                x,z=-.022-.065*sin(a),H-.058*(1-cos(a))
                tube(.036,.095,z,.0065,brass,x)
                tube(.095,.115,z,.005,amber,x,t=.0004)
                tube(.06,.078,z,.008,black,x)
        else:
            profile([(.085,.051),(.168,.048),(.178,-.055),(.207,-.117),(.131,-.142),(.097,-.065)],.032,steel,b=.004)
            for i in range(4):
                box(.106+i*.016,-.008,.005,.091,.034,blue,b=.001)
            box(.17,-.131,.086,.011,.038,rubber)
        part='body'
    if name=='huntingRifle':
        profile([(.14,.015),(.41,.017),(.448,.045),(.399,.058),(.15,.049)],.043,wood,b=.004)
        pin(.378,.032,.024,.003)
    if name=='pumpShotgun':
        part='pump'
        for side in (-1,1):
            box(.215,H-.029,.202,.008,.006,steel,side*.014)
    length=.204 if old else .24
    box(S,A,length,.047,.05,m,b=.008)
    if name in ('pumpShotgun','leverAction','autoShotgun'):
        part='shell'
        tube(.09,.146,-.01,.009,red if name!='leverAction' else brass)
        tube(.084,.093,-.01,.01,brass)
        part='pump' if name=='pumpShotgun' else 'body'
    if not old or name=='pumpShotgun':
        for i in range(14):
            y=S-length*.42+i*length*.064
            box(y,A,.005,.05,.053,steel if m==wood else black,b=.001)
    if not old:
        box(S,H+.01,length,.03,.045,blue)
        for i in range(10):
            box(S-.091+i*.02,H+.011,.014,.011,.046,black)
    part='bolt'
    box(.078,H,.079,.019,.006,silver,.026)
    rod((.023,.043,H),(.059,.039,H-.012),.006,steel)
    rod((.052,.039,H-.01),(.068,.039,H-.016),.011,blue)


def handgun():
    global part
    rev=name=='revolver'
    grip(wood if rev else rubber)
    profile([(-.032,.058),(.126,.058),(.126,.038),(.088,.036),(.066,.028),(-.018,.028),(-.036,.035)],.033,blue,b=.003)
    for y in (-.019,.01,.061):
        pin(y,.043,.018,.002)
    box(.009,.051,.036,.004,.039,steel)
    for i in range(4):
        box(.089+.009*i,.036,.006,.006,.027,black)
    if rev:
        barrel(.085,.012)
        box(.149,H-.014,.145,.019,.018,steel)
        box(-.004,.068,.033,.056,.034)
        box(-.019,.095,.038,.013,.008,steel)
        part='cylinder'
        tube(.014,.083,H-.011,.024,steel)
        for i in range(6):
            x,z=.016*cos(i*tau/6),H-.011+.016*sin(i*tau/6)
            tube(.013,.084,z,.006,brass,x)
            tube(.034,.077,z,.009,blue,x*.97)
    else:
        part='magazinePart'
        box(-.014,-.058,.05,.011,.034,black)
        box(0,-.009,.027,.095,.019,steel)
        part='slide'
        box(.055,H,.194,.034,.034,blue,b=.003)
        tube(.125,L,H,.011,steel)
        tube(L,L+.0003,H,.007,black)
        box(.046,H+.005,.04,.019,.036,steel)
        for i in range(10):
            box(-.034+i*.0039,H,.0019,.027,.035,black,b=.0003)
        for x in (-.011,.011):
            box(-.031,H+.019,.012,.007,.008,steel,x)
            box(-.038,H+.019,.002,.003,.003,ivory,x)
        box(.133,H+.02,.011,.007,.004,red)


def prop():
    if name=='knife':
        box(0,0,.129,.03,.021,wood,b=.005)
        for y in (-.046,0,.046):
            pin(y,0,.011,.0035)
        profile([(.06,.019),(L,.019),(.176,-.009),(.145,-.018),(.06,-.021)],.004,silver)
        profile([(.06,-.016),(.144,-.014),(.176,-.006),(L,.019),(.176,-.01),(.145,-.02),(.06,-.022)],.0045,ivory,b=0)
    elif name=='poleaxe':
        tube(-.532,L,0,.019,wood)
        tube(L-.315,L,0,.024,steel)
        tube(L-.142,L,0,.03,silver,t=.001)
        profile([(1.12,0),(1.204,.098),(1.182,.186),(1.302,.161),(1.33,.097),(1.285,0),(1.236,-.164),(1.18,-.081)],.026,steel,b=.004)
        profile([(1.182,.186),(1.302,.161),(1.33,.097),(1.295,.14),(1.202,.165)],.027,silver)
        for i in range(17):
            tube(-.121+i*.016,-.108+i*.016,0,.021,rubber)
    elif name=='grenade':
        for i in range(7):
            z=(i-3)*.012
            radius=.035-.00125*(i-3)**2
            rod((0,0,z),(0,0,z+.012),radius-.003,black,12)
            for j in range(12):
                a=j*tau/12
                skin([[(r*cos(a+b),r*sin(a+b),h) for r,b in [(radius,-.235),(radius,.235),(radius-.004,.235),(radius-.004,-.235)]]
                      for h in (z,z+.011)],olive,.0006)
        box(.012,.049,.062,.012,.015,steel)
        box(.039,.015,.007,.076,.015,steel)
        for i in range(18):
            a,b=i*tau/18,(i+1)*tau/18
            rod((.012,-.022+cos(a)*.017,.048+sin(a)*.017),(.012,-.022+cos(b)*.017,.048+sin(b)*.017),.0016,silver,6)
    elif name=='propane':
        for z,q,r,t in [(-.512,-.47,.106,.15),(-.47,-.139,.15,.15),(-.139,-.085,.15,.071),(-.085,-.026,.022,.022),(-.533,-.5,.108,.108)]:
            rod((0,0,z),(0,0,q),r,ivory if r!=.022 else brass,32,t)
        for s in (-1,1):
            box(0,-.048,.056,.106,.009,ivory,.082*s)
        rod((-.085,0,0),(.085,0,0),.012,ivory)
        rod((0,0,-.308),(0,0,-.27),.152,red,32)
    else:
        if name=='dynamite':
            for x,z in [(-.018,0),(.018,0),(0,.03)]:
                tube(-.105,.105,z,.018,red,x)
            for y in (-.074,.054):
                tube(y,y+.022,.01,.041,black)
        else:
            tube(-.412,.131,-.028,.004,wood)
            tube(-.064,.19,0,.03,red)
            tube(.19,.255,0,.041,blue,t=.001)
            for i in range(6):
                tube(-.05+i*.039,-.042+i*.039,0,.031,amber)
        rod((0,.093,.011),(0,.158,.057),.003,black)


data = bytearray()
for name,(L,H,S,A) in dims.items():
    parts.clear()
    part='body'
    if name in ('pistol','revolver'):
        handgun()
    elif name in ('knife','poleaxe','grenade','dynamite','propane','firework'):
        prop()
    else:
        longgun()
    for key,(verts,indices) in parts.items():
        data.extend(struct.pack('<24s16sII',name.encode(),key.encode(),len(verts),len(indices)))
        data.extend(b''.join(verts))
        data.extend(struct.pack(f'<{len(indices)}H',*indices))
    print(name,sum(len(i)//3 for v,i in parts.values()))
(OUT/'models.bin').write_bytes(gzip.compress(data,mtime=0))
