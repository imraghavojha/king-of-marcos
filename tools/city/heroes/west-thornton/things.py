"""Things that stand in the house, the garage and the attic. `F` is a Frame: people look along -v, backs stand at v."""
from plan import *
from hill import small

CARD = ("paint#b08a5b@0.35", "paint#a47d50@0.4", "paint#bb9768@0.35", "paint#c9c2b2@0.3")
SEPIA = ("canvas#a8906b@0.2", "canvas#9b8260@0.25", "canvas#8f8d86@0.2", "canvas#b09b78@0.2")
FRAMES = ("planks#3b2618@0.1", "planks#6b4426@0.12", "steel#8a7242@0.25", "paint#1f1c1a@0.1", "planks#8a6238@0.12", "paint#d8d0be@0.25")


def turned(x, y, angle): return Frame(x, y, angle)


# Walls of a room as frames: people stand at -v, the wall's face is v = 0.
def facing(x, y, way):
    """A frame on a wall at (x, y) whose room lies toward `way`: 'x+', 'x-', 'y+' or 'y-'."""
    return Frame(x, y, {"y-": 0.0, "x+": math.pi / 2, "y+": math.pi, "x-": -math.pi / 2}[way])


def planted(name, at, z, size, build="woodDoor", turn=0.0, set_=None, kind="parapet", low=-0.7, **more):
    """A solid thing out of doors. Its panel reaches down into the slope, because only what touches the lowest ground counts as standing."""
    top, foot = z + size[2], min(z, low); p = KIT.panel(name, kind, build, (*at, (top + foot) / 2), turn, 0.0, (size[0], top - foot, size[1]), 0, set=set_, **more)
    return p, p.mesh((*at, z))


def carton(m, F, u, v, z, w=0.33, d=0.42, h=0.27, seed=0, label=True):
    """An archive box with its lid, a hand hole and a label toward -v."""
    c = pick(CARD, "card", seed); F.box(m, (u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + h - 0.06), c, "z- z+"); F.box(m, (u - w / 2 - 0.008, v - d / 2 - 0.008, z + h - 0.07), (u + w / 2 + 0.008, v + d / 2 + 0.008, z + h), pick(CARD, "lid", seed), "z-"); q = lambda a, e, o: F(u + a, v - d / 2 - o, z + e)
    if label: m.face([q(-0.08, 0.05, 0.002), q(0.08, 0.05, 0.002), q(0.08, 0.13, 0.002), q(-0.08, 0.13, 0.002)], "paint#e8e2d2@0.1", F.way(0, -1)); m.face([q(-0.06, 0.09, 0.003), q(0.03, 0.09, 0.003), q(0.03, 0.105, 0.003), q(-0.06, 0.105, 0.003)], "paint#403a34@0.1", F.way(0, -1))
    m.face([q(-0.04, 0.15, 0.002), q(0.04, 0.15, 0.002), q(0.04, 0.175, 0.002), q(-0.04, 0.175, 0.002)], "paint#2b2118@0.1", F.way(0, -1))


def stack(name, F, u, v, z, storey, cols=2, high=3, seed=0, set_=None, supports=None):
    """Archive boxes standing on the floor, one thing for people and bullets."""
    w, h = 0.36 * cols, 0.27 * high
    def draw(m, a, d, t):
        G = Frame()
        for i in range(cols):
            for k in range(high - int(roll(name, i) * 2)): carton(m, G, -a / 2 + 0.18 + 0.36 * i + (roll(name, i, k) - 0.5) * 0.04, (roll(k, name, i) - 0.5) * 0.05, -t / 2 + 0.27 * k, seed=f"{seed}{i}{k}")
    return hill.solid(HALL, name, F, u, v, z, w, 0.44, h, storey, draw=draw, set_=set_, supports=supports)


