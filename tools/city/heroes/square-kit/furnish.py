"""Things in rooms and on pavements. Every function draws into a builder whose matrix is already set: origin on the
floor, +y is the front. Sizes are true. square_kit.put() turns them into cover or hangs them on the floor."""
import math
import random

from vec import Matrix

WOOD, DARK, STEEL, IRON, BRASS, CREAM = "planks#7a5638", "planks#4a3223", "paint#a3a6a3@0.12", "steel#2e2f31", "steel#a98a4c", "paint#e6dfcc"
RED, GREEN, NAVY, BLACK, WHITE = "paint#8e2a24", "paint#37543f", "paint#2b3a55", "paint#232323", "paint#e9e7e0"
SPINES = ["paint#7d2f2a", "paint#2f4a5f", "paint#c9b98f", "paint#3f5a40", "paint#8a6a35", "paint#54354f", "paint#d9d2c0", "paint#30302f"]
TAU = math.tau
rng = random.Random(1909)


def legs(m, w, d, h, r=0.022, mat=WOOD, inset=0.05):
    for x in (-w / 2 + inset, w / 2 - inset):
        for y in (-d / 2 + inset, d / 2 - inset):
            m.box((x - r, y - r, 0), (x + r, y + r, h), mat, "zZ")


def chair(m, mat=WOOD, seat=None):
    legs(m, 0.42, 0.42, 0.44, 0.018, mat, 0.03)
    m.box((-.21, -.21, .44), (.21, .21, .475), seat or mat)
    for x in (-.18, .18):
        m.box((x - .017, -.215, .47), (x + .017, -.185, .92), mat, "z")
    for z in (.62, .76, .88):
        m.box((-.17, -.21, z), (.17, -.19, z + .055), mat, "xX")


def fallen(m, **k):
    m.at = m.at @ Matrix.Translation((0, 0, .21)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    chair(m, **k)


def stool(m, h=.74, mat=DARK, seat="paint#6e2a26", metal=False):
    if metal:
        m.lathe((0, 0, 0), [(.19, 0), (.19, .02), (.03, .05), (.03, h - .06)], STEEL, 8)
    else:
        legs(m, .36, .36, h - .04, .017, mat, .04)
        m.box((-.15, -.012, .25), (.15, .012, .275), mat, "xX").box((-.012, -.15, .3), (.012, .15, .325), mat, "yY")
    m.cyl((0, 0, h - .06), .175, .06, seat, 10)


def table(m, w=.8, d=.8, h=.75, top=WOOD, leg=IRON, post=True):
    m.box((-w / 2, -d / 2, h - .035), (w / 2, d / 2, h), top)
    if post:
        m.box((-.035, -.035, .03), (.035, .035, h - .035), leg, "zZ")
        m.box((-w * .36, -.035, 0), (w * .36, .035, .03), leg, "z").box((-.035, -d * .36, 0), (.035, d * .36, .031), leg, "z")
    else:
        legs(m, w, d, h - .035, .03, leg, .06)
        m.box((-w / 2 + .05, -d / 2 + .05, h - .12), (w / 2 - .05, d / 2 - .05, h - .035), leg, "zZ")


def round_table(m, r=.4, h=.75, top=WOOD, leg=IRON):
    m.cyl((0, 0, h - .03), r, .03, top, 14).lathe((0, 0, 0), [(.24, 0), (.22, .03), (.035, .07), (.035, h - .03)], leg, 8)


def setting(m, h=.75, w=.5):
    """What people leave on a table."""
    for s in (-1, 1):
        x = s * w * .42 + rng.uniform(-.03, .03)
        k = rng.random()
        if k < .4:
            m.lathe((x, s * .06, h), [(.05, 0), (.11, .018), (.115, .02), (.05, .008), (0, .008)], WHITE, 10)
        elif k < .8:
            m.lathe((x, s * .05, h), [(.03, 0), (.037, .12), (.033, .12), (.028, .01)], rng.choice(["paint#d8c9a0", WHITE, "paint#7a2f22"]), 8)
        else:
            bottle(m, x, s * .04, h)
    m.box((-.05, -.04, h), (.05, .04, h + .09), STEEL).box((.07, -.02, h), (.11, .02, h + .12), "paint#a5261e")


def bottle(m, x, y, z, k=None, h=.29):
    c = k or rng.choice(["paint#3d2412", "paint#1f3b22", "paint#8c5a1d", "paint#c7c2b0", "paint#54201a", "paint#26364a"])
    m.lathe((x, y, z), [(.036, 0), (.037, h * .6), (.013, h * .78), (.013, h)], c, 5)
    m.box((x - .03, y + .031, z + h * .2), (x + .03, y + .04, z + h * .48), rng.choice([CREAM, "paint#c49a3b", BLACK]), "yz")


def booth(m, w=1.25, back=1.15, mat="paint#6b2320", frame=DARK):
    m.box((-w / 2, -.3, 0), (w / 2, .28, .36), frame, "z").box((-w / 2, -.28, .36), (w / 2, .3, .47), mat)
    m.box((-w / 2, -.34, 0), (w / 2, -.26, back), frame, "z")
    n = max(3, round(w / .3))
    for i in range(n):
        a, b = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
        m.box((a + .01, -.27, .48), (b - .01, -.17, back - .06), mat)


def counter(m, w=3.0, d=.6, h=1.05, top="granite#4a4541", face=DARK, panels=True, rail=False):
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h - .05), face, "z").box((-w / 2 - .04, -d / 2 - .04, h - .05), (w / 2 + .04, d / 2 + .1, h), top)
    m.box((-w / 2 + .02, d / 2, 0), (w / 2 - .02, d / 2 + .012, .12), BLACK, "z")
    if panels:
        n = max(1, round(w / .7))
        for i in range(n):
            a, b = -w / 2 + w * i / n + .06, -w / 2 + w * (i + 1) / n - .06
            m.box((a, d / 2, .22), (b, d / 2 + .02, .25), face).box((a, d / 2, h - .2), (b, d / 2 + .02, h - .17), face)
            m.box((a, d / 2, .25), (a + .03, d / 2 + .02, h - .2), face).box((b - .03, d / 2, .25), (b, d / 2 + .02, h - .2), face)
    if rail:
        m.tube([(-w / 2, d / 2 + .17, .2), (w / 2, d / 2 + .17, .2)], .022, BRASS, 6)
        for i in range(round(w / 1.2) + 1):
            x = -w / 2 + .05 + (w - .1) * i / max(1, round(w / 1.2))
            m.box((x - .012, d / 2, .19), (x + .012, d / 2 + .17, .21), BRASS)


def rbox(m, x, y, z, w, d, h, mat, yaw=0.0, tip=0.0, roll=0.0, skip=""):
    """A box standing at x, y, z, turned and tipped, for things people have handled."""
    keep = m.at; t = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Rotation(tip, 4, "X")
    m.at = keep @ t if keep is not None else t
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), mat, skip); m.at = keep
    return m


INKS = [CREAM, "paint#d19a2f", WHITE, "paint#b3402f", "paint#2f4a5f", "paint#dfe3dc", "paint#7a9a5a"]


