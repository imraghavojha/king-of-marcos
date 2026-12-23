"""North side, west half: ballet school, outfitter, bistro, hair studio, running shop, sandwiches and tattoos, cycles."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
import props as P  # noqa: E402
import trades as T  # noqa: E402
from block import Block, Lot, pi  # noqa: E402

ORANGE, PINK, WHITE, TAN = "brickRed#a65a3a@0.4", "brickPainted#d8b9bd@0.35", "brickPainted#dedbd1@0.35", "brickTan#a68a62@0.45"
LIME = "ashlar#cfc3a8@0.4"
B = -9.25
g = Block(HERE, [
    Lot("A", 11.5, 21.2, -20.0, 15.82, .15, (4.3, 3.8), par=1.15, skin=ORANGE, goods="shoes", title="Central Texas Ballot", floor="woodFloor#b08a58@0.15", walls={1: "brickOld#9a6a50@0.3"}, escape=True, sidewin=[(1, y, 1.0, .8, 2.5) for y in (12.6, 8.6, 4.6, .6, -3.4, -7.4, -11.4)] + [(0, y, 1.6, 1.0, 2.9) for y in (12.4, 4.6, -3.4)]),
    Lot("B", 3.55, 11.5, -20.0, 15.82, .15, (4.3, 3.8), par=1.15, skin=ORANGE, goods=("cloth", "shoes"), title="Hays County Outwitter", wall="planks#a5815a@0.2", floor="planks#7a5a3e@0.4"),
    Lot("C", -3.5, 3.55, -15.85, 15.82, .15, (4.1, 3.8), par=1.0, skin=PINK, goods="tables", title="Blue Dahlio Bistro", wall="paint#c9d6d8@0.1", floor="tileFloor#b9a48c@0.2"),
    Lot("D", B, -3.5, -7.5, 15.82, .15, (4.1, 3.7), par=1.0, skin=WHITE, goods="bottles", title="Monrow Hair Studio", wall="paint#e2ddd6@0.05", floor="tileFloor#c9c4ba@0.15"),
    Lot("E", -15.15, B, -7.5, 15.82, .15, (4.1, 3.7), par=1.0, skin=WHITE, goods="shoes", title="Ran", wall="paint#e8e6e0@0.05", floor="woodFloor#a98455@0.15"),
    Lot("F", -22.1, -15.15, -8.65, 15.82, .15, (4.2, 3.9), par=1.3, skin=TAN, goods="tables", title="Jimmy Joins", wall="paint#e0d6bd@0.15", floor="tileFloor#8f4a3c@0.25", escape=True, backdoors=[.95]),
    Lot("G", -27.4, -22.1, -20.6, 15.82, .15, (4.2, 3.9), par=1.3, skin=TAN, side="brickRed#a0583a@0.45", goods="boxes", title="Cyclo", wall="brickOld#a2735a@0.25", floor="concrete#a8a196@0.4", sidewin=[(0, 5.4, .8, 1.5, 2.9), (0, 1.0, .8, 1.5, 2.9), (0, -3.2, .8, 1.5, 2.9), (1, 9.0, .8, .9, 2.4), (1, 3.0, .8, .9, 2.4), (1, -4, .8, .9, 2.4), (1, -10, .8, .9, 2.4)]),
])
L = g.lots
# Stairs first: the floors leave room for them.
g.stair(L["A"], .85, 24.5, 0, (0,)); g.stair(L["B"], 7.1, 24.5, 0, (0,)); g.stair(L["C"], .85, 21.5, 0, (0,), 1.15); g.stair(L["D"], .8, 19.0, 0, (0,), 1.1); g.stair(L["E"], 5.1, 19.0, 0, (0,), 1.1); g.stair(L["F"], .85, 19.6, 0, (0,), 1.15); g.stair(L["G"], .8, 26.0, 0, (0,), 1.1)
g.stair(L["E"], .8, 9.6, 0, (1,), 1.1)                       # inside way to the roof
g.shell({("A", "B"): [11.4, 20.0], ("B", "C"): [6.6, 18.0], ("C", "D"): [5.2, 13.6], ("D", "E"): [6.0, 14.2], ("E", "F"): [4.2, 12.4], ("F", "G"): [6.2, 14.6]})
for l in L.values():
    g.climb(l)
g.escape(L["A"], 1); g.escape(L["F"], 1)

# ---- A and B: one long orange brick front, its upper windows boarded in cream.
CREAM, BOARD = "paint#ddd3bb@0.35", "paint#d9c69c@0.4"
for key, wins, bays in (("A", (1.5, 3.7, 6.0, 8.2), ((1.75, 2.7, .5, 3.5, "win"), (4.85, 1.7, 0, 3.4, "pair"), (7.95, 2.7, .5, 3.5, "win"))), ("B", (1.6, 4.0, 6.4), ((1.75, 2.5, .5, 3.5, "win"), (4.0, 1.5, 0, 3.4, "pair"), (6.25, 2.5, .5, 3.5, "win")))):
    l = L[key]; w = g.front(l, bays, skin=CREAM)
    for i in (0, 2):
        p = g.shopwindow(w[i], CREAM if key == "A" else "paint#3e4a3c@0.3", 2, .7, 5, .4)
        if key == "A":
            g.lettering(p, "BALLET  TAP  JAZZ" if i == 0 else "ENROL NOW", .1, .16, "paint#e9dfc6")
        else:
            g.lettering(p, "GUNS  AMMO" if i == 0 else "BOOTS  HATS", .1, .2)
    g.entrance(l, w[1], CREAM if key == "A" else "paint#3e4a3c@0.3")
    g.upstairs(l, wins, 1, style="flat", w=1.15, lo=.75, hi=2.6, fill=BOARD, trim="brickRed#8f4a30@0.4", deep=.05)
    g.band(l, l.z1 - .12, [(0, 0), (.1, .03), (.14, .2), (0, .26)], CREAM); g.band(l, l.top + .2, [(0, 0), (.06, 0), (.06, .12), (.1, .14), (.1, .3), (0, .32)], ORANGE, 1); g.band(l, l.z1 + 3.05, [(0, 0), (.05, 0), (.05, .1), (0, .1)], ORANGE, 1); g.cap(l, "ashlar#d8cfbd@0.5")
g.sign(L["A"], 4.85, 4.0, 6.4, .5, [("CENTRAL TEXAS BALLOT CONSERVATORY", .5, .5)], "paint#46323c@0.3", "paint#e9dfc6", "serif", CREAM)
g.sign(L["B"], 4.0, 4.0, 6.6, .55, [("HAYS COUNTY OUTWITTER", .6, .5)], "paint#2f3d2f@0.3", "paint#d9b45a", "west", "paint#8a6a35")
g.canopy(L["A"], .3, 9.4, 3.72, 2.0, CREAM, .16); g.canopy(L["B"], .3, 7.7, 3.72, 2.0, "paint#3e4a3c@0.3", .16)
# ---- C: pink, blue awning.
l = L["C"]; w = g.front(l, ((1.7, 2.4, .45, 3.3, "win"), (3.95, 1.3, 0, 3.3, "pair"), (5.75, 1.7, .45, 3.3, "win")), skin="paint#d9c2c4@0.3")
for i in (0, 2):
    p = g.shopwindow(w[i], "paint#f0ebe2@0.25", 2, .55, 4, .35)
g.lettering(p, "BISTRO", .1, .2, "paint#e9e4d4", "script"); g.entrance(l, w[1], "paint#f0ebe2@0.25")
g.upstairs(l, (1.4, 3.5, 5.65), 1, style="arch", w=.95, lo=.6, hi=2.75, trim="paint#efe8e0@0.3", frame="paint#efe8e0")
g.awning(l, .25, 6.8, 4.0, 1.05, 1.7, ("canvas#1f74a8@0.1",), .34); g.sign(l, 3.5, 3.72, 4.4, .56, [("Blue Dahlio", .7, .5, "paint#eef0ea", "script")], None, y=l.yf + .92, depth=.02)
g.band(l, l.top + .1, [(0, 0), (.07, 0), (.07, .14), (0, .14)], "paint#efe8e0@0.3", 1); g.cornice(l, "paint#e8dfd8@0.35")
# ---- D and E: white brick, seven arched lights, awnings red, purple, blue, purple.
for key, wins, aw, col in (("D", (1.0, 2.88, 4.75), ((.2, 2.75, "canvas#a62b2f"), (3.0, 5.55, "canvas#6a4a96")), "paint#5a2f36@0.3"), ("E", (.95, 2.4, 3.85, 5.15), ((.2, 2.85, "canvas#2f4f9a"), (3.05, 5.7, "canvas#6a4a96")), "paint#2a2f38@0.3")):
    l = L[key]; w = g.front(l, ((1.45, 2.1, .45, 3.3, "win"), (3.4, 1.25, 0, 3.3, "one"), (4.95, 1.25, .45, 3.3, "win")), skin="paint#e4e0d6@0.35")
    p = g.shopwindow(w[0], col, 2, .55, 4, .4); q = g.shopwindow(w[2], col, 1, .55, 3, .4); g.entrance(l, w[1], col, "one")
    g.lettering(p, "Monrow" if key == "D" else "RAN", .15, .26, "paint#e9dfc6", "script" if key == "D" else "sans"); g.lettering(q, "CUTS" if key == "D" else "5K 10K", .1, .14, "paint#e9dfc6", "sans")
    g.upstairs(l, wins, 1, style="arch", w=.92, lo=.6, hi=2.6, trim="paint#cfcabd@0.35", frame="paint#3f3f42", hood=.13)
    for a, b, c in aw:
        for k in range(2):
            u0 = a + (b - a) * k / 2; g.awning(l, u0 + .03, u0 + (b - a) / 2 - .03, 3.95, .85, 1.15, (c + "@0.15",), .2, ends=True)
    g.sign(l, l.w / 2, 4.18, 3.6 if key == "D" else 2.2, .36, [("MONROW HAIR STUDIO" if key == "D" else "RAN", .6, .5)], "paint#e9e5db@0.2", "paint#2a2a2c", "sans")
    g.cornice(l, "paint#d5d0c3@0.4")
# ---- F and G: tan brick, high stepped parapet, the alley on its right.
for key, wins in (("F", (1.5, 3.5, 5.5)), ("G", (1.5, 3.8))):
    l = L[key]; w = g.front(l, ((1.6, 2.4, .45, 3.35, "win"), (3.65, 1.3, 0, 3.35, "pair"), (5.6, 2.0, .45, 3.35, "win")) if key == "F" else ((1.3, 1.25, 0, 3.35, "one"), (3.4, 2.7, .45, 3.35, "win")), skin=TAN)
    fr = "paint#2b2422@0.3"
    if key == "F":
        p = g.shopwindow(w[0], fr, 2, .6, 4, .45); q = g.shopwindow(w[2], fr, 2, .6, 4, .45); g.entrance(l, w[1], fr); g.lettering(p, "FREAKY FAST", .15, .17, "paint#e9dfc6", "sans"); g.lettering(q, "RED NIGHT TATTOO", .15, .15, "paint#c8362e", "west")
    else:
        g.entrance(l, w[0], fr, "one"); p = g.shopwindow(w[1], fr, 2, .6, 5, .45); g.lettering(p, "CYCLO", .15, .3, "paint#e6a52f", "fat")
    g.upstairs(l, wins, 1, style="flat", w=1.25, lo=.7, hi=2.6, trim=TAN, frame="paint#6a8296@0.3", deep=.05)
    g.band(l, l.z1 - .05, [(0, 0), (.08, 0), (.08, .3), (0, .3)], LIME); g.band(l, l.top + .15, [(0, 0), (.07, 0), (.07, .12), (0, .12)], TAN, 1); g.band(l, l.top + .55, [(0, 0), (.06, 0), (.12, .12), (.12, .26), (0, .26)], TAN, 1); g.cap(l, "ashlar#8f8168@0.6")
g.sign(L["F"], 3.5, 3.95, 5.6, .62, [("JIMMY JOINS", .55, .58, "paint#e9e4d4", "slab"), ("GOURMET SANDWICHES", .16, .16, "paint#e9e4d4")], "paint#8e2019@0.2", frame="paint#2b2422")
g.sign(L["G"], 2.65, 3.95, 3.6, .5, "CYCLO", "paint#22303a@0.2", "paint#e6a52f", "fat"); g.blade(L["F"], 6.6, 3.0, .8, .8, [("RED NIGHT", .24, .66), ("TATTOO", .24, .3)], "paint#1f1c1c", "paint#c8362e")
g.sign(L["G"], 2.65, 7.9, 3.4, .5, "1911", None, "brickTan#8a6f4a@0.4", "serif", s=1, out=0, depth=0)
for key, us in (("A", (1.2, 4.85, 8.5)), ("B", (1.2, 6.8)), ("C", (1.0, 6.0)), ("D", (2.9,)), ("E", (2.9,)), ("F", (1.0, 6.0)), ("G", (2.6,))):
    for u in us:
        g.sconce(L[key], u, L[key].z1 + .25)

# ---- inside
T.ballet(g, L["A"], 17.4); g.partition(L["A"], 17.6, 0, [(3.2, 1.3), (7.4, 1.3)]); T.backroom(g, L["A"], 24.6, 35.4, kind=("cloth", "shoes")); g.hang(L["A"], 17.8, 24.6, 1, shape="globe", c=700, u=(.6,)); g.item(L["A"], "bench", F.pew, 6.4, 23.0, 0, (2.4, .5, .95), 0)
T.outfitter(g, L["B"], 15.4); g.partition(L["B"], 15.6, 0, [(3.6, 1.3)]); T.backroom(g, L["B"], 15.8, 24.2); T.backroom(g, L["B"], 25.0, 35.4, kind=("boxes", "cloth"))
T.bistro(g, L["C"], 12.0); g.partition(L["C"], 12.2, 0, [(3.4, 1.3)]); g.partition(L["C"], 19.6, 0, [(4.2, 1.3)], u0=1.55); T.backroom(g, L["C"], 22.0, 31.2, kind=("jars", "bottles"))
T.salon(g, L["D"], 11.4); g.partition(L["D"], 11.6, 0, [(3.4, 1.2)]); T.backroom(g, L["D"], 15.4, 23.0)
T.runshop(g, L["E"], 11.6); g.partition(L["E"], 11.8, 0, [(2.2, 1.2)]); T.backroom(g, L["E"], 15.6, 23.0, kind=("shoes", "boxes"))
T.sandwich(g, L["F"], 10.8); g.partition(L["F"], 11.0, 0, [(3.6, 1.3)]); T.backroom(g, L["F"], 11.2, 24.2, kind=("jars", "boxes"), lamps=2)
T.cycles(g, L["G"], 13.0); g.partition(L["G"], 13.2, 0, [(3.2, 1.3)]); T.backroom(g, L["G"], 26.4, 36.2); g.hang(L["G"], 13.4, 26, 2, c=600)
l = L["A"]; g.partition(l, 14.0, 1, [(4.6, 1.4)]); T.store(g, l, 1, 25.0, 35.0); g.hang(l, .8, 14, 3, 1, "globe", 640, .6, u=(.28, .72)); g.hang(l, 14, 25, 2, 1, "bulb", 420, .5, u=(.7,), size=.05)
for i in range(4):
    g.item(l, "easel", F.rack, 2.2 + i * 1.8, 4.6 + (i % 2) * 3, .3 * i, (1.5, .5, 1.55), 1); g.item(l, "crate", F.crate, 1.4 + i * 2.1, 1.2, .2, (.6, .45, .4), 1)
T.offices(g, L["B"], 1, .6, 11.8); g.partition(L["B"], 12.0, 1, [(2.4, 1.2)]); T.store(g, L["B"], 1, 25.0, 35.0); g.hang(L["B"], 12, 25, 2, 1, "bulb", 420, .5, u=(.35,), size=.05)
T.loft(g, L["C"], 1, .5, 9.6); g.partition(L["C"], 9.8, 1, [(3.6, 1.2)]); T.loft(g, L["C"], 1, 22.4, 31.0); g.hang(L["C"], 10, 22, 2, 1, "bulb", 420, .5, u=(.6,), size=.05)
T.loft(g, L["D"], 1, .5, 9.0); g.partition(L["D"], 9.4, 1, [(3.4, 1.2)]); g.hang(L["D"], 10, 23, 2, 1, "bulb", 420, .5, u=(.6,), size=.05)
g.hang(L["E"], .5, 23, 4, 1, "globe", 520, .5, u=(.62,), size=.12); g.item(L["E"], "sofa", F.sofa, 4.6, 1.6, pi, (1.9, .85, .85), 1); T.store(g, L["E"], 1, 12.6, 18.0) if False else None
T.loft(g, L["F"], 1, .5, 9.4); g.partition(L["F"], 9.8, 1, [(4.4, 1.2)]); g.hang(L["F"], 10, 24, 2, 1, "bulb", 420, .5, u=(.6,), size=.05); T.store(g, L["G"], 1, .8, 16.0); g.hang(L["G"], 17, 36, 3, 1, "bulb", 380, .5, size=.05)
for k, n in (("A", 3), ("B", 2), ("C", 2), ("D", 1), ("F", 1), ("G", 2)):
    g.rooftop(L[k], n)
g.roofstep("B", "C", 7.0); g.roofstep("E", "F", 5.0); g.roofstep("C", "D", 6.0)
for k, l in L.items():
    g.place(l.title, *l.at(l.w * .58, 3.0 if k != "F" else 3.2), l.z, "room")
    g.place(f"{l.title}, upstairs", *l.at(l.w * .5, 6.4), l.z1, "room")
# On the pavement: planters by the alley mouth and paired bins.


g.route("through Ballot and up the alley stairs to the roofs", (16.35, 19.6, g.ground(16.35, 19.6)), (16.35, 14.4, .15), (18.0, 9.0, .15), (18.0, -3.4, .15), (18.29, -17.6, .15), (18.29, -20.8, .15), (18.29, -24.2, g.ground(18.29, -24.2)), (12.3, -24.2, g.ground(12.3, -24.2)), (12.3, -20.95, g.ground(12.3, -20.95)), (19.9, -20.95, 4.45),
        (20.4, -22.16, 4.45), (13.4, -22.16, 8.4), (13.3, -21.2, 8.4), (13.3, -18.4, 8.25), (12.3, -15.6, 8.25), (12.3, 9.4, 8.25), (7.5, 9.4, 8.25), (1.6, 11.4, 8.05), (-6.4, 13.4, 7.95), (-12.4, 13.4, 7.95))
# ---- the pavement: brick beds between the steps, lamps, boxes, bins
g.beds(((11.9, 3.3, 3.2), (3.4, 3.3, 2.6), (-3.7, 2.85, 2.4), (-9.8, 3.3, 2.8), (-15.8, 3.3, 2.6), (-21.2, 3.3, 1.9), (-26.2, 3.4, 2.0)))
g.twinlamp(9.4, 3.5); g.twinlamp(-17.4, 3.5)
for x in (13.9, 14.6):
    g.edge(P.newsbox, x, 3.5, pi, (.46, .42, 1.2), body="paint#a32620@0.4" if x < 14 else "paint#2f4a6a@0.4")
g.edge(P.bagbin, 1.4, 3.5, 0, (.6, .6, 1.1)); g.edge(P.bagbin, -7.9, 3.5, 0, (.6, .6, 1.1), mat="paint#27457a@0.35"); g.edge(P.loops, 20.0, 5.6, 0, (2.2, .8, .85), "railing"); g.edge(F.bench, 18.0, 4.6, pi, (1.8, .55, .95)); g.edge(P.parking_sign, 5.6, 3.9, 0, (.1, .1, 2.35), "steelColumn"); g.edge(P.parking_sign, -13.4, 3.9, 0, (.1, .1, 2.35), "steelColumn")
for x in (-17.0, -20.4, -22.1):
    g.edge(P.railpost, x, 1.5, pi / 2, (2.2, .1, 1.05), "railing")
g.street_boards((("C", 5.4, ("Bistro", "SOUP", "PIE")), ("E", 1.9, ("Run", "HOLIDAY", "5K")), ("F", 5.4, ("Subs", "OPEN", "LATE"))))
g.hanging("A", 2.9, "BALLOT"); g.hanging("B", 2.7, "BOOTS", "paint#3a2a20@0.3"); g.hanging("D", 2.4, "HAIR", "paint#5a2f36@0.3"); g.hanging("E", 2.35, "RAN", "paint#2f4f9a@0.3", font="sans"); g.hanging("G", 2.3, "CYCLO", "paint#22303a@0.3", "paint#e6a52f", "fat")
g.save()
