"""Two explosions as sheets of 8 x 8 pictures, 256 px each: two variants of 32 pictures, one above the other.
earth: a shell in soil. Jets tear into a V, dust hangs in it, grains outrun it and fall back. No fire.
fire:  petrol or gas. A fireball that rolls up, burns out from the outside and leaves a black cauliflower.

tools/heavy.sh python3 src/client/combat/bake/burst.py earth     (NumPy, Pillow; three workers, about two minutes)
Red and green: how much light from the right and from the left gets through. Blue: heat. Alpha: density. As in plume.png.
"""
import sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).parent
N, PX, FRAMES = 176, 256, 32
kind = sys.argv[1]
SECONDS = {'earth': 2.6, 'fire': 2.4}[kind]
# Most pictures belong to the first moments, when everything is fast.
TIMES = SECONDS * (np.arange(FRAMES) / (FRAMES - 1)) ** 1.75 + .02


def gaussian_filter(g, blur):
    # Room above, or the ground would come back in at the top.
    tall = g.shape[1]
    g = np.pad(g, ((0, 0), (0, 36), (0, 0)))
    for a in range(3):
        f = np.fft.rfftfreq(g.shape[a]).astype(np.float32)
        shape = [1, 1, 1]
        shape[a] = -1
        g = np.fft.irfft(np.fft.rfft(g, axis=a) * np.exp(-2 * (np.pi * blur * f) ** 2).reshape(shape), g.shape[a], axis=a).astype(np.float32)
    return np.maximum(g[:, :tall], 0)


def between(g, p):
    """Value of a repeating lattice between its points."""
    n = g.shape[0]
    lo = [np.floor(c).astype(np.int32) for c in p]
    f = [(c - i).astype(np.float32) for c, i in zip(p, lo)]
    f = [v * v * (3 - 2 * v) for v in f]
    a = [(i % n) for i in lo]
    b = [((i + 1) % n) for i in lo]
    flat, out = g.ravel(), 0
    for x, wx in ((a[0], 1 - f[0]), (b[0], f[0])):
        for y, wy in ((a[1], 1 - f[1]), (b[1], f[1])):
            row, w = (x * n + y) * n, wx * wy
            out = out + w * (flat[row + a[2]] * (1 - f[2]) + flat[row + b[2]] * f[2])
    return out


def larger(c):
    return np.asarray(Image.fromarray(c.astype(np.float32), 'F').resize((PX, PX), Image.BICUBIC))


def lattice(seed):
    """Smooth noise that repeats, 0..1."""
    g = np.random.default_rng(seed).random((32, 32, 32)).astype(np.float32)
    return g


NOISE = [lattice(s) for s in range(4)]


def billow(p, cells, seed, octaves=4, where=None):
    """Rounded lumps with sharp valleys between them, as thick smoke has. Worked out only `where` there is something."""
    if where is not None:
        out = np.zeros(where.shape, np.float32)
        out[where] = billow([np.broadcast_to(c, where.shape)[where] for c in p], cells, seed, octaves)
        return out
    out, amp, total = 0, 1., 0.
    for o in range(octaves):
        f = cells * 2.03 ** o
        v = between(NOISE[(seed + o) % 4], [c * f + 7.3 * o + seed for c in p])
        out = out + amp * (1 - np.abs(2 * v - 1))
        total += amp
        amp *= .55
    return out / total


axis = (np.arange(N, dtype=np.float32) + .5) / N
Z, Y, X = np.meshgrid(axis * 2 - 1, axis * 2, axis * 2 - 1, indexing='ij')  # x, z -1..1, y 0..2 upwards


def splat(p, w, blur):
    i = ((p + [1, 0, 1]) / 2 * N).astype(int)
    ok = ((i >= 0) & (i < N)).all(1)
    i = i[ok]
    g = np.bincount(i[:, 2] * N * N + i[:, 1] * N + i[:, 0], weights=w[ok], minlength=N ** 3).reshape(N, N, N).astype(np.float32)
    return gaussian_filter(g, blur)