def package(m, x, y, z, w, d, h, yaw=0.0, tip=0.0, roll=0.0):
    """A printed carton: a body, a band or a picture, and a price dot."""
    c = rng.choice(SPINES + ["paint#a8a294", "paint#46687a", "paint#b07a42"]); rbox(m, x, y, z, w, d, h, c, yaw, tip, roll, "z")
    keep = m.at; t = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Rotation(tip, 4, "X"); m.at = keep @ t if keep is not None else t
    k = rng.randrange(4); f = d / 2 + .003; q = lambda a, b, e, g, mat: m.poly([(e * w, f, b * h), (a * w, f, b * h), (a * w, f, g * h), (e * w, f, g * h)], mat)
    if k == 0:
        q(-.42, .12, .42, .4, rng.choice(INKS)); q(-.3, .55, .1, .8, rng.choice(INKS))
    elif k == 1:
        q(-.5, .62, .5, .86, rng.choice(INKS))
    elif k == 2:
        q(-.38, .1, -.02, .9, rng.choice(INKS)); q(.08, .55, .4, .68, rng.choice(INKS)); q(.08, .38, .32, .46, rng.choice(INKS))
    else:
        m.poly([(.3 * w * math.cos(-TAU * i / 6), f, .5 * h + .32 * h * math.sin(-TAU * i / 6)) for i in range(6)], rng.choice(INKS))
    m.at = keep


def goods(m, kind, w, y0, y1, z, room, loot=.2):
    """Fills one shelf board the way a shop that was gone through looks: gaps, leaning rows, small stacks, some left lying."""
    x, d = -w / 2 + .03, y1 - y0
    if rng.random() < loot * .45:                 # this board was swept bare but for a thing or two
        for _ in range(rng.randint(0, 2)):
            package(m, rng.uniform(-w * .4, w * .4), (y0 + y1) / 2, z, rng.uniform(.12, .24), d * .6, room * rng.uniform(.25, .5), rng.uniform(-1, 1))
        return
    while x < w / 2 - .08:
        if rng.random() < loot * .55:
            x += rng.uniform(.12, .38); continue
        if kind == "books":
            n = rng.randint(4, 11); lean = rng.choice([0, 0, 0, .16, .24, -.14])
            if rng.random() < .16:                # a flat pile
                for i in range(rng.randint(2, 5)):
                    rbox(m, x + .11, y0 + .1 + rng.uniform(-.01, .02), z + .035 * i, .2, min(d, .15), .033, rng.choice(SPINES), rng.uniform(-.25, .25), skip="z")
                x += .26; continue
            for i in range(n):
                t, h = rng.uniform(.018, .055), room * rng.uniform(.52, .92)
                if x + t > w / 2 - .02:
                    break
                k = rng.uniform(0, .025); c = rng.choice(SPINES + ["paint#a8a294", "paint#7b6a4a"])
                if lean and i > n - 4:
                    rbox(m, x + t / 2 + abs(lean) * h * .5, y0 + .1 + k, z, t, min(d, .19), h, c, 0, 0, lean, "zy")
                else:
                    m.box((x, y0 + .01 + k, z), (x + t, y0 + .01 + k + min(d, .19), z + h), c, "zy")
                    if t > .035:
                        m.box((x + .004, y0 + .01 + k + min(d, .19), z + h * .62), (x + t - .004, y0 + .014 + k + min(d, .19), z + h * .74), CREAM, "xXzZy")
                x += t + .001
            x += abs(lean) * .2 + rng.uniform(.0, .06)
        elif kind == "bottles":
            tall = min(room * .9, rng.choice([.24, .29, .31, .33])); c = rng.choice(["paint#3d2412", "paint#1f3b22", "paint#8c5a1d", "paint#c7c2b0", "paint#54201a", "paint#26364a", "paint#b98a3a"])
            for i in range(rng.randint(1, 4)):
                if x > w / 2 - .06:
                    break
                bottle(m, x + .045, y0 + d * rng.uniform(.35, .65), z, c, tall); x += .092
            x += rng.uniform(0, .05)
        elif kind == "boxes":
            t, h = rng.uniform(.13, .36), room * rng.uniform(.3, .92); yaw = rng.gauss(0, .07)
            if x + t > w / 2:
                break
            if h < room * .46:                    # low boxes get piled up
                n = rng.randint(1, 2)
                for i in range(n):
                    package(m, x + t / 2 + rng.uniform(-.02, .02), (y0 + y1) / 2 + rng.uniform(-.03, .04), z + h * i, t, d * rng.uniform(.6, .9), h * .98, yaw + rng.gauss(0, .12))
            elif rng.random() < .1:
                package(m, x + t / 2 + .05, (y0 + y1) / 2, z, t, d * .7, h, yaw, 0, rng.choice([-.22, .22])); x += .1
            else:
                package(m, x + t / 2, (y0 + y1) / 2 + rng.uniform(-.03, .04), z, t, d * rng.uniform(.6, .9), h, yaw)
            x += t + rng.uniform(.004, .05)
        elif kind == "jars":
            r, h, c = rng.uniform(.035, .062), room * rng.uniform(.32, .72), rng.choice(["paint#d8b46a", "paint#9c4a2f", "paint#7d8a4c", CREAM, "paint#5b3a2a", "paint#b9c2bd", "paint#8e2f2a"])
            for i in range(rng.randint(1, 4)):
                if x + 2 * r > w / 2:
                    break
                m.lathe((x + r, y0 + d * rng.uniform(.35, .62), z), [(r, 0), (r, h), (r * .75, h + .03), (0, h + .035)], c, 6); x += r * 2 + .008
            x += rng.uniform(.0, .05)
        elif kind == "cloth":
            t = rng.uniform(.24, .32); c = rng.choice(SPINES); n = rng.randint(1, 7)
            for j in range(n):
                if .04 * j + .045 < room:
                    rbox(m, x + t / 2 + rng.uniform(-.012, .012), (y0 + y1) / 2, z + .038 * j, t * rng.uniform(.9, 1), d * .84, .036, rng.choice([c, c, c, "canvas#8b8a80", "canvas#5d6b73"]), rng.gauss(0, .05), skip="z")
            if rng.random() < .3:                 # one pulled half out
                q = [(x + .03, y1 - .04, z + .02), (x + t - .02, y1 - .02, z + .02), (x + t + .02, y1 + .05, z - .12), (x + .06, y1 + .04, z - .16)]; m.poly(q, c).poly(q[::-1], c)
            x += t + .03
        elif kind == "shoes":
            c = rng.choice(["paint#c9442f", "paint#2f5f9a", "paint#dadada", "paint#3a3a3a", "paint#5fa04a", "paint#d8832b", "planks#6b4a30", "paint#4a3b30"]); yaw = rng.gauss(0, .16)
            for i in range(1 if rng.random() < .22 else 2):
                keep = m.at; t = Matrix.Translation((x + .05 + .1 * i, (y0 + y1) / 2, z)) @ Matrix.Rotation(yaw + rng.gauss(0, .08), 4, "Z"); m.at = keep @ t if keep is not None else t; L = min(d, .29) / 2
                m.box((-.042, -L, 0), (.042, L, .022), WHITE, "z")
                m.grid([[(-.038, -L, .022), (.038, -L, .022), (.034, -L + .02, .1), (-.034, -L + .02, .1)], [(-.036, -L * .1, .022), (.036, -L * .1, .022), (.028, -L * .1, .1), (-.028, -L * .1, .1)], [(-.04, L * .55, .022), (.04, L * .55, .022), (.03, L * .5, .06), (-.03, L * .5, .06)], [(-.026, L - .01, .022), (.026, L - .01, .022), (.02, L - .03, .035), (-.02, L - .03, .035)]], c, True, True)
                m.at = keep
            x += .27
        elif kind == "minis":
            m.lathe((x + .03, y0 + d * rng.uniform(.25, .75), z), [(.022, 0), (.02, .01), (.008, .015), (.016, .045), (.006, .065), (.012, .08), (0, .09)], rng.choice([STEEL, "paint#7b7f86", "paint#8b5a3a", "paint#3f5a6a", "paint#8e2f2a"]), 5); x += rng.uniform(.055, .1)
        else:
            x += .3


