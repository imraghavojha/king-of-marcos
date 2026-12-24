"""West half of the block: sixteen practice cells, chamber room, lockers, green room, workshop, the stage door; upstairs the rehearsal room and the parts library."""
from base import *
import band
import rooms as R
from rooms import sub

Z1, Z2 = U - 0.3, T - 0.3
CELL = Looks("paint#d8d2c2@0.15", None, None, "paint#6d5a44@0.12", "planks#80573a@0.1", "paint#3b332b@0.2")
YS = [0.5 + 2.9 * i for i in range(9)]
P("wb.s", (-31.25, 0.3), (-11.45, 0.3), G, Z1, 0, [gap(4.55, 1.6), D(13.2, wide=1.6), gap(18.75, 1.7)], thick=0.2)
shut = {("w", 5), ("e", 5), ("e", 3)}
P("pc.w", (-27.65, 0.4), (-27.65, 28.3), G, Z1, 0, [D(YS[i] + 0.75 - 0.4, "shut" if ("w", i) in shut else "open", 0.95, panels="half", swing=1, hinge=0) for i in range(8)], thick=0.14)
P("pc.e", (-25.75, 0.4), (-25.75, 28.3), G, Z1, 0, [D(YS[i] + 2.9 - 0.75 - 0.4, "shut" if ("e", i) in shut else "open", 0.95, panels="half", swing=-1, hinge=1) for i in range(8)], thick=0.14)
for i in range(1, 9): P(f"pc.wd{i}", (-31.25, YS[i]), (-27.72, YS[i]), G, Z1, 0, [], thick=0.14); P(f"pc.ed{i}", (-25.68, YS[i]), (-22.2, YS[i]), G, Z1, 0, [], thick=0.14)
P("mid.w", (-22.15, 0.4), (-22.15, 28.3), G, Z1, 0, [], thick=0.14)
P("bs.w", (-13.65, 0.4), (-13.65, 28.3), G, Z1, 0, [D(6.6, wide=1.5), D(10.6), D(15.2)], thick=0.2)
for n, y, doors in (("a", 8.6, []), ("b", 14.0, [D(2.0, None, 1.1)]), ("c", 20.5, [])): P(f"mid.{n}", (-22.08, y), (-13.75, y), G, Z1, 0, doors, thick=0.14)
P("nc", (-27.65, 28.35), (-13.65, 28.35), G, Z1, 0, [gap(0.95, 1.5), D(2.9, "shut", 0.9), D(10.4, wide=1.4)], thick=0.14)

class Cell:
    """A practice cell in a frame of its own: the door is at (-0.7, -1.7), the back wall at +1.7, the side walls at x = -1.38 and 1.38."""
    def __init__(self, side, i):
        self.name, self.y, self.x, self.turn = f"cell.{side}{i + 1}", YS[i] + 1.45, -29.5 if side == "w" else -23.93, math.pi / 2 if side == "w" else -math.pi / 2; self.c, self.s = math.cos(self.turn), math.sin(self.turn)
    def at(self, u, v): return self.x + u * self.c - v * self.s, self.y + u * self.s + v * self.c
    def prop(self, u, v, turn=0.0, tilt=0.0, dz=0.0): return prop(*self.at(u, v), G, self.turn + turn, tilt, dz)
    def solid(self, tag, u, v, w, d, high, fill, turn=0.0): return solid(f"{self.name}.{tag}", *self.at(u, v), G, w, d, high, 1, fill, self.turn + turn)
    def chair(self, u, v, turn=0.0, seat="paint#23262b@0.2"): b.chair(*self.at(u, v), G, self.turn + turn, seat=seat)
    def wall(self, k, u=0.0): return self.prop(*{"back": (u, 1.74), "left": (-1.36, u), "right": (1.36, u)}[k], {"back": 0.0, "left": math.pi / 2, "right": -math.pi / 2}[k])

def cell(side, i, lamp=True, glow=520):
    c = Cell(side, i); x, y = c.at(0, 0.1)
    if lamp: b.lamp(x, y, Z1, 0.6 if side == "w" else 0.6, 0.6, "practice", glow, 4.2)
    dx, dy = (-27.56, YS[i] + 1.55) if side == "w" else (-25.84, YS[i] + 1.35); plaque(b, dx, dy, G, (1 if side == "w" else -1, 0), (f"P{(i + 1) + (0 if side == 'w' else 8)}",), 0.18, 0.14, size=0.08)
    return c
quilt = lambda c, k, tone="canvas#7f8a7c@0.2": [c.wall(k).box((-1.0 + j * 0.7, -0.05, 0.75), (-0.36 + j * 0.7, 0, 2.35), tone if j % 2 else "canvas#8d8468@0.2", "y+") for j in range(3)]

