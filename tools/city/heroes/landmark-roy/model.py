"""Roy F. Mitte building, physics and engineering technology. python3 tools/city/heroes/landmark-roy/model.py

x points south-east, y north-east to Comanche Street, z up. The hill rises from the service yard behind the building to the
forecourt in front of it, so the works at yard level are one storey under the entrance. Outline from the survey, roofs and
window rows from the aerial photograph of 2024, rooms from what the building is used for. NOTES.md says what is known and
what is guessed. Rooms are in dress.py, roofs in roof.py, the ground outside in outside.py.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "science-kit"))
from lab import *  # noqa: E402,F403
import lab  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Looks  # noqa: E402

BRICK, SOFTBRICK, BRONZE, COPE, RED = "brickTan#d0b9a2@0.22", "brickTan#c8b19a@0.3", "paint#3b3028@0.12", "paint#5a4334@0.2", "membrane#a2594c@0.45"
CONC, PALE, WORN = "concrete#b4afa4@0.3", "concrete#cfc8b8@0.35", "concreteWorn#9d988c@0.35"
WALL, CEIL, DARKCEIL, DECKING = "paint#dedbd2@0.08", "ceilingTile#dfded9@0.08", "paint#2f3133@0.15", "corrugated#a3a6a6@0.25"
BLOCK = "block#c3bfb4@0.2"
FLOORS = {0: WORN, 1: "granite#c5c1b6@0.06", 2: "tileFloor#d3d3cb@0.1", 3: "tileFloor#5d666d@0.12", 4: "carpet#6a7058@0.2"}
OAK, STEELDOOR, WHITEDOOR, BLUEDOOR = "planks#a27b52@0.1", "paint#c9732f@0.2", "paint#e8e4d6@0.1", "paint#2d4258@0.12"
LOOKS = {0: Looks(BLOCK, "paint#c9a53a@0.2", "paint#3a3c3e@0.2", "paint#4a4c4e@0.2", STEELDOOR, "paint#33363a@0.2", 0.9), 1: Looks(WALL, None, None, "paint#6b6258@0.1", OAK, "paint#5b544c@0.1"),
         2: Looks("paint#e9e8e1@0.05", "paint#e0b93c@0.08", "paint#d8d6cd@0.08", "paint#8d9092@0.1", WHITEDOOR, "paint#6f7274@0.1", 0.35), 3: Looks("paint#3d5168@0.08", None, None, "paint#1f2a36@0.1", BLUEDOOR, "paint#1f2a36@0.1"),
         4: Looks("paint#d6ccb4@0.08", "planks#8b6a47@0.12", "planks#6d5136@0.1", "planks#6d5136@0.1", OAK, "planks#6d5136@0.1", 0.95)}
b.looks = LOOKS[1]
import kit as kitmodule  # noqa: E402
_partition, _box = b.partition, kitmodule.Mesh.box


def thin_partition(name, a, z, z0, z1, storey, doors=(), thick=0.16, **more):
    """The kit's partition without the sides of boards and casings that lie against the wall."""
    t = thick / 2
    def box_(self, low, high, material, skip=""):
        y0, y1 = sorted((low[1], high[1]))
        if abs(y0 - t) < 1e-4: skip += " y-" + (" z-" if high[2] - low[2] > 1 else "")
        if abs(y1 + t) < 1e-4: skip += " y+" + (" z-" if high[2] - low[2] > 1 else "")
        tall = high[2] - low[2]
        if "y-" in skip or "y+" in skip: skip += " z+" if tall > 1 or 0.1 < tall < 0.16 else " z-" if tall < 0.06 else ""  # ends of a casing, the underside of a rail
        _box(self, low, high, material, skip)
    kitmodule.Mesh.box = box_
    try: return _partition(name, a, z, z0, z1, storey, doors, thick, **more)
    finally: kitmodule.Mesh.box = _box
b.partition = thin_partition


def floor_under(x, y, z):
    """The mesh of the floor that really lies under a point: steps, courts and halls stand at many heights here."""
    c = [f for f in b.floors if f[0] - 0.02 <= x <= f[2] + 0.02 and f[1] - 0.02 <= y <= f[3] + 0.02 and f[4] <= z + 0.2]; return max(c, key=lambda f: f[4])[5].mesh((0, 0, 0), True) if c else _on(x, y, z)
def floor_over(x, y, z):
    c = [f for f in b.floors if f[0] - 0.02 <= x <= f[2] + 0.02 and f[1] - 0.02 <= y <= f[3] + 0.02 and f[4] > z + 1.5]; return min(c, key=lambda f: f[4])[5].mesh((0, 0, 0), True) if c else _above(x, y, z)
_on, _above = b.on, b.above; b.on, b.above = floor_under, floor_over
halls.WHITEWALL = WALL
lab.FRAME = halls.FRAME = FRAME = BRONZE
L = [-3.4, 2.5, 7.3, 12.1, 16.9]; TOP = 21.7; LV = L + [TOP]; TOWER = 25.1; NROOF = L[2]; YARD = -3.0
X0, X1, Y0, Y1 = -20.0, 28.05, -27.5, 14.3  # the main block
NX0, NX1, NY1, BAY = -6.1, 27.2, 43.6, 11.5  # the north block, and where its high bay ends
E = lab.Frame()
OUT = lambda y: -43.49 + (y + 27.473) * 3.162 / 42.179  # the shared line with the western twin
ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground["reach"]; u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# ---- Openings. The rows get lower and shorter from the top floor down, as in the pictures.
def win(k, **more):
    row = {4: dict(w=3.5, h=2.45, sill=0.95, cols=3, rows=2, closed=True), 3: dict(w=3.5, h=1.15, sill=1.25, cols=3, rows=1), 2: dict(w=2.6, h=1.1, sill=1.3, cols=2, rows=1), 1: dict(w=1.7, h=1.0, sill=1.5, cols=2, rows=1), 0: dict(w=2.6, h=0.8, sill=4.2, cols=3, rows=1)}[k]
    return dict(frame=BRONZE, pane=GLASS, deep=0.16, reveal=SOFTBRICK, ledge=COPE, **{**row, **more})
def door(w=2.0, h_=2.4, **more): return {**dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=BRONZE, pane=GLASS, deep=0.25), **more}
def ajar(w=2.0, h_=2.4, **more): return door(w, h_, open="leaf", **more)  # stands open: nobody has to shoot his way in
def roll(w=4.6, h_=4.6, **more): return {**dict(w=w, h=h_, door=True, solid="corrugated#8f8a80@0.35", build="rollDoor", cols=1, rows=1, frame=BRONZE, deep=0.2), **more}
def gap(w, h_=2.7, **more): return {**dict(w=w, h=h_, open=True, reveal=WALL), **more}


