# What stands in the rooms of the three halls. Runs after things.py of landmark-joann (ob, fits, on, art, hat, candle and the colours).
# Rooms come in four states: "bare" (stripped for the break), "packed" (left in a hurry), "home" (somebody stayed), "army".
SET = "occupied"; EMBER = "paint#ffb45a@0!1.1"; EXITRED = "paint#ff3a2a@0!0.9"
NAVY, MAPLEF, BLACKF, LAMI = "canvas#26304a@0.2", "planks#c39a63@0.1", "paint#1e1f22@0.1", "planks#b98f5e@0.1"
DARKTER, GREYTER, WTILE, CHROME, PORC = "granite#2b2d30@0.05", "granite#85888a@0.05", "tileFloor#e8e9e5@0.1", "steel#b9bdc0@0.05", "paint#eeeeea@0.05"
CARD, KHAKI, WOOL = "canvas#a9855a@0.3", "canvas#6d6a4e@0.35", "canvas#6b6257@0.35"
COVERS = ("canvas#8f3b3f@0.1", "canvas#3f6f86@0.1", "canvas#c9a24d@0.1", "canvas#5e7d5c@0.1", "canvas#b9b2c9@0.1", "canvas#d8cbb2@0.1", "canvas#a8566a@0.1", "canvas#40434f@0.1")
def flat(m, F, u0, v0, u1, v1, z, mat): m.face([F(u0, v0, z), F(u1, v0, z), F(u1, v1, z), F(u0, v1, z)], mat, (0, 0, 1))
def wallquad(m, G, a0, a1, z0, z1, mat, d=0.012): m.face([G(a0, d, z0), G(a1, d, z0), G(a1, d, z1), G(a0, d, z1)], mat, G.way(0, 1))
def heap(m, x, y, z, r, hh, mat, seed=0, n=7):
    """Cloth dropped on something: a low lump that is nowhere round."""
    q = random.Random(seed); ring = [(x + r * q.uniform(0.7, 1.15) * math.cos(i * 6.283 / n), y + r * q.uniform(0.6, 1.0) * math.sin(i * 6.283 / n)) for i in range(n)]; mid = [(x + (a - x) * 0.55 + q.uniform(-0.03, 0.03), y + (e - y) * 0.55, z + hh * q.uniform(0.6, 1.0)) for a, e in ring]
    for i in range(n): j = (i + 1) % n; m.face([(*ring[i], z), (*ring[j], z), mid[j]], mat, (ring[i][0] - x, ring[i][1] - y, r)); m.face([(*ring[i], z), mid[j], mid[i]], mat, (ring[i][0] - x, ring[i][1] - y, r)); m.face([mid[i], mid[j], (x, y, z + hh)], mat, (0, 0, 1))


# ---- Beds, desks, dressers.
def draw_bed(m, w, d, hh, frame, kind, seed):
    q = random.Random(seed); z0 = -hh / 2
    for x, top_ in ((-w / 2 + 0.025, 0.98), (w / 2 - 0.025, 0.84)):
        for y in (-d / 2 + 0.025, d / 2 - 0.025): m.box((x - 0.025, y - 0.025, z0), (x + 0.025, y + 0.025, z0 + top_), frame, "z-")
        for a, e in (((0.36, 0.5), (top_ - 0.2, top_ - 0.06)) if x < 0 else ((0.4, top_ - 0.06),)): m.box((x - 0.012, -d / 2 + 0.05, z0 + a), (x + 0.012, d / 2 - 0.05, z0 + e), frame, "y- y+")
    for y in (-d / 2 + 0.02, d / 2 - 0.02): m.box((-w / 2 + 0.05, y - 0.015, z0 + 0.38), (w / 2 - 0.05, y + 0.015, z0 + 0.52), frame, "x- x+")
    x0, x1, y0, y1 = -w / 2 + 0.06, w / 2 - 0.06, -d / 2 + 0.05, d / 2 - 0.05
    if kind == "slats": [m.box((x0 + (x1 - x0) * (i + 0.2) / 9, y0, z0 + 0.46), (x0 + (x1 - x0) * (i + 0.75) / 9, y1, z0 + 0.49), LAMI, "y- y+") for i in range(9)]; return
    m.box((x0, y0, z0 + 0.52), (x1, y1, hh / 2), NAVY, "z-")
    pillow = lambda x, y, mat: m.lathe([(0.0, 0.0), (0.24, 0.02), (0.27, 0.06), (0.17, 0.12), (0.0, 0.13)], (x, y, hh / 2), mat, 6)
    if kind == "made":
        c = q.choice(COVERS); m.box((x0 + 0.42, y0 - 0.03, z0 + 0.42), (x1 + 0.01, y1 + 0.03, hh / 2 + 0.05), c, "z-"); m.box((x0 + 0.42, y0 - 0.035, hh / 2 + 0.03), (x0 + 0.62, y1 + 0.035, hh / 2 + 0.06), "canvas#ded8c8@0.1", "z-"); pillow(x0 + 0.24, 0.0, "canvas#e4dfd2@0.1")
        if q.random() < 0.6: pillow(x0 + 0.42, 0.16, q.choice(COVERS))
    elif kind == "rough":
        c = q.choice(COVERS); heap(m, q.uniform(-0.1, 0.5), 0.05, hh / 2, 0.42, 0.2, c, seed); pillow(x0 + 0.28, 0.1, "canvas#d9d4c6@0.15"); m.quad((x0 + 0.3, y1 + 0.004, hh / 2), (x0 + 1.1, y1 + 0.004, hh / 2), (x0 + 1.0, y1 + 0.02, z0 + 0.2), (x0 + 0.5, y1 + 0.02, z0 + 0.28), c, (0, 1, 0.2)); m.quad((x0 + 0.3, y1 + 0.003, hh / 2), (x0 + 1.1, y1 + 0.003, hh / 2), (x0 + 1.0, y1 + 0.019, z0 + 0.2), (x0 + 0.5, y1 + 0.019, z0 + 0.28), c, (0, -1, -0.2))
def bed(F, u, v, k, turn, frame, kind, seed=0, set_=None):
    """0.99 by 2.1 m, its head toward -x of the turned frame, the mattress at 0.68 m. You can stand on it."""
    G = lab.Frame(*F(u, v), F.angle + turn); mark(G, 0, 0, 2.02, 0.99, k)
    return ob("bed", F, u, v, k, 2.02, 0.99, 0.68, lambda m, w, d, hh: draw_bed(m, w, d, hh, frame, kind, seed), turn, set_, "woodDoor", force=True)
def bedroll(F, u, v, k, turn, seed, hold):
    """An army blanket over a mattress, a rolled coat for a pillow, and the soldier's cap. Goes with the set."""
    def draw(m, w, d, hh):
        c = (WOOL, KHAKI, "canvas#5b5148@0.4")[seed % 3]; m.box((-w / 2 + 0.35, -d / 2 - 0.02, -hh / 2 - 0.22), (w / 2, d / 2 + 0.02, hh / 2 - 0.02), c, "z-"); m.box((w / 2 - 0.5, -d / 2 - 0.025, -hh / 2 - 0.225), (w / 2 - 0.4, d / 2 + 0.025, hh / 2 - 0.014), FIELD, "z-"); m.tube((-w / 2 + 0.16, -d / 2 + 0.1, 0.03), (-w / 2 + 0.16, d / 2 - 0.1, 0.03), 0.1, FIELD, 7)
        if seed % 2: hat(m, (0.45, 0.1, hh / 2 - 0.02), seed)
    return ob("bedroll", F, u, v, k, 1.95, 0.88, 0.12, draw, turn, SET, "woodDoor", z=L[k] + 0.68, force=True, supports=hold.name) if hold else None
def draw_desk(m, w, d, hh, mat=LAMI, back=True):
    t = hh / 2; m.box((-w / 2, -d / 2, t - 0.03), (w / 2, d / 2, t), mat); [m.box((o * w / 2 - 0.028 * (o > 0), -d / 2 + 0.03, -t), (o * w / 2 + 0.028 * (o < 0), d / 2 - 0.02, t - 0.03), mat, "z- z+") for o in (-1, 1)]; m.box((-w / 2 + 0.03, d / 2 - 0.05, -t + 0.3), (w / 2 - 0.03, d / 2 - 0.03, t - 0.03), mat, "x- x+ z+")
    m.box((-w / 2 + 0.1, -d / 2 + 0.02, t - 0.14), (w / 2 - 0.1, -d / 2 + 0.04, t - 0.04), mat, "x- x+ z+"); m.box((-0.08, -d / 2, t - 0.1), (0.08, -d / 2 + 0.02, t - 0.085), "steel#6d6e70@0.2", "y+")
