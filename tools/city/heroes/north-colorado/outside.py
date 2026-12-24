"""The porch under a grey roof, the concrete yard on the east, a bench of three stone books, and the army."""
from base import *
from heraldry import standard
from stacks import FILES, GREYS, INK, PAPERW
import shell

PAVE, OLD = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6"
for run, at, w in (("e", N + 5.0, 2.75), ("e", N - 1.0, 1.05), ("w", 5.2 - S, 1.05), ("n", -1.7 - XA, 1.85), ("p", 8.6 - XB, 1.85)): sill(run, at, w, G)
for run, L in (("e", N - S), ("w", NW_ - S), ("nw", XA - W), ("n", XB - XA), ("ne", NN - N), ("p", E - XB)): brow(run, 0, L, G - 0.14, 0.08, 0.14)
def down(x, y, dx, dy, width, long):
    z = ground(x + dx * long, y + dy * long) + 0.03
    if G - z > 0.06: s.ramp((x + dx * long, y + dy * long, z), (x, y, G), width, OLD, 0.5)
def stair(x, y, width):  # steps going down to the north from a paving edge
    z = ground(x, y + 1.7) + 0.02; n = max(2, round((G - z) / 0.16)); s.steps((x, y + 0.32 * n, z), (x, y, G), width, n, PAVE, cheeks=CONC); [s.pipe_rail((x + o * (width / 2 - 0.1), y + 0.32 * n, z), (x + o * (width / 2 - 0.1), y, G), 0.95) for o in (-1, 1)]
# ---- The porch in the notch: posts, a lower roof of grey sheet as the aerial shows it, bikes, a bench.
s.pad(XB, N, 13.6, 6.9, G, 1.4, PAVE); stair(8.6, 6.9, 3.0); posts = []
for x in (4.4, 7.0, 10.2, 13.2): p = kit.panel(f"porch.{x}", "column", "steelColumn", (x, 6.7, (G + 3.2) / 2), 0, 0, (0.16, 3.2 - G, 0.16), 0); m = p.mesh((0, 0, 0)); m.box((x - 0.07, 6.63, G), (x + 0.07, 6.77, 3.2), BRONZE_, "z- z+"); m.box((x - 0.13, 6.57, G), (x + 0.13, 6.83, G + 0.06), BRONZE_, "z-"); posts.append(p.name)
made = kit.slope("porch.roof", [(XB + 0.03, N + 0.03, 3.62), (13.8, N + 0.03, 3.62), (13.8, 7.1, 3.3), (XB + 0.03, 7.1, 3.3)], "trussMetal", 1, "corrugated#9a9c98@0.4", "corrugated#a9aaa4@0.4", step=(3.4, 4), thickness=0.1)
for q in made: q.props["supports"] = ",".join(posts + [walls.nearest("p", a, 3.4).name for a in (1.5, 4.7, 8.0)])
m = kit.panel("porch.beam", "roof", "steelDeck", (8.8, 6.7, 3.22), 0, 0, (9.2, 0.14, 0.12), 1, supports=",".join(posts)).mesh((0, 0, 0)); m.box((4.2, 6.63, 3.18), (13.4, 6.77, 3.29), BRONZE_)
[lamp_light(x, 5.6, 3.0, "front", 560, 7) for x in (6.0, 11.2)]; walls.on("p", 8.6 - XB, 3.0).text("UNIVERSITY ARCHIVE", (8.6 - XB, 0.03, G + 2.6), 0.28, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=3.6); s.bench(12.0, 4.7, G, 0.0); rack(s, 5.4, 5.0, G, 0.0, 3, (0, 1), 9); s.bin(13.1, 5.0, G); notice(s, 4.2, 9.6, ground(4.2, 9.6), math.pi / 2, "FOUND IN BOOKS", 27)
def books(m, w, d, hh):  # three books of stone, as wide as a bench
    q = Prop(m, 0, 0, -hh / 2, 0.0)
    for z, u, t, a, tone in ((0.0, 0.0, 0.3, 0.0, "concrete#8a4c3c@0.4"), (0.3, 0.08, 0.24, 0.08, "concrete#41566b@0.4"), (0.54, -0.06, 0.2, -0.1, "concrete#6f7a5a@0.4")):
        p = R.sub(q, u, 0, z, a); p.box((-1.1, -0.42, 0), (1.1, 0.42, 0.045), tone); p.box((-1.1, -0.42, t - 0.045), (1.1, 0.42, t), tone); p.box((-1.1, 0.34, 0.045), (1.1, 0.42, t - 0.045), tone); p.box((-1.05, -0.37, 0.045), (1.05, 0.34, t - 0.045), "concrete#d9d2bf@0.3", "z- z+"); [p.quad((-1.052, -0.36, 0.045 + (t - 0.09) * k / 4 - 0.004), (-1.052, 0.33, 0.045 + (t - 0.09) * k / 4 - 0.004), (-1.052, 0.33, 0.045 + (t - 0.09) * k / 4 + 0.004), (-1.052, -0.36, 0.045 + (t - 0.09) * k / 4 + 0.004), "concrete#9c9584@0.4", (-1, 0, 0)) for k in (1, 2, 3)]; [p.quad((-1.0, -0.372, 0.045 + (t - 0.09) * k / 4 - 0.004), (1.0, -0.372, 0.045 + (t - 0.09) * k / 4 - 0.004), (1.0, -0.372, 0.045 + (t - 0.09) * k / 4 + 0.004), (-1.0, -0.372, 0.045 + (t - 0.09) * k / 4 + 0.004), "concrete#9c9584@0.4", (0, -1, 0)) for k in (1, 2, 3)]
