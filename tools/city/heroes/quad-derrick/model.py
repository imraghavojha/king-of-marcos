"""Derrick Hall. python3 tools/city/heroes/quad-derrick/model.py

y points north. The Quad is to the south, where the ground is a storey lower, so people walk through it from one level
to the other. Outline and roof heights are surveyed; floors and rooms are guessed from the window rows.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-math")]
from halls import Hall, switchback, well  # noqa: E402
from statues import stallions  # noqa: E402

BRICK, PIER, BASE = "brickTan#d0b9a2@0.22", "brickTan#c6ae98@0.26", "concrete#a89c88@0.5"
L = [-1.9, 1.75, 5.4, 9.1]; ROOF = 12.8
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
square = dict(w=1.10, h=1.15, sill=1.30, cols=1, rows=2, frame="paint#3a3633@0.1", deep=0.32, splay=(0.24, 0.22))  # deep splayed brick, as behind the statue in the university's pictures
arcade = dict(w=1.80, h=2.75, sill=0.0, round=True, cols=2, rows=3, frame="paint#2a2826@0.1", deep=0.3)
glass = dict(w=2.0, h=2.4, door=True, cols=2, rows=1)

def rows(doors=(), low=True, solid=(), arches=()):
    """Pairs of square windows between solid piers, on every floor."""
    def style(e, k, i, n, s0, s1):
        for de, dk, at in doors:
            if (e, k) == (de, dk) and s0 <= at < s1: return {**glass, "at": min(max(at, s0 + 1.05), s1 - 1.05), "w": min(1.9, s1 - s0 - 0.1)}
        if arches and e in arches and k == 0: return arcade if i % 2 == 0 and n - 1 > i > 0 else None
        if e in solid or (k == 0 and not low) or i % 3 == 0 or n < 3: return None
        return {**square, "blind": 0.4 if (i * 7 + k * 5) % 9 == 0 else 0}
    return style

W0 = [well(4.6, 6.45, L[0], L[1], (0, 1)), ]; W1 = [well(-9.9, -11.6, L[0], L[1], (0, -1))]
M = h.block("M", [(-23.6, -3.1), (-23.6, 7.5), (-19.0, 7.5), (-19.0, 9.9), (-23.6, 9.9), (-23.6, 12.4), (27.9, 12.4), (27.9, 9.7), (23.2, 9.7), (23.2, 7.2), (27.9, 7.2), (27.9, -3.1), (-7.7, -3.1), (-20.9, -3.1)], L, ROOF, BRICK, -3.2, pitch=2.15, wells=W0,
            skip={5: 99, 12: 99}, plinth=BASE, style=rows([(11, 0, 17.0), (11, 0, 19.0)], solid=(1, 2, 3, 4, 6, 7, 8, 9, 13)))
N = h.block("N", [(-23.6, 12.4), (-23.6, 35.4), (27.9, 35.4), (27.9, 25.0), (23.2, 25.0), (23.2, 22.7), (27.9, 22.7), (27.9, 12.4)], L[1:], ROOF, BRICK, -1.0, pitch=2.15, first=1, skip={7: 99}, plinth=BASE, style=rows([(1, 0, 25.0), (6, 0, 5.2)], solid=(3, 4, 5)))
S = h.block("S", [(-23.4, -36.0), (-23.4, -9.2), (-20.9, -9.2), (-20.9, -3.1), (-7.7, -3.1), (-7.7, -9.2), (-6.3, -9.2), (-6.3, -36.0)], L, ROOF, BRICK, -3.4, pitch=2.15, wells=W1, skip={3: 99}, plinth=BASE, style=rows([(7, 0, 8.7), (6, 0, 6.5)], solid=(1, 2, 4, 5), arches=(6,)))
h.block("P", [(-23.4, -36.0), (-23.4, -16.5), (-12.8, -16.5), (-12.8, -36.0)], [ROOF], 16.6, BRICK, ROOF, pitch=3.6, first=4, coping="stucco#d9d2c4@0.35", floors=False, plinth=BRICK)
# Brick piers run the full height between the pairs of windows, and a pale band closes the top.
for block in (M, N, S):
    for f in block.facades:
        for q in [q for q in kit.panels if q.name.startswith(f.name + ".") and q.kind == "wall" and "opening" not in q.props and "base" not in q.name]:
            if f.length < 8: continue
            c = (q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1]; w = q.props["size"][0] / 2; z0, z1 = q.center[2] - q.props["size"][1] / 2, q.center[2] + q.props["size"][1] / 2
            f.mesh(q).box((c - w + 0.12, 0, z0), (c + w - 0.12, 0.16, min(z1, ROOF - 0.35)), PIER, "y- z-" + ("" if z1 > ROOF - 0.4 else " z+"))
        for q in [q for q in kit.panels if q.name.startswith(f"{f.name}.{len(block.levels) - 1}.") and q.kind == "wall"]:
            c = (q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1]; w = q.props["size"][0] / 2
            f.mesh(q).box((c - w, 0, ROOF - 0.35), (c + w, 0.18, ROOF + 0.38), "stucco#cfc2aa@0.4", "y- x- x+")
s.totem(14.6, -6.0, -2.0, 0.0, "DERRICK HALL", ("MATHEMATICS LAB", "FOREIGN LANGUAGES"))
s.steps((10.0, -4.7, -2.25), (10.0, -3.1, L[0]), 4.6, 3); s.pad(26.0 + 1.9, 15.3, 30.4, 19.1, L[1] - 0.02, 0.9); s.pad(-0.4, 35.4, 3.2, 38.0, L[1] - 0.02, 0.9)
for x in (-1.2, 4.0): s.bench(x, 39.4, 1.3, math.pi)
# Inside.

def lectern(name, x0, y0, x1, y1, z, storey, front="x-", **_):
    """The teacher's heavy desk of the first model, on its old spot. Seats, boards and lamps come from rooms.py."""
    s = -1 if front[1] == "-" else 1; w = (y1 - y0) if front[0] == "x" else (x1 - x0); u, v = min(w / 2 - 0.9, 2.6) * 0.55, 1.7
    x, y = ((x0 if s < 0 else x1) - s * v, (y0 + y1) / 2 + u) if front[0] == "x" else ((x0 + x1) / 2 + u, (y0 if s < 0 else y1) - s * v); a, c = (0.45, 0.85) if front[0] == "x" else (0.85, 0.45)
    b.solid(f"{name}.desk", x - a, y - c, x + a, y + c, z, z + 0.78, storey, "planks#7b5a3c@0.15", top="planks#94704a@0.1")

