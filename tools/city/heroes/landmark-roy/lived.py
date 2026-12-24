"""What makes the wide floors lived in, and gives cover there: islands in the lobbies, screens and filing cabinets in the
offices, lockers and framed drawings along the corridors, benches with green in the link. Runs inside model.py after occupied.py."""
FELT, OAK, STEELG, LEAF = ("canvas#5f7a80@0.2", "canvas#8a7a52@0.2", "canvas#6a7058@0.2"), "planks#8b6a47@0.12", "paint#9a9c96@0.2", ("paint#4f6a45@0.1", "paint#5f7a4c@0.1", "paint#3f5a42@0.1")
PAPER, DEEP_ = "paint#ece6d6@0.1", "paint#1d2a3a@0.1"

# ---------------------------------------------------------------- Drawings of physics, as lines in a box one wide and one high
arc = lambda cx, cy, rx, ry, a0=0.0, a1=2 * math.pi, n=18, turn=0.0: [(cx + rx * math.cos(a) * math.cos(turn) - ry * math.sin(a) * math.sin(turn), cy + rx * math.cos(a) * math.sin(turn) + ry * math.sin(a) * math.cos(turn)) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))]
wave = lambda f, n=24, x0=0.06, x1=0.94: [(x0 + (x1 - x0) * i / n, f(i / n)) for i in range(n + 1)]
W_, G_, Y_, R_I, B_ = "paint#e8ecf0@0.05", "paint#7fb08a@0.05", "paint#e0b54a@0.05", "paint#c9493c@0.05", "paint#2a3340@0.05"
MOTIFS = {
    "spectrum": (PAPER, [(B_, wave(lambda t: 0.16 + sum(h_ * math.exp(-((t - c) / s_) ** 2) for h_, c, s_ in ((0.55, 0.22, 0.03), (0.3, 0.45, 0.05), (0.68, 0.7, 0.025))), 40)), (R_I, [(0.06, 0.12), (0.94, 0.12)]), (R_I, [(0.06, 0.12), (0.06, 0.9)])]),
    "orbits": (DEEP_, [(W_, arc(0.5, 0.5, 0.4, 0.15, turn=t)) for t in (0.0, math.pi / 3, 2 * math.pi / 3)] + [(Y_, arc(0.5, 0.5, 0.035, 0.045, n=8))]),
    "rings": (DEEP_, [(c, arc(0.5, 0.5, r_, r_ * 1.15, n=20)) for r_, c in ((0.08, Y_), (0.17, W_), (0.25, Y_), (0.32, W_), (0.385, Y_))]),
    "waves": (PAPER, [(c, wave(lambda t, i=i: 0.5 + 0.26 * math.exp(-((t - 0.5) / 0.28) ** 2) * math.sin(t * 34 + i * 0.9) + 0.1 * (i - 1))) for i, c in enumerate((B_, R_I, B_))]),
    "prism": (DEEP_, [(W_, [(0.32, 0.25), (0.68, 0.25), (0.5, 0.75), (0.32, 0.25)]), (W_, [(0.05, 0.38), (0.41, 0.5)])] + [(c, [(0.59, 0.5), (0.95, 0.46 - 0.07 * i)]) for i, c in enumerate((R_I, Y_, G_, "paint#5f8fd0@0.05"))]),
    "pendulum": (PAPER, [(B_, arc(0.5, 0.5, 0.36 * math.sin(math.pi * i / 7 + 0.2), 0.42, 0, 2 * math.pi, 16, 0.45 * i)) for i in range(4)]),
    "tracks": (DEEP_, [(c, [(0.5 + s_ * (0.05 + 0.4 * i / 9) * math.cos(a + b_ * i), 0.5 + (0.05 + 0.4 * i / 9) * math.sin(a + b_ * i)) for i in range(10)]) for s_, a, b_, c in ((1, 0.3, 0.14, W_), (1, 1.3, -0.2, Y_), (-1, 0.6, 0.1, W_), (-1, -0.7, -0.17, R_I), (1, -1.1, 0.08, G_), (-1, 1.6, 0.05, W_))]),
}
NAMES_ = list(MOTIFS)


