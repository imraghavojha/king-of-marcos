"""Walls, the long roof with twelve skylights, trusses, the rooms at the north end."""
from base import *
from hips import Hips

high = dict(w=2.6, h=0.95, sill=1.95, cols=4, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
pane = dict(w=1.9, h=1.55, sill=0.95, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=1.9, h=2.35, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#6d3a30@0.3", deep=0.16, reveal=TRIM, open="leaf")
big = dict(door=True, open=True, w=4.2, h=2.95, reveal=TRIM); dock = dict(door=True, open=True, w=3.0, h=2.8, reveal=TRIM)
one = [(G, EAVE, 0, -1.8)]; L = NN - S
walls.run("e", (E, NN), (E, S), one, rhythm(high, but=((0, NN - 20.0, pane), (0, NN - 13.0, pane), (0, NN - 3.0, big))), pitch=L / 10, top=EAVE)
walls.run("s", (E, S), (W, S), one, rhythm(high, but=((0, E + 1.2, dock),)), pitch=(E - W) / 5, top=EAVE)
walls.run("w", (W, S), (W, N), one, rhythm(high, but=((0, 13.0 - S, pane), (0, -9.0 - S, dict(door1)))), pitch=(N - S) / 9, top=EAVE)
walls.run("nw", (W, N), (NX, N), one, rhythm(None, but=((0, -6.1 - W, door2), (0, -9.9 - W, pane))), pitch=(NX - W) / 3, top=EAVE)
walls.run("nn", (NX, N), (NX, NN), one, rhythm(None, but=((0, 1.4, door1), (0, 4.6, pane))), pitch=3.08, top=EAVE)
walls.run("n", (NX, NN), (E, NN), one, rhythm(pane), pitch=(E - NX) / 4, top=EAVE)

b.tiled("g", [(X0, Y0, X1, HN), (X0, HN, X1, Y1), (NX + 0.4, Y1, X1, Y2)], G, 0.45, "slab", 0, lambda x, y: SLAB if y < HN else LINO)
b.tiled("c", [(X0, HN, X1, Y1), (NX + 0.4, Y1, X1, Y2)], C + 0.12, 0.12, "drywall", 1, "insulation#c9b8a0@0.3", ACOU, step=4.4)
P("n.s", (X0, HN), (X1, HN), G, C, 0, [D(1.6), gap(5.41, 2.6, 2.55), D(10.6, "shut"), D(17.6, wide=1.7, panels="slim")], build="block", thick=0.2, looks=Looks(PLASTER, DADO, "paint#4a3c34@0.15", "paint#4a3c34@0.15", "planks#a87b4c@0.15", "paint#33302c@0.25"))
P("n.x1", (-8.2, HN), (-8.2, Y1), G, C, 0, [D(4.6)]); P("n.x2", (-4.0, HN), (-4.0, Y1), G, C, 0, [D(3.4)]); P("n.x3", (3.2, HN), (3.2, Y1), G, C, 0, [D(5.6)]); P("n.y", (-4.0, Y1 + 0.06), (X1, Y1 + 0.06), G, C, 0, [D(4.4), D(10.6)]); P("n.x4", (4.4, Y1 + 0.12), (4.4, Y2), G, C, 0, [D(3.2)])

holes = [(x - LW / 2, y - LD / 2, x + LW / 2, y + LD / 2) for x in LIGHTS_X for y in LIGHTS_Y] + [(4.6, 19.2, 6.4, 20.2)]
BOARDS = "planks#a58a66@0.2"; top = Hips(h, "r", [(W, S, E, N), (NX, S, E, NN)], EAVE + 0.1, PITCH, "membrane#4d4845@0.5", BOARDS, 0.5, holes, fascia=TRIM, cap="seamMetal#4a4643@0.4")
P("gable", (X0, HN), (X1, HN), C, EAVE + 0.0, 1, [], build="block", thick=0.2, looks=Looks(PLASTER), kind="wall")
for s0, s1, flip in ((X0, MX, False), (MX, X1, True)):  # the wall over the north rooms up to the boards
    lo, hi = EAVE, top.z(MX, HN) - 0.22; w = s1 - s0; k = 0.12 / (hi - lo); pts = [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, -0.5 + k)]; pts = [(-u, z) for u, z in pts][::-1] if flip else pts
    p = kit.panel(f"gable.t{int(flip)}", "wall", "block", ((s0 + s1) / 2, HN, (lo + hi) / 2), 0, 0, (w, hi - lo, 0.18), 1, outline=[round(v, 4) for u, z in pts for v in (u * w, z * (hi - lo))]); m = p.mesh(None, True)
    for o in (-0.09, 0.09): m.face([p.local(((s0 + s1) / 2 + u * w, HN + o, (lo + hi) / 2 + z * (hi - lo))) for u, z in pts], PLASTER, (0, -o, 0))
for i, (x0, y0, x1, y1) in enumerate(holes):  # the lights: glass on a curb, falling with the roof
    z = lambda x, y, o: (x, y, top.z(x, y) + o); c = [(x0 - 0.06, y0 - 0.06), (x1 + 0.06, y0 - 0.06), (x1 + 0.06, y1 + 0.06), (x0 - 0.06, y1 + 0.06)]
    made = kit.slope(f"light.{i}", [z(x, y, 0.24) for x, y in c], "glass", 3, "glass#c4d3d2", None, step=(4, 4), thickness=0.04, back="glass#c4d3d2"); host = min(top.panels, key=lambda q: math.dist(q.center[:2], ((x0 + x1) / 2, (y0 + y1) / 2)))
    for q in made: q.props["supports"] = host.name
    for p0, p1 in zip(c, c[1:] + c[:1]): top.draw(z(*p0, 0.02), z(*p1, 0.02), 0.09, 0.42, "seamMetal#8a867c@0.4")
    m = made[0].mesh(None); n = 3 if i < 12 else 2
    for j in range(1, n): u = x0 + (x1 - x0) * j / n; m.beam(made[0].local(z(u, y0, 0.25)), made[0].local(z(u, y1, 0.25)), 0.05, 0.05, BRONZE_, up=(0, 0, 1), caps=False)
    lamp_light((x0 + x1) / 2, (y0 + y1) / 2, 3.4 if i < 12 else 2.9, "hall", 560, 8, "#eef2ff")
near = lambda nm, y: min((q for q in kit.panels if q.name.startswith(nm)), key=lambda q: abs(q.center[1] - y)).name
for i, y in enumerate((-20.1, -15.1, -10.1, -5.1, -0.1, 4.9)):  # steel trusses between the lights
    zb = EAVE - 0.12; p = kit.panel(f"truss.{i}", "roof", "steelDeck", (MX, y, zb + 0.5), 0, 0, (X1 - X0, 1.0, 0.12), 2, supports=near("O.w.", y) + "," + near("O.e.", y)); m = p.mesh((0, 0, 0), True); zt = lambda x: top.z(x, y) - 0.27; n = 12
    m.box((X0, y - 0.05, zb - 0.06), (X1, y + 0.05, zb + 0.04), STEELB); xs = [X0 + (X1 - X0) * k / n for k in range(n + 1)]
    for s0, s1 in ((X0, MX), (MX, X1)): m.beam((s0, y, zt(s0)), (s1, y, zt(s1)), 0.1, 0.1, STEELB, caps=False)
    for k in range(n): a, c = xs[k], xs[k + 1]; m.beam(*(((a, y, zb), (c, y, zt(c))) if k % 2 == 0 else ((a, y, zt(a)), (c, y, zb))), 0.05, 0.05, STEELB, up=(0, 1, 0), caps=False)
