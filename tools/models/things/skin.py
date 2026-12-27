"""Paints the picture of all things: colour, and in a second file bumps (red, green) and roughness (blue). Only numpy, Pillow and seeds: the same bytes every time.
skin.py <folder>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from sheet import SIZE, STRIPS, PRINTS, FEATHERS, PLUMAGE

rng = np.random.default_rng(1226)
colour, height, rough = np.zeros((SIZE, SIZE, 3), 'f'), np.zeros((SIZE, SIZE), 'f'), np.full((SIZE, SIZE), .8, 'f')


def noise(h, w, beta=1.6, along=1., across=1., low=0.):
    """Cloudy noise that closes to the side and downward. `along` below 1 stretches it to the side."""
    fy, fx = np.fft.fftfreq(h)[:, None] * across, np.fft.rfftfreq(w)[None] / along
    f = np.hypot(fx, fy)
    f[0, 0] = 1
    k = f ** (-beta) * (f > low)
    k[0, 0] = 0
    a = np.fft.irfft2(np.fft.rfft2(rng.normal(size=(h, w))) * k, (h, w))
    return (a / a.std()).astype('f')


def step(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, k):
    k = np.asarray(k)
    return a + (np.asarray(b, 'f') - a) * (k[..., None] if k.ndim == 2 else k)


def flat(rgb, h, w):
    return np.broadcast_to(np.asarray(rgb, 'f'), (h, w, 3)).copy()


def lay(name, rgb, bump, r):
    y, h = STRIPS[name]
    colour[y:y + h], height[y:y + h], rough[y:y + h] = rgb[:h], bump[:h], r[:h] if np.ndim(r) else r


W = SIZE
xs = np.arange(W)[None].astype('f')


def pine():
    h = STRIPS['pine'][1]
    y = np.arange(h)[:, None].astype('f')
    ring = y / 9.5 + 2.4 * noise(h, W, 1.9, .06) + .25 * noise(h, W, 1.2, .03)
    knots = np.zeros((h, W), 'f')
    for _ in range(9):
        kx, ky, r = rng.uniform(0, W), rng.uniform(10, h - 10), rng.uniform(7, 15)
        dx = (xs - kx + W / 2) % W - W / 2
        d = np.sqrt((dx / 1.8) ** 2 + (y - ky) ** 2) / r
        ring += 3.2 * np.exp(-(d / 1.7) ** 2) * np.sign(y - ky + .01) * np.minimum(d, 1)
        knots = np.maximum(knots, step(1.25 - d, 0, .5))
        ring = np.where(d < 1, d * 3.4, ring)
    saw = ring - np.floor(ring)
    late = step(saw, .45, .93) * (1 - step(saw, .93, 1.))
    fibre = noise(h, W, .55, .02)
    board = noise(h, W, 2.2, .1)
    c = mix(flat((.64, .49, .32), h, W), (.45, .29, .16), late * .62)
    c = mix(c, (.24, .13, .07), knots * .8)
    c *= (1 + .055 * fibre + .06 * board)[..., None]
    grey = step(noise(h, W, 1.5, .12) + .3 * fibre, .1, 1.9)
    c = mix(c, (.45, .42, .37), grey * .55)
    crack = step(noise(h, W, .9, .008), 2.35, 2.75)
    c = mix(c, (.12, .08, .05), crack * .8)
    dirt = step(noise(h, W, 1.7), .7, 2.4)
    c = mix(c, (.2, .15, .1), dirt * .5)
    sawn = np.sin(xs / 5.1 + 1.4 * noise(h, W, 2.)) * step(noise(h, W, 2.), -.2, 1.)
    lay('pine', c, .9 * fibre - 1.2 * late + .5 * sawn - 6 * crack - 1.5 * knots, .78 + .05 * fibre - .1 * knots * .5)


def scratches(h, n, long, bright=1.):
    im = Image.new('L', (W, h))
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, l = rng.uniform(0, W), rng.uniform(0, h), rng.normal(0, .5), rng.exponential(long)
        for s in (-W, 0, W):
            d.line([x + s, y, x + s + l * np.cos(a), y + l * np.sin(a)], fill=int(rng.uniform(70, 255) * bright), width=1)
    return np.asarray(im, 'f') / 255


def paint():
    """Light, so that the corners of a thing can give it any colour. Where it came off there is rust."""
    h = STRIPS['paint'][1]
    peel, cloud = noise(h, W, .8, low=.03), noise(h, W, 1.8)
    n = noise(h, W, 1.35, low=.006)
    rust = step(n, 2.25, 2.45)
    run = np.zeros((h, W), 'f')
    a = rust.copy()
    for i in range(26):
        a = np.roll(a, 1, 0) * .93
        a[0] = 0
        run = np.maximum(run, a)
    c = flat((.8, .79, .76), h, W) * (1 + .035 * cloud + .012 * peel)[..., None]
    c = mix(c, (.42, .29, .2), run * .45)
    c = mix(c, (.33, .3, .26), step(noise(h, W, 1.6), .6, 2.6) * .55)
    s = scratches(h, 340, 34)
    c = mix(c, (.42, .38, .34), s * .55)
    grain = noise(h, W, .5)
    c = np.where(rust[..., None] > .02, mix(c, np.stack([.25 + .05 * grain, .16 + .03 * grain, .1 + .02 * grain], -1), rust), c)
    lay('paint', c, .22 * peel - 1.7 * rust + .9 * rust * grain - .8 * s, np.clip(.46 + .05 * cloud + .4 * rust + .16 * s + .1 * run, 0, 1))


def steel():
    h = STRIPS['steel'][1]
    brush, cloud = noise(h, W, .5, .015), noise(h, W, 1.7)
    spot = step(noise(h, W, 1.2), 1.5, 2.3)
    s = scratches(h, 160, 26)
    c = flat((.62, .61, .59), h, W) * (1 + .05 * brush + .07 * cloud)[..., None]
    c = mix(mix(c, (.3, .19, .12), spot * .85), (.8, .8, .78), s * .4)
    lay('steel', c, .3 * brush - .6 * spot - .5 * s, np.clip(.38 + .06 * cloud + .05 * brush + .45 * spot, 0, 1))


def zinc():
    """Hot-dipped: flowers of zinc a finger wide, white bloom, rust in the seams."""
    h = STRIPS['zinc'][1]
    n = 2600
    px, py, tone = rng.uniform(0, W, n), rng.uniform(0, h, n), rng.normal(0, 1, n)
    y = np.arange(h)[:, None].astype('f')
    best, own = np.full((h, W), 1e9, 'f'), np.zeros((h, W), 'f')
    for i in range(n):
        dx, dy = np.abs(xs - px[i]), np.abs(y - py[i])
        d = np.minimum(dx, W - dx) ** 2 + np.minimum(dy, h - dy) ** 2 * 1.3
        near = d < best
        best, own = np.where(near, d, best), np.where(near, tone[i], own)
    cloud, fine = noise(h, W, 1.7), noise(h, W, .7)
    bloom = step(noise(h, W, 1.4), .4, 2.4)
    rust = step(noise(h, W, 1.5), 1.75, 2.35)
    c = flat((.56, .575, .58), h, W) * (1 + .042 * own + .05 * cloud + .02 * fine)[..., None]
    c = mix(mix(c, (.7, .7, .68), bloom * .5), (.33, .2, .12), rust * .8)
    lay('zinc', c, .25 * own + .15 * fine - .4 * rust, np.clip(.42 + .04 * own + .2 * bloom + .35 * rust, 0, 1))


def cloth():
    h = 256
    y = np.arange(h)[:, None]
    x = np.arange(W)[None]
    over = ((x // 4 + y // 4) % 2).astype('f')
    thread = np.where(over > 0, np.sin((y % 4 + .5) / 4 * np.pi), np.sin((x % 4 + .5) / 4 * np.pi))
    fold, fine, cloud = noise(h, W, 2.3, .8), noise(h, W, .6), noise(h, W, 1.7)
    worn = step(noise(h, W, 1.5), .8, 2.4)
    c = flat((.72, .71, .69), h, W) * (.8 + .2 * thread + .035 * fine + .05 * cloud)[..., None]
    c = mix(mix(c, (.86, .84, .8), worn * .35), (.3, .25, .19), step(noise(h, W, 1.6), 1., 2.8) * .55)
    lay('cloth', c, .75 * thread + 3.2 * fold + .2 * fine, np.clip(.88 + .03 * cloud - .06 * worn, 0, 1))


def rope():
    """Once round it from top to bottom, three strands, 96 pixels to a turn. Every strand is a bundle of yarns that run a little the other way."""
    h = STRIPS['rope'][1]; own = np.random.default_rng(77)
    y = np.arange(h)[:, None] / h
    t = 3 * (xs / 96 + y); f = t - np.floor(t)
    round_ = np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)); yarn = np.sin(2 * np.pi * (5 * f + xs / 16))
    spots = np.repeat(own.normal(size=(1, W // 8)).astype('f'), 8, 1); fuzz = own.normal(size=(h, W)).astype('f')
    c = flat((.76, .75, .72), h, W) * (.42 + .58 * round_ ** .8 + .05 * yarn * round_ + .03 * fuzz + .025 * spots)[..., None]
    lay('rope', c, 5.5 * round_ + .5 * yarn * round_ + .25 * fuzz, .9)


def vinyl():
    h = STRIPS['vinyl'][1]
    pore, fold, cloud = noise(h, W, .9, low=.05), noise(h, W, 2.2), noise(h, W, 1.7)
    crack = step(1 - np.abs(noise(h, W, 1.15)) * 14, .3, .9) * step(noise(h, W, 1.8), .5, 1.5)
    c = flat((.72, .7, .67), h, W) * (1 + .05 * cloud + .03 * pore)[..., None]
    c = mix(mix(c, (.25, .2, .15), crack * .7), (.86, .82, .74), step(cloud, .7, 2.2) * .35)
    lay('vinyl', c, .22 * pore + 1. * fold - 1.8 * crack, np.clip(.5 + .06 * cloud + .3 * crack, 0, 1))


def card():
    h = STRIPS['card'][1]
    fibre, cloud = noise(h, W, .5, .3), noise(h, W, 1.7)
    c = flat((.6, .47, .33), h, W) * (1 + .045 * fibre + .06 * cloud + .02 * np.sin(xs * np.pi * 2 / 8))[..., None]
    lay('card', mix(c, (.3, .22, .14), step(noise(h, W, 1.4), 1.2, 2.6) * .5), .35 * fibre + .8 * cloud + .3 * np.sin(xs * np.pi * 2 / 8), .88)


def pages():
    h = STRIPS['pages'][1]
    leaf = rng.normal(size=(h, 1)) + .55 * noise(h, W, .9, .004)
    leaf = (leaf / leaf.std()).astype('f')
    c = flat((.76, .69, .55), h, W) * (1 + .11 * leaf + .04 * noise(h, W, 1.7))[..., None]
    lay('pages', mix(c, (.4, .31, .2), step(noise(h, W, 1.4, .3), .9, 2.6) * .5), .8 * leaf, .9)


def webbing():
    h = STRIPS['webbing'][1]
    y = np.arange(h)[:, None]
    t = np.sin((xs + np.abs((y % 16) - 8) * 1.4) * np.pi * 2 / 6)
    c = flat((.68, .67, .64), h, W) * (.84 + .14 * t + .05 * noise(h, W, 1.5))[..., None]
    lay('webbing', c, 1.2 * t, .86)


for part in (pine, paint, steel, zinc, cloth, rope, vinyl, card, pages, webbing):
    part()

# --- What is printed. Drawn at twice the size. -------------------------------------------------------------------------------------------
FONTS = '/System/Library/Fonts/Supplemental/'


def font(name, size):
    for p in (FONTS + name, '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default(size)


def write(im, at, text, name, size, fill, wide=None, turn=0, stroke=0, edge=None):
    """Centred. `wide` presses or stretches the word to that many pixels."""
    f = font(name, size)
    l, t, r, b = f.getbbox(text, stroke_width=stroke)
    tile = Image.new('RGBA', (r - l + 4, b - t + 4))
    ImageDraw.Draw(tile).text((2 - l, 2 - t), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=edge)
    if wide:
        tile = tile.resize((wide, tile.height), Image.LANCZOS)
    if turn:
        tile = tile.rotate(turn, expand=True, resample=Image.BICUBIC)
    im.paste(tile, (int(at[0] - tile.width / 2), int(at[1] - tile.height / 2)), tile)


def sheet(name, ground, size=None):
    w, h = size or PRINTS[name][2:]
    im = Image.new('RGB', (w * 2, h * 2), ground)
    return im, ImageDraw.Draw(im), w * 2, h * 2


def press(name, im, wear=1., crease=1., r=.72, gloss=0., margin=4):
    """On to the picture: ink that did not take everywhere, creases that lost their colour, dirt, sun."""
    x, y, w, h = PRINTS[name]
    c = np.asarray(im.resize((w, h), Image.LANCZOS), 'f') / 255
    fine, cloud = noise(h, w, .6), noise(h, w, 1.8)
    fold = np.abs(noise(h, w, 1.75))
    line = step(1 - fold * 16, .1, .9) * step(noise(h, w, 1.6), -.2, 1.2) * crease
    c = c * (1 + .03 * fine + .05 * cloud)[..., None]
    c = mix(c, (.66, .6, .5), .16 * wear)
    c = mix(c, (.72, .66, .55), line * .6)
    c = mix(c, (.7, .63, .5), step(noise(h, w, 1.1), 1.6, 2.3) * .7 * wear)
    c = mix(c, (.2, .15, .1), step(cloud, .8, 2.8) * .5 * wear)
    # The surroundings get the same colour, or the edge would show from far away.
    gy, gx = np.clip(np.arange(-margin, h + margin), 0, h - 1), np.clip(np.arange(-margin, w + margin), 0, w - 1)
    at = np.s_[y - margin:y + h + margin, max(0, x - margin):x + w + margin]
    gx = gx[max(0, margin - x):]
    big = (-1.5 * line + 1.3 * noise(h, w, 2.) * crease + .15 * fine)[gy][:, gx]
    s = colour[at].shape
    colour[at], height[at], rough[at] = c[gy][:, gx][:s[0], :s[1]], big[:s[0], :s[1]], (r + .05 * cloud - gloss + .2 * line)[gy][:, gx][:s[0], :s[1]]


def star(d, x, y, r, fill, n=5, inner=.42, turn=0.):
    d.polygon([(x + (r if i % 2 == 0 else r * inner) * np.sin(turn + i * np.pi / n), y - (r if i % 2 == 0 else r * inner) * np.cos(turn + i * np.pi / n)) for i in range(2 * n)], fill=fill)


def burst(d, x, y, r, fill, n=22, width=3):
    for i in range(n):
        a, k = i * 2 * np.pi / n, rng.uniform(.62, 1)
        d.line([x + .18 * r * np.cos(a), y + .18 * r * np.sin(a), x + r * k * np.cos(a), y + r * k * np.sin(a)], fill=fill, width=width)
        q = 3 + width / 2
        d.ellipse([x + r * k * np.cos(a) - q, y + r * k * np.sin(a) - q, x + r * k * np.cos(a) + q, y + r * k * np.sin(a) + q], fill=fill)


def small(im, d, w, h, ink):
    write(im, (w / 2, h - 34), 'WARNING: SHOOTS FLAMING BALLS & REPORTS', 'Arial Narrow Bold.ttf', 18, ink, wide=int(w * .8))
    write(im, (w / 2, h - 14), 'LIGHT FUSE & GET AWAY. USE UNDER ADULT SUPERVISION', 'Arial Narrow.ttf', 13, ink, wide=int(w * .82))


def wraps():
    cream, black = (222, 208, 172), (34, 30, 28)
    # Each is the paper round one mortar tube: a big front at the left half, the small print behind.
    im, d, w, h = sheet('wrap0', (126, 38, 32))
    d.rectangle([0, 0, w, 46], fill=(196, 158, 74)); d.rectangle([0, h - 62, w, h], fill=cream)
    for x in (w * .27, w * .77):
        d.ellipse([x - 118, 100, x + 118, 336], fill=(196, 158, 74)); d.ellipse([x - 108, 110, x + 108, 326], fill=(40, 30, 30)); burst(d, x, 218, 100, (222, 178, 84), 26)
        write(im, (x, 190), 'BLOCK', 'Impact.ttf', 74, cream, 178, stroke=4, edge=(80, 16, 14)); write(im, (x, 262), 'CAT', 'Impact.ttf', 74, cream, 130, stroke=4, edge=(80, 16, 14))
        write(im, (x, 384), 'ARTILLERY SHELL', 'Arial Narrow Bold.ttf', 34, cream, 250)
    write(im, (w / 2, 24), '60 GRAM * 6 SHELLS * 60 GRAM * 6 SHELLS', 'Arial Narrow Bold.ttf', 26, (70, 24, 20), w - 40); small(im, d, w, h, black)
    press('wrap0', im, gloss=.12)
    im, d, w, h = sheet('wrap1', (44, 62, 84))
    for i in range(9): star(d, 40 + i * 78, 34 + 16 * (i % 2), 17, cream, turn=.2 * i)
    d.rectangle([0, 92, w, 252], fill=cream); d.rectangle([0, 100, w, 106], fill=(140, 44, 38)); d.rectangle([0, 238, w, 244], fill=(140, 44, 38))
    for x in (w * .25, w * .75): write(im, (x, 172), 'TNP', 'Arial Black.ttf', 112, (140, 44, 38), 240, stroke=2, edge=(60, 20, 20)); write(im, (x, 296), 'LONE STAR MORTAR', 'Impact.ttf', 40, cream, 280)
    for x in (w * .25, w * .75): burst(d, x, 370, 52, (196, 158, 74), 16)
    d.rectangle([0, h - 56, w, h], fill=cream); small(im, d, w, h, black)
    press('wrap1', im, gloss=.1)
    im, d, w, h = sheet('wrap2', (196, 158, 74))
    for i in range(-4, 16): d.polygon([(i * 60, h), (i * 60 + 30, h), (i * 60 + 180, 0), (i * 60 + 150, 0)], fill=(186, 134, 60))
    d.rectangle([0, 132, w, 330], fill=(52, 40, 36))
    for x in (w * .25, w * .75): write(im, (x, 194), 'EXCOLIBUR', 'Rockwell.ttc', 64, (222, 178, 84), 296, stroke=2, edge=(222, 178, 84)); write(im, (x, 276), 'SHELLS', 'Impact.ttf', 56, cream, 170); star(d, x, 68, 42, (126, 38, 32))
    small(im, d, w, h, black); press('wrap2', im, gloss=.08)
    im, d, w, h = sheet('wrap3', (58, 92, 84))
    for x in (w * .25, w * .75):
        burst(d, x, 130, 118, (208, 190, 140), 30, 4); burst(d, x + 60, 220, 70, (190, 96, 62), 18)
        write(im, (x, 320), 'PHANTAM', 'Impact.ttf', 82, cream, 290, turn=5, stroke=5, edge=(26, 40, 38))
    d.rectangle([0, h - 90, w, h - 60], fill=(126, 38, 32)); d.rectangle([0, h - 60, w, h], fill=cream); small(im, d, w, h, black)
    press('wrap3', im, gloss=.1)
    im, d, w, h = sheet('wrap4', cream)
    for i in range(12): d.rectangle([i * w / 12, 0, i * w / 12 + w / 24, 170], fill=(140, 44, 38))
    d.rectangle([0, 160, w, 176], fill=(44, 62, 84))
    for x in (w * .25, w * .75): write(im, (x, 240), 'OLD GLORY', 'Rockwell.ttc', 62, (44, 62, 84), 288, stroke=2, edge=(44, 62, 84)); write(im, (x, 316), 'ROMAN CANDLE 10 BALL', 'Arial Narrow Bold.ttf', 34, (140, 44, 38), 280)
    for i in range(7): star(d, 50 + i * 96, 386, 20, (44, 62, 84))
    small(im, d, w, h, black); press('wrap4', im)
    im, d, w, h = sheet('wrap5', (150, 118, 82))
    d.rectangle([0, 150, w, 156], fill=(80, 58, 40)); d.rectangle([0, 330, w, 336], fill=(80, 58, 40))
    for x in (w * .25, w * .75): write(im, (x, 196), 'BRETHERS', 'Impact.ttf', 58, (90, 34, 28), 260); write(im, (x, 268), 'HDPE MORTAR 1.75"', 'Arial Narrow Bold.ttf', 34, (60, 42, 32), 260); write(im, (x, 306), 'THIS END UP', 'Arial Narrow Bold.ttf', 24, (60, 42, 32), 170)
    small(im, d, w, h, (60, 42, 32)); press('wrap5', im, r=.86)


def boxes():
    cream = (222, 208, 172)
    im, d, w, h = sheet('box0', (92, 36, 40), (240, 312))
    d.polygon([(0, h), (w, h), (w * .62, h * .3), (w * .38, h * .3)], fill=(150, 74, 44)); burst(d, w / 2, 190, 170, (222, 178, 84), 34, 5); burst(d, w / 2 - 90, 130, 80, cream, 18)
    write(im, (w / 2, 390), 'TEXAS', 'Impact.ttf', 110, cream, 330, stroke=6, edge=(40, 18, 20)); write(im, (w / 2, 496), 'THUNDER', 'Impact.ttf', 96, (222, 178, 84), 400, stroke=6, edge=(40, 18, 20)); write(im, (w / 2, 580), '25 SHOTS  500 GRAM', 'Arial Narrow Bold.ttf', 36, cream, 320)
    press('box0', im, gloss=.18)
    im, d, w, h = sheet('box1', (52, 66, 74), (240, 312))
    d.rectangle([0, 0, w, 120], fill=(196, 158, 74)); write(im, (w / 2, 60), 'BLOCK CAT', 'Impact.ttf', 78, (60, 28, 24), 380); burst(d, w / 2, 330, 180, (206, 122, 72), 36, 5); burst(d, w / 2, 330, 90, cream, 20, 4)
    write(im, (w / 2, 330), 'FOUNTAIN', 'Rockwell.ttc', 72, cream, 420, turn=8, stroke=5, edge=(26, 32, 36)); write(im, (w / 2, 560), '12 PIECES   CAUTION', 'Arial Narrow Bold.ttf', 40, cream, 340)
    press('box1', im, gloss=.18)
    im, d, w, h = sheet('tissue', (168, 82, 62))
    for i in range(18): d.line([rng.uniform(0, w), 0, rng.uniform(0, w), h], fill=(150, 66, 50) if i % 2 else (188, 104, 80), width=6)
    press('tissue', im, crease=2.2, r=.9)
    im, d, w, h = sheet('burnt', (64, 54, 46)); press('burnt', im, crease=.4, r=.95)


def page():
    im, d, w, h = sheet('page', (226, 213, 180))
    for i in range(20): d.line([0, 66 + i * 28, w, 66 + i * 28], fill=(168, 178, 178), width=2)
    for x in (66, 292, 376): d.line([x, 0, x, h], fill=(186, 104, 92), width=2)
    names = ['Alvarez, R.', 'Becker, Tom', 'Castillo, M.', 'Dietrich', 'Flores, Ana', 'Garza, J. P.', 'Hernandez', 'Kowalski', 'Lindsey, C.', 'Moreno, L.', 'Nguyen, T.', 'Ortiz, Sam', 'Pruitt, D.', 'Ramos, Eli', 'Schultz, W.', 'Tran, Kim', 'Villareal', 'Whitaker']
    ink = (44, 44, 70)
    for i, n in enumerate(names):
        y = 54 + i * 28
        write(im, (176 + rng.uniform(-12, 12), y), n, 'Bradley Hand Bold.ttf', 27, ink, turn=rng.normal(0, .6)); write(im, (36, y), str(i + 11), 'Bradley Hand Bold.ttf', 24, ink); write(im, (333, y), f'{rng.integers(6, 23)}:{rng.integers(10, 59)}', 'Bradley Hand Bold.ttf', 24, ink); write(im, (424, y), ['ok', 'gone', '?', 'ok', 'here'][rng.integers(5)], 'Bradley Hand Bold.ttf', 24, (110, 40, 36))
    d.line([90, 54 + 6 * 28, 262, 56 + 6 * 28], fill=ink, width=4); d.line([90, 54 + 11 * 28, 262, 52 + 11 * 28], fill=ink, width=4)
    press('page', im, wear=.7, crease=.6, r=.9)
    im, d, w, h = sheet('sale', (206, 170, 66))
    write(im, (w / 2, 90), 'BUY 1', 'Impact.ttf', 100, (126, 38, 32), 270); write(im, (w / 2, 220), 'GET 1', 'Impact.ttf', 100, (126, 38, 32), 270); write(im, (w / 2, 350), 'FREE', 'Impact.ttf', 120, (40, 30, 28), 280); d.line([20, 440, w - 20, 440], fill=(40, 30, 28), width=6); write(im, (w / 2, 500), 'THRU JAN 1', 'Arial Narrow Bold.ttf', 50, (40, 30, 28), 270); write(im, (w / 2, 568), 'NO REFUNDS', 'Arial Narrow Bold.ttf', 40, (40, 30, 28), 230)
    press('sale', im, crease=1.4, r=.88)


def onto(name, strip, tint, draw, r=None, wear=.5, at=(0, 0)):
    """Printed straight on the paint or cloth of a strip."""
    x, y, w, h = PRINTS[name]
    top, tall = STRIPS[strip]
    ys, xq = (np.arange(-4, h + 4) + at[1]) % tall + top, (np.arange(-4, w + 4) + at[0]) % W
    base, bump, ro = colour[ys][:, xq] * np.asarray(tint, 'f') / .8, height[ys][:, xq], rough[ys][:, xq]
    ink = Image.new('RGBA', (w * 2, h * 2))
    draw(ink, ImageDraw.Draw(ink), w * 2, h * 2)
    q = np.asarray(ink.resize((w, h), Image.LANCZOS), 'f') / 255
    k = np.zeros(base.shape[:2], 'f'); k[4:-4, 4:-4] = q[..., 3] * (1 - wear * step(noise(h, w, 1.), .3, 1.6))
    rgb = np.zeros_like(base); rgb[4:-4, 4:-4] = q[..., :3]
    area = np.s_[y - 4:y + h + 4, x - 4:x + w + 4]
    s = colour[area].shape
    colour[area], height[area], rough[area] = mix(base, rgb, k)[:s[0], :s[1]], bump[:s[0], :s[1]], (ro if r is None else ro * (1 - k) + r * k)[:s[0], :s[1]]


def marks():
    yellow = (196, 176, 92, 255)
    def ammo(im, d, w, h):
        write(im, (w / 2, 92), '200 CARTRIDGES', 'DIN Condensed Bold.ttf', 84, yellow, 560); write(im, (w / 2, 186), '5.56 MM  M855', 'DIN Condensed Bold.ttf', 84, yellow, 500); write(im, (w / 2, 276), 'WINCHESTOR', 'DIN Condensed Bold.ttf', 74, yellow, 400); write(im, (w / 2, 356), 'LOT WCC 26 L 041-003', 'DIN Condensed Bold.ttf', 46, yellow, 380)
        # A stencil has bridges.
        for x in range(150, w, 47): d.line([x, 30, x, 400], fill=(0, 0, 0, 0), width=4)
    onto('ammo', 'paint', (.31, .33, .22), ammo, at=(300, 10))
    def badge(im, d, w, h):
        d.rounded_rectangle([8, 8, w - 8, h - 8], 18, fill=(26, 24, 24, 255), outline=(190, 186, 176, 255), width=6); write(im, (w / 2, h / 2), 'CRAFTSMEN', 'Arial Black.ttf', 60, (206, 200, 188, 255), 330)
    onto('badge', 'paint', (.5, .13, .1), badge, r=.4, wear=.3, at=(900, 100))
    def patch(im, d, w, h):
        d.rounded_rectangle([4, 4, w - 4, h - 4], 14, fill=(92, 58, 38, 255)); write(im, (w / 2, 60), 'JONSPORT', 'Arial Black.ttf', 36, (206, 194, 170, 255), 200); write(im, (w / 2, 112), 'SAN MARCOS TX', 'Arial Narrow Bold.ttf', 24, (206, 194, 170, 255), 170)
    onto('patch', 'cloth', (.3, .38, .44), patch, r=.7, wear=.3)
    def cross(im, d, w, h):
        a, b = w * .36, w * .64
        d.ellipse([6, 6, w - 6, h - 6], fill=(222, 214, 196, 255)); d.rectangle([a, 54, b, h - 54], fill=(150, 36, 32, 255)); d.rectangle([54, a, w - 54, b], fill=(150, 36, 32, 255))
    onto('cross', 'cloth', (.5, .12, .1), cross, r=.8, wear=.35)
    def lid(im, d, w, h):
        write(im, (w / 2, 70), 'FIRST AID', 'Arial Black.ttf', 46, (222, 214, 196, 255), 280); write(im, (w / 2, 150), 'TRAUMA KIT', 'Arial Narrow Bold.ttf', 40, (222, 214, 196, 255), 250); d.rectangle([24, 196, w - 24, 204], fill=(222, 214, 196, 255)); write(im, (w / 2, 240), 'COUNTY EMS', 'Arial Narrow Bold.ttf', 30, (222, 214, 196, 255), 250)
    onto('lid', 'cloth', (.5, .12, .1), lid, r=.8, wear=.35, at=(500, 40))
    im, d, w, h = sheet('label', (214, 200, 166))
    d.rectangle([14, 14, w - 14, h - 14], outline=(60, 44, 34), width=4); d.rectangle([14, 14, w - 14, 90], fill=(126, 38, 32)); write(im, (w / 2, 52), 'FIREWORKS  1.4G', 'Impact.ttf', 62, (222, 208, 172), 520); d.polygon([(100, 130), (176, 206), (100, 282), (24, 206)], fill=(198, 112, 46), outline=(40, 30, 26)); write(im, (100, 214), '1.4', 'Impact.ttf', 56, (34, 28, 24))
    for i, s in enumerate(('HWY 123 STAND NO. 7', 'SAN MARCOS, TEXAS 78666', 'KEEP DRY - KEEP FROM FIRE', 'QTY 24   NET WT 31 LB')): write(im, (410, 140 + i * 52), s, 'Arial Narrow Bold.ttf', 36, (46, 36, 30), 400)
    press('label', im, r=.85)
    im, d, w, h = sheet('stamp', (206, 194, 164))
    d.rectangle([10, 10, w - 10, h - 10], outline=(44, 62, 84), width=5); write(im, (w / 2, 72), 'BEHRANS', 'Arial Black.ttf', 62, (44, 62, 84), 320); write(im, (w / 2, 146), 'HOT DIPPED  10 QT', 'Arial Narrow Bold.ttf', 36, (126, 38, 32), 290)
    press('stamp', im, wear=1.6, crease=1.6, r=.85)



def beer():
    im, d, w, h = sheet('beer', (214, 202, 170))
    d.rectangle([4, 4, w - 4, h - 4], outline=(150, 34, 28), width=6); d.rectangle([0, h * .36, w, h * .66], fill=(150, 34, 28)); star(d, w / 2, h * .2, 22, (150, 34, 28))
    write(im, (w / 2, h * .51), 'LONE STAG', 'Arial Black.ttf', 34, (232, 214, 168), 190); write(im, (w / 2, h * .8), 'TEXAS BEER 12 FL OZ', 'Arial Narrow Bold.ttf', 20, (52, 44, 38), 170)
    press('beer', im, wear=1.5, crease=1.6, r=.7)


def letter():
    """What a chancery wrote at the head of an open letter, in its own words. It says nothing about anybody, because the same sheet is an order, a script and an examination."""
    ink = (52, 38, 30)
    im, d, w, h = sheet('letter', (222, 204, 162))
    words = ['mnibus ad quos presentes littere', 'pervenerint, salutem in Domino sempiternam.', 'Noverit universitas vestra quod nos, de consilio', 'proborum hominum nostrorum, concessimus et hac', 'presenti carta nostra confirmavimus omnia que', 'supra scripta sunt, tenenda bene et in pace.', 'In cuius rei testimonium has litteras nostras', 'fieri fecimus patentes, sigillo nostro signatas.']
    for i, s in enumerate(words):
        x, y = (112 if i < 2 else 44) + rng.uniform(-3, 3), 30 + i * 46 + rng.uniform(-2, 2)
        f = next(f for f in (font('Apple Chancery.ttf', k) for k in (33, 32, 31, 30, 29, 28)) if x + f.getlength(s) < w - 48)
        # A quill runs dry and is dipped again.
        for word in s.split(' '):
            k = rng.uniform(0, .34); d.text((x, y + rng.uniform(-1.2, 1.2)), word, font=f, fill=tuple(int(a + (b - a) * k) for a, b in zip(ink, (150, 122, 88))))
            x += d.textlength(word + ' ', font=f)
    d.text((34, 2), 'O', font=font('Apple Chancery.ttf', 96), fill=(132, 40, 30))
    d.text((60, 408), 'Teste me ipso.', font=font('Apple Chancery.ttf', 36), fill=ink)
    way = [(300 + t * 200, 440 - 26 * np.sin(t * 19) * (1 - t) - 8 * np.sin(t * 5)) for t in np.linspace(0, 1, 70)]
    d.line(way, fill=ink, width=3)
    # It was folded twice and lay in somebody's coat.
    a = np.asarray(im, 'f'); y, x = np.mgrid[0:h, 0:w].astype('f')
    for q, half in ((np.abs(x - w * .335), 5), (np.abs(x - w * .668), 5), (np.abs(y - h * .5), 5)):
        a = mix(a, (150, 120, 82), np.exp(-(q / half) ** 2) * .5); a = mix(a, (240, 226, 190), np.exp(-((q - 7) / 4) ** 2) * .4)
    edge = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) + 9 * noise(h, w, 1.5)
    a = mix(a, (142, 104, 62), step(42 - edge, 0, 44) * .62)
    ring = np.hypot(x - w * .82, y - h * .3) + 2 * noise(h, w, 1.5)
    a = mix(a, (150, 108, 62), np.exp(-((ring - 60) / 4) ** 2) * .4 + .1 * (ring < 60))
    press('letter', Image.fromarray(np.clip(a, 0, 255).astype('uint8')), wear=.9, crease=1.3, r=.88)


def address():
    im, d, w, h = sheet('address', (220, 210, 184))
    d.rectangle([5, 5, w - 5, h - 5], outline=(140, 44, 38), width=4)
    for i, s in enumerate(('FROM', 'TO')): d.text((16, 14 + 44 * i), s, font=font('Arial Narrow Bold.ttf', 15), fill=(140, 44, 38)); d.line([16, 54 + 44 * i, 196, 54 + 44 * i], fill=(150, 130, 110), width=1)
    write(im, (122, 34), 'Home', 'Bradley Hand Bold.ttf', 32, (38, 42, 78), turn=2); write(im, (124, 76), 'San Marcos, Tex.', 'Bradley Hand Bold.ttf', 26, (38, 42, 78), 142, turn=1)
    d.rectangle([222, 14, 266, 66], fill=(74, 96, 104), outline=(226, 218, 196), width=4); star(d, 244, 40, 15, (226, 218, 196))
    for r in (24, 18): d.ellipse([212 - r, 62 - r, 212 + r, 62 + r], outline=(66, 58, 56), width=2)
    write(im, (212, 62), 'DEC', 'Arial Narrow Bold.ttf', 12, (66, 58, 56))
    press('address', im, wear=.8, crease=.8, r=.85)


def stencil():
    """On the pine of the boards, seen from twice as far away: that is how large it is on them."""
    x, y, w, h = PRINTS['stencil']
    im = Image.new('L', (w * 4, h * 4)); f = font('DIN Condensed Bold.ttf', 150); d = ImageDraw.Draw(im)
    long = d.textlength('HANDLE WITH CARE', font=f); tile = Image.new('L', (int(long), 170)); ImageDraw.Draw(tile).text((0, 0), 'HANDLE WITH CARE', font=f, fill=255)
    im.paste(tile.resize((w * 4 - 60, 170), Image.LANCZOS), (30, 34))
    # A stencil has bridges.
    for k in range(58, w * 4, 51): d.line([k, 0, k, h * 4], fill=0, width=5)
    ink = np.zeros((h + 8, w + 8), 'f'); ink[4:-4, 4:-4] = np.asarray(im.resize((w, h), Image.LANCZOS), 'f') / 255
    wood = np.s_[24:24 + 2 * (h + 8), 300:300 + 2 * (w + 8)]
    half = lambda a: a[wood].reshape(h + 8, 2, w + 8, 2, *a.shape[2:]).mean((1, 3))
    c, b, r = half(colour), half(height), half(rough)
    at = np.s_[y - 4:y + h + 4, x - 4:x + w + 4]
    colour[at], height[at], rough[at] = mix(c, (.1, .095, .09), ink * (.82 - .5 * step(noise(h + 8, w + 8, .9), .2, 1.7))), b, r


def record():
    """The spine side of a ledger's cover: gilt that has mostly come off."""
    def draw(im, d, w, h):
        gold = (196, 158, 84, 255); d.rectangle([5, 5, w - 6, h - 6], outline=gold, width=4); d.rectangle([13, 13, w - 14, h - 14], outline=gold, width=1); write(im, (w / 2, h / 2), 'RECORD', 'Rockwell.ttc', 34, gold, 116)
    onto('record', 'vinyl', (.383, .188, .158), draw, r=.4, wear=.75, at=(500, 20))


