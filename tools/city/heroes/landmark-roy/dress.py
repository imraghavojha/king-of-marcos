"""Pieces the rooms share: lamps, door plates, benches, desks, cupboards. Runs inside model.py before works.py, rooms.py, occupied.py."""
import random

rnd = random.Random(39)
IRONC, GRAPH, WHITEP, SCREEN = "steel#3a3b3d@0.5", "paint#33373b@0.2", "paint#d9dad6@0.2", "paint#2c3a40@0.05"
CREAM, BLUEP, GREENP, REDP, YELLOWP, WOODT = "paint#cfc9b4@0.25", "paint#3a5f86@0.25", "paint#5d7a6c@0.3", "paint#9d2b28@0.2", "paint#c9a53a@0.25", "planks#a5835c@0.2"
CIRCUIT = ("works", "level1", "level2", "level3", "level4")
Q = math.pi / 2
_names = {}


def nm(what): _names[what] = _names.get(what, 0) + 1; return f"{what}{_names[what]}"


_tube = kitmodule.Mesh.tube
def tube(self, a, b, r, material, sides=8, r2=None, caps=True):
    """Pieces that stand on the floor need no lower lid on what stands in them."""
    if caps and getattr(self, "panel", None) and a[2] < 1.2 and abs(a[0] - b[0]) + abs(a[1] - b[1]) < 0.05 and b[2] > a[2]:
        _tube(self, a, b, r, material, sides, r2, False); q = r if r2 is None else r2; self.face([(b[0] + q * math.cos(2 * math.pi * i / sides), b[1] + q * math.sin(2 * math.pi * i / sides), b[2]) for i in range(sides)], material, (0, 0, 1))
    else: _tube(self, a, b, r, material, sides, r2, caps)
kitmodule.Mesh.tube = tube


def thing(what, x, y, w, d, hh, k, turn=0.0, kind="parapet", build="metalSheet", z=None, set_=None, name=None, **more):
    """A solid piece on the floor of storey k. Its mesh has the middle of its foot as origin and turns with it."""
    zz = L[k] if z is None else z; p = kit.panel(name or nm(what), kind, build, (x, y, zz + hh / 2), turn, 0, (w, hh, d), k, set=set_, **more); m = p.mesh((x, y, zz), True); m.panel = p; return m


def lines(x0, y0, x1, y1, k, n=2, along="x", candela=900, circuit=None, z=None, hang=0.0, lit=2):
    """Long lines of light under the ceiling, `lit` of them with a real lamp."""
    z = (LV[k + 1] - (0.3 if k else 0.35)) if z is None else z
    for i in range(n):
        t = (i + 0.5) / n; G = lab.Frame(0, 0, 0) if along == "x" else lab.Frame(0, 0, Q)
        if along == "x": strip(kit, b, G, x0 + 0.7, x1 - 0.7, y0 + (y1 - y0) * t, z, circuit or CIRCUIT[k], candela, 9, hang, i < lit)
        else: strip(kit, b, G, y0 + 0.7, y1 - 0.7, -(x0 + (x1 - x0) * t), z, circuit or CIRCUIT[k], candela, 9, hang, i < lit)


def plate(x, y, k, face, words, w=0.34):
    """The plate beside a door: number or name, white on the colour of the floor. (x, y) lies on the wall."""
    col = ("paint#a8822a@0.1", "paint#6b4a2c@0.1", "paint#b98f1f@0.1", "paint#1f3a5a@0.1", "paint#4c5534@0.1")[k]; m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, L[k]); r = (-face[1], face[0]); q = lambda u, v, o: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, L[k] + 1.5 + v)
    m.face([q(-w / 2, -0.09, 0.012), q(w / 2, -0.09, 0.012), q(w / 2, 0.11, 0.012), q(-w / 2, 0.11, 0.012)], col, (*face, 0)); m.text(words, q(0, -0.03, 0.002), 0.085, "paint#eee8da@0.05", 0.012, right=(*r, 0), fit=w)


