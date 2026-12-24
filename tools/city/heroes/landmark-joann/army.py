# The set `occupied`: the king's heralds and sign painters have the building. Runs inside model.py after dress.py.
SET = "occupied"; EMBER = "paint#ffb45a@0!1.1"
def over(x, y, z):
    """The name of the floor whose slab is at z over a point: what a cloth hangs from."""
    return min((f for f in b.floors if abs(f[4] - z) < 0.1), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5].name


# ---- Banners drying from the bridges of the hall: some finished, some only dyed, one with half a sun.
def drying(x, y, z, wide, tall, yaw, k, stage, seed=0):
    at = (x, y, z)
    if stage == 3: return royal_hang(kit, s.name("i.banner"), at, wide, tall, yaw, over(x, y, L[k]), k, SET, seed)
    p = kit.panel(s.name("i.cloth"), "rail", "railing", (x, y, z - tall / 2), yaw, 0, (wide, tall, 0.05), k, set=SET, supports=over(x, y, L[k]), surface="cloth", health=50); m = p.mesh(at); m.tube((-wide / 2 - 0.1, 0.02, 0.03), (wide / 2 + 0.1, 0.02, 0.03), 0.025, POLE, 6); q = lambda u, v, d=0.0: (u, 0.05 + 0.05 * math.sin(v * 1.3 + seed) + (0.015 + 0.02 * v / tall) * math.sin(u * 9 + seed) + d, -v)
    for o in (1, -1): m.grid([[q(-wide / 2 + wide * i / 8, tall * j / 7, 0.003 * o) for i in range(9)] for j in range(8)], "canvas#7d2430@0.1" if stage else "canvas#cfc3a6@0.2", (0, o, 0))
    if stage == 2:
        for o in (1, -1):
            r = wide * 0.2; [m.face([q(0, tall * 0.4, 0.012 * o), q(r * math.cos(i * 0.4488), tall * 0.4 - r * math.sin(i * 0.4488), 0.012 * o), q(r * math.cos((i + 1) * 0.4488), tall * 0.4 - r * math.sin((i + 1) * 0.4488), 0.012 * o)], GOLD, (0, o, 0)) for i in range(7)]  # the painter got as far as noon
from heraldry import hang as royal_hang, standard  # noqa: E402
for y, z, k, tall, yaw, row_ in ((-21.7, L[2] - 0.36, 2, 2.2, math.pi, ((22.1, 3), (24.5, 1), (27.0, 2))), (-15.7, L[3] - 0.36, 3, 4.0, math.pi, ((22.1, 1), (24.5, 3), (27.0, 1))), (-12.9, L[3] - 0.36, 3, 3.9, 0.0, ((22.1, 3), (24.6, 0), (27.0, 1)))):
    for x, stage in row_: drying(x, y, z, 1.6, tall, yaw, k, stage, x)
drip = kit.panel("i.dropcloth", "rail", "railing", (24.4, -21.8, L[1] + 0.02), 0, 0, (6.0, 0.04, 1.6), 1, set=SET, supports=over(24.4, -21.8, L[1]), surface="cloth"); m = drip.mesh((24.4, -21.8, L[1]), True); m.face([(-3, -0.8, 0.012), (3, -0.75, 0.012), (2.95, 0.8, 0.012), (-2.9, 0.75, 0.012)], "canvas#cfc3a6@0.4", (0, 0, 1))
for _ in range(26): x, y, r_ = rn.uniform(-2.7, 2.7), rn.uniform(-0.6, 0.6), rn.uniform(0.02, 0.09); m.face([(x + r_ * math.cos(t * 1.047), y + r_ * math.sin(t * 1.047), 0.016) for t in range(6)], "canvas#7d2430@0.1", (0, 0, 1))
for u in (0.7, 9.2): standard(kit, s, (*S(u, -0.7), BZ), 2.7, SET, "landing.0" if u < 5 else "landing.1")  # two standards at the bridge doors


