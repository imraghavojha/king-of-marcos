"""Instruments and hall furniture for the music building. Every function draws on a Prop: local +y is the back of the thing, z = 0 the floor."""
import math

from north import BRASS, DARK, OAK, PAPER, RED, RUBBER, STEEL, WOOD, Dice, Prop, add, mul

EBONY, IVORY, FELT, SPRUCE, MAPLE, CASE = "paint#0f0f11@0.05", "paint#ece7d8@0.05", "canvas#4a1a20@0.15", "planks#a8763c@0.05", "planks#7a4320@0.05", "paint#1d1d20@0.3"
SILVER, SKIN, COPPER = "steel#b9bcbf@0.05", "paint#e2dccb@0.15", "steel#9c5a38@0.15"


def bent(p, points, r, material, sides=6):
    """Pipe through a line of points."""
    for a, b in zip(points, points[1:]): p.tube(a, b, r, material, sides, caps=False)


def page(p, x, y, z, w=0.21, h=0.29, up=(0, 0.25, 0.97), right=(1, 0, 0), staves=4, tone=PAPER, heads=2):
    """A sheet of music: five lines run together into a band, with a few dark heads on it."""
    n = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]); n = n if n[1] < 0 or abs(n[1]) < 0.2 else mul(n, 1); at = lambda u, v, o=0.0: add((x, y, z), add(mul(right, u), add(mul(up, v), mul(n, o))))
    p.face([at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h)], tone, n)
    for i in range(staves):
        v = h * (0.9 - 0.82 * (i + 0.5) / staves); p.face([at(-w * 0.42, v, 0.0015), at(w * 0.42, v, 0.0015), at(w * 0.42, v + h * 0.045, 0.0015), at(-w * 0.42, v + h * 0.045, 0.0015)], "paint#a9a498@0.1", n)
        for k in range(heads): u = w * (-0.32 + 0.4 * k + 0.04 * ((i * 3 + k) % 3)); q = v + h * 0.012 * ((i + k * 2) % 4); p.face([at(u, q, 0.003), at(u + 0.012, q, 0.003), at(u + 0.012, q + 0.01, 0.003), at(u, q + 0.01, 0.003)], EBONY, n)


def music_stand(p, high=1.05, sheets=1, tone=DARK):
    for i in range(3): a = 2 * math.pi * i / 3 + 0.4; p.beam((0, 0, 0.12), (0.24 * math.cos(a), 0.24 * math.sin(a), 0.01), 0.02, 0.012, tone, caps=False)
    p.tube((0, 0, 0.1), (0, 0, high), 0.011, tone, 4, caps=False); up = (0, 0.42, 0.907); q = lambda u, v, o=0.0: (u, 0.05 + up[1] * v - 0.907 * o, high - 0.02 + up[2] * v + 0.42 * o)
    p.sheet([q(-0.25, 0), q(0.25, 0), q(0.25, 0.33), q(-0.25, 0.33)], tone, (0, -0.907, 0.42)); p.face([q(-0.25, 0, 0), q(0.25, 0, 0), q(0.25, 0, 0.05), q(-0.25, 0, 0.05)], tone, (0, 0.2, 1))
    for i in range(sheets): page(p, *q(-0.11 * (sheets - 1) + 0.22 * i, 0.01, 0.004 + 0.002 * i), up=up)


def seat_row(m, w, d, h, n, cloth=RED, seed=1, back=OAK):
    """Folding hall seats side by side, tipped up, looking to +y. Middle of the mesh is the middle of the panel."""
    b = -h / 2; pitch = w / n; dice = Dice(seed)
    for i in range(n + 1):
        u = -w / 2 + pitch * i; m.box((u - 0.022, -d / 2 + 0.05, b), (u + 0.022, d / 2 - 0.02, b + 0.55), "paint#2c2826@0.2", "z- z+ y-"); m.face([(u - 0.03, -d / 2 + 0.05, b + 0.56), (u + 0.03, -d / 2 + 0.05, b + 0.56), (u + 0.03, d / 2 - 0.02, b + 0.56), (u - 0.03, d / 2 - 0.02, b + 0.56)], back, (0, 0, 1))
    for i in range(n):
        u0, u1 = -w / 2 + pitch * i + 0.028, -w / 2 + pitch * (i + 1) - 0.028; y0, y1 = -d / 2 + 0.05, -d / 2 - 0.05
        for (a, za), (c, zc), o, mat in (((y0 + 0.05, b + 0.36), (y1 + 0.05, b + h), 1, cloth), ((y0, b + 0.3), (y1, b + h), -1, back)): m.face([(u0, a, za), (u1, a, za), (u1, c, zc), (u0, c, zc)], mat, (0, o, 0.1 * o))
        m.face([(u0, y1, b + h), (u1, y1, b + h), (u1, y1 + 0.05, b + h), (u0, y1 + 0.05, b + h)], back, (0, 0, 1))
        if dice() < 0.88:
            lo, hi = b + 0.36, b + 0.78; y = -d / 2 + 0.16
            m.face([(u0, y + 0.08, lo), (u1, y + 0.08, lo), (u1, y + 0.03, hi), (u0, y + 0.03, hi)], back, (0, 1, 0.1)); m.face([(u0, y - 0.02, hi), (u1, y - 0.02, hi), (u1, y + 0.03, hi), (u0, y + 0.03, hi)], cloth, (0, 0, 1))
        else:  # one that no longer folds
            m.box((u0, -d / 2 + 0.07, b + 0.38), (u1, d / 2 + 0.05, b + 0.45), cloth)


