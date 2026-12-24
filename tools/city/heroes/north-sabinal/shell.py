"""Walls, the red roof with its deep eaves, ceilings, partitions."""
from base import *
from hips import Hips

pane = dict(w=2.4, h=1.7, sill=1.0, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
high = dict(w=2.6, h=0.5, sill=3.28, cols=4, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=1.9, h=2.35, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#39433b@0.3", deep=0.16, reveal=TRIM, open="leaf")
roll = dict(door=True, open=True, w=3.4, h=3.1, reveal=TRIM)
one = [(G, EAVE, 0, -1.4)]
walls.run("e", (E, N), (E, S), one, rhythm(pane, but=((0, N - 5.0, roll), (0, N + 6.0, roll))), pitch=4.004, top=EAVE)
walls.run("s", (E, S), (SE, S), one, rhythm(pane, but=((0, 2.0, door2), (0, 10.2, door2))), pitch=(E - SE) / 6, top=EAVE)
walls.run("se", (SE, S), (SE, SW), one, rhythm(pane), pitch=3.36, top=EAVE)
walls.run("sw", (SE, SW), (W, SW), one, rhythm(pane, but=((0, SE + 5.4, door1), (0, SE + 14.0, high))), pitch=(SE - W) / 4, top=EAVE)
walls.run("w", (W, SW), (W, NW_), one, rhythm(high), pitch=(NW_ - SW) / 9, top=EAVE)
walls.run("nw", (W, NW_), (NX, NW_), one, rhythm(high), pitch=(NX - W) / 3, top=EAVE)
walls.run("nn", (NX, NW_), (NX, NN), one, rhythm(high), pitch=3.085, top=EAVE)
walls.run("n", (NX, NN), (NE, NN), one, rhythm(pane, but=((0, 7.0 - NX, door2),)), pitch=(NE - NX) / 4, top=EAVE)
walls.run("ne", (NE, NN), (NE, N), one, rhythm(pane, but=((0, NN - 14.4, door2),)), pitch=(NN - N) / 4, top=EAVE)
walls.run("nb", (NE, N), (E, N), one, rhythm(None), pitch=5.62, top=EAVE)

cover = lambda x, y: SLAB if x > HX and y < HY else QUARRY if y > N - 0.2 and x > NX else LINO
b.tiled("g", [(X0, SW + 0.4, SE - 0.4, Y0), (X0, Y0, HX, NW_ - 0.4), (HX, Y0, X1, HY), (HX, HY, X1, N - 0.2), (HX, N - 0.2, NX + 0.4, NW_ - 0.4), (NX + 0.4, N - 0.2, NE - 0.4, NN - 0.4)], G, 0.45, "slab", 0, cover)
b.tiled("c", [(X0, SW + 0.4, SE - 0.4, Y0), (X0, Y0, HX, NW_ - 0.4), (HX, HY, X1, Y1), (HX, Y1, NX + 0.4, NW_ - 0.4), (NX + 0.4, Y1, NE - 0.4, NN - 0.4)], C + 0.12, 0.12, "drywall", 1, "insulation#c9b8a0@0.3", ACOU, step=4.4)
b.tiled("ch", [(HX, Y0, X1, HY)], CH + 0.12, 0.12, "steelDeck", 1, "insulation#c9b8a0@0.3", "corrugated#8f8b7e@0.3", step=4.4)
top = Hips(h, "r", [(W, S, E, N), (W, SW, SE, NW_), (W, S, SE, NW_), (NX, S, NE, NN)], EAVE + 0.1, PITCH, ROOFRED, "planks#8a6a48@0.25", 1.3, (), fascia=TRIM, cap="membrane#7a3a2e@0.45", step=(4.4, 4.4))

P("h.w", (HX, Y0), (HX, HY), G, CH, 0, [D(3.4), D(10.4, wide=1.7, panels="slim")], build="block", thick=0.2); P("h.n", (HX, HY), (X1, HY), G, CH, 0, [D(1.6), D(9.2, None, 2.2, 2.6), D(17.6)], build="block", thick=0.2)
P("m.w", (HX, HY), (HX, N), G, C, 0, [D(6.9)]); P("m.n", (NX + 0.33, N - 0.1), (NE + 0.06, N - 0.1), G, C, 0, [D(1.3), gap(11.6, 2.6, 2.4)], build="block", thick=0.2)
P("w.1", (X0, S + 0.1), (HX, S + 0.1), G, C, 0, [D(3.2), D(8.2)]); P("w.2", (X0, -5.6), (HX, -5.6), G, C, 0, [D(6.6)]); P("w.3", (X0, 1.8), (HX, 1.8), G, C, 0, [D(4.6)]); P("w.4", (X0, N), (NX + 0.4, N), G, C, 0, [D(3.4), D(8.0, "shut")])
P("w.5", (HX, S + 0.1), (SE + 0.06, S + 0.1), G, C, 0, [])
P("w.6", (NX + 0.3, NW_ + 0.4), (NX + 0.3, N), G, C, 0, [D(3.74)])