# ---- Shields painted in rows, one stage after the other.
def shield(m, c, stage, lean=0.18, r=0.4):
    """Round, leaning back against its rail and looking along -y."""
    n = 14; f = lambda u, v, d=0.0: (c[0] + u, c[1] - d * math.cos(lean) + v * math.sin(lean), c[2] + v * math.cos(lean) + d * math.sin(lean)); circle = lambda q, d: [f(q * math.cos(i * 2 * math.pi / n), q * math.sin(i * 2 * math.pi / n), d) for i in range(n)]; away = (0, -math.cos(lean), math.sin(lean))
    m.face(circle(r, 0.03), (ZINC, "paint#d9d2c0@0.15", FIELD, FIELD)[stage], away); m.face(circle(r, 0.0), "planks#7a5f40@0.4", (0, 1, 0)); a, e = circle(r, 0.0), circle(r, 0.03); [m.quad(a[i], a[(i + 1) % n], e[(i + 1) % n], e[i], IRON, (a[i][0] - c[0], 0, a[i][2] - c[2])) for i in range(n)]
    if stage == 3: device(m, lambda u, v, d: f(u, v, 0.03 + d), 2 * r * 0.92)
def easelrow(m, w, d, hh, stage):
    """A long trestle with five shields on it and a pot of the colour that is on."""
    [m.beam((x, o * d / 2, -hh / 2), (x, 0.1, hh / 2), 0.05, 0.05, "lumber#8b6f4e@0.4", caps=False) for x in (-w / 2 + 0.1, w / 2 - 0.1) for o in (-1, 1)]; m.box((-w / 2, -0.12, -0.12), (w / 2, 0.08, -0.07), "lumber#8b6f4e@0.4"); m.box((-w / 2, 0.08, hh / 2 - 0.08), (w / 2, 0.13, hh / 2), "lumber#8b6f4e@0.4")
    for i, x in enumerate(along(5, -w / 2, w / 2)): (stage, i) in ((2, 4), (0, 1)) or shield(m, (x, 0.02, 0.33), stage)
    for i in range(3): x = -w / 2 + 0.5 + i * 0.3; loft(m, (x, -d / 2 + 0.1, -hh / 2), [(0, 0.09, 0.09), (0.18, 0.1, 0.1)], ZINC, 6); m.face([(x + 0.09 * math.cos(t * 1.047), -d / 2 + 0.1 + 0.09 * math.sin(t * 1.047), -hh / 2 + 0.16) for t in range(6)], (ZINC, "paint#d9d2c0@0.1", "paint#7d2430@0.05", "paint#c99a33@0.05")[stage], (0, 0, 1))
for i, (x, y) in enumerate(((22.6, 5.6), (28.9, 5.6), (35.4, 5.6), (22.6, 10.9), (28.9, 10.9), (35.4, 10.9))): ob("shields", E, x, y, 1, 4.6, 0.8, 1.35, lambda m, w, d, hh, i=i: easelrow(m, w, d, hh, min(i, 3) if i < 4 else 3 if i == 5 else 2), set_=SET)
kit.light((29.0, 8.4, L[1] + 2.6), "#ffd9a0", 900, 11, "occupied")


# ---- The plaster casts stand in ranks, and somebody has given them helmets.
for i, p in enumerate(RANKED):
    if not p: continue
    x, y, z = p.center[0], p.center[1], L[2] + 0.3; q = kit.panel(s.name("i.helmet"), "rail", "metalSheet", (x - 0.01, y + 0.01, z + 1.8), 0, 0, (0.3, 0.24, 0.34), 2, set=SET, supports=p.name, health=30); hat(q.mesh((x - 0.01, y + 0.01, z + 1.73), True), (0, 0, 0))
def pikes(m, w, d, hh):  # an armful of pike heads on staves
    m.box((-w / 2, -d / 2, -hh / 2 + 0.7), (w / 2, d / 2, -hh / 2 + 0.76), MAPLE); m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.1), MAPLE, "z-")
    for x in along(8, -w / 2, w / 2): k = rn.uniform(-0.05, 0.05); m.beam((x, 0, -hh / 2 + 0.1), (x + k, 0.02, hh / 2 - 0.25), 0.03, 0.03, POLE, caps=False); m.face([(x + k - 0.05, 0.02, hh / 2 - 0.25), (x + k + 0.05, 0.02, hh / 2 - 0.25), (x + k, 0.02, hh / 2)], ZINC, (0, 1, 0)); m.face([(x + k - 0.05, 0.02, hh / 2 - 0.25), (x + k + 0.05, 0.02, hh / 2 - 0.25), (x + k, 0.02, hh / 2)], ZINC, (0, -1, 0))
