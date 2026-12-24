"""Things of a workshop: pipes, valves, gauges, boilers, benches, machines, racks and what lies about on them. Meshes are in building axes
unless a function takes `(m, w, d, h)`, which draws a solid round its own middle with its front at -y."""
import math

from kit import add, cross, mul, sub, unit
from shell import rnd

IRON, RUST, STEEL, LAG, BRASS, BLACK = "steel#3e3d3a@0.5", "rust#6b4530@0.6", "steel#85888a@0.3", "canvas#c8c0ac@0.5", "paint#a98a45@0.25", "paint#1c1c1d@0.25"
WOOD, TOP, GREY, GREEN, RED, YELLOW = "planks#7a5b3b@0.45", "planks#8f7049@0.5", "paint#6b7071@0.35", "paint#4a5d50@0.35", "paint#8a2f25@0.35", "paint#b98f2e@0.4"
WHITE, PAPER, COAL = "paint#dcd8cc@0.25", "paint#e6dfcc@0.15", "gravelRoof#1d1c1c@0.4"


def ball(m, at, r, material, sides=8, rings=3): m.lathe([(r * math.cos(math.pi * (i / rings - 0.5)), r * math.sin(math.pi * (i / rings - 0.5))) for i in range(rings + 1)], at, material, sides)


def pipe(m, points, r, material=LAG, sides=9, flanges=0.0, joints=True):
    """A run of pipe with round elbows and, every `flanges` metres, a bolted pair."""
    for i, (a, b) in enumerate(zip(points, points[1:])):
        m.tube(a, b, r, material, sides, caps=i in (0, len(points) - 2)); l = math.dist(a, b); d = unit(sub(b, a))
        if flanges:
            for k in range(1, int(l / flanges) + 1): c = add(a, mul(d, k * flanges - flanges / 2)); m.tube(add(c, mul(d, -0.025)), add(c, mul(d, 0.025)), r * 1.45, IRON, sides + 3)
    if joints: [ball(m, p, r * 1.06, material, sides, 4) for p in points[1:-1]]


def hoop(m, at, axis, r, thick, material, n=14):
    u = unit(cross(axis, (0, 0, 1) if abs(axis[2]) < 0.9 else (1, 0, 0))); v = cross(axis, u); p = [add(at, add(mul(u, r * math.cos(2 * math.pi * i / n)), mul(v, r * math.sin(2 * math.pi * i / n)))) for i in range(n)]
    for i in range(n): m.tube(p[i], p[(i + 1) % n], thick, material, 5, caps=False)
    return p


def valve(m, at, r, axis=(0, 0, 1), wheel=RED):
    """A gate valve on a pipe, its spindle along `axis`."""
    axis = unit(axis); top = add(at, mul(axis, r * 3.6)); m.tube(add(at, mul(axis, -r * 1.2)), add(at, mul(axis, r * 1.8)), r * 1.25, IRON, 9); m.tube(at, top, r * 0.28, STEEL, 6)
    p = hoop(m, top, axis, r * 1.7, r * 0.16, wheel)
    for i in range(0, 14, 3): m.tube(top, p[i], r * 0.12, wheel, 4, caps=False)


def disc(m, at, n, r, material, sides=16):
    u = unit(cross(n, (0, 0, 1) if abs(n[2]) < 0.9 else (1, 0, 0))); v = cross(n, u); m.face([add(at, add(mul(u, r * math.cos(2 * math.pi * i / sides)), mul(v, r * math.sin(2 * math.pi * i / sides)))) for i in range(sides)], material, n)


def gauge(m, at, n, r=0.11, turn=0.7):
    n = unit(n); m.tube(add(at, mul(n, -0.05)), at, r, BRASS, 16); disc(m, add(at, mul(n, 0.002)), n, r * 0.86, WHITE); u = unit(cross((0, 0, 1), n)); w = lambda a, q: add(at, add(mul(n, 0.004), add(mul(u, q * math.cos(a)), (0, 0, q * math.sin(a)))))
    for i in range(9): a = -0.7 + i * 0.57; m.beam(w(a, r * 0.66), w(a, r * 0.8), 0.006, 0.002, BLACK, up=n, caps=False)
    m.beam(w(turn, -r * 0.15), w(turn, r * 0.7), 0.008, 0.003, BLACK, up=n, caps=False)


def drum(m, x, y, z, material=GREEN, r=0.29, high=0.88, open_=False):
    m.lathe([(r, 0), (r, high * 0.32), (r + 0.012, high * 0.34), (r, high * 0.36), (r, high * 0.65), (r + 0.012, high * 0.67), (r, high * 0.69), (r, high), (r - 0.02, high), (r - 0.02, high - (0.12 if open_ else 0.02)), (0, high - (0.12 if open_ else 0.02))], (x, y, z), material, 16)
    if not open_: m.lathe([(0.03, 0), (0.03, 0.02), (0, 0.02)], (x + r * 0.6, y, z + high - 0.02), STEEL, 8)


def bottle(m, x, y, z, material=RED, high=1.35):
    m.lathe([(0.115, 0), (0.115, high * 0.82), (0.095, high * 0.9), (0.04, high * 0.95), (0.04, high), (0, high)], (x, y, z), material, 10); m.box((x - 0.02, y - 0.06, z + high), (x + 0.02, y + 0.06, z + high + 0.05), BRASS)


