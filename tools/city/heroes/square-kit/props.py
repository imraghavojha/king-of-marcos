"""What stands on the pavements of the square, and what hangs in its upper windows."""
import json
import math
from pathlib import Path

from furnish import BRASS, CREAM, IRON, STEEL, TAU, WHITE, rbox, rng
from vec import Matrix

GREEN = "paint#1f3a2f@0.35"                       # the city's lamp and rail colour
LEAVES = ["paint#4d6338@0.1", "paint#5f7443@0.1", "paint#3f5531@0.1", "paint#6f7d4a@0.1"]
SAGE = ["paint#7f8c74@0.1", "paint#8d987f@0.1", "paint#6b7963@0.1"]
STRAW = ["paint#a39460@0.1", "paint#b5a572@0.1", "paint#8a8150@0.1", "paint#7f8450@0.1"]
BRICK, CAP = "brickRed#9a5a42@0.45", "brickRed#8a4c38@0.4"


def shrub(m, x, y, z, r=.4, h=.6, n=110, tones=LEAVES, bloom=None):
    """A rounded evergreen: a dark heart and leaves standing off it, each folded along its rib."""
    m.lathe((x, y, z), [(r * .45, 0), (r * .8, h * .3), (r * .78, h * .62), (r * .4, h * .88), (0, h * .92)], "paint#2c3a24@0.2", 7)
    for i in range(n):
        u, a = rng.random(), i * 2.39996; v = .1 + .9 * u; s = math.sqrt(max(0, 1 - (2 * v - 1.05) ** 2)); R = r * (.72 + .34 * rng.random()) * max(.35, s); cx, cy, cz = x + R * math.cos(a), y + R * math.sin(a), z + h * v
        t = a + rng.uniform(-.9, .9); L = rng.uniform(.1, .17) * (1 + r); w = L * .42; up = rng.uniform(.1, .75) * L
        d, e = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); c = rng.choice(tones)
        tip = (cx + d[0] * L, cy + d[1] * L, cz + up); mid = (cx + d[0] * L * .45, cy + d[1] * L * .45, cz + up * .75)
        for k in (-1, 1):
            q = [(cx, cy, cz), (mid[0] + e[0] * w * k, mid[1] + e[1] * w * k, mid[2] + w * .4), tip]; m.poly(q if k > 0 else q[::-1], c)
    for i in range(bloom[1] if bloom else 0):
        a, v = rng.random() * 6, rng.uniform(.45, .95); R = r * .98 * math.sqrt(max(.1, 1 - (2 * v - 1.05) ** 2)); m.lathe((x + R * math.cos(a), y + R * math.sin(a), z + h * v), [(.0, 0), (.032, .012), (.0, .03)], bloom[0], 5)


def tussock(m, x, y, z, h=.6, n=18, tones=STRAW):
    """Bunch grass gone pale for the winter."""
    for i in range(n):
        a = i * 2.39996; lean = rng.uniform(.12, .75) * h; k = h * rng.uniform(.6, 1.05); w = .008; c, s = math.cos(a), math.sin(a); b = .05 * rng.random()
        p, q, t = (x + c * b, y + s * b), (x + c * lean * .4, y + s * lean * .4), (x + c * lean, y + s * lean); mat = rng.choice(tones)
        f = [(p[0] - s * w, p[1] + c * w, z), (p[0] + s * w, p[1] - c * w, z), (q[0] + s * w, q[1] - c * w, z + k * .7), (q[0] - s * w, q[1] + c * w, z + k * .7)]; m.poly(f, mat).poly(f[::-1], mat)
        g = [(q[0] - s * w, q[1] + c * w, z + k * .7), (q[0] + s * w, q[1] - c * w, z + k * .7), (t[0], t[1], z + k * (1 if lean < h * .4 else .82))]; m.poly(g, mat).poly(g[::-1], mat)


def trailing(m, x, y, z, side, drop=.35, n=14):
    """Rosemary hanging over the brick."""
    for i in range(n):
        u = x + rng.uniform(-.4, .4); L = drop * rng.uniform(.4, 1.1); o = side * rng.uniform(.04, .13); w = .018; c = rng.choice(LEAVES + SAGE)
        q = [(u - w, y, z + .04), (u + w, y, z + .04), (u + w * 1.6 + rng.uniform(-.05, .05), y + o, z - L * .45), (u + rng.uniform(-.06, .06), y + o * .8, z - L)]; m.poly(q, c).poly(q[::-1], c)