ob("pikes", E, 31.0, -14.4, 2, 1.8, 0.4, 2.3, pikes, -math.pi / 2, SET); ob("pikes", E, 44.5, -11.0, 0, 1.8, 0.4, 2.3, pikes, math.pi / 2, SET)
# Forge: a heap of blanks, new helmets cooling on a board.
def blanks(m, w, d, hh):
    for i in range(7): x, y, r_ = rn.uniform(-0.05, 0.05), rn.uniform(-0.05, 0.05), 0.4; z = -hh / 2 + i * hh / 7; m.lathe([(0.0, z + hh / 7 - 0.02), (r_, z + 0.035), (r_, z)], (x, y, 0), ("steel#8a8c8e@0.35", "steel#77797b@0.45", "rust#7a4a30@0.4")[i % 3], 12)
ob("blanks", E, 36.6, -7.9, 0, 0.9, 0.9, 0.7, blanks, set_=SET, build="metalSheet"); ob("blanks", E, 37.8, -8.4, 0, 0.9, 0.9, 0.45, blanks, set_=SET, build="metalSheet")
ob("helms", E, 33.6, -13.6, 0, 2.4, 0.7, 0.9, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), PLY), [m.box((x - 0.04, -0.3, -hh / 2), (x + 0.04, 0.3, hh / 2 - 0.05), PLY, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)], [hat(m, (x, 0.0 + 0.1 * (i % 2), hh / 2 + 0.03), 0.2 * i, 1.0, "steel#a5612f@0.2!0.25" if i == 0 else "steel#6b6d6a@0.35") for i, x in enumerate(along(5, -w / 2, w / 2))]), set_=SET)


# ---- Print shop: the proclamation comes off the big press, sheet after sheet.
def decree(m, G, a, z, w, hh, r, d=0.0, words=False):
    for o in (1, -1): m.face([G(a - w / 2, d, z), G(a + w / 2, d, z), G(a + w / 2, d, z + hh), G(a - w / 2, d, z + hh)], PAPER, G.way(0, o))
    q = lambda u0, u1, v0, v1, mat: m.face([G(a + u0 * w, d + 0.004, z + v0 * hh), G(a + u1 * w, d + 0.004, z + v0 * hh), G(a + u1 * w, d + 0.004, z + v1 * hh), G(a + u0 * w, d + 0.004, z + v1 * hh)], mat, G.way(0, 1))
    q(-0.42, 0.42, 0.72, 0.93, "paint#7d2430@0.1"); [q(-0.36, r.uniform(0.1, 0.36), 0.14 + i * 0.13, 0.18 + i * 0.13, HUES[5]) for i in range(4)]
    if words: m.text(words, G(a, d + 0.004, z + hh * 0.785), 0.07, PAPER, 0.004, right=G.way(-1, 0), fit=w * 0.84)
for i, (x0, x1, y) in enumerate(((4.2, 12.2, -7.4), (4.2, 12.2, -12.7))):
    p = kit.panel(f"i.decrees{i}", "rail", "railing", ((x0 + x1) / 2, y, L[0] + 2.35), 0, 0, (x1 - x0, 0.7, 0.05), 0, set=SET, supports=over(8.2, y, L[1]), surface="cloth", health=40); m = p.mesh((0, 0, 0), True); m.beam((x0, y, L[0] + 2.7), (x1, y, L[0] + 2.7), 0.01, 0.01, POLE); [m.beam((x, y, L[0] + 2.7), (x, y, L[1] - 0.3), 0.008, 0.008, POLE, up=(1, 0, 0), caps=False) for x in (x0, x1)]; G = lab.Frame(0, y, 0) if i == 0 else lab.Frame(0, y, math.pi); [decree(m, G, x if i == 0 else -x, L[0] + 2.03, 0.5, 0.66, rn, words="BY ORDER" if j in (2, 5) else False) for j, x in enumerate(along(9, x0, x1)) if j != 6]
ob("pile", E, 11.0, -8.4, 0, 0.9, 0.7, 0.8, lambda m, w, d, hh: (pallet(m, 0, 0, -hh / 2, w, d), m.box((-0.32, -0.26, -hh / 2 + 0.13), (0.32, 0.26, hh / 2), PAPER, "z-")), set_=SET)