def spill(m, kind, w, d, n=5):
    """What came off the shelf, on the floor in front of it."""
    for _ in range(n):
        x, y = rng.uniform(-w / 2, w / 2), d / 2 + rng.uniform(.08, .55)
        if kind == "books":
            t = rng.random() * 6; rbox(m, x, y, .002, .16, .23, rng.uniform(.02, .04), rng.choice(SPINES), t, skip="z")
            if rng.random() < .4:                 # fallen open
                keep = m.at; q = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(t + .4, 4, "Z"); m.at = keep @ q if keep is not None else q
                m.poly([(-.17, -.12, .035), (0, -.12, .012), (0, .12, .012), (-.17, .12, .035)], CREAM).poly([(0, -.12, .012), (.17, -.12, .04), (.17, .12, .04), (0, .12, .012)], CREAM); m.at = keep
        elif kind in ("bottles", "jars"):
            keep = m.at; q = Matrix.Translation((x, y, .037)) @ Matrix.Rotation(rng.random() * 6, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X"); m.at = keep @ q if keep is not None else q; bottle(m, 0, 0, 0, h=.28); m.at = keep
        elif kind == "cloth":
            c = rng.choice(["canvas#6b5a48", "canvas#7d2b28", "canvas#5b6b7a", "canvas#8b8a80"]); m.poly([(x + .24 * math.cos(a) * rng.uniform(.6, 1.1), y + .18 * math.sin(a) * rng.uniform(.6, 1.1), .012 + .02 * rng.random()) for a in (0, .9, 1.8, 2.9, 3.8, 5)], c)
        else:
            package(m, x, y, .002, rng.uniform(.14, .28), rng.uniform(.1, .2), rng.uniform(.06, .2), rng.random() * 6)


def shelf(m, w=1.8, h=2.1, d=.38, boards=5, kind="boxes", mat=WOOD, back=True, fill=.9, foot=.08):
    for x in (-w / 2, w / 2 - .035):
        m.box((x, -d / 2, 0), (x + .035, d / 2, h), mat, "z")
    if back:
        m.box((-w / 2, -d / 2, 0), (w / 2, -d / 2 + .015, h), mat, "xXz")
    gap = (h - foot - .03) / boards
    for i in range(boards + 1):
        z = foot + gap * i
        m.box((-w / 2 + .035, -d / 2, z), (w / 2 - .035, d / 2, z + .028), mat, "xX")
        if i < boards and kind and rng.random() < fill:
            goods(m, kind if isinstance(kind, str) else kind[i % len(kind)], w - .08, -d / 2 + .02, d / 2, z + .029, gap - .05)
    if kind and rng.random() < .55:
        spill(m, kind if isinstance(kind, str) else rng.choice(kind), w * .8, d, rng.randint(2, 5))


def case(m, w=1.6, d=.55, h=1.0, kind="minis", mat=DARK, rows=2):
    """A shop's display case with its front standing open."""
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, .4), mat, "z")
    for x in (-w / 2, w / 2 - .03):
        for y in (-d / 2, d / 2 - .03):
            m.box((x, y, .4), (x + .03, y + .03, h), BRASS, "zZ")
    m.box((-w / 2, -d / 2, h), (w / 2, d / 2, h + .03), mat)
    for i in range(rows):
        z = .41 + i * (h - .42) / rows
        m.box((-w / 2 + .03, -d / 2 + .02, z), (w / 2 - .03, d / 2 - .04, z + .012), "canvas#5a1f24" if i % 2 == 0 else CREAM)
        goods(m, kind, w - .12, -d / 2 + .05, d / 2 - .06, z + .013, (h - .45) / rows)


def desk(m, w=1.5, d=.75, mat="planks#5b3a25", busy=True):
    m.box((-w / 2, -d / 2, .72), (w / 2, d / 2, .76), mat).box((-w / 2 + .05, d / 2 - .06, .25), (w / 2 - .05, d / 2 - .04, .72), mat, "Z")
    for s in (-1, 1):
        x0, x1 = sorted((s * (w / 2 - .02), s * (w / 2 - .42)))
        m.box((x0, -d / 2 + .02, 0), (x1, d / 2 - .02, .72), mat, "zZ")
        for z in (.1, .3, .5):
            m.box((x0 + .02, -d / 2, z), (x1 - .02, -d / 2 + .02, z + .17), mat).box(((x0 + x1) / 2 - .05, -d / 2 - .02, z + .08), ((x0 + x1) / 2 + .05, -d / 2, z + .1), BRASS)
    if busy:
        papers(m, .76, w * .3); monitor(m, w * .22, .08, .76)


def papers(m, z, reach=.3, n=5):
    for _ in range(n):
        x, y, t = rng.uniform(-reach, reach), rng.uniform(-.2, .2), rng.uniform(-.6, .6)
        c, s = math.cos(t), math.sin(t); z += .002
        m.poly([(x + c * a - s * b, y + s * a + c * b, z) for a, b in ((-.105, -.15), (.105, -.15), (.105, .15), (-.105, .15))], rng.choice([WHITE, CREAM]))


def monitor(m, x, y, z):
    """Faces the chair, at -y."""
    m.box((x - .24, y - .012, z + .1), (x + .24, y + .02, z + .4), BLACK).box((x - .225, y - .016, z + .115), (x + .225, y - .012, z + .385), "paint#1a2430")
    m.box((x - .02, y, z), (x + .02, y + .03, z + .12), BLACK).box((x - .1, y - .07, z), (x + .1, y + .08, z + .012), BLACK)
    m.box((x - .2, y - .3, z), (x + .2, y - .17, z + .02), BLACK)


def cabinet(m, w=.46, d=.6, h=1.32, n=4, mat="paint#8c8f86"):
    m.box((-w / 2, -d / 2, 0), (w / 2, d / 2 - .02, h), mat, "z")
    for i in range(n):
        a, b = .04 + (h - .06) * i / n, .02 + (h - .06) * (i + 1) / n
        out = .24 if rng.random() < .14 else 0
        m.box((-w / 2 + .015, d / 2 - .02, a), (w / 2 - .015, d / 2 + out, b), mat).box((-.06, d / 2 + out, b - .09), (.06, d / 2 + out + .02, b - .07), STEEL)


