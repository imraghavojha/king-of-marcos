"""A quick look at grown plants without the graphics chip: a small z-buffer in numpy, two seconds.
tools/geo/.venv/bin/python -I tools/models/vegetation/paint.py VEG_DIR CARDS_DIR OUT.png variant[:level] ...      variant: place in VARIANTS of grow.mjs"""
import gzip, json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image
veg, cards, out, *want = sys.argv[1:]
info = json.load(open(f'{veg}/plants.json')); body = gzip.open(f'{veg}/plants.bin').read(); at = 0; K = {}
for kind in ('bark', 'leaf'):
    n, m = info[kind]['vertices'], info[kind]['indices']; g = {}
    for name, dt, w in (('p', '<f4', 3), ('n', 'i1', 4), ('uv', '<u2', 2), ('d', 'u1', 4), ('r', '<f4', 1)):
        size = np.dtype(dt).itemsize * w * n; g[name] = np.frombuffer(body, dt, w * n, at).reshape(n, w); at += size
    g['i'] = np.frombuffer(body, '<u4', m, at); at += m * 4; K[kind] = g
text = (Path(__file__).parent / 'textures.py').read_text(); grade = {}
exec(text[text.index('FOLIAGE = {'):text.index('# (scan, target mean')], {}, grade); names = list(grade['FOLIAGE']); tex = {}
def picture(k):
    if k not in tex:
        a = np.asarray(Image.open(f'{cards}/{names[k]}_colour.png').convert('RGBA').resize((512, 512)), np.float32) / 255; sat, gain, tint = grade['FOLIAGE'][names[k]]; c = a[..., :3] ** 2.2; grey = (c @ np.array([.3, .6, .1]))[..., None]; tex[k] = np.dstack([(grey + (c - grey) * sat) * gain * np.array(tint), a[..., 3]])
    return tex[k]
S = 620; sun = np.array([-.55, .65, .52]); sun /= np.linalg.norm(sun); sheet = []
for w in want:
    v, lod = (list(map(int, w.split(':'))) + [0])[:2]; V = info['variants'][v]; H = max(V['boundHeight'], V['boundRadius'] * 1.6) * 1.08; img = np.full((S, S, 3), (.30, .33, .36), np.float32); zb = np.full((S, S), -1e9); a = .5
    R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); tilt = .14; Q = np.array([[1, 0, 0], [0, np.cos(tilt), -np.sin(tilt)], [0, np.sin(tilt), np.cos(tilt)]]) @ R
    for kind in ('bark', 'leaf'):
        g = K[kind]; f, c = V['lods'][lod][kind]
        for t in g['i'][f:f + c].reshape(-1, 3):
            q = (Q @ g['p'][t].T).T; s = np.stack([q[:, 0] / H * S + S / 2, S * .93 - q[:, 1] / H * S], 1); x0, y0 = np.maximum(np.floor(s.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(s.max(0)).astype(int) + 1, S)
            if x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); (ax, ay), (bx, by), (cx, cy) = s; det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(det) < 1e-6: continue
            u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / det; w_ = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / det; B = np.stack([u, w_, 1 - u - w_], -1); ok = (B >= 0).all(-1); z = B @ q[:, 2]; ok &= z > zb[y0:y1, x0:x1]
            if not ok.any(): continue
            ao = (B @ (g['d'][t, 2] / 255.))[..., None]; nl = (B @ (g['n'][t, :3] / 127.)) @ sun
            if kind == 'leaf':
                st = B @ (g['uv'][t] / 65535 * 16); T = picture(int(g['d'][t[0], 0]) - 16); px = T[(st[..., 1] % 1 * 511).astype(int), (st[..., 0] % 1 * 511).astype(int)]; ok &= px[..., 3] > .45; col = px[..., :3]
            else: col = np.full((*z.shape, 3), (.12, .10, .08))
            lit = col * (ao * .4 + .6) * (np.clip((nl + .3) / 1.3, 0, 1)[..., None] * 2.6 + .9 * (ao * .65 + .35)); zb[y0:y1, x0:x1][ok] = z[ok]; img[y0:y1, x0:x1][ok] = lit[ok]
    sheet.append(img)
n = min(len(sheet), 4); rows = -(-len(sheet) // n); W = np.zeros((rows * S, n * S, 3), np.float32)
for k, m in enumerate(sheet): W[k // n * S:(k // n + 1) * S, k % n * S:(k % n + 1) * S] = m
Image.fromarray((np.clip(W, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(out)
