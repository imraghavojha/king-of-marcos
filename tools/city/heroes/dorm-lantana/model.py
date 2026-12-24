"""Lantana Hall, a hall of residence of the nineteen-sixties on the slope south of the campus. python3 tools/city/heroes/dorm-lantana/model.py

Two wings of rooms meet in a block with the lobby. The hill rises to the west, so the lowest storey is open to the east and the
courtyard and buried at the far end of the west wing. A long stair climbs to the lobby on the second storey, on the corner
of the block. Outline and heights from the survey, looks from the brief; NOTES.md says what is guessed.
"""
import json, math, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

L = [0.1, 2.75, 5.65, 8.55]; TOP = 11.45; LV = L + [TOP]; RIDGE = 13.94; PAR = 0.45; low = -1.4
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
# Colours. TAN is the name common.py uses for the wall.
TAN, CREAM, COPE = "brickTan#bfa57f@0.3", "concrete#dcd3bd@0.35", "concrete#d2c8b2@0.35"
ORANGE, TURQ, TEAL, MAROON = "paint#c9502c@0.3", "paint#2fa39f@0.15", "paint#1f7f80@0.15", "paint#4c1520@0.15"
LIME, ROUGH = "ledgestone#c9bb9b@0.45", "ashlar#cabd9f@0.45"
BRONZE = ALU = "paint#b9bab5@0.15"; BLACK = "paint#17181a@0.1"
BLOCKW, CEIL, SOFFIT, WALK = "block#e6e2d6@0.12", "paint#dcd8cc@0.1", "paint#cfc8b6@0.25", "concrete#c6bfb0@0.4"
ROOFM, GUTTER, RED = "seamMetal#717a80@0.25", "paint#b9b3a4@0.3", "membrane#6d443d@0.5"
STEELW = "steel#a9adb0@0.1"; FIREDOOR = "paint#8b2f2a@0.2"
FLOOR = {0: "concrete#8f8b82@0.4", 1: "granite#d6d0c2@0.08", 2: "tileFloor#b7a88c@0.2", 3: "tileFloor#8fa5a3@0.2"}
BANDS = {0: "paint#d8a53a@0.2", 1: "paint#2fa39f@0.2", 2: "paint#c9502c@0.2", 3: "paint#5d7a3c@0.2"}  # the corridors are painted to the hip, each storey in its own colour
ground = json.loads((HERE / "ground.json").read_text()); WALL = BLOCKW
exec(compile((JOANN / "common.py").read_text(), "common.py", "exec"))
HALLS = HERE.parent / "dorm-lantana"  # what the three halls share lies there
exec(compile((HALLS / "shared.py").read_text(), "shared.py", "exec"))
exec(compile((HALLS / "body.py").read_text(), "body.py", "exec"))

# ---- The outline, corner by corner from the survey, clockwise.
A, B, C, D, E1, F1, G, H, I, J, K, M, N = ((18.112, -32.665), (18.121, -28.473), (30.659, -28.475), (35.102, -24.651), (35.1, -11.93), (39.606, -11.934), (39.613, 33.309),
                                           (26.075, 33.315), (26.069, -8.837), (15.409, -8.844), (15.413, -19.029), (-44.077, -19.024), (-44.077, -32.665))
CX, CY = 32.842, -25.845; OUT = 0.34  # the middles of the two corridors, the thickness of the outer walls
XB = 12.26 - 10 * PITCH  # west of here the lowest storey is hill
# ---- Rooms. Left of the corridor first (west wing: the south side), then the other side seen from its far end.
east = Wing("e", lab.Frame(CX, -9.03, math.pi / 2), 12, (6.43, 6.43), {
    0: ("xPPxWWWWWxxS", "xxPPxxxxxDxx"), 1: ("xPPxBBxxPPxS", "xPPxxxPPxxxx"), 2: ("xxxPPBBxPPxS", "xxPPxxLLxPPx"), 3: ("xPPxBBPPxxxS", "xxxPPxxxPPxx")}, ends=(True, True), fire=(17.6,))
west = Wing("w", lab.Frame(12.26, CY, math.pi), 16, (6.48, 6.48), {
    0: ("xPPxxxPPxx......", "......xxxxBBxPPx"), 1: ("xxPPxxxPPxxxPPxS", "xPPxxxxBBxPPxxxx"), 2: ("xPPxxLLxPPxxxxxS", "xxxPPxxBBxxxPPxx"), 3: ("xxxPPxxxxPPxPPxS", "xPPxxxPPBBxxxPPx")}, ends=(True, True), fire=(20.9, 45.4))