c = cell("w", 0); c.solid("piano", 0.05, 1.35, 1.56, 0.66, 1.25, band.upright); band.piano_bench(c.prop(0.05, 0.62)); c.wall("back", 0.6).lathe([(0.055, 1.25), (0.05, 1.28), (0.02, 1.46), (0, 1.47)], WALNUT, (0, -0.2, 0), 4); quilt(c, "left"); c.chair(-0.95, 0.4, 0.8)
c = cell("e", 0); c.solid("one", -0.5, 1.4, 1.56, 0.66, 1.25, lambda q: band.upright(q, "planks#5a3a24@0.1")); c.solid("two", 1.05, -0.35, 1.56, 0.66, 1.25, lambda q: band.upright(q, "paint#17171a@0.05"), -math.pi / 2); band.piano_bench(c.prop(-0.5, 0.65), 0.7); band.piano_bench(c.prop(0.35, -0.35, -math.pi / 2), 0.7)
c = cell("w", 1); c.solid("harp", 0.5, 0.75, 0.6, 1.1, 1.8, band.harp, 0.5); R.stool(c.prop(0.05, -0.15), 0.5); band.music_stand(c.prop(-0.75, 0.75, 1.0), 1.1, 2); quilt(c, "right", "canvas#9a7a5a@0.2"); c.wall("left", 0.2).text("TUNE FIRST", (0, -0.006, 1.7), 0.09, DARK, fit=1.2)
c = cell("e", 1); c.chair(0.2, 0.9); band.viol(c.prop(0.15, 0.32, 0.15, -0.3), pin=0.18); band.music_stand(c.prop(0.1, -0.35, math.pi), 1.0, 2); R.mirror(c.wall("right"), 1.3, 1.7, 0.4); band.case(c.prop(-1.05, 1.35, 0.4), 0.45, 0.34, 1.32, "paint#2f4a55@0.2", PAPER, True); quilt(c, "back", "canvas#6f6a78@0.2")
c = cell("w", 2); [band.viol(c.prop(u, 1.1, t, -0.14), 1.08, 0.2, w, pin=0.12, neck=0.68) for u, t, w in ((-0.55, 0.2, "planks#6b3a1c@0.08"), (0.6, -0.15, "planks#8a4f28@0.08"))]; R.stool(c.prop(0.0, 0.05), 0.75); band.music_stand(c.prop(0.05, -0.7, math.pi), 1.3); c.wall("left", 0.5).beam((-0.5, -0.05, 1.5), (0.35, -0.05, 1.5), 0.02, 0.015, OAK)
c = cell("e", 2); band.kit_drums(c.prop(0.25, 0.35, math.pi)); [R.foam(c.wall(k), 2.6 if k == "back" else 3.0, 1.5, 0.75, "paint#3c3d42@0.2" if k != "back" else "paint#6a3a34@0.2", 0.5) for k in ("back", "left", "right")]
c = cell("w", 3)
for j, (u, z) in enumerate(((-0.9, 1.55), (0.0, 1.55), (0.9, 1.55), (-0.45, 0.95))): q = c.wall("back", u); band.horn(sub(q, 0, -0.12, z), metal=BRASS if j != 1 else "steel#b9bcbf@0.05"); q.tube((0, 0, z + 0.2), (0, -0.14, z + 0.2), 0.012, OAK, 5)
c.chair(0.35, 0.0, 0.3); band.music_stand(c.prop(0.1, -0.75, math.pi + 0.2), 1.1); R.low_table(c.prop(-0.95, 0.9, math.pi / 2), 0.8, 0.4); [c.prop(-0.95, 0.65 + k * 0.22).lathe([(0.03, 0.4), (0.075, 0.6), (0.02, 0.62)], (STEEL, "steel#9c5a38@0.15", "planks#8a5a2c@0.1")[k], sides=9) for k in range(3)]
c = cell("e", 3, True, 240); bedroll(c.prop(0.55, 0.55, 0.05), "canvas#4b5a6b@0.3", False, 4); candles(c.prop(-0.55, 0.95), 4, 0.1, 3, glow=False); c.prop(-0.75, 1.35, 0.3).box((-0.16, -0.12, 0), (0.16, 0.12, 0.3), "canvas#7a4a30@0.3"); band.case(c.prop(-1.0, 0.25, 1.4), 0.8, 0.28, 0.14); R.papers(c.prop(-0.2, -0.2), 0, 0, 0.0, 6, 9); R.mug(c.prop(-0.3, 1.3), 0, 0, 0); carton(c.prop(0.0, 1.45, 0.2), 0.3, 0.3, 0.05); quilt(c, "right", "canvas#53606a@0.2")
c = cell("w", 4); d = Dice(77)  # every sheet of a long piece, pinned round the walls
for k, wide in (("back", 2.5), ("left", 3.0), ("right", 3.0)):
    q = c.wall(k)
    for row in range(4):
        for j in range(int(wide / 0.26)):
            if d() < 0.86: a = d(-0.012, 0.012); band.page(q, -wide / 2 + 0.15 + j * 0.26, -0.006 - abs(a), 0.75 + row * 0.35 + a, staves=3, heads=0, up=(a * 2, 0, 1), tone=d.pick((PAPER, PAPER, "paint#ddd2b4@0.1")))
