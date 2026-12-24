"""Brazos inside: the study of the Southwest and of Texas music. Everything here is added to the building that stands; `model.py` calls it
last. All of it is guessed. Then the army (`occupied`): the king's drummers rehearse in the music room, and the archive holds what they took.
"""
import math

import pieces as P
from furnish import BRASS, HP, INK, INOX, INOX2, IRON, OLDWOOD, PAPER, PI, SCREEN_, TAU, WHITE, WOOD, WOOD2, Rooms

OAK, OAK2, SAND, SAGE, BRICKY, BLUE, CREAM, BEAM = "planks#6f4a2c@0.3", "planks#7d5634@0.3", "paint#d9c7a0@0.2", "paint#a9b294@0.2", "paint#c58a66@0.25", "paint#8fa3a6@0.2", "paint#e4d9bf@0.15", "planks#4e3422@0.35"
PLASTERY, SKIN, SKIN2, DRUM = "paint#d6cbb2@0.35", "canvas#d9c7a0@0.35", "canvas#8a4a34@0.4", "paint#7a1f2a@0.3"


def guitar(m, x, y, z, tone="planks#a5642f@0.1", s=1.0, lean=0.0):
    """Standing on its foot, looking along +y."""
    ring = lambda q: [((q * (0.19 - 0.055 * math.cos(2 * a) * 0.6 + (0.035 if math.sin(a) < 0 else -0.02))) * math.cos(a) * s + x, z + (0.24 + q * 0.25 * math.sin(a)) * s) for a in (i * TAU / 14 for i in range(14))]; R = ring(1)
    for d, o in ((0.1, 1), (0.0, -1)): m.face([(u, y + d * s, v) for u, v in R], tone, (0, o, 0))
    for (a, b), (c, e) in zip(R, R[1:] + R[:1]): m.quad((a, y, b), (c, y, e), (c, y + 0.1 * s, e), (a, y + 0.1 * s, b), "planks#5a321a@0.15", (a + c - 2 * x, 0, b + e - 2 * (z + 0.24 * s)))
    m.face([(x + 0.05 * s * math.cos(i * TAU / 10), y + 0.102 * s, z + (0.31 + 0.05 * math.sin(i * TAU / 10)) * s) for i in range(10)], "paint#1a1512@0.1", (0, 1, 0)); m.box((x - 0.025 * s, y + 0.07 * s, z + 0.4 * s), (x + 0.025 * s, y + 0.115 * s, z + 0.98 * s), "planks#33211a@0.1"); m.box((x - 0.04 * s, y + 0.06 * s, z + 0.98 * s), (x + 0.04 * s, y + 0.1 * s, z + 1.13 * s), tone)


def drum(m, x, y, z, r, h, tone=DRUM, ropes=True):
    m.tube((x, y, z), (x, y, z + h), r, tone, 14); m.tube((x, y, z + h - 0.03), (x, y, z + h + 0.012), r + 0.015, BRASS, 14); m.lathe([(r - 0.01, h + 0.013), (0.0, h + 0.014)], (x, y, z), SKIN, 14); m.tube((x, y, z), (x, y, z + 0.04), r + 0.015, BRASS, 14)
    if ropes: k = 10; [m.beam((x + (r + 0.008) * math.cos(a), y + (r + 0.008) * math.sin(a), z + 0.05), (x + (r + 0.008) * math.cos(a + PI / k * s), y + (r + 0.008) * math.sin(a + PI / k * s), z + h - 0.03), 0.012, 0.012, PAPER, caps=False) for a in (i * TAU / k for i in range(k)) for s in (-1, 1)]


def stand(m, x, y, z, turn=0.0):
    t = P.Turned(m, (x, y, z), turn); [t.beam((0, 0, 0.3), (0.22 * math.cos(k * TAU / 3), 0.22 * math.sin(k * TAU / 3), 0), 0.015, 0.015, IRON, caps=False) for k in range(3)]; t.beam((0, 0, 0.3), (0, 0, 1.05), 0.018, 0.018, IRON, caps=False); [t.face([(-0.24, 0.0, 1.0), (0.24, 0.0, 1.0), (0.24, -0.12, 1.33), (-0.24, -0.12, 1.33)], IRON, (0, o, 0.3 * o)) for o in (1, -1)]; [t.face([(u - 0.1, 0.012, 1.03), (u + 0.1, 0.012, 1.03), (u + 0.1, -0.09, 1.31), (u - 0.1, -0.09, 1.31)], PAPER, (0, 1, 0.3)) for u in (-0.105, 0.105)]