def strokes(m, at, lines_, w, h, out, thick=0.012, turn=0.0):
    """Lines on a flat sheet; `at` takes metres right, up and off the sheet."""
    for col, pts in lines_:
        pts = [((u - 0.5) * w, v * h) for u, v in pts]
        for a, c in zip(pts, pts[1:]):
            l = math.dist(a, c)
            if l < 1e-4: continue
            nx, nz = -(c[1] - a[1]) / l * thick / 2, (c[0] - a[0]) / l * thick / 2; m.quad(at(a[0] + nx, a[1] + nz, 0.004), at(c[0] + nx, c[1] + nz, 0.004), at(c[0] - nx, c[1] - nz, 0.004), at(a[0] - nx, a[1] - nz, 0.004), col, out)


def picture(x, y, k, face, what, w=1.3, h=0.95, low=1.15):
    field, lines_ = MOTIFS[what]; m, at, r = b.hung(x, y, L[k] + low, face, w, h, "paint#2a2624@0.1", field); strokes(m, lambda u, v, o: at(u, v, 0.032 + o), lines_, w - 0.1, h, (*face, 0))


# ---------------------------------------------------------------- Pieces
def stand(x, y, k, turn, front, back, mat=GRAPH):
    """A free board on two feet with a drawing on each side: a man behind it is hidden from knee to crown."""
    m = thing("stand", x, y, 1.9, 0.5, 1.95, k, turn, build="woodPost"); m.box((-0.95, -0.03, 0.5), (0.95, 0.03, 1.95), mat)
    for s_ in (-0.8, 0.8): m.box((s_ - 0.03, -0.25, 0), (s_ + 0.03, 0.25, 0.05), GREY, "z-"); m.box((s_ - 0.025, -0.025, 0.05), (s_ + 0.025, 0.025, 0.5), GREY, "z- z+")
    for o, what in ((-1, front), (1, back)):
        field, lines_ = MOTIFS[what]; at = lambda u, v, d, o=o: (-u * o, o * (0.034 + d), 0.58 + v); m.quad(at(-0.88, 0, 0), at(0.88, 0, 0), at(0.88, 1.3, 0), at(-0.88, 1.3, 0), field, (0, o, 0)); strokes(m, at, lines_, 1.7, 1.3, (0, o, 0), 0.016)


def bush(m, x, y, z, high, seed, n=6):
    """Leaves in a fan; each is a bent blade that shows from both sides."""
    for i in range(n):
        a = seed * 1.7 + i * 2.4; r_ = high * (0.35 + 0.12 * ((i * 5 + seed) % 4)); c, s_ = math.cos(a), math.sin(a); w = 0.055 + 0.02 * (i % 3); p = lambda t, o: (x + c * r_ * t - s_ * w * o, y + s_ * r_ * t + c * w * o, z + high * (1.5 * t - 0.65 * t * t))
        for o in (1, -1): m.face([p(0.0, -0.3), p(0.0, 0.3), p(0.6, 1), p(1, 0), p(0.6, -1)], LEAF[(i + seed) % 3], (-c * o, -s_ * o, 0.6 * o))


def pot(x, y, k, seed=1, high=1.1):
    m = b.on(x, y, L[k]); m.lathe([(0.17, 0.0), (0.23, 0.45), (0.2, 0.45), (0.19, 0.4), (0.0, 0.4)], (x, y, L[k]), "paint#4a4c4e@0.2", 8); bush(m, x, y, L[k] + 0.4, high, seed, 8)


