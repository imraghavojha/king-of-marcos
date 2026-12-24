"""The two annexes at the street and the boiler house. python3 tools/city/heroes/river-jowers-annex/model.py

x points to the street, y north. The tower (`c64511`, T) is a hall for climbing, 4.2 by 15.2 m and 12 m high; the annex (`c64512`, A) stands
0.8 m south of it and joins it by a glass link on three levels; the boiler house (`c23814`, B) lies 50 m south under the trees with a frame of
its own. Origin -38.08 m in the world. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403

h = begin(HERE, Looks("paint#ddd8ca@0.2", None, None, "paint#3a3634@0.2", OAK, "paint#4b2f55@0.2")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); CUT = []
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind in ("wall", "partition") and q.name.startswith(names) and q.props["size"][1] > 1]
on = lambda x, y, z=None: b.on(x, y, F if z is None else z)
PLUM, PLUMD, LEAF, TEAL = "paint#6d4a85@0.2", "paint#4b2f55@0.25", "paint#d9832a@0.25", "paint#3f8a86@0.25"
CONC, OLDC, BUFF, BAND = "concrete#9c9486@0.5", "concreteWorn#a39b8b@0.55", "brickTan#b79a78@0.3", "concrete#c4bcab@0.4"
PLAST, SHEET_ = "paint#ddd8ca@0.2", "corrugated#cbc2ad@0.3"
GL = dict(frame=CHAR); DOOR = dict(frame=CHAR, solid="paint#4b2f55@0.3")
X, Y0, Y1, YA, YB, F, U, R, G3, TR = 2.12, -7.6, 7.6, -23.7, -8.4, 0.2, 3.65, 7.07, 9.7, 12.33  # tower y0..y1, annex ya..yb, floors, upper gallery, tower roof
YC = -0.9  # where the stairs end and the climbing hall begins
fe = lambda y: Y1 - y  # along the east wall of the tower
fw = lambda y: y - Y0

# ==== The tower. North and east it is glass from the ground to the roof; the west wall is climbed.
wins = [win(fe(y), 2.3, hi, z, 2, 2, **GL) for y in (5.9, 3.2, 0.5) for z, hi in ((4.0, 2.8), (7.4, 2.2), (10.1, 1.7))]
TH = Walls(h, "tw", [("north", (-X, Y1)), ("east", (X, Y1)), ("south", (X, Y0)), ("west", (-X, Y0))], {
    "north": [way(X, F, 1.9, 2.4, **GL)] + [win(X, 3.2, hi, z, 3, 2, **GL) for z, hi in ((4.0, 2.8), (7.4, 2.2), (10.1, 1.7))],
    "east": [win(fe(y), 2.3, 2.08, 1.0, 2, 2, **GL) for y in (5.9, 3.2, 0.5)] + wins + [way(fe(-6.4 + 3.2), F, 1.2, 2.3, **DOOR)] + [win(fe(-4.4), 1.2, 1.2, z, 1, 1, **GL) for z in (5.0, 8.4)],
    "south": [hole(X, 1.25, 2.3, z) for z in (F, U, R)], "west": [way(fw(0.2), F, 1.2, 2.3, **DOOR), win(fw(-4.3), 1.2, 1.2, 10.4, 1, 1, **GL)]},
    [(-0.8, U, 0), (U, R, 1), (R, G3, 2), (G3, TR + 0.05, 3)], [(-0.8, F + 0.1, CONC, 0.06), (F + 0.1, 3.3, BUFF, 0.0), (3.3, 3.62, BAND, 0.05), (3.62, TR + 0.05, SHEET_, 0.0)], [(F, TR, PLAST)], 0.2, "studBrick", "seamMetal#5a5058@0.25", 2.72)
cells = [(-X, YC, X, Y1), (-X, Y0, X, YC)]
plate(h, "tw.f", cells, F, 0.6, "slab", 0, lambda x, y: "tileFloor#6f6a66@0.3" if y < YC else "carpet#4a4d52@0.3", None, step=4.4)
HOLE = (-X + 0.2, -6.3, -0.68, -2.8)
flat_roof(h, "tw.r", [(-X, Y0, X, Y1)], TR, 4, "membrane#a4a08c@0.4", "paint#b9b4a6@0.3", holes=[HOLE], thick=0.24, step=3.9)
rest(pieces(h, "tw.r."), lambda p: nearest([q for q in walls_("tw.") if q.name.split(".")[2] == "3"], p, 4), 0.4)
for i in range(5): y = 6.9 - i * 1.75; m = b.above(0, y, 10); girder(m, (-X + 0.2, y, TR - 0.26), (X - 0.2, y, TR - 0.26), 0.35, CHAR, 0.7)

# ==== The annex: two storeys of buff brick with ribbons of windows to the street, a terrace on top.
ae = lambda y: YB - y; aw = lambda y: y - YA
AH = Walls(h, "an", [("north", (-X, YB)), ("east", (X, YB)), ("south", (X, YA)), ("west", (-X, YA))], {
    "north": [hole(X, 1.25, 2.3, z) for z in (F, U)], "south": [way(X, F, 1.4, 2.3, **DOOR), win(X, 2.4, 1.5, U + 0.9, 3, 1, **GL)],
    "east": [win(ae(y), w, 1.4, z + 0.95, k, 1, **GL) for y, w, z, k in ((-17.3, 2.0, F, 2), (-19.9, 1.8, F, 2), (-10.4, 2.6, U, 3), (-13.0, 1.8, U, 2), (-16.75, 2.4, U, 3), (-18.8, 1.2, U, 1))] + [way(ae(-15.3), F, 1.2, 2.3, **DOOR), way(ae(-21.75), U, 1.15, 2.3, **DOOR), win(ae(-10.6), 2.4, 1.0, F + 2.0, 3, 1, **GL)],
    "west": [way(aw(-10.4), F, 1.15, 2.3, **DOOR)] + [win(aw(y), 1.6, 0.7, z, 2, 1, **GL) for y, z in ((-16.0, F + 1.8), (-21.0, F + 1.8), (-12.4, U + 1.2), (-17.3, U + 1.2), (-21.4, U + 1.2))]},
    [(-0.7, U - 0.02, 0), (U - 0.02, R - 0.02, 1)], [(-0.7, F + 0.1, CONC, 0.06), (F + 0.1, U - 0.35, BUFF, 0.0), (U - 0.35, U - 0.02, BAND, 0.05), (U - 0.02, R - 0.35, BUFF, 0.0), (R - 0.35, R - 0.02, BAND, 0.05)], [(F, F + 1.1, "paint#5f7f86@0.2"), (F + 1.1, U, PLAST), (U, R, PLAST)], 0.2, "studBrick", None, 3.0)
SV = (0.72, -14.27, X - 0.2, -9.62)  # the well of the inner stair
plate(h, "an.f", [(-X, YA, X, -18.75), (-X, -18.75, X, -14.4), (-X, -14.4, X, YB)], F, 0.6, "slab", 0, lambda x, y: "tileFloor#8f8a80@0.3" if y > -14.4 else "tileFloor#b9c4bf@0.2" if y > -18.75 else OLDC, None, step=4.9)
plate(h, "an.u", [(-X + 0.02, YA + 0.02, X - 0.02, -19.65), (-X + 0.02, -19.65, X - 0.02, -15.3), (-X + 0.02, -15.3, X - 0.02, YB - 0.02)], U, 0.22, "concrete", 1, lambda x, y: "carpet#5a5f66@0.3" if y > -15.3 else "woodFloor#a9845a@0.2" if y > -19.65 else "carpet#4b4058@0.3", "paint#c9c4b6@0.2", holes=[SV], step=3.8)
flat_roof(h, "an.r", [(-X, YA, X, YB)], R, 2, lambda x, y: "tileFloor#a08478@0.4" if y > -17 else "gravelRoof#a08a78@0.5", "paint#c9c4b6@0.2", thick=0.24, step=3.9, build="concrete")
own = lambda pre, k: [q for q in walls_(pre) if q.kind == "wall" and q.name.split(".")[2] == str(k)]
rest(pieces(h, "an.u."), lambda p: nearest(own("an.", 0), p, 4), 0.4); rest(pieces(h, "an.r."), lambda p: nearest(own("an.", 1), p, 4), 0.4)
# ---- The link: 0.8 m of glass between them on two floors, on the third a door to the terrace.
for i, z in enumerate((F, U)):
    plate(h, f"lk.f{i}", [(-0.75, YB - 0.02, 0.75, Y0 + 0.02)], z, 0.6 if i == 0 else 0.2, "slab", i, "tileFloor#6f6a66@0.3", "paint#c9c4b6@0.2")
    for o in (-1, 1): q = kit.panel(f"lk.w{i}{o}", "window", "glass", (o * 0.72, (Y0 + YB) / 2, z + 1.65 - 0.1 * i), math.pi / 2, 0, (0.78, 3.2, 0.08), i, supports=f"lk.f{i}.0"); [m.box((-0.37, y_, -1.5), (0.37, y_ + 0.01, 1.55), "glass#a9c4cc", "") for m, y_ in ((q.mesh(), -0.005),)]; m = q.mesh(); [m.box((u - 0.03, -0.04, -1.6), (u + 0.03, 0.04, 1.6), CHAR) for u in (-0.36, 0, 0.36)]
plate(h, "lk.r", [(-0.85, YB - 0.02, 0.85, Y0 + 0.02)], R, 0.2, "slab", 2, "tileFloor#a08478@0.4", "paint#c9c4b6@0.2")

for name in ("tower", "annex", "boiler", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
if not (HERE / "army.py").exists(): save_info(kit, open=daylight(h), cuts=CUT)
h.finish()
