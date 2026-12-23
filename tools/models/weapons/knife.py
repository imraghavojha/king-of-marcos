"""Kitchen knife: forged 20 cm chef's blade, bolster, full tang between black scales with three rivets."""
from kit import *


def knife():
    # (y, spine z, edge z, thickness at the spine)
    st = [(.0465, .0166, -.0276, .0026), (.0600, .0166, -.0277, .0025), (.1000, .0164, -.0268, .0022), (.1400, .0154, -.0236, .0018), (.1750, .0132, -.0178, .0015), (.2050, .0098, -.0098, .0012), (.2280, .0058, -.0012, .0009), (.2420, .0026, .0014, .0006)]
    c = smooth(st, .0012 if Q.hi else .0065)
    body, bevel = [], []
    for y, a, b, t in c:
        h = a - b
        g = min(.0014, h * .3)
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
    B.append(stockform([(y, z + .0002) for y, z in top], [(y, z - .0002) for y, z in bot], [(y, .0014) for y, z in top], 'polished', -.0828, .0300, e=5, step=.004, end0=.0035))
    bol = stockform([(.0290, .0137), (.0400, .0152), (.0480, .0166), (.0560, .0166)], [(.0290, -.0100), (.0360, -.0130), (.0420, -.0230), (.0452, -.0276), (.0560, -.0276)], [(.0285, .0089), (.0340, .0084), (.0400, .0056), (.0440, .0034), (.0485, .00135), (.0560, .0013)], 'polished', .0290, .0500, e=[(.029, 2.8), (.040, 3.2), (.046, 7), (.056, 14)])
    B.append(bol)
    for y in (.0180, -.0170, -.0530):
        z = .0014
        B.append(rod(-.0101 - (y < 0) * .0004, .0101 + (y < 0) * .0004, .0039, 'stainless', y, z, axis='x', c=.0003))
    return dict(body=B)


META = dict(knife=dict(build=knife, err=.00003, cage=.0003, round=.00025, sockets=dict(right=(0, 0, 0), left=None, muzzle=(0, .242, .002), port=(0, .1, 0), magazine=(0, -.05, 0), sight=(0, .05, .017)), moves={}))