R.stool(c.prop(0.2, 0.2), 0.6); band.music_stand(c.prop(0.7, 0.9, -0.6), 1.2, 2); band.viol(c.prop(-0.9, 1.35, 0.4, -0.2), 0.36, 0.05, pin=0.01)
c = cell("e", 4); c.solid("marimba", 0.35, 0.45, 2.3, 0.9, 0.93, band.marimba, math.pi / 2); band.music_stand(c.prop(1.1, 0.4, -math.pi / 2), 1.2, 1); quilt(c, "back", "canvas#6d3a36@0.2")
c = cell("w", 5); c.chair(0.2, 0.85, 0.15); band.microphone(c.prop(0.05, -0.1, math.pi), 1.45, 0.35); R.desk(c.prop(1.0, 0.6, -math.pi / 2), 1.1, 0.5, seed=4, drawers=0); [R.foam(c.wall(k), 2.6, 1.5, 0.8, "paint#4a5a60@0.2", 0.5) for k in ("back", "left")]; band.guitar(c.prop(-0.85, 1.2, 0.5))
c = cell("e", 5); c.chair(0.0, 0.6); band.music_stand(c.prop(0.0, -0.15, math.pi), 1.1, 0)  # the quiet one: a chair, a stand, nothing else
c = cell("w", 6); [c.solid(f"timpani{j}", u, v, 2 * r, 2 * r, 0.84, lambda q, r=r, j=j: band.kettledrum(q, r, j == 2)) for j, (u, v, r) in enumerate(((-0.75, 0.55, 0.33), (0.0, 1.05, 0.31), (0.8, 0.6, 0.29)))]; R.stool(c.prop(0.05, 0.1), 0.7); quilt(c, "left"); quilt(c, "right")
c = cell("e", 6)
def reeds(q):
    R.desk(q, 1.3, 0.6, seed=6, screen=False, lamp=True); d = Dice(5)
    for i in range(16): u = d(-0.15, 0.4); a = d(-0.4, 0.4); q.beam((u, d(-0.2, 0.05), 0.745), (u + 0.09 * math.cos(a), 0.05 * math.sin(a) + d(-0.2, 0.05), 0.745), 0.013, 0.004, "planks#d2b36a@0.05")
    [q.tube((0.05 + i * 0.05, 0.2, 0.74), (0.05 + i * 0.05, 0.2, 0.86), 0.011, "planks#d2b36a@0.05", 6) for i in range(6)]
c.solid("desk", 0.0, 1.3, 1.3, 0.6, 0.76, reeds, 0.0); c.chair(-0.05, 0.65, math.pi); R.toolboard(c.wall("back", 0.0), 1.2, 0.5, 1.25, 8); quilt(c, "left"); band.case(c.prop(1.0, 0.2, 0.2), 0.34, 0.24, 0.12, tag=PAPER); band.case(c.prop(1.0, 0.2, 0.3, 0, 0.12), 0.3, 0.2, 0.1, "canvas#6d3a36@0.2")
c = cell("w", 7)
for k in range(3):
    x, y = c.at(-0.75 + k * 0.7, 1.25)
    for j in range(5): b.chair(x, y, G + j * 0.13, c.turn, seat="paint#23262b@0.2")
[band.music_stand(c.prop(-1.0 + 0.24 * j, 0.25 + 0.12 * (j % 2), 0.1 * j), 1.0 + 0.04 * (j % 3), 0) for j in range(6)]; crate(c.prop(0.95, 0.1, 0.1), 0.6, 0.45, 0.4)
c = cell("e", 7); band.amplifier(c.prop(-0.45, 1.4)); band.amplifier(c.prop(0.4, 1.45, -0.1), 0.65, 0.6); band.guitar(c.prop(1.0, 0.75, -0.8), "paint#7a2b2a@0.05"); band.guitar(c.prop(1.0, 0.1, -1.2), "planks#a3642c@0.05"); R.stool(c.prop(0.0, 0.3), 0.6); c.prop(0, 0).tube((-0.4, 1.2, 0.012), (0.9, 0.6, 0.012), 0.008, RUBBER, 4); [c.wall("back", -0.3 + j * 0.6).sheet([(-0.24, -0.008, 1.2), (0.24, -0.008, 1.2), (0.24, -0.008, 1.9), (-0.24, -0.008, 1.9)], ("paint#a8543f@0.1", "paint#3f5f6e@0.1")[j], (0, -1, 0)) for j in range(2)]
for i, y in enumerate((3.2, 9.0, 14.8, 20.6, 26.2)): b.lamp(-26.7, y, Z1, 0.3, 1.2, "practice", 620, 6.5)

# ---- Chamber room: a harpsichord, four chairs and stands, quilted walls.
def harpsichord(q):
    case_ = "paint#3d5a52@0.1"; lo, hi = 0.68, 0.9; ring = [(-0.46, -1.15), (0.46, -1.15), (0.46, -0.2), (0.3, 0.35), (0.0, 0.85), (-0.25, 1.15), (-0.46, 1.15)]
    for i, (a, c_) in enumerate(zip(ring, ring[1:] + ring[:1])): n = (c_[1] - a[1], a[0] - c_[0], 0); top = 0.76 if i == 0 else hi; q.quad((*a, lo), (*c_, lo), (*c_, top), (*a, top), case_, n); q.quad((*a, 0.88), (*c_, 0.88), (*c_, hi), (*a, hi), "paint#a8543f@0.1", mul(n, -1)); q.quad((a[0], a[1], lo + 0.09), (c_[0], c_[1], lo + 0.09), (c_[0], c_[1], lo + 0.105), (a[0], a[1], lo + 0.105), BRASS, n) if i else None
    q.face([(*p_, 0.87) for p_ in ring if p_[1] > -1.0] + [(-0.46, -0.9, 0.87), (0.46, -0.9, 0.87)][::-1], "planks#c9a873@0.05", (0, 0, 1)); q.face([(*p_, lo) for p_ in ring], case_, (0, 0, -1)); [q.box((-0.42, -1.12 + k * 0.1, 0.72 + k * 0.05), (0.42, -1.0 + k * 0.1, 0.745 + k * 0.05), DARK) for k in range(2)]; [q.box((-0.41 + i * 0.0265, -1.05 + k * 0.1, 0.745 + k * 0.05), (-0.4 + i * 0.0265, -1.0 + k * 0.1, 0.752 + k * 0.05), PAPER, "z-") for i in range(31) if i % 7 not in (2, 6) for k in range(2)]
    q.sheet([(-0.46, -0.85, hi), (-0.46, 1.15, hi), (-0.75, 1.15, hi + 0.85), (-0.75, -0.85, hi + 0.85)], case_, (1, 0, 0.3)); [q.beam((-0.4 + 0.045 * i, -0.8, 0.885), (-0.42 + 0.02 * i, 1.0 - 0.055 * i, 0.885), 0.004, 0.003, BRASS, caps=False) for i in range(18)]; q.box((-0.4, -0.88, 0.9), (0.4, -0.8, 0.96), WALNUT); band.page(q, 0, -0.85, 0.95, 0.42, 0.29, up=(0, 0.3, 0.95))
    [q.tube((u, v, 0), (u * 0.92, v * 0.95, lo), 0.03, WALNUT, 8, 0.045) for u, v in ((-0.38, -1.0), (0.38, -1.0), (-0.36, 0.9), (0.3, 0.1))]
