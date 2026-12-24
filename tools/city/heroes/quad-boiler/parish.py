"""Furniture of the two student centres (quad-mccarty, quad-baptist): low tables, a piano, chairs in stacks, window seats, amplifiers, a rail of robes."""
import math

from plant import BLACK, PAPER, STEEL
from shell import rnd

OAK, PINE, DARK = "planks#8f6a40@0.3", "planks#b08a58@0.3", "planks#5e452f@0.35"
CLOTH = ("canvas#6b3a34@0.45", "canvas#5d6a4a@0.45", "canvas#7a6a4a@0.45", "canvas#3f5560@0.45")


def low_table(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), OAK); m.box((-w / 2 + 0.06, -d / 2 + 0.06, -0.05), (w / 2 - 0.06, d / 2 - 0.06, -0.03), OAK); [m.box((x - 0.03, y - 0.03, -hh / 2), (x + 0.03, y + 0.03, hh / 2 - 0.05), OAK, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06) for y in (-d / 2 + 0.06, d / 2 - 0.06)]


def piano(m, w, d, hh):
    q = -hh / 2; K = "planks#3f2a1c@0.25"; m.box((-w / 2, -d / 2 + 0.3, q), (w / 2, d / 2, hh / 2), K, "z-"); m.box((-w / 2, -d / 2, q + 0.6), (w / 2, -d / 2 + 0.3, q + 0.7), K); m.box((-w / 2 - 0.02, -d / 2 + 0.27, hh / 2 - 0.03), (w / 2 + 0.02, d / 2, hh / 2), K); [m.box((u, -d / 2, q), (u + 0.07, -d / 2 + 0.3, q + 0.6), K, "z- z+") for u in (-w / 2, w / 2 - 0.07)]
    m.box((-w / 2 + 0.08, -d / 2 + 0.02, q + 0.7), (w / 2 - 0.08, -d / 2 + 0.17, q + 0.722), "paint#ece7d8@0.1", "z-"); n = 36
    for i in range(n):
        if i % 7 not in (2, 6): x = -w / 2 + 0.08 + (w - 0.16) * (i + 1) / n; m.box((x - 0.007, -d / 2 + 0.08, q + 0.722), (x + 0.007, -d / 2 + 0.17, q + 0.734), BLACK, "z-")
    m.box((-0.3, -d / 2 + 0.24, q + 0.84), (0.3, -d / 2 + 0.29, q + 1.06), K); m.face([(-0.2, -d / 2 + 0.235, q + 0.85), (0.02, -d / 2 + 0.235, q + 0.85), (0.02, -d / 2 + 0.25, q + 1.12), (-0.2, -d / 2 + 0.25, q + 1.12)], PAPER, (0, -1, 0.1)); m.face([(0.03, -d / 2 + 0.235, q + 0.85), (0.24, -d / 2 + 0.235, q + 0.85), (0.24, -d / 2 + 0.25, q + 1.12), (0.03, -d / 2 + 0.25, q + 1.12)], PAPER, (0, -1, 0.1)); [m.beam((-0.18 + j * 0.23, -d / 2 + 0.232, q + 0.9 + i * 0.035), (0.0 + j * 0.23, -d / 2 + 0.232, q + 0.9 + i * 0.035), 0.002, 0.005, BLACK, caps=False) for i in range(6) for j in range(2)]


def stack(n, tone):
    """Metal chairs, one on another."""
    def fill(m, w, d, hh):
        q = -hh / 2
        for i in range(n): z, y = q + 0.44 + i * 0.075, -i * 0.012; m.box((-0.2, -0.2 + y, z), (0.2, 0.2 + y, z + 0.03), tone); m.box((-0.2, 0.2 + y, z + 0.22), (0.2, 0.225 + y, z + 0.4), tone); [m.beam((u, 0.21 + y, z), (u, 0.215 + y, z + 0.4), 0.02, 0.02, STEEL) for u in (-0.18, 0.18)]
        for u in (-0.18, 0.18):
            for v in (-0.18, 0.18): m.beam((u * 1.08, v * 1.08, q), (u, v, q + 0.44 + (n - 1) * 0.075), 0.022, 0.022, STEEL)
    return fill


def seat(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.09), PINE, "z-"); [m.box((-w / 2 + i * w / 4 + 0.01, -d / 2 + 0.01, hh / 2 - 0.09), (-w / 2 + (i + 1) * w / 4 - 0.01, d / 2 - 0.02, hh / 2), CLOTH[i % 4]) for i in range(4)]; [m.box((-w / 2 + i * w / 4 + 0.08, -d / 2 - 0.012, -hh / 2 + 0.05), (-w / 2 + (i + 1) * w / 4 - 0.08, -d / 2, hh / 2 - 0.14), OAK, "y+") for i in range(4)]


def amp(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), BLACK, "z-"); m.box((-w / 2 + 0.03, -d / 2 - 0.006, -hh / 2 + 0.03), (w / 2 - 0.03, -d / 2, hh / 2 - 0.12), "canvas#4a4640@0.4", "y+"); [m.tube((-w / 2 + 0.08 + i * 0.07, -d / 2 - 0.02, hh / 2 - 0.06), (-w / 2 + 0.08 + i * 0.07, -d / 2, hh / 2 - 0.06), 0.014, STEEL, 6) for i in range(int(w / 0.09))]


def costumes(m, w, d, hh): m.tube((-w / 2, 0, hh / 2), (w / 2, 0, hh / 2), 0.02, STEEL, 6); [(m.tube((u, 0, -hh / 2 + 0.05), (u, 0, hh / 2), 0.018, STEEL, 6), m.beam((u, -d / 2, -hh / 2 + 0.05), (u, d / 2, -hh / 2 + 0.05), 0.04, 0.04, STEEL)) for u in (-w / 2 + 0.05, w / 2 - 0.05)]; r = rnd(9); [m.grid([[(-w / 2 + 0.15 + i * 0.13 + 0.03 * math.sin(k * 2), a * (0.05 + 0.16 * t ** 0.5), hh / 2 - 0.06 - (0.9 + 0.3 * next(r)) * t) for a, k in ((-1, 0), (-0.5, 1), (0, 2), (0.5, 3), (1, 4))] for t in (0, 0.2, 1)], ("canvas#e4dcc4@0.3", "canvas#7a2f34@0.35", "canvas#5d6a4a@0.35", "canvas#3f5560@0.35", "canvas#b08a4a@0.35")[int(next(r) * 5)], (1, 0, 0)) for i in range(int((w - 0.3) / 0.13))]
