"""The ten. Same names, size and origin as in src/client/stage/props.ts, so whoever puts, throws, carries or tips one over need not know."""
import math

import numpy as np

from kit import V, spline, turned

PI = math.pi
SIDES = (-1, 1)
ALL = {}  # name -> how it is made, in the order of the file; src/client/stage/real.ts has the same names in REAL


def thing(make):
    ALL[make.__name__] = make
    return make


def mud(high, dark=.5):
    """The foot of a thing that stands outside is darker."""
    return lambda pos: 1 - dark * np.clip(1 - pos[:, :, 1] / high, 0, 1) ** 1.6


@thing
def rockets(s):
    """A slatted crate from a stand by the road: mortar tubes with printed paper round them, rockets on thin sticks, their fuses."""
    for x in SIDES:
        for z in SIDES:
            s.board((.385 * x, .287, .27 * z), (.05, .564, .05), bevel=0, strip='plank1')
    for k, y in enumerate((.066, .218, .37, .527)):
        for z in SIDES:
            print_ = k == 2
            s.board((0, y + s.r.uniform(-.004, .004), .306 * z), (.87, .118, .017), turned(ry=0 if z > 0 else PI, rz=s.r.normal(0, .005)), strip='print' if print_ else f'plank{(k + (z > 0)) % 3}', u=0 if print_ else None, v=0 if print_ else None, cuts=0)
            for x in SIDES:
                for d in SIDES:
                    s.nail((.388 * x + .008 * d, y + .026 * d, .315 * z), (0, 0, z))
        for x in SIDES:
            s.board((.4265 * x, y + s.r.uniform(-.005, .005), 0), (.017, .114, .592), turned(rx=s.r.normal(0, .005)), strip=f'plank{(k + (x > 0) + 1) % 3}', cuts=0, ends='end1')
    s.board((0, .012, 0), (.83, .02, .58), bevel=0, strip='plank2', tint=.6)
    sticks = {(-2, -1), (-1, 0), (0, -1), (1, 1), (2, 0)}
    n = 0
    for i in range(-2, 3):
        for j in range(-1, 2):
            at = V(i * .149 + s.r.uniform(-.008, .008), .022, j * .167 + s.r.uniform(-.01, .01))
            if (i, j) in sticks:
                for k in range(2 if n % 3 and s.level < 2 else 1):
                    foot = at + (.05 * (k - .5), 0, .03 * (k - .5))
                    top = foot + (s.r.uniform(-.05, .05), .73 + s.r.uniform(-.03, .035), s.r.uniform(-.05, .05))
                    way = (top - foot) / np.linalg.norm(top - foot)
                    s.line([foot, top + way * .15], .0042, 4, 'plank0', tint=.95, v=(.2, .3), caps=False)
                    side = top + (.027, 0, 0)
                    rect, u = ('stripes', (0, .5)) if (n + k) % 3 else ('label1', (0, .5))
                    s.turn([(.008, 0), (.022, .001), (.022, .15), (.0245, .152), (.0015, .222)], 9, rect, side, way, u, v=(1, .98, .3, .28, 0), tint=.9, start=k)
                    if k and not s.level:
                        s.line([side, side - way * .05 + (.02, 0, .012), side - way * .075 + (.018, 0, .03)], .0018, 3, 'tissue', tint=.7, caps=False)
                n += 1
                continue
            h, r = .84 + .038 * ((i + j + 4) % 3) - .02, .0505
            way = V(s.r.normal(0, .02), 1, s.r.normal(0, .02))
            spin, flat = s.r.uniform(0, 6.3), s.r.uniform(.01, .05)
            oval = lambda a, rr, y, p=s.r.uniform(0, 6), f=flat: (rr * (1 + f * math.cos(2 * a + p)), y)
            tint = s.r.uniform(.82, 1)
            # Bare card, the label, and over the rim into the dark.
            s.turn([(r, 0), (r, h)], 11, 'kraft', at, way, (.05 * n % .6, .05 * n % .6 + .35), v=(1, 0), tint=tint, dent=oval, start=spin)
            s.turn([(r + .0012, h - .2), (r + .0012, h - .045)], 11, f'label{n % 4}', at, way, (0, 1), v=(1, 0), tint=tint, dent=oval, start=spin)
            deep = .01 if s.level == 2 else .07
            s.turn([(r, h), (r - .007, h), (r - .007, h - deep), (0, h - deep - .002)], 11, 'inside', at, way, (0, 1), v=(0, .1, .9, 1), tint=.9, dent=oval, start=spin)
            if n % 3 != 1 and not s.level:
                a = s.r.uniform(0, 6.3)
                out = V(math.cos(a), 0, math.sin(a))
                s.line([at + way * (h - .06), at + way * (h + .006) + out * (r - .012), at + way * (h + .004) + out * (r + .007), at + way * (h - .06) + out * (r + .012)], .0022, 3, 'tissue', tint=.75, caps=False)
            n += 1
    return dict(foot=mud(.12))