RIM = [(-0.76, -0.78), (0.76, -0.78), (0.76, 0.30), (0.70, 0.62), (0.52, 0.92), (0.30, 1.20), (0.16, 1.52), (0.06, 1.78), (-0.14, 1.96), (-0.44, 2.00), (-0.68, 1.92), (-0.76, 1.70)]


def grand(p, lid=0.62):
    """A concert grand with its lid up. The rim is counter-clockwise from the bass end of the keys."""
    c = 0.62; rim = [(x, y - c) for x, y in RIM]; lo, hi = 0.60, 0.99
    for i, (a, b) in enumerate(zip(rim, rim[1:] + rim[:1])):
        n = (b[1] - a[1], a[0] - b[0], 0); top = 0.76 if i == 0 else hi; p.quad((*a, lo), (*b, lo), (*b, top), (*a, top), EBONY, n)
        if i: q0, q1 = (a[0] * 0.95, a[1] * 0.97), (b[0] * 0.95, b[1] * 0.97); p.quad((*q0, 0.86), (*q1, 0.86), (*q1, hi), (*q0, hi), EBONY, mul(n, -1)); p.quad((*a, hi), (*b, hi), (*q1, hi), (*q0, hi), EBONY, (0, 0, 1))
    inner = [q for q in rim if q[1] > -1.0]; plate = [(-0.72, -0.98), (0.72, -0.98), *[(x * 0.95, y * 0.97) for x, y in rim[2:]]]
    for x, y in ((0.0, 0.0),): p.face([(*q, 0.88) for q in plate], "paint#a87d34@0.1", (0, 0, 1)); p.face([(*q, lo) for q in rim], EBONY, (0, 0, -1))
    for i in range(14):  # strings, the bass crossing over
        t = i / 13; x0 = -0.62 + 1.28 * t; x1 = -0.55 + 0.62 * t; y1 = (1.86 if t < 0.3 else 1.86 - (t - 0.3) * 1.9) - c; p.quad((x0 - 0.004, -0.75, 0.905), (x0 + 0.004, -0.75, 0.905), (x1 + 0.004, y1, 0.905), (x1 - 0.004, y1, 0.905), COPPER if t < 0.3 else SILVER, (0, 0, 1))
    for x, y, a in ((-0.35, 0.2, 0.05), (0.05, 0.05, 0.25), (0.35, -0.2, 0.45)): p.beam((x, -0.85, 0.915), (x - a * 0.7, y + 0.6, 0.915), 0.04, 0.04, "paint#8f6a2c@0.1")
    p.box((-0.72, -1.0, 0.86), (0.72, -0.9, 0.965), EBONY)  # fall board with the keys in front of it
    p.box((-0.76, -1.4, 0.60), (0.76, -1.0, 0.70), EBONY); p.box((-0.62, -1.39, 0.70), (0.62, -1.24, 0.722), IVORY, "z-"); p.box((-0.62, -1.24, 0.70), (0.62, -1.0, 0.722), IVORY, "z-")
    for s in (-1, 1): p.box((s * 0.62, -1.4, 0.70), (s * 0.76, -1.0, 0.86), EBONY, "z-")
    for i in range(0, 52, 2): u = -0.62 + 1.24 * i / 52; p.quad((u - 0.001, -1.39, 0.7225), (u + 0.001, -1.39, 0.7225), (u + 0.001, -1.0, 0.7225), (u - 0.001, -1.0, 0.7225), "paint#8f8a7c@0", (0, 0, 1))
    for i in range(51):
        if i % 7 not in (1, 4): u = -0.62 + 1.24 * (i + 1) / 52; p.box((u - 0.0055, -1.23, 0.722), (u + 0.0055, -1.0, 0.735), EBONY, "z- y+")
    p.box((-0.33, -0.86, 0.99), (0.33, -0.83, 1.22), EBONY); [page(p, u, -0.87, 1.0, up=(0, 0.1, 0.99)) for u in (-0.12, 0.11)]
    ca, sa = math.cos(lid), math.sin(lid); up = lambda x, y, e=0.0: (-0.76 + (x + 0.76) * ca - e * sa, y, hi + 0.01 + (x + 0.76) * sa + e * ca); sheet = [q for q in [(-0.76, -0.80), (0.76, -0.80), *rim[2:]]]
    p.face([up(x, y, 0.025) for x, y in sheet], EBONY, (-sa, 0, ca)); p.face([up(x, y) for x, y in sheet], EBONY, (sa, 0, -ca))
    for a, b in zip(sheet, sheet[1:]): p.quad(up(*a), up(*b), up(*b, 0.025), up(*a, 0.025), EBONY, (b[1] - a[1], a[0] - b[0], 0))
    p.tube((0.66, -0.35, hi), up(0.42, -0.35), 0.012, EBONY, 6)
    for x, y in ((-0.62, -1.12), (0.62, -1.12), (-0.28, 0.98)): p.lathe([(0.05, 0.1), (0.05, 0.4), (0.08, 0.6)], EBONY, (x, y, 0), 7); p.tube((x - 0.02, y, 0.05), (x + 0.02, y, 0.05), 0.05, BRASS, 7)
    for s in (-0.1, 0.1): p.box((s - 0.015, -0.93, 0.12), (s + 0.015, -0.90, 0.6), EBONY)
    p.box((-0.15, -0.95, 0.08), (0.15, -0.86, 0.16), EBONY); [p.beam((s, -0.95, 0.1), (s, -1.1, 0.07), 0.03, 0.012, BRASS) for s in (-0.07, 0, 0.07)]