solid("chamber.harpsichord", -19.2, 5.6, G, 0.95, 2.35, 0.92, 1, harpsichord, turn=-0.5); band.piano_bench(prop(-19.95, 4.1, G, -0.5), 0.6)
for i, a in enumerate((-0.9, -0.25, 0.4, 1.0)): x, y = -17.3 + 1.75 * math.sin(a), 2.2 + 1.9 * math.cos(a) * 0.9; b.chair(x, y, G, -a, seat="paint#23262b@0.2"); band.music_stand(prop(x - 0.62 * math.sin(a), y - 0.62 * math.cos(a), G, math.pi - a), 1.05, 2)
band.viol(prop(-15.6, 3.0, G, -0.9, -0.22), pin=0.15); band.viol(prop(-17.3, 4.75, G, 0.1, -0.2), 0.42, 0.06, pin=0.48, bow=False)
for x in (-21.0, -19.6, -16.2, -14.8): prop(x, 8.5, G).box((-0.55, -0.06, 0.7), (0.55, 0, 2.6), "canvas#8d8468@0.2" if x < -18 else "canvas#7f8a7c@0.2", "y+")
b.shelf("chamber.shelf", -22.05, 1.0, -21.75, 4.2, G, 1.9, 1, WALNUT, face=(1, 0), seed=41); b.clock(-13.77, 2.2, G, (-1, 0), 2.6); b.cork(-13.77, 4.2, G, (-1, 0), 1.6, 1.0, 44)
for x, y in ((-19.6, 2.6), (-16.0, 2.6), (-19.6, 6.2), (-16.0, 6.2)): b.lamp(x, y, Z1, 0.6, 1.2, "backstage", 780, 6)

# ---- Instrument lockers.
R.solid(h, "lock.a", -20.0, 13.65, G, 3.6, 0.5, 2.0, 1, lambda q: R.lockers(q, 6, 0.6, 0.5, 2.0, "paint#7d8a80@0.3", 2, 3), build="metalSheet"); R.solid(h, "lock.b", -17.6, 8.98, G, 6.4, 0.5, 2.0, 1, lambda q: R.lockers(q, 16, 0.4, 0.5, 2.0, "paint#7d8a80@0.3", 3, 5), math.pi, build="metalSheet"); R.solid(h, "lock.c", -21.75, 11.3, G, 3.6, 0.6, 2.0, 1, lambda q: R.lockers(q, 4, 0.9, 0.6, 2.0, "paint#7d8a80@0.3", 1, 9), math.pi / 2, build="metalSheet")
import front
solid("lock.bench", -18.0, 11.3, G, 2.2, 0.5, 0.52, 1, front.bench_); band.case(prop(-17.4, 11.3, G, 0.2, 0, 0.52), 0.8, 0.28, 0.14, tag=PAPER); band.case(prop(-15.2, 13.2, G, 0.1), 0.5, 0.36, 1.34, "paint#6a2f2a@0.2", PAPER, True); band.case(prop(-14.5, 13.3, G, -0.1), 0.62, 0.42, 1.75, "canvas#2c2f36@0.2", PAPER, True); b.lamp(-20, 11.3, Z1, 0.6, 1.2, "backstage", 720, 6); b.lamp(-16, 11.3, Z1, 0.6, 1.2, "backstage", 720, 6); b.poster(-13.77, 13.2, G, (-1, 0), ("LOCK", "YOUR HORN"), ("ASK ROOM 120", "FOR A NEW KEY"), low=1.1)

