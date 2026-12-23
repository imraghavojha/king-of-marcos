"""Trauth-Huffman Hall, called TRAUTH-HOFFMAN in the game, with the great arch over the way to town.
python3 tools/city/heroes/quad-trauth-huffman/model.py
y points south, toward town. Limestone and tan brick over a dark red brick storey, tiled roofs, an open lantern tower. Exterior and passage only."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
from halls import Hall, gable_wall, tiled  # noqa: E402
from kit import Facade  # noqa: E402
from roofs import giant_arch, ridge_roof  # noqa: E402

TAN, STONE, RED, TRIM, WOOD = "brickTan#c4ae8c@0.25", "ashlar#d8c6a3@0.3", "brickRed#6e382f@0.3", "stucco#ddd0b2@0.3", "planks#4a2f24@0.3"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; Z, G = 0.6, [5.4, 10.0, 14.8]; EAVE = 19.6
two = dict(w=2.2, h=2.3, sill=0.9, cols=2, rows=2, deep=0.2, shelf=TRIM, frame="paint#2c3a35@0.1"); shop = dict(w=2.6, h=3.2, sill=0.3, cols=3, rows=2, deep=0.3, frame="paint#2c3a35@0.1", trim=TRIM, ring=0.14)
def style(low):
    def pick(e, k, i, n, s0, s1):
        if n < 2: return None
        if k <= low: return {**shop, "wall": RED} if i % 2 == 0 or n < 5 else dict(shop, w=1.3, cols=1, wall=RED)
        return {**two, "w": (2.4, 1.1, 2.4)[i % 3], "cols": (2, 1, 2)[i % 3], "blind": 0.35 if (i + k * 2) % 5 == 0 else 0}
    return pick
W = h.block("W", [(26.5, -23.4), (26.5, 13.5), (54.5, 13.5), (54.5, -23.4)], [Z, *G], EAVE + 0.5, [RED, TAN, TAN, TAN], -0.6, pitch=3.7, parapet=0.02, coping=None, rooftop=None, plinth=RED, band=(0.09, 0.32, TRIM), style=style(0))
E = h.block("E", [(-55.9, -13.3), (-55.9, 14.0), (10.2, 14.0), (10.2, -13.3)], [-4.4, Z, *G], EAVE, [RED, RED, TAN, TAN, TAN], -5.6, pitch=3.7, parapet=0.02, coping=None, rooftop=None, plinth=RED, band=(0.09, 0.32, TRIM), style=lambda e, k, i, n, s0, s1: None if k == 0 and s0 < 40 and e == 3 or k == 0 and e == 1 and s0 > 28 else style(1)(e, k, i, n, s0, s1))
for f in (*W.facades, *E.facades): 
    pass
tiled(kit, "roof.Wa", [(25.7, -24.2, EAVE + 0.2), (25.7, 14.3, EAVE + 0.2), (40.6, 14.3, 25.3), (40.6, -24.2, 25.3)], 6, step=(4.6, 4.2)); tiled(kit, "roof.Wb", [(55.3, -24.2, EAVE + 0.2), (55.3, 14.3, EAVE + 0.2), (40.6, 14.3, 25.3), (40.6, -24.2, 25.3)], 6, step=(4.6, 4.2))
for f in (W.facades[1], W.facades[3]): gable_wall(kit, f, f"gable{f.name}", 0, 28.0, EAVE + 0.55, 25.1, 5, TAN, at=14.1 if f is W.facades[1] else 13.9, coping=None)
ridge_roof(kit, "roof.E", -56.5, 10.4, -13.3, 14.0, 0, 0, EAVE, EAVE, 0.3, 23.5, 6, over=0.8, step=(4.6, 4.0)); gable_wall(kit, E.facades[0], "gableE", 0, 27.3, EAVE + 0.05, 23.3, 6, TAN, at=13.6, coping=None); gable_wall(kit, E.facades[2], "gableW", 0, 27.3, EAVE + 0.05, 23.3, 6, TAN, at=13.7, coping=None)
# The arch: five stepped rings, motto cut in the outer one, coffered vault, two storeys above.
C, HALF, SPRING, TOP = 8.1, 4.5, 6.9, 12.2
fS, fN = Facade(kit, "aS", (10.3, 11.6), (26.5, 11.6)), Facade(kit, "aN", (26.5, -0.1), (10.3, -0.1))
for f, z in ((fS, -0.15), (fN, 0.65)):
    giant_arch(kit, f, f.name, C, z, SPRING, HALF, TOP, 0, STONE, rings=5, low=-1.4, doors=False, stone=TRIM, glass=False)
    for tag, u in (("l", C - HALF - 0.35), ("r", C + HALF + 0.35)):
        m = f.mesh(next(p for p in kit.panels if p.name == f"{f.name}.{tag}1")); m.box((u - 0.75, 0, SPRING - 0.55), (u + 0.75, 0.28, SPRING - 0.25), TRIM, "y-"); m.box((u - 0.85, 0, SPRING - 0.25), (u + 0.85, 0.36, SPRING), TRIM, "y-")
head = next(p for p in kit.panels if p.name == "aS.head"); m = fS.mesh(head); words = "AUCTORITAS GRAVITAS HUMANITAS VARITAS"; R = HALF + 0.72
for i, ch in enumerate(words):
    a = math.pi - (0.32 + (math.pi - 0.64) * (i + 0.5) / len(words)); m.text(ch, (C + R * math.cos(a), 0.012, SPRING + R * math.sin(a)), 0.33, "paint#8d7d5f@0.2", 0.004, right=(math.sin(a), 0, -math.cos(a)), up=(math.cos(a), 0, math.sin(a)))
ring = [(18.4 + HALF * math.cos(math.pi - math.pi * i / 16), SPRING + HALF * math.sin(math.pi * i / 16)) for i in range(17)]
for j in range(3):
    y0, y1 = 0.6 + j * 3.43, 0.6 + (j + 1) * 3.43; p = kit.slab(f"vault.{j}", 13.4, y0, 23.4, y1, TOP, 0.4, "slab", 2, None, None, inside=False, supports=f"side0.{j}.1,side1.{j}.1"); m = p.mesh((0, 0, 0))
    for q, r in zip(ring, ring[1:]): m.quad((q[0], y0, q[1]), (r[0], y0, r[1]), (r[0], y1, r[1]), (q[0], y1, q[1]), STONE, (18.4 - q[0], 0, SPRING - q[1] - 0.1))
    inner = [(18.4 + (x - 18.4) * 0.93, SPRING + (z - SPRING) * 0.93) for x, z in ring]
    for q, r, u, v in zip(ring, ring[1:], inner[1:], inner):  # ribs
        for yy, n in ((y0 + 1.3, -1), (y0 + 2.1, 1)): m.quad((q[0], yy, q[1]), (r[0], yy, r[1]), (u[0], yy, u[1]), (v[0], yy, v[1]), TRIM, (0, n, 0))
        m.quad((v[0], y0 + 1.3, v[1]), (u[0], y0 + 1.3, u[1]), (u[0], y0 + 2.1, u[1]), (v[0], y0 + 2.1, v[1]), TRIM, (18.4 - v[0], 0, SPRING - v[1] - 0.1))
    kit.light((18.4, (y0 + y1) / 2, 8.6), "#ffdcae", 420, 12, "arch")
    for k, x in enumerate((13.9, 22.9)):
        for t, (a, c) in enumerate(((-1.4, 5.0), (5.0, SPRING + 0.9))):
            q = kit.panel(f"side{k}.{j}.{t}", "wall", "limestone", (x + (-0.2 if k == 0 else 0.2), (y0 + y1) / 2, (a + c) / 2), math.pi / 2, 0, (y1 - y0, c - a, 0.4), t); n = 1 if k == 0 else -1; q.mesh((0, 0, 0)) if False else None
            m2 = q.mesh((x, 0, 0)); m2.upright([(y0, max(a, -1.0)), (y1, max(a, -1.0)), (y1, min(c, SPRING)), (y0, min(c, SPRING))], 0, STONE if t else RED, -n); m2.box((y0 + 1.3, min(0, -n * 0.3), max(a, -1.0)), (y0 + 2.1, max(0, -n * 0.3), min(c, SPRING)), TRIM, "z-")
kit.slab("walk.0", 13.9, -0.8, 22.9, 5.7, 0.62 - 0.3, 0.5, "slab", 0, "brickRed#8c5443@0.4", None, inside=False) if False else None
U = h.block("U", [(10.3, -0.1), (10.3, 11.6), (26.5, 11.6), (26.5, -0.1)], [TOP, 15.7], 19.2, STONE, TOP, first=3, pitch=3.2, thick=0.6, parapet=0.4, skip={0: 99, 2: 99}, coping=TRIM, style=lambda e, k, i, n, s0, s1: {**two, "w": 1.9 if 0 < i < n - 1 else 1.0, "cols": 2 if 0 < i < n - 1 else 1, "sill": 0.8, "h": 2.0} if n > 2 else None)
# Tower with an open lantern.
T = h.block("T", [(1.0, 7.0), (1.0, 14.9), (8.0, 14.9), (8.0, 7.0)], [Z, *G, EAVE, 23.6], 26.2, [RED, STONE, STONE, STONE, STONE, STONE], -1.8, pitch=3.5, parapet=0.02, coping=None, rooftop="membrane#9d8d78@0.4", plinth=RED, skip={0: EAVE, 2: 1e-3 if False else 0.0, 3: EAVE}, floors=False, style=lambda e, k, i, n, s0, s1: dict(w=1.4, h=2.6, sill=0.7, cols=2, rows=3, deep=0.2, trim=TRIM) if e == 1 and k else None)
posts = []
for x in (1.35, 3.35, 5.65, 7.65):
    for y in (7.35, 9.5, 12.4, 14.55):
        if x in (3.35, 5.65) and y in (9.5, 12.4): continue
        p = kit.panel(f"lantern.{x}.{y}", "column", "concrete", (x, y, 27.6), 0, 0, (0.5, 2.8, 0.5), 7); posts.append(p.name); p.mesh((0, 0, 0)).box((x - 0.25, y - 0.25, 26.2), (x + 0.25, y + 0.25, 29.0), STONE)
for k, c in enumerate(((0.2, 6.2, 8.8, 6.2), (0.2, 15.7, 8.8, 15.7), (0.2, 6.2, 0.2, 15.7), (8.8, 6.2, 8.8, 15.7))): tiled(kit, f"cap.{k}", [(c[0], c[1], 28.95), (c[2], c[3], 28.95), (4.5, 10.95, 30.7)], 8, step=(9, 9), supports=None) if False else kit.slope(f"cap.{k}", [(c[0], c[1], 28.95), (c[2], c[3], 28.95), (4.5, 10.95, 30.7)], "trussTile", 8, "clayTile#b0623f@0.35", step=(9, 9), thickness=0.18)
# Brown timber canopies on stone posts beside the way to the arch, and the name.
for k, x in ((0, 10.2), (1, 26.5)):
    d = 1 if k == 0 else -1; ps = []
    for y in (-3.2, -7.4, -11.6):
        p = kit.panel(f"perg{k}.{y}", "column", "concrete", (x + d * 2.9, y, 2.3), 0, 0, (0.5, 3.8, 0.5), 0); ps.append(p.name); m = p.mesh((x + d * 2.9, y, 0)); m.box((-0.45, -0.45, 0.2), (0.45, 0.45, 1.7), TRIM, "z-"); m.box((-0.2, -0.2, 1.7), (0.2, 0.2, 4.2), STONE)
    p = kit.slab(f"perg{k}.top", min(x, x + d * 3.6), -13.0, max(x, x + d * 3.6), -0.6, 4.55, 0.35, "woodFloor", 1, None, None, kind="roof", inside=False, supports=",".join(ps)); m = p.mesh((0, 0, 0))
    for j in range(32): y = -12.9 + j * 0.39; m.box((min(x, x + d * 3.6), y, 4.42), (max(x, x + d * 3.6), y + 0.09, 4.6), WOOD)
    for u in (0.3, 2.9): m.box((x + d * u - 0.1, -13.0, 4.18), (x + d * u + 0.1, -0.6, 4.42), WOOD)
f = W.facades[0]; q = min((p for p in kit.panels if p.name.startswith("W.e0.1.") and p.kind == "wall"), key=lambda p: abs(p.center[1] + 19.5)); m = f.mesh(q)
m.text("TRAUTH-HOFFMAN HALL", (4.6, 0.03, 6.0) if False else (4.4, 0.03, 9.35), 0.34, "steel#4a4238@0.2", 0.03, right=(1, 0, 0))
s.totem(6.0, -17.5, 1.3, 0.0, "TRAUTH-HOFFMAN", ("TESTING CENTER", "ADVISING"))
kit.place("Trauth-Huffman", "Under the arch", (18.4, 5.5, 0.2), "9 wide, 11 high; the road to town starts here"); kit.place("Trauth-Huffman", "Forecourt", (18.4, -9, 1.6), "between the timber canopies")
h.finish()