# ---- The scriptorium. A scribe copies the notices of the old world as if they were scripture: the original is nailed to the desk, the copy is in gold.
for x in (0.6, 4.0, 12.4, 15.6): [drafting(E, x, y, 1, math.pi if y > -10 else 0) for y in (-8.0, -12.6)]
rack(E, 0.4, -14.6, 1, "v+", 2.4, 0.5, 2.0, 6, "paper"); lines(E, 0, -14.6, 16.6, -5.6, 1, "scriptorium", 2, 260, 8)
NOTICES = (("LOST CAT", "ANSWERS TO BISCUIT"), ("FREE COUCH", "YOU HAUL IT"), ("WING NIGHT", "TUESDAY HALF PRICE"), ("ROOM FOR RENT", "NO DRUMMERS"), ("RIDE TO AUSTIN", "WILL SHARE GAS"))
def leaf(m, G, z, w, hh, i, lean=0.0, back=True, d=0.0):
    """An illuminated page: a border of leaves, a gilded first letter, the notice in red and black. `G` looks along +v."""
    p = lambda u, v, o=0.0: G(-u * w, d + o * math.cos(lean) - v * hh * math.sin(lean), z + v * hh * math.cos(lean) + o * math.sin(lean)); n = G.way(0, math.cos(lean), math.sin(lean)); f = lambda u0, v0, u1, v1, mat, o: m.face([p(u0, v0, o), p(u1, v0, o), p(u1, v1, o), p(u0, v1, o)], mat, n)
    f(-0.5, 0, 0.5, 1, "paint#eadfc2@0.2", 0.0); back and m.face([p(-0.5, 0, -0.004), p(0.5, 0, -0.004), p(0.5, 1, -0.004), p(-0.5, 1, -0.004)], "paint#d9cba8@0.3", tuple(-q for q in n))
    f(-0.45, 0.04, -0.37, 0.96, HUES[2], 0.003); f(-0.45, 0.04, 0.45, 0.075, HUES[2], 0.004); [f(-0.44, 0.1 + j * 0.115, -0.38, 0.15 + j * 0.115, (GOLD, "paint#7d2430@0.1")[j % 2], 0.006) for j in range(8)]
    title, line = NOTICES[i % 5]; f(-0.31, 0.62, -0.03, 0.92, "paint#7d2430@0.1", 0.003); up_ = (G.way(0, -math.sin(lean), math.cos(lean))); m.text(title[0], p(-0.17, 0.665, 0.004), 0.21 * hh, GOLD, 0.004, right=G.way(-1, 0), up=up_, fit=0.28 * w, font="serif")
    m.text(title, p(0.05, 0.47, 0.003), 0.1 * hh, "paint#7d2430@0.1", 0.003, right=G.way(-1, 0), up=up_, fit=0.76 * w); m.text(line, p(0.05, 0.37, 0.003), 0.05 * hh, HUES[5], 0.003, right=G.way(-1, 0), up=up_, fit=0.76 * w) if i in (1, 2) else None
    [f(-0.31, 0.12 + j * 0.055, 0.4 - 0.09 * ((i + j) % 3), 0.135 + j * 0.055, HUES[5], 0.003) for j in range(4)]; [f(0.02, 0.66 + j * 0.06, 0.4 - 0.07 * ((i + j) % 2), 0.675 + j * 0.06, HUES[5], 0.003) for j in range(4)]
