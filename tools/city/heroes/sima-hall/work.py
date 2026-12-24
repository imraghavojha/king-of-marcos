"""Traces of work on the sixth floor, in three places: masons at the mixer, drillers in the middle, fitters at the windows.

Nothing is added in the north half, in the south-west (x 13 to 19, y -15 to -8) or along the east windows: those stay quiet on purpose.
"""
import math

from plan import *
from lab import Frame
from props import PAPER, PLASTIC, RED, bench, bucket, cans, ladder, sawhorses, scraps
from yard import solid

K, Q = 6, Z[6]
DUST, SLURRY, MORTAR = "concrete#c0bbae@0.1", "granite#6d6c67@0", "concrete#8f8b81@0.1"
RED_LIGHT = "paint#ff2a1c@0!0.5"


def blot(x, y, a, b, mat, e, n=11, turn=0.0):
    F = Frame(x, y, turn); floor(K, x, y).face([(*F(a * math.cos(i * math.tau / n) * (0.72 + 0.4 * roll("work", x, i)), b * math.sin(i * math.tau / n) * (0.72 + 0.4 * roll("work", y, i))), Q + e) for i in range(n)], mat, (0, 0, 1))


def cable(points, mat, w=0.022):
    """A cable or hose that lies on the floor."""
    for a, b in zip(points, points[1:]): floor(K, *a).beam((*a, Q + 0.018), (*b, Q + 0.018), w, w, mat, caps=False)


def coil(x, y, r, mat, turns=2, z=Q):
    m = floor(K, x, y)
    for t in range(turns):
        q = [(x + (r - 0.05 * t) * math.cos(i * math.tau / 9 + t), y + (r - 0.05 * t) * math.sin(i * math.tau / 9 + t), z + 0.03 + 0.035 * t) for i in range(9)]
        for a, b in zip(q, q[1:] + q[:1]): m.beam(a, b, 0.03, 0.03, mat, caps=False)


def masons():
    """By the mixer (8, 3) and the wall that has just been begun."""
    blot(8.6, 2.3, 1.5, 0.9, DUST, 0.006, 13, 0.3); blot(8.1, 2.4, 0.7, 0.45, MORTAR, 0.01, 11); blot(12.6, 0.35, 2.2, 0.35, MORTAR, 0.008, 13)
    for i, (x, y, a) in enumerate(((10.4, 1.7, 0.3), (10.9, 1.5, 1.2), (12.9, 1.8, 0.1), (13.3, 1.75, 0.15), (13.1, 1.78, 0.1), (14.8, 0.2, 0.8), (9.9, 0.3, 2.0), (15.6, 1.75, 0.5))):  # single blocks along the wall
        F = Frame(x, y, a); z = Q + (0.2 if i == 4 else 0); F.box(floor(K, x, y), (-0.2, -0.1, z), (0.2, 0.1, z + 0.2), "block#aaa59b@0.18", "z-")
    for x in (11.9, 14.2):  # mortar on a board, on a bucket
        m = floor(K, x, -0.1); m.tube((x, -0.1, Q), (x, -0.1, Q + 0.34), 0.15, ORANGE, 8); Frame(x, -0.1, 0.4 + x).box(m, (-0.32, -0.32, Q + 0.34), (0.32, 0.32, Q + 0.365), PLY); m.lathe([(0.2, 0.0), (0.13, 0.09), (0.0, 0.13)], (x, -0.1, Q + 0.365), MORTAR, 7); m.face([(x + 0.05, -0.28, Q + 0.5), (x + 0.2, -0.36, Q + 0.4), (x + 0.12, -0.12, Q + 0.42)], STUD, (0.2, -0.6, 1)); m.beam((x + 0.05, -0.2, Q + 0.48), (x - 0.05, -0.1, Q + 0.56), 0.03, 0.03, LUMBER)
    m = floor(K, 11, 0.7)
    for x in (5.2, 9.0, 10.3, 17.2): m.beam((x, 0.82, Q), (x, 0.82, Q + 1.9), 0.035, 0.035, GALV, up=(1, 0, 0))  # profiles and the line between them
    for a, b in ((5.2, 9.0), (10.3, 17.2)): m.beam((a, 0.82, Q + 1.42), (b, 0.82, Q + 1.42), 0.008, 0.008, "paint#d6ff3a@0", caps=False)
    m.beam((13.6, 0.76, Q), (13.9, 0.6, Q + 1.18), 0.03, 0.06, YELLOW)  # a level against the wall
    for i, (x, y, a) in enumerate(((6.9, 2.0, 0.4), (7.2, 1.6, 1.9), (6.6, 1.7, 2.7))): F = Frame(x, y, a); floor(K, x, y).face([(*F(u, v), Q + 0.012 + 0.004 * i) for u, v in ((-0.35, -0.22), (0.3, -0.25), (0.36, 0.1), (0.1, 0.24), (-0.32, 0.2))], "canvas#c9c2ae@0.3", (0, 0, 1))  # empty sacks
    coil(6.9, 4.4, 0.32, "paint#2f7a48@0.2", 3); cable([(6.9, 4.1), (7.3, 3.7), (7.2, 3.2), (7.6, 2.7)], "paint#2f7a48@0.2", 0.03)
    for y in (-0.55, -0.15): cable_track([(8.8, 1.4 + y), (9.4, -0.2 + y), (11.0, -1.0 + y), (14.0, -1.2 + y), (16.8, -1.8 + y)])