def island(x, y, k, turn=0.0, w=2.8, seed=1):
    """A planter with a bench along each side: the seat for whoever waits, the cover for whoever does not."""
    m = thing("island", x, y, w, 0.7, 0.9, k, turn, build="concrete"); m.box((-w / 2, -0.35, 0), (w / 2, 0.35, 0.9), "concrete#b4afa4@0.25", "z- z+"); m.quad((-w / 2, -0.35, 0.84), (w / 2, -0.35, 0.84), (w / 2, 0.35, 0.84), (-w / 2, 0.35, 0.84), "canvas#4b3d30@0.4", (0, 0, 1))
    for o in (1, -1): m.box((-w / 2 + 0.05, o * 0.37 if o > 0 else -0.8, 0.39), (w / 2 - 0.05, 0.8 if o > 0 else -0.37, 0.45), OAK); [m.box((u - 0.03, o * 0.42 if o > 0 else -0.74, 0), (u + 0.03, 0.74 if o > 0 else -0.42, 0.39), GREY, "z- z+") for u in (-w / 2 + 0.4, w / 2 - 0.4)]
    for i in range(round(w / 0.7)): bush(m, -w / 2 + 0.4 + 0.7 * i, 0.08 * (-1) ** i, 0.84, 0.62 + 0.12 * (i % 3), seed + i, 6)


def files(x, y, k, turn=0.0, n=4, mat=STEELG, double=False):
    """Filing cabinets shoulder to shoulder, three drawers each; `double` puts a second row at their back."""
    w, d = 0.47 * n, 1.24 if double else 0.62; m = thing("files", x, y, w, d, 1.08, k, turn, build="metalSheet"); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 1.08), mat, "z-")
    for o in (-1, 1) if double else (-1,):
        yy = o * (d / 2 + 0.003)
        for i in range(n):
            u = -w / 2 + 0.47 * i; m.quad((u - 0.004, yy, 0.05), (u + 0.004, yy, 0.05), (u + 0.004, yy, 1.05), (u - 0.004, yy, 1.05), GRAPH, (0, o, 0)) if i else None
            for j in range(3): m.quad((u + 0.15, yy, 0.27 + 0.34 * j), (u + 0.32, yy, 0.27 + 0.34 * j), (u + 0.32, yy, 0.3 + 0.34 * j), (u + 0.15, yy, 0.3 + 0.34 * j), GRAPH, (0, o, 0))
        for j in (1, 2): m.quad((-w / 2, yy, 0.036 + 0.34 * j), (w / 2, yy, 0.036 + 0.34 * j), (w / 2, yy, 0.044 + 0.34 * j), (-w / 2, yy, 0.044 + 0.34 * j), GRAPH, (0, o, 0))
    return m


def felt(x, y, k, turn, w=1.8, high=1.35, tone=0):
    m = thing("felt", x, y, w, 0.07, high, k, turn, build="woodPost"); m.box((-w / 2, -0.03, 0.1), (w / 2, 0.03, high - 0.03), FELT[tone], "z+"); m.box((-w / 2, -0.035, high - 0.03), (w / 2, 0.035, high), STEELG); [m.box((s_ * (w / 2 - 0.1) - 0.02, -0.2, 0), (s_ * (w / 2 - 0.1) + 0.02, 0.2, 0.1), GREY, "z-") for s_ in (-1, 1)]


def boxes(x, y, k, turn=0.0, seed=1):
    """Moving boxes, half unpacked."""
    m = thing("boxes", x, y, 1.25, 0.8, 1.15, k, turn, build="woodPost"); tone = ("paint#a98557@0.35", "paint#b5925f@0.35", "paint#97744a@0.35")
    for i, (u, v, z, w, d, h) in enumerate(((-0.33, 0.0, 0, 0.55, 0.7, 0.42), (0.3, 0.05, 0, 0.58, 0.6, 0.5), (-0.3, -0.04, 0.42, 0.5, 0.52, 0.36), (0.28, 0.0, 0.5, 0.46, 0.46, 0.3), (-0.28, 0.02, 0.78, 0.4, 0.4, 0.37))): m.box((u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + h), tone[(i + seed) % 3], "z-"); m.quad((u - 0.03, v - d / 2, z + h + 0.002), (u + 0.03, v - d / 2, z + h + 0.002), (u + 0.03, v + d / 2, z + h + 0.002), (u - 0.03, v + d / 2, z + h + 0.002), PAPER, (0, 0, 1))