def rust():
    """Iron left in the rain for ten years: brown, orange where it is new, nearly black where it has gone hard, and pitted."""
    x, y, w, h = PRINTS['rust']; w, h = w + 8, h + 8
    fresh, hard, pit, fine = noise(h, w, 1.1), noise(h, w, 1.4), noise(h, w, .7), noise(h, w, .4)
    c = mix(flat((.37, .22, .14), h, w), (.62, .34, .16), step(fresh, .3, 1.7) * .8)
    c = mix(c, (.15, .115, .1), step(hard, -.1, 1.1) * .85) * (1 + .09 * fine)[..., None]
    at = np.s_[y - 4:y + h - 4, x - 4:x + w - 4]
    colour[at], height[at], rough[at] = c, 1.1 * pit + .5 * fine + .9 * step(fresh, .3, 1.7), .84 - .12 * step(hard, -.1, 1.1)


wraps(); boxes(); page(); marks(); beer(); letter(); address(); stencil(); record(); rust()


# --- Out. ------------------------------------------------------------------------------------------------------------------------------------
out = Path(sys.argv[1])
(out / 'full').mkdir(parents=True, exist_ok=True); (out / 'low').mkdir(exist_ok=True)


def save(colour, height, rough, one, two, quality=78):
    gx, gy = np.roll(height, 1, 1) - np.roll(height, -1, 1), np.roll(height, 1, 0) - np.roll(height, -1, 0)
    gy[[0, -1]] = 0
    n = np.stack([gx * .16, gy * .16, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    byte = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('uint8')
    skin = Image.fromarray(byte(colour))
    relief = Image.fromarray(byte(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, rough], -1)))
    skin.save(out / f'full/{one}.jpg', quality=quality, subsampling=0, optimize=True)
    relief.save(out / f'full/{two}.jpg', quality=64, subsampling=0, optimize=True)
    skin.resize((skin.width // 2, skin.height // 2), Image.LANCZOS).save(out / f'low/{one}.jpg', quality=86, subsampling=0, optimize=True)
    for f in (f'full/{one}.jpg', f'full/{two}.jpg', f'low/{one}.jpg'):
        print(f, (out / f).stat().st_size)


save(colour, height, rough, 'skin', 'relief')


# --- The falcon --------------------------------------------------------------------------------------------------------------------------
W, H = FEATHERS
colour, height, rough = np.zeros((H, W, 3), 'f'), np.zeros((H, W), 'f'), np.full((H, W), .8, 'f')


def plate(name, rgb, bump, r):
    x, y, w, h = PLUMAGE[name]
    gy, gx = np.clip(np.arange(-4, h + 4), 0, h - 1), np.clip(np.arange(-4, w + 4), 0, w - 1)
    at = np.s_[y - 4:y + h + 4, max(0, x - 4):x + w + 4]
    colour[at], height[at], rough[at] = rgb[gy][:, gx], bump[gy][:, gx], np.broadcast_to(np.asarray(r, 'f'), (h, w))[gy][:, gx]


SLATE, INK, CREAM = np.array((.33, .37, .42)), np.array((.1, .11, .13)), np.array((.85, .79, .68))


def scales(h, w, long, wide):
    """Rows of feathers that lie over each other like tiles, tips to the right: where in its feather each spot is (0 root to 1 tip, -1 to 1 across), and a number per feather."""
    y, x = np.mgrid[0:h, 0:w].astype('f')
    x, y = x + 4.5 * noise(h, w, 1.7), y + 3. * noise(h, w, 1.7)
    along_, across, own = np.zeros((h, w), 'f'), np.zeros((h, w), 'f'), np.zeros((h, w), 'f')
    # The feather nearest to the beak lies on top.
    for k in (0, 1, 2):
        col = np.floor(x / long) - k
        row = np.floor(y / wide + .5 * (col % 2))
        c = (y / wide + .5 * (col % 2) - row) * 2 - 1
        s = (x - col * long) / (long * 1.9)
        inside = s < 1 - .32 * c * c
        along_, across, own = np.where(inside, s / (1 - .32 * c * c), along_), np.where(inside, c, across), np.where(inside, np.sin(col * 91.7 + row * 47.3) * .5 + .5, own)
    return along_, across, own


def plumage():
    w, h = PLUMAGE['plumage'][2:]
    y, x = np.mgrid[0:h, 0:w].astype('f')
    u, v = x / w, y / h
    s, c, own = scales(h, w, 17, 19)
    barbs = noise(h, w, .5, .35)
    edge = step(s, .8, .97)
    back = SLATE * (.84 + .14 * own + .05 * barbs)[..., None]
    back = mix(back, SLATE * .45, step(np.abs(c), .22, .02) * .5)
    back = mix(back, (.55, .57, .58), edge * .32)
    back = mix(back, INK * 1.4, step(np.sin(s * 9.4), .3, .9) * (.16 + .2 * own))
    pale = CREAM * (.93 + .1 * own + .035 * barbs)[..., None]
    pale = mix(pale, (.72, .66, .58), edge * .25)
    # Bars on the belly, drops on the crop, nothing on the throat.
    bar = step(np.sin(s * 12.5 + .4 * c * c), .25, .7) * step(u, .4, .5)
    drop = step(1 - np.hypot((s - .72) * 3.4, c * 2.6), .1, .5) * step(u, .27, .36) * (1 - step(u, .42, .5))
    pale = mix(pale, (.2, .19, .19), np.maximum(bar * .88, drop * .85))
    line = .47 + .02 * noise(h, w, 1.6) - .05 * step(u, .3, .22)
    body = mix(back, pale, step(v - line, -.012, .03))
    # The head: a dark hood to under the eye, and the moustache of the peregrine down the cheek.
    hood = np.where(u < .235, 1 - step(v - (.41 + .015 * noise(h, w, 1.4)), 0, .03), 0)
    lash = step(1 - np.hypot((u - .118 - .05 * (v - .45)) / .034, (v - .52) / .2), 0, .22)
    dark = np.maximum(hood * (1 - step(u, .2, .27)), lash)
    face = mix(CREAM * (1 + .04 * barbs)[..., None], INK * (1 + .22 * own + .12 * barbs)[..., None], dark)
    body = mix(body, face, 1 - step(u, .19, .265))
    plate('plumage', body.astype('f'), 1.9 * step(1 - s, 0, .5) + .3 * barbs, .72 + .06 * barbs)


def feather(name, top, bars, tip, seed_edge=.03):
    """One long feather, root to the left, the leading vane above the shaft."""
    w, h = PLUMAGE[name][2:]
    y, x = np.mgrid[0:h, 0:w].astype('f')
    u, v = x / w, y / h
    shaft = .3
    q = v - shaft
    barb = np.sin((x * .9 - np.abs(q) * h * 1.25) * 1.15) * .5 + .5
    n = noise(h, w, 1.5)
    c = np.asarray(top, 'f') * (.86 + .13 * barb + .05 * n)[..., None]
    if bars is not None:
        k = step(np.sin(u * 62 - np.abs(q) * 5 + .5 * n), .1, .55) * step(q, .02, .1) * (1 - step(v, .9, 1.) * .5)
        c = mix(c, bars, k * .85)
    c = mix(c, tip, step(u, .955, .985) * .8)
    split = step(noise(h, w, 1.2, .25), 2.05, 2.3) * step(np.abs(q), .1, .3)
    c = mix(c, c * .35, split * .8)
    line = step(1 - np.abs(q) * h / 2.1, 0, .6)
    c = mix(c, (.2, .18, .16), line * .8)
    plate(name, c.astype('f'), .55 * barb + 2.4 * line - 1.5 * split, .62 + .05 * n)


def coverts(name, base, edge_, bars):
    w, h = PLUMAGE[name][2:]
    s, c, own = scales(h, w, 21, 20)
    barbs = noise(h, w, .5, .35)
    q = np.asarray(base, 'f') * (.86 + .15 * own + .05 * barbs)[..., None]
    q = mix(q, bars, step(np.sin(s * 9.4), .25, .8) * (.2 + .3 * own))
    q = mix(q, edge_, step(s, .82, .97) * .34)
    plate(name, q.astype('f'), 1.7 * step(1 - s, 0, .5) + .3 * barbs, .7 + .05 * barbs)


def leather():
    w, h = PLUMAGE['leather'][2:]
    a, b = noise(h, w, 1.1), noise(h, w, 1.8)
    c = np.array((.42, .23, .11)) * (1 + .1 * a + .1 * b)[..., None]
    y = np.abs(np.mgrid[0:h, 0:w][0] / h * 2 - 1)
    c = mix(c, (.2, .1, .05), step(y, .78, .96) * .7)
    plate('leather', c.astype('f'), .8 * a, .55 + .08 * a)


rng = np.random.default_rng(450)
leather()
w, h = PLUMAGE['brass'][2:]
a = noise(h, w, 1.4)
plate('brass', (np.array((.86, .66, .3)) * (1 + .07 * a)[..., None]).astype('f'), .3 * a, .32 + .07 * a)
# The eye along its axis: dark all over, yellow bare skin where it meets the head.
u = np.linspace(0, 1, w, dtype='f')[None].repeat(h, 0)
plate('eye', mix(flat((.8, .6, .14), h, w), (.02, .015, .013), step(u, .4, .46)).astype('f'), 0 * u, .62 - .54 * step(u, .4, .46))
plumage()
feather('primary', SLATE * .52, (.42, .4, .38), (.5, .5, .49)); feather('secondary', SLATE * .78, SLATE * .42, (.62, .62, .6)); feather('tailfeather', SLATE * .95, INK * 1.3, (.82, .78, .7))
feather('under', (.52, .5, .47), (.8, .76, .68), (.6, .58, .55)); feather('undertail', (.74, .7, .62), (.24, .23, .23), (.88, .84, .76))
coverts('covert', SLATE, (.56, .58, .59), INK * 1.6); coverts('undercovert', CREAM * .93, (.9, .85, .76), (.27, .26, .25))
w, h = PLUMAGE['horn'][2:]
u = np.linspace(0, 1, w, dtype='f')[None].repeat(h, 0)
plate('horn', mix(mix(flat((.82, .62, .16), h, w), (.36, .4, .46), step(u, .26, .4)), (.07, .07, .08), step(u, .5, .95)), .2 * noise(h, w, .6), .34)
w, h = PLUMAGE['talon'][2:]
s, c, own = scales(h, w, 7, 9)
plate('talon', (np.array((.82, .6, .13)) * (.72 + .34 * own * (1 - .4 * step(s, .7, 1)))[..., None]).astype('f'), 1.6 * step(1 - s, 0, .5), .5)
save(colour, height, rough, 'falcon', 'falcon-relief', 84)