def bucket(m, x, y, z, material=STEEL, r=0.15):
    m.lathe([(r * 0.72, 0), (r, 0.28), (r - 0.012, 0.28), (r * 0.68, 0.03), (0, 0.03)], (x, y, z), material, 12); hoop_ = [(x + r * math.cos(a), y + 0.03, z + 0.28 + r * 0.9 * math.sin(a)) for a in [math.pi * i / 6 for i in range(7)]]
    for a, b in zip(hoop_, hoop_[1:]): m.tube(a, b, 0.004, IRON, 3, caps=False)


def lean(m, foot, top, blade="shovel", handle="planks#8a6b43@0.35"):
    """A tool leaning on something, blade down."""
    d = unit(sub(top, foot)); m.tube(add(foot, mul(d, 0.25)), top, 0.016, handle, 6); s = unit(cross(d, (0, 0, 1))); n = cross(s, d); q = lambda a, b, c=0.0: add(add(foot, mul(s, a)), add(mul(d, b), mul(n, c)))
    if blade == "shovel":
        for o in (1, -1): m.face([q(-0.12, 0.02), q(0.12, 0.02), q(0.13, 0.3), q(-0.13, 0.3)], IRON, mul(n, o))
        m.beam(q(-0.06, math.dist(foot, top)), q(0.06, math.dist(foot, top)), 0.03, 0.03, handle)
    elif blade == "broom": m.beam(q(-0.17, 0.14), q(0.17, 0.14), 0.05, 0.05, WOOD); m.beam(q(-0.17, 0.05), q(0.17, 0.05), 0.05, 0.14, "canvas#7d6a45@0.5", up=d)
    elif blade == "rake": m.beam(q(-0.2, 0.1), q(0.2, 0.1), 0.02, 0.03, IRON); [m.beam(q(-0.18 + i * 0.09, 0.1), q(-0.18 + i * 0.09, 0.0), 0.012, 0.012, IRON) for i in range(5)]


def coal(m, x, y, z, rx, ry, high, seed=1, material=COAL, lumps=26):
    """A heap that has slid to its natural slope, with loose pieces round its foot."""
    r = rnd(seed); wob = [0.8 + 0.4 * next(r) for _ in range(14)]
    ring = lambda k: [(x + rx * k * wob[i % 14] * math.cos(2 * math.pi * i / 14), y + ry * k * wob[i % 14] * math.sin(2 * math.pi * i / 14), z + high * (1 - k) * (0.88 + 0.24 * next(r)) + (0.01 if k == 1 else 0)) for i in range(14)]
    rows = [ring(k) for k in (1.0, 0.78, 0.55, 0.32, 0.12)]; m.grid([[*q, q[0]] for q in rows], material, (0, 0, 1), smooth=False); m.face(rows[-1], material, (0, 0, 1))
    for _ in range(lumps):
        a, k, s = next(r) * 6.28, 0.45 + 0.75 * next(r), 0.03 + 0.06 * next(r); c = (x + rx * k * math.cos(a), y + ry * k * math.sin(a), z + max(0, high * (1 - k)) + s * 0.4)
        m.beam((c[0] - s, c[1], c[2]), (c[0] + s, c[1] + s * 0.5, c[2] + s * 0.3), s * 1.5, s * 1.2, material, up=(0.3, next(r) - 0.5, 1))


def pendant(b, x, y, z, hang, circuit, candela=2400, radius=13, color="#ffdcae", on=None, light=True, shade=GREEN):
    """An enamel factory shade on a rod. `on` is the mesh it hangs from."""
    m = on or b.above(x, y, z - 2.0); zz = z - hang; m.tube((x, y, zz + 0.2), (x, y, z), 0.012, BLACK, 5, caps=False); m.lathe([(0.25, 0.0), (0.21, 0.08), (0.07, 0.17), (0.05, 0.26), (0.0, 0.26)], (x, y, zz), shade, 14); m.lathe([(0.0, 0.16), (0.07, 0.15), (0.20, 0.07), (0.245, 0.0)], (x, y, zz), "paint#f1ead8@0.05!0.25", 14)
    ball(m, (x, y, zz + 0.05), 0.055, "paint#fff0cf@0!0.9", 8, 4)
    if light: b.kit.light((x, y, zz - 0.12), color, candela, radius, circuit)


# ---- Boilers.