sh = Shell(h, L, TOP, BRICK)
_bay = sh.bay
def bay(f, k, i, s0, s1, lo, hi, o, *rest):
    """Adds the closed upper third of the top windows."""
    p = _bay(f, k, i, s0, s1, lo, hi, o, *rest)
    if o and o.get("closed"):
        q = next(q for q in reversed(kit.panels) if q.name == p.name + "w"); c = o.get("at", (s0 + s1) / 2); w, z0, z1 = o["w"] / 2 - 0.055, lo + o["sill"] + o["h"] * 2 / 3 + 0.02, lo + o["sill"] + o["h"] - 0.055; m = f.mesh(q)
        m.upright([(c - w, z0), (c + w, z0), (c + w, z1), (c - w, z1)], -0.16 - 0.03, "paint#4b3d32@0.1"); m.upright([(c - w, z0), (c + w, z0), (c + w, z1), (c - w, z1)], -0.16 - 0.06, "paint#4b3d32@0.1", -1)
    return p
sh.bay = bay
run = sh.run


def rows(n, count, special=None, skip=(), **more):
    """Equal bays with the window of that storey. `special` replaces single bays: {(k, i): opening}."""
    def bays(k, length):
        w = length / count; return [(w * i, w * (i + 1), (special or {}).get((k, i), None if (k, i) in skip or i in skip else win(k, **more))) for i in range(count)]
    return bays


# ---- Outer walls of the main block, clockwise. Slabs of earth lie under the entrance floor, so its walls start in the ground.
IN, DEEP = 0.2, -4.4
run("n1", (X0, Y1), (NX0, Y1), (0, 1, 2, 3, 4), lambda k, n: rows(n, 3, {(0, 0): ajar(2.0, at=2.5), (0, 1): None, (0, 2): win(0), (1, 0): win(1), (2, 0): win(2)})(k, n), foot=DEEP, mitre=(1, 0))
LOOKOUT = dict(w=3.2, h=1.6, sill=0.95, cols=3, rows=1, frame=BRONZE, pane="clear", deep=0.2)  # rooms look down into the forge
run("n2", (NX0, Y1), (X1, Y1), (0, 1), lambda k, n: [(0, 4.2, None), (4.2, 8.4, gap(3.4, 3.6) if k == 0 else LOOKOUT), (8.4, 12.6, None if k == 0 else LOOKOUT), (12.6, 18.2, None), (18.2, 22.4, None if k == 0 else gap(1.8, 2.5)), (22.4, 27.4, None), (27.4, 31.6, None if k == 0 else gap(1.8, 2.5)), (31.6, n, None)], foot=DEEP, mitre=(0, 1))
run("n2+", (NX0, Y1), (X1, Y1), (2, 3, 4), lambda k, n: rows(n, 8, {(2, 1): ajar(2.0), (2, 6): door(2.0)})(k, n), mitre=(0, 1))
run("e1", (X1, Y1), (X1, -0.98), (1, 2, 3, 4), rows(0, 3, {(1, 2): None}), foot=IN, mitre=(1, -1))
blank = lambda k, n: even(n, 3.8)
run("t1", (X1, -0.98), (29.27, -0.98), (1, 2, 3, 4), blank, foot=IN, mitre=(-1, 1)); run("t2", (29.27, -0.98), (29.27, -12.27), (1, 2, 3, 4), blank, foot=IN, mitre=(1, 1)); run("t3", (29.27, -12.27), (27.45, -12.27), (1, 2, 3, 4), blank, foot=IN, mitre=(1, 0))
SLOT = lambda k, n: [(0, n, dict(w=n - 0.1, h=4.72, sill=0.04, cols=2, rows=3, frame=BRONZE, pane="clear", deep=0.08, build="curtainWall", reveal=BRONZE))]
run("slot", (27.45, -12.27), (27.45, -13.9), (1, 2, 3, 4), SLOT, wall=BRONZE, build="steelDeck", foot=IN)
run("t4", (27.45, -13.9), (X1, -13.9), (1, 2, 3, 4), blank, foot=IN, mitre=(0, 1))
run("e2", (X1, -13.9), (X1, Y0), (3, 4), rows(0, 3), mitre=(1, 1))
run("s1", (X1, Y0), (X0, Y0), (3, 4), rows(0, 11), mitre=(1, 1))
def south(k, n):
    """East of the hall the lecture hall is blind; its light is on the wall of formulas."""
    row = [(12.8, 15.0, None)]
    row += [(15.0 + 4.4 * i, 15.0 + 4.4 * (i + 1), win(k) if (k, i) in ((1, 0), (1, 2), (1, 4), (2, 0), (2, 2), (2, 4)) else None) for i in range(5)]
    return row + [(37.0, 40.7, win(k)), (40.7, 44.4, win(k)), (44.4, n, win(k))]
run("s2", (X1, Y0), (X0, Y0), (1, 2), south, foot=IN, mitre=(1, 1))
run("w1", (X0, Y0), (X0, -13), (1, 2, 3, 4), rows(0, 3, {(1, 1): ajar(1.4)}), foot=IN, mitre=(1, 0))
LINKDOOR = lambda k, n: [(0, 4.2, dict(w=2.4, h=1.5, sill=1.0, cols=2, rows=1, frame=BRONZE, pane="clear", deep=0.2) if k != 3 else None), (4.2, 7.8, gap(2.9, 3.0)), (7.8, n, dict(w=2.4, h=1.5, sill=1.0, cols=2, rows=1, frame=BRONZE, pane="clear", deep=0.2) if k != 3 else None)]
run("w2", (X0, -13), (X0, -1), (1, 2, 3, 4), LINKDOOR, foot=IN)
run("w3", (X0, -1), (X0, Y1), (0, 1, 2, 3, 4), rows(0, 4, {(0, 0): None, (0, 1): ajar(1.4), (0, 2): None, (0, 3): None, (1, 3): None}), foot=DEEP, mitre=(0, 1))


