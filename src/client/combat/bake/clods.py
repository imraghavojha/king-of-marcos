"""The last row of fx.png: 56-59 lumps of earth, solid; 60-63 grains and clods flying together. All other tiles stay as they are.
python3 src/client/combat/bake/clods.py   (NumPy, Pillow)"""
from pathlib import Path
import numpy as np
from PIL import Image

FILE = Path(__file__).parent.parent / 'fx.png'
N = 256
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (x + .5) / N * 2 - 1, 1 - (y + .5) / N * 2  # y up
R, A = np.hypot(x, y), np.arctan2(y, x)


def noise(seed, cells, octaves=4):
    rng, out, total = np.random.default_rng(seed), 0, 0
    for o in range(octaves):
        k = cells * 2 ** o + 3
        g = Image.fromarray(rng.random((k, k)).astype(np.float32), 'F').resize((N + 60, N + 60), Image.BICUBIC)
        out, total = out + .55 ** o * np.asarray(g)[30:-30, 30:-30], total + .55 ** o
    return out / total


def smooth(v, width):
    return np.clip(v / width, 0, 1)


def tile(tone, a):
    a = np.clip(a, 0, 1) * np.clip((1 - np.maximum(abs(x), abs(y))) * 14, 0, 1)
    return (np.clip(np.dstack([tone, tone, tone, a]), 0, 1) * 255 + .5).astype(np.uint8)


tiles = []
for k in range(4):  # one lump: broken edges, lit from above
    n = noise(1080 + k, 4)
    edge = .66 + .75 * (noise(1090 + k, 4) - .5) + .09 * np.cos(A * (3 + k) + k)
    tiles.append(tile(np.clip(.46 + .28 * y + .9 * (n - .5), .12, 1), smooth(edge - R * (1 + .3 * abs(np.cos(A + k))), .04)))
for k in range(4):  # many, thick in the middle, no two the same
    rng = np.random.default_rng(1100 + k)
    a, tone = np.zeros((N, N), np.float32), np.full((N, N), .5, np.float32)
    for j in range(150):
        cx, cy, s = rng.normal(0, .30), rng.normal(0, .36), .014 + .052 * rng.random() ** 3
        t, flat = rng.random() * 3.14, .5 + .5 * rng.random()
        u, w = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
        cover = smooth(s * (1 + .13 * np.cos(3 * np.arctan2(w, u) + j) + .09 * np.cos(2 * np.arctan2(w, u) + 2 * j)) - np.hypot(u, w / flat), .009)
        tone = np.where(cover > .3, .45 + .35 * rng.random() + .15 * (w > 0), tone)
        a = np.maximum(a, cover)
    tiles.append(tile(tone, a))
sheet = np.array(Image.open(FILE).convert('RGBA'))
sheet[7 * N:] = np.concatenate(tiles, 1)
Image.fromarray(sheet).save(FILE, optimize=True)
