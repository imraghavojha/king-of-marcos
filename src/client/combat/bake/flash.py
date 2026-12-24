"""Muzzle fire, tiles 16-31 of fx.png: 16-23 from behind or in front, 24-27 along the barrel, 28-31 side jets.
All other tiles stay as they are. python3 src/client/combat/bake/flash.py [sheet]   (NumPy, Pillow)

The game multiplies these tiles by about seven and reads them as linear light. So the edge has to be really dark:
what is painted at a fifth of white is still white on the screen, and a thin ray becomes a finger."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

FILE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / 'fx.png'
N = 256
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (x + .5) / N * 2 - 1, 1 - (y + .5) / N * 2  # y up
R, V = np.hypot(x, y), (y + 1) / 2


def noise(seed, cells, octaves=4):
    rng, out, total = np.random.default_rng(seed), 0, 0
    for o in range(octaves):
        k = cells * 2 ** o + 3
        g = Image.fromarray(rng.random((k, k)).astype(np.float32), 'F').resize((N + 60, N + 60), Image.BICUBIC)
        out, total = out + .55 ** o * np.asarray(g)[30:-30, 30:-30], total + .55 ** o
    return out / total


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def tile(heat):
    """Heat 0..1: red and nearly nothing, orange, then white at once. Light is colour times alpha."""
    h = np.clip(heat, 0, 1)
    rgb = np.dstack([.16 + 1.1 * h, .035 + 1.05 * h ** 1.5, .004 + 1.05 * h ** 2.6])
    a = step(0, .3, h) * np.clip((1 - np.maximum(abs(x), abs(y))) * 14, 0, 1)
    return (np.clip(np.dstack([rgb, a]), 0, 1) * 255 + .5).astype(np.uint8)


tiles = []
# From behind: a small white core and torn spikes that end in a point, two or three long ones, no two alike.
for k, (rays, long) in enumerate([(9, 2), (11, 3), (8, 3), (12, 2), (10, 1), (9, 3), (13, 2), (8, 2)]):
    rng = np.random.default_rng(1200 + k)
    bx, by = x + .13 * (noise(1210 + k, 5) - .5), y + .13 * (noise(1220 + k, 5) - .5)
    heat, turn = np.zeros((N, N), np.float32), rng.random() * 6.283
    for j in range(rays):
        a = turn + (j + .8 * (rng.random() - .5)) * 6.283 / rays * (1 if j % 2 else 1.07)
        reach = (.40 + .34 * rng.random()) if j * long % rays < long else .16 + .24 * rng.random()
        u, w = bx * np.cos(a) + by * np.sin(a), -bx * np.sin(a) + by * np.cos(a)
        t = np.clip(u / reach, 0, 1)
        wide = (.030 + .030 * rng.random()) * (1 - t) ** .8 + .004
        heat = np.maximum(heat, np.exp(-(w / wide) ** 2) * (1 - t) ** 1.15 * step(-.03, .02, u) * .95)
    heat *= np.clip(2.6 * noise(1230 + k, 13) - .45, .08, 1.3)
    heat = np.maximum(heat, .20 * np.exp(-(R / .24) ** 2) * (.4 + 1.2 * noise(1240 + k, 7)))
    tiles.append(tile(np.maximum(heat, 1.25 * np.exp(-(R / .105) ** 2))))
# Along the barrel: a white needle in a thin torn sheath, narrow where it leaves the muzzle, open and ragged at the end.
for k in range(4):
    bend = .16 * (noise(1250 + k, 3) - .5) * V
    wide = .035 + .15 * step(0, .38, V) * (1 - .75 * V)
    sheath = np.exp(-((x + bend) / wide) ** 2) * (1 - V) ** (.9 + .25 * k) * (.30 + 1.05 * noise(1260 + k, 9))
    needle = 1.2 * np.exp(-((x + bend) / (.034 + .025 * V)) ** 2) * step(.62, .06, V)
    tiles.append(tile(np.maximum(sheath * .85, needle) * step(0, .02, V)))
# Side jets, thinner still.
for k in range(4):
    bend = .10 * (noise(1270 + k, 4) - .5) * V
    wide = .022 + (.035 + .012 * k) * V
    tiles.append(tile(np.exp(-((x + bend) / wide) ** 2) * (1 - V) ** 1.1 * (.55 + .9 * noise(1280 + k, 10)) * step(0, .02, V)))
sheet = np.array(Image.open(FILE).convert('RGBA'))
sheet[2 * N:4 * N] = np.concatenate([np.concatenate(tiles[:8], 1), np.concatenate(tiles[8:], 1)])
Image.fromarray(sheet).save(FILE, optimize=True)