def picture(density, heat, thick):
    """Seen from +z. Light from both sides is worn down on its way in."""
    # Blurring wraps round. Nothing may come back in at the top.
    d = density * np.clip((1.94 - Y) / .12, 0, 1) * thick / N
    right = np.exp(-(np.cumsum(d[:, :, ::-1], 2)[:, :, ::-1] - d / 2) * .8)
    left = np.exp(-(np.cumsum(d, 2) - d / 2) * .8)
    above = np.exp(-(np.cumsum(d[:, ::-1], 1)[:, ::-1]) * .30)
    into = np.exp(-np.cumsum(d[::-1], 0)[::-1] + d)
    seen = into * (1 - np.exp(-d))
    total = seen.sum(0) + 1e-6
    out = [(seen * v).sum(0) / total for v in (right * (.55 + .45 * above), left * (.55 + .45 * above), heat)] + [total]
    # Upwards in the volume is upwards in the picture.
    return np.stack([larger(c[::-1]) for c in out], -1)


def earth(job):
    variant, k = job
    t, rng = TIMES[k], np.random.default_rng(100 + variant)
    jets = 110
    lean = np.where(rng.random(jets) < .34, rng.random(jets) * .12, .12 + rng.random(jets) ** 1.3 * .62)
    turn, power = rng.random(jets) * 6.283, .55 + .85 * rng.random(jets) ** 1.6 - .8 * np.maximum(lean - .25, 0)
    n = 2600
    # Each jet is torn: it bends, has knots where earth hangs together, and frays more the further out it is.
    along = rng.random(jets * n)
    which = np.repeat(np.arange(jets), n)
    knots = np.sort(rng.random((jets, 7)), 1)
    pull = knots[which, rng.integers(0, 7, jets * n)]
    along = np.where(rng.random(jets * n) < .5, pull + rng.normal(0, .028, jets * n), along).clip(0, 1.05)
    bend = rng.normal(0, .10, (jets, 2))[which] * (along ** 2)[:, None]
    fray = (.012 + .030 * rng.random(jets))[which] * (.6 + 1.3 * along)
    a = turn[which] + bend[:, 0] * 2 + rng.normal(0, .05, jets * n)
    l = lean[which] + bend[:, 1] + rng.normal(0, 1, jets * n) * fray
    way = np.stack([np.sin(l) * np.cos(a), np.cos(l), np.sin(l) * np.sin(a)], 1)
    # Along a jet everything from slow to fast, so it is drawn out into a spike.
    speed = np.repeat(power, n) * along ** .8 * 5.7
    slow = 3.3 + 1.6 * rng.random(jets * n)
    far = (1 - np.exp(-slow * t)) / slow
    p = way * (speed * far)[:, None]
    p[:, 1] += .03 - .10 * t * t * (1 - np.exp(-t))
    wander = rng.normal(0, 1, (jets * n, 3)) * (.007 + .055 * (1 - np.exp(-1.1 * t)))
    p += wander
    body = splat(p, np.ones(len(p)), .8 + 2.0 * (1 - np.exp(-1.2 * t)))
    # A skirt that runs out along the ground.
    m = 60000
    q = rng.random(m) * 6.283
    tongues = 34
    dirs, longs = rng.random(tongues) * 6.283, .30 + .62 * rng.random(tongues) ** 1.4
    pick = rng.integers(0, tongues, m)
    q = np.where(rng.random(m) < .72, dirs[pick] + rng.normal(0, .13, m), q)
    r = (1 - np.exp(-4.2 * t)) * longs[pick] * rng.random(m) ** .6
    # The front rolls up, and what is behind it is drawn into the column.
    tall = (.02 + .17 * (1 - np.exp(-1.6 * t))) * (.35 + .65 * rng.random(tongues)[pick]) * (.45 + 1.1 * (r / (longs[pick] + 1e-6)) ** 2) * (1.15 - .7 * r)
    skirt = np.stack([np.cos(q) * r, np.abs(rng.normal(0, 1, m)) * tall, np.sin(q) * r], 1)
    body += splat(skirt, np.full(m, .42), 1.6 + 1.2 * min(t, 1))
    # Fine dust hangs between the jets and swells, softer than they are.
    veil = gaussian_filter(body, 5 + 7 * (1 - np.exp(-1.5 * t))) * (.10 + .42 * (1 - np.exp(-1.1 * t)))
    body = body + veil
    stretch = 1 + 2.2 * (1 - np.exp(-3 * t))
    lumps = billow((X / stretch * 1.3, Y / stretch - .10 * t, Z / stretch * 1.3), 9.5, variant, 5, body > 1e-3)
    level = body / (np.percentile(body[body > 1e-3], 88) + 1e-6)
    d = np.clip(np.minimum(level, 1.6) * 1.35 - (1 - lumps) * (.85 + .45 * min(t / 1.6, 1)), 0, 1.6)
    d *= np.clip((Y + .02) / .04, 0, 1)
    fade = np.exp(-1.0 * max(t - .5, 0))
    im = picture(d, np.zeros_like(d), 34 * (.25 + .75 * fade))
    # Grains: too heavy for the air to stop. They leave the dust behind and come down again.
    g = 9000
    a, l = rng.random(g) * 6.283, np.abs(rng.normal(.10, .19, g))
    v, brake = (1.3 + 4.1 * rng.random(g) ** 1.3), .75 + .9 * rng.random(g)
    f = (1 - np.exp(-brake * t)) / brake
    gx, gy = np.sin(l) * np.cos(a) * v * f, np.cos(l) * v * f - 1.15 * t * t
    size = .3 + .55 * rng.random(g) ** 4  # fine rain: the large ones are drawn one by one in the game
    im = grains(im, gx, gy, size, 1 if t > .03 else 0)
    return tidy(im)


