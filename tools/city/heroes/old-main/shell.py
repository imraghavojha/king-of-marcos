"""Old Main's walls, trim and roofs.

x is west (the Quad side), y is south (the formal front), z is up from the surveyed base at -0.48. Heights and window
positions were solved from the 2014 restoration photos against the survey footprint, so they agree to about 10 cm.
"""

import math

from kit import Arch, Facade, add, mul, unit

BRICK, BRICK2 = "brickTan#bca276@0.25", "brickTan#ad9365@0.3"
STONE, PLINTH = "stucco#dad3c3@0.2", "ashlar#c6bda9@0.55"
CREAM, WHITE = "paint#eadbc4@0.12", "paint#eee9de@0.1"
RED, IRON = "paint#7a2018@0.1", "paint#1d1d1f@0.2"
ROOF, CAP = "shingle#602b28@0.15", "paint#e4dccd@0.2"
BLIND, DARK, GLASS = "lumber#d3cdb9@0.1", "paint#1b1a1c@0.1", "glass#aab6bd"
PLASTER, BEAD, RAIL, CASING = "paint#e4dcd2@0.1", "boardBatten#cdbfae@0.1", "paint#5b2a22@0.1", "paint#c9b7a2@0.1"

XW, YS, YN, XP, YR, YM, XC, YC = 24.82, 14.82, 14.86, 14.6, 11.34, 11.82, 5.53, 15.1
T = 0.55
GROUND, PLINTH_TOP, F0, F1, F2 = -2.8, 0.30, 0.50, 5.45, 11.20
SPLIT, BELT, WALL_TOP, EAVE = 5.35, 6.37, 11.72, 12.45
TX, TY = 19.86, 9.88  # tower axes
RIBS0 = [1.62, 2.15, 2.67, 3.20, 3.72, 3.98, 4.20]
RIBS1 = [6.90, 7.43, 7.96, 8.49, 8.95, 9.20]
CORNICE = [(0.05, 11.72), (0.12, 11.74), (0.12, 11.90), (0.17, 11.96), (0.29, 12.00), (0.40, 12.04), (0.40, 12.18), (0.45, 12.24), (0.55, 12.34), (0.55, 12.43), (0.0, 12.47)]


def cuts(s0, s1, holes):
    """What is left of a run after taking out some stretches."""
    runs = [(s0, s1)]
    for a, b in holes:
        runs = [r for c, d in runs for r in ((c, min(d, a)), (max(c, b), d)) if r[1] - r[0] > 0.02]
    return runs


class Bay:
    """One panel of wall between two joints, with at most one opening."""

    def __init__(self, f, s0, s1):
        self.f, self.s0, self.s1 = f, s0, s1
        self.m0 = f.mitre0 if s0 < 1e-6 else 0
        self.m1 = f.mitre1 if s1 > f.length - 1e-6 else 0

    def course(self, m, z, height, out, material, holes=(), base=0.0):
        """A row of brick or stone that stands proud of the wall."""
        for a, b in cuts(self.s0, self.s1, holes):
            ends = (self.m0 if a == self.s0 else 0, self.m1 if b == self.s1 else 0)
            m.sweep([(base, z), (out, z), (out, z + height), (base, z + height)], a, b, material, *ends)
            for s, n, own in ((a, -1, a == self.s0), (b, 1, b == self.s1)):
                if not own: m.quad((s, base, z), (s, out, z), (s, out, z + height), (s, base, z + height), material, (n, 0, 0))

    def blocks(self, m, z, height, width, pitch, out, material, holes=(), base=0.0):
        start = math.ceil((self.s0 + width / 2) / pitch)
        while start * pitch + width / 2 < self.s1:
            s = start * pitch; start += 1
            if any(a - width / 2 < s < b + width / 2 for a, b in holes): continue
            m.box((s - width / 2, base, z), (s + width / 2, out, z + height), material, "y-")


def sash(kit, f, name, arch, sill, storey, style="two", depth=0.17, blinds=0.0, build="glass"):
    """A window that breaks on its own: red outer frame, cream sash, panes."""
    c, h, top = arch.c, arch.half, arch.top()
    p = f.panel(name, c - h, c + h, sill, top, build, 0.12, storey, kind="window", out=-depth)
    m = f.mesh(p); y = -depth
    m.band(arch.outline(sill), arch.outline(sill + 0.02, 0.075), y - 0.14, y + 0.03, RED, back=True)
    inner = 0.075
    m.band(arch.outline(sill + 0.02, inner), arch.outline(sill + 0.10, inner + 0.055), y - 0.10, y - 0.02, CREAM, back=True)
    w = h - inner - 0.055; z0, spring = sill + 0.10, arch.spring
    m.box((c - w, y - 0.10, sill + 0.02), (c + w, y - 0.02, z0), CREAM)
    bar = lambda x0, x1, a, b: m.box((x0, y - 0.075, a), (x1, y - 0.035, b), CREAM)
    crown = arch.at(inner + 0.055)
    height = lambda x: max((p0[1] + (p1[1] - p0[1]) * (x - p0[0]) / (p1[0] - p0[0]) for p0, p1 in zip(crown, crown[1:]) if p0[0] - 1e-6 <= x <= p1[0] + 1e-6 and p1[0] - p0[0] > 1e-6), default=spring)
    middle = (sill + top) / 2
    m.box((c - w, y - 0.09, middle - 0.03), (c + w, y - 0.02, middle + 0.03), CREAM)
    if style == "two":
        bar(c - 0.017, c + 0.017, z0, height(c))
    else:
        rows = 6 if style == "gothic" else 5
        for x in (c - w / 3, c + w / 3): bar(x - 0.012, x + 0.012, z0, spring if style == "gothic" else height(x))
        for i in range(1, rows):
            z = z0 + (spring - z0) * i / (rows - 1)
            if abs(z - middle) > 0.08: bar(c - w, c + w, z - 0.012, z + 0.012)
        if style == "gothic":  # intersecting tracery: every bar bends both ways along the arch's own curve
            big = (h * h + arch.rise ** 2) / (2 * h)
            for x0 in (c - w / 3, c + w / 3):
                for way in (-1, 1):
                    last = None
                    for i in range(9):
                        a = math.radians(6.5 * i); q = (x0 - way * (big - big * math.cos(a)) * -1 if way > 0 else x0 - (big - big * math.cos(a)), spring + big * math.sin(a))
                        if abs(q[0] - c) >= w or q[1] > height(q[0]): break
                        if last: m.beam((last[0], y - 0.055, last[1]), (q[0], y - 0.055, q[1]), 0.03, 0.022, CREAM, up=(0, 1, 0), caps=False)
                        last = q
        else:
            for k in (-1, 0, 1):
                x, r = c + k * w * 2 / 3, w / 3
                pts = [(x - r * math.cos(math.pi * i / 6), spring - 0.05 + r * math.sin(math.pi * i / 6)) for i in range(7)]
                for a, b in zip(pts, pts[1:]):
                    if max(a[1], b[1]) < height((a[0] + b[0]) / 2): m.beam((a[0], y - 0.055, a[1]), (b[0], y - 0.055, b[1]), 0.03, 0.022, CREAM, up=(0, 1, 0), caps=False)
    pane = arch.outline(z0, inner + 0.05)
    m.upright(pane, y - 0.055, GLASS); m.upright(pane, y - 0.057, GLASS, -1)
    if blinds > 0:  # a lowered blind behind the glass
        low = top - (top - z0) * blinds
        strip = [q for q in pane if q[1] >= low]
        if len(strip) > 2: m.upright([(strip[0][0], low), *strip, (strip[-1][0], low)], y - 0.12, BLIND)
    return p


def inner_wall(kit, f, p, s0, s1, z0, z1, arch=None, sill=None, wainscot=True, floor=None):
    """The room side of an outer wall: plaster, beadboard with its red-brown rail, and a moulded window casing."""
    m = f.mesh(p, True); y = -T
    floor = z0 if floor is None else floor
    # Where the building turns inwards, the plaster runs on by the wall's thickness to meet the next wall's.
    if s0 < 1e-6 and f.mitre0 < 0: s0 -= T
    if s1 > f.length - 1e-6 and f.mitre1 < 0: s1 += T
    # A plain back sheet in the outdoor mesh. Shadows are drawn from back faces, so without it the sun shines through.
    back = f.mesh(p); half = arch.half if arch else 0
    for a, b, c, d in ([(s0, s1, p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2)] if not arch else
                       [(s0, arch.c - half, z0, z1), (arch.c + half, s1, z0, z1), (arch.c - half, arch.c + half, z0, sill), (arch.c - half, arch.c + half, arch.top(), z1)]):
        if b - a > 0.01 and d - c > 0.01: back.upright([(a, c), (b, c), (b, d), (a, d)], y + 0.03, "lumber#93714c", -1)
    m.pierced(s0, s1, max(z0, floor), z1, y, PLASTER, arch, sill, -1)
    if z0 > 1 and floor > z0: m.upright([(s0, floor - 0.36), (s1, floor - 0.36), (s1, floor), (s0, floor)], y, PLASTER, -1)  # shows only in the stair halls
    hole = [(arch.c - arch.half - 0.14, arch.c + arch.half + 0.14)] if arch else []
    if arch:
        m.reveal(arch, sill, -0.31, y - 0.03, PLASTER, bottom=CASING)
        o, i = arch.outline(sill - 0.1, -0.14), arch.outline(sill, 0)  # the casing: its face and its outer edge; the inner one is the reveal's
        for a, b, c, d in zip(o, o[1:], i[1:], i):
            m.upright([a, b, c, d], y - 0.03, CASING, -1); m.quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], y - 0.03, b[1]), (a[0], y - 0.03, a[1]), CASING, (a[0] + b[0] - c[0] - d[0], 0, a[1] + b[1] - c[1] - d[1]))
        m.box((arch.c - arch.half - 0.2, y - 0.1, sill - 0.09), (arch.c + arch.half + 0.2, y, sill - 0.03), CASING, "y+")
    if wainscot:
        low = hole if arch and sill < floor + 1.1 else []
        for a, b in cuts(s0, s1, [(arch.c - arch.half - 0.02, arch.c + arch.half + 0.02)] if low and sill < floor + 0.05 else []):
            top = floor + (1.1 if not low or b <= hole[0][0] or a >= hole[0][1] else 1.1)
            for c, d in cuts(a, b, hole if low else []):
                m.upright([(c, floor), (d, floor), (d, top - 0.05), (c, top - 0.05)], y - 0.02, BEAD, -1)
                m.box((c, y - 0.05, top - 0.05), (d, y, top), RAIL, "y+ x- x+")
            m.box((a, y - 0.035, floor), (b, y, floor + 0.2), CASING, "y+ x- x+ z-")
            if low: m.upright([(max(a, hole[0][0]), floor), (min(b, hole[0][1]), floor), (min(b, hole[0][1]), sill - 0.09), (max(a, hole[0][0]), sill - 0.09)], y - 0.02, BEAD, -1)


