"""Math Computer Science, called MASH in the game. Tan brick to match Derrick, flat roof. Exterior only.
python3 tools/city/heroes/quad-math/model.py"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
from halls import Hall  # noqa: E402

BRICK, PIER, BASE = "brickTan#b3977a@0.4", "brickTan#ab8f72@0.45", "concrete#a89c88@0.5"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; L = [-0.4, 3.2, 6.8, 10.4, 13.9]; ROOF = 17.5
sq = dict(w=1.1, h=1.2, sill=1.3, cols=1, rows=1, deep=0.24, shelf=BASE)
A = h.block("A", [(-14.2, -14.6), (-14.2, 13.5), (14.7, 13.5), (14.7, -14.6)], L, ROOF, BRICK, -2.6, pitch=2.2, plinth=BASE, style=lambda e, k, i, n, s0, s1: dict(w=1.9, h=2.4, door=True, cols=2, rows=1) if e == 3 and k == 0 and i == 6 else None if i % 3 == 0 or (k == 0 and e == 1) else {**sq, "blind": 0.4 if (i * 7 + k) % 6 == 0 else 0})
h.block("T", [(-16.0, 13.5), (-16.0, 17.1), (-4.2, 17.1), (-4.2, 13.5)], L, 18.0, BRICK, -2.6, skip={3: 99}, plinth=BASE); h.block("E", [(14.7, -9.7), (14.7, -1.9), (17.1, -1.9), (17.1, -9.7)], L[:3], 10.4, BRICK, -2.6, skip={0: 99}, plinth=BASE, style=lambda e, k, i, n, s0, s1: dict(w=1.9, h=2.4, door=True, cols=2, rows=1) if e == 2 and k == 0 and i == 1 else sq if e == 2 else None)
for f in A.facades:
    for q in [q for q in kit.panels if q.name.startswith(f.name + ".") and q.kind == "wall" and "opening" not in q.props and "base" not in q.name]:
        c = (q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1]; w = q.props["size"][0] / 2; z0, z1 = q.center[2] - q.props["size"][1] / 2, q.center[2] + q.props["size"][1] / 2; f.mesh(q).box((c - w + 0.12, 0, z0), (c + w - 0.12, 0.16, min(z1, ROOF - 0.35)), PIER, "y- z-" + ("" if z1 > ROOF - 0.4 else " z+"))
    for q in [q for q in kit.panels if q.name.startswith(f"{f.name}.4.") and q.kind == "wall"]: c = (q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1]; w = q.props["size"][0] / 2; f.mesh(q).box((c - w, 0, ROOF - 0.35), (c + w, 0.18, ROOF + 0.38), "stucco#cfc2aa@0.4", "y- x- x+")
s.totem(6.0, -17.0, -0.7, 0.0, "MASH COMPUTER SCIENCE"); kit.place("Math Computer Science", "South door", (0.5, -16.0, -0.5), "exterior only")
h.finish()