def rack(name, F, u, v, z, w, high, storey, seed=0, full=0.85):
    """Steel shelving with its back at v, filled with archive boxes and old account books."""
    def draw(m, a, d, t):
        G, n = Frame(), max(2, round(high / 0.45)); steel = "steel#6d7478@0.35"
        for x in (-a / 2, 0, a / 2) if a > 1.6 else (-a / 2, a / 2):
            for y in (-d / 2 + 0.015, d / 2 - 0.015): m.box((x - 0.015, y - 0.015, -t / 2), (x + 0.015, y + 0.015, t / 2), steel, "z-")
        for i in range(n):
            zz = -t / 2 + 0.08 + i * (t - 0.1) / n; m.box((-a / 2, -d / 2, zz - 0.025), (a / 2, d / 2, zz), steel, "x- x+"); x = -a / 2 + 0.22; room = (t - 0.1) / n - 0.05
            while x < a / 2 - 0.15:
                k = roll(name, seed, i, round(x, 2))
                if k < full * 0.8: carton(m, G, x, (k - 0.4) * 0.06, zz, h=min(0.27, room), seed=k); x += 0.36
                elif k < full:
                    for j in range(4): e = 0.24 + 0.05 * roll(j, k); m.box((x - 0.15 + j * 0.075, -d / 2 + 0.05, zz), (x - 0.08 + j * 0.075, d / 2 - 0.08, zz + min(e, room)), pick(("canvas#4a2b28@0.35", "canvas#39443a@0.35", "canvas#5e5440@0.35", "canvas#2e3a47@0.35"), j, k), "z- y+")
                    x += 0.34
                else: x += 0.4
    return hill.solid(HALL, name, F, u, v - 0.24, z, w, 0.46, high, storey, "metalSheet", draw=draw)


def oval(q, cx, cy, rx, ry, o, n=10): return [q(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n), o) for i in range(n)]


def sitter(m, q, n, cx, foot, s, seed, small_=False):
    """One person in an old photograph. Where the face was, the backing board shows through a neat oval."""
    dark = pick(("canvas#3a3129@0.2", "canvas#4a4238@0.2", "canvas#57503f@0.2", "canvas#cfc3a6@0.15"), "coat", seed); hair = pick(("canvas#2b231c@0.2", "canvas#5a4a35@0.2", "canvas#8a8272@0.2"), "hair", seed)
    m.face([q(cx - 0.42 * s, foot, 0.004), q(cx + 0.42 * s, foot, 0.004), q(cx + 0.4 * s, foot + 0.34 * s, 0.004), q(cx + 0.14 * s, foot + 0.5 * s, 0.004), q(cx - 0.14 * s, foot + 0.5 * s, 0.004), q(cx - 0.4 * s, foot + 0.34 * s, 0.004)], dark, n)
    if not small_: m.face([q(cx - 0.08 * s, foot + 0.5 * s, 0.0045), q(cx, foot + 0.3 * s, 0.0045), q(cx + 0.08 * s, foot + 0.5 * s, 0.0045)], "canvas#d9cfb6@0.15", n)
    up = foot + 0.74 * s; k = roll("hat", seed); m.face(oval(q, cx, up + 0.03 * s, 0.2 * s, 0.26 * s, 0.005, 7 if small_ else 10), hair, n)
    if k < 0.3: m.face([q(cx - 0.3 * s, up + 0.14 * s, 0.0055), q(cx + 0.3 * s, up + 0.14 * s, 0.0055), q(cx + 0.18 * s, up + 0.36 * s, 0.0055), q(cx - 0.18 * s, up + 0.36 * s, 0.0055)], hair, n)
    m.face(oval(q, cx, up - 0.03 * s, 0.13 * s, 0.17 * s, 0.006, 6 if small_ else 10), "paint#c9b48c@0.1", n)