def boiler(m, w, d, h, number, cold=True, door_open=False, fire=False):
    """A fire-tube boiler set in brick: the drum shows its iron face above, two fire doors and two ash doors below."""
    q, face = -h / 2, -d / 2; brick, joint = "brickOld#6e4434@0.6", "stucco#a5967c@0.6"; m.box((-w / 2, face, q), (w / 2, d / 2, q + h * 0.80), brick, "z- z+"); m.box((-w / 2, face, q + h * 0.80), (w / 2, d / 2, q + h * 0.80 + 0.05), joint)
    for u in (-w / 2 + 0.02, w / 2 - 0.02, -w * 0.17, w * 0.17):  # buckstays that hold the setting together
        if abs(u) > w * 0.3: m.box((u - 0.05, face - 0.07, q), (u + 0.05, face, q + h * 0.86), IRON, "z-")
    for v in (-d / 2 + 0.9, 0.15, d / 2 - 0.6):
        for s in (-1, 1): m.box((s * w / 2, v - 0.05, q), (s * (w / 2 + 0.07), v + 0.05, q + h * 0.86), IRON, "z-")
        m.beam((-w / 2 - 0.05, v, q + h * 0.86), (w / 2 + 0.05, v, q + h * 0.86), 0.035, 0.035, IRON)
    r = w * 0.36; zc = q + h * 0.80 - r * 0.38; n = 18; arc = lambda e, y: [(e * math.cos(math.pi * i / n * 1.16 - 0.25), y, zc + e * math.sin(math.pi * i / n * 1.16 - 0.25)) for i in range(n + 1)]
    m.grid([arc(r, face - 0.10), arc(r, d / 2 - 0.25)], "canvas#a89f8b@0.65", (0, 0, 1)); m.face(arc(r, d / 2 - 0.25), IRON, (0, 1, 0))
    for v in (-d / 2 + 0.7, -d / 2 + 1.8, -d / 2 + 2.9): m.grid([arc(r + 0.012, v), arc(r + 0.012, v + 0.07)], IRON, (0, 0, 1))
    # The iron front: a tall plate with a curved head and two half-round smoke doors.
    e = r + 0.12; plate = [(-w * 0.43, q + 0.02), (w * 0.43, q + 0.02), (w * 0.43, zc)] + [(e * math.cos(math.pi * i / 16), zc + e * math.sin(math.pi * i / 16)) for i in range(17)] + [(-w * 0.43, zc)]
    for a, b in zip(plate, plate[1:] + plate[:1]): m.quad((a[0], face - 0.10, a[1]), (b[0], face - 0.10, b[1]), (b[0], face, b[1]), (a[0], face, a[1]), IRON, (b[1] - a[1], 0, a[0] - b[0]))
    y = face - 0.10; m.face([(a, y, b) for a, b in plate], IRON, (0, -1, 0))
    for s in (-1, 1):
        half = [(s * 0.025, zc - r * 0.86)] + [(s * r * 0.86 * math.cos(math.pi * i / 12 - math.pi / 2), zc + r * 0.86 * math.sin(math.pi * i / 12 - math.pi / 2)) for i in range(1, 12)] + [(s * 0.025, zc + r * 0.86)]
        m.face([(a, y - 0.05, b) for a, b in half], "steel#4a4844@0.55", (0, -1, 0))
        for a, b in zip(half, half[1:] + half[:1]): m.quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], y - 0.05, b[1]), (a[0], y - 0.05, a[1]), IRON, (a[0] + b[0] - s * r * 0.8, 0, a[1] + b[1] - 2 * zc))
        for t in (-0.45, 0.45): m.box((s * 0.06, y - 0.085, zc + r * t - 0.03), (s * r * 0.8, y - 0.05, zc + r * t + 0.03), BLACK, "y+")
        for i in range(7): a = math.pi * (i + 0.5) / 7 - math.pi / 2; m.tube((s * r * 0.79 * math.cos(a), y - 0.075, zc + r * 0.79 * math.sin(a)), (s * r * 0.79 * math.cos(a), y - 0.05, zc + r * 0.79 * math.sin(a)), 0.018, STEEL, 6)
    m.box((-0.42, y - 0.03, zc - r - 0.16), (0.42, y, zc - r + 0.02), BLACK, "y+"); m.text(f"NO. {number}", (0, y - 0.03, zc - r - 0.13), 0.11, BRASS, 0.004, fit=0.8)
    for s in (-1, 1):
        c, z0 = s * w * 0.21, q + 0.86; a, b, wide = z0, z0 + 0.46, 0.25; opened = door_open and s < 0
        m.box((c - wide - 0.06, y - 0.04, a - 0.06), (c + wide + 0.06, y, b + 0.06), BLACK, "y+")
        if opened:
            m.face([(c - wide, y - 0.042, a), (c + wide, y - 0.042, a), (c + wide, y - 0.042, b), (c - wide, y - 0.042, b)], "paint#ff7a22@0!1.6" if fire else "gravelRoof#0f0d0c@0.8", (0, -1, 0)); hinge = c - wide; m.box((hinge - 0.05, y - 0.04 - 2 * wide, a), (hinge, y - 0.04, b), IRON); m.box((hinge, y - 2 * wide, a + 0.05), (hinge + 0.03, y - 0.09, b - 0.05), "stucco#8f7d66@0.8")
            for i in range(5): m.box((c - wide + 0.05 + i * 0.1, y - 0.055, a), (c - wide + 0.09 + i * 0.1, y - 0.043, a + 0.1 + 0.05 * (i % 2)), "paint#ffb347@0!2" if fire else COAL, "y+")
        else:
            m.box((c - wide, y - 0.09, a), (c + wide, y - 0.04, b), "steel#4a4844@0.55", "y+"); m.tube((c - 0.1, y - 0.12, b - 0.12), (c + 0.12, y - 0.12, b - 0.17), 0.014, STEEL, 6)
            for i in range(3): m.box((c - 0.13 + i * 0.1, y - 0.1, a + 0.08), (c - 0.08 + i * 0.1, y - 0.09, a + 0.2), BLACK, "y+")
        m.box((c - wide, y - 0.05, q + 0.14), (c + wide, y, q + 0.52), "steel#454340@0.6", "y+"); m.box((c - 0.08, y - 0.08, q + 0.3), (c + 0.08, y - 0.05, q + 0.33), STEEL, "y+")
    # Water glass, try cocks and the pressure gauge on its loop of pipe.
    u = w * 0.43 - 0.1; m.tube((u, y - 0.08, zc - 0.32), (u, y - 0.08, zc + 0.28), 0.018, "paint#a9c0bd@0.1", 6); [m.box((u - 0.03, y - 0.11, z), (u + 0.03, y, z + 0.05), BRASS, "y+") for z in (zc - 0.34, zc + 0.28)]
    pipe(m, [(0, y - 0.02, zc + e - 0.04), (0, y - 0.1, zc + e + 0.05), (0, y - 0.1, zc + e + 0.16)], 0.012, BRASS, 6); gauge(m, (0, y - 0.12, zc + e + 0.28), (0, -1, 0), 0.15, 2.1 if fire else -0.55)