def register(m, z=1.05):
    m.box((-.2, -.2, z), (.2, .2, z + .13), BLACK).box((-.16, -.16, z + .13), (.16, .02, z + .2), BLACK).box((-.13, .04, z + .22), (.13, .06, z + .4), "paint#2c3b44").box((-.02, .02, z + .13), (.02, .05, z + .25), BLACK)


def taps(m, n=8, w=2.2, z=1.05):
    m.box((-w / 2, -.12, z), (w / 2, .1, z + .02), STEEL).box((-w / 2, -.05, z + .34), (w / 2, .05, z + .42), STEEL)
    for x in (-w / 2 + .1, w / 2 - .1):
        m.cyl((x, 0, z), .04, .35, STEEL, 8)
    for i in range(n):
        x = -w / 2 + .15 + (w - .3) * i / (n - 1)
        m.box((x - .012, .05, z + .28), (x + .012, .1, z + .37), BRASS)
        m.lathe((x, .02, z + .42), [(.016, 0), (.028, .12), (.03, .2), (.018, .24), (0, .245)], rng.choice(["paint#b3312a", "paint#d8a52b", "paint#2f5c86", "paint#3e7a45", CREAM, BLACK, "paint#c96b2a"]), 7)


def backbar(m, w=3.6, h=2.35):
    m.box((-w / 2, -.25, 0), (w / 2, .25, .92), DARK, "z").box((-w / 2 - .03, -.27, .92), (w / 2 + .03, .3, .97), "granite#3a3532")
    m.box((-w / 2, -.25, .97), (w / 2, -.22, h), "paint#5c6468", "z")
    n = max(2, round(w / 1.2))
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        m.box((x - .05, -.24, .97), (x + .05, .06, h), DARK, "zZ")
    m.box((-w / 2 - .1, -.26, h), (w / 2 + .1, .14, h + .16), DARK)
    for z in (.97, 1.4, 1.8):
        if z > 1:
            m.box((-w / 2, -.22, z - .03), (w / 2, .04, z), DARK)
        for i in range(n):
            m2 = -w / 2 + w * (i + .5) / n
            x = m2 - w / n / 2 + .12
            while x < m2 + w / n / 2 - .1:
                bottle(m, x, -.09, z, h=.29); x += .105


def keg(m, n=1):
    for i in range(n):
        m.lathe((0, 0, i * .6), [(.17, 0), (.2, .03), (.2, .18), (.205, .2), (.205, .38), (.2, .4), (.2, .55), (.17, .59), (0, .58)], STEEL, 10)


def barrel(m, r=.3, h=.88, mat="planks#74512f", full=None):
    m.lathe((0, 0, 0), [(r * .82, 0), (r * .95, h * .2), (r, h * .5), (r * .95, h * .8), (r * .82, h)], mat, 12)
    for z in (.1, .3, .7, .9):
        k = r * (1.012 - .72 * (z - .5) ** 2)
        m.lathe((0, 0, h * z - .02), [(k, 0), (k + .006, 0), (k + .006, .04), (k, .04)], IRON, 12)
    m.poly([(r * .82 * math.cos(TAU * i / 12), r * .82 * math.sin(TAU * i / 12), h - .03) for i in range(12)], full or mat)


def crate(m, w=.6, d=.45, h=.4, mat="planks#8a6a45", fill=None):
    m.box((-w / 2 + .02, -d / 2 + .02, .02), (w / 2 - .02, d / 2 - .02, h - (.1 if fill else .0)), fill or mat, "z")
    for z in (0, h * .36, h * .72):
        for y in (-d / 2, d / 2 - .02):
            m.box((-w / 2, y, z), (w / 2, y + .02, z + h * .26), mat)
        for x in (-w / 2, w / 2 - .02):
            m.box((x, -d / 2 + .02, z), (x + .02, d / 2 - .02, z + h * .26), mat, "yY")


def sack(m, mat="canvas#a8946c", n=1):
    for i in range(n):
        x, y, z = rng.uniform(-.1, .1), rng.uniform(-.1, .1), .24 * i
        m.lathe((x, y, z), [(.2, 0), (.29, .07), (.29, .17), (.18, .27), (.07, .3), (.09, .36), (0, .35)], mat, 9, squash=.72)


def frond(m, a, r, z0, z1, wide, mat, n=4, droop=.35):
    """One arching leaf with a fold down its middle."""
    c, s = math.cos(a), math.sin(a); pts = []
    for i in range(n + 1):
        t = i / n; out = r * t; z = z0 + (z1 - z0) * (1 - (1 - t) ** 2) - droop * t * t * (z1 - z0); w = wide * math.sin(math.pi * min(1, t * .93 + .07)) ** .7; pts.append((out, z, w))
    for (o0, h0, w0), (o1, h1, w1) in zip(pts, pts[1:]):
        for k in (-1, 1):
            q = [(c * o0, s * o0, h0 - .0), (c * o0 - s * w0 * k, s * o0 + c * w0 * k, h0 + w0 * .35), (c * o1 - s * w1 * k, s * o1 + c * w1 * k, h1 + w1 * .35), (c * o1, s * o1, h1)]; m.poly(q, mat).poly(q[::-1], mat)


def plant(m, h=1.2, pot="clayTile#a5654a", leaf="paint#40603a", n=11):
    m.lathe((0, 0, 0), [(.12, 0), (.18, .3), (.2, .3), (.2, .34), (.16, .34), (0, .32)], pot, 9)
    for i in range(n):
        frond(m, i * 2.4 + rng.uniform(-.2, .2), rng.uniform(.3, .52) * min(1.2, h), .31, rng.uniform(.62, 1.02) * h, .055, rng.choice([leaf, "paint#4f6e40", "paint#35522f"]), 3)


