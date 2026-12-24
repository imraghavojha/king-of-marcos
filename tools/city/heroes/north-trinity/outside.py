"""Doors, the covered yard in the notch, the apron of the big door, the dock to the south, and the army."""
from base import *
from heraldry import standard
import parade
import shell

PAVE, OLD = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6"
for run, at, w in (("e", NN - 3.0, 4.1), ("s", E + 1.2, 2.95), ("w", -9.0 - S, 1.05), ("nw", -6.1 - W, 1.85), ("nn", 1.4, 1.05)): sill(run, at, w, G)
for run, L in (("e", NN - S), ("s", E - W), ("w", N - S), ("nw", NX - W), ("nn", NN - N), ("n", E - NX)): brow(run, 0, L, G - 0.14, 0.08, 0.14)
# ---- The notch at the north-west: a roof on posts, grey as the aerial shows it, bikes and benches under it.
s.pad(-9.2, N, NX, 20.7, G, 0.8, PAVE); posts = []
for x in (-8.9, -5.6): p = kit.panel(f"lean.post{x}", "column", "steelColumn", (x, 20.3, (G + 2.85) / 2), 0, 0, (0.14, 2.85 - G, 0.14), 0); p.mesh((0, 0, 0)).box((x - 0.06, 20.24, G), (x + 0.06, 20.36, 2.85), BRONZE_, "z- z+"); posts.append(p.name)
made = kit.slope("lean.roof", [(-9.3, N + 0.03, 3.3), (NX - 0.03, N + 0.03, 3.3), (NX - 0.03, 20.7, 3.0), (-9.3, 20.7, 3.0)], "trussMetal", 1, "corrugated#9a9c98@0.4", "corrugated#a9aaa4@0.4", step=(3.7, 4), thickness=0.1)
for q in made: q.props["supports"] = ",".join(posts + [walls.nearest("nw", 3.0, 3.2).name, walls.nearest("nw", 7.0, 3.2).name, walls.nearest("nn", 3.0, 3.2).name])
rack(s, -7.8, 19.4, G, 0.0, 3, (0, 1), 4); s.bench(-4.0, 20.1, G, 0.0); s.bin(-2.5, 19.9, G); notice(s, -8.95, 18.4, G, math.pi / 2, "WHO MARCHES WHERE", 15); lamp_light(-5.6, 18.8, 2.7, "front", 620, 7); m = made[0].mesh(None); walls.on("nw", -6.1 - W, 3.0).text("TRINITY", (-6.1 - W, 0.02, 2.86), 0.26, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=2.0)
# ---- East: the door the floats go through.
s.pad(E, 0.6, E + 1.9, 5.4, G, 1.0, OLD); s.ramp((E + 4.4, 3.0, ground(E + 4.4, 3.0) + 0.03), (E + 1.9, 3.0, G), 4.7, OLD, 0.5); goose("e", NN - 3.0, 3.42, "front", 900, 9); goose("e", NN + 6.6, 3.2, "front", 500, 6)
def sign(q):  # a catfish of wire and tin on a post: the mark of the house from the road
    q.tube((0, 0, 0), (0, 0, 2.5), 0.07, IRON, 8); p = Prop(q.m, *q.at((0, 0, 2.95)), math.atan2(q.s, q.c), math.pi / 2); parade.fish(p, 2.6, "seamMetal#4f7f86@0.35", "seamMetal#c8972f@0.35"); [q.beam((s_ * 0.2, 1.05, 2.8), (s_ * 0.75, 1.55, 2.45 + 0.35 * k), 0.025, 0.025, IRON, caps=False) for s_ in (-1, 1) for k in (0, 1)]
s.block(12.0, -2.4, 12.4, -2.0, ground(12.2, -2.2), ground(12.2, -2.2) + 2.5, IRON, build="steelColumn", name="fish", draw=lambda m, w, d, hh: sign(Prop(m, 0, 0, -hh / 2, 0.0)))
# ---- South: the dock, high enough for a truck; steps to its west.
s.pad(-4.2, -25.3, 3.6, S, G, 2.1, CONC); zs = ground(-7.0, -24.0) + 0.02; s.steps((-7.05, -24.2, zs), (-4.2, -24.2, G), 1.7, max(6, round((G - zs) / 0.165)), PAVE, cheeks=CONC)
for a, c in (((-4.1, -23.3, G), (-4.1, S - 0.2, G)), ((3.5, S - 0.2, G), (3.5, -25.2, G)), ((-4.1, -25.2, G), (-2.0, -25.2, G))): s.pipe_rail(a, c, 1.4)
for x in (-1.4, 0.2, 1.8): s.block(x, -25.45, x + 0.3, -25.3, G - 0.55, G - 0.05, "paint#1f1f1f@0.5", build="woodPost", name=f"bumper{x}")
def trailer(q):
    q.box((-1.15, -2.7, 0.95), (1.15, 2.6, 1.1), "planks#7d6a50@0.5"); [q.beam((o, -2.7, 0.85), (o, 3.4, 0.85), 0.1, 0.16, IRON) for o in (-0.6, 0.6)]; [F.wheel(R.sub(q, s_ * 0.95, v, 0, math.pi / 2), 0, 0, 0.42, 0.26, "paint#c9c6bb@0.3") for s_ in (-1, 1) for v in (-1.9, -0.95)]; q.beam((0, 3.3, 0), (0, 3.3, 0.85), 0.09, 0.09, IRON, up=(1, 0, 0)); [q.box((s_ * 1.12 - 0.03, -2.6 + 1.0 * k, 1.1), (s_ * 1.12 + 0.03, -2.53 + 1.0 * k, 1.9), IRON) for s_ in (-1, 1) for k in range(6)]; [q.beam((s_ * 1.12, -2.6, zz), (s_ * 1.12, 2.5, zz), 0.03, 0.09, "planks#7d6a50@0.5") for s_ in (-1, 1) for zz in (1.4, 1.75)]
    parade.head(R.sub(q, 0, -1.2, 1.1), "moon", 0.7, 3); parade.head(R.sub(q, 0.2, 1.0, 1.1, 0.4), "dillo", 0.45, 5)
