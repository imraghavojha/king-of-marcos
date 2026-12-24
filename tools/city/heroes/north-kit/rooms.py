"""Furniture for the halls north of the Quad. Each function draws on a Prop that stands on the floor with its back toward +y, so that the same
piece can hang loose on a floor or be a solid panel: `solid(h, name, x, y, z, w, d, high, storey, fill, turn)`."""
import math

from north import BRASS, CREAMY, DARK, OAK, PAPER, RED, RUBBER, STEEL, WOOD, Dice, Prop, add, mul

GREY, BEIGE, CREAM, SCREEN = "paint#8b8f8d@0.2", "paint#b9b19c@0.25", "paint#d9d3c2@0.15", "paint#22282c@0.05"
CLOTHS = ("canvas#5b4a3c@0.25", "canvas#37404a@0.25", "canvas#6d3a36@0.25", "canvas#4c5a48@0.25", "canvas#8a7d62@0.25", "canvas#2c2b30@0.25")
BOX = ("lumber#ab8d63@0.25", "lumber#9c7f58@0.3", "paint#d6cfbd@0.2", "paint#6f7f86@0.25")


def solid(h, name, x, y, z, w, d, high, storey, fill, turn=0.0, build="woodDoor", kind="parapet", dz=0.0):
    """A piece that stops people and bullets."""
    return h.inside.solid(name, x - w / 2, y - d / 2, x + w / 2, y + d / 2, z + dz, z + dz + high, storey, WOOD, build=build, kind=kind, yaw=turn, fill=lambda m, a, c, e: fill(Prop(m, 0, 0, -e / 2)))


def prop(h, x, y, z, turn=0.0, tilt=0.0, dz=0.0): return Prop(h.inside.on(x, y, z), x, y, z + dz, turn, tilt)


def sub(q, x, y, z=0.0, turn=0.0, tilt=0.0):
    """A Prop standing in the frame of another."""
    return Prop(q.m, *q.at((x, y, z)), math.atan2(q.s, q.c) + turn, tilt)


def legs(q, w, d, top, size=0.04, material=STEEL, inset=0.05):
    for u in (-1, 1):
        for v in (-1, 1): q.box((u * (w / 2 - inset) - size / 2, v * (d / 2 - inset) - size / 2, 0), (u * (w / 2 - inset) + size / 2, v * (d / 2 - inset) + size / 2, top), material, "z- z+")


def papers(q, x, y, z, n=3, seed=1, w=0.21, d=0.29):
    r = Dice(seed)
    for i in range(n):
        a = r(-0.35, 0.35); s = sub(q, x + r(-0.04, 0.04) * i, y + r(-0.03, 0.03) * i, z + 0.002 + i * 0.004, a); s.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.003), r.pick((PAPER, PAPER, "paint#d9cba6@0.1", "paint#b9c6c9@0.1")), "z-")
        for k in range(4): s.quad((-w * 0.4, d * (0.36 - 0.13 * k), 0.0035), (w * (0.1 + 0.25 * r()), d * (0.36 - 0.13 * k), 0.0035), (w * 0.2, d * (0.38 - 0.13 * k), 0.0035), (-w * 0.4, d * (0.38 - 0.13 * k), 0.0035), "paint#6b6862@0.1", (0, 0, 1))


def mug(q, x, y, z, tone=CREAMY): q.lathe([(0.032, 0), (0.038, 0.09), (0.033, 0.09), (0.0, 0.02)], tone, (x, y, z), 9); q.ring((x + 0.045, y, z + 0.045), 0.024, 0.005, tone, (0, 1, 0), 8, 3)


def books(q, x0, x1, y, z, deep=0.18, tall=0.26, seed=1, lean=True):
    """A row of books on a shelf, spines toward -y."""
    r = Dice(seed); u = x0; from_ = ("canvas#4a2b28@0.35", "canvas#2e3a47@0.35", "canvas#5e5440@0.35", "canvas#39443a@0.35", "canvas#8f8671@0.35", "canvas#2b2826@0.35", "canvas#6e4a36@0.35", "canvas#a39c8c@0.35")
    while u < x1 - 0.03:
        w = min(r(0.022, 0.06), x1 - u); t = tall * r(0.68, 1.0)
        if r() < 0.06: u += r(0.08, 0.2); continue
        q.box((u, y, z), (u + w - 0.003, y + deep, z + t), r.pick(from_), "z- y+ x-" if r() < 0.7 else "z- y+"); u += w


