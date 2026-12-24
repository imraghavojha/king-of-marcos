# Rooms: furniture, lamps, signs. Runs inside model.py after the walls. The army's things are in occupied.py.
import random

rnd = random.Random(26)
DARK_, GREY_, WHITE_, OAKTOP = "paint#26272a@0.1", "paint#8b8f91@0.1", "paint#e9e7e0@0.05", "planks#a5835c@0.12"
ACC = {0: "paint#c08a2e@0.1", 1: "paint#6a1a22@0.08", 2: "paint#4e6b4a@0.08", 3: "paint#2f5673@0.08", 4: "planks#5d3c28@0.1"}  # one colour to a floor
PAD = {0: "canvas#b07a2c@0.15", 1: "canvas#6a2a30@0.12", 2: "canvas#5a7350@0.12", 3: "canvas#3d5f7c@0.12", 4: "canvas#3a2c26@0.12"}
HP = math.pi / 2
# What the glass front of the lobby shows from the street belongs to the outside mesh, so that it does not wait for the rooms.
for p in kit.panels:
    x, y, z = p.center
    if x > 18.6 and y > 1.6 and L[1] - 0.6 < z < L[3] and p.kind in ("floor", "partition", "column", "rail"): p.meshes = {(o, False, tag + "shell" if i else tag): m for (o, i, tag), m in p.meshes.items()}


def on(x, y, k): return b.on(x, y, L[k])
def wallq(k, x, y, face, u0, u1, z0, z1, mat, out=0.012):
    """A flat patch on a wall. (x, y) is a point on the wall's surface, u runs to the viewer's right."""
    m = on(x + face[0] * 0.4, y + face[1] * 0.4, k); r = (-face[1], face[0]); q = lambda u, z: (x + r[0] * u + face[0] * out, y + r[1] * u + face[1] * out, L[k] + z); m.face([q(u0, z0), q(u1, z0), q(u1, z1), q(u0, z1)], mat, (*face, 0)); return m
def words(k, x, y, face, u, z, text, high, mat, out=0.014, fit=9.0, font="sans"):
    m = on(x + face[0] * 0.4, y + face[1] * 0.4, k); r = (-face[1], face[0]); m.text(text, (x + r[0] * u + face[0] * out, y + r[1] * u + face[1] * out, L[k] + z), high, mat, 0.004, right=(r[0], r[1], 0), fit=fit, font=font)
def lights_(k, F, u0, u1, v, circuit=None, candela=1300, radius=10, light=True): strip(kit, b, F, u0, u1, v, top_(k), circuit or f"level{k + 1}", candela, radius, light=light)
def solid(name, x, y, k, w, d, hh, draw, turn=0.0, build="woodPost", z=None, F=E):
    c = F(x, y); zz = L[k] if z is None else z; p = kit.panel(name, "parapet", build, (*c, zz + hh / 2), F.angle + turn, 0, (w, hh, d), k); m = p.mesh((*c, zz), True); draw(m); return p


def round_table(F, m, u, v, z, r=0.9, top="planks#8a817a@0.1", seats=6):
    c = F(u, v, z); ring = [(c[0] + r * math.cos(i * math.pi / 6), c[1] + r * math.sin(i * math.pi / 6)) for i in range(12)]; m.face([(*p, z + 0.74) for p in ring], top, (0, 0, 1)); m.face([(*p, z + 0.70) for p in ring], top, (0, 0, -1))
    for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, z + 0.70), (*q, z + 0.70), (*q, z + 0.74), (*p, z + 0.74), GREY_, (p[0] + q[0] - 2 * c[0], p[1] + q[1] - 2 * c[1], 0))
    m.tube((c[0], c[1], z), (c[0], c[1], z + 0.7), 0.05, DARK_, 6, caps=False); m.lathe([(0.32, 0.0), (0.0, 0.05)], c, DARK_, 8)
    for i in range(seats): t = 2 * math.pi * i / seats + 0.3; chair(lab.Frame(c[0], c[1], 0), m, (r + 0.25) * math.cos(t), (r + 0.25) * math.sin(t), z, t - math.pi / 2 + (i * 7 % 3 - 1) * 0.2, "paint#50565c@0.1", PAD[min(4, max(0, next(i for i in range(5) if z < L[i] + 0.6))) if z < L[4] + 0.6 else 4])
left = random.Random(2026)
def papers(F, m, u, v, z, w, d, n=2, chance=1.0):
    """What people left on a table when term ended: loose sheets, a folder, a phone's worth of notes. Lies flat on z."""
    for i in range(n):
        if left.random() > chance: continue
        big = left.random() < 0.7; a, c = (0.105, 0.148) if big else (0.16, 0.12); t = left.uniform(-0.5, 0.5); x, y = u + (left.random() - 0.5) * (w - 0.4), v + (left.random() - 0.5) * max(d - 0.4, 0.05); mat = "paint#ebe7db@0.05" if big else left.choice(("canvas#b08a52@0.1", "paint#7a2a30@0.1", "paint#3d5a78@0.1"))
        for j in range(1 + (left.random() < 0.3)): o = j * 0.05; m.face([F(x + o + e * a * math.cos(t) - g * c * math.sin(t), y + o + e * a * math.sin(t) + g * c * math.cos(t), z + 0.003 + 0.002 * (i + j)) for e, g in ((-1, -1), (1, -1), (1, 1), (-1, 1))], mat, (0, 0, 1))
def tables(F, m, u, v, z, w=1.5, d=0.62, h=0.74, top="paint#756a63@0.05"):
    """A plain long table on two flat feet."""
    F.box(m, (u - w / 2, v - d / 2, z + h - 0.035), (u + w / 2, v + d / 2, z + h), top, "z-"); papers(F, m, u, v, z + h, w, d, 1, 0.45)
    for s in (-1, 1): c = u + s * (w / 2 - 0.16); F.box(m, (c - 0.012, v - 0.2, z + 0.03), (c + 0.012, v + 0.2, z + h - 0.035), GREY_, "z- z+ y- y+"); F.box(m, (c - 0.03, v - d / 2 + 0.03, z), (c + 0.03, v + d / 2 - 0.03, z + 0.03), GREY_, "z- y- y+")
def sofa(x, y, k, turn=0.0, w=1.9, cloth=None):
    C_ = cloth or PAD[k]
    def draw(m): m.box((-w / 2, -0.42, 0.12), (w / 2, 0.42, 0.45), C_, ""); m.box((-w / 2, 0.2, 0.45), (w / 2, 0.42, 0.8), C_, "z-"); [m.box((min(o * w / 2, o * (w / 2 - 0.1)), -0.42, 0.45), (max(o * w / 2, o * (w / 2 - 0.1)), 0.2, 0.6), C_, "z-") for o in (-1, 1)]; m.box((-w / 2 + 0.1, -0.32, 0), (w / 2 - 0.1, 0.32, 0.12), DARK_, "z- z+")
    solid(f"sofa.{k}.{x:.1f}.{y:.1f}", x, y, k, w, 0.8, 0.8, draw, turn)
def plant(x, y, k, high=1.5):
    def draw(m):
        m.box((-0.24, -0.24, 0), (0.24, 0.24, 0.5), "concrete#b9b3a5@0.15", "z-")
        for i in range(14): a, e = i * 2.4, 0.5 + (i * 5 % 7) * 0.13; r = high * 0.37; t_ = (r * math.cos(a) * math.cos(e), r * math.sin(a) * math.cos(e), 0.5 + (high - 0.5) * math.sin(e)); w_ = (-0.05 * math.sin(a), 0.05 * math.cos(a)); [m.face([(-w_[0], -w_[1], 0.5), (w_[0], w_[1], 0.5), t_], "canvas#4c6040@0.1", (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)]
    solid(f"plant.{k}.{x:.1f}.{y:.1f}", x, y, k, 0.5, 0.5, 1.2, draw)
def low_table(x, y, k, w=1.1, d=0.6, top=OAKTOP): m = on(x, y, k); z = L[k]; m.box((x - w / 2, y - d / 2, z + 0.36), (x + w / 2, y + d / 2, z + 0.4), top); [m.box((x + o * (w / 2 - 0.1) - 0.03, y - d / 2 + 0.06, z), (x + o * (w / 2 - 0.1) + 0.03, y + d / 2 - 0.06, z + 0.36), DARK_, "z- z+") for o in (-1, 1)]
def swivel(F, m, u, v, z, turn=0.0, pad="canvas#2b2d30@0.1"):
    """An office chair on a cross foot. It faces -v."""
    G = lab.Frame(*F(u, v), F.angle + turn); G.box(m, (-0.24, -0.24, z + 0.43), (0.24, 0.22, z + 0.51), pad, "z-"); q = lambda a, c, d: G(a, c, z + d)
    for o in (-1, 1): m.face([q(-0.21, 0.22 + 0.02 * o, 0.58), q(0.21, 0.22 + 0.02 * o, 0.58), q(0.19, 0.28 + 0.02 * o, 1.05), q(-0.19, 0.28 + 0.02 * o, 1.05)], pad, G.way(0, o))
    m.beam(q(0, 0.18, 0.45), q(0, 0.25, 0.62), 0.05, 0.02, DARK_, up=(*G.way(0, 1)[:2], 0), caps=False); m.tube(q(0, 0, 0.06), q(0, 0, 0.43), 0.03, DARK_, 3, caps=False)
    for a in (0.0, HP): c, s = math.cos(a), math.sin(a); m.face([q(-0.27 * c - 0.03 * s, -0.27 * s + 0.03 * c, 0.05), q(-0.27 * c + 0.03 * s, -0.27 * s - 0.03 * c, 0.05), q(0.27 * c + 0.03 * s, 0.27 * s - 0.03 * c, 0.05), q(0.27 * c - 0.03 * s, 0.27 * s + 0.03 * c, 0.05)], DARK_, (0, 0, 1))
def monitor(F, m, u, v, z, turn=0.0, w=0.52, on=False, foot=True):
    """A flat monitor on a stand; the picture looks to -v."""
    G = lab.Frame(*F(u, v), F.angle + turn); q = lambda a, c, d: G(a, c, z + d); B = "paint#17181a@0.1"
    G.box(m, (-w / 2, 0.0, z + 0.13), (w / 2, 0.03, z + 0.46), B, "z- y-"); m.face([q(-w / 2, 0, 0.13), q(w / 2, 0, 0.13), q(w / 2, 0, 0.46), q(-w / 2, 0, 0.46)], "paint#5f86a8@0!0.5" if on else "paint#0b0d10@0.05", G.way(0, -1))
    if foot: G.box(m, (-0.03, 0.03, z), (0.03, 0.05, z + 0.2), B, "z- z+ y-"); m.face([q(-0.12, -0.05, 0.008), q(0.12, -0.05, 0.008), q(0.12, 0.12, 0.008), q(-0.12, 0.12, 0.008)], B, (0, 0, 1))
def fire(k, x, y, face): c = (x + face[0] * 0.12, y + face[1] * 0.12, L[k]); m = on(c[0], c[1], k); m.lathe([(0.075, 0.6), (0.075, 1.0), (0.03, 1.08), (0.03, 1.16)], c, "paint#b3201c@0.1", 8); wallq(k, x, y, face, -0.12, 0.12, 1.4, 1.62, "paint#b3201c@0.05")
def bins(k, x, y, face):
    r = (-face[1], face[0])
    for i, c_ in enumerate(("paint#3f4245@0.2", "paint#2f5f86@0.2")): cx, cy_ = x + r[0] * (i * 0.5 - 0.25) + face[0] * 0.26, y + r[1] * (i * 0.5 - 0.25) + face[1] * 0.26; on(cx, cy_, k).box((cx - 0.21, cy_ - 0.21, L[k]), (cx + 0.21, cy_ + 0.21, L[k] + 0.9), c_, "z-")
def sign(k, x, y, face, text, u=0.0):
    """The room number beside a door."""
    wallq(k, x, y, face, u - 0.16, u + 0.16, 1.42, 1.64, ACC[k] if k < 4 else "paint#3b2b22@0.1"); words(k, x, y, face, u, 1.53, text, 0.085, "paint#eee8da@0.05", 0.016, 0.26)
def screen(k, x, y, face, w=1.9, h_=1.08, low=1.1, on_=True, mat="paint#2f4c66@0!0.35"):
    """A flat wall screen."""
    m = on(x + face[0] * 0.4, y + face[1] * 0.4, k); r = (-face[1], face[0]); q = lambda u, z, o: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, L[k] + z)
    a, c = q(-w / 2, low, 0.0), q(w / 2, low + h_, 0.06); m.box(tuple(min(i, j) for i, j in zip(a, c)), tuple(max(i, j) for i, j in zip(a, c)), "paint#141517@0.05"); m.face([q(-w / 2 + 0.03, low + 0.03, 0.062), q(w / 2 - 0.03, low + 0.03, 0.062), q(w / 2 - 0.03, low + h_ - 0.03, 0.062), q(-w / 2 + 0.03, low + h_ - 0.03, 0.062)], mat if on_ else "paint#0b0d10@0.05", (*face, 0))
    if on_: [m.face([q(-w / 2 + 0.15 + i * w * 0.11, low + 0.12, 0.065), q(-w / 2 + 0.15 + i * w * 0.11 + w * 0.07, low + 0.12, 0.065), q(-w / 2 + 0.15 + i * w * 0.11 + w * 0.07, low + 0.2 + h_ * (0.12 + 0.07 * i + 0.09 * (i % 3)), 0.065), q(-w / 2 + 0.15 + i * w * 0.11, low + 0.2 + h_ * (0.12 + 0.07 * i + 0.09 * (i % 3)), 0.065)], "paint#d9a441@0!0.5", (*face, 0)) for i in range(7)]