def piano_bench(p, wide=0.78, cover="canvas#151517@0.1"):
    p.box((-wide / 2, -0.17, 0.42), (wide / 2, 0.17, 0.5), cover)
    for u in (-1, 1):
        for v in (-1, 1): p.beam((u * (wide / 2 - 0.05), v * 0.13, 0), (u * (wide / 2 - 0.05), v * 0.13, 0.42), 0.04, 0.04, EBONY, up=(0, 1, 0), caps=False)


def upright(p, wood="planks#3a2218@0.08", music=True, open_=True, high=1.22):
    """Against a wall: its back is at +y = 0.3 and the player sits at -y."""
    w = 0.76; p.box((-w, -0.02, 0.0), (w, 0.3, high), wood, "z-"); p.box((-w - 0.02, -0.05, high), (w + 0.02, 0.31, high + 0.03), wood); p.box((-w, -0.32, 0.6), (w, -0.02, 0.69), wood)
    for s in (-1, 1): p.box((s * (w - 0.05), -0.32, 0.69), (s * w, -0.02, 0.86), wood, "z-"); p.box((s * (w - 0.07), -0.3, 0), (s * w, -0.02, 0.6), wood, "z- z+")
    if open_:
        p.box((-w + 0.06, -0.31, 0.69), (w - 0.06, -0.05, 0.712), IVORY, "z-")
        for i in range(36):
            if i % 7 not in (2, 6): u = -w + 0.06 + (2 * w - 0.12) * (i + 1) / 37; p.box((u - 0.007, -0.2, 0.712), (u + 0.007, -0.05, 0.726), EBONY, "z- y+")
        for i in range(37): u = -w + 0.06 + (2 * w - 0.12) * i / 37; p.quad((u - 0.001, -0.31, 0.713), (u + 0.001, -0.31, 0.713), (u + 0.001, -0.2, 0.713), (u - 0.001, -0.2, 0.713), "paint#8f8a7c@0", (0, 0, 1))
    else: p.box((-w + 0.05, -0.31, 0.69), (w - 0.05, -0.05, 0.8), wood, "z-")
    p.box((-0.35, -0.07, 0.92), (0.35, -0.045, 0.95), wood); p.quad((-w + 0.09, -0.022, 0.08), (w - 0.09, -0.022, 0.08), (w - 0.09, -0.022, 0.55), (-w + 0.09, -0.022, 0.55), "planks#2c1812@0.1", (0, -1, 0))
    if music: page(p, -0.12, -0.075, 0.95, up=(0, 0.16, 0.987)); page(p, 0.11, -0.075, 0.95, up=(0, 0.16, 0.987))
    for s in (-0.08, 0.02, 0.12): p.beam((s, -0.02, 0.07), (s, -0.14, 0.05), 0.035, 0.014, BRASS)


WAIST = [(0.0, 0.0), (0.36, 0.015), (0.49, 0.12), (0.47, 0.27), (0.34, 0.41), (0.31, 0.53), (0.38, 0.65), (0.40, 0.78), (0.30, 0.94), (0.0, 1.0)]


