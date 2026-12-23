"""What fills each shop. g is the Block, l the Lot. u runs from the left wall, v back from the street."""
import math

import furnish as F

pi = math.pi
W, D = F.WOOD, F.DARK


def backroom(g, l, v0, v1, s=0, kind=("boxes", "jars"), lamps=1):
    """Stock, a mop sink, a locker and a clear way to the back door."""
    if v1 - v0 < 2.2:
        return
    g.tubes(l, v0, v1, lamps, s, 900)
    n = max(1, int((v1 - v0 - 1.6) / 2.1))
    for i in range(min(n, 3)):
        g.item(l, "stock", F.shelf, .42, v0 + 1.2 + i * 2.1, -pi / 2, (1.8, .45, 2.0), s, w=1.8, h=2.0, d=.45, boards=4, fill=.72, kind=kind, mat="steel#8d8e8a", back=False)
        if i % 2 == 0 and l.w > 5.5:
            g.item(l, "stock", F.shelf, l.w - .42, v0 + 1.6 + i * 2.1, pi / 2, (1.8, .45, 2.0), s, w=1.8, h=2.0, d=.45, boards=4, fill=.72, kind="boxes", mat="steel#8d8e8a", back=False)
    g.item(l, "crates", F.crate, l.w - .75, v1 - 1.0, .2, (.6, .45, .4), s); g.item(l, "crates", F.crate, l.w - .8, v1 - 1.05, .5, s=s, up=.41)
    g.item(l, "sacks", F.sack, l.w - 1.6, v1 - .8, 0, s=s, n=2)


def window_display(g, l, u, w, kind="boxes", deep=.75, h=.5):
    g.item(l, "display", lambda m: m.box((-w / 2, -deep / 2, 0), (w / 2, deep / 2, h), D, "z"), u, .2 + deep / 2, 0, (w, deep, h), 0)
    g.item(l, "shown", lambda m: F.goods(m, kind, w - .2, -deep / 2 + .1, deep / 2 - .1, h, .42), u, .2 + deep / 2)


def bar(g, l, u, v, n, turn=pi / 2, back=.95, stools=True, taps=True):
    """Counter with its back bar. The bar runs front to back; turn pi/2 has the barman's side on the left wall."""
    s = 1 if turn > 0 else -1
    g.item(l, "bar", F.counter, u, v, -turn, (n, .65, 1.1), 0, w=n, d=.6, h=1.1, rail=True, build="woodDoor"); g.item(l, "backbar", F.backbar, u - s * (back + .55), v, -turn, (min(n, 4.2), .5, 2.5), 0, w=min(n, 4.2), build="studSiding")
    if taps:
        g.item(l, "taps", F.taps, u, v - n * .12, -turn, n=8, z=1.1)
    g.item(l, "register", F.register, u, v + n * .36, turn, z=1.1)
    for i in range(int(n / .75) if stools else 0):
        if F.rng.random() < .85:
            g.item(l, "stool", F.stool, u + s * .85, v - n / 2 + .4 + i * .75)
    for i in range(3):
        g.item(l, "glass", lambda m: F.bottle(m, 0, 0, 1.1), u + s * .1, v - n * .4 + i * n * .27)


# ---------------------------------------------------------------- each trade
def ballet(g, l, deep):
    """Mirrors, a barre and a sprung floor."""
    g.hang(l, .8, deep, 4, shape="globe", c=620, u=(.27, .73), drop=.7, color="#fff0dc")
    for i in range(7):
        g.glassmirror(l, "R", 2.0 + i * 2.05, 1.98, 2.1, .35, "ballet", "paint#d8d3c6", reach=deep)
    for side in "LR":
        x = l.x1 - .42 if side == "L" else l.x0 + .42
        m = F and g.item(l, "barre", lambda m: [m.tube([(-6.5, 0, z), (6.5, 0, z)], .022, W, 6) for z in (.85, 1.08)] + [m.box((-6.5 + 2.6 * i - .015, -.24, .83), (-6.5 + 2.6 * i + .015, .02, 1.1), F.IRON) for i in range(6)], .42 if side == "L" else l.w - .42, 8.2, pi / 2 if side == "L" else -pi / 2)
    g.item(l, "piano", lambda m: [m.box((-.75, -.3, 0), (.75, .1, 1.25), D), m.box((-.72, .1, .62), (.72, .42, .7), D), m.box((-.66, .16, .7), (.66, .4, .72), F.CREAM), m.box((-.72, .3, 0), (-.66, .38, .62), D), m.box((.66, .3, 0), (.72, .38, .62), D)], 1.5, deep - 1.2, pi * .75, (1.5, .6, 1.25), 0)
    for i in range(5):
        g.item(l, "chair", F.chair, 3.4 + i * .7, deep - .6, 0)
    g.item(l, "rack", F.rack, l.w - 1.6, deep - .8, 0, (1.5, .5, 1.55), 0)
    for i in range(4):
        g.onwall(l, "poster", F.sheet, "L", 3 + i * 2.8, w=.8, h=1.1, z=1.45, back=("paint#d8b7b0", "paint#b9c6cc")[i % 2], n=6)


def outfitter(g, l, deep):
    """Guns, saddles and canvas. The hunting rifles behind the counter matter to the players."""
    g.hang(l, .8, deep, 4, c=900, u=(.3, .72), drop=.9)
    g.item(l, "counter", F.case, 1.75, 7.0, -pi / 2, (4.4, .55, 1.03), 0, w=4.4, kind="minis"); g.item(l, "register", F.register, 1.75, 9.0, pi / 2, z=1.03)
    for v in (5.6, 7.9):
        g.onwall(l, "rifles", F.rifles, "L", v, w=2.1, n=8)
    for v in (2.2, 4.6, 7.0, 9.4, 11.8):
        g.item(l, "shelves", F.shelf, l.w - .38, v, pi / 2, (2.2, .42, 2.2), 0, w=2.2, h=2.2, d=.4, kind=("boxes", "cloth", "shoes"), mat=W)
    for v, u in ((3.0, 4.3), (5.4, 4.7), (10.6, 4.0), (12.8, 4.9)):
        g.item(l, "rack", F.rack, u, v, pi / 2 if v > 5 else 0, (1.5, .5, 1.55), 0)
    for i in range(3):
        g.onwall(l, "antlers", lambda m: [m.box((-.12, 0, 2.5), (.12, .05, 2.85), D), m.tube([(-.05, .05, 2.75), (-.3, .2, 3.0), (-.38, .25, 3.3)], .018, F.CREAM, 5), m.tube([(.05, .05, 2.75), (.3, .2, 3.0), (.38, .25, 3.3)], .018, F.CREAM, 5), m.tube([(-.24, .16, 2.94), (-.18, .3, 3.15)], .014, F.CREAM, 4), m.tube([(.24, .16, 2.94), (.18, .3, 3.15)], .014, F.CREAM, 4)], "R", 3.4 + i * 3.6)
    g.item(l, "boat", lambda m: [m.extrude([(-1.9, .35), (-1.4, .05), (1.4, .05), (1.9, .35), (1.4, .33), (-1.4, .33)], -.36, .36, "paint#3f5f45")], 4.2, 9.0, pi / 2 + .1, (3.6, .75, .4), 0)
    g.item(l, "rug", F.rug, 4.4, 4.0, 0, w=2.6, d=1.7, mat="carpet#6b4a32")


