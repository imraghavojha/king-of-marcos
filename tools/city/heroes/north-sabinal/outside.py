"""The terrace with its white pergola, the loading drive, the porch of the post office, and the army."""
from base import *
from heraldry import standard
import mail
import shell

PAVE, OLD, WHITE, KR = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6", "paint#e9e6dc@0.25", "canvas#b59468@0.25"
for run, at, w in (("e", N - 5.0, 3.35), ("e", N + 6.0, 3.35), ("s", E - 14.74, 1.85), ("s", E - 6.54, 1.85), ("sw", 1.89, 1.05), ("n", 7.0 - NX, 1.85), ("ne", NN - 14.4, 1.85)): sill(run, at, w, G)
for run, L in (("e", N - S), ("s", E - SE), ("se", S - SW), ("sw", SE - W), ("n", NE - NX), ("ne", NN - N), ("nb", E - NE)): brow(run, 0, L, G - 0.14, 0.08, 0.14)
def down(x, y, dx, dy, width, long):  # a short ramp from a paving edge to the grass
    z = ground(x + dx * long, y + dy * long) + 0.03
    if G - z > 0.06: s.ramp((x + dx * long, y + dy * long, z), (x, y, G), width, OLD, 0.5)
# ---- South-east: the terrace.
TX0, TX1, TY = SE, 9.4, -20.5
s.pad(TX0, TY, TX1, S, G, 1.1, PAVE); s.pad(TX1, -15.8, 16.2, S, G, 1.3, PAVE); down(16.2, -14.9, 1, 0, 1.7, 2.6); down(2.0, TY, 0, -1, 2.4, 2.2)
posts = []
for x in (-2.4, 1.0, 4.4, 7.8):
    for y in (-19.6, -16.2): p = kit.panel(f"perg.{x}.{y}", "column", "woodPost", (x, y, G + 1.32), 0, 0, (0.2, 2.64, 0.2), 0); m = p.mesh((0, 0, 0)); m.box((x - 0.09, y - 0.09, G), (x + 0.09, y + 0.09, G + 2.64), WHITE, "z- z+"); m.box((x - 0.14, y - 0.14, G), (x + 0.14, y + 0.14, G + 0.2), WHITE, "z-"); posts.append(p.name)
top_ = kit.panel("perg.top", "roof", "woodPost", (2.7, -17.9, G + 2.82), 0, 0, (11.2, 4.4, 0.3), 1, supports=",".join(posts)); m = top_.mesh((0, 0, 0)); [m.box((-3.0, y - 0.05, G + 2.64), (8.4, y + 0.05, G + 2.86), WHITE) for y in (-19.68, -19.52, -16.28, -16.12)]; [m.box((-2.8 + 0.5 * i, -20.2, G + 2.86), (-2.73 + 0.5 * i, -15.6, G + 3.02), WHITE) for i in range(23)]
r = Dice(4)
for i in range(46):  # a vine along the south beam
    x = -2.9 + 0.245 * i; z = G + 2.95 + 0.12 * math.sin(i * 1.9); y = -19.6 + r(-0.35, 0.35); a = r(0, TAU); l = r(0.16, 0.3); m.face([(x - l * math.cos(a), y - l * math.sin(a), z), (x + l * math.sin(a), y - l * math.cos(a), z + 0.06), (x + l * math.cos(a), y + l * math.sin(a), z + 0.02), (x - l * math.sin(a), y + l * math.cos(a), z + 0.08)], ("canvas#5f7a3f@0.3", "canvas#7a6a35@0.3", "canvas#a35a2c@0.3")[i % 3], (0, 0, 1)); m.face([(x - 0.1, y - 0.1, z), (x + 0.1, y - 0.1, z), (x + 0.02, y - 0.12, z - r(0.2, 0.55))], ("canvas#5f7a3f@0.3", "canvas#a35a2c@0.3")[i % 2], (0, -1, 0)); m.face([(x - 0.1, y - 0.095, z), (x + 0.02, y - 0.115, z - 0.35), (x + 0.1, y - 0.095, z)], "canvas#6a7238@0.3", (0, 1, 0))
