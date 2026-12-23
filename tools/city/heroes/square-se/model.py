"""South side, east half: Scanio & Scania upstairs, counselling rooms, Loans/KAZ, and the Mark."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import props as P  # noqa: E402
import trades as T  # noqa: E402
from block import Block, Lot, M, pi  # noqa: E402

RED, TAN, GREY, CREAM = "brickRed#94533c@0.45", "brickTan#b7a37d@0.4", "brickPainted#c9c5ba@0.4", "stucco#ddd5c2@0.35"
g = Block(HERE, [
    Lot("S", 13.05, 28.6, -14.1, 11.45, .55, (4.4, 4.1), par=1.1, skin=RED, goods="books", title="Scanio & Scania", wall="drywall#d9ceb6@0.05", walls={1: "drywall#ddd2ba@0.05"}, floor="woodFloor#8a5f3c@0.2", escape=True, backdoors=[1.4, 14.0], sidewin=[(1, y, 1.0, .8, 2.7) for y in (9, 6, 3, 0, -3, -6, -9, -12)] + [(0, y, 1.6, .9, 3.0) for y in (7.6, 2.6, -2.4)]),
    Lot("P", 3.3, 13.05, -12.75, 11.35, .55, (4.3, 4.0), par=1.0, skin=TAN, goods="tables", title="Hill Country Counselink", wall="paint#cdd6cf@0.05", floor="carpet#7a7468@0.15"),
    Lot("K", -3.6, 3.3, -12.75, 11.55, .55, (4.3, 4.0), par=.9, skin=GREY, goods="boxes", title="Loans KAZ", wall="paint#d6d2c0@0.15", floor="tileFloor#a9a294@0.3"),
    Lot("T", -20.0, -3.6, -29.0, 12.4, .5, (7.7,), par=2.2, skin=CREAM, side="stucco#cfc6b2@0.45", title="The Mark", wall="paint#8a4a42@0.2", floor="carpet#6b3f3a@0.35", ceil="paint#8d8177@0.1", backdoors=[2.0, 14.4], sidewin=[]),
])
L = g.lots
g.stair(L["S"], .85, 21.2, 0, (0,)); g.stair(L["S"], 14.7, 21.2, 0, (0,)); g.stair(L["P"], .85, 18.6, 0, (0,)); g.stair(L["K"], .85, 18.6, 0, (0,), 1.15)
g.stair(L["K"], 6.0, 9.2, 0, (1,), 1.1)
g.shell({("S", "P"): [6.6, 22.7], ("P", "K"): [6.6, 22.0], ("K", "T"): [3.4, 21.6]})
for l in L.values():
    g.climb(l)
g.escape(L["S"], 1)
# Corner law building: red brick, segmental heads, a bold bracketed cornice.
l = L["S"]; fr = "paint#2f3a34@0.3"; w = g.front(l, ((1.7, 2.3, .55, 3.3, "win"), (4.5, 2.3, .55, 3.3, "win"), (7.75, 1.7, 0, 3.3, "pair"), (11.0, 2.3, .55, 3.3, "win"), (13.8, 2.3, .55, 3.3, "win")))
for i, t in ((0, "ATTORNEYS"), (1, "AT LOW"), (3, "ABSTRACTS"), (4, "TITLES")):
    g.lettering(g.shopwindow(w[i], fr, 2, .55, 4, .4), t, .1, .17)
g.entrance(l, w[2], fr); g.canopy(l, .2, 15.3, l.z + 3.55, 2.2, fr, .2); g.sign(l, 7.75, l.z + 4.05, 6.4, .5, "SCANIO & SCANIA", "paint#26302a@0.2", "paint#d9b45a", "serif", "paint#8a6a35")
g.upstairs(l, (1.4, 3.55, 5.7, 7.75, 9.9, 12.0, 14.15), style="segment", w=1.05, lo=.7, hi=2.95, trim="ashlar#cfc3a8@0.4", frame="paint#e7e2d4@0.3", hood=.2); g.band(l, l.z1 + 3.35, [(0, 0), (.06, 0), (.06, .12), (0, .12)], RED, 1); g.cornice(l, "paint#3f4a42@0.35", big=1.15)
# Counselling rooms: tan brick, three broad windows.
l = L["P"]; fr = "paint#e7e2d4@0.3"; w = g.front(l, ((1.7, 2.4, .7, 3.1, "win"), (4.9, 1.4, 0, 3.1, "pair"), (8.0, 2.4, .7, 3.1, "win"))); g.lettering(g.shopwindow(w[0], fr, 3, 0, 1, 0), "COUNSELINK", .2, .15, "paint#3a5a52"); g.shopwindow(w[2], fr, 3, 0, 1, 0); g.entrance(l, w[1], fr)
g.awning(l, .3, 9.4, l.z + 3.85, .85, 1.4, ("canvas#5d6b58@0.2",), .24, words="HILL COUNTRY COUNSELINK", font="serif"); g.upstairs(l, (1.6, 3.7, 6.05, 8.15), style="flat", w=1.2, lo=.75, hi=2.75, trim="ashlar#d9d0bb@0.4", frame=fr); g.band(l, l.top + .2, [(0, 0), (.07, 0), (.07, .14), (0, .14)], TAN, 1); g.cap(l)
# Loans: grey painted brick.
l = L["K"]; fr = "paint#30343a@0.3"; w = g.front(l, ((1.55, 2.1, .5, 3.2, "win"), (3.5, 1.3, 0, 3.2, "pair"), (5.4, 2.0, .5, 3.2, "win"))); g.lettering(g.shopwindow(w[0], fr, 2, .55, 3, .4), "CASH TODAY", .1, .17, "paint#e6b12f", "sans"); g.lettering(g.shopwindow(w[2], fr, 2, .55, 3, .4), "NO CREDIT", .1, .17, "paint#e6b12f", "sans"); g.entrance(l, w[1], fr)
g.sign(l, 3.45, l.z + 3.8, 5.4, .7, [("LOANS / KAZ 3", .62, .5)], "paint#a32b26@0.2", "paint#f0eadb", "slab"); g.upstairs(l, (1.35, 3.45, 5.55), style="arch", w=1.0, lo=.7, hi=2.85, trim="paint#a9a598@0.4", frame=fr); g.cornice(l, "paint#a9a598@0.4", big=.8)
# The Mark: a blank stepped front, a marquee, poster cases.
l = L["T"]; fr = "paint#2a2425@0.3"; w = g.front(l, ((2.2, 1.6, .7, 2.9, "win"), (6.4, 1.8, 0, 2.8, "pair"), (10.0, 1.8, 0, 2.8, "pair"), (14.2, 1.6, .7, 2.9, "win")), z1=l.top + .9)
for i in (0, 3):
    p = g.shopwindow(w[i], fr, 1, 0, 1, 0, glass="glass"); m = M(); m.at = g.matrix(p); F.sheet(m, 1.2, 1.7, -.85, "paint#b9903f" if i else "paint#8a2f2a", n=9); m.at = None; g.add(m, "poster", p)
g.entrance(l, w[1], fr); g.entrance(l, w[2], fr, title="The Mark, second")
m = M(); y = l.yf + .18; cx = l.cx; t = l.top + .9
for w_, z0, z1_ in ((8.6, t - .1, t + .8), (5.0, t + .8, t + 1.5)):
    m.box((cx - w_ / 2, y - .36, z0), (cx + w_ / 2, y, z1_), CREAM).box((cx - w_ / 2 - .06, y - .42, z1_), (cx + w_ / 2 + .06, y + .08, z1_ + .12), "paint#7a2f2a@0.35")
for x in (-6.4, -3.9, 3.9, 6.4):
    m.box((cx + x - .22, y, l.z + 3.2), (cx + x + .22, y + .16, t - .1), "stucco#e6dfce@0.35", "y")
g.add(m, "crown", g.on(l, 8.2)); g.band(l, t - .16, [(0, 0), (.1, 0), (.14, .1), (.14, .2), (0, .22)], "paint#7a2f2a@0.35")
m = M(); z = l.z + 3.25; f = [(cx - 4.4, y), (cx - 3.4, y + 2.4), (cx + 3.4, y + 2.4), (cx + 4.4, y)]
m.poly([(a, b, z) for a, b in f], "paint#efe6cf@0.1").poly([(a, b, z + 1.1) for a, b in f[::-1]], "membrane#8a867c")
for a, b in zip(f, f[1:]):
    m.poly([(b[0], b[1], z), (a[0], a[1], z), (a[0], a[1], z + 1.1), (b[0], b[1], z + 1.1)], "paint#efe9d8@0.15"); m.tube([(*a, z + .04), (*b, z + .04)], .05, "paint#a32b26@0.2", 5).tube([(*a, z + 1.06), (*b, z + 1.06)], .05, "paint#a32b26@0.2", 5)
g.text(m, "JAN 6  TRIAL AT NOON", cx, y + 2.405, z + .72, .3, "paint#1f1c1c", "sans", width=6.0); g.text(m, "ALL SOULS ATTEND", cx, y + 2.405, z + .32, .26, "paint#1f1c1c", "sans", width=5.0)
for sx in (-1, 1):
    m.tube([(cx + sx * 3.2, y + 2.2, z + 1.1), (cx + sx * 3.2, y, z + 3.0)], .02, F.IRON, 5)
g.add(m, "marquee", g.on(l, 8.2)); m = M(); m.box((cx - .28, y + .1, z + 1.5), (cx + .28, y + 1.5, z + 5.2), "paint#7a2f2a@0.25")
for i, ch in enumerate("THEMARK"):
    for face, sx in ((-pi / 2, 1), (pi / 2, -1)):
        g.text(m, ch, cx + sx * .284, y + .8, z + 4.85 - i * .5, .36, "paint#f0e2b4", "sans", face=face, res=1)
g.add(m, "tower", g.on(l, 8.2))
for a, b in zip(f, f[1:]):
    g.string((*a, z - .06), (*b, z - .06), 0, circuit="shops")
for x in (-2.4, 0, 2.4):
    g.lamp(cx + x, y + 1.3, z - .06, "globe", "#ffe0b0", 420, 7, .1, "shops")
for key, us in (("S", (3.0, 12.4)), ("K", (3.4,))):
    for u in us:
        g.sconce(L[key], u, L[key].z + 4.35)
# ---- inside
l = L["S"]; g.lengthwise(l, 5.6, .2, 12.8, 0, [(5.0, 1.6)]); g.lengthwise(l, 9.9, .2, 12.8, 0, [(5.0, 1.6)]); g.hang(l, .8, 12.6, 3, shape="globe", c=900, u=(.18, .5, .82), drop=.8, size=.18, color="#ffe2bc")
g.item(l, "reception", F.counter, 7.75, 7.0, 0, (2.6, .7, 1.05), 0, w=2.6, build="woodDoor"); g.item(l, "sofa", F.sofa, 6.6, 3.0, -pi / 2, (1.9, .85, .85), 0, mat="paint#4b2a1e"); g.item(l, "rug", F.rug, 7.75, 3.4, 0, w=2.4, d=2.2)
for u, t in ((2.6, 0), (12.9, 0)):
    for v in (3.4, 8.6):
        g.item(l, "desk", F.desk, u, v, pi, (1.5, .75, .76), 0); g.item(l, "chair", F.chair, u, v + .8, 0); g.item(l, "visitor", F.chair, u + .3, v - .95, pi)
    g.item(l, "books", F.shelf, u, 12.3, 0, (3.0, .36, 2.5), 0, w=3.0, h=2.5, d=.34, boards=6, kind="books", mat=F.DARK)
g.partition(l, 13.0, 0, [(3.4, 1.3), (12.2, 1.3)]); T.backroom(g, l, 21.6, 25.2, kind=("books", "boxes"), lamps=2); g.tubes(l, 13.2, 19.6, 1, c=950, u=(.3, .7))
T.offices(g, l, 1, .6, 12.4, law=True); g.partition(l, 12.8, 1, [(4.6, 1.4), (11.2, 1.4)]); g.hang(l, 13, 25, 2, 1, "globe", 700, .6, u=(.3, .7)); T.store(g, l, 1, 20.4, 25.0, ("books", "boxes"))
l = L["P"]; T.offices(g, l, 0, 2.6, 11.0); g.partition(l, 11.4, 0, [(5.0, 1.3)]); T.backroom(g, l, 18.8, 23.8, kind=("books", "boxes")); g.hang(l, 11.6, 18.6, 1, c=700, u=(.6,)); T.offices(g, l, 1, .6, 10.6); g.partition(l, 11.0, 1, [(5.0, 1.3)]); g.hang(l, 11, 24, 2, 1, "globe", 600, .5, u=(.6,))
l = L["K"]; T.offices(g, l, 0, 4.6, 11.0, tubes=True); g.item(l, "teller", F.counter, 3.2, 3.9, 0, (3.4, .6, 1.1), 0, w=3.4, h=1.1); g.item(l, "register", F.register, 3.6, 3.9, pi, z=1.1); g.partition(l, 11.4, 0, [(4.6, 1.3)]); T.backroom(g, l, 18.8, 23.8); g.tubes(l, 11.6, 18.6, 1, c=950, u=(.6,)); T.loft(g, l, 1, 10.6, 18.0) if False else g.hang(l, .6, 24, 5, 1, "globe", 600, .5, u=(.4,), size=.13)
g.item(l, "sofa", F.sofa, .8, 2.4, -pi / 2, (1.9, .85, .85), 1); g.item(l, "table", F.round_table, 3.0, 2.8, 0, (.8, .8, .75), 1)
l = L["T"]; l.zc = l.top - .26; g.lengthwise(l, .0, 0, .01) if False else None; T.theatre(g, l, 40.6); g.partition(l, 6.2, 0, [(3.0, 1.8), (13.4, 1.8)], h=2.5)
for k, n in (("S", 4), ("P", 2), ("K", 1), ("T", 5)):
    g.rooftop(L[k], n)
g.roofstep("K", "T", 13.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * .5, 5.4 if k == "S" else 2.4), l.z, "room")
g.place("Law office upstairs", *L["S"].at(7.8, 5.2), L["S"].z1, "room"); g.place("Counselling rooms, upstairs", *L["P"].at(4.9, 5.4), L["P"].z1, "room"); g.place("Loans, upstairs", *L["K"].at(3.6, 5.6), L["K"].z1, "room"); g.place("The Mark, stalls", *L["T"].at(8.0, 20.0), L["T"].z, "room")

g.route("street to the law office upstairs", (20.85, 16.2, g.ground(20.85, 16.2)), (20.85, 10.0, .55), (20.6, 6.45, .55), (17.7, 6.45, .55), (17.7, -.6, .55), (16.4, -1.2, .55), (16.4, -11.0, .55), (13.9, -11.0, .55), (13.9, -3.2, 4.95), (13.9, -2.6, 4.95), (17.4, -2.6, 4.95), (17.4, 1.6, 4.95))
# ---- the pavement
g.beds(((25.4, 7.4, 3.0), (15.0, 7.5, 3.0), (3.9, 4.2, 2.6), (-6.9, 3.5, 2.2), (-17.4, 7.2, 2.2)))
g.twinlamp(18.4, 7.6); g.twinlamp(-1.8, 7.6)
g.edge(F.bench, 11.2, 7.2, pi, (1.8, .55, .95)); g.edge(P.bagbin, 9.9, 4.2, 0, (.6, .6, 1.1)); g.edge(P.newsbox, 1.7, 4.2, pi, (.46, .42, 1.2), body="paint#2f4a6a@0.4"); g.edge(P.newsbox, 1.1, 4.2, pi, (.46, .42, 1.2)); g.edge(P.loops, 21.6, 7.2, 0, (2.2, .8, .85), "railing"); g.edge(P.parking_sign, 6.0, 4.6, 0, (.1, .1, 2.35), "steelColumn"); g.edge(P.parking_sign, -3.4, 3.7, 0, (.1, .1, 2.35), "steelColumn")
g.street_boards((("K", 4.9, ("Cash", "TODAY", "ASK US")), ("T", 8.2, ("Tonight", "THE", "TRIAL"))))
g.hanging("S", 9.2, "ATTORNEYS", "paint#26302a@0.3", "paint#d9b45a", "serif"); g.hanging("P", 6.2, "COUNSELINK", "paint#3a5a52@0.3", "paint#e9e4d4", "serif", 2.72)
g.save()