# ---- Green room.
R.solid(h, "green.sofa", -21.55, 17.6, G, 2.2, 0.84, 0.8, 1, lambda q: R.sofa(q, 2.2, "canvas#4f6b57@0.25"), math.pi / 2); R.solid(h, "green.sofa2", -19.9, 14.6, G, 1.6, 0.84, 0.8, 1, lambda q: R.sofa(q, 1.6, "canvas#4f6b57@0.25"), math.pi); R.low_table(prop(-20.0, 17.0, G, math.pi / 2)); R.mug(prop(-20.0, 17.1, G), 0, 0, 0.4); R.papers(prop(-20.0, 16.8, G), 0, 0, 0.4, 3, 8)
def dressing(q): q.box((-1.7, -0.3, 0.7), (1.7, 0.25, 0.76), WALNUT); [q.box((u, -0.28, 0), (u + 0.05, 0.22, 0.7), WALNUT, "z- z+") for u in (-1.68, -0.02, 1.63)]; [R.mirror(sub(q, u, 0.27), 1.2, 0.95, 0.9, True) for u in (-0.85, 0.85)]; [q.lathe([(0.025, 0), (0.025, 0.09), (0.01, 0.1), (0.0, 0.13)], ("paint#a8543f@0.1", CREAMY, "paint#3f5f6e@0.1")[i % 3], (-1.3 + i * 0.32, 0.05, 0.76), 7) for i in range(9)]
solid("green.dressing", -17.6, 20.15, G, 3.4, 0.6, 0.8, 1, dressing); [b.chair(x, 19.4, G, math.pi + t) for x, t in ((-18.5, 0.1), (-16.8, -0.3))]; R.coats(prop(-14.9, 20.42, G), 1.8, 7, 5); lamp_light(-17.6, 19.4, G + 1.8, "backstage", 260, 4)
def fridge(q): q.box((-0.3, -0.3, 0.03), (0.3, 0.3, 1.45), CREAMY); q.box((-0.3, -0.315, 1.0), (0.3, -0.3, 1.01), DARK); q.box((-0.27, -0.35, 0.6), (-0.24, -0.3, 0.95), STEEL); [q.box((-0.05 + (i % 2) * 0.14, -0.306, 0.62 + i * 0.13), (0.05 + (i % 2) * 0.14, -0.3, 0.72 + i * 0.13), ("paint#c9a24a@0.1", PAPER, "paint#a8543f@0.1")[i], "y+") for i in range(3)]
solid("green.fridge", -14.1, 17.4, G, 0.6, 0.6, 1.45, 1, fridge, turn=-math.pi / 2, build="metalSheet"); b.lamp(-19.6, 17.2, Z1, 0.6, 1.2, "backstage", 620, 6); b.lamp(-15.8, 17.2, Z1, 0.6, 1.2, "backstage", 620, 6); R.flowerpot(prop(-21.8, 19.9, G), 0.2, 0.9, 3); b.clock(-17.9, 14.1, G, (0, 1), 2.4)

# ---- The repair shop: benches, instruments hanging to dry, a piano action out of its case.
def action(q):
    R.workbench(q, 2.2, 0.85, 0.88, seed=4, vice=False); q.box((-0.8, -0.3, 0.88), (0.8, 0.2, 0.93), OAKW)
    for i in range(40): u = -0.78 + i * 0.04; q.box((u - 0.008, -0.28, 0.93), (u + 0.008, 0.1, 0.945), OAKW, "z-"); q.beam((u, 0.12, 0.93), (u, 0.05, 1.12), 0.008, 0.008, OAKW, caps=False); q.box((u - 0.009, -0.03, 1.1), (u + 0.009, 0.07, 1.15), "canvas#d9d3c4@0.1")
R.solid(h, "shop.action", -18.4, 24.2, G, 2.2, 0.85, 0.9, 1, action, math.pi / 2); R.solid(h, "shop.bench", -20.6, 20.98, G, 2.6, 0.8, 0.9, 1, lambda q: R.workbench(q, 2.6, 0.8, 0.9, seed=2), math.pi); R.toolboard(prop(-20.6, 20.58, G, math.pi), 2.4, 1.1, 1.25, 6); R.solid(h, "shop.bench2", -14.25, 25.0, G, 2.4, 0.8, 0.9, 1, lambda q: (R.workbench(q, 2.4, 0.8, 0.9, seed=9, vice=False), band.trumpet(sub(q, 0.3, -0.1, 0.9)), band.horn(sub(q, -0.6, 0.1, 1.12))), -math.pi / 2)
for i in range(5): x = -21.2 + i * 0.75; m = b.above(x, 27.2, G); m.tube((x, 27.2, 3.0), (x, 27.2, Z1), 0.004, STEEL, 3, caps=False); band.viol(prop(x, 27.2, G, 0.3 * i), 0.36 + 0.03 * (i % 2), 0.05, ("planks#c39d6c@0.05", "planks#7a4320@0.05", "planks#d8bd8c@0.05")[i % 3], pin=1.75, bow=False)
m = b.above(-19.6, 27.2, G); m.tube((-21.6, 27.2, 3.0), (-17.8, 27.2, 3.0), 0.02, STEEL, 6)
for i in range(3): band.tuba(prop(-16.9 + i * 0.75, 21.1, G, math.pi + 0.3 * i)) if i < 2 else band.drum(prop(-15.2, 21.2, G), 0.3, 0.45, shell="planks#8a5a2c@0.1")
R.stool(prop(-17.3, 24.4, G), 0.6); R.solid(h, "shop.rack", -21.85, 24.6, G, 2.4, 0.5, 2.1, 1, lambda q: R.rack(q, 2.4, 0.5, 2.1, 4, 17), math.pi / 2, build="metalSheet"); b.lamp(-19.6, 24.2, Z1, 0.6, 1.2, "backstage", 900, 7); b.lamp(-15.6, 24.2, Z1, 0.6, 1.2, "backstage", 900, 7)

# ---- Wash room, corridors behind the stage, the steps down to stage level.
for i, y in enumerate((24.6, 26.0)): toilet_x = -22.75; R.toilet(prop(toilet_x, y, G, -math.pi / 2)); P(f"wc.{i}", (-23.7, y + 0.7), (-22.25, y + 0.7), G + 0.15, G + 2.0, 0, [], thick=0.05, build="metalSheet", looks=Looks("paint#8f9a94@0.2"))
R.basin(prop(-24.9, 23.95, G, math.pi), 1, 1.0); b.lamp(-24.2, 26.0, Z1, 0.6, 0.6, "backstage", 520, 5)
b.stairs("g.step", (-13.75, 29.3, STAGE), (-15.2, 29.3, G), 1.95, 0, "tileFloor#a99f8c@0.3", "paint#8f8674@0.2", steps=5)
for x, y in ((-24.6, 29.3), (-18.4, 29.3)): b.lamp(x, y, Z1, 1.2, 0.3, "backstage", 720, 7)
for y in (4.6, 10.4, 16.0, 21.6, 27.0): b.lamp(-12.5, y, Z1, 0.3, 1.2, "backstage", 620, 6.5)
b.cork(-22.0, 28.42, G, (0, 1), 2.0, 1.1, 51); extinguisher(b, -13.52, 24.6, STAGE, (1, 0)); b.poster(-13.53, 20.0, G - 0.6, (1, 0), ("SILENCE",), ("RED LAMP ON", "CONCERT ON STAGE"), low=1.2); prop(-11.47, 22.9, STAGE).box((-0.04, -0.12, 2.05), (0.0, 0.12, 2.2), "paint#c2402c@0!0.6"); exit_sign(b, -13.9, 29.3, Z1, (0, 1))
for i, y in enumerate((23.8, 25.2, 26.6)): solid(f"back.case{i}", -13.2, y, STAGE, 1.2, 0.5, (0.7, 1.0, 0.8)[i], 1, lambda q, i=i: band.case(q, 1.2, 0.5, (0.7, 1.0, 0.8)[i], tag=PAPER), turn=math.pi / 2)