def foundation(kit, f, spans=3.2, vents=()):
    n = max(1, round(f.length / spans))
    for i in range(n):
        s0, s1 = f.length * i / n, f.length * (i + 1) / n
        p = f.panel(f"{f.name}.base.{i}", s0, s1, GROUND, PLINTH_TOP, "limestone", 0.75, 0, out=0.1)
        b, m = Bay(f, s0, s1), f.mesh(p)
        m.sweep([(0.16, GROUND), (0.16, -0.32), (0.10, -0.28), (0.10, PLINTH_TOP - 0.05), (0.05, PLINTH_TOP), (0.0, PLINTH_TOP)], s0, s1, PLINTH, b.m0, b.m1)
        if i in vents:
            c = (s0 + s1) / 2
            m.box((c - 0.32, 0.1, -0.14), (c + 0.32, 0.12, 0.14), DARK, "y-")
            for k in range(6): m.box((c - 0.3, 0.12, -0.12 + k * 0.045), (c + 0.3, 0.135, -0.1 + k * 0.045), IRON, "y-")


def lower_bay(kit, f, i, s0, s1, win=None, blind=None, door=None, bumps=(), style="two", blinds=0.0, plain=False):
    """Ground storey. `win` is (centre, half width). `blind` is a bricked-up arch. `door` leaves the opening to the caller."""
    arch = sill = hole = None
    if win: arch, sill = Arch(win[0], win[1], 4.28, "seg", 0.27, 10), 1.10
    if door: arch, sill = Arch(door[0], door[1], 3.77, "round", n=14), F0
    if arch: hole = (arch.c - arch.half, sill, arch.c + arch.half, arch.top())
    p = f.panel(f"{f.name}.0.{i}", s0, s1, PLINTH_TOP, SPLIT, "brick", T, 0, opening=hole)
    m, b = f.mesh(p), Bay(f, s0, s1)
    niche = Arch(blind, 0.76, 3.77, "round", n=14) if blind is not None else None
    m.pierced(s0, s1, PLINTH_TOP, SPLIT, 0, BRICK, arch or niche, sill if arch else 1.10)
    holes = [(arch.c - arch.half, arch.c + arch.half)] if arch else [(niche.c - 0.76, niche.c + 0.76)] if niche else []
    if arch: m.reveal(arch, sill, -0.31, 0, BRICK, bottom=STONE)
    if niche:
        m.reveal(niche, 1.10, -0.13, 0, BRICK, bottom=STONE)
        ring = niche.at()
        for a, c in zip(ring, ring[1:]): m.upright([(a[0], 1.10), (c[0], 1.10), c, a], -0.13, BRICK)
    if win:
        w = arch.half + 0.41
        top = [(arch.c - w, 4.16), (arch.c - w, 4.62), *Arch(arch.c, w - 0.07, 4.70, "seg", 0.35, 12).at(), (arch.c + w, 4.62), (arch.c + w, 4.16)]
        low = [(arch.c - arch.half, 4.16), (arch.c - arch.half, 4.22), *Arch(arch.c, arch.half, 4.28, "seg", 0.27, 12).at(), (arch.c + arch.half, 4.22), (arch.c + arch.half, 4.16)]
        m.band(top, low, 0, 0.055, STONE, joints=5)
    elif door or niche:
        a = arch or niche
        m.band(Arch(a.c, a.half + 0.47, 3.77, "round", n=14).at(), a.at(), 0, 0.06, STONE, joints=9)
    b.course(m, 0.97, 0.13, 0.05, STONE, holes if door else [])
    hood_hole = [(arch.c - arch.half - 0.44, arch.c + arch.half + 0.44)] if win else []
    if not plain:
        for z in RIBS0: b.course(m, z, 0.07, 0.048, BRICK2, (hood_hole if z > 4.1 else holes) if win else holes)
        b.blocks(m, 4.09, 0.07, 0.11, 0.35, 0.05, BRICK2, hood_hole or holes)
    for a, c in bumps:
        a, c = max(a, s0), min(c, s1)
        if c - a > 0.1: m.box((a, 0, PLINTH_TOP), (c, 0.04, 0.93), BRICK, "y- z-" + (" x-" if a == s0 else "") + (" x+" if c == s1 else ""))
    if win: sash(kit, f, f"{f.name}.0.{i}w", arch, sill, 0, style, blinds=blinds)
    inner_wall(kit, f, p, s0, s1, PLINTH_TOP, F1 - 0.35, arch, sill, floor=F0)
    return p, m, b, arch


def upper_bay(kit, f, i, s0, s1, win=None, blind=None, bumps=(), style="two", blinds=0.0, tall=False, inlay=True, cornice=True, pointed=None):
    """Second storey, from the band under the belt to the gutter."""
    arch, sill, hole = None, BELT, None
    if win: arch = Arch(win[0], win[1], 9.25 if not pointed else pointed[0], "round" if not pointed else "gothic", 0 if not pointed else pointed[1], 14)
    if arch: hole = (arch.c - arch.half, sill, arch.c + arch.half, arch.top())
    p = f.panel(f"{f.name}.1.{i}", s0, s1, SPLIT, EAVE if cornice else 12.62, "brick", T, 1, opening=hole)
    m, b = f.mesh(p), Bay(f, s0, s1)
    niche = Arch(blind, 0.76, 9.20, "round", n=14) if blind is not None else None
    m.pierced(s0, s1, SPLIT, 11.03, 0, BRICK, arch or niche, sill)
    holes = [((arch or niche).c - (arch or niche).half, (arch or niche).c + (arch or niche).half)] if arch or niche else []
    if arch: m.reveal(arch, sill, -0.31, 0, BRICK, bottom=STONE)
    if niche:
        m.reveal(niche, sill, -0.13, 0, BRICK, bottom=STONE)
        ring = niche.at()
        for a, c in zip(ring, ring[1:]): m.upright([(a[0], sill), (c[0], sill), c, a], -0.13, BRICK)
    if arch or niche:
        a = arch or niche; extra = 0.36 if not niche else 0.25
        crown = (a.spring + a.rise if not niche else a.spring + a.half) + (0.55 if not tall else 0.68) - (0.13 if pointed else 0)
        m.band(Arch(a.c, a.half + extra, a.spring, "gothic", crown - a.spring, 14).at(), a.at(), 0, 0.05, STONE, joints=7)
    for z in RIBS1: b.course(m, z, 0.07, 0.048, BRICK2, holes)
    b.blocks(m, 9.075, 0.07, 0.11, 0.35, 0.05, BRICK2, holes)
    # Belt: stone sill, brick inlay, then three courses that step out as they rise.
    b.course(m, 6.17, 0.20, 0.06, STONE)
    for k, z in enumerate((5.41, 5.505, 5.60)): b.course(m, z, 0.068, 0.03 + 0.022 * k, BRICK2)
    for a, c in bumps:
        a, c = max(a, s0), min(c, s1)
        if c - a > 0.1:
            skip = "y- z-" + (" x-" if a == s0 else "") + (" x+" if c == s1 else "")
            m.box((a, 0, SPLIT), (c, 0.045, 6.17), BRICK, skip)
            for k, z in enumerate((5.41, 5.505, 5.60)): m.box((a - 0.02, 0.045, z), (c + 0.02, 0.075 + 0.022 * k, z + 0.068), BRICK2, "y-")
    if inlay and holes:
        c = (holes[0][0] + holes[0][1]) / 2
        for z, runs in ((5.78, ((-0.08, 0.08),)), (5.852, ((-0.30, -0.08), (0.08, 0.30))), (5.924, ((-0.46, -0.30), (-0.08, 0.08), (0.30, 0.46))), (5.996, ((-0.30, -0.08), (0.08, 0.30)))):
            for a, d in runs: m.box((c + a, 0, z), (c + d, 0.035, z + 0.068), BRICK2, "y-")
    # Frieze: two steps of dentils under a wall face that stands forward.
    b.course(m, 10.96, 0.07, 0.05, BRICK2)
    b.blocks(m, 10.88, 0.08, 0.115, 0.23, 0.05, BRICK2)
    b.blocks(m, 10.80, 0.08, 0.115, 0.23, 0.025, BRICK2)
    m.quad((s0 - b.m0 * 0.05, 0.05, 11.03), (s1 + b.m1 * 0.05, 0.05, 11.03), (s1 + b.m1 * 0.05, 0.05, WALL_TOP), (s0 - b.m0 * 0.05, 0.05, WALL_TOP), BRICK, (0, 1, 0))
    if cornice: m.sweep(CORNICE, s0, s1, CREAM, b.m0, b.m1)
    if win: sash(kit, f, f"{f.name}.1.{i}w", arch, sill, 1, style, blinds=blinds)
    inner_wall(kit, f, p, s0, s1, SPLIT, F2 - 0.35, arch, sill, floor=F1)
    return p, m, b, arch


def downpipe(m, s, y=0.12, z0=0.0, z1=11.75):
    m.tube((s, y, z0), (s, y, z1), 0.06, CREAM, 8, caps=False)
    for z in (1.5, 4.9, 7.2, 10.2): m.tube((s, y, z), (s, y, z + 0.08), 0.075, CREAM, 8)


def spans(length, centres):
    edges = [0.0, *[(a + b) / 2 for a, b in zip(centres, centres[1:])], length]
    return list(zip(edges, edges[1:]))


