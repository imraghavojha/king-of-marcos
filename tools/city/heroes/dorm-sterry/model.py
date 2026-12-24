"""Sterry Hall, a hall of residence in plain grey render. python3 tools/city/heroes/dorm-sterry/model.py

An H: two wings of four storeys, and between them a lower block. The lobby lies on the second storey, up a long brick stair under a dark
flat canopy, and in the block it is two storeys high, under a white coffered ceiling. Outline and heights from the survey, looks from the
brief; NOTES.md says what is guessed. What the three halls have in common lies in ../dorm-lantana.
"""
import json, math, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"; HALLS = HERE.parent / "dorm-lantana"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

L = [-0.95, 2.05, 5.05, 8.05]; TOP = 11.05; LV = L + [TOP]; PAR = 0.5; low = -3.2; MID_ROOF = L[3] - 0.03
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
TAN, CREAM, COPE = "stucco#a29e89@0.45", "concrete#b9b4a4@0.35", "concrete#aca797@0.35"  # TAN is what the shared parts call the wall: here grey render
ORANGE, TURQ, TEAL, MAROON = "canvas#c9662a@0.15", "paint#33302c@0.15", "paint#8a5a5c@0.15", "paint#5a1a26@0.15"
ROOMDOOR = "planks#8f6b45@0.1"; BRICK, ROUGH, REDBRICK = "brickRed#8c4a3a@0.4", "brickRed#7d4234@0.45", "brickRed#a04c3a@0.25"
BRONZE = ALU = "paint#4a4641@0.15"; BLACK = "paint#17181a@0.1"; DARKC = "paint#2a2829@0.25"
BLOCKW, CEIL, SOFFIT, WALK = "block#e4e1d8@0.12", "paint#dcd8cc@0.1", "paint#cfc8b6@0.25", "concrete#c6bfb0@0.4"
ROOFM, GUTTER, RED = "seamMetal#6f787e@0.25", "paint#8f8b7c@0.3", "membrane#8a4438@0.5"
STEELW = "steel#a9adb0@0.1"; FIREDOOR = "paint#8b2f2a@0.2"; WHITE = "paint#f1efe9@0.05"
FLOOR = {0: "tileFloor#8f8878@0.25", 1: "granite#d8d3c6@0.05", 2: "tileFloor#a9a18e@0.2", 3: "tileFloor#8f9a94@0.2"}
BANDS = {0: "paint#5f6b4c@0.2", 1: "paint#b5552f@0.2", 2: "paint#c99a3c@0.2", 3: "paint#7d4a5c@0.2"}  # the corridors are painted to the hip, each storey in its own colour
ground = json.loads((HERE / "ground.json").read_text()); WALL = BLOCKW
for part in (JOANN / "common.py", HALLS / "shared.py", HALLS / "body.py"): exec(compile(part.read_text(), part.name, "exec"))

# ---- Windows: two lights under one lintel with a pier between them, each with an arched head.
class Paired(Shell):
    def bay(self, f, k, i, s0, s1, lo, hi, o, *rest):
        p = super().bay(f, k, i, s0, s1, lo, hi, o, *rest)
        if not o or not o.get("pair"): return p
        m = f.mesh(p); c, w, z0 = o.get("at", (s0 + s1) / 2), o["w"] / 2, lo + o["sill"]; z1 = z0 + o["h"]; mat, pier, rise, deep, n = self.wall, 0.15, o.get("rise", 0.36), o.get("deep", 0.14), 4
        m.box((c - pier, -self.thick, z0), (c + pier, 0.0, z1), mat, "z- z+")
        for a, e in ((c - w, c - pier), (c + pier, c + w)):
            mid, half = (a + e) / 2, (e - a) / 2; pts = [(mid - half * math.cos(math.pi * j / n), z1 - rise + rise * math.sin(math.pi * j / n)) for j in range(n + 1)]
            for q, r in zip(pts, pts[1:]):
                m.upright([q, r, (r[0], z1), (q[0], z1)], 0.0, mat); m.upright([q, r, (r[0], z1), (q[0], z1)], -deep + 0.002, mat, -1); m.quad((q[0], 0, q[1]), (r[0], 0, r[1]), (r[0], -deep, r[1]), (q[0], -deep, q[1]), mat, (mid - (q[0] + r[0]) / 2, 0, -0.3))
        return p
