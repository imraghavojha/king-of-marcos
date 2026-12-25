"""One sheet of 2048 x 2048 for all small things: colour, and relief with roughness. Everything on it is made of numbers.

RECTS says where what lies, x, y, width, height in pixels from the top left. Strips as wide as the sheet run on for ever.
"""
import math

import numpy as np

from ink import F, fbm, fill, lines, over, poly, ramp, rgb, rng, sm, soft, stroke, tap, text, value

SIZE = 2048
DENSE = 1400  # pixels per metre on wood and most else
RECTS = dict(
    plank0=(0, 0, 2048, 144), plank1=(0, 144, 2048, 144), plank2=(0, 288, 2048, 144), print=(0, 432, 2048, 144),
    rope=(0, 576, 2048, 96), iron=(0, 672, 2048, 128), paint=(0, 800, 2048, 128),
    label0=(0, 928, 512, 224), label1=(512, 928, 512, 224), label2=(1024, 928, 512, 224), label3=(1536, 928, 512, 224),
    zinc=(0, 1152, 1024, 288), kraft=(1024, 1152, 1024, 288),
    page=(0, 1440, 448, 608), cover=(448, 1440, 448, 608), notice=(896, 1440, 640, 440), address=(896, 1880, 256, 168), stripes=(1152, 1880, 384, 168),
    end0=(1536, 1440, 160, 160), end1=(1696, 1440, 160, 160), brass=(1856, 1440, 192, 160), feather=(1536, 1600, 512, 96), leaves=(1536, 1696, 512, 64),
    inside=(1536, 1760, 128, 128), wax=(1664, 1760, 128, 128), tissue=(1792, 1760, 256, 128), cloth=(1536, 1888, 512, 160))


def grid(h, w):
    return np.arange(h, dtype=F)[:, None] + .5, np.arange(w, dtype=F)[None] + .5


# ---------- wood

def plank(h, w, k, words=()):
    """Sawn pine that has stood outside: summer and winter wood, knots the grain runs round, cracks, dark edges."""
    y, x = grid(h, w)
    r, v = rng('plank', k), y + 26 * (fbm(h, w, 1, 3, f'way{k}', 3) - .5) + 9 * (fbm(h, w, 2, 11, f'bend{k}', 3) - .5)
    knot = np.zeros((h, w), F)
    for i in range(3 + k % 2):
        kx, ky, size = r.uniform(0, w), r.uniform(.15, .85) * h, r.uniform(7, 15)
        dx = (x - kx + w / 2) % w - w / 2
        d = np.hypot(dx / 1.7, y - ky)
        # The grain steps aside.
        v = v + np.sign(y - ky + .01) * -size * 1.5 * np.exp(-(d / (size * 2.1)) ** 2)
        knot = np.maximum(knot, sm(size * 1.12, size * .82, d) * (.72 + .28 * np.sin(d * 1.6)))
    rings = tap(value(256, 8, 40, 8, f'rings{k}').mean(1, keepdims=True).repeat(2, 1), v * 1.15 % 256, np.zeros_like(v) + x * 0)
    rings = sm(.3, .72, rings)
    fibre = fbm(h, w, h / 3, 26, f'fibre{k}', 3, .7)
    grey = sm(.3, .75, fbm(h, w, 2, 7, f'grey{k}', 4) * .8 + .2 * fibre)
    c = ramp(rings * .62 + fibre * .38, (.1, 0x54402d), (.42, 0x84684a), (.7, 0xa3865f), (1, 0xb59b74))
    c = c * (1 - grey[..., None] * .55) + ramp(rings * .5 + fibre * .5, (.1, 0x4b453d), (.5, 0x7a7266), (1, 0x9c9587)) * grey[..., None] * .55
    c = over(c, 0x3b2616, knot * .82)
    crack = lines(h, w, 5, 5, f'crack{k}', .012, 3) * sm(.55, .72, value(h, w, 2, 9, f'where{k}'))
    crack = np.maximum(crack, lines(h, w, 14, 9, f'hair{k}', .02, 2) * .5 * sm(.5, .7, value(h, w, 3, 14, f'where2{k}')))
    c = over(c, 0x1d150e, crack * .85)
    # Rubbed dirt, drops, the black that sits along an edge.
    stain = sm(.56, .74, fbm(h, w, 2, 10, f'stain{k}', 5))
    c = over(c, 0x2f261c, stain * .45)
    side = np.minimum(y, h - y) + 7 * (fbm(h, w, 4, 60, f'side{k}', 3) - .5)
    c = over(c, 0x2a2018, sm(9, 0, side) * .5)
    high = -rings * .55 - fibre * .9 - crack * 3.2 + knot * .8 - sm(4, 0, side) * 1.5
    rough = .8 + .12 * fibre - .12 * knot - .05 * rings
    for what, at, size, wide in words:
        m = text(h, w, what, at, h / 2, size, wide, .012, font='sign', gap=1.1)
        # A stencil has bridges, and the paint did not take everywhere.
        for cut in range(-9, 10):
            here = int(at + cut * size * 1.9)
            m[:, max(0, here - 2):max(0, here + 2)] = 0
        m *= sm(.24, .5, fbm(h, w, 9, 120, f'dry{k}', 4) + .12 * fibre) * .8
        c = over(c, 0x26221f, m)
        rough = rough - .1 * m
    return c, high, rough


