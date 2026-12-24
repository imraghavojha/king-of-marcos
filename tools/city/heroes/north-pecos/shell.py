"""Walls, floors, the roof with its lantern, and the partitions of both storeys."""
from base import *

pane = dict(w=2.3, h=1.75, sill=0.95, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
strip = dict(w=2.3, h=0.85, sill=2.35, cols=3, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=2.0, h=2.45, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#3f5c66@0.3", deep=0.16, reveal=TRIM, open="leaf")
tall = dict(w=2.3, h=2.7, sill=0.5, cols=2, rows=3, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
two = [(G, U, 0, -1.6), (U, TOP, 1, U)]; B = 27.58 / 9
walls.run("s", (E, S), (W, S), two, rhythm(pane, pane, but=((0, B * 4.5, door2), (0, 7.3, dict(door2, w=1.7)), (0, B * 7.5, door1), (0, B * 8.5, strip), (1, B * 4.5, tall))), pitch=B, top=T)
walls.run("w", (W, S), (W, N), two, rhythm(strip, pane), pitch=4.55, top=T)
walls.run("n", (W, N), (E, N), two, rhythm(pane, pane, but=((0, B * 0.5, strip), (0, B * 1.5, door1), (1, B * 4.5, dict(tall, sill=0.95, h=2.2)))), pitch=B, top=T)
walls.run("e", (E, N), (E, S), two, rhythm(pane, pane, but=((0, N - 1.6, door2),)), pitch=4.55, top=T)
walls.coping = TRIM

b.tiled("g", [(X0, Y0, -HX, Y1), (-HX, Y0, HX, Y1), (HX, Y0, X1, Y1)], G, 0.4, "slab", 0, lambda x, y: QUARRY if abs(x) < HX and y < HN or (HX < x < 8.6 and y < -2.5) else LINO)
b.tiled("u", [(X0, Y0, -HX, Y1), (-HX, Y0, HX, Y1), (HX, Y0, X1, Y1)], U, 0.3, "steelDeck", 1, lambda x, y: OAKY if abs(x) < HX and y < HN else LINO, ACOU, holes=[WELL])
LAN = (-2.2, -0.6, 2.2, 4.3)
roof(h, "r", [(X0, Y0, X1, Y1)], T, 2, "gravelRoof#6f5f55@0.5", ACOU, [LAN])
x0, y0, x1, y1 = LAN  # the lantern: a box of glass over the well
for name, a, c in (("s", (x1, y0), (x0, y0)), ("w", (x0, y0), (x0, y1)), ("n", (x0, y1), (x1, y1)), ("e", (x1, y1), (x1, y0))):
    f = F.Facade(kit, f"lan.{name}", a, c); p = f.panel(f"lan.{name}", 0, f.length, T - 0.3, T + 1.0, "curtainWall", 0.12, 3); n = max(2, round(f.length / 1.1))
    for inner in (False, True): m = f.mesh(p, inner); m.box((0, -0.12, T - 0.3), (f.length, 0.04, T + 0.18), TRIM, "x- x+"); o = -0.05 if not inner else -0.07; m.quad((0, o, T + 0.18), (f.length, o, T + 0.18), (f.length, o, T + 1.0), (0, o, T + 1.0), "glass#a9bab8", (0, 1 if not inner else -1, 0))
    m = f.mesh(p); [m.box((f.length * i / n - 0.03, -0.1, T + 0.18), (f.length * i / n + 0.03, 0.02, T + 1.0), BRONZE_) for i in range(n + 1)]
p = kit.slab("lan.top", x0 - 0.25, y0 - 0.25, x1 + 0.25, y1 + 0.25, T + 1.12, 0.14, "steelDeck", 4, "membrane#8f8579@0.5", "planks#a88256@0.15", kind="roof", edge=TRIM); b.floors.append((x0, y0, x1, y1, T + 1.12, p))

# ---- Ground floor. The hall in the middle; whoever stands in it sees every door.
ZG, ZU = U - 0.3, T - 0.3
P("a.w", (-HX, Y0), (-HX, Y1), G, ZG, 0, [D(4.85), D(9.7), D(14.4, "shut")]); P("a.e", (HX, Y1), (HX, Y0), G, ZG, 0, [D(2.4), gap(7.4, 2.4, 2.5), D(14.0, None, 1.4, 2.3)])
P("a.s", (-HX, HS), (HX, HS), G, ZG, 0, [gap(HX, 3.4, 2.7)]); P("a.n", (HX, HN), (-HX, HN), G, ZG, 0, [D(1.5), D(8.9)], step=4.2)
P("a.l1", (-2.5, Y0), (-2.5, HS), G, ZG, 0, [D(2.4)]); P("a.l2", (2.5, HS), (2.5, Y0), G, ZG, 0, [D(1.6)])
P("a.w1", (X0, -2.5), (-HX, -2.5), G, ZG, 0, []); P("a.w2", (X0, 3.1), (-HX, 3.1), G, ZG, 0, [D(6.4, "shut")])
P("a.e1", (HX, 4.5), (X1, 4.5), G, ZG, 0, [D(6.4)]); P("a.e2", (HX, -2.5), (X1, -2.5), G, ZG, 0, [D(1.7, None, 1.3, 2.3), D(6.8)]); P("a.e3", (8.7, Y0), (8.7, -2.5), G, ZG, 0, [])
# ---- Upper floor: a gallery round the well.
P("b.w", (-HX, Y0), (-HX, Y1), U, ZU, 1, [D(2.6), D(6.4, wide=1.6), D(14.2)]); P("b.e", (HX, Y1), (HX, Y0), U, ZU, 1, [D(3.0), D(8.3), D(14.6)])
P("b.s", (-HX, HS), (HX, HS), U, ZU, 1, [dict(D(HX, wide=1.6), panels="slim")]); P("b.n", (HX, HN), (-HX, HN), U, ZU, 1, [D(1.5), D(8.9)], step=4.2)
P("b.w1", (X0, 2.3), (-HX, 2.3), U, ZU, 1, [D(1.6)]); P("b.e1", (HX, 3.6), (X1, 3.6), U, ZU, 1, [D(7.4, "shut")]); P("b.e2", (HX, -2.7), (X1, -2.7), U, ZU, 1, [])

# ---- The stair: planks on two strings, nothing between them, so that the river shows through.
for x, y in ((-2.0, 0.95), (2.0, 0.95), (-2.0, 2.25), (2.0, 2.25)): p = kit.panel(f"st.post{x}{y}", "column", "steelColumn", (x, y, (G + 1.95) / 2), 0, 0, (0.1, 1.95 - G, 0.1), 0); p.mesh((0, 0, 0), True).box((x - 0.05, y - 0.05, G), (x + 0.05, y + 0.05, 1.95), IRON, "z- z+")
p = kit.slab("st.land", -2.08, 0.85, 2.08, 2.35, 2.15, 0.14, "woodFloor", 0, OAKY, OAKY, edge=IRON, supports=",".join(f"st.post{x}{y}" for x in (-2.0, 2.0) for y in (0.95, 2.25))); b.floors.append((-2.08, 0.85, 2.08, 2.35, 2.15, p))
openstair("st.a", (-1.25, -1.9, G), (-1.25, 0.85, 2.15), 1.55, 0, OAKY, steps=12); openstair("st.b", (1.25, 0.85, 2.15), (1.25, -1.95, U), 1.55, 0, OAKY, steps=12)
b.rail("st.r1", (-2.04, 2.3), (2.04, 2.3), 2.15, 0, 1.0, supports="st.land"); b.rail("st.r2", (-2.04, 0.95), (-2.04, 2.25), 2.15, 0, 1.0, supports="st.land"); b.rail("st.r3", (2.04, 0.95), (2.04, 2.25), 2.15, 0, 1.0, supports="st.land")
b.rail("well.w", (-2.16, -1.95), (-2.16, 1.2), U, 1, 1.0); b.rail("well.w2", (-2.16, 1.2), (-2.16, 4.35), U, 1, 1.0); b.rail("well.e", (2.16, 4.35), (2.16, 1.2), U, 1, 1.0); b.rail("well.e2", (2.16, 1.2), (2.16, -1.95), U, 1, 1.0); b.rail("well.s", (0.4, -2.0), (-2.1, -2.0), U, 1, 1.0)