def viol(p, size=0.76, deep=0.12, wood=MAPLE, front=SPRUCE, pin=0.3, neck=0.62, bow=True):
    """Cello, bass or violin standing on its pin: `size` is the length of the body, the front looks to -y."""
    half = [(x * size * 0.58, z * size + pin) for x, z in WAIST]; ring = half + [(-x, z) for x, z in reversed(half[1:-1])]; y0, y1 = -deep / 2, deep / 2; mid = (0, pin + size * 0.5)
    for y, n, mat in ((y0, -1, front), (y1, 1, wood)):
        for a, b in zip(ring, ring[1:] + ring[:1]): p.face([(mid[0], y + n * deep * 0.12, mid[1]), (a[0], y, a[1]), (b[0], y, b[1])], mat, (0, n, 0))
    for a, b in zip(ring, ring[1:] + ring[:1]): p.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), wood, (b[1] - a[1], 0, a[0] - b[0]))
    top = pin + size; f = y0 - deep * 0.16; w = size * 0.035; p.beam((0, y0 - 0.01, top - size * 0.04), (0, y0 + 0.015, top + size * neck), w * 1.3, w, wood); p.beam((0, f - 0.012, pin + size * 0.62), (0, y0 - 0.012 - size * 0.01, top + size * neck), w * 1.25, w * 0.5, EBONY)
    p.box((-w * 0.8, y0 - 0.005, top + size * neck), (w * 0.8, y0 + w * 1.6, top + size * (neck + 0.16)), wood); p.lathe([(0, 0), (w, w * 0.6), (w, w * 1.4), (0, w * 2)], wood, (0, y0 + w * 0.6, top + size * (neck + 0.15)), 6)
    for s in (-1, 1):
        for k in (0, 1): p.tube((s * w * 0.5, y0 + 0.01, top + size * (neck + 0.04 + 0.06 * k)), (s * w * 3.2, y0 + 0.01, top + size * (neck + 0.05 + 0.06 * k)), size * 0.012, EBONY, 3)
        x = s * size * 0.125; p.quad((x - size * 0.012, f + deep * 0.05, pin + size * 0.36), (x + size * 0.012, f + deep * 0.05, pin + size * 0.36), (x + size * 0.012 - s * size * 0.04, f + deep * 0.05, pin + size * 0.58), (x - size * 0.012 - s * size * 0.04, f + deep * 0.05, pin + size * 0.58), EBONY, (0, -1, 0))
    p.box((-size * 0.085, f - size * 0.045, pin + size * 0.43), (size * 0.085, f - 0.002, pin + size * 0.455), OAK); p.face([(-size * 0.02, f - 0.014, pin + size * 0.08), (size * 0.02, f - 0.014, pin + size * 0.08), (size * 0.045, f - 0.02, pin + size * 0.3), (-size * 0.045, f - 0.02, pin + size * 0.3)], EBONY, (0, -1, 0))
    for i in range(4 if size > 0.5 else 2): u = (i - (1.5 if size > 0.5 else 0.5)) * size * 0.022; p.beam((u, f - 0.018, pin + size * 0.28), (u * 0.6, y0 - 0.026, top + size * neck), 0.003, 0.003, SILVER, up=(0, 1, 0), caps=False)
    if pin > 0.05: p.tube((0, 0, 0), (0, 0, pin + 0.02), 0.008, STEEL, 5, caps=False)
    if bow: p.beam((size * 0.42, f - 0.03, pin + size * 0.2), (size * 0.36, f - 0.03, pin + size * 0.2 + 0.72), 0.012, 0.008, MAPLE, up=(0, 1, 0))


def harp(p, gold="planks#a77f3a@0.08"):
    """The pillar is at +y, the sound box leans toward the player at -y."""
    p.box((-0.24, -0.35, 0.0), (0.24, 0.32, 0.12), gold); foot, crown = (0, 0.28, 0.12), (0, 0.42, 1.78); p.tube(foot, crown, 0.035, gold, 10); p.lathe([(0.05, 0), (0.075, 0.05), (0.05, 0.1), (0.09, 0.18), (0.0, 0.22)], gold, crown, 10)
    a, b = (0, -0.3, 0.12), (0, -0.62, 1.42)
    for s in (-1, 1): p.face([(s * 0.2, -0.32, 0.12), (s * 0.06, -0.64, 1.44), (0, -0.46, 1.44), (0, -0.1, 0.12)], SPRUCE, (s, 0.6, 0.2)); p.face([(s * 0.2, -0.32, 0.12), (s * 0.06, -0.64, 1.44), (0, -0.70, 1.42), (0, -0.42, 0.12)], gold, (s, -1, 0))
    neck = [(0, -0.6, 1.44), (0, -0.42, 1.60), (0, -0.18, 1.58), (0, 0.06, 1.50), (0, 0.26, 1.58), (0, 0.42, 1.82)]
    for q, r in zip(neck, neck[1:]): p.beam(q, r, 0.05, 0.09, gold)
    for i in range(24):
        t = i / 23; y = -0.52 + 0.78 * t; k = min(range(5), key=lambda j: abs((neck[j][1] + neck[j + 1][1]) / 2 - y)); q, r = neck[k], neck[k + 1]; z = q[2] + (r[2] - q[2]) * min(max((y - q[1]) / (r[1] - q[1]), 0), 1); d = 0.62 * t; p.beam((0, y, z), (0, -0.52 + d * 0.62, 1.3 - 1.14 * t), 0.0035, 0.0035, RED if i % 7 == 2 else DARK if i % 7 == 5 else PAPER, up=(1, 0, 0), caps=False)


