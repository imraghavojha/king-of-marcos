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


@thing
def lamp(s):
    """A storm lantern: tank, burner, two air tubes, hood, wires where the glass was. The flame has its place at 0.18 and belongs to the mission."""
    dent = lambda a, r, y: (r * (1 - .035 * math.exp(-((a - 1.2) / .35) ** 2)), y)
    s.turn([(0, .002), (.098, .002), (.108, .006), (.113, .016), (.113, .04), (.108, .05), (.07, .062), (.05, .067), (.046, .084), (.03, .086)], 22, 'paint', u=(0, .34), v=(.02, .2, .24, .3, .5, .56, .8, .88, .95, 1), dent=dent)
    s.turn([(.02, 0), (.021, .009), (.018, .013), (0, .014)], 8, 'brass', (.062, .06, .052), (.35, 1, .3), tint=.85)
    s.turn([(.034, .078), (.036, .088), (.024, .094), (.03, .108), (.014, .122), (.008, .118)], 14, 'brass', tint=.9)
    s.turn([(.05, .254), (.083, .263), (.089, .27), (.084, .277), (.062, .297), (.054, .312), (.057, .33), (.05, .343), (.03, .362), (.012, .368), (0, .368)], 22, 'paint', u=(.4, .72), dent=dent)
    s.turn([(.05, .254), (.045, .262), (.05, .29), (0, .31)], 14, 'inside', tint=.5)
    s.turn([(.058, .306), (.061, .312), (.061, .32), (.057, .326)], 14, 'iron', tint=.9)
    for x in SIDES:
        s.line([(.09 * x, .044, 0), (.106 * x, .062, 0), (.115 * x, .12, 0), (.116 * x, .2, 0), (.11 * x, .262, 0), (.088 * x, .3, 0), (.05 * x, .318, 0)], .0092, 7, 'paint', smooth=2, turns=.5)
        s.turn([(.012, -.003), (.012, .003), (0, .004)], 7, 'iron', (.1175 * x, .247, 0), (x, 0, 0))
    if s.level == 2:
        s.line([(.118 * math.cos(a), .247 + .236 * math.sin(a), .03 * math.sin(a)) for a in np.linspace(0, PI, 7)], .003, 3, 'iron', caps=False)
        return dict(reach=.09)
    ring = lambda r, y, n=14: [(r * math.cos(k * 2 * PI / n), y, r * math.sin(k * 2 * PI / n)) for k in range(n + 1)]
    for r, y in ((.0665, .165), (.0665, .205)):
        s.line(ring(r, y), .0016, 3, 'iron', caps=False)
    for k in range(4):
        a = PI / 4 + k * PI / 2
        s.line([(r * math.cos(a), y, r * math.sin(a)) for r, y in ((.05, .076), (.061, .115), (.068, .185), (.062, .24), (.056, .262))], .0016, 3, 'iron', caps=False, smooth=2)
    # Handle, a little to one side: it always is.
    s.line([(.121 * math.cos(a), .247 + .236 * math.sin(a), .03 * math.sin(a)) for a in np.linspace(0, PI, 11)], .0026, 5, 'iron', smooth=2)
    s.line([(0, .1, .026), (0, .1, .07)], .002, 4, 'iron')
    s.turn([(.002, 0), (.0115, .001), (.0115, .005), (0, .006)], 8, 'brass', (0, .1, .068), (0, 0, 1))
    return dict(reach=.09)