def end(h, w, k):
    y, x = grid(h, w)
    r = rng('end', k)
    cx, cy = r.uniform(-.4, 1.4) * w, h * r.uniform(1.1, 1.6)
    d = np.hypot(x - cx, y - cy) + 7 * (fbm(h, w, 4, 4, f'end{k}', 4) - .5)
    ring = .5 + .5 * np.sin(d * .72 + 2 * np.sin(d * .09))
    a = np.arctan2(y - cy, x - cx)
    split = sm(.035, 0, np.abs(((a * 7 + k) % 1) - .5) * .35 + .03 * value(h, w, 9, 9, f'sp{k}')) * sm(.35, .7, value(h, w, 5, 5, f'spl{k}'))
    c = ramp(ring * .6 + .4 * fbm(h, w, 40, 40, f'pore{k}', 2), (0, 0x4a3827), (.6, 0x7d6448), (1, 0x957b5a))
    c = over(c, 0x18110b, split)
    return over(c, 0x2b2119, .35 * sm(.45, .8, fbm(h, w, 3, 3, f'dirt{k}', 4))), -ring * .7 - split * 3, np.full((h, w), .9, F)


# ---------- rope, iron, paint, zinc, brass

def rope(h, w):
    """Three strands, right laid. Across the strip once round, along it 64 turns of one strand."""
    y, x = grid(h, w)
    t = (y / h * 1 + x / w * 64 / 1) % 1  # one strand per turn of the pattern
    lay = np.sin(np.pi * t)
    # Yarn inside a strand lies the other way.
    yarn = .5 + .5 * np.sin(2 * np.pi * (x / w * 384 - y / h * 6 + .25 * fbm(h, w, 6, 128, 'yarn', 2)))
    hair = fbm(h, w, 32, 512, 'hair', 2)
    c = ramp(lay ** .6 * .62 + yarn * .2 + hair * .18, (.05, 0x2e2317), (.45, 0x79623f), (.75, 0x9f8557), (1, 0xbda576))
    c = over(c, 0x3a3024, .5 * sm(.5, .75, fbm(h, w, 2, 22, 'ropedirt', 4)))
    return c, 5.2 * lay ** .7 + .9 * yarn + .6 * hair, .88 + .08 * hair


def rust(h, w, key, much):
    """How far rust has come, 0 to 1, and what it looks like."""
    n = fbm(h, w, h / 40, w / 40, key + 'r', 6, .6)
    m = sm(much, much + .13, n)
    spots = sm(.68, .76, fbm(h, w, h / 9, w / 9, key + 's', 2))
    return np.maximum(m, spots * .8), ramp(fbm(h, w, h / 10, w / 10, key + 'c', 4), (.25, 0x3a1f12), (.5, 0x6a3a1e), (.75, 0x8b5227))


