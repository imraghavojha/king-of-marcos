import math
import numpy as np
from kit import *
from sheet import FEATHERS, PLUMAGE

# A peregrine, 45 cm from beak to tail, a metre across: x to its left and right, y up, z where it flies. Drawn with the wings spread, legs hanging. It has a bone
# for every long feather, so the wings really close. src/client/combat/falcon.ts moves them.
FLIES, FILE = True, 'falcon'
WIDE, HIGH = FEATHERS
SIDE = {1: 'r', -1: 'l'}
S, W, T = np.array((.042, .02, .05)), np.array((.2, .02, .078)), np.array((.322, .02, .05))
BONES = [('body', -1, 0, 0, 0), ('head', 0, 0, .02, .128), ('tail', 0, 0, .006, -.085)]
PRIM, SEC, TAIL = 10, 9, 12


def bone(name, parent, at):
    BONES.append((name, parent, *[round(float(v), 5) for v in at]))
    return len(BONES) - 1


def lay(k, n, a, b):
    return np.asarray(a, float) + (np.asarray(b, float) - a) * (k / (n - 1))


prim, sec = [lay(k, PRIM, (.203, .017, .058), (.338, .02, .043)) for k in range(PRIM)], [lay(k, SEC, (.06, .012, .0), (.19, .016, .042)) for k in range(SEC)]
# How each feather lies when the wing is spread: 0 straight out, 90 degrees straight back.
prim_turn, sec_turn = [1.36 - 1.06 * (k / 9) ** .8 for k in range(PRIM)], [1.62 - .2 * k / 8 for k in range(SEC)]
ID = {}
for s in (1, -1):
    m = np.array((s, 1, 1))
    a = ID['shoulder', s] = bone('shoulder.' + SIDE[s], 0, S * m)
    b = ID['wrist', s] = bone('wrist.' + SIDE[s], a, W * m)
    c = ID['tip', s] = bone('tip.' + SIDE[s], b, T * m)
    for k in range(SEC):
        ID['sec', s, k] = bone(f'sec{k}.' + SIDE[s], a, sec[k] * m)
    for k in range(PRIM):
        ID['prim', s, k] = bone(f'prim{k}.' + SIDE[s], c if k > 6 else b, prim[k] * m)
    a = ID['leg', s] = bone('leg.' + SIDE[s], 0, (s * .024, -.036, -.022))
    b = ID['foot', s] = bone('foot.' + SIDE[s], a, (s * .024, -.098, -.022))
    ID['jess', s] = bone('jess.' + SIDE[s], b, (s * .024, -.084, -.028))
for k in range(TAIL):
    ID['tail', k] = bone(f'tail{k}', 2, ((k - 5.5) * .0026, .006 - .0004 * abs(k - 5.5), -.088))


def vane(t, name, below, base, turn_, long, wide, bone_, side=1, sharp=.6, sag=.012, high=0., lift=0.):
    """A feather as a cut card with a ridge along its shaft, its upper and its lower side each with a picture of its own."""
    n = (3, 2, 2)[t.level]
    d, q = np.array((math.cos(turn_), 0, -math.sin(turn_))), np.array((math.sin(turn_), 0, math.cos(turn_)))
    t.hold = lambda p: [(bone_, 1.)]
    at = (0, .3, .74, 1) if n == 3 else (0, .6, 1)
    for up, print_ in ((1, name), (-1, below)):
        x0, y0, w, h = PLUMAGE[print_]
        P, N, U, tri = [], [], [], []
        for i, s in enumerate(at):
            k = wide * min(1, .45 + 3.4 * s) * (1 - (.86 * sharp + .12) * max(0, (s - .5) / .5) ** 2.4)
            mid = np.asarray(base) + d * long * s + (0, high - sag * s * s, 0)
            for a, y in ((-.3, -.0008), (0, .0008), (.7, -.0018)):
                # Falcon feathers end in a point near the leading side.
                p = mid - q * a * k * (1 - .25 * (s == 1)) + (0, y * (k / .02) + (0 if up > 0 else -.0005) - lift * max(0, a) * k, 0)
                P.append(p * (side, 1, 1)); N.append(np.array((0, up, 0)) + q * (side, 1, 1) * .25 * (-1 if a > 0 else 1 if a < 0 else 0) * up + d * (side, 1, 1) * .1 * s)
                U.append(((x0 + 1 + (w - 2) * s) / WIDE * 2, (y0 + 1 + (h - 2) * (a + .3)) / HIGH * 2))
        for i in range(n):
            for j in range(2):
                a, b = i * 3 + j, i * 3 + 3 + j
                tri += [(a, b, b + 1), (a, b + 1, a + 1)]
        t.put(P, N, U, (1, 1, 1) if up > 0 else (.92, .92, .92), tri, 0., 1.)


RINGS = [(.2005, .0335, .0065, .0065), (.19, .036, .0145, .0145), (.174, .038, .0205, .021), (.154, .0355, .0232, .0232), (.133, .027, .0255, .027), (.108, .0145, .0365, .0355), (.074, .004, .0485, .047), (.032, -.002, .0535, .051),
         (-.01, -.004, .049, .046), (-.05, -.0015, .037, .034), (-.085, .003, .0245, .0185), (-.118, .0055, .013, .0085)]


