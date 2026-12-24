"""The rooms of Hill House, what stands round it, and the staff the army keeps here."""
import json
import math
from pathlib import Path

import plant as pl
from heraldry import hang, sandbags, standard
from modern import bookcase, cabinet, copier, desk, flat, fridge, kitchen, office_chair, plant_pot, sofa
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, STEEL, TOP, WHITE, WOOD, YELLOW, put
from shell import rnd
from shops import EMBER, embers, monitor, mug, papers, sword

PI = math.pi; B, M, A, R = -2.75, 0.6, 3.75, 7.0; CARD, CARD2 = "paint#e9e4d6@0.08", "paint#dcd5c3@0.1"


def model_table(m, w, d, hh):
    """The hill in white card, 1 to 115, made from the same survey as the game: steps of 3 m and a block for every building."""
    data = json.loads((Path(__file__).parent / "campus.json").read_text()); k = w / data["wide"]; q = hh / 2 - 0.2; rows, step, cell = data["heights"], data["step"], data["cell"]; low = min(min(r) for r in rows); f = lambda v: q + 0.04 + (v - low) * step * k * 1.35
    [m.box((x - 0.05, y - 0.05, -hh / 2), (x + 0.05, y + 0.05, q - 0.14), WOOD, "z- z+") for x in (-w / 2 + 0.12, 0, w / 2 - 0.12) for y in (-d / 2 + 0.12, d / 2 - 0.12)]; m.box((-w / 2, -d / 2, q - 0.14), (w / 2, d / 2, q), WOOD); m.box((-w / 2 + 0.2, -d / 2 + 0.2, -hh / 2 + 0.15), (w / 2 - 0.2, d / 2 - 0.2, -hh / 2 + 0.18), "planks#8d6d45@0.3"); [m.box((-w / 2 + 0.35 + i * 0.5, -0.5, -hh / 2 + 0.18), (-w / 2 + 0.75 + i * 0.5, 0.4, -hh / 2 + 0.24 + 0.04 * (i % 4)), ("lumber#b79a6b@0.3", CARD2, GREY)[i % 3], "z-") for i in range(int(w / 0.5) - 1)]
    X, Y = lambda i: -w / 2 + i * cell * k, lambda j: d / 2 - j * cell * k; high = lambda i, j: f(rows[j][i]) if 0 <= j < len(rows) and 0 <= i < len(rows[0]) else q
    for j, row in enumerate(rows):
        i = 0
        while i < len(row):
            e = i
            while e < len(row) and row[e] == row[i]: e += 1
            z = f(row[i]); m.face([(X(i), Y(j + 1), z), (X(e), Y(j + 1), z), (X(e), Y(j), z), (X(i), Y(j), z)], CARD if row[i] % 2 else CARD2, (0, 0, 1)); i = e
        for i in range(len(row)):
            z = f(row[i])
            for di, dj, a, c, n in ((1, 0, (X(i + 1), Y(j + 1)), (X(i + 1), Y(j)), (1, 0, 0)), (-1, 0, (X(i), Y(j)), (X(i), Y(j + 1)), (-1, 0, 0)), (0, 1, (X(i), Y(j + 1)), (X(i + 1), Y(j + 1)), (0, -1, 0)), (0, -1, (X(i + 1), Y(j)), (X(i), Y(j)), (0, 1, 0))):
                o = high(i + di, j + dj)
                if o < z - 1e-4: m.quad((*a, o), (*c, o), (*c, z), (*a, z), CARD2, n)
    for x, y, bw, bd, t, ridge, ground, mine in data["blocks"]:
        cx, cy = -w / 2 + x * k, d / 2 - y * k; c, s = math.cos(-t), math.sin(-t); z0 = f(ground / step) - 0.05; z1 = max(f(ground / step), q + 0.04) + max(ridge, 3) * k * 1.6
        ring = [(cx + u * c - v * s, cy + u * s + v * c) for u, v in ((-bw * k / 2, -bd * k / 2), (bw * k / 2, -bd * k / 2), (bw * k / 2, bd * k / 2), (-bw * k / 2, bd * k / 2))]
        if any(abs(p[0]) > w / 2 - 0.01 or abs(p[1]) > d / 2 - 0.01 for p in ring): continue
        tone = "paint#a3261f@0.1" if mine else "lumber#d2b78c@0.12"; m.face([(*p, z1) for p in ring], tone, (0, 0, 1)); [m.quad((*a, z0), (*e, z0), (*e, z1), (*a, z1), tone, (e[1] - a[1], a[0] - e[0], 0)) for a, e in zip(ring, ring[1:] + ring[:1])]
    r = rnd(12)
    for _ in range(90):  # trees: pins with a ball of green wool
        i, j = int(next(r) * len(rows[0])), int(next(r) * len(rows)); x, y, z = X(i) + next(r) * cell * k, Y(j) - next(r) * cell * k, f(rows[j][i]); m.lathe([(0, 0.0), (0.022, 0.015), (0.026, 0.035), (0.016, 0.055), (0, 0.062)], (x, y, z), ("paint#6d7f52@0.3", "paint#7d8c5e@0.3")[int(next(r) * 2)], 6)
    m.box((-w / 2, -d / 2 - 0.012, q - 0.13), (w / 2, -d / 2, q - 0.01), "paint#3a3634@0.2", "y+"); m.text("THE HILL  1 TO 115", (0, -d / 2 - 0.013, q - 0.1), 0.06, "paint#d9d2bd@0.1", 0.002, fit=2.0)


