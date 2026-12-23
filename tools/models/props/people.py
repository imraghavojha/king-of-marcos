"""Bake a civilian wardrobe and short performances from the army owner's CC0 rig and kit.
ARMY_CACHE must point to the output of army/pack.mjs (parent of packed/).
Run from the project root with the army Python environment and tools/heavy.sh.
"""
import sys, json, gzip
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'characters/army'))
from rig import CACHE, Pose, LOCAL, PARENT, quat, euler, leg, arm, curl

dest = Path('src/client/stage')
atlas = np.array(Image.open('assets/built/characters/army/skin.webp').convert('RGB'))
pieces, binary = {}, bytearray()


def chunk(a):
    start = len(binary)
    binary.extend(a.tobytes())
    return start


def piece(name, skin):
    data = (CACHE/'packed'/(name+'.bin')).read_bytes()
    h = json.loads(data[:1024])
    count = h['vertexCount']
    end = 1024 + count * (48 if h['morph'] else 24)
    first, length = h['lods'][:2]
    used, back = np.unique(np.frombuffer(data, '<u2', length, end+first*2), return_inverse=True)
    v = np.frombuffer(data, 'u1', count*24, 1024).reshape(count,24)[used].copy()
    mat = v[:,22] & 31
    uv = v[:,8:12].copy().view('<f2').astype(float)
    rows, cols = atlas.shape[:2]
    # Reuse the 4 bytes for UVs as a fitted vertex swatch and material id.
    v[:,8:11] = atlas[((uv[:,1]+skin)*rows/8).astype(int).clip(0,rows-1),
                      (uv[:,0]*cols).astype(int).clip(0,cols-1)]
    eye = mat==16
    v[eye,8:11] = np.where(np.linalg.norm(uv[eye],axis=1)[:,None]<.46, [63,52,45], [189,178,158])
    v[:,11] = mat
    morph = np.zeros((len(v),3), np.int8)
    if h['morph']:
        m = np.frombuffer(data, '<u4', count*6, 1024+count*24).reshape(count,6)[used,5]
        for i in range(3):
            morph[:,i] = np.round((((m >> (10*i)) & 1023).astype(float)-511.5)/4).astype(np.int8)
    v[:,21:24] = morph.view('u1')
    pieces[name] = [chunk(v), len(v), chunk(back.astype('<u2')), length]


for h, skin in [(0,0),(4,3),(8,5),(11,2),(13,7),(14,7),(16,2),(18,1),(20,3)]:
    piece(f'head_{h:02}',skin)
for n in ('hair_short hair_cropped hair_receding hair_long over_hoodie arms_hoodie legs_hose '
          'hands_bare feet_shoes feet_boots over_apron hands_leather beard_full beard_short '
          'helmet_cap body_coatOfPlates arms_mail over_tabard body_gambeson arms_padded '
          'crest_feather helmet_crown body_plate arms_plate over_surcoat cloak').split():
    piece(n,0)


def key(clip,t):
    a = 2*np.pi*t
    breath = np.sin(a)
    p = Pose()
    lean, turn = 7 + 1.5*breath, breath*18
    stride = clip in ('walk','carry','run')
    sit = clip in ('sit','write','wrap','eat')
    if stride:
        p.root[1] = .88 - .032*np.cos(a*2)
        lean, turn = (18 if clip=='run' else 9), 4*np.cos(a)
    if sit: p.root[1], lean, turn = .54, 9+12*(clip!='sit'), 5*breath
    if clip=='hide': p.root[1],lean = .51, 49
    if clip=='vault': p.root[1],lean = .79, 34
    if clip=='work': lean, turn = 32+7*breath, 2
    if clip=='pull': lean, turn = 17-10*breath, -14
    p.spread('spine1', euler(0,lean*.47)).spread('chest',euler(0,lean*.53))
    p.spread('head',euler(turn, (10 if clip in ('read','wrap','write') else -lean*.7)))
    for s,sign in [('L',-1),('R',1)]:
        ankle = [.13*sign,.073,.04*sign]
        hand = [.247*sign,.935,-.14+.026*breath]
        if stride:
            legphase = a if sign>0 else a+np.pi
            swing = max(0,-np.sin(legphase))
            ankle = [.105*sign,.074+.19*swing,-.32*np.cos(legphase)]
            hand = [.25*sign,1.05+.08*breath*sign,-.15+.29*np.cos(legphase)]
        if sit:
            ankle = [.18*sign,.073,-.48+.085*sign]
            hand = [.23*sign,.75,-.43]
        if clip=='write': hand = [.18*sign+.05*breath,.855,-.58+.023*breath]
        if clip=='wrap': hand = [sign*(.17+.065*breath),.91+.08*breath,-.57]
        if clip=='eat' and sign>0: hand = [.076,1.1+.031*breath,-.36]
        if clip=='carry': hand = [.21*sign,1.06,-.39]
        if clip=='work': hand = [.15*sign,.85+.083*breath*sign,-.54]
        if clip=='read': hand = [.255*sign,1.31+.014*breath,-.43]
        if clip=='pull': hand = [.043*sign,1.32+.31*breath+.09*sign,-.4]
        if clip=='wave' and sign>0: hand = [.47+.16*breath,1.76,-.17]
        if clip=='hide': hand = [.153*sign,1.05,-.5]
        if clip=='vault':
            ankle = [.24*sign,.47+.13*sign,-.33*sign]
            hand = [.24*sign,.82,-.28]
        leg(p,s,ankle)
        arm(p,s,hand)
        curl(p,s,.6 if clip in ('work','pull','read') else .23)
    return np.r_[p.root, np.array([quat(x) for x in p.local()]).ravel()]


clips = {}
for name in 'wait walk run carry sit hide write wrap work eat read wave pull vault'.split():
    frames = np.array([key(name,i/12) for i in range(12)])
    clips[name] = chunk(np.round(frames*30000).astype('<i2'))
(dest/'company.bin.gz').write_bytes(gzip.compress(binary,mtime=0))
(dest/'company.json').write_text(json.dumps(dict(pieces=pieces, clips=clips, parents=PARENT,
    joints=LOCAL.round(5).tolist()),indent=1)+'\n')
