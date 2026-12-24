# Packs the harvested ground pictures as BC1 with mip levels, one file. Every machine with a desktop graphics chip reads BC1.
# python3 tools/lean/ground.py refs/perf/pass6/data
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
tiles = sorted(fs); size = Image.open(fs[tiles[0]]).size[0]; levels = []; s = size
while s >= 4: levels.append(s); s //= 2
out = [[] for _ in levels]
for k in tiles:
    im = Image.open(fs[k]).convert('RGB')
    for n, s in enumerate(levels): out[n].append(bc1(np.asarray(im if s == size else im.resize((s, s), Image.BOX))))
data = b''.join(b''.join(l) for l in out); open(d + '/ground.bc1', 'wb').write(data); json.dump({'size': size, 'levels': len(levels), 'tiles': tiles}, open(d + '/ground.json', 'w')); print(len(tiles), 'tiles', size, len(levels), 'levels', round(len(data) / 1e6, 1), 'MB')