def drafting(m, w, d, hh):
    """A tilted drawing board on a steel stand, with a drawing taped to it."""
    q = -hh / 2; a, c = (-w / 2, -d / 2, hh / 2 - 0.34), (w / 2, d / 2, hh / 2); t = lambda u, v, o=0.0: (u, -d / 2 + v * d, hh / 2 - 0.34 + v * 0.34 + o); n = (0, -0.34, d); m.face([t(-w / 2, 0), t(w / 2, 0), t(w / 2, 1), t(-w / 2, 1)], "paint#7d9486@0.2", n); m.face([t(-w / 2, 0, -0.04), t(w / 2, 0, -0.04), t(w / 2, 1, -0.04), t(-w / 2, 1, -0.04)], WOOD, (0, 0.34, -d)); [m.quad(t(-w / 2, v, -0.04), t(w / 2, v, -0.04), t(w / 2, v), t(-w / 2, v), WOOD, (0, o, 0)) for v, o in ((0, -1), (1, 1))]; [m.quad(t(u, 0, -0.04), t(u, 1, -0.04), t(u, 1), t(u, 0), WOOD, (o, 0, 0)) for u, o in ((-w / 2, -1), (w / 2, 1))]
    m.face([t(-w * 0.36, 0.12, 0.003), t(w * 0.36, 0.12, 0.003), t(w * 0.36, 0.88, 0.003), t(-w * 0.36, 0.88, 0.003)], PAPER, n); ln = lambda p, e, c_="paint#38424c@0.1": m.beam(t(*p, 0.005), t(*e, 0.005), 0.006, 0.001, c_, up=n, caps=False)
    for u0, v0, u1, v1 in ((-0.28, 0.25, 0.12, 0.25), (0.12, 0.25, 0.12, 0.6), (0.12, 0.6, -0.28, 0.6), (-0.28, 0.6, -0.28, 0.25), (-0.1, 0.25, -0.1, 0.6), (-0.28, 0.43, 0.12, 0.43), (0.12, 0.35, 0.3, 0.42), (0.3, 0.42, 0.24, 0.78), (0.24, 0.78, 0.04, 0.6)): ln((u0 * w, v0), (u1 * w, v1))
    m.beam(t(-w / 2, 0.2, 0.015), t(w / 2, 0.2, 0.015), 0.05, 0.012, "planks#b08d5c@0.2", up=n); [m.beam((u, -0.3, q + 0.03), (u, 0.35, q + 0.03), 0.05, 0.05, STEEL) or m.beam((u, 0.05, q + 0.05), (u, 0.05, hh / 2 - 0.24), 0.05, 0.05, STEEL, up=(1, 0, 0)) for u in (-w * 0.32, w * 0.32)]; m.beam((-w * 0.32, 0.05, q + 0.3), (w * 0.32, 0.05, q + 0.3), 0.04, 0.04, STEEL)
    m.tube((w * 0.42, d / 2 - 0.03, hh / 2), (w * 0.42, d / 2 - 0.03, hh / 2 + 0.35), 0.01, BLACK, 5); m.tube((w * 0.42, d / 2 - 0.03, hh / 2 + 0.35), (w * 0.2, 0.0, hh / 2 + 0.28), 0.01, BLACK, 5); m.lathe([(0.08, -0.06), (0.03, 0.03), (0, 0.03)], (w * 0.2, 0, hh / 2 + 0.28), RED, 10)


def stool(m, x, y, z, high=0.66): m.lathe([(0.17, high - 0.05), (0.18, high - 0.02), (0.15, high), (0, high)], (x, y, z), "canvas#3a3c3a@0.3", 12); [m.tube((x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), z), (x + 0.1 * math.cos(a), y + 0.1 * math.sin(a), z + high - 0.05), 0.013, STEEL, 6, caps=False) for a in (0.8, 2.4, 3.9, 5.5)]; pl.hoop(m, (x, y, z + 0.22), (0, 0, 1), 0.165, 0.009, STEEL, 12)


def chest(m, w, d, hh):
    """Flat drawers for maps, with rolls and a globe or papers on top."""
    m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.08), BLACK); m.box((-w / 2, -d / 2 + 0.015, -hh / 2 + 0.08), (w / 2, d / 2, hh / 2), "planks#8d6540@0.2"); n = round((hh - 0.1) / 0.085)
    for i in range(n): z = -hh / 2 + 0.09 + i * 0.085; m.box((-w / 2 + 0.03, -d / 2, z + 0.005), (w / 2 - 0.03, -d / 2 + 0.015, z + 0.078), "planks#9c734a@0.2", "y+"); [m.box((u - 0.05, -d / 2 - 0.02, z + 0.03), (u + 0.05, -d / 2, z + 0.045), BRASS, "y+") for u in (-w * 0.28, w * 0.28)]; m.box((-0.06, -d / 2 - 0.004, z + 0.025), (0.06, -d / 2, z + 0.055), PAPER, "y+")
    r = rnd(int(w * 100)); [m.tube((-w * 0.35, -0.1 + i * 0.08, hh / 2 + 0.035 + 0.05 * (i == 1) * 0), (w * (0.2 + 0.2 * next(r)), -0.1 + i * 0.08, hh / 2 + 0.035), 0.033, (PAPER, "paint#d8cda8@0.2", "paint#b9ccd0@0.15")[i], 9) for i in range(3)]


def wall_map(b, x, y, z, face, w=2.2, high=1.5, seed=1):
    """A survey sheet: contours, a river, streets."""
    m, at, r = b.hung(x, y, z, face, w, high, WOOD, "paint#e4dcc3@0.15"); n = (*face, 0); g = rnd(seed); phase = next(g) * 6
    def line(pts, wide, c, o=0.034): [m.beam(at(*p, o), at(*q, o), wide, 0.001, c, up=n, caps=False) for p, q in zip(pts, pts[1:])]
    for k in range(7):  # contours round two hilltops
        for cx, cy, s_ in ((-w * 0.2, high * 0.58, 1.0), (w * 0.24, high * 0.4, 0.75)):
            rr = (0.06 + 0.055 * k) * s_ * high / 1.5; pts = [(cx + rr * 1.35 * (1 + 0.16 * math.sin(3 * a + phase + k * 0.3)) * math.cos(a), cy + rr * (1 + 0.14 * math.sin(2 * a + phase)) * math.sin(a)) for a in [i * PI / 10 for i in range(21)]]; line([p for p in pts if abs(p[0]) < w / 2 - 0.06 and 0.06 < p[1] < high - 0.06], 0.004 if k % 3 else 0.008, "paint#a5714a@0.1")
    line([(w / 2 - 0.08 - 0.05 * i + 0.05 * math.sin(i + phase), 0.08 + (high - 0.18) * i / 9) for i in range(10)], 0.03, "paint#6f9bb0@0.1", 0.036); line([(-w / 2 + 0.06, high * 0.25), (0, high * 0.2), (w / 2 - 0.06, high * 0.3)], 0.012, "paint#8c2f28@0.1", 0.037); line([(-w * 0.1, 0.06), (-w * 0.02, high * 0.5), (w * 0.02, high - 0.06)], 0.012, "paint#8c2f28@0.1", 0.037)
    for i in range(14): u, v = (next(g) - 0.5) * w * 0.8, high * (0.15 + 0.7 * next(g)); m.face([at(u, v, 0.038), at(u + 0.04, v, 0.038), at(u + 0.04, v + 0.03, 0.038), at(u, v + 0.03, 0.038)], "paint#3b3a38@0.1", n)