@thing
def post(s):
    """A square post that has stood in the rain, a board nailed on top, a band of iron so that it does not split any further."""
    s.board((0, .665, 0), (.105, 1.33, .105), bevel=.0085, strip='plank0', cuts=6, wane=.0016, tint=.95, u=.12)
    s.board((0, 1.337, 0), (.262, .028, .262), turned(ry=.03), bevel=.006, strip='plank2', cuts=1, tint=.9)
    for y in (1.255,):
        for k in range(4):
            s.board(turned(ry=k * PI / 2) @ V(0, y, .0535), (.111, .032, .0026), turned(ry=k * PI / 2), bevel=0, strip='iron', ends='brass', tint=.9)
            s.nail(turned(ry=k * PI / 2) @ V(.03, y, .055), turned(ry=k * PI / 2) @ V(0, 0, 1), .0058)
    for x, z in ((-.03, .02), (.028, -.022), (.02, .03)):
        s.nail((x, 1.351, z), (0, 1, 0), .0058)
    # Somebody has hung things here before.
    s.line([(.012, .93, .05), (.012, .932, .072), (.012, .945, .083), (.012, .958, .08)], .0034, 5, 'iron', smooth=2)
    for k in range(4):
        s.nail(turned(ry=k * PI / 2) @ V(.03 - .02 * k, .5 + .21 * k, .0525), turned(ry=k * PI / 2) @ V(0, 0, 1), .0045)
    return dict(foot=mud(.35, .55))


@thing
def rope(s):
    """Laid hemp, two metres, its end whipped over a wooden ring to pull at."""
    way = [(0, 1.96, 0), (.012, 1.72, .003), (.02, 1.42, -.004), (.02, 1.1, .003), (.009, .75, -.003), (.001, .42, .002), (0, .16, 0), (0, .0, 0)]
    s.line(way, .0205, 10, 'rope', smooth=3, turns=.41, u0=0, tint=.95)
    if s.level == 2:
        s.line([(0, .19, 0), (0, .005, 0)], .042, 5, 'rope', turns=.6, tint=.75)
    n = 9 * 5 if s.level < 2 else 0
    if n:
        s.line([(.0305 * math.cos(k * 2 * PI / 9), .012 + .175 * k / n, .0305 * math.sin(k * 2 * PI / 9)) for k in range(n + 1)], .0135, 5, 'rope', turns=.6, tint=.85)
    if s.level < 2:
        s.line([(.026, .19, .012), (.045, .205, .02), (.052, .18, .024), (.05, .14, .028)], [.012, .012, .011, .014], 6, 'rope', turns=.6, tint=.9, smooth=2)
    # Round, so that a hand fits in: open at the top, where the rope goes through.
    s.line([(.089 * math.sin(a) * (1 - .06 * math.cos(a)), -.16 + .15 * math.cos(a), .004 * math.sin(2 * a)) for a in np.linspace(0, 2 * PI, [25, 15, 9][s.level])], .0145, 8, 'plank1', v=(.1, .8), caps=False, tint=.9)
    return dict(reach=.05)


