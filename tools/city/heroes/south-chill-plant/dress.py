"""South Chill Plant inside. Four chillers stand under a gallery, blue rings for cold water, red for warm. Behind the wall of the towers
it rains on two of three pools. Then the army (`occupied`): somebody turned the valves the wrong way, and the hall froze over. The king
found it useful. It is his larder now: sides of meat on the pipes, fish in the ice, barrels by the hundred, and guards in furs.
"""
import math
import random

import lab
import pieces as P
from outside import COLD, GALV, LAGGED, STEEL, WARM, YELLOW, flange, pipe, rotor, valve
from pieces import *  # noqa: F401,F403

HP, PI, TAU = math.pi / 2, math.pi, 2 * math.pi
ICE, ICE2, SNOW, FROST = "paint#b9d6e2@0.05", "paint#d3e6ec@0.05", "paint#e9f1f3@0.1", "paint#dcebf0@0.05"
SHELL, SHELL2, CAB, GAUGE = "paint#8fa6a8@0.3", "paint#7b9294@0.35", "paint#5f7478@0.3", "paint#ece9dc@0.05"
CHX = (-12.62, -8.44, -4.36, -0.2)  # the four chillers


def build(g):
    crew = g["CREW"]; chillers(g); headers(g); pumps(g); control(g); wing(g); runs(g); loft(g); towers(g); lookout(g); lights(g)
    crew.set = "occupied"; larder(g); crew.set = None


def gauge(m, x, y, z, k=0): m.tube((x, y, z), (x, y + 0.05, z), 0.075, P.DARK, 10); m.tube((x, y + 0.05, z), (x, y + 0.056, z), 0.062, GAUGE, 10); a = 0.9 + k * 1.3; m.beam((x, y + 0.06, z), (x + 0.05 * math.cos(a), y + 0.06, z + 0.05 * math.sin(a)), 0.012, 0.006, "paint#b3271f@0.1", up=(0, 1, 0), caps=False)


def screen(m, x, y, z, w=0.42, h=0.3, k=0):
    """A small control panel that is on: a drawing of the machine in green and blue."""
    m.box((x - w / 2, y - 0.04, z), (x + w / 2, y, z + h), P.DARK); m.upright([(x - w / 2 + 0.03, z + 0.03), (x + w / 2 - 0.03, z + 0.03), (x + w / 2 - 0.03, z + h - 0.03), (x - w / 2 + 0.03, z + h - 0.03)], y + 0.002, "paint#12323a@0!0.35")
    for i in range(4): u = x - w / 2 + 0.07 + i * (w - 0.14) / 4; m.upright([(u, z + 0.06), (u + 0.05, z + 0.06), (u + 0.05, z + 0.1 + 0.04 * ((i * 3 + k) % 4)), (u, z + 0.1 + 0.04 * ((i * 3 + k) % 4))], y + 0.004, ("paint#5fd08a@0!0.8", "paint#59a7e0@0!0.8")[i % 2])


# ---- The hall.
def chillers(g):
    b, crew, G = g["b"], g["CREW"], g["G"]
    for i, x in enumerate(CHX):
        y = 2.85; m = crew.thing("chiller", x, y, G, 2.0, 5.0, 2.55, 0, build="metalSheet"); open_ = i == 1
        m.box((-1.05, -2.6, 0), (1.05, 2.6, 0.12), "concrete#b3afa4@0.4", "z-"); m.box((-1.06, -2.61, 0.09), (1.06, 2.61, 0.125), YELLOW, "z- z+")
        for u, z, r_, tone, long in ((-0.48, 0.72, 0.5, SHELL, 2.1), (0.5, 0.72, 0.46, SHELL2, 2.1)):
            m.tube((u, -long, z), (u, long, z), r_, tone, 16, caps=False); [m.tube((u, q * long, z), (u, q * (long + 0.1), z), r_ + 0.07, "steel#6d7a7a@0.35", 16) for q in (-1, 1)]
            for q in (-1, 1):
                if open_ and q < 0 and u < 0: m.tube((u, -long - 0.105, z), (u, -long - 0.11, z), r_ - 0.06, "steel#7a5b3e@0.5", 16); [m.tube((u + 0.085 * a, -long - 0.11, z + 0.085 * c), (u + 0.085 * a, -long - 0.12, z + 0.085 * c), 0.03, P.DARK, 5) for a in range(-4, 5) for c in range(-4, 5) if a * a + c * c < 21]  # the tube sheet, bare
                else: m.tube((u, q * (long + 0.1), z), (u, q * (long + 0.32), z), r_, tone, 16, r_ * 0.8)
                [m.tube((u + (r_ + 0.03) * math.cos(k * TAU / 12), q * (long + 0.1), z + (r_ + 0.03) * math.sin(k * TAU / 12)), (u + (r_ + 0.03) * math.cos(k * TAU / 12), q * (long + 0.14), z + (r_ + 0.03) * math.sin(k * TAU / 12)), 0.022, P.DARK, 5) for k in range(12)]
            for q in (-1, 1): m.box((u - 0.35, q * 1.5 - 0.06, 0.1), (u + 0.35, q * 1.5 + 0.06, 0.4), STEEL, "z- z+")
        # Compressor, motor, the thick suction elbow, a starter cabinet and the panel.
        if not open_: m.tube((0.0, -0.9, 1.75), (0.0, 0.1, 1.75), 0.42, CAB, 14); m.tube((0.0, 0.1, 1.75), (0.0, 0.34, 1.75), 0.55, SHELL, 14); m.tube((0.0, 0.34, 1.75), (0.0, 0.8, 1.75), 0.5, SHELL, 14, 0.24); [m.box((-0.3 + 0.12 * k, -0.86, 2.12), (-0.26 + 0.12 * k, 0.04, 2.22), CAB, "z-") for k in range(6)]; pipe(m, [(0.0, 0.7, 1.75), (0.0, 1.35, 1.75), (-0.42, 1.35, 1.15)], 0.24, None, tone=SHELL)
        else: m.box((-0.42, -0.9, 1.2), (0.42, -0.8, 1.35), STEEL); m.box((-0.42, 0.1, 1.2), (0.42, 0.2, 1.35), STEEL)
        m.box((0.3, -2.0, 1.2), (0.95, -1.15, 2.5), "paint#d5d3c6@0.25"); m.box((-0.95, -2.05, 1.18), (-0.2, -1.75, 1.95), "paint#d5d3c6@0.25"); t = P.Turned(m, (0, 0, 0), PI); screen(t, 0.57, 2.06, 1.4, 0.5, 0.36, i); [t.box((0.3 + 0.12 * k, 2.05, 1.26), (0.36 + 0.12 * k, 2.07, 1.32), ("paint#5fd08a@0!0.7", "paint#b3271f@0.1", YELLOW)[k % 3 if not open_ else 1]) for k in range(4)]
        t.text("YOLK", (-0.62, 2.005, 1.95), 0.24, "paint#1f5f8f@0.1", 0.004, right=(1, 0, 0), fit=0.6); t.text(f"CH-{i + 1}", (-0.62, 2.005, 1.6), 0.16, INK, 0.004, right=(1, 0, 0), fit=0.55); [gauge(t, -0.85 + 0.2 * k, 2.42, 0.95 + 0.25 * (k % 2), k + i) for k in range(2)] if not open_ else None
        for u, z in ((-0.48, 0.72), (0.5, 0.72)): m.box((u - 0.12, -0.7, z + 0.44), (u + 0.12, 0.7, z + 0.5), STEEL)
    # Chiller two is open: its compressor hangs on the hoist in the shaft of light, the covers lean against the machine, tools on a cloth.
    x = CHX[1]; m = crew.thing("cover", x - 0.5, -0.55, G, 1.15, 0.16, 1.1, 0, 0.1, build="metalSheet"); m.tube((0, -0.06, 0.56), (0, 0.06, 0.56), 0.55, SHELL, 16); m = b.on(x, -0.2, G); m.face([(x + 0.3, -0.75, G + 0.006), (x + 1.35, -0.7, G + 0.006), (x + 1.3, -0.1, G + 0.006), (x + 0.35, -0.15, G + 0.006)], "canvas#6d7a86@0.4", (0, 0, 1)); [m.beam((x + 0.42 + 0.13 * i, -0.6 + 0.03 * i, G + 0.02), (x + 0.45 + 0.13 * i, -0.25, G + 0.02), 0.03, 0.02, INOX2) for i in range(6)]
    p = crew.kit.panel("hoist", "parapet", "steelDeck", (x, 2.85, 12.0 - 0.18), 0, 0, (0.4, 0.5, 6.0), 3, supports="cor.0,cor.1"); m = P.Held(p, True); z = g["R"] - 0.3; m.box((x - 0.1, -0.1, z - 0.3), (x + 0.1, 5.8, z), YELLOW); m.box((x - 0.22, 2.6, z - 0.62), (x + 0.22, 3.1, z - 0.2), "paint#b53a2b@0.3")
    [m.beam((x + q * 0.04, 2.85, 7.3), (x + q * 0.04, 2.85, z - 0.6), 0.02, 0.02, STEEL, caps=False) for q in (-1, 1)]; m.box((x - 0.08, 2.77, 7.1), (x + 0.08, 2.93, 7.34), "paint#b53a2b@0.3"); [m.beam((x, 2.85, 7.12), (x, 2.85 + q * 0.55, 6.5), 0.02, 0.02, STEEL, caps=False) for q in (-1, 1)]; m.tube((x, 2.2, 6.1), (x, 3.0, 6.1), 0.42, CAB, 14); m.tube((x, 3.0, 6.1), (x, 3.24, 6.1), 0.55, SHELL, 14); m.tube((x, 3.24, 6.1), (x, 3.6, 6.1), 0.5, SHELL, 14, 0.24)
    # Lanes on the floor, a drain down the middle.
    for i in range(12): x = -15.2 + 1.9 * i; [b.on(x + 0.9, y, G).face([(x, y - 0.04, G + 0.004), (x + 1.9, y - 0.04, G + 0.004), (x + 1.9, y + 0.04, G + 0.004), (x, y + 0.04, G + 0.004)], YELLOW, (0, 0, 1)) for y in (0.02, 5.72)]; m = b.on(x + 0.9, -1.0, G); m.face([(x, -1.12, G + 0.005), (x + 1.9, -1.12, G + 0.005), (x + 1.9, -0.92, G + 0.005), (x, -0.92, G + 0.005)], P.DARK, (0, 0, 1)); [m.box((x + 0.1 * k, -1.12, G + 0.005), (x + 0.1 * k + 0.03, -0.92, G + 0.012), GALV, "z- x- x+") for k in range(19)]


