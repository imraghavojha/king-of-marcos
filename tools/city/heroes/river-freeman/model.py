"""Freeman Aquatic Biology by the headwaters. python3 tools/city/heroes/river-freeman/model.py

x points east, y north to the car park, so the ponds and raceways lie at -y. Three houses in a row: the brick laboratories at +x with the
water tower, the sunken wet hall in the middle, the limestone hatching hall at -x. South of them the walls of the first hatchery and, on
the low ground, raceways and ponds. Levels are heights above the origin, -37.11 m in the world. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from works import *  # noqa: E402,F403

G, L, U, ROOF, TOP, HIGH, LOW = 0.25, -0.95, 2.725, 5.2, 5.6, 10.3, -2.4  # ground floor, wet hall, catwalk, roof, parapet, tower, footings
UMBER, ROOFING, COPE, LIME = "seamMetal#5a4a41@0.25", "gravelRoof#6d5659@0.4", "stucco#d5ccba@0.35", "ledgestone#b8ad95@0.45"
BRICK, BASE, WET, GREEN = "brickTan#a98a6c@0.3", "concrete#aaa294@0.45", "paint#cfd6cf@0.3", "paint#3f6f5c@0.2"
h = begin(HERE, Looks("paint#d6d3c5@0.14", None, None, "paint#4a4138@0.15", OAK, "paint#38413d@0.2")); kit, b, s = h.kit, h.inside, h.street
P = partitions(h); land = terrain(HERE)
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)  # they look to -y, +y, -x, +x
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)

# ---- Outer walls.
RING = [("east", (38.03, 14.2)), ("south", (38.03, -14.5)), ("diag", (-14.1, -14.5)), ("wsouth", (-22.33, -5.96)), ("west", (-39.1, -5.96)), ("wnorth", (-39.1, 14.36)), ("slant", (-21.75, 14.36)), ("north", (-15.0, 5.8)), ("notch", (3.23, 5.8)), ("front", (3.23, 14.2))]
east, south, wsouth, west, wnorth, north, notch, front = (lambda y: 14.2 - y), (lambda x: 38.03 - x), (lambda x: -22.33 - x), (lambda y: y + 5.96), (lambda x: x + 39.1), (lambda x: x + 15.0), (lambda y: y - 5.8), (lambda x: x - 3.23)
B_ = dict(frame=BRONZE, deep=0.14)
ribbon = lambda at, w, **k: win(at, w, 1.5, 1.35, max(2, round(w / 1.1)), 1, **B_, **k)
upper = lambda at, w=3.0: win(at, w, 1.0, 3.85, 3, 1, frame=CHAR, deep=0.1)
old = lambda at, z=0.95: win(at, 1.3, 2.3, z, 2, 3, frame="paint#3f5a4c@0.2", deep=0.3, ledge="ashlar#c4baa2@0.3")
DOOR = dict(frame=BRONZE); STEELD = dict(frame=CHAR, solid=GREEN)
SPEC = {
    "east": [ribbon(east(11.2), 3.6), ribbon(east(7.2), 3.4), ribbon(east(3.0), 2.2, blind=0.5), way(east(-1.58), G, 1.5, 2.4, **DOOR), win(east(-8.4), 3.4, 0.9, 2.45, 3, 1, **B_)],
    "front": [ribbon(front(5.6), 3.0, blind=1.0), ribbon(front(10.0), 3.4), ribbon(front(14.0), 2.4), way(front(19.7), G, 2.2, 2.6, **DOOR), win(front(17.35), 1.3, 2.6, G + 0.02, 1, 2, **B_), win(front(22.05), 1.3, 2.6, G + 0.02, 1, 2, **B_), ribbon(front(26.2), 3.6), ribbon(front(30.4), 3.6), ribbon(front(34.8), 3.6)],
    "south": [roll(south(32.2), G, 3.2, 3.0, solid="paint#5f7269@0.3"), win(south(28.6), 1.5, 0.9, 2.45, 2, 1, **B_), ribbon(south(22.0), 1.8), way(south(17.6), G, 1.2, 2.35, **DOOR), ribbon(south(14.6), 3.2), win(south(6.6), 1.2, 0.5, 2.6, 2, 1, **B_, blind=1.0), roll(south(0.4), L, 2.6, 2.8, solid="paint#5f7269@0.3"), *[upper(south(x)) for x in (0.4, -4.0, -8.2, -12.0)], louvres(south(-5.2), 2.2, 1.0, 0.6)],
    "diag": [upper(3.0), upper(8.6), louvres(3.0, 1.6, 0.9, 1.2), way(8.6, G, 1.3, 2.35, **STEELD)],
    "wsouth": [old(wsouth(-25.0)), way(wsouth(-29.4), G, 1.5, 2.5, frame="paint#3f5a4c@0.2", solid="planks#5d6b58@0.4"), old(wsouth(-33.6)), old(wsouth(-37.0))],
    "west": [old(west(-3.2)), old(west(0.6)), way(west(4.2), G, 1.6, 2.5, frame="paint#3f5a4c@0.2", solid="planks#5d6b58@0.4"), old(west(7.6)), old(west(11.8), 1.0)],
    "wnorth": [old(wnorth(-36.6), 1.0), way(wnorth(-32.6), G, 1.2, 2.35, frame="paint#3f5a4c@0.2", solid="planks#5d6b58@0.4"), old(wnorth(-29.0), 1.0), old(wnorth(-25.0), 1.0)],
    "slant": [way(2.6, G, 1.3, 2.35, **STEELD), ribbon(6.6, 3.0)],
    "north": [*[upper(north(x)) for x in (-12.4, -8.0, -3.6, 0.8)], way(north(-6.0), L, 1.4, 2.35, **STEELD), louvres(north(-1.0), 1.8, 0.9, 0.9)],
    "notch": [ribbon(notch(10.2), 2.4, blind=1.0)],
}
lab_, wet, lime = [(LOW, G + 0.05, BASE, 0.05), (G + 0.05, 4.5, BRICK, 0.0), (4.5, TOP, UMBER, 0.09)], [(LOW, 1.9, BASE, 0.04), (1.9, TOP, "corrugated#a7a99f@0.35", 0.02)], [(LOW, 0.5, LIME, 0.12), (0.5, TOP, LIME, 0.0)]
ins = lambda z, mat: [(z, ROOF, mat), (ROOF, TOP, UMBER)]
PLA = "paint#d6d3c5@0.14"; OLDWALL = "ledgestone#c9c0aa@0.35"
def part(skins, inner, **k): return dict(skins=skins, inner=inner, **k)
LOOK = {"east": part(lab_, ins(G, lambda at, i: PLA if at < 16.9 else BLOCK)), "front": part(lab_, ins(G, PLA)), "notch": part(lab_, ins(G, PLA)),
        "south": part([(LOW, G + 0.05, BASE, 0.05), (G + 0.05, 4.5, lambda at, i: BRICK if at < 34.9 else "corrugated#a7a99f@0.35", 0.0), (4.5, TOP, UMBER, 0.09)], [(L, G, WET), (G, ROOF, lambda at, i: BLOCK if at < 11 else PLA if at < 26 else "paint#22383d@0.2" if at < 34.9 else WET), (ROOF, TOP, UMBER)]),
        "diag": part(wet, ins(L, WET)), "slant": part(wet, ins(G, PLA)), "north": part(wet, ins(L, WET)),
        **{k: part(lime, ins(G, OLDWALL), thick=0.45, build="limestone", cope="ashlar#c4baa2@0.35") for k in ("wsouth", "west", "wnorth")}}
O = Walls(h, "o", RING, {k: LOOK[k] | {"open": v} for k, v in SPEC.items()}, [(LOW, 3.55, 0), (3.55, TOP, 1)], [], [], 0.32, "brick", COPE, 3.8)

# ---- Floors. The wet hall lies 1.2 m lower than the rest; a landing at the old level runs along its west side.
LX = -18.6
def floor(x, y):
    if x < -22: return "concreteWorn#a79f8d@0.55"
    if x < 3: return SLAB
    if x > 27.2 and y < -2.7: return WORN
    if y < -2.7: return "tileFloor#8f9a94@0.25" if x > 12 else "paint#2a4247@0.3"
    if 16 < x < 23.4 and y > -0.45: return "granite#9d9a8c@0.15"
    if x < 16 and y > -0.45: return "carpet#5c6a5f@0.25" if x > 9.6 or y > 6 else WORN
    return "tileFloor#b9b29f@0.22"
TOWER = (3.38, -0.3, 9.5, 5.9)
plate(h, "f0", [(-39.1, -5.96, -22.0, 14.36), (3.23, -14.5, 27.2, -2.7), (27.2, -14.5, 38.03, -2.7), (3.23, -2.7, 38.03, -0.3), (3.23, -0.3, 9.5, 5.9), (9.5, -0.3, 16.0, 5.9), (3.23, 5.9, 16.0, 14.2), (16.0, -0.3, 23.4, 14.2), (23.4, -0.3, 38.03, 5.2), (23.4, 5.2, 38.03, 14.2)], G, 0.35, "slab", 0, floor, None)
lab.pieces(kit, b, "link", [(-22.0, -5.96), (LX, -9.83), (LX, 5.8), (-15.0, 5.8), (-21.75, 14.36), (-22.0, 14.36)], G, 0.35, "slab", 0, SLAB, None, step=4.6)
lab.pieces(kit, b, "wet", [(LX, -9.83), (-14.1, -14.5), (3.23, -14.5), (3.23, 5.8), (LX, 5.8)], L, 0.35, "slab", 0, SLAB, None, step=4.8)

# ---- The roofs, one level for three houses, and the tower standing out of it.
low = lambda x, y: (3.25, CEIL) if (y < -2.7 and 3.2 < x < 27.2) or (y > -2.7 and (x > 9.5 or y < -0.3) and not (x < 16 and y > -0.3) and not (16 < x < 23.4 and y > -0.3)) else None
R_ = [(-39.1, -5.96, -22.33, 14.36), (3.23, -14.5, 12.0, -2.7), (12.0, -14.5, 20.0, -2.7), (20.0, -14.5, 27.2, -2.7), (27.2, -14.5, 38.03, -2.7), (3.23, -2.7, 38.03, -0.3), (9.5, -0.3, 16.0, 5.9), (3.23, 5.9, 16.0, 14.2), (16.0, -0.3, 23.4, 14.2), (23.4, -0.3, 38.03, 5.2), (23.4, 5.2, 38.03, 14.2)]
plate(h, "roof", R_, ROOF, 0.25, "steelDeck", 2, ROOFING, "corrugated#8d9088@0.3", ceiling=low, kind="roof", shown=True, step=4.6)
hall_ring = [(-22.33, -5.96), (-14.1, -14.5), (3.23, -14.5), (3.23, 5.8), (-15.0, 5.8), (-21.75, 14.36), (-22.33, 14.36)]
lab.pieces(kit, b, "roofm", hall_ring, ROOF, 0.25, "steelDeck", 2, ROOFING, "corrugated#8d9088@0.3", kind="roof", step=4.7, shown=True)
h.lids += [([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], ROOF + 0.05, ROOFING) for r in R_] + [([(-22.33, -5.96), (-14.1, -14.5), (3.23, -14.5), (3.23, 5.8), (-15.0, 5.8)], ROOF + 0.05, ROOFING), ([(-22.33, -5.96), (-15.0, 5.8), (-21.75, 14.36)], ROOF + 0.05, ROOFING)]

# ---- Thick walls: wet hall to its neighbours, tower.
BL = "block#c3bfae@0.3"
MW = iwall(h, "mw", (3.23, -14.18), (3.23, 5.48), [(L, ROOF - 0.25, 0)], [way(3.2, G, 1.4, 2.35, frame=CHAR, solid=GREEN), way(12.7, G, 1.5, 2.35, frame=CHAR, solid=GREEN), way(17.3, U, 1.15, 2.1, frame=CHAR, solid=GREEN), win(8.0, 3.4, 1.2, 1.2, 3, 1, frame=CHAR, deep=0.05)], [(L, ROOF, WET)], [(G, ROOF, lambda at, i: "paint#22383d@0.2" if at < 11.4 else PLA if at < 13.8 else BL)], 0.3, "block", base=None)
WW = iwall(h, "ww", (-22.05, -5.6), (-22.05, 14.0), [(G, ROOF - 0.25, 0)], [way(5.0, G, 1.6, 2.4, frame=CHAR, solid=GREEN), way(13.6, G, 1.2, 2.3, frame=CHAR, solid=GREEN)], [(G, ROOF, OLDWALL)], [(G, ROOF, WET)], 0.4, "limestone")
TS = iwall(h, "ts", (3.38, -0.3), (9.4, -0.3), [(G, ROOF - 0.25, 0)], [way(4.9, G, 1.2, 2.3, frame=CHAR, solid=GREEN)], [(G, ROOF, BL)], [(G, ROOF, PLA)], 0.25, "block")
TE = iwall(h, "te", (9.4, -0.42), (9.4, 6.02), [(G, ROOF - 0.25, 0)], [], [(G, ROOF, BL)], [(G, ROOF, PLA)], 0.25, "block")
TN = iwall(h, "tn", (3.38, 5.9), (9.52, 5.9), [(G, ROOF - 0.25, 0)], [], [(G, ROOF, PLA)], [(G, ROOF, BL)], 0.25, "block")
RT = [("e", (9.53, 6.03)), ("s", (9.53, -0.43)), ("w", (3.08, -0.43)), ("n", (3.08, 6.03))]; tl = 6.45
look_ = lambda at, w=1.5: win(at, w, 1.25, 8.35, 2, 1, frame=CHAR, deep=0.12)
T = Walls(h, "t", RT, {"e": [way(1.2, ROOF + 0.02, 1.15, 2.0, **STEELD), look_(3.3, 2.6)], "s": [louvres(3.2, 3.4, 1.4, 5.9), look_(3.2, 2.6)], "w": [louvres(3.2, 3.4, 1.4, 5.9), look_(3.2, 2.6)], "n": [louvres(3.2, 3.4, 1.4, 5.9), look_(3.2, 2.6)]}, [(ROOF - 0.25, 7.9, 1), (7.9, HIGH, 2)], [(ROOF - 0.25, 7.9, BRICK, 0.0), (7.9, HIGH, UMBER, 0.07)], [(ROOF, HIGH, BL)], 0.28, "brick", COPE, 3.3)
for name in ("stair", "water", "rooms", "outside", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
h.finish()