def on_desk(m, w, t, state, seed):
    """What lies on it: nothing in a stripped room."""
    q = random.Random(seed); f = lab.Frame()
    if state == "bare":
        if q.random() < 0.3: m.box((-0.2, -0.05, t), (0.01, 0.23, t + 0.004), PAPER, "z-")
        return
    if state in ("home",):
        x = q.uniform(-w / 2 + 0.3, 0.1); m.box((x - 0.17, -0.14, t), (x + 0.17, 0.1, t + 0.015), "steel#8e9296@0.05", "z-"); m.quad((x - 0.17, 0.1, t + 0.01), (x + 0.17, 0.1, t + 0.01), (x + 0.17, 0.19, t + 0.23), (x - 0.17, 0.19, t + 0.23), "paint#6fa0bd@0!0.5", (0, -1, 0.3)); m.quad((x - 0.17, 0.104, t + 0.01), (x + 0.17, 0.104, t + 0.01), (x + 0.17, 0.194, t + 0.23), (x - 0.17, 0.194, t + 0.23), "steel#8e9296@0.05", (0, 1, -0.3))
        x = w / 2 - 0.2; m.tube((x, 0.12, t), (x, 0.12, t + 0.34), 0.012, "paint#26282a@0.1", 4, caps=False); m.lathe([(0.09, 0.28), (0.05, 0.42)], (x, 0.12, t), EMBER, 7); m.tube((x, 0.12, t), (x, 0.12, t + 0.02), 0.07, "paint#26282a@0.1", 7)
    for i in range(3 if state == "home" else 2): x, y = q.uniform(-w / 2 + 0.15, w / 2 - 0.2), q.uniform(-0.15, 0.12); a = q.uniform(0.02, 0.09); m.box((x - 0.1, y - 0.07, t), (x + 0.1, y + 0.08, t + a), q.choice(COVERS), "z-")
    if q.random() < 0.7: x = q.uniform(-w / 2 + 0.1, w / 2 - 0.1); m.tube((x, -0.16, t), (x, -0.16, t + 0.1), 0.04, q.choice(HUE), 6)
def desk(F, u, v, k, turn, state, seed=0): return ob("desk", F, u, v, k, 1.07, 0.61, 0.76, lambda m, w, d, hh: (draw_desk(m, w, d, hh), on_desk(m, w, hh / 2, state, seed)), turn)
def long_desk(F, u, v, k, state, seed=0, long=3.2):
    """The one piece Lantana's rooms have in common: a desk from wall to wall under the window, for two."""
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.035), (w / 2, d / 2, t), LAMI, ""); m.box((-0.2, -d / 2 + 0.04, -t), (0.2, d / 2, t - 0.035), LAMI, "z- z+")
        for i in range(3): m.box((-0.18, -d / 2 + 0.025, -t + 0.06 + i * 0.22), (0.18, -d / 2 + 0.04, -t + 0.26 + i * 0.22), "planks#a87e4f@0.1", "y+ z-"); m.box((-0.05, -d / 2 + 0.005, -t + 0.17 + i * 0.22), (0.05, -d / 2 + 0.025, -t + 0.185 + i * 0.22), "steel#6d6e70@0.2", "y+ x- x+ z-")
        for o in (-1, 1): m.box((o * w / 2 - 0.03 * (o > 0), -d / 2 + 0.03, -t), (o * w / 2 + 0.03 * (o < 0), d / 2, t - 0.035), LAMI, "z- z+")
        for o in (-1, 1): sub_ = T2(m, o * 0.85); on_desk(sub_, 1.2, t, state, seed + o)
    return ob("desk", F, u, v, k, long, 0.56, 0.76, draw, 0, None)
class T2:
    """A mesh moved along x, for things that are drawn round their own middle."""
    def __init__(self, m, x, y=0.0, z=0.0): self.m, self.d = m, (x, y, z)
    def _p(self, p): return tuple(a + e for a, e in zip(p, self.d))
    def box(self, a, e, mat, skip=""): self.m.box(self._p(a), self._p(e), mat, skip)
    def quad(self, a, e, c, d, mat, n=None): self.m.quad(self._p(a), self._p(e), self._p(c), self._p(d), mat, n)
    def face(self, pts, mat, n=None, ns=None): self.m.face([self._p(p) for p in pts], mat, n, ns)
    def tube(self, a, e, *r, **q): self.m.tube(self._p(a), self._p(e), *r, **q)
    def beam(self, a, e, *r, **q): self.m.beam(self._p(a), self._p(e), *r, **q)
    def lathe(self, prof, at_, *r, **q): self.m.lathe(prof, self._p(at_), *r, **q)
def dresser(F, u, v, k, turn, state, seed=0, frame=None):
    def draw(m, w, d, hh):
        t, c = hh / 2, frame or LAMI; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t), c, "z-"); out = seed % 4 if state == "packed" else -1
        for i in range(3):
            z0, z1, y = -t + 0.06 + i * (hh - 0.08) / 3, -t + 0.02 + (i + 1) * (hh - 0.08) / 3, -d / 2 - 0.012 - (0.22 if i == out else 0); m.box((-w / 2 + 0.02, y, z0), (w / 2 - 0.02, -d / 2, z1), "planks#a87e4f@0.1", "y+"); m.box((-0.08, y - 0.02, (z0 + z1) / 2), (0.08, y, (z0 + z1) / 2 + 0.015), "steel#6d6e70@0.2", "y+")
            if i == out: heap(m, 0, y + 0.12, z1 - 0.02, 0.16, 0.08, COVERS[seed % 8], seed)
        if state == "home": m.box((-0.25, -0.1, t), (0.12, 0.18, t + 0.24), "paint#d9dad6@0.1", "z-"); m.upright([(-0.23, t + 0.03), (0.02, t + 0.03), (0.02, t + 0.21), (-0.23, t + 0.21)], -0.104, "paint#17191b@0.05", -1)
    return ob("dresser", F, u, v, k, 0.76, 0.5, 0.76, draw, turn, force=True)
def oak_chair(F, u, v, k, turn=0.0, mat=LAMI, pad=None, check=True):
    """The chair of every dormitory: two sledge sides, a seat, a curved back."""
    if check and not fits(F, u, v, 0.44, 0.44, k, turn): return False
    G = lab.Frame(*F(u, v), F.angle + turn); m, z = on(F, u, v, k), L[k]; G.box(m, (-0.21, -0.2, z + 0.42), (0.21, 0.2, z + 0.455), pad or mat, "z-")
    for o in (-1, 1): G.box(m, (o * 0.2 - 0.015, -0.22, z), (o * 0.2 + 0.015, 0.26, z + 0.035), mat, "z-"); [m.beam(G(o * 0.2, a, z + 0.03), G(o * 0.2, e, z + t), 0.03, 0.035, mat, caps=False) for a, e, t in ((-0.19, -0.17, 0.43), (0.17, 0.25, 0.86))]
    m.beam(G(-0.21, 0.235, z + 0.76), G(0.21, 0.235, z + 0.76), 0.02, 0.17, mat); return True


# ---- Small things.
def lights_string(m, G, a0, a1, z, lit, seed=0, hang=0.12):
    """A string of small bulbs along a wall."""
    n = max(4, round(abs(a1 - a0) / 0.28)); pts = [(a0 + (a1 - a0) * i / n, z - hang * abs(math.sin(i * 1.1 + seed)) * 1.0) for i in range(n + 1)]
    for (a, za), (e, ze) in zip(pts, pts[1:]): m.face([G(a, 0.02, za), G(e, 0.02, ze), G(e, 0.02, ze + 0.01), G(a, 0.02, za + 0.01)], "paint#2f4a38@0.1", G.way(0, 1))
    for i, (a, za) in enumerate(pts): c = ("ffd27a", "ff6a4a", "7ad0ff", "9be27a")[(i + seed) % 4] if seed % 2 else "ffd99a"; m.face([G(a - 0.018, 0.03, za - 0.02), G(a, 0.03, za - 0.055), G(a + 0.018, 0.03, za - 0.02), G(a, 0.03, za + 0.005)], f"paint#{c}@0!1.3" if lit else f"paint#{c}@0.2", G.way(0, 1))