def desk(q, w=1.5, d=0.72, high=0.74, top="planks#94704a@0.12", body=GREY, seed=1, screen=True, lamp=False, drawers=1):
    """A desk seen by a person sitting at -y... its drawers and chair are on that side."""
    q.box((-w / 2, -d / 2, high - 0.035), (w / 2, d / 2, high), top); q.box((-w / 2 + 0.03, d / 2 - 0.05, 0.12), (w / 2 - 0.03, d / 2 - 0.03, high - 0.035), body, "z+"); legs(q, w, d, high - 0.035, material=STEEL); r = Dice(seed)
    for s in ((1,) if drawers == 1 else (-1, 1) if drawers else ()):
        a, b = sorted((s * (w / 2 - 0.06), s * (w / 2 - 0.46))); q.box((a, -d / 2 + 0.04, 0.08), (b, d / 2 - 0.08, high - 0.035), body, "z+")
        for k in range(3): z0 = 0.1 + k * 0.2; q.box((a + 0.015, -d / 2 + 0.028, z0), (b - 0.015, -d / 2 + 0.04, z0 + 0.185), body, "y+"); q.box((a + 0.13, -d / 2 + 0.01, z0 + 0.13), (b - 0.13, -d / 2 + 0.028, z0 + 0.145), STEEL)
    if screen: computer(sub(q, r(-0.2, 0.0) * w * 0.5, 0.05, high, r(-0.15, 0.15)), seed)
    papers(q, r(-0.42, -0.3) * w, -0.1, high, 3, seed + 3); papers(q, r(0.25, 0.36) * w, 0.05, high, 4, seed + 5); mug(q, w * 0.22, -0.18, high, r.pick((CREAMY, "paint#7a2b2a@0.1", "paint#3f5f6e@0.1")))
    for i in range(3): q.box((w * 0.33 - 0.1, d / 2 - 0.2, high + i * 0.05), (w * 0.33 + 0.14, d / 2 - 0.05, high + 0.045 + i * 0.05), r.pick(BOX[2:] + ("canvas#4a2b28@0.3",)), "z-") if seed % 2 else None
    if lamp: x = -w * 0.4; q.lathe([(0.08, 0), (0.08, 0.015), (0.015, 0.03)], DARK, (x, 0.2, high), 10); q.tube((x, 0.2, high + 0.02), (x + 0.02, 0.24, high + 0.3), 0.008, DARK, 5); q.tube((x + 0.02, 0.24, high + 0.3), (x + 0.2, 0.12, high + 0.45), 0.008, DARK, 5); q.lathe([(0.09, -0.06), (0.03, 0.02), (0.0, 0.03)], "paint#4d5f52@0.1", (x + 0.2, 0.12, high + 0.43), 10); q.lathe([(0.0, -0.055), (0.085, -0.058)], "paint#fff0d0@0!0.9", (x + 0.2, 0.12, high + 0.43), 10)


