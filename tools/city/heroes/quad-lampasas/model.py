"""Lampasas. python3 tools/city/heroes/quad-lampasas/model.py
y points south, downhill. Brown stucco, clay tile, arches at the plaza and big windows between white columns above. This file is the shell; rooms.py fills it, and cuts what cut.json names."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "quad-kit"), str(HERE.parent / "old-main")]
from halls import Hall, gable_wall  # noqa: E402
from rooms import rooms  # noqa: E402
from roofs import ridge_roof  # noqa: E402

STUCCO, TRIM = "stucco#a68463@0.35", "stucco#d8ccb4@0.3"
h = Hall(HERE); kit, s = h.kit, h.street; L = [-2.0, 1.6, 5.2, 9.3]; EAVE = 13.0
arch = dict(w=2.5, h=3.0, round=True, cols=2, rows=3, deep=0.4, trim="brickTan#b08e63@0.35", ring=0.32, proud=0.03, sill=0.0); big = dict(w=2.7, h=2.6, sill=0.75, cols=3, rows=3, deep=0.35); small = dict(w=1.3, h=1.7, sill=1.0, cols=2, rows=2, deep=0.2)
def style(e, k, i, n, s0, s1):
    if e == 2: return arch if k == 2 else {**big} if k == 3 else None  # the plaza front
    if e in (1, 3) and k >= 2: return ({**arch, "w": 2.2} if k == 2 and i in (1, 3) else {**big, "w": 2.2} if k == 3 else None) if 0 < i < n - 1 else None
    return {**small} if k and 0 < i < n - 1 else None
A = h.block("A", [(-8.5, 5.0), (17.6, 5.0), (17.6, -15.0), (-8.5, -15.0)], L, EAVE, STUCCO, -6.0, pitch=3.6, thick=0.5, parapet=0.02, coping=None, rooftop=None, plinth="stucco#97785a@0.45", style=lambda e, k, i, n, s0, s1: style({0: 0, 1: 1, 2: 2, 3: 3}[e], k, i, n, s0, s1), band=(0.08, 0.3, TRIM))
ridge_roof(kit, "roof", -9.2, 18.3, -15.0, 5.0, 0, 0, EAVE, EAVE + 1.4, -2.0, 16.8, 5, over=0.9)
for f, at in ((A.facades[3], 13.0), (A.facades[1], 7.0)): gable_wall(kit, f, f"gable{f.name}", 0, f.length, EAVE + 0.05, 16.6, 5, STUCCO, at=at, coping=None)
for f in (A.facades[2],):  # white columns between the upper windows
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".3.") and p.kind == "wall"]:
        c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; m = f.mesh(p)
        m.lathe([(0.24, 0), (0.24, 0.12), (0.18, 0.18), (0.16, 2.3), (0.22, 2.42), (0.26, 2.6)], (c - w + 0.02, 0.10, L[3] + 0.75), TRIM, 10); m.box((c - w, 0, L[3] + 0.6), (c + w, 0.34, L[3] + 0.75), TRIM, "y-")
        for j in range(4): u = c - w + (j + 0.5) * w / 2; m.box((u - 0.06, 0, EAVE - 0.28), (u + 0.06, 0.8, EAVE - 0.1), "planks#4f382a@0.3", "y-")
h.block("B", [(-15.9, -5.1), (-15.9, 4.5), (-18.0, 4.5), (-18.0, 11.3), (-2.2, 11.3), (-2.2, 5.0), (-8.5, 5.0), (-8.5, -5.1)], [-2.0, 1.6, 5.2], 9.0, STUCCO, -6.0, pitch=3.6, skip={5: 99, 6: 99}, plinth="stucco#97785a@0.45", style=lambda e, k, i, n, s0, s1: small if e in (0, 3) and k and 0 < i < n - 1 or n < 4 and k == 2 and i else None)
h.block("C", [(4.6, 5.0), (4.6, 15.0), (8.3, 15.0), (8.3, 5.0)], [-2.0, 1.6, 5.2], 10.0, STUCCO, -6.0, skip={3: 99}, plinth=STUCCO, style=lambda e, k, i, n, s0, s1: dict(small, w=1.0) if k and e != 1 and i == 1 else None)
s.totem(-10.0, -18.0, 5.2, 0.0, "LAMPASAS", ("BUILDING",)); kit.place("Lampasas", "Plaza side, under the arches", (4, -16.5, 5.3), "exterior only")
rooms(h)
h.finish()
