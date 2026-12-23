"""Bake our effects sprite sheet from projected turbulent densities. Python + numpy, Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image

size = 256
sheet = Image.new('RGBA',(4*size,4*size))
rng = np.random.default_rng(91873)
y,x = np.mgrid[-1:1:256j,-1:1:256j]
r = np.hypot(x,y)
angle = np.arctan2(y,x)


def noise(n,dim=2):
    a = rng.normal(size=(n,)*dim).astype('f')
    for axis,count in enumerate((256,256) if dim==2 else (48,256,256)):
        coord=np.linspace(0,n-1.001,count)
        idx=coord.astype(int)
        frac=(coord-idx).reshape([count if i==axis else 1 for i in range(dim)])
        a=np.take(a,idx,axis)*(1-frac)+np.take(a,idx+1,axis)*frac
    return a


def put(i,a,c=1):
    rgba = np.empty((*r.shape,4))
    rgba[:,:,:3] = np.asarray(c)[...,None] if np.ndim(c)==2 else c
    rgba[:,:,3] = a*np.clip(10*(1-r),0,1)
    sheet.paste(Image.fromarray((np.clip(rgba,0,1)*255).astype('uint8')),(i%4*size,i//4*size))


for i in range(4):
    # Front-to-back integration with incident light from the upper left.
    z=np.linspace(-1,1,48,dtype='f')[:,None,None]
    density=.68-np.sqrt(r**2+z*z)
    for n in (5,10,20,40,80,160):
        density += noise(n,3)*(.19*(n/5)**-.61)
    density=np.clip(density*1.4,0,.36)
    transmission=np.exp(-density.cumsum(axis=0))
    light=np.exp(-.21*density.cumsum(axis=1)-.09*density.cumsum(axis=2))
    shade=(density*transmission*light).sum(axis=0)
    put(i,1-transmission[-1],.44+.88*shade)
for i in (4,5):
    n=sum(noise(k)*.55*(k/6)**-.7 for k in (6,12,24,48,96,192))
    u = x + .19*n*(1-y)
    f=(.64-.42*(1-y)-np.hypot(u*.86,(y-.36)*.43)+.32*n)
    put(i,np.clip(f*5,0,1),np.stack([1+0*x,.17+1.4*f,2*f*f],axis=-1))
for i in (6,7):
    lobes=np.cos(angle*(5 if i==6 else 4)+.18*noise(9))
    edge=.24+.58*np.maximum(lobes,0)**7+.06*noise(24)+.022*noise(64)
    put(i,np.clip((edge-r)*9,0,1)+.35*np.exp(-r*4),np.stack([1+0*x,1-r*.83,1-r*1.72],axis=-1))
put(8,np.exp(-r*5.4))
put(9,np.clip(1.14-r*1.24,0,1)**.4)
put(10,np.exp(-np.square((r-.82)*26)))
put(11,np.exp(-np.square((r-.72+.017*noise(16))*10))*.55)
for i in (12,13,14,15):
    n=noise(16)*.09+noise(36)*.045+noise(128)*.035
    if i==12:
        a=np.clip((.29+n-r)*36,0,1)
        for _ in range(70):
            px,py=rng.normal(size=2)*.33
            a=np.maximum(a, np.hypot(x-px,y-py)<rng.uniform(.005,.044))
    elif i==13:
        a=np.clip((.66+n-r)*2,0,1)
    elif i==14:
        a=np.clip((.44+n-r)*9,0,1)+np.exp(-abs(np.sin(angle*7+4*n))*20)*(1-r)*.84
    else:
        a=np.clip((.37+n-r)*4,0,1)
    put(i,a)
sheet.save(Path(__file__).resolve().parents[3]/'src/client/combat/fx.png')