# ---- The stage door: a small house set on its corner.
X, Y = -15.5, 38.63; ring = [(-15.3, NW + 0.1), (-15.27, 33.24), (-20.61, 38.63), (-15.44, 43.66), (-10.39, 38.63), (-12.52, 36.43), (-12.52, NW + 0.1)]; AT = 3.0
annex = Walls(h, "A", WHITE, 0.35, "brick", BUFF, TRIM); kit.far.append(annex.far); tier = [(STAGE, AT + 0.3, 0, -3.0)]
from shell import FOOT
import shell
slim = dict(shell.ribbon, w=1.7, h=1.5, sill=1.0, cols=2)
annex.run("sw", (-15.27, 33.24), (-20.61, 38.63), tier, spots((0, 3.7, slim)), pitch=3.8, mitre=(-0.4, 1), top=AT); annex.run("nw", (-20.61, 38.63), (-15.44, 43.66), tier, spots((0, 3.4, dict(shell.open2, w=1.8, h=2.3))), pitch=3.6, mitre=(1, 1), top=AT); annex.run("ne", (-15.44, 43.66), (-10.39, 38.63), tier, spots((0, 3.5, dict(slim, w=2.2))), pitch=3.6, mitre=(1, 1), top=AT); annex.run("se", (-10.39, 38.63), (-12.52, 36.43), tier, pitch=3.4, mitre=(1, -0.4), top=AT); annex.run("e", (-12.52, 36.43), (-12.52, NE), tier, spots((0, 2.2, dict(slim, w=1.2))), pitch=4.6, mitre=(-0.4, 0), top=AT); walls.run("step", (-12.5, NW), (-12.5, NE), [(STAGE, U, 0, FOOT), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], pitch=3, mitre=(-1, 1), top=ROOF); annex.run("wn", (-15.3, NW), (-15.27, 33.24), tier, pitch=3, mitre=(0, -0.4), top=AT)
inner = [(-14.95, NW - 0.35), (-14.93, 33.4), (-20.1, 38.62), (-15.45, 43.17), (-10.9, 38.63), (-12.87, 36.55), (-12.87, NW - 0.35)]
for i, r_ in enumerate(cells(inner, 3.6)):
    xs, ys = [p[0] for p in r_], [p[1] for p in r_]; box = (min(xs), min(ys), max(xs), max(ys))
    if box[2] - box[0] < 0.1 or box[3] - box[1] < 0.1: continue
    p = kit.slab(f"annex.floor{i}", *box, STAGE, 0.4, "slab", 0, "tileFloor#a99f8c@0.3", None, outline=r_); b.floors.append((*box, STAGE, p))
    p = kit.slab(f"annex.roof{i}", *box, AT, 0.25, "steelDeck", 1, "membrane#b0594a@0.5", ACOU, kind="roof", outline=r_, inside=False); b.floors.append((*box, AT, p))
def booth(q):
    q.box((-1.1, -0.35, 0), (1.1, 0.3, 1.0), WALNUT, "z-"); q.box((-1.15, -0.45, 1.0), (1.15, 0.3, 1.05), OAKW); [q.box((u, -0.05, 1.05), (u + 0.05, 0.0, 2.2), WALNUT, "z-") for u in (-1.1, -0.35, 0.3, 1.05)]; q.box((-1.1, -0.06, 2.15), (1.1, 0.01, 2.3), WALNUT); q.text("STAGE DOOR", (0, -0.065, 2.18), 0.09, CREAMY, fit=1.6); q.quad((-1.05, -0.03, 1.05), (-0.35, -0.03, 1.05), (-0.35, -0.03, 2.15), (-1.05, -0.03, 2.15), "glass#b7c4c2", (0, -1, 0)); q.quad((0.35, -0.03, 1.05), (1.05, -0.03, 1.05), (1.05, -0.03, 2.15), (0.35, -0.03, 2.15), "glass#b7c4c2", (0, -1, 0))
    R.papers(q, 0.1, -0.2, 1.05, 3, 6); R.mug(q, -0.6, 0.15, 1.05); q.box((0.55, 0.05, 1.05), (0.85, 0.25, 1.2), "paint#2f3135@0.2")