# ---- Benches and machines, as solids. Their front looks to -y.

def bench(m, w, d, h, seed=1, vice=True, full=True):
    r = rnd(seed); q = -h / 2; t = h / 2; m.box((-w / 2, -d / 2, t - 0.07), (w / 2, d / 2, t), TOP); m.box((-w / 2 + 0.04, -d / 2 + 0.05, t - 0.2), (w / 2 - 0.04, d / 2, t - 0.07), WOOD, "z+")
    for u in [-w / 2 + 0.07 + (w - 0.14) * i / max(1, round(w / 1.6)) for i in range(max(1, round(w / 1.6)) + 1)]:
        for v in (-d / 2 + 0.09, d / 2 - 0.07): m.box((u - 0.045, v - 0.045, q), (u + 0.045, v + 0.045, t - 0.07), WOOD, "z- z+")
    m.box((-w / 2 + 0.05, -d / 2 + 0.12, q + 0.18), (w / 2 - 0.05, d / 2 - 0.02, q + 0.22), WOOD); u = -w / 2 + 0.2
    while u < w / 2 - 0.35:  # boxes and tins on the shelf below
        s = 0.18 + 0.28 * next(r); g = 0.12 + 0.24 * next(r); m.box((u, -d / 2 + 0.2 + 0.1 * next(r), q + 0.22), (u + s, d / 2 - 0.08, q + 0.22 + g), (GREY, "lumber#8d7550@0.4", GREEN, IRON, "paint#8d8168@0.4")[int(next(r) * 5)], "z-"); u += s + 0.04 + 0.25 * next(r)
    n = max(1, round(w / 1.5))
    for i in range(n):  # drawers
        c = -w / 2 + w * (i + 0.5) / n; m.box((c - 0.25, -d / 2 - 0.01, t - 0.2), (c + 0.25, -d / 2 + 0.05, t - 0.085), "planks#6a4d31@0.45", "y+"); m.box((c - 0.05, -d / 2 - 0.035, t - 0.15), (c + 0.05, -d / 2 - 0.01, t - 0.13), IRON, "y+")
    if vice:
        c = -w / 2 + 0.38; m.box((c - 0.09, -d / 2 + 0.02, t), (c + 0.09, -d / 2 + 0.22, t + 0.07), "paint#3f5560@0.4", "z-"); m.box((c - 0.08, -d / 2 + 0.06, t + 0.07), (c + 0.08, -d / 2 + 0.12, t + 0.19), "paint#3f5560@0.4", "z-"); m.box((c - 0.08, -d / 2 - 0.05, t + 0.03), (c + 0.08, -d / 2 + 0.01, t + 0.19), "paint#3f5560@0.4"); m.tube((c, -d / 2 - 0.16, t + 0.08), (c, -d / 2 + 0.06, t + 0.08), 0.018, STEEL, 7); m.tube((c - 0.11, -d / 2 - 0.15, t + 0.08), (c + 0.11, -d / 2 - 0.15, t + 0.08), 0.009, STEEL, 5)
    if not full: return
    u = -w / 2 + 0.62
    while u < w / 2 - 0.3:
        k, v, z = int(next(r) * 8), -d / 2 + 0.16 + (d - 0.4) * next(r), t
        if k == 0: m.box((u, v, z), (u + 0.42, v + 0.19, z + 0.17), RED, "z-"); m.box((u + 0.1, v + 0.085, z + 0.17), (u + 0.32, v + 0.105, z + 0.23), IRON, "z-"); m.box((u - 0.005, v - 0.006, z + 0.1), (u + 0.425, v + 0.196, z + 0.112), IRON); u += 0.52
        elif k == 1:
            for i in range(4): m.lathe([(0.05, 0), (0.05, 0.11), (0.042, 0.11), (0.04, 0.09), (0, 0.09)], (u + 0.05 + i * 0.115, v + (i % 2) * 0.05, z), ("paint#8f7f5a@0.4", STEEL, "paint#7d3a2c@0.35", STEEL)[i], 9)
            u += 0.52
        elif k == 2: m.beam((u, v, z + 0.012), (u + 0.34, v + 0.12, z + 0.012), 0.028, 0.02, STEEL); m.lathe([(0.034, 0), (0.034, 0.024), (0, 0.024)], (u + 0.34, v + 0.12, z), STEEL, 8); m.beam((u + 0.05, v + 0.17, z + 0.014), (u + 0.34, v + 0.2, z + 0.014), 0.026, 0.024, WOOD); m.box((u + 0.3, v + 0.13, z), (u + 0.35, v + 0.27, z + 0.045), IRON); u += 0.46
        elif k == 3: [m.box((u + i * 0.015, v + i * 0.01, z + i * 0.006), (u + 0.21 + i * 0.015, v + 0.297 + i * 0.01, z + 0.004 + i * 0.006), (PAPER, "paint#b9c6cc@0.1", PAPER)[i], "z-") for i in range(3)]; m.beam((u + 0.05, v + 0.05, z + 0.024), (u + 0.17, v + 0.12, z + 0.024), 0.008, 0.008, YELLOW); u += 0.36
        elif k == 4: m.lathe([(0.10, 0.0), (0.10, 0.02), (0.02, 0.03), (0.02, 0.3), (0, 0.3)], (u + 0.12, v + 0.1, z), IRON, 10); m.beam((u + 0.12, v + 0.1, z + 0.3), (u + 0.32, v + 0.02, z + 0.42), 0.018, 0.018, IRON); m.lathe([(0.075, 0), (0.05, 0.08), (0.02, 0.12), (0, 0.12)], (u + 0.34, v + 0.01, z + 0.32), GREEN, 9); u += 0.5
        elif k == 5: pipe(m, [(u + 0.08 + 0.1 * math.cos(i * 0.9), v + 0.12 + 0.1 * math.sin(i * 0.9), z + 0.012 + i * 0.004) for i in range(15)], 0.011, "paint#a4622a@0.3", 4, joints=False); u += 0.36
        elif k == 6: m.tube((u, v + 0.05, z + 0.03), (u + 0.5, v + 0.09, z + 0.03), 0.03, RUST, 8); m.tube((u + 0.05, v + 0.15, z + 0.02), (u + 0.42, v + 0.19, z + 0.02), 0.02, STEEL, 7); u += 0.56
        else: u += 0.3


