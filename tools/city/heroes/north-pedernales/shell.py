"""Walls, the hipped roof with a clock on its ridge, ceilings, partitions."""
from base import *
from hips import Hips

pane = dict(w=2.1, h=1.6, sill=1.0, cols=3, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=1.9, h=2.35, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
roll = dict(door=True, open=True, w=3.2, h=3.0, reveal=TRIM)
one = [(G, EAVE, 0, -1.2)]; L = E - W
walls.run("n", (W, N), (E, N), one, rhythm(pane, but=((0, 4.12 - W, door2), (0, 1.0 - W, None))), pitch=L / 9, top=EAVE)
walls.run("e", (E, N), (E, S), one, rhythm(pane, but=((0, N - CY, door2),)), pitch=(N - S) / 5, top=EAVE)
walls.run("s", (E, S), (WE, S), one, rhythm(pane, but=((0, E - 4.3, door2),)), pitch=(E - WE) / 4, top=EAVE)
walls.run("we", (WE, S), (WE, WS), one, rhythm(pane), pitch=5.0, top=EAVE)
walls.run("ws", (WE, WS), (W, WS), one, rhythm(pane, but=((0, WE + 8.0, roll),)), pitch=(WE - W) / 4, top=EAVE)
walls.run("w", (W, WS), (W, N), one, rhythm(pane), pitch=(N - WS) / 6, top=EAVE)

wood = lambda x, y: STONE_ if HX0 < x < HX1 and y > HY0 or (x > 2.4 and x < HX1 and y < HY0) else CONC if x < 2.1 and y < HY0 else LINO
b.tiled("g", [(X0, WS + 0.4, HX0, Y1), (HX0, WS + 0.4, WE - 0.4, HY0), (HX0, HY0, HX1, HY1), (HX0, HY1, HX1, Y1), (WE - 0.4, Y0, HX1, HY0), (HX1, Y0, X1, Y1)], G, 0.45, "slab", 0, wood)
b.tiled("c", [(X0, WS + 0.4, HX0, Y1), (HX0, WS + 0.4, WE - 0.4, HY0), (HX0, HY1, HX1, Y1), (WE - 0.4, Y0, HX1, HY0), (HX1, Y0, X1, Y1)], C + 0.12, 0.12, "drywall", 1, "insulation#c9b8a0@0.3", ACOU, step=4.4)

LAN = (CX - 0.85, CY - 0.85, CX + 0.85, CY + 0.85); BOARDS = "planks#94704a@0.2"
top = Hips(h, "r", [(W, S, E, N), (W, WS, WE, N)], EAVE + 0.1, PITCH, "shingle#5f5148@0.5", BOARDS, 0.7, [LAN], fascia=TRIM, cap="shingle#4d4139@0.5")

# ---- Partitions. The hall's own walls go on up to the rafters.
def hall(name, a, c, doors): P(name, a, c, G, C, 0, doors, thick=0.18); P(name + ".up", a, c, C, 4.95, 1, [], thick=0.18, looks=Looks(PLASTER), kind="wall")
hall("h.s", (HX0, HY0), (HX1, HY0), [D(3.2, None, 2.4, 2.6), gap(9.3, 2.2, 2.6)]); hall("h.n", (HX1, HY1), (HX0, HY1), [gap(1.88, 1.9, 2.5), D(8.0)])
hall("h.w", (HX0, HY0), (HX0, HY1), [D(5.9)]); hall("h.e", (HX1, HY1), (HX1, HY0), [D(4.03, wide=1.7, panels="slim"), D(6.9, "shut")])
for sx, nm in ((HX0, "w"), (HX1, "e")):  # the triangles under the slope at both ends
    for s0, s1 in ((HY0, CY), (CY, HY1)):
        lo, hi = 4.95, top.z(sx, CY) - 0.24; w = s1 - s0; pts = [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5)] if s0 < CY - 0.1 else [(-0.5, -0.5), (0.5, -0.5), (-0.5, 0.5)]
        p = kit.panel(f"h.tri{nm}{s0:.0f}", "wall", "drywall", (sx, (s0 + s1) / 2, (lo + hi) / 2), math.pi / 2, 0, (w, hi - lo, 0.14), 1, outline=[round(v, 4) for u, z in pts for v in (u * w, z * (hi - lo))]); m = p.mesh(None, True)
        for o in (-0.07, 0.07): m.face([p.local((sx + o, (s0 + s1) / 2 + u * w, (lo + hi) / 2 + z * (hi - lo))) for u, z in pts], PLASTER, (0, -o, 0))
P("p.x1", (2.33, HY1), (2.33, Y1), G, C, 0, [D(1.9)]); P("p.x2", (HX1, HY1), (HX1, Y1), G, C, 0, [D(2.1)]); P("p.x3", (HX0, HY1), (HX0, Y1), G, C, 0, [D(1.9)])
P("p.y1", (X0, 2.6), (HX0, 2.6), G, C, 0, [D(5.2)]); P("p.y2", (X0, HY0), (HX0, HY0), G, C, 0, [D(4.6)]); P("p.y3", (HX1, HY0), (X1, HY0), G, C, 0, [D(6.0)]); P("p.y4", (HX1, HY1), (X1, HY1), G, C, 0, [D(6.4, "shut")])
P("p.s1", (WE - 0.33, S - 0.06), (WE - 0.33, HY0), G, C, 0, [D(2.76, None, 1.5, 2.4)]); P("p.s2", (HX1, HY0), (HX1, Y0), G, C, 0, [D(2.6)])

