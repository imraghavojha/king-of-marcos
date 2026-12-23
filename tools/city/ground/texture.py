"""Bake CC0 scans into two BC7 texture arrays, colour/height and normal/roughness/AO."""
from pathlib import Path
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from buildings.textures import bc7, halve, linear, srgb
from scans import assets, acquire, cache

# Mid-tones in sRGB. Bring stone and cement to a near-neutral white balance.
tones = [(157,135,85),(108,79,48),(167,149,121),(91,70,52),(174,164,143),(82,81,78),
         (169,166,157),(157,101,76),(116,109,98),(158,145,129),(154,151,141),(120,132,106)]


def scan(i):
    def read(key):
        with Image.open(cache/(assets[i]+'_'+key+'.jpg')) as tile:
            assert tile.size==(1024,1024)
            return np.asarray(tile.convert('RGB'),dtype='f4')/255

    colour=read('Diffuse')
    shade=colour.mean(2,keepdims=True)
    # Keep real aggregate colour variation, remove broad baked-in casts.
    contrast=[1.04,1.05,1.1,1.12,1.05,1.28,1.22,1.04,1.0,1.23,1.12,1.05][i]
    colour=shade+(colour-shade)*(.4 if i in (5,6,9,10) else .87)
    colour=np.clip((colour-colour.mean((0,1)))*contrast+np.asarray(tones[i],'f4')/255,.153,.927)
    normal=read('nor_gl')[:,:,:2]
    arm=read('arm')
    h=read('Displacement')[:,:,0]
    lo,hi=np.percentile(h,[1,99])
    h=np.clip(.14+.72*(h-lo)/max(.035,hi-lo),0,1).astype('f4')
    a=np.dstack((linear(colour),h))
    b=np.dstack((normal,arm[:,:,1].clip(.37,.98),arm[:,:,0]))
    chains=[[],[]]
    for level in range(11):
        encoded=np.dstack((srgb(a[:,:,:3]),a[:,:,3]))
        for k,src in enumerate((encoded,b)):
            value=np.rint(src*255).clip(0,255).astype('u1')
            chains[k].append(bc7(value))
        if level<10: a,b=halve(a),halve(b)
    print(assets[i],flush=True)
    return chains


def bake(out):
    acquire()
    with ThreadPoolExecutor(max_workers=2) as pool:
        scans=list(pool.map(scan,range(len(assets))))
    for k,name in enumerate(['colour','relief']):
        (out/(name+'.bc7')).write_bytes(b''.join(chain[k][level] for level in range(11) for chain in scans))
    # Independent seamless macro fields. Water uses the first two channels
    # as slope maps. Coat wear and larger stains use the remaining octaves.
    rng=np.random.default_rng(9137)
    def noise(n):
        return nd.zoom(rng.normal(size=(n,n)),512/n,order=3,mode='grid-wrap',grid_mode=True)
    wave=noise(12)+noise(41)*.48+noise(127)*.19
    x,z=np.gradient(wave)
    stain=noise(6)*.52+noise(16)*.36+noise(53)*.28+noise(120)*.16+noise(512)*.115
    np.clip(np.dstack([x/x.std()*35,z/z.std()*35,noise(512)*42,stain*57])+128,0,255).astype('u1').tofile(out/'macro.bin')

if __name__=='__main__':
    bake(Path('assets/built/city/ground'))
