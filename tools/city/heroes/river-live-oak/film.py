"""Things that only a film studio has. `m` is a mesh in building axes, `F` a Frame whose -v is where things look."""
import math
import random

from works import *  # noqa: F403

LIT, BULB = "paint#ffe9bf@0!0.9", "paint#fff0cf@0!0.8"
GREEN = "paint#2fa84a@0.08"


def fresnel(m, x, y, z, to, r=0.15, on=False, hang=0.0, colour="paint#26282b@0.15"):
    """A lens lamp with barn doors, aimed at a point. `hang` is the height of the pipe that carries it."""
    d = unit((to[0] - x, to[1] - y, to[2] - z)); u = unit(cross3(d, (0, 0, 1))); v = cross3(u, d); at = lambda a, b_, c: add((x, y, z), add(add(mul(u, a), mul(v, b_)), mul(d, c)))
    m.tube(at(0, 0, -0.2), at(0, 0, 0.12), r, colour, 9); m.tube(at(0, 0, 0.12), at(0, 0, 0.15), r + 0.02, colour, 9, caps=False)
    m.face([at(r * 0.93 * math.cos(i * math.pi / 5), r * 0.93 * math.sin(i * math.pi / 5), 0.135) for i in range(10)], LIT if on else "steel#aab0b2@0.05", d)
    for a, b_ in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        p, q = (0.0, 1.0) if a else (1.0, 0.0); k = r + 0.02; g = [at(a * k + p * 0 + q * s * r * 0.9, b_ * k + p * s * r * 0.9, 0.14) for s in (-1, 1)] + [at(a * (k + 0.13) + q * s * r * 1.25, b_ * (k + 0.13) + p * s * r * 1.25, 0.28) for s in (1, -1)]
        for f in (g, g[::-1]): m.face(f, BLACK)
    for s in (-1, 1): m.beam(at(s * (r + 0.03), 0, 0), add(at(s * (r + 0.03), 0, 0), (0, 0, r + 0.1)), 0.02, 0.03, STEEL, up=(1, 0, 0), caps=False)
    m.beam(add(at(-(r + 0.03), 0, 0), (0, 0, r + 0.1)), add(at(r + 0.03, 0, 0), (0, 0, r + 0.1)), 0.03, 0.02, STEEL, caps=False)
    if hang: m.tube((x, y, z + r + 0.1), (x, y, hang), 0.018, STEEL, 5, caps=False); m.box((x - 0.04, y - 0.04, hang - 0.05), (x + 0.04, y + 0.04, hang + 0.05), STEEL)


def stand(m, x, y, z, high, turn=0.0, foot=0.45, bag=True):
    """A three-legged stand with a sandbag on one leg."""
    m.tube((x, y, z + 0.1), (x, y, z + high * 0.55), 0.02, STEEL, 6, caps=False); m.tube((x, y, z + high * 0.55), (x, y, z + high), 0.013, STEEL, 6)
    for i in range(3): a = turn + i * 2 * math.pi / 3; m.beam((x, y, z + 0.32), (x + foot * math.cos(a), y + foot * math.sin(a), z + 0.02), 0.03, 0.02, STEEL, caps=False)
    if bag: a = turn; F = Frame(x + 0.3 * math.cos(a), y + 0.3 * math.sin(a), a); F.box(m, (-0.09, -0.24, z + 0.05), (0.09, 0.24, z + 0.17), "canvas#c2622a@0.3")


def standing_lamp(m, x, y, z, high, to, on=False, turn=0.0): stand(m, x, y, z, high - 0.25, turn); fresnel(m, x, y, z + high, to, 0.18, on)


def softbox(m, x, y, z, high, turn, on=False):
    """A cloth box on a stand that gives an even light toward its own -v."""
    stand(m, x, y, z, high, turn); G = Frame(x, y, turn); f = lambda a, b_, c: G(a, b_, z + high + c); front = [f(-0.6, -0.5, -0.45), f(0.6, -0.5, -0.45), f(0.6, -0.5, 0.45), f(-0.6, -0.5, 0.45)]; m.face(front, "paint#fff4dd@0!0.9" if on else "canvas#dcd8cc@0.1", G.way(0, -1)); back = [f(-0.14, 0, -0.12), f(0.14, 0, -0.12), f(0.14, 0, 0.12), f(-0.14, 0, 0.12)]
    for i in range(4): j = (i + 1) % 4; m.face([front[i], front[j], back[j], back[i]], BLACK, tuple(front[i][k] + front[j][k] - 2 * f(0, -0.25, 0)[k] for k in range(3)))
    m.face(back, BLACK, G.way(0, 1)); G.box(m, (-0.1, 0, z + high - 0.1), (0.1, 0.25, z + high + 0.1), CHAR)