def rooms(h, w, SOFFIT, RAIL):
    kit, b = h.kit, h.inside; tm, ta = A - 0.31, R - 0.31; lamp = lambda x, y, t, c, hang=0.0, **k: b.lamp(x, y, t, k.pop("w", 0.6), k.pop("d", 1.2), c, k.pop("candela", 1150), 8, hang=hang, **k)
    D = lambda at, leaf="open", **k: {"at": at, "wide": 1.0, "high": 2.15, "leaf": leaf, "panels": "half", "door": "planks#a5793f@0.2", **k}
    b.partition("m.p1", (-13.1, 3.35), (-9.7, 3.35), M, tm, 0, [D(1.6)], thick=0.14); b.partition("m.p2", (-7.7, 3.35), (-1.56, 3.35), M, tm, 0, [D(1.1), D(4.9, None, wide=1.3)], thick=0.14); b.partition("m.p3", (-8.7, 3.85), (-8.7, 10.94), M, tm, 0, [D(5.6)], thick=0.14); b.partition("m.p4", (-4.9, 3.42), (-4.9, 10.94), M, tm, 0, [D(6.0)], thick=0.14)
    b.partition("m.p5", w(0.3, -0.15), w(8.35, -0.15), M, tm - 0.05, 1, [D(1.6, wide=1.1), D(6.6, wide=1.1)], thick=0.14)
    b.partition("a.p1", (-13.1, -1.2), (-1.56, -1.2), A, ta, 1, [D(2.2), D(10.0, None, wide=1.8, high=2.3)], thick=0.14); b.partition("a.p2", (-5.3, -1.13), (-5.3, 10.94), A, ta, 1, [D(3.2), D(9.3)], thick=0.14); b.partition("a.p3", (-13.1, 4.6), (-5.37, 4.6), A, ta, 1, [D(1.4)], thick=0.14)
    b.partition("b.p1", w(0.3, -2.6), w(8.35, -2.6), B, M - 0.31, 0, [D(4.0, wide=1.2)], thick=0.16, build="block")

    # Hall: a counter, seats round the fire, the list of who sits where.
    b.solid("counter", -5.2, -0.2, -4.5, 2.4, M, M + 1.08, 0, "planks#a5793f@0.2", top=TOP); m = b.on(-4.8, 1, M); monitor(m, -4.75, 1.7, M + 1.08, PI / 2); papers(m, -5.1, 0.2, M + 1.08, 5); mug(m, -4.9, 2.2, M + 1.08); m.lathe([(0.05, 0), (0.045, 0.03), (0.01, 0.045), (0, 0.045)], (-5.05, 1.1, M + 1.08), BRASS, 10); office_chair(b, -3.7, 1.2, M, PI / 2 + 0.3)
    put(kit, "sofa.hall", -11.95, 1.55, 2.0, 0.85, M, 0.78, 0, (1, 0), sofa("canvas#a0562f@0.35")); put(kit, "sofa.hall2", -8.7, -1.55, 2.0, 0.85, M, 0.78, 0, (0, 1), sofa("canvas#5d6b4e@0.35")); b.table(-9.4, 0.5, M, 1.2, 0.7, 0.42, "planks#a5793f@0.2", WOOD); m = b.on(-9.4, 0.5, M); papers(m, -9.7, 0.35, M + 0.42, 61, 4); mug(m, -9.0, 0.7, M + 0.42, GREEN); plant_pot(b, -12.6, 2.9, M, 1.2, 4); plant_pot(b, -2.1, 2.8, M, 1.5, 9); m.box((-12.95, -1.5, M), (-10.9, 0.95, M + 0.014), "canvas#4a4438@0.5", "z-")
    b.poster(-12.6, 3.28, M, (0, -1), ("HILL HOUSE",), ("1 MAPS AND MODEL ROOM", "2 PLANNING", "TERRACE  ARCHIVE")); b.clock(-3.0, 3.28, M, (0, -1), 2.45, 0.17)
    b.cork(-6.0, -4.51, M, (0, 1), 1.5, 1.0, 8); b.waste(-2.0, 0.0, M); [lamp(x, y, tm, "main") for x, y in ((-11.2, -1.2), (-7.0, 0.4), (-3.2, -1.0))]
    # The model room: the whole hill in white card.
    put(kit, "table.model", -7.6, -7.7, 5.4, 3.3, M, 1.12, 0, (0, -1), model_table); m = b.on(-7.6, -7.7, M); [stool(m, x, y, M) for x, y in ((-11.0, -7.0), (-4.2, -8.2), (-9.4, -5.7))]
    put(kit, "chest.a", -12.6, -7.9, 2.4, 0.9, M, 0.95, 0, (1, 0), chest); put(kit, "chest.b", -7.0, -5.3, 2.0, 0.8, M, 0.95, 0, (0, -1), chest); wall_map(b, -7.0, -4.82, M + 1.2, (0, -1), 2.6, 1.45, 5); put(kit, "bookcase.m", -1.85, -8.0, 1.6, 0.32, M, 1.0, 0, (-1, 0), bookcase(3, 2)); [lamp(x, -7.7, tm, "main", 0.35, w=1.2, d=0.3, candela=1500) for x in (-9.6, -7.6, -5.6)]
    m = b.on(-2.2, -10, M); [m.tube((-2.0 - (i % 3) * 0.12, -10.2 + (i // 3) * 0.13, M), (-2.03 - (i % 3) * 0.12, -10.22 + (i // 3) * 0.13, M + 0.7 + 0.12 * (i % 4)), 0.035, (PAPER, "paint#cfc3a0@0.25", "paint#9fb3bb@0.2")[i % 3], 8) for i in range(9)]; m.box((-2.4, -10.35, M), (-1.85, -9.8, M + 0.45), "corrugated#8f9592@0.4", "z- z+")
    # Three rooms on the north side: the head of planning, prints, and the surveyors.
    desk(kit, b, "desk.n1", -10.9, 8.2, M, 0, (0, 1), 1.8, 0.85, 11, "planks#6a4529@0.2"); put(kit, "bookcase.n1", -12.85, 6.0, 2.2, 0.34, M, 2.0, 0, (1, 0), bookcase(7)); wall_map(b, -8.77, 5.6, M + 1.0, (-1, 0), 1.8, 1.3, 21); [b.chair(x, 6.6, M, PI + t, seat="canvas#7a4a2c@0.35") for x, t in ((-11.4, 0.2), (-10.3, -0.25))]; plant_pot(b, -9.2, 10.4, M, 1.3, 15); lamp(-10.9, 7.0, tm, "main")
    def plotter(m, w_, d, hh): q = -hh / 2; m.box((-w_ / 2, -d / 2, hh / 2 - 0.32), (w_ / 2, d / 2, hh / 2), "paint#cfccc0@0.25"); m.tube((-w_ / 2 + 0.1, -d / 2 - 0.02, hh / 2 - 0.12), (w_ / 2 - 0.1, -d / 2 - 0.02, hh / 2 - 0.12), 0.05, BLACK, 9); m.grid([[(u, -d / 2 - 0.03 - 0.14 * math.sin(v * 1.5), hh / 2 - 0.16 - 0.75 * v) for u in (-w_ * 0.38, w_ * 0.38)] for v in (0, 0.25, 0.5, 0.75, 1)], PAPER, (0, -1, 0.2)); m.grid([[(u, -d / 2 - 0.028 - 0.14 * math.sin(v * 1.5), hh / 2 - 0.16 - 0.75 * v) for u in (-w_ * 0.38, w_ * 0.38)] for v in (0, 0.5, 1)], PAPER, (0, 1, 0)); [m.box((s * w_ * 0.4 - 0.04, -0.05, q), (s * w_ * 0.4 + 0.04, 0.05, hh / 2 - 0.32), GREY, "z-") or m.box((s * w_ * 0.4 - 0.05, -0.3, q), (s * w_ * 0.4 + 0.05, 0.3, q + 0.07), GREY, "z-") for s in (-1, 1)]
    put(kit, "plotter", -6.9, 10.3, 1.7, 0.6, M, 1.1, 0, (0, -1), plotter, build="metalSheet"); put(kit, "copier", -8.2, 6.0, 0.75, 0.65, M, 1.08, 0, (1, 0), copier, build="metalSheet"); put(kit, "cutting", -6.2, 6.9, 1.7, 1.0, M, 0.9, 0, (1, 0), lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, hh / 2 - 0.05), (w_ / 2, d / 2, hh / 2), "paint#4e6a58@0.25"), [m.box((u - 0.04, v - 0.04, -hh / 2), (u + 0.04, v + 0.04, hh / 2 - 0.05), WOOD, "z- z+") for u in (-w_ / 2 + 0.08, w_ / 2 - 0.08) for v in (-d / 2 + 0.08, d / 2 - 0.08)], m.box((-w_ / 2 + 0.08, -d / 2 + 0.08, -hh / 2 + 0.2), (w_ / 2 - 0.08, d / 2 - 0.08, -hh / 2 + 0.23), WOOD), [m.box((-0.7 + i * 0.36, -0.35, -hh / 2 + 0.23), (-0.4 + i * 0.36, 0.3, -hh / 2 + 0.36 + 0.05 * (i % 3)), (PAPER, "lumber#b79a6b@0.3", PAPER, GREY)[i], "z-") for i in range(4)], papers(m, -0.4, -0.2, hh / 2, 33, 3))); b.waste(-5.3, 10.3, M); b.cork(-4.97, 7.2, M, (-1, 0), 1.6, 1.0, 14); lamp(-6.8, 7.0, tm, "main")
    desk(kit, b, "desk.n3", -3.3, 9.6, M, 0, (0, -1), 1.6, 0.75, 15); put(kit, "cabinet.n3", -4.55, 5.2, 1.4, 0.5, M, 1.35, 0, (1, 0), cabinet(3, 4), build="metalSheet"); m = b.on(-2.1, 9.8, M)
    for i, (x, y) in enumerate(((-2.0, 4.0), (-2.45, 4.0))): [m.tube((x + 0.3 * math.cos(a) * 0.35, y + 0.3 * math.sin(a) * 0.35, M), (x, y, M + 1.25), 0.02, YELLOW, 6) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.07, 0), (0.09, 0.06), (0.06, 0.2), (0.03, 0.22), (0, 0.22)], (x, y, M + 1.25), ("paint#c9a227@0.25", GREY)[i], 10); m.tube((x - 0.09, y, M + 1.4), (x + 0.1, y, M + 1.4), 0.03, BLACK, 8)
    [m.box((-4.7 + i * 0.07, 10.75, M), (-4.66 + i * 0.07, 10.8, M + 2.0), (RED, WHITE, RED)[i], "z-") for i in range(3)]; lamp(-3.2, 7.0, tm, "main")
    # The drawing office in the slanted wing.
    ang = math.atan2(w(1, 0)[1] - w(0, 0)[1], w(1, 0)[0] - w(0, 0)[0]); U_, V_ = (math.cos(ang), math.sin(ang)), (-math.sin(ang), math.cos(ang)); neg = lambda p: (-p[0], -p[1])
    for i, v in enumerate((2.2, 4.9, 7.6, 10.3)): x, y = w(6.9, v); put(kit, f"board.{i}", x, y, 1.6, 0.85, M, 1.15, 1, neg(U_), drafting, build="woodDoor"); stool(b.on(x, y, M), *w(5.9, v + 0.1), M, 0.72)
    for i, v in enumerate((3.4, 6.6)): desk(kit, b, f"desk.w{i}", *w(3.6, v + 0.5), M, 1, neg(U_), 1.6, 0.75, 30 + i)
    put(kit, "chest.w", *w(3.4, 11.4), 2.0, 0.9, M, 0.95, 1, neg(V_), chest); put(kit, "chest.w2", 0.0, 9.9, 1.6, 0.9, M, 0.95, 1, (0, -1), chest); put(kit, "bookcase.w", *w(2.0, 0.12), 2.4, 0.34, M, 1.2, 1, V_, bookcase(17, 3)); m = b.on(*w(4, 0), M); [lamp(*w(u, v), tm - 0.06, "main", light=u > 4) for u in (3.0, 6.6) for v in (2.5, 6.5, 10.5)]
    plant_pot(b, *w(7.7, 13.2), M, 1.4, 22); sofa_ = sofa("canvas#3f5560@0.35", 2); put(kit, "sofa.link", 0.2, -4.0, 1.7, 0.85, M, 0.78, 1, (0, 1), sofa_); b.table(0.2, -2.7, M, 0.9, 0.55, 0.42, "planks#a5793f@0.2", WOOD); papers(b.on(0.2, -2.7, M), 0.0, -2.8, M + 0.42, 77, 3)
    # The meeting room at its south end.
    x, y = w(4.4, -4.2); put(kit, "table.meeting", x, y, 3.8, 1.3, M, 0.75, 1, neg(V_), lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, hh / 2 - 0.045), (w_ / 2, d / 2, hh / 2), "planks#7a5230@0.15"), [m.box((u - 0.3, -0.05, -hh / 2 + 0.04), (u + 0.3, 0.05, hh / 2 - 0.045), WOOD, "z-") or m.box((u - 0.06, -0.45, -hh / 2), (u + 0.06, 0.45, -hh / 2 + 0.05), WOOD) for u in (-w_ * 0.32, w_ * 0.32)], papers(m, -1.4, -0.4, hh / 2, 41, 3), papers(m, 0.6, 0.1, hh / 2, 43, 4), mug(m, -0.4, 0.3, hh / 2, GREEN), mug(m, 1.5, -0.2, hh / 2), m.lathe([(0.07, 0), (0.09, 0.12), (0.05, 0.22), (0.045, 0.26), (0, 0.27)], (0.1, 0, hh / 2), STEEL, 12)))
    for i, u in enumerate((-1.35, -0.45, 0.45, 1.35)): [b.chair(*w(4.4 + u, -4.2 + o * 1.05), M, ang + (0 if o > 0 else PI) + 0.12 * ((i * 3) % 4 - 1.5), seat="canvas#7a4a2c@0.35") for o in (-1, 1)]
    x, y = w(3.9, -0.23); m, at, r = b.hung(x, y, M + 0.95, neg(V_), 2.6, 1.25, STEEL, "paint#eeeeea@0.05"); n = (*neg(V_), 0); [m.beam(at(*p, 0.034), at(*q, 0.034), 0.012, 0.001, c, up=n, caps=False) for p, q, c in (((-0.9, 0.3), (-0.4, 0.9), "paint#2f5a8c@0.1"), ((-0.4, 0.9), (0.2, 0.5), "paint#2f5a8c@0.1"), ((0.2, 0.5), (0.9, 0.95), "paint#2f5a8c@0.1"), ((-1.0, 0.2), (1.0, 0.2), "paint#33302b@0.1"), ((-1.0, 0.2), (-1.0, 1.1), "paint#33302b@0.1"))]; m.text("SPRING 2027", at(0.75, 0.32, 0.034), 0.09, "paint#a3261f@0.1", 0.002, right=r, fit=1.0); lamp(*w(3.2, -4.2), tm - 0.06, "main"); lamp(*w(5.8, -4.2), tm - 0.06, "main")
    # Upstairs: planning, with the terrace door in the staff room.
    for i, (x, y, f) in enumerate(((-11.6, 1.6, (0, 1)), (-7.0, 1.0, (0, -1)), (-11.4, 7.6, (0, -1)), (-7.4, 8.0, (0, 1)))): desk(kit, b, f"desk.a{i}", x, y, A, 1, f, 1.6, 0.75, 50 + i); lamp(x + 0.6, y + (0.4 if y < 5 else 0), ta, "upper")
    put(kit, "bookcase.a", -11.2, 4.35, 2.4, 0.34, A, 2.0, 1, (0, -1), bookcase(23)) ; put(kit, "cabinet.a", -6.2, 4.32, 1.4, 0.5, A, 1.35, 1, (0, -1), cabinet(3, 4), build="metalSheet"); wall_map(b, -8.4, 4.67, A + 1.0, (0, 1), 2.4, 1.4, 31); put(kit, "chest.a2", -12.6, 9.4, 1.9, 0.85, A, 0.95, 1, (1, 0), chest); b.cork(-5.37, 5.8, A, (-1, 0), 1.7, 1.0, 27); plant_pot(b, -5.8, 10.4, A, 1.2, 33); b.waste(-10.3, 1.3, A); b.waste(-9.6, 7.9, A)
    put(kit, "kitchen", -3.5, 10.6, 2.9, 0.62, A, 0.92, 1, (0, -1), kitchen(sink=0.6)); put(kit, "fridge", -4.75, 9.9, 0.65, 0.65, A, 1.7, 1, (1, 0), fridge(), build="metalSheet"); m = b.on(-3, 10, A); m.box((-4.4, 10.45, A + 0.92), (-4.1, 10.8, A + 1.28), BLACK, "z-"); [mug(m, -3.7 + i * 0.12, 10.65, A + 0.92, c) for i, c in enumerate((WHITE, RED, GREEN, YELLOW))]
    b.table(-3.3, 6.9, A, 1.5, 0.85, top="paint#cfc7b4@0.2"); [b.chair(-3.3 + u, 6.9 + v, A, t, seat="paint#c06a3a@0.25") for u, v, t in ((-0.35, 0.75, 0.1), (0.4, 0.8, -0.2), (-0.3, -0.75, PI), (0.45, -0.72, PI + 0.3))]; papers(b.on(-3.3, 6.9, A), -3.6, 6.7, A + 0.74, 90, 3); put(kit, "sofa.a", -4.75, 0.9, 1.9, 0.85, A, 0.78, 1, (1, 0), sofa("canvas#a0562f@0.35")); plant_pot(b, -2.0, -0.6, A, 1.5, 41); b.poster(-5.22, 4.0, A, (1, 0), ("TERRACE",), ("CLOSE THE DOOR", "THE WIND TAKES PAPERS")); [lamp(x, y, ta, "upper") for x, y in ((-3.3, 2.0), (-3.3, 7.4), (-7.0, -2.2), (-11.6, -2.8))]; b.clock(-2.6, -1.27, A, (0, -1), 2.6, 0.17); put(kit, "bench.a", -11.6, -4.2, 1.6, 0.42, A, 0.45, 1, (0, 1), lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, hh / 2 - 0.05), (w_ / 2, d / 2, hh / 2), WOOD), [m.box((u - 0.03, -d / 2 + 0.03, -hh / 2), (u + 0.03, d / 2 - 0.03, hh / 2 - 0.05), STEEL) for u in (-w_ / 2 + 0.2, w_ / 2 - 0.2)]))
    # Down on the slope side: the archive of the drawings, and the furnace behind it.
    for i, v in enumerate((0.0, 1.9, 3.8)): put(kit, f"rack.b{i}", *w(3.9, v), 4.2, 0.65, B, 2.2, 0, V_ if i % 2 else neg(V_), lambda m, w_, d, hh, i=i: pl.rack(m, w_, d, hh, 60 + i, 5, "stock"), build="metalSheet")
    for i, (u, v) in enumerate(((7.7, 1.2), (7.7, 3.6))): put(kit, f"chest.b{i}", *w(u, v), 2.0, 0.9, B, 1.12, 0, neg(U_), chest)
    x, y = w(4.6, 9.2); put(kit, "table.b", x, y, 2.6, 1.2, B, 0.9, 0, neg(V_), lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, hh / 2 - 0.05), (w_ / 2, d / 2, hh / 2), WOOD), [m.box((u - 0.05, v - 0.05, -hh / 2), (u + 0.05, v + 0.05, hh / 2 - 0.05), WOOD, "z- z+") for u in (-w_ / 2 + 0.1, w_ / 2 - 0.1) for v in (-d / 2 + 0.1, d / 2 - 0.1)], papers(m, -0.9, -0.4, hh / 2, 71, 5), [m.tube((-0.2, -0.3 + i * 0.09, hh / 2 + 0.035), (1.0, -0.32 + i * 0.1, hh / 2 + 0.035), 0.034, (PAPER, "paint#d8cda8@0.2")[i % 2], 9) for i in range(5)])); [lamp(*w(u, v), M - 0.31, "lower", candela=900) for u, v in ((4.6, 9.2), (3.9, 2.9), (7.0, 5.0), (4.4, -5.0))]
    m = b.on(*w(1.6, 7.0), B); [pl.coal(m, *w(1.0 + 0.7 * (i % 2), 10.8 + 0.5 * (i // 2)), B, 0.3, 0.2, 0.02, i, PAPER, 5) for i in range(2)]
    def furnace(m, w_, d, hh): m.box((-w_ / 2, -d / 2, -hh / 2), (w_ / 2, d / 2, hh / 2 - 0.3), "paint#6d8290@0.4", "z-"); m.box((-w_ / 2 + 0.1, -d / 2 + 0.1, hh / 2 - 0.3), (w_ / 2 - 0.1, d / 2 - 0.1, hh / 2), "corrugated#9aa09d@0.4", "z-"); [m.box((-w_ / 2 + 0.1, -d / 2 - 0.012, z0), (w_ / 2 - 0.1, -d / 2, z1), "paint#5b6f7c@0.35", "y+") for z0, z1 in ((-hh / 2 + 0.1, -0.1), (-0.04, hh / 2 - 0.4))]; pl.gauge(m, (0.25, -d / 2 - 0.02, 0.3), (0, -1, 0), 0.06, 0.6)
    put(kit, "furnace", *w(2.0, -6.4), 1.3, 0.9, B, 2.1, 0, V_, furnace, build="metalSheet"); put(kit, "heater", *w(3.7, -6.7), 0.6, 0.6, B, 1.6, 0, V_, lambda m, w_, d, hh: (m.lathe([(0.29, -hh / 2 + 0.08), (0.29, hh / 2 - 0.08), (0.24, hh / 2), (0, hh / 2)], (0, 0, 0), "paint#cfcabb@0.35", 18), m.box((-0.12, -0.3, -hh / 2 + 0.2), (0.12, -0.27, -hh / 2 + 0.45), GREY)), build="metalSheet"); m = b.on(*w(3, -6), B); p0, p1, p2 = w(2.0, -6.4), w(2.0, -4.0), w(7.5, -4.0); pl.pipe(m, [(*p0, -0.7), (*p0, -0.15), (*p1, -0.15), (*p2, -0.15)], 0.16, "corrugated#9aa09d@0.4", 10, 1.6); p3 = w(3.7, -6.7); pl.pipe(m, [(*p3, -1.15), (*p3, 0.1)], 0.03, "paint#a4622a@0.3", 7)
    put(kit, "server", *w(7.0, -6.8), 0.7, 0.8, B, 2.0, 0, V_, lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, -hh / 2), (w_ / 2, d / 2, hh / 2), BLACK, "z-"), [m.box((-w_ / 2 + 0.05, -d / 2 - 0.01, -hh / 2 + 0.15 + i * 0.13), (w_ / 2 - 0.05, -d / 2, -hh / 2 + 0.25 + i * 0.13), "paint#34383b@0.2", "y+") or m.box((w_ / 2 - 0.13, -d / 2 - 0.013, -hh / 2 + 0.19 + i * 0.13), (w_ / 2 - 0.1, -d / 2 - 0.01, -hh / 2 + 0.21 + i * 0.13), "paint#5bd08a@0!0.6", "y+") for i in range(13) if i % 5 != 3]), build="metalSheet"); pl.extinguisher(b, *w(5.4, -2.5), B, V_)


def outside(h, site, F, w, POST, SOFFIT, FASCIA, RAIL):
    kit, b, s = h.kit, h.inside, h.street; WALK, GUT = "concrete#a79f90@0.5", "concreteWorn#8d877b@0.65"; g = lambda x, y: site.natural(x, y) + 0.05
    rects = [(-13.2, -10.6, -1.4, 11.0, M - 0.55), (-16.6, -4.1, -13.3, 3.6, M - 0.35)]
    for i in range(21):  # the wing in slices of a metre
        y = -11.4 + i * 1.12; east = 14.4 - (y + 8.85) * 0.3124 if y > -8.85 else 6.6 + (y + 11.66) * 2.88; west = 6.6 - (y + 11.66) * 0.3384 if y < 4.9 else 1.0
        if east - west > 1: rects.append((west + 0.1, y, east - 0.2, y + 1.1, B - 0.45))
    site.fit(rects, 2.2); path = site.path; NE, SE, SW, NW = (8.142, 11.899), (14.623, -8.849), (6.512, -11.668), (0.899, 9.785); out = lambda p, d, k: (p[0] + d[0] * k, p[1] + d[1] * k); V = (-0.29815, 0.95452); UU = (V[1], -V[0]); ny = (0.9599, 0.2802)
    path("way.w1", (-13.4, -12.4), (-13.4, -4.1), 1.6, GUT); path("way.w2", (-13.4, 3.6), (-13.4, 12.8), 1.6, GUT); path("way.s", (-1.26, -10.82), (-13.4, -10.82), 1.6, GUT); path("way.n", (-13.4, 11.24), (0.9, 11.24), 1.6, GUT)
    path("way.ne", (0.9, 9.785), out(NE, ny, 2.0), 2.4, WALK, lambda x, y: B + 0.015 if 2.8 < x < 6.4 else None, 2.0); path("way.e", NE, SE, 2.4, WALK, lambda x, y: B + 0.015 if 5.6 < y < 9.2 else None, 2.17); path("way.se", out(SE, UU, 2.0), SW, 1.8, GUT)
    path("way.i", (6.512, -11.668), (5.1, -7.45), 1.4, GUT); path("way.c0", (-1.26, -7.4), (-1.26, -10.82), 1.4, GUT)
    # West porch: a level terrace cut into the hill, three thin posts, steps up to the walk.
    s.pad(-16.6, -4.1, -13.4, 3.6, M, 0.5, "slate#7a7f78@0.35", GUT); p = lambda y: (-16.3, y); names = []
    for i, y in enumerate((-3.7, -0.25, 3.2)): q = kit.panel(f"porch.post{i}", "column", "steelColumn", (-16.3, y, (M + 3.2) / 2), 0, 0, (0.09, 3.2 - M, 0.09), 0); names.append(q.name); m = q.mesh((0, 0, 0)); m.tube((-16.3, y, M), (-16.3, y, 3.2), 0.045, POST, 10, caps=False); m.box((-16.4, y - 0.1, M), (-16.2, y + 0.1, M + 0.02), POST, "z-")
    flat(b, "porch", [(-17.0, -4.5), (-13.4, -4.5), (-13.4, 4.0), (-17.0, 4.0)], 3.42, 0, "gravelRoof#ad6c60@0.5", SOFFIT, FASCIA, 0.2, 0.3)
    [s.sloped_wall((-16.75, y0), (-16.75, y1), M - 0.4, g(-16.9, y0) + 0.25, g(-16.9, y1) + 0.25, 0.26, "ledgestone#b8a98a@0.45", "stucco#d2c8b0@0.35") for y0, y1 in ((-4.1, -1.6), (1.1, 3.6))]; s.sloped_wall((-16.75, 3.72), (-14.9, 3.72), M - 0.4, g(-16.9, 3.8) + 0.25, g(-14.9, 3.8) + 0.12, 0.24, "ledgestone#b8a98a@0.45", "stucco#d2c8b0@0.35"); s.sloped_wall((-16.75, -4.22), (-14.9, -4.22), M - 0.4, g(-16.9, -4.3) + 0.25, g(-14.9, -4.3) + 0.12, 0.24, "ledgestone#b8a98a@0.45", "stucco#d2c8b0@0.35")
    zh = g(-18.9, -0.25); s.steps((-16.6, -0.25, M), (-16.6 - max(2.1, (zh - M) / 0.7), -0.25, zh), 2.5, round((zh - M) / 0.16), "concrete#a79f90@0.4", cheeks="ledgestone#b8a98a@0.45"); s.bench(-14.0, -2.6, M, PI / 2); s.bin(-13.8, 2.7, M); [plant_pot_(s, x, y, M) for x, y in ((-13.9, -3.7), (-13.9, 1.3))]
    m = F["w2"].at(2.0, 0); m = F["w2"].at(4.5, 0); m.box((3.3, 0.0, M + 2.32), (5.7, 0.03, M + 2.5), "paint#4b3f33@0.3", "y-"); m.text("HILL HOUSE", (4.5, 0.031, M + 2.35), 0.12, "paint#e3ddcc@0.1", 0.012, right=(-1, 0, 0), fit=2.4)
    # The south court, level with the doors.
    ring = [(-1.26, -7.4), (4.977, -7.4), (3.909, -3.975), (-1.26, -4.817)]; p = kit.slab("court", -1.26, -7.4, 4.98, -3.975, M, 0.9, "slab", 0, "slate#7a7f78@0.35", None, outline=ring, inside=False); m = p.mesh((0, 0, 0)); m.quad((-1.26, -7.4, M - 0.9), (4.977, -7.4, M - 0.9), (4.977, -7.4, M), (-1.26, -7.4, M), "ledgestone#b8a98a@0.45", (0, -1, 0))
    zc = g(1.9, -8.3); s.steps((1.9, -8.15, zc), (1.9, -7.4, M), 2.2, max(3, round((M - zc) / 0.15)), "concrete#a79f90@0.4"); s.planter(-1.1, -9.8, 0.5, -8.0, g(-0.3, -9), 0.5, "ledgestone#b8a98a@0.45", "stucco#d2c8b0@0.35", seed=3); s.patio(3.0, -6.1, M, 0.3, 3); s.bench(0.1, -5.25, M, 0.0)
    # The terrace on the roof of the wing: a thin rail behind the eaves, seats, and the air handler.
    z = A - 0.06; corners = [(-1.1, -5.2), (3.6, -4.45), (6.3, -12.0), (15.1, -8.95), (8.35, 12.4), (-0.0, 11.7), (-1.1, 11.7)]; rail = {"top": POST, "bars": POST, "steel": True}
    for i, (p, q) in enumerate(zip(corners, corners[1:])):
        n = max(1, math.ceil(math.dist(p, q) / 3.6)); [b.rail(f"terrace.{i}.{k}", *[(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (k / n, (k + 1) / n)], z, 3, 1.05, rail) for k in range(n)]
    def table(m, w_, d, hh): m.lathe([(0.5, hh / 2 - 0.04), (0.5, hh / 2), (0, hh / 2)], (0, 0, 0), "steel#8a8d88@0.35", 20); m.lathe([(0, hh / 2 - 0.04), (0.5, hh / 2 - 0.04)][::-1], (0, 0, 0), "steel#8a8d88@0.35", 20); m.tube((0, 0, -hh / 2), (0, 0, hh / 2 - 0.04), 0.035, BLACK, 8); m.lathe([(0.26, -hh / 2), (0.24, -hh / 2 + 0.03), (0, -hh / 2 + 0.05)], (0, 0, 0), BLACK, 14)
    for i, (x, y) in enumerate(((1.4, 1.6), (6.4, -0.4), (5.2, 7.4))): put(kit, f"terrace.table{i}", x, y, 0.95, 0.95, z, 0.74, 3, (0, -1), table, build="metalSheet", outside=True); [b.chair(x + 0.85 * math.cos(a), y + 0.85 * math.sin(a), z, a - PI / 2, seat="paint#c06a3a@0.35") for a in (0.4 + i, 2.5 + i, 4.4 + i)]
    def unit(m, w_, d, hh): m.box((-w_ / 2, -d / 2, -hh / 2 + 0.12), (w_ / 2, d / 2, hh / 2), "paint#a9a89c@0.45"); [m.box((-w_ / 2, v, -hh / 2), (w_ / 2, v + 0.1, -hh / 2 + 0.12), WOOD) for v in (-d / 2 + 0.1, d / 2 - 0.2)]; [m.box((-w_ / 2 + 0.1, -d / 2 - 0.02, -hh / 2 + 0.25 + k * 0.1), (w_ / 2 - 0.1, -d / 2, -hh / 2 + 0.3 + k * 0.1), "paint#6e706a@0.4", "y+") for k in range(int((hh - 0.4) / 0.1))]; [pl.hoop(m, (u, 0, hh / 2 + 0.02), (0, 0, 1), r, 0.012, BLACK, 18) for u in (-w_ / 4, w_ / 4) for r in (0.12, 0.24, 0.36)]
    put(kit, "terrace.unit", *w(5.0, -5.8), 2.4, 1.3, z, 1.25, 3, (0.954, 0.298), unit, build="metalSheet", outside=True); put(kit, "roof.unit", -10.6, 8.0, 2.0, 1.2, R, 1.0, 3, (0, -1), unit, build="metalSheet", outside=True); [put(kit, f"roof.vent{i}", x, y, 0.5, 0.5, R, 0.7, 3, (0, -1), lambda m, w_, d, hh: m.lathe([(0.12, -hh / 2), (0.12, 0.1), (0.24, 0.12), (0.24, 0.2), (0, hh / 2)], (0, 0, 0), "seamMetal#8f9694@0.5", 12), build="metalSheet", outside=True) for i, (x, y) in enumerate(((-4.0, 8.4), (-4.4, -1.0)))]
    m = b.on(0, 2, z); [kit.light((x, y, z - 0.45), "#ffdcae", 700, 6, "walk") for x, y in ((-14.9, -0.25), (0.4, -5.3), (4.0, 11.4))]; [F[f].at(u, k).lathe([(0.0, -0.1), (0.07, -0.08), (0.08, 0.06), (0.05, 0.1), (0, 0.1)], (u, 0.09, zz), "paint#fff0cf@0!0.5", 10) for f, u, k, zz in (("w2", 5.85, 0, M + 2.2), ("c0", 1.98, 0, M + 2.2), ("ne", 5.05, 0, B + 2.2))]
    s.lamp(-19.5, -4.0, g(-19.5, -4.0)); s.totem(-19.4, 2.8, g(-19.4, 2.8), PI / 2, "HILL HOUSE", ("CAMPUS PLANNING", "MAPS AND MODELS", "ARCHIVE BELOW, EAST DOOR"))


def plant_pot_(s, x, y, z): s.pot(x, y, z, 0.4)


def army(h, site, F, w):
    """Set `occupied`: the staff of the army sits here. Their map is the model, and the beacon burns on the terrace."""
    kit, b, s = h.kit, h.inside, h.street; SET = "occupied"; z = A - 0.06; g = lambda x, y: site.natural(x, y); own = lambda name, x, y, w_, d, z_, hh, face, fill, storey=0, **k: put(kit, f"occ.{name}", x, y, w_, d, z_, hh, storey, face, fill, set_=SET, **{"build": "woodPost", **k})
    def candles(m, w_, d, hh): m.box((-w_ / 2, -d / 2, hh / 2 - 0.05), (w_ / 2, d / 2, hh / 2), WOOD); [m.box((u - 0.04, v - 0.04, -hh / 2), (u + 0.04, v + 0.04, hh / 2 - 0.05), WOOD, "z- z+") for u in (-w_ / 2 + 0.08, w_ / 2 - 0.08) for v in (-d / 2 + 0.08, d / 2 - 0.08)]; [m.lathe([(0.03, 0), (0.028, 0.08 + 0.05 * (i % 3)), (0, 0.09 + 0.05 * (i % 3))], (-w_ / 2 + 0.2 + 0.13 * i, 0.12 * (i % 2), hh / 2), "paint#e6dcc0@0.15", 8) or m.lathe([(0, 0), (0.013, 0.03), (0, 0.08)], (-w_ / 2 + 0.2 + 0.13 * i, 0.12 * (i % 2), hh / 2 + 0.09 + 0.05 * (i % 3)), "paint#ffc765@0!2", 6) for i in range(7)]; papers(m, 0.3, -0.25, hh / 2, 99, 4); sword(m, (0.1, 0.2, hh / 2 + 0.012), (0.55, 0.05, 0), (0, 1, 0))
    own("candles", -11.7, -5.9, 1.5, 0.6, M, 0.85, (0, -1), candles); kit.light((-11.7, -5.9, M + 1.3), "#ffb45e", 700, 7, SET)
    def beacon(m, w_, d, hh): m.lathe([(0.34, hh / 2 - 0.35), (0.5, hh / 2 - 0.1), (0.52, hh / 2), (0.48, hh / 2), (0.44, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 14); [m.beam((0.45 * math.cos(a), 0.45 * math.sin(a), -hh / 2), (0.3 * math.cos(a), 0.3 * math.sin(a), hh / 2 - 0.2), 0.05, 0.05, IRON) for a in (0.5, 2.6, 4.7)]; [m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), hh / 2 - 0.08), (-0.15 * math.cos(a), -0.15 * math.sin(a), hh / 2 + 0.55), 0.08, 0.07, "planks#3a2a1e@0.8") for a in [i * 0.9 for i in range(7)]]; embers(m, 0.8, 0.8, hh / 2 - 0.12, 5, 40); [m.lathe([(0.0, 0.0), (0.09, 0.12), (0.05, 0.35), (0, 0.6)], (0.18 * math.cos(a), 0.18 * math.sin(a), hh / 2), "paint#ff8a2a@0!1.6", 7) for a in (0.3, 2.2, 4.3)]
    bx, by = w(6.4, 4.6); own("beacon", bx, by, 1.0, 1.0, z, 1.15, (0, 1), beacon, 3, build="metalSheet", outside=True); kit.light((bx, by, z + 2.2), "#ff8a3c", 5200, 24, SET)
    def mantlet(m, w_, d, hh): [m.box((-w_ / 2 + i * w_ / 7 + 0.005, -0.03, -hh / 2 + 0.1), (-w_ / 2 + (i + 1) * w_ / 7 - 0.005, 0.03, hh / 2 - 0.05 * (i % 3)), "planks#6f5236@0.45") for i in range(7)]; [m.box((-w_ / 2, 0.03, zz), (w_ / 2, 0.08, zz + 0.12), WOOD) for zz in (-hh / 2 + 0.35, hh / 2 - 0.45)]; [m.beam((u, 0.05, hh / 2 - 0.5), (u, 0.6, -hh / 2 + 0.03), 0.07, 0.07, WOOD) for u in (-w_ / 2 + 0.2, w_ / 2 - 0.2)]
    for i, (u, v) in enumerate(((8.6, 0.6), (8.6, 7.6), (8.6, -5.4), (3.4, -8.0))): x, y = w(u, v); own(f"mantlet{i}", x, y, 1.7, 0.18, z, 1.55, (0.954, 0.298) if i < 3 else (0.298, -0.954), mantlet, 3, outside=True)
    roof = lambda x, y: min((p for p in kit.panels if p.name.startswith("roof.r.")), key=lambda p: math.dist(p.center[:2], (x, y))).name
    hang(kit, "occ.west", (-14.72, -0.3, 6.62), 1.7, 2.9, PI / 2, roof(-14, 0), 2, seed=3); hang(kit, "occ.south", (-7.3, -6.14, 6.62), 1.7, 2.6, PI, roof(-7, -5.5), 2, seed=4)
    sandbags(s, -15.0, 3.0 + 1.9, g(-15.0, 4.9), 0.0, 2.6); sandbags(s, 11.6, 8.6, g(11.6, 8.6), PI / 2 + 0.3, 3.0); sandbags(s, 5.2, 13.6, g(5.2, 13.6), 0.28, 2.6, 3); sandbags(s, 2.0, -9.6, g(2.0, -9.6), 0.0, 3.0); [standard(kit, s, (x, y, g(x, y)), 4.2, SET, ground=True) for x, y in ((-18.4, 2.2), (3.9, -9.8))]


def places(kit, w):
    o = kit.place; a, m, u, d, e = "Hill House: ways in", "Hill House: main floor", "Hill House: upstairs", "Hill House: lower floor", "Occupation: set `occupied`"
    for n, p, t in (("West door", (-15.0, -0.25, M), "under the porch, steps up to the walk"), ("Court door", (0.6, -6.6, M), "into the model room"), ("Court door, east", (3.6, -5.4, M), "into the meeting room"), ("Lower door, north", (4.0, 12.2, B), "2.8 m wide level strip"), ("Lower door, east", (10.8, 7.8, B), "on the slope")): o(a, n, p, t)
    for n, p, t in (("Hall", (-10.6, -0.4, M), "fireplace, counter"), ("Model room", (-10.8, -9.6, M), "the hill in white card"), ("Office", (-10.9, 5.4, M), ""), ("Print room", (-7.2, 8.4, M), ""), ("Survey room", (-3.2, 6.4, M), ""), ("Drawing office", (*w(4.9, 6.0), M), "drawing boards along the windows"), ("Meeting room", (*w(1.4, -4.2), M), "")): o(m, n, p, t)
    for n, p, t in (("Stair, head", (-3.4, -3.6, A), ""), ("Planning", (-9.4, 0.4, A), ""), ("Planning, north", (-9.6, 9.0, A), ""), ("Staff room", (-3.0, 4.9, A), "terrace door"), ("Terrace", (2.6, 3.2, A - 0.06), "over the whole slope to the east"), ("Terrace, south end", (*w(2.2, -3.4), A - 0.06), "over the court")): o(u, n, p, t)
    for n, p, t in (("Archive", (*w(5.6, 6.9), B), "three rows of racks"), ("Furnace room", (*w(5.4, -4.6), B), "dead end")): o(d, n, p, t)
    for n, p, t in (("Map table", (-10.6, -6.2, M), "candles beside the model"), ("Beacon", (*w(5.0, 4.6), A - 0.06), "big fire on the terrace; four mantlets at the rail"), ("West post", (-15.0, 6.0, 1.0), "sandbags")): o(e, n, p, t)
