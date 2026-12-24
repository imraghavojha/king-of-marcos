"""Butler Hall, a hall of residence of the nineteen-sixties, the smaller twin of Lantana Hall. python3 tools/city/heroes/dorm-butler/model.py

Two wings of rooms meet in a block. The lobby lies on the lowest of three storeys, behind a portico at the corner, a dozen brick steps
above the walk. Outline and heights from the survey, looks from the brief; NOTES.md says what is guessed. What the three halls have in
common (rooms, corridors, stairs, portico, furniture) lies in ../dorm-lantana.
"""
import json, math, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"; HALLS = HERE.parent / "dorm-lantana"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

L = [0.6, 3.6, 6.6]; TOP = 9.5; LV = L + [TOP]; RIDGE = 11.37; PAR = 0.45; low = -2.6
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
TAN, CREAM, COPE = "brickTan#b79a74@0.3", "concrete#d9cfb9@0.35", "concrete#cfc4ad@0.35"
ORANGE, TURQ, TEAL, MAROON = "paint#c4502f@0.3", "paint#5c1d29@0.15", "paint#1f7f80@0.15", "paint#5a1a26@0.15"
ROOMDOOR = "planks#a9794a@0.1"; LIME, ROUGH, BRICK = "ledgestone#c9bb9b@0.45", "brickRed#8f5341@0.45", "brickRed#99594a@0.4"
BRONZE = ALU = "paint#a9aaa4@0.15"; BLACK = "paint#17181a@0.1"
BLOCKW, CEIL, SOFFIT, WALK = "block#e4e1d8@0.12", "paint#dcd8cc@0.1", "paint#cfc8b6@0.25", "concrete#c6bfb0@0.4"
ROOFM, GUTTER, RED = "seamMetal#6f787e@0.25", "paint#b9b3a4@0.3", "membrane#633f3a@0.5"
STEELW = "steel#a9adb0@0.1"; FIREDOOR = "paint#8b2f2a@0.2"
FLOOR = {0: "tileFloor#dfe0da@0.12", 1: "tileFloor#a39680@0.2", 2: "tileFloor#8d979c@0.2"}
BANDS = {0: "paint#7d2e36@0.2", 1: "paint#cf9f45@0.2", 2: "paint#4e6f8c@0.2"}  # the corridors are painted to the hip, each storey in its own colour
ground = json.loads((HERE / "ground.json").read_text()); WALL = BLOCKW
for part in (JOANN / "common.py", HALLS / "shared.py", HALLS / "body.py"): exec(compile(part.read_text(), part.name, "exec"))

# ---- The outline, corner by corner from the survey, clockwise from the south-west.
S1, S6, B4, B3, B2, B1, E3, E2, E1, S5, S4, S3, S2 = ((-29.695, -42.18), (-29.695, 19.878), (-25.445, 19.88), (-25.448, 32.861), (-21.498, 36.992), (-8.992, 36.989), (-8.998, 41.28),
                                                      (36.243, 41.279), (36.242, 27.754), (-6.043, 27.751), (-6.047, 17.365), (-16.06, 17.368), (-16.057, -42.176))
CX, CY = -22.876, 34.516
# ---- Rooms. No bath between two of them here, but a door; the big bathrooms are on the corridor.
south = Wing("s", lab.Frame(CX, 17.66, -math.pi / 2), 17, (6.48, 6.48), {
    0: ("xPPxxBBxPPxWWWWxS", "xxPPxxDxPPxxxPPxx"), 1: ("xxPPxxxBBxxPPxxxS", "xPPxxxLLxxxPPxxPP"), 2: ("PPxxxPPxBBxxxPPxS", "xxPPxxxPPxxxxPPxx")}, bed=4.0, ends=(True, True), fire=(24.5, 47.0))
east = Wing("e", lab.Frame(-6.098, CY, 0), 12, (6.42, 6.42), {
    0: ("xxPPxxxPPxxS", "xPPxBBxxDxPP"), 1: ("xPPxxLLxxPPS", "PPxxxBBxPPxx"), 2: ("xxxPPxxPPxxS", "xPPxxBBxxPPx")}, bed=4.0, ends=(True, True), fire=(20.0,))
ROOFSTAIR = (); ROOMNOTE = {}; south.hundred, east.hundred = 0, 50
plan_units(south); plan_units(east)
MAIN = lab.Frame(-8.0, 21.6, math.pi)  # the stair in the block, which also climbs to the flat roof