def grinder(m, w, d, h):
    q = -h / 2; m.lathe([(0.19, q), (0.17, q + 0.04), (0.07, q + 0.1), (0.06, h / 2 - 0.3), (0.1, h / 2 - 0.26)], (0, 0, 0), GREY, 12); m.tube((-0.13, 0, h / 2 - 0.14), (0.13, 0, h / 2 - 0.14), 0.09, GREY, 12); m.tube((-0.24, 0, h / 2 - 0.14), (0.24, 0, h / 2 - 0.14), 0.02, STEEL, 6)
    for s in (-1, 1): m.tube((s * 0.17, 0, h / 2 - 0.14), (s * 0.21, 0, h / 2 - 0.14), 0.11, "concrete#8c8880@0.4", 16); m.box((s * 0.19 - 0.05, -0.2, h / 2 - 0.17), (s * 0.19 + 0.05, -0.12, h / 2 - 0.155), STEEL)


def drill(m, w, d, h):
    q = -h / 2; m.box((-0.22, -0.32, q), (0.22, 0.25, q + 0.08), IRON, "z-"); m.tube((0, 0.12, q), (0, 0.12, h / 2 - 0.1), 0.05, STEEL, 12); m.lathe([(0.0, 0.0), (0.19, 0.0), (0.19, 0.04), (0, 0.04)], (0, -0.12, q + 0.86), IRON, 14); m.box((-0.04, -0.06, q + 0.8), (0.04, 0.12, q + 0.87), IRON)
    m.box((-0.12, -0.3, h / 2 - 0.52), (0.12, 0.2, h / 2 - 0.14), GREEN); m.box((-0.15, -0.34, h / 2 - 0.16), (0.15, 0.32, h / 2), GREEN); m.tube((0, -0.16, h / 2 - 0.72), (0, -0.16, h / 2 - 0.52), 0.035, STEEL, 10); m.tube((0, -0.16, h / 2 - 0.86), (0, -0.16, h / 2 - 0.72), 0.008, STEEL, 5); m.tube((0, 0.3, h / 2 - 0.5), (0, 0.3, h / 2 - 0.18), 0.1, GREY, 12)
    for i in range(3): a = 0.5 + i * 2.1; m.tube((0.13, -0.14, h / 2 - 0.36), (0.16, -0.14 + 0.2 * math.cos(a), h / 2 - 0.36 + 0.2 * math.sin(a)), 0.008, STEEL, 5); ball(m, (0.16, -0.14 + 0.2 * math.cos(a), h / 2 - 0.36 + 0.2 * math.sin(a)), 0.022, BLACK, 6)