sh.__class__ = Paired
PAIRW = dict(w=2.3, h=1.6, sill=0.85, cols=4, rows=1, frame=ALU, pane=GLASS, deep=0.16, shelf=CREAM, pair=True)
LOBW = dict(w=2.4, h=2.15, sill=0.45, cols=4, rows=1, frame=ALU, pane=GLASS, deep=0.16, shelf=CREAM, pair=True, rise=0.45)
LOOKS.update({"x": PAIRW, "P": PAIRW, "L": PAIRW})

# ---- The outline, from the survey, straightened by at most 12 cm.
WX0, WX1, EX0, EX1, YP, YM, BY1, BY0 = -19.99, -7.55, 7.46, 20.0, 32.4, -32.31, 9.785, -9.747
WP0, WP1, EP0, EP1, YWP, YWM, YEP, YEM = -16.57, -10.92, 11.04, 16.42, 34.07, -34.18, 34.19, -34.23  # the bays at the ends of the corridors
CW, CE = -13.77, 13.73
west = Wing("w", lab.Frame(CW, 31.5, -math.pi / 2), 18, (5.88, 5.88), {
    0: ("xPPxxx......BBxxxx", "SxxxPPxxxxxPPxxPPS"), 1: ("PPxxxx......PPxBBx", "SxPPxxx.....xPPxxS"), 2: ("xPPxBB......xPPxxx", "SPPxLLxxPPxxxxxxxS"),
    3: ("xPPxxxxDPPxxBBxxxx", "SxxxxxxPPxLLxxPPxS")}, bed=3.5, ends=(True, True), fire=(19.0, 44.5))
east = Wing("e", lab.Frame(CE, -31.5, math.pi / 2), 18, (5.93, 5.93), {
    0: ("Sxxxxx......xxxxPP", "xPPxWWWWxPPxxBBxxx"), 1: ("SxPPxx......xPPxxx", "PPxxBBxxDxPPxxxxxx"), 2: ("SxxPPx......PPxxxx", "xxPPxLLxxBBxPPxxxx"),
    3: ("SPPxxx...DxxPPxxxx", "xBBxPPxxPPxxxxxxxx")}, bed=3.5, ends=(True, True), fire=(19.0,))
ROOFSTAIR = (); ROOMNOTE = {}; west.hundred, east.hundred = 0, 50
plan_units(west); plan_units(east)
MAIN = lab.Frame(9.6, -4.6, math.pi)  # the stair in the east wing beside the lobby; it also climbs to the roof
DOORY = 2.3  # the middle of the great stair, from the survey

