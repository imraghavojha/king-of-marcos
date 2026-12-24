"""Centennial Hall. python3 tools/city/heroes/quad-centennial/model.py
y points north; the Quad front is at -y. Tan brick, broad dark blue windows and a deep cornice, with the fan-shaped teaching theatre
behind. The LBJ-circle panorama shows this front; the arched street view in the reference folder is Flowers. Exterior, plus a lobby."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-evans")]
from halls import Hall  # noqa: E402
from roofs import downpipes  # noqa: E402
import stock  # noqa: E402  (furniture for the three old buildings, in quad-evans)

CREAM, TRIM, BASE = "brickTan#cdb39f@0.3", "stucco#dbcab5@0.25", "brickTan#bba491@0.45"; BLUE = "glass#5f7fb5"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; L = [4.1, 8.2, 12.2, 16.2]; ROOF = 20.1; LOW = [-4.6, -0.4, 3.8, 7.8]
win = dict(w=2.3, h=2.25, sill=0.95, cols=2, rows=2, deep=0.24, shelf=TRIM, pane=BLUE, frame="paint#2f4163@0.1"); rib = dict(win)
def style(e, k, i, n, s0, s1): return None if n < 2 else {**rib} if k == 0 else {**win}
B = h.block("B", [(-17.7, -36.2), (-17.7, -14.5), (33.4, -14.5), (33.4, -35.3), (-9.0, -35.3), (-9.0, -36.2)], L, ROOF, CREAM, 0.0, pitch=4.35, parapet=1.0, plinth=BASE, coping=TRIM, style=lambda e, k, i, n, s0, s1: dict(w=3.0, h=2.9, door=True, cols=3, rows=2, open=True, trim=TRIM, ring=0.3, proud=0.12) if e == 5 and k == 0 and i == 0 else dict(win, w=3.0, cols=3) if e == 5 and i == 0 else None if e == 1 and s0 < 34 else style(e, k, i, n, s0, s1))
for f in B.facades:  # deep cornice under the parapet
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".3.") and p.kind == "wall"]:
        c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; m = f.mesh(p)
        m.sweep([(0, 19.5), (0.12, 19.55), (0.12, 19.9), (0.45, 20.25), (0.55, 20.3), (0.55, 20.6), (0, 20.75)], c - w, c + w, TRIM)
M = h.block("M", [(-15.4, -14.5), (-15.4, 33.2), (15.0, 33.2), (15.0, -14.5)], LOW + [11.7, 15.6], 19.5, CREAM, -7.6, pitch=3.8, parapet=0.9, plinth=BASE, coping=TRIM, skip={3: 99, 0: 0}, style=lambda e, k, i, n, s0, s1: None if k < 2 and e == 2 else {**win} if 0 < i < n - 1 else None)
ring = [(-28.5, 13.7), (-15.4, 13.7), (-15.4, -14.5), (-20.8, -15.5), (-25.4, -13.0), (-29.2, -9.7), (-31.8, -6.3), (-34.1, -2.6), (-36.0, 2.3), (-36.7, 6.2), (-36.7, 9.3), (-28.5, 9.3)]
F = h.block("F", ring, [-3.4, 4.1], 11.7, CREAM, -5.0, pitch=4.2, parapet=0.5, plinth=BASE, coping=TRIM, skip={1: 99})
for f in F.facades:  # the pale band under the parapet of the theatre
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".1.")]: c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; f.mesh(p).box((c - w, 0, 11.0), (c + w, 0.07, 11.25), TRIM, "y- x- x+")
h.block("T", [(10.6, 33.2), (10.6, 37.1), (15.0, 37.1), (15.0, 33.2)], LOW + [11.7, 15.6], 22.0, CREAM, -8.0, skip={3: 99}, plinth=BASE); h.block("N", [(15.0, 18.0), (15.0, 27.0), (30.5, 27.0), (30.5, 9.0), (25.0, 9.0), (25.0, 18.0)], [-1.6, 3.8, 9.6], 15.5, CREAM, -5.0, skip={0: 99}, plinth=BASE, style=lambda e, k, i, n, s0, s1: win if k and n > 2 else None)
h.block("X", [(-9.0, -12.6), (-9.0, -8.4), (-4.0, -8.4), (-4.0, -12.6)], [19.5], 23.9, CREAM, 19.5, first=7, floors=False)
downpipes(B.facades[4], (0.4, 14.0, 28.0, 41.8), 6.2, 20.0, kit)
# Steps between low brick walls, and the lobby behind the glass.
s.pad(-17.0, -37.6, -9.8, -36.2, L[0] - 0.02, 1.6); s.steps((-13.35, -40.7, 2.6), (-13.35, -37.6, L[0] - 0.02), 7.0, 9, "concrete#a89c88@0.5", cheeks=BASE)
for x in (-14.9, -11.8): s.pipe_rail((x, -37.7, L[0]), (x, -40.6, 2.75), 1.5, 0.95, square=True)
b.partition("lobby.n", (-17.3, -24.5), (-3.0, -24.5), L[0], 7.9, 0, [{"at": 4.0, "wide": 1.1, "high": 2.3, "leaf": "shut"}, {"at": 9.5, "wide": 1.1, "high": 2.3, "leaf": "shut"}]); b.partition("lobby.e", (-3.0, -34.9), (-3.0, -24.5), L[0], 7.9, 0, [{"at": 5.0, "wide": 1.1, "high": 2.3, "leaf": "shut"}])
b.solid("lobby.desk", -9.0, -28.0, -6.0, -27.2, L[0], L[0] + 1.1, 0, "planks#6d4a2e@0.1", top="granite#6d665c@0.1"); [b.lamp(x, y, 7.9, circuit="centennial", candela=1500, radius=9) for x, y in ((-14.5, -31), (-8, -28))]
s.totem(-3.2, -41.0, 4.2, 0.0, "CENTENNIAL HALL", ("SOCIAL WORK", "TEACHING THEATRE")); kit.light((-13.35, -37.2, 7.6), "#ffd7a1", 1700, 14, "walk")
kit.place("Centennial", "Foot of the steps", (-13.3, -41.5, 2.6)); kit.place("Centennial", "Lobby behind the arch", (-13, -30, L[0]), "one way in and out; inner doors are breakable but lead nowhere yet")
# Everything above keeps its number and its place (../quad-evans/places.test.ts). What the rooms are is in rooms.py, and it only adds.
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
stock.finish(h, blinds=BLUE)