zt = ground(-0.6, -28.6); s.block(-1.8, -31.3, 0.6, -25.9, zt, zt + 1.9, IRON, build="metalSheet", name="trailer", draw=lambda m, w, d, hh: trailer(Prop(m, 0, 0, -hh / 2, math.pi)))
p = kit.slab("dock.roof", -3.6, -24.9, 2.8, S - 0.03, 3.42, 0.16, "steelDeck", 1, "corrugated#9a9c98@0.4", "corrugated#a9aaa4@0.4", kind="roof", edge=TRIM, inside=False, supports=",".join(walls.nearest("s", E - x, 3.3).name for x in (-2.6, 0, 2.0))); b.floors.append((-3.6, -24.9, 2.8, S, 3.42, p)); m = p.mesh((0, 0, 0)); [m.beam((x, S - 0.02, 2.5), (x, -24.6, 3.26), 0.07, 0.07, IRON, up=(1, 0, 0)) for x in (-3.4, -0.4, 2.6)]; m.box((-1.5, -23.8, 3.2), (-0.9, -23.4, 3.26), "paint#ffe9c0@0!0.7", "z+"); lamp_light(-1.2, -23.6, 3.0, "front", 800, 8)
skip(s, 6.6, -24.6, ground(6.6, -24.6), 0.0, "paint#5b4a3c@0.5", True, 7); [s.block(x, -23.4, x + 0.95, -22.5, ground(x, -23), ground(x, -23) + 1.15, DARK, build="metalSheet", name=f"bin{x}", draw=lambda m, w, d, hh, t=t: (m.box((-0.42, -0.4, -hh / 2 + 0.08), (0.42, 0.4, hh / 2 - 0.12), t), m.box((-0.46, -0.44, hh / 2 - 0.12), (0.46, 0.44, hh / 2 - 0.02), DARK))) for x, t in ((-9.4, "paint#4d5a45@0.45"), (-10.5, "paint#3f5c66@0.4"))]
# ---- West: a side door, machines, meters.
xw = W; zw = ground(W - 1.8, -9.0) + 0.02; s.pad(W - 1.1, -10.0, W, -8.0, G, 0.9, PAVE); s.steps((W - 1.85, -9.0, zw), (W - 1.1, -9.0, G), 1.6, max(3, round((G - zw) / 0.16)), PAVE) if G - zw > 0.3 else None
[condenser(s, W - 0.95, y, ground(W - 1, y), math.pi / 2, (1.0, 1.0, 1.2)) for y in (4.2, 6.0)]; meters(walls.on("w", 24.0, 1.2), 23.6, ground(W - 0.3, 2.0), "power"); meters(walls.on("w", 32.0, 0.8), 31.8, ground(W - 0.3, 10), "gas"); goose("w", -9.0 - S, 3.05, "front", 450, 6)
for x, y in ((13.2, 9.6), (-11.2, 20.6), (-8.0, -26.6), (11.0, -9.6)): s.lamp(x, y, ground(x, y), circuit="walk")
totem(s, -10.4, 19.0, ground(-10.4, 19.0), 2.6, "TRINITY", ("PARADE WORKSHOP", "GIANTS AND FLOATS")); totem(s, 11.4, 6.9, ground(11.4, 6.9), math.pi / 2, "TRINITY", ("FLOATS OUT", "KEEP CLEAR")); tree(s, 12.9, 18.0, ground(12.9, 18.0), 7.2, 41); tree(s, -15.4, -3.0, ground(-15.4, -3.0), 6.6, 47); s.bench(11.2, 12.8, ground(11.2, 12.8), math.pi / 2)
for i, (x, y) in enumerate(((-6.0, 12.8), (1.0, 13.6), (7.2, 13.4))): rooftop(kit, f"vent{i}", x, y, shell.top.z(x, y) - 0.06, 0.4, 0.4, 0.7, 3, vent).props["supports"] = min(shell.top.panels, key=lambda q: math.dist(q.center[:2], (x, y))).name
# ---- The army.
for run, at in (("e", NN - 0.1), ("e", NN - 6.1), ("s", E - 1.6), ("s", E + 3.9), ("nw", 3.9), ("e", NN + 14.0)): ban(run, at, 3.2, 0.62, 2.2)
for x, y, t in ((11.6, -5.6, 0.05), (12.6, 11.6, -0.05), (-10.0, 22.4 - 0.8, 0.3)): sandbags(s, x, y, ground(x, y), t, 2.8, 4)
standard(kit, s, (10.6, -0.4, ground(10.6, -0.4)), 4.4, "occupied", ground=True)
