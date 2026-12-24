"""Chautauqua and Gaillardia, two student halls round one garden court. python3 tools/city/heroes/dorm-chautauqua/model.py

Chautauqua (six floors) is the wing along North LBJ Drive and the one that turns down the hill from its far end; Gaillardia (seven floors) is the
long wing on the other side of the court and the short one behind the lobby. Every wing has a frame of its own: u along its corridor, v from the
court outward. The lobby block has a third: u from the front door toward the court, v across. Levels are heights above the origin, 10.86 m."""
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "west-kit"))
from dorm import *  # noqa: E402,F403

BRICK, RED, CREAMW, STONEW = "brickTan#cdb08a@0.3", "brickRed#99604a@0.35", "stucco#e3d9c4@0.3", "stucco#d9cdb4@0.35"
G, STOREY = 0.3, 3.15
UP = [G] + [G + 4.0 + STOREY * i for i in range(7)]  # 0.3, 4.3, 7.45 ... 23.2
CH, GA = UP[:7], UP[:8]  # the last one is the roof
TOWER = 26.3  # where the hip roofs of both towers begin
h = Hall(HERE, Looks(WHITE, None, None, CASING, DOORW, "paint#5a4a3e@0.15")); kit, b, s = h.kit, h.inside, h.street
LOOK = {"plinth": "stucco#b9a98c@0.45", "stone": STONEW, "corridor": WARM, "room": WHITE, "dado": ("paint#93a69c@0.12", 1.02)}; LOOKG = {**LOOK, "dado": ("paint#bb8a6a@0.12", 1.02)}  # each hall has its own colour along the corridors
rad = math.radians; SW0, SA = (-30.481, -4.356), rad(-53.85); S0, SB = (-9.728, -26.567), rad(5.6)
N = Wing(h, "n", Frame(-22.0, 16.45, 0.0), CH, LOOK); E = Wing(h, "e", Frame(39.379, 16.635, rad(-60.3)), CH, LOOK)
S = Wing(h, "s", Frame(S0[0] + 61.93 * math.cos(SB), S0[1] + 61.93 * math.sin(SB), SB + math.pi), GA, LOOKG); W = Wing(h, "w", Frame(SW0[0] + 28.0 * math.cos(SA), SW0[1] + 28.0 * math.sin(SA), SA + math.pi), GA, LOOKG)
WINGS = {"n": N, "e": E, "s": S, "w": W}
run = lambda a, b_, n: [a + (b_ - a) * i / n for i in range(n)]
N.marks = run(0, 19.89, 4) + run(19.89, 32.89, 3) + run(32.89, 52.78, 4) + [52.78, 57.05]; E.marks = [0.0] + run(4.2, 24.0, 4) + [24.0, 28.5]
S.marks = [0.0] + run(4.7, 24.62, 4) + run(24.62, 37.74, 3) + run(37.74, 57.75, 4) + [57.75, 61.93]; W.marks = [0.0] + run(4.3, 24.29, 4) + [24.29]
N.outer = [(0, 19.89, 14.6), (19.89, 32.89, 12.6), (32.89, 52.78, 14.6), (52.78, 57.05, 12.4)]; E.outer = [(0, 4.2, 12.4), (4.2, 24.0, 14.6), (24.0, 28.5, 12.7)]
S.outer = [(0, 4.7, 12.1), (4.7, 24.62, 14.4), (24.62, 37.74, 12.1), (37.74, 57.75, 14.4), (57.75, 61.93, 12.2)]; W.outer = [(0, 4.3, 12.3), (4.3, 24.29, 14.5)]
N.no, E.no, S.no, W.no = 1, 30, 1, 34  # where the room numbers of a floor begin
reach = lambda X, u: next(v for a, b_, v in X.outer if a - 1e-6 <= u <= b_ + 1e-6)
PASS = {"n": 5, "s": 6}  # the bay of the passage through the ground floor, from the court to the street