@thing
def crate(s):
    """A box that has been on many trucks. Flat on top at 0.48: people sit on it, write on it and stack it."""
    if s.level == 2:
        for k in range(2):
            for z in SIDES:
                s.board((0, .119 + k * .237, .284 * z), (.852, .234, .018), strip=f'plank{k}')
                s.board((.417 * z, .119 + k * .237, 0), (.018, .234, .548), strip=f'plank{k + 1}')
            s.board((0, .4705, (k - .5) * .293), (.856, .019, .29), strip=f'plank{k + 1}')
        for x in SIDES:
            for z in SIDES:
                s.board((.372 * x, .23, .302 * z), (.074, .456, .017), strip='plank1', tint=.9)
        return dict(foot=mud(.1, .45), reach=.12)
    for k in range(4):
        y = .06 + k * .1185
        for z in SIDES:
            print_ = k == 2
            s.board((0, y, .284 * z), (.852, .1155, .018), turned(ry=0 if z > 0 else PI), strip='print' if print_ else f'plank{(k + (z > 0)) % 3}', u=.502 if print_ else None, v=0 if print_ else None, cuts=1)
        for x in SIDES:
            s.board((.417 * x, y, 0), (.018, .1155, .548), strip=f'plank{(k + (x > 0) + 1) % 3}', cuts=1, ends='end1')
            for z in SIDES:
                s.nail((.4265 * x, y + .02, .235 * z), (x, 0, 0))
    for k in range(4):
        s.board((0, .4705, (k - 1.5) * .1465), (.856, .019, .1435), turned(rz=0), strip=f'plank{(k * 2 + 1) % 3}', cuts=2, tint=s.r.uniform(.85, 1.02))
    s.board((0, .012, 0), (.83, .02, .55), bevel=0, strip='plank2', tint=.6)
    for x in SIDES:
        for z in SIDES:
            s.board((.372 * x, .23, .302 * z), (.074, .456, .017), strip=f'plank{(x + z) % 3}', cuts=1, tint=.9)
            for k in range(4):
                s.nail((.372 * x + .014 * (-1) ** k, .06 + k * .1185, .311 * z), (0, 0, z), .0062)
        # A steel band, nailed down, starting to rust.
        s.board((.2 * x, .4812, 0), (.032, .0024, .59), bevel=0, strip='iron', ends='brass', tint=.9)
        for z in SIDES:
            s.board((.2 * x, .24, .2943 * z), (.032, .482, .0024), bevel=0, strip='iron', ends='brass', tint=.9)
            s.nail((.2 * x, .42, .2957 * z), (0, 0, z), .0055)
            s.nail((.2 * x, .4825, .24 * z), (0, 1, 0), .0055)
        for k in range(4):
            s.nail((.395 * x, .4803, (k - 1.5) * .1465 + .03), (0, 1, 0), .0055)
    return dict(foot=mud(.1, .45), reach=.12)


def leather(s, y, thick=.0095, rect='cover', x1=.337, u=(0, 1)):
    """One board of a binding, its picture on top."""
    s.begin()
    e, z = .0028, .219
    xs, zs = [0, e, x1 / 2, x1 - e, x1], [-z, -z + e, 0, z - e, z]
    for top in (True, False):
        p = [[V(a, y + (thick / 2 if 0 < i < 4 and 0 < j < 4 else 0) * (1 if top else -1), b) for i, a in enumerate(xs)] for j, b in enumerate(zs)]
        uv = [[s.on(rect if top else 'cloth', u[0] + (u[1] - u[0]) * a / x1, (b + z) / (2 * z)) for a in xs] for b in zs]
        s.net(p, uv, 1 if top else .85, out=V(x1 / 2, y, 0), crease=70)


def block(s, y0, top, x0, x1, z, rect=None):
    """The sheets between: three cut edges and what lies on top."""
    s.begin()
    n = [12, 6, 2][s.level]
    xs = np.linspace(x0, x1, n + 1)
    lines = [[V(a, y0, sign * z) for a in xs] for sign in SIDES], [[V(a, top(a), sign * z) for a in xs] for sign in SIDES]
    for k, sign in enumerate(SIDES):
        s.net([lines[0][k], lines[1][k]], [[s.on('leaves', (a - x0) / (x1 - x0) * .7, v) for a in xs] for v in (1, 0)], .95, out=V((x0 + x1) / 2, y0 + .01, 0))
    s.net([[V(x1, y0, -z), V(x1, y0, z)], [V(x1, top(x1), -z), V(x1, top(x1), z)]], [[s.on('leaves', u, v) for u in (0, 1)] for v in (1, 0)], .95, out=V(0, y0 + .01, 0))
    if rect:
        zs = np.linspace(-z, z, [7, 4, 2][s.level])
        curl = lambda a, b: top(a) + (.006 * max(0, (a - .24) / .08) ** 2 * max(0, b / z - .55) / .45 if s.level < 2 else 0)
        s.net([[V(a, curl(a, b), b) for a in xs] for b in zs], [[s.on(rect, (a - x0) / (x1 - x0), (b + z) / (2 * z)) for a in xs] for b in zs], 1, out=V(.16, 0, 0), crease=80)