P = b.partition; D = lambda at, leaf="open", **k: {"at": at, "wide": 1.05, "high": 2.2, "leaf": leaf, "panels": "slim", **k}; wide = lambda at, w=2.4: {"at": at, "wide": w, "high": 2.6, "leaf": None}
PIPE = {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}
for k in range(4):
    z, t = L[k], (L + [ROOF])[k + 1] - 0.3; tag = f"derrick{k}"
    # East-west corridor of the main block and the long one down the south wing, on every floor.
    P(f"m{k}n", (-18.8, 5.9), (27.5, 5.9), z, t, k, [D(4), D(12), wide(23.4, 3.1), D(30), D(40)] if k == 0 else [D(4), D(11), wide(18.8, 2.6), wide(23.4, 3.1), D(30), D(40)])
    P(f"m{k}s", (-13.2, 3.1), (27.5, 3.1), z, t, k, [D(3), D(12), *([wide(23.2, 2.4)] if k == 0 else [D(23)]), D(33)])
    P(f"s{k}w", (-16.0, -35.6), (-16.0, 5.7), z, t, k, [D(5), D(14), D(23)]); P(f"s{k}e", (-13.2, -35.6), (-13.2, 3.1), z, t, k, [D(5), D(14), wide(22.4, 3.1), D(32)])
    for y in (-26.0, -17.2): P(f"s{k}r{y}", (-23.0, y), (-16.0, y), z, t, k, [D(3, None)]); P(f"s{k}q{y}", (-13.2, y), (-6.7, y), z, t, k, [D(3, None)])
    P(f"s{k}q", (-13.2, -9.0), (-7.9, -9.0), z, t, k, [D(2.4, None)]); P(f"m{k}x", (-0.8, -2.7), (-0.8, 3.1), z, t, k, [D(2.6, None)])
    for x in (8.4, 11.6) if k == 0 else (8.4,): P(f"m{k}y{x}", (x, -2.7), (x, 3.1), z, t, k, [D(3.0)] if k == 0 else [D(3.0, None)])
    for x in (2.8, 8.0): P(f"st{k}{x}", (x, 5.9), (x, 12.2), z, t, k)
    if k == 0: P("back0", (-18.8, 11.9), (27.5, 11.9), z, t, 0); P("fill0", (-23.0, 3.0), (-16.0, 3.0), z, t, 0); [P(f"n0{x}", (x, 5.9), (x, 11.9), z, t, 0, [D(3.0, None)]) for x in (-9.0, 16.0)]
    else:
        P(f"n{k}w", (-1.4, 5.9), (-1.4, 35.0), z, t, k, [D(9), D(20)]); P(f"n{k}e", (1.4, 5.9), (1.4, 35.0), z, t, k, [D(12), D(23)])
        for y in (15.0, 25.2): P(f"n{k}a{y}", (-23.2, y), (-1.4, y), z, t, k, [D(12, None)]); P(f"n{k}b{y}", (1.4, y), (23.0, y), z, t, k, [D(10, None)])
        for y in (10, 18, 26, 33): b.lamp(0, y, t, circuit=tag, candela=1000)
    for x in (-10, -2, 6, 14, 22): b.lamp(x, 4.5, t, 1.2, 0.6, tag, 1000, 8)
    for y in (-31, -23, -15, -7): b.lamp(-14.6, y, t, circuit=tag, candela=1000)
    if k == 0:
        lectern("d101", -12.9, -25.8, -6.9, -17.4, z, 0, "y-", rows=3, wide=4, circuit=tag, ceiling=t); lectern("d102", -22.8, -25.8, -16.2, -17.4, z, 0, "y-", rows=3, wide=4, circuit=tag, ceiling=t); lectern("d103", -22.8, -35.4, -16.2, -26.2, z, 0, "y-", rows=4, wide=4, circuit=tag, ceiling=t)
        lectern("d104", -12.9, -2.5, -1.0, 2.9, z, 0, "x-", rows=5, wide=4, circuit=tag, ceiling=t); lectern("d105", 11.9, -2.5, 27.3, 2.9, z, 0, "x+", rows=7, wide=4, circuit=tag, ceiling=t)
    if k == 1:
        lectern("d201", -23.0, 15.2, -1.6, 25.0, z, 1, "x-", rows=7, wide=7, circuit=tag, ceiling=t); lectern("d202", 1.6, 25.4, 22.8, 34.8, z, 1, "x+", rows=7, wide=7, circuit=tag, ceiling=t); lectern("d203", -23.0, 25.4, -1.6, 34.8, z, 1, "x-", rows=6, wide=7, circuit=tag, ceiling=t)
    if k < 3: switchback(h, f"stairN.{k}", 4.6, 6.45, z, L[k + 1], k, (0, 1), slope=33.5); switchback(h, f"stairS.{k}", -9.9, -11.6, z, L[k + 1], k, (0, -1), slope=33.5)