solid("door.booth", -17.4, 38.4, STAGE, 2.2, 0.65, 1.05, 1, booth, turn=math.pi / 2); b.chair(-18.3, 38.5, STAGE, -math.pi / 2, seat="canvas#4a5560@0.2")
def keys(q):
    q.box((-0.6, -0.08, 1.0), (0.6, 0, 1.9), WALNUT, "y+"); q.quad((-0.56, -0.082, 1.04), (0.56, -0.082, 1.04), (0.56, -0.082, 1.86), (-0.56, -0.082, 1.86), "canvas#4f6b57@0.15", (0, -1, 0))
    for r_ in range(5):
        for k in range(9): u, z_ = -0.48 + k * 0.12, 1.75 - r_ * 0.16; q.box((u - 0.012, -0.1, z_), (u + 0.012, -0.082, z_ + 0.012), BRASS, "y+"); (q.box((u - 0.012, -0.095, z_ - 0.07), (u + 0.012, -0.088, z_), BRASS if (r_ + k) % 3 else "paint#a8543f@0.1") if (r_ * 5 + k * 3) % 7 else None)
keys(prop(-12.9, 35.4, STAGE, -math.pi / 2)); R.coats(prop(-13.0, 41.0, STAGE, -math.pi / 4), 1.6, 6, 12); front.bench_(prop(-13.6, 39.9, STAGE, -math.pi / 4), 1.6); b.lamp(-15.3, 38.8, AT - 0.25, 0.6, 1.2, "backstage", 900, 7); b.lamp(-13.9, 33.5, AT - 0.25, 0.3, 1.2, "backstage", 620, 5); b.cork(-14.93, 32.0, STAGE, (1, 0), 1.2, 1.0, 61)

frames(b, [(-22.08, 15.8, G, (1, 0)), (-22.08, 18.9, G, (1, 0)), (-15.8, 14.08, G, (0, 1)), (-13.76, 18.6, G, (-1, 0))], 3)
frames(b, [(-22.08, 6.2, G, (1, 0)), (-15.2, 0.42, G, (0, 1)), (-20.6, 0.42, G, (0, 1))], 5)
# ---- Upstairs. The tall rehearsal room: an orchestra's chairs in half rings round the conductor, screens on the walls, clouds under the roof.
P("up.s", (-31.25, 0.3), (-11.45, 0.3), U, Z2, 2, [D(5.0, wide=1.7), D(14.4, wide=1.7), gap(18.75, 1.7)], thick=0.2); P("up.e", (-13.7, 0.4), (-13.7, 28.3), U, Z2, 2, [D(9.0, wide=1.7), D(20.6)], thick=0.2); P("up.n", (-31.25, 23.7), (-13.8, 23.7), U, Z2, 2, [D(15.6)], thick=0.2); P("up.lib", (-27.75, 23.8), (-27.75, 28.3), U, Z2, 2, [], thick=0.2); P("up.nc", (-27.75, 28.35), (-13.7, 28.35), U, Z2, 2, [D(4.0, wide=1.3), D(11.6)], thick=0.14); P("up.lc", (-18.4, 23.8), (-18.4, 28.28), U, Z2, 2, [D(2.0)], thick=0.14)
for tag, a_, c_ in (("s", (-31.25, 0.3), (-13.7, 0.3)), ("e", (-13.7, 0.3), (-13.7, 23.8)), ("n", (-31.25, 23.7), (-13.7, 23.7))): P(f"tall.{tag}", a_, c_, Z2, ROOF - 0.3, 3, [], thick=0.2)
rx, ry = -22.4, 5.0; b.tiled("reh.podium", [(rx - 0.6, ry - 0.55, rx + 0.6, ry + 0.55)], U + 0.18, 0.18, "woodFloor", 3, "carpet#5a3436@0.2"); q = prop(rx, ry, U + 0.18); q.box((-0.6, -0.55, -0.18), (0.6, 0.55, 0), WALNUT, "z- z+"); band.music_stand(prop(rx, ry + 0.75, U, 0.0), 1.15, 2)
rings = ((2.9, 7), (4.35, 10), (5.85, 13), (7.35, 15), (8.85, 9)); seat = 0
for k, (r_, n) in enumerate(rings):
    for i in range(n):
        a = (i / (n - 1) - 0.5) * (2.5 if k < 4 else 1.3); x, y = rx + r_ * math.sin(a), ry + r_ * math.cos(a)
        if not (-30.8 < x < -14.3 and y < 23): continue
        seat += 1
        if (i * 7 + k * 5) % 13: b.chair(x, y, U, -a, seat="paint#23262b@0.2")
        if (k < 3 and i % 2 == 0) or (k >= 3 and i % 2): band.music_stand(prop(x - 0.7 * math.sin(a) + 0.25 * math.cos(a), y - 0.7 * math.cos(a), U, math.pi - a), 1.05, 1 if (i + k) % 3 else 0)
for i, (x, y, w) in enumerate(((-28.7, 9.0, "planks#6b3a1c@0.08"), (-29.3, 11.4, "planks#8a4f28@0.08"))): band.viol(prop(x, y, U, 1.0, -0.15), 1.08, 0.2, w, pin=0.12, neck=0.68, bow=False)
band.viol(prop(-17.6, 6.6, U, -0.9, -0.2), pin=0.15); band.viol(prop(-16.0, 9.3, U, -0.8, -0.2), pin=0.15)
R.solid(h, "reh.bass", -17.0, 20.6, U, 0.5, 0.95, 0.96, 3, lambda q: band.drum(q, 0.46, 0.46, 0.04, "paint#7a2b2a@0.1", axis="x"), 0.4); band.drum(prop(-18.6, 21.2, U), 0.18, 0.15, 0.62, STEEL, 3); band.cymbal(prop(-19.6, 21.4, U), 0.26, 1.2); band.tuba(prop(-26.2, 14.2, U, 2.4)); band.horn(prop(-21.0, 12.9, U, 0.3), 0.72)
R.solid(h, "reh.piano", -29.2, 3.0, U, 1.54, 2.76, 1.0, 3, lambda q: band.grand(q, 0.02), 0.9); R.board(prop(-22.4, 0.42, U, math.pi), 3.0, 1.3, 0.95, True, ("TUNE AT 3.00", "SCHERZO FROM BAR 41", "WATCH ME", "PLEASE"), 3)
for x in (-29.6, -24.6, -19.6, -15.4):
    for tag, y, t in (("n", 23.58, 0.0),): q = Prop(wallmesh("tall.n", x + 31.25, 9.5), 0, 0, 0); q.box((x + 31.25 - 1.1, -0.18, Z2 + 0.4), (x + 31.25 + 1.1, -0.1, 12.0), "canvas#8d8468@0.2", "y+")
    prop(x, 23.58, U).box((-1.1, -0.08, 0.6), (1.1, 0, 3.4), "canvas#8d8468@0.2" if x > -22 else "canvas#7f8a7c@0.2", "y+")