def rolling(x, y, k, turn, seed=0):
    """A white board on wheels, full of somebody's afternoon."""
    m = thing("rolling", x, y, 1.9, 0.5, 1.95, k, turn, build="metalSheet"); m.box((-0.95, -0.025, 0.75), (0.95, 0.025, 1.95), STEELG); [m.box((s_ - 0.03, -0.25, 0), (s_ + 0.03, 0.25, 0.08), GREY, "z-") for s_ in (-0.85, 0.85)]; [m.box((s_ - 0.02, -0.02, 0.08), (s_ + 0.02, 0.02, 0.75), GREY, "z- z+") for s_ in (-0.85, 0.85)]
    for o in (-1, 1):
        at = lambda u, v, d, o=o: (-u * o, o * (0.028 + d), 0.8 + v); m.quad(at(-0.9, 0, 0), at(0.9, 0, 0), at(0.9, 1.1, 0), at(-0.9, 1.1, 0), "paint#eef0ee@0.05", (0, o, 0)); what = NAMES_[(seed + (o > 0) * 3) % len(NAMES_)]
        strokes(m, at, [(B_ if c in (W_, Y_) else c, [(0.03 + 0.5 * u, 0.1 + 0.8 * v) for u, v in pts]) for c, pts in MOTIFS[what][1]] + [((B_, R_I, B_, G_)[i % 4], [(0.58, 0.86 - 0.13 * i), (0.7, 0.88 - 0.13 * i), (0.74 + 0.04 * ((seed + i * 3) % 5), 0.85 - 0.13 * i)]) for i in range(6)], 1.76, 1.1, (0, o, 0), 0.014)


def copier(x, y, k, turn):
    m = thing("copier", x, y, 0.75, 0.7, 1.15, k, turn, build="metalSheet"); m.box((-0.37, -0.35, 0.03), (0.37, 0.35, 0.95), "paint#c9cac4@0.15", "z-"); m.box((-0.37, -0.3, 0.98), (0.37, 0.35, 1.12), GRAPH); m.box((0.05, -0.42, 0.95), (0.35, -0.3, 1.02), GRAPH); m.quad((0.08, -0.424, 0.96), (0.32, -0.424, 0.96), (0.32, -0.424, 1.01), (0.08, -0.424, 1.01), "paint#9fd0e0@0!0.4", (0, -1, 0)); m.box((-0.62, -0.2, 0.6), (-0.37, 0.2, 0.63), GRAPH)
    for j in range(3): m.quad((-0.33, -0.353, 0.12 + 0.2 * j), (0.33, -0.353, 0.12 + 0.2 * j), (0.33, -0.353, 0.13 + 0.2 * j), (-0.33, -0.353, 0.13 + 0.2 * j), GRAPH, (0, -1, 0))


def drinks(x, y, k, turn, tone="paint#7a2a2a@0.15"):
    """A machine that sells cans; its front is a light in the dark lobby."""
    m = thing("drinks", x, y, 1.0, 0.8, 1.85, k, turn, build="metalSheet"); m.box((-0.5, -0.4, 0), (0.5, 0.4, 1.85), tone, "z-"); m.quad((-0.44, -0.404, 0.5), (0.22, -0.404, 0.5), (0.22, -0.404, 1.75), (-0.44, -0.404, 1.75), "paint#f2ead6@0!0.35", (0, -1, 0)); m.quad((-0.44, -0.404, 0.16), (0.22, -0.404, 0.16), (0.22, -0.404, 0.38), (-0.44, -0.404, 0.38), "paint#141414@0.1", (0, -1, 0)); m.quad((0.29, -0.404, 0.95), (0.44, -0.404, 0.95), (0.44, -0.404, 1.35), (0.29, -0.404, 1.35), GRAPH, (0, -1, 0))
    for j in range(4):
        for i in range(5): u, z = -0.4 + 0.125 * i, 0.55 + 0.3 * j; m.box((u, -0.43, z), (u + 0.075, -0.404, z + 0.17), SPOOLS[(i + 2 * j) % 5], "y+ z-")


