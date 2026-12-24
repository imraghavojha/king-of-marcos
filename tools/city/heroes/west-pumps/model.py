"""Jackson's pump house, water well and plant. python3 tools/city/heroes/west-pumps/model.py

Three small houses round one yard below the water tank. x runs along the plant towards the tank, y downhill to the street.
  M  the plant (c30679): flat roof, boilers, chilled-water pumps, control room, switch room, a stair to its roof
  F  the fire pump house (c61292): one red engine under a steep roof
  W  the water well (c21935): two well heads, the dosing room, the chlorine store
`plant.py` fits them out, `yard.py` holds the ground, the pipes, the fence and the occupation."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from fit import *  # noqa: E402,F403
from halls import gable_wall  # noqa: E402

BLOCKW, RED, BLUE, GREEN, ORANGE, YELLOW, GREY = "block#d9d3c3@0.3", "paint#a92d22@0.25", "paint#2f6d9e@0.25", "paint#4b8a62@0.25", "paint#c8762f@0.25", "paint#dba92a@0.25", "paint#7d8486@0.3"
RIB, RIBF, FLOOR, ROOFRED = "seamMetal#b9bbb2@0.35", "seamMetal#c4c4b7@0.35", "concrete#8d948c@0.25", "membrane#b56e60@0.5"
M0, F0, W0 = 0.45, 0.06, -0.42; MT, FT, WT = 4.3, 2.35, 2.55
h = Hall(HERE, Looks(BLOCKW, "paint#8fa69a@0.2", "paint#4e635b@0.2", "paint#4e635b@0.2", "paint#7d8486@0.25", "paint#3a3f3e@0.2")); kit, b, s = h.kit, h.inside, h.street; f = Fit(h, "pumps", [M0], [MT - 0.3]); P = partitions(h); land = terrain(HERE)
steel_door = lambda at, w=1.1, high=2.2, colour=GREY, **k: {**leaf(at, w, high, reveal=STONE, deep=0.12), "cols": 2 if w > 1.4 else 1, "frame": colour, "solid": colour, **k}
louvre = lambda at, w=1.2, high=0.9, sill=2.2: dict(at=at, w=w, h=high, sill=sill, cols=1, rows=6, frame="paint#8b8f8a@0.35", pane="paint#4b5250@0.4", deep=0.06, build="metalSheet", shelf=PRECAST)
pane = lambda at, w=1.3, high=0.9, sill=2.35: dict(at=at, w=w, h=high, sill=sill, cols=2, rows=1, frame=BRONZE, shelf=PRECAST)

# ---- M: buff brick on a concrete foot, a flat red-brown roof behind a pale coping.
MR = [(-4.94, -13.65), (-4.94, -3.3), (14.31, -3.3), (14.31, -13.65)]
def mstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if e == 1: return dict(at=mid, w=2.9, h=2.7, door=True, open=True, reveal=STONE) if i == 3 else louvre(mid) if i in (0, 2) else pane(mid)
    if e == 0: return steel_door(5.2, 1.2) if i == 1 else louvre(mid)
    if e == 2: return steel_door(mid, 1.2) if i == 2 else pane(mid) if i == 0 else None
    return pane(mid) if i % 2 else louvre(mid, sill=2.3)
MB = h.block("M", MR, [M0], MT, BUFF, -0.7, style=mstyle, pitch=3.3, thick=0.3, parapet=0.45, plinth=CONC, rooftop=ROOFRED, over=FLOOR)
# ---- F: red-brown brick, red doors in both gables, a steep pale roof with a louvred lantern on its ridge.
FR = [(-3.63, -2.15), (-3.63, 2.15), (3.63, 2.15), (3.63, -2.15)]
def fstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if e == 2: return steel_door(2.15, 1.7, 2.1, RED)
    if e == 0: return steel_door(2.15, 1.1, 2.1, RED)
    return louvre(mid, 1.3, 0.7, 1.2) if (i % 2 == 0) == (e == 1) else None
FB = h.block("F", FR, [F0], FT, REDBROWN, -0.75, style=fstyle, pitch=2.88, thick=0.25, parapet=0, plinth=CONC, rooftop=None, coping=None, over=FLOOR)
for e in (0, 2): gable_wall(kit, FB.facades[e], f"fg{e}", 0, 4.3, FT, 3.75, 1, REDBROWN, 0.25, coping=None)
def sheet(name, pts, over, under="planks#8a6a46@0.3", supports=None, step=(3.8, 3.6)):
    before = len(kit.panels); kit.slope(name, pts, "trussMetal", 1, over, under=under, step=step, thickness=0.14, back=under)
    if supports: [p.props.update(supports=supports) for p in kit.panels[before:]]
    return kit.panels[before:]
slab_under = lambda test: ",".join(p.name for p in kit.panels if test(p))
fwalls = slab_under(lambda p: p.name.startswith(("F.e", "fg")) and p.kind == "wall")
for sg in (-1, 1): sheet(f"froof{sg}", [(-4.15, sg * 2.72, 1.98), (4.15, sg * 2.72, 1.98), (4.15, 0, 3.75), (-4.15, 0, 3.75)], RIBF, supports=fwalls)
lan = kit.panel("lantern", "partition", "metalSheet", (0, 0, 3.98), 0, 0, (1.6, 0.8, 0.8), 1, supports="froof1.0.0,froof1.0.1,froof-1.0.0,froof-1.0.1"); m = lan.mesh((0, 0, 0)); m.box((-0.8, -0.4, 3.5), (0.8, 0.4, 4.2), GREY, "z- z+"); [m.box((x0, y0, 3.86 + i * 0.09), (x1, y1, 3.9 + i * 0.09), "paint#4b5250@0.4", "z-") for i in range(4) for x0, y0, x1, y1 in ((-0.7, -0.42, 0.7, -0.4), (-0.7, 0.4, 0.7, 0.42), (-0.82, -0.3, -0.8, 0.3), (0.8, -0.3, 0.82, 0.3))]
for sg in (-1, 1): m.quad((-0.95, sg * 0.55, 4.17), (0.95, sg * 0.55, 4.17), (0.95, 0, 4.42), (-0.95, 0, 4.42), RIBF, (0, sg, 1)); m.quad((-0.95, sg * 0.55, 4.16), (0.95, sg * 0.55, 4.16), (0.95, 0, 4.41), (-0.95, 0, 4.41), RIBF, (0, -sg, -1))
for x in (-0.95, 0.95): m.face([(x, -0.55, 4.17), (x, 0.55, 4.17), (x, 0, 4.42)], RIBF, (x, 0, 0))
# ---- W: painted block, two gables side by side with a valley between them.
WR = [(13.5, 8.92), (13.5, 14.5), (24.2, 14.5), (24.2, 9.46), (27.15, 9.46), (27.15, 5.7), (17.4, 5.7), (17.4, 8.92)]
def wstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if e == 0: return dict(at=2.79, w=2.4, h=2.55, door=True, open=True, reveal=STONE)
    if e == 1: return pane(mid, 1.2, 0.8, 1.7) if i % 2 == 0 else None
    if e == 2: return louvre(mid, 1.1, 0.8, 1.6) if i == 0 else None
    if e == 4: return steel_door(1.95, 1.1, 2.1, YELLOW)
    if e == 5: return steel_door(mid, 1.2, 2.1, GREY) if i == 1 else louvre(mid, 0.9, 0.5, 0.25) if i == 0 else pane(mid, 1.1, 0.7, 1.55)
    return None
WB = h.block("W", WR, [W0], WT, "block#cfd0c6@0.35", -1.4, style=wstyle, pitch=3.8, thick=0.25, parapet=0, plinth=CONC, rooftop=None, coping=None, over=FLOOR)
def tri(name, x, y0, y1, z0, yr, zr, out):  # the gable over a wall that runs along y, its outer face at x
    c = ((y0 + y1) / 2, (z0 + zr) / 2); q = [(y0 - c[0], z0 - c[1]), (y1 - c[0], z0 - c[1]), (yr - c[0], zr - c[1])]; p = kit.panel(name, "wall", "block", (x - out * 0.125, c[0], c[1]), math.pi / 2, 0, (y1 - y0, zr - z0, 0.25), 1, outline=[round(v, 4) for a in q for v in a]);
    m = p.mesh(); L = p.local
    for o, xx in ((out, x), (-out, x - out * 0.25)): pts = [L((xx, y0, z0)), L((xx, y1, z0)), L((xx, yr, zr))]; m.face(pts, "block#cfd0c6@0.35", tuple(u - v for u, v in zip(L((xx + o, c[0], c[1])), L((xx, c[0], c[1])))))
tri("wg0", 13.5, 8.92, 14.5, WT, 11.7, 3.62, -1); tri("wg1", 24.2, 8.92, 14.5, WT, 11.7, 3.62, 1); tri("wg2", 17.4, 5.7, 9.46, WT, 7.58, 3.27, -1); tri("wg3", 27.15, 5.7, 9.46, WT, 7.58, 3.27, 1)
P("mid", (17.65, 9.19), (24.0, 9.19), W0, WT + 0.05, 0, [gap(1.6, 2.4, 2.4)], thick=0.2, build="block", dado=(False, False))
wwalls = slab_under(lambda p: p.name.startswith(("W.e", "wg", "mid")) and p.kind in ("wall", "partition")); az = lambda y: 3.62 - abs(y - 11.7) * 0.384; bz = lambda y: 3.27 - abs(y - 7.58) * 0.384
for tag, x0, x1, ya, yb, zf in (("n", 13.1, 24.6, 11.7, 14.95, az), ("s0", 13.1, 17.4, 11.7, 8.5, az), ("s1", 17.4, 24.6, 11.7, 9.19, az), ("t", 17.0, 27.55, 7.58, 5.25, bz), ("u0", 17.0, 24.6, 7.58, 9.19, bz), ("u1", 24.6, 27.55, 7.58, 9.9, bz)): sheet(f"wroof{tag}", [(x0, ya, zf(ya)), (x1, ya, zf(ya)), (x1, yb, zf(yb)), (x0, yb, zf(yb))], RIB, supports=wwalls)
# Tie beams under the open roofs: the lamps hang from them.
def tie(name, a, c, z, supports): p = kit.panel(name, "roof", "woodPost", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z + 0.07), 0, 0, (max(0.14, abs(c[0] - a[0])), max(0.14, abs(c[1] - a[1])), 0.14), 1, supports=supports); p.mesh((0, 0, 0), True).box((min(a[0], c[0]) - 0.05 * (a[0] == c[0]), min(a[1], c[1]) - 0.05 * (a[1] == c[1]), z), (max(a[0], c[0]) + 0.05 * (a[0] == c[0]), max(a[1], c[1]) + 0.05 * (a[1] == c[1]), z + 0.14), "steel#8b8e90@0.3"); b.floors.append((min(a[0], c[0]) - 0.1, min(a[1], c[1]) - 0.1, max(a[0], c[0]) + 0.1, max(a[1], c[1]) + 0.1, z + 0.14, p))
for x in (-1.8, 1.8): tie(f"tf{x}", (x, -1.95), (x, 1.95), 2.36, fwalls)
for x in (16.0, 19.0, 22.0): tie(f"ta{x}", (x, 9.3 if x > 17.4 else 9.15), (x, 14.3), 2.56, wwalls)
for x in (20.0, 25.4): tie(f"tb{x}", (x, 5.9), (x, 9.1 if x < 24 else 9.25), 2.56, wwalls)
exec(compile((HERE / "plant.py").read_text(), "plant.py", "exec")); exec(compile((HERE / "yard.py").read_text(), "yard.py", "exec"))