def grains(im, gx, gy, size, on):
    if not on:
        return im
    u, v = (gx + 1) / 2 * PX, (2 - gy) / 2 * PX
    cover = np.zeros((PX, PX), np.float32)
    for x, y, s in zip(u, v, size):
        i, j = int(x), int(y)
        if not (3 < i < PX - 4 and 3 < j < PX - 3):
            continue
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-1, 0, 1):
                c = np.clip(s + .35 - np.hypot(i + dx + .5 - x, (j + dy + .5 - y) * .7), 0, 1)
                cover[j + dy, i + dx] = max(cover[j + dy, i + dx], c)
    out = im.copy()
    for c, tone in ((0, .16), (1, .16)):
        out[..., c] = im[..., c] * (1 - cover) + tone * cover
    out[..., 3] = np.maximum(im[..., 3], cover * .95)
    return out


ZOOM = 1.14  # the fireball fills its picture; the game divides its size by this


def fire(job):
    variant, k = job
    t, rng = TIMES[k], np.random.default_rng(300 + variant)
    lobes, n = 64, 2000
    away = rng.normal(0, 1, (lobes, 3))
    away[:, 1] = np.abs(away[:, 1]) * 1.15 + .15
    away /= np.linalg.norm(away, axis=1)[:, None]
    reach = (.20 + .40 * rng.random(lobes) ** 1.5) * (1 - np.exp(-7.5 * t)) + .07 * t
    centre = away * reach[:, None]
    # It rolls up: the middle climbs faster than the rim, which is drawn in below.
    middle = np.exp(-(np.hypot(centre[:, 0], centre[:, 2]) / .26) ** 2)
    climb = .15 * t + .34 * (1 - np.exp(-.9 * t))
    centre[:, 1] = centre[:, 1] * .82 + .10 + climb * (.45 + .75 * middle)
    girth = (.05 + .13 * rng.random(lobes) ** 1.7) * (1 - np.exp(-9 * t)) + .045 * t + .015
    ball = rng.normal(0, 1, (lobes * n, 3))
    ball *= (rng.random(lobes * n) ** (1 / 3) / np.linalg.norm(ball, axis=1))[:, None]
    p = np.repeat(centre, n, 0) + ball * np.repeat(girth, n)[:, None]
    # A stem of soot from the ground up.
    s = rng.random(16000)
    stem = np.stack([rng.normal(0, .085 - .05 * s * (1 - s) * 2, 16000) + .05 * np.sin(s * 9 + variant), s * (.12 + climb), rng.normal(0, .085 - .05 * s * (1 - s) * 2, 16000)], 1)
    # Nothing in a fire is round: the balls are pulled about by the same turbulence that folds them.
    for f, far in ((3.1, .085), (7.3, .038)):
        pull = [between(NOISE[(i + variant) % 4], [c * f + 11.7 * i + 5 for c in p.T]) - .5 for i in range(3)]
        p = p + np.stack(pull, 1) * 2 * far * (1 - np.exp(-6 * t))
    p, stem = p * ZOOM, stem * ZOOM
    body = splat(p, np.ones(len(p)), 1.5) + splat(stem, np.full(16000, .34 * min(1, t * 2)), 2.2)
    level = body / (np.percentile(body[body > 1e-3], 72) + 1e-6)
    stretch = .45 + 1.25 * (1 - np.exp(-5 * t)) + .25 * t
    lumps = billow((X / stretch, (Y - climb * ZOOM) / stretch, Z / stretch), 7.5, variant + 1, 7, body > 1e-3)
    fine = billow((X / stretch + .6 * lumps, (Y - climb * ZOOM) / stretch, Z / stretch), 21, variant + 2, 4, body > 1e-3)
    lumps = lumps * .72 + fine * .28
    edge = np.clip(level, 0, 1.4) * 1.45 - (1 - lumps) * (.92 + .22 * min(t, 1))
    d = np.clip(edge * 1.7, 0, 1.5)
    d *= np.clip((Y + .02) / .04, 0, 1)
    # Heat sits in the folds and deep inside. The skin burns out first, the underside last.
    deep = gaussian_filter(np.clip(edge, 0, 1), 2.5)
    low = np.clip(1.25 - (Y / ZOOM - climb * .5) * 1.0, .4, 1.25)
    left = np.exp(-2.6 * max(t - .10, 0))
    h = np.clip((deep * .85 + (1 - lumps) * .95) * low * (.25 + 1.35 * left) - .62 * (1 - left), 0, 1)
    if t < .09:
        h = np.maximum(h, np.clip(1.3 - t * 6, 0, 1))
    fade = np.exp(-.55 * max(t - 1.0, 0))
    return tidy(picture(d, h, 70 * fade))


def tidy(im):
    y, x = np.mgrid[0:PX, 0:PX]
    rim = np.clip(np.minimum(np.minimum(x, PX - 1 - x) / 10, np.minimum(y / 10, (PX - 1 - y) / 2 + .5)), 0, 1)
    im[..., 3] *= rim
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == '__main__':
    jobs = [(v, k) for v in range(2) for k in range(FRAMES)]
    if len(sys.argv) > 2:  # a quick look at a few pictures
        jobs = [(v, k) for v in range(2) for k in (4, 10, 20)]
    with Pool(3) as pool:
        tiles = pool.map({'earth': earth, 'fire': fire}[kind], jobs, chunksize=1)
    if len(sys.argv) > 2:
        np.save(sys.argv[2], np.stack(tiles))
        sys.exit()
    sheet = np.zeros((PX * 8, PX * 8, 4), np.uint8)
    for (v, k), im in zip(jobs, tiles):
        i = v * FRAMES + k
        sheet[i // 8 * PX:i // 8 * PX + PX, i % 8 * PX:i % 8 * PX + PX] = im
    Image.fromarray(sheet).save(HERE.parent / f'{kind}.png', optimize=True)
