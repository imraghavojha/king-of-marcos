"""Motel galleries, breezeways and stairs. The survey supplies the wing limits."""
from kit import *

def build(folder):
    g=Site(folder)
    brand=g.info['name']
    D=g.add
    z=.16
    name=folder.name.split('-')[1]
    wings,post,accent={
      'quinta':([(-43.1,-6.18,48.58,14.19),(-43.1,-18.15,-29.1,-6.18),(-53.55,-9,-43.1,.1),(31.2,-9,48.58,-6.18)],(-39,21),'paint#d39f47'),
      'quality':([(-39.7,-10.85,35.37,10.69),(35.37,-5.4,45.96,3.49)],(39,15),'paint#40746b'),
      'university':([(-35.8,16.9,.8,41.65),(14.4,-29.45,33.3,31.36),(-23.3,-48.08,33.3,-29.45),(2.1,38.9,13.5,51.9)],(17,43),'paint#586379')
    }[name]
    h=g.info['eave']/g.info['storeys']
    for index,(l,b,r,f) in enumerate(wings):
        main=index==0 or (name=='university' and index<3)
        n=max(2,round((r-l)/3.92))
        w=(r-l)/n
        floors=g.info['storeys'] if main else 1
        inset=2.07 if main else 0
        for s in range(floors):
            Z=z+s*h
            list(g.slab(l,b,r,f,Z,'carpet#8c735b' if s else tile,s,step=5))
            for side in [-1,1]:
                y=f-inset if side>0 else b+inset
                for j in range(n):
                    x=l+(j+.5)*w
                    openBay=j%4==1 or j==n-1
                    a,c=x-w*.5*side,x+w*.5*side
                    p=g.bay('Gallery door' if openBay else 'Room', (a,y),(c,y),Z,h-.14,cream,'door' if openBay else 'window',s,frame=white,sill=.78,top=2.27,width=1.87 if openBay else 2.05)
                    if not openBay:
                        D(p,x+w*.37,y+side*.13,Z+1.03,.82,.07,2.07,accent)
                        D(p,x+w*.29,y+side*.18,Z+1,.073,.041,.19,steel)
                        D(p,x-.21,y+side*.19,Z+.39,1.17,.36,.59,white)
                        for k in range(5):D(p,x-.21,y+side*.38,Z+.19+.09*k,1.02,.035,.051,black)
                    if main:
                        Y=y+inset*side
                        D(p,x,Y,Z+h-.13,w,.25,.39,accent)
                        D(p,x,Y,Z+h-.3,w,.28,.047,white)
                        if j%2==0:
                            g.block('pier',a,Y,Z,.18,.18,h-.13,cream,'concrete','column',s)
                            D(p,x,y+side*.26,Z+2.29,.18,.27,.36,warm)
                            if j%2==0:g.light(x,y+.56*side,Z+2.24,'ffbf7e',91,6,.031,p)
                        if s and j not in [0,n-1]:
                            rail=g.block('gallery rail',x,Y,Z,w,.049,1.06,black,'railing','rail',s)
                            # Thin collision rail, open pickets instead of a solid sheet.
                            rail.data.clear_geometry()
                            for v in [.15,.97]:D(rail,x,Y,Z+v,w,.065,.063,white)
                            for k in range(18):D(rail,x-w/2+(k+.5)*w/18,Y,Z+.57,.028,.033,.92,white)
                    if main and not openBay and j%2==0 and f-b>9:
                        bed=g.block('bed',x,y-3.35*side,Z,1.61,2.05,.36,wood,'woodPost','partition',s,inside=1)
                        D(bed,x,y-3.35*side,Z+.48,1.65,2.1,.26,white,bevel=.055)
                        D(bed,x,y-3.73*side,Z+.63,1.66,1.38,.062,accent)
                        D(bed,x,y-2.68*side,Z+.68,1.12,.48,.14,white,bevel=.06)
            for side in [-1,1]:
                X=l if side<0 else r
                for v,t in span(b+inset,f-inset,4):
                    g.bay('gable end',(X,v),(X,t),Z,h-.14,cream,'door' if abs((v+t-b-f)/2)<1.6 else '',s,top=2.32)
            if main and f-b>8:
                for j in range(3,n,4):
                    x=l+j*w
                    for a,c in [(b+inset,(b+f)/2-1.51),((b+f)/2+1.51,f-inset)]:
                        wall=g.wall('suite divider',(x,a),(x,c),Z,Z+h-.14,'drywall','drywall#e8d3ad',thickness=.14,storey=s,kind='partition');wall['inside']=1
                g.mark('Breezeway '+str(index)+' floor '+str(s+1),(l+r)/2,(b+f)/2,Z)
        top=z+floors*h
        list(g.slab(l,b,r,f,top,roof,floors,'roof',5))
        if main:
            for side in [-1,1]:
                y=f if side>0 else b
                for a,c in span(l,r,5):
                    p=g.rect('red tile brow',(a+c)/2,y-side*1.27,top+.48,c-a,3.77,.16,'clayTile#985640','roof',floors+1,'trussTile',0 if side==1 else pi,tilt=.25)
            if floors>1:
                for sign in [-1,1]:
                    x=l+1.36 if sign<0 else r-1.36
                    g.mark('Stair '+str(sign),x,f+5.77,z)
                    for j in range(17):
                        y=f+.165+.33*j
                        p=g.rect('tread',x,y,z+h*(17-j)/17,1.94,.33,h*(17-j)/17+.2,stone,'stair')
                        D(p,x,y+.165,z+h*(17-j)/17-.025,1.93,.041,.047,white)
                        if j%2==0:
                            for side in [-1,1]:
                                D(p,x+side*.95,y,z+h*(17-j)/17+.5,.05,.05,1,black)
                                g.rod(p,(x+side*.95,y,z+h*(17-j)/17+1),(x+side*.95,y+.66,z+h*(15-j)/17+1),.036,black)
        g.far.append(((l,b,0),(r,f,top),cream))
    for x in [-18,9] if name!='university' else [-9]:
        y=wings[0][3]+9
        pole=g.block('parking lamp',x,y,g.base,.16,.16,7.71,steel,'steelColumn')
        D(pole,x,y,7.11,.69,.54,.15,cool)
        g.light(x,y,6.93,'ffdea9',1120,18,.025,pole)
    g.sign(*post,brand,'paint#ffdc87!0.16',11.3,pi,accent)
    g.notes=['Survey wing extents with squared minor offsets. Exterior gallery room rhythms, room furnishings, brow pitch and signs are estimates. Open bays connect to the opposite gallery.']
    g.save()
