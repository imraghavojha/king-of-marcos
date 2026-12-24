"""The two white wings. West: theory, the piano laboratory, a lounge; the collection of old instruments and four studios above. East: the office, the
score library; the marching band's uniforms, drums and flags above."""
from base import *
import band
import front
import halls
import rooms as R
from rooms import sub

Z1, Z2 = U - 0.3, WING - 0.3
STAIR = dict(tread="granite#9c978c@0.2", side="paint#6e6a62@0.2"); IRON = {"top": OAKW, "bars": "paint#3a332c@0.1", "steel": True}
halls.switchback(h, "stair.w", -18.05, -30.85, G, U, 0, (-1, 0), **STAIR); halls.switchback(h, "stair.e", 19.05, -30.85, G, U, 0, (1, 0), **STAIR)
for tag, x0, x1 in (("w", -22.7, -18.0), ("e", 19.0, 23.7)): b.rail(f"stair.{tag}.r", (x0, -29.18), (x1, -29.18), U, 2, 1.0, IRON); x = x0 if tag == "w" else x1; b.rail(f"stair.{tag}.q", (x, -32.45), (x, -29.25), U, 2, 1.0, IRON)
for x in (-16.2, 17.2):
    for y in (-6, -12, -18, -24, -30.5): b.lamp(x, y, Z1, 0.3, 1.2, "wings", 620, 7); b.lamp(x, y, Z2, 0.3, 1.2, "wings", 620, 7)

# ---- West, ground floor.
P("ww.c", (-17.5, -28.9), (-17.5, -3.05), G, Z1, 0, [D(3.4), dict(at=6.2, wide=2.6, high=2.4, leaf=None), D(15.2), D(24.4)], thick=0.16); P("ww.a", (-29.8, -12.0), (-17.58, -12.0), G, Z1, 0, [], thick=0.16); P("ww.b", (-29.8, -21.0), (-17.58, -21.0), G, Z1, 0, [D(2.0)], thick=0.16)
STAVE = lambda q, w, z: [q.box((-w / 2, -0.03, z + i * 0.09), (w / 2, -0.02, z + i * 0.09 + 0.012), PAPER, "y+ x- x+") for i in range(5)]
b.classroom("theory", -29.7, -11.8, -17.7, -3.2, G, 1, "x-", rows=5, wide=7, circuit="wings", ceiling=Z1, aisle=1.4)
q = prop(-29.76, -7.5, G, math.pi / 2)  # a board with printed staves instead of the plain one, on the pier between the windows
R.board(prop(-29.6, -7.5, G, math.pi / 2), 5.2, 1.4, 0.9, True); q = prop(-29.62, -7.5, G, math.pi / 2); [STAVE(q, 4.8, z) for z in (1.05, 1.55)]; [q.box((u, -0.035, 1.05 + 0.045 * k), (u + 0.09, -0.021, 1.05 + 0.045 * k + 0.07), PAPER, "y+") for u, k in ((-2.0, 1), (-1.5, 3), (-1.0, 5), (-0.5, 4), (0.0, 6), (0.5, 3), (1.0, 2), (1.5, 0))]; R.solid(h, "theory.piano", -28.8, -4.0, G, 1.56, 0.66, 1.25, 1, lambda q: band.upright(q, "planks#5a3a24@0.1", False), 0.0); frames(b, [(-24.0, -11.92, G, (0, 1)), (-20.4, -11.92, G, (0, 1))], 21); b.clock(-17.58, -10.6, G, (-1, 0), 2.6)
def keyboard(q):
    q.box((-0.7, -0.28, 0.68), (0.7, 0.28, 0.72), OAKW); [q.box((u, -0.26, 0), (u + 0.04, 0.26, 0.68), DARK, "z- z+") for u in (-0.68, 0.64)]; q.box((-0.66, -0.16, 0.72), (0.66, 0.2, 0.82), "paint#26282c@0.1", "z-"); q.quad((-0.62, -0.165, 0.822), (0.62, -0.165, 0.822), (0.62, -0.02, 0.822), (-0.62, -0.02, 0.822), "paint#ece7d8@0.05", (0, 0, 1)); [q.quad((-0.6 + i * 0.041, -0.1, 0.826), (-0.578 + i * 0.041, -0.1, 0.826), (-0.578 + i * 0.041, -0.02, 0.826), (-0.6 + i * 0.041, -0.02, 0.826), DARK, (0, 0, 1)) for i in range(30) if i % 7 not in (2, 6)]; q.quad((-0.3, 0.14, 0.83), (0.3, 0.14, 0.83), (0.3, 0.22, 1.08), (-0.3, 0.22, 1.08), "paint#33363b@0.1", (0, -1, 0.3)); q.ring((0.5, 0.05, 0.86), 0.08, 0.014, DARK, sides=8, tube=3)