def cable_track(way, mat=DUST):
    """The pale track of a barrow wheel."""
    for a, b in zip(way, way[1:]):
        l = math.dist(a, b); n = (-(b[1] - a[1]) / l * 0.035, (b[0] - a[0]) / l * 0.035); floor(K, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2).quad((a[0] - n[0], a[1] - n[1], Q + 0.005), (b[0] - n[0], b[1] - n[1], Q + 0.005), (b[0] + n[0], b[1] + n[1], Q + 0.005), (a[0] + n[0], a[1] + n[1], Q + 0.005), mat, (0, 0, 1))


def drillers():
    """In the middle: holes for pipes, a laser that still marks the line, rods in the ceiling, and where the crew sat."""
    x, y = 7.6, -4.8; m = floor(K, x, y); blot(x + 0.3, y - 0.2, 1.3, 0.8, SLURRY, 0.007, 13); blot(x - 0.6, y + 0.7, 0.6, 0.4, MORTAR, 0.009)
    for u, v in ((0.0, 0.0), (0.5, 0.0), (1.0, 0.0)): m.tube((x + u, y + v, Q + 0.004), (x + u, y + v, Q + 0.012), 0.13, "paint#0b0b0c@0", 10)
    m.box((x + 0.75, y - 0.62, Q), (x + 1.25, y - 0.24, Q + 0.05), DARK, "z-"); m.beam((x + 1.0, y - 0.45, Q + 0.05), (x + 1.0, y - 0.45, Q + 1.15), 0.07, 0.07, GALV, up=(1, 0, 0)); m.box((x + 0.89, y - 0.38, Q + 0.62), (x + 1.11, y + 0.1, Q + 0.86), "paint#b8232a@0.2"); m.tube((x + 1.0, y, Q + 0.02), (x + 1.0, y, Q + 0.62), 0.12, STUD, 10)  # the drill on its stand
    m.beam((x + 1.0, y - 0.45, Q + 0.7), (x + 1.3, y - 0.45, Q + 0.85), 0.03, 0.03, DARK)
    for i, (u, v, up) in enumerate(((-0.9, -0.3, 1), (-0.65, -0.55, 1), (-1.0, -0.75, 0))):  # the cores it cut
        if up: m.tube((x + u, y + v, Q), (x + u, y + v, Q + 0.28), 0.11, CONC, 9)
        else: m.tube((x + u, y + v, Q + 0.11), (x + u + 0.26, y + v + 0.1, Q + 0.11), 0.11, CONC, 9)
    bucket(K, x + 1.8, y - 0.7, 1); cable([(x + 1.0, y - 0.6), (x + 1.7, y - 1.3), (11.0, -6.4), (12.2, -6.2), (13.2, -5.2), (15.6, -3.4)], ORANGE); coil(12.7, -6.5, 0.26, ORANGE)
    lx, ly = 11.9, -4.2; m = floor(K, lx, ly)  # the laser on its tripod, and its line over the floor and up a column
    for i in range(3): a = 0.5 + 2.09 * i; m.beam((lx, ly, Q + 1.1), (lx + 0.42 * math.cos(a), ly + 0.42 * math.sin(a), Q), 0.03, 0.03, YELLOW, caps=False)
    m.box((lx - 0.08, ly - 0.08, Q + 1.1), (lx + 0.08, ly + 0.08, Q + 1.3), RED); m.box((lx - 0.085, ly - 0.03, Q + 1.18), (lx + 0.085, ly + 0.03, Q + 1.24), DARK, "z- z+")
    for a, b in ((5.0, 8.4), (8.4, 11.4), (12.4, 15.2), (15.2, 18.4)): floor(K, (a + b) / 2, ly).quad((a, ly - 0.004, Q + 0.013), (b, ly - 0.004, Q + 0.013), (b, ly + 0.004, Q + 0.013), (a, ly + 0.004, Q + 0.013), RED_LIGHT, (0, 0, 1))
    top = Z[7] - SLAB
    for i in range(10):  # threaded rods, set in pairs along that line
        u, v = 5.4 + 1.5 * (i // 2), -4.55 + 0.7 * (i % 2); h = 0.55 if i not in (3, 8) else 0.2; g = floor(7, u, v); g.beam((u, v, top - h), (u, v, top), 0.014, 0.014, GALV, up=(1, 0, 0), caps=False)
    for u in (5.4, 6.9): g = floor(7, u, -4.2); g.beam((u, -4.65, top - 0.55), (u, -3.75, top - 0.55), 0.04, 0.04, GALV)
    for i in range(6): u = 9.7 + 0.16 * i; m.tube((u, -2.1, Q), (u, -2.1, Q + 0.3 + 0.05 * (i % 2)), 0.028, "paint#c9ccc8@0.1", 6); m.tube((u, -2.1, Q + 0.3 + 0.05 * (i % 2)), (u, -2.1, Q + 0.34 + 0.05 * (i % 2)), 0.036, ORANGE, 6)  # capped pipes coming up through the slab
    bench(K, 10.4, -7.4, 0.15, 1.8); m = floor(K, 10.4, -8.2)  # the break
    for u, v in ((9.6, -8.4), (10.5, -8.6), (11.3, -8.2)): m.tube((u, v, Q), (u, v, Q + 0.37), 0.16, "paint#e4e2da@0.25", 8, 0.13)
    Frame(10.0, -7.45, 0.15).box(m, (-0.14, -0.09, Q + 0.45), (0.14, 0.09, Q + 0.64), DARK, "z-"); m.tube((10.6, -7.36, Q + 0.45), (10.6, -7.36, Q + 0.74), 0.045, "paint#2f6a4a@0.2", 7); m.tube((10.85, -7.3, Q + 0.45), (10.85, -7.3, Q + 0.55), 0.035, "paint#e8e4d8@0.1", 6); m.face([(10.95, -7.38, Q + 0.455), (11.2, -7.34, Q + 0.455), (11.16, -7.18, Q + 0.455), (10.92, -7.22, Q + 0.455)], PAPER, (0, 0, 1))
    ladder(K, 6.0, -3.0, 0.3)


def fitters():
    """At the south windows, beside the crates: one frame on trestles, its wrapping on the floor."""
    x, y = 22.4, -5.4; sawhorses("fit6", K, x, y, 0.1, PLY, False); F = Frame(x, y, 0.1); m = floor(K, x, y); z = Q + 0.86
    for a, b in (((-1.0, -0.42), (1.0, -0.42)), ((-1.0, 0.42), (1.0, 0.42)), ((-1.0, -0.42), (-1.0, 0.42)), ((1.0, -0.42), (1.0, 0.42)), ((0, -0.42), (0, 0.42))): m.beam(F(*a, z + 0.035), F(*b, z + 0.035), 0.07, 0.07, BRONZE)
    m.face([F(0.03, -0.39, z + 0.03), F(0.97, -0.39, z + 0.03), F(0.97, 0.39, z + 0.03), F(0.03, 0.39, z + 0.03)], "paint#5d7478@0.05", (0, 0, 1))
    for u in (0.3, 0.7): m.tube(F(u, 0, z + 0.03), F(u, 0, z + 0.07), 0.075, DARK, 8); m.beam(F(u, -0.09, z + 0.12), F(u, 0.09, z + 0.12), 0.03, 0.03, YELLOW)  # suction lifters
    blot(23.6, -7.3, 1.5, 0.8, PLASTIC, 0.012, 9, 0.5); blot(20.9, -6.9, 0.7, 0.5, "canvas#8fb6c4@0.1", 0.014, 8)
    for i, (u, v, a) in enumerate(((21.0, -3.8, 0.4), (21.4, -3.5, 1.4), (20.7, -4.2, 2.2), (23.9, -3.6, 0.9))): G = Frame(u, v, a); floor(K, u, v).face([(*G(p, q), Q + 0.012 + 0.003 * i) for p, q in ((-0.5, -0.06), (0.5, -0.06), (0.5, 0.06), (-0.5, 0.06))], PAPER, (0, 0, 1))
    m = floor(K, 24, -7.9)
    for i in range(6): u = 24.0 + 0.09 * i; m.tube((u, -8.0, Q), (u, -8.0, Q + 0.24), 0.028, "paint#d9d3c2@0.1" if i % 3 else ORANGE, 5); m.tube((u, -8.0, Q + 0.24), (u, -8.0, Q + 0.31), 0.012, DARK, 4, 0.004)
    m.box((24.7, -8.3, Q), (25.2, -7.9, Q + 0.32), "paint#c9b21e@0.25", "z-"); m.box((24.66, -8.34, Q + 0.32), (25.24, -7.86, Q + 0.38), DARK, "z-")
    ladder(K, 26.0, -7.6, 1.57); cable([(22.0, -4.4), (20.4, -3.2), (18.2, -3.0), (16.9, -2.9)], ORANGE); scraps(K, 22.6, -3.3, 1.0, 8)


def everything(): masons(); drillers(); fitters()
