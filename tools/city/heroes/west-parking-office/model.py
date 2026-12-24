"""Parking Services at the corner of the Matthews garage. python3 tools/city/heroes/west-parking-office/model.py

x runs along the downhill street towards the garage, y uphill to the garage's upper drive. The hill falls more than three metres to the south-east.
  L  -3.05  the yard of the little white cars, workshop, impound store (under the south-east half)
  U   0.42  the public hall with its counter, offices, the briefing room and the permit room
  T   5.30  the flat roof, and on it the upper rooms of the two tile-roofed towers
`office.py` fits out the main floor, `depot.py` the lower floor and the towers, `street.py` the ground and the occupation."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from fit import *  # noqa: E402,F403
from halls import switchback, tiled, well  # noqa: E402

L, U, T, H = -3.05, 0.42, 5.3, 9.85
ROOFRED, TILE, WOODCEIL = "membrane#b0685a@0.45", "clayTile#b9703f@0.4", "planks#9a7248@0.25"
YELLOW, WHITE, GREYP, AMBER = "paint#e2b11f@0.2", "paint#eceae2@0.12", "paint#83888a@0.25", "paint#ffae2a@0!0.7"
XE, XW = 11.85, -12.1
h = Hall(HERE, Looks(PLASTER, "paint#8f3b36@0.15", OAK, "paint#cfc6b2@0.12", OAK, "paint#4a3a34@0.2")); kit, b, s = h.kit, h.inside, h.street; f = Fit(h, "park", [L, U, T], [U - 0.4, T - 0.3, H]); P = partitions(h); land = terrain(HERE)
glassy = lambda w, high, sill, cols=2, rows=2, **k: dict(w=w, h=high, sill=sill, cols=cols, rows=rows, frame=BRONZE, deep=0.18, reveal=PRECAST, shelf=PRECAST, **k)
way_in = lambda at, w=1.8, high=2.5: {**leaf(at, w, high, reveal=PRECAST, deep=0.16), "cols": 2 if w > 1.3 else 1, "frame": BRONZE}

SKY = [(-9.4, 6.4), (-5.4, 6.4), (-1.4, 6.4), (-5.0, 11.4), (-1.0, 11.4)]; WELL_L, WELL_E, WELL_W = well(9.99, 2.6, L, U, (0, -1), 1.4, 1.5), well(9.99, 2.6, U, T, (0, -1), 1.4, 1.5), well(-13.75, -7.05, U, T, (-1, 0), 1.4, 1.25, 37.9)

# ---- The main floor under a flat red roof. The long slanting side looks at the street.
MR = [(-6.31, 16.0), (XE, 16.0), (XE, -10.86), (-8.4, -10.86), (XW, -10.86), (XW, -8.9), (XW, -0.45), (-15.41, -0.45), (-15.41, 4.79)]
def mstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if e == 8: return way_in(mid, 2.0, 2.6) if i == 2 else glassy(2.1, 3.0, 0.75, 2, 3)
    if e == 0: return way_in(mid, 1.15, 2.35) if i == 3 else glassy(1.7, 1.7, 1.1)
    if e == 2 and i < 2: return glassy(1.2, 0.7, 2.2, 2, 1)
    if e in (2, 3): return glassy(1.7, 1.7, 1.0)
    if e == 7: return glassy(2.1, 3.0, 0.75, 2, 3)
M = h.block("M", MR, [U], T, BUFF, -1.75, style=mstyle, pitch=2.9, thick=0.35, parapet=0.42, skip={1: U, 2: U, 5: 99, 6: 99}, first=1, plinth=REDBROWN, floors=False, under=PLASTER, rooftop=ROOFRED, holes={"roof": [(5.2, -4.0, XE, 4.6), *((x - 0.7, y - 0.7, x + 0.7, y + 0.7) for x, y in SKY)]})
M.slabs("M.f0", U, 0.4, "slab", 1, VINYL, "concrete#b9b2a2@0.4", [WELL_L])
# ---- The lower floor, dug into the hill under the south-east half. Four arches of brick open it to the street below.
LR = [(-8.4, 4.6), (XE, 4.6), (XE, -10.86), (-2.0, -10.86), (-8.4, -10.86)]
def lstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if e == 2: return dict(w=2.8, h=2.7, open=True, reveal=REDBROWN) if i < 3 else dict(w=2.6, h=1.55, sill=1.15, open=True, reveal=REDBROWN, shelf=PRECAST)
    if e == 3: return glassy(1.7, 0.75, 1.95, 2, 1)
LB = h.block("L", LR, [L], U, REDBROWN, L - 0.45, style=lstyle, pitch=3.5, thick=0.35, parapet=0, first=0, rooftop=None, coping=None, plinth=CONC, over="concrete#918f86@0.3")
# ---- The west tower stands on the street corner, the east tower against the garage. Both rise through the roof.
WR = [(-18.75, -0.45), (XW, -0.45), (XW, -8.9), (-18.75, -8.9)]; ER = [(5.2, 4.6), (XE, 4.6), (XE, -4.0), (5.2, -4.0)]
def wstyle(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2
    if k == 0:
        if e == 0: return way_in(4.95, 1.5, 2.4) if i == n - 1 else glassy(1.5, 3.0, 0.75, 2, 3)
        if e == 1: return way_in(2.65, 1.1, 2.3) if i == 0 else None
        if e == 3: return way_in(6.7, 1.7, 2.5) if i == n - 1 else glassy(1.4, 3.0, 0.75, 2, 3) if i == 1 else None
        return glassy(1.2, 1.1, 3.0, 2, 1)
    if e == 1 and i == 0: return way_in(2.65, 1.1, 2.2)
    return glassy(1.5, 1.8, 1.0)
W = h.block("W", WR, [U, T], H, REDBROWN, -1.0, style=wstyle, pitch=2.8, thick=0.35, parapet=0, first=1, plinth=CONC, floors=False, rooftop=None, coping=None)
W.slabs("W.f0", U, 0.4, "slab", 1, "tileFloor#8e4c3a@0.3", None, []); W.slabs("W.f1", T, 0.3, "slab", 2, "planks#8d6a45@0.2", PLASTER, [WELL_W])
def estyle(e, k, i, n, s0, s1):
    if k == 0:
        if e == 2 and i == 0: return way_in(1.6, 1.1, 2.2)
        if e == 3 and i in (0, 2): return way_in(0.9 if i == 0 else 7.4, 1.2, 2.3)
        return None
    if e == 1: return None
    if e == 3 and i == 2: return way_in(7.4, 1.1, 2.2)
    return glassy(1.5, 1.6, 1.2)
E = h.block("E", ER, [U, T], H, [PLASTER, REDBROWN], U, style=estyle, pitch=2.8, thick=0.3, parapet=0, first=1, floors=False, skip={1: T}, rooftop=None, coping=None)
E.slabs("E.f1", T, 0.3, "slab", 2, "planks#8d6a45@0.2", PLASTER, [WELL_E])
def hip(name, ring, block):
    """A tiled pyramid with wide eaves over a tower, boards on its underside, a tie beam that carries the lamp."""
    x0, x1, y0, y1 = [g(p[a] for p in ring) for a in (0, 1) for g in (min, max)]; o, ze, za = 0.65, H - 0.33, 12.6; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; r_ = (y1 - y0 - (x1 - x0)) / 2; a, c = (cx, cy - r_, za), (cx, cy + r_, za); q = [(x0 - o, y0 - o, ze), (x1 + o, y0 - o, ze), (x1 + o, y1 + o, ze), (x0 - o, y1 + o, ze)]
    walls = ",".join(p.name for p in kit.panels if p.kind == "wall" and p.name.startswith(f"{block}.e") and ".1." in p.name); n0 = len(kit.panels)
    for tag, sheet in (("s", [q[0], q[1], a]), ("n", [q[2], q[3], c]), ("e", [q[1], q[2], c, a]), ("w", [q[3], q[0], a, c])): tiled(kit, f"{name}.{tag}", sheet, 3, TILE, step=(3.3, 3.0), under=WOODCEIL, back=WOODCEIL)
    for p in kit.panels[n0:]: p.props["supports"] = walls
    for p0, p1 in zip(q, q[1:] + q[:1]):  # gutter boards along the eaves
        l = math.dist(p0, p1); g = kit.panel(f"{name}.gutter{q.index(p0)}", "roof", "woodPost", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, ze - 0.1), math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, (l, 0.1, 0.2), 3, supports=walls); g.mesh().box((-l / 2 - 0.05, -0.07, -0.1), (l / 2 + 0.05, 0.05, 0.1), "paint#4a3a30@0.3")
    for i, (u, v) in enumerate(((q[0], a), (q[1], a), (q[2], c), (q[3], c), (a, c))): t = kit.panel(f"{name}.ridge{i}", "roof", "trussTile", tuple((u[k] + v[k]) / 2 + (0.05 if k == 2 else 0) for k in range(3)), 0, 0, (0.3, 0.3, 0.12), 3, supports=walls); m = t.mesh((0, 0, 0)); m.beam((*u[:2], u[2] + 0.02), (*v[:2], v[2] + 0.02), 0.26, 0.12, "clayTile#a8623a@0.4")
    m.lathe([(0.16, za), (0.05, za + 0.1), (0.1, za + 0.2), (0, za + 0.3)], (cx, cy, 0), IRON, 8)
    t = kit.panel(f"{name}.tie", "roof", "woodPost", (cx, cy, H - 0.12), 0, 0, (x1 - x0 - 0.5, 0.2, 0.2), 3, supports=walls); t.mesh((0, 0, 0), True).box((x0 + 0.25, cy - 0.1, H - 0.22), (x1 - 0.25, cy + 0.1, H - 0.02), DARKOAK); b.floors.append((x0 + 0.2, cy - 0.2, x1 - 0.2, cy + 0.2, H - 0.02, t))
hip("hipW", WR, "W"); hip("hipE", ER, "E")
# Five domes over the public hall: the pale squares on the aerial picture.
for i, (x, y) in enumerate(SKY):
    near_ = ",".join(p.name for p in sorted((p for p in kit.panels if p.name.startswith("M.roof")), key=lambda p: math.dist(p.center[:2], (x, y)))[:3]); c = kit.panel(f"kerb{i}", "roof", "steelDeck", (x, y, T + 0.18), 0, 0, (1.6, 1.6, 0.3), 2, supports=near_, outline=[v for q in ((-0.8, -0.8), (0.8, -0.8), (0.8, -0.7), (-0.7, -0.7), (-0.7, 0.8), (-0.8, 0.8)) for v in q]); m = c.mesh((0, 0, 0)); m2 = c.mesh((0, 0, 0), True)
    for u0, v0, u1, v1 in ((-0.8, -0.8, 0.8, -0.68), (-0.8, 0.68, 0.8, 0.8), (-0.8, -0.68, -0.68, 0.68), (0.68, -0.68, 0.8, 0.68)): m.box((x + u0, y + v0, T), (x + u1, y + v1, T + 0.3), WHITE, "z-"); m2.box((x + u0, y + v0, T - 0.31), (x + u1, y + v1, T + 0.02), PLASTER, "z+")
    d = kit.panel(f"dome{i}", "window", "glass", (x, y, T + 0.36), 0, 0, (1.5, 1.5, 0.12), 2, supports=c.name); m = d.mesh((0, 0, 0)); [m.quad((x + a0 * 0.75, y + c0 * 0.75, T + 0.3), (x + a1 * 0.75, y + c1 * 0.75, T + 0.3), (x + a1 * 0.4, y + c1 * 0.4, T + 0.5), (x + a0 * 0.4, y + c0 * 0.4, T + 0.5), "glass#dfe6e4", (a0 + a1, c0 + c1, 1.5)) for a0, c0, a1, c1 in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]; m.quad(*((x + a0 * 0.4, y + c0 * 0.4, T + 0.5) for a0, c0 in ((-1, -1), (1, -1), (1, 1), (-1, 1))), "paint#c9d3d2@0.05", (0, 0, 1))  # flat glass has no window in the shader
# Partitions. U: the counter hall, offices on the south, rooms of the wardens on the north-east. L: yard, workshop, impound store.
TU, TL = T - 0.3, U - 0.4
P("back", (-11.95, -2.2), (5.2, -2.2), U, TU, 1, [door(1.3, swing=1, panels="half"), door(16.3, swing=1, panels="half")])
P("wend", (XW + 0.1, -0.45), (XW + 0.1, 2.35), U, TU, 1); P("hall", (2.6, 2.0), (2.6, 15.65), U, TU, 1, [gap(1.4, 1.5, 2.5)]); P("link", (2.68, 2.0), (5.2, 2.0), U, TU, 1, [door(1.3, swing=1, panels="half")])
P("brief", (2.68, 4.75), (11.5, 4.75), U, TU, 1, [door(1.3, swing=1, panels="half")]); P("permit", (2.68, 10.4), (11.5, 10.4), U, TU, 1, [door(1.6, swing=1, panels="half")])
P("corr", (XW, -4.0), (5.2, -4.0), U, TU, 1, [door(5.4, swing=-1), door(11.2, swing=-1, panels="half"), door(13.6, swing=-1, panels="half")])
P("s0", (-5.5, -10.5), (-5.5, -4.08), U, TU, 1); P("s1", (0.3, -10.5), (0.3, -4.08), U, TU, 1); P("s2", (6.0, -10.5), (6.0, -4.0), U, TU, 1); P("wclobby", (6.08, -5.4), (11.5, -5.4), U, TU, 1, [door(1.4, swing=-1), door(4.1, swing=-1)]); P("wcmid", (8.5, -10.5), (8.5, -5.48), U, TU, 1)
G_ = dict(build="block", dado=(False, False), looks=Looks("block#d6d0c0@0.35", None, None, "paint#8f3b36@0.2", GREYP, "paint#3a3f3e@0.2"))
P("low", (-8.05, -4.0), (11.5, -4.0), L, TL, 0, [door(3.0, swing=1), gap(9.6, 2.4, 2.4), door(15.6, swing=1)], **G_); P("shopwall", (-2.0, -10.5), (-2.0, -4.08), L, TL, 0, [door(3.4, wide=1.2, swing=-1)], **G_); P("lobbywall", (5.2, -3.92), (5.2, 4.25), L, TL, 0, [door(6.9, swing=1)], **G_)
for i, (x, y) in enumerate(((1.4, -7.3), (4.9, -7.3), (8.4, -7.3), (-4.6, 0.4), (0.4, 0.4))): column(h, f"pier{i}", x, y, L, TL, 0, r=0.2, square=True, material="concrete#b9b2a2@0.4")
look = {"wide": 1.4, "landing": 1.5}
switchback(h, "stairL", 9.99, 2.6, L, U, 0, (0, -1), **look); switchback(h, "stairE", 9.99, 2.6, U, T, 1, (0, -1), **look); switchback(h, "stairW", -13.75, -7.05, U, T, 1, (-1, 0), wide=1.4, landing=1.25, slope=37.9)
for part in ("office.py", "depot.py", "street.py"): exec(compile((HERE / part).read_text(), part, "exec"))