# ---- Which rooms open. In the long bays two rooms share a bath, so an open pair is also a way past a stretch of corridor.
def pairs(X): return [(sd, j) for a, b_, v in X.outer if v > 14 for sd in (-1, 1) for j in (lambda q: (q[0], q[2]))([i for i, u in enumerate(X.marks[:-1]) if a - 0.01 <= u < b_ - 0.01])]
USE = {("n", 0, -1, 4): "laundry", ("s", 0, -1, 5): "laundry"}
OPEN = {}  # (wing, floor, side, bay) -> (side of the bay the door is on, True when a bath joins it to its partner)
MIDDLE = {"n": 5, "s": 6}
for X, turn in ((N, 0), (E, 1), (S, 2), (W, 1)):
    for k in range(len(X.L) - 1):
        for i, (sd, j) in enumerate(pairs(X)):
            if (i + 2 * k + turn) % 3 == 0 and (k or i % 2 == 0) and not (k > 1 and (i * 3 + k) % 4 == 0): OPEN[X.name, k, sd, j], OPEN[X.name, k, sd, j + 1] = (-1, True), (1, True)
        for j in range(len(X.marks) - 1):
            if (X.name, k, -1, j) not in OPEN and reach(X, (X.marks[j] + X.marks[j + 1]) / 2) < 14 and j != MIDDLE.get(X.name) and (j + k + turn) % 3 == 1 and k: OPEN[X.name, k, -1, j] = (1, False)
for n_, k, sd, j in (("s", 5, 1, 3), ("s", 6, 1, 10), ("s", 4, 1, 1), ("n", 3, 1, 7), ("s", 2, -1, 1)): del OPEN[n_, k, sd, j], OPEN[n_, k, sd, j + 1]  # enough is enough: about one door in three opens, shared rooms counted
OPEN["e", 5, -1, 1], OPEN["e", 5, -1, 2] = (-1, True), (1, True)
seen = lambda X, k, sd, j: (X.name, k, sd, j) in OPEN or j == MIDDLE.get(X.name) or (X.name, k, sd, j) in USE

# ---- Outer walls. An arcade of red-brown brick, buff brick over it, cream panels at the top; the long bays step forward under strips of tile.
def shell(X):
    top, roof, B = len(X.L) - 2, X.L[-1], X.marks; stoneband = X.L[1] - 0.25
    wall = lambda k: RED if k == 0 else CREAMW if k == top else BRICK
    def look(k, wide, seed, passage=False):
        if k == 0:
            if passage: return dict(w=2.5, h=2.95, sill=0.0, round=True, open=True, cols=2, frame=BRONZE, deep=0.16, reveal=RED, ledge=STONEW)
            r = min(1.55, wide / 2 - 0.5); return dict(w=2 * r, h=1.55 + r, sill=0.4, round=True, cols=3, rails=(1.55,), deep=0.2, n=8, frame=BRONZE, reveal=RED)
        return dict(w=min(1.9, wide - 1.0), h=1.65, sill=0.8, cols=2, shelf=STONEW, blind=(0, 0.35, 0, 0.6, 0.2, 0, 1.0, 0.45)[(seed * 5 + k * 3) % 8], reveal=BRICK if k < top else CREAMW)
    X.faces = []
    def side(tag, p, q, marks, seed, sd, bays, foot=-1.2, parapet=1.0, pas=None):
        n = len(marks) - 1; f = X.edge(tag, p, q, marks, range(top + 1), lambda k, i: {**look(k, marks[i + 1] - marks[i], seed + i, k == 0 and i == pas), "seen": k == 0 and i == pas or seen(X, k, sd, bays[i])}, wall, foot=foot, top=roof + parapet); X.course(f, stoneband, 0.3, 0.09, STONEW, 0); X.course(f, X.L[top] - 0.12, 0.2, 0.06, STONEW, top); X.faces.append(f)
        for (k, i), pn in f.cells.items():
            if 1 < k < top and parapet < 0.5:
                c = (marks[i] + marks[i + 1]) / 2; z = X.L[k]; m = f.mesh(pn); m.box((c - 1.1, 0, z - 0.7), (c + 1.1, 0.03, z + 0.66), CREAMW, "y-")
        return f
    at = 0.0
    for i, (u0, u1, v) in enumerate(X.outer):
        marks = [u - u0 for u in B if u0 - 1e-6 <= u <= u1 + 1e-6]; pas = None
        if X.name in PASS: pas = next((j for j, u in enumerate(marks[:-1]) if abs(u + u0 - B[PASS[X.name]]) < 1e-6), None)
        side(f"o{i}", (u0, v), (u1, v), marks, i * 3, 1, [j for j, u in enumerate(B[:-1]) if u0 - 1e-6 <= u < u1 - 1e-6], parapet=0.3 if v > 14 else 1.0, pas=pas)
        if i + 1 < len(X.outer):
            w = X.outer[i + 1][2]; X.edge(f"r{i}", (u1, v), (u1, w), 1, range(top + 1), None, wall, foot=-1.2, top=roof + 1.0)
    end = B[-1]; marks = [end - u for u in reversed(B)]; pas = len(marks) - 2 - PASS[X.name] if X.name in PASS else None
    side("i", (end, 0), (0, 0), marks, 11, -1, list(range(len(B) - 2, -1, -1)), pas=pas)