def camera(h, name, F, u, v, z, storey, high=1.45, dolly=True, set_=None):
    """The film camera on its dolly: a panel, because one can hide behind it. It looks to -v."""
    def draw(m, w, d, t):
        b = -t / 2
        if dolly:
            m.box((-w / 2, -d / 2 + 0.05, b + 0.14), (w / 2, d / 2, b + 0.2), "steel#6d7072@0.25"); [m.tube((x - 0.03, y, b + 0.1), (x + 0.03, y, b + 0.1), 0.09, BLACK, 10) for x in (-w / 2 + 0.05, w / 2 - 0.05) for y in (-d / 2 + 0.2, d / 2 - 0.15)]; m.tube((0.25, d / 2 - 0.1, b + 0.2), (0.25, d / 2 + 0.05, b + 1.0), 0.02, STEEL, 6); m.tube((-0.25, d / 2 - 0.1, b + 0.2), (-0.25, d / 2 + 0.05, b + 1.0), 0.02, STEEL, 6); m.tube((-0.25, d / 2 + 0.05, b + 1.0), (0.25, d / 2 + 0.05, b + 1.0), 0.022, BLACK, 6); m.box((-0.2, 0.15, b + 0.2), (0.2, 0.5, b + 0.55), BLACK, "z-")
        m.tube((0, -0.1, b + 0.2), (0, -0.1, b + high - 0.25), 0.07, CHAR, 10); m.box((-0.13, -0.28, b + high - 0.25), (0.13, 0.1, b + high - 0.16), CHAR); m.box((-0.12, -0.32, b + high - 0.15), (0.1, 0.18, b + high + 0.12), BLACK); m.box((-0.05, 0.18, b + high - 0.1), (0.07, 0.36, b + high + 0.08), CHAR); m.tube((0, -0.32, b + high), (0, -0.55, b + high), 0.07, BLACK, 12)
        f = [(-0.2, -0.72, b + high - 0.14), (0.2, -0.72, b + high - 0.14), (0.2, -0.72, b + high + 0.14), (-0.2, -0.72, b + high + 0.14)]; k = [(-0.09, -0.55, b + high - 0.08), (0.09, -0.55, b + high - 0.08), (0.09, -0.55, b + high + 0.08), (-0.09, -0.55, b + high + 0.08)]
        for i in range(4): j = (i + 1) % 4; [m.face(q, BLACK) for q in ([f[i], f[j], k[j], k[i]], [k[i], k[j], f[j], f[i]])]
        m.box((0.12, -0.12, b + high + 0.02), (0.3, 0.0, b + high + 0.16), BLACK); m.upright([(0.13, b + high + 0.04), (0.29, b + high + 0.04), (0.29, b + high + 0.14), (0.13, b + high + 0.14)], 0.003, "paint#5f86a8@0!0.4"); m.tube((-0.18, 0.1, b + high + 0.16), (0.12, 0.1, b + high + 0.16), 0.13, BLACK, 14)
    return solid(h, name, F, u, v, z, 0.8, 1.3, high + 0.15, storey, "metalSheet", draw=draw, set_=set_)


def track(m, F, u0, u1, v, z, gauge_=0.62):
    """Straight dolly rail on wedges."""
    for o in (-gauge_ / 2, gauge_ / 2): m.tube(F(u0, v + o, z + 0.07), F(u1, v + o, z + 0.07), 0.022, STEEL, 6)
    n = round(abs(u1 - u0) / 0.9)
    for i in range(n + 1): u = u0 + (u1 - u0) * i / n; F.box(m, (u - 0.05, v - gauge_ / 2 - 0.1, z), (u + 0.05, v + gauge_ / 2 + 0.1, z + 0.04), PLY)