def computer(q, seed=1):
    """A flat screen with keys and a mouse, facing -y."""
    q.box((-0.12, 0.02, 0), (0.12, 0.18, 0.012), DARK, "z-"); q.box((-0.025, 0.1, 0.012), (0.025, 0.12, 0.2), DARK, "z- z+"); q.box((-0.27, 0.07, 0.13), (0.27, 0.1, 0.46), DARK); on = seed % 3 != 0
    q.quad((-0.255, 0.069, 0.145), (0.255, 0.069, 0.145), (0.255, 0.069, 0.445), (-0.255, 0.069, 0.445), "paint#5b7f8c@0!0.3" if on else SCREEN, (0, -1, 0))
    if on: q.quad((-0.23, 0.067, 0.17), (0.06, 0.067, 0.17), (0.06, 0.067, 0.41), (-0.23, 0.067, 0.41), "paint#dfe5e3@0!0.3", (0, -1, 0)); [q.quad((-0.21, 0.066, 0.38 - k * 0.03), (-0.21 + 0.1 + 0.14 * ((k * 7 + seed) % 5) / 5, 0.066, 0.38 - k * 0.03), (-0.21 + 0.1 + 0.14 * ((k * 7 + seed) % 5) / 5, 0.066, 0.39 - k * 0.03), (-0.21, 0.066, 0.39 - k * 0.03), "paint#59656a@0", (0, -1, 0)) for k in range(6)]
    q.box((-0.22, -0.2, 0), (0.22, -0.06, 0.018), "paint#33353a@0.1", "z-"); [q.quad((-0.21, -0.19 + k * 0.032, 0.0185), (0.21, -0.19 + k * 0.032, 0.0185), (0.21, -0.168 + k * 0.032, 0.0185), (-0.21, -0.168 + k * 0.032, 0.0185), "paint#5b5e63@0.1", (0, 0, 1)) for k in range(4)]; q.box((0.27, -0.17, 0), (0.33, -0.07, 0.025), "paint#33353a@0.1", "z-")


def swivel(q, cloth="canvas#37404a@0.2"):
    """An office chair on castors; the sitter looks to -y."""
    for i in range(5): a = 2 * math.pi * i / 5; q.beam((0, 0, 0.1), (0.27 * math.cos(a), 0.27 * math.sin(a), 0.06), 0.04, 0.03, DARK); q.tube((0.27 * math.cos(a), 0.27 * math.sin(a) - 0.02, 0.028), (0.27 * math.cos(a), 0.27 * math.sin(a) + 0.02, 0.028), 0.028, RUBBER, 7)
    q.tube((0, 0, 0.1), (0, 0, 0.44), 0.025, STEEL, 7); q.box((-0.24, -0.23, 0.44), (0.24, 0.23, 0.52), cloth); q.box((-0.03, 0.22, 0.46), (0.03, 0.27, 0.75), DARK); q.box((-0.22, 0.2, 0.62), (0.22, 0.26, 1.02), cloth)
    for s in (-1, 1): q.box((s * 0.27 - 0.025, -0.12, 0.68), (s * 0.27 + 0.025, 0.14, 0.71), DARK); q.box((s * 0.27 - 0.015, 0.0, 0.48), (s * 0.27 + 0.015, 0.03, 0.68), DARK)


def filing(q, w=0.47, d=0.62, n=4, tone=BEIGE, seed=1, open_=-1):
    t = 0.33 * n + 0.04; q.box((-w / 2, -d / 2, 0), (w / 2, d / 2, t), tone, "z-")
    for k in range(n):
        z = 0.03 + k * 0.33; o = 0.36 if k == open_ else 0.012; q.box((-w / 2 + 0.012, -d / 2 - o, z), (w / 2 - 0.012, -d / 2, z + 0.31), tone, "y+" + (" z+" if k == open_ else "")); q.box((-0.06, -d / 2 - o - 0.02, z + 0.2), (0.06, -d / 2 - o, z + 0.215), STEEL); q.quad((-0.05, -d / 2 - o - 0.001, z + 0.235), (0.05, -d / 2 - o - 0.001, z + 0.235), (0.05, -d / 2 - o - 0.001, z + 0.27), (-0.05, -d / 2 - o - 0.001, z + 0.27), PAPER, (0, -1, 0))
        if k == open_: [q.box((-w / 2 + 0.04, -d / 2 - o + 0.05 + i * 0.045, z + 0.05), (w / 2 - 0.04, -d / 2 - o + 0.06 + i * 0.045, z + 0.33), ("paint#d9cba6@0.1", PAPER, "paint#b98f5a@0.1")[i % 3], "z-") for i in range(6)]
    books(q, -w / 2 + 0.03, w / 2 - 0.1, -0.05, t, 0.2, 0.24, seed) if seed % 2 else papers(q, 0, 0, t, 5, seed)


