"""The stop on Woods Street, the one with the oak owl. python3 tools/city/heroes/quad-stop-woods/model.py

One hipped roof of orange tile on stone piers, twelve metres by eight, open on all sides. The spot of quad-stops/stop.py is turned round here: u runs
west along the street, v away from it to the lawn. Outline, heights and colour are surveyed, the rest is made up. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE.parent / "quad-stops"), str(HERE)]
from halls import Hall  # noqa: E402
from hillside import Site  # noqa: E402
import plant as pl  # noqa: E402
import signs  # noqa: E402
import stop  # noqa: E402
from heraldry import sandbags, standard  # noqa: E402
from modern import books  # noqa: E402
from plant import BLACK, IRON, PAPER, WHITE, YELLOW  # noqa: E402
from shell import rnd  # noqa: E402
from shops import mug, spears  # noqa: E402
from stop import BEAM, CAP, KERB, OAK, SIGN, STONE  # noqa: E402

PI = math.pi; SET = "occupied"; EAVE, RIDGE = 3.15, 5.2
h = Hall(HERE); kit = h.kit; site = Site(kit); o = stop.Spot(h, site, "w", 0.0, 0.0, PI, 0.05)
floor = o.dig(-6.2, -3.9, 6.2, 3.9, -0.02)


def beside(u0, v0, u1, v1, du, dv, wide):
    """No hill above the paving that runs along one edge of the floor and falls away over `wide` metres."""
    made = []; n = round(max(u1 - u0, v1 - v0) / 0.7)
    for i in range(n):
        a, b, c, d = u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n, u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * (i + 1) / n; edge = o.g((a + c) / 2 + du * wide, (b + d) / 2 + dv * wide)
        for k in range(3): us, vs = sorted((a + du * wide * k / 3, c + du * wide * (k + 1) / 3)), sorted((b + dv * wide * k / 3, d + dv * wide * (k + 1) / 3)); made += o.dig(us[0], vs[0], us[1], vs[1], edge * (k + 0.5) / 3 - 0.01)
    return made


site.fit(floor, 0.2); site.fit(floor + beside(-6.2, 3.9, 6.2, 3.9, 0, 1, 1.3) + beside(-6.2, -3.9, -6.2, 3.9, -1, 0, 1.3) + beside(6.2, -3.9, 6.2, 3.9, 1, 0, 1.3), 0.2, 0.5); site.natural = site.ground

# ---- Floor, piers, roof.
o.pad(-6.2, -3.9, 6.2, 3.9, cut=4.2)
stop.apron(o, "street", (6.2, -3.9), (-6.2, -3.9), 2.2); stop.apron(o, "lawn", (-6.2, 3.9), (6.2, 3.9), 1.3); stop.apron(o, "east", (-6.2, -3.9), (-6.2, 3.9), 1.3); stop.apron(o, "west", (6.2, 3.9), (6.2, -3.9), 1.3)
posts = {}; US = (-5.4, -1.8, 1.8, 5.4)
for i, u in enumerate(US):
    for j, v in enumerate((-3.2, 3.2)):
        def pier(m, u=u, v=v): m.box((u - 0.3, v - 0.3, -0.4), (u + 0.3, v + 0.3, 0.92), STONE, "z-"); m.box((u - 0.34, v - 0.34, 0.92), (u + 0.34, v + 0.34, 1.02), CAP); m.box((u - 0.12, v - 0.12, 1.02), (u + 0.12, v + 0.12, 2.8), BEAM, "z-"); [m.beam((u, v, 2.25), (u + g * 0.6, v, 2.82), 0.1, 0.1, BEAM) for g in (-1, 1) if abs(u + g * 0.6) < 5.8]; m.beam((u, v, 2.25), (u, v * 0.81, 2.82), 0.1, 0.1, BEAM)
        o.solid(f"pier{i}{j}", u - 0.3, v - 0.3, u + 0.3, v + 0.3, -0.4, 2.8, pier, "column", "limestone"); posts[i, j] = f"w.pier{i}{j}"
by = lambda *k: ",".join(posts[p] for p in k); fall = (RIDGE - EAVE) / 4.35; under = lambda v: RIDGE - abs(v) * fall - 0.24
for j, v in enumerate((-3.2, 3.2)):
    def beam(m, v=v, g=(-1, 1)[j]):
        m.box((-5.9, v - 0.11, 2.8), (5.9, v + 0.11, 3.04), BEAM)
        for i in range(17): u = -6.0 + i * 0.75; t = min(1, (6.75 - abs(u)) / 4.35); top = max(0.02, 4.3 * (1 - t)); m.beam((u, g * 4.3, under(4.3)), (u, g * top, under(top)), 0.07, 0.13, BEAM)
    o.solid(f"beam{j}", -5.9, v - 0.11, 5.9, v + 0.11, 2.8, 3.04, beam, "rail", "woodPost", supports=by(*((i, j) for i in range(4))))
for i, u in enumerate(US):
    def tie(m, u=u, i=i):
        m.box((u - 0.09, -3.2, 2.82), (u + 0.09, 3.2, 3.04), BEAM)
        if 0 < i < 3: m.beam((u, 0, 3.0), (u, 0, RIDGE - 0.25), 0.14, 0.14, BEAM, up=(1, 0, 0)); [m.beam((u, g * 0.05, 3.1), (u, g * 1.7, under(1.7) - 0.08), 0.1, 0.1, BEAM) for g in (-1, 1)]
    o.solid(f"tie{i}", u - 0.09, -3.2, u + 0.09, 3.2, 2.82, 3.04, tie, "rail", "woodPost", supports=by((i, 0), (i, 1)))
o.hip("roof", -6.75, -4.35, 6.75, 4.35, EAVE, RIDGE, 4.35, (by((1, 0), (2, 0)), by((1, 1), (2, 1)), by((0, 0), (0, 1)), by((3, 0), (3, 1))))
m = o.on(o.named("beam0")); at, n, r = signs.frame(m, 0, -3.31, 2.62, (0, -1), 3.0, 0.46, BEAM, SIGN, 0.05, 0.03); m.text("OWL STOP", at(0, 0.19, 0.003), 0.19, PAPER, 0.012, right=r, fit=2.6); m.text("WOODS STREET  21 41", at(0, 0.07, 0.003), 0.065, YELLOW, 0.004, right=r, fit=2.6)
for u, v in ((-3.3, -0.4), (3.2, -1.5), (-3.3, 2.5)):
    m = o.on(o.named("tie0" if u < 0 else "tie3")); m.tube((u, v, 2.6), (u, v, under(v)), 0.012, BLACK, 5, caps=False); m.lathe([(0.27, 0.0), (0.22, 0.09), (0.07, 0.18), (0.0, 0.22)], (u, v, 2.42), "paint#3f5b4c@0.3", 14); m.lathe([(0.0, 0.17), (0.07, 0.16), (0.21, 0.08), (0.265, 0.0)], (u, v, 2.42), WHITE, 14); pl.ball(m, (u, v, 2.48), 0.055, "paint#fff0cf@0!0.9", 8, 4); o.light(u, v, 2.3, 1700, 11)


# ---- The owl, cut with a chain saw from the stump of an oak, and the ring to sit on round it.
def owl(m, w, d, hh):
    q = -hh / 2; BARK, WOOD_, DARK, PALE = "planks#5f4730@0.5", "planks#a87c4a@0.3", "planks#6f4c2c@0.35", "planks#d3b27c@0.2"; k = rnd(4)
    m.lathe([(0.62, 0), (0.5, 0.12), (0.45, 0.4), (0.44, 0.78), (0.4, 0.84), (0, 0.86)], (0, 0, q), BARK, 13)
    for i in range(7): a = i * 0.9 + 0.2; m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), q + 0.16), (0.78 * math.cos(a), 0.78 * math.sin(a), q + 0.02), 0.13, 0.12, BARK)
    body = [(0.0, 0.84), (0.27, 0.86), (0.36, 1.05), (0.4, 1.35), (0.36, 1.68), (0.32, 1.8), (0.36, 1.92), (0.37, 2.06), (0.31, 2.22), (0.16, 2.31), (0, 2.33)]; m.lathe(body, (0, 0, q), WOOD_, 16)
    def radius(z):
        for (r0, z0), (r1, z1) in zip(body, body[1:]):
            if z0 <= z <= z1: return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
        return 0.0
    for row in range(9):  # feathers: each a chip that stands off at its lower end
        z = 0.98 + row * 0.095
        for i in range(16):
            a = (i + 0.5 * (row % 2)) * PI / 8; f = math.cos(a + PI / 2); tone = PALE if f > 0.72 else DARK if abs(f) < 0.72 and row < 8 else WOOD_; rr = lambda zz, e: radius(zz) + e; p = lambda b, zz, e: (rr(zz, e) * math.cos(b), rr(zz, e) * math.sin(b), q + zz); out = (math.cos(a), math.sin(a), 0.25)
            m.face([p(a - 0.17, z + 0.1, 0.006), p(a + 0.17, z + 0.1, 0.006), p(a + 0.16, z + 0.02, 0.028), p(a, z - 0.045, 0.036), p(a - 0.16, z + 0.02, 0.028)], tone, out); m.face([p(a - 0.16, z + 0.02, 0.028), p(a, z - 0.045, 0.036), p(a, z - 0.03, 0.0), p(a - 0.16, z + 0.03, 0.0)], DARK, (0, 0, -1)); m.face([p(a, z - 0.045, 0.036), p(a + 0.16, z + 0.02, 0.028), p(a + 0.16, z + 0.03, 0.0), p(a, z - 0.03, 0.0)], DARK, (0, 0, -1))
    for g in (-1, 1):  # the disc of the face, eyes, ears, feet
        a = -PI / 2 + g * 0.43; c = (0.35 * math.cos(a), 0.35 * math.sin(a), q + 2.0); nn = (math.cos(a) * 0.95 + g * -0.05, math.sin(a), 0.08)
        for r_, t, tone in ((0.17, 0.02, PALE), (0.115, 0.045, DARK), (0.09, 0.055, "paint#e0a02c@0.05"), (0.045, 0.062, BLACK)): pl.disc(m, tuple(c[i] + nn[i] * t for i in range(3)), nn, r_, tone, 14)
        pl.hoop(m, tuple(c[i] + nn[i] * 0.03 for i in range(3)), nn, 0.17, 0.03, WOOD_, 14); m.lathe([(0.085, 0), (0.06, 0.12), (0.0, 0.25)], (g * 0.2, -0.05, q + 2.18), DARK, 6)
        for t in (-1, 0, 1): m.beam((g * 0.14 + t * 0.045, -0.26, q + 0.9), (g * 0.14 + t * 0.07, -0.42, q + 0.85), 0.035, 0.045, "planks#c9a24a@0.2")
    m.face([(-0.05, -0.375, q + 1.98), (0.05, -0.375, q + 1.98), (0.0, -0.45, q + 1.84)], "planks#e0b85a@0.1", (0, -1, 0.4)); m.face([(-0.05, -0.375, q + 1.98), (0.0, -0.45, q + 1.84), (0, -0.34, q + 1.82)], "planks#c99a3f@0.1", (-1, 0, -0.4)); m.face([(0.05, -0.375, q + 1.98), (0.0, -0.45, q + 1.84), (0, -0.34, q + 1.82)], "planks#c99a3f@0.1", (1, 0, -0.4))
    [m.beam((g * 0.04, -0.36, q + 2.02), (g * 0.27, -0.27, q + 2.19), 0.05, 0.05, DARK) for g in (-1, 1)]


def ring(m, w, d, hh):
    q = -hh / 2; P = lambda r_, a, z: (r_ * math.cos(a), r_ * math.sin(a), q + z)
    for i in range(8):
        a0, a1 = (i - 0.5) * PI / 4, (i + 0.5) * PI / 4; k = 1 / math.cos(PI / 8)
        for t in range(4): r0, r1 = (0.72 + t * 0.12) * k, (0.72 + t * 0.12 + 0.1) * k; top = [P(r0, a0, 0.45), P(r1, a0, 0.45), P(r1, a1, 0.45), P(r0, a1, 0.45)]; m.face(top, OAK, (0, 0, 1)); low = [(x, y, z - 0.05) for x, y, z in top]; m.face(low, OAK, (0, 0, -1)); m.quad(top[1], top[2], low[2], low[1], OAK, (math.cos(i * PI / 4), math.sin(i * PI / 4), 0)); m.quad(top[0], top[3], low[3], low[0], OAK, (-math.cos(i * PI / 4), -math.sin(i * PI / 4), 0))
        m.beam(P(0.76, a0, 0.2), P(1.18, a0, 0.2), 0.16, 0.4, STONE)


OU, OV = 3.2, 0.0
o.put("owl", OU, OV, 1.0, 1.0, 0, 2.35, (0, -1), owl, build="woodPost", kind="column")
for i, (du, dv, w, d) in enumerate(((0, -0.87, 2.2, 0.5), (0, 0.87, 2.2, 0.5), (-0.87, 0, 0.5, 1.24), (0.87, 0, 0.5, 1.24))):  # four solids; the first carries the picture of the whole ring
    p = kit.panel(f"w.ring{i}", "parapet", "woodDoor", o.P(OU + du, OV + dv, 0.225), PI, 0.0, (w, 0.45, d), 0)
    if i == 0: ring(p.mesh(o.P(OU, OV, 0.225)), 0, 0, 0.45)


# ---- The wall between street and lawn: the owl in tiles on one side, the books on the other.
def wall(m):
    m.box((-4.95, 0.75, -0.4), (-0.75, 1.07, 2.2), STONE, "z-"); m.box((-5.0, 0.7, 2.2), (-0.7, 1.12, 2.3), CAP); m.box((-4.95, 0.7, -0.02), (-0.75, 0.75, 0.28), KERB, "z- y+")
    at, n, r = signs.frame(m, -2.25, 0.75, 0.72, (0, -1), 2.76, 1.42, CAP, "stucco#e0d8c4@0.2", 0.04, 0.05); stop.mosaic(m, lambda u, v, k=0.0: at(u, v + 0.06, k), n, 2.62, 1.3, stop.owl, seed=6)
    at, n, r = signs.frame(m, -4.3, 0.75, 0.75, (0, -1), 0.95, 1.35); signs.timetable(m, at, n, r, 0.95, 1.35, "BOBCAD SHUTTLE", "WOODS STREET", 5, 6)


o.solid("wall", -4.95, 0.75, -0.75, 1.07, -0.4, 2.3, wall, "wall", "limestone"); o.put("bench0", -2.25, 0.4, 2.7, 0.46, 0, 0.85, (0, -1), stop.slats)


def shelves(m, w, d, hh):
    q = -hh / 2; W = "planks#7d5b3b@0.3"; m.box((-w / 2, d / 2 - 0.03, q + 0.1), (w / 2, d / 2, hh / 2), W, "y+"); m.box((-w / 2 - 0.08, -d / 2 - 0.12, hh / 2 - 0.04), (w / 2 + 0.08, d / 2, hh / 2), "seamMetal#6f8f86@0.35")
    for u in (-w / 2, -w / 6 - 0.015, w / 6 - 0.015, w / 2 - 0.03): m.box((u, -d / 2, q), (u + 0.03, d / 2 - 0.03, hh / 2 - 0.04), W, "z-")
    for k in range(4):
        z = q + 0.12 + k * 0.39; m.box((-w / 2, -d / 2, z), (w / 2, d / 2 - 0.03, z + 0.025), W)
        for i in range(3): a = -w / 2 + i * w / 3 + 0.05; (k + i) % 5 and books(m, a, a + w / 3 - 0.08, z + 0.025, 0.0, k * 3 + i + 2, -1, (0.9, 0.55, 0.8, 0.35)[(k * 2 + i) % 4])
    at, n, r = signs.frame(m, 0, -d / 2 - 0.02, hh / 2 - 0.21, (0, -1), 1.5, 0.17, W, SIGN, 0.02, 0.01); m.text("TAKE ONE  LEAVE ONE", at(0, 0.055, 0.003), 0.07, PAPER, 0.003, right=r, fit=1.4)


o.put("books", -2.85, 1.24, 3.3, 0.32, 0, 1.85, (0, 1), shelves, build="woodDoor")


def chess(m, w, d, hh):
    t = hh / 2; m.lathe([(0.3, -t), (0.26, -t + 0.06), (0.11, -t + 0.12), (0.11, t - 0.1), (0.2, t - 0.08)], (0, 0, 0), KERB, 12); m.box((-w / 2, -d / 2, t - 0.08), (w / 2, d / 2, t), CAP); s = 0.065
    for i in range(8):
        for j in range(8): u, v = (i - 4) * s, (j - 4) * s; m.face([(u, v, t + 0.002), (u + s, v, t + 0.002), (u + s, v + s, t + 0.002), (u, v + s, t + 0.002)], ("granite#3a3430@0.1", "granite#e3d9c2@0.1")[(i + j) % 2], (0, 0, 1))
    for k, (i, j, tall) in enumerate(((4, 0, 0.1), (3, 1, 0.05), (5, 1, 0.05), (2, 3, 0.07), (4, 3, 0.05), (6, 1, 0.05), (3, 4, 0.05), (5, 5, 0.07), (4, 7, 0.1), (6, 6, 0.05), (2, 6, 0.05), (1, 6, 0.05), (0, 7, 0.07))): m.lathe([(0.022, 0), (0.022, 0.01), (0.01, 0.025), (0.012, tall - 0.02), (0.015, tall - 0.01), (0, tall)], ((i - 3.5) * s, (j - 3.5) * s, t + 0.002), ("planks#e0cfa2@0.1", "planks#4a2f20@0.1")[k > 5], 8)
    mug(m, 0.33, -0.2, t, "paint#c9a24a@0.2")


o.put("chess", -3.4, 2.65, 0.85, 0.85, 0, 0.76, (0, -1), chess)
for i, u in enumerate((-4.35, -2.45)): o.put(f"stool{i}", u, 2.65 + 0.05 * i, 0.42, 0.42, 0, 0.46, (0, -1), lambda m, w, d, hh: (m.lathe([(0.16, -hh / 2), (0.14, hh / 2 - 0.06)], (0, 0, 0), KERB, 12), m.lathe([(0.21, hh / 2 - 0.06), (0.21, hh / 2), (0, hh / 2)], (0, 0, 0), OAK, 14)))


def case(m, w, d, hh): q = -hh / 2; [m.box((u - 0.05, -0.05, q - 0.1), (u + 0.05, 0.05, hh / 2), BEAM, "z-") for u in (-w / 2 + 0.05, w / 2 - 0.05)]; m.beam((-w / 2 - 0.1, 0, hh / 2 + 0.03), (w / 2 + 0.1, 0, hh / 2 + 0.03), 0.34, 0.05, BEAM); wx, _, wz = kit.world(o.P(0, 0)); at, n, r = signs.frame(m, 0, -0.03, q + 0.8, (0, -1), w - 0.1, 1.05); signs.campus_map(m, at, n, r, w - 0.1, 1.05, (wx, wz)); at, n, r = signs.frame(m, 0, 0.03, q + 0.8, (0, 1), w - 0.1, 1.05, BEAM, SIGN); [m.text(t, at(0, 0.78 - i * 0.2, 0.003), k, c, 0.002, right=r, fit=w - 0.3) for i, (t, k, c) in enumerate((("CARVED FROM THE OAK", 0.085, PAPER), ("THAT FELL IN THE STORM", 0.085, PAPER), ("SIT DOWN  READ", 0.1, YELLOW), ("HE HAS TIME", 0.1, YELLOW)))]


o.put("case", 0.05, -1.6, 1.6, 0.16, 0, 1.95, (0, -1), case); h.street.bin(*o.T(-5.35, -1.9), o.z); h.street.bin(*o.T(5.35, 2.2), o.z); o.put("news", -0.35, 2.9, 0.5, 0.42, 0, 1.15, (0, -1), stop.newsbox("paint#7a2a30@0.35")); o.put("pole", 4.6, -3.65, 0.1, 0.1, 0, 2.9, (0, -1), stop.pole("WOODS ST", "21 41"), build="steelColumn", kind="column")
o.put("bikes", -8.6, 1.9, 2.4, 1.5, o.g(-8.6, 1.9), 0.85, (-1, 0), stop.hoops(3, ((-0.5, "paint#b5482f@0.3", 0.1),)), build="railing", kind="rail"); o.put("bench1", 3.2, 5.6, 2.2, 0.46, o.g(3.2, 5.6), 0.85, (0, 1), stop.slats); o.put("bag", -1.35, -0.12, 0.36, 0.34, 0, 0.5, (0, -1), stop.rucksack, build="woodDoor")


# ---- The army keeps a picket here: a fire, mats, spears, water in jars.
def mats(m, w, d, hh): [m.box((-w / 2, -d / 2 + i * d / 3 + 0.04, -hh / 2), (w / 2 - 0.12 * (i % 2), -d / 2 + (i + 1) * d / 3 - 0.04, -hh / 2 + 0.05), ("canvas#a5956f@0.45", "canvas#8a4a35@0.4", "canvas#9a8a68@0.45")[i], "z-") for i in range(3)]; [m.tube((-w / 2 + 0.16, -d / 2 + i * d / 3 + 0.08, -hh / 2 + 0.13), (-w / 2 + 0.16, -d / 2 + (i + 1) * d / 3 - 0.08, -hh / 2 + 0.13), 0.09, "canvas#7a6a4c@0.45", 9) for i in range(3)]


def fire(m, w, d, hh): m.lathe([(0.24, hh / 2 - 0.3), (0.36, hh / 2 - 0.05), (0.38, hh / 2), (0.33, hh / 2), (0.3, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 12); [m.tube((0.3 * math.cos(a), 0.3 * math.sin(a), hh / 2 - 0.2), (0.38 * math.cos(a), 0.38 * math.sin(a), -hh / 2), 0.02, IRON, 5) for a in (0.5, 2.6, 4.7)]; [m.lathe([(0.05, 0), (0.07, 0.08), (0.0, 0.32 + 0.05 * (i % 3))], (0.17 * math.cos(i * 1.3), 0.17 * math.sin(i * 1.3), hh / 2 - 0.12), ("paint#ff8a2a@0!1.6", "paint#ffc04a@0!1.6")[i % 2], 6) for i in range(5)]


own = lambda name, *a, **k: o.put(f"occ.{name}", *a, **{"set_": SET, "build": "woodDoor", **k})
own("mats", -3.55, -2.3, 1.9, 1.9, 0, 0.3, (0, -1), mats); gz = o.g(-0.6, -7.0); own("fire", -0.6, -7.0, 0.76, 0.76, gz, 0.95, (0, -1), fire, build="metalSheet"); o.light(-0.6, -7.0, gz + 1.4, 2600, 13, SET, "#ff8a3c"); own("spears", 1.0, 3.3, 1.2, 0.55, 0, 1.3, (0, -1), lambda m, w, d, hh: spears(m, w, d, hh, 7, 2.3)); own("jars", 5.65, 0.0, 1.5, 0.4, 0, 1.0, (-1, 0), stop.jars)
for u, v, t in ((-3.6, -7.6, 0.1), (3.3, -7.5, -0.1)): x, y, z = o.P(u, v, o.g(u, v)); sandbags(h.street, x, y, z, PI + t, 2.6)
standard(kit, h.street, o.P(-6.9, -4.6, o.g(-6.9, -4.6)), 4.0, SET, ground=True)

p = o.place; p("Outside", "Owl stop, from the street", 0, -6, o.g(0, -6)); p("Outside", "The oak owl", 3.2, -1.6, 0, "carved, 2.6 m high, with a bench round it"); p("Outside", "Behind the wall", -3, 1.9, 0, "shelf of books, chess table, not seen from the street"); p("Outside", "Lawn", 0, 6.5, o.g(0, 6.5)); p("Occupation: set `occupied`", "Picket", -0.6, -6.0, o.g(-0.6, -6.0))


def far(m):
    q = [o.P(-6.75, -4.35, EAVE), o.P(6.75, -4.35, EAVE), o.P(6.75, 4.35, EAVE), o.P(-6.75, 4.35, EAVE)]; a, b = o.P(-2.4, 0, RIDGE), o.P(2.4, 0, RIDGE)
    for g in ((q[0], q[1], b, a), (q[2], q[3], a, b), (q[3], q[0], a), (q[1], q[2], b)): m.face(list(g), stop.TILE, (0, 0, 1))
    for u in US:
        for v in (-3.2, 3.2): x, y = o.T(u, v); m.box((x - 0.2, y - 0.2, -0.4), (x + 0.2, y + 0.2, 3.0), STONE, "z- z+")
    (x0, y0), (x1, y1) = o.T(-0.75, 1.07), o.T(-4.95, 0.75); m.box((x0, y0, -0.4), (x1, y1, 2.35), STONE, "z-")


kit.far.append(far); site.write(storeys=1, clear=[[[round(v, 2) for v in q] for q in o.ring(-7.6, -6.2, 7.6, 5.3)]]); kit.write()