# ---- The corner: four fields of glass two storeys high, two on each side, with doors in them.
Z2 = L[3] - 0.5
def field(f, name, s0, s1, c, wide=5.0, open_=False):
    """One field: a wall panel two storeys high, a pair of doors, two lights beside it and four panes of grid above."""
    w = wide / 2; arch = Arch(c, w, Z2, "flat"); p = f.panel(name, s0, s1, IN, L[3], "studBrick", 0.4, 0, opening=(c - w, L[1], c + w, Z2)); m = f.mesh(p)
    m.pierced(s0, s1, L[1], L[3], 0, BRICK, arch, L[1]); m.upright([(s0, IN), (s1, IN), (s1, L[1]), (s0, L[1])], 0, BRICK); m.reveal(arch, L[1], -0.4, 0, BRONZE); f.mesh(p, True).pierced(s0, s1, L[1], L[3], -0.4, WALL, arch, L[1], -1)
    q = w / 2; low = L[1] + 2.6; mid = (low + Z2) / 2
    for tag, a, e, z0, z1, dr, rr in (("l", c - w, c - q, L[1], low, 0, 2), ("d", c - q, c + q, L[1], low, 1, 1), ("r", c + q, c + w, L[1], low, 0, 2), ("a", c - w, c, low, mid, 0, 3), ("b", c, c + w, low, mid, 0, 3), ("e", c - w, c, mid, Z2, 0, 3), ("f", c, c + w, mid, Z2, 0, 3)):
        if dr and open_: halls.ajar(m, Arch(c, q, z1, "flat"), z0, -0.12, 2, "paint#191a1b@0.1", GLASS); continue
        g = f.panel(f"{name}.{tag}", a, e, z0, z1, "metalDoor" if dr else "curtainWall", 0.12, 1, kind="door" if dr else "window", out=-0.12, supports=name); mm = f.mesh(g)
        lab.glaze(mm, Arch((a + e) / 2, (e - a) / 2, z1, "flat"), z0, -0.12, 2 if e - a > 1.5 else 1, rr, "paint#191a1b@0.1", "clear", bool(dr))
    return p
fe, fs = Facade(kit, "fe", (X1, -13.9), (X1, Y0), 1, 1), Facade(kit, "fs", (X1, Y0), (X0, Y0), 1, 1)
field(fe, "fe.0", 0, 6.75, 3.6); field(fe, "fe.1", 6.75, 13.6, 9.95, open_=True); field(fs, "fs.0", 0, 6.55, 3.65, open_=True); field(fs, "fs.1", 6.55, 12.8, 9.75)

# ---- The north block: a high bay on the yard, two storeys beside it.
nb = Shell(h, [L[0], L[1]], NROOF, BRICK); nrun = nb.run
nrun("nw", (NX0, Y1), (NX0, NY1), (0, 1), lambda k, n: [(0, 4.0, door(1.3, at=2.0) if k == 0 else None), (4.0, 9.6, gap(4.6, 4.6, reveal=BRONZE) if k == 0 else dict(win(3), sill=2.3)), (9.6, 12.8, None), (12.8, 16.2, None if k == 0 else dict(win(3), w=2.6, sill=2.3)), (16.2, 21.8, roll() if k == 0 else dict(win(3), sill=2.3)), (21.8, 25.6, None if k == 0 else dict(win(3), w=2.6, sill=2.3)), (25.6, n, None)], foot=DEEP, mitre=(0, 1))
STRIP = dict(win(0), sill=4.05)
NORTHLIGHT = dict(w=5.0, h=3.7, sill=0.5, cols=4, rows=3, frame=BRONZE, pane=GLASS, deep=0.2, build="curtainWall")
def north(k, n):
    if k == 0: return [(0, 4.2, ajar(1.4, at=2.6)), (4.2, 7.9, STRIP), (7.9, 11.6, STRIP), (11.6, 17.4, dict(STRIP, w=5.0)), (17.4, 21.2, STRIP), (21.2, 25.2, STRIP), (25.2, 29.2, None), (29.2, n, None)]
    return [(0, 4.2, None), (4.2, 7.9, dict(win(3), w=2.8)), (7.9, 11.6, dict(win(3), w=2.8)), (11.6, 17.4, NORTHLIGHT), (17.4, 21.2, dict(win(3), w=2.8)), (21.2, 25.2, dict(win(3), w=2.8)), (25.2, 29.2, door(2.0)), (29.2, n, dict(win(3), w=2.8))]
nrun("nn", (NX0, NY1), (NX1, NY1), (0, 1), north, foot=DEEP, mitre=(1, 1))
nrun("ne", (NX1, NY1), (NX1, Y1), (1,), lambda k, n: [(0, 4.2, dict(win(3), w=2.8)), (4.2, 8.4, dict(win(3), w=2.8)), (8.4, 12.6, dict(win(3), w=2.8)), (12.6, 16.8, dict(win(3), w=2.8)), (16.8, 21.0, dict(win(3), w=2.8)), (21.0, 25.2, ajar(2.0)), (25.2, n, dict(win(3), w=2.8))], foot=-0.8, mitre=(1, 0))

# ---- The link: glass on both long sides, four storeys, ending on the line of the twin.
LY0, LY1, LTOP, LX = -13.0, -1.0, 21.0, -32.0
lk = Shell(h, L, LTOP, BRONZE, thick=0.25, build="curtainWall"); lrun = lk.run
def pane(w, top=4.2, **more): return dict(w=w - 0.16, h=top, sill=0.3, cols=round(w / 1.05), rows=4, frame=BRONZE, pane="clear", deep=0.06, build="curtainWall", reveal=BRONZE, **more)
def side(turn, holes):
    def bays(k, n):
        i = {1: 0, 2: 1, 3: 2, 4: 3}[k]; m_ = 7; w = n / m_; row = []
        for j in range(m_): row.append((w * j, w * (j + 1), holes.get((k, j), pane(w, 3.7 if k == 4 else 4.2))))
        return row
    return bays
lrun("ln", (OUT(LY1), LY1), (X0, LY1), (1, 2, 3, 4), side(1, {(1, 1): ajar(1.8, deep=0.08)}), foot=IN)
lrun("ls", (X0, LY0), (OUT(LY0), LY0), (1, 2, 3, 4), side(-1, {(1, 1): ajar(1.8, deep=0.08), (1, 4): gap(2.2, 3.0), (1, 5): gap(2.2, 3.0), (1, 6): None, (2, 5): ajar(1.8, deep=0.08), (2, 6): ajar(1.8, deep=0.08)}), foot=IN)
# The twin's floors lie 1.3 m lower and meet the link on two levels, in openings 3 m wide; the link steps down to them.
JOINT, SUNK, SLOPE = [None, 1.2, 6.0], (-43.0, -10.8, -38.3, -6.2), (-43.0, -6.2, -32.8, -4.65)
tw = Shell(h, [0, JOINT[1], JOINT[2], L[3], L[4]], LTOP, BRICK, thick=0.3)
tw.run("lw", (OUT(LY0), LY0), (OUT(LY1), LY1), (1, 2, 3, 4), lambda k, n: [(0, 2.6, None), (2.6, 6.46, gap(3.0, 3.0, at=4.528, reveal=BRONZE) if k < 3 else win(4, w=3.2, h=1.7, sill=1.45, closed=False) if k == 4 else win(3, w=2.6, h=1.25, sill=0.12, at=4.528, cols=2)), (6.46, 9.2, None), (9.2, n, None)], foot=IN)
base = Shell(h, [YARD], IN, SOFTBRICK, thick=0.3, build="brick")
base.run("lbn", (OUT(LY1), LY1), (X0, LY1), (0,), blank, foot=DEEP, rooms=False)