def bistro(g, l, deep):
    g.hang(l, .8, deep, 4, shape="globe", c=620, drop=1.2, u=(.3, .74), size=.14)
    bar(g, l, 1.75, 8.6, 3.6, pi / 2)
    for v in (2.0, 3.9, 5.8, 7.7, 9.6):
        g.item(l, "booth", F.booth, l.w - .5, v - .75, 0, (1.2, .6, 1.15), 0, w=1.0, mat="paint#2f5d7d"); g.item(l, "booth", F.booth, l.w - .5, v + .75, pi, (1.2, .6, 1.15), 0, w=1.0, mat="paint#2f5d7d")
        g.item(l, "table", F.table, l.w - .55, v, 0, w=.85, d=.62, top=F.CREAM); g.item(l, "setting", F.setting, l.w - .55, v, pi / 2)
    g.tables(l, [(1.4, 1.8), (1.4, 3.7), (3.1, 2.8)], "round")
    for i in range(5):
        g.onwall(l, "picture", F.picture, "R", 2 + i * 1.9, w=.7, h=.55, z=1.6)
    kitchen(g, l, deep, min(l.d - .4, deep + 6.5))


def kitchen(g, l, v0, v1, hoodside="L", s=0):
    """Line, pass, prep, walk-in: a tight place to fight with plenty to throw."""
    L = v1 - v0; g.tubes(l, v0, v1, max(1, round(L / 2.8)), s, 1250)
    u, t = (.62, -pi / 2) if hoodside == "L" else (l.w - .62, pi / 2); o, ot = (l.w - .45, pi / 2) if hoodside == "L" else (.45, -pi / 2)
    n = min(4.4, L - 1.8); g.item(l, "stove", F.stove, u, v0 + .9 + n / 4, t, (n / 2, .85, 1.3), s, w=n / 2, build="metalSheet"); g.item(l, "fryer", F.stove, u, v0 + .95 + n * .72, t, (n / 2 - .1, .85, 1.3), s, w=n / 2 - .1, pots=False, build="metalSheet")
    g.item(l, "hood", F.hood, u + (-.1 if hoodside == "L" else .1), v0 + .9 + n / 2, t, s=s, w=n)
    g.item(l, "sink", F.sink, o, v0 + 1.4, ot, (1.5, .62, .9), s, w=1.5, build="metalSheet"); g.item(l, "fridge", F.fridge, o, v1 - 1.4, ot, (1.3, .8, 2.0), s, build="metalSheet")
    if l.w > 5.6 and L > 4:
        g.item(l, "prep", F.prep, l.w / 2, v0 + L * .48, pi / 2, (2.0, .7, .9), s, w=2.0, build="metalSheet")
    g.onwall(l, "pans", lambda m: [m.box((-1.0, 0, 1.72), (1.0, .3, 1.75), F.STEEL)] + [F.pot(m, -.8 + .4 * i, .15, 1.75, .12, .15) for i in range(5)], "R" if hoodside == "L" else "L", v0 + 1.4, s)
    g.onwall(l, "knives", lambda m: [m.box((-.4, 0, 1.4), (.4, .02, 1.45), D)] + [m.box((-.35 + .12 * i, .02, 1.15 + .03 * (i % 3)), (-.31 + .12 * i, .03, 1.46), F.STEEL) for i in range(6)], "R" if hoodside == "L" else "L", v0 + L * .5, s)


def salon(g, l, deep, barber=False):
    """Mirrors and chairs down one wall, a bench down the other."""
    g.tubes(l, .7, deep, 4, c=900, u=(.34, .7), color="#fff4e4")
    n = int((deep - 2.2) / 1.75)
    for i in range(n):
        v = 2.2 + i * 1.75
        g.item(l, "station", F.counter, .42, v, -pi / 2, (1.2, .42, .9), 0, w=1.2, d=.4, h=.88, top=F.CREAM, face=W if barber else F.WHITE, panels=False); g.glassmirror(l, "L", v, 1.1, 1.25, 1.0, "barber" if barber else "salon", W if barber else F.WHITE, reach=deep)
        g.item(l, "chair", F.barber_chair, 1.65, v, -pi / 2 + F.rng.uniform(-.6, .6), (.7, .8, 1.3), 0, mat="paint#7a201d" if barber else "paint#2c2c2e", build="metalSheet")
        g.item(l, "bottles", lambda m: [F.bottle(m, -.4 + .13 * k, 0, .9, F.rng.choice(["paint#3f7f9a", "paint#c9d6d8", "paint#a8432f", "paint#d8cba0"]), .2) for k in range(5)], .4, v, -pi / 2)
    for i in range(4):
        g.item(l, "wait", F.chair, l.w - .5, 2.6 + i * .68, pi / 2, mat=F.STEEL if not barber else W, seat="paint#7a201d" if barber else "paint#3a3a3a")
    g.item(l, "desk", F.counter, l.w - 1.2, 6.2, pi / 2, (1.6, .55, 1.05), 0, w=1.6, d=.5); g.item(l, "register", F.register, l.w - 1.2, 6.2, -pi / 2)
    g.item(l, "towels", F.shelf, l.w - .35, 8.0, pi / 2, (1.2, .35, 1.9), 0, w=1.2, h=1.9, d=.35, kind="cloth", mat=F.WHITE)
    for i in range(4):
        g.onwall(l, "frame", F.picture, "R", 2.8 + i * 1.5, w=.5, h=.62, z=1.5)
    mid = l.w * .56
    if barber:                                    # a second row back to back down the middle, a pole of hats, magazines, hair on the floor
        for v in (4.6, 6.6):
            g.item(l, "bench", F.pew, mid, v, pi / 2 if v < 5 else -pi / 2, (1.8, .5, .95), 0, w=1.8, mat=W)
        g.item(l, "magazines", F.round_table, mid, 8.4, 0, (.7, .7, .5), 0, r=.36, h=.48); g.item(l, "mags", lambda m: [F.rbox(m, F.rng.uniform(-.14, .14), F.rng.uniform(-.14, .14), .48 + .008 * i, .2, .27, .006, F.rng.choice(F.SPINES), F.rng.random() * 3) for i in range(7)], mid, 8.4)
        g.item(l, "hats", lambda m: [m.lathe((0, 0, 0), [(.2, 0), (.2, .03), (.02, .06), (.02, 1.75), (0, 1.78)], D, 8)] + [m.lathe((.13 * math.cos(a), .13 * math.sin(a), 1.55 + .05 * (i % 2)), [(.17, 0), (.14, .02), (.085, .03), (.08, .13), (0, .15)], F.rng.choice(["canvas#6b5a45", "canvas#3a3a3c", "canvas#b5a888"]), 9) for i, a in enumerate((0, 2, 4.1))], l.w - .5, 10.0)
        g.item(l, "hair", lambda m: [m.poly([(x + .12 * math.cos(a) * F.rng.uniform(.4, 1), y + .1 * math.sin(a) * F.rng.uniform(.4, 1), .006) for a in (0, 1, 2, 3, 4, 5)], F.rng.choice(["paint#3a2a20", "paint#6b5238", "paint#8a8580"])) for x, y in [(F.rng.uniform(-.5, .5), F.rng.uniform(-2.4, 2.4)) for _ in range(16)]], 1.9, 4.6); g.item(l, "broom", lambda m: [m.tube([(0, 0, .1), (.25, .1, 1.45)], .012, W, 5), F.rbox(m, -.02, 0, 0, .34, .06, .12, "canvas#b59a5a")], 2.9, 6.4)
    else:
        for v in (4.0, 7.0):
            g.item(l, "cart", F.trolley, mid - .4, v, .3, (.5, .36, .85), 0, build="metalSheet")
        g.item(l, "sofa", F.sofa, l.w - .75, deep - 1.0, pi / 2, (1.9, .85, .85), 0, mat="canvas#7a6a72"); g.item(l, "plant", F.plant, l.w - .5, 1.0, h=1.5)
    if barber:
        g.onwall(l, "clock", F.clock, "R", 6.6, z=2.55); g.onwall(l, "deer", F.picture, "R", 7.4, w=.9, h=.6, z=1.6)