def iron(h, w):
    m, c2 = rust(h, w, 'iron', .52)
    n = fbm(h, w, 8, 128, 'ironn', 4)
    c = ramp(n, (.2, 0x2c2a29), (.6, 0x454240), (.9, 0x5a5652))
    c = c * (1 - m[..., None] * .8) + c2 * m[..., None] * .8
    s = lines(h, w, 7, 30, 'irons', .012) * .5
    return over(c, 0x8c8780, s * (1 - m)), n * 1.2 + m * 1.6 * fbm(h, w, 30, 480, 'pit', 2) - s, .5 + .36 * m + .1 * n


def paint(h, w):
    """Blue-grey enamel of a lantern: chipped, chalky, black with soot in places."""
    n = fbm(h, w, 3, 48, 'painta', 5)
    chip = sm(.62, .645, fbm(h, w, 5, 80, 'chip', 5, .62))
    c = ramp(n, (.2, 0x313b40), (.55, 0x465257), (.85, 0x5e686a))
    c = over(c, 0x77858a, .4 * sm(.55, .8, fbm(h, w, 2, 30, 'chalk', 4)))
    halo = sm(.585, .63, fbm(h, w, 5, 80, 'chip', 5, .62))
    c = over(c, 0x5b3520, halo * .55)
    c = c * (1 - chip[..., None]) + ramp(fbm(h, w, 14, 220, 'chipc', 3), (.3, 0x3b2316), (.6, 0x63381f), (.8, 0x55504c)) * chip[..., None]
    c = over(c, 0x14120f, .5 * sm(.58, .8, fbm(h, w, 2, 16, 'soot', 4)))
    return c, -chip * 2.4 + n * .5, .42 + .4 * chip + .16 * n


def zinc(h, w):
    """Galvanised sheet: the flowers of the zinc, a grey bloom, streaks from the rim, a ring of old water."""
    y, x = grid(h, w)
    r = rng('zinc')
    pts = np.stack([r.uniform(0, h, 900), r.uniform(0, w, 900)], 1).astype(F)
    best, who = np.full((h, w), 1e9, F), np.zeros((h, w), int)
    for i, (py, px) in enumerate(pts):
        d = np.maximum(np.abs(y - py) + .35 * np.abs((x - px + w / 2) % w - w / 2), np.abs((x - px + w / 2) % w - w / 2))
        near = d < best
        best, who = np.where(near, d, best), np.where(near, i, who)
    flower = r.random(900).astype(F)[who]
    bloom = sm(.42, .72, fbm(h, w, 3, 10, 'bloom', 5))
    streak = fbm(h, w, 1, 70, 'streak', 4) * .6 + .4 * fbm(h, w, 2, 160, 'streak2', 2)
    c = ramp(flower * .45 + .25 * fbm(h, w, 40, 140, 'zn', 2) + .3 * streak, (.2, 0x6c7072), (.55, 0x8a8e8e), (.9, 0xa5a8a5))
    c = over(c, 0xb0b0a8, bloom * .4)
    m, c2 = rust(h, w, 'zincr', .66)
    m = m * sm(.52, .74, fbm(h, w, 3, 9, 'few', 3))
    low = sm(.62, 1, y / h + .25 * (streak - .5))
    m = np.maximum(m * .9, low * sm(.5, .72, fbm(h, w, 8, 30, 'foot', 4)))
    c = c * (1 - m[..., None] * .75) + c2 * m[..., None] * .75
    c = over(c, 0x3c352c, .55 * low * sm(.35, .7, streak) + .35 * sm(.62, .78, streak) * (1 - bloom))
    dent = fbm(h, w, 3, 9, 'dent', 2)
    return c, dent * 9 + flower * .35 + m * 1.2, .38 + .22 * bloom + .34 * m + .1 * flower