def candle(m, x, y, z, hh=0.16): m.tube((x, y, z), (x, y, z + hh), 0.022, "paint#e9dfc4@0.2", 6); m.tube((x, y, z + hh + 0.005), (x, y, z + hh + 0.05), 0.012, EMBER, 5, 0.002)
def scribe(m, w, d, hh):
    """The great desk: two steps up, a sloping board, the crumpled original under an iron nail, the copy beside it, candles that ran over."""
    b_ = -hh / 2; f = lab.Frame(); m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.18), "planks#5d452f@0.4", "z-"); m.box((-w / 2 + 0.2, 0.15, b_ + 0.18), (w / 2 - 0.2, d / 2, b_ + 1.05), "planks#6b4f35@0.35", "z-"); a = 0.62; slope = lambda u, v, o=0.0: (u, 0.02 + v * math.cos(a) - o * math.sin(a), b_ + 0.98 + v * math.sin(a) + o * math.cos(a)); n = (0, -math.sin(a), math.cos(a))
    m.face([slope(-1.05, 0), slope(1.05, 0), slope(1.05, 0.85), slope(-1.05, 0.85)], "planks#7a5a3c@0.3", n); m.face([slope(-1.05, 0, -0.05), slope(1.05, 0, -0.05), slope(1.05, 0.85, -0.05), slope(-1.05, 0.85, -0.05)], "planks#5d452f@0.4", tuple(-q for q in n)); m.face([slope(-1.05, 0), slope(1.05, 0), slope(1.05, 0, -0.05), slope(-1.05, 0, -0.05)], "planks#5d452f@0.4", (0, -1, 0))
    G = lab.Frame(0.42, 0.03, math.pi); leaf(m, G, b_ + 1.03, 0.66, 0.74, 0, lean=math.pi / 2 - a, back=False, d=0.012)
    q = lambda u, v, o: slope(-0.62 + u * 0.95 + v * 0.06, 0.18 + v, o); m.face([q(-0.18, 0, 0.01), q(0.18, 0.02, 0.012), q(0.17, 0.46, 0.01), q(-0.18, 0.44, 0.012)], "paint#e9e9e4@0.35", n); m.face([q(-0.1, 0.13, 0.014), q(0.1, 0.13, 0.014), q(0.1, 0.3, 0.014), q(-0.1, 0.3, 0.014)], "paint#c9793a@0.2", n); [m.face([q(o * 0.1, 0.3, 0.015), q(o * 0.04, 0.3, 0.015), q(o * 0.09, 0.36, 0.015)], "paint#c9793a@0.2", n) for o in (-1, 1)]; [m.face([q(o * 0.045 - 0.014, 0.215, 0.016), q(o * 0.045 + 0.014, 0.215, 0.016), q(o * 0.045 + 0.014, 0.24, 0.016), q(o * 0.045 - 0.014, 0.24, 0.016)], HUES[5], n) for o in (-1, 1)]
    m.text("LOST CAT", q(0, 0.385, 0.012), 0.05, HUES[5], 0.003, right=(1, 0, 0), up=(0, math.cos(a), math.sin(a)), fit=0.33); m.text("BISCUIT", q(0, 0.06, 0.012), 0.035, HUES[5], 0.003, right=(1, 0, 0), up=(0, math.cos(a), math.sin(a)), fit=0.33)
    [candle(m, x, 0.72, b_ + 1.05 + 0.42, hh_) for x, hh_ in ((-0.98, 0.2), (-0.86, 0.12), (0.92, 0.24), (1.02, 0.1))]; m.box((-1.1, 0.64, b_ + 1.05), (1.1, 0.84, b_ + 1.47), "planks#6b4f35@0.35", "z-"); [loft(m, (x, 0.74, b_ + 1.47), [(0, 0.035, 0.035), (0.05, 0.04, 0.04), (0.07, 0.02, 0.02)], mat, 6) for x, mat in ((0.1, GOLD), (0.22, "paint#7d2430@0.1"), (0.34, HUES[2]))]; m.beam((0.2, 0.74, b_ + 1.5), (0.32, 0.62, b_ + 1.78), 0.006, 0.03, "paint#ece6d6@0.1", caps=False)
if ob("scribe", E, 8.2, -10.4, 1, 2.5, 1.9, 1.5, scribe, math.pi / 2, SET): kit.light((7.4, -10.4, L[1] + 2.0), "#ffbe72", 520, 7, "occupied"); kit.light((8.9, -9.4, L[1] + 1.9), "#ffa850", 160, 4, "occupied")
for j, (y, ys) in enumerate(((-6.6, 0), (-14.0, 3))):  # finished leaves on cords, drying in the light of the desk
    x0, x1 = 4.6, 12.0; p = kit.panel(f"i.leaves{j}", "rail", "railing", ((x0 + x1) / 2, y, L[1] + 2.25), 0, 0, (x1 - x0, 1.0, 0.05), 1, set=SET, supports=over(8.3, y, L[2]), surface="cloth", health=40); m = p.mesh((0, 0, 0), True); m.beam((x0, y, L[1] + 2.72), (x1, y, L[1] + 2.72), 0.01, 0.01, POLE); [m.beam((x, y, L[1] + 2.72), (x, y, L[2] - 0.3), 0.008, 0.008, POLE, up=(1, 0, 0), caps=False) for x in (x0, x1)]
    for i, x in enumerate(along(3, x0, x1)): leaf(m, lab.Frame(x, y, math.pi if j == 0 else 0), L[1] + 1.8, 0.68, 0.9, (i + ys) % 5 or 4)
