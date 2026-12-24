"""Step three: the inside, floor by floor. The lower the floor, the more finished: paint and ceilings at the bottom, bare slabs on top.

Every floor of the tower keeps three ways through from north to south: along the west windows, down the middle, along the
east windows. Walls run beside the columns, not through them, and most have two gaps.
"""
import math

from plan import *
from lab import Frame
from props import *
from shell import DROP, RISER, carriers
import shell

PAINT, PAINT2, TRIM = "paint#ddd8ca@0.12", "paint#7f9aa3@0.12", "paint#4c5459@0.12"
VINYL, LAID, CHALK = "tileFloor#c4c1b6@0.25", "tileFloor#9aa7a8@0.2", "paint#2f6fd0@0"


def wall(k, tag, a, b, look, doors=(), wide=1.4, high=2.35, set_=None):
    """A wall between rooms in one of the states a wall goes through here: studs, boards, paint; or blocks, part laid."""
    L = math.dist(a, b); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); turn = math.atan2(d[1], d[0]); n = (-d[1], d[0]); z0, top = Z[k], (LOW if k == 7 and a[0] < -19.3 else Z[k + 1]) - SLAB; cuts, s = [], 0.0
    for q in sorted(doors):
        lo, hi = max(q - wide / 2 - 0.3, s), min(q + wide / 2 + 0.3, L)
        if lo - s > 0.05: cuts.append((s, lo, None))
        cuts.append((lo, hi, q)); s = hi
    if L - s > 0.05: cuts.append((s, L, None))
    cells_ = []
    for lo, hi, q in cuts: m_ = 1 if q is not None else max(1, math.ceil((hi - lo) / 4.6 - 0.05)); cells_ += [(lo + (hi - lo) * i / m_, lo + (hi - lo) * (i + 1) / m_, q) for i in range(m_)]
    for i, (lo, hi, q) in enumerate(cells_):
        c = (a[0] + d[0] * (lo + hi) / 2, a[1] + d[1] * (lo + hi) / 2); name = f"w{k}.{tag}.{i}"; t = 0.2 if look == "block" else 0.14; mid = (lo + hi) / 2; head = z0 + high
        if look == "block":
            if q is not None: continue
            z1 = z0 + 0.6 + 0.2 * int(roll(name) * 8); p = KIT.panel(name, "partition", "block", (*c, (z0 + z1) / 2), turn, 0, (hi - lo, z1 - z0, t), k, supports=carriers(k, [c]), need=0.4); m = p.mesh((*a, 0), True); m.box((lo, -t / 2, z0), (hi, t / 2, z1), "block#aaa59b@0.18", "z-")
            if z1 - z0 < 2.0 and hi - lo > 2: m.box((lo + 0.4, -t / 2, z1), (lo + 0.4 + 0.8 * round((hi - lo) / 1.6), t / 2, z1 + 0.2), "block#aaa59b@0.18", "z-"); m.box((lo + 0.1, -t / 2 - 0.02, z1), (lo + 0.4, t / 2 + 0.02, z1 + 0.03), WET, "z-")
            continue
        at = lambda s_: (a[0] + d[0] * s_, a[1] + d[1] * s_)
        p = KIT.panel(name, "partition", "drywall", (*c, (z0 + top) / 2), turn, 0, (hi - lo, top - z0, t), k if k > 1 or inside(shell.PIT, *c) else 0, supports=carriers(k, [at(lo + 0.2), c, at(hi - 0.2)]) if k > 1 else None, opening=None if q is None else [q - wide / 2 - mid, -(top - z0) / 2, q + wide / 2 - mid, high - (top - z0) / 2], health=26 if look == "studs" else None); m = p.mesh((*a, 0), True); h = t / 2
        spans = [(lo, hi, z0, top)] if q is None else [(lo, q - wide / 2, z0, top), (q + wide / 2, hi, z0, top), (q - wide / 2, q + wide / 2, head, top)]
        if look == "studs":
            for z in (z0, top - 0.04):
                if q is None or z > z0: m.box((lo, -h, z), (hi, h, z + 0.04), STUD, "x- x+")
                else: [m.box((u, -h, z), (v, h, z + 0.04), STUD, "") for u, v in ((lo, q - wide / 2), (q + wide / 2, hi)) if v - u > 0.02]
            if q is not None: m.box((q - wide / 2, -h, head), (q + wide / 2, h, head + 0.05), STUD, "x- x+")
            j0, j1 = math.ceil((lo + 0.02) / 0.42), math.floor((hi - 0.02) / 0.42); marks = [j * 0.42 for j in range(j0, j1 + 1)] + ([q - wide / 2 - 0.05, q + wide / 2 + 0.05] if q is not None else [])
            for s_ in marks: over = q is not None and abs(s_ - q) < wide / 2; m.box((s_ - 0.022, -h, head if over else z0 + 0.04), (s_ + 0.022, h, top - 0.04), STUD, "z- z+")
            if roll(name, "first") < 0.45 and q is None:  # one side has its first row of boards
                m.box((lo + 0.02, h, z0 + 0.02), (hi - 0.02, h + 0.015, z0 + 1.22), BOARD, "z-"); m.upright([(lo + 0.02, z0 + 0.02), (hi - 0.02, z0 + 0.02), (hi - 0.02, z0 + 1.22), (lo + 0.02, z0 + 1.22)], h - 0.001, "paint#b9b3a4@0.15", -1)
            continue
        for o in (1, -1):
            finish = BOARD if look == "board" else PAINT if o > 0 else (PAINT2 if roll(tag, k) < 0.4 else PAINT)
            for u, v, w0, w1 in spans:
                if v - u < 0.01: continue
                m.upright([(u, w0), (v, w0), (v, w1), (u, w1)], h * o, finish, o)
                if look == "board":  # filler over the joints
                    for s_ in [j * 1.22 for j in range(math.ceil(u / 1.22), math.floor(v / 1.22) + 1)]:
                        if u + 0.08 < s_ < v - 0.08: m.upright([(s_ - 0.07, w0), (s_ + 0.07, w0), (s_ + 0.07, w1), (s_ - 0.07, w1)], (h + 0.003) * o, "paint#efece4@0.05", o)
                    if w0 < z0 + 1.2 < w1: m.upright([(u, z0 + 1.18), (v, z0 + 1.18), (v, z0 + 1.28), (u, z0 + 1.28)], (h + 0.003) * o, "paint#efece4@0.05", o)
                elif w0 == z0: m.box((u, min(h * o, (h + 0.015) * o), z0), (v, max(h * o, (h + 0.015) * o), z0 + 0.12), TRIM, "z-")
        if q is not None:
            for s_, e in ((q - wide / 2, 1), (q + wide / 2, -1)): m.quad((s_, -h, z0), (s_, h, z0), (s_, h, head), (s_, -h, head), STUD if look == "board" else TRIM, (e, 0, 0))
            m.quad((q - wide / 2, -h, head), (q + wide / 2, -h, head), (q + wide / 2, h, head), (q - wide / 2, h, head), STUD if look == "board" else TRIM, (0, 0, -1))
            if look == "paint":
                for o in (1, -1):
                    for u, v in ((q - wide / 2 - 0.07, q - wide / 2), (q + wide / 2, q + wide / 2 + 0.07)): m.upright([(u, z0), (v, z0), (v, head + 0.07), (u, head + 0.07)], (h + 0.012) * o, TRIM, o)
                    m.upright([(q - wide / 2, head), (q + wide / 2, head), (q + wide / 2, head + 0.07), (q - wide / 2, head + 0.07)], (h + 0.012) * o, TRIM, o)
        for s_, e in ((0, -1), (L, 1)):
            if s_ in (lo, hi): m.quad((s_, -h, z0), (s_, h, z0), (s_, h, top), (s_, -h, top), BOARD if look == "board" else PAINT, (e, 0, 0))