def brass(h, w):
    n = fbm(h, w, 5, 6, 'brass', 5)
    c = over(ramp(n, (.2, 0x6b4f23), (.6, 0x947038), (.9, 0xb18c4b)), 0x3d3a26, .7 * sm(.52, .74, fbm(h, w, 4, 4, 'tarn', 5)))
    s = lines(h, w, 8, 6, 'brs', .015) * .5
    return over(c, 0xcaa765, s * .6), n * .8 - s, .4 + .25 * n


# ---------- paper

def crumple(h, w, key, cells=5, folds=26):
    """Paper that has been pressed together and smoothed out: flat facets that meet in sharp creases. Height 0..1, creases 0..1."""
    r = rng('crumple', key)
    y, x = grid(h, w)
    high, crease = np.zeros((h, w), F), np.zeros((h, w), F)
    for i in range(folds):
        a, cy, cx = r.uniform(0, math.pi), r.uniform(0, h), r.uniform(0, w)
        dx = (x - cx + w / 2) % w - w / 2
        d = dx * math.cos(a) + (y - cy) * math.sin(a) + 6 * (value(h, w, h / 60, w / 60, f'{key}{i}') - .5)
        along = np.exp(-((-dx * math.sin(a) + (y - cy) * math.cos(a)) / r.uniform(50, 150)) ** 2) * sm(w * .5, w * .3, np.abs(dx))
        high += np.exp(-np.abs(d) / r.uniform(9, 30)) * along * r.choice((-1, 1)) * r.uniform(.4, 1)
        crease = np.maximum(crease, sm(1.7, .2, np.abs(d)) * along * r.uniform(.4, 1))
    return high, crease


def kraft(h, w, key='kraft'):
    high, crease = crumple(h, w, key, folds=44)
    fibre = fbm(h, w, h / 2.5, w / 16, key + 'f', 2)
    c = ramp(.55 * fbm(h, w, h / 90, w / 90, key + 'a', 5) + .45 * fibre, (.2, 0x6d553a), (.5, 0x8d7150), (.85, 0xa58a66))
    c = over(c, 0xbba27d, crease * .5 * sm(-.1, .3, high))
    c = over(c, 0x4e3a25, crease * .45 * sm(.1, -.3, high) + .45 * sm(.6, .78, fbm(h, w, h / 70, w / 70, key + 's', 5)))
    return c, high * 7 + fibre * .5, .84 + .08 * fibre


def star(cx, cy, r1, r2, n=5, turn=-math.pi / 2):
    return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(turn + i * math.pi / n), cy + (r1 if i % 2 == 0 else r2) * math.sin(turn + i * math.pi / n)) for i in range(2 * n)]


def bat(cx, cy, s):
    half = [(0, -.16), (.05, -.3), (.1, -.17), (.22, -.12), (.42, -.34), (.75, -.4), (1, -.22), (.83, -.1), (.8, .12), (.6, -.01), (.5, .17), (.33, .03), (.2, .2), (.08, .12), (0, .32)]
    return [(cx + s * x, cy + s * y) for x, y in half] + [(cx - s * x, cy + s * y) for x, y in half[-2:0:-1]]