def lathe(m, w, d, h):
    q, t = -h / 2, h / 2; g = "paint#5c6a62@0.45"
    for s in (-1, 1): m.box((s * (w / 2 - 0.3) - 0.24, -d / 2 + 0.12, q), (s * (w / 2 - 0.3) + 0.24, d / 2 - 0.05, q + 0.62), g, "z-"); m.box((s * (w / 2 - 0.3) - 0.16, -d / 2 + 0.11, q + 0.14), (s * (w / 2 - 0.3) + 0.16, -d / 2 + 0.12, q + 0.5), "paint#4b5851@0.45", "y+")
    m.box((-w / 2, -d / 2 + 0.02, q + 0.60), (w / 2, d / 2, q + 0.66), IRON); [m.box((-w / 2 + 0.5, v - 0.05, q + 0.7), (w / 2 - 0.02, v + 0.05, q + 0.84), STEEL, "z-") for v in (-0.1, 0.12)]
    m.box((-w / 2, -d / 2 + 0.14, q + 0.66), (-w / 2 + 0.55, d / 2 - 0.08, t - 0.04), g); ax = q + 1.0; m.tube((-w / 2 + 0.55, 0.01, ax), (-w / 2 + 0.68, 0.01, ax), 0.12, STEEL, 16); m.tube((-w / 2 + 0.68, 0.01, ax), (w / 2 - 0.44, 0.01, ax), 0.032, STEEL, 10); m.box((w / 2 - 0.45, -0.1, q + 0.84), (w / 2 - 0.14, 0.13, ax + 0.08), g); pipe(m, [(w / 2 - 0.14, 0.01, ax), (w / 2 - 0.02, 0.01, ax)], 0.02, STEEL, 6); hoop(m, (w / 2 - 0.02, 0.01, ax), (1, 0, 0), 0.09, 0.01, STEEL, 12)
    m.box((-0.18, -d / 2 - 0.02, q + 0.68), (0.18, 0.18, q + 0.92), "paint#4b5851@0.45"); hoop(m, (-0.08, -d / 2 - 0.05, q + 0.78), (0, 1, 0), 0.08, 0.01, STEEL, 12); m.box((-0.05, -0.1, q + 0.92), (0.06, 0.02, q + 1.0), IRON); m.tube((-w / 2 + 0.55, -d / 2 + 0.05, q + 0.72), (w / 2 - 0.05, -d / 2 + 0.05, q + 0.72), 0.014, STEEL, 6)
    for i, c in enumerate((RED, BLACK, GREEN)): m.tube((-w / 2 + 0.12 + i * 0.09, -d / 2 + 0.11, t - 0.16), (-w / 2 + 0.12 + i * 0.09, -d / 2 + 0.14, t - 0.16), 0.022, c, 8)
    r = rnd(4)
    for _ in range(26): u, v = -0.3 + next(r) * 1.1, -d / 2 + 0.05 + next(r) * (d - 0.15); m.beam((u, v, q + 0.665), (u + 0.05, v + 0.03 * next(r), q + 0.675), 0.012, 0.004, STEEL)


def anvil(m, w, d, h):
    q = -h / 2; m.lathe([(0.27, q), (0.255, q + 0.45), (0, q + 0.45)], (0, 0, 0), "planks#6a4c30@0.6", 12); m.lathe([(0.262, q + 0.08), (0.262, q + 0.12)], (0, 0, 0), IRON, 12); m.lathe([(0.26, q + 0.36), (0.26, q + 0.4)], (0, 0, 0), IRON, 12); z = q + 0.45
    m.box((-0.17, -0.12, z), (0.17, 0.12, z + 0.06), IRON, "z-"); m.box((-0.1, -0.06, z + 0.06), (0.1, 0.06, z + 0.17), IRON, "z- z+"); m.box((-0.2, -0.065, z + 0.17), (0.2, 0.065, z + 0.28), "steel#5e5e5c@0.3"); m.tube((0.2, 0, z + 0.235), (0.43, 0, z + 0.25), 0.055, "steel#5e5e5c@0.3", 9, 0.008)


def lockers(m, w, d, h, seed=1, tint="paint#6f7d74@0.4", n=None):
    n = n or round(w / 0.32); r = rnd(seed); m.box((-w / 2, -d / 2 + 0.02, -h / 2), (w / 2, d / 2, h / 2), tint, "z-"); y = -d / 2 + 0.02
    for i in range(n):
        a, b = -w / 2 + w * i / n + 0.008, -w / 2 + w * (i + 1) / n - 0.008; ajar = next(r) < 0.12
        if ajar: m.box((a, y - 0.004, -h / 2 + 0.1), (b, y, h / 2 - 0.03), BLACK, "y+"); m.box((a, y - (b - a) * 0.9, -h / 2 + 0.1), (a + 0.018, y, h / 2 - 0.03), tint); m.box((a + 0.05, y - 0.012, -h / 2 + 0.7), (b - 0.05, y - 0.004, h / 2 - 0.25), "canvas#5a4d3b@0.4", "y+"); continue
        m.box((a, y - 0.018, -h / 2 + 0.1), (b, y, h / 2 - 0.03), tint, "y+"); m.box((b - 0.05, y - 0.04, -0.02), (b - 0.03, y - 0.018, 0.1), STEEL, "y+"); [m.box((a + 0.05, y - 0.021, z), (b - 0.05, y - 0.018, z + 0.012), BLACK, "y+") for z in [h / 2 - 0.16 - k * 0.04 for k in range(4)]]
        if next(r) < 0.5: m.box((a + 0.06, y - 0.021, h / 2 - 0.42), (a + 0.15, y - 0.018, h / 2 - 0.37), PAPER, "y+")