@thing
def ledger(s):
    """The right half of a book of accounts, open. Lines run along x and are read from +z."""
    leather(s, -.0062, .0095)
    page = lambda a: .0495 * (1 - .62 * math.exp(-(a / .028))) - .05 * max(0, a - .2) * a
    block(s, -.0012, page, .006, .323, .206, 'page')
    # A ribbon, faded.
    s.begin()
    x = .05
    p = [[V(x + d + .004 * math.sin(b * 20), (page(x) + .0012) if b < .207 else .012 - (b - .207) * .5, b) for d in (0, .009)] for b in (-.206, -.1, 0, .1, .206, .219)]
    s.net(p, [[s.on('wax', u, k / 5) for u in (.2, .5)] for k in range(6)], .8, out=V(x, -.2, 0), crease=80)
    return dict(reach=.05)


@thing
def cover(s):
    """The same book, shut."""
    leather(s, -.0155, .009, 'cover', .342)
    leather(s, .0505, .009, 'cover', .342)
    block(s, -.0112, lambda a: .0462, .012, .328, .208)
    s.begin()
    n = [8, 5, 3][s.level]
    arc = [(.012 - .0145 * math.sin(k * PI / n), .0175 - .0375 * math.cos(k * PI / n)) for k in range(n + 1)]
    zs = (-.219, .219) if s.level else (-.219, -.13, -.126, -.114, -.11, .11, .114, .126, .13, .219)
    band = lambda b: .0018 if not s.level and (.112 < abs(b) < .128) else 0
    s.net([[V(x - band(b) * math.sin(k * PI / n), y, b) for k, (x, y) in enumerate(arc)] for b in zs], [[s.on('cloth', (b + .219) / .438, k / n) for k in range(n + 1)] for b in zs], 1, out=V(.03, .0175, 0), crease=40)
    return dict(reach=.05)


@thing
def paper(s):
    """A notice between two round sticks, sealed. It hangs in x and y and is read from +z."""
    n, m = [(12, 8), (6, 4), (2, 1)][s.level]
    xs, ys = np.linspace(-.25, .25, n + 1), np.linspace(.175, -.175, m + 1)
    wave = lambda x, y: .0042 * math.sin(x * 15 + 1) * math.cos(y * 9) + .0024 * math.sin(x * 31 + y * 26) + (.0045 * (abs(y) / .175) ** 4 * math.cos(x * 7))
    for side in SIDES:
        s.begin()
        p = [[V(x, y, wave(x, y) + .0004 * side) for x in xs] for y in ys]
        uv = [[s.on('notice' if side > 0 else 'kraft', (x + .25) / .5 if side > 0 else (x + .25) * .9, (.175 - y) / .35) for x in xs] for y in ys]
        s.net(p, uv, 1 if side > 0 else .95, out=V(0, 0, -9 * side), crease=80)
    for x in SIDES:
        s.turn([(0, -.203), (.011, -.202), (.0165, -.194), (.0165, -.186), (.009, -.178), (.0105, -.172), (.0105, .172), (.009, .178), (.0165, .186), (.0165, .194), (.011, .202), (0, .203)], 9, 'plank1', (x * .251, 0, 0), u=(.1, .13), tint=.75)
    lump = lambda a, r, y: (r * (1 + .09 * math.sin(3 * a + 1) + .05 * math.sin(5 * a)), y)
    s.turn([(.031, .0), (.0315, .0045), (.027, .008), (.02, .006), (0, .0065)], 14, 'wax', (.174, -.144, .0045), (0, 0, 1), u=(.1, .9), v=(.95, .8, .7, .5, .4), dent=lump)
    return dict(reach=.05)


