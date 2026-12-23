"""Centennial Hall, called CENTENNIEL in the game. python3 tools/city/heroes/quad-centennial/model.py
y points north; the Quad front is at -y. Cream stucco, one giant arch, a fan-shaped lecture theatre behind. Exterior, plus the entrance lobby."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
from halls import Hall  # noqa: E402
from roofs import downpipes, giant_arch  # noqa: E402

CREAM, TRIM, BASE = "stucco#e3d6bb@0.3", "stucco#ece1c9@0.25", "stucco#cdbf9f@0.45"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; L = [4.1, 8.2, 12.2, 16.2]; ROOF = 20.1; LOW = [-4.6, -0.4, 3.8, 7.8]
win = dict(w=1.9, h=1.7, sill=1.1, cols=2, rows=2, deep=0.2, trim=TRIM, ring=0.14); rib = dict(w=2.4, h=0.8, sill=2.6, cols=3, rows=1, deep=0.18, trim=TRIM, ring=0.1)
def style(e, k, i, n, s0, s1): return None if n < 2 else {**rib} if k == 0 else {**win, "blind": 0.4 if (i * 3 + k) % 4 == 0 else 0}
B = h.block("B", [(-17.7, -36.2), (-17.7, -14.5), (33.4, -14.5), (33.4, -35.3), (-9.0, -35.3), (-9.0, -36.2)], L, ROOF, CREAM, 0.0, pitch=3.7, parapet=1.0, plinth=BASE, skip={5: 99}, coping=TRIM, style=lambda e, k, i, n, s0, s1: None if e == 1 and s0 < 34 else style(e, k, i, n, s0, s1))
giant_arch(kit, B.facades[5], "arch", 4.35, L[0], 11.2, 2.75, 21.1, 0, CREAM, apex=22.7, low=0.0, stone="stucco#d3c4a1@0.35")
M = h.block("M", [(-15.4, -14.5), (-15.4, 33.2), (15.0, 33.2), (15.0, -14.5)], LOW + [11.7, 15.6], 19.5, CREAM, -7.6, pitch=3.8, parapet=0.9, plinth=BASE, coping=TRIM, skip={3: 99, 0: 11.7 - 0.0 if False else 0}, style=lambda e, k, i, n, s0, s1: None if k < 2 and e == 2 else {**win} if 0 < i < n - 1 else None)
ring = [(-28.5, 13.7), (-15.4, 13.7), (-15.4, -14.5), (-20.8, -15.5), (-25.4, -13.0), (-29.2, -9.7), (-31.8, -6.3), (-34.1, -2.6), (-36.0, 2.3), (-36.7, 6.2), (-36.7, 9.3), (-28.5, 9.3)]
F = h.block("F", ring, [-3.4, 4.1], 11.7, CREAM, -5.0, pitch=4.2, parapet=0.5, plinth=BASE, coping=TRIM, skip={1: 99})
for f in F.facades:  # the pale band under the parapet of the theatre
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".1.")]: c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; f.mesh(p).box((c - w, 0, 11.0), (c + w, 0.07, 11.25), TRIM, "y- x- x+")
h.block("T", [(10.6, 33.2), (10.6, 37.1), (15.0, 37.1), (15.0, 33.2)], LOW + [11.7, 15.6], 22.0, CREAM, -8.0, skip={3: 99}, plinth=BASE); h.block("N", [(15.0, 18.0), (15.0, 27.0), (30.5, 27.0), (30.5, 9.0), (25.0, 9.0), (25.0, 18.0)], [-1.6, 3.8, 9.6], 15.5, CREAM, -5.0, skip={0: 99}, plinth=BASE, style=lambda e, k, i, n, s0, s1: win if k and n > 2 else None)
h.block("X", [(-9.0, -12.6), (-9.0, -8.4), (-4.0, -8.4), (-4.0, -12.6)], [19.5], 23.9, CREAM, 19.5, first=6, floors=False)
downpipes(B.facades[4], (0.4, 14.0, 28.0, 41.8), 6.2, 20.0, kit)
# Steps between low brick walls, and the lobby behind the glass.
s.pad(-17.0, -37.6, -9.8, -36.2, L[0] - 0.02, 1.6); s.steps((-13.35, -40.7, 2.6), (-13.35, -37.6, L[0] - 0.02), 7.0, 9, "brickOld#8f5b48@0.5", cheeks=BASE)
for x in (-14.9, -11.8): s.pipe_rail((x, -37.7, L[0]), (x, -40.6, 2.75), 1.5, 0.95, square=True)
b.partition("lobby.n", (-17.3, -24.5), (-3.0, -24.5), L[0], 7.9, 0, [{"at": 4.0, "wide": 1.1, "high": 2.3, "leaf": "shut"}, {"at": 9.5, "wide": 1.1, "high": 2.3, "leaf": "shut"}]); b.partition("lobby.e", (-3.0, -34.9), (-3.0, -24.5), L[0], 7.9, 0, [{"at": 5.0, "wide": 1.1, "high": 2.3, "leaf": "shut"}])
b.solid("lobby.desk", -9.0, -28.0, -6.0, -27.2, L[0], L[0] + 1.1, 0, "planks#6d4a2e@0.1", top="granite#6d665c@0.1"); [b.lamp(x, y, 7.9, circuit="centennial", candela=1500, radius=9) for x, y in ((-14.5, -31), (-8, -28))]
s.totem(-3.2, -41.0, 4.2, 0.0, "CENTENNIEL HALL", ("SOCIAL WORK", "TEACHING THEATRE")); kit.light((-13.35, -37.2, 7.6), "#ffd7a1", 500, 12, "walk")
kit.place("Centennial", "Foot of the steps", (-13.3, -41.5, 2.6)); kit.place("Centennial", "Lobby behind the arch", (-13, -30, L[0]), "one way in and out; inner doors are breakable but lead nowhere yet")
h.finish()