ROOFSTAIR = (); ROOMNOTE = {}; east.hundred, west.hundred = 0, 50
plan_units(east); plan_units(west)
MAIN = lab.Frame(17.6, -13.05, 0)  # the stair in the block, which also climbs to the flat roof

# ---- Openings.
UP, ALL = (1, 2, 3), (0, 1, 2, 3); XW, XN = (XB, N[1]), (XB, M[1])
MID = 6.82
wall("ww", N, M, UP, plain([], [(MID, open_(1.7))], [(MID, STAIRW)], [(MID, STAIRW)]), 0.5, (1, 1))
wall("wn1", M, XN, UP, bays(west, M, XN), 0.5, (1, 0)); wall("wn2", XN, K, ALL, bays(west, XN, K, {}), low, (0, -1))
wall("wk", K, J, ALL, plain([(2.6, open_(1.7))], [(3.0, TALL)], [(3.0, TALL)], [(3.0, TALL)]), low, (-1, 1))
wall("nj", J, I, ALL, plain([(6.2, open_()), (2.2, HIGH)], [(2.2, STAIRW), (7.4, TALL)], [(2.2, STAIRW), (7.4, TALL)], [(2.2, STAIRW), (7.4, TALL)]), low, (1, -1))
wall("ew", I, H, ALL, bays(east, I, H), low, (-1, 1)); wall("en", H, G, ALL, plain([(6.77, open_(1.7))], [(6.77, STAIRW)], [(6.77, STAIRW)], [(6.77, STAIRW)]), low, (1, 1))
wall("ee", G, F1, ALL, bays(east, G, F1), low, (1, 1)); wall("ef", F1, E1, ALL, plain([], [(2.2, HIGH)], [(2.2, HIGH)], [(2.2, HIGH)]), low, (1, -1))
wall("le", E1, D, ALL, plain([(3.2, ROOM), (9.0, ROOM)], [(2.4, TALL), (6.3, TALL), (10.2, TALL)], [(2.4, TALL), (6.3, TALL), (10.2, TALL)], [(2.4, TALL), (6.3, TALL), (10.2, TALL)]), low, (-1, 0.46))
LOG = dict(w=1.3, h=2.2, door=True, cols=1, rows=1, frame=TURQ, solid=TURQ, deep=0.2, build="metalDoor")
wall("ld", D, C, ALL, plain([], [(1.62, open_(1.75)), (4.24, open_(1.75))], [(1.62, {**LOG, "open": "leaf"}), (4.24, dict(w=1.6, h=1.6, sill=0.6, cols=2, rows=1, frame=ALU, pane=GLASS, deep=0.2))], [(1.62, dict(w=1.6, h=1.6, sill=0.6, cols=2, rows=1, frame=ALU, pane=GLASS, deep=0.2)), (4.24, LOG)]), low, (0.46, 0.36))
wall("ls", C, B, ALL, plain([(3.0, ROOM), (9.0, ROOM)], [(2.3, TALL), (6.2, TALL), (10.1, TALL)], [(2.3, TALL), (6.2, TALL), (10.1, TALL)], [(2.3, TALL), (6.2, TALL), (10.1, TALL)]), low, (0.36, -1))
wall("lb", B, A, ALL, plain([], [(2.0, HIGH)], [(2.0, HIGH)], [(2.0, HIGH)]), low, (-1, 1))
XA = (12.26, A[1]); wall("ws2", A, XW, ALL, bays(west, A, XW, {0: [at(3.0, ROOM)], 1: [at(3.0, TALL)], 2: [at(3.0, TALL)], 3: [at(3.0, TALL)]}), low, (1, 0)); wall("ws1", XW, N, UP, bays(west, XW, N), 0.5, (0, 1))