def photo(m, F, u, z, w, h, kind="one", seed=0, tilt=0.0):
    """A framed photograph on the wall at v = 0. `z` is its lower edge."""
    c, s = math.cos(tilt), math.sin(tilt); q = lambda a, e, o: F(u + (a - w / 2) * c - (e - h) * s, -0.004 - o, z + h + (e - h) * c + (a - w / 2) * s); n = F.way(0, -1); e = 0.028 + 0.02 * roll("fr", seed); wood = pick(FRAMES, "frame", seed); g = 0.024; oz = e * 0.45
    r0, r1, r2 = [[q(a, b, o) for a, b in ((k, k), (w - k, k), (w - k, h - k), (k, h - k))] for k, o in ((0, 0), (0.004, g), (e, oz * 0.3))]
    for i, d in enumerate(((0, 0, -1), F.way(1, 0), (0, 0, 1), F.way(-1, 0))): j = (i + 1) % 4; m.quad(r0[i], r0[j], r1[j], r1[i], wood, d); m.quad(r1[i], r1[j], r2[j], r2[i], wood, n)
    mat = 0.05 if min(w, h) > 0.32 else 0.02; W, H = w - 2 * e - 2 * mat, h - 2 * e - 2 * mat; f = lambda a, b, o: q(e + mat + a, e + mat + b, 0.0045 + o)
    m.face([q(e, e, 0.004), q(w - e, e, 0.004), q(w - e, h - e, 0.004), q(e, h - e, 0.004)], "paint#e2d9c4@0.2", n); m.face([f(0, 0, 0.001), f(W, 0, 0.001), f(W, H, 0.001), f(0, H, 0.001)], pick(SEPIA, "tone", seed), n)
    if kind == "one": sitter(m, f, n, W / 2, 0, min(W * 0.95, H * 0.85), seed)
    elif kind == "two": [sitter(m, f, n, W * x, 0, min(W * 0.52, H * 0.8), f"{seed}{x}") for x in (0.29, 0.71)]
    elif kind == "many":
        rows = 3 if H > 0.3 else 2; cols = max(4, round(W / 0.075)); t = H * 0.62 / rows
        for r in range(rows - 1, -1, -1):
            for i in range(cols - r % 2): sitter(m, f, n, W * (i + 0.5 + 0.5 * (r % 2)) / cols, H * 0.05 + r * t * 0.85, min(W / cols, t) * 1.12, f"{seed}{r}{i}", True)
    elif kind == "house":  # this house, before the metal roof
        m.face([f(0, 0, 0.002), f(W, 0, 0.002), f(W, H * 0.3, 0.002), f(0, H * 0.24, 0.002)], "canvas#6f6248@0.2", n); m.face([f(W * 0.12, H * 0.27, 0.003), f(W * 0.88, H * 0.27, 0.003), f(W * 0.88, H * 0.5, 0.003), f(W * 0.12, H * 0.5, 0.003)], "canvas#d8ccb0@0.2", n); m.face([f(W * 0.06, H * 0.5, 0.004), f(W * 0.94, H * 0.5, 0.004), f(W * 0.84, H * 0.8, 0.004), f(W * 0.16, H * 0.8, 0.004)], "canvas#4e4434@0.2", n); m.face([f(W * 0.36, H * 0.5, 0.005), f(W * 0.74, H * 0.5, 0.005), f(W * 0.55, H * 0.76, 0.005)], "canvas#cdbf9f@0.2", n)
        for x in (0.2, 0.4, 0.5, 0.6, 0.7, 0.8): m.face([f(W * (x - 0.02), H * 0.3, 0.0055), f(W * (x + 0.02), H * 0.3, 0.0055), f(W * (x + 0.02), H * 0.44, 0.0055), f(W * (x - 0.02), H * 0.44, 0.0055)], "canvas#3a3129@0.2", n)
    elif kind == "gone":  # taken down in a hurry: the backing board alone
        m.face([f(0, 0, 0.002), f(W, 0, 0.002), f(W, H, 0.002), f(0, H, 0.002)], "paint#b79f74@0.2", n)