def classroom(box, k, face, rows=5, banks=2, seats=2, neat=0.88, circuit=None, door=None):
    """Long tables in rows, chairs in the colour of the floor, whiteboard, lectern, projector, two lines of light."""
    x0, y0, x1, y1 = box
    G, wide, deep = {"y-": (lab.Frame(x0, y0, 0), x1 - x0, y1 - y0), "y+": (lab.Frame(x1, y1, math.pi), x1 - x0, y1 - y0), "x-": (lab.Frame(x0, y1, -HP), y1 - y0, x1 - x0), "x+": (lab.Frame(x1, y0, HP), y1 - y0, x1 - x0)}[face]
    z = L[k]; mid_ = G(wide / 2, 0.6); m = b.on(*mid_, z)  # `door` is the stretch of the front wall that a doorway takes
    for u0, u1 in (((0.02, door[0]), (door[1], wide - 0.02)) if door else ((0.02, wide - 0.02),)): m.face([G(u0, 0.006, z + 0.15), G(u1, 0.006, z + 0.15), G(u1, 0.006, top_(k)), G(u0, 0.006, top_(k))], ACC[k], G.way(0, 1))
    whiteboard(G, m, door[1] + 0.4 if door else wide * 0.2, wide * (0.9 if door else 0.8), 0.0, z, 1)
    gap = 1.9; aisle = 1.3; side = 1.2; run_ = (wide - 2 * side - aisle * (banks - 1)) / banks; n = max(1, int(run_ / 1.55)); w = run_ / n
    for r in range(rows):
        v = 2.9 + r * gap
        if v > deep - 0.9: break
        for a in range(banks):
            for i in range(n):
                u = side + a * (run_ + aisle) + w * (i + 0.5); m = b.on(*G(u, v), z); tables(G, m, u, v, z, w - 0.04)
                for e in range(seats):
                    if rnd.random() < 0.12: continue
                    tidy = rnd.random() < neat; chair(G, m, u + (e - (seats - 1) / 2) * w / seats, v + (0.5 if tidy else 0.8), z, 0 if tidy else rnd.uniform(-0.7, 0.7), "paint#50565c@0.1", PAD[k])
    le = workbench(h, f"lectern.{k}.{mid_[0]:.0f}.{mid_[1]:.0f}", G, wide * 0.5 - 0.7, 0.8, wide * 0.5 + 0.7, 1.4, z, k, top=OAKTOP, h=0.98, body=DARK_); monitor(lab.Frame(), le.mesh(None, True), 0.3, 0.0, 0.49, math.pi)
    for i in (0.28, 0.74): lights_(k, G, 1.0, wide - 1.0, deep * i, circuit, 1300)
    c = G(wide / 2, 3.3); mm = b.above(*c, z + 1); mm.box((c[0] - 0.2, c[1] - 0.16, top_(k) - 0.42), (c[0] + 0.2, c[1] + 0.16, top_(k) - 0.25), WHITE_); mm.box((c[0] - 0.02, c[1] - 0.02, top_(k) - 0.25), (c[0] + 0.02, c[1] + 0.02, top_(k)), STEEL, "z- z+")


def desks(box, k, tag, circuit=None, step=(2.5, 3.0)):
    """An open office: pairs of desks behind low screens."""
    x0, y0, x1, y1 = box; z = L[k]; n = max(1, int((x1 - x0 - 1.4) / step[0])); r = max(1, int((y1 - y0 - 1.2) / step[1]))
    for i in range(n):
        for j in range(r):
            u, v = x0 + 0.9 + (x1 - x0 - 1.8) * (i + 0.5) / n, y0 + 0.8 + (y1 - y0 - 1.6) * (j + 0.5) / r; m = b.on(u, v, z); p = kit.panel(f"{tag}.screen{i}.{j}", "parapet", "drywall", (u, v, z + 0.65), 0, 0, (1.7, 1.3, 0.08), k); p.mesh(None, True).box((-0.85, -0.04, -0.65), (0.85, 0.04, 0.65), PAD[k], "z-")
            for o in (-1, 1):
                tables(E, m, u, v + o * 0.46, z, 1.6, 0.74); monitor(E, m, u - 0.2, v + o * 0.25, z + 0.74, 0 if o > 0 else math.pi, on=(i + j) % 4 == 0 and o > 0); swivel(E, m, u + 0.1, v + o * 1.05, z, rnd.uniform(-0.6, 0.6) + (0 if o > 0 else math.pi)); hh = rnd.uniform(0.04, 0.2); m.box((u + 0.42, min(v + o * 0.3, v + o * 0.56), z + 0.74), (u + 0.68, max(v + o * 0.3, v + o * 0.56), z + 0.74 + hh), rnd.choice(("paint#e6e2d6@0.1", "canvas#8b6b43@0.2", ACC[1])), "z-")
                m.box((u - 0.78, min(v + o * 0.2, v + o * 0.7), z), (u - 0.42, max(v + o * 0.2, v + o * 0.7), z + 0.6), GREY_, "z- z+")
    [lights_(k, E, x0 + 0.8, x1 - 0.8, y0 + (y1 - y0) * t, circuit) for t in ((0.5,) if y1 - y0 < 7 else (0.27, 0.75))]


def office(x0, y0, x1, y1, k, tag, window="y-", boss=False):
    """A room for one: desk across the light, a visitor's chair, shelves, a lamp left on now and then."""
    z = L[k]; c = ((x0 + x1) / 2, (y0 + y1) / 2); F, dw, dd = (lab.Frame(*c, 0 if window == "y+" else math.pi), x1 - x0, y1 - y0) if window[0] == "y" else (lab.Frame(*c, -HP if window == "x+" else HP), y1 - y0, x1 - x0); m = b.on(*c, z)
    w = min(2.0, dw - 1.6) if not boss else 2.3; workbench(h, f"{tag}.desk", F, -w / 2, -0.4, w / 2, 0.4, z, k, top=OAKTOP if k < 4 else "planks#6b4630@0.05", h=0.75, body="planks#6b4630@0.1" if boss or k == 4 else GREY_)
    monitor(F, m, -0.35, 0.05, z + 0.75, 0, on=rnd.random() < 0.3); swivel(F, m, 0, 0.85, z, rnd.uniform(-0.5, 0.5), "canvas#3a2c26@0.12" if k == 4 else "canvas#2b2d30@0.1"); [chair(F, m, u, -1.0, z, math.pi + rnd.uniform(-0.3, 0.3), "paint#50565c@0.1", PAD[k]) for u in ((-0.45, 0.45) if dw > 3 else (0,))]
    F.box(m, (w / 2 - 0.5, -0.28, z + 0.75), (w / 2 - 0.2, 0.1, z + 0.75 + rnd.uniform(0.05, 0.25)), rnd.choice(("paint#e6e2d6@0.1", "canvas#8b6b43@0.2")), "z-"); q = F(-w / 2 + 0.2, 0.1); m.lathe([(0.08, 0.0), (0.02, 0.03), (0.015, 0.3)], (*q, z + 0.75), "paint#b08a3e@0.1", 6); m.lathe([(0.12, 0.3), (0.07, 0.42)], (*q, z + 0.75), "paint#3f6a4c@0.05!0.15" if k == 4 else "paint#e8dcc0@0.05!0.2", 8)
    lights_(k, F, -min(1.4, dw / 2 - 0.4), min(1.4, dw / 2 - 0.4), 0.0, None, 900, 7)
SPINES = ["paint#5a1f26@0.15", "paint#2f4a3a@0.15", "paint#2c3e56@0.15", "paint#8a6a3a@0.15", "paint#3a3634@0.15", "paint#8c8474@0.15", "paint#6b4a30@0.15"]
def shelf(name, x0, y0, x1, y1, k, high=2.1, face=(0, 1), seed=1, mat="planks#7d5b3b@0.15"):
    """A bookcase; long sets stand together, so a row is a few broad runs of one colour."""
    w = x1 - x0 if face[1] else y1 - y0; d = y1 - y0 if face[1] else x1 - x0; r = random.Random(seed); F = lab.Frame((x0 + x1) / 2, (y0 + y1) / 2, math.atan2(-face[0], face[1])); z = L[k]; rows = max(2, int(high / 0.36)); p = kit.panel(name, "parapet", "woodDoor", ((x0 + x1) / 2, (y0 + y1) / 2, z + high / 2), F.angle, 0, (w, high, d), k); m = p.mesh(None, True); b0 = -high / 2; f = d / 2
    m.box((-w / 2, -f, b0), (w / 2, f - 0.03, high / 2), mat, "z-"); m.box((-w / 2, f - 0.03, b0), (w / 2, f, b0 + 0.08), mat, "z- y-"); gap = (high - 0.1) / rows
    for i in range(rows):
        zb = b0 + 0.08 + i * gap; m.upright([(-w / 2 + 0.03, zb), (w / 2 - 0.03, zb), (w / 2 - 0.03, zb + gap - 0.03), (-w / 2 + 0.03, zb + gap - 0.03)], f - 0.028, "paint#241d18@0.2", 1); m.quad((-w / 2, f - 0.03, zb + gap - 0.03), (w / 2, f - 0.03, zb + gap - 0.03), (w / 2, f, zb + gap - 0.03), (-w / 2, f, zb + gap - 0.03), mat, (0, 0, 1)); m.upright([(-w / 2, zb + gap - 0.03), (w / 2, zb + gap - 0.03), (w / 2, zb + gap), (-w / 2, zb + gap)], f, mat, 1); u = -w / 2 + 0.05
        while u < w / 2 - 0.12:
            wide = min(r.uniform(0.07, 0.24), w / 2 - 0.04 - u); tall = r.uniform(0.18, gap - 0.06)
            if r.random() < 0.9: m.upright([(u, zb), (u + wide - 0.006, zb), (u + wide - 0.006, zb + tall), (u, zb + tall)], f - 0.012, r.choice(SPINES), 1)
            u += wide
    return p
def meeting(x, y, k, w, d, n, turn=0.0, top=OAKTOP):
    """A table for a team, a chair to each place."""
    F = lab.Frame(x, y, turn); z = L[k]; m = b.on(x, y, z); F.box(m, (-w / 2, -d / 2, z + 0.7), (w / 2, d / 2, z + 0.745), top); [F.box(m, (o * w * 0.28 - 0.05, -d * 0.3, z + 0.02), (o * w * 0.28 + 0.05, d * 0.3, z + 0.7), DARK_, "z- z+") for o in (-1, 1)]; papers(F, m, 0, 0, z + 0.745, w, d, n)
    for i in range(n): u = -w / 2 + w * (i + 0.5) / n; [chair(F, m, u + rnd.uniform(-0.06, 0.06), o * (d / 2 + 0.32), z, (0 if o > 0 else math.pi) + rnd.uniform(-0.25, 0.25), "paint#50565c@0.1", PAD[k]) for o in (-1, 1)]
