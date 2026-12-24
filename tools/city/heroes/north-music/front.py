"""Front of house: the lobby with its brass staff in the floor, the hanging pipes, tickets, the long corridor, the upper foyer under the skylights."""
from base import *
import band
from rooms import low_table, sofa

CORR = "ceilingTile#dcd7ca@0.1"
# Five brass lines run from the court doors through the lobby and part before the doors of the hall, with a phrase set into them.
def floor_strip(pts, w, z, material):
    """A flat ribbon along a line of points, cut at every floor panel's edge by being short."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        l = math.hypot(x1 - x0, y1 - y0); n = max(1, math.ceil(l / 1.0))
        for i in range(n):
            a, c = (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n), (x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (i + 1) / n); u = (-(y1 - y0) / l * w / 2, (x1 - x0) / l * w / 2)
            b.on((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z).face([(a[0] - u[0], a[1] - u[1], z + 0.003), (c[0] - u[0], c[1] - u[1], z + 0.003), (c[0] + u[0], c[1] + u[1], z + 0.003), (a[0] + u[0], a[1] + u[1], z + 0.003)], material, (0, 0, 1))
def disc(x, y, z, r, material, squash=0.72, tilt=0.35):
    pts = [(r * math.cos(2 * math.pi * i / 14), r * squash * math.sin(2 * math.pi * i / 14)) for i in range(14)]; c, e = math.cos(tilt), math.sin(tilt); b.on(x, y, z).face([(x + u * c - v * e, y + u * e + v * c, z + 0.005) for u, v in pts], material, (0, 0, 1))
staff = lambda k, x: -7.9 + k * 0.42 + 0.5 * math.sin(x * 0.32)
for k in range(5): floor_strip([(-10.6 + i * 1.0, staff(k, -10.6 + i)) for i in range(25)], 0.05, G, BRASS)
for i, (x, k) in enumerate(((-9.2, 1.0), (-7.4, 2.0), (-5.6, 1.5), (-3.8, 2.5), (-2.0, 3.0), (-0.2, 2.0), (1.6, 3.5), (3.4, 4.0), (5.2, 3.0), (7.0, 2.5), (8.8, 1.0), (11.4, 0.0))):
    y = staff(k, x); disc(x, y, G, 0.23, DARK if i < 11 else BRASS)
    if i < 11: up = 1 if k < 2 else -1; floor_strip([(x + 0.2 * up, y), (x + 0.2 * up, y + up * 1.25)], 0.045, G, DARK)

# The hanging pipes: a chord of brass tubes that follows a wave over the stair.
for i in range(34):
    t = i / 33; x = -12.6 + 24.8 * t; y = -7.4 + 0.75 * math.sin(i * 2.1); z1 = 7.0 - 0.55 * math.sin(t * 9.4) - 0.2 * ((i * 5) % 4); l = 0.7 + 1.0 * abs(math.sin(i * 0.9 + 0.6)); m = b.above(x, y, 5); m.tube((x, y, z1), (x, y, WING - 0.3), 0.004, STEEL, 3, caps=False); m.tube((x, y, z1 - l), (x, y, z1), 0.05, BRASS if i % 3 else "steel#c6c2b6@0.05", 10, caps=False); m.tube((x, y, z1 - 0.01), (x, y, z1), 0.05, BRASS, 10, 0.02)
    m.tube((x, y, z1 - l - 0.05), (x, y, z1 - l + 0.0), 0.035, "paint#fff0d4@0!1.0", 8)
for x in (-11, -5.5, 0, 5.5, 11): lamp_light(x, -7.4, 5.4, "lobby", 1500, 11)

# Stair to the foyer, in the open.
IRON = {"top": OAKW, "bars": "paint#3a332c@0.1", "steel": True}; LOOK = dict(tread="granite#a69d8b@0.15", riser="granite#8f8674@0.2", build="steelDeck", rail=IRON, stringer="paint#3a332c@0.15", under="paint#3a332c@0.15")
posts = []
for i, (x, y) in enumerate(((10.5, -5.15), (13.0, -5.15))): p = kit.panel(f"lobby.post{i}", "column", "steelColumn", (x, y, (G + U - 0.25) / 2), 0, 0, (0.14, U - 0.25 - G, 0.14), 0); p.mesh((0, 0, 0), True).tube((x, y, G), (x, y, U - 0.25), 0.06, BRONZE_, 10, caps=False); posts.append(p.name)
p = kit.slab("lobby.landing", 10.2, -5.3, 13.3, -2.6, U, 0.25, "slab", 2, "granite#a69d8b@0.15", "plaster#e2dccd@0.1", edge="paint#3a332c@0.15", supports=",".join(posts)); b.floors.append((10.2, -5.3, 13.3, -3.0, U, p))
b.stairs("lobby.stair", (3.3, -4.3, G), (10.2, -4.3, U), 1.7, 1, open_sides=(-1, 1), **LOOK)
b.rail("lobby.r1", (10.25, -5.25), (13.25, -5.25), U, 2, 1.0, IRON, supports=p.name); b.rail("lobby.r2", (13.25, -5.25), (13.25, -3.1), U, 2, 1.0, IRON, supports=p.name)

# Tickets, cloaks, benches, posters.
def counter(q):
    q.box((-2.0, -0.32, 0), (2.0, 0.32, 1.02), WALNUT, "z-"); q.box((-2.08, -0.42, 1.02), (2.08, 0.38, 1.07), "granite#4a4640@0.05"); [q.box((-1.95 + i * 0.13, -0.35, 0.08), (-1.89 + i * 0.13, -0.32, 0.98), OAKW, "y+") for i in range(30)]; q.text("TICKETS", (0, -0.355, 0.62), 0.22, BRASS, 0.012, fit=2.4)
    q.box((-1.2, -0.05, 1.07), (-0.85, 0.05, 1.32), DARK); q.quad((-1.18, 0.053, 1.09), (-0.87, 0.053, 1.09), (-0.87, 0.053, 1.3), (-1.18, 0.053, 1.3), "paint#50727e@0!0.2", (0, 1, 0)); [q.box((0.3 + i * 0.22, -0.3, 1.07), (0.48 + i * 0.22, -0.05, 1.09 + 0.02 * (i % 3)), (PAPER, "paint#c9a86a@0.1", "paint#a8543f@0.1", "paint#7f9a92@0.1")[i], "z-") for i in range(4)]; q.lathe([(0.05, 0), (0.055, 0.02), (0.02, 0.05), (0.0, 0.06)], BRASS, (-0.3, -0.2, 1.07), 10)
solid("lobby.counter", -12.9, -7.2, G, 4.0, 0.8, 1.1, 1, counter, turn=math.pi / 2); b.chair(-13.9, -7.6, G, -math.pi / 2, seat=DARK); b.chair(-13.8, -6.4, G, -1.3, seat=DARK)
def bench_(q, w=2.2): q.box((-w / 2, -0.25, 0.4), (w / 2, 0.25, 0.46), OAKW); q.box((-w / 2 + 0.03, -0.22, 0.46), (w / 2 - 0.03, 0.22, 0.52), "canvas#6d3a36@0.15"); [q.box((u, -0.2, 0), (u + 0.05, 0.2, 0.4), DARK, "z- z+") for u in (-w / 2 + 0.2, w / 2 - 0.25)]
for i, (x, y, r) in enumerate(((-7.4, -9.3, 0), (-3.4, -9.3, 0), (7.4, -9.3, 0), (11.4, -9.3, 0), (-5.4, -3.45, 0))): solid(f"lobby.bench{i}", x, y, G, 2.2, 0.5, 0.52, 1, bench_, turn=r)
def plant(q, r=0.3, tall=1.5, seed=1):
    d = Dice(seed); q.lathe([(r * 0.7, 0), (r, r * 1.5), (r * 0.9, r * 1.5), (0, r * 1.4)], "concrete#c9bfa9@0.25", sides=12)
    for i in range(16):
        a, e, l = i * 2.4, d(0.75, 1.4), tall * d(0.6, 1.0); tip = (l * math.cos(a) * math.cos(e), l * math.sin(a) * math.cos(e), r * 1.4 + l * math.sin(e)); mid = (tip[0] * 0.55, tip[1] * 0.55, r * 1.4 + l * math.sin(e) * 0.72); w = (-math.sin(a) * 0.06, math.cos(a) * 0.06, 0); o = (0, 0, r * 1.4); tone = d.pick(("paint#4c6a43@0.15", "paint#5d7c4c@0.15", "paint#3f5c3e@0.15")); q.sheet([o, add(mid, w), tip, add(mid, mul(w, -1))], tone, (-math.cos(a), -math.sin(a), 1.2))
for i, (x, y) in enumerate(((-14.2, -9.3), (14.9, -9.3), (14.9, -5.9), (2.5, -3.5))): solid(f"lobby.plant{i}", x, y, G, 0.6, 0.6, 0.5, 1, lambda q, i=i: plant(q, 0.3, 1.5, i + 3))
bills = (("WINTER", "CONCERT"), ("ORGAN", "RECITAL"), ("OPERA", "SCENES"), ("STUDENT", "COMPOSERS"), ("SYMPHONIC", "BAND")); tones = ("paint#7a2b2a@0.1", "paint#2f4f5e@0.1", "paint#8a6a2a@0.1", "paint#3d5a42@0.1", "paint#5a3a5e@0.1")
for i, x in enumerate((-13.0, -11.9, -6.6, -4.3, -3.1)): b.poster(x, S, G, (0, -1), bills[i], ("DECEMBER 4", "7.30 IN THE RECITAL HALL", "ADMISSION FREE") if i % 2 == 0 else ("NOVEMBER 20", "7.30 IN THE RECITAL HALL"), 0.78, 1.15, "paint#e9e0ca@0.12", tones[i], 1.05)
b.clock(-1.95, S, G, (0, -1), 3.25, 0.24); plaque(b, 0.0, S, G, (0, -1), ("RECITAL HALL",), 2.6, 0.3, "paint#4a3d2e@0.15", CREAMY, 0.18, 3.05); plaque(b, -9.0, S, G, (0, -1), ("STUDIOS AND PRACTICE",), 2.6, 0.24, "paint#4a3d2e@0.15", CREAMY, 0.13, 3.0)
def showcase(q, w=1.6, inside=None):
    q.box((-w / 2, -0.3, 0), (w / 2, 0.3, 0.72), WALNUT, "z-"); q.box((-w / 2, -0.3, 0.72), (w / 2, 0.3, 0.76), "canvas#cfc6b0@0.1"); q.box((-w / 2, -0.3, 1.95), (w / 2, 0.3, 2.02), WALNUT)
    for u in (-w / 2, w / 2 - 0.03):
        for v in (-0.3, 0.27): q.box((u, v, 0.76), (u + 0.03, v + 0.03, 1.95), BRASS, "z- z+")
    q.quad((-w / 2, 0.29, 0.76), (w / 2, 0.29, 0.76), (w / 2, 0.29, 1.95), (-w / 2, 0.29, 1.95), "canvas#cfc6b0@0.1", (0, -1, 0)); q.quad((-w / 2, -0.295, 0.76), (w / 2, -0.295, 0.76), (w / 2, -0.295, 1.95), (-w / 2, -0.295, 1.95), "glass#c4d0cf", (0, -1, 0)); q.box((-w / 2 + 0.1, -0.05, 1.9), (w / 2 - 0.1, 0.05, 1.95), "paint#fff0d2@0!0.7")
    if inside: inside(q)
sub_ = lambda q, x, y, z, turn=0.0, tilt=0.0: Prop(q.m, *q.at((x, y, z)), math.atan2(q.s, q.c) + turn, tilt)
def brass_case(q): band.horn(sub_(q, -0.45, 0.05, 1.4)); band.trumpet(sub_(q, 0.35, -0.05, 0.8)); band.trumpet(sub_(q, 0.3, 0.1, 1.2, 0.3), "steel#b9bcbf@0.05"); q.quad((0.1, 0.285, 1.45), (0.6, 0.285, 1.45), (0.6, 0.285, 1.8), (0.1, 0.285, 1.8), PAPER, (0, -1, 0))
def viol_case(q): band.viol(sub_(q, -0.4, 0.05, 0.78), 0.36, 0.05, pin=0.02); band.viol(sub_(q, 0.05, 0.05, 0.78), 0.42, 0.06, "planks#5e2f1a@0.05", pin=0.02); band.viol(sub_(q, 0.5, 0.05, 0.78), 0.3, 0.04, "planks#8a5a2c@0.05", pin=0.02)
def drum_case(q): band.drum(sub_(q, -0.35, 0, 0.76), 0.2, 0.34, 0, "paint#7a2b2a@0.15"); band.drum(sub_(q, 0.4, 0, 0.76), 0.15, 0.5, 0, "planks#8a5a2c@0.1"); q.beam((-0.1, -0.15, 0.775), (0.2, -0.1, 0.775), 0.018, 0.018, OAK)

# ---- The long corridor, both storeys, from the west door to the east one.
z = G
for x, y in [(x, -1.15) for x in (-28, -22, -16.2, -9, -3, 3, 9, 17.2, 23, 28.4)]: [b.lamp(x, y, zz, 1.2, 0.3, "corridor", 900, 7.5) for zz in ((U - 0.3, T - 0.3) if abs(x) > 11.4 else (U - 0.3,))]
for i, (x, look) in enumerate(((-3.0, brass_case), (3.0, viol_case))): solid(f"corridor.case{i}", x, -0.2, G, 1.6, 0.6, 2.02, 1, lambda q, look=look: showcase(q, 1.6, look)); lamp_light(x, -0.4, G + 1.8, "corridor", 40, 1.6)
b.cork(9.2, 0.14, G, (0, -1), 2.2, 1.1, 5); b.poster(-9.2, 0.14, G, (0, -1), ("CHOIR", "AUDITIONS"), ("ROOM 118", "TUESDAY AND THURSDAY", "SIGN BELOW")); b.waste(-8.2, -0.1, G); extinguisher(b, 10.6, 0.14, G, (0, -1)); b.cork(-12.4, -2.6, G, (0, 1), 1.8, 1.1, 8); b.clock(12.6, 0.1, G, (0, -1), 2.6)
def fountain(q): q.box((-0.24, -0.3, 0.55), (0.24, 0.0, 0.92), STEEL); q.lathe([(0.0, 0.0), (0.15, 0.012), (0.17, 0.02)], "steel#6b6d70@0.1", (0, -0.16, 0.915), 10); q.tube((0.1, -0.05, 0.92), (0.1, -0.12, 0.99), 0.012, STEEL, 6); q.box((-0.2, -0.05, 0.2), (0.2, 0.0, 0.55), STEEL)
fountain(prop(-10.4, 0.12, G)); fountain(prop(26.2, 0.38, G))
for x in (-24.4, 21.0): solid(f"corridor.bench{x}", x, -2.25, G, 2.2, 0.5, 0.52, 1, bench_, turn=math.pi)
b.cork(-20.0, -2.6, G, (0, 1), 2.4, 1.1, 11); b.poster(24.6, -2.6, G, (0, 1), ("QUIET", "PLEASE"), ("CLASSES IN SESSION",)); exit_sign(b, -30.6, -1.15, U - 0.3, (0, 1)); exit_sign(b, 30.1, -1.15, U - 0.3, (0, 1)); b.cork(18.0, 0.14, G, (0, -1), 2.0, 1.1, 15); b.waste(12.0, 0.0, G)

# ---- Upper foyer: carpet, a bar for the intervals, sofas under the skylights, a rail of photographs without faces: instruments and halls.
z = U
def bar(q):
    q.box((-1.8, -0.3, 0), (1.8, 0.3, 1.0), WALNUT, "z-"); q.box((-1.9, -0.4, 1.0), (1.9, 0.36, 1.05), "granite#4a4640@0.05"); [q.quad((-1.75 + i * 0.7, -0.305, 0.1), (-1.15 + i * 0.7, -0.305, 0.1), (-1.15 + i * 0.7, -0.305, 0.92), (-1.75 + i * 0.7, -0.305, 0.92), BIRCH, (0, -1, 0)) for i in range(5)]
    for i in range(14): q.lathe([(0.03, 0), (0.005, 0.01), (0.005, 0.09), (0.035, 0.12), (0.03, 0.19)], "paint#cfd6d4@0.05", (-1.5 + (i % 7) * 0.1, -0.1 + (i // 7) * 0.12, 1.05), 7)
    q.lathe([(0.12, 0), (0.12, 0.3), (0.09, 0.36), (0.03, 0.4), (0, 0.42)], "steel#c6c2b6@0.05", (0.9, 0, 1.05), 12); q.tube((0.9, -0.12, 1.12), (0.9, -0.18, 1.12), 0.012, DARK, 5); [q.lathe([(0.03, 0), (0.035, 0.08), (0.03, 0.08), (0.0, 0.01)], CREAMY, (1.2 + i * 0.09, -0.05, 1.05), 8) for i in range(5)]
solid("foyer.bar", -9.6, 2.0, U, 3.6, 0.8, 1.1, 3, bar, turn=math.pi / 2); b.shelf("foyer.back", -11.1, 0.6, -10.8, 3.3, U, 1.9, 3, WALNUT, face=(1, 0), seed=12)
for i, (x, y, r) in enumerate(((0, 2.95, 0), (-2.9, 1.3, math.pi / 2), (2.9, 1.3, -math.pi / 2), (9.4, 2.9, 0))): solid(f"foyer.sofa{i}", x, y, U, 2.0, 0.84, 0.8, 3, sofa, turn=r)
low_table(prop(0, 1.4, U)); prop(0, 1.4, U).box((-0.2, -0.12, 0.4), (0.1, 0.1, 0.42), PAPER)
for i, x in enumerate((-8.4, -4.2, -2.0, 0.6, 2.8, 4.2, 8.2)):
    m, at, r = b.hung(x, 3.55, U + 1.25, (0, -1), 0.9 if i % 2 else 0.7, 0.7 if i % 2 else 0.95, WALNUT, "paint#d9d2c0@0.1"); tone = ("paint#7d8a88@0.1", "paint#8f7a5c@0.1", "paint#55606a@0.1")[i % 3]; w2, hh = (0.31, 0.5) if i % 2 else (0.22, 0.72); m.face([at(-w2, 0.1, 0.034), at(w2, 0.1, 0.034), at(w2, 0.1 + hh, 0.034), at(-w2, 0.1 + hh, 0.034)], tone, (0, -1, 0)); [m.face([at(-w2 + 0.04 + k * 0.08, 0.14, 0.036), at(-w2 + 0.08 + k * 0.08, 0.14, 0.036), at(-w2 + 0.08 + k * 0.08, 0.2 + 0.3 * abs(math.sin(k * 1.1 + i)), 0.036), at(-w2 + 0.04 + k * 0.08, 0.2 + 0.3 * abs(math.sin(k * 1.1 + i)), 0.036)], "paint#d9d2c0@0.1", (0, -1, 0)) for k in range(5)]
for x, y in ((-8.4, 0.6), (-3.6, 0.6), (3.6, 0.6), (8.6, 0.6)):  # globes on long rods
    m = b.above(x, y, 9); m.tube((x, y, 7.6), (x, y, ROOF - 0.3), 0.01, BRASS, 5, caps=False)
    for k in range(3): u, v, w = x + 0.32 * math.cos(k * 2.1), y + 0.32 * math.sin(k * 2.1), 7.5 - k * 0.28; m.lathe([(0.0, -0.14), (0.1, -0.1), (0.14, 0), (0.1, 0.1), (0.0, 0.14)], (u, v, w), "paint#fff1d6@0!0.8", 10); m.tube((x, y, 7.75), (u, v, w + 0.13), 0.008, BRASS, 4, caps=False)
    lamp_light(x, y, 6.9, "foyer", 1300, 10)
solid("foyer.plant0", -3.0, 3.1, U, 0.6, 0.6, 0.5, 3, lambda q: plant(q, 0.3, 1.6, 21)); solid("foyer.plant1", 10.7, 1.6, U, 0.6, 0.6, 0.5, 3, lambda q: plant(q, 0.3, 1.4, 24))
solid("foyer.drums", 9.6, -2.0, U, 1.6, 0.6, 2.02, 3, lambda q: showcase(q, 1.6, drum_case), turn=math.pi); plaque(b, -6.0, 3.55, U, (0, -1), ("BALCONY LEFT",), 1.2, 0.18, "paint#4a3d2e@0.15", CREAMY, 0.09, 2.5); plaque(b, 6.0, 3.55, U, (0, -1), ("BALCONY RIGHT",), 1.2, 0.18, "paint#4a3d2e@0.15", CREAMY, 0.09, 2.5)
b.cork(-22.0, 0.14, U, (0, -1), 2.2, 1.1, 31); extinguisher(b, -16.0, 0.14, U, (0, -1)); b.waste(-24.4, -2.2, U); solid("upper.bench", -27.0, -2.25, U, 2.2, 0.5, 0.52, 3, bench_, turn=math.pi); b.poster(22.0, -2.6, U, (0, 1), ("MARCHING", "BAND"), ("UNIFORMS ON FRIDAY", "BRING YOUR HAT"))