def bed(m, w=3.0, d=1.0, h=.45, wall=BRICK, cap=CAP):
    """A raised brick bed like those on Hopkins Street, planted and mulched."""
    t = .11
    for lo, hi in (((-w / 2, -d / 2), (w / 2, -d / 2 + t)), ((-w / 2, d / 2 - t), (w / 2, d / 2)), ((-w / 2, -d / 2 + t), (-w / 2 + t, d / 2 - t)), ((w / 2 - t, -d / 2 + t), (w / 2, d / 2 - t))):
        m.box((*lo, -.5), (*hi, h), wall, "z")
        a, b = (lo[0] - .02, lo[1] - .02), (hi[0] + .02, hi[1] + .02); m.box((*a, h), (*b, h + .055), cap, "z")
    m.poly([(-w / 2 + t, -d / 2 + t, h - .06), (w / 2 - t, -d / 2 + t, h - .06), (w / 2 - t, d / 2 - t, h - .06), (-w / 2 + t, d / 2 - t, h - .06)], "concreteBroken#5a4436@0.7")
    n = max(2, round(w / .75))
    for i in range(n):
        x = -w / 2 + w * (i + .5) / n + rng.uniform(-.08, .08); y = rng.uniform(-.12, .12) * d; k = rng.random()
        if k < .42:
            shrub(m, x, y, h - .07, rng.uniform(.3, .44), rng.uniform(.45, .8), 46, bloom=("paint#7a4f9a", 7) if rng.random() < .3 else None)
        elif k < .62:
            shrub(m, x, y, h - .07, rng.uniform(.24, .34), rng.uniform(.35, .55), 36, SAGE)
        else:
            tussock(m, x, y, h - .06, rng.uniform(.45, .75))
            if rng.random() < .5:
                tussock(m, x + .3, -y, h - .06, rng.uniform(.3, .5), 11)
    for _ in range(max(1, round(w / 1.6))):
        trailing(m, rng.uniform(-w * .4, w * .4), d / 2, h, 1)
    for _ in range(5):                            # leaves blown into the corner
        x, y = rng.uniform(-w / 2 + .2, w / 2 - .2), rng.uniform(-d / 2 + .2, d / 2 - .2); a = rng.random() * 6; m.poly([(x + .05 * math.cos(a + k * 1.6), y + .035 * math.sin(a + k * 1.6), h - .05) for k in range(4)], rng.choice(["paint#8a5a34", "paint#a5703a", "paint#6b4a30"]))


def railpost(m, w=2.2, h=1.0):
    """Green posts with ball tops and two pipes, along the ramps."""
    for x in (-w / 2, w / 2):
        m.lathe((x, 0, -.3), [(.05, 0), (.05, h * .8 + .3), (.062, h * .8 + .32), (.045, h * .8 + .36), (.045, h + .24), (.06, h + .27), (.0, h + .36)], GREEN, 7)
    for z in (h * .42, h * .82):
        m.tube([(-w / 2, 0, z), (w / 2, 0, z)], .02, GREEN, 5)


def newsbox(m, body="paint#a32620@0.4", words=None):
    m.box((-.22, -.2, .32), (.22, .2, 1.02), body).box((-.05, -.05, 0), (.05, .05, .32), "steel#55575a@0.5", "zZ").box((-.2, -.18, 0), (.2, .18, .03), "steel#55575a@0.5")
    m.poly([(.22, .2, 1.02), (-.22, .2, 1.02), (-.22, -.06, 1.18), (.22, -.06, 1.18)], body).poly([(.22, -.06, 1.18), (-.22, -.06, 1.18), (-.22, -.2, 1.02), (.22, -.2, 1.02)], body)
    m.box((-.18, .2, .52), (.18, .212, .96), "paint#1b1e20", "y").box((-.15, .212, .58), (.15, .216, .9), "paint#d9d4c4@0.2", "y").box((-.13, .216, .8), (.13, .218, .87), "paint#26262a", "y")
    for i in range(4):
        m.box((-.13, .216, .74 - .045 * i), (.13 - .05 * (i % 2), .218, .755 - .045 * i), "paint#6a665c", "y")
    m.box((-.1, .2, .4), (.1, .24, .43), STEEL)


def loops(m, n=3, mat="paint#a32620@0.35"):
    for i in range(n):
        x = (i - (n - 1) / 2) * .8; m.tube([(x, -.38, -.1), (x, -.38, .62), (x, -.26, .82), (x, .26, .82), (x, .38, .62), (x, .38, -.1)], .028, mat, 6)
        for y in (-.38, .38):
            m.box((x - .07, y - .07, 0), (x + .07, y + .07, .015), mat)