MAINS = ((6.95, 5.35, COLD, "COLD OUT"), (6.95, 6.15, WARM, "WARM BACK"), (6.25, 5.35, COLD, "FROM TOWERS"), (6.25, 6.15, WARM, "TO TOWERS"))


def headers(g):
    """The mains under the loft floor, with drops to every machine, and the way out to the yard."""
    b, crew, T = g["b"], g["CREW"], g["T"]; z1 = T - 0.3; xs = [-15.3, -10.5, -6.45, -2.3, 1.5, 3.2]
    for x0, x1 in zip(xs, xs[1:]):
        m = b.above((x0 + x1) / 2, 6.6, 5.0)
        for y, z, band, _ in MAINS: pipe(m, [(x0, y, z), (x1, y, z)], 0.24, band, 2.0)
        for x in (x0 + 0.5,): [m.beam((x, y, 5.0), (x, y, z1), 0.03, 0.03, STEEL, up=(1, 0, 0), caps=False) for y in (5.9, 7.25)]; [m.box((x - 0.04, 5.88, z - 0.32), (x + 0.04, 7.27, z - 0.24), STEEL) for z in (5.35, 6.15)]
    m = b.above(-12.6, 6.6, 5.0)
    for y, z, _, w in MAINS[2:]: m.text(w, (-12.2, y - 0.245, z - 0.06), 0.13, INK, 0.002, right=(1, 0, 0), fit=1.4)
    for i, x in enumerate(CHX):
        m = b.above(x, 5.6, 5.0)
        for (u, zz), (y, z, band, _) in zip(((-0.48, 0.95), (-0.28, 0.5), (0.5, 0.95), (0.3, 0.5)), (MAINS[0], MAINS[1], MAINS[2], MAINS[3])):
            u += (0.12 if zz < 0.6 else -0.1) * (1 if u < 0 else -1); yy = 5.55 if zz > 0.6 else 5.3; pipe(m, [(x + u, y - 0.2, z), (x + u, yy + 0.18, z), (x + u, yy + 0.18, g["G"] + zz), (x + u, 5.1, g["G"] + zz)], 0.13, band, 1.6, sides=8); valve(m, (x + u, yy + 0.32, 2.3 if zz > 0.6 else 1.9), 0.13, band) if (i + (zz > 0.6)) % 2 else flange(m, (x + u, yy + 0.18, 2.6), 2, 0.13)
    # From the mains across the hall to the wall of the yard, over the gallery.
    m = b.above(0.5, 2.0, 5.0)
    for (y, z, band, _), x in zip((MAINS[2], MAINS[0], MAINS[3], MAINS[1]), (0.18, 0.86, 0.18, 0.86)):
        for a, c in ((y, 2.0), (2.0, g["YS"] + 0.36)): pipe(b.above(x, (a + c) / 2, 5.0), [(x, a, z + (0.0 if x < 0.5 else 0.0)), (x, c, z)], 0.23, band, 1.9)
    # A cable tray and a run of thin pipes along the south side.
    for x0, x1 in zip(xs, xs[1:]): m = b.above((x0 + x1) / 2, -0.2, 5.0); m.box((x0, -0.42, z1 - 0.5), (x1, -0.38, z1 - 0.38), GALV); m.box((x0, -0.02, z1 - 0.5), (x1, 0.02, z1 - 0.38), GALV); [m.box((x0 + 0.4 * i, -0.4, z1 - 0.5), (x0 + 0.4 * i + 0.04, 0.0, z1 - 0.48), GALV) for i in range(int((x1 - x0) / 0.4))]; [m.tube((x0, -0.32 + 0.08 * i, z1 - 0.44), (x1, -0.32 + 0.08 * i, z1 - 0.44), 0.025, (P.DARK, "paint#b3642b@0.2")[i % 2], 5, caps=False) for i in range(4)]


def pump(crew, x, y, z, k=0, turn=0.0, set_=None):
    """Motor, coupling and volute on a grouted base, its pipe going up."""
    m = crew.thing("pump", x, y, z, 0.8, 1.9, 1.15, 0, turn, build="metalSheet"); BLUE = "paint#2f6b86@0.3"
    m.box((-0.4, -0.95, 0), (0.4, 0.95, 0.2), "concrete#b3afa4@0.4", "z-"); m.box((-0.3, -0.85, 0.2), (0.3, 0.85, 0.28), STEEL, "z-"); m.tube((0, -0.8, 0.6), (0, -0.05, 0.6), 0.25, BLUE, 12); [m.box((-0.27, -0.72 + 0.1 * i, 0.6 - 0.16), (0.27, -0.7 + 0.1 * i, 0.6 + 0.16), BLUE, "z- z+") for i in range(6)]; m.tube((0, -0.05, 0.6), (0, 0.2, 0.6), 0.07, INOX2, 8); m.box((-0.13, -0.02, 0.45), (0.13, 0.18, 0.78), YELLOW); m.tube((0, 0.22, 0.6), (0, 0.5, 0.6), 0.36, BLUE, 14); m.tube((0, 0.5, 0.6), (0, 0.85, 0.6), 0.16, BLUE, 10); flange(m, (0, 0.86, 0.6), 1, 0.16)
    pipe(m, [(0.2, 0.36, 0.7), (0.2, 0.36, 1.6)], 0.13, None, tone=BLUE); return m


def pumps(g):
    b, crew, G, M = (g[k] for k in ("b", "CREW", "G", "M"))
    for i, (x, y) in enumerate(((4.5, 4.3), (5.7, 4.3), (6.9, 4.3), (4.5, 0.2), (5.7, 0.2))):
        pump(crew, x, y, G, i + 1); c = b.above(x, y, G + 1.4); band = (COLD, COLD, WARM, WARM, COLD)[i]; pipe(c, [(x + 0.2, y + 0.36, G + 1.55), (x + 0.2, y + 0.36, 3.7)], 0.13, band, 1.1, sides=8); pipe(c, [(x, y + 0.95, G + 0.6), (x, y + 1.25, G + 0.6), (x, y + 1.25, 3.4)], 0.13, band, 1.3, sides=8); valve(c, (x, y + 1.35, 1.9), 0.13, band)
    for x0, x1 in ((3.6, 5.7), (5.7, 7.8)): m = b.above((x0 + x1) / 2, 5.4, G); pipe(m, [(x0, 5.5, 3.5), (x1, 5.5, 3.5)], 0.2, COLD, 1.4); pipe(m, [(x0, 4.66, 3.8), (x1, 4.66, 3.8)], 0.2, WARM, 1.4); m = b.above((x0 + x1) / 2, 1.0, G); pipe(m, [(x0, 1.4, 3.5), (x1, 1.4, 3.5)], 0.2, WARM, 1.4)
    crew.b.board(crew.on(4.9, 7.0, G).to and (4.9, 6.5, G), (6.3, 7.3), (4.3, 7.3), G + 1.1, G + 1.9); m = b.on(5.2, 6.8, G); [m.text(w, (5.3, 7.27, G + 1.68 - 0.17 * i), 0.1, INK, 0.002, right=(-1, 0, 0), fit=1.8) for i, w in enumerate(("PUMP 2 SINGS", "PUMP 4 LEAKS", "PUMP 5 OK", "WHO ATE MY LUNCH"))]
    P.extinguisher(crew, 7.87, 6.3, G, (-1, 0)); P.bucket(b.on(7.3, 5.9, G), 6.9, 1.8, G, True)