def label(h, w, k):
    """What a stand by the road sells. Every name is a real one with one letter changed; the pictures are my own."""
    m = np.zeros((h, w), F)
    y, x = grid(h, w)
    if k == 0:
        ground, dark, light = 0xa98f5a, 0x1f1c1c, 0x7c2a22
        c = np.broadcast_to(rgb(ground), (h, w, 3)).copy()
        c = over(c, light, sm(h * .74, h * .75, y) + sm(h * .1, h * .09, y))
        for cx in (w * .27, w * .77):
            c = over(c, 0xc9b27c, poly(h, w, star(cx, h * .37, 74, 40, 16)))
            c = over(c, dark, poly(h, w, bat(cx, h * .37, 78)))
            c = over(c, 0xd8c79a, text(h, w, 'BLACK BAT', cx, h * .87, 25, 1, .028))
        c = over(c, 0xd8c79a, text(h, w, '1.75 IN. MORTAR SHELLS', w * .27, h * .045, 9, 1, .01) + text(h, w, 'LIGHT FUSE. GET AWAY.', w * .77, h * .045, 9, 1, .01))
    elif k == 1:
        c = np.broadcast_to(rgb(0x28384a), (h, w, 3)).copy()
        c = over(c, 0x8f3a2b, sm(26, 24, np.abs(y - h * .5 - 22 * np.sin(x / w * 4 * math.pi)) - 26))
        for cx in (w * .25, w * .75):
            c = over(c, 0x141b24, text(h, w, 'EXCALIBER', cx + 3, h * .5 + 3, 40, .72, .035, .15))
            c = over(c, 0xd9c48c, text(h, w, 'EXCALIBER', cx, h * .5, 40, .72, .03, .15))
            c = over(c, 0xb9bfc0, poly(h, w, [(cx - 3, h * .08), (cx, h * .03), (cx + 3, h * .08), (cx + 3, h * .25), (cx + 16, h * .25), (cx + 16, h * .28), (cx - 16, h * .28), (cx - 16, h * .25), (cx - 3, h * .25)]))
            c = over(c, 0xb9a56f, text(h, w, 'SIX BREAKS  60 GRAMS', cx, h * .86, 11, 1, .012))
    elif k == 2:
        c = np.broadcast_to(rgb(0xb8a47a), (h, w, 3)).copy()
        ray = ((np.arctan2(y - h * .55, (x % (w / 2)) - w * .25) / math.pi * 9) % 1)
        c = over(c, 0x8c4a2c, sm(.44, .47, ray) * sm(1, .97, ray) * .8)
        for cx in (w * .25, w * .75):
            c = over(c, 0x2c4034, sm(1.02, .98, np.hypot((x - cx) / 104, (y - h * .52) / 42)))
            c = over(c, 0xd3bf86, text(h, w, 'WANDA', cx, h * .52, 40, .95, .04))
            c = over(c, 0x2a1d17, text(h, w, 'TEXAS THUNDER', cx, h * .1, 13, 1.1, .02) + text(h, w, 'SHOOTS FLAMING BALLS', cx, h * .92, 9, 1.05, .012))
    else:
        c = np.broadcast_to(rgb(0x6e241f), (h, w, 3)).copy()
        band = (x * .5 + y) % 56
        c = over(c, 0x571a18, sm(27, 28, band) * sm(56, 55, band))
        c = over(c, 0xc8b27e, sm(h * .66, h * .665, y) * sm(h * .92, h * .915, y))
        for cx in (w * .25, w * .75):
            c = over(c, 0xc8b27e, poly(h, w, star(cx, h * .34, 56, 23)))
            c = over(c, 0x2a1512, text(h, w, 'LONE SPAR', cx, h * .79, 28, .9, .03))
    high, crease = crumple(h, w, f'label{k}', folds=20)
    wear = np.maximum(crease * .9, sm(.62, .7, fbm(h, w, 7, 16, f'wear{k}', 5)) * .55)
    c = over(c, 0xb7a583, wear * .75)
    seam = sm(3, 1, np.abs(x - 6))
    c = over(c * (.8 + .3 * fbm(h, w, 3, 6, f'fade{k}', 4))[..., None], 0x5d4a33, .3 * sm(.5, .8, fbm(h, w, 4, 9, f'ls{k}', 5)) + seam * .6)
    c = over(c, 0x6b5539, sm(5, 1, np.minimum(y, h - y) + 5 * (fbm(h, w, 6, 40, f'torn{k}', 3) - .5)) * .8)
    return c, high * 4 - seam * 2, .62 + .25 * wear


