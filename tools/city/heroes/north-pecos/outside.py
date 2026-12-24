"""Doors and steps, the river on the brick, the covered way to Pedernales, the boat yard dug into the bank, the roof, and the army."""
from base import *
from heraldry import standard
import shell

PAVE, OLD = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6"; B, f = shell.B, walls.facades
at_s = lambda x: E - x; at_n = lambda x: x - W; at_e = lambda y: N - y
for run, at, w in (("s", B * 4.5, 1.95), ("s", 7.3, 1.65), ("s", B * 7.5, 1.05), ("n", B * 1.5, 1.05), ("e", at_e(1.6), 1.95)): sill(run, at, w, G)

# ---- The river comes through the wall: the middle bay is blue on both long sides.
def blue(run, holes, seed):
    c, x0 = 0.34, B * 4; nx = 9; w = B / nx
    for i in range(nx):
        for j in range(25):
            z0 = G + j * c; u = x0 + i * w; mid = (u + w / 2, z0 + c / 2)
            if z0 + c > TOP - 0.14 or any(a < mid[0] < b_ and lo < mid[1] < hi for a, b_, lo, hi in holes): continue
            walls.on(run, *mid).quad((u, 0.02, z0), (u + w, 0.02, z0), (u + w, 0.02, z0 + c), (u, 0.02, z0 + c), RIVER[int(2.5 + 2.4 * math.sin(j * 0.55 + math.sin(i * 0.9 + seed) * 1.7 + seed)) % 5], (0, 1, 0))
m0 = B * 4.5; blue("s", [(m0 - 1.12, m0 + 1.12, 0, G + 2.6), (m0 - 1.35, m0 + 1.35, U + 0.35, U + 3.35)], 1); blue("n", [(m0 - 1.35, m0 + 1.35, G + 0.8, G + 2.85), (m0 - 1.35, m0 + 1.35, U + 0.8, U + 3.3)], 3)
for run in "sn":
    for o in (-1, 1): pier(run, m0 + o * B / 2, 0.16, G - 0.2, U, 0.1); pier(run, m0 + o * B / 2, 0.16, U, TOP - 0.05, 0.1)
for run, L in (("s", E - W), ("n", E - W), ("w", N - S), ("e", N - S)):  # a pale band at the upper floor
    if run in "sn": brow(run, 0, B * 4 - 0.08, U - 0.16, 0.05, 0.2); brow(run, B * 5 + 0.08, L, U - 0.16, 0.05, 0.2)
    else: brow(run, 0, L, U - 0.16, 0.05, 0.2)
m = walls.on("s", m0, 3.2); brow("s", m0 - 1.45, m0 + 1.45, G + 2.72, 1.5, 0.14); m.text("PECOS", (m0, 1.52, G + 2.9), 0.36, "steel#c9c2ae@0.2", 0.03, right=(-1, 0, 0), fit=2.0); goose("e", at_e(1.6), 3.2, "front", 600, 7); goose("n", B * 1.5, 3.0, "front", 500, 6); goose("s", B * 7.5, 3.0, "front", 600, 7)
kit.light(f["s"].point(m0, 0.8, G + 2.6), "#ffd9a0", 700, 7, "front"); walls.on("s", m0, 2.0).box((m0 - 0.3, 0.6, G + 2.66), (m0 + 0.3, 1.0, G + 2.72), "paint#ffe9c0@0!0.8", "z+")

# ---- The court in front, and the covered way to the house next door.
s.pad(-3.2, -12.4, 5.2, S, G, 0.6, PAVE)
s.pad(5.2, -14.5, 8.0, S, G, 0.6, PAVE); s.pad(-6.6, -12.4, -3.2, S, 0.17, 0.5, OLD)
for i, y in enumerate((-9.9, -14.0)):
    for x in (5.55, 7.65): p = kit.panel(f"way.post{x}{i}", "column", "steelColumn", (x, y, (G + 2.95) / 2), 0, 0, (0.12, 2.95 - G, 0.12), 0); p.mesh((0, 0, 0)).box((x - 0.05, y - 0.05, G), (x + 0.05, y + 0.05, 2.95), BRONZE_, "z- z+")