def picnic(q): q.lathe([(0.55, 0.72), (0.55, 0.76), (0, 0.76)], WHITE, sides=14); q.lathe([(0.3, 0), (0.05, 0.05), (0.05, 0.72)], IRON, sides=8); [(q.lathe([(0.19, 0.42), (0.19, 0.46), (0, 0.46)], WHITE, (0.88 * math.cos(a), 0.88 * math.sin(a), 0), 10), q.lathe([(0.15, 0), (0.03, 0.04), (0.03, 0.42)], IRON, (0.88 * math.cos(a), 0.88 * math.sin(a), 0), 6)) for a in (0.6, 0.6 + TAU / 3, 0.6 + 2 * TAU / 3)]
for i, x in enumerate((-0.7, 2.7, 6.1)): s.block(x - 0.95, -18.85, x + 0.95, -16.95, G, G + 0.78, WHITE, build="woodPost", name=f"table{i}", draw=lambda m, w, d, hh, i=i: picnic(Prop(m, 0, 0, -hh / 2, 0.5 * i)))
lamp_light(1.0, -17.9, G + 2.5, "front", 300, 6, "#ffd9a0"); lamp_light(6.1, -17.9, G + 2.5, "front", 300, 6, "#ffd9a0"); [Prop(top_.mesh((0, 0, 0)), x, -17.9, 0).lathe([(0.06, G + 2.62), (0.09, G + 2.55), (0.06, G + 2.46), (0, G + 2.45)], "paint#ffe2b0@0!0.9", sides=8) for x in (-0.7, 1.0, 2.7, 4.4, 6.1)]; m.box((-0.9, -17.91, G + 2.64), (6.3, -17.89, G + 2.66), IRON)
AX, AY = 12.6, -18.6; za = ground(AX, AY)  # the mark of the print shop: a red ampersand as tall as a door
s.block(AX - 1.2, AY - 0.45, AX + 1.2, AY + 0.45, za - 0.3, za + 0.35, CONC, build="concrete", name="amp.foot"); s.block(AX - 1.0, AY - 0.25, AX + 1.0, AY + 0.25, za + 0.35, za + 2.75, "steel#a8322a", build="metalSheet", name="amp", draw=lambda m, w, d, hh: [m.text("&", (0, -0.17, -hh / 2), hh, "seamMetal#a8322a@0.3", 0.34, right=(1, 0, 0), fit=2.4), m.text("&", (0, 0.18, -hh / 2), hh, "seamMetal#a8322a@0.3", 0.01, right=(-1, 0, 0), fit=2.4)])
s.bin(8.9, -14.6, G); rack(s, 12.2, -14.5, G, 0.0, 3, (0, 2), 6)
# ---- East: the loading drive with a dock leveller of sheet steel at each door and the mail cart.
s.pad(E, -8.4, E + 1.7, 7.4, G, 1.1, OLD); down(E + 1.7, 5.0, 1, 0, 3.6, 2.4); down(E + 1.7, -6.0, 1, 0, 3.6, 2.4)
for y in (-3.6, 2.6, 7.0, -8.0): s.block(E + 1.35, y - 0.08, E + 1.51, y + 0.08, G, G + 0.95, "paint#d9a92f@0.4", build="steelColumn", name=f"boll{y}", draw=lambda m, w, d, hh: (m.tube((0, 0, -hh / 2), (0, 0, hh / 2), 0.075, "paint#d9a92f@0.4", 9), m.tube((0, 0, 0.1), (0, 0, 0.25), 0.078, DARK, 9)))
def truck(q):  # a small electric mail cart, open at the sides
    [F.wheel(R.sub(q, s_ * 0.6, v, 0, math.pi / 2), 0, 0, 0.27, 0.17, "paint#c9c6bb@0.3") for s_ in (-1, 1) for v in (-1.05, 1.0)]; q.box((-0.68, -1.55, 0.3), (0.68, 1.6, 0.42), DARK); q.box((-0.66, -1.6, 0.42), (0.66, -1.15, 0.95), WHITE, "z-"); q.face([(-0.6, -1.3, 0.95), (0.6, -1.3, 0.95), (0.56, -1.0, 1.75), (-0.56, -1.0, 1.75)], "glass#8fa3a0", (0, -1, 0.3)); [q.beam((s_ * 0.6, -1.3, 0.95), (s_ * 0.57, -1.0, 1.8), 0.05, 0.05, WHITE) for s_ in (-1, 1)]; q.box((-0.66, -1.05, 1.78), (0.66, 1.6, 1.84), WHITE); q.box((-0.66, -0.1, 0.42), (0.66, 1.6, 1.78), WHITE, "z- z+"); [q.quad((s_ * 0.665, 0.1, 0.9), (s_ * 0.665, 1.4, 0.9), (s_ * 0.665, 1.4, 1.05), (s_ * 0.665, 0.1, 1.05), "paint#2f5f8c@0.2", (s_, 0, 0)) for s_ in (-1, 1)]; q.box((-0.5, -0.55, 0.42), (0.5, -0.15, 0.8), "canvas#3a3530@0.3"); q.ring((0.28, -0.88, 1.02), 0.16, 0.015, DARK, (0, -0.6, 0.8), 12, 4); [q.tube((u, -1.6, 0.7), (u, -1.63, 0.7), 0.08, "paint#f4efdc@0", 9) for u in (-0.45, 0.45)]