def carton(m, F, u, v, z, w=0.45, d=0.35, hh=0.32, turn=0.0, open_top=False):
    G = lab.Frame(*F(u, v), F.angle + turn); G.box(m, (-w / 2, -d / 2, z), (w / 2, d / 2, z + hh), CARD, "z-" + (" z+" if open_top else "")); 
    if open_top: m.face([G(-w / 2, -d / 2, z + hh - 0.08), G(w / 2, -d / 2, z + hh - 0.08), G(w / 2, d / 2, z + hh - 0.08), G(-w / 2, d / 2, z + hh - 0.08)], COVERS[int(abs(u * 7)) % 8], (0, 0, 1)); [m.face([G(-w / 2, o * d / 2, z + hh), G(w / 2, o * d / 2, z + hh), G(w / 2, o * (d / 2 + 0.13), z + hh + 0.05), G(-w / 2, o * (d / 2 + 0.13), z + hh + 0.05)], CARD, (0, 0, q)) for o in (-1, 1) for q in (1, -1)]
    else: m.face([G(-0.03, -d / 2, z + hh + 0.002), G(0.03, -d / 2, z + hh + 0.002), G(0.03, d / 2, z + hh + 0.002), G(-0.03, d / 2, z + hh + 0.002)], "canvas#c9b48c@0.1", (0, 0, 1))
def suitcase(m, F, u, v, z, turn, mat, seed=0):
    G = lab.Frame(*F(u, v), F.angle + turn); G.box(m, (-0.36, -0.25, z), (0.36, 0.25, z + 0.14), mat, "z- z+"); m.face([G(-0.34, -0.23, z + 0.11), G(0.34, -0.23, z + 0.11), G(0.34, 0.23, z + 0.11), G(-0.34, 0.23, z + 0.11)], "canvas#3a3630@0.2", (0, 0, 1)); G.box(m, (-0.36, 0.25, z + 0.05), (0.36, 0.33, z + 0.52), mat); c = G(0.05, -0.02); heap(m, *c, z + 0.1, 0.22, 0.14, COVERS[seed % 8], seed)
def rug(m, F, u, v, z, w, d, mat, edge): flat(m, F, u - w / 2, v - d / 2, u + w / 2, v + d / 2, z + 0.008, edge); flat(m, F, u - w / 2 + 0.07, v - d / 2 + 0.07, u + w / 2 - 0.07, v + d / 2 - 0.07, z + 0.011, mat)
def shoes(m, F, u, v, z, turn, mat): G = lab.Frame(*F(u, v), F.angle + turn); [G.box(m, (o * 0.07 - 0.045, -0.13, z), (o * 0.07 + 0.045, 0.13, z + 0.07), mat, "z-") for o in (-1, 1)]
def hangers(m, F, u0, u1, v, z, state, seed):
    """The rail of an open closet: a few bare hangers, or somebody's clothes."""
    q = random.Random(seed); m.beam(F(u0, v, z + 1.72), F(u1, v, z + 1.72), 0.025, 0.025, CHROME, caps=False); F.box(m, (u0, v - 0.3, z + 1.86), (u1, v + 0.3, z + 1.88), LAMI, "x- x+"); q0 = u0 if abs(u0 % PITCH) > 0.2 and abs(u0 % PITCH - PITCH) > 0.2 else u1; F.box(m, (q0 - 0.02, v - 0.3, z), (q0 + 0.02, v + 0.3, z + 1.88), LAMI, "z-"); u = u0 + 0.12
    while u < u1 - 0.1:
        full = q.random() < {"bare": 0.0, "packed": 0.3, "home": 0.75, "army": 0.35}[state]
        if full: mat = q.choice(COVERS) if state != "army" else FIELD; long = q.uniform(0.6, 1.05); F.box(m, (u - 0.025, v - 0.2, z + 1.66 - long), (u + 0.025, v + 0.2, z + 1.66), mat, "z-"); u += q.uniform(0.09, 0.2)
        elif q.random() < 0.55: [m.face([F(u, v - 0.2, z + 1.55), F(u, v + 0.2, z + 1.55), F(u, v, z + 1.68)], "steel#8b8d8f@0.1", F.way(o, 0)) for o in (1, -1)]; u += q.uniform(0.1, 0.3)
        else: u += q.uniform(0.2, 0.5)
def dome(x, y, k, circuit="rooms", lit=True, candela=330, radius=6.0, color="#ffdcae"):
    z = LV[k + 1] - 0.3; m = b.above(x, y, L[k] + 0.6); pts = [(x + 0.17 * math.cos(i * 1.047), y + 0.17 * math.sin(i * 1.047)) for i in range(6)]
    m.face([(*p, z - 0.09) for p in pts], "paint#fff0d2@0!0.7" if lit else "paint#cfcabd@0.1", (0, 0, -1)); [m.quad((*p, z - 0.09), (*q, z - 0.09), (*q, z), (*p, z), "paint#fff0d2@0!0.45" if lit else "paint#cfcabd@0.1", (p[0] + q[0] - 2 * x, p[1] + q[1] - 2 * y, 0)) for p, q in zip(pts, pts[1:] + pts[:1])]
    if lit: kit.light((x, y, z - 0.35), color, candela, radius, circuit)