def lockers(q, n=5, w=0.32, d=0.45, high=1.85, tone="paint#6f7f7a@0.3", rows=2, seed=1, vents=True):
    r = Dice(seed); wide = n * w; q.box((-wide / 2, -d / 2, 0.08), (wide / 2, d / 2, high), tone); q.box((-wide / 2 + 0.02, -d / 2 + 0.04, 0), (wide / 2 - 0.02, d / 2, 0.08), DARK, "z- z+")
    for i in range(n):
        for k in range(rows):
            u, z = -wide / 2 + i * w, 0.1 + k * (high - 0.12) / rows; t = (high - 0.12) / rows - 0.015
            if r() < 0.06:  # hanging open
                q.quad((u + 0.02, -d / 2 - 0.002, z + 0.02), (u + w - 0.02, -d / 2 - 0.002, z + 0.02), (u + w - 0.02, -d / 2 - 0.002, z + t), (u + 0.02, -d / 2 - 0.002, z + t), "paint#23282a@0.4", (0, -1, 0)); q.sheet([(u + 0.01, -d / 2, z), (u - 0.1, -d / 2 - w + 0.05, z), (u - 0.1, -d / 2 - w + 0.05, z + t), (u + 0.01, -d / 2, z + t)], tone, (-1, 0.3, 0)); continue
            q.box((u + 0.01, -d / 2 - 0.016, z), (u + w - 0.01, -d / 2, z + t), tone, "y+"); q.box((u + w - 0.07, -d / 2 - 0.035, z + t * 0.45), (u + w - 0.045, -d / 2 - 0.016, z + t * 0.45 + 0.09), STEEL, "y+")
            if vents: [q.quad((u + 0.08, -d / 2 - 0.017, z + t - 0.08 - j * 0.03), (u + w - 0.08, -d / 2 - 0.017, z + t - 0.08 - j * 0.03), (u + w - 0.08, -d / 2 - 0.017, z + t - 0.068 - j * 0.03), (u + 0.08, -d / 2 - 0.017, z + t - 0.068 - j * 0.03), "paint#2d3433@0.3", (0, -1, 0)) for j in range(3)]
            if r() < 0.25: q.quad((u + 0.06, -d / 2 - 0.0175, z + t * 0.55), (u + 0.18, -d / 2 - 0.0175, z + t * 0.55 + 0.01), (u + 0.17, -d / 2 - 0.0175, z + t * 0.55 + 0.1), (u + 0.05, -d / 2 - 0.0175, z + t * 0.55 + 0.09), r.pick((PAPER, "paint#c9a24a@0.1", "paint#a8543f@0.1")), (0, -1, 0))


def rack(q, w=1.8, d=0.5, high=2.0, shelves=4, seed=1, load=None, post="steel#7d8184@0.25", deck="steel#9a9d9d@0.25"):
    """Open steel shelving. `load(prop, wide, deep, headroom, shelf)` fills each level; without it there are cartons and binders."""
    r = Dice(seed)
    for u in (-w / 2, w / 2 - 0.04):
        for v in (-d / 2, d / 2 - 0.04): q.box((u, v, 0), (u + 0.04, v + 0.04, high), post, "z- z+")
    for k in range(shelves + 1):
        z = 0.12 + k * (high - 0.15) / shelves; q.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), deck); room = (high - 0.15) / shelves - 0.05
        if k == shelves and not load: break
        if load: load(sub(q, 0, 0, z + 0.03), w - 0.1, d, room if k < shelves else 0.4, k); continue
        u = -w / 2 + 0.06
        while u < w / 2 - 0.3:
            c = r(0.26, 0.5); c = min(c, w / 2 - 0.06 - u)
            if r() < 0.72: q.box((u, -d / 2 + r(0.02, 0.09), z + 0.03), (u + c - 0.03, d / 2 - 0.05, z + 0.03 + room * r(0.45, 0.88)), r.pick(BOX), "z- y+")
            elif r() < 0.6: books(q, u, u + c - 0.04, -d / 2 + 0.05, z + 0.03, 0.24, min(0.31, room), int(r(1, 999)))
            u += c