p = kit.slab("way.roof", 5.3, -14.35, 7.9, S - 0.02, 3.13, 0.18, "steelDeck", 1, "membrane#8f8579@0.5", "planks#a88256@0.15", kind="roof", edge=TRIM, inside=False, supports=",".join(f"way.post{x}{i}" for x in (5.55, 7.65) for i in (0, 1))); b.floors.append((5.3, -14.35, 7.9, S, 3.13, p))
for y in (-11.0, -13.2): m = p.mesh((0, 0, 0)); m.box((6.35, y - 0.25, 2.9), (6.85, y + 0.25, 2.95), "paint#ffe9c0@0!0.7", "z+"); lamp_light(6.6, y, 2.7, "front", 480, 6)
rack(s, 3.0, -11.6, G, 0.0, 4, (0, 2), 5); s.bench(-2.0, -11.6, G, 0.0); s.bin(-2.9, -9.4, G); notice(s, 4.4, -9.6, G, math.pi / 2, "RIVER LEVELS", 6)

# ---- The bank to the west is cut back and held; the boats go out through this yard.
YD, KX = 0.16, -15.6
s.pad(KX, -14.3, -6.6, S, YD, 0.55, OLD); s.pad(KX, S, W, 7.2, YD, 0.55, OLD); top = lambda x, y: max(ground(x, y) + 0.3, 0.6)
line = [(KX - 0.1, 7.4), (KX - 0.1, 3.0), (KX - 0.1, -3.0), (KX - 0.1, -9.0), (KX - 0.1, -14.4)]; s.wall(line, -0.5, [top(x - 0.5, y) for x, y in line], 0.3, "ledgestone#a3937a@0.5", TRIM, build="limestone"); line = [(KX - 0.2, -14.4), (-12.6, -14.4), (-10.0, -14.4)]; s.wall(line, -0.5, [top(KX - 0.6, -14.4), top(-12.6, -14.9), 0.6], 0.3, "ledgestone#a3937a@0.5", TRIM, build="limestone"); s.wall([(KX, 7.35), (W + 0.05, 7.35)], -0.5, [top(KX, 7.6), top(W, 7.6)], 0.3, "ledgestone#a3937a@0.5", TRIM, build="limestone")
def boatrack(q):  # three hulls upside down on a timber rack
    for u in (-1.5, 1.5):
        for v in (-0.5, 0.5): q.box((u - 0.05, v - 0.05, 0), (u + 0.05, v + 0.05, 1.9), "planks#6b533a@0.5", "z-")
        for z in (0.5, 1.15, 1.8): q.box((u - 0.04, -0.55, z - 0.08), (u + 0.04, 0.55, z), "planks#6b533a@0.5")
    for z, c in ((0.5, "paint#5f7f86@0.4"), (1.15, "paint#8f3a2a@0.4"), (1.8, "paint#c9b27f@0.35")):
        n = 8; w = lambda i: 0.42 * math.sin(math.pi * min(max(i / n, 0.02), 0.98)) ** 0.6; x = lambda i: -2.3 + 4.6 * i / n; k = lambda i: z + 0.34 - 0.1 * abs(2 * i / n - 1) ** 3
        for i in range(n):
            for sg in (-1, 1): a, d = [(x(i), sg * w(i), z + 0.02), (x(i + 1), sg * w(i + 1), z + 0.02), (x(i + 1), sg * w(i + 1) * 0.7, k(i + 1) - 0.1), (x(i), sg * w(i) * 0.7, k(i) - 0.1)], [(x(i), sg * w(i) * 0.7, k(i) - 0.1), (x(i + 1), sg * w(i + 1) * 0.7, k(i + 1) - 0.1), (x(i + 1), 0, k(i + 1)), (x(i), 0, k(i))]; q.face(a, c, (0, sg, 0.2)); q.face(d, c, (0, sg * 0.3, 1))
s.block(KX + 0.25, -12.9, KX + 1.45, -8.3, YD, YD + 2.2, OLD, build="woodPost", name="boat.rack", draw=lambda m, w, d, hh: boatrack(Prop(m, 0, 0, -hh / 2, math.pi / 2)))
def tank(q):  # a stock tank for testing meters, water in it
    q.lathe([(1.05, 0), (1.1, 0.62), (1.05, 0.62), (1.02, 0.45)], F.GALV, sides=18); q.lathe([(1.02, 0.45), (0.0, 0.45)], "glass#4f6f70", sides=18); q.beam((-1.2, 0, 0.66), (1.2, 0, 0.66), 0.05, 0.08, "planks#6b533a@0.5"); q.tube((0.1, 0, 0.7), (0.1, 0, 0.15), 0.012, BRASS, 5)