def rack(m, w, d, h, seed=1, levels=4, kind="bins", double=False):
    """Steel shelving. `kind`: bins, pipe (lengths laid through) or stock (boxes and drums)."""
    r = rnd(seed); q = -h / 2; n = max(1, round(w / 1.2))
    for i in range(n + 1):
        for v in (-d / 2, d / 2): u = -w / 2 + w * i / n; m.box((u - 0.02, v - 0.02, q), (u + 0.02, v + 0.02, h / 2), GREY, "z-")
    for k in range(levels):
        z = q + 0.12 + (h - 0.3) * k / (levels - 1); m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.035), GREY); room = (h - 0.3) / (levels - 1) - 0.08
        if k == levels - 1: room = 0.35
        u = -w / 2 + 0.05
        if kind == "pipe":
            for i in range(int(d / 0.09)): rr = 0.018 + 0.024 * next(r); s = 0.15 * next(r); m.tube((-w / 2 - 0.1 + s, -d / 2 + 0.05 + i * 0.09, z + 0.04 + rr), (w / 2 - 0.2 + s, -d / 2 + 0.05 + i * 0.09, z + 0.04 + rr), rr, (STEEL, RUST, IRON, "paint#a4622a@0.3")[int(next(r) * 4)], 6)
            continue
        while u < w / 2 - 0.15:
            if kind == "bins":
                s = 0.17; g = min(room, 0.15); c = ("paint#4a6076@0.35", RED, GREEN, YELLOW)[(k + int(u * 1.7 + 20)) % 4]; m.box((u, -d / 2 + 0.02, z + 0.035), (u + s, d / 2 - 0.02, z + 0.035 + g), c, "z- z+"); m.face([(u, -d / 2 + 0.02, z + 0.02 + g), (u + s, -d / 2 + 0.02, z + 0.02 + g), (u + s, d / 2 - 0.02, z + 0.02 + g), (u, d / 2 - 0.02, z + 0.02 + g)], (STEEL, BRASS, IRON)[int(next(r) * 3)], (0, 0, 1)); m.box((u + 0.03, -d / 2 + 0.012, z + 0.06), (u + s - 0.03, -d / 2 + 0.02, z + 0.1), PAPER, "y+"); u += s + 0.012
            else:
                if next(r) < 0.18: u += 0.2; continue
                s = min(0.2 + 0.32 * next(r), w / 2 - 0.04 - u); g = room * (0.45 + 0.5 * next(r)); c = ("lumber#9a7d54@0.35", "lumber#a78a5f@0.35", GREY, "paint#c2b99f@0.35", GREEN)[int(next(r) * 5)]; f = -d / 2 + 0.03 + 0.05 * next(r); m.box((u, f, z + 0.035), (u + s, d / 2 - 0.03, z + 0.035 + g), c, "z-")
                if next(r) < 0.6: m.box((u + s * 0.2, f - 0.003, z + 0.06 + g * 0.3), (u + s * 0.7, f, z + 0.06 + g * 0.6), PAPER, "y+")
                u += s + 0.03


def pump(m, w, d, h, tint="paint#4f6a72@0.4"):
    """An electric motor and a centrifugal pump on one bed, along x."""
    q = -h / 2; m.box((-w / 2, -d / 2, q), (w / 2, d / 2, q + 0.22), "concrete#9d978a@0.5", "z-"); m.box((-w / 2 + 0.08, -d / 2 + 0.1, q + 0.22), (w / 2 - 0.08, d / 2 - 0.1, q + 0.3), IRON); z = q + 0.62
    m.tube((-w / 2 + 0.15, 0, z), (0.0, 0, z), 0.27, tint, 18); [m.tube((-w / 2 + 0.25 + i * 0.07, 0, z), (-w / 2 + 0.275 + i * 0.07, 0, z), 0.29, tint, 18) for i in range(int((w / 2 - 0.4) / 0.07))]; m.box((-w / 2 + 0.3, -0.3, z + 0.1), (-w / 2 + 0.55, -0.24, z + 0.3), tint)
    m.tube((0, 0, z), (0.3, 0, z), 0.045, STEEL, 10); m.tube((0.1, 0, z), (0.2, 0, z), 0.12, IRON, 14); m.tube((0.3, 0, z), (0.62, 0, z), 0.33, tint, 20); m.tube((0.62, 0, z), (0.72, 0, z), 0.2, IRON, 14)
    [m.box((u - 0.05, -0.2, q + 0.3), (u + 0.05, 0.2, z - 0.15), tint) for u in (-w / 2 + 0.3, -0.12, 0.46)]


def ladder(m, x, y, z0, z1, face, wide=0.42, material=IRON):
    s = (-face[1], face[0]); at = lambda u, o, z: (x + s[0] * u + face[0] * o, y + s[1] * u + face[1] * o, z)
    for u in (-wide / 2, wide / 2): m.beam(at(u, 0.16, z0), at(u, 0.16, z1), 0.05, 0.012, material, up=(*s, 0)); [m.beam(at(u, 0, z), at(u, 0.16, z), 0.03, 0.03, material) for z in (z0 + 0.4, z1 - 0.3)]
    for i in range(int((z1 - z0) / 0.3)): m.tube(at(-wide / 2, 0.16, z0 + 0.25 + i * 0.3), at(wide / 2, 0.16, z0 + 0.25 + i * 0.3), 0.012, material, 5, caps=False)


def steps_loose(m, x, y, z, turn=0.0, high=1.9, material="planks#94764c@0.45"):
    """A stepladder standing open."""
    c, s = math.cos(turn), math.sin(turn); q = lambda a, b, h: (x + a * c - b * s, y + a * s + b * c, z + h)
    for a in (-1, 1): m.beam(q(a * 0.27, -0.5, 0), q(a * 0.18, 0, high), 0.07, 0.025, material, up=(c, s, 0)); m.beam(q(a * 0.27, 0.45, 0), q(a * 0.18, 0.03, high), 0.045, 0.025, material, up=(c, s, 0))
    for i in range(1, 7): t = i / 7; m.beam(q(-0.27 + 0.09 * t, -0.5 + 0.5 * t, high * t), q(0.27 - 0.09 * t, -0.5 + 0.5 * t, high * t), 0.1, 0.022, material, up=(0, 0, 1))
    m.beam(q(-0.22, 0, high), q(0.22, 0, high), 0.2, 0.03, material)