def picture(m, w=.5, h=.4, z=1.5, art=None, frame=DARK, tilt=0.0):
    """Framed, on a wall behind it, at y = 0: a landscape, a portrait, a poster or a certificate. Some hang crooked."""
    keep = m.at; t = Matrix.Translation((0, 0, z + h / 2)) @ Matrix.Rotation(tilt or (rng.gauss(0, .06) if rng.random() < .4 else 0), 4, "Y"); m.at = keep @ t if keep is not None else t; W, H = w / 2, h / 2
    m.box((-W, 0, -H), (W, .025, H), frame, "y"); f = lambda a, b, c, d, mat, y=.027: m.poly([(c, y, b), (a, y, b), (a, y, d), (c, y, d)], mat)
    f(-W + .03, -H + .03, W - .03, H - .03, CREAM); k = rng.randrange(4); W -= .07; H -= .07
    if k == 0:                                    # hills under a sky
        f(-W, -H, W, H, rng.choice(["paint#a9bcc4", "paint#d3b78a", "paint#8fa3b3"]), .028)
        for i, c in enumerate(rng.choice([("paint#7d8a78", "paint#5d6a4c", "paint#7a6a45"), ("paint#8a7a6a", "paint#6b5540", "paint#4a5a3a")])):
            top = [(W - 2 * W * j / 6, .029 + i * .001, H * (.25 - .38 * i) + H * .22 * math.sin(j * 1.7 + i * 2 + w * 9)) for j in range(7)]; m.poly(top + [(-W, .029 + i * .001, -H), (W, .029 + i * .001, -H)][::1], c)
    elif k == 1:                                  # somebody's grandfather
        f(-W, -H, W, H, rng.choice(["paint#5a4a3a", "paint#46525a", "paint#6a5a48"]), .028); r = min(W, H) * .34
        m.poly([(r * 1.9 * math.cos(-TAU * i / 12), .029, -H * .95 + r * 1.7 * abs(math.sin(-TAU * i / 12))) for i in range(6, 13)][::-1] if False else [(W * .8, .029, -H), (-W * .8, .029, -H), (-W * .5, .029, -H * .2), (W * .5, .029, -H * .2)], "paint#2b2826"); m.poly([(r * .8 * math.cos(-TAU * i / 10), .03, H * .22 + r * math.sin(-TAU * i / 10)) for i in range(10)], rng.choice(["paint#c39a7a", "paint#a87a5a", "paint#d0b090"])); m.poly([(r * .9 * math.cos(-math.pi * i / 6), .031, H * .22 + r * (.35 + .8 * math.sin(math.pi * i / 6))) for i in range(7)][::1], "paint#3a2c22")
    elif k == 2:                                  # a poster with a block of type
        f(-W, -H, W, H, rng.choice(["paint#b3402f", "paint#2f4a5f", "paint#d8b46a", "paint#4a5a44"]), .028); f(-W * .7, H * .35, W * .7, H * .75, CREAM, .029); f(-W * .5, -H * .7, W * .5, H * .1, rng.choice(INKS), .029); f(-W * .6, -H * .9, W * .3, -H * .8, CREAM, .029)
    else:                                         # a certificate
        f(-W, -H, W, H, "paint#ece6d2", .028)
        for i in range(5):
            f(-W * (.7 - .1 * (i % 3)), H * (.62 - .26 * i) - .006, W * (.7 - .1 * (i % 3)), H * (.62 - .26 * i) + .006, "paint#5a5248", .029)
        m.poly([(W * .55 + .03 * math.cos(-TAU * i / 8), .029, -H * .6 + .03 * math.sin(-TAU * i / 8)) for i in range(8)], "paint#a8842f")
    m.at = keep


def sheet(m, w=.45, h=.6, z=1.5, back=WHITE, ink=(BLACK, RED), n=7):
    """A poster or a page of tattoo flash: small shapes on paper."""
    m.box((-w / 2, 0, z), (w / 2, .008, z + h), back, "y")
    for i in range(n):
        x, y, r = rng.uniform(-w * .33, w * .33), z + h * rng.uniform(.18, .84), rng.uniform(.03, .065)
        k, a = rng.choice([3, 4, 5, 7]), rng.random() * 6
        m.poly([(x + r * rng.uniform(.55, 1) * math.cos(a - TAU * j / k), .011, y + r * math.sin(a - TAU * j / k)) for j in range(k)], rng.choice(ink))


def clock(m, z=2.3, r=.2):
    ring = lambda q, y: [(q * math.cos(-TAU * i / 16), y, z + q * math.sin(-TAU * i / 16)) for i in range(16)]
    m.poly(ring(r, .04), BLACK).poly(ring(r * .88, .045), WHITE)
    m.box((-.008, .046, z), (.008, .05, z + r * .7), BLACK).box((0, .046, z - .008), (r * .5, .05, z + .008), BLACK)


def mirror(m, w=.9, h=1.1, z=.95, frame=DARK):
    """The silvering is a smooth dark pane here; square.mjs lays the captured room over it."""
    m.box((-w / 2, 0, z), (w / 2, .04, z + h), frame, "y")
    for i in range(3):                            # a soft fade from the lit ceiling down, for when nobody lays anything over it
        a, b = z + .05 + (h - .1) * i / 3, z + .05 + (h - .1) * (i + 1) / 3; m.poly([(w / 2 - .05, .043, a), (-w / 2 + .05, .043, a), (-w / 2 + .05, .043, b), (w / 2 - .05, .043, b)], ("paint#5a625f@0.0", "paint#727b77@0.0", "paint#8a938e@0.0")[i])


def barber_chair(m, mat="paint#7a201d"):
    m.lathe((0, 0, 0), [(.33, 0), (.33, .04), (.1, .08), (.09, .38), (.16, .42)], STEEL, 12)
    m.box((-.27, -.26, .42), (.27, .28, .58), mat).box((-.26, -.36, .56), (.26, -.24, 1.12), mat).box((-.13, -.36, 1.14), (.13, -.27, 1.34), mat)
    for s in (-1, 1):
        x0, x1 = sorted((s * .27, s * .35))
        m.box((x0, -.28, .68), (x1, .2, .74), mat).box((s * .31 - .015, .1, .5), (s * .31 + .015, .14, .68), STEEL).box((s * .31 - .015, -.26, .5), (s * .31 + .015, -.22, .68), STEEL)
    m.box((-.2, .3, .3), (.2, .36, .34), STEEL).box((-.19, .34, .1), (.19, .5, .14), STEEL).box((-.02, .27, .1), (.02, .36, .45), STEEL)


def tattoo_bed(m):
    m.box((-.32, -.9, .55), (.32, .35, .66), BLACK).box((-.05, -.5, .05), (.05, .1, .55), STEEL).box((-.3, -.55, 0), (.3, .15, .05), STEEL)
    m.at = m.at @ Matrix.Translation((0, .35, .6)) @ Matrix.Rotation(.75, 4, "X")
    m.box((-.32, 0, -.05), (.32, .72, .06), BLACK)


def trolley(m, h=.82):
    for z in (.18, .5, h - .02):
        m.box((-.25, -.18, z), (.25, .18, z + .02), STEEL)
    legs(m, .5, .36, h, .01, STEEL, .012)
    for i in range(7):
        m.lathe((-.2 + .065 * i, rng.uniform(-.08, .08), h), [(.02, 0), (.02, .06), (.008, .08), (.008, .1)], rng.choice([BLACK, RED, NAVY, GREEN, "paint#d9a22a"]), 6)


def sofa(m, w=1.9, mat="canvas#6b4a35"):
    m.box((-w / 2, -.42, .1), (w / 2, .4, .42), mat).box((-w / 2, -.44, .1), (w / 2, -.2, .86), mat)
    for s in (-1, 1):
        x0, x1 = sorted((s * w / 2, s * (w / 2 - .2)))
        m.box((x0, -.42, .1), (x1, .42, .63), mat)
    n = 3 if w > 1.5 else 1
    for i in range(n):
        a, b = -w / 2 + .21 + (w - .42) * i / n, -w / 2 + .21 + (w - .42) * (i + 1) / n
        m.box((a + .01, -.2, .42), (b - .01, .42, .55), mat).box((a + .01, -.22, .55), (b - .01, -.06, .9), mat)


def rug(m, w=2.4, d=1.6, mat="carpet#7a2f2a", edge="carpet#c9b083"):
    m.poly([(-w / 2, -d / 2, .008), (w / 2, -d / 2, .008), (w / 2, d / 2, .008), (-w / 2, d / 2, .008)], edge)
    m.poly([(-w / 2 + .12, -d / 2 + .12, .012), (w / 2 - .12, -d / 2 + .12, .012), (w / 2 - .12, d / 2 - .12, .012), (-w / 2 + .12, d / 2 - .12, .012)], mat)


