"""Effects atlas, 8 x 8 tiles of 256 px. python3 src/client/combat/bake/atlas.py   (NumPy, SciPy, Pillow)

Tiles 0-15 are the first atlas, bake/fx-base.png. The rest is made here from noise, so there is nothing to credit.
16-23 muzzle flash from behind or in front   24-27 flame along the barrel, muzzle at the bottom   28-31 side jets
32-39 torn smoke and dust   40-43 blood spray, wound at the bottom   44-45 blood drops   46-47 thread and cloth
48 spark burst   49 pressure ring   50-51 dust skirt   52-53 splinters   54 star glint   55 paint and rust flakes
56-63 clods.py, which runs at the end
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

HERE = Path(__file__).parent
N = 256
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (x + .5) / N * 2 - 1, 1 - (y + .5) / N * 2  # y up
R, A = np.hypot(x, y), np.arctan2(y, x)
sheet = np.zeros((N * 8, N * 8, 4), np.float32)
base = np.asarray(Image.open(HERE / 'fx-base.png').convert('RGBA'), np.float32) / 255


def put(i, rgb, a):
    r, c = i // 8 * N, i % 8 * N
    # Nothing may touch the border, or neighbours bleed in as the picture shrinks.
    a = np.clip(a, 0, 1) * np.clip((1 - np.maximum(abs(x), abs(y))) * 14, 0, 1)
    sheet[r:r + N, c:c + N, :3], sheet[r:r + N, c:c + N, 3] = np.clip(rgb, 0, 1), a


def noise(seed, cells, octaves=5, fall=.55, shape=(N, N)):
    rng, out, amp, total = np.random.default_rng(seed), 0, 1, 0
    for o in range(octaves):
        k = int(cells * 2 ** o)
        g = rng.random((k + 3, k + 3)).astype(np.float32)
        yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
        out = out + amp * map_coordinates(g, [yy / shape[0] * k + 1, xx / shape[1] * k + 1], order=3, mode='wrap')
        total += amp
        amp *= fall
    return out / total


def warp(img, seed, by, cells=3):
    u, v = noise(seed, cells, 4) - .5, noise(seed + 1, cells, 4) - .5
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    return map_coordinates(img, [yy + v * by * N, xx + u * by * N], order=1, mode='constant')


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fire(h):
    """Heat 0..1 to colour: deep orange, yellow, white."""
    h = np.clip(h, 0, 1)[..., None]
    return np.clip(np.concatenate([.55 + 1.6 * h, .10 + 1.35 * h ** 1.35, .01 + 1.25 * h ** 3.2], -1), 0, 1)


for i in range(16):
    r, c = i // 4 * N, i % 4 * N
    t = base[r:r + N, c:c + N]
    sheet[i // 8 * N:i // 8 * N + N, i % 8 * N:i % 8 * N + N] = t

# Muzzle flash, end on. Uneven petals of burning gas around a white core, no two alike.
petals = [(3, .5), (4, .2), (5, .35), (3, .15), (6, .45), (2, .1), (5, .15), (4, .55)]
for k, (n, odd) in enumerate(petals):
    rng = np.random.default_rng(40 + k)
    f = np.zeros((N, N), np.float32)
    turn0 = rng.random() * 6.28
    for j in range(n):
        a = turn0 + j * 6.283 / n + (rng.random() - .5) * 1.5 * (.3 + odd)
        reach, wide = .52 + .40 * rng.random(), .10 + .13 * rng.random()
        along, across = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        w = wide * np.clip(1 - along / reach, 0, 1) ** .55 * (.35 + 1.5 * np.clip(along, 0, 1)) + .012
        f = np.maximum(f, np.exp(-(across / w) ** 2) * step(-.05, .08, along) * step(reach, reach * .45, along))
    ball = np.exp(-(R / (.24 + .05 * rng.random())) ** 2)
    f = warp(np.maximum(f, ball), 200 + 7 * k, .17, 4)
    tear = noise(300 + k, 7, 5)
    heat = np.clip(f * (.55 + .95 * tear) - .10, 0, 1.2)
    heat = np.maximum(heat, np.exp(-(R / .17) ** 2) * 1.2)
    glow = np.exp(-(R / .42) ** 1.7) * .30
    put(16 + k, fire(np.maximum(heat ** .85, glow * .6)), np.maximum(step(.05, .42, heat), glow))

# Flame along the barrel. Bottom centre is the muzzle.
for k in range(4):
    rng = np.random.default_rng(80 + k)
    v = (y + 1) / 2
    w = (.10 + .34 * v ** .7) * step(1.0, .52, v) + .02
    body = np.exp(-((x - (rng.random() - .5) * .3 * v) / w) ** 2) * step(0, .06, v) * step(1, .55, v)
    body = warp(body, 400 + 9 * k, .13 + .03 * k, 4)
    tear = noise(420 + k, 6, 5)
    heat = np.clip(body * (.5 + 1.0 * tear) * (1.18 - .75 * v) - .07, 0, 1.2)
    heat = np.maximum(heat, np.exp(-((x / .11) ** 2 + ((v - .08) / .13) ** 2)) * 1.2)
    put(24 + k, fire(heat ** .8), step(.04, .34, heat))

# Side jets from brakes and cylinder gaps, thin and hard.
for k in range(4):
    v = (y + 1) / 2
    w = .045 + (.10 + .05 * k) * v
    body = warp(np.exp(-(x / w) ** 2) * step(0, .04, v) * step(1, .30, v), 500 + 5 * k, .09, 5)
    heat = np.clip(body * (.6 + .9 * noise(520 + k, 8, 5)) - .08, 0, 1.2)
    put(28 + k, fire(heat ** .8), step(.04, .30, heat))

# Smoke and dust. Torn sheets with holes and trailing threads, lit from above, never a ball.
for k in range(8):
    rng = np.random.default_rng(600 + k)
    d = np.zeros((N, N), np.float32)
    for j in range(9):
        cx, cy = rng.normal(0, .30), rng.normal(0, .26)
        sx, sy, a = .10 + .26 * rng.random(), .06 + .15 * rng.random(), rng.random() * 3.14
        u, w = (x - cx) * np.cos(a) + (y - cy) * np.sin(a), -(x - cx) * np.sin(a) + (y - cy) * np.cos(a)
        d += (.45 + .55 * rng.random()) * np.exp(-(u / sx) ** 2 - (w / sy) ** 2)
    d = warp(warp(d, 700 + 11 * k, .34, 3), 760 + 11 * k, .13, 9)
    thin = noise(820 + k, 5, 6, .62)
    ridge = 1 - abs(2 * noise(860 + k, 6, 5, .6) - 1)
    d = np.clip(d * (.25 + 1.5 * thin) * (.35 + ridge) - .13, 0, None) * step(1.0, .62, R)
    a = 1 - np.exp(-1.9 * d)
    up = np.zeros_like(a)
    for s in (3, 7, 14):  # density above a point shades it
        up += np.roll(gaussian_filter(a, s * .7), s, 0) / 3
    light = np.clip(1.03 - .55 * up + .25 * (gaussian_filter(a, 2) - gaussian_filter(a, 9)), .38, 1)
    put(32 + k, np.repeat(light[..., None], 3, -1), gaussian_filter(a, .6))

# Blood leaving a wound: threads and beads fanned out from the bottom, with a fine mist between.
for k in range(4):
    rng = np.random.default_rng(900 + k)
    a, v = np.zeros((N, N), np.float32), (y + 1) / 2
    for j in range(26):
        lean, end, w = rng.normal(0, .42), .35 + .6 * rng.random(), .008 + .020 * rng.random()
        bend = rng.normal(0, .10)
        path = lean * v + bend * v * v
        a = np.maximum(a, np.exp(-((x - path) / (w * (1.5 - v))) ** 2) * step(0, .03, v) * step(end, end - .18, v) * (.55 + .45 * np.sin(v * (30 + 30 * rng.random()) + j)))
        for q in range(3):
            t = end * (.75 + .4 * rng.random())
            a = np.maximum(a, step(1, .6, np.hypot(x - lean * t - bend * t * t, (v - t) * 2) / (.010 + .022 * rng.random())))
    mist = np.exp(-(x / (.10 + .42 * v)) ** 2) * step(0, .05, v) * step(.9, .15, v) * noise(930 + k, 9, 5)
    a = np.maximum(warp(a, 940 + k, .05, 5), np.clip(mist * 1.5 - .25, 0, .75))
    tone = .62 + .38 * noise(950 + k, 12, 3)
    put(40 + k, np.repeat(tone[..., None], 3, -1), a)
for k in range(2):
    rng = np.random.default_rng(970 + k)
    a = np.zeros((N, N), np.float32)
    for j in range(46):
        q, t = abs(rng.normal(0, .42)), rng.random() * 6.28
        cx, cy, r = q * np.cos(t), q * np.sin(t), .012 + .045 * rng.random() ** 3
        u, w = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
        a = np.maximum(a, step(1, .65, np.hypot(u / (1.7 + q * 2), w) / r))
    put(44 + k, np.ones((N, N, 3), np.float32) * .85, a)
for k in range(2):  # cloth fibres and tufts
    rng = np.random.default_rng(980 + k)
    a = np.zeros((N, N), np.float32)
    for j in range(38):
        t, l, c = rng.random() * 6.28, .10 + .25 * rng.random(), rng.normal(0, 3)
        cx, cy = rng.normal(0, .26), rng.normal(0, .26)
        u, w = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
        a = np.maximum(a, np.exp(-((w - c * u * u) / .009) ** 2) * step(l, l * .7, abs(u)))
    a = np.maximum(a, np.clip(np.exp(-(R / .36) ** 2) * noise(990 + k, 12, 5) * 1.6 - .38, 0, .85))
    put(46 + k, np.repeat((.7 + .3 * noise(995 + k, 9, 3))[..., None], 3, -1), a)

rng = np.random.default_rng(1001)  # spark burst
f = np.exp(-(R / .09) ** 2) * 1.2
for j in range(34):
    t, l = rng.random() * 6.28, .25 + .7 * rng.random() ** 1.5
    u, w = x * np.cos(t) + y * np.sin(t), -x * np.sin(t) + y * np.cos(t)
    f = np.maximum(f, np.exp(-(w / (.007 + .004 * rng.random())) ** 2) * step(l, l * .3, u) * step(.02, .08, u))
put(48, fire(f ** .7), f)
ring = np.exp(-((R - .78 - .03 * (noise(1010, 6, 3) - .5)) / .045) ** 2) * (.35 + .9 * noise(1011, 7, 4))
put(49, np.ones((N, N, 3), np.float32), ring)
for k in range(2):  # dust thrown out along the ground, seen from above
    ang = noise(1020 + k, 9, 4)
    d = np.exp(-((R - .52) / .23) ** 2) * (.15 + 1.5 * warp(noise(1024 + k, 10, 5), 1030 + k, .2)) * (.4 + ang)
    put(50 + k, np.repeat(np.clip(.62 + .5 * ang, 0, 1)[..., None], 3, -1), np.clip(d - .28, 0, 1) * 1.5)
for k in range(2):  # splinters
    rng = np.random.default_rng(1040 + k)
    a, tone = np.zeros((N, N), np.float32), np.ones((N, N), np.float32) * .8
    for j in range(24):
        t, l, wd = rng.random() * 6.28, .10 + .26 * rng.random(), .010 + .020 * rng.random()
        q = .12 + .5 * rng.random()
        t2 = t + rng.normal(0, .5)
        cx, cy = q * np.cos(t), q * np.sin(t)
        u, w = (x - cx) * np.cos(t2) + (y - cy) * np.sin(t2), -(x - cx) * np.sin(t2) + (y - cy) * np.cos(t2)
        m = (abs(w) < wd * (1 - np.clip(u / l, -1, 1)) * .6) & (abs(u) < l)
        a, tone = np.where(m, 1, a), np.where(m, .55 + .45 * rng.random() - .15 * (w > 0), tone)
    put(52 + k, np.repeat(tone[..., None], 3, -1), gaussian_filter(a, .5))
g = np.exp(-(abs(x) / .016) - abs(y) * 5) + np.exp(-(abs(y) / .012) - abs(x) * 3.2) + np.exp(-(R / .07) ** 2)
put(54, fire(np.clip(g, 0, 1) * .5 + .5), g)
rng = np.random.default_rng(1060)
a = np.zeros((N, N), np.float32)
for j in range(40):
    cx, cy, r, t = rng.normal(0, .32), rng.normal(0, .32), .02 + .04 * rng.random(), rng.random() * 3
    a = np.maximum(a, (abs((x - cx) * np.cos(t) + (y - cy) * np.sin(t)) + .6 * abs((y - cy) * np.cos(t) - (x - cx) * np.sin(t)) < r).astype(np.float32))
put(55, np.repeat((.6 + .4 * noise(1061, 20, 2))[..., None], 3, -1), gaussian_filter(a, .5))

Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype(np.uint8)).save(HERE.parent / 'fx.png', optimize=True)
import clods  # noqa: E402,F401  the last row