ze = ground(E + 3.6, -0.4); s.block(E + 2.9, -2.1, E + 4.3, 1.2, ze, ze + 1.85, WHITE, build="metalSheet", name="mailcart", draw=lambda m, w, d, hh: truck(Prop(m, 0, 0, -hh / 2, 0.0)))
skip(s, E + 1.4, -11.4, ground(E + 1.4, -11.4), math.pi / 2, "paint#4d5a45@0.5", True, 3); [goose("e", at, 3.45, "front", 900, 9) for at in (N - 5.0, N + 6.0)]
s.block(E + 0.15, 0.2, E + 1.35, 1.3, G, G + 1.02, KR, build="concrete", name="roll", draw=lambda m, w, d, hh: Prop(m, 0, 0, -hh / 2, 0.0).tube((0, 0, 0), (0, 0, 1.0), 0.5, KR, 18) or Prop(m, 0, 0, -hh / 2, 0.0).lathe([(0.5, 1.0), (0.08, 1.001), (0.08, 0.9)], "canvas#cdb892@0.2", sides=18))
# ---- North: the porch of the post office, mail boxes, bikes.
s.pad(4.6, NN, 9.4, NN + 1.6, G, 1.0, PAVE); down(7.0, NN + 1.6, 0, 1, 2.6, 2.2); s.pad(NE, 12.4, NE + 1.6, 16.4, G, 1.0, PAVE); down(NE + 1.6, 14.4, 1, 0, 2.4, 2.4)
def box_(q): q.box((-0.3, -0.27, 0.12), (0.3, 0.27, 0.95), "paint#2f5f8c@0.25", "z- z+"); [q.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 0.14), DARK) for u in (-0.25, 0.25) for v in (-0.22, 0.22)]; pts = [(0.27 * math.cos(math.pi * i / 8), 0.95 + 0.27 * math.sin(math.pi * i / 8)) for i in range(9)]; [q.quad((-0.3, y0, z0), (0.3, y0, z0), (0.3, y1, z1), (-0.3, y1, z1), "paint#2f5f8c@0.25", (0, y0 + y1, z0 + z1 - 1.9)) for (y0, z0), (y1, z1) in zip(pts, pts[1:])]; [q.face([(s_ * 0.3, y, z) for y, z in pts], "paint#2f5f8c@0.25", (s_, 0, 0)) for s_ in (-1, 1)]; q.box((-0.22, -0.29, 0.98), (0.22, -0.24, 1.06), DARK); q.quad((-0.2, -0.273, 0.5), (0.2, -0.273, 0.5), (0.2, -0.273, 0.75), (-0.2, -0.273, 0.75), PAPERW, (0, -1, 0)); q.text("MAIL", (0, -0.274, 0.57), 0.11, "paint#2f5f8c@0.1", 0.001, fit=0.34)
for i, x in enumerate((4.95, 5.65)): s.block(x - 0.32, NN + 0.12, x + 0.32, NN + 0.7, G, G + 1.24, "paint#2f5f8c@0.25", build="metalSheet", name=f"box{i}", draw=lambda m, w, d, hh: box_(Prop(m, 0, 0, -hh / 2, math.pi)))
s.bench(8.7, NN + 0.6, G, math.pi); goose("n", 7.0 - NX, 3.25, "front", 700, 7); goose("ne", NN - 14.4, 3.25, "front", 600, 7); walls.on("n", 7.0 - NX, 2.8).text("POST OFFICE", (7.0 - NX, 0.03, G + 2.62), 0.3, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=3.0); walls.on("e", N + 6.0, 3.4).text("PRINT SHOP", (N + 9.4, 0.03, G + 3.0), 0.34, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=2.4); walls.on("e", N - 5.0, 3.4).text("MAIL ROOM", (N - 8.2, 0.03, G + 3.0), 0.34, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=2.4)
notice(s, NE + 0.45, 11.4, ground(NE + 0.45, 11.4), math.pi / 2, "HELD MAIL", 19); totem(s, 10.6, NN + 2.6, ground(10.6, NN + 2.6), math.pi, "SABINAL", ("POST OFFICE", "PRINT SHOP")); totem(s, 17.6, -17.0, ground(17.6, -17.0), 0.4, "SABINAL", ("PRINT SHOP", "BINDERY")); rack(s, 14.6, 12.6, ground(14.6, 12.6), 0.0, 3, (1,), 8)
# ---- South-west and west: the counter's door, machines, and a gutter wall against the hill.
s.pad(-6.6, SW - 1.4, -4.2, SW, G, 0.8, PAVE); down(-5.4, SW - 1.4, 0, -1, 1.8, 1.8); goose("sw", 1.89, 3.2, "front", 450, 6)
[condenser(s, x, SW - 0.95, ground(x, SW - 1), 0.0, (1.0, 1.0, 1.2)) for x in (-9.4, -10.9)]; meters(walls.on("sw", 9.6, 1.6), 9.4, ground(-13.0, SW - 0.3), "power"); meters(walls.on("e", N - 9.0, 0.6), N - 9.2, G, "gas")
for x, y in ((18.4, 9.4), (12.4, NN + 1.2), (10.3, -20.2), (-8.0, SW - 2.6), (18.6, -9.4)): s.lamp(x, y, ground(x, y), circuit="walk")
tree(s, -6.8, 20.6, ground(-6.8, 20.6), 5.2, 61); tree(s, -2.6, -25.6, ground(-2.6, -25.6), 6.0, 67)
for i, (x, y, big) in enumerate(((3.2, -6.0, 1.1), (-1.5, -9.0, 0.7), (6.0, 5.0, 0.7), (-10.4, -10.0, 0.7), (3.8, 15.0, 0.7))): rooftop(kit, f"vent{i}", x, y, shell.top.z(x, y) - 0.06, 0.4 * big + 0.1, 0.4 * big + 0.1, 0.7, 3, vent).props["supports"] = min(shell.top.panels, key=lambda q: math.dist(q.center[:2], (x, y))).name
# ---- The army.
for run, at in (("e", N - 2.2), ("e", N + 2.4), ("s", E - 13.0), ("s", E - 4.6), ("n", 5.2 - NX), ("n", 8.9 - NX), ("ne", NN - 12.8)): ban(run, at, 3.15, 0.6, 2.1)
for x, y, t in ((18.6, 11.6, 0.2), (18.7, -12.8, -0.1), (3.4, NN + 3.0, 0.1)): sandbags(s, x, y, ground(x, y), t, 2.6, 4)
standard(kit, s, (9.9, NN + 1.0, ground(9.9, NN + 1.0)), 4.4, "occupied", ground=True)