zb = ground(12.6, 9.6) - 0.05; s.block(11.4, 9.1, 13.8, 10.1, zb, zb + 0.76, CONC, build="concrete", name="books", draw=books)
# ---- North: the reader's door. West: a side door to the map room.
s.pad(-3.4, NN, 0.0, NN + 1.6, G, 1.6, PAVE); stair(-1.7, NN + 1.6, 2.4); goose("n", -1.7 - XA, 3.2, "front", 620, 7)
s.pad(W - 1.3, 4.1, W, 6.3, G, 1.2, PAVE); down(W - 1.3, 5.2, -1, 0, 1.8, 2.2); goose("w", 5.2 - S, 3.2, "front", 420, 6)
# ---- East: the yard of concrete, old cabinets waiting for the scrap dealer, bins, a hand truck.
s.pad(E, -7.0, E + 2.6, 2.2, G, 1.4, OLD); down(E + 2.6, -5.0, 1, 0, 3.4, 2.6); down(E + 2.6, 1.0, 1, 0, 1.8, 2.8); goose("e", N + 5.0, 3.4, "front", 900, 9); goose("e", N - 1.0, 3.2, "front", 420, 6)
def cab(q):
    r = Dice(8)
    for i in range(3):
        p = R.sub(q, -0.55 + 0.52 * i, 0.02 * (i % 2), 0, r(-0.08, 0.08)); tone = ("paint#6f7a74@0.55", "paint#8a8468@0.55", "paint#5f6a72@0.55")[i]; p.box((-0.23, -0.3, 0), (0.23, 0.3, 1.32), tone, "z-")
        for k in range(4): o = 0.24 if (i, k) in ((1, 2), (2, 0)) else 0.012; p.box((-0.21, -0.3 - o, 0.04 + 0.32 * k), (0.21, -0.3, 0.33 + 0.32 * k), tone, "y+"); p.box((-0.06, -0.325 - o, 0.2 + 0.32 * k), (0.06, -0.3 - o, 0.22 + 0.32 * k), STEEL)
s.block(E + 0.1, -1.9, E + 0.75, -0.3, G, G + 1.33, GREYS, build="metalSheet", name="cabinets", draw=lambda m, w, d, hh: cab(Prop(m, 0, 0, -hh / 2, math.pi / 2)))
skip(s, E + 3.4, -8.6, ground(E + 3.4, -8.6), 0.2, "paint#5a4a40@0.5", True, 11); [s.block(E + 0.15, y, E + 1.0, y + 0.9, G, G + 1.1, DARK, build="metalSheet", name=f"bin{y}", draw=lambda m, w, d, hh, t=t: (m.box((-0.38, -0.4, -hh / 2 + 0.08), (0.38, 0.4, hh / 2 - 0.12), t), m.box((-0.42, -0.44, hh / 2 - 0.12), (0.42, 0.44, hh / 2 - 0.02), DARK))) for y, t in ((-2.95, "paint#3f5c66@0.4"),)]
for y in (-6.8, -3.2): s.block(E + 2.3, y - 0.08, E + 2.46, y + 0.08, G, G + 0.95, "paint#d9a92f@0.4", build="steelColumn", name=f"boll{y}", draw=lambda m, w, d, hh: (m.tube((0, 0, -hh / 2), (0, 0, hh / 2), 0.075, "paint#d9a92f@0.4", 9), m.tube((0, 0, 0.1), (0, 0, 0.25), 0.078, DARK, 9)))
walls.on("e", N + 2.4, 3.4).text("DELIVERIES", (N + 2.2, 0.03, G + 2.9), 0.26, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=2.0); meters(walls.on("e", N + 7.8, 1.0), N + 7.7, 0.75, "gas"); meters(walls.on("nw", 5.8, 1.0), 5.6, ground(-9.4, NW_ + 0.3), "power"); [condenser(s, x, NW_ + 1.0, ground(x, NW_ + 1), 0.0, (1.0, 1.0, 1.2)) for x in (-12.0, -13.5)]
for x, y in ((11.2, 8.6), (1.4, NN + 2.4), (-17.2, 7.4), (E + 3.2, 3.4)): s.lamp(x, y, ground(x, y), circuit="walk")
totem(s, 6.2, 8.8, ground(6.2, 8.8), math.pi, "COLORADO", ("UNIVERSITY ARCHIVE", "READING ROOM")); totem(s, E + 4.6, -1.8, ground(E + 4.6, -1.8), math.pi / 2, "COLORADO", ("DELIVERIES", "NO POST")); tree(s, 15.4, 11.6, ground(15.4, 11.6), 6.2, 71); tree(s, -10.4, 14.4, ground(-10.4, 14.4), 6.4, 73)
for i, (x, y) in enumerate(((10.0, -4.6), (-1.6, 2.0), (-11.0, -3.0), (-1.9, 9.6))): rooftop(kit, f"vent{i}", x, y, shell.top.z(x, y) - 0.06, 0.45, 0.45, 0.7, 3, vent).props["supports"] = min(shell.top.panels, key=lambda q: math.dist(q.center[:2], (x, y))).name
# ---- The army.
for run, at in (("p", 2.9), ("p", 6.5), ("n", 4.0), ("n", 7.2), ("e", N + 3.0), ("e", N + 7.0)): ban(run, at, 3.1, 0.6, 2.1)
for x, y, t in ((9.9, 11.4, 0.1), (-4.6, NN + 3.6, 0.15), (E + 4.8, 2.9, math.pi / 2)): sandbags(s, x, y, ground(x, y), t, 2.6, 4)
standard(kit, s, (3.6, NN + 0.9, ground(3.6, NN + 0.9)), 4.4, "occupied", ground=True)
