"""The central plant: steam and cold water for the whole campus. python3 tools/city/heroes/west-central-plant/model.py

Building axes: x east-ish along the front, y toward the street in front, z up from the origin (4.95 m). The hill falls four metres from the street
to the yard behind, so the street door stands one storey over the machines.
  T  -4.70  the pipe cellar and the tunnels; their mouth opens at the foot of a ramp in the rear yard
  P0 -1.20  the plant floor: boilers, chillers, pumps, generators, water treatment; level with the yard
  F1  2.55  the street door, the lobby, offices, the catwalks round the hall
  F2  6.30  the control room over the hall, laboratory, stores
  RF 10.20  the roofs; along the east side the deck with the four big fans
`frame.py` floors, roofs, stairs; `machines.py` the hall; `front.py` lobby, offices, control room; `rear.py` the generator hall and the crew's rooms;
`below.py` cellar and tunnels; `towers.py` the fans; `annex.py` the fuel house; `yard.py` the ground; `places.py` lamps, places, routes, the occupation."""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "west-kit"))
from dorm import *  # noqa: E402,F403

T, P0, F1, F2, RF, TOP = -4.70, -1.20, 2.55, 6.30, 10.20, 11.20
UP = [P0, F1, F2, RF]
BRICK, BAND, FOOT, TILES_ = "brickTan#c4a27c@0.35", "stucco#d8cdb6@0.4", "concrete#a59c8d@0.5", "clayTile#b5613c@0.35"
HALLW, GREENW, GREYF, DECKF = "brickPainted#d9d6c9@0.3", "paint#7f9a88@0.2", "concrete#8f938e@0.3", "concrete#a39f95@0.3"
SASH, GLASSP, LOUV, REDROOF = "paint#5b6b60@0.25", "glass#8d9a9c", "paint#8f948e@0.35", "membrane#b0705f@0.5"
RED, BLUE, GREEN, ORANGE, YELLOW, GREY, LAG = "paint#a92d22@0.25", "paint#2f6d9e@0.25", "paint#3f7f5a@0.25", "paint#c8762f@0.25", "paint#dba92a@0.25", "paint#7d8486@0.3", "seamMetal#c9cbc6@0.25"
GRATE, GALVA, CASE = "steel#777b7c@0.35", "steel#9a9d9b@0.35", "paint#d9dbd2@0.35"
h = Hall(HERE, Looks(HALLW, None, None, CASING, DOORW, "paint#5a4a3e@0.15")); kit, b, s = h.kit, h.inside, h.street
O = Frame(0, 0, 0.0); land = terrain(HERE); W = Grounds(h, land)
X = Wing(h, "p", O, UP, {"plinth": FOOT, "stone": BAND, "corridor": WARM, "room": HALLW, "dado": (GREENW, 1.3)})
cols = lambda k: k + 1  # storeys: the plant floor is 1 for walls that stand on slabs

# ---- Outer walls. Each side is walked with the outdoors on the left.
WX0, WX1, EX1, CX0, CX1, YS, YD, YC, YA, YF, YT = -18.66, -19.57, 18.66, 9.55, 22.29, -42.20, -18.0, -4.58, 28.42, 41.42, 44.15
TX0, TX1, TY0, SX0 = -16.46, -7.25, 35.0, 5.75
brick = lambda k: BRICK
def big(k, w=3.1, **m): return dict(w=w, h=2.55, sill=0.62, cols=4, rails=(0.85, 1.7), frame=SASH, pane=GLASSP, reveal=BRICK, shelf=BAND, deep=0.14, **m)
def small_(w=1.5, sill=0.95, high=1.6, **m): return dict(w=w, h=high, sill=sill, cols=2, rails=(0.8,), frame=SASH, pane=GLASSP, reveal=BRICK, shelf=BAND, **m)
LOUVRES = []  # (facade, k, middle, width, sill, height): slats drawn on the brick
def louver(at, w, sill, high): return ("louvre", at, w, sill, high)
def side(tag, p, q, bays, style, foot=-2.35, ks=(0, 1, 2), inner=HALLW, top=None, build="brick", wall=brick, thick=0.3):
    n = bays if isinstance(bays, int) else len(bays) - 1; L = math.dist(p, q); marks = [L * i / bays for i in range(bays + 1)] if isinstance(bays, int) else bays; slats = []
    def look(k, i):
        o = style(k, i) if style else None
        if isinstance(o, tuple): slats.append((k, i, o)); return None
        return o
    f = X.edge(tag, p, q, marks, ks, look, wall, foot=foot, top=top, inner=inner, build=build, thick=thick)
    for k, i, (_, at, w, sill, high) in slats:
        m = f.mesh(f.cells[k, i]); c = (marks[i] + marks[i + 1]) / 2 + at; z = UP[k] + sill; m.box((c - w / 2 - 0.08, 0, z - 0.08), (c + w / 2 + 0.08, 0.05, z + high + 0.08), BAND, "y-"); m.upright([(c - w / 2, z), (c + w / 2, z), (c + w / 2, z + high), (c - w / 2, z + high)], 0.052, "paint#3f4543@0.4"); r = max(3, round(high / 0.2))
        for j in range(r): e = z + high * j / r; m.quad((c - w / 2, 0.12, e), (c + w / 2, 0.12, e), (c + w / 2, 0.055, e + high / r * 0.8), (c - w / 2, 0.055, e + high / r * 0.8), LOUV, (0, 1, 0.4))
        m.box((c - w / 2, 0.05, z - 0.03), (c + w / 2, 0.13, z), LOUV, "y-")
    if 1 in ks: X.course(f, F1 - 0.22, 0.2, 0.05, BAND, 1)
    if 2 in ks: X.course(f, RF - 0.42 if top is None else RF - 0.42, 0.26, 0.06, BAND, 2)
    return f