def runshop(g, l, deep):
    g.hang(l, .8, deep, 4, shape="spot", c=700, u=(.2, .5, .8), drop=.25, size=.07, color="#fff2e0")
    for i in range(5):
        g.onwall(l, "wall", lambda m: [m.box((-1.05, 0, z), (1.05, .22, z + .025), F.WHITE) for z in (.5, .95, 1.4, 1.85)] + [F.goods(m, "shoes", 2.1, 0, .22, z + .025, .3) for z in (.5, .95, 1.4, 1.85)], "L", 2.0 + i * 2.2)
        if i != 2:
            g.item(l, "rack", F.rack, l.w - .7, 2.0 + i * 2.2, pi / 2, (1.5, .5, 1.55), 0)
    g.item(l, "bench", lambda m: m.box((-.9, -.25, 0), (.9, .25, .42), "paint#c9442f", "z"), 2.8, 4.0, pi / 2, (1.8, .5, .42), 0); g.item(l, "bench", lambda m: m.box((-.9, -.25, 0), (.9, .25, .42), "paint#2f5f9a", "z"), 2.9, 7.4, pi / 2, (1.8, .5, .42), 0)
    g.item(l, "desk", F.counter, 2.6, deep - 1.6, 0, (1.9, .6, 1.05), 0, w=1.9, face=F.WHITE); g.item(l, "register", F.register, 2.6, deep - 1.6, pi)


