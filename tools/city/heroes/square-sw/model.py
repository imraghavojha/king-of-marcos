"""South side, west half: Allstale, the Sun Market, Hohn's pressed-tin shop, the mission-front law office, Simon Fort."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import props as P  # noqa: E402
import trades as T  # noqa: E402
from block import Block, Lot, M, pi  # noqa: E402

BRICK, WHITE, TIN, BUFF = "brickRed#a06046@0.35", "stucco#e3decf@0.35", "paint#a9b1bb@0.35", "stucco#cbbd98@0.35"
g = Block(HERE, [
    Lot("A", 9.7, 15.2, -7.3, 10.9, .6, (3.9,), par=.9, skin=BRICK, side="brickRed#9a5a40@0.45", goods="tables", title="Allstale", wall="drywall#dcd8cc@0.05", floor="carpet#4f5d70@0.2"),
    Lot("M", 3.0, 9.7, -13.7, 10.9, .6, (4.1,), par=1.2, skin=WHITE, goods=("jars", "boxes"), title="The Sun Market", wall="paint#e6dfcb@0.1", floor="woodFloor#a07a50@0.2"),
    Lot("H", -3.1, 3.0, -13.7, 10.9, .6, (4.7,), par=1.5, skin=TIN, goods=("shoes", "cloth"), title="Hohn & Hanssen", wall="boardBatten#cdd2d0@0.15", floor="planks#7a6045@0.35", ceil="paint#d3d8d8@0.1"),
    Lot("W", -16.2, -3.1, -11.7, 11.0, .55, (4.0,), par=1.3, skin=BUFF, title="Low Office", wall="drywall#dcd2ba@0.05", floor="carpet#6b5a48@0.2", backdoors=[3.4, 10.4]),
    Lot("S", -33.9, -16.2, -25.3, 12.1, .5, (4.4, 3.8), par=.9, skin="stucco#c4b48c@0.4", goods=("books", "cloth"), title="Simon Fort Building", wall="brickOld#a07058@0.25", walls={1: "drywall#d8cdb6@0.1"}, floor="concrete#99948a@0.35", escape=True, backdoors=[1.4, 16.2], sidewin=[(1, y, 1.3, .8, 2.6) for y in (9, 5, 1, -3, -7, -11, -15, -19)] + [(0, y, 1.8, .9, 3.0) for y in (8, 3, -2)]),
])
L = g.lots
g.stair(L["S"], .85, 25.0, 0, (0,)); g.stair(L["S"], 16.8, 25.0, 0, (0,)); g.stair(L["H"], .8, 15.6, 0, (0,), 1.1, 37)
g.shell({("A", "M"): [5.0, 14.0], ("M", "H"): [6.0, 17.6], ("H", "W"): [7.6, 19.4], ("W", "S"): [5.4, 17.4]})
for l in L.values():
    g.climb(l)
g.escape(L["S"], 1)
l = L["H"]                                                   # a hatch house over the stair to the tin shop's roof
fr = "paint#e9e6da@0.3"
# Allstale: orange brick, blue awning over a side door, a grid of white lights.
l = L["A"]; w = g.front(l, ((1.05, 1.2, 0, 2.9, "one"), (3.55, 2.9, .15, 3.1, "win"))); g.entrance(l, w[0], "paint#2a2f38@0.3", "one"); p = g.shopwindow(w[1], fr, 3, .95, 3, 0)
g.awning(l, .2, 1.95, l.z + 3.25, .8, 1.1, ("canvas#1f4fa8@0.15",), .22); g.sign(l, 3.1, l.z + 3.75, 3.6, .46, "Allstale", None, "paint#eef0f2", "sans", out=0, depth=.03); m = M(); m.arch(l.x1 - 1.55, l.z + 3.75, .16, .1, l.yf + .18, l.yf + .24, "paint#1f4fa8@0.1", 16, 0, 2 * pi); m.box((l.x1 - 1.62, l.yf + .18, l.z + 3.62), (l.x1 - 1.48, l.yf + .23, l.z + 3.88), "paint#eef0f2"); g.add(m, "hands", g.on(l, 2.0)); g.cap(l, "brickRed#8f5238@0.4")
# The Sun Market: white, dark red joinery, green stripes, flowers painted on the glass.
l = L["M"]; col = "paint#5f2322@0.3"; w = g.front(l, ((1.4, 2.1, .4, 3.35, "win"), (3.35, 1.4, 0, 3.35, "pair"), (5.3, 2.1, .4, 3.35, "win")), skin=[(l.z + 3.5, col), (99, WHITE)])
for i in (0, 2):
    p = g.shopwindow(w[i], col, 2, .55, 3, .45); m = M(); m.at = g.matrix(p); W = p["size"][0] / 2; H = p["size"][1] / 2
    for k in range(9):
        x = -W + .2 + (2 * W - .4) * k / 8; h = F.rng.uniform(.25, .62); c = F.rng.choice(["paint#d9a92b", "paint#c9556b", "paint#7d6fb0", "paint#e6e2d2", "paint#d9763a"]); z0 = -H + .52
        m.box((x - .01, .012, z0), (x + .01, .016, z0 + h), "paint#4f7a45", "y"); m.poly([(x + .085 * F.math.cos(-j * pi / 5) * (1 if j % 2 else .6), .018, z0 + h + .085 * F.math.sin(-j * pi / 5) * (1 if j % 2 else .6)) for j in range(10)], c)
    m.at = None; g.add(m, "flowers", p)
g.entrance(l, w[1], col); g.awning(l, .1, 6.6, l.z + 3.3, .8, 1.35, ("canvas#3f6a4e@0.2", "canvas#e6e2d2@0.2"), .26, strip=.2); g.sign(l, 3.35, l.z + 4.35, 5.4, .8, [("THE SUN MARKET", .56, .6, "paint#24503f", "sans"), ("GIFTS & LOCAL GOODS", .18, .16, "paint#24503f", "sans")], None, out=0, depth=.0); g.cap(l, "stucco#d6d0bf@0.4")
# Hohn & Hanssen: pressed metal, stepped crown, flat shade on posts, wide transoms.
l = L["H"]; w = g.front(l, ((1.35, 1.9, .5, 3.0, "win"), (3.05, 1.3, 0, 3.0, "pair"), (4.8, 1.9, .5, 3.0, "win")), skin=TIN); g.shopwindow(w[0], TIN, 1, 0, 1, .4); g.shopwindow(w[2], TIN, 1, 0, 1, .4); g.entrance(l, w[1], TIN)
g.canopy(l, .05, 6.05, l.z + 3.2, 2.6, TIN, .16, posts=4, rods=False, post="paint#8f98a4@0.3", soffit="boardBatten#b9c0c6@0.3", fall=.12)
m = M(); y = l.yf + .18
for x0, x1, n in ((-2.8, -1.5, 3), (-1.2, 1.1, 5), (1.4, 2.7, 3)):   # the high transoms above the shade
    m.box((x0 - .05, y, l.z + 3.6), (x1 + .05, y + .03, l.z + 4.6), "paint#e9ebec@0.2", "y")
    for i in range(n):
        for k in range(3):
            a, b = x0 + (x1 - x0) * i / n + .03, x0 + (x1 - x0) * (i + 1) / n - .03; m.box((a, y + .03, l.z + 3.66 + .31 * k), (b, y + .035, l.z + 3.93 + .31 * k), "paint#37424c@0.1", "y")
for i in range(12):                                         # stamped panels
    for k in range(3):
        x = l.x0 + .1 + (l.w - .2) * i / 12; m.box((x + .03, y, l.z + 4.72 + .27 * k), (x + l.w / 12 - .05, y + .025, l.z + 4.94 + .27 * k), TIN, "y")
g.add(m, "tinwork", g.on(l, 3.0)); g.cornice(l, "paint#9aa3ae@0.35", z=l.top + .72, big=1.1)
m = M(); t = l.top + l.par
m.box((-1.35, y - .5, t - .1), (1.25, y + .1, t + .5), TIN).box((-1.5, y - .55, t + .5), (1.4, y + .25, t + .62), "paint#9aa3ae@0.35")
for x in (l.x0 + .15, l.x1 - .15, -1.35, 1.25):
    m.lathe((x, y + .1, t if abs(x) > 2 else t + .6), [(.14, 0), (.17, .1), (.1, .2), (.16, .34), (.05, .5), (0, .54)], "paint#9aa3ae@0.35", 8)
g.add(m, "crown", g.on(l, 3.0))
# The mission front.
l = L["W"]; TRIM = "stucco#a98c62@0.35"; w = g.front(l, ((1.3, 1.0, .8, 2.6, "win"), (3.2, 1.0, .8, 2.6, "win"), (6.55, 2.0, 0, 2.7, "pair"), (9.9, 1.0, .8, 2.6, "win"), (11.8, 1.0, .8, 2.6, "win")))
for i in (0, 1, 3, 4):
    g.pane(f"wmission{i}", w[i], frame="paint#5b4a38@0.3", bars=(1, 3))
g.entrance(l, w[2], "paint#4a3524@0.3"); g.canopy(l, .1, 13.0, l.z + 2.95, 1.7, TRIM, .2)
m = M(); y = l.yf + .18; t = l.top + l.par; cx = l.cx
crown = [(-3.2, t - .15), (3.2, t - .15), (3.2, t + .35), (1.9, t + .35)] + [(1.9 * F.math.cos(a * pi / 12), t + .45 + .75 * F.math.sin(a * pi / 12)) for a in range(13)] + [(-1.9, t + .35), (-3.2, t + .35)]
m.extrude([(cx + a, b) for a, b in crown], y - .4, y, BUFF)
for (a, b), (c, d) in zip(crown[2:], crown[3:]):
    if abs(a - c) > .02:
        q = [(cx + c, y - .45, d), (cx + a, y - .45, b), (cx + a, y + .1, b), (cx + c, y + .1, d)]; r = [(px, py, pz + .13) for px, py, pz in q]; m.poly(r, TRIM).poly(r[::-1], TRIM).poly([q[2], q[3], r[3], r[2]], TRIM).poly([r[2], r[3], q[3], q[2]], TRIM)
for x0, x1, n in ((cx - .75, cx + .75, 3), (l.x1 - 3.1, l.x1 - 2.0, 2), (l.x1 - 1.6, l.x1 - .5, 2), (l.x0 + .5, l.x0 + 1.6, 2), (l.x0 + 2.0, l.x0 + 3.1, 2)):
    big = n == 3; m.box((x0 - .06, y, l.z + 3.55), (x1 + .06, y + .04, l.z + (4.9 if big else 4.6)), "paint#5b4a38@0.3", "y")
    for i in range(n):
        for k in range(3):
            h = (1.25 if big else .95) / 3; m.box((x0 + (x1 - x0) * i / n + .03, y + .04, l.z + 3.62 + h * k), (x0 + (x1 - x0) * (i + 1) / n - .03, y + .045, l.z + 3.57 + h * (k + 1)), "paint#33403f@0.1", "y")
g.add(m, "crown", g.on(l, 6.5)); g.band(l, t - .2, [(0, 0), (.12, 0), (.12, .14), (0, .2)], TRIM); g.sign(l, 6.55, l.z + 3.36, 3.0, .3, "LOW OFFICE", "paint#3a2c20@0.2", "paint#d9b45a", "serif", depth=.02); g.blade(l, 9.0, l.z + 2.2, .7, .5, "LOW OFFICE", "paint#3a2c20@0.2", "paint#d9b45a", "serif")
# Simon Fort Building: two storeys, dark strip windows upstairs.
l = L["S"]; fr = "paint#3d3a34@0.35"; w = g.front(l, ((1.9, 2.6, .5, 3.3, "win"), (5.0, 2.6, .5, 3.3, "win"), (7.2, 1.5, 0, 3.3, "pair"), (10.2, 3.0, .5, 3.3, "win"), (12.7, 1.5, 0, 3.3, "pair"), (15.6, 2.8, .5, 3.3, "win")))
for i, t_ in ((0, "FORT"), (1, "RECORDS"), (3, "CLOTHING"), (5, "FOR LEASE")):
    g.lettering(g.shopwindow(w[i], fr, 2, .55, 4, .4), t_, .1, .18, "paint#e9dfc6", "sans")
g.entrance(l, w[2], fr); g.entrance(l, w[4], fr, title="Simon Fort Building, second"); g.canopy(l, .2, 17.5, l.z + 3.55, 2.2, "paint#6b5a42@0.35", .22)
g.upstairs(l, (1.6, 3.8, 6.0, 8.85, 11.7, 13.9, 16.1), style="flat", w=1.5, lo=.7, hi=2.6, trim="stucco#a08a60@0.35", frame=fr, deep=.05); g.band(l, l.top + .45, [(0, 0), (.1, 0), (.16, .2), (.16, .34), (0, .34)], "stucco#8f7a56@0.4", 1); g.cap(l, "stucco#8f7a56@0.4"); g.sign(l, 8.85, l.top + .15, 5.6, .42, "SIMON FORT BUILDING", None, "stucco#7d6a48@0.4", "serif", s=1, out=0, depth=.0)
for key, us in (("A", (3.5,)), ("M", (1.6, 5.2)), ("W", (6.55,)), ("S", (3.4, 9.0, 14.6))):
    for u in us:
        g.sconce(L[key], u, L[key].z + (4.2 if key == "S" else 4.85 if key == "M" else 4.05 if key == "A" else 3.9))
# ---- inside
T.offices(g, L["A"], 0, 1.8, 9.4, tubes=True); g.partition(L["A"], 9.8, 0, [(2.8, 1.2)]); T.backroom(g, L["A"], 10.0, 18.0, kind=("books", "boxes"))
T.gifts(g, L["M"], 11.6); g.partition(L["M"], 11.8, 0, [(3.4, 1.3)]); T.backroom(g, L["M"], 12.0, 24.4, kind=("jars", "cloth"), lamps=2)
l = L["H"]; g.hang(l, .8, 9, 3, c=720, u=(.35, .75))
for i in range(3):
    g.item(l, "shoes", F.shelf, l.w - .36, 2.4 + i * 2.2, pi / 2, (2.0, .38, 2.1), 0, w=2.0, d=.36, kind="shoes", mat=F.CREAM); g.item(l, "hats", F.shelf, .36, 2.4 + i * 2.2, -pi / 2, (2.0, .38, 2.1), 0, w=2.0, d=.36, kind=("cloth", "boxes"), mat=F.CREAM)
g.item(l, "fitting", F.sofa, l.w / 2, 4.6, 0, (1.9, .85, .85), 0, mat="paint#4f5d68"); g.item(l, "counter", F.counter, 3.4, 8.2, 0, (2.4, .6, 1.05), 0, w=2.4); g.item(l, "register", F.register, 3.8, 8.2, pi); g.partition(l, 9.0, 0, [(3.4, 1.2)], u0=1.5); T.backroom(g, l, 16.0, 24.4, kind=("shoes", "boxes")); g.tubes(l, 9.4, 16, 1, c=900)
l = L["W"]; T.offices(g, l, 0, 2.2, 12.6, law=True); g.partition(l, 13.0, 0, [(3.4, 1.3), (9.8, 1.3)]); g.lengthwise(l, 6.6, 13.1, 22.3, 0, [(17.4, 1.3)]); T.backroom(g, l, 13.4, 22.5, kind=("books", "boxes"), lamps=2)
l = L["S"]; g.lengthwise(l, 9.0, .2, 15.6, 0, [(6.0, 1.7), (12.2, 1.7)])
g.hang(l, .8, 15, 4, c=820, u=(.14, .38, .63, .87)); 
for i in range(3):
    for k in range(2):
        g.item(l, "bins", F.table, 2.2 + k * 3.4, 3.4 + i * 3.2, 0, (1.9, 1.0, .85), 0, w=1.9, d=1.0, h=.8, post=False); g.item(l, "records", lambda m: [F.goods(m, "books", 1.7, -.45, -.02, .8, .3), F.goods(m, "books", 1.7, .04, .46, .8, .3)], 2.2 + k * 3.4, 3.4 + i * 3.2)
        g.item(l, "rack", F.rack, 11.4 + k * 3.2, 3.6 + i * 3.0, .15 * i, (1.5, .5, 1.55), 0)
g.item(l, "counter", F.counter, 4.4, 13.4, 0, (3.0, .6, 1.05), 0, w=3.0); g.item(l, "register", F.register, 5.0, 13.4, pi); g.item(l, "counter", F.counter, 13.2, 13.4, 0, (3.0, .6, 1.05), 0, w=3.0); g.item(l, "register", F.register, 13.8, 13.4, pi)
for i in range(5):
    g.onwall(l, "poster", F.sheet, "L", 2 + i * 2.4, w=.7, h=.95, z=1.5, back=F.rng.choice(["paint#7a2f2a", "paint#d8b46a", "paint#2f4a5f"]), n=7)
g.partition(l, 15.8, 0, [(4.4, 1.4), (13.2, 1.4)]); g.tubes(l, 16, 25, 2, c=950, u=(.35, .65)); T.backroom(g, l, 25.8, 37.0, lamps=3)
T.offices(g, l, 1, .5, 13.0, tubes=True); g.partition(l, 13.4, 1, [(4.4, 1.4), (13.2, 1.4)]); g.hang(l, 14, 25, 2, 1, "globe", 620, .5, u=(.35, .65)); T.store(g, l, 1, 26, 37)
for k, n in (("A", 1), ("M", 2), ("H", 1), ("W", 3), ("S", 5)):
    g.rooftop(L[k], n)
g.roofstep("M", "H", 14.0); g.roofstep("H", "W", 14.0); g.roofstep("W", "S", 6.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * (.5 if k != "S" else .3), 2.0 if k != "M" else 4.9), l.z, "room")
g.place("Simon Fort Building, upstairs", *L["S"].at(8.8, 8.0), L["S"].z1, "room"); g.place("Simon Fort Building, clothing shop", *L["S"].at(12.6, 6.8), L["S"].z, "room")

# ---- the pavement
g.beds(((6.2, 7.3, 2.8), (-8.2, 7.2, 3.0), (-24.0, 7.0, 3.2), (-30.5, 7.0, 2.4)))
g.twinlamp(9.4, 7.5); g.twinlamp(-17.6, 7.3)
for x in (-3.4, -13.0):
    g.edge(P.loops, x, 7.0, 0, (2.2, .8, .85), "railing")
g.edge(P.bagbin, 12.2, 7.2, 0, (.6, .6, 1.1), mat="paint#27457a@0.35"); g.edge(P.bagbin, 11.3, 7.2, 0, (.6, .6, 1.1)); g.edge(F.bench, 1.6, 7.0, pi, (1.8, .55, .95)); g.edge(F.bench, -20.4, 6.8, pi, (1.8, .55, .95)); g.edge(P.newsbox, 3.6, 7.2, pi, (.46, .42, 1.2)); g.edge(P.parking_sign, -5.6, 7.9, 0, (.1, .1, 2.35), "steelColumn"); g.edge(P.parking_sign, -27.4, 7.8, 0, (.1, .1, 2.35), "steelColumn"); g.edge(P.utility, -33.0, 6.6, pi, (.95, .65, 1.3))
g.street_boards((("M", 2.0, ("Gifts", "LOCAL", "HONEY")), ("H", 4.6, ("Sale", "BOOTS", "HATS")), ("S", 8.5, ("Records", "BUY SELL", "TRADE"))))
g.hanging("M", 4.6, "MARKET", "paint#24503f@0.3"); g.hanging("H", 4.3, "HANSSEN", "paint#5a6470@0.3", "paint#e9e4d4", "serif", 2.72); g.hanging("S", 8.6, "RECORDS", "paint#3a2a20@0.3")
g.save()