def build(h, L, U, TOP):
    R = Rooms(h, 51); crew, b = R.crew, R.b; t, low = TOP - 0.3, U - 0.3
    hall, lib, music, cor, b105, off1, west, off2, stair = (-4.1, -3.32, 1.52, 3.12, U, t), (-11.1, -15.9, 1.52, -4.1, U, t), (-10.8, 3.5, 1.52, 14.9, U, t), (1.68, -15.9, 4.12, 14.9, U, t), (4.28, -15.9, 10.9, -10.08, U, t), (4.28, -9.92, 10.9, -4.08, U, t), (4.28, -3.92, 10.9, 1.52, U, t), (4.28, 1.68, 10.9, 7.52, U, t), (4.28, 7.68, 10.9, 14.9, U, t)
    # Paint, panelling, ceilings.
    R.paint(hall, SAND, OAK, 1.25, OAK2, OAK, BEAM, panels=OAK2); R.paint(lib, SAGE, OAK, 1.0, OAK2, OAK, PLASTERY, panels=OAK2, picture=OAK); R.paint((-4.1, -4.1, 1.52, -3.48, U, t), SAGE, OAK, 1.0, OAK2, OAK, PLASTERY)
    R.paint(music, BRICKY, OAK, 1.0, OAK2, OAK, BEAM, panels=OAK2); R.paint((-4.1, 3.28, 1.52, 3.5, U, t), BRICKY, OAK, 1.0, OAK2, OAK, BEAM); R.paint(cor, CREAM, SAGE, 1.1, OAK, OAK, PLASTERY)
    for room, wall in ((b105, BLUE), (off1, SAND), (west, CREAM), (off2, SAGE), (stair, CREAM)): R.paint(room, wall, OAK if room in (off1, off2) else None, 0.9, OAK2 if room in (off1, off2) else None, OAK, PLASTERY, picture=OAK if room in (off1, off2) else None)
    R.beams(hall, 1, 4, BEAM); R.beams(music, 1, 7, BEAM, 0.22, 0.3); R.beams((-11.1, -15.9, 1.52, -3.48, U, t), 1, 7, BEAM); [R.beams(r, 0, 3, BEAM, 0.16, 0.2) for r in (off1, off2, west)]
    R.checks(-4.1, -3.32, 1.52, 3.12, U, ("tileFloor#8c4a34@0.3", "tileFloor#a86a48@0.3"), 0.45); R.checks(4.28, -3.92, 10.9, 1.52, U, ("tileFloor#8c4a34@0.3", "tileFloor#a86a48@0.3"), 0.45); R.floor(4.28, -15.9, 10.9, -10.08, U, "woodFloor#94704a@0.25")

    # ---- The hall: a map of the country they study, a saddle, the tree nobody took down.
    z = U; R.rug(-3.6, -1.0, 1.3, 0.8, z, "carpet#6d2f30@0.4", "carpet#c0a26a@0.4", "carpet#2f4a55@0.4"); R.tree(-3.35, 2.35, z, 1)
    m, at, r = b.hung(0.5, -3.31, z + 1.35, (0, 1), 1.5, 1.35, WOOD, "paint#d8c79a@0.2", 0.04); Y = (0, 1, 0)
    def land(pts, tone, d): m.face([at(u, v, d) for u, v in pts][::-1], tone, Y); m.face([at(u, v, d) for u, v in pts], tone, Y)
    land([(-0.6, 0.12), (-0.05, 0.12), (0.12, 0.45), (0.5, 0.52), (0.62, 0.82), (0.2, 0.98), (-0.3, 1.18), (-0.62, 1.0)], "paint#b98a55@0.2", 0.046); [m.beam(at(*p, 0.05), at(*q, 0.05), 0.012, 0.004, "paint#3f6b86@0.1", up=(0, 0, 1), caps=False) for p, q in (((-0.5, 0.95), (-0.2, 0.6)), ((-0.2, 0.6), (0.0, 0.3)), ((0.0, 0.3), (0.15, 0.1)), ((0.1, 1.0), (0.15, 0.7)), ((0.15, 0.7), (0.3, 0.5)))]; m.text("THE SOUTHWEST", at(0, 0.06, 0.047), 0.09, INK, 0.002, right=r, fit=1.2)
    case = next(p for p in R.kit.panels if p.name.startswith("hall.case")); m = P.Held(case, True); [m.box((-3.62 + 0.42 * i, -3.05, z + 1.0), (-3.3 + 0.42 * i, -2.75, z + 1.015), ("canvas#7c3a2c@0.3", "canvas#c9b27c@0.3", "canvas#3f5a63@0.3")[i % 3]) for i in range(5)]; [m.lathe([(0.05, 0), (0.12, 0.08), (0.08, 0.19), (0.05, 0.24), (0.065, 0.27), (0.0, 0.25)], (x, -2.9, z + 1.015), c, 10) for x, c in ((-3.45, "clayTile#a5603f@0.2"), (-2.62, "paint#d9c7a0@0.2"), (-1.8, "clayTile#7a4632@0.2"))]
    for i in range(4): m.box((-3.66 + 0.52 * i, -2.6, z + 0.12), (-3.2 + 0.52 * i, -2.585, z + 0.86), OAK2, "y-")
    m = crew.thing("saddle", 0.95, -2.35, z, 0.7, 0.5, 1.1, 1, -0.3, build="woodPost"); [m.beam((a * 0.3, c * 0.2, 0), (a * 0.25, c * 0.05, 0.75), 0.05, 0.05, OLDWOOD) for a in (-1, 1) for c in (-1, 1)]; m.tube((-0.34, 0, 0.76), (0.34, 0, 0.76), 0.1, "canvas#6a3a22@0.35", 9); m.grid([[(u, 0.24 * math.sin(a), 0.7 + 0.2 * math.cos(a) + 0.1 * (u / 0.3) ** 2) for a in (-1.7, -1.1, -0.5, 0, 0.5, 1.1, 1.7)] for u in (-0.3, -0.15, 0, 0.15, 0.3)], "canvas#7a4526@0.3", (0, 0, 1)); m.tube((0.3, 0, 0.98), (0.33, 0, 1.1), 0.03, "canvas#5a2f1a@0.3", 7)
    f = next(p for p in R.kit.panels if p.name.startswith("hall.table")); m = P.Held(f, True); R.papers(m, 0.0, 2.3, z + 0.8, R.r, 6); R.papers(m, 0.5, 2.35, z + 0.8, R.r, 9); R.lamp_table(m, 0.95, 2.35, z + 0.8); P.framed(crew, 0.7, 3.11, z + 1.5, (0, -1), 0.9, 0.65, 4, OAK2)
    P.extinguisher(crew, 1.51, 1.75, z, (-1, 0))

    # ---- The library: reading lamps, drawers with maps, a corner to listen to records in.
    R.rug(-8.4, -7.4, -4.4, -4.9, z, "carpet#4a2c2a@0.4", "carpet#b59a6a@0.4"); m = b.on(-6.4, -6.2, z); [R.lamp_table(m, x, -6.2, z + 0.74) for x in (-7.2, -5.6)]; R.papers(m, -6.4, -6.3, z + 0.74, R.r, 4); [m.box((x - 0.12, y - 0.16, z + 0.74), (x + 0.12, y + 0.16, z + 0.78), c) for x, y, c in ((-6.9, -5.85, "canvas#5a2b2b@0.35"), (-5.95, -6.5, "canvas#2e3a4c@0.35"))]
    R.stacks(1.25, -12.6, z, 1, HP, 5.4, 2.3, "records", 7, 0.42); R.desk(-3.1, -5.35, z, 1, 0.0, 1.6, OAK2, 3)
    m = crew.thing("mapcase", -9.6, -5.0, z, 1.5, 0.95, 1.0, 1, 0.0); m.box((-0.75, -0.47, 0), (0.75, 0.45, 1.0), OAK, "z-"); [(m.box((-0.71, 0.45, 0.06 + 0.115 * j), (0.71, 0.465, 0.155 + 0.115 * j), OAK2, "y-"), [m.box((u - 0.06, 0.465, 0.09 + 0.115 * j), (u + 0.06, 0.485, 0.11 + 0.115 * j), BRASS, "y-") for u in (-0.4, 0.4)]) for j in range(8)]; m.box((-0.5, -0.35, 1.0), (0.4, 0.25, 1.006), "paint#d8c79a@0.2"); m.lathe([(0.12, 0), (0.03, 0.04), (0.03, 0.1), (0.0, 0.1)], (0.55, 0, 1.0), BRASS, 9); m.lathe([(0.0, 0.1), (0.13, 0.16), (0.18, 0.28), (0.13, 0.4), (0.0, 0.46)], (0.55, 0, 1.0), "paint#5f8a98@0.2", 12)
    # Listening corner: two armchairs, a player, sleeves on the wall.
    m = crew.thing("player", -10.75, -6.85, z, 1.3, 0.5, 0.75, 1, -HP); m.box((-0.65, -0.24, 0.1), (0.65, 0.24, 0.75), WOOD2, "z-"); m.box((-0.3, -0.18, 0.75), (0.15, 0.18, 0.84), "planks#33211a@0.1"); m.tube((-0.1, 0, 0.84), (-0.1, 0, 0.848), 0.15, "paint#151515@0.05", 16); m.tube((-0.1, 0, 0.848), (-0.1, 0, 0.85), 0.05, "paint#b3271f@0.1", 10); m.beam((0.1, -0.13, 0.87), (-0.02, 0.05, 0.86), 0.012, 0.012, INOX); [m.box((0.25 + 0.012 * i, -0.16, 0.14), (0.258 + 0.012 * i, 0.16, 0.45), P.PAPER) for i in range(20)]
    P.framed(crew, -0.6, -15.89, z + 1.35, (0, 1), 0.9, 0.7, 11, OAK2)
    R.sofa(0.75, -4.55, z, 1, HP, 1.5, "canvas#6a4a2c@0.4"); P.framed(crew, 1.51, -4.7, z + 1.5, (-1, 0), 1.1, 0.8, 21, OAK2); R.plant(-10.7, -4.5, z, 1); R.sign(-2.9, -3.49, z + 2.35, (0, -1), "READING ROOM", 0.16, OAK, "paint#e4d9bf@0.1")
    for x, y in ((-9.2, -6.0), (-6.4, -6.2), (-8.1, -11.5), (-4.7, -11.5), (-1.2, -12.0), (-1.4, -6.2)): R.rays(x, y, z + 2.25, t - 0.26, "brazos1", candela=620, radius=6.5)

    # ---- The music room.
    st = z + 0.28; back = 1.49; m = b.on(0.9, 9, z)
    for k in range(20): y0 = 5.3 + 0.37 * k; m = b.on(1.2, y0, z); m.quad((back - 0.03 - 0.09 * (k % 2), y0, st), (back - 0.03 - 0.09 * ((k + 1) % 2), y0 + 0.37, st), (back - 0.03 - 0.09 * ((k + 1) % 2), y0 + 0.37, z + 2.75), (back - 0.03 - 0.09 * (k % 2), y0, z + 2.75), "canvas#5d1f2a@0.35", (-1, 0, 0))
    m = b.on(1.2, 9, z); m.beam((back - 0.1, 5.2, z + 2.77), (back - 0.1, 12.8, z + 2.77), 0.05, 0.05, BRASS)
    stage = next(p for p in R.kit.panels if p.name.startswith("music.stage")); s = P.Held(stage, True); s.face([(-2.9, 7.4, st + 0.006), (0.5, 7.4, st + 0.006), (0.5, 11.8, st + 0.006), (-2.9, 11.8, st + 0.006)], "carpet#7a3a30@0.45", (0, 0, 1)); [s.face([(-2.6 + 0.7 * i, 7.75 + 0.75 * j, st + 0.009), (-2.35 + 0.7 * i, 7.5 + 0.75 * j, st + 0.009), (-2.1 + 0.7 * i, 7.75 + 0.75 * j, st + 0.009), (-2.35 + 0.7 * i, 8.0 + 0.75 * j, st + 0.009)], ("carpet#c0a26a@0.4", "carpet#2f4a55@0.4")[(i + j) % 2], (0, 0, 1)) for i in range(4) for j in range(6)]; [s.box((-3.405, 5.2, z + 0.02 + 0.12 * k), (-3.42, 12.8, z + 0.08 + 0.12 * k), OAK, "x+") for k in range(2)]
    # The kit of drums, two amplifiers, a bass, guitars on stands, microphones, the desk of the sound man.
    x, y = 0.2, 10.6; [drum(s, x + u, y + v, st + w, r_, hh, "paint#2f5f6b@0.15", False) for u, v, w, r_, hh in ((-0.35, -0.45, 0.45, 0.17, 0.14), (0.1, 0.55, 0.12, 0.2, 0.35), (-0.45, 0.15, 0.62, 0.14, 0.2), (-0.45, -0.18, 0.62, 0.13, 0.18))]; s.tube((x - 0.55, y, st + 0.28), (x - 0.15, y, st + 0.28), 0.28, "paint#2f5f6b@0.15", 16); s.tube((x - 0.56, y, st + 0.28), (x - 0.555, y, st + 0.28), 0.26, SKIN, 16); [(s.beam((x + u, y + v, st), (x + u, y + v, st + w), 0.02, 0.02, INOX, caps=False), s.lathe([(0.2, 0), (0.03, 0.03), (0.0, 0.035)], (x + u, y + v, st + w), BRASS, 12), s.lathe([(0.0, 0.03), (0.2, -0.002)], (x + u, y + v, st + w), BRASS, 12)) for u, v, w in ((-0.4, 0.75, 1.1), (-0.3, -0.85, 1.05), (0.15, -0.75, 0.85))]; P.stool(s, x + 0.45, y, st, 0.5, 0.16, "canvas#22262b@0.3")
    for x, y, w in ((0.85, 8.4, 0.7), (0.9, 7.4, 0.55)): m = crew.thing("amp", x, y, st, w, 0.35, w * 0.9, 1, HP, build="woodDoor", supports=stage.name); m.box((-w / 2, -0.17, 0), (w / 2, 0.15, w * 0.9), SCREEN_, "z-"); m.box((-w / 2 + 0.04, 0.15, 0.05), (w / 2 - 0.04, 0.155, w * 0.9 - 0.14), "canvas#6b6252@0.3", "y-"); m.box((-w / 2 + 0.04, 0.15, w * 0.9 - 0.12), (w / 2 - 0.04, 0.16, w * 0.9 - 0.04), BRASS, "y-")
    [guitar(P.Turned(s, (x, y, st + 0.05), HP + d), 0, 0, 0, c, k) for x, y, d, c, k in ((-0.35, 8.0, 0.2, "planks#a5642f@0.1", 1.0), (-0.2, 8.7, -0.1, "paint#7a1f2a@0.05", 0.95), (0.9, 12.2, -0.4, "planks#6b3a1c@0.1", 1.65))]
    for x, y in ((-2.7, 8.2), (-2.8, 9.6), (-1.2, 11.9)): s.lathe([(0.13, 0), (0.12, 0.02), (0.012, 0.04), (0.012, 1.42), (0.0, 1.42)], (x, y, st), IRON, 8); s.beam((x, y, st + 1.4), (x - 0.16, y, st + 1.52), 0.035, 0.035, SCREEN_)
    stand(s, -1.7, 6.7, st, HP); stand(s, -2.2, 11.0, st, HP - 0.3); stand(s, -1.6, 9.2, st, HP + 0.2)
    m = crew.thing("mixer", -10.2, 13.6, z, 1.5, 0.7, 0.95, 1, -HP); m.box((-0.75, -0.35, 0), (0.75, 0.33, 0.85), SCREEN_, "z-"); m.quad((-0.72, 0.3, 0.86), (0.72, 0.3, 0.86), (0.72, -0.3, 0.98), (-0.72, -0.3, 0.98), "paint#4b5054@0.2", (0, 0.2, 1)); [m.box((-0.64 + 0.09 * i, 0.05 - 0.12 * ((i * 7) % 3) / 2, 0.905 + 0.02 * ((i * 7) % 3) / 2), (-0.6 + 0.09 * i, 0.1 - 0.12 * ((i * 7) % 3) / 2, 0.945), (WHITE, "paint#b3271f@0.1", "paint#c9a22c@0.1")[i % 3]) for i in range(15)]
    for i, (x, y, w) in enumerate(((-4.6, 4.0, 1.2), (-6.2, 3.95, 0.9), (-10.3, 4.2, 1.0))): m = crew.thing("cases", x, y, z, w, 0.45, 0.55, 1, 0.05 * i); m.box((-w / 2, -0.2, 0), (w / 2, 0.2, 0.26), "canvas#22262b@0.4", "z-"); m.box((-w / 2 + 0.1, -0.18, 0.26), (w / 2 - 0.12, 0.16, 0.5), "canvas#5a3a24@0.4", "z-"); m.box((-0.08, 0.2, 0.1), (0.08, 0.215, 0.15), BRASS)
    for y in (4.4, 13.9): [guitar(P.Turned(b.on(1.0, y, z), (1.5, y + 0.0 + 0.0, z + 1.15), HP), 0, 0.02, 0, c) for c in (("planks#b0793c@0.1",) if y < 5 else ("planks#7a4526@0.1",))]
    for y in (6.6, 9.0, 11.4): m = b.above(-3.2, y, z + 1.4); m.tube((-3.2, y, t - 0.55), (-3.0, y, t - 0.75), 0.09, SCREEN_, 9, 0.12); m.face([(-3.0 + 0.0, y + 0.1 * math.cos(-i * TAU / 9), t - 0.77 + 0.09 * math.sin(-i * TAU / 9)) for i in range(9)], "paint#ffe2b0@0!0.9", (0.6, 0, -0.7)); m.beam((-3.2, y, t - 0.55), (-3.2, y, t - 0.3), 0.03, 0.03, IRON, up=(1, 0, 0)); crew.lamp(-2.4, y, z + 2.0, "#ffcf90", 620, 6, "brazos1")
    m = b.above(-3.2, 9, z + 1.4); m.beam((-3.2, 5.6, t - 0.42), (-3.2, 12.4, t - 0.42), 0.05, 0.05, IRON)

    # ---- Corridor, class, offices, the way out to the west.
    R.rug(2.2, -15.2, 3.6, 14.2, z, "carpet#7a3a30@0.45", "carpet#c0a26a@0.4", "carpet#2f4a55@0.4")
    for i, y in enumerate((-14.3, -11.0, -6.0, -4.6, 5.0, 8.2, 11.2)): P.framed(crew, 1.69, y, z + 1.45, (1, 0), (1.0, 0.7)[i % 2], (0.7, 0.9)[i % 2], 30 + i, OAK2)
    for i, y in enumerate((-8.6, 7.0, 10.9)): P.framed(crew, 4.11, y, z + 1.45, (-1, 0), 0.8, 0.6, 40 + i, OAK2)
    for y in (-14.0, -9.0, -5.0, 4.6, 13.2): m = b.above(2.9, y, z); m.lathe([(0.0, -0.2), (0.12, -0.17), (0.17, -0.08), (0.17, 0.0)], (2.9, y, t), "paint#fff0d2@0!0.6", 12); crew.lamp(2.9, y, t - 0.5, "#ffdcaa", 480, 6.5, "brazos1")
    for y in (-12.7, 9.7): m = crew.thing("bench", 1.98, y, z, 1.4, 0.42, 0.46, 1, -HP); m.box((-0.7, -0.2, 0.4), (0.7, 0.2, 0.46), OAK2); [m.box((u - 0.04, -0.18, 0), (u + 0.04, 0.18, 0.4), OAK, "z- z+") for u in (-0.58, 0.58)]
    P.exit_sign(crew, 2.9, 14.89, z + 2.6, (0, -1)); P.extinguisher(crew, 1.69, -3.75, z, (1, 0))
    m, at, r = b.hung(4.29, -13.4, z + 1.0, (1, 0), 2.4, 1.5, OAK, "paint#cfd8cf@0.15", 0.03); [m.face([at(u, v, 0.036) for u, v in pts][::-1], c, (1, 0, 0)) for pts, c in (([(-0.9, 0.2), (0.0, 0.2), (0.3, 0.7), (0.9, 0.8), (0.7, 1.3), (-0.6, 1.3)], "paint#c9ae74@0.15"), ([(-0.3, 0.12), (0.1, 0.12), (0.45, 0.6), (0.35, 0.66)], "paint#4f86a0@0.1"))]; m.text("RIO GRANDE", at(0.0, 1.38, 0.036), 0.09, INK, 0.002, right=r, fit=1.4)
    R.stacks(10.6, -13.0, z, 1, HP, 1.8, 1.2, "records", 9, 0.4); [b.lamp(x, -11.6, t, circuit="brazos1", light=False) for x in (5.6, 9.4)]
    # P-16 initiatives: a bright, busy office. The Southwest: a professor's den.
    R.rug(5.6, -8.4, 9.8, -5.4, z, "carpet#2f4a55@0.4"); m = b.on(7.6, -7.0, z); [m.box((7.35, -7.2, z + 0.86), (7.9, -7.17, z + 1.2), SCREEN_), m.box((7.6, -7.24, z + 0.76), (7.66, -7.2, z + 1.0), SCREEN_)]; R.papers(m, 7.1, -6.95, z + 0.76, R.r, 5); R.papers(m, 8.15, -7.0, z + 0.76, R.r, 8); R.files(9.9, -9.55, z, 1, 0.0, 3, open_=(1, 2)); R.sofa(9.95, -4.7, z, 1, PI, 1.6, "canvas#6d7a4a@0.4"); R.plant(4.75, -9.45, z, 1); b.cork(6.6, -9.91, z, (0, 1), 2.4, 1.2, 60); P.framed(crew, 7.6, -4.09, z + 1.4, (0, -1), 1.2, 0.8, 61, OAK2); R.coats(5.4, -4.09, z, (0, -1), 4, 5)
    R.rug(5.6, 3.2, 9.8, 6.4, z, "carpet#6d2f30@0.4", "carpet#c0a26a@0.4", "carpet#2f4a55@0.4"); m = b.on(7.6, 4.6, z); R.lamp_table(m, 8.1, 4.5, z + 0.76); R.papers(m, 7.0, 4.6, z + 0.76, R.r, 12); R.papers(m, 7.5, 4.55, z + 0.76, R.r, 3); R.papers(m, 7.55, 4.75, z + 0.77, R.r, 5); [R.papers(b.on(9.3, 6, z), 9.2 + 0.3 * i, 6.5 + 0.12 * (i % 2), z, R.r, 9 + 5 * i) for i in range(4)]; R.sofa(6.9, 2.15, z, 1, 0.0, 1.5, "canvas#6a3a22@0.4"); b.shelf("den.s0", 8.6, 1.7, 10.8, 2.05, z, 2.2, 1, face=(0, 1), seed=91); b.shelf("den.s1", 6.0, 7.15, 8.6, 7.5, z, 2.2, 1, face=(0, -1), seed=92)
    m = b.on(6.9, 2, z); y = 1.69  # longhorns over the sofa
    for s_ in (-1, 1): pts = [(0.08, 2.02), (0.3, 2.05), (0.6, 2.0), (0.82, 2.12), (0.92, 2.3)]; [m.tube((6.9 + s_ * a, y + 0.14, z + c), (6.9 + s_ * d, y + 0.14, z + e), 0.05 - 0.009 * i, "paint#d9ccae@0.2", 7, 0.041 - 0.009 * i, caps=False) for i, ((a, c), (d, e)) in enumerate(zip(pts, pts[1:]))]
    m.lathe([(0.03, 1.68), (0.075, 1.75), (0.11, 1.95), (0.12, 2.06), (0.0, 2.12)], (6.9, y + 0.12, z), "canvas#6b4630@0.4", 8); m.box((6.7, y, z + 1.72), (7.1, y + 0.03, z + 2.2), OAK)
    m = crew.thing("pigeonholes", 7.9, -3.7, z, 2.2, 0.35, 1.9, 1, 0.0); m.box((-1.1, -0.17, 0), (1.1, 0.12, 1.9), OAK, "z-"); [m.box((-1.05 + 0.262 * i, 0.12, 0.5 + 0.17 * j), (-0.81 + 0.262 * i, 0.124, 0.64 + 0.17 * j), "paint#2a1c14@0.2", "y-") for i in range(8) for j in range(8)]; [m.box((-1.03 + 0.262 * i, 0.1, 0.51 + 0.17 * j), (-0.85 + 0.262 * i, 0.128, 0.54 + 0.17 * j), (PAPER, "canvas#b8955a@0.2")[(i + j) % 2], "z-") for i in range(8) for j in range(8) if (i * 5 + j * 3) % 4 < 2]
    R.coats(9.6, 1.51, z, (0, -1), 5, 8); R.rug(8.9, -2.1, 10.7, -0.3, z, "carpet#4a4a44@0.6", "carpet#33332f@0.6"); m = crew.thing("bench", 6.4, 1.15, z, 1.8, 0.45, 0.46, 1, PI); m.box((-0.9, -0.22, 0.4), (0.9, 0.22, 0.46), OAK2); [m.box((u - 0.04, -0.2, 0), (u + 0.04, 0.2, 0.4), OAK, "z- z+") for u in (-0.75, 0.75)]; P.framed(crew, 6.4, 1.51, z + 1.4, (0, -1), 1.5, 0.8, 66, OAK2); P.exit_sign(crew, 10.89, -1.2, z + 2.65, (-1, 0)); P.bucket(b.on(4.8, -3.5, z), 4.75, -3.5, z)
    for x, y in ((9.2, -1.2), (5.8, -1.2)): R.rays(x, y, z + 2.3, t, "brazos1", candela=620, radius=6)
    R.plant(10.5, 14.4, z, 1); P.framed(crew, 9.0, 7.69, z + 1.45, (0, 1), 1.4, 0.9, 71, OAK2); b.poster(6.2, 7.69, z, (0, 1), ("FIELD TRIP",), ("BIG BEND", "BRING WATER"), 0.7, 0.95); R.cased(5.6, 14.62, z, 1, PI, 1.8, 1.9, 5, OAK)

    # ---- The archive below: boxes, tapes, reels. Next door the boiler and what theatre students left.
    z = L; A, B, C = (-10.8, 3.48, -2.08, 14.9, z, low), (-1.92, 3.48, 5.32, 14.9, z, low), (5.48, 3.48, 9.52, 14.9, z, low)
    R.paint(A, "paint#cdc5ae@0.35", "paint#7f8f86@0.35", 1.2, "paint#5f6e66@0.3", "paint#4a4a44@0.3"); R.paint(B, "paint#c2b9a2@0.5", "paint#7a5a4a@0.5", 1.2, None, "paint#4a4a44@0.3"); R.paint(C, "paint#cdc5ae@0.35", "paint#7f8f86@0.35", 1.2, "paint#5f6e66@0.3", "paint#4a4a44@0.3")
    for r_ in (A, B, C): R.floor(*r_[:4], z, "concrete#8f897c@0.6")
    for i, y in enumerate((5.6, 7.3)): R.stacks(-6.6, y, z, 0, 0.0, 4.2, 2.2, "boxes", 20 + i)
    for i, y in enumerate((13.2,)): R.stacks(-10.4, y + 0.0, z, 0, -HP, 2.6, 2.2, "boxes", 30 + i)
    m = b.on(-6.6, 11.6, z); m.box((-7.5, 11.35, z + 0.74), (-6.9, 11.8, z + 0.94), "paint#5f6a6c@0.25"); [m.tube((-7.2 + 0.15 * s_, 11.5, z + 0.945), (-7.2 + 0.15 * s_, 11.5, z + 0.96), 0.12, ("paint#8a4a34@0.1", INOX)[s_ > 0], 12) for s_ in (-1, 1)]; [m.tube((-6.3 + 0.28 * i, 11.45, z + 0.745), (-6.3 + 0.28 * i, 11.45, z + 0.76 + 0.02 * (i % 3)), 0.12, (INOX2, "canvas#b8955a@0.2")[i % 2], 12) for i in range(3)]; R.lamp_table(m, -5.7, 11.75, z + 0.74); crew.lamp(-6.4, 11.5, z + 1.6, "#ffd49a", 420, 6, "brazos0")
    m = crew.thing("whale", -4.0, 13.3, z, 2.2, 1.0, 1.25, 0, 0.12, build="woodPost"); m.grid([[(u, 0.5 * math.sin(a) * (1 + 0.06 * math.sin(3 * u)), 0.02 + (0.85 + 0.35 * math.exp(-((u + 0.7) / 0.3) ** 2)) * max(0.0, math.cos(a)) ** 0.6) for a in (-1.57, -1.2, -0.7, 0, 0.7, 1.2, 1.57)] for u in (-1.1, -0.95, -0.7, -0.45, -0.1, 0.4, 0.8, 1.1)], "canvas#cfc6b0@0.4", (0, 0, 1)); m.text("DO NOT LIFT", (0, 0.505, 0.3), 0.12, INK, 0.004, right=(-1, 0, 0), fit=1.2)
    b.poster(-8.0, 14.89, z, (0, -1), ("SILENCE",), ("THE TAPES", "ARE LISTENING"), 0.6, 0.85); P.exit_sign(crew, -10.79, 9.9, z + 2.6, (1, 0))
    m = crew.thing("boiler", 0.2, 5.0, z, 1.6, 1.7, 2.1, 0, build="metalSheet"); m.tube((0, -0.75, 1.0), (0, 0.7, 1.0), 0.72, "paint#5a6b62@0.45", 18); m.box((-0.6, -0.7, 0), (0.6, 0.65, 0.35), "concrete#8f897c@0.6", "z-"); m.tube((0, 0.7, 1.0), (0, 0.76, 1.0), 0.6, IRON, 16); m.box((-0.2, 0.76, 0.55), (0.2, 0.8, 0.9), IRON); m.face([(-0.12, 0.802, 0.62), (0.12, 0.802, 0.62), (0.12, 0.802, 0.82), (-0.12, 0.802, 0.82)][::-1], "paint#ff8a3a@0!0.9", (0, 1, 0)); m.tube((0.25, 0.76, 1.25), (0.25, 0.8, 1.25), 0.09, WHITE, 10); m.tube((0, -0.4, 1.7), (0, -0.4, 3.0), 0.16, "steel#7a7f80@0.4", 10, caps=False); crew.lamp(0.2, 6.4, z + 0.8, "#ff9a50", 260, 4.5, "brazos0")
    for y in (3.9, 4.2): c = b.above(1.7, y, z); c.tube((-1.9, y, low - 0.35), (5.3, y, low - 0.35), 0.07, ("canvas#cfc6b0@0.4", "steel#8a4a34@0.5")[y > 4], 8, caps=False)
    [c.tube((0.2 + 0.3 * k, 3.9 + 0.3 * k, low - 0.35), (0.2 + 0.3 * k, 4.9, low - 0.9), 0.05, "canvas#cfc6b0@0.4", 7, caps=False) for k in range(2)]
    m = crew.thing("flats", 4.9, 6.2, z, 2.6, 0.5, 2.2, 0, HP, build="woodPost"); [m.quad((-1.25 + 0.1 * i, -0.2 + 0.12 * i, 0), (1.05 + 0.1 * i, -0.2 + 0.12 * i, 0), (1.05 + 0.1 * i, -0.24 + 0.09 * i, 2.15 - 0.1 * i), (-1.25 + 0.1 * i, -0.24 + 0.09 * i, 2.15 - 0.1 * i), c_, (0, 1, 0)) for i, c_ in enumerate(("lumber#a08258@0.4", "paint#6f8fa3@0.4", "paint#c58a55@0.4", "paint#5f7a4a@0.4"))]; m.face([(-0.7 + 0.25 * math.cos(i * TAU / 12), 0.12, 1.3 + 0.25 * math.sin(i * TAU / 12)) for i in range(12)][::-1], "paint#e0c24a@0.3", (0, 1, 0))
    R.heap(4.3, 11.6, z, 1.6, 1.3, 0.5, "canvas#6b4a50@0.5", 4)
    crew.lamp(3.6, 6.4, low - 0.5, "#ffdcaa", 420, 6, "brazos0"); P.tube_light(crew, 3.4, 6.6, low, 1.2, 0, "brazos0", 420, 6, light=False); P.tube_light(crew, -7.5, 5.0, low, 1.2, 0, "brazos0", 700, 7); P.tube_light(crew, -7.5, 9.7, low, 1.2, 0, "brazos0", 700, 7); P.tube_light(crew, -3.9, 9.7, low, 1.2, 0, "brazos0", 500, 6); R.stacks(9.25, 5.0, z, 0, HP, 2.4, 2.1, "boxes", 41); P.bucket(b.on(6.0, 5.0, z), 6.0, 4.0, z)

    # A stone threshold in the archive's double door: the ground cut leaves a slot of 40 cm there.
    R.kit.slab("sill.archive", -11.72, 8.97, -10.82, 10.83, L + 0.005, 0.2, "slab", 0, "concrete#a99e88@0.55", None, inside=False, supports="A.e4.0.1")

    # ---- The army.
    with R.occupied():
        z = U
        for i, (x, y, r_) in enumerate(((-4.1, 6.3, 0.5), (-4.1, 11.9, 0.5), (-4.6, 13.7, 0.42))): m = crew.thing("wardrum", x, y, z, r_ * 1.9, r_ * 1.9, 0.95, 1, build="woodPost"); drum(m, 0, 0, 0, r_, 0.9); [m.beam((0.1 * s_ - 0.2, -0.1, 0.93 + 0.0 * s_), (0.1 * s_ + 0.15, 0.2 * s_, 0.95), 0.03, 0.03, WOOD2) for s_ in (-1, 1)]
        P.cloth(R.kit, "ban.music", (1.36, 9.05, U + 2.72), 1.9, 2.1, HP, "cor.e2.2", 1, True, 3); P.arms(crew, -8.4, 3.95, z, 1, 0.0, 8, 2.2); P.fire_basket(crew, -5.0, 9.0, z, 1)
        m = crew.thing("horns", -7.6, 14.5, z, 2.6, 0.6, 1.2, 1, PI, build="woodPost"); m.box((-1.3, -0.25, 0), (1.3, -0.15, 0.08), OLDWOOD); [m.beam((u, -0.2, 0), (u, -0.2, 1.1), 0.06, 0.06, OLDWOOD) for u in (-1.2, 1.2)]; m.beam((-1.25, -0.2, 0.85), (1.25, -0.2, 0.85), 0.06, 0.06, OLDWOOD)
        for i in range(4): u = -0.9 + 0.6 * i; pts = [(0.25, 0.1), (0.02, 0.45), (-0.12, 0.85), (-0.1, 1.2), (0.1, 1.45)]; [m.tube((u + 0.0, a, c), (u + 0.0, d, e), 0.09 - 0.017 * j, ("paint#d9ccae@0.2", "canvas#6b4630@0.4")[j % 2], 8, 0.073 - 0.017 * j, caps=False) for j, ((a, c), (d, e)) in enumerate(zip(pts, pts[1:]))]
        wall = min((p for p in R.kit.panels if p.kind in ("wall", "partition") and p.props["storey"] == 1 and not p.props.get("opening") and abs(p.center[1] - 15.1) < 0.4), key=lambda p: abs(p.center[0] + 2.4)).name; m, at, rt = R.sheet("louder", -2.4, 14.9, z + 1.3, (0, -1), 2.6, 0.55, wall, 1); P.chalk(m, at(0, 0.05, 0.022), rt, (0, 0, 1), "LOUDER", 0.42, "paint#ece6d6@0.2", 2.6)
        # What the drummers took: heaped in the archive, guarded from the hall.
        z = L; m = crew.thing("loot", 1.6, 9.0, z, 1.5, 0.9, 0.8, 0, 0.1); m.box((-0.75, -0.45, 0), (0.75, 0.45, 0.5), OAK, "z-"); [m.box((u - 0.04, -0.46, 0), (u + 0.04, 0.46, 0.51), IRON, "z-") for u in (-0.55, 0.55)]; m.box((-0.75, -0.47, 0.5), (0.75, -0.4, 0.95), OAK); [m.lathe([(0.05, 0), (0.05, 0.02), (0, 0.02)], (-0.6 + 0.12 * (i % 11), -0.3 + 0.16 * (i // 11), 0.5 + 0.02 * ((i * 7) % 4)), "steel#d8b85a@0.05", 7) for i in range(44)]  # coins
        crew.lamp(1.6, 9.0, z + 1.6, "#ffc870", 420, 6, "occupied"); P.fire_basket(crew, 3.6, 13.9, z, 0)
        z = U
        P.cloth(R.kit, "ban.hall", (1.41, -2.4, U + 2.7), 1.0, 1.9, HP, "cor.e.0", 1, True, 5); crew.lamp(-5.0, 9.0, U + 1.5, "#ffae5c", 420, 7, "occupied")