def kettledrum(p, r=0.36, cover=False):
    p.lathe([(r * 0.3, 0.24), (r * 0.8, 0.4), (r, 0.76)], COPPER, sides=12); p.lathe([(r + 0.025, 0.76), (r + 0.025, 0.82), (r, 0.83)], STEEL, sides=12); p.lathe([(r, 0.825), (0.0, 0.827)], "canvas#5a5348@0.3" if cover else SKIN, sides=12)
    for i in range(0 if cover else 6): a = math.pi * i / 3; c, s = math.cos(a), math.sin(a); p.tube((c * (r + 0.03), s * (r + 0.03), 0.84), (c * (r + 0.03), s * (r + 0.03), 0.64), 0.008, STEEL, 3, caps=False); p.beam((c * (r + 0.03), s * (r + 0.03), 0.84), (c * (r + 0.03) + 0.04 * s, s * (r + 0.03) - 0.04 * c, 0.86), 0.012, 0.01, STEEL, caps=False)
    for i in range(3): a = 2 * math.pi * i / 3 + 0.3; c, s = math.cos(a), math.sin(a); p.beam((c * r * 0.9, s * r * 0.9, 0.6), (c * r * 0.75, s * r * 0.75, 0.05), 0.03, 0.02, STEEL, up=(c, s, 0)); p.tube((c * r * 0.75 - 0.02 * s, s * r * 0.75 + 0.02 * c, 0.035), (c * r * 0.75 + 0.02 * s, s * r * 0.75 - 0.02 * c, 0.035), 0.035, RUBBER, 6)


def marimba(p, long=2.3):
    """Bars in two rows over resonators that grow toward the low end."""
    for s in (-1, 1): p.box((s * long / 2 - 0.03, -0.1 if s > 0 else -0.42, 0.1), (s * long / 2 + 0.03, 0.3 if s > 0 else 0.42, 0.88), DARK); p.box((s * long / 2 - 0.05, -0.3, 0.04), (s * long / 2 + 0.05, 0.36, 0.1), DARK)
    p.box((-long / 2, -0.02, 0.24), (long / 2, 0.02, 0.29), DARK); n = 24
    for i in range(n):
        x = -long / 2 + 0.07 + (long - 0.14) * i / (n - 1); t = i / (n - 1); l = 0.42 - 0.22 * t; p.box((x - 0.03, -0.02 - l * 0.92, 0.87), (x + 0.036, -0.02, 0.895), "planks#5e2c1c@0.05", "z- y+"); p.tube((x, -l * 0.5, 0.84), (x, -l * 0.5, 0.84 - 0.56 * (1 - t) - 0.1), 0.03, BRASS, 4, caps=False)
        if i % 7 not in (2, 6): p.box((x + 0.01, 0.03, 0.90), (x + 0.065, 0.03 + l * 0.85, 0.925), "planks#5e2c1c@0.05", "z-")
    for k in range(2): p.beam((-0.2 + 0.1 * k, -0.3, 0.905), (0.1 + 0.12 * k, -0.05, 0.93), 0.008, 0.008, OAK); p.lathe([(0, 0), (0.02, 0.015), (0.02, 0.03), (0, 0.045)], RED, (0.1 + 0.12 * k, -0.05, 0.91), 7)


def drum(p, r, h, z=0.0, shell=RED, legs=0, axis="z", lugs=6):
    """A drum on its end, or lying on its side with its heads to the left and right."""
    if axis == "z":
        n = 12 if lugs else 10; p.lathe([(r, z), (r, z + h)], shell, sides=n)
        for v in (z, z + h) if lugs else (): p.lathe([(r + 0.012, v - 0.02), (r + 0.012, v + 0.02)], SILVER, sides=n)
        p.lathe([(r + 0.012, z + h + 0.02), (0, z + h + 0.004)], SKIN, sides=n)
        for i in range(lugs): a = 2 * math.pi * i / lugs; c, s = math.cos(a) * (r + 0.014), math.sin(a) * (r + 0.014); p.quad((c + 0.03 * s, s - 0.03 * c, z), (c - 0.03 * s, s + 0.03 * c, z), (c - 0.03 * s, s + 0.03 * c, z + h), (c + 0.03 * s, s - 0.03 * c, z + h), SILVER, (c, s, 0))
        for i in range(legs): a = 2 * math.pi * i / legs; p.tube((math.cos(a) * (r + 0.02), math.sin(a) * (r + 0.02), z + h * 0.5), (math.cos(a) * (r + 0.05), math.sin(a) * (r + 0.05), 0), 0.009, SILVER, 5)
    else:
        for x, n in ((-h / 2, -1), (h / 2, 1)): p.ring((x, 0, z + r), r, 0.018, SILVER, (1, 0, 0), 18, 3); p.face([(x, r * math.cos(2 * math.pi * i / 18), z + r + r * math.sin(2 * math.pi * i / 18)) for i in range(18)], SKIN, (n, 0, 0))
        for i in range(18): a, b = 2 * math.pi * i / 18, 2 * math.pi * (i + 1) / 18; p.face([(-h / 2, r * math.cos(a), z + r + r * math.sin(a)), (-h / 2, r * math.cos(b), z + r + r * math.sin(b)), (h / 2, r * math.cos(b), z + r + r * math.sin(b)), (h / 2, r * math.cos(a), z + r + r * math.sin(a))], shell, (0, math.cos((a + b) / 2), math.sin((a + b) / 2)))