# ---- The control room over the pumps, looking down the hall.
def control(g):
    kit, b, crew, M, T, YS, N = (g[k] for k in ("kit", "b", "CREW", "M", "T", "YS", "N")); x = 3.38
    # Its front: a low wall, posts and a head, the panes slid aside.
    for i, (y0, y1) in enumerate(((-1.35, 1.0), (1.0, 3.1), (3.1, 5.2), (5.2, N - 0.36))):
        l = y1 - y0; p = kit.panel(f"front.{i}", "partition", "drywall", (x, (y0 + y1) / 2, (M + T - 0.3) / 2), HP, 0, (l, T - 0.3 - M, 0.14), 1, opening=[-l / 2 + 0.08, 1.0 - (T - 0.3 - M) / 2, l / 2 - 0.08, 2.45 - (T - 0.3 - M) / 2]); m = P.Held(p, True); z1 = T - 0.3
        for a, c in ((M, M + 1.0), (M + 2.45, z1)): m.box((x - 0.07, y0, a), (x + 0.07, y1, c), "paint#dcd9cb@0.2", "y- y+")
        [m.box((x - 0.07, y, M + 1.0), (x + 0.07, y + 0.08, M + 2.45), STEEL, "z- z+") for y in (y0, y1 - 0.08)]; m.box((x - 0.1, y0, M + 0.96), (x + 0.12, y1, M + 1.02), STEEL, "y- y+"); m.box((x - 0.075, y0, M + 0.35), (x - 0.071, y1, M + 0.5), "paint#2b6ca3@0.3", "x+ y- y+")
    # The desk along the window, screens on, a wall of dials behind.
    for i, y in enumerate((0.2, 2.4, 4.6)):
        m = crew.thing("console", 4.15, y, M, 2.1, 0.8, 0.95, 1, HP, build="metalSheet"); m.box((-1.05, -0.38, 0), (1.05, 0.3, 0.72), "paint#5f7478@0.25", "z-"); m.quad((-1.05, -0.4, 0.74), (1.05, -0.4, 0.74), (1.05, 0.2, 0.92), (-1.05, 0.2, 0.92), "paint#c9cbc2@0.2", (0, -0.3, 1)); m.box((-1.05, 0.2, 0.7), (1.05, 0.4, 0.95), "paint#5f7478@0.25")
        for j in range(9): u = -0.9 + 0.22 * j; m.box((u, -0.25, 0.79), (u + 0.08, -0.17, 0.83), ("paint#5fd08a@0!0.7", "paint#b3271f@0.1", YELLOW, "paint#e2dfd2@0.1")[(i + j) % 4], "z-")
        t = P.Turned(m, (0, 0, 0), PI); [screen(t, u, -0.26, 1.0, 0.55, 0.38, i + k) for k, u in enumerate((-0.6, 0.05, 0.7))]
        P.chair(crew.on(5.1, y + (0.3 if i == 1 else -0.1), M, -HP + 0.3 * i), 0, 0, 0, 0, P.DARK, "canvas#4a5a60@0.35")
    m = crew.thing("dialwall", 7.55, 5.7, M, 2.6, 0.5, 2.2, 1, HP, build="metalSheet"); m.box((-1.3, -0.25, 0), (1.3, 0.22, 2.2), "paint#7d9488@0.3", "z-")
    for i in range(7):
        for j in range(3): gauge(m, -1.08 + 0.36 * i, 0.2, 1.0 + 0.36 * j, i * 2 + j)
    [m.box((-1.15 + 0.2 * i, 0.22, 0.62), (-1.09 + 0.2 * i, 0.26, 0.72), ("paint#b3271f@0!0.3", "paint#5fd08a@0!0.7")[i % 3 > 0]) for i in range(12)]; m.text("ICE WATER 42 F", (0, 0.222, 2.0), 0.12, PAPER, 0.003, right=(-1, 0, 0), fit=2.2)
    b.poster(6.4, N - 0.355, M, (0, -1), ["DAYS WITHOUT", "A FLOOD"], ["12"], 0.8, 0.9, "paint#e8e4d6@0.1", "paint#2b6ca3@0.1"); b.clock(5.0, N - 0.355, M, (0, -1), 2.4); P.table(crew, 6.0, 1.7, M, 1.4, 0.8, 1, HP); m = crew.on(6.0, 1.7, M); [m.box((-0.3, -0.5 + 0.35 * i, 0.75), (0.2, -0.22 + 0.35 * i, 0.77 + 0.03 * i), (PAPER, "canvas#2b6ca3@0.2", "canvas#b53a2b@0.2")[i]) for i in range(3)]; m.lathe([(0.04, 0), (0.045, 0.1), (0.0, 0.01)], (0.25, 0.55, 0.75), WHITE, 8)
    m = b.on(6.6, -2.7, M); b.cork(6.0, YS + 0.355, M, (0, 1), 1.8, 1.1, 8); P.exit_sign(crew, 4.6, YS + 0.36, M + 2.75, (0, 1))


def locker(crew, x, y, z, st, turn, n=4, tones=("paint#5f7f8a@0.3", "paint#8a9a90@0.3")):
    m = crew.thing("lockers", x, y, z, n * 0.4, 0.5, 1.9, st, turn, build="metalSheet"); m.box((-n * 0.2, -0.25, 0), (n * 0.2, 0.23, 1.9), STEEL, "z-")
    for i in range(n): u = -n * 0.2 + 0.4 * i; m.box((u + 0.015, 0.23, 0.08), (u + 0.385, 0.25, 1.87), tones[i % 2], "y-"); [m.box((u + 0.1, 0.25, 1.6 + 0.05 * j), (u + 0.3, 0.253, 1.62 + 0.05 * j), P.DARK, "y-") for j in range(3)]; m.box((u + 0.31, 0.25, 0.95), (u + 0.34, 0.275, 1.05), INOX2, "y-")
    return m


def cabinet(crew, x, y, z, st, turn, n=3, name="switchgear", tone="paint#a9b0a6@0.25"):
    """Switch cabinets: doors, a mimic line in red, meters, a handle each."""
    m = crew.thing(name, x, y, z, n * 0.8, 0.8, 2.2, st, turn, build="metalSheet"); w = n * 0.4; m.box((-w, -0.4, 0), (w, 0.38, 2.2), tone, "z-"); m.box((-w, 0.38, 0), (w, 0.39, 0.1), P.DARK)
    for i in range(n): u = -w + 0.8 * i; m.box((u + 0.02, 0.38, 0.12), (u + 0.78, 0.4, 2.12), tone, "y-"); m.box((u + 0.385, 0.4, 0.5), (u + 0.415, 0.405, 1.55), "paint#b3271f@0.15", "y-"); m.box((u + 0.02, 0.4, 1.12), (u + 0.78, 0.405, 1.15), "paint#b3271f@0.15", "y-"); gauge(m, u + 0.22, 0.38, 1.8, i); gauge(m, u + 0.55, 0.38, 1.8, i + 1); m.box((u + 0.62, 0.4, 0.75), (u + 0.68, 0.46, 1.0), P.DARK, "y-"); m.box((u + 0.12, 0.4, 0.3), (u + 0.3, 0.404, 0.45), YELLOW, "y-")
    return m