def writing(h, w, key, left, right, top, bottom, step, size, words=6):
    """A quick hand that nobody can read."""
    r, m = rng('hand', key), np.zeros((h, w), F)
    y = top
    while y < bottom:
        x = left + r.uniform(0, 6)
        end_ = right - r.uniform(0, .25) * (right - left)
        while x < end_:
            n = min(int(r.integers(3, 9)), int((right - x) / size))  # no word runs over the edge
            if n < 2:
                break
            t = np.linspace(0, n * 2 * math.pi, n * 7)
            tall = np.where(r.random(n) < .28, r.uniform(1.7, 2.4, n), 1)[np.minimum((t / (2 * math.pi)).astype(int), n - 1)]
            px = x + t / (2 * math.pi) * size * .95 + size * .33 * np.sin(t)
            py = y - size * .5 * tall * (1 - np.cos(t)) + r.uniform(-1, 1)
            m = np.maximum(m, stroke(h, w, np.stack([px + (y - py) * .3, py], 1), 1.5 + .7 * np.sin(t * .5) ** 2, 2))
            x += n * size * .95 + size * 1.3
        y += step
    return m


def old_paper(h, w, key, pale=0xc9b88f, dark=0x9b8258):
    n = fbm(h, w, 4, 4, key + 'p', 6)
    c = ramp(n, (.25, dark), (.55, pale), (.9, pale))
    y, x = grid(h, w)
    edge = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) + 26 * (fbm(h, w, 9, 9, key + 'e', 4) - .5)
    c = over(c, 0x7a6038, sm(30, 0, edge) * .55)
    return over(c, 0x6d5532, .22 * sm(.74, .86, fbm(h, w, 60, 60, key + 'fox', 2))), n


def page(h, w):
    c, n = old_paper(h, w, 'page')
    y, x = grid(h, w)
    c = over(c, 0x6f7f86, .35 * sm(1.1, .3, np.abs((y - 52) % 24 - 12)) * sm(46, 50, y))
    for at in (.13, .7, .84):
        c = over(c, 0x8a3c31, .6 * sm(1.3, .4, np.abs(x - w * at)))
    ink = writing(h, w, 'page', w * .16, w * .68, 60, h - 60, 24, 7.5)
    ink = np.maximum(ink, writing(h, w, 'sum', w * .73, w * .83, 60, h - 60, 24, 5))
    c = over(c, 0x2b2320, ink * (.6 + .35 * value(h, w, 12, 12, 'inkd')))
    d = np.hypot(x - w * .62, (y - h * .78))
    c = over(c, 0x5b4023, .35 * sm(5, 1, np.abs(d - 44 + 3 * n)))
    return c, 3 * fbm(h, w, 3, 3, 'pagew', 2) + .4 * fbm(h, w, h / 3, w / 3, 'pageg', 1), .86 + .06 * n


def notice(h, w):
    high, crease = crumple(h, w, 'notice', folds=18)
    c, n = old_paper(h, w, 'notice')
    y, x = grid(h, w)
    fold = np.maximum(sm(2, .4, np.abs(x - w / 2)), sm(2, .4, np.abs(y - h / 2)))
    c = over(c, 0x2a211c, writing(h, w, 'notice', w * .12, w * .88, h * .2, h * .74, 38, 13) * .85)
    c = over(c, 0x2a211c, stroke(h, w, [(w * .3 + i * 6, h * .85 + 14 * math.sin(i * .9) * math.exp(-i * .05)) for i in range(34)], 2.4, 2) * .85)
    c = over(c, 0xd8caa4, np.maximum(crease, fold) * .4)
    c = over(c, 0x6d5532, sm(3, 5, np.abs(np.maximum(crease, fold))) * 0 + fold * .3)
    return c, high * 5 - fold * 2.5, .86 + .05 * n


def address(h, w):
    c, n = old_paper(h, w, 'address', 0xd0c4a4, 0xb09f7a)
    y, x = grid(h, w)
    frame = sm(1.6, .8, np.abs(np.maximum(np.abs(x - w / 2) / (w / 2 - 9), np.abs(y - h / 2) / (h / 2 - 9)) - 1) * h / 2)
    c = over(c, 0x7b2c26, frame * .8)
    c = over(c, 0x26262c, writing(h, w, 'address', w * .12, w * .82, 62, h - 24, 27, 9))
    c = over(c, 0x5a2a26, sm(1.6, .6, np.abs(np.hypot(x - w * .8, y - h * .28) - 24)) * .7 + sm(1.4, .5, np.abs(np.hypot(x - w * .8, y - h * .28) - 15)) * .6)
    return c, crumple(h, w, 'address', folds=8)[0] * 3, .8 + .1 * n