def cymbal(p, r, z, lean=0.12, foot=True):
    q = Prop(p.m, *p.at((0, 0, z)), 0.0, lean); q.lathe([(r, 0), (r * 0.3, 0.02), (r * 0.12, 0.05), (0, 0.055)], BRASS, sides=14); q.lathe([(0, 0.04), (r * 0.3, 0.012), (r, -0.004)], BRASS, sides=14)
    if foot: p.tube((0, 0, 0.3), (0, 0, z + 0.07), 0.01, SILVER, 5); [p.beam((0, 0, 0.35), (0.28 * math.cos(a), 0.28 * math.sin(a), 0.01), 0.016, 0.012, SILVER) for a in (0.4, 2.5, 4.6)]


def kit_drums(p, shell="paint#6a1f28@0.05"):
    """A drum kit: the player sits at +y and looks to -y."""
    q = Prop(p.m, *p.o, math.atan2(p.s, p.c) + math.pi / 2); drum(q, 0.28, 0.42, 0.0, shell, axis="x"); at = lambda x, y, z=0.0: Prop(p.m, *p.at((x, y, z)))
    drum(at(-0.42, 0.45), 0.18, 0.15, 0.48, SILVER, 3); drum(at(0.48, 0.5), 0.21, 0.38, 0.26, shell, 3); drum(at(-0.17, 0.02), 0.14, 0.22, 0.62, shell); drum(at(0.19, 0.02), 0.16, 0.24, 0.62, shell); cymbal(at(-0.72, 0.2), 0.18, 0.86, 0.0); cymbal(at(-0.72, 0.2, 0.03), 0.18, 0.86, 0.0, False); cymbal(at(-0.5, -0.25), 0.21, 1.2); cymbal(at(0.6, -0.2), 0.26, 1.12)
    s = at(0.02, 0.98); s.lathe([(0.0, 0.46), (0.17, 0.46), (0.17, 0.53), (0.0, 0.55)], DARK, sides=12); s.tube((0, 0, 0.05), (0, 0, 0.46), 0.015, SILVER, 6); [s.beam((0, 0, 0.2), (0.22 * math.cos(a), 0.22 * math.sin(a), 0.01), 0.016, 0.012, SILVER) for a in (0.5, 2.6, 4.7)]


def horn(p, z=0.0, r=0.19, metal=BRASS):
    """A french horn hanging or lying flat against -y: a coil of tube and a wide bell."""
    p.ring((0, 0, z), r, 0.011, metal, (0, 1, 0), 14, 3); p.ring((0.02, 0.012, z - 0.02), r * 0.72, 0.009, metal, (0, 1, 0), 12, 3); p.ring((-0.03, -0.01, z + 0.03), r * 0.4, 0.008, metal, (0, 1, 0), 9, 3); bent(p, [(r * 0.98, 0, z), (r * 1.02, 0, z - r * 0.7), (r * 0.8, -0.01, z - r * 1.25)], 0.014, metal, 5)
    q = Prop(p.m, *p.at((r * 0.8, -0.01, z - r * 1.2)), math.atan2(p.s, p.c), 0); [q.tube((-i * 0.035, -0.012 * i, -i * 0.045), (-(i + 1) * 0.035, -0.012 * (i + 1), -(i + 1) * 0.045), (0.016, 0.024, 0.04, 0.075)[i], metal, 10, (0.024, 0.04, 0.075, 0.155)[i], caps=False) for i in range(4)]; q.tube((-0.14, -0.048, -0.18), (-0.105, -0.036, -0.135), 0.15, "steel#8d6d2e@0.1", 10, 0.04, caps=False)
    bent(p, [(-r * 0.9, 0, z + 0.05), (-r * 1.25, -0.03, z + r * 0.9)], 0.006, SILVER, 5)