def sandwich(g, l, deep):
    g.tubes(l, .7, deep, 4, c=1050, u=(.3, .72))
    g.item(l, "line", F.counter, 2.4, 6.6, -pi / 2, (4.6, .7, 1.15), 0, w=4.6, d=.65, h=1.12, face=F.BLACK, top=F.STEEL, build="metalSheet"); g.item(l, "register", F.register, 2.4, 5.0, pi / 2, z=1.12)
    g.item(l, "trays", lambda m: [m.box((-1.4 + .34 * i, -.2, 1.12), (-1.1 + .34 * i, .1, 1.16), ("paint#7c9a4c", "paint#b8402f", "paint#e0c77c", "paint#d9b9a0")[i % 4]) for i in range(8)], 2.4, 7.2, -pi / 2)
    g.item(l, "prep", F.prep, .6, 6.2, -pi / 2, (2.4, .7, .9), 0, w=2.4, build="metalSheet"); g.item(l, "fridge", F.fridge, .6, 9.0, -pi / 2, (1.3, .8, 2.0), 0, build="metalSheet")
    g.onwall(l, "menu", lambda m: [m.box((-1.9, 0, 2.1), (1.9, .06, 3.0), F.BLACK, "y")] + [m.box((-1.75 + .62 * (i % 6), .06, 2.85 - .13 * (i // 6)), (-1.3 + .62 * (i % 6), .065, 2.89 - .13 * (i // 6)), F.CREAM, "y") for i in range(30)], "L", 6.4)
    g.tables(l, [(l.w - .85, 2.0), (l.w - .85, 3.9), (l.w - .85, 5.8), (l.w - .85, 7.7), (1.4, 2.2)], top="paint#a5261e")
    for i in range(6):
        g.onwall(l, "tin", F.sheet, "R", 1.6 + i * 1.3, w=.55, h=.4, z=1.5 + .5 * (i % 2), back=("paint#b8402f", "paint#e0d4ae", "paint#2f4a5f")[i % 3], n=5)


def cycles(g, l, deep):
    g.hang(l, .8, deep, 4, c=820, u=(.5,), drop=.8)
    for i in range(6):
        g.item(l, "bike", F.bicycle, l.w - .8, 1.8 + i * 1.05, .28, mat=F.rng.choice(["paint#b5372b", "paint#2f6a8a", "paint#d8a32b", "paint#3b3b3b", "paint#4f7f4a"]))
    for i in range(3):
        x, y = l.at(.42, 2.2 + i * 1.9); g.put(f"{l.key}_hung", F.bicycle, x, y, l.z + 1.7, 0, mat=F.rng.choice(["paint#b5372b", "paint#2f6a8a", "paint#d8d8d8"]))
    g.item(l, "desk", F.counter, 1.6, 8.4, -pi / 2, (2.0, .6, 1.05), 0, w=2.0); g.item(l, "register", F.register, 1.6, 8.8, pi / 2)
    g.item(l, "bench", F.table, 1.0, deep - 1.6, -pi / 2, (2.2, .8, .9), 0, w=2.2, d=.75, h=.9, post=False, top=W, leg=W); g.onwall(l, "tools", lambda m: [m.box((-1.1, 0, 1.2), (1.1, .02, 2.2), "osb#b08d5c", "y")] + [m.box((-1 + .16 * i, .02, 1.4 + .2 * (i % 3)), (-.97 + .16 * i, .05, 1.65 + .2 * (i % 3)), F.STEEL) for i in range(13)], "L", deep - 1.6)
    g.item(l, "tyres", lambda m: [m.lathe((0, 0, .07 * i), [(.27, 0), (.33, .0), (.35, .03), (.33, .06), (.27, .06)], F.BLACK, 16) for i in range(6)], l.w - .9, deep - 1.2, 0, (.7, .7, .45), 0)


def toproom(g, l, deep):
    """The big bar: stage at the back, long counter with the draught wall, booths, beams on posts."""
    stage = deep - 4.6
    bar(g, l, 2.0, 11.4, 8.0, pi / 2)
    g.onwall(l, "draught", lambda m: [m.box((-1.9, 0, 1.0), (1.9, .06, 2.6), "brickOld#7d4a38"), m.box((-1.8, .06, 1.25), (1.8, .12, 1.45), F.STEEL)] + [m.lathe((-1.7 + .155 * i, .16, 1.45), [(.016, 0), (.028, .12), (.03, .2), (.018, .24), (0, .245)], F.rng.choice(["paint#b3312a", "paint#d8a52b", "paint#2f5c86", "paint#3e7a45", F.CREAM, F.BLACK, "paint#c96b2a"]), 7) for i in range(23)], "L", 13.6)
    for v in (2.0, 4.6, 7.2, 9.8, 12.4):
        for k in (-.78, .78):
            g.item(l, "booth", F.booth, l.w - .85, v + k, 0 if k < 0 else pi, (1.5, .6, 1.2), 0, w=1.5, back=1.2, mat="paint#4d2a20")
        g.item(l, "table", F.table, l.w - .9, v, 0, (1.3, .7, .75), 0, w=1.3, d=.7); g.item(l, "setting", F.setting, l.w - .9, v, pi / 2)
    g.tables(l, [(5.6, 3.0), (8.0, 2.4), (10.6, 3.2), (6.0, 6.0), (10.4, 6.4), (6.4, 9.0), (10.2, 9.8), (7.2, 12.0), (10.0, 13.0)], "round", chairs=3, seat=D)
    x0, y1 = l.at(3.2, stage); x1, y0 = l.at(l.w - 3.2, deep - .2); x0, x1 = min(x0, x1), max(x0, x1); z = l.z + .66
    for i in range(4):
        a, b = x0 + (x1 - x0) * i / 4, x0 + (x1 - x0) * (i + 1) / 4; g.floor(f"stage{i}", a, y0, b, y1, z, "woodFloor", "woodFloor#4b3527@0.3", "planks#2f241c", .64, 0, inside=1)
    for sx, x in ((1, x0 - .75), (-1, x1 + .75)):
        g.stairs(f"stagestep{sx}", x - sx * .0, y1 - .9, 0 if False else pi, 1.4, l.z, z, 0, run=1.1, tread="planks#5b4230", side="planks#3a2b20", solid=True, build="woodFloor", inside=1)
        g.floor(f"stagewing{sx}", x - .75, y0, x + .75, y1 - 2.0, z, "woodFloor", "woodFloor#4b3527@0.3", "planks#2f241c", .64, 0, inside=1)
    cx = (x0 + x1) / 2
    for n, f, x, y, t, sz in (("drums", F.drums, cx, y0 + 1.1, 0, (1.4, 1.0, 1.0)), ("amp", F.amp, cx - 2.6, y0 + .8, .2, (.65, .35, .6)), ("amp", F.amp, cx + 2.6, y0 + .8, -.2, (.65, .35, .6)), ("speaker", F.speaker, x0 + .4, y1 - .5, .2, (.55, .5, 1.3)), ("speaker", F.speaker, x1 - .4, y1 - .5, -.2, (.55, .5, 1.3))):
        g.put(n, f, x, y, z, t, sz, 0)
    for x in (cx - 1.8, cx, cx + 1.8):
        g.put("mic", F.mic, x, y1 - .8, z, pi)
    g.put("guitar", F.guitar, cx - 2.6, y0 + 1.15, z, .2); g.put("guitar", F.guitar, cx + 2.3, y0 + 1.15, z, -.3, mat="paint#8e2a24")
    g.put("backdrop", lambda m: [m.box((-3.8, -.02, 0), (3.8, .02, 3.0), "canvas#3b1f22")] + [m.box((-3.8 + .4 * i, .02, 0), (-3.6 + .4 * i, .06, 3.0), "canvas#4b272a") for i in range(19)], cx, y0 + .1, z)
    for i, c in enumerate(("#ff9a5a", "#ffd2a0", "#8fb4ff", "#ff7a6a")):
        g.pend(x0 + (x1 - x0) * (i + .5) / 4, y1 - .3, l.top - .26, .6, "cone", c, 700, 7, .09, "paint#1f1f1f")
    g.hang(l, .8, stage, 5, c=640, u=(.18, .5, .82), drop=1.2, color="#ffbe7d"); g.hang(l, stage, deep, 1, c=420, u=(.1, .9))
    for i in range(7):
        g.onwall(l, "poster", F.sheet, "R", 1.4 + i * 1.9, w=.5, h=.7, z=1.75, back=F.rng.choice(["paint#d8b46a", "paint#b3502f", "paint#d8d2c0", "paint#41626b"]), n=6)
    for i in range(4):
        g.item(l, "keg", F.keg, .7 + .5 * (i % 2), stage + 1.2 + .5 * (i // 2), 0, (.42, .42, .6), 0, build="metalSheet")
    g.place(f"{l.title}, stage", cx, y1 - 1.4, z, "room")


def pub(g, l, deep):
    g.hang(l, .8, deep, 5, c=700, u=(.3, .74), drop=1.0, color="#ffc184")
    bar(g, l, l.w - 1.9, 6.6, 5.6, -pi / 2)
    g.tables(l, [(1.2, 2.0), (3.4, 3.2), (1.2, 4.4), (3.4, 6.2), (1.2, 7.2), (3.2, 9.0), (1.4, 10.6)], chairs=3, seat=D, top=D)
    for i in range(5):
        g.onwall(l, "picture", F.picture, "L", 1.6 + i * 2.1, w=.7, h=.5, z=1.7)
    for i in range(3):
        g.item(l, "barrel", F.barrel, 5.4, 10.6 + i * .75, 0, (.62, .62, .88), 0)


def loft(g, l, s, v0, v1, seed=0):
    """Rooms above a shop: somebody's flat, left in a hurry."""
    g.hang(l, v0, v1, max(1, round((v1 - v0) / 4)), s, "globe", 620, .5, size=.13, color="#ffd9ae")
    g.item(l, "bed", lambda m: [m.box((-.75, -1.0, .25), (.75, 1.0, .5), F.CREAM), m.box((-.78, -1.05, 0), (.78, -1.0, 1.0), D), m.box((-.77, -.3, .48), (.77, 1.02, .55), F.rng.choice(["canvas#5a6b7a", "canvas#7a4a42"])), m.box((-.6, -.95, .5), (.0, -.6, .62), F.WHITE)], 1.0, v1 - 1.6, -pi / 2, (2.0, 1.5, .55), s); g.item(l, "sofa", F.sofa, l.w - .75, v0 + 1.8, pi / 2, (1.9, .85, .85), s, mat=F.rng.choice(["canvas#6b4a35", "canvas#4f5f58", "canvas#6a6a72"]))
    g.item(l, "rug", F.rug, l.w / 2, v0 + 2.0, 0, s=s, w=2.0, d=1.4); g.item(l, "table", F.round_table, l.w / 2 - .3, v0 + 3.8, 0, (.8, .8, .75), s); g.item(l, "setting", F.setting, l.w / 2 - .3, v0 + 3.8, 0, s=s); g.item(l, "chair", F.chair, l.w / 2 + .5, v0 + 3.7, pi / 2, s=s)
    g.item(l, "books", F.shelf, .38, v0 + 1.6, -pi / 2, (1.5, .35, 1.9), s, w=1.5, h=1.9, d=.33, kind=("books", "boxes")); g.item(l, "lamp", lambda m: m.lathe((0, 0, 0), [(.14, 0), (.14, .03), (.015, .05), (.015, 1.35), (.2, 1.36), (.13, 1.65)], F.BRASS, 10), l.w - .5, v0 + .7, s=s)
    for v in (v0 + 1.2, v0 + 3.4):
        g.onwall(l, "picture", F.picture, "R", v, s, w=.6, h=.5, z=1.5)


def store(g, l, s, v0, v1, kind=("boxes", "books")):
    g.hang(l, v0, v1, max(1, round((v1 - v0) / 5)), s, "bulb", 420, .4, size=.05)
    for i in range(max(1, int((v1 - v0) / 2.6))):
        g.item(l, "rack", F.shelf, .45, v0 + 1.3 + i * 2.6, -pi / 2, (2.0, .45, 2.0), s, w=2.0, h=2.0, d=.45, kind=kind, mat="lumber#b08d5c", back=False, fill=.6); g.item(l, "crate", F.crate, l.w - .7, v0 + 1.6 + i * 2.6, F.rng.uniform(-.3, .3), (.6, .45, .4), s); g.item(l, "boxes", F.file_boxes, l.w - .75, v0 + .7 + i * 2.6, F.rng.uniform(-.3, .3), s=s, n=F.rng.randint(1, 3))


def offices(g, l, s, v0, v1, law=False, tubes=False):
    """Desks, files and a wall of books."""
    n = max(1, round((v1 - v0) / 3.4)); wide = l.w > 7
    (g.tubes if tubes else g.hang)(l, v0, v1, n, s, **({"u": (.28, .72) if wide else (.5,), "c": 950} if tubes else {"shape": "globe", "c": 780, "drop": .7, "size": .17, "u": (.28, .72) if wide else (.5,), "color": "#ffe2bc"}))
    for i in range(max(1, int((v1 - v0) / 3.3))):
        v = v0 + 1.7 + i * 3.3
        for u, t in ((1.7, -pi / 2), (l.w - 1.7, pi / 2)) if wide else ((l.w - 1.5, pi / 2),):
            g.item(l, "desk", F.desk, u, v, t, (1.5, .75, .76), s, mat="planks#5b3a25" if law else "planks#a07b52"); k = 1 if t < 0 else -1; g.item(l, "chair", F.chair, u - k * .8 * -1 * -1, v, t, s=s, seat="paint#2f2f31"); g.item(l, "visitor", F.chair, u + k * .95, v + .3, t + pi, s=s)
        g.item(l, "files", F.cabinet, .45, v + 1.5, -pi / 2, (.46, .6, 1.32), s, build="metalSheet"); g.item(l, "files", F.cabinet, l.w - .45, v + 1.5, pi / 2, (.46, .6, 1.32), s, build="metalSheet")
        if law and wide:
            g.onwall(l, "diploma", F.picture, "L", v, s, w=.5, h=.4, z=1.6); g.onwall(l, "diploma", F.picture, "R", v, s, w=.5, h=.4, z=1.6)
    if law:
        g.item(l, "table", F.table, l.w / 2, v1 - 2.4, 0, (3.0, 1.2, .77), s, w=3.0, d=1.2, post=False, top=D, leg=D)
        for i in range(4):
            for q in (-1, 1):
                g.item(l, "chair", F.chair, l.w / 2 - 1.1 + i * .72, v1 - 2.4 + q * .95, 0 if q > 0 else pi, s=s, mat=D, seat="paint#5b2420")
        for u in (l.w * .25, l.w * .75):
            g.item(l, "lawbooks", F.shelf, u, v1 - .35, 0, (2.8, .36, 2.5), s, w=2.8, h=2.5, d=.34, boards=6, kind="books", mat=D)


def coffee(g, l, deep):
    g.hang(l, .7, deep, 4, c=760, u=(.22, .5, .8), drop=1.1, color="#ffcb92")
    g.item(l, "counter", F.counter, 5.4, deep - 2.9, 0, (4.8, .7, 1.08), 0, w=4.8, d=.65, h=1.08, face="planks#8a6540", build="woodDoor"); g.item(l, "espresso", F.espresso, 4.4, deep - 2.9, pi, z=1.08); g.item(l, "grinder", F.grinder, 3.6, deep - 2.9, pi, z=1.08); g.item(l, "register", F.register, 7.2, deep - 2.9, pi, z=1.08)
    g.item(l, "backs", F.shelf, 4.2, deep - .5, 0, (2.8, .4, 2.2), 0, w=2.8, d=.4, kind=("jars", "boxes"), mat=W); g.item(l, "sacks", F.sack, 7.2, deep - .8, 0, (.8, .6, .7), 0, n=3); g.item(l, "pastries", F.case, 6.2, deep - 2.2 - 1.6, 0, (1.3, .55, 1.03), 0, w=1.3, kind="jars")
    g.tables(l, [(1.3, 2.0), (3.6, 2.4), (6.2, 2.0), (1.3, 4.6), (3.8, 5.2), (6.6, 4.9), (1.3, 7.4), (3.6, 8.2), (6.8, 7.8)], "round", chairs=2)
    g.item(l, "sofa", F.sofa, l.w - .7, 3.4, pi / 2, (1.9, .85, .85), 0, mat="canvas#5a4a3a"); g.item(l, "sofa", F.sofa, .7, 10.2, -pi / 2, (1.9, .85, .85), 0, mat="canvas#6b5a40"); g.item(l, "rug", F.rug, l.w - 2.0, 3.4, pi / 2)
    for i in range(5):
        g.onwall(l, "art", F.picture, "L", 1.8 + i * 1.9, w=.8, h=.6, z=1.6)
    g.onwall(l, "chalk", lambda m: [m.box((-1.1, 0, 1.5), (1.1, .04, 2.9), "paint#2a302d", "y")] + [m.box((-.9, .04, 2.7 - .14 * i), (-.9 + F.rng.uniform(.6, 1.7), .045, 2.73 - .14 * i), F.CREAM, "y") for i in range(8)], "R", deep - 3)
    for u in (.6, l.w - .6):
        g.item(l, "plant", F.plant, u, .8, h=1.4)


def diner(g, l, deep):
    """The Squire: vinyl booths, a counter and a chequered floor, with a real kitchen behind."""
    m = F and None
    def tiles(m):
        n = int(l.w / .45); k = int((deep - .4) / .45)
        for i in range(n):
            for j in range(k):
                if (i + j) % 2:
                    x, y = -l.w / 2 + .1 + i * .45, .2 + j * .45 - deep / 2; m.poly([(x, y, .006), (x + .45, y, .006), (x + .45, y + .45, .006), (x, y + .45, .006)], "paint#2a2726@0.2")
    g.item(l, "tiles", tiles, l.w / 2, deep / 2)
    g.hang(l, .8, deep, 4, shape="globe", c=780, u=(.26, .74), drop=.9, size=.17, color="#ffe2bc")
    g.item(l, "counter", F.counter, 1.95, 6.8, -pi / 2, (6.4, .6, 1.02), 0, w=6.4, h=1.02, top=F.RED, face=F.STEEL, build="woodDoor")
    for i in range(8):
        g.item(l, "stool", F.stool, 2.75, 4.0 + i * .8, metal=True, h=.72)
    g.item(l, "backs", F.shelf, .4, 6.0, -pi / 2, (3.0, .4, 1.9), 0, w=3.0, h=1.9, d=.4, boards=4, kind=("jars", "boxes"), mat=F.STEEL); g.item(l, "coffee", F.espresso, 1.95, 4.4, pi / 2, z=1.02); g.item(l, "register", F.register, 1.95, 9.4, pi / 2, z=1.02)
    for v in (2.2, 4.2, 6.2, 8.2, 10.2):
        for k in (-.74, .74):
            g.item(l, "booth", F.booth, l.w - .72, v + k, 0 if k < 0 else pi, (1.25, .55, 1.1), 0, w=1.25, back=1.1, mat="paint#8c2a24", frame=F.CREAM)
        g.item(l, "table", F.table, l.w - .75, v, 0, (1.1, .65, .75), 0, w=1.1, d=.65, top=F.CREAM); g.item(l, "setting", F.setting, l.w - .75, v, pi / 2)
    for i in range(6):
        g.onwall(l, "photo", F.picture, "R", 1.6 + i * 1.7, w=.45, h=.36, z=1.55)
    g.tables(l, [(l.w * .58, 2.4), (l.w * .56, 11.8)], "round", chairs=3, seat=F.STEEL, top=F.CREAM)
    g.item(l, "pies", lambda m: [m.lathe((.0, 0, 1.02), [(.2, 0), (.2, .012), (.02, .03), (.02, .12), (.19, .13), (.19, .14)], F.STEEL, 12), m.lathe((0, 0, 1.165), [(.14, 0), (.165, .05), (.12, .07), (0, .075)], "paint#c08a4a", 11)], 1.95, 5.6); g.item(l, "napkins", lambda m: [[m.box((y - .05, -.06, 1.02), (y + .05, .06, 1.14), F.STEEL), m.lathe((y + .13, .02, 1.02), [(.024, 0), (.026, .13), (.01, .17), (0, .18)], ("paint#a32620", "paint#d9a62b")[i % 2], 6)] for i, y in enumerate((-1.6, -.4, .8, 2.0))], 1.95, 6.8, -pi / 2)
    g.onwall(l, "menu", lambda m: [m.box((-1.6, 0, 1.95), (1.6, .05, 2.85), "paint#26302b", "y")] + [m.box((-1.45 + 1.05 * (i % 3), .05, 2.68 - .12 * (i // 3)), (-1.45 + 1.05 * (i % 3) + F.rng.uniform(.4, .85), .054, 2.72 - .12 * (i // 3)), F.CREAM, "y") for i in range(17)], "L", 9.4)


def parrot(g, l, deep):
    g.hang(l, .8, deep, 4, c=640, u=(.3, .74), drop=1.0, color="#ffb871")
    bar(g, l, 1.9, 6.8, 5.2, pi / 2)
    g.item(l, "pool", lambda m: [m.box((-1.25, -.7, .68), (1.25, .7, .84), D), m.poly([(-1.12, -.57, .845), (1.12, -.57, .845), (1.12, .57, .845), (-1.12, .57, .845)], "canvas#2f6a45")] + [m.box((x - .07, y - .07, 0), (x + .07, y + .07, .68), D, "zZ") for x in (-1.1, 1.1) for y in (-.55, .55)] + [m.lathe((F.rng.uniform(-.9, .9), F.rng.uniform(-.4, .4), .845), [(.012, 0), (.028, .028), (.012, .055), (0, .057)], F.rng.choice(F.SPINES), 7) for _ in range(9)], l.w - 1.9, 11.6, pi / 2, (2.5, 1.4, .85), 0)
    g.onwall(l, "cues", lambda m: [m.tube([(-.4 + .16 * i, .05, .3), (-.4 + .16 * i, .05, 1.75)], .012, W, 5) for i in range(6)], "R", 13.6)
    g.tables(l, [(l.w - 1.0, 2.0), (l.w - 1.0, 4.2), (l.w - 1.0, 6.4), (l.w - 1.0, 8.4)], "round", chairs=3, seat=D)
    g.onwall(l, "neon", lambda m: m.tube([(-.6, .06, 2.0), (-.3, .06, 2.4), (.1, .06, 2.45), (.45, .06, 2.2), (.2, .06, 2.05), (.6, .06, 1.85)], .015, "paint#7dffb0!1", 5), "R", 4.6)


def cigars(g, l, deep):
    g.hang(l, .8, deep, 4, c=640, u=(.5,), drop=1.0, color="#ffbf80")
    for v in (2.2, 4.4, 6.6, 8.8):
        g.item(l, "humidor", F.shelf, .4, v, -pi / 2, (2.0, .4, 2.3), 0, w=2.0, h=2.3, d=.4, boards=6, kind="boxes", mat="planks#5a3520")
    g.item(l, "case", F.case, 2.2, 5.4, -pi / 2, (3.2, .55, 1.03), 0, w=3.2, kind="boxes", mat="planks#5a3520"); g.item(l, "register", F.register, 2.2, 7.4, pi / 2, z=1.03)
    for v in (2.4, 4.0, 9.8, 11.4):
        g.item(l, "club", F.sofa, l.w - .75, v, pi / 2, (.95, .85, .85), 0, w=.95, mat="paint#4b2a1e")
    g.item(l, "low", F.round_table, l.w - 1.6, 3.2, h=.5, r=.32); g.item(l, "low", F.round_table, l.w - 1.6, 10.6, h=.5, r=.32); g.item(l, "rug", F.rug, l.w - 1.5, 3.2, pi / 2); g.item(l, "chief", lambda m: [m.box((-.25, -.25, 0), (.25, .25, .2), D), m.lathe((0, 0, .2), [(.2, 0), (.24, .5), (.2, .9), (.26, 1.2), (.09, 1.42), (.12, 1.5), (.13, 1.64), (0, 1.78)], "planks#8a5a35", 9)], l.w - .7, 7.0, 0, (.5, .5, 1.95), 0)


def tattoo(g, l, deep, u0=0.0):
    """Beds, trolleys and walls of flash."""
    w = l.w - u0; g.tubes(l, .7, deep, 4, c=1050, u=((u0 + w * .3) / l.w, (u0 + w * .75) / l.w))
    for i in range(4):
        v = 4.6 + i * 2.5
        g.item(l, "bed", F.tattoo_bed, u0 + 1.4, v, -pi / 2 + .1, (1.25, .65, .7), 0); g.item(l, "trolley", F.trolley, u0 + .6, v + .9, 0, (.5, .36, .85), 0, build="metalSheet"); g.item(l, "stool", F.stool, u0 + 1.4, v + .95, metal=True, h=.55, seat=F.BLACK)
        g.item(l, "screen", lambda m: [m.box((-1.0, -.03, .1), (1.0, .03, 1.75), "paint#2a2a2c")], u0 + 1.3, v + 1.35, 0, (2.0, .1, 1.75), 0)
    for i in range(11):
        for k in range(2):
            g.onwall(l, "flash", F.sheet, "R", 1.3 + i * 1.05, w=.8, h=.85, z=1.0 + k * .95, ink=(F.BLACK, F.RED, "paint#2f5a4a", "paint#a87a2a"), n=9)
    g.item(l, "desk", F.counter, u0 + w - 2.6, 3.4, 0, (2.4, .6, 1.05), 0, w=2.4, face=F.BLACK, top=F.RED); g.item(l, "register", F.register, u0 + w - 2.0, 3.4, pi); g.item(l, "jewels", F.case, u0 + w - 2.4, 6.6, 0, (1.8, .55, 1.03), 0, w=1.8, kind="minis", mat=F.BLACK)
    g.item(l, "sofa", F.sofa, u0 + w - .75, 9.4, pi / 2, (1.9, .85, .85), 0, mat="paint#6b1f1f"); g.item(l, "plant", F.plant, u0 + w - .6, 11.4, h=1.5)


def pawn(g, l, deep):
    """The case the players open: guns and gold behind a cage, guitars on the wall."""
    g.tubes(l, .7, deep, 4, c=1150, u=(.2, .5, .8))
    for i, u in enumerate((3.0, 6.0, 9.0)):
        g.item(l, "case", F.case, u, 5.4, 0, (2.8, .55, 1.03), 0, w=2.8, rows=1 if i % 2 == 0 else 2, kind=("minis", "boxes", "minis")[i])
    g.item(l, "register", F.register, 8.2, 5.4, pi, z=1.03)
    for u in (3.6, 6.4):
        x, y = l.at(u, 8.6); g.put(f"{l.key}_rifles", F.rifles, x, y + .02, l.z, 0, w=2.4, n=10)
    g.item(l, "gunwall", lambda m: m.box((-3.0, -.08, 0), (3.0, 0, 2.4), D, "z"), 5.0, 8.7, 0, (6.0, .16, 2.4), 0)
    for i in range(7):
        g.onwall(l, "guitar", F.guitar, "R", 1.6 + i * .75, up=1.2, mat=F.rng.choice(["planks#a3622e", "paint#8e2a24", "paint#2b2b2b", "planks#c79a55", "paint#3b5f7a"]))
    for i in range(3):
        g.item(l, "junk", F.shelf, .42, 2.2 + i * 2.2, -pi / 2, (2.0, .45, 2.1), 0, w=2.0, h=2.1, d=.45, kind=("boxes", "books", "boxes"), mat="steel#8d8e8a")
    g.item(l, "bikes", F.bicycle, 2.2, 3.0, .4); g.item(l, "amps", F.amp, l.w - .9, 7.6, pi / 2, (.65, .35, .6), 0); g.item(l, "tv", lambda m: F.monitor(m, 0, 0, 0), 6.0, 5.4, 0, up=1.03)
    g.item(l, "drums", F.drums, l.w - 2.0, 3.0, -.4, (1.4, 1.0, .9), 0); g.item(l, "saw", F.crate, 4.4, 2.6, .3, (.6, .45, .4), 0)


def games(g, l, deep):
    """Board games to the ceiling, miniatures mid-battle on the tables."""
    g.tubes(l, .7, deep, 4, c=1000, u=(.3, .72), color="#fff0dc")
    for i in range(4):
        g.item(l, "wall", F.shelf, .4, 2.4 + i * 2.3, -pi / 2, (2.2, .4, 2.4), 0, w=2.2, h=2.4, d=.4, boards=6, kind="boxes", mat=W)
    for i in range(3):
        g.item(l, "comics", F.shelf, l.w - .4, 6.4 + i * 2.3, pi / 2, (2.2, .4, 1.9), 0, w=2.2, h=1.9, d=.4, boards=5, kind="books", mat=W)
    for v in (4.2, 7.6, 11.0):
        def battle(m):
            m.box((-.9, -.6, .77), (.9, .6, .78), "carpet#4a5a38"); [m.lathe((F.rng.uniform(-.7, .7), F.rng.uniform(-.45, .45), .78), [(.12, 0), (.07, .08), (0, .11)], "paint#6b7a4c", 6) for _ in range(4)]; F.goods(m, "minis", 1.6, -.5, -.2, .78, .3); F.goods(m, "minis", 1.6, .2, .5, .78, .3)
        g.item(l, "gametable", F.table, l.w / 2, v, 0, (2.0, 1.3, .77), 0, w=2.0, d=1.3, h=.77, post=False); g.item(l, "battle", battle, l.w / 2, v)
        for a in (-.55, .55):
            g.item(l, "chair", F.chair, l.w / 2 + a, v - .95, pi); g.item(l, "chair", F.chair, l.w / 2 + a, v + .95, 0)
    g.item(l, "cards", F.case, l.w - 1.2, 3.2, pi / 2, (2.4, .55, 1.03), 0, w=2.4, kind="minis"); g.item(l, "register", F.register, l.w - 1.2, 2.4, -pi / 2, z=1.03)
    g.item(l, "dragon", lambda m: [m.tube([(-.5, 0, 0), (-.2, .05, .16), (.15, 0, .2), (.4, 0, .45), (.6, 0, .5)], .07, "paint#7a2a24", 7), m.poly([(-.1, .05, .2), (.2, .05, .2), (.15, .7, .55), (-.3, .6, .5)], "paint#8e3a2a"), m.poly([(-.3, .6, .5), (.15, .7, .55), (.2, .05, .2), (-.1, .05, .2)], "paint#8e3a2a"), m.poly([(.2, -.05, .2), (-.1, -.05, .2), (-.3, -.6, .5), (.15, -.7, .55)], "paint#8e3a2a"), m.poly([(.15, -.7, .55), (-.3, -.6, .5), (-.1, -.05, .2), (.2, -.05, .2)], "paint#8e3a2a")], l.w - 1.2, 3.9, 0, up=1.03)


def framer(g, l, deep):
    g.hang(l, .8, deep, 4, shape="spot", c=720, u=(.2, .5, .8), drop=.25, size=.07, color="#fff0dc")
    for side in "LR":
        for i in range(6):
            for k in range(2):
                g.onwall(l, "frame", F.picture, side, 1.6 + i * 1.5, w=F.rng.uniform(.6, 1.1), h=F.rng.uniform(.5, .75), z=1.0 + k * .95, frame=F.rng.choice([D, F.BRASS, W, F.BLACK]))
    g.item(l, "table", F.table, l.w / 2, 5.2, 0, (2.6, 1.3, .95), 0, w=2.6, d=1.3, h=.95, post=False); g.item(l, "corners", lambda m: [m.box((-1.1 + .18 * i, -.3, .95), (-.98 + .18 * i, .1, 1.0), F.rng.choice([D, F.BRASS, W, F.BLACK, F.CREAM])) for i in range(12)], l.w / 2, 5.2)
    g.item(l, "counter", F.counter, l.w - 2.6, 8.8, 0, (3.0, .6, 1.05), 0, w=3.0); g.item(l, "register", F.register, l.w - 2.0, 8.8, pi)
    for i in range(3):
        g.item(l, "easel", lambda m: [m.tube([(-.3, .1, 0), (0, 0, 1.7)], .018, W, 4), m.tube([(.3, .1, 0), (0, 0, 1.7)], .018, W, 4), m.tube([(0, -.4, 0), (0, 0, 1.6)], .018, W, 4), F.picture(m, .8, .65, .75)], 2.0 + i * 2.6, 1.3, F.rng.uniform(-.3, .3))
    for i, (u, v) in enumerate(((2.6, 3.4), (l.w - 2.4, 3.2), (l.w - 2.2, 6.6), (2.0, 7.0))):      # bins of prints and mouldings stand about the floor
        g.item(l, "printbin", lambda m: [m.box((-.55, -.4, .1), (.55, .4, .42), W, "Z")] + [F.rbox(m, -.45 + .9 * k / 13, F.rng.uniform(-.04, .04), .3, .012, .62, F.rng.uniform(.42, .62), F.rng.choice(F.SPINES + [F.CREAM, "paint#8fa3b3"]), 0, 0, .16) for k in range(14)] + [m.box((x - .03, y - .03, 0), (x + .03, y + .03, .5), D) for x in (-.52, .52) for y in (-.37, .37)], u, v, .1 * i, (1.1, .8, .8), 0)
    g.item(l, "mouldings", lambda m: [m.tube([(-.7 + .1 * i, .1, 0), (-.72 + .1 * i, -.12, 2.3 + .1 * (i % 3))], .022, F.rng.choice([D, F.BRASS, W, F.BLACK, F.CREAM]), 4) for i in range(15)], l.w - 3.2, deep - .35, 0); g.item(l, "rug", F.rug, l.w / 2, 3.2, 0, w=2.6, d=1.7)
    g.item(l, "stock", lambda m: [m.box((-.6 + .1 * i, -.5, 0), (-.57 + .1 * i, .5, 1.0 + .1 * (i % 3)), F.rng.choice([D, W, F.BRASS])) for i in range(12)], 2.2, 9.6, 0, (1.3, 1.0, 1.1), 0)


def museum(g, l, deep):
    """Panels, cases and a schoolroom desk under a flag."""
    g.hang(l, .8, deep, 5, shape="spot", c=760, u=(.22, .5, .78), drop=.25, size=.07, color="#ffeeda")
    for i, (u, v, t) in enumerate(((2.9, 3.6, pi / 2), (6.2, 5.4, pi / 2), (3.2, 7.6, 0), (6.6, 9.4, 0))):
        g.item(l, "panel", lambda m: [m.box((-1.1, -.05, .1), (1.1, .05, 2.2), ("paint#2f4a5f", "paint#7a2f2a", "paint#d8cfb8", "paint#3f5a48")[i]), F.picture(m, .8, .6, 1.2, frame=F.WHITE), m.box((-.95, .05, .5), (.95, .06, 1.0), F.CREAM, "y"), m.box((-1.15, -.2, 0), (-1.05, .2, .12), F.IRON), m.box((1.05, -.2, 0), (1.15, .2, .12), F.IRON)], u, v, t, (2.2, .2, 2.2), 0)
    for u, v in ((1.2, 5.6), (l.w - 1.2, 7.4), (l.w / 2, 11.6)):
        g.item(l, "case", F.case, u, v, 0, (1.4, .55, 1.0), 0, w=1.4, kind="books", mat=W)
    g.item(l, "podium", lambda m: m.box((-.35, -.25, 0), (.35, .25, 1.15), W), l.w / 2, 2.2, 0, (.7, .5, 1.15), 0)
    for i in range(7):
        g.onwall(l, "photo", F.picture, "L" if i % 2 else "R", 2.0 + i * 1.5, w=.8, h=.62, z=1.4)
    for r in range(3):
        for i in range(3):
            g.item(l, "desk", F.table, 2.4 + i * 1.3, 13.4 + r * 1.2, w=.6, d=.45, h=.68, post=False); g.item(l, "chair", F.chair, 2.4 + i * 1.3, 14.0 + r * 1.2, 0)


def gifts(g, l, deep):
    g.hang(l, .7, deep, 4, c=780, u=(.28, .72), drop=.9, color="#ffd9ae")
    for v in (2.4, 4.6, 6.8, 9.0):
        g.item(l, "shelf", F.shelf, .36, v, -pi / 2, (2.0, .36, 2.1), 0, w=2.0, d=.35, kind=("jars", "boxes", "cloth"), mat=F.CREAM); g.item(l, "shelf", F.shelf, l.w - .36, v, pi / 2, (2.0, .36, 2.1), 0, w=2.0, d=.35, kind=("books", "jars"), mat=F.CREAM)
    for v in (3.4, 6.2):
        g.item(l, "table", F.table, l.w / 2, v, 0, (1.4, 1.0, .78), 0, w=1.4, d=1.0, post=False, top=F.CREAM, leg=F.CREAM); g.item(l, "goods", lambda m: [F.goods(m, "jars", 1.2, -.4, -.05, .78, .25), F.goods(m, "boxes", 1.2, .05, .42, .78, .22)], l.w / 2, v)
    g.item(l, "desk", F.counter, l.w / 2, deep - 1.7, 0, (2.2, .6, 1.05), 0, w=2.2, face=F.GREEN); g.item(l, "register", F.register, l.w / 2 + .4, deep - 1.7, pi); g.item(l, "spinner", lambda m: [m.box((-.2, -.2, .3 + .3 * k), (.2, .2, .33 + .3 * k), F.IRON) for k in range(5)] + [m.box((-.02, -.02, 0), (.02, .02, 1.7), F.IRON)] + [m.box((-.21, -.18, .4 + .3 * k), (-.2, .18, .58 + .3 * k), F.rng.choice(F.SPINES)) for k in range(4)], 1.6, 1.7)


def theatre(g, l, deep):
    """The Mark: foyer, a raked floor of seats and a small stage under a dead screen."""
    st = deep - 5.4
    g.hang(l, .8, 5.6, 2, shape="globe", c=800, u=(.25, .75), drop=1.2, size=.2); g.item(l, "box", F.counter, l.w / 2, 3.2, 0, (2.6, .7, 1.05), 0, w=2.6, face=F.RED, build="woodDoor"); g.item(l, "register", F.register, l.w / 2, 3.2, pi); g.item(l, "candy", F.case, 2.4, 4.4, -pi / 2, (2.0, .55, 1.03), 0, w=2.0, kind="boxes")
    for side, k in (("L", 1.4), ("R", 1.4), ("L", 3.6), ("R", 3.6)):
        g.onwall(l, "poster", F.sheet, side, k, w=.9, h=1.3, z=1.1, back=F.rng.choice(["paint#7a2f2a", "paint#d8b46a", "paint#2f4a5f"]), n=8)
    rows = int((st - 8.2) / 1.05)
    for r in range(rows):
        v = 7.8 + r * 1.05
        for i in range(13):
            u = 2.6 + i * .62 + (1.7 if i > 6 else 0)
            if u < l.w - 2.2 and F.rng.random() < .9:
                g.item(l, "seat", lambda m: m.box((-.26, -.2, .1), (.26, .25, .46), "canvas#6d2226", "z").box((-.26, -.3, .1), (.26, -.2, .95), "canvas#6d2226", "z"), u, v, pi)
        for a, b in ((2.3, 6.6), (8.35, 12.0)):
            g.item(l, "rowblock", lambda m: m.box((-.02, -.02, 0), (.02, .02, .02), D), (a + b) / 2, v, 0, (b - a, .35, .85), 0)
    x1, y1 = l.at(.6, st); x0, y0 = l.at(l.w - .6, deep - .2); z = l.z + .7
    for i in range(5):
        a, b = x0 + 1.4 + (x1 - x0 - 2.8) * i / 5, x0 + 1.4 + (x1 - x0 - 2.8) * (i + 1) / 5; g.floor(f"markstage{i}", a, y0, b, y1, z, "woodFloor", "woodFloor#4b3527@0.3", "planks#2f241c", .68, 0, inside=1)
    for sx, x in ((1, x0 + .7), (-1, x1 - .7)):
        g.stairs(f"markstep{sx}", x, y1 - .4, pi, 1.3, l.z, z, 0, run=1.15, tread="planks#5b4230", side="planks#3a2b20", solid=True, build="woodFloor", inside=1); g.floor(f"markwing{sx}", x - .7, y0, x + .7, y1 - 1.55, z, "woodFloor", "woodFloor#4b3527@0.3", "planks#2f241c", .68, 0, inside=1)
    cx = (x0 + x1) / 2; g.put("screen", lambda m: [m.box((-4.2, -.03, .9), (4.2, .0, 4.6), F.WHITE)] + [m.box((s * 4.3 - .5, -.05, 0), (s * 4.3 + .5, .12, 5.0), "canvas#5a1f22") for s in (-1, 1)], cx, y0 + .2, z)
    for x in (cx - 3.4, cx + 3.4):
        g.put("speaker", F.speaker, x, y0 + 1.6, z, 0, (.55, .5, 1.3), 0)
    g.put("lectern", lambda m: m.box((-.3, -.22, 0), (.3, .22, 1.1), D), cx - 1.4, y1 - 1.0, z, pi, (.6, .45, 1.1), 0)
    zc = l.levels[-1] - .26
    for i in range(4):
        for q in (.2, .8):
            x, y = l.at(l.w * q, 9.5 + i * (st - 10.5) / 3); g.pend(x, y, l.zc if hasattr(l, "zc") else zc, 3.4, "globe", "#ffd0a0", 620, 9, .24)
    for i, c in enumerate(("#ffd0a0", "#ff9a6a", "#a0b8ff")):
        g.pend(cx - 3 + 3 * i, y1 - .5, l.zc if hasattr(l, "zc") else zc, 2.2, "cone", c, 900, 9, .12)
    g.place(f"{l.title}, stage", cx, y1 - 1.6, z, "room")


def forge(g, x, y, z=None):
    """A smithy under the bank's drive-through roof."""
    g.stand("hearth", lambda m: [m.box((-.9, -.6, -.4), (.9, .6, .8), "fieldstone#8d8272", "z"), m.box((-.65, -.38, .8), (.65, .38, .84), "charred#241d18"), m.box((-.9, -.6, .8), (.9, -.45, 1.5), "fieldstone#8d8272"), m.grid([[(-.95, -.65, 1.8), (.95, -.65, 1.8), (.95, .65, 1.8), (-.95, .65, 1.8)], [(-.25, -.45, 2.7), (.25, -.45, 2.7), (.25, 0, 2.7), (-.25, 0, 2.7)]], "rust#6a5040", True, False)], x, y, 0, (1.8, 1.2, 1.5), "studStone")
    g.lamp(x, y + .1, g.ground(x, y) + 1.05, "flame", "#ff7a30", 520, 11, .3, "fire")
    g.stand("anvil", F.anvil, x + .3, y + 1.9, .3, (.6, .5, .8), "steelColumn"); g.stand("bellows", lambda m: [m.box((-.3, -.5, .5), (.3, .5, .58), D), m.box((-.3, -.5, .85), (.3, .5, .93), D), m.box((-.27, -.47, .58), (.27, .47, .85), "canvas#5a4030"), m.box((-.3, -.05, 0), (.3, .05, .5), W)], x - 1.7, y, pi / 2, (.7, 1.0, .95))
    g.stand("trough", lambda m: [m.box((-.7, -.25, 0), (.7, .25, .5), W, "Z"), m.box((-.64, -.2, .1), (.64, .2, .42), "paint#26343a@0.0")], x + 2.0, y + .6, pi / 2, (1.4, .5, .5)); g.stand("weapons", F.spears, x - 1.8, y + 2.4, pi / 2, (1.4, .6, .9))
    g.stand("scrap", lambda m: [m.box((F.rng.uniform(-.7, .5), F.rng.uniform(-.5, .4), .1 * i), (F.rng.uniform(.0, .8), F.rng.uniform(-.1, .5), .1 * i + .06), F.rng.choice(["steel#8b8c88", "paint#a5261e", "rust#7a5a44", "paint#d8d8d2"])) for i in range(9)], x + 2.4, y + 2.6, .3, (1.5, 1.0, .9), "metalSheet"); g.stand("coal", lambda m: m.lathe((0, 0, 0), [(.7, 0), (.45, .3), (.1, .48), (0, .5)], "charred#1f1b18", 9), x - 3.0, y + .8, 0, (1.2, 1.2, .5))
    g.place("Forge", x, y + 2.8, g.ground(x, y + 2.8))