def stripes(h, w):
    y, x = grid(h, w)
    c = over(np.broadcast_to(rgb(0xb9a77d), (h, w, 3)).copy(), 0x7a2c25, sm(.48, .52, ((x + y * 1.143) / 48) % 1) * sm(1, .96, ((x + y * 1.143) / 48) % 1))
    high, crease = crumple(h, w, 'stripes', folds=26)
    c = over(c * (.78 + .32 * fbm(h, w, 4, 8, 'strf', 4))[..., None], 0xc0b18d, crease * .6)
    return over(c, 0x50402c, .35 * sm(.55, .75, fbm(h, w, 4, 9, 'strs', 4))), high * 5, .78 + .1 * crease


def tissue(h, w):
    high, crease = crumple(h, w, 'tissue', folds=46)
    c = ramp(fbm(h, w, 4, 8, 'tissue', 4), (.2, 0x34494f), (.6, 0x4a636a), (.9, 0x5d777c))
    return over(over(c, 0x8b9b98, crease * .55), 0x22292a, sm(.1, -.5, high) * .4), high * 6, .7 + .12 * crease


def inside(h, w):
    n = fbm(h, w, 8, 8, 'inside', 4)
    return ramp(n, (.2, 0x2a2018), (.6, 0x4c3a29), (.9, 0x65503a)), n, np.full((h, w), .92, F)


def leaves(h, w):
    """The cut edge of a book: sheets lying on each other."""
    y, x = grid(h, w)
    n = fbm(h, w, h / 2.2, 6, 'leaves', 2, .8)
    c = ramp(n, (.15, 0x6b5637), (.5, 0xa38d63), (.85, 0xc2ae82))
    return over(c, 0x57452b, .4 * sm(.55, .75, fbm(h, w, 2, 12, 'leafs', 4))), n * 2.2, np.full((h, w), .9, F)


def cover(h, w):
    """Calf that has been in many hands: tooled frame, scuffed corners, a paper label."""
    y, x = grid(h, w)
    grain = fbm(h, w, h / 6, w / 6, 'calf', 3)
    n = fbm(h, w, 6, 5, 'calfn', 5)
    c = ramp(n * .7 + grain * .3, (.2, 0x2f1a14), (.5, 0x4b2b20), (.85, 0x6a4230))
    q = np.maximum(np.abs(x - w / 2) - (w / 2 - 40), np.abs(y - h / 2) - (h / 2 - 40))
    tool = np.maximum(sm(2, .6, np.abs(q)), sm(1.4, .5, np.abs(q + 8)))
    c = over(c, 0x8b6b38, tool * .5 * sm(.3, .6, value(h, w, 40, 40, 'gold')))
    side = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) + 22 * (fbm(h, w, 14, 12, 'scuff', 4) - .5)
    worn = np.maximum(sm(14, 0, side), .7 * sm(.67, .76, fbm(h, w, 9, 7, 'scuff2', 5)))
    c = over(c, 0x8d6a4c, worn * .7)
    lab = sm(1, 0, np.maximum(np.abs(x - w / 2) - 92, np.abs(y - h * .27) - 44) + 3 * (value(h, w, 60, 50, 'lab') - .5))
    paper_, _ = old_paper(h, w, 'lab')
    c = c * (1 - lab[..., None]) + paper_ * lab[..., None]
    c = over(c, 0x2b2320, writing(h, w, 'title', w / 2 - 74, w / 2 + 76, h * .27 - 10, h * .27 + 34, 32, 10) * lab)
    return c, grain * 1.7 - tool * 2.2 + lab * 2 - worn * .6, .5 + .3 * worn + .3 * lab + .08 * grain