def tuba(p, metal=BRASS):
    """Upright on its bell rim."""
    p.lathe([(0.21, 0.0), (0.17, 0.06), (0.1, 0.2), (0.075, 0.42), (0.06, 0.6)], metal, sides=12); p.lathe([(0.2, 0.012), (0.0, 0.2)], "steel#7a5c28@0.2", sides=12)
    bent(p, [(0, 0, 0.6), (0.02, 0, 0.74), (0.1, 0, 0.82), (0.22, 0, 0.8), (0.28, 0, 0.7), (0.28, 0, 0.35), (0.22, 0, 0.24), (0.14, 0, 0.26), (0.13, 0, 0.62)], 0.042, metal, 6); bent(p, [(-0.08, -0.06, 0.62), (-0.08, -0.06, 0.3), (0.0, -0.07, 0.24), (0.14, -0.07, 0.3), (0.14, -0.07, 0.6), (0.0, -0.08, 0.72), (-0.16, -0.06, 0.66), (-0.2, -0.05, 0.5)], 0.016, metal, 4)
    for i in range(3): p.tube((-0.03 + i * 0.055, -0.08, 0.34), (-0.03 + i * 0.055, -0.08, 0.56), 0.02, SILVER, 8)


def trumpet(p, metal=BRASS):
    """Lying along x."""
    p.tube((-0.24, 0, 0.02), (0.1, 0, 0.02), 0.006, metal, 5, caps=False); p.tube((0.1, 0, 0.02), (0.2, 0, 0.02), 0.01, metal, 8, 0.022, caps=False); p.tube((0.2, 0, 0.02), (0.26, 0, 0.02), 0.022, metal, 10, 0.06, caps=False); bent(p, [(0.1, 0.03, 0.02), (-0.12, 0.03, 0.02), (-0.15, 0.015, 0.02), (-0.12, 0, 0.02)], 0.006, metal, 5)
    for i in range(3): p.tube((-0.04 + i * 0.03, 0.015, 0.0), (-0.04 + i * 0.03, 0.015, 0.1), 0.01, SILVER, 6)


def case(p, w, d, h, tone=CASE, tag=None, up=False):
    """A hard instrument case with latches, a handle and a tag. `up` stands it on its end, narrower at the top."""
    if up:
        k = 0.62; lo, hi = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], [(-w / 2 * k, -d / 2 * k), (w / 2 * k, -d / 2 * k), (w / 2 * k, d / 2 * k), (-w / 2 * k, d / 2 * k)]; m = h * 0.55
        for i in range(4):
            j = (i + 1) % 4; n = ((lo[i][0] + lo[j][0]), (lo[i][1] + lo[j][1]), 0.0); p.quad((*lo[i], 0), (*lo[j], 0), (*lo[j], m), (*lo[i], m), tone, n); p.quad((*lo[i], m), (*lo[j], m), (*hi[j], h), (*hi[i], h), tone, add(n, (0, 0, 0.1)))
        p.face([(*q, h) for q in hi], tone, (0, 0, 1)); [p.box((s * w / 2 - 0.01, -0.03, h * v), (s * w / 2 + 0.012 * s, 0.03, h * v + 0.05), SILVER) for s in (-1, 1) for v in (0.15, 0.42)]; p.box((-0.07, -d / 2 - 0.03, m - 0.06), (0.07, -d / 2, m - 0.03), RUBBER)
    else:
        p.box((-w / 2, -d / 2, 0), (w / 2, d / 2, h), tone, "z-"); p.box((-w / 2 - 0.004, -d / 2 - 0.004, h * 0.5), (w / 2 + 0.004, d / 2 + 0.004, h * 0.5 + 0.012), STEEL, "z- z+"); p.box((-0.07, -d / 2 - 0.035, h * 0.45), (0.07, -d / 2 - 0.02, h * 0.62), RUBBER); [p.box((s * w * 0.3 - 0.02, -d / 2 - 0.012, h * 0.4), (s * w * 0.3 + 0.02, -d / 2, h * 0.65), SILVER, "y+") for s in (-1, 1)]
    if tag: u, y, z = (0, -d / 2 - 0.006, h * 0.3) if up else (w * 0.36, -d / 2 - 0.008, h * 0.12); p.quad((u - 0.04, y, z), (u + 0.04, y, z), (u + 0.04, y, z + 0.05), (u - 0.04, y, z + 0.05), tag, (0, -1, 0))


def amplifier(p, w=0.5, h=0.45):
    p.box((-w / 2, -0.13, 0.02), (w / 2, 0.13, h), "canvas#1f1f21@0.3"); p.quad((-w / 2 + 0.03, -0.132, 0.05), (w / 2 - 0.03, -0.132, 0.05), (w / 2 - 0.03, -0.132, h - 0.1), (-w / 2 + 0.03, -0.132, h - 0.1), "canvas#6b6455@0.3", (0, -1, 0)); p.quad((-w / 2 + 0.03, -0.132, h - 0.09), (w / 2 - 0.03, -0.132, h - 0.09), (w / 2 - 0.03, -0.132, h - 0.03), (-w / 2 + 0.03, -0.132, h - 0.03), "steel#a8a398@0.1", (0, -1, 0)); [p.tube((-w / 2 + 0.08 + i * 0.06, -0.133, h - 0.06), (-w / 2 + 0.08 + i * 0.06, -0.15, h - 0.06), 0.012, DARK, 7) for i in range(6)]