@thing
def bucket(s):
    """Galvanised, two ribs, a rolled rim, knocked in on one side."""
    def dent(a, r, y):
        d = math.exp(-((a - 2.1) / .42) ** 2 - ((y - .2) / .09) ** 2) + .55 * math.exp(-((a - 4.9) / .3) ** 2 - ((y - .31) / .07) ** 2)
        return r - .017 * d * (r > .09), y - .003 * math.sin(2 * a) * (y > .3)
    wall = lambda y: .115 + .04 * y / .327
    out = [(0, .006), (.104, .006), (.107, 0), (.115, 0), (wall(.03), .03), (wall(.1), .1), (wall(.104) + .003, .106), (wall(.112), .112), (wall(.2), .2), (wall(.24), .24), (wall(.246) + .003, .246), (wall(.252), .252), (.155, .322), (.16, .327), (.1605, .335), (.156, .34), (.151, .336)]
    s.turn(out, 26, 'zinc', v=[1, .96, .95, .94] + [.93 - .9 * y / .34 for _, y in out[4:]], dent=dent)
    s.turn([(.151, .336), (.148, .32), (.138, .2), (.113, .021), (0, .019)], 26, 'zinc', v=(.02, .06, .4, .9, 1), tint=.72, dent=dent)
    for x in SIDES:
        s.board((.1585 * x, .298, 0), (.004, .044, .036), turned(rz=-.11 * x), bevel=0, strip='iron', ends='brass')
        s.turn([(.0095, 0), (.0095, .005), (0, .006)], 7, 'iron', (.162 * x, .304, 0), (x, 0, 0))
    # The handle stands up, as it did, with a grip of turned wood.
    s.line([(.17 * math.cos(a) * (1 + .06 * math.sin(a) ** 6 * 0), .3 + .2 * math.sin(a) ** .8, 0) for a in np.linspace(0, PI, 13)], .0032, 5, 'iron', smooth=2)
    s.turn([(.005, -.057), (.0125, -.055), (.0145, -.03), (.0145, .03), (.0125, .055), (.005, .057)], 9, 'plank0', (0, .5, 0), (1, 0, 0), u=(.3, .33), tint=.85)
    return dict(foot=mud(.09, .35), reach=.14)


