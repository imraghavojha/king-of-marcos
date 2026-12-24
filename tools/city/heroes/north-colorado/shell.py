"""Walls, the red metal roof with its deep eaves, ceilings, partitions."""
from base import *
from hips import Hips

pane = dict(w=2.2, h=1.75, sill=0.95, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
high = dict(w=2.4, h=0.6, sill=2.8, cols=4, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=1.9, h=2.35, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#41566b@0.3", deep=0.16, reveal=TRIM, open="leaf")
roll = dict(door=True, open=True, w=2.8, h=2.9, reveal=TRIM)
one = [(G, EAVE, 0, -1.5)]
walls.run("e", (E, N), (E, S), one, rhythm(pane, but=((0, N + 5.0, roll), (0, N - 1.0, door1))), pitch=3.105, top=EAVE)
walls.run("s", (E, S), (W, S), one, rhythm(high), pitch=(E - W) / 9, top=EAVE)
walls.run("w", (W, S), (W, NW_), one, rhythm(high, but=((0, 5.2 - S, door1), (0, 8.6 - S, pane))), pitch=(NW_ - S) / 5, top=EAVE)
walls.run("nw", (W, NW_), (XA, NW_), one, rhythm(pane), pitch=(XA - W) / 2, top=EAVE)
walls.run("nn", (XA, NW_), (XA, NN), one, rhythm(None), pitch=1.81, top=EAVE)
walls.run("n", (XA, NN), (XB, NN), one, rhythm(pane, but=((0, -1.7 - XA, door2),)), pitch=(XB - XA) / 3, top=EAVE)
walls.run("ne", (XB, NN), (XB, N), one, rhythm(pane), pitch=(NN - N) / 2, top=EAVE)
walls.run("p", (XB, N), (E, N), one, rhythm(pane, but=((0, 8.6 - XB, door2),)), pitch=(E - XB) / 4, top=EAVE)

cover = lambda x, y: PARK if x < HX and y > HY and x > XA + 0.3 else SLAB if x > HX and y < MY else LINO
b.tiled("g", [(X0, Y0, HX, HY), (HX, Y0, X1, MY), (HX, MY, X1, Y1), (X0, HY, XA + 0.35, NW_ - 0.4), (XA + 0.35, HY, XB - 0.4, NN - 0.4)], G, 0.45, "slab", 0, cover)
b.tiled("c", [(X0, Y0, HX, HY), (HX, Y0, X1, MY), (HX, MY, X1, Y1), (X0, HY, XA + 0.35, NW_ - 0.4), (XA + 0.35, HY, XB - 0.4, NN - 0.4)], C + 0.12, 0.12, "drywall", 1, "insulation#c9b8a0@0.3", ACOU, step=4.4)
top = Hips(h, "r", [(W, S, E, N), (W, S, XB, NW_), (XA, S, XB, NN)], EAVE + 0.1, PITCH * 0.8, ROOFRED, "planks#8a6a48@0.25", 1.1, (), fascia=TRIM, cap="seamMetal#7f3529@0.4", step=(4.4, 4.4))

P("a.n", (X0, HY + 0.1), (XB + 0.1, HY + 0.1), G, C, 0, [D(6.3, wide=1.2), D(12.2, wide=1.2)], build="block", thick=0.2); P("a.e", (HX + 0.1, Y0), (HX + 0.1, N - 0.1), G, C, 0, [D(3.2, wide=1.2), D(8.9, wide=1.2)], build="block", thick=0.2)
P("f.s", (HX + 0.1, MY), (X1, MY), G, C, 0, [D(5.6, wide=1.7, panels="slim")]); P("m.e", (XA + 0.33, NW_ + 0.9), (XA + 0.33, HY + 0.1), G, C, 0, [D(4.5)])