UP, ALL = (1, 2), (0, 1, 2); MIDS, MIDE = 6.819, 6.763
wall("sw", S1, S6, ALL, bays(south, S1, S6), low, (1, 1)); wall("sn", S6, B4, ALL, plain([], [(2.0, HIGH)], [(2.0, HIGH)]), low, (1, -1))
wall("bw", B4, B3, ALL, plain([(2.6, TALL), (6.4, TALL), (10.2, TALL)], [(2.6, TALL), (6.4, TALL), (10.2, TALL)], [(2.6, TALL), (6.4, TALL), (10.2, TALL)]), low, (-1, 0.42))
LOG = dict(w=1.3, h=2.2, door=True, cols=1, rows=1, frame=TURQ, solid=TURQ, deep=0.2, build="metalDoor"); SQ = dict(w=1.6, h=1.6, sill=0.6, cols=2, rows=1, frame=ALU, pane=GLASS, deep=0.2)
wall("bd", B3, B2, ALL, plain([(1.5, open_(1.75)), (4.22, open_(1.75))], [(1.5, SQ), (4.22, {**LOG, "open": "leaf"})], [(1.5, LOG), (4.22, SQ)]), low, (0.42, 0.42))
wall("bn", B2, B1, ALL, plain([(2.4, TALL), (6.2, TALL), (10.0, TALL)], [(2.4, TALL), (6.2, TALL), (10.0, TALL)], [(2.4, TALL), (6.2, TALL), (10.0, TALL)]), low, (0.42, -1))
wall("be", B1, E3, ALL, plain([], [(2.0, HIGH)], [(2.0, HIGH)]), low, (-1, 1))
wall("en", E3, E2, ALL, bays(east, E3, E2), low, (1, 1)); wall("ee", E2, E1, ALL, plain([(MIDE, open_(1.7))], [(MIDE, STAIRW)], [(MIDE, STAIRW)]), low, (1, 1)); wall("es", E1, S5, ALL, bays(east, E1, S5), low, (1, -1))
wall("ce", S5, S4, ALL, plain([(2.9, open_(1.7))], [(2.9, TALL), (7.9, STAIRW)], [(2.9, TALL), (7.9, STAIRW)]), low, (-1, 1))
wall("cs", S4, S3, ALL, plain([(1.95, STAIRW), (7.6, open_(1.7))], [(1.95, STAIRW), (6.6, TALL)], [(1.95, STAIRW), (6.6, TALL)]), low, (1, -1))
wall("se", S3, S2, ALL, bays(south, S3, S2), low, (-1, 1)); wall("ss", S2, S1, ALL, plain([(MIDS, open_(1.7))], [(MIDS, STAIRW)], [(MIDS, STAIRW)]), low, (1, 1))

# ---- Stairs, floors, ceilings.
WELL = [shaft(MAIN, 0, 0, L[k], LV[k + 1]) for k in range(3)]
for k in range(3): switchback(h, f"st.main.{k}", MAIN, 0, 0, L[k], LV[k + 1], k)
RING = [S1, S6, B4, B3, B2, B1, E3, E2, E1, S5, S4, S3, S2]; Q1, Q2 = (S3[0], S6[1]), (B1[0], S5[1])
sheet("f0", RING, L[0], 0.45, "slab", 0, FLOOR[0], None, step=5.6)
for k in (1, 2): sheet(f"f{k}", RING, L[k], 0.3, "slab", k, FLOOR[k], CEIL, holes=[WELL[k - 1], *wells(south, k), *wells(east, k)], step=5.6)
FLAT = [B4, Q1, S3, S4, S5, Q2, B1, B2, B3]
sheet("c.s", [S1, S6, B4, Q1, S3, S2], TOP, 0.3, "slab", 3, "insulation#b8a58c@0.4", CEIL, step=5.6); sheet("c.e", [Q2, B1, E3, E2, E1, S5], TOP, 0.3, "slab", 3, "insulation#b8a58c@0.4", CEIL, step=5.6)
sheet("rf", FLAT, TOP, 0.3, "steelDeck", 3, RED, CEIL, kind="roof", shown=True, holes=[WELL[2]], step=5.8)
gable("rs", lab.Frame(CX, S1[1], math.pi / 2), S6[1] - S1[1], MIDS, TOP + 0.02, RIDGE); gable("re", lab.Frame(B1[0], CY, 0), E2[0] - B1[0], MIDE, TOP + 0.02, RIDGE)
gable_end("gs", S2, S1, TOP, RIDGE, TAN, 3); gable_end("gn", S6, Q1, TOP, RIDGE, TAN, 3); gable_end("ge", E2, E1, TOP, RIDGE, TAN, 3); gable_end("gw", Q2, E3, TOP, RIDGE, TAN, 3)
parapet("pa", [B4, B3, B2, B1], TOP, 3); parapet("pb", [S5, S4, S3], TOP, 3)
HOUSE = (-10.25, 17.82, -6.5, 23.1); house("hd", *HOUSE, TOP, TOP + 2.55, 3, door_=(0, 4.45, FIREDOOR))

XS, YS = (-21.0, -15.6, -10.2), (23.4, 26.6, 33.0)
for k in range(3):
    for x in XS:
        for y in YS: post(x, y, k)
        for y0, y1 in ((17.71, 23.4), (23.4, 26.6), (26.6, 33.0), (33.0, 36.65)):
            if x != -10.2 or y0 > 18: beam((x, y0), (x, y1), k)
    for y in YS: [beam((x0, y), (x1, y), k) for x0, x1 in ((-25.1, -21.0), (-21.0, -15.6), (-15.6, -10.2), (-10.2, -6.4))]
south.build(); east.build()
for part in ("lobby.py", "outside.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
SHAFTS = [(E, *q, j) for i, q in enumerate(WELL) for j in (i, i + 1) if j < 3] + [(E, *q, j) for k in (1, 2) for w in (south, east) for q in wells(w, k) for j in (k - 1, k)]
exec(compile((HALLS / "finish.py").read_text(), "finish.py", "exec"))