def draped(m, w, d, h, cloth, humps):
    """A dust sheet over something long. `humps` are (place along 0..1, height 0..1)."""
    def top(t): return next(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) for a, b in zip(humps, humps[1:]) if t <= b[0] + 1e-9)
    n = 16; rows = []
    for j, (y, k) in enumerate(((-0.56, 0.0), (-0.52, 0.45), (-0.47, 0.86), (-0.3, 0.99), (0, 1.0), (0.3, 0.99), (0.47, 0.86), (0.52, 0.45), (0.56, 0.0))): rows.append([(w * (i / n - 0.5) * (1.03 if k < 0.5 else 1.0), d * (y + 0.018 * math.sin(i * 2.1 + j) * (1 - k)), max(0.01, h * top(i / n) * k)) for i in range(n + 1)])
    m.grid(rows, cloth, (0, 0, 1), smooth=True)
    for i, s in ((0, -1), (n, 1)): m.face([r[i] for r in rows], cloth, (s, 0, 0.2))


def bulb(x, y, z, drop=0.45, candela=260, circuit="room", colour="#ffc98a", shade=None, radius=6.5):
    """A bulb on a wire, or under a glass or tin shade."""
    m = ROOM.above(x, y, z - 1.45); m.tube((x, y, z - drop), (x, y, z), 0.006, "paint#1d1a18@0.2", 4, caps=False); m.lathe([(0.0, -0.09), (0.032, -0.05), (0.02, 0.0)], (x, y, z - drop), "paint#fff0cf@0!0.7", 6)
    if shade: m.lathe([(0.03, 0.03), (0.17, -0.05), (0.16, -0.06)], (x, y, z - drop), shade, 10)
    KIT.light((x, y, z - drop - 0.18), colour, candela, radius, circuit)


def glass_lamp(x, y, z, drop=0.55, candela=520, arms=0, circuit="room"):
    """A house lamp: a brass rose with one milk glass bowl or several tulips on arms."""
    m = ROOM.above(x, y, z - 1.45); brass = "steel#8a7242@0.25"; m.lathe([(0.0, -0.06), (0.09, 0.0)], (x, y, z - 0.002), brass, 8); m.tube((x, y, z - drop), (x, y, z), 0.011, brass, 5, caps=False); milk = "paint#fff1d6@0!0.55"
    if not arms: m.lathe([(0.0, -0.16), (0.14, -0.13), (0.2, -0.04), (0.17, 0.0), (0.05, 0.02)], (x, y, z - drop), milk, 12)
    for i in range(arms):
        t = 2 * math.pi * i / arms + 0.4; a, b, c = (x, y, z - drop), (x + 0.2 * math.cos(t), y + 0.2 * math.sin(t), z - drop - 0.07), (x + 0.33 * math.cos(t), y + 0.33 * math.sin(t), z - drop + 0.02); m.tube(a, b, 0.009, brass, 4, caps=False); m.tube(b, c, 0.009, brass, 4, caps=False); m.lathe([(0.02, 0.0), (0.055, 0.04), (0.05, 0.09), (0.075, 0.13)], c, milk, 8); m.lathe([(0.07, 0.13), (0.0, 0.03)], c, milk, 8)
    KIT.light((x, y, z - drop - 0.3), "#ffd9a8", candela, 7.5, circuit)


