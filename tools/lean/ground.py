# Packs the harvested ground pictures as BC1 with mip levels, one file a tile. Every machine with a desktop graphics chip reads BC1.
# python3 tools/lean/ground.py <folder with ground_*.jpg> assets/built/lean/ground [far]
import json, re, struct, sys, glob
import numpy as np
from PIL import Image
d = sys.argv[1]; fs = {tuple(map(int, re.findall(r'-?\d+', f.split('ground')[-1]))): f for f in glob.glob(d + '/ground_*.jpg')}
def bc1(a):
    h, w, _ = a.shape; b = a.reshape(h // 4, 4, w // 4, 4, 3).transpose(0, 2, 1, 3, 4).reshape(-1, 16, 3).astype(np.float32)
    # Ends of the line through the colours of a block, pulled in a little, which halves the average error.
    m = b.mean(1, keepdims=True); c = b - m; axis = np.einsum('nij,nik->njk', c, c) @ np.ones(3, np.float32); axis = np.where(np.abs(axis).sum(1, keepdims=True) < 1e-3, 1, axis); axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    t = np.einsum('nij,nj->ni', c, axis); lo, hi = t.min(1), t.max(1); pad = (hi - lo) / 16
    q = lambda v: (np.clip(np.rint(v[:, 0] * 31 / 255), 0, 31).astype(np.uint32) << 11) | (np.clip(np.rint(v[:, 1] * 63 / 255), 0, 63).astype(np.uint32) << 5) | np.clip(np.rint(v[:, 2] * 31 / 255), 0, 31).astype(np.uint32)
    e0, e1 = q(m[:, 0] + axis * (hi - pad)[:, None]), q(m[:, 0] + axis * (lo + pad)[:, None]); swap = e0 < e1; e0, e1 = np.where(swap, e1, e0), np.where(swap, e0, e1)
    un = lambda e: np.stack([(e >> 11) * 255 / 31, ((e >> 5) & 63) * 255 / 63, (e & 31) * 255 / 31], 1).astype(np.float32); p0, p1 = un(e0), un(e1)
    pal = np.stack([p0, p1, (2 * p0 + p1) / 3, (p0 + 2 * p1) / 3], 1); i = ((b[:, :, None] - pal[:, None]) ** 2).sum(3).argmin(2).astype(np.uint32); i[e0 == e1] = 0
    bits = (i << (np.arange(16, dtype=np.uint32) * 2)).sum(1).astype(np.uint32); return np.stack([e0 | (e1 << 16), bits], 1).astype('<u4').tobytes()
# One file a tile, every level after the other, and a list of what there is.
import gzip, os
from concurrent.futures import ProcessPoolExecutor
out = sys.argv[2]; end = '.far' if 'far' in sys.argv[3:] else '.bc1'
def one(k):
    im = Image.open(fs[k]).convert('RGB'); size = im.size[0]; s = size; b = []
    while s >= 4: b.append(bc1(np.asarray(im if s == size else im.resize((s, s), Image.BOX)))); s //= 2
    open(f'{out}/{k[0]}_{k[1]}{end}', 'wb').write(gzip.compress(b''.join(b), 6)); return size, len(b)
if __name__ == '__main__':
    os.makedirs(out, exist_ok=True)
    with ProcessPoolExecutor(3) as pool: done = list(pool.map(one, sorted(fs)))
    have = lambda end: sorted(f[:-len(end)] for f in os.listdir(out) if f.endswith(end))
    json.dump({'fine': {'size': 1024, 'levels': 9, 'tiles': have('.bc1')}, 'far': {'size': 256, 'levels': 7, 'tiles': have('.far')}, 'streets': have('.streets')}, open(out + '/index.json', 'w')); print(len(done), 'tiles', done[0], round(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) / 1e6, 1), 'MB')