def book(m, w, d, hh):
    """All of it bound in one volume, chained to its stand."""
    t = hh / 2; m.box((-0.12, -0.12, -t), (0.12, 0.12, t - 0.25), MAPLE, "z- z+"); m.box((-0.35, -0.3, -t), (0.35, 0.3, -t + 0.06), MAPLE, "z-")
    for o in (-1, 1): m.face([(0, -0.3, t - 0.2), (o * 0.45, -0.3, t - 0.1), (o * 0.45, 0.3, t + 0.08), (0, 0.3, t - 0.02)], "paint#eadfc2@0.2", (0, -0.2, 1)); m.face([(0, -0.32, t - 0.25), (o * 0.48, -0.32, t - 0.15), (o * 0.48, 0.32, t + 0.03), (0, 0.32, t - 0.07)], "canvas#6f1a24@0.25", (0, 0.2, -1)); m.face([(0, -0.31, t - 0.25), (o * 0.47, -0.31, t - 0.15), (o * 0.47, -0.31, t - 0.1), (0, -0.31, t - 0.2)], "paint#d9cba8@0.3", (0, -1, 0)); [m.face([(o * 0.06, y, t - 0.19 + (y + 0.3) * 0.3 + 0.013), (o * 0.4, y, t - 0.19 + (y + 0.3) * 0.3 + 0.088), (o * 0.4, y + 0.02, t - 0.184 + (y + 0.3) * 0.3 + 0.088), (o * 0.06, y + 0.02, t - 0.184 + (y + 0.3) * 0.3 + 0.013)], HUES[5], (0, -0.2, 1)) for y in (-0.2, -0.1, 0.0, 0.1, 0.2)]
ob("book", E, 13.9, -10.2, 1, 1.0, 0.7, 1.15, book, math.pi / 2, SET)

# ---- Heralds in the hall: their horns on a stand, crates with the king's paint.
def horns(m, w, d, hh):
    m.box((-w / 2, -0.04, hh / 2 - 0.08), (w / 2, 0.04, hh / 2), POLE); [m.box((x - 0.04, -d / 2, -hh / 2), (x + 0.04, d / 2, -hh / 2 + 0.06), POLE, "z-") or m.box((x - 0.03, -0.03, -hh / 2), (x + 0.03, 0.03, hh / 2 - 0.08), POLE, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1)]
    for x in along(4, -w / 2 + 0.1, w / 2 - 0.1): m.tube((x, -0.08, hh / 2 + 0.04), (x, -0.16, -hh / 2 + 0.5), 0.014, GOLD, 6, 0.02, caps=False); m.tube((x, -0.16, -hh / 2 + 0.5), (x, -0.18, -hh / 2 + 0.3), 0.02, GOLD, 8, 0.085, caps=False); m.face([(x - 0.13, -0.1, hh / 2 - 0.15), (x + 0.13, -0.1, hh / 2 - 0.15), (x + 0.13, -0.13, hh / 2 - 0.55), (x, -0.13, hh / 2 - 0.63), (x - 0.13, -0.13, hh / 2 - 0.55)], FIELD, (0, -1, 0))