def bagbin(m, mat="paint#23333f@0.35"):
    """The square's slatted bin with its domed lid; full, of course."""
    m.lathe((0, 0, .05), [(.24, 0), (.24, .8)], "paint#15181a", 12)
    for i in range(16):
        a = TAU * i / 16; x, y = .275 * math.cos(a), .275 * math.sin(a); keep = m.at; t = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, "Z"); m.at = keep @ t if keep is not None else t; m.box((-.012, -.03, .06), (.012, .03, .86), mat, "zx"); m.at = keep
    for z in (.1, .46, .84):
        m.lathe((0, 0, z), [(.285, 0), (.295, .0), (.295, .035), (.285, .035)], mat, 16)
    m.lathe((0, 0, .9), [(.3, 0), (.3, .03), (.24, .16), (.13, .22), (.13, .19), (.0, .15)], mat, 14)
    for _ in range(3):
        rbox(m, rng.uniform(-.5, .5), rng.uniform(.32, .55), 0, .09, .09, rng.uniform(.03, .13), rng.choice(["paint#d8d2c0", "paint#b3312a", "paint#8a6a45"]), rng.random() * 6)


def sandwich(m, chalk=("OPEN", "COFFEE")):
    """Two hinged chalk boards."""
    for s in (-1, 1):
        q = [(-.32, s * .24, 0), (.32, s * .24, 0), (.32, s * .02, 1.05), (-.32, s * .02, 1.05)]; m.poly(q if s < 0 else q[::-1], "planks#6b4a30@0.4"); e = [(-.27, s * .236, .06), (.27, s * .236, .06), (.27, s * .036, .98), (-.27, s * .036, .98)]; e = [(x, y + s * .012, z) for x, y, z in e]; m.poly(e if s < 0 else e[::-1], "paint#23292a@0.4")


def parking_sign(m, words=None):
    m.box((-.025, -.02, -.3), (.025, .02, 2.35), "steel#8a8d8c@0.5", "z").box((-.16, .02, 1.85), (.16, .032, 2.32), "paint#e3e6e0@0.3").box((-.14, .032, 2.12), (.14, .034, 2.28), "paint#2f6a45@0.2", "y").box((-.1, .032, 1.92), (.1, .034, 2.05), "paint#2f6a45@0.2", "y")


def gooseneck(m, h=5.6):
    """The twin-arm street lamp on the north side."""
    m.lathe((0, 0, -.2), [(.2, 0), (.2, .35), (.15, .42), (.13, .9), (.16, .96), (.085, 1.1), (.06, h), (.09, h + .06), (.03, h + .3), (0, h + .36)], GREEN, 10)
    for s in (-1, 1):
        m.tube([(0, 0, h - .5), (s * .35, 0, h - .12), (s * .85, 0, h + .02), (s * 1.12, 0, h - .1), (s * 1.12, 0, h - .22)], .03, GREEN, 6); m.lathe((s * 1.12, 0, h - .62), [(.24, 0), (.2, .12), (.09, .3), (.05, .42)], GREEN, 11); m.lathe((s * 1.12, 0, h - .6), [(.0, .1), (.2, .01)][::1], "paint#e6e0cc", 11)
        m.tube([(0, 0, h - 1.0), (s * .4, 0, h - .5)], .014, GREEN, 5)


def utility(m):
    m.box((-.45, -.3, 0), (.45, .3, 1.25), "paint#6f7a70@0.5").box((-.48, -.33, 1.25), (.48, .33, 1.3), "paint#6f7a70@0.5").box((-.4, .3, .15), (-.02, .312, 1.15), "paint#667067@0.5", "y").box((.02, .3, .15), (.4, .312, 1.15), "paint#667067@0.5", "y")
    for _ in range(3):
        x, z = rng.uniform(-.3, .3), rng.uniform(.4, .95); m.box((x - .06, .312, z), (x + .06, .315, z + .09), rng.choice(["paint#d8d2c0", "paint#b3402f", "paint#d8b46a", "paint#2f4a5f"]), "y")


# ---------------------------------------------------------------- upper windows, seen from the street
CURTAINS = ["canvas#cfc3a4@0.15", "canvas#8a4a42@0.15", "canvas#5f6f68@0.15", "canvas#b9b1a0@0.15", "canvas#6a6f86@0.15", "canvas#a88f5a@0.15"]


def folds(m, x0, x1, z0, z1, y, mat, n=6, gather=0.0):
    """A hanging cloth in soft pleats, narrower where it is tied back."""
    rows = []
    for z, k in ((z1, 1.0), ((z0 + z1) / 2, 1 - gather), (z0, 1 - gather * .5)):
        rows.append([(x0 + (x1 - x0) * i / n * k, y + (.028 if i % 2 else -.028), z) for i in range(n + 1)])
    m.grid(rows, mat, False, False); m.grid([r[::-1] for r in rows], mat, False, False)