def stove(m, w=1.5, pots=True):
    m.box((-w / 2, -.4, .1), (w / 2, .36, .9), STEEL).box((-w / 2, -.42, .9), (w / 2, -.36, 1.3), STEEL).box((-w / 2 - .01, -.38, .9), (w / 2 + .01, .4, .93), BLACK)
    n = round(w / .75)
    for i in range(n):
        a, b = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
        m.box((a + .04, .36, .2), (b - .04, .39, .68), STEEL).box((a + .1, .4, .64), (b - .1, .43, .67), BLACK)
        for k in range(3):
            m.cyl((a + (b - a) * (k + 1) / 4, .4, .8), .025, .035, BLACK, 6)
        if pots:
            pot(m, (a + b) / 2 - .16, .15, .93); pot(m, (a + b) / 2 + .17, -.12, .93, .15, .24)


def pot(m, x, y, z, r=.12, h=.13, mat=STEEL):
    m.lathe((x, y, z), [(r, 0), (r, h), (r * .93, h), (r * .93, .02), (0, .02)], mat, 10).box((x + r, y - .015, z + h * .75), (x + r + .18, y + .015, z + h * .85), BLACK)


def hood(m, w=3.0, z=1.95):
    a, b = [(-w / 2, -.5), (w / 2, -.5), (w / 2, .5), (-w / 2, .5)], [(-w / 2, -.5), (w / 2, -.5), (w / 2, .1), (-w / 2, .1)]
    m.grid([[(x, y, z) for x, y in a], [(x, y, z + .18) for x, y in a], [(x, y, z + .62) for x, y in b]], STEEL, True, False)
    m.box((-.25, -.45, z + .6), (.25, .05, z + 1.4), STEEL, "zZ")


def fridge(m, w=1.3, h=2.0, mat=STEEL):
    m.box((-w / 2, -.4, .12), (w / 2, .34, h), mat).box((-w / 2, -.38, 0), (w / 2, .3, .12), BLACK, "z")
    n = 1 if w < .9 else 2
    for i in range(n):
        a, b = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
        m.box((a + .02, .34, .2), (b - .02, .39, h - .06), mat).box((b - .1, .4, .9), (b - .07, .45, 1.35), BLACK)


def prep(m, w=1.8, d=.7, load="food"):
    m.box((-w / 2, -d / 2, .86), (w / 2, d / 2, .9), STEEL).box((-w / 2 + .05, -d / 2 + .05, .2), (w / 2 - .05, d / 2 - .05, .23), STEEL)
    legs(m, w, d, .87, .02, STEEL, .05)
    if load:
        m.box((-w * .3, -.18, .9), (-w * .3 + .45, .14, .925), "planks#b08a5c").box((-w * .3 + .28, -.02, .925), (-w * .3 + .6, .02, .935), STEEL)
        for i in range(5):
            m.lathe((w * .1 + .09 * i, rng.uniform(-.15, .15), .9), [(.03, 0), (.05, .03), (.045, .07), (0, .085)], rng.choice(["paint#a8322a", "paint#c98a3c", "paint#6c7f3a"]), 7)
        pot(m, w * .34, .05, .23, .17, .28); pot(m, -w * .2, 0, .23, .2, .2)


def sink(m, w=1.2):
    m.box((-w / 2, -.32, .55), (w / 2, .3, .88), STEEL, "Z").box((-w / 2 + .05, -.27, .62), (w / 2 - .05, .25, .63), STEEL)
    for a, b in (((-w / 2, -.32), (w / 2, -.27)), ((-w / 2, .25), (w / 2, .3)), ((-w / 2, -.27), (-w / 2 + .05, .25)), ((w / 2 - .05, -.27), (w / 2, .25)), ((-.025, -.27), (.025, .25))):
        m.box((*a, .86), (*b, .9), STEEL)
    legs(m, w, .6, .56, .02, STEEL)
    m.tube([(0, -.28, .9), (0, -.28, 1.25), (0, -.18, 1.32), (0, -.06, 1.24)], .014, STEEL, 6)


def espresso(m, z=1.05):
    m.box((-.4, -.26, z + .06), (.4, .16, z + .46), STEEL).box((-.42, -.28, z + .46), (.42, .2, z + .5), "paint#8e2a24").box((-.38, .1, z), (.38, .3, z + .04), BLACK)
    for x in (-.2, .15):
        m.cyl((x, .22, z + .25), .035, .06, BLACK, 8).box((x - .015, .24, z + .24), (x + .015, .4, z + .27), DARK)
    for i in range(6):
        m.lathe((-.34 + .13 * i, -.1, z + .5), [(.028, 0), (.042, .07), (.038, .07), (.02, .01)], WHITE, 8)


def grinder(m, z=1.05):
    m.box((-.09, -.13, z), (.09, .13, z + .3), BLACK).lathe((0, 0, z + .3), [(.05, 0), (.1, .22), (.1, .26), (0, .27)], "paint#5b3a22", 8)


def bicycle(m, mat="paint#b5372b"):
    r = .34
    for y in (-.52, .52):
        ring = [(0, y + r * math.cos(TAU * i / 20), r + r * math.sin(TAU * i / 20)) for i in range(21)]
        m.tube(ring, .018, BLACK, 4)
        for i in range(6):
            a = math.pi * i / 6
            m.poly([(.002, y - r * math.cos(a), r - r * math.sin(a)), (.002, y + r * math.cos(a), r + r * math.sin(a)), (-.002, y + r * math.cos(a), r + r * math.sin(a) + .006), (-.002, y - r * math.cos(a), r - r * math.sin(a) + .006)], STEEL)
    for a, b in (((0, -.52, r), (0, -.07, .3)), ((0, -.07, .3), (0, -.2, .82)), ((0, -.52, r), (0, -.17, .75)), ((0, -.17, .75), (0, .38, .8)), ((0, -.07, .3), (0, .36, .72)), ((0, .52, r), (0, .36, .92))):
        m.tube([a, b], .016, mat, 5)
    m.box((-.06, -.32, .84), (.06, -.08, .88), BLACK).tube([(-.23, .32, .96), (0, .37, .94), (.23, .32, .96)], .013, BLACK, 5)


def guitar(m, z=0.0, mat="planks#a3622e"):
    out = [(.0, .0), (.15, .03), (.19, .15), (.12, .27), (.14, .36), (.1, .44), (0, .46), (-.1, .44), (-.14, .36), (-.12, .27), (-.19, .15), (-.15, .03)]
    m.extrude([(x, z + h) for x, h in out], .0, .07, mat)
    m.box((-.025, .05, z + .44), (.025, .085, z + .95), DARK).box((-.04, .04, z + .95), (.04, .07, z + 1.1), DARK).box((-.045, .07, z + .22), (.045, .073, z + .3), BLACK)


