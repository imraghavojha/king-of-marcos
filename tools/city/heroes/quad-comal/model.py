"""Comal. python3 tools/city/heroes/quad-comal/model.py
x points north, y west; the Quad front is at -x. White painted brick piers, broad steel windows, tile diamonds, a small porch. The shell is here, the rooms are in rooms.py and upper.py."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
sys.path.insert(1, str(HERE.parent / "quad-math"))
from halls import Hall, WHITEWALL  # noqa: E402
from inside import Looks  # noqa: E402
from panes import office_panes  # noqa: E402

WHITE, PIER, STONE, DIAMOND = "stucco#eeebe2@0.2", "brickPainted#ece7da@0.25", "stucco#e3dccb@0.25", "tileFloor#b98563@0.2"
STAIRS = False  # True cuts a well through two floors and puts stairs in: see NOTES.md
h = Hall(HERE); kit, s = h.kit, h.street; L = [0.7, 4.95, 9.2]; ROOF = 13.4
def style(e, k, i, n, s0, s1):
    if n < 4: return dict(w=1.6, h=1.9, sill=1.0, cols=2, rows=2, deep=0.2) if e not in (2,) or k else None
    if e == 0 and k == 0 and i == n // 3: return dict(w=1.9, h=2.5, door=True, cols=2, rows=2)
    return dict(w=min(4.4, s1 - s0 - 0.9), h=2.15, sill=1.0, cols=4, rows=2, deep=0.2, blind=0.45 if (i + k) % 2 else 0.3)
A = h.block("A", [(-14.5, -25.8), (-14.5, 26.4), (4.2, 26.4), (4.2, 12.5), (17.6, 12.5), (17.6, -2.0), (4.5, -2.0), (4.5, -25.8)], L, ROOF, WHITE, -3.2, pitch=5.2, thick=0.45, parapet=0.5, plinth=PIER, style=lambda e, k, i, n, s0, s1: style(e, k, i, n, s0, s1), coping=STONE)
for f in A.facades:
    if f.length < 9: continue
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".") and "base" not in p.name and p.kind == "wall"]:
        k = int(p.name.split(".")[2]); c = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; w = p.props["size"][0] / 2; m = f.mesh(p); z0, z1 = L[k], (L + [ROOF])[k + 1]
        for u, v in ((c - w, c - w + 0.32), (c + w - 0.32, c + w)): m.box((u, 0, z0), (v, 0.09, z1 - (0.35 if k == 2 else 0)), PIER, "y- z- z+")
        if k < 2:  # diamonds on the spandrels
            for j in range(4):
                u, zz, r = c + (j - 1.5) * (w * 0.42), z1 + 0.42 - 0.55, 0.13; m.face([(u - r, 0.012, zz), (u, 0.012, zz - r), (u + r, 0.012, zz), (u, 0.012, zz + r)], DIAMOND, (0, 1, 0))
        else: m.box((c - w, 0, ROOF - 0.35), (c + w, 0.16, ROOF - 0.12), STONE, "y- x- x+")
        if k == 0: m.box((c - w, 0, z0 + 0.72), (c + w, 0.11, z0 + 0.86), STONE, "y- x- x+")
# Porch on the Quad front, two white columns under a flat entablature with the name; the same on the west end.
def porch(name, c, face, z, wide=3.8, deep=1.7):
    d, side = face, (-face[1], face[0]); at = lambda u, v: (c[0] + d[0] * v + side[0] * u, c[1] + d[1] * v + side[1] * u); posts = []
    for i, u in enumerate((-wide / 2 + 0.3, wide / 2 - 0.3)):
        q = at(u, deep - 0.3); p = kit.panel(f"{name}.col{i}", "column", "concrete", (*q, z + 1.45), 0, 0, (0.4, 2.9, 0.4), 0); posts.append(p.name); p.mesh((*q, z)).lathe([(0.24, 0), (0.24, 0.12), (0.18, 0.18), (0.155, 2.55), (0.2, 2.65), (0.25, 2.75), (0.25, 2.9)], (0, 0, 0), WHITE, 14)
    a, e = at(-wide / 2, 0), at(wide / 2, deep); r = (min(a[0], e[0]), min(a[1], e[1]), max(a[0], e[0]), max(a[1], e[1])); p = kit.slab(f"{name}.roof", *r, z + 3.75, 0.85, "slab", 1, STONE, WHITE, kind="roof", edge=WHITE, inside=False, supports=",".join(posts)); m = p.mesh((0, 0, 0))
    m.box((r[0] - 0.14, r[1] - 0.14, z + 3.6), (r[2] + 0.14, r[3] + 0.14, z + 3.75), STONE); q = at(0, deep + 0.006); m.text("COMAL", (*q, z + 3.12), 0.26, "paint#4a4a4c@0.1", 0.01, fit=wide, font="serif", right=(-side[0], -side[1], 0))
    s.pad(*r, z, 1.2)
    f0, f1 = at(0, deep + 0.95), at(0, deep); s.steps((*f0, z - 0.62), (*f1, z), wide, 4)
porch("south", (-14.5, -7.8), (-1, 0), L[0]); porch("west", (-5.7, 26.4), (0, 1), L[0])
s.totem(-19.5, 21.0, 0.0, math.pi / 2, "COMAL", ("PHILOSOPHY",)); kit.place("Comal", "Quad porch", (-17.6, -7.8, 0.1), "exterior only")
exec(compile((HERE / "rooms.py").read_text(), str(HERE / "rooms.py"), "exec"))
h.finish(); print(f"  {office_panes(HERE / 'model.glb')} panes with blinds or nothing")