# ---- The wing.
def wing(g):
    b, crew, G, M, T, X8, E, YS, YT, S, N = (g[k] for k in ("b", "CREW", "G", "M", "T", "X8", "E", "YS", "YT", "S", "N")); F = lab.Frame(0, 0, 0)
    # Ground: stair with the shift's bicycle, the workshop with a compressor in pieces, water treatment, the corner stair.
    P.plate(crew, 8.14, 5.5, G + 1.5, (1, 0), ["EAR PLUGS", "BEYOND HERE"], 0.7, 0.36, "paint#2b6ca3@0.1"); locker(crew, 8.55, 6.4, G, 0, -HP, 3); P.extinguisher(crew, 8.13, 2.4, G, (1, 0)); P.exit_sign(crew, 9.78, N - 0.36, G + 2.75, (0, -1))
    m = crew.on(10.6, 6.9, G, 0.15); [m.tube((q * 0.5 + 0.33 * math.cos(a), 0, 0.34 + 0.33 * math.sin(a)), (q * 0.5 + 0.33 * math.cos(a + TAU / 14), 0, 0.34 + 0.33 * math.sin(a + TAU / 14)), 0.02, P.DARK, 5, caps=False) for q in (-1, 1) for a in (k * TAU / 14 for k in range(14))]; [m.beam(a, c, 0.03, 0.03, "paint#b53a2b@0.2") for a, c in (((-0.5, 0, 0.34), (-0.1, 0, 0.34)), ((-0.1, 0, 0.34), (-0.25, 0, 0.85)), ((-0.25, 0, 0.8), (0.35, 0, 0.8)), ((-0.1, 0, 0.34), (0.38, 0, 0.75)), ((0.35, 0, 0.95), (0.5, 0, 0.34)), ((-0.5, 0, 0.34), (-0.23, 0, 0.72)))]; m.beam((0.35, -0.25, 0.97), (0.35, 0.25, 0.97), 0.025, 0.025, P.DARK); m.box((-0.38, -0.08, 0.86), (-0.12, 0.08, 0.92), P.DARK)
    for i, (x, y, t) in enumerate(((14.4, -4.2, HP), (14.4, -7.0, HP))):
        m = crew.thing("bench", x, y, G, 2.4, 0.75, 0.92, 0, t, build="woodDoor"); m.box((-1.2, -0.37, 0.84), (1.2, 0.37, 0.92), "planks#7d6344@0.45"); [m.box((u, -0.34, 0), (u + 0.5, 0.3, 0.84), ("paint#5f7478@0.35", "paint#b53a2b@0.35")[i], "z- z+") for u in (-1.15, 0.65)]; [m.box((u + 0.03, 0.3, 0.1 + 0.18 * j), (u + 0.47, 0.32, 0.25 + 0.18 * j), "paint#83979a@0.35", "y-") for u in (-1.15, 0.65) for j in range(4)]; m.box((-0.62, 0.05, 0.92), (-0.36, 0.42, 1.14), STEEL); m.beam((-0.49, 0.42, 1.0), (-0.49, 0.62, 1.0), 0.03, 0.03, INOX2)
        m.box((-1.2, -0.375, 1.15), (1.2, -0.355, 2.15), "osb#b8925c@0.3"); r = random.Random(i)
        for k in range(15): u = -1.1 + 0.155 * k; l = r.uniform(0.2, 0.42); m.box((u, -0.355, 1.95 - l), (u + 0.035, -0.33, 1.95), (INOX2, STEEL)[k % 2], "y-"); m.box((u - 0.02, -0.355, 1.93), (u + 0.055, -0.33, 2.0), (P.WOOD2, "paint#b53a2b@0.2", INOX2)[k % 3], "y-")
        m.box((0.0, -0.1, 0.92), (0.35, 0.12, 1.06), "paint#2f6b86@0.3"); m.lathe([(0.05, 0), (0.05, 0.16), (0.02, 0.2), (0.0, 0.2)], (0.55, 0.0, 0.92), "paint#c9a22c@0.2", 8)
    m = crew.thing("stand", 11.2, -6.2, G, 1.3, 1.3, 1.25, 0, 0.3, build="metalSheet"); [m.beam((a * 0.55, c * 0.55, 0), (a * 0.4, c * 0.4, 0.62), 0.07, 0.07, YELLOW) for a in (-1, 1) for c in (-1, 1)]; m.box((-0.5, -0.5, 0.58), (0.5, 0.5, 0.64), STEEL); m.tube((0, -0.45, 1.0), (0, 0.2, 1.0), 0.34, CAB, 14); m.tube((0, 0.2, 1.0), (0, 0.24, 1.0), 0.42, STEEL, 14); [m.beam((0.3 * math.cos(k * TAU / 9), 0.26, 1.0 + 0.3 * math.sin(k * TAU / 9)), (0.08 * math.cos(k * TAU / 9 + 0.6), 0.36, 1.0 + 0.08 * math.sin(k * TAU / 9 + 0.6)), 0.05, 0.02, INOX, caps=False) for k in range(9)]
    P.rack(crew, 8.75, -9.2, G, 0, HP, 2.2, 0.5, 2.0); m = b.on(10.6, -8.6, G); [m.tube((10.3 + 0.16 * i, -10.7, G + 0.08 + 0.13 * (i % 2)), (10.3 + 0.16 * i, -8.0 - 0.2 * i, G + 0.08 + 0.13 * (i % 2)), 0.06, LAGGED, 8) for i in range(6)]; P.bin_(crew, 13.0, -10.7, G, 0, 2, PI); m = crew.on(12.5, -3.0, G); m.face([(-0.7, -0.5, 0.004), (0.5, -0.7, 0.004), (0.8, 0.2, 0.004), (0.1, 0.6, 0.004), (-0.6, 0.3, 0.004)], P.DARK, (0, 0, 1))
    for i, (x, y, r_, hh, tone, band, w) in enumerate(((13.7, -13.0, 0.75, 2.5, LAGGED, COLD, "SOFT WATER"), (13.7, -15.0, 0.75, 2.5, LAGGED, COLD, "SOFT WATER"), (13.9, -17.0, 0.55, 1.6, "paint#d9d3b6@0.25", YELLOW, "INHIBITOR"), (13.9, -18.6, 0.55, 1.6, "paint#d9d3b6@0.25", WARM, "BIOCIDE"), (13.9, -20.2, 0.55, 1.6, "paint#3f5c73@0.3", WARM, "BRINE"))):
        m = crew.thing("vessel", x, y, G, r_ * 1.8, r_ * 1.8, hh, 0, build="metalSheet"); m.lathe([(r_ * 0.8, 0), (r_, 0.12), (r_, hh - 0.25), (r_ * 0.55, hh - 0.03), (0.0, hh)], (0, 0, 0), tone, 16); m.tube((0, 0, hh * 0.62), (0, 0, hh * 0.62 + 0.12), r_ + 0.012, band, 16, caps=False); t = P.Turned(m, (0, 0, 0), HP); t.text(w, (0, r_ + 0.02, hh * 0.45), 0.12, INK, 0.012, right=(-1, 0, 0), fit=r_ * 0.8); pipe(b.above(x, y, G), [(x, y, G + hh - 0.05), (x, y, 3.5), (x - 1.2, y, 3.5)], 0.07, None, sides=7, tone=GALV)
    m = b.above(12.4, -16.6, G); pipe(m, [(12.5, -21.2, 3.5), (12.5, -11.4, 3.5)], 0.11, COLD, 1.8, sides=8); m = crew.thing("sacks", 9.3, -20.2, G, 1.3, 1.1, 0.95, 0, 0.1, build="woodPost"); P.pallet(m, 0, 0, 0); [m.box((-0.58 + 0.6 * (j % 2), -0.5 + 0.34 * (j // 2 % 3), 0.14 + 0.13 * (j // 6)), (-0.04 + 0.6 * (j % 2), -0.18 + 0.34 * (j // 2 % 3), 0.26 + 0.13 * (j // 6)), (WHITE, "canvas#cdd8dc@0.2")[j % 2], "z-") for j in range(32)]; m.text("SALT", (0.0, 0.54, 0.6), 0.2, "paint#2b6ca3@0.2", 0.004, right=(-1, 0, 0), fit=0.6)
    P.steel_table(crew, 9.0, -13.4, G, 1.7, 0.65, 0, -HP, splash=True); m = crew.on(9.0, -13.4, G, -HP); [m.lathe([(0.03, 0), (0.035, 0.12 + 0.03 * i), (0.0, 0.01)], (-0.6 + 0.16 * i, 0.05, 0.9), (P.SHEEN, "paint#7fae7a@0.1", "paint#c98aa0@0.1")[i % 3], 7) for i in range(7)]; P.plate(crew, 8.36, -13.4, G + 1.7, (1, 0), ["EYE WASH"], 0.5, 0.2, "paint#2f7a4f@0.1")
    m = b.on(10.2, -24, G); m.face([(8.9, -30.6, G + 0.006), (11.2, -30.6, G + 0.006), (11.2, -28.9, G + 0.006), (8.9, -28.9, G + 0.006)], P.DARK, (0, 0, 1)); locker(crew, 14.6, -23.6, G, 0, HP, 5); P.exit_sign(crew, 9.9, S + 0.36, G + 2.75, (0, 1)); b.poster(11.6, YT - 0.01, G, (0, -1), ["SOUTH", "CHILL PLANT"], ["COLD SINCE 1967"], 0.8, 0.95, "paint#e8e4d6@0.1", "paint#2b6ca3@0.1"); m = crew.thing("model", 9.4, -24.2, G, 1.2, 0.7, 1.05, 0, HP); m.box((-0.6, -0.35, 0), (0.6, 0.35, 0.8), OLDWOOD, "z-"); m.tube((-0.45, 0, 0.95), (0.45, 0, 0.95), 0.13, "paint#b98d2c@0.2", 10)
    # Gallery level: lockers and showers, the break room, the office of the foreman.
    for i, y in enumerate((-0.2, 1.9, 4.0)): locker(crew, 11.65, y + 0.2, M, 1, HP, 4)
    m = crew.thing("lbench", 10.0, 3.4, M, 2.4, 0.4, 0.45, 1, HP); m.box((-1.2, -0.2, 0.4), (1.2, 0.2, 0.45), WOOD2); [m.box((u - 0.03, -0.15, 0), (u + 0.03, 0.15, 0.4), STEEL, "z- z+") for u in (-1, 1)]; m = b.on(10, 5, M); [m.lathe([(0.0, 0.3), (0.1, 0.28), (0.15, 0.16), (0.14, 0.0)], (10.0, 2.6 + 0.4 * i, M + 0.45), (YELLOW, WHITE, "paint#b53a2b@0.2")[i % 3], 10) for i in range(4)]
    P.table(crew, 10.6, -5.2, M, 2.4, 1.1, 1, HP); [P.chair(crew.on(x, y, M, t), 0, 0, 0, 0, P.DARK, "canvas#b53a2b@0.35") for x, y, t in ((9.6, -4.5, -HP), (9.6, -5.8, -HP + 0.3), (11.6, -4.6, HP), (11.6, -5.9, HP - 0.2), (10.7, -7.0, 0.1))]; m = crew.on(10.6, -5.2, M); [m.box((-0.12 + 0.05 * i, -0.8 + 0.4 * i, 0.75), (0.1 + 0.05 * i, -0.6 + 0.4 * i, 0.84), ("paint#2b6ca3@0.2", "paint#d8c79a@0.2", "paint#b53a2b@0.2", WHITE)[i]) for i in range(4)]; [m.box((0.2 + 0.07 * (i % 3), -0.1 + 0.1 * (i // 3), 0.75), (0.26 + 0.07 * (i % 3), -0.01 + 0.1 * (i // 3), 0.752), PAPER, "z-") for i in range(9)]
    P.fridge(crew, 14.4, -10.3, M, 1, HP, 1); m = crew.thing("kitchenette", 14.5, -7.9, M, 2.6, 0.62, 0.9, 1, HP); m.box((-1.3, -0.31, 0.08), (1.3, 0.29, 0.86), "paint#c9b98f@0.3", "z-"); m.box((-1.32, -0.31, 0.86), (1.32, 0.33, 0.9), "granite#6d6a62@0.1"); [m.box((-1.27 + 0.65 * i, 0.29, 0.12), (-0.67 + 0.65 * i, 0.31, 0.82), "paint#d6c79f@0.3", "y-") for i in range(4)]; m.box((0.5, -0.2, 0.9), (1.0, 0.2, 1.2), P.DARK); m.lathe([(0.09, 0), (0.1, 0.18), (0.06, 0.26), (0.0, 0.27)], (-0.2, 0, 0.9), "steel#b0b4b4@0.1", 10); m.box((-1.0, -0.15, 0.895), (-0.5, 0.18, 0.905), INOX2)
    b.poster(12.4, -1.205, M, (0, -1), ["CHILI", "COOK OFF"], ["NORTH PLANT", "AGAINST", "SOUTH PLANT"], 0.7, 0.95, "paint#e6d9b8@0.15", "paint#a33a22@0.1"); P.framed(crew, 14.84, -4.0, M + 1.3, (-1, 0), 1.4, 0.8, 3); m = crew.thing("sofa", 9.0, -9.6, M, 1.9, 0.85, 0.8, 1, 0); m.box((-0.95, -0.42, 0.1), (0.95, 0.4, 0.42), "canvas#4f6a58@0.4"); m.box((-0.95, -0.42, 0.42), (0.95, -0.2, 0.8), "canvas#4f6a58@0.4"); [m.box((q * 0.95 - (0.18 if q > 0 else 0), -0.42, 0.42), (q * 0.95 + (0.18 if q < 0 else 0), 0.4, 0.6), "canvas#465e4e@0.4") for q in (-1, 1)]
    P.table(crew, 12.6, -13.2, M, 1.9, 0.9, 1, 0); P.chair(crew.on(12.6, -12.3, M, 0), 0, 0, 0, 0, WOOD, "canvas#5a4632@0.3"); m = crew.on(12.6, -13.2, M); lab.monitor(F, m, -0.5, 0.0, 0.75, on=True); [m.box((0.2, -0.35 + 0.02 * i, 0.75 + 0.05 * i), (0.55, -0.1 + 0.02 * i, 0.8 + 0.05 * i), ("canvas#2b6ca3@0.2", PAPER, "canvas#b53a2b@0.2")[i % 3]) for i in range(4)]
    for i, y in enumerate((-13.0, -15.4)): m = crew.thing("plans", 14.4, y, M, 1.4, 0.75, 1.0, 1, HP); m.box((-0.7, -0.37, 0), (0.7, 0.35, 1.0), "planks#8a6a45@0.25", "z-"); [(m.box((-0.66, 0.35, 0.06 + 0.115 * j), (0.66, 0.365, 0.155 + 0.115 * j), "planks#9b7a52@0.25", "y-"), [m.box((u - 0.06, 0.365, 0.09 + 0.115 * j), (u + 0.06, 0.385, 0.11 + 0.115 * j), "steel#b59a4f@0.3", "y-") for u in (-0.35, 0.35)]) for j in range(8)]; [m.tube((-0.55, -0.2 + 0.11 * j, 1.05), (0.5, -0.2 + 0.11 * j, 1.05), 0.045, PAPER, 7) for j in range(3 + i)]
    m = b.on(10, -16, M); m.box((10.2, -21.29, M + 0.9), (13.6, -21.26, M + 2.4), "paint#dfe6e4@0.1"); [m.beam(a, c, 0.03, 0.01, t, up=(0, 1, 0), caps=False) for a, c, t in (((10.5, -21.25, M + 1.3), (13.2, -21.25, M + 1.3), "paint#2b6ca3@0.1"), ((10.5, -21.25, M + 2.0), (13.2, -21.25, M + 2.0), "paint#b53a2b@0.1"), ((11.0, -21.25, M + 1.3), (11.0, -21.25, M + 2.0), "paint#2b6ca3@0.1"), ((12.0, -21.25, M + 1.3), (12.0, -21.25, M + 2.0), "paint#2b6ca3@0.1"), ((13.0, -21.25, M + 1.3), (13.0, -21.25, M + 2.0), "paint#b53a2b@0.1"))]; [m.box((x - 0.18, -21.26, M + 1.5), (x + 0.18, -21.245, M + 1.8), "paint#7b9294@0.2") for x in (11.0, 12.0, 13.0)]
    for i, (x, y) in enumerate(((9.0, -19.0), (9.0, -16.6))): m = crew.thing("filing", x, y, M, 1.4, 0.6, 1.3, 1, -HP, build="metalSheet"); m.box((-0.7, -0.3, 0), (0.7, 0.28, 1.3), "paint#8d918c@0.3", "z-"); [m.box((-0.68 + 0.47 * a, 0.28, 0.04 + 0.32 * c), (-0.25 + 0.47 * a, 0.3, 0.32 + 0.32 * c), "paint#9aa09a@0.3", "y-") for a in range(3) for c in range(4)]
    b.cork(14.0, YT - 0.01, M, (0, -1), 1.4, 1.0, 3); P.cart(crew, 9.2, -29.8, M, 1, 0.2); locker(crew, 11.4, YT - 0.32, M, 1, PI, 3)
    # Loft of the wing: switch room, batteries.
    for x, y, t, n in ((14.42, -4.6, HP, 5), (14.42, -8.8, HP, 4), (10.9, -5.6, HP, 3), (10.9, -8.4, HP, 2)): cabinet(crew, x, y, T, 2, t, n)
    m = b.above(11, -6, T); [m.box((x - 0.25, -10.8, 11.4), (x + 0.25, -1.4, 11.5), GALV) for x in (14.4, 10.9)]; [m.beam((x, -6.1, 11.5), (x, -6.1, 12.1), 0.04, 0.04, STEEL, up=(1, 0, 0), caps=False) for x in (14.4, 10.9)]; P.plate(crew, 9.7, -1.21, T + 2.35, (0, -1), ["480 VOLT"], 0.6, 0.2, "paint#b3271f@0.1"); m = b.on(12.4, -6, T); m.box((12.6, -10.6, T), (13.6, -2.6, T + 0.012), P.DARK, "z-")
    for i, (x, y) in enumerate(((13.9, -13.2), (13.9, -15.2), (13.9, -17.2), (11.2, -14.2), (11.2, -16.6))):
        m = crew.thing("batteries", x, y, T, 1.7, 0.8, 1.35, 2, HP if x > 12 else 0, build="metalSheet"); [m.box((-0.85, -0.4, z), (0.85, 0.4, z + 0.05), STEEL) for z in (0.12, 0.78)]; [m.box((a * 0.85 - 0.03, c * 0.38 - 0.03, 0), (a * 0.85 + 0.03, c * 0.38 + 0.03, 1.2), STEEL, "z-") for a in (-1, 1) for c in (-1, 1)]
        for z in (0.17, 0.83): [(m.box((-0.78 + 0.27 * k, q * 0.2 - 0.15, z), (-0.56 + 0.27 * k, q * 0.2 + 0.15, z + 0.38), ("paint#d8d6c8@0.15", "paint#3a4a56@0.2")[i % 2], "z-"), m.box((-0.72 + 0.27 * k, q * 0.2 - 0.03, z + 0.38), (-0.68 + 0.27 * k, q * 0.2 + 0.03, z + 0.42), ("paint#b3271f@0.1", P.DARK)[k % 2])) for k in range(6) for q in (-1, 1)]
    for i in range(3): m = crew.on(9.1, -12.4 - 0.75 * i, T); m.box((-0.3, -0.3, 0), (0.3, 0.3, 0.5), P.CARD, "z-"); m.box((-0.3, -0.02, 0.5), (0.3, 0.02, 0.502), PAPER)
    P.rack(crew, 14.4, -23.4, T, 2, HP, 2.4, 0.5, 2.0); draped = crew.thing("spare", 13.9, -20.0, T, 1.2, 1.2, 1.0, 2, 0.2, build="woodPost"); P.pallet(draped, 0, 0, 0); draped.tube((-0.45, 0, 0.55), (0.45, 0, 0.55), 0.38, "paint#2f6b86@0.3", 14); P.rack(crew, 8.65, 4.9, T, 2, -HP, 2.0, 0.5, 2.0)


def runs(g):
    """What crosses every room of the wing: an air duct, two pipes on the long wall, a tray with cables, walking lines on the floor."""
    b, crew = g["b"], g["CREW"]; levels = ((g["G"], g["M"] - 0.25, 0), (g["M"], g["T"] - 0.3, 1), (g["T"], g["R"] - 0.3, 2))
    for z0, z1, k in levels:
        for y0, y1 in ((-21.25, -16.3), (-16.3, -11.32), (-11.08, -6.2), (-6.2, -1.22)):
            y = (y0 + y1) / 2; m = b.above(9.3, y, z0)
            if k != 0 or y0 > -12: m.tube((9.35, y0, z1 - 0.36), (9.35, y1, z1 - 0.36), 0.24, "steel#b9bfba@0.2", 12, caps=False); [m.tube((9.35, y0 + (y1 - y0) * (i + 0.5) / 3, z1 - 0.36), (9.35, y0 + (y1 - y0) * (i + 0.5) / 3 + 0.05, z1 - 0.36), 0.26, GALV, 12) for i in range(3)]; m.box((9.2, y - 0.25, z1 - 0.72), (9.5, y + 0.25, z1 - 0.58), GALV, "z+")
            m = b.above(14.4, y, z0); [pipe(m, [(14.72 - 0.26 * j, y0, z1 - 0.3), (14.72 - 0.26 * j, y1, z1 - 0.3)], 0.08, band, 2.4, sides=7) for j, band in enumerate((COLD, WARM))]; [m.box((14.3, y0 + (y1 - y0) * i / 2 + 0.6, z1 - 0.42), (14.85, y0 + (y1 - y0) * i / 2 + 0.65, z1 - 0.38), STEEL) for i in range(2)]
            m = b.above(12.0, y, z0); m.box((11.85, y0, z1 - 0.16), (11.88, y1, z1 - 0.06), GALV, "y- y+"); m.box((12.12, y0, z1 - 0.16), (12.15, y1, z1 - 0.06), GALV, "y- y+"); m.box((11.85, y0, z1 - 0.17), (12.15, y1, z1 - 0.15), GALV, "y- y+")
            if k != 1: m = b.on(9.6, y, z0); [m.face([(x - 0.04, y0, z0 + 0.005), (x + 0.04, y0, z0 + 0.005), (x + 0.04, y1, z0 + 0.005), (x - 0.04, y1, z0 + 0.005)], YELLOW, (0, 0, 1)) for x in (9.05, 10.35)]
    # Rugs, notices, the small things of people who sit here at night.
    M, T, G = g["M"], g["T"], g["G"]; m = b.on(10.6, -5.2, M); m.face([(9.0, -7.3, M + 0.006), (12.3, -7.3, M + 0.006), (12.3, -3.2, M + 0.006), (9.0, -3.2, M + 0.006)], "carpet#7d4a3e@0.4", (0, 0, 1)); m = b.on(12.6, -13.2, M); m.face([(11.0, -14.6, M + 0.006), (14.0, -14.6, M + 0.006), (14.0, -11.8, M + 0.006), (11.0, -11.8, M + 0.006)], "carpet#4f6672@0.4", (0, 0, 1))
    x = 14.845; b.poster(x, -2.4, G, (-1, 0), ["TOOLS HAVE", "A HOME"], ["THIS IS NOT IT"], 0.6, 0.85, "paint#e0c24a@0.2", "paint#1b1b1c@0.1"); b.cork(x, -9.4, G, (-1, 0), 1.3, 0.9, 4, 1.3); b.poster(x, -6.2, M, (-1, 0), ["SOFTBALL"], ["CHILLERS 11", "PLUMBERS 3"], 0.6, 0.85, "paint#ece6d6@0.1", "paint#2b6ca3@0.1"); b.clock(x, -5.4, M, (-1, 0), 2.35); b.poster(x, -11.9, T, (-1, 0), ["ACID"], ["RINSE", "THEN RUN"], 0.6, 0.85, "paint#ece6d6@0.1", "paint#b3271f@0.1"); P.extinguisher(crew, x, -12.0, G, (-1, 0)); P.framed(crew, x, -17.6, M + 1.45, (-1, 0), 1.6, 0.9, 6)


# ---- The loft over the machines.
def loft(g):
    b, crew, T, R = (g[k] for k in ("b", "CREW", "T", "R"))
    for i, (x, y) in enumerate(((-4.6, 1.6), (-3.0, 1.6), (-1.4, 1.6))):  # plate heat exchangers
        m = crew.thing("plates", x, y, T, 0.85, 2.0, 1.95, 2, build="metalSheet"); BLUE = "paint#2b5f86@0.3"; [m.box((-0.42, y0, 0.05), (0.42, y0 + 0.09, 1.9), BLUE, "z-") for y0 in (-0.98, 0.7)]; [m.box((-0.36, -0.89 + 0.053 * k, 0.15), (0.36, -0.875 + 0.053 * k, 1.75), INOX2, "z- z+") for k in range(30)]; [m.tube((u, -1.0, z), (u, 0.95, z), 0.022, INOX, 5) for u in (-0.39, 0.39) for z in (0.3, 0.85, 1.4)]; m.box((-0.05, -0.98, 1.85), (0.05, 0.98, 1.95), BLUE)
        [pipe(m, [(u, -0.98, z), (u, -1.25, z), (u, -1.25, 2.9 + 0.35 * (z > 1))], 0.1, band, 1.2, sides=8) for u, z, band in ((-0.2, 0.45, COLD), (0.2, 1.5, WARM))]
    m = b.above(-3, 0.2, T); [pipe(m, [(-5.6, 0.35, z), (3.0, 0.35, z)], 0.17, band, 2.0) for z, band in ((T + 2.95, COLD), (T + 3.3, WARM))]
    m = crew.thing("drum", -13.6, 4.15, T, 1.7, 4.2, 2.0, 2, build="metalSheet"); m.tube((0, -1.8, 1.15), (0, 1.8, 1.15), 0.78, LAGGED, 18); [m.tube((0, q * 1.8, 1.15), (0, q * 2.05, 1.15), 0.78, LAGGED, 18, 0.45) for q in (-1, 1)]; [m.tube((0, v, 1.15), (0, v + 0.14, 1.15), 0.795, band, 18, caps=False) for v, band in ((-1.2, COLD), (0.0, COLD), (1.1, COLD))]; [m.box((-0.6, v - 0.12, 0), (0.6, v + 0.12, 0.7), "concrete#b3afa4@0.4", "z-") for v in (-1.2, 1.2)]; m.text("EXPANSION", (0.8, 0, 1.1), 0.25, INK, 0.004, right=(0, 1, 0), fit=2.0)
    for i, (x, y) in enumerate(((1.6, 5.9), (4.9, 1.2))):  # air handlers
        t = 0 if i == 0 else HP; m = crew.thing("handler", x, y, T, 3.4, 1.5, 1.9, 2, t, build="metalSheet"); m.box((-1.7, -0.75, 0.12), (1.7, 0.75, 1.9), "paint#b9beb4@0.3", "z-"); [m.box((-1.62 + 1.1 * k, -0.77, 0.25), (-0.6 + 1.1 * k, -0.75, 1.8), "paint#a9afa4@0.3", "y+") for k in range(3)]; [m.box((-0.72 + 1.1 * k, -0.8, 0.95), (-0.68 + 1.1 * k, -0.77, 1.15), P.DARK, "y+") for k in range(3)]; m.box((-1.0, -0.4, 1.9), (-0.2, 0.4, 3.6), "steel#aeb4b0@0.25", "z- z+")
    m = b.above(1, 6, T); m.box((-6.0, 5.6, T + 2.9), (1.4, 6.3, T + 3.5), "steel#aeb4b0@0.25"); [m.box((-6.0 + 1.2 * k, 5.57, T + 2.87), (-5.95 + 1.2 * k, 6.33, T + 3.53), GALV) for k in range(7)]; [m.box((-5.2 + 2.4 * k, 5.58, T + 3.05), (-4.5 + 2.4 * k, 5.6, T + 3.35), P.DARK, "y+") for k in range(3)]
    for i, (x, y) in enumerate(((-8.6, 6.9), (6.9, 6.8), (6.9, 5.4))): m = crew.thing("filters", x, y, T, 1.2, 0.8, 1.3, 2, 0.1 * i, build="woodPost"); P.pallet(m, 0, 0, 0); [m.box((-0.56, -0.36 + 0.12 * k, 0.14), (0.56, -0.28 + 0.12 * k, 1.2 - 0.08 * (k % 3)), "canvas#e2ded0@0.15" if k % 2 else CARD, "z-") for k in range(6)]
    b.poster(-11.2, g["N"] - 0.355, T, (0, -1), ["HOIST"], ["2 TONS", "NOT 3"], 0.6, 0.8, "paint#e0c24a@0.2", "paint#1b1b1c@0.1"); P.bucket(b.on(-6, -2.4, T), -5.6, -2.6, T, True); m = crew.thing("toolbox", -5.8, 2.9, T, 0.8, 0.5, 0.9, 2, HP, build="metalSheet"); m.box((-0.4, -0.25, 0.1), (0.4, 0.25, 0.9), "paint#b53a2b@0.3"); [m.box((-0.37, 0.25, 0.14 + 0.15 * j), (0.37, 0.265, 0.26 + 0.15 * j), "paint#c74a39@0.3", "y-") for j in range(5)]


# ---- Rain behind the wall: two towers at work, the middle one stripped.
def towers(g):
    b, crew, kit, G, T, C0, S = (g[k] for k in ("b", "CREW", "kit", "G", "T", "C0", "S")); r = random.Random(11); WATER, DEEP = "paint#7fa6a8@0.02", "paint#4f7478@0.05"
    for k, (y0, y1) in enumerate(((-31.1, -24.95), (-18.15, -11.95))):
        x0, x1 = C0 + 0.36, 6.05
        for j in range(3):  # the pool, one sheet to a floor panel
            for i in range(2): a, c, e, f = x0 + (x1 - x0) * i / 2, x0 + (x1 - x0) * (i + 1) / 2, y0 + (y1 - y0) * j / 3, y0 + (y1 - y0) * (j + 1) / 3; m = b.on((a + c) / 2, (e + f) / 2, G); m.face([(a, e, G + 0.14), (c, e, G + 0.14), (c, f, G + 0.14), (a, f, G + 0.14)], DEEP, (0, 0, 1)); [m.lathe([(q, 0.0), (q - 0.02, 0.0)], (r.uniform(a + 0.3, c - 0.3), r.uniform(e + 0.3, f - 0.3), G + 0.146), FROST, 8) for q in (0.12, 0.2, 0.28, 0.16)]
        # The packing the water runs down over, on beams between the walls, and the drops under it.
        for j in range(2):
            e, f = y0 + (y1 - y0) * j / 2, y0 + (y1 - y0) * (j + 1) / 2; p = kit.slab(f"fill.{k}{j}", x0 - 0.02, e, x1 + 0.04, f, 6.6, 2.4, "steelDeck", 1, "paint#8a9c92@0.6", "paint#6f8278@0.65"); m = P.Held(p, True)
            for i in range(20): u = x0 + 0.05 + i * (x1 - x0 - 0.1) / 19; m.box((u - 0.012, e, 4.12), (u + 0.012, f, 4.2), "paint#93a69b@0.6", "z+ y- y+")
            for _ in range(95): x, y, z = r.uniform(x0 + 0.1, x1 - 0.1), r.uniform(e + 0.1, f - 0.1), r.uniform(0.8, 3.6); m.box((x - 0.006, y - 0.006, z), (x + 0.006, y + 0.006, z + r.uniform(0.15, 0.5)), ICE2, "z- z+")
    # The empty one: bare walls with the marks of the packing, a drained floor, the fan on two trestles.
    y = -21.55; m = crew.thing("rotor", 3.3, y + 1.2, G, 1.9, 1.9, 0.75, 0, 0.3, build="metalSheet"); rotor(m, 0, 0, 0.62, 1.42, 7); [m.box((q * 0.5 - 0.05, -0.6, 0), (q * 0.5 + 0.05, 0.6, 0.48), OLDWOOD, "z-") for q in (-1, 1)]; m = b.on(3.6, y, G)
    for q, yy in ((1, -24.69), (-1, -18.41)): m = P.Held(min((p for p in kit.panels if p.name.startswith("k2" if q > 0 else "k3")), key=lambda p: abs(p.center[0] - 3.8)), True); [m.box((C0 + 0.4, min(yy, yy + q * 0.02), z), (6.0, max(yy, yy + q * 0.02), z + 0.06), "steel#7a5b3e@0.7", "x- x+") for z in (4.0, 5.3, 6.6)]
    m = b.on(3.0, -23.8, G); [m.box((1.9 + 0.1 * i, -24.5 + 0.13 * i, G + 0.09 * i), (3.5 + 0.1 * i, -23.5 + 0.13 * i, G + 0.09 * i + 0.08), "paint#8a9c92@0.6", "z-") for i in range(5)]; P.bucket(m, 5.3, -23.4, G, False)
    m = b.above(7.1, -22, G)
    for y0, y1 in ((-31.0, -26.5), (-26.5, -22.0), (-22.0, -17.5), (-17.5, -12.1)): m = b.above(7.1, (y0 + y1) / 2, 3.0); pipe(m, [(6.75, y0, 6.6), (6.75, y1, 6.6)], 0.2, WARM, 2.0); pipe(m, [(7.4, y0, 6.6), (7.4, y1, 6.6)], 0.2, COLD, 2.0); m.beam((6.35, (y0 + y1) / 2, 6.3), (7.95, (y0 + y1) / 2, 6.3), 0.06, 0.08, STEEL)
    for y, w in ((-28.0, "1"), (-21.6, "2"), (-15.0, "3")): p = min((p for p in kit.panels if p.name.startswith("k1.")), key=lambda p: abs(p.center[1] - y)); P.Held(p, True).text("TOWER " + w, (6.33, y, G + 2.75), 0.3, "paint#2b6ca3@0.3", 0.004, right=(0, 1, 0), fit=1.2)


def lookout(g):
    b, crew, R, S = (g[k] for k in ("b", "CREW", "R", "S")); m = crew.thing("glass", 9.6, -22.9, R, 0.5, 0.5, 1.5, 3, 0.6, build="metalSheet"); [m.beam((0.35 * math.cos(k * TAU / 3), 0.35 * math.sin(k * TAU / 3), 0), (0, 0, 1.1), 0.03, 0.03, WOOD2) for k in range(3)]; m.tube((0, -0.4, 1.2), (0, 0.45, 1.4), 0.06, "steel#b59a4f@0.25", 10, 0.08)
    P.table(crew, 9.2, -29.4, R, 1.6, 0.8, 3, HP); m = crew.on(9.2, -29.4, R); m.box((-0.3, -0.5, 0.75), (0.3, 0.4, 0.755), "paint#d8ceb0@0.2"); P.chair(crew.on(10.0, -29.2, R, HP), 0, 0, 0, 0, WOOD); [m.box((-0.2 + 0.1 * i, -0.3 + 0.2 * i, 0.756), (0.0 + 0.1 * i, -0.28 + 0.2 * i, 0.758), "paint#b3271f@0.1") for i in range(3)]; b.shelf("shelf.top", 13.6, -21.98, 14.8, -21.7, R, 1.7, 3, face=(0, -1))


def lights(g):
    b, crew, G, M, T, R = (g[k] for k in ("b", "CREW", "G", "M", "T", "R")); COOL = "#e6f0f4"
    def bell(x, y, z, top, circuit, power=1300, rad=12): m = b.above(x, y, z); m.beam((x, y, z + 0.3), (x, y, top), 0.025, 0.025, STEEL, up=(1, 0, 0), caps=False); m.lathe([(0.27, 0.0), (0.24, 0.12), (0.1, 0.28), (0.08, 0.4), (0.0, 0.42)], (x, y, z), "paint#4c6a72@0.25", 12); m.face([(x + 0.23 * math.cos(-k * TAU / 10), y + 0.23 * math.sin(-k * TAU / 10), z + 0.03) for k in range(10)], GLOWCOLD, (0, 0, -1)); crew.lamp(x, y, z - 0.3, COOL, power, rad, circuit)
    for x in (-14.4, -10.5, -6.4, -2.3): bell(x, 4.6 if x < -14 else 2.0, 4.9, T - 0.3, "hall")
    bell(1.8, 2.8, 4.9, T - 0.3, "hall")
    for x, y in ((-12.5, -2.45), (-5.6, -2.4), (0.6, -2.4)): m = b.above(x, y, M); P.tube_light(crew, x, y, 7.6 if x > -9 else 7.6, 1.4, 0, "hall", 700, 8) if x > -9 else None
    for x, y in ((5.6, 6.3), (5.6, 2.4), (5.6, -2.2)): P.tube_light(crew, x, y, M - 0.25, 1.5, 0, "hall", 760, 8); P.tube_light(crew, x, y, T - 0.3, 1.5, 0, "control", 620, 8)
    for z, st in ((M - 0.25, "wing ground"), (T - 0.3, "wing gallery"), (R - 0.3, "wing loft")):
        for x, y in ((10.2, 3.4), (11.6, -6.2), (11.4, -16.0), (10.2, -26.0)): P.tube_light(crew, x, y, z if not (z > 12 and y < -21) else R - 0.25, 1.6, HP, st, 950, 9)
    for x, y in ((-13.0, 2.4), (-4.4, 3.8), (1.6, 3.4), (5.4, -1.8), (-6.0, -2.2)): P.tube_light(crew, x, y, R - 0.3, 1.7, 0, "loft", 900, 9)
    for y in (-28.0, -21.6, -15.2): crew.lamp(7.1, y, 3.6, COOL, 560, 8, "alley")
    crew.lamp(3.8, -28.0, 3.2, "#bfe0e6", 380, 7, "alley"); crew.lamp(3.8, -15.0, 3.2, "#bfe0e6", 380, 7, "alley"); crew.lamp(3.9, -21.6, 5.0, COOL, 520, 9, "alley"); crew.lamp(11.4, -26.0, R + 2.4, "#ffe0b0", 520, 9, "look-out"); crew.lamp(0.4, -7.6, 4.6, "#ffe0b0", 520, 10, "yard"); crew.lamp(-9.0, -5.0, 4.6, "#ffe0b0", 520, 10, "yard")


# ---- The army.
def icicles(m, pts, r, top=0.0, seed=0):
    q = random.Random(seed)
    for x, y, z in pts: l = q.uniform(0.25, 1.1); m.tube((x, y, z), (x + q.uniform(-0.02, 0.02), y, z - l), 0.045 + 0.02 * q.random(), (ICE, ICE2)[q.random() < 0.5], 5, 0.004, caps=False)


def carcass(m, x, y, z, k=0):
    """A side of beef on a hook."""
    m.beam((x, y, z), (x, y, z - 0.25), 0.02, 0.02, IRON, caps=False); RED, FAT = "canvas#8a3a30@0.35", "canvas#d6c3a6@0.3"; rows = []
    for i, (w, t) in enumerate(((0.08, 0.06), (0.17, 0.1), (0.21, 0.14), (0.24, 0.17), (0.25, 0.17), (0.21, 0.13), (0.14, 0.1), (0.05, 0.05))): zz = z - 0.22 - i * 0.2; rows.append([(x + w * math.cos(a), y + t * math.sin(a), zz) for a in (j * TAU / 8 + 0.2 * k for j in range(9))])
    for lo, hi, tone in ((0, 5, RED), (4, 9, FAT)): m.grid([row[lo:hi] for row in rows], tone, (0, 1 if lo == 0 else -1, 0))
    [m.box((x - 0.16, y - 0.175, z - 0.75 - 0.11 * j), (x + 0.16, y - 0.15, z - 0.72 - 0.11 * j), FAT, "y+") for j in range(5)]


def icewall(crew, x, y, z, turn, n, rows, gap=(), set_="occupied"):
    """A breastwork of sawn ice blocks, each a little out of line."""
    w = n * 0.62; m = crew.thing("icewall", x, y, z, w, 0.5, rows * 0.36, 0, turn, build="limestone", set_=set_); r = crew.rnd
    for j in range(rows):
        for i in range(n - (j % 2)):
            if j == rows - 1 and (i + 1) % 3 == 0: continue
            u = -w / 2 + 0.31 + 0.62 * i + 0.31 * (j % 2); d = r.uniform(-0.02, 0.02); m.box((u - 0.3, -0.24 + d, 0.36 * j), (u + 0.3, 0.24 + d, 0.36 * j + 0.35), (ICE, ICE2, "paint#a5cbdb@0.05")[r.randrange(3)], "z-")
    return m


def larder(g):
    kit, b, crew, G, M, T, N, YS, X8 = (g[k] for k in ("kit", "b", "CREW", "G", "M", "T", "N", "YS", "X8")); r = random.Random(5); F, SNOWY = "canvas#6b5842@0.6", "paint#dfeaee@0.1"
    def layer(name, pts, z, tone, h=0.05, sup=None): xs, ys = [p[0] for p in pts], [p[1] for p in pts]; p = kit.panel(name, "rail", "slab", ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, z + 0.02), 0, 0, (0.3, 0.04, 0.3), 0, set="occupied"); m = P.Held(p, True); m.face([(x, y, z + 0.012) for x, y in pts], tone, (0, 0, 1)); return m
    # Ice on the floor of the lanes: sheets with ragged edges, snow blown in by the big door, drifts at the machines.
    for k, (cx, cy, a, c) in enumerate(((-12.6, -0.55, 2.3, 0.8), (-7.6, -0.8, 2.6, 0.75), (-2.6, -0.6, 2.4, 0.8), (-10.4, 6.3, 3.6, 0.7), (-3.0, 6.4, 3.5, 0.65), (2.3, 2.2, 0.95, 2.6))):
        n = 14; layer(f"ice.{k}", [(cx + a * math.cos(i * TAU / n) * r.uniform(0.82, 1.08), cy + c * math.sin(i * TAU / n) * r.uniform(0.82, 1.08)) for i in range(n)], G, (ICE, ICE2)[k % 2])
    # Icicles from the mains and the gallery, frost over the chillers.
    p = kit.panel("icicles.0", "rail", "slab", (-6.0, 6.6, 5.0), 0, 0, (17.6, 1.2, 1.2), 1, set="occupied", supports="col.0,col.1,col.2"); m = P.Held(p, True); icicles(m, [(r.uniform(-14.8, 2.9), y + r.uniform(-0.05, 0.05), 5.12) for y in (6.25, 6.95) for _ in range(34)], r, seed=1)
    p = kit.panel("icicles.1", "rail", "railing", (-2.0, -1.45, 4.0), 0, 0, (10.0, 0.7, 0.1), 1, set="occupied", supports="cg.0,cg.1"); m = P.Held(p, True); icicles(m, [(r.uniform(-6.9, 3.0), -1.45, 4.28) for _ in range(34)], r, seed=2)
    for i, x in enumerate(CHX):
        if i == 1: continue
        p = kit.panel(f"frost.{i}", "rail", "slab", (x, 2.85, G + 2.4), 0, 0, (1.0, 0.2, 1.6), 0, set="occupied", supports=f"chiller.{i + 1}"); m = P.Held(p, True); ring = lambda rr, y: [(x + rr * math.cos(a), y, G + 1.75 + rr * math.sin(a)) for a in (0.25 + j * (PI - 0.5) / 8 for j in range(9))]; m.grid([ring(0.47 + 0.03 * math.sin(j * 2.2 + i), 2.0 + 0.16 * j) for j in range(6)], SNOW, (0, 0, 1)); m.grid([ring(0.6, 2.93), ring(0.62, 3.05), ring(0.58, 3.22)], SNOW, (0, 0, 1)); icicles(m, [(x + q * 0.46, 2.0 + 0.1 * j, G + 1.86) for q in (-1, 1) for j in range(9)], r, seed=i + 9)
    # Meat on the mains, two rows between which one has to duck.
    for i, (x0, x1) in enumerate(((-15.0, -11.2), (-6.0, -2.7))):
        p = kit.panel(f"meat.{i}", "parapet", "woodDoor", ((x0 + x1) / 2, 6.95, 2.95), 0, 0, (x1 - x0, 1.7, 0.4), 0, set="occupied", supports="col.0,col.1,col.2"); m = P.Held(p, True); m.beam((x0, 6.95, 3.95), (x1, 6.95, 3.95), 0.06, 0.06, IRON); [m.beam((x, 6.95, 3.95), (x, 6.95, 5.1), 0.02, 0.02, IRON, caps=False) for x in (x0 + 0.2, x1 - 0.2)]; [carcass(m, x0 + 0.35 + 0.6 * k, 6.95, 3.92, k) for k in range(int((x1 - x0) / 0.6))]
    # A fort of ice blocks before the big door, a sledge with a new load, saws.
    icewall(crew, 2.5, 4.0, G, HP, 3, 3)
    m = crew.thing("sledge", -14.2, 0.6, G, 1.1, 1.9, 0.95, 0, 0.12); [m.box((q * 0.45 - 0.04, -1.0, 0), (q * 0.45 + 0.04, 0.95, 0.14), "planks#5f4631@0.4", "z-") for q in (-1, 1)]; [m.box((-0.5, -0.85 + 0.35 * j, 0.14), (0.5, -0.65 + 0.35 * j, 0.19), "planks#6b4a30@0.4") for j in range(6)]; [m.box((-0.45 + 0.46 * a, -0.85 + 0.62 * c, 0.2 + 0.36 * e), (-0.02 + 0.46 * a, -0.27 + 0.62 * c, 0.54 + 0.36 * e), (ICE, ICE2)[(a + c + e) % 2], "z-") for a in range(2) for c in range(3) for e in range(2) if not (e and c == 2)]
    # The block that nobody dares to saw: the bronze cat of some fountain, frozen in the middle of a leap.
    m = crew.thing("block", 5.2, -2.3, G, 1.5, 0.8, 1.55, 0, 0.0, build="limestone"); m.box((-0.75, -0.4, 0), (0.75, 0.4, 0.16), ICE, "z-"); BR = "steel#8a6a35@0.4"
    rows = [[(u + w * 0.0, w * math.cos(a), z + w * 1.05 * math.sin(a)) for a in (j * TAU / 8 for j in range(9))] for u, z, w in ((-0.5, 0.72, 0.04), (-0.42, 0.72, 0.14), (-0.15, 0.78, 0.13), (0.12, 0.9, 0.15), (0.3, 1.02, 0.1), (0.4, 1.12, 0.12), (0.55, 1.13, 0.09), (0.62, 1.1, 0.02))]; m.grid(rows, BR, (0, 1, 0)); [m.beam(a, c, 0.07, 0.06, BR) for a, c in (((-0.42, 0.08, 0.7), (-0.6, 0.08, 0.3)), ((-0.42, -0.08, 0.7), (-0.52, -0.08, 0.25)), ((0.18, 0.08, 0.85), (0.5, 0.08, 0.6)), ((0.18, -0.08, 0.85), (0.55, -0.08, 0.72)))]; [m.beam((0.42, q * 0.07, 1.2), (0.4, q * 0.08, 1.3), 0.04, 0.03, BR) for q in (-1, 1)]
    for a, c in ((-1, -1), (-1, 1), (1, -1), (1, 1)): m.beam((a * 0.72, c * 0.38, 0.16), (a * 0.72, c * 0.38, 1.55), 0.05, 0.05, ICE2, up=(1, 0, 0), caps=False)
    [m.box((-0.75, q * 0.38 - 0.02, z), (0.75, q * 0.38 + 0.02, z + 0.04), ICE2) for q in (-1, 1) for z in (0.16, 1.51)]; [m.quad((-0.7 + 0.35 * i, q * 0.4, 0.2), (-0.62 + 0.35 * i, q * 0.4, 0.2), (-0.42 + 0.35 * i, q * 0.4, 1.5), (-0.5 + 0.35 * i, q * 0.4, 1.5), ICE2, (0, q, 0)) for i in range(4) for q in (-1, 1)]
    # Barrels and fish in the pump bay, guards round a fire on the gallery, furs over the rail, the count of the stores in the control room.
    for i, (x, y) in enumerate(((7.2, 2.3), (7.2, 2.95), (4.0, 7.0), (6.75, 7.0), (7.45, 6.95))): m = crew.thing("barrel", x, y, G, 0.62, 0.62, 0.9, 0, 0.3 * i); P.barrel(m, 0, 0, 0); m.lathe([(0.24, 0.9), (0.12, 0.98), (0.0, 1.0)], (0, 0, 0), SNOWY, 8)
    m = crew.thing("fish", 10.4, 1.4, G, 1.5, 0.8, 0.8, 0, 0.05); [P.crate(m, 0, 0, 0.36 * j, 1.4, 0.75, 0.34) for j in range(2)]; m.box((-0.66, -0.33, 0.66), (0.66, 0.33, 0.72), SNOW, "z-"); [m.face([(-0.55 + 0.15 * i, -0.22, 0.735), (-0.49 + 0.15 * i, -0.02, 0.755), (-0.53 + 0.15 * i, 0.2, 0.735), (-0.46 + 0.15 * i, 0.28, 0.735), (-0.62 + 0.15 * i, 0.28, 0.735), (-0.57 + 0.15 * i, 0.2, 0.735), (-0.61 + 0.15 * i, -0.02, 0.755)][::-1], "steel#8fa0a6@0.15", (0, 0, 1)) for i in range(8)]
    P.fire_basket(crew, 2.4, -0.7, G, 0)
    for i, (x, t) in enumerate(((-5.4, 0.2), (0.6, -0.1))): p = kit.panel(f"furs.{i}", "rail", "railing", (x, -1.44, M + 0.7), 0, 0, (1.2, 0.8, 0.12), 1, set="occupied", supports="rail.g1.0" if any(q.name == "rail.g1.0" for q in kit.panels) else None); m = P.Held(p, True); [m.grid([[(x - 0.6 + 0.15 * j + 0.03 * math.sin(k * 2.0), -1.42 + q * (0.05 + 0.02 * math.sin(j * 2.1 + k)), M + 1.08 - 0.2 * k - (0.1 * abs(math.sin(j * 1.7)) if k == 4 else 0)) for j in range(9)] for k in range(5)], (F, "canvas#8a7a5e@0.6")[i], (0, q, 0)) for q in (-1, 1)]
    P.cloth(kit, "ban.hall", (-6.42, 2.66, 7.6), 1.5, 2.6, 0, "col.1", 1, True, 4); P.cloth(kit, "ban.west", (g["W"] - 0.12, 2.56, 7.9), 1.7, 2.6, HP, "pw.1.1", 1, False, 7)
    m = P.table(crew, 6.4, -1.6, M, 1.6, 0.8, 1, 0, "planks#5f4631@0.4", P.OLDWOOD, style="trestle", set_="occupied"); m.box((-0.5, -0.25, 0.75), (0.1, 0.2, 0.79), PAPER); [m.box((-0.45, -0.2 + 0.05 * i, 0.791), (-0.45 + r.uniform(0.2, 0.5), -0.19 + 0.05 * i, 0.793), INK) for i in range(7)]; P.candles(m, 0.5, 0.1, 0.75, 3, 2, 0.08); crew.lamp(6.8, -1.5, M + 1.3, "#ffb45e", 420, 7, "occupied")
    p = min((q for q in kit.panels if q.name.startswith("i1") and q.kind == "wall" and not q.props.get("opening")), key=lambda q: abs(q.center[1] - 4.0)); s = None
    [crew.lamp(x, y, z, "#9fd0f0", 420, 8, "occupied") for x, y, z in ((-10.5, 5.9, 2.0), (-2.4, 5.9, 2.0), (5.2, -1.6, 2.4))]