# ---- Low parts on both sides of the link: a common room level with it, and a switch room in the yard whose roof is a terrace.
lo = Shell(h, [L[0], L[1]], NROOF, BRICK, thick=0.35)
lo.run("cs", (LX, Y0), (OUT(Y0), Y0), (1,), rows(0, 3, w=2.6, h=1.6, sill=0.95), foot=-3.2, mitre=(1, 1)); lo.run("ce", (LX, LY0), (LX, Y0), (1,), lambda k, n: [(0, 4.8, dict(win(1), w=2.6, h=1.6, sill=0.95)), (4.8, 9.6, door(2.0)), (9.6, n, dict(win(1), w=2.6, h=1.6, sill=0.95))], foot=-1.2, mitre=(0, 1)); lo.run("cw", (OUT(Y0), Y0), (OUT(LY0), LY0), (1,), blank, foot=-4.0, mitre=(1, 0))
lt = Shell(h, [YARD], L[1], BRICK, thick=0.35)
lt.run("pn", (OUT(11), 11), (LX, 11), (0,), lambda k, n: [(0, 3.0, None), (3.0, 6.4, door(1.8, 2.3, solid="paint#5b5148@0.2")), (6.4, n, None)], foot=DEEP, mitre=(0, 1)); lt.run("pe", (LX, 11), (LX, LY1), (0,), lambda k, n: [(0, 4.0, None), (4.0, 7.2, ajar(1.4, 2.3, solid="paint#5b5148@0.2")), (7.2, n, None)], foot=DEEP, mitre=(1, 0)); lt.run("pw", (OUT(LY1), LY1), (OUT(11), 11), (0,), blank, foot=DEEP)

# ---- Inner structure of the works: walls that hold back the hill, and columns.
def solid_wall(name, a, z, lo_, hi, storey, mat=CONC, build="concrete", thick=0.35, step=4.2, both=False, holes=()):
    f = Facade(kit, name, a, z); n = max(1, round(f.length / step)); made = []
    cuts = [f.length * i / n for i in range(n + 1)]
    for j, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
        o = next((q for q in holes if s0 < q[0] < s1), None); op = (o[0] - o[1] / 2, o[3], o[0] + o[1] / 2, o[3] + o[2]) if o else None; ar = Arch(o[0], o[1] / 2, op[3], "flat") if o else None
        p = f.panel(f"{name}.{j}", s0, s1, lo_, hi, build, thick, storey, opening=op); m = f.mesh(p, True); m.pierced(s0, s1, max(lo_, L[0] if storey == 0 else lo_), hi, 0, mat, ar, op and op[1])
        if both: m.pierced(s0, s1, max(lo_, L[0] if storey == 0 else lo_), hi, -thick, mat, ar, op and op[1], -1)
        if o: m.reveal(ar, op[1], -thick, 0, mat)
        made.append(p)
    return made
HE, HS = 21.8, 1.6  # the hill starts behind these
solid_wall("hill.e", (HE, Y1), (HE, NY1 - 0.4), DEEP, L[1] - 0.35, 0); solid_wall("hill.m", (12.0, HS), (12.0, Y1 - 0.4), DEEP, L[1] - 0.35, 0); solid_wall("hill.s", (X0 + 0.4, HS), (12.35, HS), DEEP, L[1] - 0.35, 0)

# ---- Floors.
MAIN = [(X0, Y0), (X0, Y1), (X1, Y1), (X1, -0.98), (29.27, -0.98), (29.27, -12.27), (27.45, -12.27), (27.45, -13.9), (X1, -13.9), (X1, Y0)]
AF, BF = lab.Frame(23.6, -3.1, -math.pi / 2), lab.Frame(-17.45, 7.9, 0)
def hole(F, z0, z1):
    u0, v0, u1, v1 = well(0, 0, z0, z1); p, q = F(u0, v0), F(u1, v1); return (min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]))