def fridge(F, u, v, k, turn, seed=0): return ob("fridge", F, u, v, k, 0.5, 0.52, 0.86, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#e3e3df@0.1" if seed % 2 else "paint#2a2c2f@0.1", "z-"), m.upright([(-w / 2 + 0.01, hh / 2 - 0.25), (w / 2 - 0.01, hh / 2 - 0.25), (w / 2 - 0.01, hh / 2 - 0.235), (-w / 2 + 0.01, hh / 2 - 0.235)], -d / 2 - 0.002, "paint#808488@0.1", -1), m.box((-0.17, -0.15, hh / 2), (0.17, 0.12, hh / 2 + 0.2), "paint#303336@0.1", "z-")), turn, build="metalSheet")
def kitbag(F, u, v, k, turn, seed):
    """What a soldier leaves in a corner: a crate for a table with a candle and cards, a sack, pikes against the wall, a shield."""
    def draw(m, w, d, hh):
        m.box((-0.3, -0.24, -hh / 2), (0.3, 0.24, hh / 2), "lumber#8f7048@0.4", "z-"); [m.box((-0.305, y - 0.04, -hh / 2 + 0.02), (0.305, y + 0.04, hh / 2 + 0.004), "lumber#a5835c@0.35", "z-") for y in (-0.17, 0.0, 0.17)]
        t = hh / 2 + 0.004; m.tube((-0.18, 0.08, t), (-0.18, 0.08, t + 0.12), 0.022, "paint#e9dfc4@0.2", 6); m.tube((-0.18, 0.08, t + 0.125), (-0.18, 0.08, t + 0.17), 0.012, EMBER, 5, 0.002); [m.face([(0.02 + i * 0.07, -0.1 + 0.03 * (i % 2), t + 0.002 + i * 0.001), (0.08 + i * 0.07, -0.1 + 0.03 * (i % 2), t + 0.002 + i * 0.001), (0.08 + i * 0.07, -0.01 + 0.03 * (i % 2), t + 0.002 + i * 0.001), (0.02 + i * 0.07, -0.01 + 0.03 * (i % 2), t + 0.002 + i * 0.001)], PAPER, (0, 0, 1)) for i in range(3)]
        if seed % 2: hat(m, (0.17, 0.12, t), 0.4)
    return ob("crate", F, u, v, k, 0.62, 0.5, 0.42, draw, turn, SET, "woodPost")
def pikes(F, u, v, k, face, n=3):
    """Pikes leaning on a wall. A panel of the set, thin and light."""
    G = G_(F, u, v, face); p = kit.panel(s.name("i.pikes"), "rail", "railing", (*G(0, 0.12), L[k] + 1.1), G.angle, 0, (0.24 * n, 2.2, 0.2), k, set=SET, health=30); m = p.mesh((*G(0, 0), L[k]), True)
    for i in range(n): x = (i - (n - 1) / 2) * 0.2; m.beam((x, 0.2, 0), (x + 0.03, 0.03, 2.05), 0.028, 0.028, POLE, caps=False); m.beam((x + 0.03, 0.03, 2.05), (x + 0.034, 0.02, 2.3), 0.05, 0.012, "steel#8d9092@0.25")
def wall_at(x, y, z):
    """The name of the wall panel a thing hangs on."""
    def off(p): G = lab.Frame(p.center[0], p.center[1], p.yaw); u, v = inv(G, (x, y)); return max(abs(u) - p.props["size"][0] / 2, 0) + max(abs(v) - p.props["size"][2] / 2, 0) + max(abs(z - p.center[2]) - p.props["size"][1] / 2, 0)
    return min((p for p in kit.panels if p.kind in ("wall", "partition") and not p.name.startswith("beam")), key=off).name
def shield_on(F, u, v, face, k, z, r=0.36, supports=None):
    G = G_(F, u, v, face); p = kit.panel(s.name("i.shield"), "rail", "woodDoor", (*G(0, 0.05), L[k] + z), G.angle, 0, (2 * r, 2 * r, 0.06), k, set=SET, supports=supports or wall_at(*G(0, 0), L[k] + z), health=60); m = p.mesh(None, True)
    pts = [(r * math.cos(i * 0.5236), r * math.sin(i * 0.5236)) for i in range(12)]; m.face([(x, 0.03, z_) for x, z_ in pts], FIELD, (0, 1, 0)); [m.quad((a[0], 0.0, a[1]), (e[0], 0.0, e[1]), (e[0], 0.035, e[1]), (a[0], 0.035, a[1]), GOLD, (a[0] + e[0], 0, a[1] + e[1])) for a, e in zip(pts, pts[1:] + pts[:1])]; device(m, lambda u_, v_, d: (u_, 0.032 + d, v_), r * 1.35, 0.004)
def tree(F, u, v, k, hh=1.5, seed=1, lit=True):
    """A small Christmas tree with its lights on."""
    c = F(u, v); m = on(F, u, v, k); z = L[k]
    if not fits(F, u, v, 0.6, 0.6, k): return
    m.tube((*c, z), (*c, z + 0.2), 0.12, "paint#8e3a2c@0.2", 6)
    for i in range(3): z0 = z + 0.2 + i * hh * 0.24; m.lathe([(0.38 * hh * (0.62 - i * 0.14), 0.0), (0.0, hh * 0.4)], (*c, z0), ("paint#2f5a3a@0.3", "paint#376644@0.3")[i % 2], 7)
    q = random.Random(seed)
    for i in range(12): t, a = q.random(), q.uniform(0, 6.28); r = 0.38 * hh * 0.62 * (1 - t) * 0.95 + 0.02; x, y, zz = c[0] + r * math.cos(a), c[1] + r * math.sin(a), z + 0.22 + t * hh * 0.75; g = q.choice(("ffd27a", "ff6a4a", "7ad0ff")); m.lathe([(0.0, 0.0), (0.022, 0.022), (0.0, 0.044)], (x, y, zz), f"paint#{g}@0!1.2" if lit else f"paint#{g}@0.1", 3)
    m.lathe([(0.0, 0.0), (0.05, 0.05), (0.0, 0.1)], (*c, z + 0.2 + hh * 0.86), "paint#e8c15a@0!0.6", 4)


# ---- One bedroom. `uc` is its middle along the corridor; the window is at D, the band of closets ends at D - deep.
def poster_on(S, u, v, face, k, seed, w=0.6, hh=0.85, low=1.2): G = G_(S, u, v, face); m = on(S, *S_in(S, G), k); art(G, m, 0, L[k] + low, w, hh, seed, -0.028)
def S_in(S, G): p = G(0, 0.4); return inv(S, p)
def bedroom(S, uc, D, deep, k, state, seed, built=True, wide=3.34):
    """Beds along the side walls and the desks where the light is."""
    q = random.Random(seed * 31 + 7); fr = (BLACKF, MAPLEF)[seed % 2]; z = L[k]; bu = wide / 2 - 0.52; m = on(S, uc, D - deep / 2, k); beds = []
    kinds = {"bare": ("bare", "slats" if q.random() < 0.3 else "bare"), "packed": ("rough", "bare"), "home": ("made", "made" if q.random() < 0.4 else "bare"), "army": ("bare", "bare")}[state]
    if built: long_desk(S, uc, D - 0.3, k, state if state != "army" else "bare", seed); bv = D - 1.61
    else: bv = D - 1.1
    flip = 1 if q.random() < 0.5 else -1
    for i, o in enumerate((flip, -flip)): beds.append(bed(S, uc + o * bu, bv, k, math.pi / 2 if q.random() < 0.7 else -math.pi / 2, fr, kinds[i], seed + i))
    if not built:
        far_ = 1 if seed % 2 else -1  # the side away from the neighbour; short rooms keep the way to the neighbour's door free
        if deep < 3.8: desk(S, uc + far_ * (wide / 2 - 0.4), D - 2.76, k, -far_ * math.pi / 2, state, seed); desk(S, uc, D - 0.36, k, 0, "bare", seed + 1)
        else: [desk(S, uc + o * (wide / 2 - 0.33), D - 2.75, k, -o * math.pi / 2, state if i == 0 else "bare", seed + i) for i, o in enumerate((flip, -flip))]
    ch = D - 0.82 if built else D - 2.75; cu = (0.42, -0.42) if built else (0.62, -0.62)
    if not built and deep < 3.8:
        if state != "army": oak_chair(S, uc + far_ * 0.66, D - 2.72, k, -far_ * math.pi / 2 + q.uniform(-0.3, 0.3), fr if fr != BLACKF else LAMI, check=False)
    elif state != "army":
        for a in cu[:1 if state == "packed" or state == "bare" and seed % 5 < 3 else 2]: oak_chair(S, uc + a, ch, k, (math.pi + q.uniform(-0.2, 0.2)) if built else (math.copysign(math.pi / 2, -a) + q.uniform(-0.3, 0.3)), fr if fr != BLACKF else LAMI, check=not built)
    wl, wr = uc - wide / 2, uc + wide / 2
    if state == "bare":
        o = q.choice((-1, 1)); poster_on(S, uc + o * wide / 2, bv + q.uniform(-0.4, 0.5), "u-" if o > 0 else "u+", k, seed, *((0.6, 0.85) if q.random() < 0.6 else (0.42, 0.6)))
        if q.random() < 0.55: G = G_(S, uc - o * wide / 2, bv, "u+" if o > 0 else "u-"); lights_string(m, G, -0.95, 0.95, z + 2.15, False, seed)
        if q.random() < 0.4: heap(m, *S(uc + 0.2, D - deep + 0.35), z, 0.12, 0.05, q.choice(COVERS), seed)
        return beds
    if state == "packed":
        carton(m, S, uc + 0.25, D - deep + 0.55, z, turn=0.3, open_top=True); fits(S, uc + 0.25, D - deep + 0.55, 0.5, 0.4, k); carton(m, S, uc - 0.22, D - deep + 1.05, z, 0.4, 0.4, 0.3, -0.4); suitcase(on(S, uc, bv, k), S, uc - flip * bu, bv - 0.1, z + 0.68, 0.2, q.choice(COVERS), seed); shoes(m, S, uc + flip * 0.5, bv + 0.6, z, 0.7, q.choice(COVERS))
        for o in (-1, 1): poster_on(S, uc + o * wide / 2, bv + 0.3 * o, "u-" if o > 0 else "u+", k, seed + o) if q.random() < 0.7 else None
        heap(m, *S(uc + 0.1, bv + 0.75), z, 0.24, 0.1, q.choice(COVERS), seed)
    elif state == "home":
        rug(m, S, uc, D - deep + 1.15, z, 1.2, 1.7, q.choice(COVERS), q.choice(COVERS))
        for o in (-1, 1): poster_on(S, uc + o * wide / 2, bv - 0.55, "u-" if o > 0 else "u+", k, seed + o); poster_on(S, uc + o * wide / 2, bv + 0.35, "u-" if o > 0 else "u+", k, seed + 5 * o + 40, 0.42, 0.6, 1.4)
        for o in (-1, 1): G = G_(S, uc + o * wide / 2, bv, "u-" if o > 0 else "u+"); lights_string(m, G, -1.0, 1.0, z + 2.25, True, seed + o)
        shoes(m, S, uc + 0.45, D - deep + 0.3, z, 0.1, q.choice(COVERS)); tree(S, uc - 0.3, D - deep + 0.32, k, 0.95, seed) if q.random() < 0.6 else None
        kit.light((*S(uc, bv), z + 1.9), "#ffc27a", 210, 5.5, "rooms")
    elif state == "army":
        for i, p in enumerate(beds): bedroll(S, uc + (flip, -flip)[i] * bu, bv, k, math.pi / 2, seed + i, p)
        kitbag(S, uc, D - (1.0 if built else 0.4), k, 0.1, seed)
        o = q.choice((-1, 1)); shield_on(S, uc + o * wide / 2, bv - 0.2, "u-" if o > 0 else "u+", k, 1.55); kit.light((*S(uc, D - 1.2), z + 0.95), "#ffa851", 160, 5, SET)
    return beds


# ---- Wash rooms.
def basin(m, x, y, z, w=0.5, d=0.42): m.box((x - w / 2, y - d / 2, z - 0.16), (x + w / 2, y + d / 2, z), PORC, "z+"); m.face([(x - w / 2, y - d / 2, z), (x + w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z), (x - w / 2, y + d / 2, z)], PORC, (0, 0, 1)); m.face([(x + 0.17 * math.cos(i * 0.785), y - 0.02 + 0.13 * math.sin(i * 0.785), z + 0.003) for i in range(8)], "paint#c2c5c4@0.1", (0, 0, 1)); m.beam((x, y + d / 2 - 0.03, z + 0.1), (x, y + 0.02, z + 0.1), 0.025, 0.02, CHROME); m.box((x - 0.012, y + d / 2 - 0.045, z), (x + 0.012, y + d / 2 - 0.02, z + 0.1), CHROME, "z-")
def closet_bowl(m, x, y, z): m.lathe([(0.12, 0.0), (0.1, 0.2), (0.19, 0.38), (0.19, 0.41), (0.0, 0.42)], (x, y, z), PORC, 8); m.box((x - 0.19, y + 0.17, z + 0.4), (x + 0.19, y + 0.34, z + 0.78), PORC, "z-"); m.box((x - 0.05, y + 0.06, z), (x + 0.05, y + 0.3, z + 0.38), PORC, "z- z+")
def mirror(m, G, a0, a1, z0, z1): wallquad(m, G, a0 - 0.02, a1 + 0.02, z0 - 0.02, z1 + 0.02, CHROME, 0.02); wallquad(m, G, a0, a1, z0, z1, "steel#aebbc0@0", 0.024)
def shared_bath(S, c, D, deep, k, seed, floor=(DARKTER, GREYTER), tile=WTILE):
    """The washroom between two rooms, a door from each. Black and grey terrazzo, two basins, one bowl behind a half wall."""
    v0, v1 = VC + TW / 2, D - deep - CLOSET - TW / 2; m = on(S, c, (v0 + v1) / 2, k); z = L[k]
    if v1 - v0 < 1.2: return
    flat(m, S, c - 1.98, v0, c + 1.98, v1, z + 0.004, floor[0]); flat(m, S, c - 1.8, v0 + 0.18, c + 1.8, v1 - 0.18, z + 0.007, floor[1])
    for a, v, f in ((c, v0, "v+"), (c, v1, "v-")): G = G_(S, a, v, f); wallquad(m, G, -1.98, 1.98, z + 0.0, z + 1.35, tile, 0.008); wallquad(m, G, -1.98, 1.98, z + 1.35, z + 1.4, floor[0], 0.01)
    def vanity(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2, t), GREYTER); m.box((-w / 2 + 0.05, -d / 2 + 0.06, -t + 0.1), (w / 2 - 0.05, d / 2, t - 0.05), TEAL, "z+ z- y+"); [basin(T2(m, x), 0, 0, t + 0.012, 0.46, 0.38) for x in (-0.32, 0.32)]
    ob("vanity", S, c + 0.3, v1 - 0.2, k, 1.3, 0.4, 0.84, vanity, 0, build="block", force=True); mirror(m, G_(S, c + 0.3, v1, "v-"), -0.6, 0.6, z + 1.05, z + 1.85); f = lab.Frame(*S(0, 0), S.angle); closet_bowl_at(m, S, c - 0.95, v1 - 0.36, z)
    ob("screen", S, c - 0.42, v1 - 0.2, k, 0.05, 0.4, 1.5, lambda m, w, d, hh: m.box((-w / 2, -d / 2, -hh / 2 + 0.15), (w / 2, d / 2, hh / 2), TEAL), 0, build="metalSheet", force=True); x, y = S(c, (v0 + v1) / 2); dome(x, y, k, "baths", seed % 3 != 0, 200, 4.5, "#e9f2f2")