for r_ in range(3):
    for i in range(5): x, y = -27.9 + i * 2.05, -19.6 + r_ * 2.3; solid(f"lab.{r_}.{i}", x, y, G, 1.4, 0.56, 0.85, 1, keyboard, turn=math.pi); R.stool(prop(x + 0.1 * ((i * 3 + r_) % 3 - 1), y + 0.75, G), 0.5) if (i + r_ * 2) % 6 else None
R.office(h, "lab.teacher", -18.9, -19.0, G, 0.0, 1, 4, guest=False, cabinet=False); R.board(prop(-23.6, -20.92, G, math.pi), 3.0, 1.2, 0.95, False, ("HEADPHONES ON",)); frames(b, [(-27.4, -12.08, G, (0, -1)), (-23.6, -12.08, G, (0, -1)), (-19.6, -12.08, G, (0, -1))], 23)
for x in (-27.0, -22.0):
    for y in (-14.4, -18.4): b.lamp(x, y, Z1, 0.6, 1.2, "wings", 1000, 7.5)
# Lounge: sofas, a table of chess, machines, the wall where bands look for a bass player.
R.solid(h, "lounge.a", -28.9, -24.0, G, 2.6, 0.84, 0.8, 1, lambda q: R.sofa(q, 2.6, "canvas#8a5a3a@0.25"), math.pi / 2); R.solid(h, "lounge.b", -26.4, -21.7, G, 2.2, 0.84, 0.8, 1, lambda q: R.sofa(q, 2.2, "canvas#4a5a60@0.25")); R.low_table(prop(-26.8, -24.0, G, math.pi / 2), 1.2, 0.7); R.papers(prop(-26.8, -24.2, G), 0, 0, 0.4, 3, 5); R.mug(prop(-26.6, -23.7, G), 0, 0, 0.4)
R.solid(h, "lounge.cold", -18.2, -21.6, G, 0.92, 0.8, 1.83, 1, lambda q: R.vending(q), 0.0, build="metalSheet"); R.solid(h, "lounge.snack", -19.3, -21.6, G, 0.92, 0.8, 1.83, 1, lambda q: R.vending(q, tone="paint#35566b@0.2", snacks=True), 0.0, build="metalSheet"); b.cork(-22.4, -21.08, G, (0, -1), 3.0, 1.2, 131); plaque(b, -22.4, -21.08, G, (0, -1), ("BASS PLAYER WANTED",), 1.6, 0.18, "paint#c9a24a@0.1", DARK, 0.1, 2.35)
for i, (x, y) in enumerate(((-21.6, -25.6), (-27.4, -29.4), (-24.6, -30.4))):
    solid(f"lounge.table{i}", x, y, G, 1.0, 1.0, 0.74, 1, lambda q: (q.box((-0.5, -0.5, 0.7), (0.5, 0.5, 0.74), OAKW), q.lathe([(0.28, 0), (0.05, 0.05), (0.05, 0.7)], DARK, sides=9), R.papers(q, 0.1, 0.1, 0.74, 2, i) if i else [q.quad((-0.24 + (k % 8) * 0.06, -0.24 + (k // 8) * 0.06, 0.742), (-0.18 + (k % 8) * 0.06, -0.24 + (k // 8) * 0.06, 0.742), (-0.18 + (k % 8) * 0.06, -0.18 + (k // 8) * 0.06, 0.742), (-0.24 + (k % 8) * 0.06, -0.18 + (k // 8) * 0.06, 0.742), "paint#3a2a1e@0.1" if (k + k // 8) % 2 else PAPER, (0, 0, 1)) for k in range(64)])); [b.chair(x + 0.85 * math.sin(a), y + 0.85 * math.cos(a), G, -a, seat="paint#b08a3e@0.2") for a in ((0.2, 3.3) if i else (1.5, -1.6))]
for x, y in ((-27, -24), (-21.4, -25), (-26.4, -30.4)): b.lamp(x, y, Z1, 0.6, 1.2, "wings", 820, 7)
b.waste(-20.4, -21.5, G); R.solid(h, "lounge.plant", -29.3, -28.0, G, 0.5, 0.5, 0.5, 1, lambda q: front.plant(q, 0.26, 1.2, 31))
for i, y in enumerate((-9.0, -15.0, -20.4)): solid(f"wc.bench{i}", -17.15, y, G, 2.0, 0.5, 0.52, 1, lambda q: front.bench_(q, 2.0), turn=-math.pi / 2)
b.cork(-17.42, -27.0, G, (1, 0), 2.0, 1.1, 133); extinguisher(b, -17.42, -11.4, G, (1, 0))

# ---- West, upstairs: the collection, open to the corridor, and four studios behind it.
P("wu.c", (-17.5, -12.0), (-17.5, -2.65), U, Z2, 2, [D(4.4)], thick=0.16); P("wu.a", (-29.8, -12.0), (-17.42, -12.0), U, Z2, 2, [], thick=0.16); P("wu.s", (-22.7, -28.9), (-22.7, -12.08), U, Z2, 2, [D(1.2 + 4.2 * i, "shut" if i == 2 else "open", swing=1) for i in range(4)], thick=0.16)
for i in range(1, 5): P(f"wu.d{i}", (-29.8, -12.0 - 4.2 * i), (-22.78, -12.0 - 4.2 * i), U, Z2, 2, [], thick=0.14)
for i in range(4):
    y = -28.8 + 4.2 * i + 2.1; kind = i % 4
    if i != 2: R.office(h, f"studio.{i}", -28.6, y - 0.3, U, -math.pi / 2 + math.pi, 3, 40 + i, guest=False)
    if kind == 0: R.solid(h, f"studio.{i}.p", -25.0, y - 0.5, U, 1.54, 2.76, 1.0, 3, lambda q: band.grand(q, 0.02), math.pi / 2); band.piano_bench(prop(-23.45, y - 0.5, U, math.pi / 2))
    elif kind == 1: band.viol(prop(-25.6, y, U, 0.6, -0.2), pin=0.15); b.chair(-25.6, y + 0.8, U, 0.2); band.music_stand(prop(-25.4, y - 0.8, U, math.pi), 1.05, 2); b.shelf(f"studio.{i}.s", -26.6, y + 1.65, -23.8, y + 1.95, U, 2.0, 3, WALNUT, face=(0, -1), seed=55)
    elif kind == 3: R.solid(h, f"studio.{i}.p", -25.4, y + 1.6, U, 1.56, 0.66, 1.25, 3, band.upright); band.piano_bench(prop(-25.4, y + 0.85, U)); band.music_stand(prop(-24.0, y - 0.6, U, 1.4), 1.2, 1); R.flowerpot(prop(-29.4, y + 1.6, U, 0, 0, 0.0), 0.16, 0.6, i)
    b.lamp(-26.2, y, Z2, 0.6, 1.2, "wings", 760, 6); frames(b, [(-26.4, -12.0 - 4.2 * (3 - i) - (0.08 if i == 3 else 0.07), U, (0, -1))], 30 + i); plaque(b, -22.62, -28.9 + 1.2 + 4.2 * i + 0.75, U, (1, 0), (f"2{11 + i}",), 0.2, 0.14, size=0.08)
hung = (front.brass_case, front.viol_case, front.drum_case)
def old_harp(q): (band.viol(sub(q, -0.4, 0.05, 0.78), 0.5, 0.08, "planks#5e2f1a@0.05", pin=0.02), q.box((0.1, -0.15, 0.76), (0.6, 0.15, 0.9), "planks#7a5a34@0.2"), [q.tube((0.16 + k * 0.08, 0.0, 0.9), (0.16 + k * 0.08, 0.0, 1.2 + 0.05 * k), 0.018, "planks#8a5a2c@0.1", 6) for k in range(6)])
for i, (x, y, a) in enumerate(((-20.2, -14.2, 0.0), (-20.2, -18.0, math.pi), (-20.2, -21.8, 0.0), (-20.2, -25.6, math.pi))): solid(f"collection.{i}", x, y, U, 1.8, 0.6, 2.02, 3, lambda q, i=i: front.showcase(q, 1.8, (old_harp, *hung)[i]), turn=a + math.pi / 2); lamp_light(x + (0.6 if a else -0.6), y, U + 1.8, "collection", 60, 2.4)
R.solid(h, "collection.harp", -21.6, -27.7, U, 0.6, 1.1, 1.8, 3, lambda q: band.harp(q, "planks#7a5a34@0.2"), 0.6); plaque(b, -20.2, -12.08, U, (0, -1), ("THE COLLECTION",), 2.6, 0.3, "paint#4a3d2e@0.15", CREAMY, 0.17, 2.3); frames(b, [(-21.6, -12.08, U, (0, -1)), (-18.6, -12.08, U, (0, -1))], 41); solid("collection.bench", -18.4, -20.0, U, 2.2, 0.5, 0.52, 3, front.bench_, turn=math.pi / 2)
b.classroom("w201", -29.7, -11.8, -17.7, -3.2, U, 3, "x-", rows=3, wide=6, circuit="wings", ceiling=Z2, seat="paint#4a6a58@0.2")
def xylo(q): q.box((-0.45, -0.16, 0.5), (0.45, 0.16, 0.6), OAKW); [q.box((-0.42 + i * 0.075, -0.15 + 0.005 * i, 0.6), (-0.36 + i * 0.075, 0.15 - 0.005 * i, 0.615), ("paint#a8322a@0.1", "paint#c9812a@0.1", "paint#c9a24a@0.1", "paint#5f8a4a@0.1", "paint#3f6f8a@0.1", "paint#5a4a8a@0.1")[i % 6], "z-") for i in range(12)]; R.legs(q, 0.9, 0.32, 0.5, 0.035, OAKW)
for i in range(6): solid(f"orff.{i}", -19.0 if i % 2 else -20.3, -10.6 + (i // 2) * 1.5, U, 0.9, 0.34, 0.62, 3, xylo, turn=math.pi / 2)
for i in range(4): band.drum(prop(-18.4, -5.0 + i * 0.6, U), 0.18, 0.42 + 0.05 * (i % 2), 0, ("paint#a8322a@0.1", "paint#3f6f8a@0.1")[i % 2], lugs=0)
frames(b, [(-26.0, -11.92, U, (0, 1)), (-21.0, -11.92, U, (0, 1))], 45)

# ---- East, ground floor: the office behind its counter, then the library of scores.
P("we.c", (18.5, -28.9), (18.5, -3.05), G, Z1, 0, [D(3.2), dict(at=9.0, wide=3.0, high=2.4, leaf=None), D(23.6, wide=1.6)], thick=0.16); P("we.a", (18.58, -12.0), (30.7, -12.0), G, Z1, 0, [D(10.6)], thick=0.16); P("we.b", (18.58, -29.0), (30.7, -29.0), G, Z1, 0, [D(10.0)], thick=0.16)
def ledge(q): q.box((-1.6, -0.3, 0), (1.6, 0.3, 1.0), WALNUT, "z-"); q.box((-1.66, -0.38, 1.0), (1.66, 0.34, 1.05), OAKW); q.text("MUSIC OFFICE", (0, -0.305, 0.55), 0.17, BRASS, 0.006, fit=2.4); R.papers(q, -0.8, 0, 1.05, 3, 4); q.lathe([(0.05, 0), (0.055, 0.02), (0.02, 0.05), (0.0, 0.06)], BRASS, (0.5, -0.2, 1.05), 8); [q.box((0.8 + i * 0.24, -0.1, 1.05), (1.0 + i * 0.24, 0.15, 1.1 + 0.04 * (i % 2)), (PAPER, "paint#c9a86a@0.1", "paint#7f9a92@0.1")[i], "z-") for i in range(3)]
solid("office.counter", 21.0, -5.2, G, 3.2, 0.7, 1.05, 1, ledge, turn=-math.pi / 2); [b.chair(19.0, y, G, math.pi / 2, seat="canvas#4a5a60@0.2") for y in (-9.0, -9.7, -10.4)]
for i, (x, y, t) in enumerate(((23.6, -5.0, math.pi / 2), (28.6, -5.2, -math.pi / 2), (23.8, -9.8, 0.0), (28.4, -9.8, 0.0))): R.office(h, f"office.{i}", x, y, G, t, 1, 20 + i, guest=i > 1, cabinet=i != 1)
def pigeon(q):  # letter boxes, one for each teacher
    q.box((-1.5, -0.18, 0.7), (1.5, 0.18, 2.1), WALNUT)
    for i in range(12):
        for k in range(5): u, z = -1.46 + i * 0.244, 0.74 + k * 0.27; q.quad((u, -0.182, z), (u + 0.22, -0.182, z), (u + 0.22, -0.182, z + 0.24), (u, -0.182, z + 0.24), "paint#2c221a@0.2", (0, -1, 0)); q.quad((u + 0.01, -0.184, z + 0.005), (u + 0.2, -0.184, z + 0.005), (u + 0.2, -0.184, z + 0.03 + 0.03 * ((i * 5 + k * 3) % 5)), (u + 0.01, -0.184, z + 0.03 + 0.03 * ((i * 5 + k * 3) % 5)), PAPER if (i + k) % 4 else "paint#c9a86a@0.1", (0, -1, 0)) if (i * 7 + k) % 6 else None
solid("office.pigeon", 21.4, -11.7, G, 3.0, 0.36, 2.1, 1, pigeon, turn=math.pi); b.clock(26.4, -11.92, G, (0, 1), 2.6); frames(b, [(24.0, -11.92, G, (0, 1))], 51); b.cork(18.58, -7.5, G, (1, 0), 2.0, 1.1, 141); R.flowerpot(prop(30.2, -7.6, G), 0.2, 0.9, 6)
for x in (21.6, 27.6):
    for y in (-5.4, -9.4): b.lamp(x, y, Z1, 0.6, 1.2, "wings", 900, 7.5)
for i in range(5): b.shelf(f"score.{i}", 21.0 + i * 1.9, -21.4, 21.4 + i * 1.9, -14.0, G, 2.1, 1, WALNUT, face=(1 if i % 2 else -1, 0), seed=151 + i)
b.shelf("score.wall", 23.0, -28.9, 27.6, -28.6, G, 2.1, 1, WALNUT, face=(0, 1), seed=160)
def listening(q):
    q.box((-0.8, -0.35, 0.7), (0.8, 0.35, 0.74), OAKW); q.box((-0.8, 0.31, 0.0), (0.8, 0.35, 1.35), WALNUT, "z-"); [q.box((s_ * 0.8 - 0.02, -0.35, 0), (s_ * 0.8 + 0.02, 0.35, 1.35), WALNUT, "z-") for s_ in (-1, 1)]; q.box((-0.45, -0.1, 0.74), (0.05, 0.25, 0.86), "paint#33363b@0.1", "z-"); q.lathe([(0.0, 0.868), (0.15, 0.868)], RUBBER, (-0.22, 0.08, 0), 14); q.lathe([(0.0, 0.87), (0.05, 0.87)], "paint#a8322a@0.1", (-0.22, 0.08, 0), 9); q.beam((0.0, 0.2, 0.89), (-0.12, 0.05, 0.88), 0.012, 0.01, STEEL); q.ring((0.4, 0.0, 0.76), 0.08, 0.016, DARK, sides=9, tube=3); [q.box((0.2 + i * 0.012, 0.12, 0.74), (0.208 + i * 0.012, 0.3, 1.04), ("paint#7a2b2a@0.1", "paint#c9a24a@0.1", "paint#35566b@0.1", PAPER)[i % 4], "z- y+") for i in range(14)]
for i in range(4): x = 21.4 + i * 2.5; solid(f"listen.{i}", x, -24.2, G, 1.64, 0.72, 1.35, 1, listening, turn=math.pi); b.chair(x - 0.1, -23.3, G, 0.2 * (i % 2), seat="canvas#8a5a3a@0.2")
b.table(24.2, -26.6, G, 3.0, 1.1); [b.chair(24.2 + u, -26.6 + v, G, t, seat="canvas#8a5a3a@0.2") for u, v, t in ((-0.9, 0.85, 0), (0.7, 0.85, 0.1), (-0.6, -0.85, 3.1), (0.9, -0.85, 3.3))]; R.papers(prop(23.6, -26.6, G), 0, 0, 0.74, 3, 17); R.papers(prop(24.9, -26.5, G), 0, 0, 0.74, 3, 18)
R.office(h, "score.desk", 29.8, -26.0, G, math.pi / 2, 1, 22, guest=False, cabinet=False)
for x in (21.6, 27.6):
    for y in (-14.6, -19.0, -24.0, -27.4): b.lamp(x, y, Z1, 0.6, 1.2, "wings", 760, 6.5)
frames(b, [(18.58, -14.6, G, (1, 0)), (18.58, -24.4, G, (1, 0)), (20.4, -12.08, G, (0, -1)), (26.6, -12.08, G, (0, -1))], 55); b.cork(18.42, -12.0, G, (-1, 0), 2.4, 1.1, 143); b.poster(18.42, -26.6, G, (-1, 0), ("SCORES", "AND SOUND"), ()); [solid(f"we.bench{i}", 18.15, y, G, 2.0, 0.5, 0.52, 1, lambda q: front.bench_(q, 2.0), turn=math.pi / 2) for i, y in enumerate((-15.4, -22.6))]
for i in range(3): R.solid(h, f"we.rack{i}", 25.4 + i * 1.7, -32.2, G, 1.6, 0.5, 2.0, 1, lambda q: R.rack(q, 1.6, 0.5, 2.0, 4, 70 + i), math.pi, build="metalSheet")
crate(prop(29.8, -30.2, G, 0.2), 0.9, 0.7, 0.6); carton(prop(28.4, -30.0, G, -0.2), 0.5, 0.4, 0.35, True); b.lamp(27.4, -30.6, Z1, 0.6, 1.2, "wings", 760, 6.5)

# ---- East, upstairs: uniforms on their rails, hats in rows, drums and flags.
P("wx.c", (18.5, -28.9), (18.5, -2.65), U, Z2, 2, [D(5.0, wide=1.6), D(17.8, wide=1.6), D(23.4)], thick=0.16); P("wx.a", (18.58, -16.0), (30.7, -16.0), U, Z2, 2, [D(6.0, wide=1.6)], thick=0.16); P("wx.b", (18.58, -29.0), (30.7, -29.0), U, Z2, 2, [], thick=0.16)
CLOTH = ("canvas#5a1820@0.2", "canvas#5a1820@0.25", "canvas#d3b25a@0.2", "canvas#5a1820@0.2", "canvas#e6dfcc@0.2")
def garments(q):
    for u in (-1.6, 1.6): q.beam((u, -0.3, 0.05), (u, 0.3, 0.05), 0.05, 0.04, STEEL); q.tube((u, 0, 0.05), (u, 0, 1.75), 0.018, STEEL, 6)
    q.tube((-1.6, 0, 1.75), (1.6, 0, 1.75), 0.018, STEEL, 6)
    for i in range(24):
        u = -1.5 + i * 0.13; t = 0.82 + 0.03 * (i % 3); c = "canvas#5a1820@0.2" if i % 9 else "canvas#2c2b30@0.2"; q.tube((u, 0, 1.76), (u, 0, 1.66), 0.004, STEEL, 3, caps=False)
        for o in (-1, 1): q.face([(u + 0.035 * o, -0.27, 1.0), (u + 0.035 * o, 0.27, 1.0), (u + 0.03 * o, 0.25, 1.55), (u + 0.01 * o, 0.05, 1.66), (u + 0.01 * o, -0.05, 1.66), (u + 0.03 * o, -0.25, 1.55)], c, (o, 0, 0.1))
        q.quad((u - 0.035, -0.27, 1.0), (u + 0.035, -0.27, 1.0), (u + 0.03, -0.25, 1.55), (u - 0.03, -0.25, 1.55), "canvas#d3b25a@0.2", (0, -1, 0)); q.quad((u - 0.035, 0.27, 1.0), (u + 0.035, 0.27, 1.0), (u + 0.03, 0.25, 1.55), (u - 0.03, 0.25, 1.55), c, (0, 1, 0)); q.quad((u - 0.02, -0.12, 1.66 - t - 0.3), (u - 0.02, 0.12, 1.66 - t - 0.3), (u - 0.02, 0.12, 1.0), (u - 0.02, -0.12, 1.0), "canvas#23222a@0.2", (-1, 0, 0)); q.quad((u + 0.02, -0.12, 1.66 - t - 0.3), (u + 0.02, 0.12, 1.66 - t - 0.3), (u + 0.02, 0.12, 1.0), (u + 0.02, -0.12, 1.0), "canvas#23222a@0.2", (1, 0, 0))
for i in range(4): solid(f"uniform.{i}", 22.6 + (i % 2) * 4.4, -7.4 - (i // 2) * 3.6, U, 3.3, 0.6, 1.78, 3, garments, turn=0.0, build="railing")
def shako(q): q.lathe([(0.1, 0), (0.115, 0.19), (0.0, 0.2)], "canvas#5a1820@0.15", sides=9); q.lathe([(0.105, 0.0), (0.108, 0.035)], "canvas#d3b25a@0.1", sides=9); q.face([(0.1 * math.cos(a), -0.1 * abs(math.sin(a)) - (0.05 if 0 < k < 3 else 0), 0.005) for k, a in enumerate((0.3, 1.1, 2.0, 2.85))], RUBBER, (0, 0, 1)); q.tube((0, -0.1, 0.12), (0, -0.09, 0.33), 0.022, "canvas#e6dfcc@0.1", 5, 0.03)
R.solid(h, "uniform.hats", 29.0, -15.65, U, 3.2, 0.45, 2.2, 3, lambda q: R.rack(q, 3.2, 0.45, 2.2, 4, 5, lambda s_, w, d, room, k: [shako(sub(s_, -w / 2 + 0.2 + j * 0.42, 0)) for j in range(8) if (j * 5 + k * 3) % 8] if k in (1, 2, 3) else [carton(sub(s_, -w / 2 + 0.4 + j * 0.8, 0), 0.6, 0.38, 0.36, tape=False) for j in range(4)] if k == 0 else None), math.pi, build="metalSheet")
def ironing(q): q.box((-0.7, -0.18, 0.85), (0.6, 0.18, 0.88), "canvas#b9b19c@0.2"); q.beam((-0.4, -0.2, 0.02), (0.4, 0.0, 0.85), 0.03, 0.03, STEEL); q.beam((0.4, -0.2, 0.02), (-0.4, 0.0, 0.85), 0.03, 0.03, STEEL); q.box((0.2, -0.06, 0.9), (0.42, 0.06, 0.98), "paint#35566b@0.1")
solid("uniform.iron", 20.6, -4.4, U, 1.4, 0.4, 0.98, 3, ironing, turn=0.3); R.mirror(prop(26.0, -3.02, U), 1.6, 1.8, 0.3); b.lamp(22.4, -6.0, Z2, 0.6, 1.2, "wings", 900, 7); b.lamp(27.4, -6.0, Z2, 0.6, 1.2, "wings", 900, 7); b.lamp(22.4, -12.4, Z2, 0.6, 1.2, "wings", 900, 7); b.lamp(27.4, -12.4, Z2, 0.6, 1.2, "wings", 900, 7)
R.solid(h, "march.rack", 30.35, -21.0, U, 6.0, 0.6, 2.0, 3, lambda q: R.rack(q, 6.0, 0.6, 2.0, 3, 6, lambda s_, w, d, room, k: [band.drum(sub(s_, -w / 2 + 0.45 + j * 0.85, 0), 0.24, 0.3, 0.02, ("paint#5a1820@0.1", "paint#e6dfcc@0.1")[(j + k) % 2], lugs=0) for j in range(7) if (j * 3 + k) % 5] if k < 3 else None), -math.pi / 2, build="metalSheet")
for i in range(4): R.solid(h, f"march.bass{i}", 21.0 + i * 1.25, -27.8, U, 0.5, 0.95, 0.96, 3, lambda q: band.drum(q, 0.46 - 0.04 * i, 0.4, 0.03, "paint#5a1820@0.1", axis="x"), math.pi / 2)
def sousa(q): q.ring((0, 0, 0.62), 0.42, 0.045, "paint#e6dfcc@0.1", (0, 1, 0), 14, 6); q.ring((0.02, -0.06, 0.62), 0.3, 0.02, BRASS, (0, 1, 0), 12, 4); q.tube((-0.36, 0, 0.8), (-0.3, -0.02, 1.25), 0.05, "paint#e6dfcc@0.1", 7, 0.1, caps=False); q.tube((-0.3, -0.02, 1.25), (-0.26, -0.18, 1.42), 0.1, "paint#e6dfcc@0.1", 12, 0.33, caps=False); q.tube((-0.26, -0.18, 1.42), (-0.3, -0.02, 1.25), 0.32, BRASS, 12, 0.09, caps=False)
for i in range(4): R.solid(h, f"march.sousa{i}", 20.2 + i * 1.5, -17.0, U, 1.1, 0.5, 1.6, 3, sousa, math.pi + 0.1 * (i % 2), build="metalSheet")
def flags(q):
    q.box((-0.5, -0.3, 0), (0.5, 0.3, 0.5), "planks#75573a@0.35", "z-"); d = Dice(8)
    for i in range(9): x, y = -0.4 + (i % 5) * 0.2, -0.12 + 0.24 * (i // 5); t = d(1.9, 2.6); q.tube((x, y, 0.4), (x * 1.3, y * 1.3, t), 0.012, STEEL, 5); q.sheet([(x * 1.28, y * 1.28, t - 0.05), (x * 1.28 + 0.09, y * 1.28 + 0.03, t - 0.2), (x * 1.18 + 0.07, y * 1.18 + 0.02, t - 0.95), (x * 1.15, y * 1.15, t - 1.0)], CLOTH[i % 5], (0.3, -1, 0))
R.solid(h, "march.flags", 27.6, -27.9, U, 1.0, 0.6, 1.2, 3, flags); b.table(24.6, -22.4, U, 2.6, 1.2, 0.8); [band.trumpet(prop(23.8 + 0.8 * i, -22.4, U, 0.3 * i, 0, 0.8)) for i in range(2)]; R.board(prop(18.6, -21.0, U, math.pi / 2), 2.8, 1.2, 0.95, False, ("STEP OFF ON LEFT",)); q = prop(18.58, -21.0, U, math.pi / 2); [q.box((-1.2 + 0.2 * (i % 12), -0.024, 1.1 + 0.16 * (i // 12)), (-1.16 + 0.2 * (i % 12), -0.021, 1.14 + 0.16 * (i // 12)), "paint#a8322a@0.1" if i % 5 else DARK, "y+") for i in range(36)]
for x in (22.0, 27.4):
    for y in (-18.8, -25.0): b.lamp(x, y, Z2, 0.6, 1.2, "wings", 900, 7.5)
frames(b, [(18.42, -8.4, U, (-1, 0)), (18.42, -14.4, U, (-1, 0)), (18.42, -21.0, U, (-1, 0)), (24.0, -28.92, U, (0, 1)), (21.0, -16.08, U, (0, -1))], 61); exit_sign(b, -16.2, -31.4, Z1); exit_sign(b, 17.2, -31.4, Z1)
