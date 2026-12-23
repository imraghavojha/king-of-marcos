"""North side, east half: Black Rabbit, the Toproom and the Perch, Harvers with its balcony and roof bar, the stone building."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import trades as T  # noqa: E402
from block import Block, IRON, Lot, M, pi  # noqa: E402

STONE, RED, CREAM = "ashlar#d3cbb8@0.45", "brickRed#93492f@0.45", "ashlar#cdba93@0.45"
g = Block(HERE, [
    Lot("A", 20.3, 30.3, -20.0, 19.0, 1.55, (4.0, 3.7), par=.9, skin=STONE, side="brickRed#a2583c@0.45", goods="bottles", title="Black Robbit Saloon", cut=1.2, wall="brickOld#8d5f49@0.25", walls={1: "drywall#d8cdb8@0.1"}, floor="planks#5f452f@0.4", escape=True, sidewin=[(1, y, .95, .8, 2.5) for y in (12, 6, 0, -6, -12)]),
    Lot("B", 4.9, 20.3, -20.0, 19.0, .75, (4.7,), par=.75, skin="brickRed#8a4430@0.45", goods="tables", title="The Toproom", cut=.35, wall="brickOld#7d4a38@0.3", floor="planks#5a4230@0.45", ceil="planks#3f3027@0.3", backdoors=[3.0, 11.6]),
    Lot("C", -4.8, 4.9, -20.0, 19.0, .25, (4.4, 4.1), par=1.7, skin=RED, goods="tables", title="Harvers Public House", wall="brickOld#96604a@0.25", floor="planks#6b4c33@0.35", ceil="planks#4b3a2c@0.2", walls={1: "drywall#cfc3a6@0.1"}, escape=True),
    Lot("D", -12.4, -4.8, -20.0, 19.0, -.05, (4.4, 4.2), par=1.0, skin=CREAM, goods="bottles", title="Barfish Lounge", wall="paint#5d6b74@0.15", floor="concrete#8f8a80@0.3"),
    Lot("E", -19.4, -12.4, -20.0, 19.0, -.05, (4.4, 4.2), par=1.0, skin=CREAM, side="stucco#cdbb97@0.45", goods="tables", title="Root Collar Cafe", wall="fieldstone#b8a88a@0.25", floor="tileFloor#a57a5a@0.25", escape=True, backdoors=[6.1], sidewin=[(1, y, .95, .9, 2.5) for y in (14, 9, 4, -1, -6, -11)] + [(0, y, 1.3, 1.0, 2.7) for y in (12, 7)]),
])
L = g.lots
g.stair(L["A"], .85, 25.0, 0, (0,)); g.stair(L["C"], .9, 25.0, 0, (0,)); g.stair(L["C"], .9, 12.6, 0, (1,)); g.stair(L["D"], .85, 25.0, 0, (0,)); g.stair(L["E"], 6.1, 25.0, 0, (0,))
g.shell({("A", "B"): [5.4, 19.6], ("B", "C"): [6.4, 21.0], ("C", "D"): [11.0, 21.2], ("D", "E"): [7.6, 21.0]})
for l in L.values():
    g.climb(l)
for k, s in (("A", 1), ("C", 1), ("E", -1)):
    g.escape(L[k], s)
# ---- A: pale stone, red cornice, raised porch behind a flat canopy.
l = L["A"]; fr = "paint#3c1f1d@0.3"
w = g.front(l, ((1.6, 2.0, .5, 3.2, "win"), (3.8, 1.5, 0, 3.2, "pair"), (6.1, 2.0, .5, 3.2, "win"), (8.4, 1.4, 0, 3.2, "pair")), skin=STONE)
for i, t in ((0, "SALOON"), (2, "LIVE MUSIC")):
    g.lettering(g.shopwindow(w[i], fr, 2, .6, 4, .4), t, .12, .17)
g.entrance(l, w[1], fr); g.entrance(l, w[3], fr)
g.upstairs(l, (1.3, 3.75, 6.2, 8.7), style="arch", w=1.0, lo=.7, hi=2.75, trim="ashlar#e2dbca@0.4", frame="paint#5a2320@0.3")
g.canopy(l, .2, 9.8, l.z + 3.4, 2.5, "paint#6b2a24@0.35", .24); g.sign(l, 5.0, l.z + 3.95, 4.6, .5, [("BLACK ROBBIT SALOON", .55, .5)], "paint#1f1d1c@0.2", "paint#e9dfc6", "west", "paint#8a6a35")
g.cornice(l, "paint#7d2f28@0.4"); g.band(l, l.z1 + 3.0, [(0, 0), (.06, .02), (.06, .14), (0, .16)], STONE, 1)
# ---- B: low red brick under one long green striped awning.
l = L["B"]; fr = "paint#24302a@0.3"
w = g.front(l, ((1.9, 2.6, .5, 3.1, "win"), (4.6, 1.5, 0, 3.1, "pair"), (7.4, 2.6, .5, 3.1, "win"), (10.6, 1.5, 0, 3.1, "pair"), (13.4, 2.6, .5, 3.1, "win")))
for i, t in ((0, "TOPROOM"), (2, "46 ON TAP"), (4, "PERCH")):
    g.lettering(g.shopwindow(w[i], fr, 3, .5, 5, .5), t, .1, .2)
g.entrance(l, w[1], fr); g.entrance(l, w[3], fr, title="The Perch")
g.awning(l, .3, 15.1, l.z + 4.0, 1.25, 2.6, ("canvas#3b6a55@0.2", "canvas#e6e2d2@0.25"), .28, strip=.22)
g.sign(l, 4.4, l.z + 4.55, 3.4, .72, [("Toproom", .62, .52, "paint#f0e8d6", "slab")], "paint#a3281f@0.2", frame="paint#e6dfcc@0.2"); g.sign(l, 11.4, l.z + 4.55, 3.0, .72, [("The", .24, .84, "paint#e9dfc6", "serif"), ("PERCH", .5, .4, "paint#e9dfc6", "west")], "paint#2f5240@0.2", frame="paint#d9c69a@0.2")
g.band(l, l.top + .22, [(0, 0), (.07, 0), (.07, .12), (.12, .16), (.12, .28), (0, .3)], l.skin, 0); g.cap(l)
# ---- C: 1878, iron balcony across the first floor, the timber roof bar on top.
l = L["C"]; fr = "paint#2a2725@0.3"
w = g.front(l, ((1.6, 2.0, .45, 3.4, "win"), (4.85, 1.9, 0, 3.4, "pair"), (8.1, 2.0, .45, 3.4, "win")))
for i in (0, 2):
    g.shopwindow(w[i], fr, 2, .6, 4, .45)
g.entrance(l, w[1], fr)
up = g.upstairs(l, (1.3, 3.1, 4.85, 6.6, 8.4), style="segment", ajar=(1, 3), w=1.12, lo=.02, hi=2.75, trim="brickRed#a35a40@0.4", frame="paint#33302d@0.3", bars=(1, 2))
z = l.z1; m = M(); x0, x1, y0, y1 = l.x0 + .1, l.x1 - .1, l.yf + .18, l.yf + 2.7
deck = g.floors("balcony", x0, y0, x1, y1, z, "woodFloor", "planks#7a6048@0.5", storey=1, under="boardBatten#c9b98f@0.3", thickness=.2, supports=",".join(p[0].name for p in l.fronts), edge="paint#8a7440@0.35")
for i in range(4):
    a, b = x0 + (x1 - x0) * i / 4, x0 + (x1 - x0) * (i + 1) / 4; g.rail(f"balconyrail{i}", (a, y1 - .06), (b, y1 - .06), z, 1, mat=IRON)
for x in (x0 + .05, x1 - .05):
    g.rail(f"balconyend{x:.0f}", (x, y0), (x, y1 - .1), z, 1, mat=IRON)
for x in (x0 + .15, -1.7, 1.8, x1 - .15):
    h = l.z1 - .2 - g.ground(x, y1 - .2); g.stand("balconypost", lambda m, h: m.lathe((0, 0, 0), [(.1, 0), (.1, .12), (.06, .2), (.05, h - .2), (.11, h - .04), (.11, h)], "paint#8a7440@0.35", 8), x, y1 - .2, 0, (.16, .16, h), "steelColumn", "column", h=h)
m = M(); m.poly([(x0 - .1, y0, z + 3.35), (x1 + .1, y0, z + 3.35), (x1 + .1, y1 + .1, z + 2.85), (x0 - .1, y1 + .1, z + 2.85)][::-1], "seamMetal#4a4c48").poly([(x0 - .1, y0, z + 3.35), (x1 + .1, y0, z + 3.35), (x1 + .1, y1 + .1, z + 2.85), (x0 - .1, y1 + .1, z + 2.85)], "boardBatten#4d4a42")
for x in (x0 + .1, -1.7, 1.8, x1 - .1):
    m.box((x - .035, y1 - .1, z), (x + .035, y1 - .03, z + 2.9), IRON, "zZ")
g.add(m, "balconyroof", up[2][0])
g.sign(l, 2.0, z + .55, 3.3, .95, [("HARVERS", .42, .56, "paint#efe3c4", "west"), ("78666 ON THE SQUARE", .13, .22, "paint#efe3c4", "sans")], "paint#46201b@0.2", frame="paint#efe3c4@0.2", y=y1 + .04, s=1)
g.sign(l, 4.85, l.top + .75, 3.6, .42, [("1878", .8, .5, "ashlar#d3c6ab", "serif")], None, s=1, out=0, depth=.02); g.band(l, l.top + .25, [(0, 0), (.05, 0), (.05, .12), (0, .12)], "ashlar#c3ab8d", 1); g.cornice(l, "brickRed#8a4430@0.4", big=.8)
rz = l.top                                                  # the roof bar: posts, a rail and a tin roof
for i, (x, y) in enumerate(((l.x0 + .5, 16.6), (.05, 16.6), (l.x1 - .5, 16.6), (l.x0 + .5, 9.8), (l.x1 - 2.2, 9.8), (l.x0 + .5, 3.2), (.05, 3.2), (l.x1 - .5, 3.2))):
    g.put("barpost", lambda m: m.box((-.09, -.09, 0), (.09, .09, 2.9), "planks#5b4634@0.5"), x, y, rz, 0, (.18, .18, 2.9), 3, "woodPost", "column", inside=False)
for i in range(3):
    for j in range(2):
        a, b = l.x0 + .1 + (l.w - .2) * i / 3, l.x0 + .1 + (l.w - .2) * (i + 1) / 3; c, d = 2.6 + 7.4 * j, 2.6 + 7.4 * (j + 1); g.floor(f"barroof{i}{j}", a, c, b, d, rz + 3.05, "steelDeck", "corrugated#8a877c@0.6", "planks#6b5442@0.4", .16, 4, "roof")
for i, (a, b) in enumerate((((l.x0 + .45, 3.2), (l.x0 + .45, 6.4)), ((l.x0 + .45, 6.4), (l.x0 + .45, 9.8)), ((l.x0 + .45, 9.8), (l.x0 + .45, 13.2)), ((l.x0 + .45, 13.2), (l.x0 + .45, 16.6)))):
    g.rail(f"barrail{i}", a, b, rz, 3, mat="planks#5b4634@0.5", build="woodPost", step=.3)
g.put("roofbar", F.counter, 1.6, 8.0, rz, pi / 2, (4.0, .65, 1.1), 3, "woodDoor", inside=False, w=4.0, h=1.1, rail=True); g.put("roofbacks", F.backbar, 3.4, 8.0, rz, pi / 2, (3.0, .5, 2.4), 3, inside=False, w=3.0) if False else None
for x, y in ((-3.0, 14.6), (-.4, 14.4), (-3.2, 11.0), (-2.6, 7.6), (-.8, 5.0), (2.6, 14.8)):
    g.put("rooftable", F.round_table, x, y, rz, 0, (.8, .8, .75), 3, inside=False)
    for a in (.4, 2.5, 4.6):
        g.put("roofchair", F.chair, x + .75 * F.math.cos(a), y + .75 * F.math.sin(a), rz, a + pi / 2, inside=False)
for x in (l.x0 + .6, l.x1 - .6):
    g.string((x, 3.4, rz + 2.8), (x, 16.4, rz + 2.8), .3)
g.string((l.x0 + .6, 16.5, rz + 2.8), (l.x1 - .6, 16.5, rz + 2.8), .3); g.place("Harvers roof bar", -2.0, 12.6, rz, "roof"); g.place("Harvers balcony", 0, l.yf + 1.4, l.z1, "roof")
# ---- D and E: one cream stone front with narrow arched lights over a black awning.
for key, wins in (("D", (1.6, 3.8, 6.0)), ("E", (1.4, 3.5, 5.6))):
    l = L[key]; fr = "paint#1f1f20@0.3"
    w = g.front(l, ((1.75, 2.3, .45, 3.3, "win"), (4.0, 1.4, 0, 3.3, "pair"), (6.2, 1.8, .45, 3.3, "win")) if key == "D" else ((1.5, 2.0, .45, 3.3, "win"), (3.5, 1.3, 0, 3.3, "pair"), (5.5, 2.0, .45, 3.3, "win")))
    p = g.shopwindow(w[0], fr, 2, .55, 4, .4); q = g.shopwindow(w[2], fr, 2, .55, 4, .4); g.entrance(l, w[1], fr)
    g.lettering(p, "OYSTERS" if key == "D" else "Cafe Mondt", .1, .17, "paint#e4e0d2", "serif"); g.lettering(q, "LOUNGE" if key == "D" else "DOWNSTAIRS DINING", .1, .14, "paint#e4e0d2", "serif")
    g.awning(l, .1, l.w - .1, l.z + 4.05, 1.0, 1.8, ("canvas#1d1d1f@0.25",), .36, words="BARFISH LOUNGE" if key == "D" else "ROOT COLLAR CAFE", font="serif")
    g.upstairs(l, wins, style="arch", w=.72, lo=.55, hi=2.75, trim="ashlar#a98a5f@0.4", frame="paint#2a2826@0.3", hood=.16)
    g.band(l, l.top + .15, [(0, 0), (.06, 0), (.06, .12), (0, .12)], CREAM, 1); g.cap(l, "ashlar#a89468@0.5")
g.blade(L["E"], 6.4, 3.0, .85, .7, [("ROOT COLLAR", .26, .64), ("CAFE", .2, .3)], "planks#5a4230", "paint#efe3c4")
for key, us in (("A", (2.0, 8.0)), ("C", (1.0, 8.6)), ("D", (1.2, 6.4)), ("E", (1.0, 6.0))):
    for u in us:
        g.sconce(L[key], u, L[key].z + 4.15)
# ---- inside
l = L["A"]; g.hang(l, .8, 14, 4, c=700, u=(.3, .74), color="#ffbf80"); T.bar(g, l, l.w - 2.0, 10.4, 5.6, -pi / 2); g.tables(l, [(1.4, 2.2), (3.8, 3.4), (1.4, 5.0), (3.8, 6.4), (1.4, 8.0), (3.8, 9.6), (1.6, 11.4)], chairs=3, seat=F.DARK, top=F.DARK); g.item(l, "piano", lambda m: [m.box((-.75, -.3, 0), (.75, .1, 1.25), F.DARK), m.box((-.72, .1, .62), (.72, .42, .72), F.DARK)], 1.6, 13.4, 0, (1.5, .6, 1.25), 0); g.partition(l, 14.6, 0, [(3.0, 1.3), (7.2, 1.3)]); T.kitchen(g, l, 14.8, 19.0, "R"); T.backroom(g, l, 25.6, 38.4, kind=("bottles", "jars"), lamps=2); g.hang(l, 19, 25.5, 1, c=600, u=(.6,))
T.offices(g, l, 1, .5, 9.6); g.partition(l, 10.0, 1, [(4.2, 1.3)]); T.loft(g, l, 1, 26, 38); g.hang(l, 11, 26, 3, 1, "bulb", 420, .5, u=(.6,), size=.05)
l = L["B"]; T.toproom(g, l, 24.0); g.partition(l, 24.2, 0, [(1.6, 1.4), (13.6, 1.4)]); T.kitchen(g, l, 24.4, 31.0, "R"); T.backroom(g, l, 31.4, 38.6, kind=("bottles", "boxes"), lamps=2)
for v in (4.4, 9.0, 13.6, 18.2):
    for u in (5.0, 11.9):
        g.item(l, "post", lambda m: m.box((-.12, -.12, 0), (.12, .12, 4.4), "planks#4a382a@0.4", "zZ"), u, v, 0, (.24, .24, 4.4), 0, build="woodPost", sort="column")
    g.item(l, "beam", lambda m: m.box((-7.5, -.13, 4.1), (7.5, .13, 4.42), "planks#4a382a@0.4", "Z"), l.w / 2, v)
l = L["C"]; T.pub(g, l, 12.0); g.partition(l, 13.4, 0, [(4.4, 1.4)]); T.kitchen(g, l, 13.6, 19.4, "R"); g.partition(l, 26.0, 0, [(5.0, 1.3)]); T.backroom(g, l, 26.2, 38.4, kind=("bottles", "boxes"), lamps=2)
g.hang(l, .6, 11, 3, 1, c=620, u=(.3, .72), color="#ffc184"); g.tables(l, [(2.6, 2.2), (5.0, 2.4), (7.6, 2.2), (4.4, 5.2), (7.4, 5.6), (4.4, 8.2), (7.6, 8.8)], "round", 1, chairs=3); g.item(l, "bar", F.counter, 6.0, 11.4, 0, (4.4, .65, 1.1), 1, w=4.4, h=1.1, rail=True, build="woodDoor"); g.hang(l, 13, 26, 2, 1, "bulb", 420, .5, u=(.6,), size=.05); T.store(g, l, 1, 27, 38)
l = L["D"]; g.hang(l, .8, 13, 4, shape="globe", c=560, u=(.3, .74), color="#c8d8ff", drop=1.0); T.bar(g, l, 1.8, 7.0, 5.4, pi / 2); g.tables(l, [(l.w - 1.1, v) for v in (2.0, 4.2, 6.4, 8.6, 10.8)], "round", chairs=3, seat=F.STEEL, top=F.WHITE); g.partition(l, 13.4, 0, [(4.4, 1.3)]); T.kitchen(g, l, 13.6, 18.6, "R"); T.backroom(g, l, 26.0, 38.4, kind=("bottles", "jars"), lamps=2)
T.loft(g, l, 1, .5, 9.4); g.partition(l, 9.8, 1, [(3.4, 1.2)]); T.loft(g, l, 1, 26.5, 38.0); g.hang(l, 10, 26, 3, 1, "bulb", 420, .5, u=(.65,), size=.05)
l = L["E"]; g.hang(l, .8, 13, 4, c=680, u=(.3, .72), drop=1.5, color="#ffc98f"); g.tables(l, [(1.2, 2.4), (1.2, 4.6), (1.2, 6.8), (1.2, 9.0), (5.4, 2.4), (5.4, 4.6), (3.4, 11.4), (5.6, 9.8)], chairs=4, top="planks#6b4c33"); g.item(l, "counter", F.counter, 3.6, 13.2 - .9, 0, (2.6, .6, 1.05), 0, w=2.6); g.partition(l, 13.4, 0, [(1.4, 1.3)], u1=5.3); T.kitchen(g, l, 13.6, 19.0, "L"); T.backroom(g, l, 26.0, 38.4, kind=("jars", "boxes"), lamps=2)
T.loft(g, l, 1, .5, 9.4); g.partition(l, 9.8, 1, [(3.0, 1.2)]); T.offices(g, l, 1, 26.5, 38.0); g.hang(l, 10, 26, 3, 1, "bulb", 420, .5, u=(.3,), size=.05)
for k, n in (("A", 3), ("B", 4), ("D", 2), ("E", 2)):
    g.rooftop(L[k], n)
g.roofstep("A", "B", 9.0); g.roofstep("B", "C", 14.0); g.roofstep("C", "D", 24.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * .55, 3.4 if k != "B" else 5.0), l.z, "room")
    if l.two:
        g.place(f"{l.title}, upstairs", *l.at(l.w * .5, 7.0 if k != "C" else 6.8), l.z1, "room")
g.place("The Toproom, kitchen", *L["B"].at(4.4, 27.6), L["B"].z, "room")
for x, y, w in ((28.6, 23.4, 2.6), (17.0, 24.6, 2.4), (9.6, 24.6, 2.2), (-8.6, 23.4, 2.2)):
    g.stand("planter", F.planter, x, y, 0, (w, .9, .5), "brick", w=w, d=.9)
g.stand("bin", F.bin_, 22.6, 24.4, 0, (.6, .6, 1.0), "metalSheet"); g.stand("board", lambda m: [m.poly([(-.3, .2, 0), (.3, .2, 0), (.3, 0, .95), (-.3, 0, .95)][::-1], "paint#26302b"), m.poly([(-.3, -.2, 0), (.3, -.2, 0), (.3, 0, .95), (-.3, 0, .95)], "paint#26302b")], 14.2, 24.0, 0, (.6, .4, .95))
g.route("along the block inside, once the walls are open", (21.9, 18.0, 1.55), (21.9, 13.6, 1.55), (18.4, 13.6, .75), (16.6, 13.4, .75), (16.2, 11.5, .75), (8.4, 11.4, .75), (7.4, 12.6, .75), (6.2, 12.6, .75), (3.6, 12.6, .25))
g.save()