def closet_bowl_at(m, S, u, v, z):
    c = S(u, v); m.lathe([(0.12, 0.0), (0.1, 0.2), (0.19, 0.38), (0.19, 0.41), (0.0, 0.42)], (*c, z), PORC, 8); S.box(m, (u - 0.19, v + 0.17, z + 0.4), (u + 0.19, v + 0.34, z + 0.78), PORC, "z-"); S.box(m, (u - 0.05, v + 0.06, z), (u + 0.05, v + 0.3, z + 0.38), PORC, "z- z+")
def bathroom(S, u0, w, D, k, seed, floor=(DARKTER, GREYTER), tile=WTILE, stall=None, band=None):
    """The big one at the corridor: basins in the middle, stalls and showers at the window, a door at either end."""
    stall = stall or TEAL; v0 = VC + TW / 2; c = u0 + w / 2; m = on(S, c, 3.2, k); z = L[k]; a0, a1 = u0 + 0.09, u0 + w - 0.09
    n, st = 6, (a1 - a0) / 6
    for i in range(n):
        for j in range(4): p = v0 + (D - v0) * j / 4; flat(on(S, a0 + st * (i + 0.5), p + 0.5, k), S, a0 + st * i, p, a0 + st * (i + 1), p + (D - v0) / 4, z + 0.004, floor[(i + j) % 2])
    for a, v, f, h_ in ((c, v0, "v+", w / 2 - 1.42), (c, D, "v-", w / 2 - 0.1), (a0, (v0 + D) / 2, "u+", (D - v0) / 2), (a1, (v0 + D) / 2, "u-", (D - v0) / 2)): G = G_(S, a, v, f); wallquad(m, G, -h_, h_, z, z + 1.75, tile, 0.008); wallquad(m, G, -h_, h_, z + 1.75, z + 1.82, band or floor[0], 0.01)
    def row_(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, t - 0.06), (w / 2, d / 2, t), GREYTER if tile == WTILE else PORC); [m.box((x - 0.03, -d / 2 + 0.05, -t), (x + 0.03, d / 2, t - 0.06), CHROME, "z- z+") for x in (-w / 2 + 0.06, w / 2 - 0.06)]; [basin(T2(m, -w / 2 + w * (i + 0.5) / 4), 0, 0, t + 0.012) for i in range(4)]
    ob("basins", S, c, v0 + 0.27, k, 3.0, 0.5, 0.86, row_, math.pi, build="block", force=True); G = G_(S, c, v0, "v+"); mirror(m, G, -1.45, 1.45, z + 1.08, z + 1.95)
    hh = 1.95; sv = D - 0.8; ns = 6; sw = (a1 - a0) / ns  # four stalls and two showers along the window wall
    for i in range(1, ns): ob("stall", S, a0 + sw * i, sv, k, 0.04, 1.5, hh, lambda m, w_, d, h_: m.box((-w_ / 2, -d / 2, -h_ / 2 + (0.15 if i != 5 else 0)), (w_ / 2, d / 2, h_ / 2), stall if i != 5 else tile), 0, build="metalSheet")
    for i in range(4):
        u = a0 + sw * (i + 0.5); closet_bowl_at(m, S, u, D - 0.42, z); ajar_ = (seed + i) % 3
        if ajar_ == 0: ob("stalldoor", S, u, sv - 0.76, k, sw - 0.1, 0.035, 1.6, lambda m, w_, d, h_: m.box((-w_ / 2, -d / 2, -h_ / 2), (w_ / 2, d / 2, h_ / 2), stall), 0, build="metalSheet", z=z + 0.2, force=True)
        else: S.box(m, (u - sw / 2 + 0.05, sv - 0.76 + (0.03 if ajar_ == 1 else -0.62), z + 0.2), (u - sw / 2 + 0.085, sv - 0.76 + (0.65 if ajar_ == 1 else 0.0), z + 1.8), stall)
    for i in (4, 5):
        u = a0 + sw * (i + 0.5); m.beam(S(u - sw / 2, sv - 0.75, z + 1.98), S(u + sw / 2, sv - 0.75, z + 1.98), 0.025, 0.025, CHROME, caps=False); S.box(m, (u - sw / 2 + 0.03, sv - 0.78, z), (u + sw / 2 - 0.03, sv - 0.7, z + 0.1), GREYTER, "z-"); e = u + sw * (0.02 if i == 4 else -0.3)
        pts = [(u - sw / 2 + 0.04 + (e - u + sw / 2) * t / 6, sv - 0.74 + (0.03 if t % 2 else -0.03)) for t in range(7)]; [m.quad(S(*p, z + 0.16), S(*q, z + 0.16), S(*q, z + 1.95), S(*p, z + 1.95), "canvas#d9d6cc@0.15", S.way(0, o)) for p, q in zip(pts, pts[1:]) for o in (1, -1)]; m.beam(S(u, D - 0.02, z + 2.0), S(u, D - 0.25, z + 1.95), 0.03, 0.03, CHROME)
    for x in (-w / 4, w / 4): dome(*S(c + x, 2.9), k, "baths", True, 420, 7, "#e6f0f0")


# ---- Corridors: lamps, exits, boards, what people leave at their doors.
def exit_sign(S, u, v, k, face):
    G = G_(S, u, v, face); z = L[k] + 2.24; m = b.above(*G(0, 0.3), L[k] + 0.5); G.box(m, (-0.17, 0.0, z), (0.17, 0.06, z + 0.2), "paint#e9e6dc@0.1", "y-"); m.text("EXIT", G(0, 0.06, z + 0.045), 0.12, EXITRED, 0.004, right=G.way(-1, 0), fit=0.32)