def sofa(q, w=2.0, cloth="canvas#6d3a36@0.2"):
    q.box((-w / 2, -0.42, 0.12), (w / 2, 0.42, 0.30), cloth); q.box((-w / 2, 0.2, 0.30), (w / 2, 0.42, 0.8), cloth); n = max(1, round(w / 0.75))
    for i in range(n): a = -w / 2 + 0.14 + i * (w - 0.28) / n; q.box((a + 0.01, -0.43, 0.30), (a + (w - 0.28) / n - 0.01, 0.2, 0.44), cloth, "z-")
    [q.box((u, -0.42, 0.30), (u + 0.14, 0.2, 0.6), cloth) for u in (-w / 2, w / 2 - 0.14)]; [q.box((u, v, 0), (u + 0.05, v + 0.05, 0.12), OAK, "z- z+") for u in (-w / 2 + 0.05, w / 2 - 0.1) for v in (-0.38, 0.33)]


def low_table(q, w=1.0, d=0.6, top=OAK): q.box((-w / 2, -d / 2, 0.36), (w / 2, d / 2, 0.4), top); [q.beam((u * (w / 2 - 0.08), v * (d / 2 - 0.08), 0), (u * (w / 2 - 0.14), v * (d / 2 - 0.12), 0.36), 0.035, 0.035, top, up=(0, 1, 0), caps=False) for u in (-1, 1) for v in (-1, 1)]


def vending(q, words="COLD DRINKS", tone="paint#7a2b2a@0.2", snacks=False):
    q.box((-0.46, -0.4, 0.05), (0.46, 0.4, 1.83), tone); q.box((-0.4, -0.415, 0.72 if snacks else 0.55), (0.2 if snacks else 0.4, -0.4, 1.72), DARK, "y+"); r = Dice(7)
    if snacks:
        for k in range(5):
            z = 0.78 + k * 0.19; q.box((-0.39, -0.42, z - 0.02), (0.19, -0.415, z), STEEL, "y+")
            for i in range(5): q.quad((-0.37 + i * 0.112, -0.418, z), (-0.29 + i * 0.112, -0.418, z), (-0.29 + i * 0.112, -0.418, z + 0.12), (-0.37 + i * 0.112, -0.418, z + 0.12), r.pick(("paint#c9a24a@0!0.15", "paint#a8543f@0!0.15", "paint#5f86a0@0!0.15", "paint#8fa06a@0!0.15")), (0, -1, 0))
    else: q.quad((-0.38, -0.417, 0.6), (0.38, -0.417, 0.6), (0.38, -0.417, 1.7), (-0.38, -0.417, 1.7), "paint#c8ccc6@0!0.25", (0, -1, 0)); q.text(words, (0, -0.418, 1.45), 0.13, "paint#7a2b2a@0.1", fit=0.74); [q.box((-0.32 + i * 0.17, -0.43, 0.75), (-0.2 + i * 0.17, -0.417, 0.83), r.pick(("paint#c9a24a@0.1", "paint#5f86a0@0.1", "paint#8fa06a@0.1", "paint#7a2b2a@0.1")), "y+") for i in range(4)]
    q.box((-0.35, -0.43, 0.2), (0.15, -0.4, 0.42), "paint#17181a@0.2", "y+"); q.box((0.27, -0.42, 1.0), (0.4, -0.4, 1.3), STEEL, "y+")


def mirror(q, w=1.2, h=1.6, z=0.5, bulbs=False):
    """Hangs at the back plane y = 0 and looks to -y."""
    q.box((-w / 2 - 0.03, -0.03, z - 0.03), (w / 2 + 0.03, 0, z + h + 0.03), OAK, "y+"); q.quad((-w / 2, -0.031, z), (w / 2, -0.031, z), (w / 2, -0.031, z + h), (-w / 2, -0.031, z + h), "steel#c3cccc@0", (0, -1, 0))
    if bulbs:
        for i in range(5):
            for s in (-1, 1): q.lathe([(0.0, -0.035), (0.03, -0.02), (0.035, 0.0), (0.03, 0.02), (0.0, 0.035)], "paint#fff0d0@0!0.9", (s * (w / 2 + 0.0), -0.06, z + 0.1 + i * (h - 0.2) / 4), 7)