def body(t):
    rings, n = [RINGS, RINGS[::2] + RINGS[-1:], RINGS[::2] + RINGS[-1:]][min(t.level, 2)], (16, 10, 8)[t.level]
    # Smoother than the list: one more ring between two of them.
    if t.level == 0:
        r = np.array(rings); m = (r[1:] + r[:-1]) / 2
        m[1:-1] += (r[1:-2] + r[2:-1] - r[:-3] - r[3:]) / 16
        rings = [q for i in range(len(r)) for q in ([r[i], m[i]] if 2 <= i < 6 else [r[i]])]
    r = np.array(rings)
    x0, y0, w, h = PLUMAGE['plumage']
    head = lambda z: min(1., max(0., (z - .098) / .042))
    t.hold = lambda p: [(0, 1 - head(p[2])), (1, head(p[2]))]
    P, N, U, tri = [], [], [], []
    slope = np.gradient(r[:, 2:].mean(1), r[:, 0]); rise = np.gradient(r[:, 1], r[:, 0])
    for i, (z, y, a, b) in enumerate(r):
        for j in range(n + 1):
            g = 2 * math.pi * j / n
            sx, cy = math.sin(g), math.cos(g)
            keel = 1 + .05 * max(0, -cy) ** 4 * (0 < z < .1)
            P.append((a * sx, y + b * cy * keel, z)); N.append((sx / a, cy / b, -(slope[i] + rise[i] * cy) / min(a, b)))
            U.append(((x0 + 2 + (w - 4) * (.2005 - z) / (.2005 + .118)) / WIDE * 2, (y0 + 2 + (h - 4) * (1 - abs(1 - 2 * j / n))) / HIGH * 2))
    for i in range(len(r) - 1):
        for j in range(n):
            a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
            tri += [(a, b, b + 1), (a, b + 1, a + 1)]
    t.put(P, N, U, (1, 1, 1), tri, 0., 1.)