def corridor(wing, k, seed, boards=(), spans=None):
    F = wing.F; q = random.Random(seed); z = LV[k + 1] - 0.3; n = round(wing.long / PITCH); a, e = spans or (0, n)
    for i in range(a, e):
        u = (i + 0.5) * PITCH; x, y = F(u, 0); m = b.above(x, y, L[k] + 0.6); lit = i % 2 == 0; dim = q.random() < 0.2
        F.box(m, (u - 0.6, -0.14, z - 0.07), (u + 0.6, 0.14, z), "paint#dedbd0@0.1", "z+ z-"); m.face([F(u - 0.6, -0.14, z - 0.07), F(u + 0.6, -0.14, z - 0.07), F(u + 0.6, 0.14, z - 0.07), F(u - 0.6, 0.14, z - 0.07)], "paint#fff4dc@0!0.7" if lit and not dim else "paint#c9c5b8@0.1", (0, 0, -1))
        if lit and not dim: kit.light((x, y, z - 0.3), "#ffeccc", 380, 7.5, f"level{k + 1}")
    for i, (sd, u) in enumerate(boards): S = wing.sides[sd]; u = wing.free(k, u if sd == 0 else wing.long - u, 0.95, 0.95, (sd,)); u = u if sd == 0 else wing.long - u; p = S(u, HALF); g = S.way(0, -1); b.cork(*p, L[k], (round(g[0], 6), round(g[1], 6)), 1.7, 1.0, seed + i)
def doormats(wing, k, seed):
    """Mats and shoes at the doors of those who live here."""
    for c, w_, k_, S, u0, w, D, sd, num in UNITS:
        if w_ is not wing or k_ != k or c != "P": continue
        for j, u in enumerate((u0 + 0.76, u0 + w - 0.76)):
            st = STATE.get((num, j))
            if st == "home": m = on(S, u, 0.6, k); flat(m, S, u - 0.38, 0.3, u + 0.38, 0.78, L[k] + 0.01, COVERS[(num + j) % 8]); shoes(m, S, u + 0.62, 0.72, L[k], 0.1, COVERS[(num * 3) % 8])
            elif st == "packed" and num % 2: carton(on(S, u, 0.6, k), S, u + (0.85 if j == 0 else -0.85), 0.66, L[k], 0.42, 0.3, 0.3, 0.1)


# ---- Closed rooms have next to nothing, for whoever breaks a wall. Open ones get their state here.
STATE = {}
def fill_wing(wing, seed, force={}, floor=(DARKTER, GREYTER), tile=WTILE, stall=None, band=None, built=True, share=((0.52, "bare"), (0.72, "packed"), (0.82, "home"), (1.0, "army"))):
    q = random.Random(seed); deep = wing.bed
    for c, w_, k, S, u0, w, D, sd, num in UNITS:
        if w_ is not wing: continue
        if c == "P":
            for j in (0, 1):
                r = q.random(); st = force.get((k, sd, round(u0 / PITCH) + j)) or next(n for t, n in share if r <= t); STATE[num, j] = st; uc = u0 + PITCH * (j + 0.5); bedroom(S, uc, D, deep, k, st, num * 2 + j, built, 3.34)
                bath = D - deep - CLOSET - VC > 1.4; v1 = D - deep; cu = u0 + PITCH; hv = v1 - 0.33 if bath else VC + TW / 2 + 0.32; a, e = [cu + (1 if j else -1) * q_ for q_ in ((1.42, 0.1) if bath else (1.96, 0.1))]; a, e = min(a, e), max(a, e); m = on(S, uc, hv, k); hangers(m, S, a, e, hv, L[k], st, num + j)
                if not bath and not built: dresser(S, cu + 0.56 * (1 if j else -1), VC + TW / 2 + 0.27, k, math.pi, st, num * 2 + j)  # in the closet, under the clothes; the way to the next room stays open
                if st in ("home", "army") or q.random() < 0.25: dome(*S(uc, D - deep / 2 - 0.2), k, "rooms", st == "home", 300, 6)
                if st == "army": pikes(S, u0 + 0.08 if j == 0 else u0 + w - 0.08, 2.4, k, "u+" if j == 0 else "u-", 2)
                if st == "home": fridge(S, cu + (0.42 if bath else 1.5) * (1 if j else -1), hv + 0.02, k, math.pi, num)
            shared_bath(S, u0 + PITCH, D, deep, k, num, floor, tile)
        elif c == "B": bathroom(S, u0, w, D, k, num, floor, tile, stall, band)
        elif c == "x":
            m = on(S, u0 + w / 2, D - 1.2, k); z = L[k]
            for o in (1 if num % 2 else -1,): S.box(m, (u0 + w / 2 + o * 1.17 - 0.48, D - 2.75, z + 0.36), (u0 + w / 2 + o * 1.17 + 0.48, D - 0.65, z + 0.52), (BLACKF, MAPLEF)[num % 2], "z+"); S.box(m, (u0 + w / 2 + o * 1.17 - 0.46, D - 2.72, z + 0.52), (u0 + w / 2 + o * 1.17 + 0.46, D - 0.68, z + 0.68), NAVY, "z-")


# ---- Shared rooms of the three halls.
def washer(m, x, y, z, face, seed, dryer=False):
    """One white machine, 0.68 wide, its front toward `face` (+1 or -1 in y)."""
    W = "paint#efefec@0.08"; m.box((x - 0.33, y - 0.32, z), (x + 0.33, y + 0.32, z + 0.92), W, "z-"); m.box((x - 0.33, y - face * 0.3 - 0.05, z + 0.92), (x + 0.33, y - face * 0.3 + 0.05, z + 1.1), W, "z-")
    y1 = y + face * 0.323; ring = lambda r, o: [(x + r * math.cos(i * 0.785), y1 + face * o, z + 0.46 + r * math.sin(i * 0.785)) for i in range(8)]
    if seed % 5 == 0:  # left open
        m.face(ring(0.22, 0.003), "paint#17191b@0.1", (0, face, 0)); m.tube((x - 0.24, y1 + face * 0.02, z + 0.46), (x - 0.24 - 0.02, y1 + face * 0.4, z + 0.46), 0.02, CHROME, 4, caps=False); c = [(x - 0.25, y1 + face * (0.22 + 0.2 * math.cos(i * 0.785)), z + 0.46 + 0.2 * math.sin(i * 0.785)) for i in range(8)]; m.face(c, CHROME, (1, 0, 0)); m.face(c, CHROME, (-1, 0, 0))
    else: m.face(ring(0.23, 0.003), CHROME, (0, face, 0)); m.face(ring(0.17, 0.006), "paint#26313a@0.05" if not dryer else "paint#3a3a38@0.05", (0, face, 0))
    m.upright([(x - 0.28, z + 0.74), (x + 0.28, z + 0.74), (x + 0.28, z + 0.87), (x - 0.28, z + 0.87)], y1 + face * 0.003, "paint#30343a@0.1", face); lit = seed % 7 == 3; m.upright([(x + 0.12, z + 0.78), (x + 0.24, z + 0.78), (x + 0.24, z + 0.83), (x + 0.12, z + 0.83)], y1 + face * 0.006, "paint#5ae07a@0!0.9" if lit else "paint#7c8288@0.1", face)
def washers(F, u, v, k, n, face, seed, dryer=False, turn=0.0):
    return ob("washers", F, u, v, k, 0.7 * n, 0.68, 1.02, lambda m, w, d, hh: [washer(m, -w / 2 + 0.7 * (i + 0.5), 0, -hh / 2, face, seed + i * 3, dryer) for i in range(n)], turn, build="metalSheet", force=True)
