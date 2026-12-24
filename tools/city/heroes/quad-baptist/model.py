"""Baptist Student Center, the north half: a stone house on the slope. python3 tools/city/heroes/quad-baptist/model.py

x points east, y north. From the road on the west one enters the upper floor: porch, lounge, quiet room, office. The lounge looks down over a rail into
the hall, two storeys high with a lantern on its roof, whose door is level with the car park on the east. Under the lounge: kitchen, music room,
stores. A band of blue tiles runs round the house and ends in the pool of the hall. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
from halls import Hall  # noqa: E402
from hillside import Site  # noqa: E402
from modern import BRONZE, flat, leaves  # noqa: E402
from plant import IRON  # noqa: E402
from river import band, mural, waves  # noqa: E402
from shell import Front  # noqa: E402

PI = math.pi; L, U, S, T = -1.2, 1.85, -0.6, 5.3  # hall, upper floor, stage, roof
STONE, BONE, CREAM, TERRA = "ashlar#c7b69b@0.35", "stucco#ddd3bd@0.3", "plaster#ddd6c4@0.2", "clayTile#ab5039@0.35"
OAK, TIMBER, BOARDS, SLATE = "woodFloor#a47a47@0.3", "planks#7d5733@0.3", "planks#b99a6a@0.25", "tileFloor#8f8874@0.4"
CARPET, CEIL, MAROON = "carpet#5f5a4a@0.45", "ceilingTile#d9d5c8@0.2", "paint#714e52@0.3"
RAILS = {"top": TIMBER, "bars": IRON, "steel": True}
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall = CREAM

BARS = dict(pane=(0.55, 0.6), frame=BRONZE, glass="glass#9fb0ab", broken=0, board=0, vent=False)
def arched(at, sill, w=1.3, hh=1.9): return dict(at=at, w=w, sill=sill, h=hh, rise=w / 2 - 0.02, arch=BONE, sash=BARS, ledge=BONE)
def square(at, sill, w=1.2, hh=0.9): return dict(at=at, w=w, sill=sill, h=hh, sash=BARS, ledge=BONE, lintel=BONE)
def door(at, sill, w, n, hh=2.25, solid=None): return dict(at=at, w=w, sill=sill, h=hh, door=True, fill=leaves(n, solid, BRONZE), lintel=BONE, ledge="concrete#8f8a7d@0.5")
def wall(name, a, c, cuts, holes, mitre, low=()):
    """Two storeys. `low` are openings of the lower one in bays that have a window above too."""
    return Front(kit, name, a, c, [-2.4, U - 0.25, T + 0.25], [0, 1], cuts, thick=0.3, out=STONE, into=CREAM, holes=[*holes, *low], mitre=mitre)


# ---- Outer walls, clockwise from the south-west corner. The south wall stands against the older half of the house and has no openings.
f_w2 = wall("w2", (-3.97, -11.27), (-3.97, -9.35), [0, 1.92], [], (1, -1))
f_wb = wall("wb", (-3.97, -9.35), (-5.5, -9.35), [0, 1.53], [], (-1, 1))
f_w1 = wall("w1", (-5.5, -9.35), (-5.5, -1.22), [0, 4.1, 8.13], [arched(2.05, 2.55, 1.4, 1.95), arched(6.1, 2.75, 1.3, 1.75)], (1, -1))
f_ps = wall("ps", (-5.5, -1.22), (-7.08, -1.22), [0, 1.58], [], (-1, 1))
f_pw = wall("pw", (-7.08, -1.22), (-7.08, 3.17), [0, 4.39], [door(2.2, U, 1.9, 2, 2.3)], (1, 1))
f_pn = wall("pn", (-7.08, 3.17), (-3.62, 3.17), [0, 3.46], [arched(1.7, U + 0.9)], (1, -1))
f_w0 = wall("w0", (-3.62, 3.17), (-3.62, 11.0), [0, 4.0, 7.83], [arched(2.3, U + 0.9), arched(5.7, U + 0.9)], (-1, 1))
f_n = wall("n", (-3.62, 11.0), (5.97, 11.0), [0, 2.6, 6.2, 9.59], [door(1.25, U, 1.0, 1), arched(4.5, U + 0.9), arched(7.8, U + 0.9)], (1, 1))
f_e = wall("e", (5.97, 11.0), (5.97, -10.79), [0, 3.0, 6.0, 8.9, 11.8, 13.0, 15.8, 18.4, 21.79],
           [arched(1.6, U + 0.9), arched(4.5, U + 0.9), arched(7.3, U + 0.9), arched(10.45, U + 0.9), arched(14.4, L + 1.0, 1.5, 4.6), arched(17.1, 1.75, 1.5, 2.05), arched(19.9, L + 1.0, 1.5, 4.6)], (1, 1),
           [square(1.6, 0.8, 1.5, 0.6), square(4.5, 0.35, 1.5, 0.95), square(7.3, 0.1, 1.5, 1.2), square(10.45, 0.1, 1.5, 1.2), door(17.1, L, 1.9, 2, 2.35)])
FRONTS = dict(w2=f_w2, wb=f_wb, w1=f_w1, ps=f_ps, pw=f_pw, pn=f_pn, w0=f_w0, n=f_n, e=f_e)
kit.panel("s.wall", "wall", "limestone", (1.0, -10.89, 1.58), 0.0451, 0, (9.95, 7.95, 0.3), 0); a, c = (5.97, -10.79), (-3.97, -11.27)
m = kit.panel("s.face", "parapet", "limestone", (1.0, -10.5, 1.9), 0, 0, (9.34, 6.2, 0.12), 0).mesh((0, 0, 0)); [m.quad((*p, -2.4), (*q, -2.4), (*q, T + 0.25), (*p, T + 0.25), STONE, n) for p, q, n in ((a, c, (0.05, -1, 0)), ((5.67, -10.5), (-3.67, -10.95), (0, 1, 0)))]; m.quad((*a, T + 0.25), (*c, T + 0.25), (-3.97, -10.9, T + 0.25), (5.97, -10.45, T + 0.25), STONE, (0, 0, 1))
q = kit.panels[-1].mesh((0, 0, 0), True); q.quad((-3.67, -10.42, S), (5.67, -10.42, S), (5.67, -10.42, T), (-3.67, -10.42, T), CREAM, (0, 1, 0)); mural(q, -3.3, 5.3, S + 1.2, T - 0.55, -10.41); [q.box(lo, hi, TIMBER) for lo, hi in (((-3.4, -10.42, S + 1.1), (5.4, -10.36, S + 1.2)), ((-3.4, -10.42, T - 0.55), (5.4, -10.36, T - 0.45)), ((-3.4, -10.42, S + 1.2), (-3.3, -10.36, T - 0.55)), ((5.3, -10.42, S + 1.2), (5.4, -10.36, T - 0.55)))]
for nm, f in FRONTS.items():  # coping of clay tiles like the older half, a stone foot, and the river of blue tiles under the coping
    n = len(f.cuts) - 2
    for i, (u, v) in enumerate(zip(f.cuts, f.cuts[1:])):
        m = f.mesh(1, i); e0, e1 = 0.07 * (i == 0 and f.f.mitre0 == 1), 0.07 * (i == n and f.f.mitre1 == 1); m.box((u - e0, -0.37, T + 0.25), (v + e1, 0.07, T + 0.32), TERRA); m.sweep([(-0.3, T + 0.42), (-0.15, T + 0.44), (0.0, T + 0.42), (0.07, T + 0.32), (-0.37, T + 0.32)], u, v, TERRA, f.f.mitre0 if i == 0 else 0, f.f.mitre1 if i == n else 0)
        p = f.panels[0, i]; hole = p.props.get("opening"); deep = hole and hole[1] + p.center[2] < L + 0.1; mid = (u + v) / 2
        for a, c in ([(u, mid + hole[0]), (mid + hole[2], v)] if deep else [(u - e0 * 0.7, v + e1 * 0.7)]): f.mesh(0, i).box((a, 0, -2.4), (c, 0.05, L + 0.45), BONE, "y- z-")
Z = T - 0.1; band(f_w1, waves(0, 8.13, Z), seed=1); band(f_ps, waves(0, 1.58, Z), seed=2); band(f_pw, waves(0, 4.39, Z), seed=3); band(f_pn, waves(0, 3.46, Z), seed=4); band(f_w0, waves(0, 7.83, Z), seed=5); band(f_n, waves(0, 9.59, Z), seed=6)
fall = [(12.4 + 0.33 * math.sin((Z - z) * 2.1) * min(1, (Z - z) * 1.5), z) for z in [Z - 0.12 * i for i in range(int((Z - L - 0.55) / 0.12) + 1)]]; band(f_e, waves(0, 12.0, Z) + [(12.25, Z - 0.02)] + fall, 0.3, seed=7); band(f_e, waves(12.55, 21.6, Z), seed=8)
band(f_w1, [(8.0 - 0.16 * i, U + 1.05 - 0.102 * i + 0.07 * math.sin(i * 0.9)) for i in range(30)] + waves(0.1, 3.2, L + 1.1)[::-1], 0.3, seed=9, inside=True)

# ---- Floors. The seams run under the partitions.
low = lambda nm, ring, tone, z=L, **k: flat(b, nm, ring, z, 0, tone, None, kind="floor", build="slab", inside=True, thick=0.4, step=4.4, **k)
low("floor.hall", [(-5.2, -9.05), (-3.67, -9.05), (-3.67, -10.48), (5.67, -10.48), (5.67, -0.72), (-5.2, -0.72)], OAK); low("floor.way", [(-3.32, -0.72), (-0.85, -0.72), (-0.85, 10.7), (-3.32, 10.7)], SLATE); low("floor.kitchen", [(-0.85, -0.72), (5.67, -0.72), (5.67, 4.65), (-0.85, 4.65)], SLATE); low("floor.music", [(-0.85, 4.65), (5.67, 4.65), (5.67, 7.95), (-0.85, 7.95)], CARPET); low("floor.store", [(-0.85, 7.95), (5.67, 7.95), (5.67, 10.7), (-0.85, 10.7)], SLATE)
low("stage", [(-3.6, -10.48), (5.67, -10.48), (5.67, -7.8), (-3.6, -7.8)], "woodFloor#7d5636@0.3", S, fascia="planks#6b4a2c@0.35", high=0.6, lip=0.0)
top = lambda nm, ring, tone, **k: flat(b, nm, ring, U, 1, tone, CEIL, TIMBER, thick=0.25, high=0.3, lip=0.0, kind="floor", inside=True, step=4.4, **k)
top("up.porch", [(-6.78, -0.92), (-5.2, -0.92), (-5.2, -0.8), (-3.5, -0.8), (-3.5, 2.87), (-6.78, 2.87)], SLATE); top("up.lounge", [(-3.5, -0.8), (5.67, -0.8), (5.67, 5.25), (-0.85, 5.25), (-0.85, 3.6), (-3.32, 3.6), (-3.32, 2.87), (-3.5, 2.87)], OAK); top("up.way", [(-2.12, 3.6), (-0.85, 3.6), (-0.85, 10.7), (-3.32, 10.7), (-3.32, 8.1), (-2.12, 8.1)], OAK); top("up.quiet", [(-0.85, 5.25), (5.67, 5.25), (5.67, 7.95), (-0.85, 7.95)], CARPET); top("up.office", [(-0.85, 7.95), (5.67, 7.95), (5.67, 10.7), (-0.85, 10.7)], CARPET)
for nm, x0, y0, x1, y1, z in (("sill.p", -7.08, 0.03, -6.78, 1.93, U), ("sill.n", -2.87, 10.7, -1.87, 11.0, U), ("sill.e", 5.67, -7.05, 5.97, -5.15, L)): kit.slab(nm, x0, y0, x1, y1, z + 0.003, 0.25, "slab", int(z > 0), "concrete#8f8a7d@0.5", None)
b.stairs("st.hall", (-4.55, -5.4, L), (-4.55, -0.8, U), 1.1, 0, OAK, TIMBER, open_sides=(1,), rail=RAILS); b.stairs("st.way", (-2.72, 3.45, L), (-2.72, 8.1, U), 1.1, 0, SLATE, "paint#8b877c@0.3", open_sides=(1,), rail=RAILS)
for nm, x in (("st.s0", -2.6), ("st.s1", 4.85)): b.stairs(nm, (x, -7.0, L), (x, -7.8, S), 1.3, 0, "woodFloor#7d5636@0.3", "planks#6b4a2c@0.3")

# ---- Inner walls.
D = lambda at, w=1.0, hh=2.1, **k: {"at": at, "wide": w, "high": hh, "leaf": None, **k}
b.partition("hw", (-5.2, -0.72), (5.67, -0.72), L, U - 0.25, 0, [D(3.7, 1.1), D(7.0, 2.2, 2.0), D(9.85, 1.0, leaf="open", swing=1)]); b.partition("ret", (-3.4, -0.64), (-3.4, 3.2), L, U - 0.25, 0, plain=True)
b.partition("way", (-0.85, -0.64), (-0.85, 10.7), L, U - 0.25, 0, [D(2.3, 1.0), D(7.0, 0.95, leaf="open", swing=-1), D(9.9, 0.9, leaf="open", swing=-1)]); b.partition("k.m", (-0.77, 4.65), (5.67, 4.65), L, U - 0.25, 0); b.partition("m.s", (-0.77, 7.95), (5.67, 7.95), L, U - 0.25, 0, [D(5.2, 0.95, leaf="open", swing=1)]); b.partition("wc", (2.4, 8.03), (2.4, 10.7), L, U - 0.25, 0)
kit.panel("hatch", "partition", "drywall", (1.8, -0.72, L + 0.5), 0, 0, (2.2, 1.0, 0.16), 0).mesh((0, 0, 0), True).box((0.7, -0.8, L), (2.9, -0.64, L + 1.0), "planks#8f6a40@0.25", "z-"); kit.slab("hatch.top", 0.65, -1.02, 2.95, -0.4, L + 1.04, 0.05, "woodDoor", 0, "planks#a5793f@0.25", TIMBER, kind="parapet", edge=TIMBER, supports="hatch")
b.partition("ves", (-3.5, -0.8), (-3.5, 2.87), U, T - 0.25, 1, [D(1.85, 1.7, 2.35)]); b.partition("u.way", (-0.85, 5.25), (-0.85, 10.7), U, T - 0.25, 1, [D(1.3, 0.95, leaf="open", swing=-1), D(4.0, 0.95, leaf="open", swing=-1)]); b.partition("u.q", (-0.93, 5.25), (5.67, 5.25), U, T - 0.25, 1, [D(4.5, 0.95, leaf="open", swing=1)]); b.partition("u.o", (-0.77, 7.95), (5.67, 7.95), U, T - 0.25, 1)
for nm, a, c in (("r.hall0", (-3.98, -0.84), (0.8, -0.84)), ("r.hall1", (0.8, -0.84), (5.64, -0.84)), ("r.well0", (-2.08, 3.56), (-2.08, 8.1)), ("r.well1", (-3.3, 3.56), (-2.08, 3.56))): b.rail(nm, a, c, U, 1, 1.0, RAILS)

# ---- The flat roof, and over the hall a lantern with windows all round.
LX0, LX1, LY0, LY1 = -2.8, 3.9, -8.6, -2.4; ROOF, GREEN_ = "membrane#dedcd2@0.35", "seamMetal#6f8f86@0.35"
flat(b, "roof", [(-5.22, -9.07), (-3.7, -9.07), (-3.7, -10.9), (5.7, -10.5), (5.7, 10.72), (-3.34, 10.72), (-3.34, 2.89), (-6.8, 2.89), (-6.8, -0.94), (-5.22, -0.94)], T, 1, ROOF, CEIL, thick=0.25, holes=[(LX0 + 0.17, LY0 + 0.17, LX1 - 0.17, LY1 - 0.17)], step=4.4)
lan = lambda nm, a, c, k: Front(kit, nm, a, c, [T - 0.1, 6.8], [2], [k * i for i in range(4)], thick=0.18, build="studSiding", out=GREEN_, into=BOARDS, holes=[dict(at=k * (i + 0.5), w=k - 0.36, sill=5.72, h=0.86, ring=False, reveal=BOARDS, ledge=GREEN_, deep=0.08, sash=dict(BARS, pane=(0.62, 0.9))) for i in range(3)], mitre=(1, 1))
lan("lan.w", (LX0, LY0), (LX0, LY1), (LY1 - LY0) / 3); lan("lan.n", (LX0, LY1), (LX1, LY1), (LX1 - LX0) / 3); lan("lan.e", (LX1, LY1), (LX1, LY0), (LY1 - LY0) / 3); lan("lan.s", (LX1, LY0), (LX0, LY0), (LX1 - LX0) / 3)
flat(b, "lan.top", [(LX0 - 0.35, LY0 - 0.35), (LX1 + 0.35, LY0 - 0.35), (LX1 + 0.35, LY1 + 0.35), (LX0 - 0.35, LY1 + 0.35)], 6.98, 2, ROOF, BOARDS, GREEN_, thick=0.18, high=0.26, lip=0.05, step=3.6)
for i, y in enumerate((LY0 - 0.2, LY1 + 0.2)): kit.panel(f"beam{i}", "parapet", "woodPost", (0.235, y, T - 0.5), 0, 0, (11.2, 0.46, 0.2), 1).mesh((0, 0, 0), True).box((-5.18, y - 0.1, T - 0.72), (5.65, y + 0.1, T - 0.25), TIMBER)
for i, x in enumerate((LX0 - 0.12, LX1 + 0.12)): kit.panel(f"beam{i + 2}", "parapet", "woodPost", (x, -5.5, T - 0.42), 0, 0, (0.16, 0.34, 6.4), 1, supports="beam0,beam1").mesh((0, 0, 0), True).box((x - 0.08, LY0 - 0.1, T - 0.58), (x + 0.08, LY1 + 0.1, T - 0.25), TIMBER)
m = kit.panel("chimney", "parapet", "limestone", (5.35, 2.1, 6.1), 0, 0, (0.8, 1.62, 1.1), 2).mesh((0, 0, 0)); m.box((4.95, 1.55, T), (5.75, 2.65, 6.75), "ledgestone#b8a888@0.5", "z-"); m.box((4.88, 1.48, 6.75), (5.82, 2.72, 6.85), BONE); m.lathe([(0.16, 0), (0.14, 0.16), (0.1, 0.16), (0, 0.1)], (5.35, 2.1, 6.85), TERRA, 10)

from rooms import outside, places, rooms  # noqa: E402
from bath import bath  # noqa: E402
rooms(h, L, U, S, T - 0.25); outside(h, site, L, U, FRONTS); bath(h, site, L, U, S); places(kit, L, U, S)
def far(m):
    ring = [(-3.97, -11.27), (-3.97, -9.35), (-5.5, -9.35), (-5.5, -1.22), (-7.08, -1.22), (-7.08, 3.17), (-3.62, 3.17), (-3.62, 11.0), (5.97, 11.0), (5.97, -10.79)]
    for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, -2), (*q, -2), (*q, T + 0.4), (*p, T + 0.4), STONE, (p[1] - q[1], q[0] - p[0], 0))
    for x0, y0, x1, y1 in ((-5.4, -9.3, 5.9, 3.1), (-7.0, -1.2, -5.4, 3.1), (-3.6, 3.1, 5.9, 10.9), (-3.9, -11, 5.9, -9.3)): m.quad((x0, y0, T), (x1, y0, T), (x1, y1, T), (x0, y1, T), ROOF, (0, 0, 1))
    m.box((LX0, LY0, T), (LX1, LY1, 6.9), "paint#8fa39a", "z- z+"); m.quad((LX0 - 0.35, LY0 - 0.35, 7), (LX1 + 0.35, LY0 - 0.35, 7), (LX1 + 0.35, LY1 + 0.35, 7), (LX0 - 0.35, LY1 + 0.35, 7), ROOF, (0, 0, 1))
kit.far.append(far); site.write(storeys=2, open=[[-7.3, -0.1, 1.8, -6.6, 2.1, 4.3], [-3.0, 10.5, 1.8, -1.7, 11.2, 4.2], [5.5, -7.2, -1.3, 6.2, -5.0, 1.3]], clear=[[[-10.5, -11.2], [8.5, -10.7], [8.5, 13.5], [-10.5, 13.5]]]); kit.write()