for r, tag in ((W0[0], "N"), (W1[0], "S")):
    for x in (r[0] - 0.05, r[2] + 0.05): b.rail(f"top{tag}{x:.1f}", (x, r[1]), (x, r[3]), L[3], 3, 1.05, PIPE)
p = kit.place
for n, q, note in (("South door", (10.0, -1.6, L[0]), "from the Quad"), ("Lower corridor", (6, 4.5, L[0]), "2.8 wide"), ("South wing corridor", (-14.6, -25, L[0]), "doors at the far end and on the east side"), ("Classroom 101", (-9, -18.5, L[0]), ""), ("Classroom 104", (-3, 1, L[0]), "")): p("Derrick, lower floor", n, q, note)
for n, q, note in (("North door", (1.4, 34.0, L[1]), "level with the lane behind"), ("Entrance corridor", (0, 20, L[1]), "2.8 wide"), ("East door", (26.5, 17.6, L[1]), ""), ("Classroom 201", (-6, 17, L[1]), ""), ("Classroom 202", (4, 30, L[1]), ""), ("North stair, foot", (3.8, 5.4, L[0]), "climbs to the fourth floor"), ("South stair, foot", (-10.6, -11.2, L[0]), "climbs to the fourth floor"), ("Fourth floor corridor", (6, 4.5, L[3]), "looks over the stallions")): p("Derrick, upper floors and stairs", n, q, note)
stallions(kit)
for part_ in ("rooms.py", "site.py"): exec(compile((HERE / part_).read_text(), str(HERE / part_), "exec"))
h.finish()
from panes import office_panes  # noqa: E402
print(f"  {office_panes(HERE / 'model.glb')} panes with blinds or nothing")