def basket(m, F, u, v, z, seed): c = F(u, v); m.lathe([(0.2, 0.0), (0.26, 0.34)], (*c, z), "paint#e3e6e4@0.1", 8); m.lathe([(0.255, 0.34), (0.19, 0.04)], (*c, z), "paint#c9cdcb@0.1", 8); heap(m, *c, z + 0.2, 0.2, 0.16, COVERS[seed % 8], seed)
def laundry(S, u0, w, D, k, seed, n=4):
    z = L[k]; c = u0 + w / 2; m = on(S, c, 3.4, k); groups = max(1, int((w - 5.0) // (0.7 * n + 0.05))); g0 = c - groups * (0.7 * n + 0.05) / 2
    for i in range(groups):
        u = g0 + (i + 0.5) * (0.7 * n + 0.05); washers(S, u, 3.62, k, n, 1, seed + i * 4); washers(S, u, 2.9, k, n, -1, seed + i * 5 + 2); washers(S, u, D - 0.36, k, n, -1, seed + i * 7, True)
    S.box(m, (g0 + 0.1, 3.23, z + 0.5), (g0 + groups * (0.7 * n + 0.05) - 0.1, 3.29, z + 1.45), "paint#c9ccca@0.2", "z-"); [m.beam(S(g0 + 0.1, 3.26 + o, z + 1.38), S(g0 + groups * (0.7 * n + 0.05) - 0.1, 3.26 + o, z + 1.38), 0.04, 0.04, ("paint#2f6f8f@0.2", "paint#b5452f@0.2")[o > 0], caps=False) for o in (-0.07, 0.07)]
    for u in (u0 + 1.0, u0 + w - 1.0):
        ob("folding", S, u, D - 0.6, k, 1.6, 0.8, 0.9, lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, hh / 2 - 0.04), (w_ / 2, d / 2, hh / 2), "paint#e6dcc2@0.1"), [m.box((o * 0.7 - 0.03, -d / 2 + 0.05, -hh / 2), (o * 0.7 + 0.03, d / 2 - 0.05, hh / 2 - 0.04), CHROME, "z-") for o in (-1, 1)], [m.box((-0.6 + i * 0.4, -0.15, hh / 2), (-0.32 + i * 0.4, 0.15, hh / 2 + 0.05 + 0.04 * i), COVERS[(seed + i) % 8], "z-") for i in range(3)]))
    for i, (u, v) in enumerate(((u0 + 2.6, 2.3), (u0 + w - 2.8, 4.7), (c + 0.5, 4.6))): basket(m, S, u, v, z, seed + i)
    G = G_(S, u0 + 0.09, 3.0, "u+"); pin = on(S, u0 + 0.6, 3.0, k); pin.text("LAUNDRY", G(0, 0.012, z + 1.7), 0.24, "paint#c9502c@0.2", 0.01, right=G.way(-1, 0), fit=2.4); poster_on(S, u0 + w - 0.09, 3.2, "u-", k, seed + 9, 1.0, 0.7, 1.4)
    for x in range(max(2, round(w / 5))): u = u0 + w * (x + 0.5) / max(2, round(w / 5)); lab.strip(kit, b, S, u - 0.7, u + 0.7, 2.1, LV[k + 1] - 0.36, "laundry", 620, 8); lab.strip(kit, b, S, u - 0.7, u + 0.7, 4.6, LV[k + 1] - 0.36, "laundry", 0, 8, light=False)
def couch(F, u, v, k, turn=0.0, mat="canvas#c9502c@0.2", w=1.9, legs=None, set_=None):
    """A low upholstered bench on a wooden sledge, as the sixties bought them by the hundred. Its back is at +v."""
    def draw(m, w, d, hh):
        t = hh / 2; g = 0.03; n = max(1, round(w / 0.68)); e = (w - 0.1) / n; m.box((-w / 2, -d / 2 + 0.05, -t + 0.2), (w / 2, d / 2, -t + 0.26), legs or LAMI)
        for i in range(n): x = -w / 2 + 0.05 + e * i; m.box((x + 0.01, -d / 2, -t + 0.26), (x + e - 0.01, d / 2 - 0.14, -t + 0.43), mat, "z-"); m.quad((x + 0.01, d / 2 - 0.2, -t + 0.43), (x + e - 0.01, d / 2 - 0.2, -t + 0.43), (x + e - 0.01, d / 2 - 0.08, t), (x + 0.01, d / 2 - 0.08, t), mat, (0, -1, 0.3)); m.quad((x + 0.01, d / 2 - 0.08, t), (x + e - 0.01, d / 2 - 0.08, t), (x + e - 0.01, d / 2, t - 0.02), (x + 0.01, d / 2, t - 0.02), mat, (0, 0, 1)); m.quad((x + 0.01, d / 2, t - 0.02), (x + e - 0.01, d / 2, t - 0.02), (x + e - 0.01, d / 2, -t + 0.26), (x + 0.01, d / 2, -t + 0.26), mat, (0, 1, 0))
        for o in (-1, 1): m.box((o * w / 2 - 0.03, -d / 2 + 0.04, -t), (o * w / 2 + 0.03, d / 2, -t + 0.05), legs or LAMI, "z-"); [m.box((o * w / 2 - 0.03, y - 0.03, -t + 0.05), (o * w / 2 + 0.03, y + 0.03, -t + 0.58), legs or LAMI, "z-") for y in (-d / 2 + 0.08, d / 2 - 0.05)]; m.box((o * w / 2 - 0.04, -d / 2 + 0.02, -t + 0.58), (o * w / 2 + 0.04, d / 2, -t + 0.62), legs or LAMI)
    return ob("couch", F, u, v, k, w, 0.82, 0.82, draw, turn, set_, "woodDoor")
def low_table(F, u, v, k, w=1.1, d=0.6, turn=0.0, seed=0, top_=None):
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.05), (w / 2, d / 2, t), top_ or LAMI); [m.box((o * (w / 2 - 0.1) - 0.03, -d / 2 + 0.05, -t), (o * (w / 2 - 0.1) + 0.03, d / 2 - 0.05, t - 0.05), top_ or LAMI, "z-") for o in (-1, 1)]; q = random.Random(seed)
        for i in range(3): x, y = q.uniform(-w / 2 + 0.2, w / 2 - 0.25), q.uniform(-0.12, 0.1); m.box((x - 0.12, y - 0.09, t), (x + 0.12, y + 0.09, t + 0.012 + 0.02 * (i == 1)), q.choice(COVERS), "z-")
        m.tube((w / 2 - 0.15, 0.1, t), (w / 2 - 0.15, 0.1, t + 0.1), 0.04, q.choice(HUE), 6)
    return ob("lowtable", F, u, v, k, w, d, 0.42, draw, turn)
def board(F, u, v, k, w=1.6, d=0.8, seats=4, turn=0.0, seed=0, state="home"):
    """A table with the hall's own chairs round it, one of them always pushed back."""
    p = ob("table", F, u, v, k, w, d, 0.75, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.035), (w / 2, d / 2, hh / 2), LAMI), [m.box((x - 0.025, y - 0.025, -hh / 2), (x + 0.025, y + 0.025, hh / 2 - 0.035), "paint#2a2c2f@0.1", "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)], on_desk(m, w * 0.9, hh / 2, state, seed)), turn)
    if not p: return None
    G = lab.Frame(*F(u, v), F.angle + turn); q = random.Random(seed); per = max(1, seats // 2)
    for i in range(seats): o = 1 if i % 2 else -1; a = (i // 2 + 0.5) * w / per - w / 2; oak_chair(G, a, o * (d / 2 + (0.32 if i != 1 else 0.6)), k, (0 if o > 0 else math.pi) + q.uniform(-0.25, 0.25), LAMI, None, True)
    return p
def telly(F, u, v, k, face, seed=0, on_=False):
    G = G_(F, u, v, face); m = on(F, *S_in(F, G), k); z = L[k]; G.box(m, (-0.72, 0.02, z + 1.2), (0.72, 0.09, z + 2.02), "paint#17191b@0.05", "y-"); m.face([G(-0.69, 0.092, z + 1.23), G(0.69, 0.092, z + 1.23), G(0.69, 0.092, z + 1.99), G(-0.69, 0.092, z + 1.99)], "paint#7fa6c4@0!0.6" if on_ else "paint#0e1012@0", G.way(0, 1))
    if on_: kit.light(G(0, 0.8, z + 1.6), "#9cc4e6", 130, 5, "rooms")
def vend(F, u, v, k, face, tint, seed=0, lit=True):
    G = G_(F, u, v, face)
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t), tint, "z-"); m.upright([(-w / 2 + 0.06, -t + 0.6), (w / 2 - 0.26, -t + 0.6), (w / 2 - 0.26, t - 0.12), (-w / 2 + 0.06, t - 0.12)], d / 2 + 0.004, "paint#dfe9ee@0!0.45" if lit else "paint#30363a@0.1", 1); q = random.Random(seed)
        for r in range(5):
            for c in range(5): x, z = -w / 2 + 0.12 + c * 0.115, -t + 0.66 + r * 0.22; m.upright([(x, z), (x + 0.08, z), (x + 0.08, z + 0.15), (x, z + 0.15)], d / 2 + 0.008, q.choice(HUE), 1) if q.random() < 0.8 else None
        m.upright([(w / 2 - 0.2, -t + 0.95), (w / 2 - 0.07, -t + 0.95), (w / 2 - 0.07, -t + 1.35), (w / 2 - 0.2, -t + 1.35)], d / 2 + 0.004, "paint#1a1c1e@0.1", 1); m.upright([(-w / 2 + 0.1, -t + 0.18), (w / 2 - 0.3, -t + 0.18), (w / 2 - 0.3, -t + 0.42), (-w / 2 + 0.1, -t + 0.42)], d / 2 + 0.004, "paint#1a1c1e@0.1", 1)
    p = ob("vending", F, *S_in2(F, G, 0.44), k, 0.95, 0.8, 1.85, draw, G.angle - F.angle, build="metalSheet")
    if p and lit: kit.light(G(0, 1.2, L[k] + 1.3), "#d9ecff", 170, 5, "vending")
def S_in2(F, G, d): return inv(F, G(0, d + 0.05))
def kitchenette(F, u, v, k, face, w=3.0, mat=TEAL, seed=0):
    G = G_(F, u, v, face); x, y = S_in2(F, G, 0.32)
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, -t + 0.08), (w / 2, d / 2 - 0.03, t - 0.04), mat, "z- z+"); m.box((-w / 2, -d / 2, t - 0.04), (w / 2, d / 2, t), "paint#e6dcc2@0.1"); n = round(w / 0.6)
        for i in range(1, n): m.upright([(-w / 2 + w * i / n - 0.006, -t + 0.1), (-w / 2 + w * i / n + 0.006, -t + 0.1), (-w / 2 + w * i / n + 0.006, t - 0.05), (-w / 2 + w * i / n - 0.006, t - 0.05)], d / 2 - 0.026, "paint#17191b@0.1", 1)
        m.box((-0.3, -0.18, t), (0.3, 0.2, t + 0.004), CHROME, "z-"); m.beam((0, -0.24, t), (0, -0.24, t + 0.25), 0.03, 0.03, CHROME, caps=False); m.beam((0, -0.24, t + 0.25), (0, -0.05, t + 0.22), 0.03, 0.03, CHROME); m.box((w / 2 - 0.7, -0.2, t), (w / 2 - 0.2, 0.16, t + 0.28), "paint#26282b@0.1", "z-"); m.box((-w / 2 + 0.15, -0.2, t), (-w / 2 + 0.42, 0.1, t + 0.2), "steel#b9bdc0@0.1", "z-")
    if ob("kitchen", F, x, y, k, w, 0.62, 0.9, draw, G.angle - F.angle, build="woodDoor"): m = on(F, *S_in2(F, G, 0.6), k); G.box(m, (-w / 2, 0.0, L[k] + 1.45), (w / 2, 0.33, L[k] + 2.1), mat, "y-"); [m.face([G(-w / 2 + w * i / 5 - 0.006, 0.334, L[k] + 1.46), G(-w / 2 + w * i / 5 + 0.006, 0.334, L[k] + 1.46), G(-w / 2 + w * i / 5 + 0.006, 0.334, L[k] + 2.09), G(-w / 2 + w * i / 5 - 0.006, 0.334, L[k] + 2.09)], "paint#17191b@0.1", G.way(0, 1)) for i in range(1, 5)]