def drums(m):
    m.at = m.at @ Matrix.Rotation(math.pi / 2, 4, "X")
    m.lathe((0, .3, -.22), [(.3, 0), (.3, .44)], "paint#7a1f22", 16).poly([(.29 * math.cos(-TAU * i / 16), .3 + .29 * math.sin(-TAU * i / 16), -.22) for i in range(16)], CREAM)
    m.at = m.at @ Matrix.Rotation(-math.pi / 2, 4, "X")
    for x, y, z, r, h in ((-.24, -.1, .62, .16, .2), (.2, -.1, .62, .17, .22), (.55, -.45, .32, .21, .38), (-.5, -.42, .52, .18, .15)):
        m.cyl((x, y, z), r, h, "paint#7a1f22", 12)
        m.poly([(x + r * .95 * math.cos(TAU * i / 12), y + r * .95 * math.sin(TAU * i / 12), z + h + .004) for i in range(12)], CREAM).box((x - .01, y - .01, 0), (x + .01, y + .01, z), STEEL, "zZ")
    for x, y, z, r in ((-.72, -.12, 1.02, .2), (.7, -.02, 1.1, .24), (-.85, -.4, .85, .17)):
        m.lathe((x, y, z), [(r, 0), (r * .3, .025), (0, .04)], BRASS, 14).box((x - .009, y - .009, 0), (x + .009, y + .009, z), STEEL, "zZ")


def amp(m, w=.65, h=.6):
    m.box((-w / 2, -.15, 0), (w / 2, .13, h), BLACK).box((-w / 2 + .04, .13, .05), (w / 2 - .04, .14, h - .14), "canvas#4a4438").box((-w / 2 + .04, .13, h - .11), (w / 2 - .04, .142, h - .03), STEEL)


def speaker(m, h=1.3):
    m.box((-.27, -.25, 0), (.27, .22, h), BLACK)
    for z, r in ((h * .32, .2), (h * .78, .1)):
        m.at, keep = m.at @ Matrix.Translation((0, .222, z)) @ Matrix.Rotation(-math.pi / 2, 4, "X"), m.at
        m.lathe((0, 0, 0), [(r, 0), (r * .92, .012), (r * .3, -.02), (0, -.01)], "paint#3a3a3a", 14)
        m.at = keep


def mic(m):
    m.lathe((0, 0, 0), [(.14, 0), (.13, .02), (.012, .03), (.012, 1.35)], BLACK, 8).tube([(0, 0, 1.35), (0, .22, 1.52)], .01, BLACK, 5).lathe((0, .24, 1.5), [(.0, 0), (.022, .02), (.03, .07), (0, .1)], STEEL, 8)


def rack(m, w=1.5, h=1.55, n=16, kind="cloth"):
    """Clothes on a rail."""
    for x in (-w / 2, w / 2):
        m.box((x - .015, -.015, 0), (x + .015, .015, h), IRON, "z").box((x - .015, -.25, 0), (x + .015, .25, .03), IRON)
    m.tube([(-w / 2, 0, h), (w / 2, 0, h)], .015, IRON, 5)
    for i in range(n):
        x = -w / 2 + .1 + (w - .2) * i / (n - 1); c = rng.choice(["canvas#5b6b4a", "canvas#8a6a48", "canvas#37455a", "canvas#7a2b26", "canvas#b9ab8b", "canvas#3a3a38"]); z = rng.uniform(.62, .8)
        m.box((x - .02, -.21, h - z), (x + .02, .21, h - .1), c)


def rifles(m, w=1.8, n=7, z=.55):
    """A gun wall: long arms upright in a rack, at y = 0."""
    m.box((-w / 2, 0, z - .15), (w / 2, .03, z + 1.3), DARK, "y").box((-w / 2, .03, z - .1), (w / 2, .17, z - .04), WOOD).box((-w / 2, .03, z + .82), (w / 2, .13, z + .88), WOOD)
    for i in range(n):
        x = -w / 2 + .14 + (w - .28) * i / max(1, n - 1)
        if rng.random() < .22:
            continue
        m.extrude([(x - .02, z - .03), (x + .02, z - .03), (x + .022, z + .32), (x + .014, z + .58), (x - .014, z + .58), (x - .02, z + .32)], .05, .11, rng.choice([WOOD, DARK, BLACK]))
        m.box((x - .01, .06, z + .5), (x + .01, .085, z + 1.13), IRON, "z").box((x - .014, .085, z + .42), (x + .014, .12, z + .64), IRON)


def file_boxes(m, n=3):
    for i in range(n):
        m.box((-.2, -.16, .27 * i), (.2, .16, .27 * i + .25), "paint#b89a6b").box((-.21, -.17, .27 * i + .2), (.21, .17, .27 * i + .26), CREAM)


def pew(m, w=2.4, mat="planks#5e3d26"):
    m.box((-w / 2, -.2, .41), (w / 2, .22, .46), mat)
    m.poly([(-w / 2, .0 - .2, .46), (w / 2, -.2, .46), (w / 2, -.3, .95), (-w / 2, -.3, .95)], mat).poly([(w / 2, -.23, .4), (-w / 2, -.23, .4), (-w / 2, -.33, .95), (w / 2, -.33, .95)], mat)
    m.box((-w / 2, -.35, .93), (w / 2, -.28, .98), mat)
    for x in (-w / 2, 0, w / 2):
        m.extrude([(-.0 + x - .03, 0), (x + .03, 0), (x + .03, .42), (x - .03, .42)], -.3, .2, mat)
    for x in (-w / 2 - .03, w / 2 - .03):
        m.box((x, -.34, .4), (x + .06, .22, .66), mat)


def ac(m, w=1.8, d=1.2, h=1.1):
    m.box((-w / 2, -d / 2, .14), (w / 2, d / 2, h), "seamMetal#b5b6b0").box((-w / 2, -d / 2, 0), (-w / 2 + .1, d / 2, .14), IRON).box((w / 2 - .1, -d / 2, 0), (w / 2, d / 2, .14), IRON)
    m.lathe((w * .22, 0, h), [(d * .36, 0), (d * .36, .06), (d * .33, .06), (d * .3, .01), (0, .01)], IRON, 9)
    for i in range(4):
        m.box((-w * .42, d / 2, .25 + i * .17), (w * .1, d / 2 + .02, .35 + i * .17), "seamMetal#8d8e89", "xXy")


def duct(m, a, b, r=.18, mat="seamMetal#a9aaa4"):
    m.tube([a, b], r, mat, 10)


def bin_(m, mat="paint#27457a"):
    m.lathe((0, 0, .06), [(.27, 0), (.27, .82), (.3, .84), (.3, .9), (.2, .98), (.12, .98)], mat, 14)
    for i in range(14):
        a = TAU * i / 14
        m.box((.275 * math.cos(a) - .012, .275 * math.sin(a) - .012, 0), (.275 * math.cos(a) + .012, .275 * math.sin(a) + .012, .86), mat, "zZ")