def basin(q, n=2, w=0.9):
    """A counter with basins, taps and a mirror behind."""
    W_ = n * w; q.box((-W_ / 2, -0.28, 0.78), (W_ / 2, 0.28, 0.84), "granite#8f8a80@0.1"); q.box((-W_ / 2, 0.22, 0), (W_ / 2, 0.28, 0.78), CREAM)
    for i in range(n): x = -W_ / 2 + (i + 0.5) * w; q.lathe([(0.0, -0.1), (0.14, -0.06), (0.2, 0.006), (0.22, 0.008)], "paint#e9e8e2@0.05", (x, -0.02, 0.84), 14); q.tube((x, 0.2, 0.84), (x, 0.2, 1.0), 0.014, STEEL, 6); q.tube((x, 0.2, 1.0), (x, 0.05, 0.98), 0.012, STEEL, 6); q.tube((x, -0.02, 0.4), (x, -0.02, 0.76), 0.025, STEEL, 6)
    mirror(sub(q, 0, 0.28), W_ - 0.1, 0.8, 1.1)


def toilet(q): q.box((-0.2, 0.12, 0.38), (0.2, 0.32, 0.78), "paint#e9e8e2@0.08"); q.lathe([(0.12, 0), (0.1, 0.18), (0.19, 0.36), (0.21, 0.4), (0.0, 0.41)], "paint#e9e8e2@0.08", (0, -0.12, 0), 12); q.box((-0.05, 0.1, 0.78), (0.05, 0.14, 0.8), STEEL)


def workbench(q, w=2.4, d=0.8, high=0.9, top="planks#8a6a44@0.35", seed=1, vice=True):
    q.box((-w / 2, -d / 2, high - 0.08), (w / 2, d / 2, high), top); legs(q, w, d, high - 0.08, 0.09, "planks#75573a@0.35"); q.box((-w / 2 + 0.08, -d / 2 + 0.08, 0.2), (w / 2 - 0.08, d / 2 - 0.08, 0.24), "planks#75573a@0.35"); r = Dice(seed)
    for i in range(3): u = r(-w * 0.35, w * 0.35); q.box((u, -0.2, 0.24), (u + r(0.25, 0.4), 0.15, 0.24 + r(0.15, 0.35)), r.pick(BOX), "z-")
    if vice: x = -w / 2 + 0.3; q.box((x - 0.09, -d / 2 - 0.02, high), (x + 0.09, -d / 2 + 0.22, high + 0.1), "paint#3f5a66@0.3"); q.box((x - 0.09, -d / 2 - 0.14, high), (x + 0.09, -d / 2 - 0.07, high + 0.12), "paint#3f5a66@0.3"); q.tube((x, -d / 2 - 0.26, high + 0.05), (x, -d / 2, high + 0.05), 0.014, STEEL, 6); q.tube((x - 0.09, -d / 2 - 0.25, high + 0.05), (x + 0.09, -d / 2 - 0.25, high + 0.05), 0.008, STEEL, 5)
    for i in range(6): u = r(-w * 0.2, w * 0.45); v = r(-d * 0.35, d * 0.25); a = r(0, 3.1); l = r(0.1, 0.22); q.beam((u, v, high + 0.012), (u + l * math.cos(a), v + l * math.sin(a), high + 0.012), 0.022, 0.018, r.pick((STEEL, "paint#8f2a22@0.2", WOOD, DARK)))
    for i in range(3): u = r(0, w * 0.42); q.lathe([(0.04, 0), (0.04, 0.1), (0.0, 0.1)], r.pick(("steel#9a9d9d@0.3", "paint#c9a24a@0.3", "paint#3f5a66@0.3")), (u, d * 0.35, high), 9)