def director(m, F, u, v, z, turn=0.0, words=None, cloth="canvas#1f2226@0.2"):
    """A folding chair of canvas and beech; the back carries a job, never a person."""
    G = Frame(*F(u, v), F.angle + turn)
    for s in (-0.27, 0.27): m.beam(G(s, -0.2, z), G(s, 0.22, z + 0.62), 0.03, 0.03, TIMBER, caps=False); m.beam(G(s, 0.22, z), G(s, -0.2, z + 0.62), 0.03, 0.03, TIMBER, caps=False); G.box(m, (s - 0.025, -0.25, z + 0.62), (s + 0.025, 0.25, z + 0.65), TIMBER); G.box(m, (s - 0.015, 0.2, z + 0.65), (s + 0.015, 0.23, z + 1.0), TIMBER)
    m.face([G(-0.27, -0.22, z + 0.45), G(0.27, -0.22, z + 0.45), G(0.27, 0.2, z + 0.44), G(-0.27, 0.2, z + 0.44)], cloth, (0, 0, 1)); m.face([G(-0.27, -0.22, z + 0.44), G(0.27, -0.22, z + 0.44), G(0.27, 0.2, z + 0.43), G(-0.27, 0.2, z + 0.43)], cloth, (0, 0, -1)); G.box(m, (-0.28, 0.2, z + 0.78), (0.28, 0.225, z + 0.98), cloth)
    if words: small(m, words, G(0, 0.2265, z + 0.85), 0.07, "paint#e6e0cf@0.05", G.way(-1, 0), fit=0.5)


def slate(m, F, u, v, z, lines=("OAK KING", "SC 42  T 7")):
    """A clapperboard leaning where it was put down."""
    q = lambda a, e, o=0.0: F(u + a, v + 0.08 * e - o, z + 0.02 + e); n = F.way(0, -1, 0.25); m.face([q(-0.15, 0), q(0.15, 0), q(0.15, 0.22), q(-0.15, 0.22)], BLACK, n)
    for i in range(6): a = -0.15 + i * 0.05; m.face([q(a, 0.225), q(a + 0.05, 0.225), q(a + 0.065, 0.26), q(a + 0.015, 0.26)], WHITE if i % 2 else BLACK, n)
    for i, t in enumerate(lines): small(m, t, q(0, 0.14 - i * 0.07, 0.004), 0.04, "paint#e9e5da@0.05", F.way(1, 0), up=unit(F.way(0, 0.08, 1)), fit=0.28)


def apple(m, F, u, v, z, n=2, turn=0.0):
    """Apple boxes: the wooden blocks that everything on a set stands on."""
    G = Frame(*F(u, v), F.angle + turn); e = z
    for i in range(n): t = (0.2, 0.1, 0.05)[i % 3]; k = 0.02 * i; G.box(m, (-0.25 + k, -0.15, e), (0.25 + k, 0.15, e + t), ("planks#b08a58@0.2", "planks#a37c4c@0.2")[i % 2], "z-"); e += t


def costumes(h, name, F, u, v, z, storey, w=1.9, seed=1, kind="army", full=1.0, set_=None):
    """A clothes rail on castors. `kind` army is wool, mail and heraldry; `town` is modern clothes."""
    r = random.Random(seed); wool = ("canvas#5a1f22@0.3", "canvas#33402e@0.3", "canvas#6b5a3a@0.3", "canvas#2f3b52@0.3", "canvas#8b7a55@0.3", "canvas#7a7f82@0.4") if kind == "army" else ("canvas#2f3b52@0.15", "canvas#8a4a5a@0.15", "canvas#c9c2b0@0.15", "canvas#3f6b5a@0.15", "canvas#1f2226@0.15", "canvas#b9853f@0.15")
    def draw(m, w, d, t):
        b = -t / 2
        for s in (-w / 2 + 0.03, w / 2 - 0.03): m.tube((s, 0, b + 0.08), (s, 0, t / 2 - 0.05), 0.016, STEEL, 5, caps=False); m.beam((s, -d / 2, b + 0.08), (s, d / 2, b + 0.08), 0.03, 0.03, STEEL)
        m.tube((-w / 2, 0, t / 2 - 0.05), (w / 2, 0, t / 2 - 0.05), 0.016, STEEL, 5); m.beam((-w / 2, 0, b + 0.12), (w / 2, 0, b + 0.12), 0.03, 0.03, STEEL, caps=False); x = -w / 2 + 0.09
        while x < w / 2 - 0.1:
            if r.random() > full: m.beam((x, -0.2, t / 2 - 0.17), (x, 0, t / 2 - 0.08), 0.01, 0.01, TIMBER, up=(1, 0, 0), caps=False); m.beam((x, 0.2, t / 2 - 0.17), (x, 0, t / 2 - 0.08), 0.01, 0.01, TIMBER, up=(1, 0, 0), caps=False); x += 0.12; continue
            c = r.choice(wool); foot = b + r.uniform(0.3, 0.75); k = r.uniform(0.05, 0.09); shape = [(-0.24, foot), (0.24, foot), (0.23, t / 2 - 0.22), (0.05, t / 2 - 0.08), (-0.05, t / 2 - 0.08), (-0.23, t / 2 - 0.22)]
            for o in (1, -1): m.face([(x + o * k / 2 * (1.4 if e < 0 else 1), y, e) for y, e in shape], c, (o, 0, 0))
            for (y0, e0), (y1, e1) in zip(shape, shape[1:] + shape[:1]): m.quad((x - k / 2, y0, e0), (x + k / 2, y0, e0), (x + k / 2, y1, e1), (x - k / 2, y1, e1), c, (0, e1 - e0, y0 - y1))
            if kind == "army" and r.random() < 0.35: m.face([(x + k / 2 + 0.004, y, e) for y, e in ((-0.1, t / 2 - 0.55), (0.1, t / 2 - 0.55), (0.1, t / 2 - 0.35), (-0.1, t / 2 - 0.35))], "paint#c9a02c@0.2", (1, 0, 0))
            x += k + r.uniform(0.015, 0.05)
    return solid(h, name, F, u, v, z, w, 0.52, 1.72, storey, "woodPost", draw=draw, set_=set_)