for X in WINGS.values(): shell(X)

# ---- Floors and roofs of the wings, with strips of tile over the long bays.
def floors(X):
    roof = X.L[-1]; K = len(X.L) - 1
    for j, (u0, u1) in enumerate(zip(X.marks, X.marks[1:])):
        um = (u0 + u1) / 2; v = reach(X, um); tiled_ = v > 14
        for k in range(K + 1):
            if k == K:
                X.deck(f"ri{j}", u0, 0.02, u1, X.C0, k, ROOFW, kind="roof"); X.deck(f"rc{j}", u0, X.C0, u1, X.C1, k, ROOFW, kind="roof"); X.deck(f"ro{j}", u0, X.C1, u1, v - 0.02, k, [(u0, X.C1, u1, 10.6 if tiled_ else v - 0.02, ROOFW)], kind="roof"); continue
            cover = PLANK if k else VINYL; hall_ = X.name in PASS and k == 0 and j == PASS[X.name]
            X.deck(f"i{k}.{j}", u0, 0.02, u1, X.C0, k, TERRAZZO if hall_ else [(u0, 0.02, u1, X.C0, cover)]); X.deck(f"o{k}.{j}", u0, X.C1, u1, v - 0.02, k, TERRAZZO if hall_ else cover)
            X.deck(f"c{k}.{j}", u0, X.C0, u1, X.C1, k, TERRAZZO if k == 0 else [(u0, X.C0, u1, X.C0 + 0.28, RUNNER), (u0, X.C0 + 0.28, u1, X.C1 - 0.28, RUGC), (u0, X.C1 - 0.28, u1, X.C1, RUNNER)])
    for i, (u0, u1, v) in enumerate(X.outer):
        if v < 14: continue
        F, z0, z1 = X.F, roof + 0.28, roof + 2.5; n = 4; w = (u1 - u0) / n
        for j in range(n):
            a, c = u0 + w * j, u0 + w * (j + 1); p = kit.panel(f"{X.name}.tb{i}.{j}", "parapet", "studStucco", (*F((a + c) / 2, 10.7), (roof + z1) / 2 - 0.1), F.angle, 0, (c - a, z1 - roof - 0.2, 0.16), K, supports=f"{X.name}.ro{next(q for q, u in enumerate(X.marks) if abs(u - a) < 0.02)}"); m = p.mesh((0, 0, 0)); sheet(m, F, a, roof, c, z1, 10.62, CREAMW); F.box(m, (a, 10.5, z1 - 0.05), (c, 10.75, z1 + 0.06), STONEW, "x- x+")
            if j in (1, 2): sheet(m, F, (a + c) / 2 - 0.7, roof + 0.7, (a + c) / 2 + 0.7, roof + 1.7, 10.61, "paint#4a4a48@0.3"); [F.box(m, ((a + c) / 2 - 0.7, 10.56, roof + 0.72 + e * 0.2), ((a + c) / 2 + 0.7, 10.61, roof + 0.8 + e * 0.2), "paint#8d8a80@0.35", "y+ x- x+") for e in range(5)]
            if j in (0, n - 1): e = a if j == 0 else c; o = -1 if j == 0 else 1; m.face([F(e, 10.62, roof), F(e, v + 0.1, roof), F(e, v + 0.1, z0), F(e, 10.62, z1)], CREAMW, F.way(o, 0)); m.face([F(e - 0.02 * o, 10.62, roof), F(e - 0.02 * o, v, roof), F(e - 0.02 * o, v, z0), F(e - 0.02 * o, 10.62, z1)], CREAMW, F.way(-o, 0))
        d = (z1 - z0) / (v - 10.6) * 0.5; kit.slope(f"{X.name}.tile{i}", [(*F(u0 - 0.25, v + 0.5), z0 - d + 0.12), (*F(u1 + 0.25, v + 0.5), z0 - d + 0.12), (*F(u1 + 0.25, 10.6), z1 + 0.12), (*F(u0 - 0.25, 10.6), z1 + 0.12)], "trussTile", K, TILE, step=(5.2, 6))
for X in WINGS.values(): floors(X)

exec(compile((HERE / "ends.py").read_text(), "ends.py", "exec"))
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
exec(compile((HERE / "commons.py").read_text(), "commons.py", "exec"))
exec(compile((HERE / "lobby.py").read_text(), "lobby.py", "exec"))
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))

def far(m):
    """The four wings, the towers and the lobby as plain boxes with bands of windows, for anyone far off."""
    for X in WINGS.values(): X.far(m)
    for corners, over, n in kit.sheets: m.face(corners, over, n)
kit.far.append(far); kit.write()
