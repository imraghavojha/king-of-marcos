"""Kitchen knife: forged 20 cm chef's blade, bolster, full tang between black scales with three rivets."""
from kit import *


def knife():
    # (y, spine z, edge z, thickness at the spine)
    st = [(.0440, .0163, -.0272, .0026), (.0600, .0166, -.0277, .0025), (.1000, .0164, -.0268, .0022), (.1400, .0154, -.0236, .0018), (.1750, .0130, -.0180, .0015), (.2050, .0094, -.0104, .0012), (.2280, .0048, -.0034, .0009), (.2420, .0006, -.0002, .0006)]
    c = smooth(st, .0012 if Q.hi else .0036)
    body, bevel = [], []
    for y, a, b, t in c:
        h = a - b
        g = min(.0020, h * .3)
        w = lambda k: t / 2 * (.10 + .90 * k ** .8)
        ks = [i / 8 for i in range(9)]
        left = [(-w(k), y, b + g + (h - g) * k) for k in ks]
        body.append(left[:-1] + [(-t / 2, y, a - .0004), (-t / 2 + .0003, y, a), (t / 2 - .0003, y, a), (t / 2, y, a - .0004)] + [(-p[0], p[1], p[2]) for p in left[:-1][::-1]])
        bevel.append([(-w(0), y, b + g), (-.00004, y, b), (.00004, y, b), (w(0), y, b + g)])
    B = [rings(body, 'polished'), rings(bevel, 'edge')]
    top = [(.0430, .0160), (.0300, .0136), (.0100, .0124), (-.0200, .0134), (-.0500, .0136), (-.0720, .0112), (-.0830, .0072)]
    bot = [(.0430, -.0120), (.0300, -.0100), (.0100, -.0096), (-.0150, -.0118), (-.0400, -.0114), (-.0580, -.0100), (-.0720, -.0122), (-.0830, -.0128)]
    wide = [(.0430, .0070), (.0300, .0088), (.0050, .0094), (-.0300, .0106), (-.0600, .0100), (-.0830, .0084)]
    B.append(stockform(top, bot, wide, 'polymer_smooth', -.0830, .0290, e=2.9, end0=.004))
    B.append(stockform([(y, z + .0004) for y, z in top], [(y, z - .0004) for y, z in bot], [(y, .0014) for y, z in top], 'polished', -.0834, .0300, e=16, step=.004, end0=.0011))
    bol = stockform([(.0290, .0137), (.0400, .0152), (.0450, .0167), (.0480, .0168), (.0530, .0160), (.0620, .0140)], [(.0290, -.0100), (.0360, -.0130), (.0420, -.0230), (.0452, -.0276), (.0620, -.0276)], [(.0285, .0089), (.0340, .0084), (.0400, .0056), (.0440, .0036), (.0480, .0023), (.0530, .0014), (.0620, .0009)], 'polished', .0290, .0615, step=None if Q.hi else .0022, e=[(.029, 2.8), (.040, 3.2), (.046, 7), (.056, 14)])
    # One solid with the blade: a buried surface would show through as black where the light mesh cuts a corner.
    B[0] = fuse(B[0], bol)
    for y in (.0180, -.0170, -.0530):
        z = .0014
        B.append(rod(-.0101 - (y < 0) * .0004, .0101 + (y < 0) * .0004, .0039, 'stainless', y, z, axis='x', c=.0003))
    return dict(body=B)


META = dict(knife=dict(build=knife, err=.00003, cage=.0003, round=.00025, sockets=dict(right=(0, 0, 0), left=None, muzzle=(0, .242, .002), port=(0, .1, 0), magazine=(0, -.05, 0), sight=(0, .05, .017)), moves={}))