def counter(name, x0, y0, x1, y1, k, stuff=None, top="granite#4a4a4a@0.1", body=WHITE_, hh=0.92): return workbench(h, name, E, x0, y0, x1, y1, L[k], k, top=top, h=hh, body=body, stuff=stuff)
def vending(x, y, k, face_turn, col, i=0):
    def draw(m): m.box((-0.47, -0.4, 0), (0.47, 0.4, 1.9), col, "z-"); m.upright([(-0.4, 0.45), (0.2, 0.45), (0.2, 1.78), (-0.4, 1.78)], 0.405, "paint#dfe9ee@0!0.35", 1); [m.upright([(-0.35 + (j % 4) * 0.135 + a, 0.55 + (j // 4) * 0.3 + c) for a, c in ((0, 0), (0.09, 0), (0.09, 0.19), (0, 0.19))], 0.409, ("paint#c43a31@0.05", "paint#3b7f4c@0.05", "paint#d8b52f@0.05", "paint#2f5f86@0.05")[(j * 3 + i) % 4], 1) for j in range(16)]; m.box((0.26, 0.4, 0.9), (0.42, 0.42, 1.4), "paint#1a1b1d@0.1", "y-")
    solid(f"vend.{k}.{x:.1f}.{y:.1f}", x, y, k, 0.95, 0.8, 1.9, draw, face_turn, "metalSheet")
def lockers(name, x0, x1, y, k, out, high=1.8, mat="paint#8a6a2e@0.15"):
    def draw(m):
        w = x1 - x0; m.box((-w / 2, -0.24, 0), (w / 2, 0.24, high), mat, "z-"); n = round(w / 0.38)
        for i in range(1, n): u = -w / 2 + w * i / n; m.upright([(u - 0.006, 0.06), (u + 0.006, 0.06), (u + 0.006, high - 0.03), (u - 0.006, high - 0.03)], 0.243 * out, DARK_, out)
        m.upright([(-w / 2, high / 2 - 0.006), (w / 2, high / 2 - 0.006), (w / 2, high / 2 + 0.006), (-w / 2, high / 2 + 0.006)], 0.243 * out, DARK_, out); [m.upright([(-w / 2 + w * (i + 0.75) / n, v), (-w / 2 + w * (i + 0.9) / n, v), (-w / 2 + w * (i + 0.9) / n, v + 0.1), (-w / 2 + w * (i + 0.75) / n, v + 0.1)], 0.246 * out, STEEL, out) for i in range(n) for v in (0.4, high / 2 + 0.4)]
    solid(name, (x0 + x1) / 2, y, k, x1 - x0, 0.48, high, draw, 0, "metalSheet")
def rack(name, x, y, k, turn=0.0, w=2.2, d=0.55, high=2.1, seed=1):
    """Steel shelving with boxes."""
    def draw(m):
        r = random.Random(seed)
        for u in (-w / 2, w / 2 - 0.04): [m.box((u, v, 0), (u + 0.04, v + 0.04, high), GREY_, "z- z+") for v in (-d / 2, d / 2 - 0.04)]
        for j in range(4):
            z = 0.12 + j * (high - 0.25) / 3; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), GREY_, "x- x+"); u = -w / 2 + 0.1
            while u < w / 2 - 0.35:
                a = r.uniform(0.25, 0.5)
                if r.random() < 0.62: m.box((u, -d / 2 + 0.05, z + 0.03), (min(u + a, w / 2 - 0.06), d / 2 - 0.05, z + 0.03 + r.uniform(0.15, 0.4)), r.choice(("canvas#a5855a@0.2", "canvas#8b6b43@0.2", "paint#d9d4c4@0.15", "paint#4a5a66@0.2")), "z-")
                u += a + 0.06
    solid(name, x, y, k, w, d, high, draw, turn, "metalSheet")


def copier(m): m.box((-0.6, -0.35, 0), (0.6, 0.35, 0.95), WHITE_, "z-"); m.box((-0.58, -0.33, 0.97), (0.3, 0.33, 1.08), "paint#4a4e52@0.1"); m.box((0.6, -0.25, 0.55), (0.95, 0.25, 0.6), "paint#4a4e52@0.1"); m.box((0.32, 0.1, 0.96), (0.56, 0.33, 1.05), "paint#6fa7c0@0!0.3")
def nook(k): solid(f"copier.n{k}", 31.85, -14.5, k, 1.2, 0.7, 1.05, copier, HP, "metalSheet"); counter(f"nook.{k}", 27.4, -15.95, 29.0, -15.45, k, lambda m, w, d, t: m.box((-0.6, -0.2, t), (-0.2, 0.2, t + 0.28), DARK_, "z-")); lights_(k, E, 28, 31.5, -14.5, None, 800, 7)


# ---- Every floor: level number by the atrium, names of the rooms, lines of light, bins, extinguishers.
FLOOR = {1: "ENTRANCE", 2: "TEAM ROOMS", 3: "CLASSROOMS", 4: "FACULTY"}
for k in (1, 2, 3, 4):
    wx = ZW + 0.09; wallq(k, wx, 4.25, (1, 0), -1.55, 1.55, 0.12, top_(k) - L[k] - 0.02, ACC[k], 0.008); words(k, wx, 4.25, (1, 0), 0, 2.2, str(k + 1), 1.9, "paint#ece6d8@0.05", 0.012, 2.6); words(k, wx, 4.25, (1, 0), 0, 0.75, FLOOR[k], 0.24, "paint#ece6d8@0.05", 0.012, 2.8)
    for x0, x1 in ((-9.4, -5.2), (-3.0, 1.2), (4.6, 8.8), (12.0, 15.4)):
        lights_(k, E, x0, x1, 7.3, None, 1000, 8.5, light=x0 in (-9.4, 4.6)); lights_(k, E, x0, x1, -5.3, None, 1000, 8.5, light=x0 in (-3.0, 12.0))
    F_ = lab.Frame(25.8, 0, HP); lights_(k, F_, -20.5, -16.5, 0, None, 900, 8.5); lights_(k, F_, -12.5, -8.5, 0, None, 900, 8.5)
    lights_(k, E, -6.5, -2.5, -7.3, None, 900, 8.5, light=k == 1); lights_(k, E, 8.0, 12.0, -7.3, None, 900, 8.5); lights_(k, E, -28.0, -23.0, -7.4, None, 800, 8.5) if k < 3 else None; lights_(k, E, -17.0, -13.5, 1.2, None, 900, 8.5); lights_(k, E, -28.5, -24.0, 1.2, None, 900, 8.5) if k < 3 else None
    fire(k, 9.6 if k > 2 else 12.0 - 0.9, GN - 0.09, (0, -1)); fire(k, 8.0, GS + 0.09, (0, 1)); bins(k, 2.8, GS + 0.09, (0, 1)); b.clock(ZW + 0.09, -0.9, L[k], (1, 0), 3.0, 0.22)
    b.cork(-2.8, GS + 0.09, L[k], (0, 1), 2.4, 1.1, seed=k); b.poster(0.2, GS + 0.09, L[k], (0, 1), (("CASE CUP", "FEBRUARY 6") if k == 1 else ("INTERNSHIPS", "SPRING 2027") if k == 2 else ("TAX CLINIC", "FREE") if k == 3 else ("RESEARCH", "SEMINAR")), ("MCCOY HALL", "ATRIUM", "BRING A TEAM OF FOUR") if k == 1 else ("BY JAN 22",))
    if k < 3: b.poster(10.4, GS + 0.09, L[k], (0, 1), ("CLOSED",), ("UNTIL JAN 4",) if k != 1 else ("UNTIL JAN 4", "DOCK IS OPEN"), field="paint#efe9da@0.05")
    # Lift doors: two cars, steel, a lamp over each.
    f_ = (1, 0); lx = 21.4 + 0.09
    for i, y in enumerate((-5.0, -2.6)):
        wallq(k, 19.1 - 0.09, y, (-1, 0), -0.62, 0.62, 0.0, 2.3, "steel#6b6f72@0.1", 0.01); wallq(k, 19.1 - 0.09, y, (-1, 0), -0.52, -0.01, 0.02, 2.2, "steel#aeb2b4@0.1", 0.02); wallq(k, 19.1 - 0.09, y, (-1, 0), 0.01, 0.52, 0.02, 2.2, "steel#aeb2b4@0.1", 0.02); wallq(k, 19.1 - 0.09, y, (-1, 0), -0.12, 0.12, 2.4, 2.5, "paint#e8c37a@0!0.8", 0.02)
    wallq(k, 19.1 - 0.09, -3.8, (-1, 0), -0.08, 0.08, 1.0, 1.3, "steel#8d9193@0.1", 0.02)
    # Stairs: a cold lamp on each landing, the number of the floor beside the door.
    kit.light((C1[0], C1[1] - 1.0, L[k] + 3.4), "#e8efff", 650, 8, "stairs"); kit.light((*S2(0, 1.0), L[k] + 3.4), "#e8efff", 650, 8, "stairs")
    if k < 4: kit.light((C3[0], C3[1] - 1.2, L[k] + 3.4), "#e8efff", 650, 8, "stairs")
for z in (L[0] + 3.2,): kit.light((C1[0], C1[1] - 1.0, z), "#e8efff", 650, 8, "stairs"); kit.light((C3[0], C3[1] - 1.2, z), "#e8efff", 650, 8, "stairs"); kit.light((C5[0], C5[1] - 3.2, 1.6), "#e8efff", 650, 8, "stairs")

# ---- Level 2: the atrium floor.
k, Z = 1, L[1]
for x0, y0, x1, y1 in ((-9.4, -3.2, 15.4, -3.0), (-9.4, 5.0, 15.4, 5.2), (-9.4, -3.0, -9.2, 5.0), (15.2, -3.0, 15.4, 5.0)):  # a dark line in the pale stone
    n = max(1, round(max(x1 - x0, y1 - y0) / 5)); wx = x1 - x0 > y1 - y0
    for i in range(n): c = (x0 + (x1 - x0) * i / n, y0, x0 + (x1 - x0) * (i + 1) / n, y1) if wx else (x0, y0 + (y1 - y0) * i / n, x1, y0 + (y1 - y0) * (i + 1) / n); on((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, 1).face([(c[0], c[1], Z + 0.004), (c[2], c[1], Z + 0.004), (c[2], c[3], Z + 0.004), (c[0], c[3], Z + 0.004)], "granite#6b5a4a@0.05", (0, 0, 1))
for x, y, t in ((-6.6, -1.6, 0.0), (-6.6, 1.2, math.pi), (-8.6, -0.2, -HP), (6.0, 3.6, math.pi), (6.0, 0.8, 0.0)): sofa(x, y, 1, t + math.pi)
low_table(-6.6, -0.2, 1); low_table(6.0, 2.2, 1)
for x, y in ((-8.9, 4.4), (-8.9, -2.6), (14.6, 4.4), (14.6, -2.6), (0.9, 4.2)): plant(x, y, 1, 2.4)
for x, y in ((0.0, -1.4), (0.8, 1.6), (13.0, 1.2)): round_table(E, on(x, y, 1), x, y, Z, 0.55, WHITE_, 4)
def tree(m):  # a fir for the holidays, hung with paper coins
    for i in range(7): z0 = 0.5 + i * 0.42; r = 1.05 - i * 0.14; m.lathe([(r, z0), (r * 0.35, z0 + 0.62)], (0, 0, 0), "canvas#2f5136@0.2", 12); [m.face([(r * 0.95 * math.cos(a) + 0.055 * math.cos(q) * -math.sin(a), r * 0.95 * math.sin(a) + 0.055 * math.cos(q) * math.cos(a), z0 + 0.02 + 0.055 * math.sin(q)) for q in [HP * w for w in range(4)]], "paint#e0b64e@0!0.45", (math.cos(a), math.sin(a), 0)) for a in [t * 0.9 + i for t in range(7 - i // 2)]]
    m.tube((0, 0, 0), (0, 0, 0.6), 0.08, "planks#5a3a24@0.2", 6, caps=False); m.lathe([(0.45, 0), (0.4, 0.3), (0, 0.3)], (0, 0, 0), "paint#6a1a22@0.1", 10); m.box((-0.1, -0.1, 3.5), (0.1, 0.1, 3.75), "paint#f3dc9a@0!0.8")
solid("tree", -2.6, 2.6, 1, 1.7, 1.7, 3.6, tree)
for i, (p_x, st_) in enumerate(((-8.0, 3), (-4.6, 5), (-1.2, 4), (2.2, 6), (5.6, 4), (9.0, 5), (12.4, 3))):  # thin gold discs on wires under the skylight: our own piece
    pan = min((q for q in kit.panels if q.name.startswith("barrel.2.") or q.name.startswith("barrel.3.")), key=lambda q: abs(q.center[0] - p_x)); m = pan.mesh((p_x, 1.0, 0), True)
    for j in range(st_):
        dx, dy = 1.1 * math.cos(j * 2.4 + i), 1.5 * math.sin(j * 2.4 + i); zz = 21.6 - j * 1.05 - (i % 3) * 0.7; a = j * 1.1 + i; m.beam((dx, dy, 24.4), (dx, dy, zz + 0.3), 0.006, 0.006, STEEL, up=(1, 0, 0), caps=False); ring_o = [(dx + 0.32 * math.cos(t) * math.cos(a), dy + 0.32 * math.cos(t) * math.sin(a), zz + 0.32 * math.sin(t)) for t in [math.pi * w / 5 for w in range(10)]]; [m.face(ring_o, "paint#c9a03e@0.05!0.06", (-o * math.sin(a), o * math.cos(a), 0)) for o in (1, -1)]
for x in (-7.0, -1.0, 5.0, 11.5): kit.light((x, 1.0, 9.0), "#ffefd2", 1500, 13, "atrium"); kit.light((x, 1.0, 18.0), "#ffefd2", 1300, 12, "atrium")
# ---- The lobby: the givers' wall, cups, a desk, the coffee counter in the curve.
gx = ZE + 0.09
wallq(1, gx, 11.0, (1, 0), -2.6, 2.6, 0.12, 3.3, "planks#5d4030@0.08", 0.01); words(1, gx, 11.0, (1, 0), 0, 2.85, "THE GIVERS OF THIS HOUSE", 0.2, "paint#c9a45a@0.1", 0.02, 4.6, "serif")
for c, (t, n) in enumerate((("FOUNDERS", 2), ("BUILDERS", 3), ("PARTNERS", 4), ("FRIENDS", 5))):
    u0 = -2.35 + c * 1.2; words(1, gx, 11.0, (1, 0), u0 + 0.52, 2.48, t, 0.09, "paint#c9a45a@0.1", 0.02, 1.0)
    for i in range(n * 2):
        z_ = 2.22 - (i // (1 if n < 3 else 2)) * (0.42 if n < 3 else 0.3); w_ = 1.04 if n < 3 else 0.5; a = u0 + (0 if n < 3 else (i % 2) * 0.54)
        if z_ < 0.5: continue
        wallq(1, gx, 11.0, (1, 0), a, a + w_, z_ - (0.34 if n < 3 else 0.24), z_, "paint#a9813f@0.1", 0.018); [wallq(1, gx, 11.0, (1, 0), a + 0.06, a + w_ * (0.86 - 0.12 * q), z_ - 0.09 - q * 0.06, z_ - 0.075 - q * 0.06, "paint#4a3520@0.1", 0.021) for q in range(2)]
for x in (21.4, 24.2):  # cups behind glass
    def case(m, x=x):
        m.box((-1.1, -0.28, 0), (1.1, 0.28, 0.5), "planks#5d4030@0.1", "z-"); m.box((-1.1, -0.28, 2.05), (1.1, 0.28, 2.2), "planks#5d4030@0.1"); [m.box((u - 0.02, v - 0.02, 0.5), (u + 0.02, v + 0.02, 2.05), "paint#b08a3e@0.1", "z- z+") for u in (-1.08, 1.08) for v in (-0.26, 0.26)]; m.box((-1.06, -0.24, 1.2), (1.06, 0.24, 1.225), "paint#dfe6e4@0.05"); m.box((-1.0, -0.2, 2.03), (1.0, 0.2, 2.045), "paint#fff0cf@0!0.8", "z+")
        for j in range(8): u = -0.84 + (j % 4) * 0.56; zz = 0.5 if j < 4 else 1.225; s_ = 0.8 + (j * 5 % 4) * 0.14; m.box((u - 0.09, -0.09, zz), (u + 0.09, 0.09, zz + 0.07), DARK_, "z-"); m.lathe([(0.05 * s_, 0.07), (0.018 * s_, 0.12 * s_ + 0.07), (0.085 * s_, 0.22 * s_ + 0.07), (0.1 * s_, 0.42 * s_ + 0.05), (0.08 * s_, 0.4 * s_ + 0.05)], (u, 0, zz), ("paint#d2a945@0.05", "paint#c4c8ca@0.05", "paint#b0733c@0.05")[(j + int(x)) % 3], 7)
    solid(f"cups.{x:.0f}", x, 3.0, 1, 2.2, 0.56, 2.2, case, 0, "glass"); kit.light((x, 3.6, Z + 2.4), "#ffe6b8", 260, 4, "lobby")
counter("lobby.desk", 23.6, 7.0, 27.6, 7.9, 1, lambda m, w, d, t: (monitor(E, m, -0.9, 0.0, t, math.pi, on=True), m.box((0.6, -0.2, t), (0.95, 0.1, t + 0.05), "paint#e6e2d6@0.1", "z-"), m.lathe([(0.05, 0), (0.06, 0.12), (0.03, 0.16)], (1.5, 0, t), "paint#6a1a22@0.1", 7)), top="granite#4a4a4a@0.1", body="planks#7b583c@0.1", hh=1.08); swivel(E, on(25.4, 6.3, 1), 25.4, 6.3, Z, math.pi + 0.3); swivel(E, on(26.8, 6.2, 1), 26.8, 6.2, Z, math.pi - 0.5)
def board_(m):
    m.box((-0.75, -0.07, 0), (0.75, 0.07, 2.1), "paint#5a1f26@0.1", "z-")
    for o in (1,): r = (-o, 0, 0); m.text("MCCOY HALL", (0, 0.072 * o, 1.85), 0.14, "paint#eee8da@0.05", 0.003 * o, right=r, fit=1.3, font="serif"); [m.text(t, (0, 0.072 * o, 1.52 - i * 0.24), 0.075, "paint#eee8da@0.05", 0.003 * o, right=r, fit=1.35) for i, t in enumerate(("1 COMMON ROOM", "2 TRADING ROOM", "3 TEAM ROOMS", "4 HALL 2", "5 FACULTY"))]
solid("directory", 22.0, 6.4, 1, 1.5, 0.14, 2.1, board_, -0.35, "metalSheet")
sofa(31.4, 11.6, 1, math.pi, 2.2); sofa(31.4, 8.8, 1, 0, 2.2); low_table(31.4, 10.2, 1, 1.2, 0.7); plant(33.0, 12.8, 1, 2.0); plant(20.0, 12.9, 1, 2.0);
for x, y in ((23.0, 9.8), (30.4, 9.8), (26.6, 11.8), (26.6, 6.6)):  # four big plain drums of light, hung in the high lobby
    m = b.above(x, y, L[2] + 0.5); zz = L[3] - 0.3; m.tube((x, y, zz - 1.4), (x, y, zz), 0.012, STEEL, 4, caps=False); m.lathe([(0.75, zz - 1.8), (0.75, zz - 1.35)], (x, y, 0), "paint#f3e3c2@0.05!0.35", 18); m.face([(x + 0.74 * math.cos(-j * math.pi / 9), y + 0.74 * math.sin(-j * math.pi / 9), zz - 1.78) for j in range(18)], "paint#fff1d4@0!0.8", (0, 0, -1)); m.face([(x + 0.74 * math.cos(j * math.pi / 9), y + 0.74 * math.sin(j * math.pi / 9), zz - 1.36) for j in range(18)], "paint#e9dcc0@0.05", (0, 0, 1)); kit.light((x, y, zz - 2.2), "#ffe9c4", 2100, 13, "lobby")
def bar(m, w, d, t):  # till, glass box of cakes, cups
    m.box((-0.2, -0.15, t), (0.15, 0.2, t + 0.05), DARK_, "z-"); m.box((-0.16, 0.05, t + 0.05), (0.12, 0.09, t + 0.33), DARK_, "z-"); m.box((1.0, -0.25, t), (2.2, 0.3, t + 0.03), DARK_, "z-"); m.box((1.0, -0.25, t + 0.38), (2.2, 0.3, t + 0.41), "paint#c9ccce@0.05"); [m.box((u - 0.012, v - 0.012, t + 0.03), (u + 0.012, v + 0.012, t + 0.38), STEEL, "z- z+") for u in (1.02, 2.18) for v in (-0.23, 0.28)]
    [m.lathe([(0.06, 0), (0.07, 0.05), (0.02, 0.08)], (1.16 + i * 0.16, 0.02 + (i % 2) * 0.12, t + 0.03), ("canvas#a5733a@0.2", "canvas#5a3622@0.2", "canvas#c79a5a@0.2")[i % 3], 7) for i in range(7)]; [m.lathe([(0.04, 0), (0.045, 0.1)], (-1.6 + i * 0.12, 0.1, t), WHITE_, 7) for i in range(5)]
def brew(m, w, d, t):  # the machine, grinders, sink
    m.box((-1.2, -0.3, t + 0.08), (-0.2, 0.25, t + 0.52), "steel#b9bcbe@0.1"); m.box((-1.1, -0.2, t), (-0.3, 0.2, t + 0.08), DARK_, "z- z+"); [m.box((-1.05 + i * 0.38, 0.25, t + 0.24), (-0.95 + i * 0.38, 0.4, t + 0.28), DARK_) for i in range(3)]; [m.lathe([(0.08, 0), (0.08, 0.3), (0.05, 0.32), (0.12, 0.52), (0.0, 0.52)], (0.2 + i * 0.35, 0, t), DARK_, 8) for i in range(2)]; m.box((1.2, -0.2, t + 0.001), (1.7, 0.2, t + 0.006), "steel#7e8284@0.1", "z-"); m.tube((1.45, -0.22, t), (1.45, -0.22, t + 0.3), 0.015, STEEL, 6)
counter("coffee.bar", 28.6, -1.6, 33.6, -0.8, 1, bar, "planks#7b583c@0.08", "paint#4a2a22@0.1", 1.05); counter("coffee.back", 28.8, -4.6, 32.4, -3.9, 1, brew, "granite#4a4a4a@0.1", "paint#4a2a22@0.1")
cy_ = -4.75 + 0.09; wallq(1, 30.6, cy_, (0, 1), -1.9, 1.9, 1.75, 3.25, "paint#23211f@0.1"); words(1, 30.6, cy_, (0, 1), 0, 3.0, "BREAK EVEN COFFEE", 0.24, "paint#e9dcc0@0.05", 0.02, 3.4)
for i, (t, p_) in enumerate((("DRIP", "2.00"), ("LATTE", "3.75"), ("MOCHA", "4.25"), ("KOLACHE", "2.50"))): words(1, 30.6, cy_, (0, 1), -1.0 + (i % 2) * 1.8, 2.55 - (i // 2) * 0.35, f"{t} {p_}", 0.13, "paint#d9b26a@0.05", 0.02, 1.6)
for i, a in enumerate((0.42, 0.24, 0.06, -0.12)): x, y = ray(a, CR - 1.75); round_table(E, on(x, y, 1), x, y, Z, 0.5, OAKTOP, 3)
for x in (29.4, 31.2, 33.0): m = b.above(x, -1.2, Z + 1); m.tube((x, -1.2, top_(1) - 1.3), (x, -1.2, top_(1)), 0.008, DARK_, 4, caps=False); m.lathe([(0.16, -1.55), (0.05, -1.3)], (x, -1.2, top_(1)), "paint#c08a2e@0.1", 10); m.lathe([(0.05, -1.56), (0.0, -1.6)], (x, -1.2, top_(1)), "paint#ffe2ae@0!1.2", 6)
kit.light((31.2, -1.2, Z + 2.2), "#ffd9a0", 900, 8, "lobby"); kit.light((35.6, 2.6, Z + 3.0), "#ffe9c4", 900, 9, "lobby"); lights_(1, E, 34.0, 36.6, 3.0, "lobby", 0, 1, False); lights_(1, E, 20.2, 24.2, 1.0, "lobby", 1000, 9)

# ---- The trading room, two storeys high: rows of desks before a wall of screens, a band of running prices round it.
T = lab.Frame(0, 0, -HP); TICK = ("SPRG 12.40 UP 0.18   RIVR 88.02 OFF 1.15   WELL 7.75 UP 0.05   LIME 31.10 OFF 0.40", "KING 100.00 UP 100.00   KING 100.00 UP 100.00   KING 100.00")
for i, x in enumerate((-1.6, 1.2, 4.0, 6.8)):
    for j, y in enumerate((12.0, 15.2)):
        def stuff(m, w, d, t, i=i, j=j):
            for q in range(3):
                u = -w / 2 + w * (q + 0.5) / 3
                for lift in (0.0, 0.345):
                    lit = (i * 5 + j * 3 + q) % 3 != 0 or lift > 0; monitor(E, m, u, -0.12, t + lift, 0, 0.6, lit, not lift); e = (i * 7 + j * 5 + q * 3 + int(lift * 9)) % 5
                    if lit: m.upright([(u - 0.27, t + lift + 0.17 + e * 0.03), (u - 0.1, t + lift + 0.22 + (e * 3 % 5) * 0.03), (u + 0.27, t + lift + 0.2 + (4 - e) * 0.045), (u + 0.27, t + lift + 0.17)], -0.124, ("paint#d9a441@0!0.6", "paint#4fae72@0!0.5", "paint#c4513f@0!0.5")[e % 3], -1)
                m.box((u - 0.22, 0.12, t), (u + 0.22, 0.27, t + 0.02), DARK_, "z-")
        workbench(h, f"tdesk.{i}.{j}", T, -y - 1.35, x - 0.4, -y + 1.35, x + 0.4, Z, 1, top="paint#3a3c40@0.1", h=0.75, body="paint#55585c@0.1", stuff=stuff); m = on(x + 0.9, y, 1); [swivel(T, m, -y - 1.35 + 2.7 * (q + 0.5) / 3, x + 0.85 + rnd.uniform(-0.1, 0.25), Z, rnd.uniform(-0.6, 0.6)) for q in range(3)]
sx_ = -8.7 + 0.09
for r in range(2):
    for c in range(4): screen(1, sx_, 11.1 + c * 1.25, (1, 0), 1.22, 0.7, 2.95 + r * 0.72, mat=("paint#244a3a@0!0.35", "paint#2f4c66@0!0.35", "paint#5a2a26@0!0.35")[(r + c) % 3])
wallq(1, sx_, 13.7, (1, 0), -3.4, 3.4, 5.05, 5.75, "paint#0e0f10@0.05", 0.03); words(1, sx_, 13.7, (1, 0), 0, 5.4, "RIVR 88.02 OFF 1.15  WELL 7.75 UP 0.05  KING 100.00 UP 100.00", 0.36, "paint#ff9d2e@0!1.1", 0.035, 6.5)
rails_ = sorted((q for q in kit.panels if q.name.startswith("trade.") and q.kind == "rail"), key=lambda q: q.center[0]); lip = [f for f in b.floors if abs(f[4] - L[2]) < 0.01 and f[1] < 10.7 < f[3] + 0.2 and f[0] < 10.4 and f[2] > -8.6]
def lipm(x): return min(lip, key=lambda f: max(f[0] - x, 0, x - f[2]))[5].mesh((0, 0, 0), True)
for i in range(4): x0, x1 = -8.6 + 19.0 * i / 4, -8.6 + 19.0 * (i + 1) / 4; lipm((x0 + x1) / 2).box((x0, 10.8, L[2] - 0.62), (x1, 10.9, L[2] + 0.02), "paint#0e0f10@0.05", "y-")
for i, (t, x, fit_) in enumerate(((TICK[0], -3.6, 9.4), (TICK[1], 5.9, 8.4))): lipm(x).text(t, (x, 10.903, L[2] - 0.31), 0.34, "paint#ff9d2e@0!1.1" if i == 0 else "paint#ffd23c@0!1.2", 0.004, right=(-1, 0, 0), fit=fit_)
for i, (t, hr) in enumerate((("SAN MARCOS", 0), ("NEW YORK", 1), ("LONDON", 6), ("TOKYO", 15))): y = 11.9 + i * 1.15; b.clock(10.51, y, Z, (-1, 0), 4.6, 0.32); words(1, 10.51, y, (-1, 0), 0, 4.08, t, 0.11, DARK_, 0.012, 0.95)
wallq(1, 10.51, 13.6, (-1, 0), -2.6, 2.6, 0.95, 2.2, "steel#b5b8ba@0.1"); wallq(1, 10.51, 13.6, (-1, 0), -2.56, 2.56, 0.99, 2.16, "paint#eef0ee@0.05", 0.02)
for x in (-6.0, -1.0, 4.0, 8.6): F_ = lab.Frame(x, 0, HP); strip(kit, b, F_, 11.2, 16.8, 0, L[3] - 0.3, "trading", 1700, 12, hang=1.2)
lights_(1, E, -7.6, -3.0, 9.5, "trading", 900, 8); lights_(1, E, 1.6, 6.2, 9.5, "trading", 900, 8); words(1, 1.0, GN - 0.09, (0, -1), 0, 3.45, "TRADING ROOM", 0.42, "paint#6b5031@0.1", 0.02, 5.0); bins(1, 9.6, YF - 0.42, (0, -1))

# ---- Lecture hall 1: twelve rows of folding seats and a long desk to each row.
def hallseat(G, m, u, v, z, up):
    """A folding seat; it faces -v. Only the faces somebody can see."""
    q = lambda a, c, d: G(u + a, v + c, z + d); s = 0.24
    m.face([q(-s, 0.1, 0.3), q(s, 0.1, 0.3), q(s, 0.14, 0.92), q(-s, 0.14, 0.92)], SEATF, G.way(0, -1)); m.face([q(-s, 0.18, 0.02), q(s, 0.18, 0.02), q(s, 0.18, 0.92), q(-s, 0.18, 0.92)], SEATB, G.way(0, 1)); m.face([q(-s, 0.14, 0.92), q(s, 0.14, 0.92), q(s, 0.18, 0.92), q(-s, 0.18, 0.92)], SEATF, (0, 0, 1))
    if up: m.face([q(-s, 0.02, 0.4), q(s, 0.02, 0.4), q(s, 0.05, 0.84), q(-s, 0.05, 0.84)], SEATF, G.way(0, -1)); m.face([q(-s, 0.05, 0.84), q(s, 0.05, 0.84), q(s, 0.13, 0.84), q(-s, 0.13, 0.84)], SEATF, (0, 0, 1))
    else: m.face([q(-s, -0.3, 0.46), q(s, -0.3, 0.46), q(s, 0.12, 0.45), q(-s, 0.12, 0.45)], SEATF, (0, 0, 1)); m.face([q(-s, -0.3, 0.4), q(s, -0.3, 0.4), q(s, -0.3, 0.46), q(-s, -0.3, 0.46)], SEATF, G.way(0, -1))
HF = lab.Frame(0, 0, -HP)  # u = -y, v = x
for r, (x0, x1, z) in enumerate(HROW):
    for y0, y1 in ((HY0 + 1.25, 14.7), (16.5, HY1 - 1.25)):
        m = b.on((x0 + x1) / 2, (y0 + y1) / 2, z); m.box((x0 + 0.02, y0, z + 0.68), (x0 + 0.34, y1, z + 0.72), OAKTOP); m.box((x0 + 0.04, y0, z + 0.05), (x0 + 0.07, y1, z + 0.68), "planks#7b583c@0.1", "z- z+"); n = round((y1 - y0) / 0.62)
        [hallseat(HF, m, -(y0 + (y1 - y0) * (i + 0.5) / n), x1 - 0.2, z, rnd.random() < 0.8) for i in range(n) if rnd.random() > 0.06]
Z0 = L[0]; m = on(-29.5, 15, 0); wx_ = X0 + 0.42
wallq(0, wx_, 15.6, (1, 0), -7.0, 7.0, 0.1, 2.9, "planks#8a6444@0.08", 0.01); [wallq(0, wx_, 15.6 + d, (1, 0), -1.9, 1.9, 0.95, 2.35, "paint#24382f@0.1", 0.03) for d in (-4.4, 0.0, 4.4)]
wallq(0, wx_, 15.6, (1, 0), -2.5, 2.5, 3.0, 5.6, "paint#f1f1ec@0.03", 0.05); wallq(0, wx_, 15.6, (1, 0), -2.55, 2.55, 5.6, 5.72, DARK_, 0.08)
workbench(h, "hall1.desk", HF, -17.2, -27.4, -14.0, -26.6, Z0, 0, top=OAKTOP, h=0.95, body="planks#5d4030@0.1"); monitor(HF, on(-27, 14.6, 0), -14.6, -27.0, Z0 + 0.95, math.pi)
for x, y in ((-15.6, 11.6), (-15.6, 19.4), (-21.0, 11.6), (-21.0, 19.4), (-26.8, 11.6), (-26.8, 19.4)): b.lamp(x, y, L[2] - 0.3, 1.6, 0.4, "hall1", 1700, 12)
words(1, -12.5 + 0.09, 15.4, (1, 0), 0, 2.6, "HALL 1", 0.5, ACC[1], 0.014, 2.4); lights_(1, E, -11.8, -9.2, 11.0, "level2", 900, 9); lights_(1, E, -11.8, -9.2, 16.6, "level2", 900, 9); lights_(1, E, -11.8, -9.2, 21.0, "level2", 700, 8)
sofa(-9.7, 19.4, 1, -HP); sofa(-9.7, 21.4, 1, -HP); plant(-9.5, 17.0, 1); b.cork(-9.3 + 0.35, 13.0, Z, (-1, 0), 2.4, 1.1, seed=9)

# ---- The other rooms on level 2.
m = on(-25, -15, 1)  # the case room: a horseshoe of tables round an open floor
for u, v, t, w in ((-28.6, -18.0, HP, 5.4), (-25.0, -20.6, math.pi, 6.4), (-21.4, -18.0, -HP, 5.4)):
    F_ = lab.Frame(u, v, t + math.pi); n = round(w / 1.6); [tables(F_, m, -w / 2 + w * (i + 0.5) / n, 0, Z, w / n - 0.03, 0.6) for i in range(n)]; [chair(F_, m, -w / 2 + w * (i + 0.5) / (n * 2), 0.5, Z, rnd.uniform(-0.2, 0.2), "paint#50565c@0.1", PAD[1]) for i in range(n * 2)]
whiteboard(lab.Frame(-25, CS - 0.09, 0), m, -3.0, 1.6, 0, Z, -1); workbench(h, "case.desk", E, -25.8, -11.8, -24.2, -11.2, Z, 1, top=OAKTOP, h=0.95, body=DARK_); [lights_(1, E, -29, -21, v) for v in (-11.8, -18.0)]; screen(1, X0 + 0.41, -14.6, (1, 0), 2.2, 1.25, 1.2, False)
[rack(f"clean.{i}", -14.6 + i * 0.0, -20.6 + i * 2.6, 1, -HP, 2.2, 0.55, 2.0, i) for i in range(3)]; counter("clean.sink", -13.1, -14.4, -12.5, -12.0, 1, top="steel#a5a8aa@0.1", body=GREY_); on(-13.6, -10, 1).lathe([(0.16, 0), (0.19, 0.32), (0.17, 0.32)], (-13.4, -10.4, Z), "paint#d8b52f@0.2", 9); lights_(1, lab.Frame(-13.6, 0, HP), -17, -13, 0, None, 700, 8)
for r in range(4):  # the computer lab, long rows
    y = -19.9 + r * 2.75
    for i in range(6):
        x = -10.2 + i * 3.5 + (0.6 if i > 2 else 0); m = on(x, y, 1); tables(E, m, x, y, Z, 3.2, 0.75)
        for q in (-1, 0, 1):
            if x + q > 11.8: continue
            monitor(E, m, x + q * 1.05, y - 0.1, Z + 0.74, 0, 0.5, on=(i * 3 + r + q) % 9 == 0); chair(E, m, x + q * 1.05, y + 0.62, Z, rnd.uniform(-0.25, 0.25), "paint#50565c@0.1", PAD[1])
[lights_(1, E, x0, x0 + 6, v) for x0 in (-10, 0.5) for v in (-19, -12.5)]; whiteboard(E, on(0, -9, 1), 6.2, 9.8, CS - 0.09, Z, -1); b.poster(-6.0, CS - 0.09, Z, (0, -1), ("COMPUTER LAB",), ("40 SEATS", "LOG OUT WHEN YOU GO"))
desks((15.8, -21.2, 24.3, -9.6), 1, "adm")
desks((14.6, 9.4, 19.1, 17.2), 1, "adv", step=(3.0, 3.4)); b.poster(18.61, 9.2, Z, (-1, 0), ("ADVISING",), ("TAKE A NUMBER", "BRING YOUR PLAN"))
sofa(28.6, -20.8, 1, math.pi); low_table(28.6, -19.4, 1); counter("kitchen", 27.3, -15.95, 30.0 - 0.8, -15.35, 1, lambda m, w, d, t: (m.box((-0.8, -0.2, t), (-0.35, 0.2, t + 0.28), DARK_, "z-"), m.box((0.3, -0.2, t + 0.001), (0.75, 0.2, t + 0.006), "steel#7e8284@0.1", "z-"))); round_table(E, on(30, -14.2, 1), 29.2, -13.9, Z, 0.55, WHITE_, 3); meeting(29.6, -11.2, 1, 2.2, 1.0, 3); [lights_(1, E, 28, 31.5, v, None, 800, 7) for v in (-19, -14.5, -11.2)]
for (x0, x1), tag in (((-30.6, -22.2), "a"), ((-21.8, -12.8), "b")):
    c = (x0 + x1) / 2
    if tag == "a": [office(x0 + 0.2 + i * 4.1, 3.0, x0 + 4.1 + i * 4.1, 8.0, 1, f"career{i}", "y+") for i in range(2)]; meeting(c, -3.4, 1, 3.4, 1.2, 4); whiteboard(E, on(c, -5, 1), c + 0.2, c + 3.2, GS + 0.09, Z, 1); lights_(1, E, c - 2, c + 2, -3.2)
    else: sofa(c - 1.4, 6.8, 1, 0); sofa(c + 0.9, 6.8, 1, 0); low_table(c - 0.3, 5.4, 1); shelf("club.books", x0 + 0.1, 3.2, x0 + 0.45, 6.0, 1, 2.1, (1, 0), 4); [round_table(E, on(x, -3.2, 1), x, -3.2, Z, 0.7, OAKTOP, 5) for x in (c - 2.4, c + 1.2)]; [lights_(1, E, c - 2, c + 2, v) for v in (-3.2, 5.4)]
b.poster(-17.3, GN - 0.09, Z, (0, -1), ("STUDENT", "CLUBS"), ("FINANCE", "MARKETING", "ACCOUNTING"))
m = on(-32.6, -4.2, 1); round_table(E, m, -32.4, -4.0, Z, 0.6, OAKTOP, 4); plant(-33.6, -1.4, 1)

# ---- Level 3: team rooms behind glass, the balcony over the trading room, the lounge on the terrace.
k, Z = 2, L[2]
for x0, x1 in ((-30.6, -22.1), (-21.9, -12.7)):
    c = (x0 + x1) / 2
    for y0, y1, w in ((2.7, 8.1, 1), (-6.1, -0.3, -1)):
        py(f"team.{c:.0f}.{w}", 2, c, y0 + (0.02 if w > 0 else 0), y1, thick=0.12)
        for i, (a, e) in enumerate(((x0, c), (c, x1))): mx = (a + e) / 2; sx = mx + (-1.25 if w < 0 and i == 0 and c < -25 else 1.2 if w > 0 and i and c < -25 else 0); meeting(mx, (y0 + y1) / 2 + 0.4 * w, 2, 2.2, 1.1, 3); yy = y1 - 0.0 if w > 0 else y0; yy = GN - 0.09 if w > 0 else GS + 0.09; screen(2, sx, yy, (0, -w), 1.55, 0.9, 1.1, (i + int(c)) % 3 == 0) if i or w < 0 else whiteboard(E, on(mx, yy - 0.5 * w, 2), mx - 1.4, mx + 1.4, yy, Z, -w); lights_(2, E, a + 0.7, e - 0.7, (y0 + y1) / 2, None, 850, 7)
for i, x in enumerate((-28.5, -24.2, -19.6, -15.0)): words(2, x, 2.6 - 0.09, (0, -1), 0, 3.35, f"TEAM {i + 1}", 0.13, "paint#ece6d8@0.05", 0.09, 1.2); words(2, x, -0.2 + 0.09, (0, 1), 0, 3.35, f"TEAM {i + 5}", 0.13, "paint#ece6d8@0.05", 0.09, 1.2)
classroom((-30.6, 8.4, -22.2, 22.6), 2, "y+", rows=6, banks=2, seats=1); classroom((-21.8, 8.4, -13.2, 22.6), 2, "y+", rows=6, banks=2, seats=1)
for x, y in ((-10.6, 12.4), (-10.6, 15.6), (-10.6, 21.0)): round_table(E, on(x, y, 2), x, y, Z, 0.55, OAKTOP, 4)
lights_(2, E, -12, -9.4, 12.4); lights_(2, E, -12, -9.4, 19.0); plant(-9.4, 22.0, 2)
for i in range(5): x = -7.0 + i * 3.6; m = on(x, 10.2, 2); m.box((x - 0.9, 10.1, Z + 1.0), (x + 0.9, 10.55, Z + 1.04), OAKTOP); [m.box((x + o * 0.7 - 0.03, 10.3, Z), (x + o * 0.7 + 0.03, 10.36, Z + 1.0), DARK_, "z- z+") for o in (-1, 1)]; [(m.lathe([(0.17, 0.7), (0.17, 0.74), (0, 0.74)], (x + o * 0.45, 9.75, Z), PAD[2], 8), m.tube((x + o * 0.45, 9.75, Z), (x + o * 0.45, 9.75, Z + 0.7), 0.025, DARK_, 4, caps=False), m.lathe([(0.2, 0.0), (0.0, 0.05)], (x + o * 0.45, 9.75, Z), DARK_, 8)) for o in (-1, 1)]
classroom((14.6, 8.4, 19.2, 14.4), 2, "x+", rows=1, banks=1)
for x, y, t in ((-8.8, -12.0, HP), (-6.4, -13.6, math.pi), (-3.6, -10.0, 0.0), (6.6, -13.4, math.pi), (8.8, -11.2, -HP)): sofa(x, y, 2, t, 2.1)
low_table(-6.4, -12.0, 2, 1.3, 0.8); low_table(6.8, -11.6, 2, 1.3, 0.8); [round_table(E, on(x, y, 2), x, y, Z, 0.6, OAKTOP, 4) for x, y in ((-1.0, -12.6), (2.4, -10.6), (2.2, -13.4))]; [plant(x, y, 2, 1.8) for x, y in ((-11.4, -14.0), (11.8, -14.0), (0.4, -9.2))]; counter("lounge.bar", 7.4, -9.2, 10.2, -8.6, 2, lambda m, w, d, t: (m.box((-1.1, -0.2, t), (-0.6, 0.2, t + 0.3), DARK_, "z-"), [m.lathe([(0.04, 0), (0.045, 0.1)], (0.1 + i * 0.13, 0.05, t), WHITE_, 7) for i in range(5)])); [vending(x, -9.0, 2, math.pi, c_, i) for i, (x, c_) in enumerate(((-8.4, "paint#7a1f22@0.1"), (-7.4, "paint#274f86@0.1")))]; [lights_(2, E, x, x + 5, -11.8, None, 1300, 10) for x in (-10.5, -3, 5.5)]; shelf("lounge.books", -3.6, -8.95, -2.4 - 0.4, -8.6, 2, 1.4, (0, -1), 7)
for r in range(3):  # the behaviour lab over the dock: small booths where people play market games
    for c in range(4):
        x, y = -29.0 + c * 2.55, -19.6 + r * 3.6; m = on(x, y, 2)
        p = kit.panel(f"booth.{r}.{c}", "parapet", "drywall", (x, y - 0.5, Z + 0.72), 0, 0, (2.1, 1.44, 0.07), 2); p.mesh(None, True).box((-1.05, -0.035, -0.72), (1.05, 0.035, 0.72), PAD[2], "z-"); [m.box((x + o * 1.02 - 0.03, y - 0.5, Z), (x + o * 1.02 + 0.03, y + 0.35, Z + 1.44), PAD[2], "z- y-") for o in (-1, 1)]; m.box((x - 1.0, y - 0.46, Z + 0.7), (x + 1.0, y + 0.2, Z + 0.74), WHITE_); monitor(E, m, x, y - 0.22, Z + 0.74, 0, on=(r + c) % 5 == 0); swivel(E, m, x, y + 0.7, Z, rnd.uniform(-0.5, 0.5))
[lights_(2, E, -29, -21, v) for v in (-11.6, -17.8)]; words(2, -25.0, CS - 0.09, (0, -1), 0, 2.6, "MARKET LAB", 0.3, ACC[2], 0.014, 3.0); [rack(f"files.{i}", -14.5, -20.4 + i * 2.7, 2, -HP, 2.2, 0.55, 2.0, i + 5) for i in range(4)]; lights_(2, lab.Frame(-13.6, 0, HP), -17, -13, 0, None, 700, 8)
desks((15.8, -21.2, 24.3, -9.6), 2, "dep3"); meeting(29.6, -11.2, 2, 2.2, 1.0, 3); nook(2); [lights_(2, E, 28, 31.5, v, None, 800, 7) for v in (-19, -11.2)]
b.poster(27.19, -20.6, Z, (1, 0), ("LEVEL 3", "BRIDGE DOOR"), ("TO THE UPPER HILL", "LOCKED AT 23"), field="paint#efe9da@0.05"); sofa(28.9, -20.85, 2, math.pi, 1.8); plant(31.9, -17.0, 2)
for i, a in enumerate((0.44, 0.2, -0.04, -0.28)): x, y = ray(a, CR - 1.6); round_table(E, on(x, y, 2), x, y, Z, 0.6, OAKTOP, 4)
sofa(23.0, 4.0, 2, math.pi); sofa(29.6, 4.0, 2, math.pi); plant(20.0, 4.6, 2); lights_(2, E, 21, 25, 3.4, None, 1000, 9); lights_(2, E, 28, 32, 3.4, None, 1000, 9); F_ = lab.Frame(35.4, 0, HP); lights_(2, F_, 6.0, 10.0, 0, None, 1000, 9)

# ---- Level 4: classrooms, reading room, the round lecture hall.
k, Z = 3, L[3]
classroom((-8.5, 8.4, 0.9, 17.2), 3, "x-", rows=3, banks=2, door=(1.1, 2.6)); classroom((1.1, 8.4, 10.5, 17.2), 3, "x+", rows=3, banks=2, door=(1.3, 2.8)); classroom((14.6, 8.4, 19.2, 17.2), 3, "y+", rows=3, banks=1); classroom((-30.6, -21.4, -19.2, -8.6), 3, "x-", rows=4, banks=2)
for r in range(4):  # the reading room: long tables with green lamps between shelves
    y = 11.2 + r * 3.0; m = on(-21.5, y, 3)
    for x in (-25.6, -18.6):
        mm = on(x, y, 3); mm.box((x - 2.2, y - 0.6, Z + 0.7), (x + 2.2, y + 0.6, Z + 0.75), "planks#6b4630@0.05"); [mm.box((x + o * 1.9 - 0.05, y - 0.45, Z), (x + o * 1.9 + 0.05, y + 0.45, Z + 0.7), "planks#5d3c28@0.1", "z- z+") for o in (-1, 1)]; [chair(E, mm, x - 1.6 + i * 1.07, y + o * 0.85, Z, (0 if o > 0 else math.pi) + rnd.uniform(-0.2, 0.2), "planks#5d3c28@0.1", PAD[3]) for i in range(4) for o in (-1, 1)]
        for o in (-1.1, 1.1): mm.lathe([(0.09, 0.0), (0.02, 0.03), (0.015, 0.34)], (x + o, y, Z + 0.75), "paint#b08a3e@0.1", 6); mm.box((x + o - 0.2, y - 0.08, Z + 1.06), (x + o + 0.2, y + 0.08, Z + 1.16), "paint#2f6a4c@0.05!0.2")
for i in range(4): shelf(f"read.w{i}", X0 + 0.42, 9.4 + i * 3.3, X0 + 0.76, 12.2 + i * 3.3, 3, 2.2, (1, 0), 11 + i)
shelf("read.n0", -20.6, GN + 0.1, -17.4, GN + 0.44, 3, 2.2, (0, 1), 21)
[lights_(3, E, x, x + 5, v) for x in (-28.4, -21) for v in (12.6, 18.6)]; words(3, -13.0 + 0.09, 16.4, (1, 0), 0, 2.5, "READING ROOM", 0.4, ACC[3], 0.014, 3.6); sofa(-9.7, 19.4, 3, -HP); sofa(-9.7, 12.4, 3, -HP); plant(-9.5, 22.2, 3); lights_(3, E, -12, -9.4, 12.4); lights_(3, E, -12, -9.4, 19.0)
classroom((-20.4, 2.8, -12.8, 8.0), 3, "x-", rows=2, banks=1); classroom((-20.4, -6.0, -12.8, -0.4), 3, "x-", rows=2, banks=1)
desks((-11.8, -14.4, 1.0, -8.7), 3, "acc", step=(2.6, 3.0)); desks((1.6, -14.4, 12.2, -8.7), 3, "fin", step=(2.6, 3.0)); desks((15.8, -21.2, 24.3, -9.6), 3, "mkt"); [rack(f"files4.{i}", -14.5, -20.4 + i * 2.7, 3, -HP, 2.2, 0.55, 2.0, i + 9) for i in range(4)]; lights_(3, lab.Frame(-13.6, 0, HP), -17, -13, 0, None, 700, 8)
office(27.4, -21.3, 32.4, -16.3, 3, "o4a", "x+"); nook(3); meeting(29.6, -11.2, 3, 2.2, 1.0, 3); lights_(3, E, 28, 31.5, -11.2, None, 800, 7)
for x in (25.3, 31.4): sofa(x, 15.45, 3, math.pi, 1.8)
lights_(3, E, 21, 25, 16.3, None, 1000, 9); lights_(3, E, 28, 32, 16.3, None, 1000, 9); lights_(3, E, 27, 32, -3.9, None, 900, 9); lights_(4, E, 21, 25, 16.3, None, 1000, 9); lights_(4, E, 28, 32, 16.3, None, 1000, 9)
# Hall 2. Rings of seats round a lectern; everybody faces the middle.
for r in range(1, ROWS):
    z = Z + HR2 * r; r0 = FAN + DEEP * r; rs = r0 + DEEP - 0.22; lo_, hi_ = angle(HB1 - 1.15, rs), angle(HB0 + 1.15, rs); n = int(abs(lo_ - hi_) * rs / 0.64); gap_ = 0.75 / rs
    lo_ = min(lo_, math.acos(max(-1, min(1, (RX0 + 1.6 - CC[0]) / rs)))); hi_ = max(hi_, -math.acos(max(-1, min(1, (RX0 + 1.6 - CC[0]) / rs))))
    for i in range(n):
        t = lo_ + (hi_ - lo_) * (i + 0.5) / n
        if abs(t - (lo_ + hi_) / 2) < gap_: continue
        x, y = ray(t, rs); hallseat(lab.Frame(x, y, t - HP), b.on(x, y, z), 0, 0, z, rnd.random() < 0.8)
    for t0_, t1_ in ((lo_, (lo_ + hi_) / 2 + gap_), ((lo_ + hi_) / 2 - gap_, hi_)):  # writing desks
        n_ = 3 if r < 7 else 4
        for i in range(n_):
            a, c = t0_ + (t1_ - t0_) * i / n_, t0_ + (t1_ - t0_) * (i + 1) / n_; q = [ray(a, r0 + 0.04), ray(a, r0 + 0.3), ray(c, r0 + 0.3), ray(c, r0 + 0.04)]; m = b.on(*ray((a + c) / 2, r0 + 0.2), z); m.face([(*v, z + 0.7) for v in q], OAKTOP, (0, 0, 1)); m.face([(*v, z + 0.67) for v in q], OAKTOP, (0, 0, -1)); w_ = (-math.cos(t0_), -math.sin(t0_), 0); m.quad((*q[0], z + 0.06), (*q[3], z + 0.06), (*q[3], z + 0.7), (*q[0], z + 0.7), "planks#7b583c@0.1", (-math.cos(a), -math.sin(a), 0)); m.quad((*q[1], z + 0.67), (*q[2], z + 0.67), (*q[2], z + 0.7), (*q[1], z + 0.7), OAKTOP, (math.cos(a), math.sin(a), 0))
sw = RX0 + 0.09
[wallq(3, sw, 6.0, (1, 0), u0, u1, 0.1, 3.0, "planks#5d3c28@0.08", 0.01) for u0, u1 in ((-8.8, -5.6), (-3.6, 8.4))]; wallq(3, sw, 8.6, (1, 0), -2.8, 2.8, 3.1, 6.3, "paint#f1f1ec@0.03", 0.05); wallq(3, sw, 8.6, (1, 0), -2.86, 2.86, 6.3, 6.42, DARK_, 0.08); [wallq(3, sw, y, (1, 0), -1.4, 1.4, 0.95, 2.3, "paint#24382f@0.1", 0.03) for y in (7.4, 10.6, -1.2)]
workbench(h, "hall2.desk", lab.Frame(0, 0, HP), 5.2, -22.6, 7.8, -21.9, Z, 3, top="planks#6b4630@0.05", h=0.98, body="planks#5d3c28@0.1")
for r_, a in ((3.4, 0.0), (8.6, 0.42), (8.6, -0.42), (12.6, 0.36), (12.6, -0.4), (15.6, 0.0)): x, y = ray(a, r_); y = min(max(y, HB0 + 1), HB1 - 1); b.lamp(x, y, TOP - 0.3, 1.6, 0.4, "hall2", 1900, 13)
F_ = lab.Frame(*ray(0.0, CR - 1.4), 0); [lights_(3, lab.Frame(*ray(a, CR - 1.4), a + HP), -1.6, 1.6, 0, None, 800, 8) for a in (0.38, 0.0, -0.32)]; words(3, RX0 - 0.09, 6.4, (-1, 0), 0, 2.6, "HALL 2", 0.5, ACC[3], 0.014, 2.4)

# ---- Level 5: the board, the dean, the professors.
k, Z = 4, L[4]; WAL = "planks#5d3c28@0.06"
m = on(-2, 11.4, 4); T5_ = "planks#6b4630@0.03"
for x0, x1 in ((-5.6, -2.0), (-2.0, 1.6)): mm = on((x0 + x1) / 2, 11.4, 4); mm.box((x0, 10.6, Z + 0.7), (x1, 12.2, Z + 0.76), T5_, "x+" if x1 < 0 else "x-"); mm.box((x0 + 0.8, 11.1, Z), (x1 - 0.8, 11.7, Z + 0.7), WAL, "z- z+")
[(swivel(E, m, -5.0 + i * 1.2, 12.75, Z, rnd.uniform(-0.2, 0.2), "canvas#3a2c26@0.12"), swivel(E, m, -5.0 + i * 1.2, 10.05, Z, math.pi + rnd.uniform(-0.2, 0.2), "canvas#3a2c26@0.12")) for i in range(6)]; screen(4, 4.6 - 0.09, 11.0, (-1, 0), 2.4, 1.35, 1.0, True); wallq(4, -8.7 + 0.09, 12.4, (1, 0), -2.0, 1.9, 0.1, 2.6, WAL); [lights_(4, E, -5.4, 1.4, v, None, 1200, 9) for v in (11.4,)]
office(4.8, 8.4, 10.4, 14.4, 4, "dean", "y+", True); shelf("dean.books", 4.72, 9.2, 5.06, 12.6, 4, 2.3, (1, 0), 31, WAL); sofa(9.9, 12.4, 4, -HP, 1.8); words(4, 9.4, GN - 0.09, (0, -1), 0, 2.2, "DEAN", 0.16, "paint#3b2b22@0.1", 0.014, 1.0)
sofa(15.2, 13.6, 4, 0, 2.0); sofa(17.6, 13.6, 4, 0, 2.0); low_table(16.4, 12.2, 4, 1.2, 0.7, WAL); plant(11.2, 13.8, 4); counter("dean.front", 14.8, 9.6, 17.2, 10.3, 4, lambda m, w, d, t: monitor(E, m, 0.3, 0, t, math.pi, on=True), "planks#6b4630@0.05", WAL, 1.05); swivel(E, on(16, 9, 4), 16.0, 9.1, Z, math.pi); lights_(4, E, 12, 18, 11.6, None, 1100, 9)
for x in (-4.4, 3.6, 8.0): py(f"cell.{x:.0f}", 4, x, TY + 0.42, CS)
for i, (a, e) in enumerate(((-11.8, -4.5), (-4.3, 3.5), (3.7, 7.9), (8.1, 12.3))):
    if e - a > 5: office(a, -14.5, (a + e) / 2, -8.6, 4, f"prof{i}a", "y-"); office((a + e) / 2, -14.5, e, -8.6, 4, f"prof{i}b", "y-")
    else: office(a, -14.5, e, -8.6, 4, f"prof{i}", "y-")
    shelf(f"prof{i}.s", a + 0.05, -14.3, a + 0.39, -11.4, 4, 2.2, (1, 0), 41 + i, WAL)
desks((-30.6, -21.2, -19.2, -8.8), 4, "phd"); desks((15.8, -21.2, 24.3, -9.6), 4, "eco"); office(27.4, -21.3, 32.4, -14.3, 4, "o5a", "x+"); office(30.2, -13.8, 32.6, -9.6, 4, "o5b", "x+"); [rack(f"files5.{i}", -14.5, -20.4 + i * 2.7, 4, -HP, 2.2, 0.55, 2.0, i + 14) for i in range(4)]; lights_(4, lab.Frame(-13.6, 0, HP), -17, -13, 0, None, 700, 8)
for i, (x0, x1) in enumerate(((-20.4, -16.7), (-16.5, -12.8))): office(x0, -6.0, x1, -0.4, 4, f"o5w{i}", "y-") ; office(x0, 2.8, x1, 8.0, 4, f"o5x{i}", "y+")
meeting(-16.8, 11.4, 4, 3.4, 1.3, 4, 0, T5_); shelf("alumni.books", -20.5, GN + 0.1, -17.5, GN + 0.44, 4, 2.2, (0, 1), 51, WAL); lights_(4, E, -19.4, -11, 11.4); sofa(-10.6, 13.6, 4, 0); b.cork(-14.0, GN + 0.09, Z, (0, 1), 1.8, 1.1, seed=15)

# ---- Level 1: raw concrete, pipes under the ceiling.
k, Z = 0, L[0]; CT = L[1] - 0.3
for y, r, mat in ((6.9, 0.16, "steel#a9acae@0.2"), (6.3, 0.05, "paint#a8322b@0.2"), (6.1, 0.04, "paint#3b6f94@0.2")):
    for x in range(-12, 15, 5): b.above(x + 2.5, y, Z).tube((x, y, CT - 0.3), (min(x + 5, 15.6), y, CT - 0.3), r, mat, 8, caps=False)
for x0 in (-9, 0, 8): lights_(0, E, x0, x0 + 4, 7.6, None, 900, 9)
for y, x in ((-7.2, -29), (-7.2, -23), (-7.2, -15.4)): lights_(0, E, x, x + 3.6, y, None, 800, 9)
lockers("lock.a", -12.2, -6.6, GS + 0.35, 0, 1); lockers("lock.b", -5.8, -0.2, GS + 0.35, 0, 1)
for x, y, t in ((-10.6, 3.4, HP), (-7.4, 3.4, -HP), (-9.0, 1.8, math.pi)): sofa(x, y, 0, t)
low_table(-9.0, 3.4, 0); [round_table(E, on(x, y, 0), x, y, Z, 0.6, OAKTOP, 4) for x, y in ((-10.6, -2.8), (-7.6, -1.6), (-4.6, -3.0), (-2.4, 0.2))]
def pool(m): m.box((-1.25, -0.68, 0.62), (1.25, 0.68, 0.84), "planks#5d3c28@0.1"); m.face([(-1.12, -0.55, 0.846), (1.12, -0.55, 0.846), (1.12, 0.55, 0.846), (-1.12, 0.55, 0.846)], "carpet#2f6a4c@0.1", (0, 0, 1)); [m.box((u - 0.07, v - 0.07, 0), (u + 0.07, v + 0.07, 0.62), "planks#5d3c28@0.1", "z- z+") for u in (-1.1, 1.1) for v in (-0.5, 0.5)]; [m.lathe([(0.0, 0.0), (0.028, 0.028), (0.0, 0.056)], (0.4 + (i * 7 % 5) * 0.09, -0.2 + (i * 3 % 7) * 0.07, 0.846), ("paint#d8b52f@0.05", "paint#b3201c@0.05", "paint#2f5f86@0.05", WHITE_)[i % 4], 6) for i in range(8)]
solid("pool", -3.4, 3.4, 0, 2.5, 1.36, 0.84, pool); [vending(1.4, y, 0, HP, c_, i) for i, (y, c_) in enumerate(((0.4, "paint#7a1f22@0.1"), (1.5, "paint#274f86@0.1"), (2.6, "paint#2b2d30@0.1")))]; [lights_(0, E, x, x + 4, v, None, 1200, 10) for x in (-11.4, -4.6) for v in (-2.0, 3.4)]; b.cork(-9.6, GN - 0.15, Z, (0, -1), 2.4, 1.1, seed=3)
[wallq(0, ZW + 0.09, y, (1, 0), -1.0, 1.0, 0.1, 3.0, ACC[0], 0.008) for y in (-2.0, 4.6)]; words(0, ZW + 0.09, 4.6, (1, 0), 0, 1.9, "1", 1.5, "paint#ece6d8@0.05", 0.012, 1.8)
def suits(m, n=16): m.tube((-1.1, 0, 1.6), (1.1, 0, 1.6), 0.018, STEEL, 6); [m.box((o * 1.1 - 0.02, -0.25, 0), (o * 1.1 + 0.02, 0.25, 0.04), STEEL, "z-") for o in (-1, 1)]; [m.tube((o * 1.1, 0, 0), (o * 1.1, 0, 1.6), 0.018, STEEL, 6, caps=False) for o in (-1, 1)]; [m.box((-1.0 + i * 0.128, -0.22, 0.72 + (i % 3) * 0.06), (-0.94 + i * 0.128, 0.22, 1.5), ("canvas#2a2f3a@0.1", "canvas#3a3a3c@0.1", "canvas#5b4632@0.1", "canvas#7a7d82@0.1", "canvas#6a2a30@0.1")[(i * 3) % 5]) for i in range(n)]
[solid(f"suits.{i}", x, y, 0, 2.3, 0.5, 1.65, suits, t) for i, (x, y, t) in enumerate(((-20.0, 6.4, 0), (-16.0, 6.4, 0), (-20.0, 4.4, 0), (-16.0, 4.4, 0)))]; words(0, -17.6, GN - 0.15, (0, -1), -1.6, 2.5, "CAREER CLOSET", 0.22, ACC[0], 0.014, 3.0); wallq(0, -20.6, GN - 0.15, (0, -1), -0.5, 0.5, 0.2, 2.1, "steel#c9d2d4@0", 0.02)
meeting(-17.6, -3.2, 0, 3.0, 1.1, 3); shelf("tutor.books", -22.4, -3.6, -22.06, -0.8, 0, 2.0, (1, 0), 5); lights_(0, E, -20, -15, -3.2, None, 1100, 9); lights_(0, E, -20, -15, 5.0, None, 1100, 9); lights_(0, E, -20, -15, 1.0, None, 700, 8)
b.cork(X0 + 5.0, GN - 0.15, Z, (0, -1), 2.4, 1.1, seed=5); lights_(0, E, -29.5, -24.5, 1.0, None, 1100, 10); lights_(0, E, -29.5, -24.5, 5.4, None, 700, 8); lockers("lock.c", -27.2, -23.4, GS + 0.35, 0, 1); s_b = [(-24.4, 4.0), (-24.4, -2.4)]
for x, y in s_b: on(x, y, 0).box((x - 0.2, y - 0.9, Z + 0.42), (x + 0.2, y + 0.9, Z + 0.47), OAKTOP); [on(x, y, 0).box((x - 0.16, y + o * 0.7 - 0.03, Z), (x + 0.16, y + o * 0.7 + 0.03, Z + 0.42), DARK_, "z- z+") for o in (-1, 1)]
# Plant room: boilers, pumps, switchgear.
def boiler(m): m.tube((-1.0, 0, 0.95), (1.0, 0, 0.95), 0.75, "paint#6f8791@0.3", 14); m.box((-0.9, -0.5, 0), (0.9, 0.5, 0.35), DARK_, "z-"); m.box((1.0, -0.3, 0.7), (1.2, 0.3, 1.2), "paint#a8322b@0.2"); m.tube((-0.4, 0, 1.6), (-0.4, 0, CT - Z), 0.16, "steel#a9acae@0.2", 10, caps=False); m.tube((0.5, 0.3, 1.5), (0.5, 0.3, CT - Z), 0.07, "paint#a8322b@0.2", 8, caps=False)
[solid(f"boiler.{i}", 5.0, y, 0, 2.3, 1.5, 1.7, boiler, 0, "metalSheet") for i, y in enumerate((-4.6, -2.2, 0.2))]
def gear(m): m.box((-1.6, -0.3, 0), (1.6, 0.3, 2.1), "paint#8f9698@0.2", "z-"); [m.upright([(-1.56 + i * 0.64, 0.1), (-0.96 + i * 0.64, 0.1), (-0.96 + i * 0.64, 2.0), (-1.56 + i * 0.64, 2.0)], 0.304, "paint#a4abad@0.2", 1) for i in range(5)]; [m.box((-1.35 + i * 0.64, 0.304, 1.5), (-1.15 + i * 0.64, 0.32, 1.65), ("paint#5fe07a@0!0.8", "paint#e0a030@0!0.8")[i == 3], "y-") for i in range(5)]
solid("gear.a", 11.0, GS + 0.55, 0, 3.2, 0.6, 2.1, gear, 0, "metalSheet"); solid("gear.b", 14.6 - 0.1, GS + 0.55, 0, 2.4, 0.6, 2.1, lambda m: m.box((-1.2, -0.3, 0), (1.2, 0.3, 2.1), "paint#8f9698@0.2", "z-"), 0, "metalSheet")
def pump(m): m.box((-0.5, -0.25, 0), (0.5, 0.25, 0.15), RAW, "z-"); m.tube((-0.45, 0, 0.42), (0.1, 0, 0.42), 0.2, "paint#3b6f94@0.2", 10); m.tube((0.1, 0, 0.42), (0.4, 0, 0.42), 0.26, "paint#55585a@0.3", 10); m.tube((0.25, 0, 0.6), (0.25, 0, CT - Z), 0.07, "paint#3b6f94@0.2", 8, caps=False)
[solid(f"pump.{i}", 9.4 + i * 1.7, -0.6, 0, 1.0, 0.5, 0.8, pump, HP, "metalSheet") for i in range(3)]; [lights_(0, E, x, x + 4, -2.6, None, 1100, 10) for x in (3.4, 10.0)]; [b.above(x + 2, 3.4, Z).tube((x, 3.4, CT - 0.35), (x + 4, 3.4, CT - 0.35), 0.2, "steel#a9acae@0.2", 10, caps=False) for x in (2.2, 6.4, 10.6)]
# Print shop, strong room, mail, dock, store.
[solid(f"copier.{i}", -7.6 + i * 2.2, YF - 0.95, 0, 1.2, 0.7, 1.05, copier, math.pi, "metalSheet") for i in range(2)]; counter("print.table", -6.6, 11.6, -4.2, 12.8, 0, lambda m, w, d, t: [m.box((-0.9 + i * 0.5, -0.3, t), (-0.6 + i * 0.5, 0.15, t + 0.05 + (i * 3 % 4) * 0.06), "paint#e6e2d6@0.1", "z-") for i in range(4)], OAKTOP, GREY_); rack("paper", -8.2, 10.6, 0, HP, 2.2, 0.5, 2.0, 21); rack("paper2", -2.6, 10.8, 0, HP, 2.2, 0.5, 2.0, 22); [lights_(0, E, -7.6, -3.4, v, None, 1000, 9) for v in (11.0, 15.0)]
[rack(f"arch.{i}", 0.4 + i * 1.5, 14.8, 0, HP, 3.6, 0.6, 2.3, 30 + i) for i in range(3)]; [lights_(0, E, x, x + 4, v, None, 1000, 9) for x, v in ((-0.6, 10.4), (5.6, 12.6), (0, 16.4))]; words(0, 1.6, GN - 0.15, (0, -1), 0, 3.05, "STRONG ROOM", 0.2, ACC[0], 0.014, 2.0)
for i in range(3): p = kit.panel(f"pigeon.{i}", "parapet", "woodDoor", (-14.72, -20.0 + i * 2.1, Z + 0.95), HP, 0, (2.0, 1.9, 0.4), 0); m = p.mesh(None, True); m.box((-1.0, -0.2, -0.95), (1.0, 0.2, 0.95), "planks#a5835c@0.15", "z-"); [m.upright([(-0.95 + a * 0.32, -0.3 + c * 0.24), (-0.67 + a * 0.32, -0.3 + c * 0.24), (-0.67 + a * 0.32, -0.1 + c * 0.24), (-0.95 + a * 0.32, -0.1 + c * 0.24)], -0.204, "paint#2a211a@0.2" if (a * 5 + c * 3) % 4 else "paint#e6e2d6@0.1", -1) for a in range(6) for c in range(5)]
lights_(0, lab.Frame(-13.6, 0, HP), -19, -12, 0, None, 900, 9)
def crate(m, hh=1.2, w=1.1): m.box((-w / 2, -w / 2, 0), (w / 2, w / 2, 0.12), "lumber#a88658@0.3", "z-"); m.box((-w / 2 + 0.05, -w / 2 + 0.05, 0.12), (w / 2 - 0.05, w / 2 - 0.05, hh), "canvas#9c7b50@0.2", "z-"); m.box((-w / 2 + 0.04, -0.06, 0.12), (w / 2 - 0.04, 0.06, hh + 0.008), "paint#c9b78c@0.1", "z-")
[solid(f"crate.{i}", x, y, 0, 1.1, 1.1, hh, lambda m, hh=hh: crate(m, hh), t, "woodFloor") for i, (x, y, hh, t) in enumerate(((-21.0, -20.2, 1.3, 0.1), (-22.6, -20.4, 0.9, -0.1), (-24.2, -20.2, 1.5, 0.05), (-20.6, -12.2, 1.1, 0.3), (-29.8, -10.0, 1.2, 0.0)))]; rack("dock.0", -19.7, -14.6, 0, HP, 2.4, 0.6, 2.4, 40)
m = on(-26.4, -13.0, 0); m.box((-26.9, -13.2, Z + 0.05), (-25.7, -13.0, Z + 0.12), "paint#c0502a@0.3"); m.box((-26.9, -12.6, Z + 0.05), (-25.7, -12.4, Z + 0.12), "paint#c0502a@0.3"); m.box((-25.7, -13.1, Z + 0.08), (-25.4, -12.5, Z + 0.4), "paint#c0502a@0.3"); m.beam((-25.5, -12.8, Z + 0.4), (-25.1, -12.8, Z + 1.2), 0.04, 0.04, DARK_, up=(0, 1, 0)); [m.box((X0 + 0.8, y - 0.06, Z + 0.003), (-22.0, y + 0.06, Z + 0.006), "paint#d8b52f@0.4", "z- x- x+ y- y+") for y in (-14.2, -19.2)]; [lights_(0, E, -29, -22, v, None, 1300, 11) for v in (-11.4, -17.4)]
[on(-10.4, y, 0).box((-10.75, y - 0.25, Z + 0.02 + j * 0.13), (-10.3, y + 0.25, Z + 0.1 + j * 0.13), ("paint#50565c@0.1", PAD[1])[j % 2], "z-") for y in (18.4, 19.2, 20.0, 20.8) for j in range(8)]; rack("av", -9.4, 11.4, 0, HP, 2.2, 0.5, 2.0, 50); lights_(0, lab.Frame(-10.4, 0, HP), 11, 16, 0, None, 700, 9); lights_(0, lab.Frame(12.4, 0, HP), 9, 11.6, 0, None, 600, 7)

# The edge of the roof round the skylight, between the ceiling of level 5 and the foot of the clerestory.
for (x0, y0), (x1, y1), out in (((SKY[0], SKY[1]), (SKY[2], SKY[1]), (0, 1)), ((SKY[0], SKY[3]), (SKY[2], SKY[3]), (0, -1)), ((SKY[0], SKY[1]), (SKY[0], SKY[3]), (1, 0)), ((SKY[2], SKY[1]), (SKY[2], SKY[3]), (-1, 0))):
    n = max(1, round(math.dist((x0, y0), (x1, y1)) / 6))
    for i in range(n):
        p_, q_ = [(x0 + (x1 - x0) * v + out[0] * 0.01, y0 + (y1 - y0) * v + out[1] * 0.01) for v in (i / n, (i + 1) / n)]; m = under((p_[0] + q_[0]) / 2 - out[0] * 0.5, (p_[1] + q_[1]) / 2 - out[1] * 0.5, TOP).mesh((0, 0, 0), True); a, c = [(v[0] + out[0] * 0.36, v[1] + out[1] * 0.36) for v in (p_, q_)]
        m.quad((*p_, TOP - 0.33), (*q_, TOP - 0.33), (*q_, TOP), (*p_, TOP), WALL, (*out, 0)); m.quad((*p_, TOP - 0.005), (*q_, TOP - 0.005), (*c, TOP - 0.005), (*a, TOP - 0.005), WALL, (0, 0, -1))
papers(E, on(-2.0, 11.5, 4), -2.0, 11.5, L[4] + 0.76, 7.0, 1.3, 9)
# ---- Roof rooms.
k = 5; Z = TOP; L5 = L + [TOP]
def ontop(x, y): return b.on(x, y, TOP)
for x, y in ((22.6, 11.6), (26.4, 14.6), (30.4, 11.4)): round_table(E, ontop(x, y), x, y, TOP, 0.8, OAKTOP, 6)
for x, y in ((20.4, 16.9), (32.2, 16.9), (32.2, 9.4), (26.4, 9.4)):
    def pl_(m): m.box((-0.45, -0.45, 0), (0.45, 0.45, 0.55), "concrete#b9b3a5@0.15", "z-"); [[m.face([(-0.06 * math.sin(a), 0.06 * math.cos(a), 0.5), (0.06 * math.sin(a), -0.06 * math.cos(a), 0.5), (0.8 * math.cos(a), 0.8 * math.sin(a), 0.9 + 1.2 * math.sin(i * 1.7) ** 2)], "canvas#4c6040@0.1", (o * math.cos(a), o * math.sin(a), 0.2)) for o in (1, -1)] for i, a in enumerate([q * 2.4 for q in range(16)])]
    p = kit.panel(f"garden.{x:.0f}.{y:.0f}", "parapet", "concrete", (x, y, TOP + 0.6), 0, 0, (0.9, 1.2, 0.9), 6, supports=under(x, y, TOP).name); pl_(p.mesh((x, y, TOP), True))
[b.lamp(x, 13.0, PENT - 0.3, 1.8, 0.4, "roof", 1400, 11) for x in (22.6, 26.5, 30.4)]
for x, y in ((29.4, -18.6), (29.4, -14.0)):
    p = kit.panel(f"tower.unit.{y:.0f}", "parapet", "metalSheet", (x, y, TOP + 1.1), 0, 0, (2.2, 2.2, 3.4), 6, supports=under(x, y, TOP).name); m = p.mesh((x, y, TOP), True); m.box((-1.1, -1.7, 0.1), (1.1, 1.7, 2.2), GALV if "GALV" in globals() else METAL, "z-"); m.tube((0, -0.8, 2.2), (0, -0.8, T5 - TOP - 0.3), 0.3, "steel#a9acae@0.2", 12, caps=False); m.tube((0.5, 0.9, 2.2), (0.5, 0.9, T5 - TOP - 0.3), 0.1, "paint#3b6f94@0.2", 8, caps=False); [m.box((1.1, -1.5 + i * 1.05, 0.4), (1.12, -0.6 + i * 1.05, 1.9), "paint#7c817f@0.3") for i in range(3)]
[b.lamp(26.6, y, z, 1.4, 0.3, "roof", 900, 9) for y in (-18, -8) for z in (T5 - 0.3, T6 - 0.7)]; kit.light((-17.0, -9.0, TOP + 2.3), "#e8efff", 500, 7, "stairs"); kit.light((*S2(0, 1.0), TOP + 2.2), "#e8efff", 500, 7, "stairs")