DEF = dict(w=1.6, h=2.25, door=True, cols=2, rows=1, frame=TURQ, solid=TURQ, deep=0.2, build="metalDoor", open="leaf"); a_ = lambda y: y - YM
ALL, UP3 = (0, 1, 2, 3), (0, 1, 2)
GREAT = dict(w=2.7, h=2.4, door=True, cols=2, rows=1, frame=TURQ, pane=GLASS, deep=0.2, build="metalDoor", open="leaf")
wall("ww", (WX0, YM), (WX0, YP), ALL, bays(west, (WX0, YM), (WX0, YP), {0: [(a_(-0.9), a_(DOORY + 3.2), None)], 1: [at(a_(-5.25), PAIRW), at(a_(-1.75), LOBW, 0.4), at(a_(DOORY), GREAT, 0.3), at(a_(5.85), LOBW, 0.4), at(a_(9.05), LOBW, 0.4)]}), low, (1, 1))
END = lambda k_: plain(*[[(k_, open_(1.7))] if i == 0 else [(k_, STAIRW)] for i in ALL])
wall("wt1", (WX0, YP), (WP0, YP), ALL, plain(), low, (1, -1)); wall("wt2", (WP0, YP), (WP0, YWP), ALL, plain(), low, (-1, 1)); wall("wt3", (WP0, YWP), (WP1, YWP), ALL, END(CW - WP0), low, (1, 1)); wall("wt4", (WP1, YWP), (WP1, YP), ALL, plain(), low, (1, -1)); wall("wt5", (WP1, YP), (WX1, YP), ALL, plain(), low, (-1, 1))
wall("wc1", (WX1, YP), (WX1, BY1), ALL, bays(west, (WX1, YP), (WX1, BY1)), low, (1, -1))
BLOCK_ = lambda c: plain([(2.3, HIGH), (12.7, HIGH)], [(2.4, LOBW), (c, open_(1.8)), (12.6, LOBW)], [(2.4, PAIRW), (5.8, PAIRW), (9.2, PAIRW), (12.6, PAIRW)])
wall("bt", (WX1, BY1), (EX0, BY1), UP3, BLOCK_(7.5), low, (-1, -1))
wall("ec1", (EX0, BY1), (EX0, YP), ALL, bays(east, (EX0, BY1), (EX0, YP)), low, (-1, 1))
wall("et1", (EX0, YP), (EP0, YP), ALL, plain(), low, (1, -1)); wall("et2", (EP0, YP), (EP0, YEP), ALL, plain(), low, (-1, 1)); wall("et3", (EP0, YEP), (EP1, YEP), ALL, END(CE - EP0), low, (1, 1)); wall("et4", (EP1, YEP), (EP1, YP), ALL, plain(), low, (1, -1)); wall("et5", (EP1, YP), (EX1, YP), ALL, plain(), low, (-1, 1))
wall("ee", (EX1, YP), (EX1, YM), ALL, bays(east, (EX1, YP), (EX1, YM)), low, (1, 1))
UPPER = lambda k_: plain([], [(k_, open_(1.7))], [(k_, STAIRW)], [(k_, STAIRW)])
wall("eb1", (EX1, YM), (EP1, YM), ALL, plain(), low, (1, -1)); wall("eb2", (EP1, YM), (EP1, YEM), ALL, plain(), low, (-1, 1)); wall("eb3", (EP1, YEM), (EP0, YEM), ALL, UPPER(EP1 - CE), low, (1, 1)); wall("eb4", (EP0, YEM), (EP0, YM), ALL, plain(), low, (1, -1)); wall("eb5", (EP0, YM), (EX0, YM), ALL, plain(), low, (-1, 1))
wall("ec2", (EX0, YM), (EX0, BY0), ALL, bays(east, (EX0, YM), (EX0, BY0)), low, (1, -1))
wall("bb", (EX0, BY0), (WX1, BY0), UP3, BLOCK_(EX0 - 0.0), low, (-1, -1))
wall("wc2", (WX1, BY0), (WX1, YM), ALL, bays(west, (WX1, BY0), (WX1, YM)), low, (-1, 1))
wall("wb1", (WX1, YM), (WP1, YM), ALL, plain(), low, (1, -1)); wall("wb2", (WP1, YM), (WP1, YWM), ALL, plain(), low, (-1, 1)); wall("wb3", (WP1, YWM), (WP0, YWM), ALL, UPPER(WP1 - CW), low, (1, 1)); wall("wb4", (WP0, YWM), (WP0, YM), ALL, plain(), low, (1, -1)); wall("wb5", (WP0, YM), (WX0, YM), ALL, plain(), low, (-1, 1))
wall("wr", (WX1, BY1), (WX1, BY0), (3,), bays(west, (WX1, BY1), (WX1, BY0)), None); wall("er", (EX0, BY0), (EX0, BY1), (3,), bays(east, (EX0, BY0), (EX0, BY1), {3: [at(4.0, PAIRW), at(7.6, PAIRW)]}), None)