# ---- Stairs, floors, ceilings.
WELL = [shaft(MAIN, 0, 0, L[k], LV[k + 1]) for k in range(4)]
for k in range(4): switchback(h, f"st.main.{k}", MAIN, 0, 0, L[k], LV[k + 1], k)
VOID = (21.5, -23.5, 30.0, -15.5)  # the lobby is two storeys high in the middle
RING = [N, M, K, J, I, H, G, F1, E1, D, C, B, A]; RING0 = [XW, XN, K, J, I, H, G, F1, E1, D, C, B, A]
sheet("f0", RING0, L[0], 0.45, "slab", 0, FLOOR[0], None, step=5.6)
g1 = [N, M, XN, XW]; sheet("f1w", g1, L[1], L[1] - 0.4, "slab", 0, FLOOR[1], None, step=5.6)
sheet("f1", RING0, L[1], 0.3, "slab", 1, FLOOR[1], CEIL, holes=[WELL[0], *wells(east, 1), *wells(west, 1)], step=5.6)
for k in (2, 3): sheet(f"f{k}", RING, L[k], 0.3, "slab", k, FLOOR[k], CEIL, holes=[WELL[k - 1], *wells(east, k), *wells(west, k), *([VOID] if k == 2 else [])], step=5.6)
FLAT = [B, C, D, E1, (I[0], E1[1]), I, J, K, (B[0], K[1])]  # the red roof over the block; the wings carry gables
sheet("c.w", [N, M, K, (B[0], K[1]), B, A], TOP, 0.3, "slab", 4, "insulation#b8a58c@0.4", CEIL, step=5.6); sheet("c.e", [I, H, G, F1, E1, (I[0], E1[1])], TOP, 0.3, "slab", 4, "insulation#b8a58c@0.4", CEIL, step=5.6)
sheet("rf", FLAT, TOP, 0.3, "steelDeck", 4, RED, CEIL, kind="roof", shown=True, holes=[WELL[3]], step=5.8)
gable("rw", lab.Frame(N[0], CY, 0), B[0] - N[0], MID, TOP + 0.02, RIDGE); gable("re", lab.Frame(CX, E1[1], math.pi / 2), G[1] - E1[1], 6.77, TOP + 0.02, RIDGE)
gable_end("gw", N, M, TOP, RIDGE, TAN, 4); gable_end("gn", H, G, TOP, RIDGE, TAN, 4); gable_end("gs", F1, (I[0], F1[1]), TOP, RIDGE, TAN, 4); gable_end("ge", (B[0], M[1]), (B[0], A[1]), TOP, RIDGE, TAN, 4)
parapet("pa", [E1, D, C, B], TOP, 4); parapet("pb", [K, J, I], TOP, 4)
house("hd", 15.45, -14.3, 19.75, -8.9, TOP, TOP + 2.55, 4, door_=(2, 4.4, FIREDOOR))

# ---- Columns of the block, white and round, with beams between them.
COLS = [(x, y) for x in (21.3, 25.75, 30.2) for y in (-23.7, -19.5, -15.3)]
for k in range(4):
    for x, y in COLS:
        if not ((x, y) == (25.75, -19.5) and k in (1, 2)): post(x, y, k)
    for x in (21.3, 25.75, 30.2):
        if k == 1 and x == 25.75: continue
        beam((x, -23.7), (x, -19.5), k); beam((x, -19.5), (x, -15.3), k)
    for y in (-23.7, -15.3): beam((21.3, y), (25.75, y), k); beam((25.75, y), (30.2, y), k)
    for x, y0, y1 in ((21.3, -28.15, -23.7), (25.75, -28.15, -23.7), (30.2, -28.15, -23.7), (21.3, -15.3, -9.2), (25.75, -15.3, -9.2), (30.2, -15.3, -9.1)): beam((x, y0), (x, y1), k)
    beam((30.2, -19.5), (34.76, -19.5), k); beam((15.75, -19.5), (21.3, -19.5), k)

east.build(); west.build()
for p in kit.panels:  # the far half of the west wing stands on the hill: its second storey is a ground storey
    if p.kind == "partition" and p.props["storey"] == 1 and p.center[0] < XB + 0.2: p.props["storey"] = 0
for part in ("lobby.py", "outside.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
SHAFTS = [(E, q[0], q[1] - 1.2, q[2], q[3], j) for i, q in enumerate(WELL) for j in (i, i + 1) if j < 4] + [(E, *VOID, 2)] + [(E, *q, j) for k in (1, 2, 3) for w in (east, west) for q in wells(w, k) for j in (k - 1, k)]
exec(compile((HALLS / "finish.py").read_text(), "finish.py", "exec"))