OUTER = (2.87, 5.08, 7.30)   # window centres of a corner pavilion, measured from its outer corner
HALF0, HALF1 = (0.52, 0.64, 0.50), (0.51, 0.635, 0.50)


def pavilion_bays(kit, f, start, end, corner_first, k0=0, blinds=(0, 0, 0, 0, 0, 0)):
    """Three windows on each floor, set toward the middle of the gable above."""
    width = end - start
    at = [start + o if corner_first else end - o for o in OUTER]
    if not corner_first: at = at[::-1]
    order = (0, 1, 2) if corner_first else (2, 1, 0)
    edges = [start, (at[0] + at[1]) / 2, (at[1] + at[2]) / 2, end]
    bumps = [(at[0] + 0.86, at[1] - 0.98), (at[1] + 0.98, at[2] - 0.86), (start, at[0] - 0.86), (at[2] + 0.86, end)]
    for i in range(3):
        j = order[i]
        lower_bay(kit, f, k0 + i, edges[i], edges[i + 1], (at[i], HALF0[j]), bumps=bumps[:2] , blinds=blinds[i])
        upper_bay(kit, f, k0 + i, edges[i], edges[i + 1], (at[i], HALF1[j]), bumps=bumps[:2], tall=j == 1, blinds=blinds[3 + i])
    return at


def slots(m, s0, s1, n, z0, z1, marks=None):
    """Narrow upright slots between piers of brick: the wall face stands 9 cm forward of their backs."""
    w = 0.10; pitch = (s1 - s0) / (n + 1)
    marks = marks or [s0 + pitch * (k + 1) for k in range(n)]
    edges = [s0] + [v for c in marks for v in (c - w / 2, c + w / 2)] + [s1]
    for a, b in zip(edges[::2], edges[1::2]):
        if min(b, s1) - max(a, s0) > 0.01: m.box((max(a, s0), 0, z0), (min(b, s1), 0.09, z1), BRICK, "y- z-")
    m.box((s0, 0, z1), (s1, 0.09, z1 + 0.06), BRICK, "y-")


def door_band(m, s0, s1):
    """The stepped courses at the springing of the entrance arches."""
    m.box((s0, 0, 2.96), (s1, 0.09, 3.70), BRICK, "y-")
    for z, o in ((3.02, 0.12), (3.11, 0.15), (3.43, 0.12), (3.52, 0.15), (3.61, 0.18)): m.box((s0 - 0.02, 0.09, z), (s1 + 0.02, o, z + 0.068), BRICK2, "y-")


SOUTH_ROWS = ((0.28, 0.50), (0.67, 0.88), (1.02, 1.24), (1.40, 2.15), (2.31, 2.51), (2.67, 2.90))


def leaf(m, s0, s1, z0, z1, y, glass=3, rows=SOUTH_ROWS, material=CREAM, handle=None):
    """A panelled door leaf. `rows` are the panels from the bottom, one of them glazed."""
    m.box((s0, y - 0.045, z0), (s1, y, z1), material)
    for face, out in ((y, 1), (y - 0.045, -1)):
        for k, (a, b) in enumerate(rows):
            a, b, lit = z0 + a - 0.03, z0 + b + 0.03, k == glass
            if lit: m.upright([(s0 + 0.12, a), (s1 - 0.12, a), (s1 - 0.12, b), (s0 + 0.12, b)], face + out * 0.003, "paint#20262a@0.05", out)
            elif out > 0:
                frame = "paint#bfae94@0.15"  # the shadow line of the moulding
                m.upright([(s0 + 0.115, a + 0.015), (s1 - 0.115, a + 0.015), (s1 - 0.115, b - 0.015), (s0 + 0.115, b - 0.015)], face + 0.002, frame)
                m.box((s0 + 0.145, face, a + 0.045), (s1 - 0.145, face + 0.016, b - 0.045), material, "y-")
            else: m.box((s0 + 0.13, min(face, face + out * 0.018), a + 0.03), (s1 - 0.13, max(face, face + out * 0.018), b - 0.03), material, "y-" if out > 0 else "y+")
    if handle: m.lathe([(0.0, -0.03), (0.03, -0.02), (0.03, 0.02), (0.0, 0.03)], (handle, y + 0.05, z0 + 1.0), IRON, 8)


def fanlight(kit, f, name, arch, z0, storey, bars=2):
    c, h = arch.c, arch.half
    p = f.panel(name, c - h, c + h, z0, arch.top(), "glass", 0.1, storey, kind="window", out=-0.18)
    m = f.mesh(p); y = -0.18
    m.band(arch.outline(z0), arch.outline(z0, 0.07), y - 0.12, y + 0.03, RED, back=True)
    m.band(arch.at(0.07), arch.at(0.2), y - 0.09, y, CREAM, back=True)
    m.box((c - h + 0.07, y - 0.09, z0), (c + h - 0.07, y + 0.02, arch.spring), CREAM)
    pane = [(c - h + 0.2, arch.spring), *arch.at(0.2), (c + h - 0.2, arch.spring)]
    m.upright(pane, y - 0.05, GLASS); m.upright(pane, y - 0.052, GLASS, -1)
    for k in range(bars):
        a = math.pi * (k + 1) / (bars + 1)
        m.beam((c, y - 0.04, arch.spring), (c + (h - 0.2) * math.cos(a), y - 0.04, arch.spring + (h - 0.2) * math.sin(a)), 0.035, 0.03, CREAM, up=(0, 1, 0), caps=False)
    return p


