"""East side, north to south: coffee shop, Maylou's, the Squire, Green Carrot, cigars, tattoos, barber, insurance, pizza, pawn, annex."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'buildings'))
from sign_names import NAMES
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import props as P  # noqa: E402
import trades as T  # noqa: E402
from block import Block, Lot, M, pi  # noqa: E402

TAN, PUTTY, MINT, CREAMY = "brickTan#a99168@0.45", "stucco#a99c86@0.4", "paint#c9d6cc@0.35", "stucco#ddd0a8@0.4"
one = dict(par=.9)
g = Block(HERE, [
    Lot("K", 24.0, 33.4, 2.4, 21.4, .95, (4.2,), skin="stucco#cfc3a6@0.4", goods="tables", title="The Toffee Shop", wall="brickOld#a0705a@0.2", floor="woodFloor#9a7146@0.2", backdoors=[2.4], sidewin=[(0, 17.5, 2.2, .7, 3.0), (0, 12.5, 2.2, .7, 3.0), (0, 7.5, 1.4, 1.2, 2.8)], cut=.6, **one),
    Lot("M", 17.35, 24.0, -18.0, 20.0, .8, (4.3,), skin="brickRed#9a5138@0.4", goods="tables", title="Maylou's", wall="paint#e3cf9a@0.2", floor="tileFloor#b5a58c@0.3", cut=.5, **one),
    Lot("S", 10.6, 17.35, -18.0, 19.9, .8, (4.3,), skin="brickTan#b9a27a@0.4", goods="tables", title="Cafe on the Squire", wall="paint#e6dcc0@0.1", floor="tileFloor#ded8c8@0.2", cut=.5, **one),
    Lot("P", 3.6, 10.6, -18.0, 19.0, .8, (4.4,), par=1.3, skin=TAN, goods="tables", title="Green Carrot", wall="paint#3f5a48@0.25", floor="planks#54402f@0.45", cut=.5),
    Lot("C", -3.15, 3.6, -15.4, 19.0, .7, (4.3,), par=1.1, skin=CREAMY, goods="tables", title="Hill Country Humider", wall="planks#6e4a31@0.15", floor="woodFloor#6b4629@0.25", cut=.4),
    Lot("T", -17.8, -3.15, -11.4, 20.0, .55, (4.2, 3.8), par=1.5, skin=PUTTY, title="San Marcos Tattoo Emporiom", wall="paint#d6d0c4@0.1", walls={1: "drywall#d8ceb8@0.1"}, floor="concrete#6f6b66@0.25", ceil="paint#d9d6cf@0.1", escape=True, backdoors=[1.2, 13.4]),
    Lot("B", -27.0, -17.8, -6.3, 19.8, .4, (4.3,), par=.95, skin=MINT, goods="cloth", title="San Marcos Barber Stop", wall="paint#dfe6de@0.1", floor="tileFloor#cfc9bb@0.2"),
    Lot("I", -35.9, -27.0, -6.8, 19.8, .25, (4.2,), par=.8, skin="brickRed#8f4a34@0.45", goods="tables", title="Insurance Agancy of San Marcos", wall="drywall#ddd8c8@0.05", floor="carpet#6d7276@0.2"),
    Lot("V", -42.7, -35.9, -17.8, 19.6, .15, (4.1,), par=.9, skin="stucco#c9a07a@0.4", goods="tables", title="Valentina's", wall="brickOld#a9785e@0.25", floor="tileFloor#a8674c@0.25"),
    Lot("W", -55.9, -42.7, -6.4, 18.8, .15, (4.3,), par=1.0, skin="brickTan#b1a288@0.45", side="brickTan#a89a80@0.5", goods="boxes", title="San Marcos Dawn", wall="paint#c9c4b3@0.3", floor="carpet#5c5f58@0.5", backdoors=[3.0, 10.2]),
    Lot("X", -68.6, -55.9, -11.0, 18.4, .1, (4.2, 3.9, 3.9), par=1.0, skin="stucco#c9bfa6@0.35", title="Hays County Annax", wall="drywall#e0dccd@0.05", floor="tileFloor#b8b09e@0.2", ceil="ceilingTile#dedbd0@0.1", escape=True, backdoors=[11.7], sidewin=[(s, y, 1.4, .9, 2.6) for s in (0, 1, 2) for y in (14, 9, 4, -1, -6)]),
])
L = g.lots
g.stair(L["T"], .85, 21.0, 0, (0,)); g.stair(L["T"], 13.8, 21.0, 0, (0, )); g.stair(L["X"], .85, 22.5, 0, (0,)); g.stair(L["X"], 11.8, 22.5, 0, (1,))
g.shell({("K", "M"): [5.6], ("M", "S"): [12.6, 24.0], ("S", "P"): [12.4, 26.0], ("P", "C"): [9.8, 23.0], ("C", "T"): [7.8, 21.0], ("T", "B"): [3.2, 15.4], ("B", "I"): [4.0, 15.0], ("I", "V"): [5.4, 17.4], ("V", "W"): [8.8, 14.6], ("W", "X"): [7.4, 17.0]})
for l in L.values():
    g.climb(l)
g.escape(L["T"], 1); g.escape(L["X"], 1)


def two(l, u1, w1, ud, dw, u2, w2, fr, words=(), ink="paint#d9b45a", font="serif", bulk=.45, head=3.2, sill=.5, **k):
    """The usual front: glass, door, glass."""
    w = g.front(l, ((u1, w1, sill, head, "win"), (ud, dw, 0, head, "pair"), (u2, w2, sill, head, "win")), **k)
    for i, j in enumerate((0, 2)):
        p = g.shopwindow(w[j], fr, 2 if (w1, w2)[i] > 1.5 else 1, .55, 4, bulk)
        if i < len(words) and words[i]:
            g.lettering(p, words[i], .1, .18, ink, font)
    g.entrance(l, w[1], fr, "pair" if dw >= 1.3 else "one")
    return w


# Coffee shop on the corner.
l = L["K"]; two(l, 2.0, 2.8, 4.9, 1.5, 7.5, 2.8, "paint#3b2a22@0.3", ("TOFFEE", "ESPRESSO"), "paint#efe3c4", "script"); g.awning(l, .3, 9.1, l.z + 3.95, .95, 1.6, ("canvas#5a3a2a@0.2", "canvas#d9c9a4@0.2"), .28); g.sign(l, 4.7, l.z + 4.45, 5.2, .6, "The Toffee Shop", "paint#3b2a22@0.2", "paint#efe3c4", "script"); g.cornice(l, "paint#8a7a5c@0.4", big=.8)
# Maylou's, white porch.
l = L["M"]; two(l, 1.55, 2.2, 3.6, 1.3, 5.4, 1.9, "paint#e9e6da@0.3", ("CHICKEN", "PIES"), "paint#b3312a", "sans"); g.canopy(l, .1, 6.5, l.z + 3.35, 2.2, "paint#e9e6da@0.35", .24, posts=4, rods=False, post="paint#e9e6da@0.35", fall=.25); g.sign(l, 3.3, l.z + 4.35, 3.6, .55, "MAYLOU'S", "paint#e9e6da@0.2", "paint#b3312a", "fat", "paint#b3312a"); g.cap(l)
# Cafe on the Squire: dark fascia, cream serif.
l = L["S"]; two(l, 1.6, 2.4, 3.8, 1.4, 5.6, 1.7, "paint#41352a@0.3", ("BREAKFAST", "PIE"), "paint#efe3c4", "script"); g.sign(l, 3.38, l.z + 3.75, 6.0, .6, NAMES['CAFE ON THE SQUARE'], "paint#2c2420@0.2", "paint#efe3c4", "serif", "paint#8a6a35"); g.awning(l, .2, 6.5, l.z + 3.45, .7, 1.3, ("canvas#7d2b28@0.2",), .22); g.band(l, l.top + .3, [(0, 0), (.08, 0), (.08, .16), (0, .16)], "ashlar#d3c6a6@0.4"); g.cornice(l, "ashlar#d3c6a6@0.4", big=.7)
# Green Carrot: tan brick, arches, a carved rider in the wall.
l = L["P"]; w = g.front(l, ((1.7, 1.9, .55, 3.0, "win"), (3.7, 1.2, 0, 3.0, "one"), (5.6, 1.7, .55, 3.0, "win")))
for i, r in ((0, .95), (2, .85)):
    m = M(); o = w[i]["opening"]; m.at = g.matrix(w[i]); m.spandrel(o[0], o[2], o[3] - r * .8, o[3], .0, .2, TAN, 12); m.arch((o[0] + o[2]) / 2, o[3] - r * .8, (o[2] - o[0]) / 2, .24, .18, .26, "brickTan#c2ad84@0.4", 12, rise=.8); m.at = None; g.add(m, "arch", w[i]); g.shopwindow(w[i], "paint#2f2a24@0.3", 2, 0, 1, 0)
g.entrance(l, w[1], "paint#4a3a2c@0.3", "one"); m = M()
for u in (.55, 2.85, 4.5, 6.6):
    x = l.x1 - u; m.box((x - .2, l.yf + .17, l.z - .4), (x + .2, l.yf + .34, l.z + 3.2), TAN, "yz")
g.add(m, "piers", g.on(l, 3.7)); g.band(l, l.z + 3.25, [(0, 0), (.1, 0), (.1, .32), (0, .32)], "brickRed#8f4a30@0.4")
m = M(); y = l.yf + .19; cx, z = l.cx, l.z + 4.75; W = "ashlar#8f7d5c@0.4"
m.arch(cx, z, .5, .09, y, y + .06, W, 18, 0, 2 * pi); m.box((cx - .06, y, z - .38), (cx + .05, y + .07, z + .12), W).lathe((cx, y + .04, z + .12), [(.0, 0), (.09, .04), (.1, .12), (.18, .16), (.09, .18), (.07, .26), (0, .28)], W, 8); m.tube([(cx - .3, y + .05, z - .35), (cx - .05, y + .05, z - .05), (cx + .25, y + .05, z - .3)], .045, W, 5); g.add(m, "rider", g.on(l, 3.5))
g.sign(l, 1.3, z, 1.7, .4, "Green", None, W, "script", out=0, depth=.0); g.sign(l, 5.7, z, 1.7, .4, "Carrot", None, W, "script", out=0, depth=.0); g.cap(l, "ashlar#b09a70@0.5")
# Cigars: yellow and rose stripes.
l = L["C"]; two(l, 1.4, 2.1, 3.4, 1.3, 5.4, 2.1, "paint#4a2c22@0.3", ("CIGAR", "PIPE & ACCS"), "paint#efe3c4", "serif", skin=[(l.z + 3.35, "brickRed#8f4632@0.4"), (99, CREAMY)]); g.awning(l, .05, 6.7, l.z + 3.7, 1.15, 1.9, ("canvas#d9a94a@0.2", "canvas#b9788c@0.2"), .3, strip=.3); g.sign(l, 3.2, l.z + 4.55, 2.5, .8, [("HILL COUNTRY", .2, .78, "paint#e9dfc6", "west"), ("HUMIDER", .42, .4, "paint#e9dfc6", "slab")], "paint#6b4436@0.4", frame="paint#8f8778@0.3"); g.cap(l, "ashlar#cfc39c@0.5")
# The tattoo emporium: nine tall lights over a striped tin awning.
l = L["T"]; YB, BR = "brickTan#b39a66@0.4", "brickOld#6d5145@0.4"
w = g.front(l, ((1.2, 1.1, .75, 2.75, "win"), (3.35, 1.1, .75, 2.75, "win"), (5.55, 1.9, 0, 2.6, "pair"), (8.3, 1.2, 0, 2.7, "one"), (10.4, 1.6, 0, 2.7, "pair"), (12.2, 1.0, .75, 2.75, "win"), (13.7, .9, .75, 2.75, "win")), skin=[(l.z + 9, YB)])
for i, t in ((0, "BODY PIERCING"), (1, "512-393-3979"), (5, "OPEN"), (6, "WALK IN")):
    p = g.shopwindow(w[i], "paint#7a2a28@0.3", 1, 0, 1, 0); g.lettering(p, t, -.6, .13, "paint#e9e4d4", "sans")
g.entrance(l, w[2], "paint#8a3432@0.3"); g.entrance(l, w[3], "paint#2a2624@0.3", "one"); g.entrance(l, w[4], "paint#2a2624@0.3")
for u in (2.3, 4.35):
    g.sign(l, u, l.z + 1.85, .36, 1.5, [("T", .16, .84), ("A", .16, .67), ("T", .16, .5), ("T", .16, .33), ("O", .16, .16)] if u < 3 else [("P", .16, .84), ("I", .16, .67), ("E", .16, .5), ("R", .16, .33), ("C", .16, .16)], "paint#a03028@0.2", "paint#e9e4d4", "west", depth=.03)
g.sign(l, 8.3, l.z + 2.95, .5, .3, "118", "paint#2a2624@0.2", "paint#e9e4d4", "sans")
g.awning(l, .05, l.w - .05, l.z + 4.15, 1.2, 2.3, ("paint#453c3b@0.35", "paint#6b5f5a@0.35", "paint#453c3b@0.35", "paint#5b3d3a@0.35"), .05, strip=.21)
m = M(); x0, x1, y = l.x0 + .05, l.x1 - .05, l.yf + 2.5; m.box((x0, y - .02, l.z + 2.62), (x1, y + .03, l.z + 2.95), "paint#1f3a30@0.25"); g.text(m, "SAN MARCOS TATTOO EMPORIOM", l.x1 - 3.4, y + .036, l.z + 2.79, .2, "paint#e9e4d4", "sans", width=5.0); g.add(m, "valance", g.on(l, 5.5))
g.upstairs(l, (1.0, 2.95, 4.45, 6.35, 7.8, 9.2, 10.9, 12.15, 13.7), style="plain", w=.98, lo=.45, hi=2.65, trim="stucco#c2b59c@0.4", frame="paint#5f3e38@0.3")
g.band(l, l.z1 - .02, [(0, 0), (.07, 0), (.07, .2), (0, .2)], "stucco#c2b59c@0.4", 1); g.band(l, l.top - .55, [(0, 0), (.08, 0), (.08, .1), (0, .1)], "stucco#c2b59c@0.4", 1); g.band(l, l.top + .05, [(0, 0), (.1, 0), (.1, .1), (.03, .12), (.03, .22), (0, .22)], "stucco#c2b59c@0.4", 1, .42, (.12, .1, .14))
for p, a, b in l.uppers:                                    # the rosette frieze
    m = M(); n = round((b - a) / .6)
    m.box((l.x1 - b, l.yf + .17, l.top + .62), (l.x1 - a, l.yf + .2, l.top + 1.12), "paint#a08078@0.35", "y")
    for i in range(n):
        x = l.x1 - b + (b - a) * (i + .5) / n; m.arch(x, l.top + .87, .09, .05, l.yf + .2, l.yf + .225, "stucco#cbbfa8@0.4", 7, 0, 2 * pi)
    g.add(m, "frieze", p)
g.cornice(l, "stucco#bdb29c@0.4", big=.45, brackets=False)
# Barber and its neighbour share a mint front with a row of little arches.
l = L["B"]; two(l, 2.0, 2.6, 4.6, 1.5, 7.3, 2.9, "paint#d6ddd2@0.3", ("WALDRUP", "BARBER STOP"), "paint#e9dfc6", "west"); g.awning(l, .1, 9.1, l.z + 3.75, 1.0, 2.0, ("canvas#1f5a44@0.2",), .22)
for p, a, b in l.fronts:
    m = M(); n = max(1, round((b - a) / .62)); m.box((l.x1 - b, l.yf + .17, l.z + 4.55), (l.x1 - a, l.yf + .21, l.z + 4.62), "paint#4a5a52@0.3", "y")
    for i in range(n):
        x = l.x1 - b + (b - a) * (i + .5) / n; m.arch(x, l.z + 4.3, .23, .05, l.yf + .18, l.yf + .23, "paint#4a5a52@0.3", 7)
    g.add(m, "arches", p)
g.cornice(l, "paint#d6ddd2@0.35", big=.6)
m = M(); x, y = l.x1 - 5.7, l.yf + .42                     # the pole
m.cyl((x, y, l.z + 1.5), .075, .7, "paint#e9e7e0", 12)
for i in range(6):
    m.grid([[(x + .078 * F.math.cos(a / 6 * pi + i * pi / 3 + k * .5), y + .078 * F.math.sin(a / 6 * pi + i * pi / 3 + k * .5), l.z + 1.5 + .7 * k / 6) for a in range(2)] for k in range(7)], "paint#b3312a" if i % 2 else "paint#2f4f9a", False) if i % 2 == 0 or i == 3 else None
m.lathe((x, y, l.z + 2.2), [(.1, 0), (.1, .05), (.06, .1), (0, .14)], F.STEEL, 10).lathe((x, y, l.z + 1.4), [(.05, 0), (.1, .05), (.1, .1)], F.STEEL, 10).box((x - .02, l.yf + .17, l.z + 1.8), (x + .02, y, l.z + 1.86), F.STEEL); g.add(m, "pole", g.on(l, 5.7))
# Insurance, pizza, pawn.
l = L["I"]; two(l, 1.9, 2.6, 4.4, 1.4, 7.0, 2.6, "paint#e2ddcf@0.3", ("AUTO  HOME", "LIFE"), "paint#e9e4d4", "sans"); g.canopy(l, .1, 8.8, l.z + 3.4, 2.0, "paint#e9e6da@0.35", .22, posts=4, rods=False, post="paint#e9e6da@0.35", fall=.2); g.sign(l, 4.4, l.z + 4.3, 6.6, .42, NAMES['INSURANCE AGENCY OF SAN MARCOS'], "paint#e9e6da@0.2", "paint#26406b", "serif"); g.cap(l)
l = L["V"]; two(l, 1.5, 2.1, 3.5, 1.3, 5.4, 2.0, "paint#5a2a22@0.3", ("PIZZA", "SLICES"), "paint#efe3c4", "script"); g.awning(l, .2, 6.6, l.z + 3.75, .9, 1.5, ("canvas#a32b26@0.2", "canvas#e6e0cf@0.2", "canvas#2f6a45@0.2", "canvas#e6e0cf@0.2"), .26); g.sign(l, 3.4, l.z + 4.3, 4.2, .6, "Valentina's", "paint#5a2a22@0.2", "paint#efe3c4", "script"); g.cornice(l, "stucco#d9b48c@0.4", big=.6)
l = L["W"]; fr = "paint#8d9088@0.35"
w = g.front(l, ((1.7, 2.2, .6, 3.0, "win"), (4.6, 2.2, .6, 3.0, "win"), (6.9, 1.5, 0, 3.0, "pair"), (9.0, 1.7, .6, 3.0, "win"), (11.6, 2.0, .6, 3.0, "win")))
for i, t in ((0, "GOLD"), (1, "GUNS"), (3, "CASH"), (4, "LOANS")):
    p = g.shopwindow(w[i], fr, 1, 0, 1, 0); g.lettering(p, t, .65, .3, "paint#e6b12f", "sans"); m = M(); m.at = g.matrix(p); W_, H_ = p["size"][0] / 2, p["size"][1] / 2   # bars behind the glass
    for k in range(int(W_ * 2 / .16)):
        x = -W_ + .1 + .16 * k; m.box((x - .008, -.12, -H_ + .06), (x + .008, -.1, H_ - .06), F.IRON, "zZ")
    m.at = None; g.add(m, "bars", p)
g.entrance(l, w[2], fr); g.sign(l, 6.6, l.z + 3.95, 8.6, .95, [(NAMES['SAN MARCOS PAWN'], .52, .56, "paint#e6b12f", "slab"), ("WE BUY  -  WE SELL  -  WE LOAN", .14, .16, "paint#e9e4d4", "sans")], "paint#23385f@0.25", frame="paint#e6b12f@0.2"); g.cap(l)
m = M(); x, y = l.x1 - 12.4, l.yf + .75
for dx, dz in ((-.2, 0), (.2, 0), (0, -.28)):
    m.lathe((x + dx, y, l.z + 3.1 + dz), [(.001, -.14), (.1, -.1), (.14, 0), (.1, .1), (.001, .14)], "paint#d9a93a", 9)
m.tube([(x, l.yf + .17, l.z + 3.6), (x, y, l.z + 3.55)], .02, F.IRON, 5).tube([(x - .2, y, l.z + 3.2), (x, y, l.z + 3.55), (x + .2, y, l.z + 3.2)], .012, F.IRON, 4); g.add(m, "balls", g.on(l, 12.4))
# County annex, three storeys.
l = L["X"]; fr = "paint#5c5a52@0.3"; w = g.front(l, ((1.8, 2.0, .9, 3.0, "win"), (4.4, 2.0, .9, 3.0, "win"), (6.7, 1.7, 0, 3.0, "pair"), (9.0, 2.0, .9, 3.0, "win"), (11.2, 1.8, .9, 3.0, "win")))
for i in (0, 1, 3, 4):
    g.shopwindow(w[i], fr, 2, 0, 1, 0)
g.entrance(l, w[2], fr); keep = l.fronts
for s in (1, 2):
    g.upstairs(l, (1.6, 3.8, 6.35, 8.9, 11.1), s, style="flat", w=1.3, lo=.9, hi=2.7, trim="stucco#e0d8c4@0.35", frame=fr); g.band(l, l.levels[s] - .06, [(0, 0), (.06, 0), (.06, .22), (0, .22)], "stucco#e0d8c4@0.35", 1)
g.cornice(l, "stucco#e0d8c4@0.35", big=.7, brackets=False); g.sign(l, 6.35, l.z + 3.5, 5.4, .42, "HAYS COUNTY ANNEX", None, "steel#54524b", "serif", out=0, depth=.0)
for key, us in (("K", (1.6, 7.8)), ("S", (1.0, 5.8)), ("P", (3.7,)), ("I", (2.0, 7.0)), ("V", (1.2, 5.6)), ("W", (3.2, 10.0)), ("X", (5.4, 8.0))):
    for u in us:
        g.sconce(L[key], u, L[key].z + (4.75 if key in "KW" else 4.3 if key != "S" else 4.2))
# ---- inside
T.coffee(g, L["K"], 13.6); g.partition(L["K"], 13.8, 0, [(1.4, 1.2), (8.0, 1.2)]); T.backroom(g, L["K"], 14.0, 19.0, kind=("jars", "boxes"))
l = L["M"]; g.hang(l, .8, 11, 4, c=700, u=(.3, .72)); g.tables(l, [(1.2, 2.2), (1.2, 4.4), (1.2, 6.6), (5.4, 2.2), (5.4, 4.6), (5.4, 7.0), (3.3, 8.8)], chairs=2, top=F.RED); g.item(l, "counter", F.counter, 3.6, 10.8, 0, (3.6, .6, 1.05), 0, w=3.6, face=F.RED); g.item(l, "register", F.register, 4.4, 10.8, pi); g.partition(l, 14.0, 0, [(1.3, 1.2)]); T.kitchen(g, l, 14.2, 21.0, "R"); g.partition(l, 21.4, 0, [(2.4, 1.2)]); T.backroom(g, l, 21.6, 37.6, kind=("boxes", "cloth"), lamps=3)
l = L["S"]; T.diner(g, l, 13.6); g.partition(l, 13.8, 0, [(1.2, 1.2), (4.9, 1.3)]); T.kitchen(g, l, 14.0, 21.6, "L"); g.partition(l, 22.0, 0, [(3.4, 1.3)]); T.backroom(g, l, 22.2, 37.6, kind=("boxes", "boxes", "jars"), lamps=3)
T.parrot(g, L["P"], 14.6); g.partition(L["P"], 15.0, 0, [(3.6, 1.3)]); T.backroom(g, L["P"], 15.2, 25.6, kind="boxes", lamps=1); T.backroom(g, L["P"], 27.0, 36.6, kind="boxes", lamps=2)
T.cigars(g, L["C"], 13.0); g.partition(L["C"], 13.2, 0, [(3.4, 1.3)]); T.backroom(g, L["C"], 13.4, 34.0, kind=("boxes", "cloth"), lamps=4)
l = L["T"]; g.lengthwise(l, 7.2, .2, 14.6, 0, [(3.2, 1.6), (11.0, 1.6)]); T.tattoo(g, l, 14.4, 7.2) if False else None
g.tubes(l, .7, 14, 4, c=1000, u=(.12, .36))
for i in range(4):
    v = 5.0 + i * 2.5; g.item(l, "bed", F.tattoo_bed, 1.6, v, -pi / 2 + .1, (1.25, .65, .7), 0); g.item(l, "trolley", F.trolley, .7, v + .9, 0, (.5, .36, .85), 0, build="metalSheet"); g.item(l, "stool", F.stool, 1.6, v + .95, metal=True, h=.55, seat=F.BLACK); g.item(l, "screen", lambda m: m.box((-1.0, -.03, .1), (1.0, .03, 1.75), "paint#2a2a2c"), 1.4, v + 1.35, 0, (2.0, .1, 1.75), 0)
for i in range(12):
    for k in range(2):
        g.onwall(l, "flash", F.sheet, "L", 1.2 + i * 1.05, w=.8, h=.85, z=1.0 + k * .95, ink=(F.BLACK, F.RED, "paint#2f5a4a", "paint#a87a2a"), n=9)
g.item(l, "desk", F.counter, 4.6, 4.2, 0, (2.6, .6, 1.05), 0, w=2.6, face=F.BLACK, top=F.RED); g.item(l, "register", F.register, 5.2, 4.2, pi); g.item(l, "jewels", F.case, 5.6, 7.4, pi / 2, (2.0, .55, 1.03), 0, w=2.0, kind="minis", mat=F.BLACK); g.item(l, "sofa", F.sofa, 6.5, 13.4, pi / 2, (1.9, .85, .85), 0, mat="paint#6b1f1f")
g.hang(l, .7, 14, 4, shape="globe", c=760, u=(.62, .86), drop=.8, color="#ffe2bc"); g.item(l, "counter", F.counter, 11.0, 6.2, 0, (3.6, .6, 1.05), 0, w=3.6); g.item(l, "register", F.register, 11.8, 6.2, pi)
for i in range(4):
    g.item(l, "rack", F.rack, 8.8 + (i % 2) * 3.4, 9.0 + (i // 2) * 2.6, .1, (1.5, .5, 1.55), 0); g.item(l, "shelf", F.shelf, 14.25, 7.6 + i * 2.1, pi / 2, (1.9, .4, 2.1), 0, w=1.9, kind=("cloth", "shoes", "boxes"))
g.partition(l, 14.8, 0, [(3.6, 1.3), (10.6, 1.3)]); T.backroom(g, l, 22.0, 31.2, lamps=2); g.tubes(l, 15, 22, 2, c=900, u=(.3, .7))
T.offices(g, l, 1, .5, 10.4, law=False, tubes=True); g.partition(l, 10.8, 1, [(3.4, 1.3), (11.0, 1.3)]); g.hang(l, 11, 21, 2, 1, "globe", 620, .5, u=(.35, .65)); T.store(g, l, 1, 22.0, 31.0)
T.salon(g, L["B"], 13.0, True); g.partition(L["B"], 13.4, 0, [(4.6, 1.3)]); T.backroom(g, L["B"], 13.6, 26.0, kind=("cloth", "bottles"), lamps=2)
T.offices(g, L["I"], 0, 2.4, 13.0, tubes=True); g.partition(L["I"], 13.2, 0, [(4.4, 1.3)]); T.backroom(g, L["I"], 13.4, 26.4, kind=("books", "boxes"), lamps=2)
l = L["V"]; g.hang(l, .8, 11, 4, c=680, u=(.3, .72), color="#ffc184"); g.tables(l, [(1.2, 2.2), (1.2, 4.4), (1.2, 7.0), (5.6, 2.2), (5.6, 7.2), (3.4, 9.0)], chairs=2, top="canvas#a32b26"); g.item(l, "counter", F.counter, 3.8, 11.4, 0, (3.8, .6, 1.05), 0, w=3.8); g.item(l, "register", F.register, 4.6, 11.4, pi); g.partition(l, 12.6, 0, [(1.2, 1.2)]); T.kitchen(g, l, 12.8, 20.0, "R"); g.partition(l, 20.4, 0, [(3.0, 1.2)]); T.backroom(g, l, 20.6, 37.0, kind=("boxes", "cloth"), lamps=3)
T.pawn(g, L["W"], 11.0); g.partition(L["W"], 11.6, 0, [(2.4, 1.3), (10.4, 1.3)]); T.backroom(g, L["W"], 11.8, 25.0, kind="boxes", lamps=2); g.item(L["W"], "vault", F.fridge, 6.4, 24.0, 0, (1.6, .9, 2.0), 0, w=1.6, mat="paint#3a4a44", build="steelColumn")
l = L["X"]
for s in range(3):
    T.offices(g, l, s, 2.0 if s == 0 else .5, 12.0 if s == 0 else 9.0, tubes=True); g.partition(l, 12.4, s, [(3.6, 1.4), (9.4, 1.4)]); g.tubes(l, 13, 22, 2, s, 950, u=(.35, .65)); T.store(g, l, s, 23.4, 29.0, ("boxes", "books"))
for k, n in (("K", 1), ("M", 3), ("S", 3), ("P", 2), ("C", 2), ("T", 4), ("B", 2), ("I", 2), ("V", 3), ("W", 3), ("X", 3)):
    g.rooftop(L[k], min(n, 2) if k not in "KVI" else 1)
g.roofstep("C", "T", 9.0); g.roofstep("T", "B", 12.0); g.roofstep("W", "X", 9.0); g.roofstep("B", "I", 10.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * .52 if k != "T" else 4.2, 3.0), l.z, "room")
g.place("Tattoo Emporiom, upstairs", *L["T"].at(7.3, 8.6), L["T"].z1, "room"); g.place("County annex, first floor", *L["X"].at(6.3, 7.6), L["X"].levels[1], "room"); g.place("County annex, second floor", *L["X"].at(6.3, 7.6), L["X"].levels[2], "room"); g.place("Cafe on the Squire, kitchen", *L["S"].at(2.0, 20.4), L["S"].z, "room"); g.place("Pawn counter", *L["W"].at(11.4, 7.0), L["W"].z, "spot")
# ---- the bank's drive-through behind the pawn shop, and the smithy in it
l = L["W"]; dx0, dx1, dy = -54.6, -44.0, -17.6; gz = max(g.ground(x, y) for x in (dx0, dx1) for y in (-8, dy))
for x in (dx0 + .5, -49.3, dx1 - .5):
    for y in (-9.2, dy + .6):
        h = gz + 3.9 - g.ground(x, y); g.stand("lanepost", lambda m, h: m.box((-.2, -.2, 0), (.2, .2, h), "brickTan#a89a80@0.5", "zZ").box((-.28, -.28, 0), (.28, .28, .5), "concrete#a39d90", "z"), x, y, 0, (.4, .4, h), "brick", "column", h=h)
g.floors("lanes", dx0, dy, dx1, -8.2, gz + 4.2, "steelDeck", "membrane#c4c0b4@0.5", storey=1, kind="roof", under="boardBatten#d3cfc2@0.4", thickness=.4, edge="paint#24476b@0.35")
m = M(); g.text(m, NAMES['SAN MARCOS SAVINGS'], (dx0 + dx1) / 2, dy - .02, gz + 4.0, .24, "paint#e9e4d4", "serif", face=pi, width=6.0); g.add(m, "lanesign", g.objects["lanes_1_0"])
for x in (-51.9, -46.7):
    g.stand("island", lambda m: [m.box((-.45, -1.6, 0), (.45, 1.6, .18), "concrete#a8a498"), m.box((-.3, -.4, .18), (.3, .4, 1.5), "steel#9a9c98"), m.box((-.31, -.25, .9), (-.3, .25, 1.3), "paint#22303a")], x, -11.4, 0, (.9, 3.2, 1.5), "metalSheet")
g.power = "shops"; g.lamp(-49.3, -10.4, gz + 3.7, "strip", "#fff2dc", 900, 9, 1.2); g.lamp(-49.3, -15.4, gz + 3.7, "strip", "#fff2dc", 900, 9, 1.2)
g.set = "forge"; T.forge(g, -49.3, -13.6); g.set = None
g.hanging("K", 6.1, "TOFFEE", "paint#3b2a22@0.3", "paint#efe3c4", "script"); g.hanging("S", 4.9, "SQUIRE", "paint#2c2420@0.3", "paint#efe3c4", "serif", 2.72); g.hanging("C", 4.45, "CIGARS", "paint#4a2c22@0.3"); g.hanging("B", 5.75, "WALDRUP", "paint#1f5a44@0.3"); g.hanging("V", 4.5, "PIZZA", "paint#a32b26@0.3", "paint#efe3c4", "script")
g.street_boards((("K", 6.2, ("Toffee", "LATTE", "$4")), ("S", 4.9, ("Squire", "BISCUITS", "ALL DAY")), ("V", 4.7, ("Slices", "2 FOR 5"))))
g.save()