A1, B0, B1 = hole(AF, L[1], L[2]), hole(BF, L[0], L[1]), hole(BF, L[1], L[2])
BUMP = [(BAY, 24.6), (9.0, 24.6), (9.0, 28.6), (BAY, 28.6)]
P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
box = lambda x0, y0, x1, y1: [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
P_("f0", box(X0, HS, 12.0, Y1), L[0], 0.5, "slab", 0, WORN, None); P_("f0n", box(NX0, Y1, HE, NY1), L[0], 0.5, "slab", 0, WORN, None, step=5.6)
RAKE = (-9.0, Y0 - 0.1, 10.6, -16.5)  # the lecture hall climbs through the floor above
V2 = [(13.4, Y0 - 0.1, 16.0, -18.2), (16.0, Y0 - 0.1, X1 + 0.1, -16.6), RAKE]; V3 = [(16.0, Y0 - 0.1, X1 + 0.1, -18.6), (16.0, -18.6, 24.6, -16.6)]
P_("f1", box(X0, HS, 12.0, Y1), L[1], 0.35, "slab", 1, FLOORS[1], DECKING, holes=[B0])
P_("f1e", [(X0, Y0), (X0, HS), (12.0, HS), (12.0, Y1), (X1, Y1), *MAIN[3:]], L[1], 2.1, "slab", 0, FLOORS[1], None)
P_("f1n", [(BAY, Y1), *BUMP, (BAY, NY1), (HE, NY1), (HE, Y1)], L[1], 0.35, "slab", 1, "concrete#a8a59c@0.3", DECKING, edge="paint#c9a53a@0.2"); P_("f1ne", box(HE, Y1, NX1, NY1), L[1], 2.1, "slab", 0, "concrete#a8a59c@0.3", None)
P_("f2", MAIN, L[2], 0.3, "slab", 2, FLOORS[2], CEIL, holes=[A1, B1, *V2]); P_("f3", MAIN, L[3], 0.3, "slab", 3, FLOORS[3], CEIL, holes=[A1, B1, *V3]); P_("f4", MAIN, L[4], 0.3, "slab", 4, FLOORS[4], DARKCEIL, holes=[A1, B1])
P_("roof", MAIN, TOP, 0.3, "steelDeck", 5, RED, CEIL, holes=[A1, B1], shown=True, kind="roof")
P_("nroof", box(NX0, Y1, NX1, NY1), NROOF, 0.3, "steelDeck", 2, RED, DECKING, shown=True, kind="roof", step=5.9)
LINKRING = [(OUT(LY0), LY0), (OUT(LY1), LY1), (X0, LY1), (X0, LY0)]; WELL = (-39.4, -4.6, -23.2, LY1 + 0.1)
P_("l1", LINKRING, L[1], 2.1, "slab", 0, FLOORS[1], None, holes=[SUNK, SLOPE])
for k in (2, 3, 4): P_(f"l{k}", LINKRING, L[k], 0.3, "slab", k, "tileFloor#b9bdba@0.12", WALL, holes=[WELL, SUNK, (*SLOPE[:3], WELL[1]), (SUNK[0], WELL[1], WELL[0], LY1 + 0.1)] if k == 2 else [WELL], edge=BRONZE)
# The joint: at the west end the floor lies 1.3 m lower, level with the twin. Seven steps lead down, a ramp runs beside them
# along the well, and the wall between the two stands 1 m over the floor: cover for whoever holds the link.
JX, RX, RY0, RY1 = -40.65, -32.8, SUNK[3], -4.65  # where the steps end, where the ramp ends, and its two sides
for k in (1, 2):
    slab4(kit, b, f"lj{k}", [(OUT(SUNK[1]), SUNK[1]), (JX, SUNK[1]), (JX, RY1), (OUT(RY1), RY1)], JOINT[k], 0.3 if k == 2 else 1.0, "slab", 2 if k == 2 else 0, "tileFloor#b9bdba@0.12", WALL if k == 2 else None, BRONZE)
    if k == 2: slab4(kit, b, "lj2n", [(OUT(RY1), RY1), (WELL[0], RY1), (WELL[0], LY1), (OUT(LY1), LY1)], JOINT[2], 0.3, "slab", 2, "tileFloor#b9bdba@0.12", WALL, BRONZE)
    b.stairs(f"lj{k}.st", (JX, (SUNK[1] + RY0 - 0.2) / 2, JOINT[k]), (SUNK[2], (SUNK[1] + RY0 - 0.2) / 2, L[k]), RY0 - 0.2 - SUNK[1] - 0.04, k, "granite#bdb9ae@0.1", riser="paint#9a9c9c@0.1", build="steelDeck", stringer=BRONZE)
    rise, on_ramp = L[k] - JOINT[k], lambda x, k=k: JOINT[k] + (L[k] - JOINT[k]) * (x - JX) / (RX - JX); long = math.hypot(RX - JX, rise) / 2; nx, nz = -rise / (2 * long), (RX - JX) / (2 * long)
    held = [q.name for x0, y0, x1, y1, z, q in b.floors if z == L[k] and abs(x0 - RX) < 0.06 and y0 < RY1 - 0.1 and y1 > RY0 + 0.1]
    assert held
    b.on(RX + 0.1, (RY0 + RY1) / 2, L[k]).box((RX - 0.05, RY0, L[k] - 0.06), (RX + 0.08, RY1, L[k] + 0.006), "steel#8d9092@0.3", "z- y- y+")  # a steel lip at the head of the ramp
    if k == 1: b.on(RX - 0.1, RY1 + 0.5, L[1]).quad((RX - 0.6, RY1, L[1] - 0.2), (RX, RY1, L[1] - 0.2), (RX, RY1, L[1]), (RX - 0.6, RY1, L[1]), "paint#c9c6be@0.2", (0, -1, 0))
    for i in (1, 0):  # the upper half hangs on the floor, the lower one on the landing and the upper half
        x = JX + (RX - JX) * (0.25 + 0.5 * i); p = kit.panel(f"lj{k}.ramp{i}", "floor", "slab", (x - 0.15 * nx, (RY0 + RY1) / 2, on_ramp(x) - 0.15 * nz), math.pi / 2, math.atan2(rise, RX - JX), (RY1 - RY0, long, 0.3), k, supports=",".join(held if i else [f"lj{k}", f"lj{k}.ramp1"]), need=0.5)
        m = p.mesh(None, True); m.box((-(RY1 - RY0) / 2, -long / 2, -0.15), ((RY1 - RY0) / 2, long / 2, 0.15), "concrete#a9a69d@0.3", "y- y+" if k == 2 else "x- x+ y- y+ z-")
    for i, (x0, x1) in enumerate(((JX, SUNK[2]), (SUNK[2], (SUNK[2] + RX) / 2), ((SUNK[2] + RX) / 2, RX))):
        top, foot = L[k] + 1.0, on_ramp(x0); c = ((x0 + x1) / 2, RY0 - 0.07, (foot + top) / 2); w, hh = (x1 - x0) / 2, (top - foot) / 2; o = [(-w, -hh), (w, on_ramp(x1) - c[2]), (w, hh), (-w, hh)]
        p = kit.panel(f"lj{k}.wall{i}", "parapet", "concrete", c, 0, 0, (2 * w, 2 * hh, 0.2), k, outline=[v for q in o for v in q]); m = p.mesh(None, True)
        for s_ in (1, -1): m.upright(o if s_ > 0 or i == 0 else [(-w, L[k] - c[2]), (w, L[k] - c[2]), (w, hh), (-w, hh)], 0.1 * s_, "concrete#b4afa4@0.3", s_)
        m.box((-w - (0.03 if i == 0 else 0), -0.13, hh), (w + (0.03 if i == 2 else 0), 0.13, hh + 0.05), "granite#77726a@0.06", ("" if i == 0 else "x-") + (" " if i == 2 else " x+"))
        for u, n, there in ((-w, -1, i == 0), (w, 1, i == 2)):
            if there: m.quad((u, -0.1, -hh if n < 0 else L[k] - c[2]), (u, 0.1, -hh if n < 0 else L[k] - c[2]), (u, 0.1, hh), (u, -0.1, hh), "concrete#b4afa4@0.3", (n, 0, 0))
P_("cf", [(OUT(Y0), Y0), (OUT(LY0), LY0), (LX, LY0), (LX, Y0)], L[1], 2.1, "slab", 0, "carpet#5a4a44@0.2", None); P_("croof", [(OUT(Y0), Y0), (OUT(LY0), LY0), (LX, LY0), (LX, Y0)], NROOF, 0.3, "steelDeck", 2, RED, CEIL, shown=True, kind="roof")
P_("pf", [(OUT(LY1), LY1), (OUT(11), 11), (LX, 11), (LX, LY1)], YARD, 0.5, "slab", 0, WORN, None); P_("proof", [(OUT(LY1), LY1), (OUT(11), 11), (LX, 11), (LX, LY1)], L[1], 0.35, "slab", 1, RED, DECKING, shown=True, kind="roof")

# ---- Stairs: two closed ones over all floors, a grand one in the hall in two flights, a steel one in the high bay.
for k in range(1, 5): switchback(h, f"sa.{k}", AF, 0, 0, LV[k], LV[k + 1], k)
for k in range(0, 5): switchback(h, f"sb.{k}", BF, 0, 0, LV[k], LV[k + 1], k)
flight(h, "grand.1", (14.75, -25.9, L[1]), (14.75, -18.2, L[2]), 2.3, 1); flight(h, "grand.2", (16.0, -17.6, L[2]), (24.6, -17.6, L[3]), 1.8, 2, base=L[1])
flight(h, "works", (10.25, 38.6, L[0]), (10.25, 28.6, L[1]), 1.8, 0, tread="steel#7c7f82@0.25", glass=())

# ---- The lecture hall: fourteen steps of seats from the entrance floor up to the next one, on four sloping walls.
RX0, RN, RD, RH = -4.4, 14, 15.0 / 14, (L[2] - L[1]) / 14; RYS = [IY_ for IY_ in (Y0 + 0.4, -23.6, -20.1, -16.6)]
rtop = lambda x: L[1] + max(0.0, (x - RX0) / RD) * RH
for j, y in enumerate(RYS):
    for i, (a, z) in enumerate(((-1.6, 2.4), (2.4, 6.5), (6.5, 10.6))):
        yy = min(max(y, RYS[0] + 0.1), RYS[-1] - 0.12); za, zz = rtop(a) - 0.12, rtop(z) - 0.12; c = ((a + z) / 2, (L[1] + zz) / 2); q = kit.panel(f"rake.{j}.{i}", "partition", "block", (c[0], yy, c[1]), 0, 0, (z - a, zz - L[1], 0.2), 1, outline=[a - c[0], L[1] - c[1], z - c[0], L[1] - c[1], z - c[0], zz - c[1], a - c[0], za - c[1]])
        for o in (1, -1): q.mesh((0, yy, 0), True).upright([(a, L[1]), (z, L[1]), (z, zz), (a, za)], 0.1 * o, BLOCK, o)
STEPCARPET = "carpet#4d3434@0.2"
for i in range(RN):
    x0, z = RX0 + RD * i, L[1] + RH * (i + 1)
    for j, (y0, y1) in enumerate(zip(RYS, RYS[1:])):
        seg = 0 if x0 < 2.0 else 1 if x0 < 6.2 else 2; th = 0.4 if i > 2 else max(0.3, z - L[1])
        p = kit.slab(f"tier.{i}.{j}", x0, y0, x0 + RD, y1, z, th, "slab", 1, STEPCARPET, None, supports=f"rake.{j}.{seg},rake.{j + 1}.{seg}" if i > 2 else None); b.floors.append((x0, y0, x0 + RD, y1, z, p)); p.mesh((0, 0, 0), True).quad((x0, y0, z - RH), (x0, y1, z - RH), (x0, y1, z), (x0, y0, z), "planks#7b5c3e@0.12", (-1, 0, 0))

# ---- Walls between rooms.
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.15, "high": 2.25, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
O = lambda at, w=2.6, high=2.7: {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.06}
def P(name, a, z, k, doors=(), **more): more = {"thick": 0.18, "looks": LOOKS[k], **more}; return b.partition(name, a, z, L[k], LV[k + 1] - (0.3 if k else 0.35), k, doors, **more)
def glasswall(name, a, z, k, doors=(), sill=0.0, top=3.0, pitch=2.7, frame=None, build="glass", yellow=False):
    """A partition of panes you can shoot out; `doors` are the numbers of bays with a door."""
    g = Facade(kit, name, a, z); n = max(1, round(g.length / pitch)); hi = LV[k + 1] - 0.3; wall = LOOKS[k].wall; frame = frame or BRONZE
    for j in range(n):
        s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; dr = j in doors; w = min(0.7, (s1 - s0) / 2 - 0.1) if dr else (s1 - s0) / 2 - 0.06; z0 = L[k] + (0 if dr else sill); z1 = L[k] + (2.3 if dr else top)
        p = g.panel(f"{name}.{j}", s0, s1, L[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, z0, c + w, z1)); m = g.mesh(p, True); ar = Arch(c, w, z1, "flat"); [m.pierced(s0, s1, L[k], hi, 0.08 * o, wall, ar, z0, o) for o in (1, -1)]; m.reveal(ar, z0, -0.08, 0.08, frame)
        q = g.panel(f"{name}.{j}{'d' if dr else 'w'}", c - w, c + w, z0, z1, "metalDoor" if dr else build, 0.08, k, kind="door" if dr else "window", out=0.04); mm = g.mesh(q, True); lab.glaze(mm, ar, z0, 0.04, 2, 1 if dr else 2, frame, "clear", dr)
        if yellow: [mm.upright([(c - w + 0.06, z0 + d_), (c + w - 0.06, z0 + d_), (c + w - 0.06, z0 + d_ + 0.16), (c - w + 0.06, z0 + d_ + 0.16)], 0.02 * o + 0.0, "paint#e8bd2f@0!0.5", o) for d_ in (0.3, 1.9 if not dr else 1.2) for o in (1, -1)]

# Ring of corridors round a block of inner rooms, the same on every floor above the works.
CN0, CN1, CS0, CS1, CW0, CW1, CE0, CE1 = 0.3, 3.3, -16.5, -13.5, -9.0, -6.0, 14.0, 17.0; TX = 21.2
IX, IY = X0 + 0.4, Y0 + 0.4
def ring(k):
    n = f"r{k}"
    # rooms on the yard side, stair B at its western end
    P(f"{n}n0", (IX, CN1), (-15.2, CN1), k, [O(2.4, 1.8, 2.4)]); P(f"{n}n0e", (-15.2, CN1), (-15.2, Y1 - 0.4), k, [D_(3.0)] if k != 1 else [D_(3.0)])
    P(f"{n}n", (-15.2, CN1), (X1 - 0.4, CN1), k, [D_(3.0), D_(9.0), D_(13.6), D_(20.0), D_(24.4), D_(29.6), D_(35.2), D_(41.0)])
    for tag, x in (("a", -4.0), ("b", 7.0), ("c", 17.0)): P(f"{n}n{tag}", (x, CN1), (x, Y1 - 0.4), k, [D_(8.6 if tag != "b" else 2.2)])
    # west: rooms beside the way to the link
    P(f"{n}w1", (IX, -5.5), (CW0, -5.5), k, [D_(7.8)]); P(f"{n}w2", (IX, -8.5), (CW0, -8.5), k, [D_(3.4)]); P(f"{n}w3", (IX, CN0), (CW0, CN0), k, [D_(3.0)]); P(f"{n}w4", (IX, CS1), (CW0, CS1), k, [D_(7.4)])
    P(f"{n}w5", (CW0, -5.5), (CW0, CN0), k, []); P(f"{n}w6", (CW0, CS1), (CW0, -8.5), k, [])
    # south rooms
    P(f"{n}s", (IX, CS0), (13.0, CS0), k, {1: [D_(2.6), D_(8.6), O(11.9, 1.8, 2.4)], 2: [D_(2.6), D_(8.6), O(31.2, 1.8, 2.4)]}.get(k, [D_(2.6), D_(8.4), D_(13.2), D_(19.4), D_(24.0), D_(30.6)]), **({"dado": (True, False)} if k == 2 else {}))
    hall_ = lambda *side: {"dado": side} if k == 2 else {}  # the lecture hall is one room over two floors: no band of yellow there
    P(f"{n}sa", (CW0, IY), (CW0, CS0), k, [D_(9.0)] if k > 2 else [D_(1.3)] if k == 1 else [], **hall_(True, False))
    if k > 2: P(f"{n}sb", (2.0, IY), (2.0, CS0), k, [D_(2.4)])
    P(f"{n}sc", (13.0, IY), (13.0, CS0), k, [O(9.6, 1.8, 2.4)] if k == 2 else [D_(8.6)] if k > 2 else [], **hall_(False, False))
    # lifts and the way to stair A
    P(f"{n}t1", (TX, -0.98), (TX, -12.27), k, [O(2.1, 1.9, 2.5), O(5.9, 1.25, 2.3), O(8.9, 1.25, 2.3)], build="tiltUp", looks=Looks(CONC, None, None, "paint#4a4c4e@0.2", STEELDOOR, None)); P(f"{n}t2", (TX, -0.98), (X1 - 0.4, -0.98), k, [], build="tiltUp"); P(f"{n}t3", (TX, -12.27), (27.4, -12.27), k, [], build="tiltUp"); P(f"{n}t4", (TX, -5.4), (28.8, -5.4), k, [], build="tiltUp")
def core(k, mid, west=(), east=(), north=(), south=(), midd=()):
    n = f"c{k}"; P(f"{n}n", (CW1, CN0), (CE0, CN0), k, north); P(f"{n}s", (CW1, CS1), (CE0, CS1), k, south); P(f"{n}w", (CW1, CS1), (CW1, CN0), k, west); P(f"{n}e", (CE0, CS1), (CE0, CN0), k, east)
    for i, (x, d) in enumerate(zip(mid, midd)): P(f"{n}m{i}", (x, CS1), (x, CN0), k, d)
for k in (1, 2, 3, 4): ring(k)
core(1, (3.0, 6.0), west=[D_(6.9)], east=[D_(4.2), D_(11.0)], north=[D_(4.0), D_(10.6), D_(16.0)], south=[D_(4.0), D_(16.6)], midd=([], []))
core(3, (4.0,), west=[D_(6.9)], east=[D_(4.2)], north=[D_(4.0), D_(15.0)], south=[D_(7.0), D_(13.0)], midd=([D_(2.6)],))
core(4, (2.0, 6.0), west=[O(6.9, 2.6)], east=[O(6.9, 2.6)], north=[D_(5.0), D_(16.0)], south=[D_(5.0), D_(16.0)], midd=([D_(11.0)], [D_(3.0)]))
# The clean room on the third floor stands behind glass on all four sides, with an air lock at each end.
glasswall("cr.s", (CW1, CS1), (CE0, CS1), 2, (6,), sill=0.9, yellow=True); glasswall("cr.n", (CE0, CN0), (CW1, CN0), 2, (6,), sill=0.9, yellow=True); glasswall("cr.e", (CE0, CS1), (CE0, CN0), 2, (1,), sill=0.9, yellow=True); glasswall("cr.w", (CW1, CN0), (CW1, CS1), 2, (3,), sill=0.9, yellow=True)
glasswall("cr.g", (10.4, CN0), (10.4, CS1), 2, (2,), sill=0.9, yellow=True)
# The works: store and plant room under the main block, testing lab and curing room beside the high bay.
P("w0a", (-15.2, HS + 0.1), (-15.2, 10.6), 0, [D_(3.0, None, wide=1.4)]); P("w0b", (-15.2, 10.6), (11.8, 10.6), 0, [D_(4.2), D_(8.4), D_(14.2), O(24.0, 2.4, 2.8)]); P("w0c", (-4.6, HS + 0.1), (-4.6, 10.6), 0, [D_(2.4)]); P("w0d", (4.0, HS + 0.1), (4.0, 10.6), 0, [D_(6.4)])
P("w0e", (BAY, Y1 + 0.1), (BAY, NY1 - 0.4), 0, [O(4.4, 2.4, 2.8), D_(9.2), O(26.4, 2.4, 2.8)]); P("w0f", (BAY, 26.4), (HE - 0.35, 26.4), 0, [O(5.2, 2.4, 2.8)])
P("fo.s", (NX0 + 0.4, 24.6), (9.0, 24.6), 0, [O(9.4, 5.2, 4.6)], looks=Looks("brickOld#8d6f5b@0.4", None, None, "paint#4a4c4e@0.2", STEELDOOR, None), build="block", plain=True)
P("m1", (BAY, 24.5), (NX1 - 0.4, 24.5), 1, [O(3.4, 2.4, 2.8), D_(12.4)])

# ---- Columns.
def column(x, y, k, size=0.5, z0=None, z1=None, mat=CONC, name=None, storey=None, build="concrete", inside=True):
    z0, z1 = L[k] if z0 is None else z0, LV[k + 1] - (0.3 if k else 0.35) if z1 is None else z1; p = kit.panel(name or f"col{k}.{x:.1f}.{y:.1f}", "column", build, (x, y, (z0 + z1) / 2), 0, 0, (size, z1 - z0, size), k if storey is None else storey); w = size / 2; p.mesh(None, inside).box((-w, -w, -(z1 - z0) / 2), (w, w, (z1 - z0) / 2), mat, "z- z+"); return p
GRID = [(x, y) for y, xs in ((CS0, (-14.5, CW0, -3.5, 2.0, 7.5, 13.0)), (CS1, (-14.5, CW1, 0.6, 7.4, CE0, CE1)), (CN0, (-14.5, CW1, 0.6, 7.4, CE0)), (CN1, (-9.6, -4.0, 1.5, 7.0, 12.0, 17.0, 22.5))) for x in xs] + [(0.6, -6.6), (7.4, -6.6), (CE1, -0.98), (CW0, -5.5), (CW0, -8.5)]
for k in (1, 2, 3, 4):
    for x, y in GRID: column(x, y, k, 0.45 if k > 2 else 0.5)
for x, y in ((16.0, -16.6), (24.6, -16.6)):
    for k in (1, 2, 3): column(x, y, k, 0.55, mat=CONC)
column(16.35, -22.4, 1, 0.55, z1=L[3] - 0.3)
for x in (-9.6, -4.6, 1.5, 7.0): column(x, 6.2, 0); column(x, 10.6, 0)
for y in (16.4, 21.6, 25.6, 30.6, 34.6, 38.6): column(BAY, y, 0); column(BAY, y, 1, z1=NROOF - 0.3)
for y in (20.0, 26.4, 32.0, 38.0): column(18.4, y, 0); column(18.4, y, 1, z1=NROOF - 0.3)
for y in (17.8, 24.4, 29.6, 37.0, 41.6):
    for z0, z1, st in ((L[0], L[1], 0), (L[1], NROOF - 0.3, 1)): column(NX0 + 0.62, y, st, 0.36, z0, z1, "paint#4c6275@0.25", f"stan{st}.{y}", st, "steelColumn")
column(9.2, 24.8, 0, 0.3, z1=L[1] - 0.35, mat="paint#4c6275@0.25", build="steelColumn"); column(9.2, 28.4, 0, 0.3, z1=L[1] - 0.35, mat="paint#4c6275@0.25", build="steelColumn")
for x in (-37.0, -31.0, -25.0):
    for k in (1, 2, 3, 4):
        for y in (-4.6, -9.6): column(x, y, k, 0.28, z1=(LV[k + 1] if k < 4 else LTOP) - (0 if (x, y, k) == (-37.0, -4.6, 1) else 0.3), mat="paint#4b4f52@0.15", build="steelColumn")
for y in (-10.55, -6.45): column(-40.8, y, 1, 0.16, z0=JOINT[1], z1=JOINT[2] - 0.3, mat="paint#4b4f52@0.15", build="steelColumn")
column(-39.55, -4.45, 1, 0.16, z1=JOINT[2] - 0.3, mat="paint#4b4f52@0.15", build="steelColumn")
for y in (4.0, 8.0): column(-36.6, y, 0, 0.4, z0=YARD, name=f"colp{y}")

# ---- Rails.
def gr(name, a, z, k): glass_rail(h, name, (*a, L[k]), (*z, L[k]), 0, k)
for k in (1, 2):
    gr(f"lj{k}.r0", (-41.7, SUNK[1] - 0.06), (SUNK[2], SUNK[1] - 0.06), k)
gr("lj1.r1", (-41.7, -4.6), (-37.16, -4.6), 1); gr("lj1.r2", (-36.84, -4.6), (RX, -4.6), 1)
for i, (x0, x1) in enumerate(((WELL[0], -37.16), (-36.84, RX))): glass_rail(h, f"lj2.r{i + 1}", (x0, -4.6, on_ramp(x0)), (x1, -4.6, on_ramp(x1)), 0, 2)
glass_rail(h, "lj2.r3", (-39.45, -4.6, JOINT[2]), (-39.45, -1.3, JOINT[2]), 0, 2)
gr("g2b", (16.0, -16.65), (27.6, -16.65), 2); gr("g3a", (16.05, IY), (16.05, -18.6), 3); gr("g3b", (16.05, -18.5), (16.05, -16.65), 3); gr("g3c", (16.05, -16.65), (24.6, -16.65), 3); gr("g3d", (24.6, -18.65), (27.6, -18.65), 3)
STEELRAIL = {"top": "paint#c9a53a@0.2", "bars": "paint#4c6275@0.25", "steel": True}
for i, (a, z) in enumerate((((9.05, 24.65), (9.05, 28.55)), ((9.05, 24.65), (BAY, 24.65)), ((BAY + 0.05, Y1 + 0.2), (BAY + 0.05, 19.0)), ((BAY + 0.05, 19.0), (BAY + 0.05, 24.5)), ((BAY + 0.05, 28.7), (BAY + 0.05, 33.0)), ((BAY + 0.05, 33.0), (BAY + 0.05, 38.0)), ((BAY + 0.05, 38.0), (BAY + 0.05, 43.1)))): b.rail(f"wr{i}", a, z, L[1], 1, rail=STEELRAIL)
for k in (2, 3, 4):
    for i, (a, z) in enumerate((((-39.4, -4.65), (-34.0, -4.65)), ((-34.0, -4.65), (-28.6, -4.65)), ((-28.6, -4.65), (-23.2, -4.65)), ((-39.45, -4.6), (-39.45, -1.3)), ((-23.15, -4.6), (-23.15, -1.3)))): gr(f"lr{k}.{i}", (RX, a[1]) if k == 2 and i == 1 else a, z, k) if k > 2 or i not in (0, 3) else None

exec(compile((HERE / "roof.py").read_text(), "roof.py", "exec"))
exec(compile((HERE / "plant.py").read_text(), "plant.py", "exec"))
for part in ("dress.py", "works.py", "rooms.py", "occupied.py", "lived.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
if (HERE / "outside.py").exists(): exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
exec(compile((HERE / "bearing.py").read_text(), "bearing.py", "exec"))
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
# Rooms are drawn only from 7 m on. What one sees of them through the open glass from further off goes with the outside: `seen.json`,
# made by seen.py from two dozen places round the building.
for name in json.loads((HERE / "seen.json").read_text()) if (HERE / "seen.json").exists() and "--all-inside" not in sys.argv else []:
    p = next((p for p in kit.panels if p.name == name), None)
    if not p: print(f"  seen.json names {name}, which is gone: run seen.py"); continue
    p.meshes = {(at, False, f"{tag}{'seen' if inside else ''}"): m for (at, inside, tag), m in p.meshes.items()}
h.finish()
exec(compile((HERE / "panes.py").read_text(), "panes.py", "exec")); print(f"  {office_panes(HERE / 'model.glb')} panes with blinds or nothing")
if "--count" in sys.argv:
    from collections import Counter
    import re
    n, mats_ = Counter(), Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles; [mats_.update({("in " if i else "out ") + s_: len(q[2]) // 3}) for s_, q in m.parts.items()]
    print(n.most_common(40)); print(mats_.most_common(24)); print(Counter(p.kind for p in kit.panels))