def window_life(m, W, H, kind=None):
    """Set just inside a sash of half width W and half height H. +y is the street."""
    k = kind or rng.choices(["drapes", "blinds", "roller", "half", "boxes", "lamp", "paper", "bare"], [24, 22, 15, 9, 9, 9, 5, 7])[0]; y = -.13; c = rng.choice(CURTAINS)
    if k in ("drapes", "lamp"):
        w = W * rng.uniform(.5, .85); g = rng.choice([0, .3, .45]); folds(m, -W, -W + w, -H + .02, H, y, c, 5, g); folds(m, W, W - w * rng.uniform(.6, 1), -H + .02, H, y, c, 5, g)
        m.box((-W, y - .03, H - .1), (W, y + .04, H), c, "Zy")
    if k == "lamp":
        m.lathe((rng.uniform(-.15, .15), y - .2, -H), [(.06, 0), (.07, .1), (.03, .22), (.02, .34), (.15, .36), (.1, .58)], "paint#e3d3a8", 8)
    if k in ("blinds", "half"):
        top, low = H, H - 2 * H * rng.choice([.45, .7, .95, 1.0]); n = max(4, round((top - low) / .085)); tilt = rng.uniform(.012, .03); sag = rng.choice([0, 0, 0, .12])
        for i in range(n):
            z = low + (top - low) * i / n; a = [(-W + .01, y - tilt, z + .05 + 0), (W - .01, y - tilt, z + .05 - sag * (1 - i / n)), (W - .01, y + tilt, z - sag * (1 - i / n)), (-W + .01, y + tilt, z)]; mt = "paint#d6cfbc@0.25"; m.poly(a, mt).poly(a[::-1], mt)
        m.box((-W, y - .025, H - .05), (W, y + .025, H), "paint#d6cfbc@0.25", "Zy")
    if k == "roller":
        low = H - 2 * H * rng.uniform(.3, .85); mt = rng.choice(["canvas#d9cfae@0.2", "canvas#c7c0ac@0.25", "canvas#a9a48f@0.3"]); q = [(W - .02, y, low), (-W + .02, y, low), (-W + .02, y, H), (W - .02, y, H)]; m.poly(q, mt).poly(q[::-1], mt); m.box((-W + .02, y - .012, low - .025), (W - .02, y + .012, low), "paint#8a7d64", ""); m.tube([(0, y + .01, low - .02), (0, y + .01, low - .16)], .006, CREAM, 3)
    if k == "boxes":
        x = -W + .05
        while x < W - .2:
            w = rng.uniform(.22, .42); h = 0
            for _ in range(rng.randint(1, 3)):
                t = rng.uniform(.18, .32); rbox(m, x + w / 2, y - .2, -H + h, w, .3, t, rng.choice(["paint#a88a5c", "paint#b59a6e", "paint#8f7550"]), rng.gauss(0, .08)); m.box((x + w * .4, y - .046, -H + h), (x + w * .6, y - .044, -H + h + t), "paint#cbb489", "yxXzZ"); h += t
            x += w + .03
    if k == "paper":
        q = [(W, y + .06, -H), (-W, y + .06, -H), (-W, y + .06, H * .55), (W * .3, y + .06, H * .7), (W, y + .06, H * .35)]; m.poly(q, "paint#b8ad92@0.3")
    if k == "half":
        folds(m, -W, W, -H, -H * .05, y + .05, "canvas#e3dcc8@0.1", 9)
    if k in ("bare", "blinds") and rng.random() < .6:     # something on the sill
        for i in range(rng.randint(1, 3)):
            m.lathe((rng.uniform(-W * .7, W * .7), y + .06, -H), [(.045, 0), (.055, .11), (.0, .1)], rng.choice(["clayTile#a5654a", "paint#d8d2c0", "paint#3f5a6a"]), 7)


def wreath(m, r=.24, z=0.0, y=.06):
    """The county still has its Christmas wreaths up on January 6."""
    n = 14
    for i in range(n):
        a = TAU * i / n; x, h = r * math.cos(a), z + r * math.sin(a)
        for k in range(3):
            b = a + (k - 1) * .9; L = .085; q = [(x, y, h), (x + L * math.cos(b) - .03 * math.sin(b), y + .035, h + L * math.sin(b) + .03 * math.cos(b)), (x + L * 1.2 * math.cos(b) + .02 * math.sin(b), y + .015, h + L * 1.2 * math.sin(b) - .02 * math.cos(b))]
            m.poly(q, ("paint#2f4a2c", "paint#3b5934", "paint#263d25")[(i + k) % 3]).poly(q[::-1], "paint#2f4a2c")
    for s in (-1, 1):
        q = [(0, y + .05, z - r), (s * .11, y + .05, z - r + .07), (s * .12, y + .05, z - r - .04)]; m.poly(q if s < 0 else q[::-1], "paint#a3201e"); q = [(0, y + .045, z - r), (s * .05, y + .045, z - r - .17), (s * .015, y + .045, z - r - .18)]; m.poly(q if s < 0 else q[::-1], "paint#a3201e").poly(q if s > 0 else q[::-1], "paint#a3201e")
