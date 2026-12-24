"""Live Oak Hall, the film studios of 2022 on East Sessom Drive. python3 tools/city/heroes/river-live-oak/model.py

x points west into the yard, y south to the road, so the lobby's glass corner is at -x +y and the garden court at -y. Levels are heights
above the origin, -35.19 m in the world. What is surveyed and what is guessed stands in NOTES.md."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from works import *  # noqa: E402,F403

G, U, ROOF, TOP, LOW = 0.3, 4.6, 9.25, 9.75, -1.0
DARK, DARK2, RED, PALE_COPE = "seamMetal#3a3c40@0.2", "seamMetal#50463f@0.2", "membrane#a08178@0.45", "stucco#d9d2c4@0.35"
BLACKWALL, GREEN, STAGE = "insulation#232427@0.3", "paint#2fa84a@0.08", "paint#3a3b3d@0.35"
h = begin(HERE, Looks(PLASTER, None, None, "paint#4a4138@0.15", DARKOAK, "paint#3a3634@0.2")); kit, b, s = h.kit, h.inside, h.street
P = partitions(h)

# ---- Outer walls.
X0, X1, Y0, Y1 = -21.38, 22.3, -15.13, 12.88  # the outline; the legs end at different depths
RING = [("front", (X0, Y1)), ("yard", (X1, Y1)), ("back", (X1, -12.47)), ("shopside", (9.7, -12.47)), ("court", (9.7, -6.26)), ("legside", (-14.07, -6.26)), ("legback", (-14.07, Y0)), ("plaza", (X0, Y0))]
PANE = dict(frame=BLACK, deep=0.16, pane="clear", reveal=CHAR)
big = lambda at, w=2.25: [win(at, w, 4.1, G + 0.06, 2, 3, **PANE), win(at, w, 4.15, U + 0.12, 2, 3, **PANE)]
up = lambda at, w=1.7, high=1.7, z=U + 0.95, **k: win(at, w, high, z, 2, 1, frame=BLACK, deep=0.16, **k)
front, plaza, court, yard = (lambda x: x - X0), (lambda y: y - Y0), (lambda x: 9.7 - x), (lambda y: Y1 - y)
SPEC = {
    "front": [*big(1.5), *big(4.05), way(front(-14.75), G, 2.2, 3.0, frame=BLACK, reveal=CHAR), win(front(-14.75), 2.25, 4.15, U + 0.12, 2, 3, **PANE), way(front(-5.6), G, 1.5, 2.4, solid="paint#7d2a24@0.2", frame=BLACK), blank(front(9.6), G, 1.5, 2.4)],
    "yard": {"open": [hole(yard(9.6), 5.0, 5.0, G, reveal=CHAR), way(yard(-0.2), G, 1.5, 2.4, solid="paint#7d2a24@0.2", frame=BLACK), roll(yard(-5.4), G, 3.4, 3.6, solid="paint#7d7f80@0.25"), win(yard(-9.9), 2.6, 1.5, 6.4, 3, 1, frame=BLACK), win(yard(-0.2), 1.8, 1.7, 6.0, 2, 1, frame=BLACK)], "tiers": [(LOW, 5.75, 0), (5.75, TOP, 1)]},
    "back": [win(3.2, 2.6, 1.5, 6.4, 3, 1, frame=BLACK), win(9.4, 2.6, 1.5, 6.4, 3, 1, frame=BLACK), louvres(6.3, 1.6, 1.0, 2.9)],
    "shopside": [way(3.3, G, 1.4, 2.4, solid="paint#7d2a24@0.2", frame=BLACK), up(3.3, 1.8)],
    "court": [way(court(6.6), G, 2.2, 2.6, frame=BLACK), win(court(1.9), 1.0, 0.6, 2.5, 2, 1, frame=BLACK, blind=1.0), up(court(-1.3), 2.4, 1.9, G + 0.95), up(court(-5.4), 2.4, 1.9, G + 0.95), up(court(-8.6), 2.0, 1.9, G + 0.95), *[up(court(x), w) for x, w in ((8.0, 1.8), (5.9, 1.4), (2.9, 1.8), (-5.4, 2.4), (-8.6, 2.0))], way(court(-2.2), U, 1.2, 2.25, frame=BLACK, solid="paint#7d2a24@0.2")],
    "legside": [way(6.7, G, 1.4, 2.4, solid="paint#7d2a24@0.2", frame=BLACK), up(2.4), up(6.3)],
    "legback": [up(1.6, 1.2), up(5.0, 2.2, blind=0.45)],
    "plaza": [up(plaza(-13.0), blind=0.5), up(plaza(-9.4), blind=1.0), up(plaza(-5.8), blind=0.3), up(plaza(-2.4), 1.1), *big(plaza(3.55)), *big(plaza(6.1)), way(plaza(8.7), G, 2.2, 3.0, frame=BLACK, reveal=CHAR), win(plaza(8.7), 2.25, 4.15, U + 0.12, 2, 3, **PANE), *big(plaza(11.38))],
}
BASE = 3.05
shade = lambda at, i: DARK
SKINS = [(LOW, BASE, BUFF, 0.07), (BASE, TOP, shade, 0.0)]
room = lambda mat: [(G, ROOF, mat)]
O = Walls(h, "o", RING, {k: (v if isinstance(v, dict) else {"open": v}) | {"inner": room((lambda at, i: PLASTER if at < 8.9 else BLACKWALL) if k == "front" else (lambda at, i: BLACKWALL if at < 12 else BLOCK) if k == "yard" else BLOCK if k in ("back", "shopside") else PLASTER) + [(ROOF, TOP, DARK)]} for k, v in SPEC.items()}, [(LOW, U, 0), (U, TOP, 1)], SKINS, [], 0.32, "tiltUp", PALE_COPE, 3.7)

# ---- Floors and roof.
def floor(x, y):
    if y > 1: return "granite#a9a297@0.12" if x < -12.5 else STAGE
    if x < -14.07: return "carpet#3f2226@0.2" if y < -1.3 else "granite#a9a297@0.12"
    if x > 9.7: return WORN
    return "concrete#9b978d@0.25" if y > -1.3 else VINYL
STAIR = (-12.24, -1.38); WELL = well(*STAIR, G, U, (0, -1), 1.42, 1.5, 36.0)
R0 = [(X0, 1.0, -12.5, Y1), (-12.5, 1.0, 1.2, Y1), (1.2, 1.0, X1, Y1), (X0, Y0, -14.07, -4.4), (X0, -4.4, -14.07, -1.3), (X0, -1.3, 9.7, 1.0), (-14.07, -6.26, 9.7, -1.3), (9.7, -12.47, X1, 1.0)]
low = lambda x, y: (3.5, CEIL) if (-10.4 < x < 9.7 and y < -1.3) or (x < -14.07 and y < -1.3) else None
plate(h, "f0", R0, G, 0.4, "slab", 0, floor, None)
GALLERY = 4.2
upfloor = lambda x, y: "carpet#4a4c50@0.2" if x < -14.07 and y < -1.3 else WORN if x > 9.7 else "carpet#5b4a42@0.2" if y < -1.3 else "concrete#9b978d@0.25"
plate(h, "f1", [(X0, 1.0, -12.5, GALLERY), (X0, Y0, -14.07, -1.3), (X0, -1.3, 9.7, 1.0), (-14.07, -6.26, -10.4, -1.3), (-10.4, -6.26, 9.7, -1.3), (9.7, -12.47, 15.6, 1.0), (15.6, -1.9, X1, 1.0)], U, 0.3, "slab", 1, upfloor, "paint#4a4b4d@0.2", [WELL], ceiling=low)
high = lambda x, y: (7.6, CEIL) if -14.07 < x < 9.7 and y < -1.3 else (7.6, "ceilingTile#35363a@0.1") if x < -14.07 and y < -1.3 else None
R2 = [(X0, 1.0, X1, Y1), (X0, Y0, -14.07, -1.3), (X0, -1.3, 9.7, 1.0), (-14.07, -6.26, 9.7, -1.3), (9.7, -12.47, X1, 1.0)]
made = plate(h, "roof", R2, ROOF, 0.25, "steelDeck", 2, RED, "corrugated#5d6063@0.3", ceiling=high, kind="roof", shown=True, step=4.4)
for r in R2: h.lids.append(([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], ROOF + 0.1, RED))

# ---- The steel frame: portals over the two stages, posts at the lobby and under the mezzanine.
PORTALS = [-12.2, -7.7, -3.2, 1.5, 5.9, 10.3, 14.7, 19.1]
for i, x in enumerate(PORTALS):
    for tag, y in (("a", 1.32), ("b", 12.4)):
        for k, (z0, z1) in enumerate(((G, U), (U, ROOF - 0.25))): column(h, f"portal{i}{tag}{k}", x, y, z0, z1, k, 0.13, CHAR, square=True, build="steelColumn")
    for y0, y1 in ((1.0, 4.96), (4.96, 8.92), (8.92, Y1)): girder(b.above(x + 0.05, (y0 + y1) / 2, 6), (x, max(y0, 1.2), ROOF - 0.27), (x, min(y1, 12.5), ROOF - 0.27), 0.6)
for i, x in enumerate((-19.6, -16.4, -13.6)): column(h, f"lobby{i}", x, GALLERY - 0.2, G, U - 0.3, 0, 0.14, "paint#d9d4c7@0.12")
for i, y in enumerate((-12.0, -8.4, -4.9, -1.75)): column(h, f"mezz{i}", 15.45, y, G, U - 0.3, 0, 0.1, YELLOW if i in (1, 2) else CHAR, square=True, build="steelColumn")
column(h, "mezz4", 19.0, -1.75, G, U - 0.3, 0, 0.1, CHAR, square=True, build="steelColumn")
for i, (x, y) in enumerate(((-17.3, 5.2), (-17.3, 9.2))): column(h, f"tall{i}", x, y, G, ROOF - 0.25, 0, 0.16, "paint#d9d4c7@0.12")
# The roof over the stages hangs on its frames: one lost post is carried by the others, a lost row is not. The attic does so on its posts.
for i in range(len(PORTALS)):
    for tag in "ab": rest([q for q in kit.panels if q.name == f"portal{i}{tag}1"], [f"portal{i}{tag}0"])
rest(pieces(h, "roof.", -12.4, 1.0), lambda p: [q for k in sorted(range(len(PORTALS)), key=lambda k: abs(PORTALS[k] - p.center[0]))[:2] for q in (f"portal{k}a1", f"portal{k}b1")], 0.6)
rest(pieces(h, "f1.", -30, 1.0, -12.5), lambda p: nearest(pieces(h, "lobby", -30, 3.5, -12, 4.5), p, 2), 0.5)
rest(pieces(h, "roof.", -30, 1.0, -12.5), lambda p: ["tall0", "tall1"] + nearest([q for q in pieces(h, "o.") if q.kind == "wall" and ".1." in q.name], p, 2), 0.6)
rest(pieces(h, "f1.", 12.7, -12.4, 15.6, 1.0), lambda p: nearest(pieces(h, "mezz", 15, -13, 16, 0), p, 2) + nearest(pieces(h, "east.0."), p, 1), 0.6)
rest(pieces(h, "f1.", 15.6, -1.9), lambda p: ["mezz3", "mezz4"] + nearest(pieces(h, "along.0."), p, 2), 0.7)

# ---- Thick walls round the stages.
T2 = [(G, U, 0), (U, ROOF - 0.25, 1)]; both = lambda mat: [(G, ROOF, mat)]
red = "paint#7d2a24@0.2"
stagedoor = lambda at, w=2.0, high=2.7: way(at, G, w, high, solid=red, frame=BLACK, deep=0.02)
glass = lambda at, w: win(at, w, 1.4, U + 0.85, 3, 1, frame=BLACK, deep=0.05)
ALONG = iwall(h, "along", (-12.5, 1.0), (X1 - 0.32, 1.0), T2, [stagedoor(2.55), stagedoor(17.0, 2.4, 3.0), stagedoor(29.6, 1.5), way(7.7, U, 1.2, 2.2, solid=red, frame=BLACK, deep=0.02), way(29.7, U, 1.2, 2.2, solid=red, frame=BLACK, deep=0.02), glass(3.4, 3.0), glass(16.6, 3.2), glass(20.4, 3.2)], both(BLACKWALL), [(G, ROOF, lambda at, i: BLOCK if at > 22.2 else "paint#d5cebf@0.12")], 0.3, "tiltUp")
WEST = iwall(h, "west", (-12.5, 1.15), (-12.5, Y1 - 0.32), T2, [stagedoor(2.6, 1.7), way(0.97, U, 1.2, 2.2, solid=red, frame=BLACK, deep=0.02)], both(PLASTER), both(BLACKWALL), 0.3, "tiltUp")
MID = iwall(h, "mid", (1.2, 1.15), (1.2, Y1 - 0.32), T2, [roll(6.6, G, 3.4, 3.7, guards=False, solid=CHAR), hole(0.8, 1.15, 2.2, U), hole(10.7, 1.15, 2.2, U)], both(BLACKWALL), both(BLACKWALL), 0.3, "tiltUp")
EAST = iwall(h, "east", (9.7, -5.94), (9.7, 0.85), T2, [hole(5.75, 1.9, 2.6, G), hole(5.75, 1.7, 2.4, U), way(1.9, U, 1.15, 2.2, solid=red, frame=BLACK, deep=0.02)], both("paint#d5cebf@0.12"), both(BLOCK), 0.24, "block")

exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
exec(compile((HERE / "stages.py").read_text(), "stages.py", "exec"))
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
exec(compile((HERE / "army.py").read_text(), "army.py", "exec"))
h.finish()