@thing
def parcel(s):
    """Brown paper round something that is not quite square, string, a label."""
    half, mid = V(.203, .081, .1555), V(0, .0885, 0)
    m = [6, 3, 1][s.level]
    lump = lambda p: p * (1 + .012 * math.sin(p[0] * 23 + p[2] * 17) + .012 * math.sin(p[1] * 31 + p[0] * 9))
    def skin(d):
        """From a cube of -1..1 to the paper."""
        q = np.clip(d, -.93, .93)
        e = d - q
        k = np.linalg.norm(e)
        q = (q + (e / k * .07 if k > 1e-9 else 0)) * half
        sag = V(0, -.004 * (1 - d[0] ** 2) * (1 - d[2] ** 2) if d[1] > .5 else 0, 0)
        return mid + lump(q) + sag
    steps = [-1, -.93] + [(-.93 + 1.86 * k / m) for k in range(1, m)] + [.93, 1] if s.level < 2 else [-1, 1]
    s.begin()
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        for sign in SIDES:
            p, uv = [], []
            for v in steps:
                row, places = [], []
                for u in steps:
                    d = np.zeros(3)
                    d[a], d[b], d[c] = sign, u, v
                    row.append(skin(d))
                    x, y = (u * half[b], v * half[c]) if half[b] > half[c] else (v * half[c], u * half[b])
                    places.append(s.on('kraft', .3 + .13 * a + .12 * sign + x * 1.35, .5 + y * 2.7))
                p.append(row)
                uv.append(places)
            s.net(p, uv, .97, out=mid, crease=50)
    # The ends are folded in: two flaps over each other.
    for x in SIDES:
        s.begin()
        for sign, lift in ((1, .0015), (-1, .003)):
            e = .2045 * x + lift * x
            p = [V(e - .003 * x, .087 + .079 * sign, -.146), V(e - .003 * x, .087 + .079 * sign, .146), V(e, .087 - .022 * sign, .052), V(e, .087 - .022 * sign, -.052)]
            uv = [s.on('kraft', .1 + .9 * (q[2] + .146) / .4, .1 + 3 * abs(q[1] - .087)) for q in p]
            turn = np.cross(p[1] - p[0], p[2] - p[0])[0] * x < 0
            s.face(p[::-1] if turn else p, uv[::-1] if turn else uv, .9, 0)
    s.begin()
    corner = [(-.187, .035), (-.045, .035), (-.045, .128), (-.187, .128)]
    up = lambda x, z: skin(V(np.clip(x / half[0], -.93, .93), 1, np.clip(z / half[2], -.93, .93)))[1] + .0016
    places = [s.on('address', u, v) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))]
    s.face([V(x, up(x, z), z) for x, z in corner][::-1], places[::-1], 1, 0)
    # String, crosswise, and the bow.
    def loop(axis):
        q = []
        for u, v in ((-.93, -1), (0, -1), (.93, -1), (1, -.93), (1, 0), (1, .93), (.93, 1), (0, 1), (-.93, 1), (-1, .93), (-1, 0), (-1, -.93), (-.93, -1)):
            d = V(u, v, 0) if axis == 0 else V(0, v, u)
            p = skin(d) + d * .0028
            q.append(p)
        return q
    s.line(loop(0), .0032, 5, 'rope', turns=2.4, tint=.9, caps=False)
    s.line(loop(2), .0032, 5, 'rope', turns=2.4, tint=.9, caps=False)
    s.turn([(.002, -.004), (.0085, 0), (.0085, .006), (.002, .01)], 7, 'rope', (0, .172, 0), u=(0, .1), tint=.8)
    for x in SIDES:
        s.line([(0, .177, 0), (.03 * x, .197, .012), (.062 * x, .196, .024), (.066 * x, .181, .008), (.034 * x, .178, -.004), (0, .176, 0)], .0027, 4, 'rope', turns=2.4, tint=.9, caps=False, smooth=3)
        s.line([(0, .177, 0), (.022 * x, .179, -.024), (.045 * x, .1735, -.05)], .0027, 4, 'rope', turns=2.4, tint=.9, smooth=2)
    return dict(reach=.07)


@thing
def quill(s):
    """A goose feather, cut. Its point is at the origin."""
    way = lambda t: V(.17 * t + .014 * math.sin(PI * t), .3 * t - .006 * math.sin(PI * t), .006 * math.sin(PI * t * .8))
    s.line([way(t) for t in np.linspace(0, .97, 9)], [.0009, .0021, .0024, .0023, .002, .0017, .0013, .0009, .0005], 5, 'feather', v=(.485, .515), turns=2.7, u0=.0, caps=False)
    n = [18, 8, 3][s.level]
    ts = np.linspace(.27, 1, n + 1)
    torn = s.r.uniform(.82, 1, (2, n + 1))
    for k, side in enumerate(SIDES):
        wide = lambda i, t: (.021 if side < 0 else .015) * (math.sin(PI * min(1, (t - .27) / .73 * .93 + .07)) ** .55) * (torn[k, i] if not s.level else .93)
        across = V(.87, -.5, 0) * side
        for back in SIDES:
            s.begin()
            p, uv = [], []
            for i, t in enumerate(ts):
                w = wide(i, t)
                c = way(t)
                # Barbs point forward.
                p.append([c, c + across * w * .55 + V(.3, .5, 0) * w * .45 + V(0, 0, .0035), c + across * w + V(.5, .85, 0) * w * .8 + V(0, 0, -.001)])
                uv.append([s.on('feather', .06 + .9 * (t - .27) / .73, .5 + .47 * side * f) for f in (0, .5, 1)])
            p = np.array(p) + V(0, 0, .0002 * back)
            s.net(p, uv, 1, out=V(.08, .15, -9 * back), crease=80)
    return dict(reach=.02)