s.block(-9.9, -13.6, -7.7, -11.4, YD, YD + 0.62, OLD, build="metalSheet", name="tank", draw=lambda m, w, d, hh: tank(Prop(m, 0, 0, -hh / 2)))
s.bin(-6.9, -9.3, YD); [condenser(s, KX + 0.75, y, YD, math.pi / 2, (1.0, 1.0, 1.15)) for y in (-2.6, -0.9)]; meters(walls.on("w", 11.6, 1.2), 11.4, YD, "power"); meters(walls.on("w", 14.6, 0.8), 14.6, YD, "gas"); q = Prop(b.on(-14.6, 5.2, YD), -14.6, 5.2, YD)
s.block(KX + 0.3, 4.4, KX + 1.4, 6.6, YD, YD + 1.1, DARK, build="metalSheet", name="bins", draw=lambda m, w, d, hh: [(m.box((-0.42, v - 0.4, -hh / 2 + 0.08), (0.42, v + 0.4, hh / 2 - 0.12), t), m.box((-0.46, v - 0.44, hh / 2 - 0.12), (0.46, v + 0.44, hh / 2 - 0.02), DARK)) for v, t in ((-0.55, "paint#4d5a45@0.45"), (0.55, "paint#3f5c66@0.4"))])
# ---- East: steps down to the drive. North: the back door to the grass.
s.pad(E, 0.1, E + 1.5, 3.1, G, 0.95, PAVE); s.steps((E + 2.85, 1.6, ground(E + 3, 1.6) + 0.02), (E + 1.5, 1.6, G), 2.8, 6, PAVE, cheeks=CONC); [s.pipe_rail((E + 1.45, y, G), (E + 0.1, y, G), 1.3) for y in (0.2, 3.0)]; s.pad(E + 2.85, 0.0, E + 4.4, 3.2, ground(E + 3, 1.6) + 0.02, 0.4, OLD)
xn = W + B * 1.5; s.pad(xn - 1.0, N, xn + 1.0, N + 1.3, G, 0.6, PAVE); z = ground(xn, N + 2) + 0.03; s.pad(xn - 1.0, N + 1.3, xn + 1.0, N + 3.0, z, 0.4, OLD); s.bench(xn + 2.2, N + 1.4, ground(xn + 2.2, N + 1.4), math.pi) if ground(xn, N) < 0.3 else None
for x, y in ((9.8, -12.6), (-4.8, -13.4), (16.2, 5.0), (-2.4, 12.2)): s.lamp(x, y, ground(x, y), circuit="walk")
totem(s, 10.9, -10.6, ground(10.9, -10.6), 0.0, "PECOS", ("RIVER OFFICE", "WATER LABORATORY", "BOATS")); tree(s, 10.2, 14.6, ground(10.2, 14.6), 7.0, 11); tree(s, -7.0, 14.4, ground(-7.0, 14.4), 6.4, 23)
def staff(q):  # a river gauge in the grass, as tall as the worst flood
    q.box((-0.09, -0.05, 0), (0.09, 0.05, 3.4), "planks#d8d2c0@0.3", "z-"); [q.box((-0.09, -0.056, 0.2 + i * 0.2), (0.0 if i % 5 else 0.09, -0.05, 0.24 + i * 0.2), DARK, "y+") for i in range(16)]; q.box((-0.32, -0.07, 3.0), (0.32, -0.05, 3.28), "paint#27485f@0.2"); q.text("FLOOD OF 1921", (0, -0.072, 3.1), 0.08, CREAMY, 0.002, fit=0.56)
s.block(4.0, 11.3, 4.4, 11.7, ground(4.2, 11.5), ground(4.2, 11.5) + 3.4, OLD, build="woodPost", name="staff", draw=lambda m, w, d, hh: staff(Prop(m, 0, 0, -hh / 2, math.pi)))
# ---- Roof.
rooftop(kit, "plant.a", -8.6, 2.0, T + 0.02, 3.2, 2.0, 1.25, 3, lambda q: airbox(q, 3.2, 2.0, 1.25)); rooftop(kit, "plant.b", 8.6, -3.0, T + 0.02, 2.4, 1.8, 1.1, 3, lambda q: airbox(q, 2.4, 1.8, 1.1)); [rooftop(kit, f"vent{i}", x, y, T + 0.02, 0.4, 0.4, 0.7, 3, vent) for i, (x, y) in enumerate(((-11, 6.6), (-3.6, -6.4), (6.4, 6.8), (11.6, 4.0)))]
# ---- The army.
for run, at in (("s", B * 3), ("s", B * 6), ("n", B * 3), ("n", B * 6)): ban(run, at, 7.7, 0.62, 2.9)
for x, y, t in ((-1.6, -13.4, 0.1), (3.6, -13.5, -0.1), (17.2, -0.8, math.pi / 2)): sandbags(s, x, y, ground(x, y), t, 2.8, 4)
standard(kit, s, (-4.6, -11.2, 0.17), 4.2, "occupied", ground=True)