def hx(k, tag, y, x0, x1, look, doors=(), **more): wall(k, tag, (x0, y), (x1, y), look, [d - x0 for d in doors], **more)
def vy(k, tag, x, y0, y1, look, doors=(), **more): wall(k, tag, (x, y0), (x, y1), look, [d - y0 for d in doors], **more)


def paving(k, x0, y0, x1, y1, mat, part=1.0, e=0.012):
    """A floor finish over part of a room, cut along the slabs it lies on."""
    x1 = x0 + (x1 - x0) * part
    for r, p in FLOORS[k]:
        q = clip(clip(clip(clip(r, -1, 0, -x0), 1, 0, x1), 0, -1, -y0), 0, 1, y1)
        if len(q) > 2 and abs(area2(q)) > 0.05: p.mesh((0, 0, 0), True).face([(x, y, Z[k] + e) for x, y in q], mat, (0, 0, 1))


def ceiling(k, x0, y0, x1, y1, high=3.0, gone=0.18, tile=(1.22, 0.61), grid=True):
    """A hung ceiling with tiles still missing. The grid shows where they are."""
    nx, ny = max(1, round((x1 - x0) / tile[0])), max(1, round((y1 - y0) / tile[1])); z = Z[k] + high; a, b = (x1 - x0) / nx, (y1 - y0) / ny
    for j in range(ny):
        i = 0
        while i < nx:
            out = roll("tile", k, round(x0), i // 2, j // 2) < gone
            n = i + 1
            while n < nx and (roll("tile", k, round(x0), n // 2, j // 2) < gone) == out and (n - i) < 4: n += 1
            u0, u1, v0, v1 = x0 + a * i, x0 + a * n, y0 + b * j, y0 + b * (j + 1); m = floor(k + 1, (u0 + u1) / 2, (v0 + v1) / 2)
            if not out: m.face([(u0 + 0.012, v0 + 0.012, z), (u1 - 0.012, v0 + 0.012, z), (u1 - 0.012, v1 - 0.012, z), (u0 + 0.012, v1 - 0.012, z)], "ceilingTile#dedbd2@0.08", (0, 0, -1)); m.face([(u0, v0, z + 0.02), (u1, v0, z + 0.02), (u1, v1, z + 0.02), (u0, v1, z + 0.02)], "ceilingTile#b9b6ad@0.2", (0, 0, 1))
            i = n
    for j in range(ny + 1):
        for i, n, p, q, m in run(k, (x0, y0 + b * j), (x1, y0 + b * j)): m.face([(p[0], p[1] - 0.012, z - 0.001), (q[0], q[1] - 0.012, z - 0.001), (q[0], q[1] + 0.012, z - 0.001), (p[0], p[1] + 0.012, z - 0.001)], "paint#f0eee8@0.05", (0, 0, -1))
    for i in range(nx + 1):
        for _, n, p, q, m in run(k, (x0 + a * i, y0), (x0 + a * i, y1)): m.face([(p[0] - 0.012, p[1], z - 0.001), (p[0] + 0.012, p[1], z - 0.001), (q[0] + 0.012, q[1], z - 0.001), (q[0] - 0.012, q[1], z - 0.001)], "paint#f0eee8@0.05", (0, 0, -1))


def sheet(k, x, y, face, title, lines, w=0.9, h=1.1, field="paint#e9e6da@0.1", ink="paint#1f3f73@0.05"):
    """A printed notice on a wall: `face` is the way it looks."""
    m = floor(k, x + face[0] * 0.3, y + face[1] * 0.3); r = (-face[1], face[0], 0); z = Z[k] + 1.2; at = lambda u, v, o=0.012: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v)
    m.face([at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h)], field, (*face, 0)); m.face([at(-w / 2, h * 0.76, 0.015), at(w / 2, h * 0.76, 0.015), at(w / 2, h, 0.015), at(-w / 2, h, 0.015)], ink, (*face, 0)); m.text(title, at(0, h * 0.83, 0.016), h * 0.1, field, 0.002, right=r, fit=w - 0.06)
    for i, t in enumerate(lines): m.text(t, at(0, h * 0.62 - i * h * 0.13, 0.013), h * 0.065, ink, 0.002, right=r, fit=w - 0.08)


def plant():
    """B, the plant room: finished machines, pipes in their colours, little light."""
    k = 0; AIR = "paint#aeb6b8@0.2"
    paving(0, -28, -7.6, 27.1, 8.9, "concreteWorn#77756f@0.4"); paving(0, 19, -26.5, 23.5, -7.6, "concreteWorn#77756f@0.4")
    machine("ahu0", 0, 7.4, 5.6, 0, (5.2, 2.0, 2.3), AIR); machine("ahu1", 0, 14.6, 5.6, 0, (5.2, 2.0, 2.3), AIR); machine("chiller", 0, 8.2, -4.6, 0, (4.4, 1.5, 2.0), "paint#5c7f8f@0.2")
    machine("board", 0, -8.6, 7.9, 0, (4.0, 0.7, 2.2), "paint#8b9094@0.15", grille=False); machine("spare", 0, 25.6, -5.6, math.pi / 2, (2.2, 0.9, 1.9), "paint#6b6f6a@0.25")
    for i, x in enumerate((-15.4, -13.4)): tank(f"tank{i}", 0, x, -6.3, 0.62, 2.3)
    tank("tank2", 0, 16.2, -5.6, 0.75, 2.6, "paint#a2482c@0.25"); pump("pump0", 0, 13.0, -2.9, 0); pump("pump1", 0, 13.0, -5.9, 0); pump("pump2", 0, -8.3, -6.2, 0, "paint#3b7f4a@0.2"); pump("pump3", 0, -23.6, -6.4, 0, "paint#3b7f4a@0.2")
    machine("fire", 0, -23.4, -1.0, 0, (1.8, 0.6, 1.5), "paint#a52a22@0.2", grille=False); wrapped("wrapplant", 0, 2.8, 5.8, 0.1, (2.2, 1.4, 1.7)); stack("plantpipe", 21.0, -11.2, math.pi / 2, "pipe", 0.7, k=0); barrel("plantbar", 0, -5.0, 4.6, "paint#3b6f4a@0.25", 3); gangbox("plantbox", 0, -26.6, -3.2, math.pi / 2)
    for y, mat, r, drop in ((-1.0, "paint#2f7a48@0.2", 0.13, 0.5), (-1.5, "paint#2f7a48@0.2", 0.13, 0.5), (-2.2, "paint#2456a0@0.2", 0.09, 0.45), (3.3, RED, 0.08, 0.3)): pipe(0, (-27.6 if y < 0 else -11.0, y), (26.8 if y < 0 else 18.6, y), r, drop, mat, 8)
    for x, mat in ((-15.4, "paint#2f7a48@0.2"), (13.0, "paint#2456a0@0.2")): pipe(0, (x, -7.2), (x, -1.0), 0.09, 0.5, mat, 8)
    pipe(0, (21.9, -26.0), (21.9, -7.8), 0.09, 0.4, RED); tray(0, (19.8, -26.0), (19.8, -7.8), 0.4, 0.6); duct(0, (4.8, 5.6), (4.8, -0.6), 1.0, 0.7, 0.4); duct(0, (12.0, 5.6), (-10.6, 5.6), 1.0, 0.6, 0.35); tray(0, (-8.6, 7.2), (-8.6, -2.6), 0.5, 0.75)
    m = floor(0, 0.6, -3.8); m.face([(0.6 + 1.3 * math.cos(i * 0.7) * (1 + 0.2 * (i % 2)), -4.2 + 0.9 * math.sin(i * 0.7), Z[0] + 0.016) for i in range(9)], "paint#22262a@0", (0, 0, 1)); bucket(0, 1.6, -5.6, 2); scraps(0, -17, 0, 1.0, 6)
    bulbs(0, [(-26, -4.4), (-13, -4.4)], "plant", 0.9, 2, 300, 9); bulbs(0, [(-6, 1.4), (24, 1.4)], "plant", 0.9, 3, 300, 9); bulbs(0, [(21.2, -9), (21.2, -16)], "plant", 0.7, 2, 260, 8)
    sheet(0, -11.25, 4.4, (1, 0), "PLANT ROOM", ("EAR PROTECTION", "NO NAKED FLAME", "PUMP 2 IS OUT"))


def first():
    """L1, level with the hall: painted rooms, ceilings half hung, seats still in plastic."""
    k = 1; P = "paint"
    hx(1, "s1", 0.95, 3.9, 19.0, P, (6.2, 14.6)); vy(1, "s2", 18.3, 1.05, 8.6, P, (4.6,)); hx(1, "s3", -7.05, 3.9, 26.8, P, (7.6, 21.2)); vy(1, "s4", 11.9, -14.6, -7.15, P, (-9.4,)); hx(1, "s5", -15.0, 3.9, 10.4, "board", (6.6,)); vy(1, "s6", 27.2, -13.0, 1.7, "studs", (-9.6, -1.2))
    hx(1, "p1", 9.2, -7.2, -1.4, P, (-4.2,)); hx(1, "p2", 9.2, 2.2, 8.3, P, ()); hx(1, "p3", 18.0, -7.2, 7.8, "board", (-3.0, 4.6))
    hx(1, "n1", 0.95, -19.0, -3.9, P, (-6.4,)); hx(1, "n2", -8.3, -19.0, -3.9, "board", (-15.6, -6.2)); vy(1, "n3", -19.75, -15.8, 4.3, P, (-12.8, -3.6, 2.6)); vy(1, "n4", -11.9, -15.8, -8.4, "board", ()); vy(1, "n5", -11.9, 1.05, 8.6, "board", (4.2,))
    # Lobby behind the lime green wall.
    paving(1, 3.7, 1.05, 18.2, 8.7, "granite#8d877c@0.12", 0.62); paving(1, 12.8, 1.05, 18.2, 8.7, PAPER, 1, 0.014); machine("desk", 1, 7.2, 4.9, 0.0, (3.6, 0.9, 1.1), "planks#8a6743@0.1", "woodDoor", False, False); wrapped("seats0", 1, 13.6, 6.6, 0.2, (2.2, 1.0, 1.2)); wrapped("seats1", 1, 16.4, 3.0, 1.4, (2.0, 0.9, 1.0)); ceiling(1, 3.8, 1.1, 11.2, 8.7, 3.1, 0.22); lift_table("lifta", 1, 10.6, 2.4, 0.15, 0.9)
    # The lecture room and the room behind it.
    paving(1, 3.7, -14.8, 11.8, -7.2, VINYL); ceiling(1, 3.8, -14.8, 11.8, -7.2, 3.0, 0.12); [wrapped(f"chairs{i}", 1, 5.6 + 2.6 * (i % 2), -13.0 + 2.3 * (i // 2), 0.05 * i, (1.7, 0.8, 1.15)) for i in range(4)]; machine("lectern", 1, 10.6, -11.6, math.pi / 2, (1.6, 0.6, 1.1), "planks#8a6743@0.1", "woodDoor", False, False)
    stack("tiles0", 5.2, -18.0, 0.1, "board", 0.8, k=1); stack("tiles1", 8.4, -23.4, 0.0, "stone", 1.1, k=1); stack("doors", 5.4, -23.8, 1.57, "board", 1.2, k=1); gangbox("box1", 1, 8.8, -16.4, 0.0); cans(1, 7.2, -20.4, 9); bucket(1, 7.8, -19.4, 3)
    # The machine hall round the hole in the floor.
    stack("grating", 21.2, 1.9 - 1.6, 0.0, "board", 0.5, k=1); spool("spool1", 1, 20.4, 7.6, 0.5); lengths(1, 22.6, 0.95, 0.02, GALV, 7, 4.0, 0.06)
    # Middle corridor.
    paving(1, 3.7, -7.0, 26.9, 0.9, VINYL); paving(1, 9.0, -4.2, 26.9, -2.0, PAPER, 1, 0.015); cart("cart1", 1, 9.8, -5.6, 0.06); cart("cart2", 1, 24.6, -1.0, 1.4, 0.7); lockers("lock1", 1, 16.6, 0.52, math.pi, 6); ladder(1, 13.4, -3.0, 0.5); wrapped("copier", 1, 18.6, -5.4, 0.0, (1.1, 0.8, 1.2))
    duct(1, (4.4, -5.9), (26.0, -5.9), 0.7, 0.45, 0.35, (True, True)); pipe(1, (3.8, -0.4), (27.0, -0.4)); tray(1, (3.8, -4.4), (27.0, -4.4), 0.45, 0.45)
    # South-east rooms over the yard, still in studs.
    stack("ins1", 31.6, -5.0, 1.6, "board", 1.1, k=1); sawhorses("saw1", 1, 30.2, -9.6, 0.2); barrel("bar1", 1, 32.0, -11.6, "paint#6d7f89@0.2", 2, 1.57); lengths(1, 29.4, -1.8, 1.5, STUD, 8, 3.0); bucket(1, 28.6, -6.0, 2)
    # Slot and prow: a wide room that looks at the street.
    wrapped("sofa0", 1, 0.2, 13.0, 0.3, (2.4, 1.0, 0.95)); wrapped("sofa1", 1, 4.8, 13.4, -0.4, (2.4, 1.0, 0.95)); tower("tow1", 1, -5.6, 15.2, 0.1); stack("stone1", 5.6, 16.4, 0.0, "stone", 1.2, k=1); cart("cart3", 1, 1.0, 20.4, 0.9); sawhorses("saw2", 1, -2.4, 20.4, 0.5); bucket(1, 3.8, 21.6, 2); ladder(1, -1.6, 10.6, 1.2); paving(1, -7.2, 9.3, 8.4, 17.9, LAID, 0.45)
    # North: rooms on a corridor, the way to the core.
    paving(1, -19.6, -8.2, -3.8, 0.9, VINYL); paving(1, -27.9, -15.9, -19.8, 4.4, "concrete#8f8c84@0.3"); ceiling(1, -19.0, 1.1, -12.0, 8.7, 3.0, 0.1); ceiling(1, -19.0, -15.8, -12.0, -8.5, 3.0, 0.3); paving(1, -19.0, 1.1, -12.0, 8.7, VINYL)
    [machine(f"wc{i}", 1, -9.9 + 2.2 * i, 8.0 - 0.0, 0.0, (1.1, 0.5, 1.9), "paint#8ba3a0@0.1", "metalSheet", False, False) for i in range(3)]; machine("lab0", 1, -15.4, 4.9, 0.0, (3.4, 1.0, 0.95), "paint#6c7a80@0.1", "woodDoor", False, False); wrapped("hood", 1, -13.2, 7.9, 0.0, (1.8, 0.9, 2.0)); machine("lab1", 1, -15.8, -12.2, 0.0, (3.4, 1.0, 0.95), "paint#6c7a80@0.1", "woodDoor", False, False)
    stack("bl1", -24.2, -13.4, 0.1, "block", 1.2, k=1); gangbox("box2", 1, -26.8, 1.8, 1.57); spool("spool2", 1, -21.4, 3.2, 0.6, "paint#b3261e"); stack("sack1", -8.2, -13.6, 0.0, "sacks", 1.0, k=1); mixer("mix1", 1, -5.8, -12.4, 0.6); bucket(1, -7.0, -11.0, 3); barrel("bar2", 1, -21.0, -8.4, BLUE, 2, 1.57)
    duct(1, (-19.0, -6.6), (-3.8, -6.6), 0.6, 0.42, 0.35); pipe(1, (-27.6, -5.0), (3.6, -5.0)); tray(1, (-27.6, -3.8), (-4.0, -3.8), 0.4, 0.5)
    bulbs(1, [(5, 5.2), (17, 5.2)], "level1", 0.5, 2, 380); bulbs(1, [(4.5, -3.4), (26, -3.4)], "level1", 0.6, 3, 380); bulbs(1, [(-18, -3.0), (-4.2, -3.0)], "level1", 0.6, 2, 380); bulbs(1, [(-26, 2), (-26, -12)], "level1", 0.6, 3, 360); bulbs(1, [(1.6, 11), (1.6, 22)], "level1", 0.5, 2, 380); bulbs(1, [(30.2, -11.5), (30.2, 0)], "level1", 0.5, 3, 360); bulbs(1, [(7.4, -13.4), (7.4, -8.4)], "level1", 1.2, 1, 340, 8)
    sheet(1, 8.0, 0.86, (0, -1), "MEN AT WORK", ("HELMETS ON", "BOOTS ON", "NO RUNNING", "ON THE STAIRS")); sheet(1, -19.66, -10.4, (1, 0), "THIS LEVEL", ("PAINT IS WET", "KEEP OFF THE TILE", "MOVE IN JANUARY"))


def second():
    """L2, level with the hill: boards up and filled, first paint, the wing over the street."""
    k = 2; B, P, S = "board", "paint", "studs"
    hx(2, "s1", 0.95, 3.9, 26.8, B, (6.4, 15.4, 24.6)); vy(2, "s2", 11.9, 1.05, 8.6, P, (6.6,)); vy(2, "s3", 19.6, 1.05, 8.6, B, (3.2,)); hx(2, "s4", -7.05, 3.9, 18.4, B, (8.2, 15.6)); vy(2, "s5", 11.9, -14.6, -7.15, P, (-12.6,)); vy(2, "s6", 27.3, -13.0, 1.7, B, (-9.0, 0.4)); vy(2, "s7", 10.3, -26.2, -16.9, B, (-22.4,)); hx(2, "s8", -7.05, 27.4, 32.8, S, (31.2,))
    hx(2, "e1", 9.25, -27.7, -1.5, B, (-23.4, -13.0, -5.8)); hx(2, "e2", 9.25, 2.2, 8.3, B, ()); vy(2, "e3", -7.9, 9.4, 20.2, B, (12.2,)); vy(2, "e4", -18.4, 9.4, 14.4, B, (11.8,)); hx(2, "e5", 18.6, -7.6, 7.2, S, (0.4,))
    hx(2, "n1", 0.95, -27.6, -3.9, B, (-21.6, -7.4)); hx(2, "n2", -8.3, -19.0, -3.9, P, (-14.8, -5.8)); vy(2, "n3", -19.75, -15.8, 0.8, B, (-13.2, -3.8)); vy(2, "n4", -11.9, -15.8, -8.4, P, ()); vy(2, "n5", -11.9, 1.05, 9.1, B, (3.6,))
    for x0, y0, x1, y1, mat, part in ((3.7, -14.8, 11.8, -7.2, VINYL, 0.7), (-19.6, -15.9, -12.0, -8.4, VINYL, 1), (3.7, 1.05, 11.8, 8.7, LAID, 1), (-11.8, -15.9, -3.8, -8.4, LAID, 0.5), (-7.8, 9.4, 2.0, 18.4, "osb#b99058@0.12", 0.5)): paving(2, x0, y0, x1, y1, mat, part)
    ceiling(2, 3.8, 1.1, 11.8, 8.7, 3.0, 0.3); ceiling(2, -19.0, -15.8, -12.0, -8.5, 3.0, 0.2); ceiling(2, 4.0, -14.7, 11.8, -7.2, 3.0, 0.55)
    [machine(f"bench2{i}", 2, 7.4, 2.9 + 2.6 * i, 0.0, (3.6, 1.0, 0.95), "paint#6c7a80@0.1", "woodDoor", False, False) for i in range(2)]; wrapped("lab2w", 2, 10.6, 5.0, 1.57, (1.8, 0.8, 1.9)); [wrapped(f"desk2{i}", 2, -17.2 + 3.0 * i, -12.2, 0.0, (1.9, 1.0, 1.2)) for i in range(2)]
    stack("b2a", 15.4, 5.0, 0.1, "board", 1.0, k=2); stack("b2b", 23.4, 4.0, 1.5, "board", 1.3, k=2); cart("c2a", 2, 17.6, -3.6, 0.0); cart("c2b", 2, 7.2, -4.6, 0.08, 0.7); tower("t2a", 2, 15.0, 3.0, 0.0, 1.3); sawhorses("h2a", 2, 22.6, -4.4, 0.4); lockers("l2a", 2, 21.4, 0.55, math.pi, 5); gangbox("g2a", 2, 22.0, -8.2, 0.0); bucket(2, 13.4, -2.2, 4); scraps(2, 21.4, -2.8, 1.6, 12)
    stack("b2c", 30.8, -3.6, 0.2, "board", 0.9, k=2); lengths(2, 29.8, -10.4, 1.4, STUD, 9, 3.4); barrel("r2a", 2, 32.2, -11.8, "paint#6d7f89@0.2", 1); spool("s2a", 2, 29.0, 0.9, 0.45, ORANGE); stack("b2d", 6.2, -19.6, 0.0, "board", 1.4, k=2); stack("p2d", 7.4, -24.2, 0.0, "sacks", 1.0, k=2); cans(2, 5.0, -16.8, 7); ladder(2, 14.0, -24.6, 0.4); machine("panel2", 2, 14.6, -21.0, 0.0, (2.4, 0.5, 2.0), "paint#8b9094@0.15", "metalSheet", False)
    tower("t2b", 2, -2.4, 22.6 - 1.0, 0.6, 1.5); stack("b2e", -2.6, 14.0, 0.0, "board", 1.2, k=2); stack("s2e", 4.4, 15.4, 1.5, "steel", 0.6, k=2); cart("c2e", 2, -11.6, 12.0, 0.6); sawhorses("h2e", 2, -14.6, 14.0 - 1.4, 0.5); wrapped("w2e", 2, -20.4, 11.6, 0.5, (1.9, 1.0, 1.4)); bucket(2, -9.6, 16.4, 2); lengths(2, 1.6, 20.6, 0.9, STUD, 8, 3.2); ladder(2, 4.6, 11.2, 0.2)
    stack("b2n", -15.6, 4.8, 0.0, "board", 1.1, k=2); gangbox("g2n", 2, -18.4, 7.6, 0.0); cart("c2n", 2, -9.0, -3.4, 0.1); spool("s2n", 2, -5.4, 4.6, 0.55); barrel("r2n", 2, -23.8, -14.6, BLUE, 3); stack("p2n", -26.2, 3.8, 0.1, "block", 1.0, k=2); lift_table("li2n", 2, -9.6, -12.0, 0.2, 1.0); scraps(2, -24, -8, 1.8, 12); cans(2, -6.4, -10.2, 6); wrapped("w2n", 2, -24.6, 6.6, 0.1, (2.2, 1.0, 1.2))
    duct(2, (4.4, -5.9), (26.4, -5.9), 0.7, 0.45, 0.35); duct(2, (-19.0, -6.4), (-4.0, -6.4), 0.6, 0.42, 0.35); pipe(2, (-27.6, -1.0), (27.0, -1.0)); tray(2, (3.8, -4.4), (27.0, -4.4), 0.45, 0.45); tray(2, (-27.6, -2.6), (-4.0, -2.6), 0.4, 0.45); duct(2, (-10.0, 11.2), (-26.6, 11.2), 0.5, 0.36, 0.4); duct(2, (0.4, 10.4), (0.4, 24.0), 0.5, 0.36, 0.4)
    bulbs(2, [(5, -3.4), (26, -3.4)], "level2", 0.7, 3, 380); bulbs(2, [(-18.4, -4.2), (-4.2, -4.2)], "level2", 0.7, 2, 380); bulbs(2, [(14, 5), (26, 5)], "level2", 0.6, 2, 380); bulbs(2, [(-26, 12 - 1.6), (-9, 13.6)], "level2", 0.5, 3, 360); bulbs(2, [(1.8, 11), (1.8, 23)], "level2", 0.6, 2, 380); bulbs(2, [(30.4, -11.6), (30.4, 1.0)], "level2", 0.6, 3, 360); bulbs(2, [(-24, 0.2), (-24, -14.6)], "level2", 0.6, 3, 360); bulbs(2, [(14.6, -23.0), (6.0, -23.0)], "level2", 0.6, 2, 340)
    sheet(2, 12.8, 0.86, (0, -1), "LIFT IS NOT IN", ("USE THE STAIRS", "MIND THE SHAFT"))


def third():
    """L3, the terrace floor: the builders' own rooms, and studs with the first boards."""
    k = 3; B, S = "board", "studs"
    hx(3, "s1", 0.95, 3.9, 26.8, B, (5.8, 14.0, 23.4)); vy(3, "s2", 11.9, 1.05, 8.6, S, (5.6,)); vy(3, "s3", 19.6, 1.05, 8.6, B, (7.4,)); hx(3, "s4", -7.05, 3.9, 18.4, S, (6.8, 13.4)); vy(3, "s5", 11.9, -14.6, -7.15, S, (-10.6,)); vy(3, "s7", 10.3, -26.2, -16.9, S, (-19.2,))
    hx(3, "n1", 0.95, -19.0, -3.9, S, (-15.4, -5.6)); hx(3, "n2", -8.3, -19.0, -3.9, S, (-12.6,)); vy(3, "n3", -19.75, -15.8, 8.6, B, (-13.6, -4.0, 4.8)); vy(3, "n5", -11.9, 1.05, 8.6, S, (4.4,))
    # Site office in the corner room, over the hall.
    paving(3, 19.7, 1.05, 26.9, 8.7, "osb#b99058@0.12"); sawhorses("plans", 3, 23.4, 5.0, 0.0, PLY, False); m = KIT.panels[-1].mesh((23.4, 5.0, Z[3]), True); m.box((-0.9, -0.42, 0.865), (0.3, 0.42, 0.875), "paint#e9ecef@0.05"); [m.beam((-0.8, -0.35 + 0.1 * i, 0.879), (0.2, -0.35 + 0.1 * i, 0.879), 0.01, 0.004, CHALK, caps=False) for i in range(8)]; m.tube((0.45, -0.3, 0.9), (1.05, -0.2, 0.9), 0.035, "paint#e9ecef@0.05", 7); m.tube((0.7, 0.3, 0.86), (0.7, 0.3, 0.96), 0.04, RED, 8)
    machine("cabinet", 3, 26.4, 6.0, math.pi / 2, (1.9, 0.5, 1.3), "paint#77807c@0.2", "metalSheet", False, False); lockers("l3a", 3, 21.4, 1.35, 0.0, 4); wrapped("w3a", 3, 25.8, 2.4, 0.0, (1.2, 0.8, 1.0)); sheet(3, 19.52 + 0.16, 3.2, (1, 0), "SIMA HALL", ("EIGHT STOREYS", "HAND OVER IN SPRING", "168,000 SQ FT", "ASK BEFORE YOU DIG"), 1.1, 1.3)
    # Canteen: planks on blocks, a stove nobody owned up to.
    sawhorses("can0", 3, 15.4, 4.2, 0.0, PLY, False); sawhorses("can1", 3, 15.4, 6.8, 0.06, OSB, False); [bench(3, 15.4, y, 0.0, 2.3) for y in (3.2, 5.3, 7.8)]; barrel("stove", 3, 13.0, 7.6, "rust#6e4028@0.3", 1); cans(3, 17.8, 7.8, 5)
    stack("b3a", 7.0, 5.0, 0.1, "board", 1.2, k=3); cart("c3a", 3, 9.4, 7.0, 1.5); lengths(3, 6.0, 2.2, 0.1, STUD, 10, 3.0); stack("b3b", 8.0, -11.0, 0.0, "board", 1.0, k=3); sawhorses("h3b", 3, 15.4, -10.2, 0.3); scraps(3, 15.0, -8.6, 1.5, 12); tower("t3a", 3, 14.6, -3.2, 0.0, 1.4); cart("c3b", 3, 22.6, -9.6, 0.4); gangbox("g3a", 3, 25.4, -6.0, 1.57); spool("s3a", 3, 22.0, -2.8, 0.6, "paint#2456a0"); barrel("r3a", 3, 25.8, -11.8, BLUE, 1)
    stack("p3a", 6.8, -23.6, 0.0, "sacks", 1.1, k=3); mixer("m3a", 3, 5.4, -20.0, 0.4); bucket(3, 8.4, -21.0, 4); machine("panel3", 3, 14.6, -21.0, 0.0, (2.4, 0.5, 2.0), "paint#8b9094@0.15", "metalSheet", False)
    stack("b3n", -8.0, 5.2, 0.0, "board", 1.3, k=3); cart("c3n", 3, -16.0, 5.4, 0.7); lift_table("li3", 3, -7.4, -2.6, 0.1, 1.0); stack("i3n", -15.8, -12.8, 0.1, "board", 1.5, k=3); ladder(3, -6.4, -12.4, 0.6); lengths(3, -9.0, -14.2, 0.0, GALV, 8, 4.0, 0.06); gangbox("g3n", 3, -26.6, 6.8, 0.0); stack("bl3", -23.8, 4.6, 1.5, "block", 1.2, k=3); scraps(3, -23.0, -9.0, 2.0, 14); barrel("r3n", 3, -26.8, -10.8, BLUE, 2, 1.57); bucket(3, -21.4, 0.6, 3)
    duct(3, (4.4, -5.6), (26.4, -5.6), 0.7, 0.45, 0.4); duct(3, (8.0, -5.6), (8.0, 8.2), 0.5, 0.36, 0.4); duct(3, (-18.6, -5.6), (-11.6, -5.6), 0.6, 0.42, 0.4); pipe(3, (-27.6, -1.0), (27.0, -1.0)); tray(3, (3.8, -4.0), (27.0, -4.0), 0.45, 0.5); tray(3, (-19.6, -2.4), (-4.0, -2.4), 0.4, 0.5)
    bulbs(3, [(5, -2.4), (26, -2.4)], "level3", 0.7, 3); bulbs(3, [(-18.4, -4.0), (-4.2, -4.0)], "level3", 0.7, 2); bulbs(3, [(13.4, 4.9), (25.6, 4.9)], "level3", 0.6, 2); bulbs(3, [(-24, 6.6), (-24, -14.0)], "level3", 0.7, 3); bulbs(3, [(8, -22), (8, -10)], "level3", 0.7, 2)


def fourth():
    """L4: metal studs, the big ducts going up, and the hoist to unload."""
    k = 4; S = "studs"
    hx(4, "s1", 0.95, 3.9, 26.8, S, (7.2, 17.0, 24.8)); vy(4, "s2", 11.9, 1.05, 8.6, S, (3.0,)); vy(4, "s3", 19.6, 1.05, 8.6, S, (4.6,)); hx(4, "s4", -7.05, 3.9, 12.4, S, (9.4,)); hx(4, "s7", -16.6, 3.9, 10.2, "board", (7.6,))
    hx(4, "n1", 0.95, -19.0, -3.9, S, (-9.0,)); vy(4, "n3", -19.75, -15.8, 8.6, S, (-13.6, -3.2, 5.4)); vy(4, "n5", -11.9, 1.05, 8.6, S, (6.4,)); hx(4, "n2", -8.3, -19.0, -12.0, "board", (-15.4,))
    stack("h4a", 13.0, -24.2, 0.0, "sacks", 1.2, k=4); stack("h4b", 9.0, -23.8, 1.57, "board", 1.3, k=4); cart("c4a", 4, 16.6, -22.0, 1.5); lengths(4, 6.0, -20.2, 0.3, STUD, 10, 3.0); stack("b4a", 7.6, 5.0, 1.5, "board", 1.0, k=4); lift_table("li4a", 4, 15.0, -4.6, 0.0, 1.2); lift_table("li4b", 4, -14.2, -4.4, 0.05, 0.8); stack("d4a", 22.0, -5.0, 0.04, "pipe", 0.9, k=4); stack("s4a", 15.0, -11.6, 0.0, "steel", 0.7, k=4); sawhorses("h4c", 4, 23.0, 4.8, 0.2); gangbox("g4a", 4, 25.6, -10.8, 1.57); spool("sp4", 4, 24.4, -1.6, 0.6); barrel("r4a", 4, 15.6, 7.6, "paint#6d7f89@0.2", 2); bucket(4, 13.6, 3.0, 2); scraps(4, 16.0, 3.6, 1.6, 12); ladder(4, 9.6, 2.6, 0.9)
    crate("cr4", 4, 7.8, -11.4, 0.0); stack("b4n", -7.6, 5.0, 0.0, "board", 1.4, k=4); tower("t4n", 4, -15.8, 5.4, 0.2, 1.5); stack("i4n", -15.6, -12.4, 1.5, "board", 1.2, k=4); cart("c4n", 4, -6.2, -12.2, 0.3); lengths(4, -23.6, -10.0, 1.2, GALV, 9, 4.0, 0.06); stack("bl4", -23.4, 5.6, 0.1, "block", 1.1, k=4); spool("sp4n", 4, -26.0, 1.2, 0.55, RED); mixer("m4n", 4, -25.8, 7.2, 1.0); scraps(4, -6, -10, 1.6, 10)
    for i, (x, y, t) in enumerate(((21.4, 7.0, 0.1), (18.0, -14.2, 1.4), (-9.4, -14.0, 0.2))):  # duct lengths waiting on the floor
        p, m = solid(f"dl4.{i}", (x, y), (2.4, 0.95, 0.75), turn=t, k=4); m.beam((-1.2, 0, 0.4), (1.2, 0, 0.4), 0.9, 0.66, "steel#b4babd@0.12", caps=False); m.beam((-1.2, 0, 0.4), (-1.14, 0, 0.4), 0.95, 0.74, GALV, caps=False); m.beam((1.14, 0, 0.4), (1.2, 0, 0.4), 0.95, 0.74, GALV, caps=False); m.face([(1.19, -0.42, 0.1), (1.19, 0.42, 0.1), (1.19, 0.42, 0.7), (1.19, -0.42, 0.7)], DARK, (1, 0, 0)); m.face([(-1.19, -0.42, 0.1), (-1.19, 0.42, 0.1), (-1.19, 0.42, 0.7), (-1.19, -0.42, 0.7)], PLASTIC, (-1, 0, 0))
    duct(4, (4.6, -5.4), (26.0, -5.4), 1.1, 0.6, 0.35); duct(4, (13.0, -5.4), (13.0, 8.4), 0.6, 0.45, 0.35); duct(4, (22.6, -5.4), (22.6, -13.0), 0.6, 0.45, 0.35); duct(4, (-18.8, -5.4), (-12.6, -5.4), 0.8, 0.5, 0.4); pipe(4, (-27.6, -1.0), (27.0, -1.0)); tray(4, (3.8, -3.4), (20.0, -3.4), 0.45, 0.55); tray(4, (-27.6, -2.2), (-4.0, -2.2), 0.4, 0.55, False)
    bulbs(4, [(5, -2.4), (26, -2.4)], "level4", 0.8, 3); bulbs(4, [(-18.4, -3.4), (-4.2, -3.4)], "level4", 0.8, 2); bulbs(4, [(6, 5), (25.6, 5)], "level4", 0.7, 3); bulbs(4, [(-24, 6.6), (-24, -14.0)], "level4", 0.8, 3); tripod(4, 15.6, -18.6 + 2.7, 3.0, "level4")


def fifth():
    """L5: the store. Boards, trays and pipe stand in rows; the chute hangs at a window."""
    k = 5; S = "studs"
    hx(5, "s1", 0.95, 11.9, 26.8, S, (15.6, 24.0)); vy(5, "s3", 19.6, 1.05, 8.6, S, (6.8,)); hx(5, "s4", -7.05, 3.9, 11.4, S, (7.0,)); hx(5, "n1", 0.95, -19.0, -12.0, S, (-16.0,)); vy(5, "n3", -19.75, -8.0, 8.6, S, (-2.6, 5.0))
    for i, (x, y, t, kind, h) in enumerate(((6.4, 6.6, 0.0, "board", 1.4), (6.4, 4.0, 0.03, "board", 1.1), (9.6, 5.4, 1.57, "board", 1.5), (15.2, 6.4, 0.0, "board", 1.3), (14.4, -10.0, 0.0, "pipe", 1.0), (14.6, -12.4, 0.03, "pipe", 1.2), (22.4, -9.8, 0.0, "steel", 0.8), (22.2, -11.6, 0.02, "steel", 1.0), (6.6, -11.6, 1.57, "board", 1.2), (8.8, -10.2, 1.5, "sacks", 1.1), (24.0, 4.2, 0.4, "board", 0.9), (-6.6, 6.2, 0.0, "board", 1.4), (-9.6, 6.0, 0.1, "sacks", 1.1), (-15.6, -11.2, 0.0, "board", 1.4), (-15.4, 5.0, 1.5, "board", 1.2), (-23.6, 5.4, 0.0, "block", 1.3), (-25.6, 5.6, 0.1, "block", 1.1), (-24.6, -12.8, 0.05, "pipe", 0.9), (7.4, -23.8, 0.0, "board", 1.3), (7.6, -20.6, 0.05, "board", 1.0))): stack(f"st5.{i}", x, y, t, kind, h, k=5)
    spool("sp5a", 5, 24.6, -3.0, 0.75, DARK, 0.3); spool("sp5b", 5, 22.6, -1.2, 0.6, "paint#2456a0", 1.2); spool("sp5c", 5, -21.8, 2.6, 0.7, RED); lift_table("li5", 5, 9.4, -3.6, 0.1, 1.1); cart("c5a", 5, -8.6, -12.6, 0.5, 0.6); gangbox("g5a", 5, 17.6, -2.0, 0.0); gangbox("g5b", 5, -7.0, -2.2, 1.57, "paint#2b6fb3@0.25"); tower("t5", 5, 21.6, 5.0, 1.57, 1.5); barrel("r5", 5, -26.4, -5.6, BLUE, 2, 1.57); lengths(5, 12.4, -4.6, 0.05, GALV, 12, 4.0, 0.06); scraps(5, -13.2, -14.4, 1.6, 16); scraps(5, 10.0, 2.4, 1.4, 9); bucket(5, -11.0, -14.6, 2); ladder(5, 16.8, -4.6, 1.0); machine("panel5", 5, 14.6, -21.0, 0.0, (2.4, 0.5, 2.0), "paint#8b9094@0.15", "metalSheet", False)
    duct(5, (4.6, -5.4), (17.6, -5.4), 1.1, 0.6, 0.35); duct(5, (-9.0, 2.8), (-9.0, 8.4), 0.6, 0.45, 0.35); tray(5, (3.8, -1.4), (27.0, -1.4), 0.6, 0.6, False); tray(5, (3.8, -2.4), (27.0, -2.4), 0.45, 0.6, False); tray(5, (-27.6, -2.2), (-4.0, -2.2), 0.4, 0.6, False); pipe(5, (-27.6, -0.6), (12.0, -0.6))
    bulbs(5, [(5, -3.6), (26, -3.6)], "level5", 0.8, 3); bulbs(5, [(-18.4, -3.4), (-4.2, -3.4)], "level5", 0.8, 2); bulbs(5, [(6, 3.0), (25.6, 3.0)], "level5", 0.8, 3); bulbs(5, [(-24, 6.6), (-24, -14.0)], "level5", 0.8, 3)


def sixth():
    """L6: bare. Lines on the floor where walls will be, some blocks laid, the window crates."""
    k = 6; b = "block"
    hx(6, "s1", 0.95, 5.0, 17.4, b, (9.6,)); vy(6, "s3", 19.6, 2.4, 8.2, b, ()); hx(6, "n2", -8.3, -18.6, -11.8, b, ()); vy(6, "n3", -19.75, -2.0, 7.4, b, (3.0,)); hx(6, "s4", -9.4, 13.0, 18.0, b, ())
    for i, (x, y, t, n) in enumerate(((25.4, -5.0, 1.57, 4), (22.0, -9.4, 0.1, 4), (6.2, -13.0, 0.0, 3), (13.6, 6.8, 0.0, 4), (-7.2, 6.6, 0.05, 3), (-15.2, -13.6, 0.0, 4), (7.0, -24.4, 0.0, 4))): crate(f"cr6.{i}", 6, x, y, t, i % 3 != 2, n)
    stack("bl6a", 11.0, 2.8, 0.1, "block", 1.3, k=6); stack("bl6b", -21.6, -4.2, 0.0, "block", 1.2, k=6); stack("bl6c", 15.4, -11.4, 0.2, "block", 1.0, k=6); mixer("m6", 6, 8.0, 3.0, 0.5); stack("sk6", 6.0, 3.0, 0.0, "sacks", 0.9, k=6); barrel("r6", 6, -14.0, -5.6, BLUE, 2); tower("t6", 6, -23.6, -10.4, 0.1, 1.5); gangbox("g6", 6, 16.4, -2.6, 0.0); spool("sp6", 6, -24.8, 5.0, 0.75); scraps(6, 10.0, -0.6, 1.8, 14); bucket(6, 9.4, 0.2, 3); lengths(6, 23.0, 3.6, 1.1, BRONZE, 8, 2.8)
    for a, c in (((3.8, -7.0), (18.8, -7.0)), ((11.9, -14.6), (11.9, -7.0)), ((19.6, 1.0), (26.8, 1.0)), ((-19.0, 1.0), (-3.8, 1.0)), ((-11.9, 1.0), (-11.9, 8.6)), ((-11.9, -15.6), (-11.9, -8.4))):  # chalk lines
        L = math.dist(a, c); n = max(1, round(L / 4)); s = ((c[1] - a[1]) / L * 0.008, (a[0] - c[0]) / L * 0.008)
        for o in (0.0, 0.14):
            for i in range(n):
                p, q = [(a[0] + (c[0] - a[0]) * t + s[0] * o / 0.008, a[1] + (c[1] - a[1]) * t + s[1] * o / 0.008) for t in (i / n, (i + 1) / n)]; floor(6, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2).quad((p[0] - s[0], p[1] - s[1], Z[6] + 0.008), (q[0] - s[0], q[1] - s[1], Z[6] + 0.008), (q[0] + s[0], q[1] + s[1], Z[6] + 0.008), (p[0] + s[0], p[1] + s[1], Z[6] + 0.008), CHALK, (0, 0, 1))
    bulbs(6, [(5, -3.4), (26, -3.4)], "level6", 0.8, 4); bulbs(6, [(-24, -3.4), (-4.2, -3.4)], "level6", 0.8, 3); pipe(6, (3.8, -1.0), (14.0, -1.0))


def seventh():
    """L7: open floor from end to end, with just enough to hide behind. The deck in the slot is where the crane took its loads."""
    k = 7
    stack("tb7", 9.0, -10.6, 0.1, "steel", 0.8, k=7); stack("bl7", 22.4, 4.6, 0.3, "block", 1.2, k=7); stack("sk7", 14.8, 3.4, 0.0, "sacks", 1.0, k=7); crate("cr7", 7, 17.0, -11.6, 0.0); stack("rm7", -8.0, 5.6, 0.1, "board", 1.0, k=7); gangbox("g7", 7, -15.6, -6.0, 0.0); barrel("r7", 7, 6.0, 6.6, BLUE, 2); tower("t7", 7, 24.6, -7.6, 1.57, 1.5); stack("st7", -14.6, 3.6, 0.0, "pipe", 0.9, k=7); spool("sp7", 7, -24.0, 2.0, 0.7); stack("bn7", 7.0, -22.4, 0.0, "sacks", 1.1, k=7); lengths(7, 20.0, -3.6, 0.6, LUMBER, 8, 3.6, 0.05); scraps(7, 12, -4, 2.0, 10); bucket(7, -5.4, -11.6, 2)
    p = KIT.panel("bay", "floor", "steelDeck", (-1.825, 6.16, Z[7] - 0.08), 0, 0, (3.15, 3.08, 0.16), 7, supports=carriers(7, [(-1.8, 4.3)], 0.6), need=0.4); m = p.mesh((0, 0, 0))
    for i in range(12): x = -3.28 + 0.265 * i; m.beam((x, 4.62, Z[7] - 0.05), (x, 7.7, Z[7] - 0.05), 0.1, 0.1, "steel#8e9396@0.25", caps=False)  # a grating, so that it hides nobody behind it from the street
    for y in (4.68, 7.65): m.box((-3.4, y - 0.05, Z[7] - 0.16), (-0.25, y + 0.05, Z[7]), "paint#d9a514@0.2")
    for x in (-3.2, -0.45): m.beam((x, 7.5, Z[7] - 0.14), (x, 4.66, Z[7] - 1.7), 0.08, 0.08, "paint#d9a514@0.2")
    for i, (a, c) in enumerate((((-3.36, 7.65), (-3.36, 4.7)), ((-0.29, 4.7), (-0.29, 7.65)))): shell.rail(f"bay.r{i}", a, c, Z[7], 7, p.name)
    bulbs(7, [(6, -3.4), (26, -3.4)], "level7", 0.6, 4); bulbs(7, [(-18, -3.4), (-4.2, -3.4)], "level7", 0.6, 3)


def roof():
    """Curbs, two units still wrapped, rolls and insulation: things to run between under fire."""
    k = 8
    machine("rtu0", 8, 14.6, -8.0, 0.0, (4.6, 2.2, 1.9), "paint#c3c6c3@0.15"); wrapped("rtu1", 8, 14.4, 1.0, 0.0, (4.4, 2.1, 1.8)); wrapped("rtu2", 8, -11.4, -5.6, 1.57, (3.0, 1.8, 1.6)); stack("in8a", 22.6, 4.6, 0.2, "board", 1.4, k=8); stack("in8b", 6.8, 5.6, 0.0, "board", 1.1, k=8); stack("in8c", -8.0, 4.8, 0.1, "board", 1.3, k=8); stack("in8d", 23.8, -5.4, 1.5, "board", 1.0, k=8); stack("sk8", 6.0, -12.6, 0.0, "stone", 1.0, k=8); gangbox("g8", 8, -15.8, 3.8, 0.4); stack("pv8", 8.2, -21.6, 0.1, "stone", 1.1, k=8); stack("bl8", -14.8, -12.4, 0.0, "sacks", 1.0, k=8)
    for i, (x, y, w, d) in enumerate(((21.2, -9.0, 1.4, 1.4), (0.0, -6.0, 2.6, 1.6), (-7.0, -10.8, 1.2, 1.2), (9.4, -4.4, 1.2, 1.2))): p, m = solid(f"curb{i}", (x, y), (w, d, 0.5), "metalSheet", k=8); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.42), GALV, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, 0.42), (w / 2 + 0.04, d / 2 + 0.04, 0.5), PLY)
    m = floor(8, 11, 5)
    for i in range(6): m.tube((9.6 + (i % 3) * 0.36 + 0.18 * (i // 3), 4.0, Z[8] + 0.17 + 0.3 * (i // 3)), (9.6 + (i % 3) * 0.36 + 0.18 * (i // 3), 5.1, Z[8] + 0.17 + 0.3 * (i // 3)), 0.165, "membrane#8f8b80@0.2", 9)
    for x, y in ((3.0, -10.0), (12.0, -13.0), (25.0, 0.0), (-6.0, 1.0), (-17.0, -9.0)): m = floor(8, x, y); m.tube((x, y, Z[8]), (x, y, Z[8] + 0.55), 0.07, "paint#d8d6cc@0.15", 8); m.tube((x, y, Z[8]), (x, y, Z[8] + 0.08), 0.18, "membrane#8f8b80@0.2", 9, 0.1)
    bucket(8, 10.4, 6.4, 3)


def slot():
    """A lamp near both corners of every open floor in the slot: after dark, whoever moves there shows from the street."""
    for k in range(3, 8):
        for x in (-2.7, 2.7) if k > 4 else (2.7,):
            y, top = 3.3, Z[k + 1] - SLAB; m = floor(k + 1, x, y); m.beam((x, y, top - 0.45), (x, y, top), 0.018, 0.018, DARK, caps=False); m.lathe([(0.0, top - 0.62), (0.05, top - 0.57), (0.03, top - 0.48)], (x, y, 0), "paint#ffe2ae@0!0.95", 6); KIT.light((x, y, top - 0.75), WARM, 520, 10, f"level{k}")


def everything():
    slot(); plant(); first(); second(); third(); fourth(); fifth(); sixth(); seventh(); roof()