def fireplace(name, F, u, v, z, storey, w=1.5, tile="tileFloor#3f5a4c@0.15", fire=False):
    """A mantel against the chimney at v, a tiled surround, an iron grate that has been cold for years."""
    def draw(m, a, d, t):
        b = -t / 2; f = -d / 2; o = 0.36; wood = "planks#4f3423@0.15"
        for s in (-1, 1): x0, x1 = sorted((s * a / 2, s * (a / 2 - 0.2))); m.box((x0, f, b), (x1, d / 2, t / 2 - 0.12), wood, "z- y+"); m.box((x0 - 0.02, f - 0.02, b), (x1 + 0.02, f, b + 0.14), wood, "z- y+"); m.lathe([(0.05, 0.0), (0.035, 0.05), (0.045, 0.35), (0.035, 0.65), (0.055, 0.72)], (s * (a / 2 - 0.1), f - 0.03, b + 0.16), wood, 8); x0, x1 = sorted((s * (a / 2 - 0.2), s * o)); m.box((x0, f + 0.04, b), (x1, d / 2, t / 2 - 0.3), tile, "z- y+")
        m.box((-a / 2 + 0.2, f + 0.02, t / 2 - 0.3), (a / 2 - 0.2, d / 2, t / 2 - 0.12), wood, "y+"); m.box((-o, f + 0.04, b + 0.72), (o, d / 2, t / 2 - 0.3), tile, "y+"); m.upright([(-o, b), (o, b), (o, b + 0.72), (-o, b + 0.72)], d / 2 - 0.02, "paint#15110f@0.6", -1); m.box((-a / 2 - 0.1, f - 0.12, t / 2 - 0.06), (a / 2 + 0.1, d / 2, t / 2), wood, "y+"); m.box((-a / 2 - 0.05, f - 0.06, t / 2 - 0.12), (a / 2 + 0.05, d / 2, t / 2 - 0.06), wood, "y+ z+")
        m.box((-a / 2, f - 0.4, b), (a / 2, f, b + 0.02), tile, "z- y+")
        for k in range(7): x = -0.27 + 0.09 * k; m.box((x - 0.01, f + 0.06, b + 0.12), (x + 0.01, f + 0.08, b + 0.34), IRON, "z-")
        m.box((-0.3, f + 0.05, b + 0.1), (0.3, d / 2 - 0.04, b + 0.13), IRON)
    return hill.solid(HALL, name, F, u, v - 0.15, z, w, 0.3, 1.25, storey, "woodPost", draw=draw)


def trunk(name, F, u, v, z, storey, seed=0, w=0.95, supports=None):
    """A steamer trunk with a round lid, slats and a brass lock."""
    def draw(m, a, d, t):
        b = -t / 2; body = pick(("canvas#4b3a28@0.4", "canvas#2f3a35@0.4", "canvas#5a2f28@0.4"), "trunk", seed); slat = "planks#7b5734@0.35"; m.box((-a / 2, -d / 2, b), (a / 2, d / 2, b + t * 0.66), body, "z- z+"); arc = [(-d / 2 * math.cos(math.pi * i / 6), b + t * 0.66 + t * 0.34 * math.sin(math.pi * i / 6)) for i in range(7)]
        for p, q in zip(arc, arc[1:]): m.quad((-a / 2, p[0], p[1]), (a / 2, p[0], p[1]), (a / 2, q[0], q[1]), (-a / 2, q[0], q[1]), body, (0, p[0] + q[0], 0.3))
        for s in (-1, 1): m.face([(s * a / 2, p[0], p[1]) for p in arc], body, (s, 0, 0)); [m.beam((s * x, p[0], p[1] + 0.006), (s * x, q[0], q[1] + 0.006), 0.05, 0.012, slat, up=(1, 0, 0), caps=False) for x in (a / 2 - 0.03, a * 0.2) for p, q in zip(arc, arc[1:])]
        for zz in (b + 0.02, b + t * 0.33, b + t * 0.62): m.box((-a / 2 - 0.008, -d / 2 - 0.012, zz), (a / 2 + 0.008, d / 2, zz + 0.045), slat, "y+")
        m.box((-0.05, -d / 2 - 0.02, b + t * 0.56), (0.05, -d / 2 - 0.01, b + t * 0.72), "steel#8a7242@0.4", "y+")
    return hill.solid(HALL, name, F, u, v, z, w, 0.52, 0.62, storey, draw=draw, supports=supports)
