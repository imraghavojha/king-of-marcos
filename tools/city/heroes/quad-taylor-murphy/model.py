"""Taylor-Murphy. python3 tools/city/heroes/quad-taylor-murphy/model.py

x points north and y west, so the Quad front is at -x. White stucco, clay tile, iron balconies, and the arcaded court
with its tiled fountain (photo), which is open to the sky and joined to the Quad by a passage.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "quad-kit"), str(HERE.parent / "old-main")]
from halls import Hall  # noqa: E402
from kit import Arch, Facade  # noqa: E402
from rooms import lamps, rooms  # noqa: E402
from statues import bobcat  # noqa: E402
from roofs import tiled  # noqa: E402

WHITE, TRIM, BLUE, IRON, REDDOOR = "stucco#e6e0d2@0.25", "stucco#ece7da@0.2", "tileFloor#3f66b0@0.15", "paint#1d1d1f@0.2", "paint#8f2b22@0.15"
L = [0.45, 4.1]; EAVE, RIDGE = 7.5, 9.4
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
CX, CY, OPEN, OUT = 1.6, 1.6, 4.1, 7.2  # the court: half its opening and half its arcade
court = (CX - OPEN, CY - OPEN, CX + OPEN, CY + OPEN); arcade = (CX - OUT, CY - OUT, CX + OUT, CY + OUT)
win = dict(w=1.35, h=1.75, sill=0.95, cols=2, rows=2, deep=0.22, frame="paint#2e2a26@0.1", ledge=TRIM); door = dict(w=1.9, h=2.45, door=True, cols=2, rows=2, frame="paint#2e2a26@0.1")
def style(e, k, i, n, s0, s1):
    if k == 0 and e == 1 and s0 <= 5.1 < s1: return {**door, "at": 5.1, "trim": TRIM, "open": True}
    if k == 0 and e in (3, 5, 7) and i == n // 2: return {**door, "w": 1.5}
    if n < 3: return {**win, "w": 0.8, "h": 0.8, "sill": 1.6} if k == 0 and n == 2 else None
    return {**win, "blind": 0.35 if (i + k) % 5 == 2 else 0} if k == 0 or (i * 3 + e) % 4 else {**win, "sill": 0.1, "h": 2.35, "rows": 3}
R = [(-17.2, -17.1), (-17.2, -5.1), (-18.4, -5.1), (-18.4, 5.1), (-17.2, 5.1), (-17.2, 16.7), (-4.9, 16.7), (-4.9, 15.6), (5.0, 15.6), (5.0, 17.1), (17.1, 17.1), (17.1, -17.1)]
def bays(e, k, i, n, s0, s1): return style({2: 1, 6: 3, 10: 5, 11: 7}.get(e, 0 if e in (0, 4) else 9), k, i, n, s0, s1)
T = h.block("T", R, L, EAVE, WHITE, -2.6, pitch=3.4, thick=0.45, parapet=0.02, coping=None, rooftop=None, plinth=WHITE, build="brick", style=bays, holes={0: [court], 1: [court, (0.3, CY + 5.5, CX + 2.0, CY + 6.87)]}, over="tileFloor#b9ad98@0.2")
# Hipped roof on the south and east ranges, a lower one round the court, flat to the north-west.
o, r = 0.75, 6.0; q = kit
S = lambda *c, **k: tiled(kit, c[0], list(c[1:]), 3, **k); x0, x1, y0, y1 = -17.2, 17.1, -17.1, 16.9
a0, a1, a2, a3 = arcade; zc = 7.55; rx, ry = -11.0, -11.0
S("roof.S", (x0 - o, y0 - o, EAVE - 0.25), (x0 - o, y1 + o, EAVE - 0.25), (rx, y1 + o, RIDGE), (rx, ry, RIDGE)); S("roof.E", (x0 - o, y0 - o, EAVE - 0.25), (x1 + o, y0 - o, EAVE - 0.25), (x1 + o, ry, RIDGE), (rx, ry, RIDGE))
S("roof.s", (rx, ry, RIDGE), (rx, y1 + o, RIDGE), (a0, y1 + o, zc), (a0, a1, zc)); S("roof.e", (rx, ry, RIDGE), (x1 + o, ry, RIDGE), (x1 + o, a1, zc), (a0, a1, zc))
for n, c in enumerate(((a0, a1, a2, court[1], 0), (a0, court[3], a2, a3, 1), (a0, court[1], court[0], court[3], 2), (court[2], court[1], a2, court[3], 3))):  # the lean-to over the gallery
    u0, v0, u1, v1, k = c; lo = 6.75
    if k == 0: S("gal.0", (a0, a1, zc), (a2, a1, zc), (court[2] - 0.35, court[1] + 0.35, lo), (court[0] + 0.35, court[1] + 0.35, lo))
    if k == 1: S("gal.1", (a0, a3, zc), (a2, a3, zc), (court[2] - 0.35, court[3] - 0.35, lo), (court[0] + 0.35, court[3] - 0.35, lo))
    if k == 2: S("gal.2", (a0, a1, zc), (a0, a3, zc), (court[0] + 0.35, court[3] - 0.35, lo), (court[0] + 0.35, court[1] + 0.35, lo))
    if k == 3: S("gal.3", (a2, a1, zc), (a2, a3, zc), (court[2] - 0.35, court[3] - 0.35, lo), (court[2] - 0.35, court[1] + 0.35, lo))
for i, (u0, v0, u1, v1) in enumerate(((a0, a3, a2, y1), (a2, a1, x1, y1))):
    for j in range(4):
        w = (u1 - u0) / 4; kit.slab(f"flat{i}.{j}", u0 + w * j, v0, u0 + w * (j + 1), v1, 7.6, 0.2, "steelDeck", 3, "membrane#a9695a@0.4", "ceilingTile#e4e1da@0.1", kind="roof", inside=False)
for f in T.facades:  # deep eaves: rafter tails under the tile
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".1.") and p.kind == "wall"]:
        c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; m = f.mesh(p)
        for j in range(4): u = c - w + (j + 0.5) * w / 2; m.box((u - 0.05, 0, EAVE - 0.34), (u + 0.05, 0.68, EAVE - 0.2), "planks#5b4030@0.3", "y-")
        if "opening" in p.props and p.props["size"][1] and p.props["opening"][3] - p.props["opening"][1] > 2.2:  # small iron balcony
            m.box((c - 1.05, 0, L[1] - 0.12), (c + 1.05, 0.62, L[1] + 0.02), TRIM, "y-")
            for u in [c - 1.0 + 0.143 * v for v in range(15)]: m.box((u - 0.008, 0.57, L[1]), (u + 0.008, 0.586, L[1] + 0.95), IRON, "z- z+")
            for zz in (L[1] + 0.08, L[1] + 0.95): m.box((c - 1.02, 0.56, zz - 0.02), (c + 1.02, 0.60, zz + 0.02), IRON)
            for u in (c - 1.02, c + 1.0): m.box((u, 0, L[1] + 0.93), (u + 0.02, 0.6, L[1] + 0.97), IRON)
# The arcade: white round arches on short columns below, posts and railings above, blue tile along the edges.
edges = ((court[0], court[1], court[0], court[3]), (court[0], court[3], court[2], court[3]), (court[2], court[3], court[2], court[1]), (court[2], court[1], court[0], court[1]))
for e, (ax, ay, bx, by) in enumerate(edges):
    f = Facade(kit, f"arc{e}", (bx, by), (ax, ay)); n = 2; w = f.length / n
    for i in range(n):
        c = w * (i + 0.5); half = w / 2 - 0.26; ar = Arch(c, half, L[0] + 1.75, "round", n=14)
        p = f.panel(f"arc{e}.{i}", w * i, w * (i + 1), L[0] + 1.75, L[1] - 0.1, "brick", 0.42, 0, opening=(c - half, L[0] + 1.75, c + half, L[0] + 1.75 + half * 0.9), out=0.0, supports=f"col{e}.{i},col{e}.{i + 1}"); m = f.mesh(p)
        pts = ar.at()
        for y, d in ((0, 1), (-0.42, -1)):
            for u, v in ((w * i, c - half), (c + half, w * (i + 1))): m.upright([(u, ar.spring), (v, ar.spring), (v, L[1] - 0.1), (u, L[1] - 0.1)], y, WHITE, d)
            for g, k in zip(pts, pts[1:]): m.upright([g, k, (k[0], L[1] - 0.1), (g[0], L[1] - 0.1)], y, WHITE, d)
        for g, k in zip(pts, pts[1:]): m.quad((g[0], 0, g[1]), (k[0], 0, k[1]), (k[0], -0.42, k[1]), (g[0], -0.42, g[1]), WHITE, (c - g[0], 0, ar.spring - g[1]))
        m.box((w * i, -0.46, L[1] - 0.14), (w * (i + 1), 0.05, L[1] + 0.02), BLUE)
        b.rail(f"gal.r{e}.{i}", f.point(w * i + 0.15, -0.2)[:2], f.point(w * (i + 1) - 0.15, -0.2)[:2], L[1], 1, 1.0, {"top": IRON, "bars": IRON, "steel": True})
    for i in range(n + 1):
        q = f.point(w * i, -0.21); c = kit.panel(f"col{e}.{i}", "column", "concrete", (q[0], q[1], L[0] + 0.875), 0, 0, (0.46, 1.75, 0.46), 0)
        c.mesh((q[0], q[1], L[0]), True).lathe([(0.27, 0.0), (0.27, 0.1), (0.21, 0.16), (0.19, 1.4), (0.24, 1.48), (0.29, 1.58), (0.29, 1.75)], (0, 0, 0), WHITE, 12)
        if i < n: c2 = kit.panel(f"post{e}.{i}", "column", "woodPost", (q[0], q[1], (L[1] + 6.85) / 2), 0, 0, (0.24, 6.85 - L[1], 0.24), 1); c2.mesh((q[0], q[1], L[1]), True).lathe([(0.14, 0), (0.14, 1.1), (0.11, 1.15), (0.11, 2.5), (0.16, 2.62), (0.16, 2.75)], (0, 0, 0), WHITE, 10)
# Court floor, blue border, octagonal fountain, planting beds, benches, stair with tiled risers.
kit.slab("court.0", *court[:2], CX, court[3], L[0] - 0.12, 0.6, "slab", 0, "block#a99f8c@0.4", None, inside=False); kit.slab("court.1", CX, court[1], court[2], court[3], L[0] - 0.12, 0.6, "slab", 0, "block#a99f8c@0.4", None, inside=False)
def fountain(m, w, d, hh):
    ring = lambda r, z: [(r * math.cos(math.pi / 4 * i + math.pi / 8), r * math.sin(math.pi / 4 * i + math.pi / 8), z) for i in range(8)]
    a, c, g, k = ring(1.05, -hh / 2), ring(1.05, hh / 2 - 0.12), ring(1.10, hh / 2), ring(0.78, hh / 2)
    for i in range(8):
        j = (i + 1) % 8; n = (a[i][0] + a[j][0], a[i][1] + a[j][1], 0)
        m.quad(a[i], a[j], c[j], c[i], "tileFloor#8f3a2c@0.2", n); m.quad(c[i], c[j], g[j], g[i], BLUE, n); m.quad(g[i], g[j], k[j], k[i], BLUE, (0, 0, 1)); w_ = ring(0.78, 0.0); m.quad(k[i], k[j], w_[j], w_[i], "tileFloor#c7b25a@0.2", (-n[0], -n[1], 0))
        t0, t1 = [tuple(a[i][q_] + (a[j][q_] - a[i][q_]) * t for q_ in range(3)) for t in (0.3, 0.7)]; o_ = tuple(v * 0.006 for v in n[:2]); m.quad((t0[0] + o_[0], t0[1] + o_[1], -0.18), (t1[0] + o_[0], t1[1] + o_[1], -0.18), (t1[0] + o_[0], t1[1] + o_[1], 0.12), (t0[0] + o_[0], t0[1] + o_[1], 0.12), "tileFloor#e3d9bd@0.2", n)
    m.face(ring(0.78, 0.1), "tileFloor#587a6a@0.1", (0, 0, 1)); m.lathe([(0.05, 0.0), (0.05, 0.35), (0.12, 0.40), (0.0, 0.44)], (0, 0, 0), IRON, 8)
s.block(CX - 1.0, CY - 1.0, CX + 1.0, CY + 1.0, L[0] - 0.12, L[0] + 0.45, BLUE, draw=fountain)
for dx, dy in ((-1, -1), (-1, 1), (1, -1), (1, 1)): s.block(*sorted((CX + dx * 2.2, CX + dx * 3.6))[:1], *sorted((CY + dy * 2.2, CY + dy * 3.6))[:1], sorted((CX + dx * 2.2, CX + dx * 3.6))[1], sorted((CY + dy * 2.2, CY + dy * 3.6))[1], L[0] - 0.12, L[0] + 0.22, "stucco#d9d0bc@0.3", top="gravelRoof#4b3a2b@0.6")
for dx, dy in ((-1, -1), (-1, 1), (1, -1), (1, 1)):  # nandina and ivy, green through the winter
    p = next(q for q in kit.panels if q.name == "court.0" if dx < 0) if dx < 0 else next(q for q in kit.panels if q.name == "court.1"); m = p.mesh((0, 0, 0), False, "beds")
    for i in range(6):
        a = i * 2.4; r = 0.18 + 0.42 * (i % 3) / 2; h_ = 0.45 + 0.13 * (i * 5 % 4); m.lathe([(0.10, 0), (0.30, h_ * 0.35), (0.27, h_ * 0.75), (0.0, h_)], (CX + dx * 2.9 + r * math.cos(a), CY + dy * 2.9 + r * math.sin(a), L[0] + 0.2), ("gravelRoof#4a5a30@0.3", "gravelRoof#5d5a2c@0.3", "gravelRoof#6d4030@0.3")[i % 3], 7)
for x, y, t in ((CX, CY - 5.9, math.pi), (CX, CY + 5.9, 0), (CX + 5.9, CY - 2.0, -math.pi / 2)): s.bench(x, y, L[0], t)
b.stairs("court.stair", (CX - 3.0, CY + 6.2, L[0]), (CX + 2.0, CY + 6.2, L[1]), 1.3, 0, "tileFloor#8f3a2c@0.2", BLUE, steps=22, open_sides=(-1,), under=WHITE, build="slab", rail={"top": IRON, "bars": IRON, "steel": True})
# Rooms round the arcade, on both floors, with red doors.
lamps(b); P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "door": REDDOOR, **k}
for k in (0, 1):
    z, t = L[k], (L[1] - 0.3 if k == 0 else 7.35); st = k
    P(f"r{k}s", (a0, a1), (a0, a3), z, t, k, [D(2), ({"at": 7.2, "wide": 2.2, "high": 2.6, "leaf": None, "round": False} if k == 0 else D(6)), D(12)]); P(f"r{k}n", (a2, a3), (a2, a1), z, t, k, [D(3), D(8) if k else {"at": 8, "wide": 1.8, "high": 2.5, "leaf": None}, D(12.4)])
    P(f"r{k}e", (a2, a1), (a0, a1), z, t, k, [D(3), {"at": 7.2, "wide": 1.8, "high": 2.5, "leaf": None}, D(12)]); P(f"r{k}w", (a0, a3), (a2, a3), z, t, k, [{"at": 1.4, "wide": 1.5, "high": 2.5, "leaf": None}, D(10.5)])
    for x in (-1.4, 6.0): P(f"q{k}w{x}", (x, a3), (x, 16.2 if x > 5 else 15.2), z, t, k, [D(3.4, None)]); P(f"q{k}e{x}", (x, -16.7), (x, a1), z, t, k, [D(5.0, None)])
    for y in (-1.4, 1.4) if k == 0 else (-1.4,): P(f"p{k}{y}", (-17.0 if k == 0 else -16.8, y), (a0, y), z, t, k, [D(6.5)] if k == 0 else [D(6.5, None)])
    for y in (-9.0, 9.8): P(f"s{k}{y}", (-16.8, y), (a0, y), z, t, k, [D(5.5, None)]); P(f"n{k}{y}", (a2, y), (16.7, y), z, t, k, [D(4.0, None)])
    for x, y in ((-11, -5), (-11, 5.5), (-11, 13), (13, 13), (13, 0), (13, -13), (2, 13), (2, -12), (-11, -13)): b.lamp(x, y, t, circuit=f"taylor{k}", candela=1100)
    for x, y in ((CX, CY - 5.7), (CX, CY + 5.7), (CX - 5.7, CY), (CX + 5.7, CY)): b.lamp(x, y, L[1] - 0.3 if k == 0 else 6.9, 0.3, 0.3, "taylorcourt", 320, 7)
for i, (x0, y0, x1, y1) in enumerate(((-16.6, -8.8, -5.8, -1.6), (-16.6, 1.6, -5.8, 9.6), (9.0, -8.8, 16.5, 9.6))): b.classroom(f"t10{i}", x0, y0, x1, y1, L[0], 0, "x-" if i < 2 else "x+", rows=0, circuit="taylor0", ceiling=L[1] - 0.3)
s.totem(-22.0, 6.4, 0.2, math.pi / 2, "TAYLOR-MURPHY", ("HISTORY",)); s.steps((-20.0, 0, 0.18), (-18.4, 0, L[0]), 3.2, 2)
kit.slab("sill", -18.45, -1.2, -17.0, 1.2, L[0], 0.4, "slab", 0, "tileFloor#8f3a2c@0.2", None, inside=False)
for k, q in enumerate((((0.3, CY + 5.47), (CX + 2.0, CY + 5.47)), ((0.28, CY + 5.5), (0.28, CY + 6.85)))): b.rail(f"well{k}", *q, L[1], 1, 1.0, {"top": IRON, "bars": IRON, "steel": True})
p = kit.place
for n, q, note in (("Quad door", (-17.6, 0, L[0]), "leads straight to the court"), ("Court, south side", (CX - 5.6, CY, L[0]), "confirmed by photo; open to the sky"), ("Court, by the fountain", (CX - 1.8, CY, L[0] - 0.12), ""), ("Gallery above the court", (CX, CY + 5.6, L[1]), "stair in the west arcade"), ("East door", (2, -15.6, L[0]), "to the History and Comal passage"), ("West rooms", (2, 12, L[0]), ""), ("North room", (13, 0, L[0]), ""), ("South rooms, upper", (-11, 5, L[1]), "windows on the Quad")): p("Taylor-Murphy", n, q, note)
bobcat(kit)
rooms(h)  # everything that stands in the rooms, after every panel of the house
h.finish()