def bins(x, y, k, turn):
    m = thing("bins", x, y, 1.35, 0.45, 0.95, k, turn, build="metalSheet"); m.box((-0.67, -0.22, 0), (0.67, 0.22, 0.88), GRAPH, "z- z+")
    for i, c in enumerate(("paint#3f6fae@0.15", "paint#5f8a55@0.15", "paint#7a7c7a@0.15")): u = -0.45 + 0.45 * i; m.box((u - 0.215, -0.225, 0.88), (u + 0.215, 0.225, 0.95), c, "z-"); m.quad((u - 0.11, -0.05, 0.952), (u + 0.11, -0.05, 0.952), (u + 0.11, 0.05, 0.952), (u - 0.11, 0.05, 0.952), "paint#141414@0.1", (0, 0, 1))


def meeting(x, y, k, w, d, seats, papers=0):
    """A long table one can turn over the talk at; `papers` piles of exams lie on it."""
    m = thing("meeting", x, y, w, d, 0.76, k, build="woodPost"); m.box((-w / 2, -d / 2, 0.7), (w / 2, d / 2, 0.76), OAK); [m.box((s_ * (w / 2 - 0.5) - 0.05, -d / 2 + 0.2, 0), (s_ * (w / 2 - 0.5) + 0.05, d / 2 - 0.2, 0.7), GRAPH, "z- z+") for s_ in (-1, 1)]
    for i in range(papers): u, v, h = -w / 2 + 0.35 + (w - 0.7) * i / max(1, papers - 1), (-0.22, 0.2, 0.0)[i % 3], 0.04 + 0.05 * (i * 7 % 4); m.box((u - 0.11, v - 0.15, 0.76), (u + 0.11, v + 0.15, 0.76 + h), PAPER, "z-"); m.box((u - 0.1, v - 0.02, 0.76 + h), (u + 0.1, v + 0.0, 0.762 + h), R_I, "z-")
    mm = b.on(x, y, L[k])
    for i in range(seats): u = -w / 2 + w * (i + 0.5) / seats; [chair(E, mm, x + u + rnd.uniform(-0.08, 0.08), y + s_ * (d / 2 + 0.42 + rnd.uniform(0, 0.15)), L[k], (0.0 if s_ > 0 else math.pi) + rnd.uniform(-0.3, 0.3), "planks#6d5136@0.12", "canvas#6a7058@0.3") for s_ in (-1, 1)]


# ---------------------------------------------------------------- Fourth floor: the offices are divided, furnished and used
for x0, x1, n, tone, yy in ((-15.1, -4.1, 4, 0, 12.85), (-3.9, 6.9, 4, 1, 12.85), (7.1, 16.9, 3, 2, 12.85), (17.1, 27.6, 4, 0, 12.85), (-19.5, -9.2, 3, 1, -25.95), (-8.8, 1.8, 3, 2, -25.95), (2.2, 12.8, 3, 0, -25.95)):
    a, z = x0 + 0.4, x1 - 0.4; [felt(a + (z - a) * i / n, yy, 4, Q, 1.9, 1.35, tone) for i in range(1, n)]