def tools(b, x, y, z, face, w=2.4, h=1.1, low=1.05, seed=1):
    """A board on the wall with an outline for every tool, and a few of them missing."""
    m, at, r = b.hung(x, y, z + low, face, w, h, WOOD, "paint#8c7f5e@0.4"); g = rnd(seed); u = -w / 2 + 0.16; n = (*face, 0); up = (0, 0, 1)
    bar = lambda a, c, d, e, wide, mat, o=0.05: m.beam(at(a, c, o), at(d, e, o), wide, 0.015, mat, up=n)
    while u < w / 2 - 0.12:
        k, there, top = int(next(g) * 5), next(g) > 0.18, h - 0.14; o, t1, t2 = (0.05, STEEL, WOOD) if there else (0.036, "paint#5d5540@0.3", "paint#5d5540@0.3")
        if k == 0: [bar(u + i * 0.085, top, u + i * 0.085, top - 0.38 + i * 0.05, 0.024, t1, o) or bar(u + i * 0.085 - 0.018, top, u + i * 0.085 + 0.018, top, 0.045, t1, o) for i in range(5)]; [bar(u + i * 0.1, top - 0.5, u + i * 0.1, top - 0.68, 0.03, (RED if there else t2), o) or bar(u + i * 0.1, top - 0.68, u + i * 0.1, top - 0.86, 0.01, t1, o) for i in range(4)]; u += 0.52
        elif k == 1: bar(u, top - 0.05, u, top - 0.42, 0.028, t2, o); bar(u - 0.07, top - 0.03, u + 0.08, top - 0.03, 0.045, IRON if there else t1, o); bar(u + 0.02, top - 0.55, u + 0.02, top - 0.86, 0.03, t2, o); bar(u - 0.05, top - 0.55, u + 0.09, top - 0.55, 0.06, IRON if there else t1, o); u += 0.26
        elif k == 2: bar(u, top - 0.12, u + 0.55, top - 0.05, 0.12, t1, o); bar(u + 0.5, top - 0.12, u + 0.66, top - 0.08, 0.14, t2, o); bar(u, top - 0.45, u + 0.5, top - 0.4, 0.035, t1, o); bar(u + 0.02, top - 0.6, u + 0.52, top - 0.56, 0.07, t1, o); u += 0.78
        elif k == 3: hoop(m, at(u + 0.13, top - 0.13, o), n, 0.12, 0.012, BLACK if there else t2, 12); bar(u + 0.13, top - 0.45, u + 0.13, top - 0.85, 0.05, t1, o); bar(u + 0.08, top - 0.45, u + 0.2, top - 0.45, 0.07, RED if there else t2, o); u += 0.38
        else: [bar(u + i * 0.1, top, u + i * 0.1, top - 0.24 - i * 0.03, 0.018, t1, o) or bar(u + i * 0.1 - 0.02, top - 0.24 - i * 0.03, u + i * 0.1, top - 0.42 - i * 0.03, 0.02, RED if there else t2, o) or bar(u + i * 0.1 + 0.02, top - 0.24 - i * 0.03, u + i * 0.1 + 0.01, top - 0.42 - i * 0.03, 0.02, RED if there else t2, o) for i in range(3)]; u += 0.4


def extinguisher(b, x, y, z, face):
    m = b.on(x + face[0] * 0.4, y + face[1] * 0.4, z); c = (x + face[0] * 0.1, y + face[1] * 0.1, z + 0.95); m.lathe([(0.075, 0), (0.075, 0.42), (0.04, 0.49), (0.02, 0.5), (0, 0.5)], c, "paint#a3261f@0.2", 10); m.box((c[0] - 0.02, c[1] - 0.02, c[2] + 0.5), (c[0] + 0.02, c[1] + 0.02, c[2] + 0.58), BLACK); s = (-face[1], face[0]); m.tube((c[0], c[1], c[2] + 0.53), (c[0] + s[0] * 0.1, c[1] + s[1] * 0.1, c[2] + 0.2), 0.011, BLACK, 5)


def conduit(m, points, r=0.014, box=True):
    pipe(m, points, r, STEEL, 6, joints=False)
    if box: p = points[-1]; m.box((p[0] - 0.05, p[1] - 0.05, p[2] - 0.07), (p[0] + 0.05, p[1] + 0.05, p[2] + 0.07), GREY)


def chain(m, a, b, link=0.09, r=0.011, material=IRON):
    n = max(1, round(math.dist(a, b) / link)); d = unit(sub(b, a)); u = unit(cross(d, (0.3, 1, 0.1))); v = cross(d, u)
    for i in range(n):
        p, q = add(a, mul(sub(b, a), i / n)), add(a, mul(sub(b, a), (i + 1.15) / n)); w = u if i % 2 else v
        for s in (-1, 1): m.tube(add(p, mul(w, s * r * 1.8)), add(q, mul(w, s * r * 1.8)), r * 0.7, material, 4, caps=False)


def stencil(m, words, at, high, right, material="paint#d9cfb2@0.4", fit=3.0): m.text(words, at, high, material, 0.004, right=right, fit=fit)


def put(kit, name, x, y, w, d, z, h, storey, face=(0, -1), fill=None, material=None, build="woodDoor", kind="parapet", set_=None, supports=None, outside=False):
    """A solid standing at (x, y), `w` wide across its front, `d` deep, with its front looking along `face`."""
    p = kit.panel(name, kind, build, (x, y, z + h / 2), math.atan2(face[1], face[0]) + math.pi / 2, 0.0, (w, h, d), storey, set=set_, supports=supports); m = p.mesh(None, not outside)
    if fill: fill(m, w, d, h)
    else: m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), material, "z-")
    return p