# ---- The clock on the ridge: four faces of milk glass round a shaft; from the hall they are the lamps.
x0, y0, x1, y1 = LAN; ZL, ZT = 5.3, 6.7
for name, a, c in (("s", (x1, y0), (x0, y0)), ("w", (x0, y0), (x0, y1)), ("n", (x0, y1), (x1, y1)), ("e", (x1, y1), (x1, y0))):
    f = F.Facade(kit, f"cup.{name}", a, c); p = f.panel(f"cup.{name}", 0, f.length, ZL, ZT, "studSiding", 0.1, 3); w = f.length; zc = 6.3
    for inner in (False, True):
        m = f.mesh(p, inner); o, d = (0.03, 1) if not inner else (-0.1, -1); m.quad((0, o, ZL), (w, o, ZL), (w, o, ZT), (0, o, ZT), "boardBatten#d2c9b6@0.35" if not inner else BOARDS, (0, d, 0)); ring = [(w / 2 + 0.37 * math.cos(2 * math.pi * k / 16), o + d * 0.012, zc + 0.37 * math.sin(2 * math.pi * k / 16)) for k in range(16)]; m.face(ring, "paint#f4ecd2@0!0.7", (0, d, 0))
        for k in range(12): t = 2 * math.pi * k / 12; u = lambda r_: (w / 2 + r_ * math.sin(t), o + d * 0.03, zc + r_ * math.cos(t)); m.beam(u(0.28), u(0.34), 0.035 if k % 3 == 0 else 0.018, 0.01, HAND, up=(0, 1, 0), caps=False)
        for t, r_, t_ in ((2 * math.pi * (10 + 9 / 60) / 12, 0.19, 0.036), (2 * math.pi * 9 / 60, 0.3, 0.024)): m.beam((w / 2, o + d * 0.035, zc), (w / 2 + r_ * math.sin(t) * (1 if not inner else -1) * 1, o + d * 0.035, zc + r_ * math.cos(t)), t_, 0.012, HAND, up=(0, 1, 0), caps=False)
    m = f.mesh(p); [m.box((u - 0.06, -0.02, ZL), (u + 0.06, 0.08, ZT), TRIM, "z-") for u in (0.04, w - 0.04)]
kit.slope("cup.roof.s", [(x0 - 0.2, y0 - 0.2, ZT), (x1 + 0.2, y0 - 0.2, ZT), (CX, CY, ZT + 0.24)], "trussShingle", 4, "seamMetal#6d7a70@0.4", BOARDS, thickness=0.08); kit.slope("cup.roof.n", [(x1 + 0.2, y1 + 0.2, ZT), (x0 - 0.2, y1 + 0.2, ZT), (CX, CY, ZT + 0.24)], "trussShingle", 4, "seamMetal#6d7a70@0.4", BOARDS, thickness=0.08)
kit.slope("cup.roof.w", [(x0 - 0.2, y1 + 0.2, ZT), (x0 - 0.2, y0 - 0.2, ZT), (CX, CY, ZT + 0.24)], "trussShingle", 4, "seamMetal#6d7a70@0.4", BOARDS, thickness=0.08); kit.slope("cup.roof.e", [(x1 + 0.2, y0 - 0.2, ZT), (x1 + 0.2, y1 + 0.2, ZT), (CX, CY, ZT + 0.24)], "trussShingle", 4, "seamMetal#6d7a70@0.4", BOARDS, thickness=0.08)
# Rafters and ties of the hall, dark against the boards.
near = lambda nm, x: min((q for q in kit.panels if q.name.startswith(nm)), key=lambda q: abs(q.center[0] - x)).name
for i, x in enumerate((-3.4, -1.0, 2.0, 4.4)):
    p = kit.panel(f"tie.{i}", "roof", "woodPost", (x, CY, 5.0), 0, 0, (0.16, 0.2, HY1 - HY0 - 0.2), 2, supports=near("h.s.up", x) + "," + near("h.n.up", x)); m = p.mesh((0, 0, 0), True); m.box((x - 0.08, HY0 + 0.1, 4.9), (x + 0.08, HY1 - 0.1, 5.1), WALNUT); zt = top.z(x, CY) - 0.34
    m.beam((x, CY, 5.1), (x, CY, zt), 0.14, 0.14, WALNUT, up=(1, 0, 0), caps=False); [m.beam((x, CY, 5.2), (x, CY + s_ * 2.0, top.z(x, CY + 2.0) - 0.3), 0.1, 0.1, WALNUT, up=(1, 0, 0), caps=False) for s_ in (-1, 1)]; [m.beam((x, CY, zt + 0.02), (x, CY + s_ * (CY - HY0 - 0.1), top.z(x, HY0) - 0.3), 0.12, 0.16, WALNUT, up=(1, 0, 0), caps=False) for s_ in (-1, 1)]