files(-9.6, 7.8, 4, 0.0, 5, double=True); rolling(-13.9, 8.6, 4, Q, 1); round_table(E, b.on(-6.4, 8.6, L[4]), -6.4, 8.6, L[4], 0.65, "planks#6d5136@0.12", 3); pot(-4.6, 4.0, 4, 2)
boxes(6.1, 9.2, 4, Q, 1); files(3.2, 4.0, 4, math.pi, 3, "paint#6a7058@0.2"); boxes(16.1, 5.0, 4, 0.0, 2); files(11.8, 4.0, 4, math.pi, 4)
meeting(22.4, 7.6, 4, 4.0, 1.3, 4); rolling(26.6, 7.4, 4, -Q, 4); pot(17.8, 9.6, 4, 5); files(22.6, 4.0, 4, math.pi, 3)
for f_ in (1, -1): b.shelf(nm("books"), -15.6, -20.6 + 0.18 * f_ - 0.17, -13.2, -20.6 + 0.18 * f_ + 0.17, L[4], 1.5, 4, "planks#6d5136@0.12", face=(0, f_), seed=80 + f_)
sofa(-18.9, -21.6, 4, Q, mat="canvas#5f6a48@0.3"); b.table(-17.4, -21.6, L[4], 0.7, 1.2, 0.45, top="planks#6d5136@0.12"); rolling(-10.2, -21.6, 4, -Q, 2); pot(-19.0, -17.4, 4, 3)
files(-3.4, -20.8, 4, 0.0, 5, "paint#6a7058@0.2", double=True); copier(-8.3, -21.6, 4, Q); boxes(1.2, -20.4, 4, Q, 0); boxes(-0.2, -22.4, 4, 0.4, 2)
meeting(7.6, -21.0, 4, 3.4, 1.2, 3, 7); cupboard(12.5, -21.8, 2.0, 0.5, 1.95, 4, -Q, "planks#6d5136@0.12"); pot(2.8, -17.4, 4, 4)
stand(16.2, -19.4, 4, 0.5, "tracks", "prism"); cupboard(13.5, -24.4, 2.4, 0.5, 1.0, 4, Q, "planks#6d5136@0.12"); pot(26.9, -26.2, 4, 6, 1.3); pot(14.0, -26.3, 4, 7, 1.3)

# ---------------------------------------------------------------- Lobbies by the lifts
for k, a, c in ((1, "pendulum", "waves"), (2, "spectrum", "rings"), (3, "prism", "orbits"), (4, "waves", "tracks")):
    island(17.5, -7.0, k, Q, 3.5, k); stand(15.6, 1.6 if k > 1 else -11.4, k, Q if k > 1 else 0.25, a, c)
    (drinks if k % 2 else bins)(20.65, -11.45, k, -Q); pot(26.9, 2.6, k, k + 1); seat_wall(23.2, 2.7, 25.0, 3.15, k)
case(18.2, 2.2, 1.0, 0.6, 2, engine); case(15.0, -11.9, 1.0, 0.6, 3, turbine, 0.3); case(18.2, 2.2, 1.0, 0.6, 4, prism)

# ---------------------------------------------------------------- Corridors: drawings between the doors, lockers where the wall is long
for k in (1, 2, 3, 4):
    for i, x in enumerate((-9.2, -3.9, 7.1, 11.8, 17.2)): picture(x, 3.2 if x != 7.1 else 3.2, k, (0, -1), NAMES_[(i * 2 + k) % 7])
    if k != 2: [picture(x, 0.4, k, (0, 1), NAMES_[(i + k * 3) % 7]) for i, x in enumerate((1.4, 7.0))]; picture(-5.9, -10.9, k, (-1, 0), NAMES_[(k * 2) % 7]) if k != 1 else None
for x in (-4.6, -1.4, 1.8): cupboard(x, -16.16, 3.0, 0.45, 1.9, 1, math.pi, "paint#7d5a3c@0.2", 7)
for i, x in enumerate((-5.6, -2.2, 1.2, 4.6, 8.0)): picture(x, -16.4, 2, (0, 1), NAMES_[(i * 3 + 1) % 7], 1.7, 1.2, 1.0)
for x in (2.1, 7.7): cupboard(x, -16.16, 2.4, 0.45, 1.9, 3, math.pi, "paint#33506e@0.2", 6)
picture(-3.3, -16.4, 3, (0, 1), "rings"); picture(-14.1, -16.4, 3, (0, 1), "orbits"); picture(-3.3, -16.4, 4, (0, 1), "pendulum"); picture(2.1, -16.4, 4, (0, 1), "spectrum"); picture(7.7, -16.4, 4, (0, 1), "tracks")