for i, (x, y) in enumerate(((-27.6, 6.0), (-22.4, 6.0), (-17.2, 6.0), (-27.6, 12.0), (-22.4, 12.0), (-17.2, 12.0), (-27.6, 18.0), (-22.4, 18.0), (-17.2, 18.0))):
    m = b.above(x, y, 9); z_ = 10.6 - 0.25 * (i // 3)
    for d_, n in ((0.0, -1), (0.06, 1)): m.grid([[(x - 2.0 + 4.0 * a / 5, y - 1.8 + 3.6 * c_, z_ + 0.25 * math.cos(a * 1.25) + d_) for a in range(6)] for c_ in (0, 1)], "paint#e6e0d0@0.1" if n < 0 else "planks#8a6a44@0.3", (0, 0, n))
    for u in (-1.6, 1.6): m.tube((x + u, y, z_ + 0.2), (x + u, y, ROOF - 0.3), 0.01, STEEL, 3, caps=False)
    m.tube((x + 2.6, y, 9.4), (x + 2.6, y, ROOF - 0.3), 0.008, STEEL, 3, caps=False); m.lathe([(0.26, 9.0), (0.2, 9.25), (0.06, 9.4)], (x + 2.6, y, 0), "paint#4d5f52@0.1", 12); m.lathe([(0.0, 9.02), (0.25, 9.01)], (x + 2.6, y, 0), "paint#fff0d2@0!0.8", 12); lamp_light(x + 2.6, y, 8.6, "upstairs", 1500, 10)

# ---- Library of parts: grey boxes on steel, a sorting table; beside it the conductor's room.
for i, x in enumerate((-26.4, -24.4, -22.4)): R.solid(h, f"parts.{i}", x, 25.4, U, 2.8, 0.5, 2.2, 3, lambda q, i=i: R.rack(q, 2.8, 0.5, 2.2, 5, 60 + i, lambda s_, w, d, room, k: [s_.box((-w / 2 + j * 0.09, -d / 2 + 0.03, 0), (-w / 2 + j * 0.09 + 0.08, d / 2 - 0.05, 0.31), ("paint#a9a695@0.2", "paint#8f9a94@0.2", "paint#b7a986@0.2")[(j * 7 + k * 3 + i) % 3], "z- y+") for j in range(int(w / 0.09)) if (j * 5 + k * 11 + i) % 17] if k < 5 else None), math.pi / 2, build="metalSheet")
b.table(-20.2, 25.6, U, 1.2, 2.4, 0.92); [R.papers(prop(-20.2, 24.8 + j * 0.42, U), -0.25 + 0.5 * (j % 2), 0, 0.92, 5, j) for j in range(5)]; b.lamp(-24.4, 26.0, Z2, 0.6, 1.2, "upstairs", 820, 6.5); b.lamp(-20.2, 26.0, Z2, 0.6, 1.2, "upstairs", 820, 6.5)
R.office(h, "maestro", -16.0, 25.8, U, math.pi, 3, 6); b.shelf("maestro.shelf", -18.3, 24.0, -18.0, 25.0, U, 2.0, 3, WALNUT, face=(1, 0), seed=71); R.mirror(prop(-15.0, 23.82, U, math.pi), 0.8, 1.6, 0.4); b.lamp(-16.0, 26.0, Z2, 0.6, 1.2, "upstairs", 820, 6.5)
for x, y in ((-24.6, 29.3), (-18.4, 29.3), (-12.6, 29.0)): b.lamp(x, y, Z2, 1.2, 0.3, "upstairs", 720, 7)
for y in (4.6, 10.6, 16.6, 22.6): b.lamp(-12.6, y, Z2, 0.3, 1.2, "upstairs", 620, 7)
b.cork(-13.58, 5.4, U, (1, 0), 2.4, 1.1, 81); b.cork(-13.58, 14.6, U, (1, 0), 2.0, 1.1, 82); b.poster(-13.58, 18.4, U, (1, 0), ("ORCHESTRA", "SEATING"), ("LISTS CHANGE", "EVERY MONDAY")); solid("up.bench", -13.2, 12.0, U, 2.2, 0.5, 0.52, 3, front.bench_, turn=math.pi / 2)
import halls
halls.switchback(h, "stair.n", -29.55, 28.3, G, U, 0, (0, -1), tread="granite#9c978c@0.2", side="paint#6e6a62@0.2"); b.rail("stair.n.r", (-27.95, 23.8), (-27.95, 28.25), U, 2, 1.0, {"top": OAKW, "bars": "paint#3a332c@0.1", "steel": True}); lamp_light(-29.5, 26.5, 7.6, "upstairs", 500, 6)