ob("horns", E, 29.7, -9.6, 0, 2.2, 0.6, 1.5, horns, -math.pi / 2, SET); ob("horns", E, 29.6, -13.6, 1, 2.2, 0.6, 1.5, horns, -math.pi / 2, SET)
for x, y, k, hh in ((29.2, -20.6, 0, 1.1), (27.9, -21.4, 0, 0.8), (29.4, -21.9, 0, 0.8), (30.6, 1.6, 1, 0.8)): ob("paintcrate", E, x, y, k, 1.1, 0.9, hh, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.12), PLY, "z- z+"), m.face([(-w / 2, -d / 2, hh / 2 - 0.2), (w / 2, -d / 2, hh / 2 - 0.2), (w / 2, d / 2, hh / 2 - 0.2), (-w / 2, d / 2, hh / 2 - 0.2)], "planks#7a5f40@0.4", (0, 0, 1)), [(loft(m, (px, py, hh / 2 - 0.2), [(0, 0.1, 0.1), (0.2, 0.1, 0.1)], ZINC, 6), m.face([(px + 0.095 * math.cos(t * 1.047), py + 0.095 * math.sin(t * 1.047), hh / 2 - 0.01) for t in range(6)], c, (0, 0, 1))) for px, py, c in ((-0.3, -0.2, "paint#7d2430@0.05"), (0.0, -0.2, "paint#c99a33@0.05"), (0.3, -0.15, "paint#7d2430@0.05"), (-0.2, 0.2, "paint#e4dcc4@0.05"), (0.2, 0.2, "paint#c99a33@0.05"))]), rn.uniform(-0.3, 0.3), SET)

# ---- Walls that would be bare: conduits with a switch, sheets left hanging, a picture, a board. Not set, only here because it looks at what stands where.
r2 = random.Random(5); hung_ = 0
for p in [q for q in kit.panels if q.kind == "partition" and not q.name.startswith("i.") and not q.props.get("opening") and q.props["size"][0] > 1.5]:
    G0_, w, k = lab.Frame(p.center[0], p.center[1], p.yaw), p.props["size"][0], level(p.center[2]); t_ = p.props["size"][2] / 2; key = "".join(c for c in p.name.split(".")[0] if not c.isdigit())
    for o in (1, -1):
        if (key in BANDED and o == (1 if BANDED[key] == 0 else -1)) and r2.random() < 0.6 or 31 < p.center[0] < 45 and p.center[1] < CS and k in (1, 2): continue
        G = lab.Frame(*G0_(0, t_ * o), p.yaw + (0 if o > 0 else math.pi)); q = r2.random(); at_ = G(0, 0.5)
        if any((k, *c) in taken for c in cells(G, 0, 0.35, min(w, 1.4), 0.3)) or q < 0.4: continue
        m, z = b.on(*at_, L[k]), L[k]; hung_ += 1; u = r2.uniform(-0.25, 0.25) * w
        if q < 0.56: G.box(m, (u - 0.015, 0, z + 1.3), (u + 0.015, 0.03, top(k)), ZINC, "z- z+ y-"); G.box(m, (u - 0.06, 0, z + 1.15), (u + 0.06, 0.05, z + 1.3), "paint#d9d6cc@0.15", "y- z+")
        elif q < 0.74:
            for i in range(r2.choice((2, 3))): a_, j = u - 0.45 + i * 0.45, r2.uniform(-0.03, 0.03); zz = z + r2.uniform(1.1, 1.5); m.face([G(a_ - 0.17, 0.012, zz + j), G(a_ + 0.17, 0.012, zz - j), G(a_ + 0.17, 0.012, zz + 0.46 - j), G(a_ - 0.17, 0.012, zz + 0.46 + j)], r2.choice((PAPER, KRAFT)), G.way(0, 1)); scrawl(m, G, a_, zz + 0.23, 0.12, 0.16, r2, 0.016, 3)
        elif q < 0.82: art(G, m, u, z + 1.05, r2.choice((0.7, 1.0, 1.3)), r2.choice((0.8, 1.0)), int(q * 1e6), 0.0)
        else: G.box(m, (-0.7, 0, z + 0.95), (0.7, 0.03, z + 2.05), "paint#2b332f@0.3", "y- z-"); [scrawl(m, G, x, z + 1.5, 0.25, 0.3, r2, 0.033, 2) for x in (-0.35, 0.35)]
# What the glass front shows from the court must not wait for the rooms to load: the shell of the hall goes into the outside mesh.
for p in kit.panels:
    x, y, z = p.center
    if 17.7 < x < 30.6 and y < -1.6 and y > -25 and not p.name.startswith("i."): p.meshes = {(o, False, tag + "shell" if i else tag): m for (o, i, tag), m in p.meshes.items()}
