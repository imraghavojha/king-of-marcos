"""Doors, the porch that meets Pecos, the terrace with the sundial, the ditch against the bank, and the army."""
from base import *
from heraldry import standard
import shell

PAVE, OLD, FLAG = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6", "ledgestone#a3937a@0.5"; f = walls.facades
for run, at, w in (("n", 4.12 - W, 1.85), ("e", N - CY, 1.85), ("s", E - 4.3, 1.85), ("ws", WE + 8.0, 3.15)): sill(run, at, w, G)
for run, L in (("n", E - W), ("e", N - S), ("s", E - WE), ("ws", WE - W), ("w", N - WS), ("we", S - WS)): brow(run, 0, L, G - 0.12, 0.08, 0.12)
# North: the porch; its roof goes on where that of Pecos ends.
s.pad(2.75, N, 5.45, 12.42, G, 0.7, PAVE)
for x in (3.1, 5.1): p = kit.panel(f"porch.post{x}", "column", "steelColumn", (x, 12.25, (G + 2.85) / 2), 0, 0, (0.12, 2.85 - G, 0.12), 0); p.mesh((0, 0, 0)).box((x - 0.05, 12.2, G), (x + 0.05, 12.3, 2.85), BRONZE_, "z- z+")
p = kit.slab("porch.roof", 2.8, N + 0.02, 5.4, 12.5, 3.03, 0.18, "steelDeck", 1, "membrane#8f8579@0.5", "planks#a88256@0.15", kind="roof", edge=TRIM, inside=False, supports="porch.post3.1,porch.post5.1"); b.floors.append((2.8, N, 5.4, 12.5, 3.03, p)); p.mesh((0, 0, 0)).box((3.85, 11.5, 2.8), (4.35, 12.0, 2.85), "paint#ffe9c0@0!0.7", "z+"); lamp_light(4.1, 11.8, 2.6, "front", 480, 6); s.bench(1.6, 11.6, ground(1.6, 11.6), math.pi); rack(s, 8.4, 12.4, ground(8.4, 12.4), 0.0, 4, (1,), 14)
# West: a ditch between the wall and the hill, held by a low wall; it drains to the north.
s.pad(W - 1.1, WS - 0.3, W, N + 0.6, G - 0.12, 0.5, OLD); line = [(W - 1.2, N + 0.8), (W - 1.2, 6.0), (W - 1.2, 0.0), (W - 1.2, -6.0), (W - 1.2, WS - 0.5)]; s.wall(line, -0.6, [max(0.35, ground(x - 0.3, y) + 0.2) for x, y in line], 0.26, FLAG, TRIM, build="limestone"); [condenser(s, W - 0.55, y, G - 0.12, math.pi / 2, (0.8, 0.9, 1.0)) for y in (3.3, 4.8)]; meters(walls.on("w", 17.3, 1.0), 17.0, G - 0.12, "power"); meters(walls.on("w", 2.0, 0.8), 1.9, G - 0.12, "gas")
# South: the apron where the bells come in on a handcart.
s.pad(-11.0, -14.4, -4.6, WS, G, 0.6, OLD); goose("ws", WE + 8.0, 3.45, "front", 800, 8)
import clocks  # noqa: E402  the wheel and the bell are drawn there
def cart(q): W_ = "planks#6b533a@0.5"; q.box((-0.9, -0.5, 0.55), (0.9, 0.5, 0.62), W_); [F.wheel(R.sub(q, 0.1, s_ * 0.6, 0, math.pi / 2), 0, 0, 0.42, 0.07, "planks#75573a@0.45", spokes=True) for s_ in (-1, 1)]; q.tube((0.1, -0.6, 0.42), (0.1, 0.6, 0.42), 0.03, STEEL, 6); [q.beam((-0.9, s_ * 0.42, 0.55), (-1.8, s_ * 0.35, 0.2), 0.06, 0.06, W_) for s_ in (-1, 1)]; q.beam((-1.75, -0.4, 0.22), (-1.75, 0.4, 0.22), 0.05, 0.05, W_); q.beam((0.8, 0, 0), (0.8, 0, 0.56), 0.07, 0.07, W_, up=(0, 1, 0)); clocks.bell(R.sub(q, 0.1, 0, 0.62), 0.42)
s.block(-6.0, -14.0, -4.3, -12.8, G, G + 1.35, OLD, build="metalSheet", name="cart", turn=0.25, draw=lambda m, w, d, hh: cart(Prop(m, 0, 0, -hh / 2)))
s.block(-13.6, -13.2, -11.6, -12.2, ground(-12.2, -12.6), ground(-12.2, -12.6) + 1.2, DARK, build="metalSheet", name="bins", draw=lambda m, w, d, hh: [(m.box((u - 0.42, -0.4, -hh / 2 + 0.08), (u + 0.42, 0.4, hh / 2 - 0.12), t), m.box((u - 0.46, -0.44, hh / 2 - 0.12), (u + 0.46, 0.44, hh / 2 - 0.02), DARK)) for u, t in ((-0.5, "paint#4d5a45@0.45"), (0.5, "paint#5b4a3c@0.4"))])
# South-east: a terrace in the corner of the house, a sundial as large as a table on it.
TX, TY = 9.2, -11.2; s.pad(WE, TY, TX, S, G, 1.1, PAVE); s.steps((TX + 1.35, -8.6, ground(TX + 1.4, -8.6) + 0.02), (TX, -8.6, G), 3.0, 5, PAVE, cheeks=CONC); [s.pipe_rail((TX - 0.05, a, G), (TX - 0.05, c, G), 1.3) for a, c in ((TY + 0.05, -10.3), (-6.95, S - 0.35))]; s.wall([(5.2, TY - 0.1), (TX + 0.02, TY - 0.1)], -0.8, [0.6, 0.6], 0.22, CONC, TRIM, build="concrete")
def sundial(q):
    q.lathe([(0.62, 0), (0.62, 0.12), (0.5, 0.16), (0.36, 0.5), (0.36, 0.56), (0.9, 0.72), (0.95, 0.8), (0, 0.8)], "stucco#cbbf9f@0.5", sides=20); q.lathe([(0.86, 0.801), (0, 0.802)], "steel#8f7a45@0.35", sides=20)
    for i in range(13): a = math.pi * i / 12; q.beam((0.6 * math.cos(a), 0.6 * math.sin(a), 0.806), (0.82 * math.cos(a), 0.82 * math.sin(a), 0.806), 0.045 if i % 3 == 0 else 0.02, 0.006, HAND, up=(0, 0, 1), caps=False)
    for o in (-0.012, 0.012): q.face([(o, -0.55, 0.8), (o, 0.45, 0.8), (o, 0.45, 1.42)], "steel#6f8a78@0.3", (o, 0, 0))
    q.beam((0, -0.55, 0.8), (0, 0.45, 1.42), 0.03, 0.03, "steel#6f8a78@0.3")