def toolboard(q, w=2.0, h=1.0, z=1.2, seed=1):
    """Perforated board at y = 0 with outlined tools."""
    q.box((-w / 2, -0.02, z), (w / 2, 0, z + h), "lumber#a88b62@0.3", "y+"); r = Dice(seed); u = -w / 2 + 0.12
    while u < w / 2 - 0.1:
        k = int(r(0, 5)); t = r(0.18, 0.34); zz = z + h - 0.1 - r(0, 0.08)
        for level in (0, 1):
            zb = zz - level * 0.46
            if zb - t < z + 0.03: continue
            if k == 0: q.beam((u, -0.035, zb), (u, -0.035, zb - t), 0.024, 0.015, WOOD, up=(0, 1, 0)); q.box((u - 0.06, -0.06, zb - 0.01), (u + 0.05, -0.02, zb + 0.03), STEEL)
            elif k == 1: q.beam((u, -0.03, zb), (u, -0.03, zb - t), 0.022, 0.01, STEEL, up=(0, 1, 0)); q.ring((u, -0.03, zb), 0.02, 0.007, STEEL, (0, 1, 0), 8, 3); q.ring((u, -0.03, zb - t), 0.02, 0.007, STEEL, (0, 1, 0), 8, 3)
            elif k == 2: q.beam((u, -0.035, zb), (u, -0.035, zb - t * 0.45), 0.03, 0.03, r.pick(("paint#c9a24a@0.2", "paint#8f2a22@0.2")), up=(0, 1, 0)); q.tube((u, -0.035, zb - t * 0.45), (u, -0.035, zb - t), 0.005, STEEL, 5)
            elif k == 3: q.sheet([(u - 0.05, -0.03, zb), (u + 0.05, -0.03, zb), (u + 0.02, -0.03, zb - t), (u - 0.01, -0.03, zb - t)], STEEL, (0, -1, 0)); q.box((u - 0.06, -0.045, zb), (u + 0.06, -0.02, zb + 0.09), WOOD)
            else: [q.beam((u + s * 0.03, -0.035, zb - t), (u - s * 0.012, -0.035, zb), 0.012, 0.012, "paint#8f2a22@0.2" if s else STEEL, up=(0, 1, 0)) for s in (-1, 1)]
        u += r(0.12, 0.2)


def coats(q, w=1.6, n=6, seed=1):
    """Pegs at y = 0 with what people left on them."""
    r = Dice(seed); q.box((-w / 2, -0.025, 1.62), (w / 2, 0, 1.72), OAK, "y+")
    for i in range(n):
        u = -w / 2 + (i + 0.5) * w / n; q.tube((u, -0.02, 1.66), (u, -0.09, 1.69), 0.009, STEEL, 5)
        if r() < 0.7: t = r(0.75, 1.05); c = r.pick(CLOTHS); q.m.grid([[q.at((u + s * (0.05 + 0.15 * min(1, v * 3)), -0.05 - 0.07 * math.cos(s * 1.4) * min(1, v * 3) - 0.015 * math.sin(s * 9 + i), 1.66 - v * t)) for s in (-1, -0.6, -0.2, 0.2, 0.6, 1)] for v in (0, 0.12, 0.35, 0.7, 1.0)], c, q.way((0, -1, 0)))


def stool(q, high=0.62, seat=WOOD): q.lathe([(0.0, high - 0.04), (0.17, high - 0.04), (0.17, high), (0.0, high)], seat, sides=12); [q.tube((0.17 * math.cos(a), 0.17 * math.sin(a), 0), (0.11 * math.cos(a), 0.11 * math.sin(a), high - 0.04), 0.012, STEEL, 5, caps=False) for a in (0.6, 2.7, 4.8)]; q.ring((0, 0, high * 0.35), 0.15, 0.008, STEEL, sides=10, tube=3)


def foam(q, w, h, z=0.6, tone="paint#3c3d42@0.2", pitch=0.3):
    """Sound foam on a wall at y = 0: wedges turned about, square by square."""
    nx, nz = max(1, round(w / pitch)), max(1, round(h / pitch)); a, c = w / nx, h / nz
    for i in range(nx):
        for k in range(nz):
            u0, u1, z0, z1 = -w / 2 + i * a + 0.01, -w / 2 + (i + 1) * a - 0.01, z + k * c + 0.01, z + (k + 1) * c - 0.01
            if (i + k) % 2: m = (u0 + u1) / 2; q.quad((u0, -0.01, z0), (m, -0.07, z0), (m, -0.07, z1), (u0, -0.01, z1), tone, (-1, -1, 0)); q.quad((m, -0.07, z0), (u1, -0.01, z0), (u1, -0.01, z1), (m, -0.07, z1), tone, (1, -1, 0))
            else: m = (z0 + z1) / 2; q.quad((u0, -0.01, z0), (u1, -0.01, z0), (u1, -0.07, m), (u0, -0.07, m), tone, (0, -1, -1)); q.quad((u0, -0.07, m), (u1, -0.07, m), (u1, -0.01, z1), (u0, -0.01, z1), tone, (0, -1, 1))