def pool(F, u, v, k, turn=0.0, seed=0, cloth="canvas#2f6b4c@0.1"):
    def draw(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.2), (w / 2, d / 2, t - 0.02), "planks#6b4a2e@0.15", "z+"); m.box((-w / 2 + 0.1, -d / 2 + 0.1, t - 0.06), (w / 2 - 0.1, d / 2 - 0.1, t - 0.04), cloth, "z- x- x+ y- y+"); [m.box((o * w / 2 - 0.11 * (o > 0), -d / 2, t - 0.06), (o * w / 2 + 0.11 * (o < 0), d / 2, t), "planks#6b4a2e@0.15", "z-") for o in (-1, 1)]; [m.box((-w / 2, o * d / 2 - 0.11 * (o > 0), t - 0.06), (w / 2, o * d / 2 + 0.11 * (o < 0), t), "planks#6b4a2e@0.15", "z-") for o in (-1, 1)]; [m.box((x - 0.09, y - 0.09, -t), (x + 0.09, y + 0.09, t - 0.2), "planks#573b24@0.2", "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2) for y in (-d / 2 + 0.2, d / 2 - 0.2)]; q = random.Random(seed)
        [m.face([(x + 0.07 * math.cos(i * 1.047), y + 0.07 * math.sin(i * 1.047), t + 0.002) for i in range(6)], "paint#101112@0.1", (0, 0, 1)) for x in (-w / 2 + 0.1, 0, w / 2 - 0.1) for y in (-d / 2 + 0.09, d / 2 - 0.09)]
        for i in range(8): m.lathe([(0.0, 0.0), (0.03, 0.03), (0.0, 0.06)], (q.uniform(-0.9, 0.9), q.uniform(-0.4, 0.4), t - 0.04), HUE[i % 9], 5)
        m.beam((-0.7, -0.5, t + 0.01), (0.6, 0.15, t + 0.03), 0.02, 0.02, MAPLE)
    return ob("pool", F, u, v, k, 2.5, 1.4, 0.82, draw, turn, build="woodPost")
def pingpong(F, u, v, k, turn=0.0):
    return ob("pingpong", F, u, v, k, 2.74, 1.52, 0.78, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.03), (w / 2, d / 2, hh / 2), "paint#2f5d8a@0.15"), [m.box((x - 0.012, -d / 2, hh / 2), (x + 0.012, d / 2, hh / 2 + 0.002), "paint#eeeeea@0.1", "z-") for x in (-w / 2 + 0.02, w / 2 - 0.02)], m.box((-w / 2, -0.008, hh / 2), (w / 2, 0.008, hh / 2 + 0.002), "paint#eeeeea@0.1", "z-"), m.box((-0.006, -d / 2 - 0.08, hh / 2), (0.006, d / 2 + 0.08, hh / 2 + 0.15), "canvas#d9d9d2@0.1", "z-"), [m.box((x - 0.03, y - 0.03, -hh / 2), (x + 0.03, y + 0.03, hh / 2 - 0.03), "steel#44474a@0.2", "z- z+") for x in (-0.9, 0.9) for y in (-0.55, 0.55)], m.tube((0.7, 0.3, hh / 2), (0.7, 0.3, hh / 2 + 0.015), 0.08, "paint#b5352a@0.1", 7)), turn)
def lounge(S, u0, w, D, k, seed, kind="tv"):
    c = u0 + w / 2; z = L[k]; hue = ("canvas#c9502c@0.2", "canvas#2f7f86@0.2", "canvas#c9973a@0.2")[seed % 3]; m = on(S, c, 3.4, k); rug(m, S, c, 3.9, z, 3.4, 2.4, ("canvas#8a4a3a@0.2", "canvas#3f5f66@0.2", "canvas#7a6a3a@0.2")[seed % 3], "canvas#d8cbb2@0.2")
    couch(S, c, D - 0.75, k, 0.0, hue, 2.6); couch(S, u0 + 0.75, 3.9, k, math.pi / 2, hue, 1.9); low_table(S, c, 3.9, k, 1.2, 0.6, 0.1, seed); telly(S, u0 + w - 0.09, 3.9, k, "u-", seed, seed % 2 == 0)
    board(S, u0 + w - 1.35, 5.3, k, 1.1, 0.8, 2, 0.0, seed); poster_on(S, u0 + 0.09, 3.6, "u+", k, seed + 3, 1.3, 0.9, 1.25); tree(S, u0 + 0.6, D - 0.7, k, 1.7, seed)
    for u in (c - 1.7, c + 1.7): dome(*S(u, 3.6), k, "rooms", True, 380, 7)
def cots(F, u0, v0, nu, nv, k, du=1.35, dv=2.7, turn=math.pi / 2, seed=0):
    """Rows of army camp beds with a blanket each."""
    for i in range(nu):
        for j in range(nv):
            sd = seed + i * 3 + j * 5
            def draw(m, w, d, hh, sd=sd):
                t = hh / 2; m.box((-w / 2, -d / 2, t - 0.03), (w / 2, d / 2, t), "canvas#7c7558@0.3"); [m.beam((x, o * d / 2, -t), (x + 0.3, -o * d / 2, t - 0.03), 0.03, 0.03, POLE, caps=False) for x in (-w / 2 + 0.15, w / 2 - 0.45) for o in (-1, 1)]; m.box((-w / 2 + 0.45, -d / 2 - 0.02, t - 0.1), (w / 2, d / 2 + 0.02, t + 0.05), (WOOL, KHAKI, "canvas#5b5148@0.4")[sd % 3], "z-"); m.tube((-w / 2 + 0.18, -d / 2 + 0.1, t + 0.06), (-w / 2 + 0.18, d / 2 - 0.1, t + 0.06), 0.08, "canvas#cfc6b0@0.2", 6)
                if sd % 3 == 0: hat(m, (0.5, 0, t + 0.05), sd)
            ob("cot", F, u0 + i * du, v0 + j * dv, k, 1.95, 0.7, 0.45, draw, turn, SET, "woodPost")