def gable(kit, f, centre, half, base, apex, storey, ring_z=16.24, louvre=False, steps=False, out=0.05, name=None, rake=0.55, seat=None):
    """A steep wall dormer: brick triangle, stone pointed arch with carved cream panelling, ring window, thick raking boards."""
    name = name or f"{f.name}.gable"
    foot = base if seat is None else seat
    arch, stone = Arch(centre, 2.13, base + 0.03, "gothic", 2.72, 20), Arch(centre, 2.44, base + 0.03, "gothic", 3.05, 20)
    slope = (apex - foot) / half
    roof = lambda s: apex - abs(s - centre) * slope
    joint = 1.45
    pair = 0.92; low, high = base + 0.10, base + 1.86
    pieces = []
    for tag, outline, opening in (
        ("l", [(centre - half, foot), (centre - joint, foot), (centre - joint, roof(centre - joint))], None),
        ("r", [(centre + joint, foot), (centre + half, foot), (centre + joint, roof(centre + joint))], None),
        ("m", [(centre - joint, foot), (centre + joint, foot), (centre + joint, roof(centre + joint)), (centre, apex), (centre - joint, roof(centre - joint))], (centre - pair, low, centre + pair, high)),
    ):
        s0, s1 = min(q[0] for q in outline), max(q[0] for q in outline); z0, z1 = foot, max(q[1] for q in outline)
        ring = [round(v, 4) for q in outline for v in (q[0] - (s0 + s1) / 2, q[1] - (z0 + z1) / 2)]
        pieces.append(f.panel(f"{name}.{tag}", s0, s1, z0, z1, "brick", 0.4, storey, out=out, opening=opening, outline=ring))
    left, right, mid = pieces
    pts = arch.at()
    marks = sorted({round(v, 4) for v in [centre - half, centre - joint, centre - pair, centre + pair, centre + joint, centre + half, *[q[0] for q in pts]]})
    head = lambda s: next((a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]) for a, b in zip(pts, pts[1:]) if a[0] - 1e-6 <= s <= b[0] + 1e-6 and b[0] - a[0] > 1e-9), foot)
    for a, b in zip(marks, marks[1:]):
        c = (a + b) / 2
        p = left if c < centre - joint else right if c > centre + joint else mid
        inside = abs(c - centre) < arch.half
        za, zb = (head(a), head(b)) if inside else (foot, foot)
        f.mesh(p).upright([(a, za), (b, zb), (b, roof(b)), (a, roof(a))], out, BRICK)
        f.mesh(p).upright([(a, foot if abs(c - centre) > pair else high), (b, foot if abs(c - centre) > pair else high), (b, roof(b)), (a, roof(a))], out - 0.38, "lumber#93714c", -1)
        f.mesh(p, True).upright([(a, foot if abs(c - centre) > pair else high), (b, foot if abs(c - centre) > pair else high), (b, roof(b)), (a, roof(a))], out - 0.4, "lumber#93714c", -1)
    m = f.mesh(mid)
    if foot < base: m.upright([(centre - 2.13, foot), (centre + 2.13, foot), (centre + 2.13, base + 0.03), (centre - 2.13, base + 0.03)], out, BRICK)
    m.band(stone.at(), arch.at(), out, out + 0.05, STONE, joints=11)
    m.band(arch.at(), arch.at(0.06), out - 0.16, out - 0.02, RED)
    m.reveal(arch, base + 0.03, out - 0.16, out, BRICK, bottom=CREAM)
    # Tympanum, with the pair of windows left out of it.
    y = out - 0.13
    ring = arch.at(0.05)
    for a, b in zip(ring, ring[1:]):
        c = (a[0] + b[0]) / 2 - centre
        lowest = high if abs(c) < pair else base + 0.03
        if max(a[1], b[1]) > lowest: m.upright([(a[0], lowest), (b[0], lowest), (b[0], max(b[1], lowest)), (a[0], max(a[1], lowest))], y, CREAM)
    m.box((centre - pair - 0.02, y, base + 0.03), (centre + pair + 0.02, y + 0.12, low), CREAM, "y-")
    for s, w in ((centre - pair - 0.13, 0.26), (centre + pair + 0.13, 0.26), (centre, 0.24)):
        m.box((s - w / 2, y, low), (s + w / 2, y + 0.10, high - 0.12), CREAM, "y-")
        m.box((s - w / 2 + 0.05, y + 0.10, low + 0.12), (s + w / 2 - 0.05, y + 0.125, high - 0.25), CREAM, "y-")
        m.box((s - w / 2 - 0.03, y, high - 0.12), (s + w / 2 + 0.03, y + 0.14, high), CREAM, "y-")
        m.box((s - w / 2 - 0.03, y, low), (s + w / 2 + 0.03, y + 0.13, low + 0.10), CREAM, "y-")
    m.sweep([(y, high), (y + 0.16, high), (y + 0.16, high + 0.08), (y + 0.22, high + 0.14), (y, high + 0.17)], centre - 1.24, centre + 1.24, CREAM, caps=True)
    pediment = [(centre - 1.05, high + 0.19), (centre, high + 0.62), (centre + 1.05, high + 0.19)]
    m.band(pediment, [(centre - 0.82, high + 0.19), (centre, high + 0.52), (centre + 0.82, high + 0.19)], y, y + 0.10, CREAM)
    for k in (-1, 1):  # carved scrolls beside the pair and in the head
        last = None
        for i in range(11):
            a, r = 0.55 + i * 0.52, 0.30 * (1 - i / 13)
            q = (centre + k * (1.55 + r * math.cos(a) * 0.7), base + 0.52 + r * math.sin(a) + i * 0.012)
            if last: m.beam((last[0], y + 0.02, last[1]), (q[0], y + 0.02, q[1]), 0.075, 0.07, CREAM, up=(0, 1, 0), caps=i == 10)
            last = q
        last = None
        for i in range(8):
            q = (centre + k * (1.33 + 0.16 * math.sin(i * 0.75)), base + 0.82 + i * 0.13)
            if q[1] > head(q[0]) - 0.12: break
            if last: m.beam((last[0], y + 0.015, last[1]), (q[0], y + 0.015, q[1]), 0.07, 0.05, CREAM, up=(0, 1, 0), caps=True)
            last = q
        last = None
        for i in range(6):
            q = (centre + k * (0.10 + i * 0.11), high + 0.27 + 0.07 * math.sin(i * 1.3))
            if last: m.beam((last[0], y + 0.03, last[1]), (q[0], y + 0.03, q[1]), 0.06, 0.05, CREAM, up=(0, 1, 0), caps=True)
            last = q
    # The pair: sashes, or cream louvres on the Quad side.
    p = f.panel(f"{name}.w", centre - pair, centre + pair, low, high, "woodDoor" if louvre else "glass", 0.1, storey, kind="window", out=out - 0.14)
    w = f.mesh(p); y -= 0.02
    lining, back = "lumber#93714c", out - 0.40  # the attic side of the opening
    m.box((centre - 0.12, back + 0.05, low), (centre + 0.12, y, high), lining, "z- z+ y+")
    for s, n in ((centre - pair, 1), (centre + pair, -1)): m.quad((s, back, low), (s, y + 0.1, low), (s, y + 0.1, high), (s, back, high), lining, (n, 0, 0))
    for zz, n in ((low, 1), (high, -1)): m.quad((centre - pair, back, zz), (centre + pair, back, zz), (centre + pair, y + 0.1, zz), (centre - pair, y + 0.1, zz), lining, (0, 0, n))
    m.quad((centre - pair, back, foot), (centre + pair, back, foot), (centre + pair, back, low), (centre - pair, back, low), lining, (0, -1, 0))
    for k in (-1, 1):
        a, b = sorted((centre + k * 0.12, centre + k * pair))
        w.band([(a, low), (a, high), (b, high), (b, low)], [(a + 0.05, low + 0.05), (a + 0.05, high - 0.05), (b - 0.05, high - 0.05), (b - 0.05, low + 0.05)], y - 0.07, y, CREAM, back=True)
        w.box((a, y - 0.07, low), (b, y, low + 0.06), CREAM)
        if louvre:
            for i in range(9):
                z = low + 0.10 + i * 0.185
                w.face([(a + 0.05, y - 0.06, z + 0.13), (b - 0.05, y - 0.06, z + 0.13), (b - 0.05, y + 0.03, z), (a + 0.05, y + 0.03, z)], CREAM, (0, 0.6, 0.8))
                w.face([(a + 0.05, y - 0.06, z + 0.12), (b - 0.05, y - 0.06, z + 0.12), (b - 0.05, y + 0.03, z - 0.01), (a + 0.05, y + 0.03, z - 0.01)], CREAM, (0, -0.6, -0.8))
        else:
            c, h = (a + b) / 2, (low + high) / 2
            w.box((a, y - 0.06, h - 0.025), (b, y - 0.01, h + 0.025), CREAM)
            if steps: w.box((c - 0.012, y - 0.05, low), (c + 0.012, y - 0.02, high), CREAM); w.box((a, y - 0.05, low + 0.44), (b, y - 0.02, low + 0.464), CREAM); w.box((a, y - 0.05, high - 0.46), (b, y - 0.02, high - 0.436), CREAM)
            w.upright([(a, low), (b, low), (b, high), (a, high)], y - 0.04, GLASS); w.upright([(a, low), (b, low), (b, high), (a, high)], y - 0.042, GLASS, -1)
    # Ring window.
    circle = lambda r, n=20: [(centre + r * math.cos(2 * math.pi * i / n), ring_z + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]
    m.band(circle(0.62), circle(0.40), out, out + 0.05, STONE, joints=8)
    m.band(circle(0.40), circle(0.33), out - 0.05, out + 0.03, RED, ends=False)
    m.upright(circle(0.40)[:-1], out + 0.012, "paint#22262b@0.05")
    # Raking boards: three steps, then a deep cream coping over the front of the dormer roof.
    reach = half + 0.22; peak = apex + 0.22 * slope; angle = math.atan(slope)
    line = lambda w: [(centre - reach + w / math.sin(angle), foot - 0.02), (centre, peak - w / math.cos(angle) - 0.02), (centre + reach - w / math.sin(angle), foot - 0.02)]
    for a, b, d in ((0.0, rake * 0.42, 0.42), (rake * 0.42, rake * 0.74, 0.31), (rake * 0.74, rake, 0.17)):
        m.band(line(a), line(b), out, out + d, CREAM)
    if steps:  # corbelled bricks climb inside the rake of the south gable
        for k in (-1, 1):
            for i in range(13):
                t = (i + 0.5) / 14; w = rake + 0.10
                s, z = centre + k * (reach - w / math.sin(angle)) * (1 - t), foot + (peak - foot - w / math.cos(angle)) * t
                m.box((s, out, z - 0.16), (s - k * 0.30, out + 0.05, z - 0.02), BRICK2, "y-"); m.box((s - k * 0.02, out, z - 0.30), (s - k * 0.17, out + 0.05, z - 0.16), BRICK2, "y-")
    for k in (-1, 1):  # closes the joint between the brick and the dormer roof behind it
        a, c = (centre + k * half, foot), (centre, apex)
        m.quad((a[0], out - 0.01, a[1]), (c[0], out - 0.01, c[1]), (c[0], out - 0.95, c[1] + 0.17), (a[0], out - 0.95, a[1] + 0.05), "lumber#93714c", (-k * slope, 0, -1))
    for q, r in zip(line(0.0), line(0.0)[1:]):
        n = (q[1] - r[1], 0, r[0] - q[0])
        m.quad((q[0], out + 0.42, q[1]), (r[0], out + 0.42, r[1]), (r[0], out - 0.60, r[1]), (q[0], out - 0.60, q[1]), CREAM, n if n[2] > 0 else mul(n, -1))
        m.quad((q[0], out - 0.60, q[1]), (r[0], out - 0.60, r[1]), (r[0], out - 0.60, r[1] - 0.18), (q[0], out - 0.60, q[1] - 0.18), CREAM, (0, -1, 0))
    return pieces


def half_at(z): return 4.7 - (z - 12.1) * 0.3516


CAP_CURVE = [(0.0, 1.74), (0.05, 1.50), (0.12, 1.28), (0.23, 1.04), (0.36, 0.86), (0.52, 0.68), (0.70, 0.50), (0.86, 0.36), (1.0, 0.27)]


def finial(m, at):
    """Turned cream finial: square base, bulb, scrolls, ball, fleuron and spike. 4.1 m."""
    x, y, z = at
    for a, b, h0, h1 in ((0.42, 0.42, 0, 0.10), (0.48, 0.48, 0.10, 0.20), (0.40, 0.40, 0.20, 0.27)): m.box((x - a, y - b, z + h0), (x + a, y + b, z + h1), WHITE, "z-")
    rows = [(0.40, 0.27), (0.27, 0.42), (0.19, 0.60), (0.16, 0.80), (0.20, 0.95)]
    for (a, h0), (b, h1) in zip(rows, rows[1:]):
        for i in range(4):
            c, s = (1, 0, -1, 0)[i], (0, 1, 0, -1)[i]
            m.quad((x + c * a - s * a, y + s * a + c * a, z + h0), (x + c * a + s * a, y + s * a - c * a, z + h0), (x + c * b + s * b, y + s * b - c * b, z + h1), (x + c * b - s * b, y + s * b + c * b, z + h1), WHITE, (c, s, 0.3))
    m.lathe([(0.20, 0.95), (0.33, 1.05), (0.35, 1.18), (0.29, 1.34), (0.14, 1.44), (0.17, 1.50), (0.08, 1.56), (0.05, 1.70), (0.045, 2.35), (0.09, 2.42), (0.13, 2.52), (0.09, 2.62), (0.035, 2.70),
             (0.03, 3.25), (0.075, 3.32), (0.03, 3.40), (0.02, 3.6), (0.0, 4.15)], at, WHITE, 10)
    for i in range(4):
        c, s = math.cos(math.pi / 2 * i), math.sin(math.pi / 2 * i)
        curl = [(0.10, 1.52), (0.20, 1.66), (0.24, 1.84), (0.17, 2.02), (0.09, 1.96), (0.12, 1.86)]
        for (a, h0), (b, h1) in zip(curl, curl[1:]): m.beam((x + c * a, y + s * a, z + h0), (x + c * b, y + s * b, z + h1), 0.035, 0.05, WHITE, up=(-s, c, 0), caps=False)
        leaf_ = [(0.04, 2.86), (0.14, 2.98), (0.22, 3.12), (0.25, 3.05)]
        for (a, h0), (b, h1) in zip(leaf_, leaf_[1:]): m.beam((x + c * a, y + s * a, z + h0), (x + c * b, y + s * b, z + h1), 0.03, 0.06, WHITE, up=(-s, c, 0), caps=True)


def ridge_cap(m, frame, a, b, width=0.24):
    """A cream strip over a hip or ridge, drawn in a panel's own mesh frame."""
    o, x, y, n = frame
    q = lambda p: (sum((p[i] - o[i]) * x[i] for i in range(3)), sum((p[i] - o[i]) * y[i] for i in range(3)), sum((p[i] - o[i]) * n[i] for i in range(3)))
    lift = (0, 0, 0.045)
    m.beam(add(q(a), lift), add(q(b), lift), width, 0.09, CAP, up=(0, 0, 1))


def tower(kit, sx, sy, louvred):
    """One corner tower: steep pyramid pierced by two dormers, flared cornice, bell-curved cap and finial."""
    name = f"tower{'W' if sx > 0 else 'E'}{'S' if sy > 0 else 'N'}"
    ax, ay = sx * TX, sy * TY
    zt = 21.21
    at = lambda s, z, d: (ax + d[0] * half_at(z) - d[1] * s, ay + d[1] * half_at(z) + d[0] * s, z)
    dormer = lambda z: (19.20 - z) / 1.763
    hatches = []
    for d in ((sx, 0), (0, sy), (-sx, 0), (0, -sy)):
        outer = d in ((sx, 0), (0, sy)); tag = "WESN"[(0 if d[0] > 0 else 1) if d[0] else (2 if d[1] > 0 else 3)]
        P = lambda *pts: [at(s, z, d) for s, z in pts]
        h = half_at
        base = 12.1
        if outer:
            sheets = [P((-h(base), base), (-dormer(base), base), (0, 19.2), (-h(19.2), 19.2)), P((dormer(base), base), (h(base), base), (h(19.2), 19.2), (0, 19.2)), P((-h(19.2), 19.2), (h(19.2), 19.2), (h(zt), zt), (-h(zt), zt))]
        else:
            # Gap for the attic doorway, hidden under the main roof, and a hatch out to the roof higher up.
            away = 1 if (d[0] * 0 - d[1] * sx + d[0] * sy) > 0 else -1  # the side nearer the building's outside
            g0, g1 = sorted((-away * 0.6, -away * 2.0)) if d[0] else sorted((away * 2.0, away * 3.4))
            top = 13.55
            sheets = [P((-h(base), base), (g0, base), (g0, top), (-h(top), top)), P((g1, base), (h(base), base), (h(top), top), (g1, top)), P((-h(top), top), (h(top), top), (h(18.6), 18.6), (-h(18.6), 18.6))]
            if d[0] == 0:
                c = -d[1] * sx * 0.75
                k0, k1 = c - 0.62, c + 0.62
                sheets += [P((-h(18.6), 18.6), (k0, 18.6), (k0, 20.75), (-h(20.75), 20.75)), P((k1, 18.6), (h(18.6), 18.6), (h(20.75), 20.75), (k1, 20.75)), P((-h(20.75), 20.75), (h(20.75), 20.75), (h(zt), zt), (-h(zt), zt))]
                hatches.append(P((k0, 18.6), (k1, 18.6), (k1, 20.75), (k0, 20.75)))
            else: sheets += [P((-h(18.6), 18.6), (h(18.6), 18.6), (h(zt), zt), (-h(zt), zt))]
        for i, sheet in enumerate(sheets):
            made = kit.slope(f"{name}.{tag}{i}", sheet, "trussShingle", 3, ROOF, step=(4.8, 3.4), thickness=0.18)
            for p in made:
                low = {round(q[1], 3) for q in p.cell}
                o, x, y, n = p.frame
                pts3 = [tuple(o[k] + x[k] * u + y[k] * v for k in range(3)) for u, v in p.cell]
                for a, b in zip(pts3, pts3[1:] + pts3[:1]):  # hips on both sides of every face
                    if abs(a[2] - b[2]) < 0.05: continue
                    rel = [(q[0] - ax) * -d[1] + (q[1] - ay) * d[0] for q in (a, b)]
                    if all(abs(abs(r) - h(q[2])) < 0.03 for r, q in zip(rel, (a, b))): ridge_cap(p.mesh(o), p.frame, a, b)
    for i, sheet in enumerate(hatches): kit.slope(f"{name}.hatch", sheet, "woodDoor", 3, ROOF, step=(9, 9), thickness=0.08)
    # Flared cornice and cap. Four roof panels carry the curved faces.
    z2, z3 = 22.11, 25.57
    for k, d in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        pt = lambda s, z, h: (ax + d[0] * h - d[1] * s, ay + d[1] * h + d[0] * s, z)
        sheet = [pt(-1.5, zt, 1.5), pt(1.5, zt, 1.5), pt(0.27, z3, 0.27), pt(-0.27, z3, 0.27)]
        p = kit.slope(f"{name}.cap{k}", sheet, "trussShingle", 4, ROOF, step=(9, 9), thickness=0.2, back="lumber#8f6b47")[0]
        p.meshes.clear()
        o, x, y, n = p.frame
        q = lambda w: tuple(sum((w[i] - o[i]) * v[i] for i in range(3)) for v in (x, y, n))
        m = p.mesh(o)
        rows = [[q(pt(-h, z2 + t * (z3 - z2), h)), q(pt(0, z2 + t * (z3 - z2), h)), q(pt(h, z2 + t * (z3 - z2), h))] for t, h in CAP_CURVE]
        m.grid(rows, ROOF, q(add(o, (d[0], d[1], 0.5))))
        for a, b in zip(CAP_CURVE, CAP_CURVE[1:]): m.beam(q(pt(-a[1], z2 + a[0] * (z3 - z2) + 0.02, a[1])), q(pt(-b[1], z2 + b[0] * (z3 - z2) + 0.02, b[1])), 0.16, 0.08, CAP, up=(0, 0, 1), caps=False)
        shape = [(1.50, zt - 0.03), (1.56, zt), (1.56, zt + 0.24), (1.60, zt + 0.32), (1.72, zt + 0.46), (1.80, zt + 0.52), (1.80, zt + 0.66), (1.88, zt + 0.74), (1.90, zt + 0.88), (1.74, zt + 0.94)]
        for (h0, a), (h1, b) in zip(shape, shape[1:]):
            m.face([q(pt(-h0, a, h0)), q(pt(h0, a, h0)), q(pt(h1, b, h1)), q(pt(-h1, b, h1))], CREAM, tuple(sum(w * v[i] for i, w in enumerate((d[0] * (b - a), d[1] * (b - a), h0 - h1))) for v in (x, y, n)))
        p.mesh(o).face([q(pt(-1.5, zt, 1.5)), q(pt(1.5, zt, 1.5)), q(pt(0.2, z3 - 0.2, 0.2)), q(pt(-0.2, z3 - 0.2, 0.2))], "lumber#8f6b47", (0, 0, -1))
    top = kit.panel(f"{name}.finial", "parapet", "woodPost", (ax, ay, z3 + 0.45), size=(0.6, 0.9, 0.6), storey=5, supports=",".join(f"{name}.cap{k}.0.0" for k in range(4)))
    finial(top.mesh((ax, ay, z3)), (0, 0, 0))


def dormer_roof(kit, name, axis, d, front, half=4.0, apex=19.2, foot=12.42):
    """The red roof behind a corner gable, running back into the pyramid."""
    ax, ay = axis
    slope = (apex - foot) / half
    side = (-d[1], d[0])
    pt = lambda s, back, z: (ax + d[0] * back + side[0] * s, ay + d[1] * back + side[1] * s, z)
    for k in (-1, 1):
        sheet = [pt(k * half, front, foot), pt(0, front, apex), pt(0, half_at(apex) - 0.05, apex), pt(k * half, half_at(foot) - 0.05, foot)]
        kit.slope(f"{name}.{'a' if k < 0 else 'b'}", sheet, "trussShingle", 3, ROOF, step=(3.4, 4.2), thickness=0.16)


def shell(kit):
    F = lambda *a: Facade(kit, *a)
    fronts = {}
    # South, walking west. East pavilion first.
    f = fronts["SE"] = F("SE", (-XW, YS), (-XP, YS), 1, 1); foundation(kit, f, vents=(1,)); pavilion_bays(kit, f, 0, f.length, True, blinds=(0.5, 0.35, 0.45, 0.9, 0.6, 0.9))
    f = fronts["SW"] = F("SW", (XP, YS), (XW, YS), 1, 1); foundation(kit, f, vents=(1,)); pavilion_bays(kit, f, 0, f.length, False, blinds=(0.5, 0.45, 0.5, 0.95, 0.95, 0.95))
    slab = next(p for p in kit.panels if p.name == "SW.base.2")
    m = f.mesh(slab); s0 = f.length - 1.45
    m.box((s0, 0.10, -0.30), (s0 + 1.15, 0.125, 0.27), "slate#5d6663@0.3", "y-")
    for i, (line, h) in enumerate((("OLD MAIN", 0.085), ("1903", 0.07), ("E. NORTHCRAFT, ARCHITECT", 0.045), ("FISCHER & LAMBIE, BUILDERS", 0.045))):
        m.text(line, (s0 + 0.575, 0.126, 0.14 - i * 0.115), h, "stucco#c9c6ba", 0.002, right=(-1, 0, 0), fit=1.15, font="serif")
    f = fronts["NW"] = F("NW", (XW, -YN), (XP, -YN), 1, 1); foundation(kit, f); pavilion_bays(kit, f, 0, f.length, True, blinds=(0.6, 0.4, 0.6, 0.5, 0.8, 0.5))
    f = fronts["NE"] = F("NE", (-XP, -YN), (-XW, -YN), 1, 1); foundation(kit, f, vents=(1,)); pavilion_bays(kit, f, 0, f.length, False, blinds=(0.4, 0.7, 0.4, 0.6, 0.4, 0.8))
    # Returns between the pavilions and the recessed walls, one window on each floor.
    for name, a, b, m0, m1 in (("SEr", (-XP, YS), (-XP, YR), 1, -1), ("SWr", (XP, YR), (XP, YS), -1, 1), ("NWr", (XP, -YN), (XP, -YM), 1, -1), ("NEr", (-XP, -YM), (-XP, -YN), -1, 1)):
        f = fronts[name] = F(name, a, b, m0, m1); foundation(kit, f)
        c = f.length / 2 + (0.1 if m0 < 0 else -0.1)
        lower_bay(kit, f, 0, 0, f.length, (c, 0.50)); _, m, _, _ = upper_bay(kit, f, 0, 0, f.length, (c, 0.50))
        s = 0.16 if m0 < 0 else f.length - 0.16
        downpipe(m, s)
    # Recessed south walls and the sides of the centre pavilion: small panes above, where the great hall was.
    for name, a, b in (("RE", (-XP, YR), (-XC, YR)), ("RW", (XC, YR), (XP, YR))):
        f = fronts[name] = F(name, a, b, -1, -1); foundation(kit, f, vents=(0,))
        at = [f.length / 2 - 2.78, f.length / 2, f.length / 2 + 2.78]
        for i, (s0, s1) in enumerate(spans(f.length, at)):
            bumps = [(at[k] + 0.92, at[k + 1] - 0.92) for k in (0, 1)]
            lower_bay(kit, f, i, s0, s1, (at[i], 0.55), bumps=bumps, blinds=(0.2, 0, 0.35)[i])
            upper_bay(kit, f, i, s0, s1, (at[i], 0.55), bumps=bumps, style="multi")
    for name, a, b, m0, m1 in (("CE", (-XC, YR), (-XC, YC), -1, 1), ("CW", (XC, YC), (XC, YR), 1, -1)):
        f = fronts[name] = F(name, a, b, m0, m1); foundation(kit, f)
        c = 1.75 if m0 < 0 else f.length - 1.75
        lower_bay(kit, f, 0, 0, f.length, (c, 0.55)); _, m, _, _ = upper_bay(kit, f, 0, 0, f.length, (c, 0.55), style="multi")
        downpipe(m, 0.16 if m0 < 0 else f.length - 0.16)
    centre_front(kit, fronts)
    # West and east ends: pavilion, middle with bricked-up arches, pavilion, all in one plane.
    for name, a, b in (("W", (XW, YS), (XW, -YN)), ("E", (-XW, -YN), (-XW, YS))):
        f = fronts[name] = F(name, a, b, 1, 1); foundation(kit, f)
        mid = f.length / 2
        j0, j1 = mid - 5.84, mid + 5.84
        pavilion_bays(kit, f, 0, j0, True, 0, blinds=(0.5, 0.65, 0.4, 0.8, 0.95, 0.8)); pavilion_bays(kit, f, j1, f.length, False, 6, blinds=(0.5, 0.35, 0.6, 0.95, 0.95, 0.95))
        half = 0.78
        edges = [j0, mid - 1.86, mid + 1.86, j1]
        for i, c in enumerate((mid - 3.72, mid, mid + 3.72)):
            s0, s1 = edges[i], edges[i + 1]
            if i == 1:
                p, m, _, arch = lower_bay(kit, f, 4, s0, s1, door=(mid, half), plain=True)
                fanlight(kit, f, f"{name}.fan", arch, 2.95, 0)
                entrance_leaf(kit, f, p, arch, open_=name == "W")
                for k in (-1, 1):
                    a, b = sorted((mid + k * (half + 0.10), mid + k * 1.86))
                    slots(m, a, b, 3, 1.10, 2.90); door_band(m, a, b)
                    s = mid + k * 1.76
                    m.face([(s - 0.43, 0.05, 5.02), (s + 0.43, 0.05, 5.02), (s, 0.05, 4.38)], STONE, (0, 1, 0))
                    for u, v in (((s - 0.43, 5.02), (s, 4.38)), ((s, 4.38), (s + 0.43, 5.02)), ((s + 0.43, 5.02), (s - 0.43, 5.02))):
                        m.quad((u[0], 0, u[1]), (v[0], 0, v[1]), (v[0], 0.05, v[1]), (u[0], 0.05, u[1]), STONE, (u[1] - v[1], 0, v[0] - u[0]) if u[1] != v[1] else (0, 0, 1))
                _, m, _, _ = upper_bay(kit, f, 4, s0, s1, (mid, 0.62), tall=True, bumps=[(s0, mid - 0.9), (mid + 0.9, s1)])
            else:
                p, m, _, _ = lower_bay(kit, f, 3 + i, s0, s1, blind=c, plain=True)
                for a, b in ((s0 + 0.35, c - 0.86), (c + 0.86, s1 - 0.35)):
                    if b - a > 0.5: slots(m, a, b, 2 if b - a < 1 else 3, 1.10, 2.90)
                    door_band(m, a, b)
                _, m, _, _ = upper_bay(kit, f, 3 + i, s0, s1, blind=c, bumps=[(s0, c - 1.0), (c + 1.0, s1)])
                downpipe(m, j0 if i == 0 else j1)
    north(kit, fronts)
    # Corner dormers. They sit on the cornice, centred on the tower axis.
    for sx in (-1, 1):
        for sy in (-1, 1):
            tower(kit, sx, sy, sx > 0)
            e = fronts["W" if sx > 0 else "E"]
            s = YS - sy * TY if sx > 0 else sy * TY + YN
            gable(kit, e, s, 3.80, EAVE, 19.0, 2, louvre=sx > 0, name=f"dormer{'W' if sx > 0 else 'E'}{'s' if sy > 0 else 'n'}")
            dormer_roof(kit, f"droof{'W' if sx > 0 else 'E'}{'s' if sy > 0 else 'n'}", (sx * TX, sy * TY), (sx, 0), XW - TX - 0.5)
            g = fronts[("S" if sy > 0 else "N") + ("W" if sx > 0 else "E")]
            s = (sx * TX - g.a[0]) * g.dir[0]
            gable(kit, g, s, 3.80, EAVE, 19.0, 2, name=f"dormer{'S' if sy > 0 else 'N'}{'w' if sx > 0 else 'e'}")
            dormer_roof(kit, f"droof{'S' if sy > 0 else 'N'}{'w' if sx > 0 else 'e'}", (sx * TX, sy * TY), (0, sy), (YS if sy > 0 else YN) - TY - 0.5)
            # The box gutter shows as a block on each corner.
            q = next(p for p in kit.panels if p.name == f"{g.name}.1.{0 if (sx > 0) != (sy > 0) else 2}")
            m = g.mesh(q)
            end = g.length if (g.dir[0] * sx > 0) else 0.0
            a, b = sorted((end - math.copysign(0.95, end - 0.1), end + math.copysign(0.5, end - 0.1)))
            m.box((a, -0.95, 12.43), (b, 0.5, 12.80), CREAM, "z-"); m.box((a - 0.03, -0.98, 12.74), (b + 0.03, 0.53, 12.80), CREAM)
    roofs(kit)
    return fronts


def entrance_leaf(kit, f, wall, arch, open_=True):
    """The narrow half-glass door with its side window. Standing open it is only scenery; shut, it is a door to break."""
    c, h = arch.c, arch.half
    side = f.panel(f"{f.name}.sidelight", c + h - 0.52, c + h, F0, 2.95, "woodDoor", 0.08, 0, kind="window", out=-0.18)
    m = f.mesh(side)
    m.box((c + h - 0.075, -0.32, F0), (c + h, -0.15, 2.95), RED); m.box((c + h - 0.52, -0.27, F0), (c + h - 0.075, -0.20, F0 + 0.95), CREAM)
    m.box((c + h - 0.52, -0.27, F0 + 0.95), (c + h - 0.46, -0.20, 2.95), CREAM); m.box((c + h - 0.14, -0.27, F0 + 0.95), (c + h - 0.075, -0.20, 2.95), CREAM)
    pane = [(c + h - 0.46, F0 + 0.95), (c + h - 0.14, F0 + 0.95), (c + h - 0.14, 2.95), (c + h - 0.46, 2.95)]
    m.upright(pane, -0.235, GLASS); m.upright(pane, -0.237, GLASS, -1)
    w = f.mesh(wall)
    w.box((c - h, -0.32, F0), (c - h + 0.06, -0.15, 2.95), RED)
    if open_:  # swung in against the jamb
        x = c - h + 0.05
        w.box((x, -1.02, F0 + 0.02), (x + 0.045, -0.24, 2.92), CREAM); w.box((x + 0.045, -0.90, F0 + 1.0), (x + 0.05, -0.36, 2.75), "paint#2a3136@0.05", "x-")
        w.box((x + 0.045, -0.94, F0 + 0.95), (x + 0.11, -0.32, F0 + 1.02), IRON)
    else:
        d = f.panel(f"{f.name}.door", c - h + 0.06, c + h - 0.52, F0, 2.95, "woodDoor", 0.05, 0, kind="door", out=-0.20)
        leaf(f.mesh(d), c - h + 0.06, c + h - 0.52, F0, 2.95, -0.20, 1, ((0.2, 0.85), (1.0, 2.25)), handle=c + h - 0.62)


def centre_front(kit, fronts):
    """The south centre pavilion: three pairs of doors, pointed windows, corbel arcade, tall gable and spire block."""
    f = fronts["C"] = Facade(kit, "C", (-XC, YC), (XC, YC), 1, 1)
    foundation(kit, f, 3.7)
    mid = f.length / 2; at = [mid - 3.07, mid, mid + 3.07]
    for i, (s0, s1) in enumerate(((0, mid - 1.535), (mid - 1.535, mid + 1.535), (mid + 1.535, f.length))):
        p, m, b, arch = lower_bay(kit, f, i, s0, s1, door=(at[i], 0.84), plain=True)
        fanlight(kit, f, f"C.fan{i}", arch, 3.50, 0)
        for a, c, n in ((s0 if i else s0 + 1.0, at[i] - 0.95, 1 if i else 2), (at[i] + 0.95, s1 if i < 2 else s1 - 1.0, 1 if i < 2 else 2)):
            joint = a if a in (s0,) and i else c if c in (s1,) and i < 2 else None
            slots(m, a, c, n, 1.10, 2.90, joint is not None and sorted([joint, joint + (0.33 if joint == a else -0.33)])); door_band(m, a, c)
        if i == 1:  # the middle pair stands open
            for k in (-1, 1):
                x = at[i] + k * 0.80
                m.box((x - 0.022, -1.02, F0 + 0.02), (x + 0.022, -0.24, 3.48), CREAM)
                m.box((x - k * 0.022, -0.90, F0 + 1.45), (x - k * 0.027, -0.36, F0 + 2.15), "paint#2a3136@0.05")
        else:
            d = f.panel(f"C.door{i}", at[i] - 0.84, at[i] + 0.84, F0, 3.50, "woodDoor", 0.05, 0, kind="door", out=-0.20)
            dm = f.mesh(d)
            for a, c in ((at[i] - 0.78, at[i] - 0.004), (at[i] + 0.004, at[i] + 0.78)): leaf(dm, a, c, F0, 3.50, -0.20, handle=at[i] - 0.09 if a < at[i] - 0.5 else None)
            for k in (-1, 1): dm.box((at[i] + k * 0.78, -0.32, F0), (at[i] + k * 0.84, -0.15, 3.50), RED)
        tall = i == 1
        _, m, _, win = upper_bay(kit, f, i, s0, s1, (at[i], 0.70 if tall else 0.64), bumps=[(at[0] + 1.0, at[1] - 1.0), (at[1] + 1.0, at[2] - 1.0)], style="gothic", tall=False, cornice=False, pointed=(8.95, 1.02) if tall else (8.75, 0.95))
        # Slot between the windows, corbel arcade above, stone sill under the gable.
        for z0, n, shift in ((11.52, 7, 0.0), (10.86, 8, -0.5)):
            w = (f.length - 2.0) / 7; r = w * 0.40
            for k in range(n):
                c = 1.0 + w * (k + 0.5 + shift)
                if not s0 <= c < s1 or c - r < 0.98 or c + r > f.length - 0.98: continue
                crown = lambda q: [(c - q, z0), *[(c - q * math.cos(math.pi * j / 8), z0 + 0.12 + q * math.sin(math.pi * j / 8)) for j in range(9)], (c + q, z0)]
                m.band(crown(r), crown(r - 0.11), 0, 0.08, BRICK2)
                for d in (-1, 1): m.box((c + d * (r - 0.055) - 0.13, 0, z0 - 0.09), (c + d * (r - 0.055) + 0.13, 0.05, z0), BRICK2, "y-")
        for g in (mid - 1.535, mid + 1.535):  # tall slots between the windows
            a, c = max(g - 0.10, s0), min(g + 0.10, s1)
            if c - a > 0.05: m.box((a, 0, 6.98), (c, 0.052, 9.32), "brickTan#8d774c@0.4", "y-"); m.box((a, 0.052, 9.32), (c, 0.06, 9.40), BRICK2, "y-")
        for z, o in ((12.14, 0.08), (12.24, 0.11), (12.34, 0.14)): m.box((max(s0, 0.95), 0, z), (min(s1, f.length - 0.95), o, z + 0.07), BRICK2, "y-")
        m.quad((s0, 0, 11.72), (s1, 0, 11.72), (s1, 0, 12.62), (s0, 0, 12.62), BRICK, (0, 1, 0))
        m.box((max(s0, 0.95), 0, 12.45), (min(s1, f.length - 0.95), 0.17, 12.62), STONE, "y-")
    # Brick piers with cream caps.
    for k, s0 in ((0, 0.0), (1, f.length - 1.0)):
        for row, (z0, z1) in enumerate(((GROUND, 5.35), (5.35, 13.30))):
            p = f.panel(f"C.pier{k}{row}", s0, s0 + 1.0, z0, z1, "brick", 0.42, row, kind="column", out=0.32)
            m = f.mesh(p)
            low = max(z0, PLINTH_TOP)
            m.box((s0, 0, low), (s0 + 1.0, 0.32, z1), BRICK, "z- z+ y-")
            m.box((s0 + 0.22, 0.32, low + 0.7), (s0 + 0.34, 0.325, z1 - 1.0), "paint#5d4a2e@0.2", "y-"); m.box((s0 + 0.66, 0.32, low + 0.7), (s0 + 0.78, 0.325, z1 - 1.0), "paint#5d4a2e@0.2", "y-")
            if row == 0: m.box((s0 - 0.08, 0, z0), (s0 + 1.08, 0.42, PLINTH_TOP), PLINTH, "y- z-"); m.box((s0 - 0.05, 0, 0.97), (s0 + 1.05, 0.37, 1.10), STONE, "y-")
            else:
                m.box((s0 - 0.05, 0, 6.17), (s0 + 1.05, 0.38, 6.37), STONE, "y-")
                m.box((s0, -1.0, WALL_TOP), (s0 + 1.0, 0, z1), BRICK, "z- z+")
                for z, o in ((13.30, 0.04), (13.46, 0.10), (13.60, 0.18), (13.74, 0.18), (13.84, 0.26), (13.98, 0.26)):
                    m.box((s0 - o, -1.0 - o, z), (s0 + 1.0 + o, 0.32 + o, z + 0.15), CREAM)
                m.box((s0 - 0.14, -1.1, 14.12), (s0 + 1.14, 0.44, 14.24), CREAM)
    gable(kit, f, mid, 4.55, 12.62, 21.0, 2, steps=True, out=0.02, name="gableC", rake=0.62, seat=12.62)
    # Coping behind the rake, then the spire block with its trefoil niches.
    p = kit.panel("spire", "parapet", "limestone", (0, YC - 0.1, 23.0), size=(1.0, 3.6, 0.95), storey=5, supports="gableC.m")
    m = p.mesh((0, YC - 0.1, 0))
    prof = [(1.02, 20.55), (0.74, 21.15), (0.56, 21.8), (0.50, 22.5), (0.48, 24.10)]
    for (a, z0), (b, z1) in zip(prof, prof[1:]):
        for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            da, db = (0.5, 0.5) if sy == 0 else (a, b)
            wa, wb = (a, b) if sy == 0 else (0.5, 0.5)
            if sy: pts = [(-a, sy * 0.5, z0), (a, sy * 0.5, z0), (b, sy * 0.5, z1), (-b, sy * 0.5, z1)]
            else: pts = [(sx * a, -0.5, z0), (sx * a, 0.5, z0), (sx * b, 0.5, z1), (sx * b, -0.5, z1)]
            m.face(pts, CREAM, (sx, sy, 0.2))
    m.box((-0.62, -0.62, 24.10), (0.62, 0.62, 24.24), CREAM); m.box((-0.56, -0.56, 24.24), (0.56, 0.56, 24.62), CREAM, "z- z+")
    for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        pt = lambda s, z, d: (sx * d - sy * s, sy * d + sx * s, z)
        m.face([pt(-0.56, 24.62, 0.56), pt(0.56, 24.62, 0.56), pt(0, 25.85, 0.56)], CREAM, (sx, sy, 0))
        for cx, cz in ((0, 24.98), (-0.12, 24.76), (0.12, 24.76)):
            m.face([pt(cx + 0.12 * math.cos(a), cz + 0.12 * math.sin(a), 0.565) for a in [i * math.pi / 5 for i in range(10)]], "paint#3a1512@0.1", (sx, sy, 0))
        for k in (-1, 1):
            m.beam(pt(k * 0.66, 24.52, 0.60), pt(0, 25.97, 0.60), 0.14, 0.10, CREAM, up=(sx, sy, 0))
            m.face([pt(k * 0.60, 24.62, 0.56), pt(0, 25.92, 0.56), pt(0, 25.92, 0), pt(k * 0.60, 24.62, 0)], ROOF, pt(k, 0.5, 0))


def north(kit, fronts):
    """Service side. Brick piers mark the middle three bays, whose upper windows are pointed."""
    f = fronts["Nm"] = Facade(kit, "Nm", (XP, -YM), (-XP, -YM), -1, -1)
    foundation(kit, f)
    mid = f.length / 2
    at = [mid - 11.9, mid - 9.25, mid - 6.6, mid - 2.6, mid, mid + 2.6, mid + 6.6, mid + 9.25, mid + 11.9]
    edges = [0, mid - 10.58, mid - 7.92, mid - 4.9, mid - 1.3, mid + 1.3, mid + 4.9, mid + 7.92, mid + 10.58, f.length]
    for i, c in enumerate(at):
        s0, s1 = edges[i], edges[i + 1]
        centre = 3 <= i <= 5
        if i == 5: lower_bay(kit, f, i, s0, s1)
        else: lower_bay(kit, f, i, s0, s1, (c, 0.55), blinds=0.4 * (i % 2))
        _, m, _, _ = upper_bay(kit, f, i, s0, s1, (c, 0.62 if centre else 0.55), style="gothic" if centre else "multi", pointed=((8.95, 1.02) if i == 4 else (8.8, 0.95)) if centre else None)
    for k, c in ((0, mid - 4.9), (1, mid + 4.9)):
        for row, (z0, z1) in enumerate(((GROUND, 5.35), (5.35, 10.75))):
            p = f.panel(f"Nm.pier{k}{row}", c - 0.5, c + 0.5, z0, z1, "brick", 0.34, row, kind="column", out=0.30)
            m = f.mesh(p)
            m.box((c - 0.5, 0, max(z0, PLINTH_TOP)), (c + 0.5, 0.30, z1), BRICK, "y- z-" + (" z+" if row == 0 else ""))
            for z in (RIBS0[:6] if row == 0 else RIBS1): m.box((c - 0.535, 0, z), (c + 0.535, 0.335, z + 0.07), BRICK2, "y-")
            m.box((c - 0.55, 0, 0.97 if row == 0 else 6.17), (c + 0.55, 0.36, 1.10 if row == 0 else 6.37), STONE, "y-")
            if row == 0: m.box((c - 0.58, 0, z0), (c + 0.58, 0.40, PLINTH_TOP), PLINTH, "y- z-")
            else: m.face([(c - 0.5, 0.30, z1), (c + 0.5, 0.30, z1), (c + 0.5, 0, z1 + 0.4), (c - 0.5, 0, z1 + 0.4)], STONE, (0, 0.8, 0.6))


RIDGE, RY, RX = 23.92, -0.24, 15.2


def roofs(kit):
    """The big hip, the cross roof behind the south gable, vents and ridge caps."""
    S = lambda y: EAVE + (11.30 - y) * (RIDGE - EAVE) / (11.30 - RY)
    N = lambda u: EAVE + (11.80 - u) * (RIDGE - EAVE) / (11.80 + RY)
    W = lambda x: EAVE + (24.70 - abs(x)) * (RIDGE - EAVE) / (24.70 - RX)
    def capped(lines):
        def each(p, cell):
            o, x, y, n = p.frame
            pts3 = [tuple(o[k] + x[k] * u + y[k] * v for k in range(3)) for u, v in cell]
            for a, b in zip(pts3, pts3[1:] + pts3[:1]):
                for c, d in lines:
                    run = unit((d[0] - c[0], d[1] - c[1], d[2] - c[2]))
                    off = lambda q: math.sqrt(max(0, sum((q[k] - c[k]) ** 2 for k in range(3)) - sum((q[k] - c[k]) * run[k] for k in range(3)) ** 2))
                    if off(a) < 0.03 and off(b) < 0.03: ridge_cap(p.mesh(o), p.frame, a, b)
        return each
    hipW = [((sx * 24.70, 11.30, EAVE), (sx * RX, RY, RIDGE)) for sx in (-1, 1)]
    hipN = [((sx * 24.70, -11.80, EAVE), (sx * RX, RY, RIDGE)) for sx in (-1, 1)]
    ridge = ((-RX, RY, RIDGE), (RX, RY, RIDGE))
    s = lambda x, y: (x, y, S(y)); n = lambda x, u: (x, -u, N(u)); w = lambda x, y: (x, y, W(x))
    valley = lambda y: XC * (y - 1.99) / (11.30 - 1.99)
    for k in (-1, 1):
        tag = "W" if k > 0 else "E"
        kit.slope(f"roof.S{tag}0", [s(k * XC, 11.30), s(k * 15.28, 11.30), s(k * 16.84, 6.857), s(k * valley(6.857), 6.857)], "trussShingle", 3, ROOF)
        kit.slope(f"roof.S{tag}1", [s(k * valley(6.857), 6.857), s(k * 21.04, 6.857), s(k * 17.04, 1.99), s(0, 1.99)], "trussShingle", 3, ROOF, each=capped(hipW))
        kit.slope(f"roof.{tag}", [w(k * 24.70, 5.30), w(k * 21.04, 6.857), (k * RX, RY, RIDGE), w(k * 20.75, -7.0), w(k * 24.70, -5.32)], "trussShingle", 3, ROOF)
        kit.slope(f"roof.X{tag}", [(0, YC - 0.55, 21.70), (k * XC, YC - 0.55, EAVE), (k * XC, 11.30, EAVE), (0, 1.99, 21.70)], "trussShingle", 3, ROOF, each=capped([((0, YC, 21.70), (0, 1.99, 21.70))] if k > 0 else []))
    kit.slope("roof.S2", [s(-17.04, 1.99), s(17.04, 1.99), s(RX, RY), s(-RX, RY)], "trussShingle", 3, ROOF, each=capped(hipW + [ridge]))
    kit.slope("roof.N0", [n(-15.28, 11.80), n(15.28, 11.80), n(16.96, 7.0), n(-16.96, 7.0)], "trussShingle", 3, ROOF)
    kit.slope("roof.N1", [n(-20.75, 7.0), n(20.75, 7.0), n(RX, -RY), n(-RX, -RY)], "trussShingle", 3, ROOF, each=capped(hipN))
    # Dark red vents beside the ridge, as on the restored roof.
    for x in (13.9, 8.6, 1.2, -6.5, -12.5):
        p = min((q for q in kit.panels if q.name.startswith("roof.N1") or q.name.startswith("roof.W") and x > 13), key=lambda q: math.dist(q.center, (x, -1.2, 23)))
        o, X, Y, nn = p.frame
        q = lambda v: tuple(sum((v[i] - o[i]) * e[i] for i in range(3)) for e in (X, Y, nn))
        base = (x, -1.0, N(1.0)) if x < 13 else (15.9, RY, W(15.9))
        m = p.mesh(o); up = lambda h: q((base[0], base[1], base[2] + h))
        for r0, r1, a, b in ((0.16, 0.16, -0.3, 0.55), (0.30, 0.26, 0.55, 0.68), (0.26, 0.05, 0.68, 0.84), (0.05, 0.05, 0.84, 0.95)): m.tube(up(a), up(b), r0, "paint#4a1916@0.3", 10, r1)


def far(m):
    """Silhouette for the view from town: body, dormers, towers, spire."""
    def prism(x0, x1, y0, y1, z0, z1): m.box((x0, y0, z0), (x1, y1, z1), BRICK, "z-")
    prism(-XP, XP, -YM, YR, GROUND, EAVE); prism(-XC, XC, YR, YC, GROUND, EAVE)
    ridge = [(-RX, RY, RIDGE), (RX, RY, RIDGE)]
    e = [(-24.7, 11.3, EAVE), (24.7, 11.3, EAVE), (24.7, -11.8, EAVE), (-24.7, -11.8, EAVE)]
    m.face([e[0], e[1], ridge[1], ridge[0]], ROOF, (0, 1, 1)); m.face([e[3], e[2], ridge[1], ridge[0]], ROOF, (0, -1, 1))
    m.face([e[1], e[2], ridge[1]], ROOF, (1, 0, 1)); m.face([e[0], e[3], ridge[0]], ROOF, (-1, 0, 1))
    for k in (-1, 1): m.face([(0, YC, 21.7), (k * XC, YC, EAVE), (k * XC, 11.3, EAVE), (0, 2, 21.7)], ROOF, (k, 0, 0.5))
    m.face([(-XC, YC + 0.3, EAVE), (XC, YC + 0.3, EAVE), (XC, YC + 0.3, 14.2), (0, YC + 0.3, 21.9), (-XC, YC + 0.3, 14.2)], BRICK, (0, 1, 0))
    for k in (-1, 1): m.beam((k * 5.0, YC + 0.3, 14.3), (0, YC + 0.3, 21.8), 0.7, 0.9, CREAM, up=(0, 1, 0))
    m.box((-0.55, YC - 0.6, 21.2), (0.55, YC + 0.4, 24.7), CREAM); m.lathe([(0.75, 24.7), (0.0, 25.9)], (0, YC - 0.1, 0), CREAM, 4)
    for sx in (-1, 1):
        for sy, edge in ((-1, YN), (1, YS)):
            x0, x1 = sorted((sx * XP, sx * XW)); y0, y1 = sorted((sy * (YM if sy < 0 else YR) - sy * 6.0, sy * edge)); prism(x0, x1, y0, y1, GROUND, EAVE)
            ax, ay = sx * TX, sy * TY
            for (a, h0), (b, h1) in zip(((12.1, 4.7), (21.2, 1.5), (22.1, 1.74), (23.0, 0.95), (24.3, 0.52)), ((21.2, 1.5), (22.1, 1.86), (23.0, 0.95), (24.3, 0.52), (25.6, 0.27))):
                for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                    m.face([(ax + c * h0 - s * h0, ay + s * h0 + c * h0, a), (ax + c * h0 + s * h0, ay + s * h0 - c * h0, a), (ax + c * h1 + s * h1, ay + s * h1 - c * h1, b), (ax + c * h1 - s * h1, ay + s * h1 + c * h1, b)], CREAM if a == 21.2 else ROOF, (c, s, 0.2))
            m.lathe([(0.42, 25.57), (0.15, 26.2), (0.34, 26.75), (0.06, 27.2), (0.13, 28.1), (0.0, 29.7)], (ax, ay, 0), WHITE, 6)
            for d, front in (((sx, 0), XW), ((0, sy), edge)):
                off = front - (TX if d[0] else TY)
                pt = lambda s, b, z: (ax + d[0] * b - d[1] * s, ay + d[1] * b + d[0] * s, z)
                m.face([pt(-4, off, EAVE), pt(4, off, EAVE), pt(0, off, 19.2)], BRICK, (*d, 0))
                m.face([pt(-1.2, off + 0.02, 12.6), pt(1.2, off + 0.02, 12.6), pt(1.0, off + 0.02, 14.2), pt(0, off + 0.02, 15.1), pt(-1.0, off + 0.02, 14.2)], CREAM, (*d, 0))
                for k in (-1, 1):
                    m.face([pt(k * 4, off, EAVE), pt(0, off, 19.2), pt(0, 2.2, 19.2), pt(k * 4, 4.6, EAVE)], ROOF, pt(k, 0, 0) and (-d[1] * k, d[0] * k, 0.5))
                    m.beam(pt(k * 4, off + 0.1, EAVE), pt(0, off + 0.1, 19.3), 0.5, 0.9, CREAM, up=(*d, 0))
    # Windows as dark strips, and the pale belt and cornice.
    def strip(a, b, z0, z1, mat, n): m.quad((*a, z0), (*b, z0), (*b, z1), (*a, z1), mat, n)
    for sx in (-1, 1):
        x = sx * (XW + 0.03)
        for y0, y1 in ((-12.6, -6.9), (6.9, 12.6)): strip((x, y0), (x, y1), 6.4, 9.7, "paint#4a4a48@0.2", (sx, 0, 0)); strip((x, y0), (x, y1), 1.1, 4.5, "paint#4a4a48@0.2", (sx, 0, 0))
        strip((x * 1.012, -YN), (x * 1.012, YS), 11.75, 12.45, CREAM, (sx, 0, 0)); strip((x, -YN), (x, YS), 6.17, 6.37, STONE, (sx, 0, 0))
    for sy, edge in ((1, YS), (-1, YN)):
        for sx in (-1, 1):
            y = sy * (edge + 0.03); a, b = sx * XP, sx * XW
            strip((sx * 17.0, y), (sx * 22.5, y), 6.4, 9.7, "paint#4a4a48@0.2", (0, sy, 0)); strip((sx * 17.0, y), (sx * 22.5, y), 1.1, 4.5, "paint#4a4a48@0.2", (0, sy, 0))
            strip((a, y * 1.02), (b, y * 1.02), 11.75, 12.45, CREAM, (0, sy, 0)); strip((a, y), (b, y), 6.17, 6.37, STONE, (0, sy, 0))