# ---------------------------------------------------------------- The link above the entrance floor
def truss(x, y, k, turn=0.0):
    """A bridge of steel sticks, loaded until it bent: the students' contest of last spring."""
    m = thing("truss", x, y, 3.2, 0.7, 1.55, k, turn, build="woodPost"); m.box((-1.6, -0.35, 0), (1.6, 0.35, 0.8), OAK, "z-"); n = 8; z = lambda u: 0.98 - 0.1 * math.cos(u * 1.1); red = "paint#a3352a@0.15"
    for s_ in (-0.18, 0.18):
        q = [(-1.4 + 2.8 * i / n, z(-1.4 + 2.8 * i / n)) for i in range(n + 1)]
        for (u0, z0), (u1, z1) in zip(q, q[1:]): m.beam((u0, s_, z0), (u1, s_, z1), 0.03, 0.03, red, caps=False); c = (u0 + u1) / 2, (z0 + z1) / 2 + 0.42; m.beam((u0, s_, z0), (c[0], s_, c[1]), 0.022, 0.022, red, caps=False); m.beam((c[0], s_, c[1]), (u1, s_, z1), 0.022, 0.022, red, caps=False)
        for (u0, z0), (u1, z1), (u2, z2) in zip(q, q[1:], q[2:]): m.beam(((u0 + u1) / 2, s_, (z0 + z1) / 2 + 0.42), ((u1 + u2) / 2, s_, (z1 + z2) / 2 + 0.42), 0.03, 0.03, red, caps=False)
    m.box((-0.12, -0.12, 0.8), (0.12, 0.12, 0.86), GRAPH, "z-"); m.tube((0, 0, 0.45), (0, 0, 0.8), 0.02, STEEL, 5, caps=False); [m.box((s_ * 1.42 - 0.06, -0.25, 0.8), (s_ * 1.42 + 0.06, 0.25, 0.97), GRAPH, "z-") for s_ in (-1, 1)]
island(-28.0, -7.4, 2, 0.0, 3.5, 3); island(-28.0, -7.4, 3, 0.0, 3.5, 5); truss(-35.0, -7.4, 3); island(-28.0, -7.4, 4, 0.0, 3.5, 8); stand(-35.0, -7.4, 4, 0.0, "orbits", "waves")
[pot(x, -5.2, k, k + i) for k in (3, 4) for i, x in enumerate((-41.0, -22.0))]

# ---------------------------------------------------------------- West rooms and the preparation room: what stands along their long walls
mach("rack", -9.62, -2.4, 2, -Q); picture(-15.6, -5.4, 2, (0, 1), "waves"); bench(-18.4, -4.75, 1.9, 0.8, 2, turn=math.pi)  # laser cutters
files(-9.45, -11.1, 2, -Q, 5); rolling(-17.8, -11.6, 2, Q + 0.2, 5); stools([(-14.9, -11.95), (-13.4, -12.0), (-12.3, -10.0)], 2); picture(-12.9, -8.6, 2, (0, -1), "rings")  # drawings
cupboard(-9.35, -2.6, 2.4, 0.45, 2.0, 3, -Q, GRAPH); rolling(-15.4, -4.6, 3, 0.15, 6); picture(-18.0, -5.4, 3, (0, 1), "tracks")  # low temperature
bench(-15.6, -19.3, 3.0, 0.9, 1); stools([(-16.4, -20.1), (-14.9, -20.1)], 1); rolling(-9.75, -22.9, 1, -Q, 4); picture(-13.9, -16.6, 1, (0, -1), "spectrum")  # preparation