def mannequin(m, F, u, v, z, coat="canvas#5a1f22@0.3", badge="paint#c9a02c@0.2", mail=True, turn=0.0, helmet=True):
    """A tailor's dummy in a surcoat."""
    c = F(u, v, z); G = Frame(c[0], c[1], F.angle + turn); m.lathe([(0.2, 0), (0.18, 0.04), (0.025, 0.06), (0.025, 0.75)], c, STEEL, 8); m.lathe([(0.24, 0.45), (0.2, 0.75), (0.15, 0.98), (0.2, 1.25), (0.17, 1.42), (0.06, 1.5), (0.055, 1.6)], c, coat, 10)
    for s in (-1, 1): m.tube(G(s * 0.18, 0, z + 1.38), G(s * 0.3, -0.04, z + 0.92), 0.055, "paint#75797b@0.35" if mail else coat, 6)
    if helmet: m.lathe([(0.11, 1.58), (0.12, 1.72), (0.09, 1.84), (0.0, 1.9)], c, "steel#7e8385@0.3", 9); G.box(m, (-0.02, -0.135, z + 1.6), (0.02, -0.1, z + 1.76), "steel#7e8385@0.3")
    else: m.lathe([(0.0, 1.6), (0.09, 1.68), (0.09, 1.78), (0.0, 1.86)], c, "canvas#cbb99a@0.2", 8)
    m.face([G(-0.09, -0.203, z + 1.05), G(0.09, -0.203, z + 1.05), G(0.09, -0.212, z + 1.27), G(-0.09, -0.212, z + 1.27)], badge, G.way(0, -1))


def bulbs(h, F, u0, u1, v, z, circuit):
    """A make-up mirror on the wall at v with a row of bulbs round it."""
    m = h.inside.on(*F((u0 + u1) / 2, v - 0.6), z); F.box(m, (u0, v - 0.03, z + 0.85), (u1, v, z + 1.85), "planks#3a2c22@0.1", "y+"); q = lambda a, e: F(a, v - 0.032, z + e); m.face([q(u0 + 0.12, 0.97), q(u1 - 0.12, 0.97), q(u1 - 0.12, 1.73), q(u0 + 0.12, 1.73)], "steel#bfc9ca@0", F.way(0, -1)); n = max(2, round((u1 - u0) / 0.22))
    for i in range(n + 1):
        for e in (0.91, 1.79): m.lathe([(0.0, -0.035), (0.035, 0.0), (0.0, 0.035)], F(u0 + 0.06 + (u1 - u0 - 0.12) * i / n, v - 0.06, z + e), BULB, 6)
    c = F((u0 + u1) / 2, v - 0.5, z + 1.5); h.kit.light(c, "#ffe3b8", 420, 5, circuit)


def seat(m, F, u, v, z, cloth="canvas#7a1f28@0.2", turn=0.0):
    """A salon chair on a chrome foot."""
    G = Frame(*F(u, v), F.angle + turn); m.lathe([(0.24, 0), (0.22, 0.03), (0.04, 0.05), (0.04, 0.45)], G(0, 0, z), STEEL, 9); G.box(m, (-0.26, -0.25, z + 0.45), (0.26, 0.25, z + 0.58), cloth); G.box(m, (-0.24, 0.2, z + 0.58), (0.24, 0.3, z + 1.15), cloth); [G.box(m, (s - 0.03, -0.2, z + 0.7), (s + 0.03, 0.25, z + 0.75), BLACK) for s in (-0.28, 0.28)]


