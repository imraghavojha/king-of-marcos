"""Turns the raw bakes into colour, occlusion-roughness-metal and normal maps.  python3 finish.py <weapon...>

Everything is evaluated in object space from the baked position map, so nothing breaks at texture seams. Fine relief
(grain, checkering, lettering) is a height function sampled three times along the surface.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
WORK = Path('/tmp/kom-weapons')
SCANS = ROOT / 'refs/weapons/tex'  # CC0 veneer and leather scans, listed in README.md
Image.MAX_IMAGE_PIXELS = None
MATS = eval(next(l for l in (HERE / 'kit.py').read_text().replace('\n        ', ' ').split('\n') if l.startswith('MATS =')).split('=', 1)[1])
MID = {n: i for i, n in enumerate(MATS)}
F = np.float32

lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
rgb = lambda *c: lin(np.array(c, F) / 255).astype(F)
lum = lambda c: c @ np.array([.2126, .7152, .0722], F)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- noise

rng = np.random.default_rng(4)
VOL = rng.random((8, 64, 64, 64), dtype=F)


POOL = ThreadPoolExecutor(6)


def noise(p, f, k=0):
    """Smooth value noise, 0..1. f: cells per metre, one number or one per axis."""
    if len(p) < 60000:
        return _noise(p, f, k)
    return np.concatenate(list(POOL.map(lambda q: _noise(q, f, k), np.array_split(p, len(p) // 60000 + 1))))


def _noise(p, f, k):
    q = p * np.asarray(f, F) + F(17.3 * (k + 1))
    i = np.floor(q)
    t = q - i
    t = t * t * (3 - 2 * t)
    i = i.astype(np.int32) & 63
    j = (i + 1) & 63
    v = VOL[k & 7]
    x, y, z = t.T
    a = v[i[:, 0], i[:, 1], i[:, 2]] * (1 - z) + v[i[:, 0], i[:, 1], j[:, 2]] * z
    b = v[i[:, 0], j[:, 1], i[:, 2]] * (1 - z) + v[i[:, 0], j[:, 1], j[:, 2]] * z
    c = v[j[:, 0], i[:, 1], i[:, 2]] * (1 - z) + v[j[:, 0], i[:, 1], j[:, 2]] * z
    d = v[j[:, 0], j[:, 1], i[:, 2]] * (1 - z) + v[j[:, 0], j[:, 1], j[:, 2]] * z
    return (a * (1 - y) + b * y) * (1 - x) + (c * (1 - y) + d * y) * x


def fbm(p, f, k=0, o=4):
    s, a, t = 0, .5, 0
    for i in range(o):
        s = s + a * noise(p, np.asarray(f, F) * 2.03 ** i, k + i)
        t += a
        a *= .55
    return s / t


def scratches(p, k=0, across=420, along=9, thin=.006):
    """Long thin marks in a few directions."""
    out = 0
    for i, d in enumerate(((.3, 1, .15), (-.2, .8, .6), (.1, .5, -.9))):
        d = np.array(d, F) / np.linalg.norm(d)
        u = np.cross(d, (1, 0, 0)); u /= np.linalg.norm(u)
        w = np.cross(d, u)
        q = p @ np.stack([d * along, u * across, w * across], 1).astype(F)
        n = noise(q, 1, k + i)
        out = np.maximum(out, (1 - sm(0, thin, np.abs(n - .5))) * sm(.66, .82, noise(p, 110, k + i + 3)))
    return out


# ---------- images laid on to the surface

@lru_cache(None)
def scan(name):
    im = Image.open(SCANS / (name + '.jpg')).convert('RGB')
    a = np.asarray(im, F) / 255
    if name in ('oak_veneer_01', 'walnut_veneer'):
        a = a.transpose(1, 0, 2)
    return a


def tap(img, u, v):
    """Bilinear, wrapping. u right, v up, in image units."""
    h, w = img.shape[:2]
    x, y = u * w - .5, -v * h - .5
    i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    s, t = (x - i).astype(F), (y - j).astype(F)
    if img.ndim == 3:
        s, t = s[:, None], t[:, None]
    i0, i1, j0, j1 = i % w, (i + 1) % w, j % h, (j + 1) % h
    return (img[j0, i0] * (1 - s) + img[j0, i1] * s) * (1 - t) + (img[j1, i0] * (1 - s) + img[j1, i1] * s) * t


FONTS = {'sans': ('/System/Library/Fonts/Helvetica.ttc', 1), 'din': ('/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf', 0), 'serif': ('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 0)}
PX = 25000  # pixels per metre in stamps


@lru_cache(None)
def stamp(kind, arg, size, font='sans'):
    """Greyscale mask with a known size in metres."""
    if kind == 'text':
        file, idx = FONTS[font]
        f = ImageFont.truetype(file, int(size * PX * 1.35), index=idx)
        b = f.getbbox(arg)
        im = Image.new('L', (b[2] - b[0] + 16, b[3] - b[1] + 16))
        ImageDraw.Draw(im).text((8 - b[0], 8 - b[1]), arg, 255, f)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), F) / 255


@lru_cache(None)
def region(poly, soft):
    """Filled outline. Returns the mask and the corner it starts from."""
    p = np.array(poly)
    res = 8000
    lo = p.min(0) - .004
    w, h = ((p.max(0) - lo + .004) * res).astype(int)
    im = Image.new('L', (int(w), int(h)))
    ImageDraw.Draw(im).polygon([tuple((q - lo) * res) for q in p], 255)
    d = ndimage.distance_transform_edt(np.asarray(im) > 0) / res - ndimage.distance_transform_edt(np.asarray(im) == 0) / res
    return d.astype(F), lo


def inside(q, poly, soft=.0002):
    """Signed distance in metres to an outline, positive inside."""
    d, lo = region(tuple(map(tuple, poly)), soft)
    y, x = (q[:, 1] - lo[1]) * 8000, (q[:, 0] - lo[0]) * 8000
    return ndimage.map_coordinates(d, [y, x], order=1, mode='constant', cval=-.01).astype(F)


AXES = {'right': ((0, 1, 0), (0, 0, 1), (1, 0, 0)), 'left': ((0, -1, 0), (0, 0, 1), (-1, 0, 0)), 'top': ((0, 1, 0), (-1, 0, 0), (0, 0, 1)), 'back': ((1, 0, 0), (0, 0, 1), (0, -1, 0)),
        'bottom': ((0, 1, 0), (1, 0, 0), (0, 0, -1)), 'front': ((-1, 0, 0), (0, 0, 1), (0, 1, 0))}


class Surf:
    """The covered texels of one weapon, flat."""


def side_mask(s, face):
    return sm(.55, .75, s.N @ np.array(AXES[face][2], F))


# ---------- relief

def knurls(s, p, look):
    """Checkering and stippling panels: height in metres, and a mask."""
    h = np.zeros(len(p), F)
    m = np.zeros(len(p), F)
    for c in look.get('panels', []):
        sel = s.is_(c['on'])
        if 'x' in c:
            sel = sel & (np.sign(p[:, 0]) == c['x'])
        i = np.flatnonzero(sel)
        if not len(i):
            continue
        q = p[i]
        yz = q[:, 1:3]
        if 'poly' in c:
            d = inside(yz, c['poly'])
        else:
            y0, y1, z0, z1 = c['box']
            d = np.minimum(np.minimum(yz[:, 0] - y0, y1 - yz[:, 0]), np.minimum(yz[:, 1] - z0, z1 - yz[:, 1]))
        if 'minx' in c:
            d = np.minimum(d, np.abs(q[:, 0]) - c['minx'])
        k = sm(0, .0003, d)
        t, amp = c.get('pitch', .0012), c.get('depth', .00025)
        if c['kind'] == 'checker':
            a = np.radians(c.get('angle', 30))
            # Follow the curve of the wood: distance around the section, not the flat side view.
            r = c.get('wrap', 0)
            v = yz[:, 1] if not r else np.arctan2(yz[:, 1] - c['axis'], np.abs(q[:, 0])) * r
            e1 = np.abs(((yz[:, 0] * np.sin(a) + v * np.cos(a)) / t) % 1 - .5) * 2
            e2 = np.abs(((yz[:, 0] * np.sin(a) - v * np.cos(a)) / t) % 1 - .5) * 2
            v = np.minimum(1 - e1, 1 - e2)
            relief = np.minimum(v * 1.25, .8)
            edge = 1 - sm(.0002, .0007, np.abs(d - .0006))
            hh = (relief - 1) * amp * k - edge * amp * .8
        elif c['kind'] == 'stipple':
            n = noise(q, 1 / t, 2) * .65 + noise(q, 2.1 / t, 3) * .35
            hh = (sm(.38, .7, n) - .5) * amp * k
        elif c['kind'] == 'squares':
            e1, e2 = np.abs((yz[:, 0] / t) % 1 - .5) * 2, np.abs((yz[:, 1] / t) % 1 - .5) * 2
            hh = -sm(.55, .8, np.maximum(e1, e2)) * amp * k
        elif c['kind'] == 'grooves':
            a = np.radians(c.get('angle', 0))
            hh = -sm(.45, .75, np.abs(((yz[:, 0] * np.cos(a) + yz[:, 1] * np.sin(a)) / t) % 1 - .5) * 2) * amp * k
        elif c['kind'] == 'sink':
            hh = -k * amp
        h[i] += hh.astype(F)
        m[i] = np.maximum(m[i], k)
    return h, m


def marks(s, p, look):
    """Stamped and painted lettering: height, and a list of paint layers."""
    h = np.zeros(len(p), F)
    paint = []
    for c in look.get('marks', []):
        u, v, n = (np.array(a, F) for a in AXES[c['face']])
        i = np.flatnonzero((s.N @ n > c.get('facing', .6)) & (s.is_(c['on']) if 'on' in c else True) & (np.abs(p - np.array(c['at'], F)).max(1) < .13))
        if not len(i):
            continue
        im = stamp('text', c['text'], c['size'], c.get('font', 'sans'))
        q = p[i] - np.array(c['at'], F)
        a = np.radians(c.get('turn', 0))
        x, y = q @ u, q @ v
        x, y = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a)
        val = ndimage.map_coordinates(im, [im.shape[0] / 2 - y * PX, im.shape[1] / 2 + x * PX], order=1, mode='constant').astype(F)
        h[i] -= val * c.get('depth', .00012)
        if 'ink' in c:
            paint.append((i, val, rgb(*c['ink']), c.get('ink_rough', .5)))
    return h, paint


def wood_frame(p, look):
    """Along the stock, across it, and height, with the grain following the drop of the butt."""
    a = look.get('grain', 0.0)
    y = p[:, 1] * np.cos(a) + p[:, 2] * np.sin(a)
    z = p[:, 2] * np.cos(a) - p[:, 1] * np.sin(a)
    return y, p[:, 0], z


def veneer(s, p, look, name, scale=1.0):
    """A scan wrapped round the wood. Sides show the face of the board, top and bottom its edge."""
    y, x, z = wood_frame(p, look)
    img = scan(name)
    o = look.get('board', (.13, .37))
    w = s.N[:, 0] ** 2 ** 1
    w = sm(.28, .72, np.abs(s.N[:, 0]))[:, None]
    # The two sides are cuts through the same board a few centimetres apart.
    bend = .004 * noise(p, (0, 9, 9), 1)
    side = tap(img, y / scale + o[0] + (x > 0) * .021, (z + bend) / scale + o[1] + x * .35 / scale)
    top = tap(img, y / scale + o[0], (x * .8 + bend) / scale + o[1] + .055)
    return side * w + top * (1 - w)


def relief(s, p, look):
    h = np.zeros(len(p), F)

    def put(mats, f):
        i = np.flatnonzero(s.is_(mats))
        if len(i):
            h[i] += f(p[i], i).astype(F)
    lines = lambda f, a: lambda q, i: (noise(q, f, 1) - .5) * a
    put(('parkerised', 'frame'), lambda q, i: (noise(q, 7000, 1) - .5) * 1.2e-5 + (noise(q, 2500, 2) - .5) * 7e-6)
    put(('blued', 'steel_dark'), lines((4200, 90, 4200), 2.4e-6))
    put(('stainless',), lines((3800, 60, 3800), 5e-6))
    put(('polished', 'edge'), lines((2600, 2600, 90), 3.6e-6))
    put(('anodised', 'alu'), lambda q, i: (noise(q, 6500, 1) - .5) * 7e-6)
    put(('cast', 'casehard'), lambda q, i: (noise(q, 1700, 1) - .5) * 1.8e-5 + (noise(q, 5000, 2) - .5) * 7e-6)
    put(('polymer', 'bakelite'), lambda q, i: sm(.35, .75, noise(q, 3400, 1)) * 2.6e-5 + (noise(q, 7500, 2) - .5) * 1e-5)
    put(('polymer_smooth',), lambda q, i: (noise(q, 5200, 1) - .5) * 5e-6)
    put(('rubber',), lambda q, i: (noise(q, 4500, 1) - .5) * 1.4e-5)
    put(('forged',), lambda q, i: fbm(q, 70, 1, 2) * 4.5e-4 + sm(.5, .8, noise(q, 900, 3)) * -5e-5 + (noise(q, 3000, 4) - .5) * 2.4e-5)
    put(('cord',), lambda q, i: sm(0, 1, np.abs(np.sin((q[:, 1] * 1.0 + q[:, 0] * .6 + q[:, 2] * .6) * 2600))) * 1.6e-4 + noise(q, (6000, 900, 6000), 2) * 5e-5)
    put(('leather',), lambda q, i: -np.abs(noise(q, 900, 1) - .5) * -7e-5 + noise(q, 260, 2) * 9e-5)
    put(('tape',), lambda q, i: (np.maximum(np.abs(np.sin(q[:, 1] * 5200)), np.abs(np.sin(q[:, 2] * 5200 + q[:, 0] * 5200)))) * 1.6e-5 + fbm(q, 180, 2, 3) * 1.5e-4)
    put(('camo',), lambda q, i: np.where(np.sin(q[:, 1] * 3900) * np.sin(q[:, 2] * 3900 + q[:, 0] * 3900) > 0, np.abs(np.cos(q[:, 1] * 3900)), np.abs(np.cos(q[:, 2] * 3900 + q[:, 0] * 3900))) * 6e-5)
    put(('paper', 'cardboard'), lambda q, i: fbm(q, 900, 1, 3) * 3e-5)
    put(('hull', 'hull_green'), lambda q, i: np.abs(np.sin(np.arctan2(q[:, 0] - s.off(i)[0], q[:, 2] - s.off(i)[1]) * 32)) * 3e-5)
    put(('olive', 'white', 'red', 'enamel'), lambda q, i: (noise(q, 1500, 1) - .5) * 1.4e-5)
    put(('ash',), lambda q, i: -sm(.55, .85, noise(q, (3200, 55, 3200), 1)) * 5e-5 + fbm(q, (120, 14, 120), 2, 2) * 1.2e-4)
    put(('walnut',), lambda q, i: -sm(.60, .86, noise(q, (4200, 130, 4200), 1)) * look.get('pores', 1.0) * 2.2e-5)
    # Dents in hard use
    d = look.get('dents', .3)
    if d:
        put(('walnut', 'ash'), lambda q, i: -sm(.80, .93, noise(q, 210, 5)) * 2.6e-4 * d - scratches(q, 3, 700, 30) * 7e-5 * d)
        put(('blued', 'parkerised', 'stainless', 'anodised', 'black_oxide', 'polymer', 'polished', 'olive', 'white', 'casehard', 'frame'), lambda q, i: -scratches(q, 1) * 9e-6 * d)
    k, s.panel = knurls(s, p, look)
    t, s.paint = marks(s, p, look)
    return h + k + t


# ---------- colour

def colour(s, look, h0):
    n = len(s.P)
    P = s.P
    C, R, M = np.zeros((n, 3), F), np.full(n, .5, F), np.zeros(n, F)
    big, mid, fine = fbm(P, 45, 0, 3), fbm(P, 260, 2, 3), noise(P, 1800, 5)
    cv, cc, ao = s.convex, s.concave, s.ao
    age = look.get('wear', .5)

    # Where hands, holsters and racks rub.
    touch = np.zeros(n, F)
    for (x, y, z), r, a in look.get('touch', []):
        touch = np.maximum(touch, a * np.exp(-((P - np.array([x, y, z], F)) ** 2).sum(1) / (r * r)))
    # Bare edges come in runs, where the gun was knocked or carried, not as an outline.
    runs = sm(.38, .66, fbm(P, 75, 7, 3) + .30 * touch - .16 * (1 - age))
    rub = np.clip(cv * (.95 + .9 * touch), 0, 1.4)
    edge = sm(.52 - .16 * age, .95 - .16 * age, rub * (.60 + .75 * mid)) * np.clip(runs * (.30 + age) + touch * .8, 0, 1)
    # Thin layers look like edges to the bake, but tape and paper do not wear to bright metal.
    edge = edge * np.where(s.is_(('tape', 'cord', 'leather', 'camo', 'paper', 'cardboard', 'foil')), F(.12), F(1))
    scr = scratches(P, 2) * age
    rubbed = np.clip(touch * sm(.30, .80, mid * .7 + .3 * fine) * .8, 0, 1)
    grime = sm(.25, .8, cc * (.55 + .9 * mid)) * (1 - .6 * touch)
    up = np.clip(s.N[:, 2], 0, 1)
    dust = np.clip(look.get('dust', .3) * (.75 * grime + .30 * up * sm(.45, .8, big) * (.4 + .6 * fine)), 0, .8)
    # Greasy patches and finger ridges, seen only in the shine.
    prints = np.zeros(n, F)
    r2 = np.random.default_rng(look.get('seed', 3))
    for c in P[r2.integers(0, n, look.get('prints', 26))]:
        d = np.linalg.norm(P - c, axis=1)
        i = np.flatnonzero(d < .0095)
        q = d[i] + .0022 * noise(P[i], 330, 1)
        prints[i] = np.maximum(prints[i], (.35 + .65 * (np.sin(q * 2 * np.pi / .00052) > 0)) * (1 - sm(.0055, .0092, d[i])) * r2.uniform(.4, 1))
    smear = sm(.52, .75, fbm(P, (90, 40, 140), 6, 3))

    def on(*m):
        return np.flatnonzero(s.is_(m))

    def metal(i, base, rough, bare=(196, 192, 186), bare_rough=.27, show=1.0, metalness=1.0, tone=.10, brown=0.0):
        if not len(i):
            return
        c = rgb(*base) * (1 + tone * 2 * (big[i, None] - .5) + tone * (mid[i, None] - .5))
        # A worn oxide goes thin and grey before it goes bright.
        thin = np.clip(rubbed[i] * .75 + sm(.15, .6, rub[i] * (.6 + .6 * mid[i])) * .45 * age * (.3 + .7 * runs[i]), 0, 1)[:, None] * show
        c = c * (1 - .5 * thin) + rgb(118, 114, 110) * .5 * thin
        e = np.clip(edge[i] + scr[i] * .55 + rubbed[i] * sm(.62, 1.0, mid[i] * .6 + .25 * fine[i] + touch[i] * .35) * .6, 0, 1)[:, None] * show
        c = c * (1 - e) + rgb(*bare) * (1 - .12 * fine[i, None]) * e
        if brown:
            b = (sm(.62, .82, fbm(P[i], 340, 3, 4)) * brown * (1 - e[:, 0]))[:, None]
            c = c * (1 - b) + rgb(96, 60, 38) * b
        C[i] = c
        r = rough + .09 * (mid[i] - .5) + .10 * (big[i] - .5)
        r = r * (1 - e[:, 0]) + bare_rough * e[:, 0] + .14 * prints[i] * (rough < .5) + .07 * smear[i] - .08 * rubbed[i]
        R[i] = r
        M[i] = metalness + (1 - metalness) * e[:, 0]
        if brown:
            R[i] += b[:, 0] * .35
            M[i] -= b[:, 0] * .6

    def matte(i, base, rough, polish=.10, tone=.08, worn=None):
        if not len(i):
            return
        c = rgb(*base) * (1 + tone * 2 * (big[i, None] - .5) + tone * (mid[i, None] - .5))
        e = np.clip(edge[i] + .5 * scr[i], 0, 1)[:, None]
        c = c * (1 - e) + rgb(*(worn or [min(255, v + 16) for v in base])) * e
        C[i], R[i] = c, rough - polish * np.clip(touch[i] + .6 * edge[i], 0, 1) + .10 * (mid[i] - .5) + .05 * prints[i] - .05 * smear[i]

    metal(on('blued'), look.get('blued', (78, 80, 86)), look.get('blued_rough', .27), brown=look.get('rust', 0))
    metal(on('steel_dark'), (70, 70, 72), .34)
    metal(on('parkerised'), look.get('parkerised', (74, 74, 72)), .50, (150, 148, 144), .33, metalness=.9)
    metal(on('frame'), (70, 71, 73), .46, (150, 148, 144), .33, metalness=.9)
    metal(on('black_oxide'), (58, 58, 60), .40, show=.85)
    metal(on('cast'), look.get('cast', (82, 81, 80)), .52, (150, 146, 140), .36, metalness=.9, brown=look.get('rust', 0))
    metal(on('stainless'), (178, 175, 169), .30, (205, 202, 196), .2, tone=.05)
    metal(on('polished', 'edge'), (196, 194, 190), .17, (214, 212, 208), .12, tone=.04)
    metal(on('nickel'), (190, 184, 172), .22, tone=.04)
    metal(on('anodised'), look.get('anodised', (52, 53, 56)), .44, (176, 176, 178), .34, metalness=.55, show=.9)
    metal(on('alu'), (188, 189, 190), .38, (206, 206, 206), .28)
    metal(on('brass'), (206, 166, 92), .27, (226, 190, 116), .2, tone=.14)
    metal(on('gold'), (214, 170, 80), .22, tone=.04)
    metal(on('copper'), (206, 136, 100), .28, tone=.12)
    metal(on('lead'), (128, 128, 132), .5, (150, 150, 154), .4)
    metal(on('forged'), (104, 100, 95), .46, (182, 178, 170), .26, brown=look.get('rust', .35), tone=.2)
    metal(on('foil'), (196, 196, 200), .22, tone=.05)
    i = on('casehard')
    if len(i):  # mottled blue, straw and grey
        a, b = fbm(P[i], 130, 1, 3), fbm(P[i] + .03 * noise(P[i], 60, 4)[:, None], 170, 4, 3)
        metal(i, (138, 128, 116), .30, tone=.05)
        t = (sm(.40, .62, a) * .50)[:, None]
        C[i] = C[i] * (1 - t) + rgb(74, 88, 118) * t
        t = (sm(.50, .66, b) * .36)[:, None]
        C[i] = C[i] * (1 - t) + rgb(150, 116, 74) * t

    matte(on('polymer'), look.get('polymer', (43, 43, 45)), .58, .20, worn=(64, 64, 66))
    matte(on('polymer_smooth'), (40, 40, 42), .36)
    matte(on('bakelite'), (92, 40, 22), .32)
    matte(on('rubber'), look.get('rubber', (30, 29, 29)), .82, .12)
    matte(on('olive'), look.get('olive', (82, 85, 56)), .56, worn=(128, 126, 116), tone=.14)
    matte(on('white', 'enamel'), (214, 212, 204), .40, worn=(180, 176, 168), tone=.05)
    matte(on('red'), (158, 32, 26), .42, worn=(186, 70, 58))
    matte(on('hull'), look.get('hull', (150, 24, 22)), .36, worn=(172, 50, 44))
    matte(on('hull_green'), (36, 78, 44), .36)
    matte(on('paper'), look.get('paper', (176, 132, 84)), .78, tone=.16)
    matte(on('cardboard'), look.get('cardboard', (172, 40, 34)), .62, tone=.1, worn=(196, 160, 128))
    matte(on('cord'), look.get('cord', (164, 144, 108)), .88, tone=.25)
    matte(on('bone'), (206, 188, 150), .42, tone=.15)
    matte(on('tape'), look.get('tape', (52, 52, 54)), .62, tone=.12, worn=(94, 92, 90))
    matte(on('fibre'), look.get('fibre', (226, 64, 34)), .22)
    matte(on('dot'), (28, 34, 44), .05, 0)
    i = on('camo')
    if len(i):
        a, b, d = (fbm(P[i] * np.array([1, 1, 1.5], F), 34 * f, k, 3) for f, k in ((1, 0), (1.3, 3), (1.8, 5)))
        c = np.tile(rgb(126, 116, 88), (len(i), 1))
        for v, t, col in ((a, .52, (84, 88, 56)), (b, .55, (72, 56, 40)), (d, .62, (34, 34, 28))):
            q = sm(t, t + .012, v)[:, None]
            c = c * (1 - q) + rgb(*col) * q
        fade = .25 * sm(.4, .7, big[i, None])
        C[i], R[i] = (c * (1 - fade) + rgb(150, 142, 120) * fade) * (.8 + .4 * fine[i, None]), .9
    i = on('leather')
    if len(i):
        img = scan('brown_leather')
        C[i] = lin(tap(img, P[i, 1] / .2 + P[i, 0] / .2, P[i, 2] / .2 + P[i, 0] / .3)) * np.array(look.get('leather', (.9, .8, .75)), F)
        C[i] = C[i] * (1 - .5 * edge[i, None]) + rgb(150, 104, 66) * .5 * edge[i, None]
        R[i] = .62 - .2 * touch[i]
    for m, name, tint, scale, gam in (('walnut', look.get('veneer', 'walnut_veneer_02'), look.get('stain', (.150, .068, .034)), look.get('figure', .62), look.get('contrast', 1.75)),
                                      ('ash', look.get('haft', 'ash_veneer'), look.get('haft_stain', (.36, .22, .12)), .6, 1.5)):
        i = on(m)
        if not len(i):
            continue
        sub = Surf()
        sub.N = s.N[i]
        v = veneer(sub, P[i], look, name, scale)
        L = lin(v)
        g = lum(L)
        g = (g / np.median(g))[:, None]
        warm = L / lum(L)[:, None]
        c = np.array(tint, F) * g ** gam * (warm / warm.mean(0)) ** .8
        # Second, slower colour figure, like the dark streaks in a walnut blank
        y, x, z = wood_frame(P[i], look)
        band = noise(np.stack([y * 5, x * 30 + 3, z * 42 + .5 * noise(P[i], (8, 8, 8), 2)], 1), 1, 3)
        c = c * (1 - .42 * sm(.52, .78, band))[:, None]
        oil = np.clip(.8 * touch[i] + .6 * cc[i], 0, 1)[:, None]
        c = c * (1 - .38 * oil)
        e = (np.clip(edge[i] * .8 + .6 * scr[i], 0, 1) * look.get('bare_wood', .7))[:, None]
        c = c * (1 - e) + np.array(look.get('raw', (.27, .165, .095)), F) * g ** .8 * e
        p = s.panel[i][:, None]
        c = c * (1 - .30 * p)
        C[i] = c
        gloss = look.get('varnish', .34)
        r = gloss + .10 * (mid[i] - .5) + .05 * (1 - np.clip(g[:, 0], 0, 1.5)) + .10 * prints[i] + .06 * smear[i]
        R[i] = r * (1 - e[:, 0]) + .62 * e[:, 0] + .20 * p[:, 0]
    # Whatever has no recipe shows up loudly.
    miss = np.flatnonzero(R == .5)
    if len(miss) and (C[miss].sum(1) == 0).any():
        print('  no material for', {MATS[k] for k in np.unique(s.id[miss])})

    # Powder fouling at the muzzle and breech
    for (x, y, z), r, a in look.get('soot', []):
        d = np.sqrt(((P - np.array([x, y, z], F)) ** 2).sum(1))
        k = (a * (1 - sm(.35 * r, r, d + .3 * r * (mid - .5))))[:, None]
        C = C * (1 - k) + rgb(44, 42, 40) * k
        R += .28 * k[:, 0]
        M *= 1 - .7 * k[:, 0]
    # Finger dirt darkens recesses, dust lies over it
    g = (grime * look.get('grime', .5))[:, None]
    C = C * (1 - .55 * g)
    R += .14 * g[:, 0]
    k = dust[:, None]
    C = C * (1 - k * .55) + rgb(146, 130, 108) * k * .55
    R += .35 * dust * (1 - R)
    M *= 1 - .7 * dust
    for i, v, col, r in s.paint:
        v = (v * sm(.15, .5, mid[i] + .25))[:, None]
        C[i] = C[i] * (1 - v) + col * v
        R[i] = R[i] * (1 - v[:, 0]) + r * v[:, 0]
        M[i] *= 1 - v[:, 0]
    if 'over' in look:
        look['over'](s, C, R, M, globals())
    return np.clip(C, .012, .95), np.clip(R, .07, 1), np.clip(M, 0, 1)


def load(name):
    d = WORK / name
    raw = {k: np.load(d / (k + '.npy')) for k in ('normal', 'mask', 'pos', 'id', 'flat', 'tangent')}
    size = raw['pos'].shape[0]
    cover = (raw['pos'].sum(2) > .5) & (raw['id'][:, :, 0] > .001) & (raw['tangent'].sum(2) > .5)
    s = Surf()
    s.size, s.cover = size, cover
    s.P = (raw['pos'][cover] - 4).astype(F)
    unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6)
    # Blender stores object normals with y up and z back to front of ours: undo that.
    s.N = unit(raw['normal'][cover] * 2 - 1).astype(F)
    s.F = unit(raw['flat'][cover] * 2 - 1).astype(F)
    t = raw['tangent'][cover] - 4
    s.T = unit(t - s.F * (t * s.F).sum(1, keepdims=True)).astype(F)
    s.B = np.cross(s.F, s.T).astype(F)
    m = raw['mask'][cover]
    s.convex, s.concave, s.ao = np.clip((1 - m[:, 0]) * 2, 0, 1), np.clip((1 - m[:, 1]) * 1.6, 0, 1), m[:, 2]
    s.id = np.clip(np.rint(raw['id'][cover][:, 0] * 64).astype(int) - 1, 0, len(MATS) - 1)
    s.is_ = lambda names: np.isin(s.id, [MID[k] for k in ([names] if isinstance(names, str) else names)])
    return s


def compose(name, look):
    s = load(name)
    s.off = lambda i: look.get('hull_at', (0, 0))
    n = len(s.P)
    eps = F(look.get('eps', 7e-5))
    h = [np.empty(n, F) for _ in range(3)]
    hold = s.P
    h[0] = relief(s, hold, look)
    keep = s.panel, s.paint
    h[1] = relief(s, hold + s.T * eps, look)
    h[2] = relief(s, hold + s.B * eps, look)
    s.panel, s.paint = keep
    C, R, M = colour(s, look, h[0])
    tn = np.stack([(s.N * a).sum(1) for a in (s.T, s.B, s.F)], 1)
    tn[:, 2] = np.maximum(tn[:, 2], .15)
    tn /= np.linalg.norm(tn, axis=1, keepdims=True)
    g = np.stack([(h[0] - h[1]) / eps, (h[0] - h[2]) / eps], 1)
    # Relief too fine for a texel becomes roughness instead of sparkle.
    R = np.sqrt(np.clip(R ** 2 + .10 * np.clip((g ** 2).sum(1), 0, .5) * (1 - s.panel), 0, 1))
    tn[:, :2] += np.clip(g, -1.4, 1.4)
    tn /= np.linalg.norm(tn, axis=1, keepdims=True)
    near = ndimage.distance_transform_edt(~s.cover, return_distances=False, return_indices=True)

    def spread(v):
        a = np.zeros((s.size, s.size, v.shape[1]), F)
        a[s.cover] = v
        return a[near[0], near[1]][::-1]
    out = WORK / name
    maps = {'color': spread(C), 'orm': spread(np.stack([np.clip(s.ao * 1.08, 0, 1), R, M], 1)), 'normal': spread(tn)}
    for res in (2048, 1024, 512):
        k = s.size // res
        for key, a in maps.items():
            b = a.reshape(res, k, res, k, 3).mean((1, 3)) if k > 1 else a
            if key == 'color':
                b = srgb(b)
            if key == 'normal':
                b = b / np.linalg.norm(b, axis=2, keepdims=True) * .5 + .5
            b = np.clip(np.rint(b * 255), 0, 255).astype(np.uint8)
            np.save(out / f'{key}_{res}.npy', b)
            if res == 1024:
                Image.fromarray(b).save(out / f'{key}.png', compress_level=1)
    print('FINISHED', name, f'{s.cover.mean():.0%} covered', f'{np.sqrt(s.cover.sum() / 1):.0f}')


if __name__ == '__main__':
    from looks import LOOKS
    for name in sys.argv[1:]:
        compose(name, LOOKS.get(name, {}))