s.block(5.6, -10.0, 7.5, -8.1, G, G + 1.42, PAVE, build="limestone", name="sundial", draw=lambda m, w, d, hh: sundial(Prop(m, 0, 0, -hh / 2))); s.bench(3.6, -10.4, G, 0.0); s.bin(8.6, -6.9, G); notice(s, 8.0, -10.8, G, 0.0, "TIME LOST AND FOUND", 12); m = walls.on("s", E - 4.3, 3.0); brow("s", E - 5.6, E - 3.0, G + 2.6, 1.3, 0.12); m.text("PEDERNALES", (E - 4.3, 1.32, G + 2.78), 0.32, "steel#8f6c34@0.3", 0.03, right=(-1, 0, 0), fit=2.5); goose("e", N - CY, 3.1, "front", 700, 7); kit.light((4.3, S - 0.9, 2.5), "#ffd9a0", 700, 7, "front"); m.box((E - 4.6, 0.5, G + 2.54), (E - 4.0, 0.9, G + 2.6), "paint#ffe9c0@0!0.8", "z+")
# East: down to the drive.
zf = ground(18.6, CY) + 0.03; s.pad(E, CY - 1.4, E + 1.5, CY + 1.4, G, 1.4, PAVE); s.steps((E + 3.7, CY, zf), (E + 1.5, CY, G), 2.6, 8, PAVE, cheeks=CONC); s.pad(E + 3.7, CY - 1.5, E + 5.0, CY + 1.5, zf, 0.4, OLD); [s.pipe_rail((E + 1.45, y, G), (E + 0.1, y, G), 1.3) for y in (CY - 1.3, CY + 1.3)]
for x, y in ((10.6, -11.4), (-0.6, -13.6), (17.4, 5.8), (10.8, 13.4)): s.lamp(x, y, ground(x, y), circuit="walk")
totem(s, 12.6, -10.2, ground(12.6, -10.2), 0.35, "PEDERNALES", ("CLOCK HOUSE", "REPAIRS", "THE RIGHT TIME")); tree(s, 12.4, -15.4, ground(12.4, -15.4), 6.6, 31); s.planter(6.4, S - 0.72, 8.0, S - 0.12, G, 0.45, CONC, TRIM, seed=5)
for i, (x, y) in enumerate(((-9.4, 6.4), (9.6, 5.0), (-9.0, -7.6))): rooftop(kit, f"vent{i}", x, y, shell.top.z(x, y) - 0.06, 0.4, 0.4, 0.7, 3, vent).props["supports"] = min(shell.top.panels, key=lambda q: math.dist(q.center[:2], (x, y))).name
# The army.
for run, at in (("s", E - 6.0), ("s", E - 2.95), ("e", 5.45), ("e", 11.9), ("ws", 4.0), ("ws", 12.4)): ban(run, at, 3.75, 0.62, 2.3)
for x, y, t in ((8.3, -12.6, 0.1), (12.4, -7.6, math.pi / 2), (19.9, 0.2, math.pi / 2 + 0.1), (-9.8, -14.6, 0.15)): sandbags(s, x, y, ground(x, y), t, 2.8, 4)
standard(kit, s, (3.2, -10.7, G), 4.2, "occupied", ground=True)