def big(x, y, k, face, words, high=0.9, z=1.5, mat=None, wide=4.0):
    """Large letters painted on a wall."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, L[k]); r = (-face[1], face[0]); m.text(words, (x + face[0] * 0.004, y + face[1] * 0.004, L[k] + z), high, mat or "paint#c9a53a@0.1", 0.008, right=(*r, 0), fit=wide)


_h = h


def bench(x, y, w, d, k, top=WOODT, high=0.92, turn=0.0, stuff=None, set_=None, body=GREY): return workbench(_h, nm("bench"), lab.Frame(x, y, turn), -w / 2, -d / 2, w / 2, d / 2, L[k], k, top, high, body, stuff, set_)
def mach(kind, x, y, k, turn=0.0, set_=None): return machine(_h, nm(kind.replace("-", "")), E, x, y, L[k], k, kind, turn, set_)


def stool(m, x, y, z, mat="paint#33373b@0.2", high=0.62):
    m.lathe([(0.15, high - 0.05), (0.17, high - 0.02), (0.0, high)], (x, y, z), mat, 8); m.tube((x, y, z + 0.02), (x, y, z + high - 0.05), 0.025, STEEL, 4, caps=False); m.lathe([(0.2, 0.0), (0.03, 0.04)], (x, y, z), STEEL, 8)
def stools(pts, k, mat="paint#33373b@0.2"): [stool(b.on(x, y, L[k]), x + rnd.uniform(-0.08, 0.08), y + rnd.uniform(-0.06, 0.06), L[k], mat) for x, y in pts]


def cupboard(x, y, w, d, high, k, turn=0.0, mat="paint#a9aaa4@0.25", doors=None, build="metalSheet"):
    """Steel cupboard; its doors look toward -y before turning."""
    m = thing("cupboard", x, y, w, d, high, k, turn, build=build); m.box((-w / 2, -d / 2, 0.06), (w / 2, d / 2, high), mat, "z-"); n = doors or max(1, round(w / 0.5))
    for i in range(n + 1): u = -w / 2 + w * i / n; m.quad((max(u - 0.006, -w / 2), -d / 2 - 0.004, 0.1), (min(u + 0.006, w / 2), -d / 2 - 0.004, 0.1), (min(u + 0.006, w / 2), -d / 2 - 0.004, high - 0.04), (max(u - 0.006, -w / 2), -d / 2 - 0.004, high - 0.04), "paint#2a2b2d@0.1", (0, -1, 0))
    for i in range(n): u = -w / 2 + w * (i + (0.82 if i % 2 == 0 else 0.18)) / n; m.box((u - 0.012, -d / 2 - 0.025, high * 0.5), (u + 0.012, -d / 2, high * 0.5 + 0.13), STEEL, "y+")
    return m


def desk(x, y, k, turn=0.0, w=1.5, d=0.75, seat=True, screen=True, on=False, papers=True):
    """A writing desk with a screen, papers and a chair. Whoever sits there looks toward +y before turning."""
    G = lab.Frame(x, y, turn); m = b.on(x, y, L[k]); z = L[k]; tables(G, m, 0, 0, z, w, d)
    if screen: monitor(G, m, -0.15, 0.12, z + 0.74, 0.0, on=on); G.box(m, (-0.36, -0.2, z + 0.74), (0.06, -0.07, z + 0.76), "paint#1b1c1e@0.1", "z-")
    if papers:
        for i in range(3): u, v = 0.3 + 0.09 * i, -0.2 + 0.11 * (i % 2); G.box(m, (u, v, z + 0.74), (u + 0.21, v + 0.29, z + 0.75 + 0.012 * i), ("paint#ece6d6@0.1", "paint#d8c07a@0.12", "paint#b9ccd0@0.1")[i], "z-")
    if seat: lab.chair(G, m, rnd.uniform(-0.1, 0.1), -0.62, z, math.pi + rnd.uniform(-0.3, 0.3))


def scope(m, x, y, z, turn=0.0, trace="paint#5df08a@0!0.8", w=0.36):
    """An oscilloscope or another measuring box with a small bright screen; it looks toward -y before turning."""
    G = lab.Frame(x, y, turn); G.box(m, (-w / 2, -0.12, z), (w / 2, 0.14, z + 0.2), CREAM, "z-"); m.face([G(-w / 2 + 0.03, -0.124, z + 0.04), G(0.05, -0.124, z + 0.04), G(0.05, -0.124, z + 0.17), G(-w / 2 + 0.03, -0.124, z + 0.17)], "paint#10201a@0.05", G.way(0, -1))
    pts = [(-w / 2 + 0.04 + (w - 0.15) * i / 6 * 0.9, z + 0.105 + 0.04 * math.sin(i * 2.1)) for i in range(7)]
    for p, q in zip(pts, pts[1:]): m.face([G(p[0], -0.127, p[1] - 0.004), G(q[0], -0.127, q[1] - 0.004), G(q[0], -0.127, q[1] + 0.004), G(p[0], -0.127, p[1] + 0.004)], trace, G.way(0, -1))
    for i in range(3): G.box(m, (0.08 + 0.03 * (i % 2), -0.135, z + 0.04 + 0.05 * i), (0.1 + 0.03 * (i % 2), -0.12, z + 0.06 + 0.05 * i), GRAPH, "y+")


def crate(m, x0, y0, z0, x1, y1, z1, mat="lumber#8f6b47@0.4"):
    m.box((x0, y0, z0), (x1, y1, z1), mat, "z-"); e = 0.035
    for zz in (z0 + 0.03, z1 - 0.1): m.box((x0 - 0.015, y0 - 0.015, zz), (x1 + 0.015, y1 + 0.015, zz + 0.07), "lumber#75563a@0.4", "z-")


def round_bar(m, a, z, r, mat, n=10): m.tube(a, z, r, mat, n)


def fluebox(x, y, k, face):
    """Red extinguisher under its little sign."""
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, L[k]); c = (x + face[0] * 0.12, y + face[1] * 0.12); m.lathe([(0.07, 0.62), (0.075, 0.66), (0.075, 1.02), (0.03, 1.1), (0.03, 1.16)], (*c, L[k]), "paint#a3231f@0.1", 9); r = (-face[1], face[0]); q = lambda u, v: (x + r[0] * u + face[0] * 0.01, y + r[1] * u + face[1] * 0.01, L[k] + v); m.face([q(-0.1, 1.5), q(0.1, 1.5), q(0.1, 1.75), q(-0.1, 1.75)], "paint#a3231f@0.05", (*face, 0))


def seat_wall(x0, y0, x1, y1, k, mat="planks#8a6846@0.15"):
    """A bench without a back, for corridors and the hall."""
    w, d = x1 - x0, y1 - y0; m = thing("seat", (x0 + x1) / 2, (y0 + y1) / 2, w, d, 0.45, k, build="woodPost"); m.box((-w / 2, -d / 2, 0.38), (w / 2, d / 2, 0.45), mat); [m.box((-w / 2 + 0.2, -d / 2 + 0.06, 0), (-w / 2 + 0.28, d / 2 - 0.06, 0.38), GREY, "z- z+") if i == 0 else m.box((w / 2 - 0.28, -d / 2 + 0.06, 0), (w / 2 - 0.2, d / 2 - 0.06, 0.38), GREY, "z- z+") for i in (0, 1)]