# ---- Stairs, floors, ceilings.
WELL = [shaft(MAIN, 0, 0, L[k], LV[k + 1]) for k in range(4)]
for k in range(4): switchback(h, f"st.main.{k}", MAIN, 0, 0, L[k], LV[k + 1], k)
VOID = (-4.45, -6.05, 4.35, 6.05)  # the hall of the lobby is two storeys high
RW = [(WX0, YM), (WX0, YP), (WP0, YP), (WP0, YWP), (WP1, YWP), (WP1, YP), (WX1, YP), (WX1, YM), (WP1, YM), (WP1, YWM), (WP0, YWM), (WP0, YM)]
RE = [(EX0, YM), (EX0, YP), (EP0, YP), (EP0, YEP), (EP1, YEP), (EP1, YP), (EX1, YP), (EX1, YM), (EP1, YM), (EP1, YEM), (EP0, YEM), (EP0, YM)]
RB = [(WX1, BY0), (WX1, BY1), (EX0, BY1), (EX0, BY0)]
for tag, ring, wing in (("w", RW, west), ("e", RE, east), ("b", RB, None)):
    hs = lambda k: [*(wells(wing, k) if wing else [VOID] if k == 2 else []), *([WELL[k - 1]] if tag == "e" else [])]
    sheet(f"f0{tag}", ring, L[0], 0.45, "slab", 0, FLOOR[0], None, step=5.6)
    for k in (1, 2) if tag == "b" else (1, 2, 3): sheet(f"f{k}{tag}", ring, L[k], 0.3, "slab", k, FLOOR[k], CEIL, holes=hs(k), step=5.6)
    if tag != "b": sheet(f"rf{tag}", ring, TOP, 0.3, "steelDeck", 4, RED, CEIL, kind="roof", shown=True, holes=[WELL[3]] if tag == "e" else [], step=5.8)
LIDS = sheet("rfb", RB, MID_ROOF, 0.3, "steelDeck", 3, RED, None, kind="roof", shown=True, step=4.75)
parapet("pw", [*RW[:7], RW[7], *RW[8:], RW[0]], TOP, 4); parapet("pe", [*RE, RE[0]], TOP, 4)
parapet("pb0", [(WX1, BY1), (EX0, BY1)], L[3], 3); parapet("pb1", [(EX0, BY0), (WX1, BY0)], L[3], 3)
HOUSE = (7.5, -8.75, 11.6, -2.9); house("hd", *HOUSE, TOP, TOP + 2.55, 4, door_=(2, 1.1, FIREDOOR))

# ---- Columns. The hall has two rows of four, which carry the ceiling; more stand where the corridors open into the lobby.
HX, HY = (-4.7, 4.6), (-6.3, -2.1, 2.1, 6.3); ZY = (-5.25, -1.75, 5.25)
for k in range(3):
    for x in HX:
        for y in HY: post(x, y, k)
    for x in (CW + 0.98, WX1 - 0.25, CE - 0.98, EX0 + 0.25):
        for y in ZY: post(x, y, k)
        for y0, y1 in ((-10.4, -5.25), (-5.25, -1.75), (-1.75, 5.25), (5.25, 10.4)): beam((x, max(y0, -9.35) if abs(x) < 8 else y0), (x, min(y1, 9.4) if abs(x) < 8 else y1), k)
    if k == 2: continue  # above the hall the coffers carry themselves
    for x in HX:
        for y0, y1 in zip((-9.4, *HY), (*HY, 9.44)): beam((x, y0), (x, y1), k, 0.32, 0.36)
    for y in (HY[0], HY[3]):
        for x0, x1 in ((WX1 - 0.25, HX[0]), (HX[0], 0.0), (0.0, HX[1]), (HX[1], EX0 + 0.25)): beam((x0, y), (x1, y), k)
