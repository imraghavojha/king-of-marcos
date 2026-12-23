"""West side, south to north: Nephow's, Dragon's Hair, Cardinal Frame & Ant, Hays Finance, the LBJ Museum, the grey panel building."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'buildings'))
from sign_names import NAMES
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import props as P  # noqa: E402
import trades as T  # noqa: E402
from block import Block, IRON, Lot, M, pi  # noqa: E402

CREAM, RED, PINK, PANEL, ORANGE = "brickPainted#d8cfae@0.35", "brickRed#9c3a28@0.35", "brickPainted#d9c6c4@0.35", "stucco#bdb9ac@0.3", "brickRed#a9653f@0.4"
STONE = "ledgestone#d3cbbb@0.4"
g = Block(HERE, [
    Lot("N", 33.3, 61.0, -2.9, 20.8, -1.75, (4.6,), par=1.0, skin="stucco#c3825c@0.4", goods="tables", title="Nephow's", wall="brickOld#8f5f49@0.3", floor="concrete#7d766c@0.4", ceil="planks#4a3a2e@0.3", backdoors=[4.0, 20.0], sidewin=[(0, y, 1.8, .9, 2.9) for y in (15, 9, 3)]),
    Lot("G", 26.55, 33.3, -6.6, 21.15, -1.35, (4.3, 3.9), par=1.0, skin="brickTan#b59a74@0.4", goods=("boxes", "books"), title="Dragon's Hair", wall="paint#6b5a72@0.15", floor="carpet#4b4a52@0.25"),
    Lot("C", 13.6, 26.55, -6.6, 21.2, -.7, (4.2, 3.9), par=1.2, skin=CREAM, goods=("boxes", "books"), title="Cardinal Frame & Ant", wall="paint#e3decf@0.05", floor="woodFloor#9a7146@0.2", escape=True, backdoors=[1.4, 11.4]),
    Lot("H", 4.3, 13.6, -21.3, 21.3, -.15, (4.1, 3.9), par=1.25, skin=RED, goods="tables", title="Hays Finance Corporatian", wall="drywall#d9d2bf@0.1", floor="tileFloor#b5aa98@0.25"),
    Lot("L", -5.1, 4.3, -21.3, 21.35, .45, (4.0, 3.9), par=1.3, skin=PINK, goods="books", title="LBJ Museum", wall="drywall#e4dfd2@0.03", floor="woodFloor#a77c4f@0.12", cut=.1, escape=True, backdoors=[1.2]),
    Lot("V", -17.9, -5.1, -13.5, 18.5, 1.3, (4.2, 3.6), par=.6, skin=PANEL, title="The Vacant Block", wall="drywall#cfcabd@0.2", floor="concrete#9d988c@0.4", cut=.95, backdoors=[3.0, 10.0], sidewin=[(0, y, 2.4, .5, 3.1) for y in (15, 11, 7)]),
])
L = g.lots
g.stair(L["G"], .85, 21.0, 0, (0,)); g.stair(L["C"], .85, 21.0, 0, (0,)); g.stair(L["H"], .85, 24.0, 0, (0,)); g.stair(L["L"], .85, 26.0, 0, (0,)); g.stair(L["V"], 11.9, 23.0, 0, (0,)); g.stair(L["H"], 8.4, 26.0, 0, (1,))
g.shell({("N", "G"): [7.0, 17.0], ("G", "C"): [5.0, 14.6], ("C", "H"): [7.0, 16.0], ("H", "L"): [6.0, 19.0], ("L", "V"): [9.4, 20.0]})
for l in L.values():
    g.climb(l)
g.escape(L["C"], 1); g.escape(L["L"], 1)
# LBJ Museum: pink brick, four segmental lights, stone cheeks round a deep entrance.
l = L["L"]; fr = "paint#2a2724@0.3"
w = g.front(l, ((1.5, 1.3, .7, 2.9, "win"), (4.6, 1.9, 0, 2.9, "pair"), (7.8, 1.3, .7, 2.9, "win")), skin=[(l.z + 3.05, STONE), (99, "paint#dccbc8@0.35")])
for i in (0, 2):
    g.shopwindow(w[i], fr, 1, 0, 1, 0)
g.entrance(l, w[1], fr); g.canopy(l, .2, 9.2, l.z + 3.15, 1.8, "paint#2b2927@0.3", .24)
g.upstairs(l, (1.75, 3.95, 5.5, 7.6), style="segment", w=1.0, lo=.75, hi=2.75, trim="brickTan#9a8259@0.4", frame="paint#33312f@0.3", hood=.28)
g.band(l, l.z1 + 1.45, [(0, 0), (.06, 0), (.06, .14), (0, .14)], "ashlar#ded6c8@0.4", 1); g.band(l, l.z1 + .5, [(0, 0), (.06, 0), (.06, .12), (0, .12)], "ashlar#ded6c8@0.4", 1); g.cap(l, "paint#8f8580@0.4")
g.sign(l, 4.5, l.top + .42, 3.5, 1.1, [("LBJ Museum", .34, .72, "paint#e9e6da", "serif"), ("of", .12, .46, "paint#e9e6da", "serif"), ("San Marcos", .26, .2, "paint#e9e6da", "serif")], "paint#3b3d38@0.2", frame="paint#22231f@0.2", s=1)
m = M(); g.text(m, "LBJ", l.cx - .1, l.yf + 1.9, l.z + 4.1, .95, "paint#c9a45a@0.2", "slab", extrude=.05); g.text(m, "MUSEUM", l.cx - .6, l.yf + 2.0, l.z + 3.32, .22, "paint#e9e6da", "sans", width=3.6); g.add(m, "gold", g.on(l, 4.6))
# Hays Finance: red brick, four white-eared windows, a flat tin shade.
l = L["H"]; fr = "paint#e9e4d4@0.3"; WH = "ashlar#ddd6c6@0.35"
w = g.front(l, ((1.6, 2.5, .45, 3.1, "win"), (4.6, 1.7, 0, 3.1, "pair"), (7.6, 2.5, .45, 3.1, "win")), skin="paint#8d3527@0.35")
for i, ts in ((0, ("BAIL BONDS", "APARTMENT FOR RENT")), (2, ("HAYS FINANCE", "CARS TITLES"))):
    p = g.shopwindow(w[i], fr, 2, .55, 3, .35); g.lettering(p, ts[0], .35, .16, "paint#e9e4d4", "sans"); m = M(); m.at = g.matrix(p); m.box((-.5, .01, -.45), (.5, .02, .05), "paint#e9e4d4"); g.text(m, ts[1], 0, .022, -.2, .12, "paint#26406b", "sans", width=.9, res=1); m.at = None; g.add(m, "card", p)
g.entrance(l, w[1], fr); g.canopy(l, -.0, 9.3, l.z + 3.35, 2.6, "paint#8a4a3a@0.35", .2, posts=4, rods=False, post="paint#3a4a48@0.3", fall=.35)
g.upstairs(l, (1.35, 3.55, 5.75, 7.95), style="segment", w=1.0, lo=.75, hi=2.75, trim=WH, frame="paint#e9e4d4@0.3", hood=.16, ears=True)
for p, a, b in l.uppers:
    m = M(); m.box((l.x1 - b, l.yf + .17, l.top - .25), (l.x1 - a, l.yf + .2, l.top + .25), "brickRed#7a2c20@0.35", "y"); g.add(m, "corbel", p)
g.cornice(l, "paint#d5cfbf@0.4", big=1.2); g.sign(l, 3.4, l.z + 4.25, 4.9, .95, [("HAYS FINANCE", .3, .7), ("CORPORATIAN", .3, .28)], "paint#efece2@0.15", "paint#4a1f2a", "serif", "paint#8f8a7c@0.2", out=.3)
# Cardinal: cream brick, five narrow hooded lights, heavy blue-grey brackets.
l = L["C"]; fr = "paint#8f9488@0.3"; BL = "paint#5f7078@0.35"
w = g.front(l, ((1.8, 2.5, .4, 3.1, "win"), (4.3, 1.5, 0, 3.1, "pair"), (6.9, 2.6, .4, 3.1, "win"), (9.4, 1.4, 0, 3.1, "pair"), (11.4, 2.0, .4, 3.1, "win")), skin="paint#dcd9ce@0.35")
for i, t in ((0, "FRAMING"), (2, "CUSTOM PICTURE"), (4, "GALLERY")):
    g.lettering(g.shopwindow(w[i], fr, 2, .55, 4, .35), t, .1, .16, "paint#e9e4d4", "sans")
g.entrance(l, w[1], fr); g.entrance(l, w[3], fr, title="Cardinal Frame & Ant, second"); g.canopy(l, .1, 12.8, l.z + 3.3, 2.4, "seamMetal#8d9290@0.4", .18, posts=5, rods=False, post="paint#5f7078@0.35", fall=.3)
g.upstairs(l, (1.5, 3.95, 6.45, 8.95, 11.4), style="segment", w=1.15, lo=.55, hi=2.75, trim=BL, frame="paint#e7e2d4@0.3", hood=.2)
g.cornice(l, "paint#d8d3c2@0.4", big=1.25); m = M()
for u in (.25, 4.4, 8.6, 12.7):
    x = l.x1 - u; m.box((x - .16, l.yf + .17, l.top - .15), (x + .16, l.yf + .75, l.top + l.par + .1), BL, "y").box((x - .13, l.yf + .17, l.top - .5), (x + .13, l.yf + .42, l.top - .15), BL, "y")
g.add(m, "bigbrackets", l.uppers[2][0])
g.sign(l, 5.2, l.z + 4.0, 5.0, 1.1, [("CARDINAL", .36, .7, "paint#26263a", "serif"), ("FRAME & ANT", .22, .38, "paint#b3312a", "serif"), ("CUSTOM PICTURE FRAMING", .11, .14, "paint#b3312a", "serif")], "paint#efece2@0.15", frame="paint#b3312a@0.2", out=.3)
m = M(); x, y, z = l.x1 - 3.25, l.yf + .56, l.z + 4.0; m.poly([(x + .1, y, z - .4), (x - .12, y, z + .05), (x - .05, y, z + .38), (x + .12, y, z + .22), (x + .3, y, z + .1), (x + .12, y, z - .05)], "paint#b3312a"); g.add(m, "bird", g.on(l, 5.2))
# Dragon's Hair: the games shop.
l = L["G"]; fr = "paint#3a2f52@0.3"; w = g.front(l, ((1.6, 2.3, .45, 3.2, "win"), (3.7, 1.3, 0, 3.2, "pair"), (5.5, 1.7, .45, 3.2, "win"))); g.lettering(g.shopwindow(w[0], fr, 2, .55, 4, .4), "GAMES", .1, .24, "paint#d9b45a", "west"); g.lettering(g.shopwindow(w[2], fr, 1, .55, 3, .4), "COMICS", .1, .18, "paint#d9b45a", "west"); g.entrance(l, w[1], fr)
g.awning(l, .1, 6.6, l.z + 3.85, .85, 1.4, ("canvas#4b3a66@0.2",), .24); g.sign(l, 3.4, l.z + 4.4, 5.6, .7, "DRAGON'S HAIR", "paint#2a2238@0.2", "paint#d9b45a", "west", "paint#8a6a35"); g.upstairs(l, (1.4, 3.4, 5.4), style="segment", w=1.05, lo=.7, hi=2.7, trim="ashlar#cbbd9c@0.4", frame="paint#d8d2c0@0.3"); g.cornice(l, "paint#6b6272@0.35", big=.8)
# Nephow's: long, low, orange stucco with red shades on two faces.
l = L["N"]; fr = "paint#3a2620@0.3"
w = g.front(l, ((2.2, 2.8, .55, 3.0, "win"), (6.0, 2.8, .55, 3.0, "win"), (9.4, 1.6, 0, 3.0, "pair"), (12.8, 2.8, .55, 3.0, "win"), (16.6, 2.8, .55, 3.0, "win"), (20.0, 1.6, 0, 3.0, "pair"), (24.0, 2.8, .55, 3.0, "win")))
for i, t in ((0, "DANCING"), (1, NAMES["NEPHEW'S"]), (3, "COLD BEER"), (4, "POOL"), (6, "NO COVER")):
    g.lettering(g.shopwindow(w[i], fr, 2, .5, 4, .4), t, .1, .2, "paint#e9b04a", "sans")
g.entrance(l, w[2], fr); g.entrance(l, w[5], fr, title="Nephow's, second")
for a, b in ((.5, 4.0), (4.4, 7.8), (11.0, 14.6), (14.9, 18.4), (22.2, 25.8)):
    g.awning(l, a, b, l.z + 3.75, .8, 1.4, ("canvas#a8382a@0.25",), .22)
g.sign(l, 13.8, l.z + 4.6, 7.4, .85, NAMES["NEPHEW'S"], "paint#3a2620@0.2", "paint#e9b04a", "fat", "paint#e9b04a"); g.band(l, l.top + .25, [(0, 0), (.1, 0), (.1, .2), (0, .2)], "stucco#d9a07a@0.4"); g.cap(l, "clayTile#a65a3a@0.4")
# The grey panel building beside Hopkins Street: glass below, steel ribs above.
l = L["V"]; fr = "steel#33322f@0.2"; w = g.front(l, ((2.0, 3.2, .15, 3.1, "win"), (5.1, 1.7, 0, 3.1, "pair"), (8.0, 3.0, .15, 3.1, "win"), (11.2, 2.4, .15, 3.1, "win")), skin="paint#3d3a35@0.3")
for i in (0, 2, 3):
    g.shopwindow(w[i], fr, 2, 0, 1, 0)
g.entrance(l, w[1], fr); g.canopy(l, .0, 12.8, l.z + 3.35, 1.6, "paint#33302c@0.3", .3); l.uppers = []
for p, *_uv in [(q, u, v) for q, _, u, v in g.run("V_front1", (l.x0, l.yf), (l.x1, l.yf), l.z1, l.top + l.par, "metalSheet", PANEL, l.wall, .3, 1, (), 2.6)]:
    l.uppers.append((p, l.w - _uv[1], l.w - _uv[0])); m = M(); m.at = g.matrix(p); W, H = p["size"][0] / 2, p["size"][1] / 2; m.box((-W - .05, .14, -H), (-W + .05, .26, H), "paint#3d3a35@0.3"); m.box((W - .05, .14, -H), (W + .05, .26, H), "paint#3d3a35@0.3") if _uv[1] > l.w - .1 else None; m.at = None; g.add(m, "rib", p)
g.band(l, l.top + l.par - .1, [(0, 0), (.12, 0), (.12, .14), (-.3, .14)], "paint#3d3a35@0.3", 1)
for key, us in (("L", (2.0, 7.2)), ("G", (3.4,)), ("N", (2.2, 9.4, 20.0))):
    for u in us:
        g.sconce(L[key], u, L[key].z + (3.7 if key == "L" else 4.9 if key == "G" else 4.35))
# ---- inside
l = L["N"]; g.hang(l, .8, 14, 3, c=680, u=(.1, .3, .5, .7, .9), color="#ffb871"); T.bar(g, l, 13.8, 8.4, 5.6, pi / 2); g.lengthwise(l, 11.2, .2, 4.6, 0) if False else None
g.tables(l, [(2.0, 3.0), (5.0, 3.6), (8.0, 3.0), (2.4, 6.4), (5.6, 6.8), (8.4, 7.4), (2.0, 10.0), (18.4, 3.2), (21.6, 3.0), (25.2, 3.6)], "round", chairs=3, seat=F.DARK)
for u, v in ((19.4, 7.4), (23.8, 7.4), (21.6, 11.4)):
    g.item(l, "pool", lambda m: [m.box((-1.25, -.7, .68), (1.25, .7, .84), F.DARK), m.poly([(-1.12, -.57, .845), (1.12, -.57, .845), (1.12, .57, .845), (-1.12, .57, .845)], "canvas#2f6a45")] + [m.box((x - .07, y - .07, 0), (x + .07, y + .07, .68), F.DARK, "zZ") for x in (-1.1, 1.1) for y in (-.55, .55)], u, v, 0, (2.5, 1.4, .85), 0)
for u in (6.9, 13.8, 20.7):
    for v in (5.6, 11.0):
        g.item(l, "post", lambda m: m.box((-.12, -.12, 0), (.12, .12, 4.3), "planks#4a382a@0.4", "zZ"), u + .0, v, 0, (.24, .24, 4.3), 0, build="woodPost", sort="column")
g.item(l, "speaker", F.speaker, 2.0, 13.6, 0, (.55, .5, 1.3), 0); g.item(l, "speaker", F.speaker, 9.2, 13.6, 0, (.55, .5, 1.3), 0); g.item(l, "drums", F.drums, 5.6, 13.6, 0, (1.4, 1.0, .9), 0); g.item(l, "mic", F.mic, 5.6, 12.2, 0)
g.partition(l, 15.0, 0, [(4.0, 1.4), (14.0, 1.4), (24.0, 1.4)]); T.kitchen(g, l, 15.2, 21.4, "R"); T.backroom(g, l, 15.4, 23.4, kind=("bottles", "boxes"), lamps=3)
T.games(g, L["G"], 13.0); g.partition(L["G"], 13.2, 0, [(4.0, 1.3)]); T.backroom(g, L["G"], 21.2, 27.4, kind=("boxes", "books")); g.tubes(L["G"], 13.4, 21, 2, c=900, u=(.65,)); T.loft(g, L["G"], 1, .5, 9.4); g.partition(L["G"], 9.8, 1, [(4.0, 1.2)]); g.hang(L["G"], 10, 27, 3, 1, "bulb", 420, .5, u=(.6,), size=.05)
l = L["C"]; T.framer(g, l, 13.0); g.partition(l, 13.2, 0, [(4.4, 1.3), (10.4, 1.3)]); T.backroom(g, l, 21.4, 27.6, kind=("boxes", "cloth"), lamps=2); g.tubes(l, 13.4, 21, 2, c=950, u=(.4, .75)); T.offices(g, l, 1, .6, 11.0); g.partition(l, 11.4, 1, [(4.6, 1.3), (10.4, 1.3)]); g.hang(l, 12, 27, 3, 1, "globe", 600, .5, u=(.35, .7))
l = L["H"]; T.offices(g, l, 0, 2.4, 12.8, tubes=True); g.partition(l, 13.2, 0, [(4.6, 1.3)]); T.backroom(g, l, 24.4, 42.0, kind=("books", "boxes"), lamps=3); g.tubes(l, 13.4, 24, 2, c=900, u=(.6,)); T.loft(g, l, 1, .5, 9.6); g.partition(l, 10.0, 1, [(4.6, 1.2)]); g.hang(l, 10.4, 42, 5, 1, "bulb", 420, .5, u=(.5,), size=.05); T.store(g, l, 1, 30, 42)
l = L["L"]; T.museum(g, l, 18.0); g.partition(l, 18.6, 0, [(4.6, 1.5)]); T.backroom(g, l, 26.4, 42.0, kind=("books", "boxes"), lamps=3); g.tubes(l, 18.8, 26, 2, c=900, u=(.6,)); T.offices(g, l, 1, .6, 13.0); g.partition(l, 13.4, 1, [(4.6, 1.3)]); g.hang(l, 14, 42, 5, 1, "globe", 560, .5, u=(.6,)); T.store(g, l, 1, 28, 42)
l = L["V"]; g.tubes(l, .8, 31, 6, c=950, u=(.25, .7)); g.partition(l, 14.0, 0, [(4.0, 1.6), (9.0, 1.6)])
for i in range(5):
    g.item(l, "drywallstack", lambda m: m.box((-1.2, -.6, 0), (1.2, .6, .3 + .15 * (i % 3)), "osb#b08d5c"), 2.4 + (i % 3) * 3.6, 4.0 + (i // 3) * 5.0, .1 * i, (2.4, 1.2, .45), 0); g.item(l, "saw", F.table, 3.0 + i * 1.9, 11.6, .3 * i, w=1.2, d=.6, post=False)
for i in range(6):
    g.item(l, "crates", F.crate, 1.6 + i * 1.9, 17.0 + (i % 2) * 4.0, .2 * i, (.9, .7, .8), 0, w=.9, d=.7, h=.8)
T.store(g, l, 1, 1.0, 12.0); g.partition(l, 12.6, 1, [(4.0, 1.5)]); g.hang(l, 13, 31, 3, 1, "bulb", 420, .5, u=(.35, .7), size=.05)
for k, n in (("N", 5), ("G", 1), ("C", 3), ("H", 3), ("L", 3), ("V", 4)):
    g.rooftop(L[k], n)
g.roofstep("N", "G", 6.0); g.roofstep("G", "C", 10.0); g.roofstep("C", "H", 12.0); g.roofstep("H", "L", 32.0); g.roofstep("L", "V", 9.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * .5 if k != "N" else 9.4, 2.2 if k != "V" else 2.4), l.z, "room")
    if l.two:
        g.place(f"{l.title}, upstairs", *l.at(l.w * .5, 6.6 if k != "V" else 8.0), l.z1, "room")
# Brick beds and railings along the slope to the museum, as on the street today.

# ---- the pavement: terraced beds and green rails up to the museum, as on the street today
g.beds(((56.6, 4.2, 3.0), (20.6, 3.4, 2.2), (1.7, 4.4, 2.0), (-6.9, 2.9, 2.3), (-14.6, 3.2, 4.4), (-14.2, 5.4, 4.8)))
for x in (-12.8, -15.2, -5.8):
    g.edge(P.railpost, x, 4.25, 0, (2.2, .1, 1.05), "railing", front=21.0)
g.twinlamp(22.0, 3.4); g.twinlamp(-5.2, 5.0); g.twinlamp(51.2, 4.0)
g.edge(P.bagbin, 52.4, 4.0, 0, (.6, .6, 1.1), mat="paint#27457a@0.35"); g.edge(P.bagbin, 53.1, 4.0, 0, (.6, .6, 1.1)); g.edge(F.bench, -1.6, 5.0, pi, (1.8, .55, .95)); g.edge(F.bench, 59.4, 4.0, pi, (1.8, .55, .95)); g.edge(P.newsbox, -3.0, 4.9, pi, (.46, .42, 1.2)); g.edge(P.newsbox, -3.6, 4.9, pi, (.46, .42, 1.2), body="paint#c9a227@0.4"); g.edge(P.loops, 54.3, 6.4, 0, (2.2, .8, .85), "railing"); g.edge(P.parking_sign, 21.9, 4.1, 0, (.1, .1, 2.35), "steelColumn"); g.edge(P.parking_sign, 2.9, 4.3, 0, (.1, .1, 2.35), "steelColumn")
g.street_boards((("C", 5.8, ("Framing", "WHILE", "U WAIT")), ("N", 10.8, ("Nephow", "DANCE", "FRIDAY"))))
g.hanging("C", 5.6, "FRAMES", "paint#26263a@0.3"); g.hanging("G", 4.75, "GAMES", "paint#2a2238@0.3", "paint#d9b45a"); g.hanging("H", 5.9, "FINANCE", "paint#4a1f2a@0.3", "paint#e9e4d4", "serif", 2.7)
g.save()