def bench(m, w=1.8, mat=WOOD, iron="paint#1e2622"):
    for i in range(5):
        m.box((-w / 2, -.2 + .095 * i, .43), (w / 2, -.125 + .095 * i, .465), mat)
    for i in range(4):
        y = -.23 - .03 * i
        m.box((-w / 2, y - .02, .53 + .1 * i), (w / 2, y + .012, .605 + .1 * i), mat)
    for x in (-w / 2 + .12, w / 2 - .18):
        m.box((x, -.2, 0), (x + .06, -.14, .43), iron).box((x, .2, 0), (x + .06, .26, .43), iron).box((x, -.2, .39), (x + .06, .26, .43), iron).box((x, -.36, .43), (x + .05, -.27, .95), iron).box((x, -.26, .62), (x + .05, .26, .66), iron)


def lamp_post(m, h=3.5, mat="paint#20302a"):
    """The square's acorn lamps."""
    m.lathe((0, 0, 0), [(.2, 0), (.2, .12), (.15, .16), (.13, .5), (.16, .55), (.09, .62), (.065, .75), (.05, h - .5), (.08, h - .46), (.05, h - .4), (.13, h - .28), (.13, h - .22), (0, h - .22)], mat, 10)


def hydrant(m):
    m.lathe((0, 0, 0), [(.15, 0), (.15, .05), (.1, .06), (.1, .45), (.13, .47), (.13, .52), (.1, .56), (.07, .66), (.025, .69), (.025, .74), (0, .74)], "paint#a32620", 10)
    for s in (-1, 1):
        m.box((min(s * .1, s * .19), -.05, .33), (max(s * .1, s * .19), .05, .43), "paint#a32620")
    m.box((-.06, .1, .3), (.06, .17, .42), "paint#a32620")


def planter(m, w=1.6, d=.6, h=.5, mat="brickRed#93503c", shrub="paint#4c5f38"):
    m.box((-w / 2, -d / 2, -.3), (w / 2, d / 2, h), mat, "zZ").box((-w / 2 - .02, -d / 2 - .02, h), (w / 2 + .02, d / 2 + .02, h + .06), "ashlar#b9ae98")
    for i in range(round(w * d * 13)):
        x, y, r = rng.uniform(-w / 2 + .1, w / 2 - .1), rng.uniform(-d / 2 + .08, d / 2 - .08), rng.uniform(.15, .27)
        a = rng.random() * 6
        for k in range(3):
            b = a + k * 1.05
            q = [(x - r * math.cos(b), y - r * math.sin(b), h + .05), (x + r * math.cos(b), y + r * math.sin(b), h + .05), (x + r * .7 * math.cos(b), y + r * .7 * math.sin(b), h + .1 + r * 1.6), (x - r * .6 * math.cos(b), y - r * .6 * math.sin(b), h + .06 + r * 1.9)]
            m.poly(q, shrub).poly(q[::-1], shrub)


# ---- what the army brought
def brazier(m):
    for i in range(3):
        a = TAU * i / 3
        m.tube([(.34 * math.cos(a), .34 * math.sin(a), 0), (.2 * math.cos(a + .3), .2 * math.sin(a + .3), .85)], .018, IRON, 5)
    m.lathe((0, 0, .55), [(.12, 0), (.28, .12), (.33, .34), (.35, .34), (.3, .1), (.14, -.02)], "rust#5a4636", 12)
    for i in range(7):
        a = i * 2.2
        m.tube([(.22 * math.cos(a), .22 * math.sin(a), .72), (-.2 * math.cos(a + .5), -.2 * math.sin(a + .5), .98)], .032, "charred#2a2420", 5)


def spears(m, n=6):
    for y in (-.25, .25):
        m.box((-.7, y - .03, .8), (.7, y + .03, .86), WOOD)
    for x in (-.68, .68):
        m.box((x - .03, -.28, 0), (x + .03, -.22, .86), WOOD).box((x - .03, .22, 0), (x + .03, .28, .86), WOOD)
    for i in range(n):
        x = -.55 + 1.1 * i / (n - 1)
        m.tube([(x, -.32, 0), (x + rng.uniform(-.05, .05), .3, 2.1)], .016, WOOD, 5).lathe((x, .31, 2.08), [(.02, 0), (.035, .05), (0, .26)], STEEL, 4)


def stall(m, w=2.6, d=1.8, cloth="canvas#7d2b28", stripe="canvas#d6c79f", load=("jars", "boxes", "cloth")):
    for x in (-w / 2, w / 2):
        for y, h in ((-d / 2, 2.5), (d / 2, 2.15)):
            m.box((x - .035, y - .035, 0), (x + .035, y + .035, h), WOOD, "zZ")
    n = 8
    for i in range(n):
        a, b = -w / 2 - .15 + (w + .3) * i / n, -w / 2 - .15 + (w + .3) * (i + 1) / n
        c = cloth if i % 2 else stripe
        rows = [[(a, -d / 2 - .1, 2.55), (b, -d / 2 - .1, 2.55)], [(a, 0, 2.3), (b, 0, 2.3)], [(a, d / 2 + .25, 2.14), (b, d / 2 + .25, 2.14)], [(a, d / 2 + .27, 1.92), (b, d / 2 + .27, 1.92)]]
        for p, q in zip(rows, rows[1:]):
            quad = [p[0], p[1], q[1], q[0]]
            m.poly(quad[::-1] if quad[0][2] > quad[3][2] + .3 else quad[::-1], c).poly(quad, c)
    m.box((-w / 2, -.1, .82), (w / 2, d / 2 - .02, .87), "planks#8a6a45")
    for x in (-w / 2 + .15, 0, w / 2 - .15):
        m.box((x - .04, .0, 0), (x + .04, .08, .82), WOOD, "zZ").box((x - .04, d / 2 - .15, 0), (x + .04, d / 2 - .07, .82), WOOD, "zZ")
    m.box((-w / 2, d / 2 - .06, .25), (w / 2, d / 2 - .03, .8), cloth)
    for i, k in enumerate(load):
        keep, m.at = m.at, m.at @ Matrix.Translation((-w / 3 + w / 3 * i, 0, 0))
        goods(m, k, w / 3 - .1, .05, d / 2 - .1, .871, .34)
        m.at = keep


def hurdle(m, w=2.4, h=1.15):
    """Barricade section: sharpened stakes over looted timber."""
    for z in (.3, .75):
        m.box((-w / 2, -.05, z), (w / 2, .05, z + .14), "planks#6e4e31")
    n = round(w / .3)
    for i in range(n):
        x = -w / 2 + .12 + (w - .24) * i / (n - 1)
        m.tube([(x, -.55, 0), (x + rng.uniform(-.06, .06), .5, h + rng.uniform(-.1, .2))], .045, "planks#8b6b48", 5).lathe((x, .5, h), [(.045, 0), (.0, .2)], "planks#b99a6c", 5)


def anvil(m):
    m.cyl((0, 0, 0), .24, .5, "planks#5b4230", 9)
    m.box((-.15, -.09, .5), (.15, .09, .56), IRON).box((-.09, -.06, .56), (.09, .06, .66), IRON).box((-.2, -.075, .66), (.18, .075, .77), IRON).lathe((.18, 0, .715), [(.05, 0)] * 2, IRON, 4)
    m.poly([(.18, -.06, .77), (.42, 0, .75), (.18, .06, .77)], IRON).poly([(.18, .06, .77), (.42, 0, .75), (.18, 0, .68)], IRON).poly([(.42, 0, .75), (.18, -.06, .77), (.18, 0, .68)], IRON)