for y in (-1.75, 5.25): post(CW - 0.98, y, 1)
for y0, y1 in ((-7.0, -1.75), (-1.75, 5.25), (5.25, 10.4)): beam((CW - 0.98, y0), (CW - 0.98, y1), 1)
west.build(); east.build()
# The corridors run on to the bays at their ends; a wall closes the rest off.
for tag, c, p0, p1, d in (("w", CW, WP0, WP1, 1), ("e", CE, EP0, EP1, -1)):
    for k in range(4):
        for i, (y0, y1) in enumerate(((31.44, YP - 0.1), (YM + 0.1, -31.44))):
            for j, o in enumerate((-1, 1)): Pt(f"{tag}{k}v{i}{j}", E, (c + o * VC, y0), (c + o * VC, y1), k, (), CORR[k])
            yv = YP - 0.17 if i == 0 else YM + 0.17
            Pt(f"{tag}{k}v{i}l", E, (p0 + 0.1, yv), (c - VC, yv), k); Pt(f"{tag}{k}v{i}r", E, (c + VC, yv), (p1 - 0.1, yv), k)

# ---- The coffered ceiling of the hall: white ribs, one coffer in four with a lamp in it.
def waffle():
    x0, x1, y0, y1 = WX1 + 0.05, EX0 - 0.05, BY0 + 0.34, BY1 - 0.34; nx, ny = 12, 16; dx, dy = (x1 - x0) / nx, (y1 - y0) / ny; hi, lo_, r, tp = MID_ROOF - 0.302, MID_ROOF - 0.68, 0.1, 0.06
    for i in range(nx):
        for j in range(ny):
            a, e, c, d = x0 + i * dx, x0 + (i + 1) * dx, y0 + j * dy, y0 + (j + 1) * dy; mx, my = (a + e) / 2, (c + d) / 2
            q = min(LIDS, key=lambda p: math.dist(p.center[:2], (mx, my)) if abs(p.center[0] - mx) <= p.props["size"][0] / 2 + 0.01 and abs(p.center[1] - my) <= p.props["size"][2] / 2 + 0.01 else 99 + math.dist(p.center[:2], (mx, my))); m = q.mesh((0, 0, 0), True)
            lamp = i % 3 == 1 and j % 4 in (1,) or (i % 3 == 1 and j % 4 == 3 and (i + j) % 2); out = [(a, c), (e, c), (e, d), (a, d)]; low4 = [(a + r, c + r), (e - r, c + r), (e - r, d - r), (a + r, d - r)]; top4 = [(a + r + tp, c + r + tp), (e - r - tp, c + r + tp), (e - r - tp, d - r - tp), (a + r + tp, d - r - tp)]
            m.face([(*p, hi) for p in top4], "paint#fff4dc@0!0.8" if lamp else WHITE, (0, 0, -1))
            for t in range(4):
                u = (t + 1) % 4; m.quad((*out[t], lo_), (*out[u], lo_), (*low4[u], lo_), (*low4[t], lo_), WHITE, (0, 0, -1)); n = (mx - (low4[t][0] + low4[u][0]) / 2, my - (low4[t][1] + low4[u][1]) / 2, 0); m.quad((*low4[t], lo_), (*low4[u], lo_), (*top4[u], hi), (*top4[t], hi), WHITE, n)
            if lamp: kit.light((mx, my, lo_ - 0.3), "#ffe9c4", 420, 9, "lobby")
waffle()
for part in ("lobby.py", "outside.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
SHAFTS = [(E, *q, j) for i, q in enumerate(WELL) for j in (i, i + 1) if j < 4] + [(E, *VOID, 2)] + [(E, *q, j) for k in (1, 2, 3) for w in (west, east) for q in wells(w, k) for j in (k - 1, k)]
exec(compile((HALLS / "finish.py").read_text(), "finish.py", "exec"))