def board(q, w=2.4, h=1.2, z=0.95, green=False, writing=(), seed=1):
    """A chalkboard or a whiteboard at y = 0, with lines of text or five-line staves drawn by `writing`."""
    q.box((-w / 2 - 0.04, -0.02, z - 0.04), (w / 2 + 0.04, 0, z + h + 0.04), OAK if green else STEEL, "y+"); q.quad((-w / 2, -0.021, z), (w / 2, -0.021, z), (w / 2, -0.021, z + h), (-w / 2, -0.021, z + h), "paint#34473d@0.35" if green else "paint#eef0ed@0.05", (0, -1, 0)); q.box((-w / 2, -0.08, z - 0.06), (w / 2, -0.02, z - 0.035), OAK if green else STEEL); ink = "paint#d9dccf@0.1" if green else "paint#2f4a6e@0.05"
    for i, t in enumerate(writing): q.text(t, (0, -0.0215, z + h - 0.2 - i * 0.19), 0.1, ink, fit=w * 0.9, font="serif")
    r = Dice(seed)
    for i in range(4): u = r(-w * 0.4, w * 0.4); q.beam((u, -0.055, z - 0.028), (u + 0.09, -0.055, z - 0.028), 0.012, 0.012, r.pick((PAPER, "paint#a8543f@0.1", "paint#3f5f6e@0.1")))


def bin_(q, tone="paint#3b4046@0.2"): q.lathe([(0.13, 0.0), (0.17, 0.38), (0.15, 0.38), (0.12, 0.03), (0.0, 0.03)], tone, sides=10)


def flowerpot(q, r=0.14, tall=0.5, seed=1):
    d = Dice(seed); q.lathe([(r * 0.7, 0), (r, r * 1.4), (r * 0.88, r * 1.4), (0, r * 1.25)], "concrete#a8664a@0.3", sides=10)
    for i in range(12): a, e, l = i * 2.4, d(0.6, 1.35), tall * d(0.55, 1.0); tip = (l * math.cos(a) * math.cos(e), l * math.sin(a) * math.cos(e), r * 1.3 + l * math.sin(e)); mid = (tip[0] * 0.5, tip[1] * 0.5, r * 1.3 + l * math.sin(e) * 0.7); w = (-math.sin(a) * 0.03, math.cos(a) * 0.03, 0); q.sheet([(0, 0, r * 1.2), add(mid, w), tip, add(mid, mul(w, -1))], d.pick(("paint#4c6a43@0.15", "paint#5d7c4c@0.15", "paint#6f8a52@0.15")), (-math.cos(a), -math.sin(a), 1.2))


def office(h, name, x, y, z, turn, storey, seed=1, cloth=None, guest=True, cabinet=True, shelf=True):
    """A desk with everything round it. (x, y) is the desk's middle; whoever works there sits at local -y... looking to +y of `turn`."""
    c, s = math.cos(turn), math.sin(turn); at = lambda u, v: (x + u * c - v * s, y + u * s + v * c); r = Dice(seed)
    solid(h, f"{name}.desk", x, y, z, 1.5, 0.72, 0.74, storey, lambda q: desk(q, seed=seed, lamp=seed % 2 == 0, drawers=1 + seed % 2, body=(GREY, BEIGE, WOOD)[seed % 3]), turn)
    px, py = at(0.05, -0.72); swivel(prop(h, px, py, z, turn + math.pi + r(-0.4, 0.4)), cloth or r.pick(CLOTHS))
    if guest: px, py = at(-0.2, 0.95); h.inside.chair(px, py, z, turn + r(-0.3, 0.3), seat=cloth or r.pick(CLOTHS))
    if cabinet: px, py = at(1.15, -0.5); solid(h, f"{name}.files", px, py, z, 0.47, 0.62, 1.36, storey, lambda q: filing(q, seed=seed, open_=2 if seed % 4 == 0 else -1), turn + math.pi / 2, build="metalSheet")