STREET = -1.8  # the street door
fw = side("w0", (WX0, YS), (WX0, YA + 0.15), 15, lambda k, i: None if k == 0 and i > 3 else (louver(0, 2.2, 1.0, 1.7) if i == 0 else small_(1.6) if i in (1, 2, 3) and k == 0 else small_(1.6, seen=i < 5) if i < 5 and k == 1 else small_(1.6) if i < 5 else dict(w=1.3, h=2.2, sill=0, open=True, cols=1, solid=RED, reveal=BRICK) if i == 13 and k == 1 else big(k)))
side("w1", (WX0, YA + 0.15), (WX1, YA + 0.15), 1, None); side("w2", (WX1, YA + 0.15), (WX1, YF - 0.13), 3, lambda k, i: small_(1.7) if k else None)
side("t0", (WX1, YF - 0.13), (TX0, YF - 0.13), 1, lambda k, i: small_(1.3) if k else None); side("t1", (TX0, YF - 0.13), (TX0, YT), 1, None)
side("t2", (TX0, YT), (TX1, YT), 3, lambda k, i: small_(1.7, 0.6, 2.1) if k else None); side("t3", (TX1, YT), (TX1, YF), 1, None)
FM = [0, 3.65, 7.25, 10.2, 13.0, 17.1]  # the door's bay is the second
side("f0", (TX1, YF), (9.85, YF), FM, lambda k, i: None if k == 0 or i == 4 and k == 2 else dict(at=STREET - TX1, w=2.7, h=2.75, sill=0, open=True, cols=2, frame=BRONZE, reveal=BAND) if i == 1 and k == 1 else dict(at=STREET - TX1, w=2.7, h=2.6, sill=0.35, cols=3, rails=(1.3,), frame=SASH, pane=GLASSP, reveal=BAND, shelf=BAND) if i == 1 else small_(1.9, 0.6, 2.2) if i in (0, 2) else small_(1.0) if i == 3 else None)
side("f1", (9.85, YF), (9.85, 38.65), 1, None)
fe = side("e0", (EX1, YC), (EX1, YS), 8, lambda k, i: dict(w=1.5, h=2.3, sill=0, open=True, cols=1, solid=RED, reveal=BRICK) if k == 0 and i == 5 else louver(0, 3.0, 0.9, 2.0) if k == 0 and i in (2, 4, 7) else big(k) if k else None)
SM = [0, 4.665, 9.33, 13.995, 18.66, 23.325, 27.99, 32.655, 37.32]
def south(k, i):
    if k == 0: return {1: dict(w=3.8, h=3.4, sill=0, open=True, cols=0, reveal=BAND), 2: dict(w=3.8, h=3.4, sill=0, cols=1, rails=(0.55, 1.1, 1.65, 2.2, 2.75), solid="paint#8e9a92@0.3", frame=GREY, reveal=BAND), 3: dict(w=1.3, h=2.25, sill=0, open=True, cols=1, solid=RED, reveal=BRICK), 4: small_(2.4), 7: louver(0, 2.6, 0.9, 1.9)}.get(i)
    if i == 6: return dict(at=2.25, rel=True, w=1.1, h=2.2, sill=0, open=True, cols=1, solid=RED, reveal=BRICK)
    return big(k) if i < 5 else small_(1.6) if i == 5 or i == 7 and k == 2 else None
fs0 = side("s0", (EX1, YS), (EX1 - 4.665, YS), 1, lambda k, i: big(k) if k else None, foot=P0 - 0.31); fs = side("s1", (EX1 - 4.665, YS), (WX0, YS), [q - 4.665 for q in SM[1:]], lambda k, i: south(k, i + 1))

# ---- Along the roofs: a parapet of brick under a pale coping, open where a stair arrives.
def parapet(tag, p, q, z1=TOP, gaps=(), wall=BRICK, build="brick", z0=RF):
    f = Facade(kit, f"par.{tag}", p, q); L = f.length; cuts_ = [0] + [g for a in gaps for g in a] + [L]
    for j in range(0, len(cuts_), 2):
        a, c = cuts_[j], cuts_[j + 1]; n = max(1, round((c - a) / 4.4))
        for i in range(n):
            s0, s1 = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; pn = f.panel(f"par.{tag}.{j}.{i}", s0, s1, z0, z1, build, 0.3, 4); pn.props["kind"] = pn.kind = "parapet"; m = f.mesh(pn)
            for o, y in ((1, 0), (-1, -0.3)): m.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y, wall, o)
            m.box((s0 - (0.05 if i == 0 else 0), -0.35, z1), (s1 + (0.05 if i == n - 1 else 0), 0.06, z1 + 0.1), BAND, "" if i in (0, n - 1) else "x- x+")
            for e, o in ((s0, -1), (s1, 1)):
                if (o < 0 and i == 0) or (o > 0 and i == n - 1): m.quad((e, -0.3, z0), (e, 0, z0), (e, 0, z1), (e, -0.3, z1), wall, (o, 0, 0))
for part in ("frame", "towers", "machines", "front", "rear", "below", "annex", "yard", "places"):
    if (HERE / f"{part}.py").exists(): exec(compile((HERE / f"{part}.py").read_text(), f"{part}.py", "exec"))
def far(m): X.far(m); [m.face(c, o, n) for c, o, n in kit.sheets]; m.box((WX0, YS, RF - 0.3), (EX1, YC, RF), REDROOF, "z-"); m.box((WX1, YC, RF - 0.3), (CX1, YF, RF), REDROOF, "z-")
kit.far.append(far); kit.write()
