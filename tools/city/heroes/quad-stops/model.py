"""The bus stops of North LBJ Drive and the guard booth. python3 tools/city/heroes/quad-stops/model.py

Three small shelters stand along the west side of the road, dug into the hill, a big one beside the garage, and the booth between the lanes. x points
up the road to the north-east, y to the hill. Every one has its own axes, see stop.py. The small ones stand 2.4 m nearer the road than the
survey has them, where the aerial shows their roofs. See NOTES.md.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
from halls import Hall  # noqa: E402
from hillside import Site  # noqa: E402
import booth  # noqa: E402
import plant as pl  # noqa: E402
import stop  # noqa: E402
import terminal  # noqa: E402

h = Hall(HERE); kit = h.kit; site = Site(kit)
# Where they stand: the middle of the floor, the turn, the height. The hill is lowered under all of them first, and everything after stands on that ground.
a, b, t, big, post = [stop.Spot(h, site, *p) for p in (("s1", 0.0, -2.35, 0.0, -1.95), ("s2", 28.83, 2.58, 0.4233, -3.2), ("s3", 57.24, 16.95, 0.4628, -4.7), ("big", 88.1, 1.64, 0.4878, -5.65), ("booth", 103.14, 29.0, 0.467, -7.7))]
floors = [r for o in (a, b, t) for r in stop.ground(o)] + terminal.ground(big) + booth.ground(post)
site.fit(floors, 0.2); site.fit(floors + [r for o, front in ((a, 0.75), (b, 1.8), (t, 1.8)) for r in stop.around(o, front)], 0.2, 0.6); site.natural = site.ground


def ball(o):
    o.put("ball", -1.75, 0.55, 0.24, 0.24, 0, 0.24, (0, -1), lambda m, w, d, hh: pl.ball(m, (0, 0, 0), 0.12, "canvas#b5572f@0.35", 12, 8), build="woodDoor"); o.put("bag", -2.2, 0.75, 0.36, 0.34, 0, 0.5, (0, -1), stop.rucksack, build="woodDoor")


def bikes(o): o.put("bikes", -6.4, -2.6, 2.2, 1.5, o.g(-6.4, -2.6), 0.85, (0, -1), stop.hoops(3, ((-0.4, "paint#3f6a4a@0.3", 0.1),)), build="railing", kind="rail"); o.put("news", 3.55, 0.75, 0.46, 0.42, 0, 1.12, (0, -1), stop.newsbox("paint#2f5a6a@0.35"))


def trolley(o):
    """A shopping trolley with blankets and bottles, left by a family on foot."""
    def draw(m, w, d, hh):
        q = -hh / 2; W = "steel#a8aaa8@0.3"; low, high = q + 0.42, q + 0.95
        for z, k in ((low, 0.85), (low + 0.18, 0.92), (low + 0.36, 0.97), (high, 1.0)): c = [(-w / 2 * k, -d / 2 * k, z), (w / 2 * k, -d / 2 * k, z), (w / 2 * k, d / 2 * k, z), (-w / 2 * k, d / 2 * k, z)]; [m.tube(a, b, 0.008, W, 5) for a, b in zip(c, c[1:] + c[:1])]
        for i in range(9): u = (-0.5 + i / 8) * w; [m.tube((u * 0.85, g * d / 2 * 0.85, low), (u, g * d / 2, high), 0.004, W, 4, caps=False) for g in (-1, 1)]
        [(m.tube((sx * w * 0.4, sy * d * 0.38, q + 0.1), (sx * w * 0.38, sy * d * 0.38, low), 0.012, W, 5), pl.disc(m, (sx * w * 0.4, sy * d * 0.38 - 0.012, q + 0.06), (0, -1, 0), 0.06, "paint#26262a@0.2", 10), pl.disc(m, (sx * w * 0.4, sy * d * 0.38 + 0.012, q + 0.06), (0, 1, 0), 0.06, "paint#26262a@0.2", 10)) for sx in (-1, 1) for sy in (-1, 1)]; m.tube((-w / 2 - 0.1, -d / 2, high + 0.05), (-w / 2 - 0.1, d / 2, high + 0.05), 0.016, "paint#8a2a26@0.2", 7)
        m.box((-w / 2 * 0.8, -d / 2 * 0.8, low + 0.01), (0.05, d / 2 * 0.8, low + 0.3), "canvas#7a8f9a@0.4"); m.box((-w / 2 * 0.8, -d / 2 * 0.75, low + 0.3), (0.0, d / 2 * 0.75, low + 0.45), "canvas#b5653f@0.4"); [m.lathe([(0.045, 0), (0.045, 0.24), (0.018, 0.3), (0.018, 0.33), (0, 0.33)], (0.14 + 0.11 * (i % 3), -0.1 + 0.2 * (i // 3), low + 0.01), ("paint#9fc3cf@0.1", "paint#c9a24a@0.1")[i % 2], 9) for i in range(6)]
    o.put("trolley", 0.4, 0.05, 0.9, 0.52, 0, 1.0, (0.35, -0.94), draw, build="metalSheet")


stop.shelter(h, a, stop.armadillo, "HILLSIDE", "10 21", ("LAST BUS/DEC 23", "WALK TO/THE GYM", "WATER AT/THE TOWER", "LOST/GREY CAT", "BAND/PRACTICE/OFF"), ball, 1)
stop.shelter(h, b, stop.turtle, "MIDWAY", "10 21", ("WE WALKED/NORTH", "STAY OFF/THE SQUARE", "FREE/FIREWOOD", "ROOM/TO LET", "CHESS/TUESDAYS"), bikes, 2)
stop.shelter(h, t, stop.bat, "GARAGE NORTH", "10 21 41", ("MOM IS AT/THE LIBRARY", "NO BUS/ANY MORE", "SOLDIERS/AT THE/BOOTH", "GUITAR/LESSONS", "MIND/THE BATS"), trolley, 3)
[stop.apron(o, "front", (4.6, -1.5), (-4.6, -1.5), wide) for o, wide in ((a, 0.75), (b, 1.8), (t, 1.8))]
for o in (a, b, t): stop.apron(o, "south", (-4.6, -1.5), (-4.6, 0.2), 1.5 if o is a else 2.0); stop.apron(o, "north", (4.6, 0.2), (4.6, -1.5), 2.0)
terminal.build(h, big); booth.build(h, post)


def far(m):
    for o, u0, v0, u1, v1, low, e, r, i in ((a, -4.75, -1.95, 4.75, 1.85, -0.4, 2.64, 3.77, 2.05), (b, -4.75, -1.95, 4.75, 1.85, -0.4, 2.64, 3.77, 2.05), (t, -4.75, -1.95, 4.75, 1.85, -0.4, 2.64, 3.77, 2.05), (big, -9.6, -4.45, 9.6, 4.45, -2.3, 3.15, 5.05, 4.5), (post, -3.1, -2.25, 3.1, 2.25, -0.3, 2.8, 4.05, 2.15)):
        vm = (v0 + v1) / 2; q = [o.P(u0, v0, e), o.P(u1, v0, e), o.P(u1, v1, e), o.P(u0, v1, e)]; x, y = o.P(u0 + i, vm, r), o.P(u1 - i, vm, r)
        for ring in ((q[0], q[1], y, x), (q[2], q[3], x, y), (q[3], q[0], x), (q[1], q[2], y)): m.face(list(ring), stop.TILE, (0, 0, 1))
        k = 1.1 if low == -0.4 else v0 + 0.7; ring = [(u0 + 0.7, k), (u1 - 0.7, k), (u1 - 0.7, v1 - 0.5), (u0 + 0.7, v1 - 0.5)]
        for p1, p2 in zip(ring, ring[1:] + ring[:1]): f = o.way((p2[1] - p1[1], p1[0] - p2[0])); m.quad(o.P(*p1, low), o.P(*p2, low), o.P(*p2, e), o.P(*p1, e), stop.STONE if low != -2.3 else stop.BEAM, (*f, 0))


kit.far.append(far)
clear = [[list(p) for p in o.ring(*r)] for o, r in ((a, (-8.4, -2.4, 8.4, 2.4)), (b, (-8.4, -3.4, 8.4, 2.4)), (t, (-8.4, -3.4, 8.4, 2.4)), (big, (-11, -6, 15.6, 6.2)), (post, (-4.6, -2.6, 6.6, 2.6)))]
def way(o, u0, v0, u1, v1, z0, z1):
    """A door or an open window as a box in building axes, for the test that looks for holes."""
    q = o.ring(u0, v0, u1, v1); x, y = [p[0] for p in q], [p[1] for p in q]; return [round(v, 2) for v in (min(x), min(y), o.z + z0, max(x), max(y), o.z + z1)]


ways = [way(big, 4.8, 1.65, 5.9, 1.95, 0, 2.2), way(big, 8.25, 0.35, 8.55, 1.45, 0, 2.2), way(big, 4.45, -1.3, 4.75, 0.3, 1.0, 2.25), way(post, 0.2, 1.3, 1.15, 1.6, 0.95, 2.35), way(post, 2.15, -1.2, 2.45, -0.1, 0, 2.2), way(post, -0.6, -1.6, 0.5, -1.3, 0, 2.2), way(post, 1.3, -1.6, 2.05, -1.3, 0.95, 2.35)]
site.write(storeys=1, open=ways, clear=[[[round(v, 2) for v in p] for p in ring] for ring in clear]); kit.write()