def guitar(p, body="planks#a3642c@0.05"):
    """On a stand, leaning back."""
    viol(p, 0.46, 0.09, body, "planks#b98a4e@0.05", 0.16, 0.95, False); p.beam((-0.12, -0.06, 0.02), (0.0, 0.1, 0.5), 0.015, 0.015, DARK); p.beam((0.12, -0.06, 0.02), (0.0, 0.1, 0.5), 0.015, 0.015, DARK); p.box((-0.13, -0.09, 0.12), (0.13, 0.06, 0.15), DARK)


def microphone(p, high=1.7, reach=0.0):
    p.lathe([(0.14, 0), (0.14, 0.02), (0.02, 0.035)], DARK, sides=12); p.tube((0, 0, 0.02), (0, 0, high), 0.01, SILVER, 6, caps=False); e = (0, -reach, high + reach * 0.35); 
    if reach: p.tube((0, reach * 0.3, high - reach * 0.1), e, 0.008, DARK, 5)
    p.tube(e, add(e, (0, -0.12, -0.04)), 0.022, "paint#3c3d40@0.1", 8)


def organ_pipe(m, x, y, z, r, tall, metal="steel#a9a79c@0.08", foot=0.45, mouth=1):
    """One speaking pipe: a cone for a foot, a flattened mouth with its lips toward -y (or +y with mouth = -1), and the body."""
    m.tube((x, y, z), (x, y, z + foot), r * 0.28, metal, 6, r, caps=False); m.tube((x, y, z + foot), (x, y, z + tall), r, metal, 7, caps=False); m.face([(x + r * 0.98 * math.cos(2 * math.pi * i / 7), y + r * 0.98 * math.sin(2 * math.pi * i / 7), z + tall - 0.004) for i in range(7)], "paint#1a1918@0.2", (0, 0, 1)); f = y - mouth * r * 1.01; w = r * 0.62
    m.face([(x - w, f, z + foot + 0.02), (x + w, f, z + foot + 0.02), (x + w, f, z + foot + 0.02 + r * 0.5), (x - w, f, z + foot + 0.02 + r * 0.5)], "paint#1a1918@0.2", (0, -mouth, 0)); m.face([(x - w, f, z + foot + 0.02 + r * 0.5), (x + w, f, z + foot + 0.02 + r * 0.5), (x + w * 0.05, f - mouth * 0.002, z + foot + r * 3.4), (x - w * 0.05, f - mouth * 0.002, z + foot + r * 3.4)], "steel#c4c1b4@0.05", (0, -mouth, 0.1))
    m.face([(x - w, f, z + foot), (x + w, f, z + foot), (x + w * 0.1, f + mouth * r * 0.7, z + 0.04), (x - w * 0.1, f + mouth * r * 0.7, z + 0.04)], "steel#c4c1b4@0.05", (0, -mouth, -0.2))


def console(p, wood="planks#6a4529@0.1"):
    """The organist sits at -y and looks to +y."""
    p.box((-0.85, 0.2, 0), (0.85, 0.75, 1.25), wood, "z-"); [p.box((s * 0.85, -0.25, 0), (s * 0.78, 0.2, 1.1), wood, "z-") for s in (-1, 1)]; p.box((-0.9, 0.15, 1.25), (0.9, 0.8, 1.29), wood)
    for k in range(3):
        y, z = -0.12 + k * 0.13, 0.72 + k * 0.09; p.box((-0.5, y, z), (0.5, y + 0.14, z + 0.03), IVORY); [p.box((-0.49 + i * 0.0272, y + 0.06, z + 0.03), (-0.478 + i * 0.0272, y + 0.14, z + 0.042), EBONY, "z-") for i in range(36) if i % 7 not in (2, 6)]
        for s in (-1, 1): p.box((s * 0.5, y, z - 0.02), (s * 0.78, y + 0.14, z + 0.035), wood); [p.tube((s * (0.56 + i * 0.065), 0.17, z + 0.1), (s * (0.56 + i * 0.065), 0.12, z + 0.1), 0.017, IVORY, 5) for i in range(4)]
    for i in range(20): u = -0.62 + 1.24 * i / 19; p.beam((u, -0.32, 0.09), (u, 0.18, 0.12), 0.034, 0.03, OAK if i % 7 not in (1, 4) else EBONY)
    p.box((-0.6, -0.72, 0.52), (0.6, -0.42, 0.57), wood); [p.box((s * 0.6, -0.7, 0), (s * 0.55, -0.44, 0.52), wood, "z- z+") for s in (-1, 1)]; [page(p, u, 0.2, 1.3, up=(0, 0.2, 0.98)) for u in (-0.12, 0.12)]