def cloth(h, w):
    """Book cloth for spines, and the coarse weave under it."""
    y, x = grid(h, w)
    weave = .5 + .25 * np.sin(x * 1.7) + .25 * np.sin(y * 1.7)
    n = fbm(h, w, 4, 12, 'cloth', 5)
    c = ramp(n * .8 + weave * .2, (.2, 0x27180f), (.5, 0x41271b), (.85, 0x5d3b2a))
    c = over(c, 0x7a5a40, .4 * sm(.6, .82, fbm(h, w, 9, 30, 'clothw', 5)))
    for at in (.2, .5, .8):
        c = over(c, 0x8b6b38, sm(3, 1.5, np.abs(x - w * at)) * .5)
    return c, weave * 1.2 + n, .68 + .2 * n


def feather(h, w):
    """Lies along x, quill at the left. Barbs run out and forward from the shaft."""
    y, x = grid(h, w)
    d = np.abs(y - h / 2)
    barb = .5 + .5 * np.sin((x - d * 1.5) * .95 + 2 * value(h, w, 6, 30, 'barb'))
    split = tap(sm(.74, .8, value(h, w, 1, 30, 'split')), y * 0, x - d * 1.5) * sm(12, 30, d)
    c = ramp(.45 * barb + .55 * fbm(h, w, 5, 14, 'feather', 4), (.2, 0x8f8672), (.6, 0xbdb49d), (.9, 0xd2cab4))
    c = over(c, 0x4a4132, sm(.6, 1.02, x / w + .12 * (value(h, w, 5, 9, 'tip') - .5)) * .75 + split * .5)
    shaft = sm(4.5, 2.5, d * (1 + x / w))
    c = over(c, 0xcdbb8e, shaft)
    c = over(c, 0x231d1a, shaft * sm(.075, .02, x / w))
    return c, barb * 1.4 * (1 - shaft) + shaft * 5 - split * 2, .82 - .3 * shaft


def wax(h, w):
    n = fbm(h, w, 4, 4, 'wax', 4)
    c = ramp(n, (.2, 0x501512), (.6, 0x6f1f1a), (.9, 0x8a3329))
    y, x = grid(h, w)
    mark = poly(h, w, star(w / 2, h / 2, 34, 15, 6))
    return over(c, 0x3d0f0d, .4 * (soft(mark, 2) - mark * .6)), n * 3 - 4 * soft(mark, 1), .38 + .15 * n


def paint_all():
    colour, high, rough = np.zeros((SIZE, SIZE, 3), F), np.zeros((SIZE, SIZE), F), np.full((SIZE, SIZE), .8, F)
    normal = np.zeros((SIZE, SIZE, 2), F)
    made = dict(rope=rope, iron=iron, paint=paint, zinc=zinc, kraft=kraft, page=page, cover=cover, notice=notice, address=address, stripes=stripes, brass=brass, feather=feather, leaves=leaves, inside=inside, wax=wax, tissue=tissue, cloth=cloth)
    for k in range(3):
        made[f'plank{k}'] = lambda h, w, k=k: plank(h, w, k)
    made['print'] = lambda h, w: plank(h, w, 3, (('LONE SPAR FIREWORKS', 609, 62, .82), ('HANDLE WITH CARE', 1630, 46, .8)))
    for k in range(4):
        made[f'label{k}'] = lambda h, w, k=k: label(h, w, k)
    for k in range(2):
        made[f'end{k}'] = lambda h, w, k=k: end(h, w, k)
    for name, (x, y, w, h) in RECTS.items():
        c, z, r = made[name](h, w)
        # Slopes along the sheet, right and down: that is how three.js reads a picture without tangents. Every patch closes on itself or ends in a rim that nobody uses, so wrapping is right for all.
        gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2
        gy = np.gradient(z, axis=0)
        normal[y:y + h, x:x + w] = np.stack([-gx, -gy], -1) * .5
        colour[y:y + h, x:x + w], rough[y:y + h, x:x + w] = np.clip(c, .012, .9), np.clip(r, .05, 1)
        high[y:y + h, x:x + w] = z
    n = np.dstack([normal, np.ones((SIZE, SIZE), F)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    data = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, rough])
    byte = lambda a: np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)
    return byte(colour), byte(data)