def shaped(t, print_, way, n, tint=(1, 1, 1), gloss=1., flat=(1., 1.), metal=0.):
    """A tapering, bent rod (x, y, z, radius) with a print along it: beak, toes, claws, straps, eyes."""
    n = n if n < 5 else max(3, (n, n - 2, 3)[t.level])
    x0, y0, w, h = PLUMAGE[print_]
    q = np.array(way, float); P, N, U, tri = [], [], [], []
    for i in range(len(q)):
        lo, hi = max(i - 1, 0), min(i + 1, len(q) - 1)
        d = q[hi, :3] - q[lo, :3]; long = np.linalg.norm(d); d /= long
        slope = max(-6, min(6, (q[hi, 3] - q[lo, 3]) / long))
        a = np.cross(d, (1, 0, 0) if abs(d[0]) < .9 else (0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(d, a)
        for j in range(n + 1):
            g = 2 * math.pi * j / n; c, e = math.cos(g), math.sin(g)
            P.append(q[i, :3] + (a * c * flat[0] + b * e * flat[1]) * q[i, 3]); N.append(a * c / flat[0] + b * e / flat[1] - d * slope)
            U.append(((x0 + 1 + (w - 2) * i / (len(q) - 1)) / WIDE * 2, (y0 + 1 + (h - 2) * abs(2 * j / n - 1)) / HIGH * 2))
    for i in range(len(q) - 1):
        for j in range(n):
            a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
            tri += [(a, b, b + 1), (a, b + 1, a + 1)]
    t.put(P, N, U, tint, tri, metal, gloss)


def ball(t, print_, at, way, r, n, metal=0., gloss=1.):
    """Round, its print running along `way`."""
    way = np.asarray(way, float) / np.linalg.norm(way)
    shaped(t, print_, [(*(np.asarray(at) - way * r * math.cos(a)), max(r * math.sin(a), r * .02)) for a in np.linspace(0, math.pi, (7, 5, 4)[t.level])], n, (1, 1, 1), gloss, metal=metal)


def wing(t, s):
    # The arm: a thin body with a round front edge, small feathers over it. Its places go along with the joints between which they lie.
    nu, nv = ((9, 4), (6, 3), (5, 2))[t.level]
    knots = np.array([(.028, .02, .072, .082), (.09, .021, .088, .088), (.2, .02, .102, .078), (.27, .02, .083, .056), (.33, .02, .06, .036), (.375, .019, .04, .014)])
    along_ = np.linspace(0, 1, len(knots))
    a_, b_, c_ = ID['shoulder', s], ID['wrist', s], ID['tip', s]

    def hold(p):
        x = p[0] * s
        if x < .045:
            k = max(0, (x - .02) / .025)
            return [(0, 1 - k), (a_, k)]
        if x < .19:
            return [(a_, 1 - (x - .045) / .145), (b_, (x - .045) / .145)]
        if x < .305:
            k = max(0, (x - .24) / .065)
            return [(b_, 1 - k), (c_, k)]
        return [(c_, 1.)]
    t.hold = hold
    for up, print_ in ((1, 'covert'), (-1, 'undercovert')):
        x0, y0, w, h = PLUMAGE[print_]
        P, N, U, tri = [], [], [], []
        for i in range(nu + 1):
            u = i / nu
            x, y, z, c = [np.interp(u, along_, knots[:, k]) for k in range(4)]
            fat = .0095 * (1 - .75 * u)
            for j in range(nv + 1):
                v = (j / nv) ** 1.5
                hump = math.sqrt(v) * (1 - v) * 2.6
                P.append((s * x, y + up * fat * hump * (1 if up > 0 else .7) - .004 * v, z - c * v)); N.append((s * .1 * u * up, up * (.35 + v), 1.1 * (1 - v) ** 3 - .15 * v))
                U.append(((x0 + 1 + (w - 2) * u) / WIDE * 2, (y0 + 1 + (h - 2) * v) / HIGH * 2))
        for i in range(nu):
            for j in range(nv):
                a, b = i * (nv + 1) + j, (i + 1) * (nv + 1) + j
                tri += [(a, b, b + 1), (a, b + 1, a + 1)]
        t.put(P, N, U, (1, 1, 1), tri, 0., 1.)
    for k in range(SEC):
        vane(t, 'secondary', 'under', sec[k], sec_turn[k], .104 + .008 * math.sin(k), .026, ID['sec', s, k], s, .25, .006, -.0006 * k, .06)
    for k in range(PRIM):
        long = (.108, .112, .117, .123, .13, .138, .148, .159, .171, .163)[k]
        vane(t, 'primary', 'under', prim[k], prim_turn[k], long, .0235 - .0006 * k, ID['prim', s, k], s, .45 + .045 * k, .01, -.0055 + .0006 * k, .05)


def leg(t, s):
    m = np.array((s, 1, 1))
    leg_, foot, jess = ID['leg', s], ID['foot', s], ID['jess', s]
    # Trousers of barred feathers.
    t.hold = lambda p: [(0, max(0, min(1, (p[1] + .05) / .02))), (leg_, 1 - max(0, min(1, (p[1] + .05) / .02)))]
    shaped(t, 'undercovert', [(s * .022, -.024, -.016, .017), (s * .024, -.046, -.02, .0175), (s * .024, -.064, -.022, .0125), (s * .024, -.076, -.022, .0062)], 8)
    t.hold = lambda p: [(leg_, 1.)]
    shaped(t, 'talon', [(s * .024, -.07, -.022, .0046), (s * .024, -.086, -.022, .0042), (s * .024, -.1, -.022, .0056)], 6)
    t.hold = lambda p: [(foot, 1.)]
    toes = [(0, .036), (.62, .029), (-.62, .031), (math.pi, .024)]
    for a, long in toes:
        x, z = math.sin(a), math.cos(a)
        at = lambda f, y, r: (s * .024 + x * long * f, -.1 + y, -.022 + z * long * f, r)
        shaped(t, 'talon', [at(0, 0, .0046), at(.4, .001, .0044), at(.75, -.004, .004), at(1, -.012, .003)], 5)
        if t.level < 2:
            shaped(t, 'horn', [at(.97, -.0105, .0028), at(1.2, -.016, .0019), at(1.28, -.026, .0004)], 4, (.16, .15, .16), .8)
    # Leather round the leg, two straps, and the bell you hear before you see it.
    shaped(t, 'leather', [(s * .024, -.0915, -.022, .0061), (s * .024, -.086, -.022, .0067), (s * .024, -.0805, -.022, .0061)], 7)
    ball(t, 'brass', (s * .0325, -.079, -.0235), (0, 1, 0), .0062, 8, .95)
    t.hold = lambda p: [(jess, 1.)]
    for k in (-1, 1):
        shaped(t, 'leather', [(s * .024 + k * .003, -.086, -.028, .0032), (s * .024 + k * .005, -.092, -.06, .0032), (s * .024 + k * .009, -.088, -.1, .0032), (s * .024 + k * .006, -.095, -.15, .0032)], 4, flat=(.2, 1.))


def draw(t):
    body(t)
    # Beak with its hook and the tooth of falcons, bare yellow skin round it and round the eyes.
    t.hold = lambda p: [(1, 1.)]
    shaped(t, 'horn', [(0, .0345, .1965, .0088), (0, .0345, .203, .0078), (0, .0335, .2105, .0058), (0, .029, .2165, .0034), (0, .0225, .2178, .0006)], 7, flat=(1., .82))
    shaped(t, 'horn', [(0, .0275, .196, .0052), (0, .0268, .2045, .0042), (0, .0262, .2105, .0012)], 5, (.8, .8, .8))
    for s in (-1, 1):
        ball(t, 'eye', (s * .0182, .0402, .1772), (s, .05, .35), .0068, 9)
    for s in (1, -1):
        wing(t, s)
        leg(t, s)
    for k in range(TAIL):
        off = abs(k - 5.5) - .5
        vane(t, 'tailfeather', 'undertail', BONES[ID['tail', k]][2:], math.pi / 2 - (k - 5.5) * .035, .147 - .0018 * off, .026, ID['tail', k], 1, .12, .002, -.0007 * off, .04)