def edit_desk(h, name, F, u, v, z, storey, w=2.2, seed=1, on=False):
    """Two screens, two speakers and a keyboard on a black desk."""
    def draw(m, w, d, t):
        b, e = -t / 2, t / 2; m.box((-w / 2, -d / 2, e - 0.05), (w / 2, d / 2, e), "planks#4b3a2c@0.12"); m.box((-w / 2, d / 2 - 0.04, b + 0.1), (w / 2, d / 2, e - 0.05), CHAR); [m.box((x - 0.03, -d / 2 + 0.06, b), (x + 0.03, d / 2 - 0.05, e - 0.05), CHAR, "z- z+") for x in (-w / 2 + 0.05, w / 2 - 0.05)]
        F0 = Frame(); [lab.monitor(F0, m, x, 0.12, e, a, 0.66, on) for x, a in ((-0.38, 0.12), (0.38, -0.12))]
        for x in (-w / 2 + 0.17, w / 2 - 0.17): m.box((x - 0.11, 0.02, e), (x + 0.11, 0.26, e + 0.34), BLACK, "z-"); m.tube((x, 0.02, e + 0.12), (x, 0.012, e + 0.12), 0.075, CHAR, 10); m.tube((x, 0.02, e + 0.26), (x, 0.012, e + 0.26), 0.035, CHAR, 8)
        m.box((-0.24, -0.26, e), (0.2, -0.12, e + 0.02), "paint#d9d5ca@0.1", "z-"); m.lathe([(0.035, 0), (0.04, 0.09), (0.0, 0.02)], (0.55, -0.2, e), "paint#7c2d2a@0.1", 7); m.face([(-0.75, -0.3, e + 0.003), (-0.52, -0.27, e + 0.003), (-0.55, 0.0, e + 0.003), (-0.78, -0.03, e + 0.003)], "paint#e9e4d4@0.1", (0, 0, 1))
    p = solid(h, name, F, u, v, z, w, 0.78, 0.75, storey, draw=draw); r = random.Random(seed); swivel(h.inside.on(*F(u, v - 0.8), z), F, u + r.uniform(-0.2, 0.2), v - 0.75 - r.uniform(0, 0.3), z, math.pi + r.uniform(-0.5, 0.5)); return p


def foam(m, F, u0, u1, v, z0, z1, tones=("canvas#3b3f45@0.15", "canvas#5b2a2f@0.15", "canvas#4a4c50@0.15"), size=0.6, seed=1):
    """Sound-absorbing cushions on the wall at v, with gaps between them."""
    r = random.Random(seed); n, k = max(1, round((u1 - u0) / size)), max(1, round((z1 - z0) / size)); a, e = (u1 - u0) / n, (z1 - z0) / k
    for i in range(n):
        for j in range(k): F.box(m, (u0 + a * i + 0.02, v - (0.05 if (i + j) % 2 else 0.08), z0 + e * j + 0.02), (u0 + a * (i + 1) - 0.02, v, z0 + e * (j + 1) - 0.02), tones[r.randrange(len(tones))], "y+")


def film_poster(m, F, u, v, z, title, line, field, ink, w=0.75, high=1.1, low=0.95, sun=None):
    """A poster in a black frame: two words, one line and a plain picture."""
    F.box(m, (u - w / 2, v - 0.03, z + low), (u + w / 2, v, z + low + high), BLACK, "y+"); q = lambda a, e, o=0.032: F(u + a, v - o, z + low + e); n = F.way(0, -1); m.face([q(-w / 2 + 0.03, 0.03), q(w / 2 - 0.03, 0.03), q(w / 2 - 0.03, high - 0.03), q(-w / 2 + 0.03, high - 0.03)], field, n)
    c, k = high * 0.62, w * 0.24; m.face([q(k * math.cos(i * math.pi / 7), c + k * math.sin(i * math.pi / 7), 0.034) for i in range(14)], sun or ink, n); m.face([q(-w / 2 + 0.03, high * 0.36, 0.035), q(w / 2 - 0.03, high * 0.36, 0.035), q(w * 0.2, high * 0.56, 0.035), q(-w * 0.08, high * 0.45, 0.035), q(-w * 0.27, high * 0.58, 0.035)], "paint#1b1d20@0.1", n)
    for i, t in enumerate(title.split("|")): small(m, t, q(0, high * 0.25 - i * 0.1, 0.036), 0.09, ink, F.way(1, 0), fit=w - 0.1)
    small(m, line, q(0, 0.06, 0.036), 0.04, ink, F.way(1, 0), fit=w - 0.1)
