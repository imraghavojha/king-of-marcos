# What the rooms of Evans are. Runs at the end of model.py, after every wall, door and stair, and only adds. Ground floor: open to all,
# with the dig. Second floor: anthropology, bone and ochre. Third floor: political science, navy and wood, with a parliament.
from stock import *  # noqa: E402,F403
import stock as S  # noqa: E402

GRID_, WALL_, TILE_, FOOT_ = "ceilingTile#e4e1da@0.1", "paint#e6e1d4@0.12", "tileFloor#c9c2b2@0.25", "paint#3a3634@0.2"
# 0 to 2 the floors, 3 the kiosk, 4 the lecture hall, 5 behind its stage, 6 the two low rooms beside it, 7 on the stage, 8 the tall store behind the kiosk.
S.begin(h, [*L, -0.65, L[0], L[0], L[0], L[0] + 0.9, L[0]], [4.3, 8.7, 13.1, 2.9, 11.0, 8.6, 4.2, 11.0, 7.6], [0, 1, 2, 0, 0, 0, 0, 1, 0], seed=1312)
C0, C1, C2 = "evans0", "evans1", "evans2"
WOOD, SCRUB, SLAB_ = "woodFloor#a67c50@0.25", "woodFloor#8a6a48@0.35", "concrete#9b9284@0.35"
def seat(x, y, k, a=0.0, mat="canvas#6d3a30@0.15", draw=chair, **more):
    if free([(x - 0.25, y - 0.25), (x + 0.25, y - 0.25), (x + 0.25, y + 0.25), (x - 0.25, y + 0.25)], k, -0.12): draw(In(b.on(x, y, S.L[k]), Frame(x, y, a), S.L[k]), 0, 0, 0, 0, mat, **more)
def floor_(x, y, k): return In(b.on(x, y, S.L[k]), Frame(x, y, 0), S.L[k])
STEP = []  # what a raised seat stands on: the last step made
def block_(name, x0, y0, x1, y1, z0, z1, k, mat, top=None, build="woodFloor", skip="z-", **more):
    G = put((x0 + x1) / 2, (y0 + y1) / 2); m = solid(G, name, x1 - x0, y1 - y0, z1 - z0, k, build, z=z0, **more); STEP.append(kit.panels[-1].name); w, d = (x1 - x0) / 2, (y1 - y0) / 2; m.box((-w, -d, 0), (w, d, z1 - z0), mat, skip + (" z+" if top else "")); take([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], k)
    if top: top_(m, -w, -d, w, d, z1 - z0, top)
    return m
def plate(x, y, k, face, words, w=0.95, field=NAVY): sign(put(x, y, {"n": 0.0, "s": math.pi, "w": R9, "e": -R9}[face]), k, words, w, 1.75, field, CREAM, 0.17, 0.085)


# ==== Pieces that only Evans has.
def skeleton(m, x, y, z, a=0.0, mat=BONE, half=False):
    """Somebody laid out on their back, head at +y. `half`: only what the trowel has freed."""
    q = In(m, Frame(x, y, a), z); skull(q, 0, 0.82, 0.0, 0.09, math.pi, 0, mat); q.box((-0.025, 0.05, 0), (0.025, 0.68, 0.035), mat, "z-")
    for i in range(6): y0 = 0.62 - i * 0.07; w = 0.15 - 0.008 * abs(i - 2); [q.beam((0, y0, 0.03), (o * w, y0 - 0.03, 0.06), 0.02, 0.014, mat, caps=False) for o in ((-1, 1) if not half or i < 3 else (-1,))]; [q.beam((o * w, y0 - 0.03, 0.06), (o * w * 0.8, y0 - 0.07, 0.005), 0.02, 0.014, mat, caps=False) for o in (-1, 1)] if i % 2 == 0 and not half else None
    q.face([(-0.14, 0.08, 0.04), (0.14, 0.08, 0.04), (0.09, -0.08, 0.05), (-0.09, -0.08, 0.05)], mat, (0, 0, 1))
    for o in (-1, 1):
        q.beam((o * 0.05, 0.62, 0.05), (o * 0.19, 0.66, 0.04), 0.022, 0.02, mat, caps=False); q.beam((o * 0.2, 0.64, 0.02), (o * 0.24, 0.32, 0.02), 0.03, 0.03, mat, caps=False)
        if half and o > 0: continue
        q.beam((o * 0.24, 0.3, 0.02), (o * 0.17, 0.05, 0.03), 0.034, 0.02, mat, caps=False); q.beam((o * 0.1, -0.05, 0.03), (o * 0.11, -0.48, 0.03), 0.04, 0.038, mat, caps=False); q.beam((o * 0.11, -0.51, 0.025), (o * 0.1, -0.9, 0.02), 0.045, 0.03, mat, caps=False); q.beam((o * 0.1, -0.92, 0.02), (o * 0.14, -1.06, 0.03), 0.06, 0.025, mat, caps=False)
def dig(x0, y0, k):
    """The teaching dig: 5 by 7.5 m of real layers in a box, strung in squares, with a grave in the deepest."""
    SAND = ("concrete#b99a6c@0.4", "concrete#a07c50@0.4", "concrete#86613f@0.4", "concrete#6d4d35@0.4"); deep = ((0, 0, 1, 0), (0, 2, 3, 1), (1, 3, 3, 2), (0, 1, 2, 0), (0, 0, 1, 0), (0, 0, 0, 0)); G = {}
    for j in range(3):
        for i in range(2): G[i, j] = block_("dig soil", x0 + i * 2.5, y0 + j * 2.5, x0 + i * 2.5 + 2.5, y0 + j * 2.5 + 2.5, 0, 0.34, k, PINE, build="concrete", skip="z- z+")
    for r, row in enumerate(deep):
        for c, d in enumerate(row):
            i, j = c // 2, r // 2; m = G[i, j]; u0, v0 = c * 1.25 - i * 2.5 - 1.25, r * 1.25 - j * 2.5 - 1.25; z = 0.3 - d * 0.085; top_(m, u0, v0, u0 + 1.25, v0 + 1.25, z, SAND[d])
            for du, dv, n in ((0, -1, (0, -1)), (0, 1, (0, 1)), (-1, 0, (-1, 0)), (1, 0, (1, 0))):  # cut sides, one stripe for each layer
                e = deep[r + dv][c + du] if 0 <= r + dv < 6 and 0 <= c + du < 4 else -1
                for q in range(max(e, 0) if e >= 0 else 0, d): a, z1, z2 = (u0 if du <= 0 else u0 + 1.25), 0.3 - q * 0.085, 0.215 - q * 0.085; pts = [(u0, v0 if dv < 0 else v0 + 1.25), (u0 + 1.25, v0 if dv < 0 else v0 + 1.25)] if dv else [(a, v0), (a, v0 + 1.25)]; m.quad((*pts[0], z2), (*pts[1], z2), (*pts[1], z1), (*pts[0], z1), SAND[q], (-n[0], -n[1], 0))
    m = floor_(x0, y0, k)
    for c in range(5): m.beam((c * 1.25, -0.02, 0.38), (c * 1.25, 7.52, 0.38), 0.008, 0.008, WHITE, caps=False)
    for r in range(7): m.beam((-0.02, r * 1.25, 0.38), (5.02, r * 1.25, 0.38), 0.008, 0.008, WHITE, caps=False)
    for c in range(5):
        for r in (0, 6): m.beam((c * 1.25, r * 1.25, 0.3), (c * 1.25, r * 1.25, 0.46), 0.03, 0.03, "paint#c0392b@0.1")
    skeleton(m, 2.55, 3.05, 0.055, 0.15, BONE, half=True); [jug(m, x, y, z, r_, CLAY) for x, y, z, r_ in ((3.1, 3.6, 0.05, 0.09), (1.85, 1.7, 0.13, 0.12))]; [bowl(m, x, y, z, 0.09) for x, y, z in ((3.05, 2.2, 0.05), (4.3, 3.2, 0.13))]
    for i in range(14): x, y = rnd.uniform(0.3, 4.7), rnd.uniform(0.3, 7.2); z = 0.302 - deep[int(y / 1.25)][int(x / 1.25)] * 0.085; m.face([(x, y, z), (x + 0.07, y + 0.02, z + 0.012), (x + 0.03, y + 0.07, z + 0.004)], pick(CLAY, BONE, "paint#4a3a30@0.2"), (0, 0, 1))
    for i in range(5): m.box((0.4 + i * 0.1, 6.7, 0.302), (0.5 + i * 0.1, 6.74, 0.31), RED if i % 2 else WHITE, "z-")
    m.box((2.0, 6.0, 0.3), (2.45, 6.35, 0.31), "paint#2f6d88@0.2", "z-"); m.beam((2.2, 4.4, 0.33), (2.45, 4.25, 0.33), 0.05, 0.02, OAK); m.face([(2.45, 4.3, 0.33), (2.45, 4.2, 0.33), (2.62, 4.18, 0.32)], CHROME, (0, 0, 1)); m.lathe([(0.11, 0), (0.15, 0.27), (0.14, 0.27), (0.1, 0.1), (0, 0.1)], (4.4, 5.9, 0.3), "paint#2f2f31@0.2", 7)
def tripod(G, k): m = loose(G, k, 0); [m.beam((0.42 * math.cos(a), 0.42 * math.sin(a), 0), (0.05 * math.cos(a), 0.05 * math.sin(a), 1.35), 0.035, 0.03, "paint#d9a52a@0.15") for a in (0.5, 2.6, 4.7)]; m.box((-0.09, -0.08, 1.36), (0.09, 0.08, 1.62), "paint#d9a52a@0.1"); m.tube((0, -0.13, 1.5), (0, 0.13, 1.5), 0.04, BLACK, 6)
def sieve(G, k): m = solid(G, "sieve table", 1.3, 0.8, 1.05, k, "woodPost"); [m.beam((x, y, 0), (x * 0.85, y * 0.9, 0.9), 0.05, 0.05, PINE) for x in (-0.6, 0.6) for y in (-0.35, 0.35)]; m.box((-0.62, -0.38, 0.9), (0.62, 0.38, 1.04), PINE, "z- z+"); top_(m, -0.6, -0.36, 0.6, 0.36, 0.95, "steel#6f7173@0.5"); [m.lathe([(0.05, 0), (0.03, 0.05), (0, 0.06)], (rnd.uniform(-0.5, 0.5), rnd.uniform(-0.3, 0.3), 0.95), pick("concrete#86613f@0.4", CLAY, BONE), 4) for _ in range(8)]; m.lathe([(0.55, 0), (0.3, 0.2), (0, 0.32)], (0, 0, 0), "concrete#a07c50@0.4", 9)
def barrow(G, k): m = solid(G, "barrow", 0.75, 1.3, 0.7, k, "metalSheet"); T = "paint#3f6b4a@0.3"; m.face([(-0.25, 0.4, 0.3), (0.25, 0.4, 0.3), (0.35, 0.6, 0.65), (-0.35, 0.6, 0.65)], T, (0, 1, -0.3)); m.face([(-0.25, -0.2, 0.3), (0.25, -0.2, 0.3), (0.35, -0.4, 0.65), (-0.35, -0.4, 0.65)], T, (0, -1, -0.3)); [m.face([(o * 0.25, -0.2, 0.3), (o * 0.25, 0.4, 0.3), (o * 0.35, 0.6, 0.65), (o * 0.35, -0.4, 0.65)], T, (o, 0, -0.3)) for o in (-1, 1)]; m.face([(-0.33, -0.36, 0.6), (0.33, -0.36, 0.6), (0.33, 0.56, 0.6), (-0.33, 0.56, 0.6)], "concrete#86613f@0.4", (0, 0, 1)); m.tube((-0.05, 0.62, 0.18), (0.05, 0.62, 0.18), 0.18, BLACK, 9); [m.beam((o * 0.27, 0.6, 0.2), (o * 0.27, -0.8, 0.55), 0.04, 0.04, OAK) for o in (-1, 1)]; [m.beam((o * 0.27, -0.3, 0.4), (o * 0.27, -0.35, 0), 0.03, 0.03, IRON) for o in (-1, 1)]
def tools_(G, k):
    """Spades, picks and trowels, each on its outline."""
    m = loose(G, k); m.box((-1.1, 0, 0.9), (1.1, 0.025, 2.1), PINE, "y-")
    for i, x in enumerate((-0.9, -0.62, -0.34, -0.06)): m.beam((x, 0.05, 1.25), (x, 0.05, 2.0), 0.035, 0.035, OAK); m.face([(x - 0.1, 0.055, 1.27), (x + 0.1, 0.055, 1.27), (x + 0.08, 0.055, 0.98), (x, 0.055, 0.93), (x - 0.08, 0.055, 0.98)], "steel#75797b@0.4", (0, 1, 0))
    for i in range(6): x = 0.22 + i * 0.15; m.beam((x, 0.05, 1.85), (x, 0.05, 1.98), 0.03, 0.03, (RED, OAK)[i % 2]); m.face([(x - 0.045, 0.05, 1.85), (x + 0.045, 0.05, 1.85), (x, 0.05, 1.68)], CHROME, (0, 1, 0)); m.box((x - 0.03, 0.03, 1.2), (x + 0.03, 0.06, 1.42), pick(OCHRE, WHITE, OAK), "y-")
def booth(G, k, i):
    """A voting booth: a desk between two striped curtains."""
    m = solid(turn(G, 0, 0.36), "booth desk", 0.86, 0.7, 1.0, k); m.box((-0.42, -0.34, 0.92), (0.42, 0.3, 0.96), WHITE); [m.beam((x, y, 0), (x, y, 1.95), 0.03, 0.03, CHROME, caps=False) for x in (-0.42, 0.42) for y in (-0.33, 0.33)]
    for x, o in ((-0.42, -1), (0.42, 1)): [m.face([(x, -0.33 + j * 0.11, 0.7), (x, -0.22 + j * 0.11, 0.7), (x, -0.22 + j * 0.11, 1.95), (x, -0.33 + j * 0.11, 1.95)], ("canvas#a3322f@0.1", "canvas#e4dfd2@0.1", "canvas#2f4468@0.1")[(i + j) % 3], (p, 0, 0)) for j in range(6) for p in (1, -1)]
    m.beam((-0.42, 0.33, 1.95), (0.42, 0.33, 1.95), 0.03, 0.03, CHROME); sheet(m, 0, 0.0, 0.96, a=0.1); m.beam((0.2, 0.0, 0.97), (0.3, 0.1, 0.97), 0.012, 0.012, BLACK)
def ballotbox(m, x, y, z, mat="paint#23395d@0.1", words="VOTE"):
    m.box((x - 0.22, y - 0.2, z), (x + 0.22, y + 0.2, z + 0.5), mat, "z-" if words else "z- y-")
    if not words: flat(m, x - 0.12, x + 0.12, z + 0.2, z + 0.32, PAPER, y + 0.202); return
    m.box((x - 0.12, y - 0.015, z + 0.5), (x + 0.12, y + 0.015, z + 0.503), BLACK, "z-"); m.text(words, (x, y + 0.201, z + 0.2), 0.12, CREAM, 0.002, right=(-1, 0, 0), fit=0.44)
def placards(G, k, n=5):
    """Signs on sticks, leaning on the wall as they were put down after the last march."""
    m = solid(turn(G, 0, 0.28), "placards shelf", 1.7, 0.45, 0.5, k, "woodPost"); m = In(m, Frame(0, -0.27, 0), 0); m.box((-0.85, 0.05, 0), (0.85, 0.5, 0.3), PINE, "z- z+"); top_(m, -0.85, 0.05, 0.85, 0.5, 0.06, "paint#3a2f26@0.3")
    for i, (words, f, ink) in enumerate((("NOT", RED, CREAM), ("ME", CREAM, NAVY), ("STAY", NAVY, CREAM), ("LET", OCHRE, BLACK), ("IN", CREAM, RED))[:n]): x = -0.62 + i * 1.24 / (n - 1); hi = 1.2 + (i * 7 % 4) * 0.17; m.beam((x, 0.42 - i % 2 * 0.1, 0.05), (x, 0.08, hi), 0.03, 0.03, PINE); m.box((x - 0.27, 0.06 + i % 3 * 0.03, hi), (x + 0.27, 0.075 + i % 3 * 0.03, hi + 0.38), f); m.text(words, (x, 0.077 + i % 3 * 0.03, hi + 0.13), 0.13, ink, 0.002, right=(-1, 0, 0), fit=0.52)
def casts(ages=(0, 1, 2, 3), mat=BONE, n=5):
    def load(m, x0, x1, z, r):
        for i in range(n):
            x = x0 + (x1 - x0) * (i + 0.5) / n
            if rnd.random() < 0.88: skull(m, x + rnd.uniform(-0.02, 0.02), 0.3, z, rnd.uniform(0.078, 0.092), rnd.uniform(-0.25, 0.25), pick(*ages), mat if rnd.random() < 0.85 else pick("paint#a08a66@0.35", "paint#cfc4ae@0.2", "paint#7b6a55@0.35"), False)
        flat(m, x0, x1, z - 0.03, z - 0.004, PAPER, 0.495)
    return load
def bones(m, x0, x1, z, r):
    if r % 2: return cartons(m, x0, x1, z, r)
    for i in range(int((x1 - x0) / 0.12)): x = x0 + 0.05 + i * 0.12; m.tube((x, 0.08, z + 0.03), (x + rnd.uniform(-0.03, 0.03), 0.44, z + 0.03), 0.018, BONE, 4, 0.024)
def pots(m, x0, x1, z, r):
    x = x0 + 0.08
    while x < x1 - 0.05: q = rnd.uniform(0.1, 0.16); jug(m, x + q, 0.26, z, q, front=True); x += 2 * q + 0.09
def baskets(m, x0, x1, z, r): [basket(m, x0 + (x1 - x0) * (i + 0.5) / 4, 0.26, z, rnd.uniform(0.15, 0.2), True) for i in range(4)]
def yarn(m, x0, x1, z, r): [arc_(m, [(0.05, 0), (0.09, 0.07), (0, 0.15)], (x0 + 0.09 + i * 0.19, 0.3 + 0.08 * (i % 2), z), pick("canvas#8c2f3a@0.1", "canvas#c79a3a@0.1", "canvas#2f5a78@0.1", "canvas#4f7a4a@0.1", "canvas#d8ccb0@0.1", "canvas#6a3f6e@0.1"), 3) for i in range(int((x1 - x0) / 0.19))]
def sherds(m, x0, x1, z, r):
    m.box((x0, 0.06, z), (x1, 0.42, z + 0.02), PAPER, "z- y-"); [m.face([(x, y, z + 0.03), (x + 0.07, y + 0.01, z + 0.035), (x + 0.05, y + 0.07, z + 0.05), (x + 0.0, y + 0.05, z + 0.04)], pick(CLAY, "paint#b98660@0.3", "paint#4f3a30@0.3", "paint#c7ab82@0.3"), (0, 0, 1)) for i in range(int((x1 - x0) / 0.14)) for x, y in ((x0 + 0.04 + i * 0.14, 0.12 + 0.13 * (i % 3) * 0.8),)]; mask(m, (x0 + x1) / 2, z + 0.22, 0.3, r, 0.06) if r == 2 else None
def arrows(m, x0, x1, z, r):
    for i in range(int((x1 - x0) / 0.13)): x = x0 + 0.06 + i * 0.13; c = z + 0.2; m.face([(x - 0.03, 0.05, c - 0.06), (x + 0.03, 0.05, c - 0.06), (x + 0.045, 0.05, c - 0.02), (x, 0.05, c + 0.09), (x - 0.045, 0.05, c - 0.02)], pick("paint#6b6660@0.1", "paint#a08a66@0.1", "paint#8a4a38@0.1", "paint#d3cbb8@0.1"), (0, 1, 0))
def trophies(m, x0, x1, z, r): [(arc_(m, [(0.07, 0), (0.015, 0.08), (0.02, 0.15), (0.08, 0.21), (0.09, 0.34)], (x, 0.24, z), pick(BRASS, BRASS, CHROME), 2), flat(m, x - 0.04, x + 0.04, z + 0.01, z + 0.05, BLACK, 0.32)) for x in [x0 + 0.12 + i * 0.27 for i in range(int((x1 - x0) / 0.27))]]
def buttons(m, x0, x1, z, r): [m.face([(x + 0.05 * math.cos(a), 0.05, zz + 0.05 * math.sin(a)) for a in [i * 1.257 for i in range(5)]], pick(RED, NAVY, WHITE, OCHRE, GREEN), (0, 1, 0)) for i in range(int((x1 - x0) / 0.17)) for j in range(2) for x, zz in ((x0 + 0.08 + i * 0.17, z + 0.11 + j * 0.17),)]
def boxes(m, x0, x1, z, r): [ballotbox(m, x0 + 0.25 + i * 0.52, 0.25, z, pick("paint#23395d@0.2", "planks#6b4a2e@0.2", "steel#6f7678@0.3", "paint#7f2a2b@0.2"), None) for i in range(int((x1 - x0) / 0.52))]
item("casts", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.1, casts(n=4), WALNUT)); item("bones", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.1, bones)); item("pots", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.1, pots, PINE)); item("baskets", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.0, baskets, PINE)); item("yarn", 1.6, 0.52, lambda G, k: rack(G, k, 1.55, 0.5, 2.0, yarn, PINE)); item("boxes", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.3, boxes, rows=3))
item("sherds", 1.9, 0.52, lambda G, k: glasscase(G, k, 1.8, show=sherds)); item("arrows", 1.9, 0.52, lambda G, k: glasscase(G, k, 1.8, show=arrows)); item("trophies", 1.9, 0.52, lambda G, k: glasscase(G, k, 1.8, show=trophies)); item("buttons", 1.5, 0.34, lambda G, k: glasscase(G, k, 1.45, show=buttons, d=0.32)); item("thin sherds", 1.5, 0.36, lambda G, k: glasscase(G, k, 1.45, show=arrows, d=0.34)); item("tools", 2.3, 0, tools_); item("placards", 1.75, 0.55, placards)
item("booth0", 0.95, 0.75, lambda G, k: booth(G, k, 0)); item("booth1", 0.95, 0.75, lambda G, k: booth(G, k, 1)); item("booth2", 0.95, 0.75, lambda G, k: booth(G, k, 2))
def words(name, w, d, draw): item(name, w, d, draw); return name


# ==== Ground floor.
CREAM_, DADO0 = "paint#e2d7bf@0.12", "paint#7a3f38@0.15"
hall0 = Room(0, "corridor", -15.8, -1.2, 6.0, 1.6, CREAM_, DADO0, "tileFloor#b9ae98@0.25", GRID_, "paint#4b2a26@0.15", OCHRE); lobby = Room(0, "lobby", 6.0, -1.2, 18.5, 11.5, CREAM_, DADO0, "tileFloor#c6b89c@0.15", GRID_, "paint#4b2a26@0.15", OCHRE); south = Room(0, "south passage", 10.0, -25.6, 12.6, -1.2, CREAM_, DADO0, "tileFloor#b9ae98@0.25", GRID_, "paint#4b2a26@0.15", OCHRE)
stairs0 = [Room(k, "stair", *q, w, d, None, None, None, c) for k, w, d, c in ((0, CREAM_, DADO0, OCHRE), (1, "paint#e5d3b0@0.12", "paint#a8603d@0.15", CREAM), (2, "paint#d9dbd6@0.12", "paint#2e4159@0.15", BRASS)) for q in ((-2.3, 1.6, 3.3, 11.5), (-16.2, 1.6, -10.6, 11.5))]
# The dig.
r = Room(0, "dig", -15.8, -25.6, -7.2, -1.2, "paint#d9cfb8@0.15", "planks#8a6a48@0.3", SLAB_, "ceilingTile#d8d3c6@0.15", dado_top=1.3); dig(-14.0, -16.0, 0); stand(put(-8.6, -6.2, 1.9), 0, 0.8, 1.35, barrow, back=False); stand(put(-14.4, -5.4), 0, 1.35, 0.85, sieve, back=False); tripod(put(-8.3, -17.6), 0)
def finds(m, w, d, z): [m.box((x - 0.2, -0.28, z), (x + 0.2, 0.28, z + 0.05), pick(PINE, "paint#3f6b4a@0.2", WHITE), "z- z+") for x in (-0.75, -0.25, 0.25, 0.75)]; [m.face([(x, y, z + 0.02), (x + 0.07, y + 0.02, z + 0.03), (x + 0.03, y + 0.07, z + 0.025)], pick(CLAY, BONE, "paint#4a3a30@0.2"), (0, 0, 1)) for x in (-0.9, -0.75, -0.62, -0.38, -0.2, 0.1, 0.3, 0.6, 0.8) for y in (-0.2, 0.0, 0.14)]
for x in (-13.6, -9.9): stand(put(x, -20.6), 0, 2.0, 0.8, table, 2.0, 0.8, 0.85, PINE, IRON, finds, back=False); [seat(x + dx, -21.4, 0, math.pi, "planks#8a6a48@0.2") for dx in (-0.5, 0.5)]
r.fill({"w": ["pots", "tools", "bones", "sherds", "rack", "doors"], "e": ["rack", "county", "bones", "cork", "green"], "n": ["coats"], "s": ["low:radiator", "frames2"]}); r.lamps(2, 5, "tube", C0, 1500, 9, lambda i, j: (i + j) % 2 == 0, 0.9, w=0.2, d=1.5); [kit.light((x, y, 2.7), "#ffd9a0", 900, 5, C0) for x, y in ((-11.5, -12.5),)]
# Politics 102: chairs in arcs round the person who speaks, and the whole wall an argument.
r = Room(0, "politics", -7.2, -25.6, 1.4, -1.2, "paint#dcdfd8@0.1", "paint#4a5a6b@0.15", "carpet#5a5f66@0.25", GRID_, None, CREAM)
for i in range(4):
    R = 4.2 + i * 1.05; n = 6 + i // 2
    for j in range(n): a = math.radians(-34 + 68 * j / (n - 1)) * (3.6 / max(3.6, R * 0.62)); x, y = -2.9 + R * math.sin(a), -25.4 + R * math.cos(a); abs(x + 2.9) < 3.9 and seat(x, y, 0, -a, pick("canvas#334a66@0.15", "canvas#334a66@0.15", "canvas#7a2e2e@0.15"), tablet)
r.fill({"s": ["low:none"], "w": ["map", "flag", "frames", "cork2", "lowbooks", "files2"], "e": ["county", "buttons", "world", "books2", "frames"], "n": ["couch", "clock", "bins"]}); stand(put(-2.9, -25.45), 0, 3.3, 0.6, wheelboard, 3.2, ("WHO DECIDES?", "THE FEW - THE MANY", "THE DEAD")); stand(put(-5.7, -23.2, 0.4), 0, 0.7, 0.6, lectern, WALNUT, back=False); r.lamps(2, 6, "panel", C0, 1500, 9, lambda i, j: (i + j) % 2 == 0)
# The map room.
r = Room(0, "maps", 1.4, -25.6, 10.0, -1.2, "paint#cfd6c6@0.12", "planks#7a5638@0.2", WOOD, GRID_, None, "planks#5a3f2a@0.15")
def relief(m, w, d, z):
    """The county in plywood, with the river, three hills and pins."""
    H = [[0.5 * math.exp(-((x - 0.2) ** 2 + (y - 0.75) ** 2) * 9) + 0.42 * math.exp(-((x - 0.45) ** 2 + (y - 0.3) ** 2) * 14) + 0.3 * math.exp(-((x - 0.08) ** 2 + (y - 0.2) ** 2) * 10) for x in [i / 12 for i in range(13)]] for y in [j / 8 for j in range(9)]]; P_ = [[(-w / 2 + 0.05 + (w - 0.1) * i / 12, -d / 2 + 0.05 + (d - 0.1) * j / 8, z + 0.01 + H[j][i]) for i in range(13)] for j in range(9)]
    m.grid(P_[:], "paint#8d9a63@0.25", (0, 0, 1)); river = [(0.62, 0.0), (0.66, 0.25), (0.6, 0.45), (0.72, 0.65), (0.8, 1.0)]; q = lambda x, y: (-w / 2 + 0.05 + (w - 0.1) * x, -d / 2 + 0.05 + (d - 0.1) * y, z + 0.05 + 0.5 * math.exp(-((x - 0.2) ** 2 + (y - 0.75) ** 2) * 9) + 0.42 * math.exp(-((x - 0.45) ** 2 + (y - 0.3) ** 2) * 14)); [m.beam(q(*a), q(*c), 0.05, 0.03, "paint#4a7a95@0.05", caps=False) for a, c in zip(river, river[1:])]
    for i in range(9): x, y = rnd.uniform(0.2, 0.95), rnd.uniform(0.1, 0.9); p = q(x, y); m.beam(p, (p[0], p[1], p[2] + 0.12), 0.008, 0.008, CHROME, caps=False); m.box((p[0] - 0.015, p[1] - 0.015, p[2] + 0.12), (p[0] + 0.015, p[1] + 0.015, p[2] + 0.15), pick(RED, RED, "paint#e0c23a@0.1"))
stand(put(5.5, -9.6), 0, 3.4, 2.2, table, 3.4, 2.2, 0.8, OAK, WALNUT, relief, back=False, name="map table"); stand(put(3.6, -18.6), 0, 1.0, 1.0, globe_stand, back=False)
for y in (-16.6, -20.0): stand(put(6.4, y), 0, 2.4, 1.0, table, 2.4, 1.0, 0.92, OAK, WALNUT, lambda m, w, d, z: (m.face([(-0.9, -0.4, z + 0.01), (0.3, -0.45, z + 0.01), (0.35, 0.4, z + 0.01), (-0.85, 0.42, z + 0.01)], "paint#dfe3d2@0.1", (0, 0, 1)), [m.tube((0.5 + i * 0.12, -0.4, z + 0.04), (0.55 + i * 0.12, 0.42, z + 0.04), 0.04, pick(PAPER, "paint#d9cfae@0.1"), 6) for i in range(4)], desklamp(m, -1.05, 0.3, z)), back=False); seat(5.9, y - 0.85, 0, math.pi, "planks#6b4a2e@0.2"); seat(6.9, y - 0.85, 0, math.pi, "planks#6b4a2e@0.2")
r.fill({"w": ["plans", "map", "plans", "world", "plans", "books2"], "e": ["plans", "map", "plans", "plans", "world"], "s": ["low:plans"], "n": ["clock", "files2"]}); r.lamps(2, 5, "shade", C0, 1300, 8, lambda i, j: (i + j) % 2 == 0, 1.1)
# The finds room, 104: washing, drying, mending.
r = Room(0, "finds", -10.6, 1.6, -2.3, 11.5, "paint#dfd3ba@0.12", "paint#8f9a86@0.15", SLAB_, GRID_, None, CREAM)
def mend(m, w, d, z): jug(m, -0.5, 0.0, z, 0.2, CLAY); [m.face([(x, y, z + 0.01), (x + 0.09, y + 0.01, z + 0.03), (x + 0.06, y + 0.09, z + 0.015)], pick(CLAY, "paint#b98660@0.3"), (0, 0, 1)) for x in (-0.15, 0.0, 0.17, 0.33, 0.5) for y in (-0.25, -0.05, 0.16)]; desklamp(m, 0.75, 0.2, z, True); m.lathe([(0.12, 0), (0.12, 0.1)], (-0.9, 0.15, z), "paint#c9b483@0.3", 7)
for y in (4.6, 7.4): stand(put(-6.6, y), 0, 2.3, 1.0, table, 2.3, 1.0, 0.85, PINE, IRON, mend if y < 6 else finds, back=False); [seat(-6.6 + dx, y - 0.8, 0, math.pi, "planks#8a6a48@0.2") for dx in (-0.6, 0.6)]
r.fill({"w": ["pots", "sherds", "pots"], "e": ["rack", "cork", "files"], "s": ["frames2", "red"], "n": ["low:lowbooks"]}); r.lamps(2, 2, "tube", C0, 1500, 9, None, 0.8, w=0.2, d=1.5)
# 105, between stair and lobby: what is left of the last march.
r = Room(0, "signs", 3.3, 1.6, 6.0, 11.5, "paint#cfc6b0@0.15", "paint#7a3f38@0.15", "tileFloor#b9ae98@0.25", GRID_); r.fill({"n": ["none"], "w": ["placards", "cork"], "e": ["placards", "frames2"]}); r.lamps(1, 2, "panel", C0, 1100, 7)
# Lobby: an election nobody has counted.
m = floor_(12.4, 5.2, 0)
for i in range(16):
    a, e = i * math.pi / 8, (i + 1) * math.pi / 8; q = lambda ra, t, z=0.004: (ra * math.cos(t), ra * math.sin(t), z); m.face([q(1.9, a), q(1.9, e), q(2.05, e), q(2.05, a)], BRASS, (0, 0, 1)); m.face([q(0, a), q(1.9, a), q(1.9, e)], "granite#a08a68@0.1" if i % 2 else "granite#8c4a3c@0.1", (0, 0, 1))
info = next(p for p in kit.panels if p.name == "info").mesh(None, True); q = In(info, Frame(), 0.55); screen(q, -1.2, 0, 0, 0.5); keys(q, -1.2, 0.2, 0); pile(q, 0.3, 0, 0, 3); mug(q, 0.8, 0.1, 0); [sheet(q, x, 0.1, 0) for x in (1.2, 1.45)]; info.text("INFORMATION", (0, 0.352, 0.1), 0.17, BRASS, 0.004, right=(-1, 0, 0), fit=3.6); info.text("INFORMATION", (0, -0.352, 0.1), 0.17, BRASS, 0.004, fit=3.6)
lobby.fill({"w": ["booth0", "booth1", "booth2"], "n": ["none"], "e": ["trophies", "world", "settle", "flag", "palm"], "s": ["vending", "cork", "bins", "palm", "clock"]})
def urn(G, k): m = solid(G, "ballot table", 1.5, 0.7, 0.75, k); m.box((-0.75, -0.35, 0), (0.75, 0.35, 0.75), "canvas#23395d@0.1", "z-"); ballotbox(m, 0, 0, 0.75); [sheet(m, x, y, 0.75) for x, y in ((-0.5, 0.0), (-0.45, 0.15), (0.45, 0.05), (0.6, -0.1), (0.5, 0.2))]; m.text("COUNTED BY NOBODY", (0, 0.351, 0.4), 0.11, CREAM, 0.002, right=(-1, 0, 0), fit=1.45)
stand(put(8.9, 7.9, -R9), 0, 1.6, 0.8, urn, back=False); [m.box((x - 12.4, y - 5.2, 0.002), (x - 12.4 + 0.1, y - 5.2 + 0.14, 0.004), PAPER, "z-") for x, y in ((8.2, 7.0), (8.0, 8.6), (8.6, 6.8))]; poles(put(12.9, 3.75), 0, ((NAVY, RED), (RED, CREAM), (OCHRE, RED)))
lobby.lamps(3, 3, "globe", C0, 1500, 9, lambda i, j: (i + j) % 2 == 0, 0.9)
item("case", 1.5, 0.36, lambda G, k: glasscase(G, k, 1.45, show=(arrows, buttons, sherds)[k], d=0.34)); hall0.fill({"n": ["lockers", "cork", "fountain", "red"], "s": ["case", "frames2", "settle", "clock", "bins"]})
for x in (-14.2, -8.6, -3.0, 2.6): lamp(x, 0.2, 0, "panel", C0, 1000, 8, True, w=1.5, d=0.35)
south.fill({"w": ["lockers", "frames", "lockers", "cork", "red"], "e": ["frames", "case", "settle", "map", "bins"]}); [lamp(11.3, y, 0, "panel", C0, 1000, 8, True, w=0.35, d=1.5) for y in (-4.0, -9.6, -15.2, -20.8)]
# Two offices that could not be less alike.
r = Room(0, "dr. quorum", 12.6, -13.0, 18.5, -1.2, "paint#c9d0d4@0.1", "planks#5f4129@0.15", "carpet#33425a@0.2", GRID_, WALNUT, BRASS); rug(13.6, -8.4, 17.4, -5.4, 0, "carpet#7a2e30@0.15", "carpet#c9b483@0.15"); r.fill({"w": ["couch", "frames"], "n": ["flag", "tallbooks", "clock"], "e": ["buttons", "bigpicture"], "s": ["files2", "frames"]}); q = next(p for p in kit.panels if p.name == "desk-7").mesh(None, True); q.box((-0.82, -0.42, 0.375), (0.82, 0.42, 0.379), "canvas#2d4a3a@0.1", "z-"); q = In(q, Frame(), 0.379); desklamp(q, -0.55, 0.1, 0, True); pile(q, 0.6, 0.1, 0, 5); [sheet(q, x, y, 0) for x, y in ((0, 0), (0.15, -0.1), (-0.1, -0.15))]; phone(q, 0.2, 0.25, 0, RED); seat(15.4, -6.1, 0, 0, "canvas#4a2a22@0.1", arms=True, back=1.05); [seat(x, -8.2, 0, math.pi, "canvas#7a2e30@0.15") for x in (14.7, 16.1)]; r.lamps(1, 2, "globe", C0, 1300, 8, lambda i, j: True, 0.9)
r = Room(0, "dr. flint", 12.6, -25.6, 18.5, -13.0, "paint#d8b98a@0.15", "paint#7d5a3a@0.2", SCRUB, GRID_, None, "paint#4a3324@0.2")
rug(13.4, -18.4, 17.2, -15.6, 0, "carpet#8a4a2a@0.25", "carpet#d3bf94@0.25")
def tent(G, k):
    """A field tent put up indoors, with somebody's sleeping bag in it."""
    m = solid(G, "tent", 1.7, 2.3, 1.3, k, "woodPost"); C_ = "canvas#8f8a5a@0.25"; [m.face([(o * 0.85, -1.15, 0), (o * 0.85, 1.15, 0), (0, 1.15, 1.3), (0, -1.15, 1.3)], C_, (o * n, 0, 0.6 * n)) for o in (-1, 1) for n in (1, -1)]; m.face([(-0.85, -1.15, 0), (0.85, -1.15, 0), (0, -1.15, 1.3)], C_, (0, -1, 0)); m.face([(-0.85, -1.15, 0), (0.85, -1.15, 0), (0, -1.15, 1.3)], C_, (0, 1, 0)); m.box((-0.35, -0.9, 0.01), (0.35, 0.95, 0.12), "canvas#a3452e@0.15", "z-"); m.box((-0.25, -0.88, 0.12), (0.25, -0.55, 0.2), CREAM, "z-"); [m.beam((0, y, 0), (0, y, 1.34), 0.03, 0.03, OAK) for y in (-1.15, 1.15)]
stand(put(14.1, -23.0), 0, 1.8, 2.4, tent, back=False); r.fill({"w": ["masks", "coats"], "n": ["books", "frames2"], "e": ["pots", "cloth"], "s": ["low:lowbooks", "none"]}); q = In(next(p for p in kit.panels if p.name == "desk-20").mesh(None, True), Frame(), 0.375); skull(q, -0.55, 0.1, 0, 0.1, 0.3, 2); pile(q, 0.55, 0.05, 0, 4); jug(q, 0.2, 0.2, 0, 0.1); [sheet(q, x, y, 0) for x, y in ((0, -0.1), (-0.2, -0.15))]; seat(15.4, -20.9, 0, math.pi, "planks#6b4a2e@0.2", arms=True); r.lamps(1, 2, OCHRE, C0, 1300, 8, lambda i, j: True, 0.9)
# Lecture hall: oak slats and cloth on eleven metres of bare wall, side lamps between them.
r = Room(4, "lecture hall", 21.6, -8.7, 52.0, 11.4, "paint#cdbfa4@0.12", "planks#6b4a30@0.15", "carpet#5b2a2e@0.25", GRID_, WALNUT, BRASS, 2.4); Room(4, "hall front", 18.7, -8.7, 21.6, 11.4, "paint#d9ccb2@0.12", "planks#6b4a30@0.15", "carpet#5b2a2e@0.25", GRID_, WALNUT, BRASS); north = Room(4, "hall lobby", 18.7, 11.4, 55.7, 16.0, CREAM_, "planks#6b4a30@0.15", "tileFloor#c6b89c@0.15", GRID_, WALNUT, BRASS); back_ = Room(5, "backstage", 52.0, -8.7, 59.0, 11.4, "paint#77706a@0.2", "paint#4a4644@0.2", SCRUB, GRID_)
for x in [23.4 + i * 3.7 for i in range(8)]:
    for y, a in ((-8.62, 0.0), (11.3, math.pi)):
        if any(abs(x - q[0]) < q[2] + 1.0 and abs(y - q[1]) < 0.8 for q in S.HOLES[4] if q[3]): continue
        m = loose(put(x, y, a), 4); m.box((-0.95, 0, 2.7), (0.95, 0.07, 8.6), "canvas#8a4a3c@0.1" if int(x) % 2 else "canvas#b99a66@0.1", "y-"); [m.box((o * 0.95 - 0.04, 0, 2.6), (o * 0.95 + 0.04, 0.12, 8.7), WALNUT, "y-") for o in (-1, 1)]
        m.box((1.75, 0, 3.4), (1.95, 0.12, 4.0), BRASS, "y-"); m.box((1.77, 0.12, 3.44), (1.93, 0.14, 3.96), "paint#fff0d0@0!0.7", "y-")
for i, x in enumerate((25.5, 32.5, 39.5, 46.5)): [lamp(x, y, 4, "globe", "lecture", 2600, 15, True, 2.6) for y in (-4.2, 7.2)]
stand(put(47.3, 5.9, R9), 7, 0.65, 0.5, lectern, WALNUT, "TXSL", back=False)
north.fill({"n": ["settle", "bigpicture", "trophies", "settle", "bigpicture", "palm", "frames", "clock"], "s": ["bigpicture", "settle", "cork2", "palm", "lockers", "red", "frames", "coats"]}); [lamp(x, 13.8, 4, "globe", C0, 2200, 12, True, 5.5) for x in (22.5, 30.0, 37.5, 45.0, 52.0)]
Room(4, "", 18.7, -8.7, 21.6, 11.4, "paint#d9ccb2@0.12", "planks#6b4a30@0.15", "carpet#5b2a2e@0.25", GRID_, WALNUT, BRASS).fill({"w": ["coats", "settle", "bigpicture", "coats", "frames"], "s": ["palm"]}); lamp(20.1, 1.0, 4, "globe", C0, 1800, 10, True, 5.5)
def piano(G, k): m = solid(G, "piano cabinet", 1.55, 2.0, 1.0, k); m.box((-0.75, -0.95, 0.62), (0.75, -0.2, 0.98), BLACK); m.face([(-0.75, -0.2, 0.98), (0.75, -0.2, 0.98), (0.6, 0.6, 0.98), (0.1, 0.95, 0.98), (-0.45, 0.85, 0.98), (-0.75, 0.3, 0.98)], BLACK, (0, 0, 1)); w = [(0.75, -0.2), (0.6, 0.6), (0.1, 0.95), (-0.45, 0.85), (-0.75, 0.3), (-0.75, -0.2)]; [m.face([(*p, 0.62), (*q, 0.62), (*q, 0.98), (*p, 0.98)], BLACK, (p[0] + q[0], p[1] + q[1], 0)) for p, q in zip(w, w[1:])]; [m.tube((x, y, 0), (x, y, 0.62), 0.05, BLACK, 5, 0.07, caps=False) for x, y in ((-0.6, -0.8), (0.6, -0.8), (0, 0.6))]; m.box((-0.68, -1.12, 0.66), (0.68, -0.95, 0.72), CREAM); [m.box((-0.64 + i * 0.08, -1.06, 0.72), (-0.61 + i * 0.08, -0.95, 0.735), BLACK, "z-") for i in range(16) if i % 7 not in (2, 6)]
back_.fill({"w": ["rack", "lockers", "coats", "rack"]}); stand(put(56.6, -3.0, 0.5), 5, 1.6, 2.3, piano, back=False); [lamp(54.2, y, 5, "shade", C0, 1500, 9, True, 4.0) for y in (-4, 7)]
def flats(G, k):
    """Painted scenery against the wall: a sky, a brick wall, a door that is not one."""
    m = solid(turn(G, 0, 0.3), "flats shelf", 3.0, 0.5, 2.6, k, "drywall")
    for i, (x, c) in enumerate(((-1.4, "paint#7fa3bb@0.2"), (-0.7, "brickRed#9a5a44@0.2"), (0.1, "paint#d9c79a@0.2"))): y = -0.2 + i * 0.13; m.box((x, y, 0), (x + 1.3, y + 0.03, 2.5 - i * 0.2), c, "z-"); m.upright([(x + 0.3, 0), (x + 1.0, 0), (x + 1.0, 1.9), (x + 0.3, 1.9)], y + 0.033, "paint#5a3a28@0.2") if i == 2 else None
stand(put(58.6, 8.2, R9), 5, 3.1, 0.6, flats, must=False)
r = Room(6, "green room", 44.8, 16.2, 55.7, 22.2, "paint#a9b59a@0.12", "paint#55654d@0.15", "carpet#6b4a3a@0.25", GRID_, None, CREAM)
def vanity(G, k): m = solid(turn(G, 0, 0.27), "vanity table", 1.6, 0.5, 0.78, k); m.box((-0.8, -0.25, 0.72), (0.8, 0.25, 0.78), CREAM); [m.box((x, -0.25, 0), (x + 0.05, 0.25, 0.72), CREAM, "z- z+") for x in (-0.8, 0.75)]; m.box((-0.55, -0.26, 0.95), (0.55, -0.23, 1.75), "steel#cfd6d6@0.02"); [m.lathe([(0, -0.04), (0.04, 0), (0, 0.04)], (x, -0.2, z), "paint#fff0c8@0!0.9", 5) for x in (-0.62, 0.62) for z in (1.0, 1.25, 1.5, 1.75)]; [m.lathe([(0.03, 0), (0.03, 0.1)], (x, 0, 0.78), pick(RED, OCHRE, WHITE), 5) for x in (-0.5, -0.4, 0.1, 0.55)]
item("vanity", 1.7, 0.55, vanity); r.fill({"n": ["vanity", "vanity", "vanity", "coats"], "e": ["couch"], "s": ["lockers", "coats", "frames"], "w": ["palm"]}); [seat(x, 21.0, 6, 0, "canvas#7a2e30@0.15") for x in (47, 49.5, 52)]; r.lamps(3, 1, "panel", C0, 1300, 8)
# The slanted side of this block had no wall (model.py leaves it out). It gets the same one as its twin to the south, at the end of the panel list
# so that no old number changes. Stage flats lean before it.
from halls import COPING  # noqa: E402
_ne = h.blocks["NE"]; _ne.skip.pop(0); _f = _ne.facades[0]
for i in (0, 1): _ne.bay(_f, 0, i, _f.length * i / 2, _f.length * (i + 1) / 2, L[0], 4.5 + _ne.parapet, None, True, 4.5, COPING, True, i == 0, i == 1, -1.8, BASE)
for q in kit.panels[-2:]:
    for m in q.meshes.values():
        if WALL_ in m.parts: m.parts["paint#a9b59a@0.12"] = m.parts.pop(WALL_)
# A doorstep before each outer door of the kiosk: a landing level with the sill, for the wall under an opening stops whoever stands lower, and a tread.
for (x0, y0, x1, y1), (u0, v0, u1, v1) in (((33.2, -21.9, 35.1, -20.8), (33.2, -22.3, 35.1, -21.9)), ((36.4, -15.8, 37.5, -13.9), (37.5, -15.8, 37.9, -13.9))): s.pad(x0, y0, x1, y1, -0.65, 0.7, BASE, BASE); s.pad(u0, v0, u1, v1, -0.8, 0.55, BASE, BASE)
def flat_(G, k, w, night):
    """A stage flat: painted canvas towards the room, laths and a brace behind."""
    m = solid(G, "flat", w, 0.12, 3.3, k, "woodPost", "partition"); a = w / 2; m.quad((-a, 0.06, 0.02), (a, 0.06, 0.02), (a, 0.06, 3.3), (-a, 0.06, 3.3), "canvas#2c3f63@0.2" if night else "canvas#8fb0c0@0.2", (0, 1, 0)); m.quad((-a, -0.02, 0.02), (a, -0.02, 0.02), (a, -0.02, 3.3), (-a, -0.02, 3.3), "canvas#b9ab8b@0.35", (0, -1, 0))
    for x in (-a + 0.05, a - 0.05): m.box((x - 0.05, -0.06, 0), (x + 0.05, 0.06, 3.3), "lumber#a5855c@0.3", "z- y+")
    for z in (0.05, 1.6, 3.25): m.box((-a + 0.1, -0.06, z - 0.05), (a - 0.1, -0.02, z + 0.05), "lumber#a5855c@0.3", "x- x+ y+")
    m.beam((-a + 0.1, -0.05, 0.1), (a - 0.1, -0.05, 1.55), 0.06, 0.04, "lumber#a5855c@0.3", caps=False)
    m.face([(-a, 0.063, 0.02), (a, 0.063, 0.02), (a, 0.063, 1.1), (a * 0.3, 0.063, 1.45), (-a * 0.35, 0.063, 1.05), (-a, 0.063, 1.3)], "canvas#2f4a35@0.2" if night else "canvas#6f7f4a@0.2", (0, 1, 0))
    if night: m.face([(a * 0.45 + 0.24 * math.cos(q * 0.7854), 0.063, 2.7 + 0.24 * math.sin(q * 0.7854)) for q in range(8)], "canvas#efe6c4@0.1", (0, 1, 0)); [m.box((x - 0.02, 0.06, z), (x + 0.02, 0.063, z + 0.04), "canvas#efe6c4@0.1", "y- x- x+ z- z+") for x, z in ((-0.6, 2.9), (-0.35, 2.3), (-0.7, 1.9), (0.0, 2.75), (0.1, 2.0))]
_slant = put(42.85 + 0.54, 18.45 - 0.44, math.atan2(-4.5, -3.7)); flat_(turn(_slant, -1.8), 6, 1.8, True); flat_(turn(_slant, 1.1), 6, 1.2, False)
r = Room(6, "debate store", 45.2, -14.4, 55.7, -8.9, "paint#c3b79f@0.15", "paint#6b5a48@0.2", SLAB_, GRID_); r.fill({"s": ["rack", "trophies", "rack", "boxes"], "e": ["rack"], "n": ["placards", "rack", "frames"]}); r.lamps(2, 1, "tube", C0, 1300, 8, None, 0.8, w=0.2, d=1.4)
# The snack kiosk. It is called PAWN & GO, and it does take pawns.
r = Room(3, "kiosk", 27.33, -20.6, 36.2, -8.9, "paint#efe3c6@0.1", "paint#7a2a30@0.12", "tileFloor#b9a98f@0.2", GRID_, None, OCHRE)
def crisps(m, x0, x1, z, r):
    x = x0 + 0.06
    while x < x1 - 0.08: c = pick("paint#c8352c@0.05", "paint#e0a92e@0.05", "paint#3f7f4a@0.05", "paint#3a5f94@0.05", "paint#8a4a7a@0.05"); [m.face([(x - 0.06, y, z), (x + 0.06, y, z), (x + 0.05, y - 0.02, z + 0.22), (x - 0.05, y - 0.02, z + 0.22)], c, (0, 1, 0)) for y in (0.4,)]; m.upright([(x - 0.035, z + 0.08), (x + 0.035, z + 0.08), (x + 0.035, z + 0.15), (x - 0.035, z + 0.15)], 0.405, CREAM); x += 0.14
def pawns(m, x0, x1, z, r):
    n = int((x1 - x0) / 0.38)
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n; t = (i + r * 2) % 5
        if t == 0: arc_(m, [(0.06, 0), (0.012, 0.03), (0.012, 0.1), (0.08, 0.13), (0.03, 0.26)], (x, 0.25, z), BRASS, 3)
        elif t == 1: m.box((x - 0.1, 0.2, z), (x + 0.1, 0.32, z + 0.13), "planks#5a3a24@0.1", "z- y-"); m.face([(x + 0.045 * math.cos(a), 0.322, z + 0.07 + 0.045 * math.sin(a)) for a in [j * 1.047 for j in range(6)]], CREAM, (0, 1, 0))
        elif t == 2: [m.tube((x - 0.05 + j * 0.1, 0.18, z + 0.05), (x - 0.05 + j * 0.1, 0.34, z + 0.05), 0.045, BLACK, 5) for j in (0, 1)]
        elif t == 3: m.box((x - 0.12, 0.2, z), (x + 0.12, 0.34, z + 0.1), "paint#2f3538@0.1", "z- y-"); flat(m, x - 0.09, x + 0.03, z + 0.03, z + 0.06, OCHRE, 0.342)
        else: arc_(m, [(0.06, 0), (0.09, 0.05), (0.05, 0.15), (0.06, 0.2)], (x, 0.25, z), "paint#c9d2d6@0.05", 3)
        flat(m, x - 0.045, x + 0.045, z + 0.005, z + 0.055, "paint#e8d24a@0.05", 0.42)
def guitar(m, x, z, mat): [m.face([(x + r_ * math.cos(a), 0.09, z + dz + r_ * math.sin(a)) for a in [j * 0.7 for j in range(9)]], mat, (0, 1, 0)) for r_, dz in ((0.19, 0), (0.14, 0.24))]; m.face([(x + 0.05 * math.cos(a), 0.094, z + 0.1 + 0.05 * math.sin(a)) for a in [j * 1.05 for j in range(6)]], BLACK, (0, 1, 0)); m.box((x - 0.025, 0.07, z + 0.3), (x + 0.025, 0.1, z + 0.85), WALNUT, "y-"); m.box((x - 0.04, 0.06, z + 0.85), (x + 0.04, 0.1, z + 0.98), BLACK, "y-"); flat(m, x + 0.06, x + 0.15, z + 0.45, z + 0.52, "paint#e8d24a@0.05", 0.1)
def pawnwall(G, k): m = loose(G, k); [guitar(m, x, 1.25, c) for x, c in ((-0.95, "planks#b0722e@0.1"), (-0.35, "paint#8c2a2e@0.05"), (0.25, "planks#d9b06a@0.1"))]; m.tube((0.75, 0.08, 1.3), (0.75, 0.08, 1.75), 0.03, BRASS, 5); m.lathe([(0.03, 0), (0.15, 0.2)][::-1], (0.75, 0.12, 1.06), BRASS, 8); m.tube((0.95, 0.08, 1.3), (0.95, 0.08, 1.7), 0.025, BRASS, 5); m.text("MONEY FOR YOUR THINGS", (0, 0.012, 2.4), 0.13, RED, 0.004, right=(-1, 0, 0), fit=2.4)
def hotdogs(G, k):
    m = solid(turn(G, 0, 0.35), "counter", 2.6, 0.68, 0.95, k); m.box((-1.3, -0.34, 0), (1.3, 0.34, 0.9), "paint#7a2a30@0.12", "z- y-"); m.box((-1.33, -0.36, 0.9), (1.33, 0.36, 0.95), "granite#4a4642@0.1"); m.box((-1.1, -0.2, 0.95), (-0.45, 0.2, 1.02), CHROME, "z-"); [m.tube((-1.05, -0.15 + i * 0.075, 1.04), (-0.5, -0.15 + i * 0.075, 1.04), 0.022, "paint#8a4030@0.1", 5) for i in range(5)]
    m.box((-0.2, -0.22, 0.95), (0.25, 0.18, 1.5), BLACK, "z-"); flat(m, -0.12, 0.17, 1.3, 1.42, "paint#7fd0a0@0!0.5", 0.183); m.box((0.45, -0.15, 0.95), (0.95, 0.2, 1.3), "paint#35393b@0.1", "z-"); m.box((0.5, -0.1, 1.3), (0.9, 0.1, 1.42), "paint#2b3f34@0!0.2", "z-"); [m.lathe([(0.04, 0), (0.035, 0.16), (0.01, 0.2)], (x, 0.1, 0.95), c, 5) for x, c in ((1.05, RED), (1.17, OCHRE))]
item("crisps", 1.6, 0.52, lambda G, k: rack(G, k, 1.55, 0.45, 1.75, crisps, WHITE)); item("pawns", 1.7, 0.52, lambda G, k: glasscase(G, k, 1.65, show=pawns, label="PAWNED")); item("pawnwall", 2.5, 0, pawnwall); item("cold1", 1.0, 0.8, lambda G, k: cooler(G, k, NAVY, "ICE COLD")); item("hotdogs", 2.7, 0.72, hotdogs)
r.fill({"n": ["hotdogs", "cold1", "crisps"]}); [stand(put(x, y), 3, 0.95, 1.6, lambda G, k: (rack(turn(G, 0, 0, R9), k, 1.55, 0.42, 1.3, crisps, WHITE, 3), rack(turn(G, 0, 0, -R9), k, 1.55, 0.42, 1.3, crisps, WHITE, 3)), back=False) for x, y in ((31.4, -13.6), (31.4, -17.0))]
# The kiosk sells crisps; the hall behind it, which nobody expects from the street, holds what this town has pawned.
store = Room(8, "pawn store", 18.7, -22.7, 27.4, -8.9); m = loose(put(27.39, -15, -R9), 8, 0.5); m.quad((-6.0, 0, -0.36), (6.0, 0, -0.36), (6.0, 0, 0.0), (-6.0, 0, 0.0), "steel#4a4c50@0.4", (0, 1, 0)); m.quad((-6.0, 0.002, -0.05), (6.0, 0.002, -0.05), (6.0, 0.002, 0.0), (-6.0, 0.002, 0.0), OCHRE, (0, 1, 0))
for i in range(3):  # between the kiosk's roof and the wall over it one looked into the sky
    q = next(p for p in kit.panels if p.name == f"SA.e2.0.{i}"); w = q.props["size"][0] / 2; [q.mesh((27.4, q.center[1], 0), o < 0).face([(x_, -w, 2.85), (x_, w, 2.85), (x_, w, 4.02), (x_, -w, 4.02)], BRICK, (o, 0, 0)) for x_, o in ((0.0, 1), (-0.4, -1))]
def bicycle(m, x, z, mat, y=0.14):
    for dx in (-0.52, 0.52): [m.beam((x + dx + 0.33 * math.cos(a), y, z + 0.33 * math.sin(a)), (x + dx + 0.33 * math.cos(a + 0.8976), y, z + 0.33 * math.sin(a + 0.8976)), 0.03, 0.03, BLACK, caps=False) for a in [i * 0.8976 for i in range(7)]]
    P_ = {"bb": (-0.05, 0.0), "seat": (-0.2, 0.55), "head": (0.38, 0.55), "rear": (-0.52, 0), "front": (0.52, 0), "sad": (-0.24, 0.68), "bar": (0.36, 0.72)}; [m.beam((x + P_[a][0], y, z + P_[a][1]), (x + P_[c][0], y, z + P_[c][1]), 0.035, 0.035, mat, caps=False) for a, c in (("bb", "seat"), ("seat", "head"), ("bb", "head"), ("rear", "bb"), ("rear", "seat"), ("head", "front"), ("seat", "sad"), ("head", "bar"))]; m.box((x - 0.36, y - 0.05, z + 0.67), (x - 0.12, y + 0.05, z + 0.72), BLACK); m.beam((x + 0.36, y - 0.12, z + 0.74), (x + 0.36, y + 0.2, z + 0.74), 0.03, 0.03, BLACK)
def highwall(G, k):
    """Everything that hangs: eight guitars, five bicycles, a horn, clocks that all stopped at their own hour."""
    m = loose(G, k); m.text("MONEY FOR YOUR THINGS", (0, 0.02, 4.75), 0.42, CREAM, 0.004, right=(-1, 0, 0), fit=8.2); m.box((-4.1, 0.0, 4.62), (4.1, 0.016, 5.3), RED, "y-")
    for i, c in enumerate(("planks#b0722e@0.1", "paint#8c2a2e@0.05", "planks#d9b06a@0.1", "paint#26364f@0.05", "planks#7a4a26@0.1", "paint#d8d2c0@0.05", "paint#1d1f21@0.05", "planks#c08a4a@0.1")): guitar(m, 3.6 - i * 0.52, 2.35, c)
    [bicycle(m, x, z, c) for x, z, c in ((2.9, 3.8, RED), (0.9, 3.75, "paint#2f7a5a@0.1"), (-1.1, 3.8, OCHRE), (-3.0, 3.75, NAVY), (-1.6, 2.6, "paint#c9ced0@0.1"))]
def dresses(G, k):
    """Three wedding dresses and one uniform on a rail, each with its yellow ticket."""
    m = solid(turn(G, 0, 0.35), "rack of clothes", 2.2, 0.6, 1.8, k, "drywall"); m.beam((-1.05, 0, 1.75), (1.05, 0, 1.75), 0.03, 0.03, CHROME); [m.beam((x, 0, 0), (x, 0, 1.75), 0.03, 0.03, CHROME) for x in (-1.05, 1.05)]; [m.beam((x, -0.28, 0.02), (x, 0.28, 0.02), 0.04, 0.04, CHROME) for x in (-1.05, 1.05)]
    for x, c, wide in ((-0.72, "canvas#ece8de@0.05", 0.42), (-0.05, "canvas#f0ece4@0.05", 0.36), (0.5, "canvas#e6dccb@0.08", 0.3), (0.86, "canvas#4b5a3a@0.12", 0.13)):
        low = 0.12 if wide > 0.2 else 0.85; W_ = [(x - 0.17, 1.6), (x + 0.17, 1.6), (x + 0.11, 1.12), (x + wide, low), (x - wide, low), (x - 0.11, 1.12)]
        for o in (-1, 1): m.face([(*(W_[i][0],), o * 0.05, W_[i][1]) for i in (0, 1, 2, 5)], c, (0, o, 0)); m.face([(W_[i][0], o * (0.05 if i in (2, 5) else 0.2), W_[i][1]) for i in (5, 2, 3, 4)], c, (0, o, 0.3))
        m.beam((x, 0, 1.6), (x, 0, 1.75), 0.015, 0.015, CHROME, caps=False); flat(m, x + 0.02, x + 0.1, 1.38, 1.46, "paint#e8d24a@0.05", 0.06)
def tubes(m, x0, x1, z, r):
    """Television sets with the picture gone."""
    n = int((x1 - x0) / 0.56); [(m.box((x - 0.25, 0.06, z), (x + 0.25, 0.42, z + 0.42), pick(BLACK, "planks#5a3a24@0.1", "paint#7f8587@0.1"), "z- y-"), flat(m, x - 0.2, x + 0.12, z + 0.08, z + 0.36, "paint#5a6a62@0.03", 0.423), flat(m, x + 0.15, x + 0.22, z + 0.24, z + 0.36, PAPER, 0.423)) for x in [x0 + (x1 - x0) * (i + 0.5) / n for i in range(n)]]
def rings(G, k):
    """The counter with the rings: a tray for each year, all from the same college."""
    m = solid(G, "ring counter", 2.6, 0.7, 1.0, k, "glass"); m.box((-1.3, -0.35, 0), (1.3, 0.35, 0.7), WALNUT, "z-"); m.box((-1.3, -0.35, 0.96), (1.3, -0.3, 1.0), BRASS); m.box((-1.3, 0.3, 0.96), (1.3, 0.35, 1.0), BRASS); [m.box((x, -0.35, 0.7), (x + 0.04, 0.35, 0.96), WALNUT, "z-") for x in (-1.3, 1.26)]
    for i in range(6): x = -1.05 + i * 0.42; m.box((x - 0.18, -0.24, 0.7), (x + 0.18, 0.24, 0.74), pick("canvas#5a2430@0.05", "canvas#26364f@0.05"), "z-"); [m.box((x + dx, dy, 0.74), (x + dx + 0.03, dy + 0.03, 0.765), BRASS, "z- x- x+") for dx in (-0.13, -0.01, 0.11) for dy in (-0.17, -0.03, 0.11)]
    m.text("NO RETURNS", (0, 0.351, 0.3), 0.16, OCHRE, 0.003, right=(-1, 0, 0), fit=2.5)
def bear(G, k):
    """A stuffed bear, standing. Ticket number one."""
    m = solid(G, "bear", 0.9, 0.8, 2.3, k, "drywall"); F_ = "carpet#4a3222@0.3"; m.box((-0.42, -0.36, 0), (0.42, 0.36, 0.1), WALNUT, "z-"); [m.lathe([(0.17, 0.1), (0.19, 0.5), (0.14, 0.85)], (x, 0, 0), F_, 6) for x in (-0.19, 0.19)]; m.lathe([(0.3, 0.7), (0.4, 1.05), (0.34, 1.55), (0.16, 1.85)], (0, 0, 0), F_, 8); m.lathe([(0.12, 1.75), (0.21, 1.92), (0.2, 2.1), (0, 2.2)], (0, 0.04, 0), F_, 7); m.box((-0.08, 0.15, 1.86), (0.08, 0.38, 2.0), "carpet#6b4a32@0.3"); flat(m, -0.045, 0.045, 1.95, 2.0, BLACK, 0.383); [m.lathe([(0.07, 0), (0, 0.1)], (x, 0, 2.08), F_, 5) for x in (-0.16, 0.16)]; [m.beam((o * 0.33, 0.02, 1.5), (o * 0.5, 0.42, 1.62), 0.16, 0.16, F_) for o in (-1, 1)]; [m.box((o * 0.08 - 0.015, 0.21, 2.03), (o * 0.08 + 0.015, 0.235, 2.06), BLACK, "y-") for o in (-1, 1)]; m.box((-0.1, 0.36, 1.2), (0.1, 0.37, 1.42), "paint#e8d24a@0.05"); m.text("1", (0, 0.372, 1.26), 0.12, BLACK, 0.002, right=(-1, 0, 0), fit=0.2)
item("tubes", 2.0, 0.52, lambda G, k: rack(G, k, 1.95, 0.48, 1.9, tubes)); item("dresses", 2.3, 0.72, dresses); item("pawnrack", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.1, pawns, WALNUT))
store.fill({"n": ["pawns", "pawnrack", "pawns"], "w": ["tubes", "pawns", "tubes", "rack", "pawnrack"], "s": ["dresses"]}); highwall(put(23.0, -8.98, 2 * R9), 8); stand(put(24.6, -15.4, -R9), 8, 2.7, 0.8, rings, back=False); stand(put(21.6, -19.6, -0.9), 8, 1.0, 1.0, bear, back=False); stand(put(21.8, -12.4, 0.5), 8, 1.6, 2.2, piano, back=False)
[lamp(x, y, 8, "shade", C0, 1700, 9, True, 3.6) for x, y in ((21.2, -12.4), (24.8, -15.4), (21.8, -19.0))]
def till(G, k): m = solid(G, "till counter", 1.7, 0.7, 1.0, k); m.box((-0.85, -0.35, 0), (0.85, 0.35, 0.95), "paint#7a2a30@0.12", "z-"); m.box((-0.88, -0.38, 0.95), (0.88, 0.38, 1.0), "granite#4a4642@0.1"); m.box((-0.2, -0.2, 1.0), (0.25, 0.15, 1.2), "paint#2f3538@0.1", "z-"); m.box((-0.15, -0.1, 1.2), (0.2, -0.05, 1.42), BLACK); m.box((0.45, -0.15, 1.0), (0.7, 0.2, 1.2), "paint#c8352c@0.05", "z-"); m.text("PAY HERE", (0, 0.351, 0.5), 0.13, OCHRE, 0.003, right=(-1, 0, 0), fit=1.6)
stand(put(29.6, -11.6, 0.0), 3, 1.75, 0.76, till, back=False, must=False); r.lamps(2, 3, "panel", C0, 1200, 7)
# ==== Second floor: anthropology.
SANDY, TERRA = "paint#e5d3b0@0.12", "paint#a8603d@0.15"; H1 = Room(1, "corridor", -57.9, -1.2, 18.5, 1.6, SANDY, TERRA, "tileFloor#a98f6c@0.25", GRID_, "paint#5a3522@0.15", CREAM)
A1 = dict(ceil=GRID_)
r = Room(1, "office", -57.9, 1.6, -49.1, 11.8, "paint#efe2c4@0.1", TERRA, "carpet#7d6a4c@0.25", GRID_, None, CREAM); rug(-55.5, 5.0, -51.5, 8.2, 1, "carpet#8a4a2a@0.2", "carpet#d9c79a@0.2"); stand(put(-53.4, 6.2, math.pi), 1, 1.6, 0.8, desk, 1.6, back=False); stand(put(-55.8, 9.4, -R9), 1, 1.5, 0.8, desk, 1.5, OAK, WALNUT, "pc", back=False)
def pigeon(G, k): m = loose(G, k); m.box((-0.8, 0, 0.9), (0.8, 0.3, 2.0), OAK, "y- y+"); flat(m, -0.8, 0.8, 0.9, 2.0, "paint#2b211a@0.2", 0.02); [m.box((-0.8, 0.02, 0.9 + i * 0.18), (0.8, 0.3, 0.915 + i * 0.18), OAK, "y- x- x+") for i in range(7)]; [m.box((-0.8 + i * 0.4 - 0.008, 0.02, 0.9), (-0.8 + i * 0.4 + 0.008, 0.3, 2.0), OAK, "y- z- z+") for i in range(1, 4)]; [m.box((x - 0.12, 0.05, z), (x + 0.12, 0.28, z + rnd.uniform(0.02, 0.09)), pick(PAPER, "paint#d9c79a@0.1", WHITE), "y- z-") for x in (-0.6, -0.2, 0.2, 0.6) for z in [0.917 + 0.18 * i for i in range(6)] if rnd.random() < 0.65]
item("pigeon", 1.7, 0.32, pigeon); r.fill({"w": ["masks", "palm"], "n": ["low:radiator", "none"], "e": ["files2", "pigeon", "clock"], "s": ["couch", "cloth", "files"]}); r.lamps(2, 2, "panel", C1, 1400, 9)
# Looms.
r = Room(1, "looms", -49.1, 1.6, -40.2, 11.8, "paint#e9d9bd@0.12", None, WOOD, GRID_, WALNUT)
def loom(G, k, looks=(RED, OCHRE)):
    m = solid(G, "loom table", 1.7, 1.6, 1.8, k, "woodPost"); [m.box((x, y, 0), (x + 0.1, y + 0.1, z), OAK, "z-") for x, y, z in ((-0.85, 0.65, 1.8), (0.75, 0.65, 1.8), (-0.85, -0.75, 1.0), (0.75, -0.75, 1.0))]; [m.beam((-0.8, y, z), (0.8, y, z), 0.1, 0.1, OAK) for y, z in ((0.7, 1.75), (0.7, 0.75), (-0.7, 0.95), (-0.7, 0.35))]; [m.beam((x, -0.7, 0.9), (x, 0.7, 0.85), 0.07, 0.07, OAK) for x in (-0.8, 0.8)]; [m.beam((-0.62 + i * 0.09, -0.65, 0.99), (-0.62 + i * 0.09, 0.7, 0.85), 0.012, 0.008, CREAM, caps=False) for i in range(15)]
    [m.face([(-0.66, -0.62 + i * 0.11, 1.0 - i * 0.011), (0.66, -0.62 + i * 0.11, 1.0 - i * 0.011), (0.66, -0.52 + i * 0.11, 0.99 - i * 0.011), (-0.66, -0.52 + i * 0.11, 0.99 - i * 0.011)], (looks[i % 2] if i % 3 else CREAM).replace("paint", "canvas"), (0, 0, 1)) for i in range(6)]; [m.box((-0.7, y, 0.7), (0.7, y + 0.03, 1.25), PINE, "z- z+") for y in (0.1, 0.25)]; m.box((-0.7, -1.2, 0.5), (0.7, -0.9, 0.54), OAK); [m.box((x, -1.2, 0), (x + 0.05, -0.9, 0.5), OAK, "z- z+") for x in (-0.7, 0.65)]
stand(put(-46.6, 5.4), 1, 1.8, 2.6, loom, back=False); stand(put(-43.0, 5.6, 0.0), 1, 1.8, 2.6, loom, (NAVY, GREEN), back=False); r.fill({"w": ["yarn", "cloth"], "e": ["yarn", "cloth"], "n": ["low:none", "none"], "s": ["cloth", "baskets", "cloth"]}); r.lamps(2, 2, OCHRE, C1, 1400, 8, None, 0.9)
# The store of casts: no window, oak racks, and down the middle the long way from an ape to an empty stand.
r = Room(1, "casts", -40.2, 1.6, -28.2, 16.8, "paint#4d5a55@0.15", "paint#39423f@0.2", "tileFloor#6d6a60@0.25", "ceilingTile#8f8c84@0.2", "paint#262b29@0.2", BRASS)
r.fill({"w": ["casts", "casts", "casts"], "e": ["casts", "casts", "casts"], "n": ["casts", "casts", "casts"], "s": [ "files2", "frames2"]})
for x in (-37.0, -31.2):
    for a in (R9, -R9):
        for y in (12.6,): stand(put(x, y, a), 1, 1.85, 0.5, rack, 1.85, 0.46, 1.9, casts(n=4), WALNUT, 3, back=True, gap=-0.05, must=False)
def descent(G, k):
    m = solid(G, "plinth table", 0.62, 9.0, 0.95, k); m.box((-0.3, -4.5, 0), (0.3, 4.5, 0.9), BLACK, "z-"); m.box((-0.33, -4.53, 0.9), (0.33, 4.53, 0.95), WALNUT); ages = (("7", 3), ("4", 3), ("3", 3), ("2", 2), ("1.5", 2), (".6", 2), (".3", 1), (".1", 1), ("0", 0))
    for i, (t, kind) in enumerate(ages):
        y = -4.0 + i * 0.88; m.lathe([(0.1, 0.95), (0.012, 0.98), (0.012, 1.18)], (0, y, 0), BRASS, 4); skull(m, 0, y, 1.18, 0.088 + 0.002 * i, -R9, kind, pick("paint#8a765a@0.35", "paint#a08a66@0.35") if kind == 3 else BONE)
        for o in (-1, 1): m.text(t + " MA" if t != "0" else "NOW", (o * 0.301, y, 0.72), 0.07, BRASS, 0.002, right=(0, o, 0), fit=0.8)
    m.lathe([(0.1, 0.95), (0.1, 0.97), (0.012, 0.98), (0.012, 1.18), (0.05, 1.2), (0, 1.2)], (0, 3.92, 0), BRASS, 5); [m.text("AFTER US", (o * 0.301, 3.95, 0.72), 0.07, RED, 0.002, right=(0, o, 0), fit=0.9) for o in (-1, 1)]
G = put(-34.1, 10.9); take(rect(G, -0.35, -4.5, 0.35, 4.5), 1); descent(G, 1); [lamp(-34.1, y, 1, "shade", C1, 420, 4.5, True, 1.5) for y in (7.2, 9.7, 12.2, 14.7)]; [lamp(x, y, 1, "panel", C1, 700, 7, True) for x, y in ((-38.6, 9.0), (-29.7, 9.0), (-34.1, 3.6))]
# Where they are made: plaster, moulds, racks to dry.
r = Room(1, "plaster", -28.2, 1.6, -16.2, 11.6, "paint#d9d8d0@0.2", "paint#b8b6ab@0.25", "concrete#c4c1b6@0.35", GRID_, None, "paint#8f8d84@0.2")
def moulds(m, w, d, z): [(m.box((x - 0.16, y - 0.14, z), (x + 0.16, y + 0.14, z + 0.14), pick(WHITE, "paint#c98fa0@0.1", "paint#b9b3a4@0.2"), "z-"), top_(m, x - 0.1, y - 0.09, x + 0.1, y + 0.09, z + 0.141, "paint#8d8578@0.2") if i % 2 else skull(m, x, y, z + 0.14, 0.085, rnd.uniform(-0.5, 0.5), 1, WHITE)) for i, (x, y) in enumerate(((-0.9, 0), (-0.45, 0.1), (0.0, -0.1), (0.5, 0.08)))]; m.lathe([(0.1, 0), (0.15, 0.14), (0.13, 0.14), (0, 0.08)], (0.95, 0, z), "paint#4d7f96@0.2", 8)
for x, y in ((-25.4, 5.0), (-19.6, 5.0), (-22.5, 8.0)): stand(put(x, y), 1, 2.4, 1.0, table, 2.4, 1.0, 0.88, PINE, PINE, moulds, back=False); [seat(x + dx, y - 0.8, 1, math.pi, "planks#a5835c@0.3") for dx in (-0.6, 0.6)]
def sacks(G, k): m = solid(turn(G, 0, 0.3), "sacks", 1.3, 0.55, 0.75, k, "concrete"); [m.box((x - 0.3, -0.25 + j * 0.02, j * 0.18), (x + 0.3, 0.24 + j * 0.02, j * 0.18 + 0.17), pick("canvas#c9c0a8@0.3", "canvas#bdb193@0.3")) for j, xs in enumerate(((-0.33, 0.33), (-0.33, 0.33), (-0.3, 0.32), (0.05,))) for x in xs]; flat(m, -0.5, -0.16, 0.22, 0.3, NAVY, 0.265)
item("sacks", 1.35, 0.6, sacks); item("white", 1.9, 0.52, lambda G, k: rack(G, k, 1.85, 0.5, 2.1, casts((0, 1, 2), WHITE))); item("sinks", 1.8, 0.62, lambda G, k: (lambda m: (m.box((-0.85, -0.29, 0.1), (0.85, 0.29, 0.85), "paint#8f9692@0.3", "z- y-"), m.box((-0.87, -0.3, 0.85), (0.87, 0.3, 0.9), CHROME), top_(m, -0.7, -0.2, -0.1, 0.2, 0.901, "steel#6a6e70@0.4"), top_(m, 0.1, -0.2, 0.7, 0.2, 0.901, "steel#6a6e70@0.4"), [m.beam((x, -0.26, 0.9), (x, -0.05, 1.2), 0.03, 0.03, CHROME) for x in (-0.4, 0.4)]))(solid(turn(G, 0, 0.31), "sink counter", 1.75, 0.6, 0.9, k, "metalSheet")))
r.fill({"w": ["white", "sacks"], "e": ["white", "sinks", "sacks"], "s": ["white", "cork", "coats", "red"], "n": ["low:radiator", "none"]}); r.lamps(3, 2, "tube", C1, 1500, 9, None, 0.7, w=0.2, d=1.5)
# Bones on two tables: the forensic room.
r = Room(1, "forensic", -10.6, 1.6, -2.3, 11.6, "paint#cfd9d6@0.08", "tileFloor#e2e6e0@0.1", "tileFloor#a7b0ac@0.15", GRID_, None, "paint#4a6a6c@0.1", 1.8)
def slabtable(G, k): m = solid(G, "steel table", 0.8, 2.3, 0.88, k, "metalSheet"); m.box((-0.4, -1.15, 0.8), (0.4, 1.15, 0.86), "steel#b2b7b8@0.1"); m.box((-0.15, -0.6, 0), (0.15, 0.6, 0.8), "steel#8d9294@0.15", "z- z+"); m.box((-0.36, -1.1, 0.86), (0.36, 1.1, 0.865), "canvas#2f4a5c@0.1", "z-"); skeleton(m, 0, 0.05, 0.866); m.box((0.37, -0.9, 0.862), (0.395, 0.9, 0.872), "paint#e0c23a@0.05", "z-")
for x in (-8.2, -5.0): stand(put(x, 5.8, math.pi), 1, 0.9, 2.4, slabtable, back=False); lamp(x, 5.8, 1, "tube", C1, 1300, 6, True, 1.1, "#eef4ff", 0.3, 1.6)
def xray(G, k): m = loose(G, k); m.box((-0.9, 0, 1.15), (0.9, 0.08, 1.95), WHITE, "y-"); [(flat(m, x - 0.4, x + 0.4, 1.2, 1.9, "paint#9fc4d6@0!0.45", 0.082), m.face([(x + 0.17 * math.cos(a), 0.085, 1.62 + 0.2 * math.sin(a)) for a in [i * 0.785 for i in range(8)]], "paint#e8f2f5@0!0.7", (0, 1, 0)), flat(m, x - 0.1, x + 0.1, 1.3, 1.46, "paint#dbe9ee@0!0.6", 0.086), flat(m, x - 0.1, x - 0.03, 1.6, 1.68, "paint#4f7488@0!0.2", 0.088), flat(m, x + 0.03, x + 0.1, 1.6, 1.68, "paint#4f7488@0!0.2", 0.088)) for x in (-0.43, 0.43)]
item("xray", 1.9, 0, xray); r.fill({"w": ["files2", "bones", "red"], "e": ["bones", "xray", "bones"], "s": ["xray", "none"], "n": ["low:lowbooks", "none"]}); stand(put(-6.6, 9.7), 1, 1.5, 0.8, desk, 1.5, OAK, "paint#8f9692@0.2", "pc", back=False)
# Field office with a hammock, and the language laboratory.
r = Room(1, "dr. ochre", 3.3, 1.6, 10.5, 11.6, "paint#c98f5a@0.12", None, WOOD, GRID_, WALNUT); rug(4.6, 3.6, 8.6, 7.6, 1, "carpet#33556a@0.2", "carpet#d9c79a@0.2"); stand(put(6.6, 5.4), 1, 1.6, 0.8, desk, 1.6, OAK, WALNUT, "scholar", back=False)
def hammock(G, k): m = loose(G, k, 0); [m.beam((o * 1.5, 0, 0), (o * 1.5, 0, 1.5), 0.08, 0.08, OAK) for o in (-1, 1)]; [m.beam((o * 1.5, -0.45, 0.04), (o * 1.5, 0.45, 0.04), 0.08, 0.08, OAK) for o in (-1, 1)]; P_ = [[(x, y, 0.5 + 0.8 * (x / 1.45) ** 2 + 0.6 * y * y) for x in (-1.45, -1.0, -0.5, 0, 0.5, 1.0, 1.45)] for y in (-0.38, 0, 0.38)]; [m.grid(P_[i:i + 2], ("canvas#a3452e@0.15", "canvas#d9b25a@0.15")[i], (0, 0, n)) for i in (0, 1) for n in (1, -1)]
stand(put(6.9, 9.9), 1, 3.1, 1.0, hammock, back=False, must=False); r.fill({"w": ["masks", "books2"], "e": ["books2", "cloth", "baskets"], "s": ["masks", "none"], "n": ["low:none", "none"]}); r.lamps(1, 2, "paint#b9532f@0.1", C1, 1300, 8, lambda i, j: True, 0.9)
r = Room(1, "languages", 10.5, 1.6, 18.5, 11.6, "paint#c7cfc0@0.1", "paint#5a7068@0.15", "carpet#4c5a56@0.25", GRID_, None, CREAM)
def tapebooth(G, k): m = solid(G, "booth desk", 1.0, 0.8, 1.3, k, "drywall"); C_ = "canvas#8c8468@0.15"; m.box((-0.5, -0.4, 0.7), (0.5, 0.35, 0.74), OAK); [m.box((x, -0.4, 0), (x + 0.04, 0.4, 1.3), C_, "z-") for x in (-0.5, 0.46)]; m.box((-0.46, 0.36, 0), (0.46, 0.4, 1.3), C_, "z-"); m.box((-0.24, 0.0, 0.74), (0.24, 0.3, 0.86), BLACK, "z-"); [m.lathe([(0.1, 0.861), (0.1, 0.875), (0, 0.876)], (x, 0.15, 0), pick(CHROME, WHITE), 8) for x in (-0.12, 0.12)]; m.beam((-0.38, -0.2, 0.76), (-0.3, -0.1, 0.76), 0.1, 0.04, BLACK)
for x in (12.2, 13.25, 14.3, 15.35, 16.4):
    for y, a in ((5.6, 0.0), (6.42, math.pi)): stand(put(x, y, a), 1, 1.02, 0.8, tapebooth, back=False, gap=-0.01, must=False) and seat(x, y + (-0.75 if a == 0 else 0.75), 1, math.pi if a == 0 else 0, "canvas#b9713a@0.15")
r.fill({"w": ["files2", "world"], "e": ["rack", "cork"], "s": ["green", "none"], "n": ["low:radiator", "none"]}); r.lamps(2, 2, "panel", C1, 1400, 9)
# South side.
r = Room(1, "graduates", -57.9, -9.4, -49.1, -1.2, "paint#ecdcbc@0.1", TERRA, "carpet#7d6a4c@0.25", GRID_, None, CREAM); [stand(put(x, y, a), 1, 1.5, 0.8, desk, 1.45, OAK, "paint#8f9692@0.2", q, back=False, must=False) for x, y, a, q in ((-55.8, -7.6, 0.0, "pc"), (-52.8, -7.6, 0.0, "scholar"), (-56.4, -4.2, -R9, "scholar"))]; r.fill({"w": ["books", "couch"], "e": ["files2"], "s": ["cork", "frames", "books"], "n": ["board2", "coats"]}); r.lamps(2, 1, "panel", C1, 1400, 9, lambda i, j: True)
r = Room(1, "kitchens", -49.1, -23.2, -38.5, -1.2, "paint#e2c79a@0.12", "paint#9a5a34@0.2", "tileFloor#a86f4a@0.3", GRID_, None, "paint#5a3522@0.2")
def hearth(G, k):
    """An open hearth on a clay bed: three stones, a griddle, a pot, a hood that takes no smoke."""
    m = solid(G, "hearth", 2.2, 1.6, 0.4, k, "limestone"); m.box((-1.1, -0.8, 0), (1.1, 0.8, 0.36), "stucco#b98a62@0.4", "z-"); m.lathe([(0.6, 0.36), (0.55, 0.4), (0, 0.4)], (-0.4, 0, 0), "paint#2a2522@0.5", 10); [m.lathe([(0.14, 0), (0.12, 0.14), (0, 0.17)], (-0.4 + 0.34 * math.cos(a), 0.34 * math.sin(a), 0.38), "concrete#8a8478@0.4", 6) for a in (0.3, 2.4, 4.5)]; m.lathe([(0.02, 0.56), (0.4, 0.57), (0.4, 0.59), (0, 0.585)], (-0.4, 0, 0), "paint#33302e@0.3", 12); jug(m, 0.5, 0.3, 0.36, 0.2, CLAY); bowl(m, 0.6, -0.35, 0.36, 0.16); [m.tube((-0.4, 0, 0.44), (-0.4 + 0.45 * math.cos(a), 0.45 * math.sin(a), 0.41), 0.03, "planks#4a3626@0.5", 4) for a in (1.4, 3.5, 5.4)]
def metate(G, k): m = loose(G, k, 0); m.face([(-0.22, -0.32, 0.2), (0.22, -0.32, 0.2), (0.22, 0.32, 0.3), (-0.22, 0.32, 0.3)], "concrete#6d6862@0.3", (0, 0, 1)); m.box((-0.22, -0.32, 0.08), (0.22, 0.32, 0.2), "concrete#6d6862@0.3", "z- z+"); m.tube((-0.26, 0.02, 0.31), (0.26, 0.02, 0.31), 0.05, "concrete#7a756e@0.3", 7)
stand(put(-43.8, -7.0), 1, 2.2, 1.6, hearth, back=False); [metate(put(x, y, a), 1) for x, y, a in ((-46.4, -7.4, 0.4), (-41.2, -7.6, -0.3))]
def spices(m, w, d, z): [m.lathe([(0.09, 0), (0.15, 0.1), (0.1, 0.16), (0, 0.2)], (x, y, z), pick("canvas#a3452e@0.2", "canvas#c79a3a@0.2", "canvas#6d7a3a@0.2", "canvas#d8ccb0@0.2"), 7) for x in (-0.9, -0.45, 0.0) for y in (-0.2, 0.2)]; basket(m, 0.6, 0, z, 0.24)
for y in (-14.6, -18.4): stand(put(-43.8, y), 1, 2.6, 1.0, table, 2.6, 1.0, 0.8, PINE, PINE, spices, back=False); [seat(-43.8 + dx, y + e * 0.85, 1, 0 if e > 0 else math.pi, "planks#8a5b32@0.2") for dx in (-0.8, 0, 0.8) for e in (-1, 1)]
r.fill({"w": ["pots", "baskets", "cloth", "low:lowbooks"], "e": ["pots", "baskets", "frames", "pots"], "n": ["cloth", "none"], "s": ["low:radiator", "none"]}); r.lamps(2, 4, OCHRE, C1, 1300, 8, None, 1.0)
# 201: people before people. Chairs in five knots, no rows.
r = Room(1, "origins", -38.5, -23.2, -28.5, -1.2, "paint#e8dcc4@0.1", "paint#7d8a6a@0.15", "carpet#6b6a52@0.25", GRID_, None, CREAM)
for x, y in ((-35.8, -16.6), (-31.4, -16.6), (-35.8, -8.2), (-31.4, -8.2), (-33.6, -4.2)): stand(put(x, y), 1, 1.3, 1.3, table, 1.25, 1.25, 0.74, "planks#c9b184@0.1", IRON, lambda m, w, d, z: ([sheet(m, rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), z) for _ in range(3)], skull(m, 0, 0, z, 0.09, rnd.uniform(0, 6), pick(1, 2, 3))), back=False, must=False); [seat(x + 0.95 * math.cos(a), y + 0.95 * math.sin(a), 1, a - R9, "canvas#b9713a@0.15") for a in (0.0, R9, math.pi, -R9)]
def walkers(G, k):
    """The march across the wall: seven shadows, each a little taller."""
    m = loose(G, k); m.box((-2.3, 0, 1.15), (2.3, 0.02, 2.35), "paint#d3bd92@0.1", "y-")
    for i in range(7): x, t = 1.95 - i * 0.65, 0.5 + i * 0.085; c = "paint#4a3325@0.1" if i < 6 else RED; lean = 0.26 - i * 0.043; q = lambda a, e: (x - (a + lean * e) * 0.9, 0.024, 1.2 + e * t * 1.55); m.face([q(-0.05, 0.42), q(0.05, 0.42), q(0.08, 0.78), q(-0.07, 0.78)], c, (0, 1, 0)); m.face([q(0.0 + 0.055 * math.cos(a), 0.9 + 0.08 * math.sin(a)) for a in [j * 1.05 for j in range(6)]], c, (0, 1, 0)); [m.face([q(o * 0.03 - 0.03, 0.44), q(o * 0.03 + 0.03, 0.44), q(o * 0.13 + 0.025, 0), q(o * 0.13 - 0.025, 0)], c, (0, 1, 0)) for o in (-1, 1)]; m.face([q(0.03, 0.74), q(0.06, 0.7), q(0.16 + lean * 0.3, 0.36), q(0.13 + lean * 0.3, 0.36)], c, (0, 1, 0))
stand(put(-33.5, -23.0), 1, 3.1, 0.6, wheelboard, 3.0, ("WHAT MAKES", "US US?")); item("walkers", 4.7, 0, walkers); r.fill({"s": ["low:none"], "w": ["walkers", "sherds", "books2", "frames"], "e": ["world", "arrows", "books2", "cork"], "n": ["cork", "bins"]}); r.lamps(2, 5, "panel", C1, 1400, 9)
# Behind an ordinary door: a painted rock shelter at full size.
r = Room(1, "shelter", -28.5, -23.2, -18.4, -1.2, "paint#5a4634@0.2", None, "concrete#a88c64@0.45", "ceilingTile#4a4038@0.3", "paint#3a2d22@0.3"); ROCK, ROCK2, INK = "stucco#c2a070@0.45", "stucco#a98256@0.5", ("paint#8c2f1e@0.25", "paint#3a221a@0.25", "paint#c07a2a@0.25", "paint#e6dcc4@0.2")
def rockface(u, z, seed): return 0.5 + 0.22 * math.sin(u * 1.3 + seed) + 0.13 * math.sin(u * 2.9 + z * 1.7 + seed * 2) + 0.1 * math.sin(z * 3.1 + seed) + 0.55 * max(0.0, z - 1.9) ** 1.5 * 0.8 + 0.18 * max(0, 0.5 - z)
def rockwall(G, long_, k, seed, art):
    n = round(long_ / 2.4)
    for i in range(n):
        u0, u1 = long_ * i / n, long_ * (i + 1) / n; C_ = turn(G, (u0 + u1) / 2, 0.32); m = In(solid(C_, "rock", u1 - u0, 0.6, 3.4, k, "limestone"), Frame(-(u0 + u1) / 2, -0.32, 0), 0); take(rect(G, u0, 0, u1, 0.8), k); us = [u0 + (u1 - u0) * j / 5 for j in range(6)]; zs = [0, 0.35, 0.8, 1.3, 1.8, 2.3, 2.75, 3.15, 3.5, 3.95]; m.grid([[(u, rockface(u, z, seed), z) for u in us] for z in zs], ROCK, (0, 1, 0)); [m.quad((e, 0, 0), (e, rockface(e, 0.8, seed), 0), (e, rockface(e, 2.6, seed), 3.4), (e, 0, 3.4), ROCK2, (o, 0, 0)) for e, o in ((u0, -1), (u1, 1)) if e in (0, long_)]
        p = lambda u, z, y=0.035: (u, rockface(u, z, seed) + y, z)
        for kind, u, z, size, c in [a for a in art if u0 <= a[1] < u1]:
            q = lambda pts: m.face([p(u + a * size, z + e * size) for a, e in pts], INK[c], (0, 1, 0)) if len(pts) > 2 else None
            if kind == "hand":
                q([(0.3 * math.cos(a), 0.3 * math.sin(a)) for a in [j * 1.05 for j in range(6)]]); [q([(0.16 * math.cos(a) - 0.06 * math.sin(a), 0.16 * math.sin(a) + 0.06 * math.cos(a)), (0.75 * math.cos(a) - 0.05 * math.sin(a), 0.75 * math.sin(a) + 0.05 * math.cos(a)), (0.75 * math.cos(a) + 0.05 * math.sin(a), 0.75 * math.sin(a) - 0.05 * math.cos(a)), (0.16 * math.cos(a) + 0.06 * math.sin(a), 0.16 * math.sin(a) - 0.06 * math.cos(a))]) for a in (0.35, 1.05, 1.4, 1.75, 2.1)]
            elif kind == "deer":
                q(((-0.6, 0.0), (0.45, 0.02), (0.55, 0.3), (-0.55, 0.32))); q(((0.45, 0.2), (0.6, 0.2), (0.85, 0.62), (0.7, 0.66))); q(((0.68, 0.55), (1.05, 0.52), (0.95, 0.68), (0.7, 0.7))); [q(((x, 0.05), (x + 0.09, 0.05), (x + 0.02 + d, -0.5), (x - 0.02 + d, -0.5))) for x, d in ((-0.55, -0.1), (-0.4, 0.05), (0.25, -0.05), (0.4, 0.12))]; [q(((0.74, 0.68), (0.79, 0.68), (0.79 + d, 1.05), (0.76 + d, 1.05))) for d in (-0.16, 0.0, 0.16)]
            elif kind == "man": q(((-0.2, 0), (0.2, 0), (0.13, 1.1), (-0.13, 1.1))); q([(0.12 * math.cos(a), 1.25 + 0.15 * math.sin(a)) for a in [j * 1.05 for j in range(6)]]); [q(((o * 0.12, 1.02), (o * 0.12, 0.92), (o * 0.55, 1.18), (o * 0.55, 1.26))) for o in (-1, 1)]; [q(((o * 0.5, 0.75), (o * 0.54, 0.75), (o * 0.54, 1.65), (o * 0.5, 1.65))) for o in (1,)]
            else: q([(0.35 * math.cos(a), 0.35 * math.sin(a)) for a in [j * 0.785 for j in range(8)]]); [q(((0.42 * math.cos(a) - 0.04 * math.sin(a), 0.42 * math.sin(a) + 0.04 * math.cos(a)), (0.75 * math.cos(a), 0.75 * math.sin(a)), (0.42 * math.cos(a) + 0.04 * math.sin(a), 0.42 * math.sin(a) - 0.04 * math.cos(a)))) for a in [j * 0.785 for j in range(8)]]
east = [("man", 1.0, 0.75, 0.75, 0), ("man", 1.75, 0.8, 0.62, 1), ("deer", 3.1, 1.3, 0.55, 0), ("deer", 4.4, 1.55, 0.45, 1), ("sun", 5.7, 1.85, 0.4, 2), ("hand", 5.3, 1.1, 0.17, 0), ("hand", 5.75, 1.25, 0.16, 0), ("hand", 6.15, 1.05, 0.17, 3), ("deer", 7.1, 1.25, 0.5, 0)]; west = [("hand", 0.7 + i * 0.42, 1.25 + 0.22 * (i * 5 % 4), 0.16, (0, 0, 3, 0, 2)[i % 5]) for i in range(8)] + [("man", 4.8, 0.7, 0.9, 0), ("man", 5.6, 0.75, 0.7, 2), ("deer", 6.9, 1.4, 0.6, 1)]
rockwall(put(-18.52, -9.6, R9), 7.7, 1, 0.7, east); rockwall(put(-28.38, -2.0, -R9), 7.7, 1, 2.9, west)
for i in range(4):  # the roof of the shelter hangs from the ceiling and comes down toward the back
    y0, y1 = -9.8 + i * 1.95, -7.85 + i * 1.95; m = b.above(-23.4, (y0 + y1) / 2, S.TOP[1] - 1.8); xs = [-27.9 + j * 0.9 for j in range(11)]; zz = lambda x, y: S.L[1] + 3.35 + 0.18 * math.sin(x * 1.7 + y) + 0.16 * math.sin(y * 2.3) - 0.35 * ((x + 23.4) / 4.6) ** 2; m.grid([[(x, y, zz(x, y)) for x in xs] for y in (y0, (y0 + y1) / 2, y1)], ROCK2, (0, 0, -1))
m = b.above(-23.4, -9.8, S.TOP[1] - 1.8); m.grid([[(x, -9.8, z if t == 0 else zz(x, -9.8)) for x in xs] for t, z in ((0, S.TOP[1]), (1, 0))], ROCK2, (0, -1, 0)); m.text("LOOK, DO NOT TOUCH", (-23.4, -9.86, S.L[1] + 3.6), 0.2, "paint#e6dcc4@0.1", 0.01, fit=5)
def fire(G, k): m = loose(G, k, 0); [m.lathe([(0.13, 0), (0.1, 0.12), (0, 0.16)], (0.42 * math.cos(a), 0.42 * math.sin(a), 0), "concrete#8a7a64@0.4", 5) for a in [i * 0.9 for i in range(7)]]; [m.tube((0.25 * math.cos(a), 0.25 * math.sin(a), 0.03), (-0.05 * math.cos(a), -0.05 * math.sin(a), 0.2), 0.04, "planks#3a2a1e@0.5", 5) for a in (0.4, 2.5, 4.4)]; m.lathe([(0.2, 0.02), (0.1, 0.09), (0, 0.1)], (0, 0, 0), "paint#ff8a3a@0!0.8", 6)
fire(put(-23.6, -7.2), 1); kit.light((-23.6, -7.2, S.L[1] + 0.7), "#ff9a4a", 260, 7, C1, flicker=0.12); [kit.light((x, -6.0, S.L[1] + 0.5), "#ffb56a", 200, 5, C1) for x in (-26.6, -20.2)]
for y in (-15.6, -19.4): stand(put(-23.4, y), 1, 2.6, 1.1, table, 2.6, 1.1, 0.76, OAK, IRON, lambda m, w, d, z: ([sheet(m, x, y_, z, 0.42, 0.3, 0.1) for x in (-0.9, -0.3, 0.4) for y_ in (0.1,)], [m.lathe([(0.03, 0), (0.03, 0.08)], (0.9 + i * 0.09, 0.2, z), INK[i], 5) for i in range(4)], desklamp(m, 1.1, -0.2, z)), back=False); [seat(-23.4 + dx, y + e * 0.9, 1, 0 if e > 0 else math.pi, "planks#6b4a2e@0.2") for dx in (-0.7, 0.7) for e in (-1, 1)]
r.fill({"w": ["plans", "frames", "plans"], "e": ["books2", "frames", "plans"], "s": ["low:none", "none"]}); [lamp(-23.4, y, 1, "tube", C1, 1100, 7, True, 0.9, w=1.5, d=0.2) for y in (-12.6, -16.5, -20.4)]
# 202: one long table and forty faces.
r = Room(1, "faces", -18.4, -25.6, -8.0, -1.2, "paint#7a3a2c@0.12", None, WOOD, GRID_, WALNUT); stand(put(-13.2, -14.8), 1, 1.6, 7.2, table, 1.6, 7.2, 0.76, WALNUT, WALNUT, lambda m, w, d, z: ([sheet(m, o * 0.5, y, z, a=0.1) for y in (-3, -1.8, -0.6, 0.6, 1.8, 3) for o in (-1, 1)], [bowl(m, 0, y, z, 0.16) for y in (-2.0, 1.4)], mug(m, 0.4, 2.3, z)), back=False); [seat(-13.2 + o * 1.15, -14.8 + y, 1, R9 if o < 0 else -R9, "canvas#3b3a38@0.15", arms=True) for o in (-1, 1) for y in (-3, -1.8, -0.6, 0.6, 1.8, 3)]
item("faces", 3.1, 0, lambda G, k: masks(G, k, 6)); r.fill({"w": ["faces", "cloth", "sherds", "faces"], "e": ["faces", "books2", "faces", "faces"], "s": ["low:radiator", "none"], "n": ["board2", "couch"]}); [lamp(-13.2, y, 1, BRASS, C1, 1000, 7, True, 1.3) for y in (-22.5, -18.0, -14.8, -11.6, -7.0, -3.6)]
# 203: dark, for film.
r = Room(1, "film", -8.0, -25.6, 1.4, -1.2, "paint#3d3a44@0.12", "canvas#54382e@0.15", "carpet#3a3034@0.25", "ceilingTile#5a5650@0.2", BLACK, BRASS, 1.4)
for i in range(5):
    for j in range(7): x = -7.0 + j * 0.62 + (1.2 if j > 3 else 0); seat(x, -17.6 + i * 1.15, 1, 0, "canvas#7a2e30@0.15", back=0.95)
def projector(G, k): m = solid(G, "projector table", 0.7, 0.9, 1.0, k, "woodPost"); m.box((-0.3, -0.4, 0.9), (0.3, 0.4, 0.94), OAK); [m.beam((x, y, 0), (x, y, 0.9), 0.03, 0.03, IRON) for x in (-0.27, 0.27) for y in (-0.36, 0.36)]; m.box((-0.12, -0.25, 0.94), (0.12, 0.2, 1.22), "steel#7f8a86@0.2", "z-"); m.tube((0, -0.4, 1.1), (0, -0.25, 1.1), 0.045, CHROME, 7); [m.tube((-0.02, y, z), (0.02, y, z), 0.17, BLACK, 10) for y, z in ((-0.12, 1.42), (0.24, 1.38))]
stand(put(-3.3, -9.0), 1, 0.75, 0.95, projector, back=False, must=False); rolldown(put(-3.3, -25.5), 1, 3.0, 2.0); r.fill({"s": ["low:none"], "w": ["frames", "rack", "couch", "frames"], "e": ["frames", "files2", "frames", "rack"], "n": ["cork", "coats"]}); [lamp(x, y, 1, "paint#7a2e30@0.1", C1, 420, 5, True, 0.7) for x, y in ((-6.9, -20.5), (0.2, -16.0), (-6.9, -11.5), (0.2, -5.0))]
# Reading room of the department, and a room for things nobody can name.
r = Room(1, "bones and beads", 1.4, -25.6, 10.0, -1.2, "paint#dcc9a4@0.12", TERRA, "tileFloor#b49a72@0.25", GRID_, None, CREAM); item("beads", 1.9, 0.52, lambda G, k: glasscase(G, k, 1.8, show=buttons, label="BEADS")); item("potcase", 1.9, 0.52, lambda G, k: glasscase(G, k, 1.8, show=lambda m, a, c, z, q: [jug(m, a + 0.15 + i * 0.36, 0.25, z, 0.11, None, pick(CREAM, RED, BLACK), front=True) for i in range(4)], label="JARS"))
def unknown(G, k):
    """A thing on a plinth, and the question under it."""
    m = solid(G, "plinth table", 0.8, 0.8, 1.05, k, "limestone"); m.box((-0.38, -0.38, 0), (0.38, 0.38, 1.0), CREAM, "z-"); m.box((-0.4, -0.4, 1.0), (0.4, 0.4, 1.05), WALNUT); m.lathe([(0.12, 0), (0.05, 0.1), (0.14, 0.24), (0.03, 0.4), (0.1, 0.5), (0, 0.56)], (0, 0, 1.05), "paint#5a7a6a@0.3", 9); [m.beam((0, 0, 1.3), (0.24 * math.cos(a), 0.24 * math.sin(a), 1.5), 0.03, 0.03, BRASS) for a in (0.2, 2.3, 4.4)]; [m.text("WHAT IS IT?", (0, o * 0.381, 0.6), 0.1, RED, 0.002, right=(-o, 0, 0), fit=0.72) for o in (-1, 1)]
stand(put(5.7, -7.4), 1, 0.85, 0.85, unknown, back=False); stand(put(5.7, -17.8), 1, 0.85, 0.85, globe_stand, back=False); ropes([(4.6, -6.2), (6.8, -6.2)], 1); r.fill({"w": ["potcase", "beads", "arrows", "frames"], "e": ["sherds", "potcase", "cloth", "beads"], "n": ["settle", "none"], "s": ["low:settle", "none"]}); r.lamps(2, 5, "panel", C1, 1200, 8)
r = Room(1, "library", 10.0, -25.6, 18.5, -1.2, "paint#d3c39f@0.12", None, "carpet#7a3a2c@0.25", GRID_, WALNUT)
for y in (-6.4, -9.0, -15.4, -18.0):
    for a in (0, math.pi):
        for x in ((12.7, 15.4) if y in (-6.4, -18.0) else ()): stand(put(x, y, a), 1, 1.25 * 2, 0.33, lambda G, k: [bookcase(turn(G, o * 0.63), k, 1.25, 1.9, OAK, 0.32, 0.9) for o in (-1, 1)], back=True, gap=-0.02, must=False)
stand(put(14.0, -21.6), 1, 3.4, 1.1, table, 3.4, 1.1, 0.76, WALNUT, WALNUT, lambda m, w, d, z: ([desklamp(m, x, 0, z, True) for x in (-1.0, 1.0)], pile(m, 0, 0.2, z, 5), [sheet(m, x, 0.3, z) for x in (-1.3, 0.5, 1.4)]), back=False); [seat(14.0 + dx, -21.6 + e * 0.9, 1, 0 if e > 0 else math.pi, "canvas#6b3a2e@0.15", arms=True) for dx in (-1.1, 0, 1.1) for e in (-1, 1)]
r.fill({"w": ["books2", "frames"], "e": ["books2", "clock", "books2"], "n": ["files2", "none"], "s": ["low:lowbooks", "none"]}); r.lamps(2, 5, "shade", C1, 1200, 8, None, 1.0)
CORR = ["case", "settle", "cork", "lockers", "frames", "case", "fountain", "settle", "red", "frames2", "case", "cork"]
H1.fill({"n": [*CORR, "cloth", "bins"], "s": ["masks", *CORR[::-1], "world", "clock"]})
# ==== Third floor: political science.
PALE, BLUE_ = "paint#d9dbd6@0.12", "paint#2e4159@0.15"; H2 = Room(2, "corridor", -57.9, -1.2, 18.5, 1.6, PALE, BLUE_, "carpet#6b2c30@0.25", GRID_, WALNUT, BRASS)
r = Room(2, "the chair", -57.9, 1.6, -49.1, 11.8, "paint#b9c2c4@0.1", "planks#5f4129@0.15", "carpet#26364f@0.2", GRID_, WALNUT, BRASS); rug(-56.0, 4.4, -51.4, 8.6, 2, "carpet#7a2e30@0.15", "carpet#c9b483@0.15"); stand(put(-53.6, 7.4, math.pi), 2, 2.0, 0.8, desk, 1.95, WALNUT, WALNUT, "scholar", back=False); [seat(x, 5.6, 2, math.pi, "canvas#7a2e30@0.15", arms=True) for x in (-54.3, -52.9)]; poles(put(-56.9, 10.7), 2, ((NAVY, RED), (RED, CREAM))); r.fill({"w": ["none"], "e": ["tallbooks", "tallbooks", "clock"], "s": ["couch", "frames", "sideboard"], "n": ["low:lowbooks", "none"]}); r.lamps(2, 2, "globe", C2, 1300, 8, None, 0.8)
r = Room(2, "polls", -49.1, 1.6, -40.2, 11.8, "paint#d3dad6@0.1", "paint#56707a@0.15", "carpet#56606a@0.25", GRID_, None, CREAM)
def callbooth(G, k): m = solid(G, "booth desk", 1.0, 0.75, 1.2, k, "drywall"); C_ = pick("canvas#5a7a8a@0.15", "canvas#8a6a4a@0.15"); m.box((-0.5, -0.37, 0.7), (0.5, 0.33, 0.74), CREAM); [m.box((x, -0.37, 0), (x + 0.04, 0.37, 1.2), C_, "z-") for x in (-0.5, 0.46)]; m.box((-0.46, 0.33, 0), (0.46, 0.37, 1.2), C_, "z-"); phone(m, -0.24, 0.12, 0.74, pick(BLACK, RED, CREAM)); sheet(m, 0.15, -0.05, 0.74); [m.upright([(-0.35 + i * 0.25, 0.9), (-0.2 + i * 0.25, 0.9), (-0.2 + i * 0.25, 1.08), (-0.35 + i * 0.25, 1.08)], 0.328, pick(PAPER, "paint#e8d24a@0.05"), -1) for i in range(3)]
for y in (5.0, 7.2):
    for x in (-47.0, -45.95, -44.9, -43.85, -42.8): stand(put(x, y), 2, 1.02, 0.75, callbooth, back=False, gap=-0.01, must=False) and seat(x, y - 0.7, 2, math.pi, "canvas#2f3438@0.15")
def results(G, k):
    """What people said, week by week, in tape on the wall. The last bar has no top."""
    m = loose(G, k); m.box((-1.5, 0, 0.95), (1.5, 0.02, 2.4), WHITE, "y-"); [flat(m, 1.3 - i * 0.38 - 0.13, 1.3 - i * 0.38 + 0.13, 1.05, 1.05 + v, c, 0.024) for i, (v, c) in enumerate(((0.25, NAVY), (0.32, NAVY), (0.3, NAVY), (0.45, OCHRE), (0.62, OCHRE), (0.95, RED), (1.35, RED)))]; m.text("AFRAID OF THE NIGHT?", (0.35, 0.024, 2.2), 0.1, BLACK, 0.002, right=(-1, 0, 0), fit=2.0)
item("results", 3.1, 0, results); r.fill({"e": ["results", "files2"], "w": ["county", "files2"], "s": ["map", "bins"], "n": ["low:radiator", "none"]}); r.lamps(2, 2, "panel", C2, 1400, 9)
# The crisis room: no window, a table with the county on it, and clocks for places that do not answer.
r = Room(2, "crisis", -40.2, 1.6, -28.2, 16.8, "paint#39434a@0.12", "paint#22292e@0.15", "carpet#2f3438@0.25", "ceilingTile#6a6c6a@0.2", BLACK, RED)
def wargame(m, w, d, z): relief(m, w, d, z); [m.box((x - 0.05, y - 0.05, z + 0.12), (x + 0.05, y + 0.05, z + 0.2), c, "z-") for x, y, c in ((1.2, -0.7, RED), (1.4, -0.4, RED), (1.6, 0.1, RED), (1.3, 0.3, RED), (0.9, 0.6, NAVY), (0.7, -0.2, NAVY), (0.6, 0.2, NAVY))]; m.beam((0.4, -1.1, z + 0.2), (1.5, 0.3, z + 0.22), 0.02, 0.02, OAK); m.box((1.3, 0.28, z + 0.18), (1.7, 0.32, z + 0.26), OAK)
stand(put(-34.2, 9.4), 2, 4.2, 2.4, table, 4.2, 2.4, 0.85, WALNUT, WALNUT, wargame, back=False, name="war table")
for x in (-37.6, -35.4, -33.2, -31.0): stand(put(x, 13.2), 2, 1.7, 0.8, desk, 1.65, "paint#6a6f70@0.1", "paint#33383a@0.2", "pc", back=False, must=False)
def wallscreens(G, k): m = loose(G, k); [(m.box((x - 0.85, 0, 1.35), (x + 0.85, 0.07, 2.4), BLACK, "y-"), flat(m, x - 0.8, x + 0.8, 1.4, 2.35, c, 0.073)) for x, c in ((-1.8, "paint#1d3a4a@0!0.35"), (0, "paint#14202a@0!0.1"), (1.8, "paint#4a1d1d@0!0.35"))]; m.text("NO SIGNAL", (0, 0.075, 1.82), 0.14, "paint#a9c4c9@0!0.6", 0.002, right=(-1, 0, 0), fit=1.6); [m.beam((1.8 + 0.7 - i * 0.2, 0.076, 1.5 + v), (1.8 + 0.5 - i * 0.2, 0.076, 1.5 + w), 0.02, 0.004, "paint#ff6a4a@0!0.8", up=(0, 1, 0), caps=False) for i, (v, w) in enumerate(((0.1, 0.14), (0.14, 0.12), (0.12, 0.3), (0.3, 0.42), (0.42, 0.7), (0.7, 0.74), (0.74, 0.76)))]
def zones(G, k):
    for i, n in enumerate(("HERE", "CAPITAL", "COAST", "ABROAD")): q = turn(G, 1.35 - i * 0.9); clock(q, k, 2.25, 0.2); loose(q, k).text(n, (0, 0.012, 1.86), 0.09, CREAM, 0.003, right=(-1, 0, 0), fit=0.8)
item("screens", 5.5, 0, wallscreens); item("zones", 3.7, 0, zones); r.fill({"n": ["screens", "files2"], "s": ["zones", "red"], "w": ["county", "rack", "map"], "e": ["files2", "county", "cork"]}); [lamp(x, 9.4, 2, BLACK, C2, 600, 5, True, 1.4) for x in (-35.6, -32.8)]; [lamp(x, y, 2, "panel", C2, 700, 7, True) for x, y in ((-38.2, 4.0), (-30.0, 4.0), (-37.5, 14.4), (-31.0, 14.4))]
# Student government: half office, half living room.
r = Room(2, "students", -28.2, 1.6, -16.2, 11.6, "paint#e4d9bd@0.1", "paint#7f2a2b@0.12", "carpet#8a7a5a@0.25", GRID_, None, BRASS); rug(-26.6, 3.6, -22.4, 7.0, 2, "carpet#7a2e30@0.2", "carpet#c9b483@0.2"); stand(put(-24.6, 3.4), 2, 1.95, 0.9, couch, 1.9, "canvas#7a2e30@0.15", back=True, must=False); stand(put(-24.6, 5.4), 2, 1.2, 0.6, table, 1.2, 0.6, 0.42, OAK, IRON, lambda m, w, d, z: (mug(m, 0.3, 0, z), mug(m, -0.2, 0.1, z), m.box((-0.5, -0.2, z), (-0.1, 0.15, z + 0.04), "paint#c9b48a@0.1", "z-")), back=False); [stand(put(x, 6.8, math.pi + a), 2, 0.85, 0.85, armchair, back=False, must=False) for x, a in ((-25.6, 0.3), (-23.7, -0.3))]
def buttonpress(m, w, d, z): m.box((-0.15, -0.12, z), (0.15, 0.12, z + 0.08), "paint#a3292b@0.1", "z-"); m.beam((0, 0, z + 0.08), (0, 0, z + 0.35), 0.05, 0.05, CHROME); m.beam((0, 0, z + 0.33), (0.35, 0, z + 0.5), 0.04, 0.04, CHROME); [m.lathe([(0.03, 0), (0, 0.01)], (rnd.uniform(-0.9, 0.9), rnd.uniform(-0.3, 0.3), z), pick(RED, NAVY, OCHRE, WHITE), 6) for _ in range(18)]
stand(put(-18.9, 5.2), 2, 2.2, 0.9, table, 2.2, 0.9, 0.78, PINE, IRON, buttonpress, back=False); stand(put(-19.0, 8.0, math.pi), 2, 1.6, 0.8, desk, 1.5, back=False); r.fill({"w": ["placards", "cork"], "e": ["buttons", "placards", "flag"], "s": ["vending", "cork2", "lockers", "coats"], "n": ["low:lowbooks", "none"]}); r.lamps(3, 2, "panel", C2, 1400, 9)
r = Room(2, "debate", -10.6, 1.6, -2.3, 11.6, "paint#c4ccd2@0.1", "planks#5f4129@0.15", WOOD, GRID_, WALNUT, BRASS); [stand(put(x, 8.2, math.pi + a), 2, 0.7, 0.6, lectern, WALNUT, t, back=False, must=False) for x, a, t in ((-8.4, 0.3, "FOR"), (-4.6, -0.3, "AGAINST"))]; [seat(x, y, 2, math.pi, "canvas#334a66@0.15") for y in (3.2, 4.3) for x in (-8.6, -7.8, -7.0, -6.2, -5.4)]; r.fill({"w": ["trophies", "frames"], "e": ["trophies", "clock", "frames"], "n": ["low:none", "none"], "s": ["cork", "none"]}); r.lamps(2, 2, "globe", C2, 1300, 8, None, 0.8)
# Philosophy: one table, and a card on it. The quietest room of the house.
r = Room(2, "philosophy", 3.3, 1.6, 10.5, 11.6, "paint#e9e6de@0.06", None, "woodFloor#c0a27a@0.15", GRID_, "paint#d2cec2@0.1")
def nottable(m, w, d, z): m.face([(-0.1, 0.02, z), (0.1, 0.02, z), (0.1, 0, z + 0.12), (-0.1, 0, z + 0.12)], WHITE, (0, 1, 0.2)); m.face([(-0.1, -0.02, z), (0.1, -0.02, z), (0.1, 0, z + 0.12), (-0.1, 0, z + 0.12)], WHITE, (0, -1, 0.2)); m.box((-0.3, -0.3, z), (0.3, 0.3, z + 0.002), "canvas#33506a@0.05", "z-")
stand(put(6.9, 6.0), 2, 1.1, 1.1, table, 1.1, 1.1, 0.75, OAK, OAK, nottable, back=False); seat(6.9, 4.9, 2, math.pi, "planks#94683c@0.1")
def question(G, k): loose(G, k).text("IS THIS A TABLE?", (0, 0.012, 1.7), 0.2, "paint#3a3630@0.05", 0.004, right=(-1, 0, 0), fit=3.2)
item("question", 3.4, 0, question); r.fill({"s": ["none"], "e": ["question"], "w": ["books2"], "n": ["low:none"]}); lamp(6.9, 6.0, 2, WHITE, C2, 1300, 8, True, 1.4)
r = Room(2, "radio", 10.5, 1.6, 18.5, 11.6, "canvas#4b4a58@0.15", "canvas#33323d@0.15", "carpet#2f2d38@0.25", "ceilingTile#8a8880@0.2", BLACK, RED, 1.5)
def studio(m, w, d, z):
    for x in (-0.8, 0.0, 0.8): m.beam((x, 0.3, z), (x, 0.1, z + 0.4), 0.02, 0.02, BLACK); m.tube((x, 0.12, z + 0.38), (x, -0.02, z + 0.36), 0.035, "paint#33363a@0.1", 7); m.beam((x + 0.25, -0.2, z + 0.03), (x + 0.4, -0.1, z + 0.03), 0.12, 0.05, BLACK)
    m.box((-0.45, -0.45, z), (0.45, -0.12, z + 0.07), "paint#2a2d30@0.1", "z-"); [m.box((-0.4 + i * 0.09, -0.4 + (i * 5 % 4) * 0.05, z + 0.07), (-0.37 + i * 0.09, -0.36 + (i * 5 % 4) * 0.05, z + 0.09), pick(RED, CHROME, OCHRE), "z-") for i in range(9)]
def foam(G, k): m = loose(G, k); [m.face([(x, 0.01, z), (x + 0.3, 0.01, z), (x + 0.15, 0.08, z + 0.15)], c, (0, 1, -0.5)) or m.face([(x, 0.01, z + 0.3), (x + 0.3, 0.01, z + 0.3), (x + 0.15, 0.08, z + 0.15)], c, (0, 1, 0.5)) or m.face([(x, 0.01, z), (x, 0.01, z + 0.3), (x + 0.15, 0.08, z + 0.15)], c, (-1, 1, 0)) or m.face([(x + 0.3, 0.01, z), (x + 0.3, 0.01, z + 0.3), (x + 0.15, 0.08, z + 0.15)], c, (1, 1, 0)) for i in range(6) for j in range(4) for x, z, c in ((-0.9 + i * 0.3, 1.1 + j * 0.3, ("paint#3a3946@0.1", "paint#6b2c30@0.1")[(i + j) % 2]),)]
item("foam", 1.9, 0, foam); item("onair", 1.0, 0, lambda G, k: (lambda m: (m.box((-0.45, 0, 2.2), (0.45, 0.1, 2.5), BLACK, "y-"), flat(m, -0.42, 0.42, 2.23, 2.47, "paint#8c1f1f@0!0.5", 0.102), m.text("ON AIR", (0, 0.104, 2.28), 0.15, WHITE, 0.002, right=(-1, 0, 0), fit=0.8)))(loose(G, k)))
stand(put(14.4, 6.4), 2, 2.4, 1.2, table, 2.4, 1.2, 0.76, "planks#3f2a1d@0.1", IRON, studio, back=False); [seat(14.4 + dx, 7.5, 2, 0, "canvas#2f3438@0.15", arms=True, back=1.05) for dx in (-0.8, 0, 0.8)]; seat(14.4, 5.2, 2, math.pi, "canvas#2f3438@0.15", arms=True); r.fill({"w": ["foam", "rack"], "e": ["foam", "couch", "foam"], "s": ["onair", "foam", "foam"], "n": ["low:none", "none"]}); lamp(14.4, 6.4, 2, BLACK, C2, 700, 5, True, 1.2); r.lamps(2, 2, "panel", C2, 700, 7)
r = Room(2, "carrels", -57.9, -9.4, -49.1, -1.2, "paint#cfd6d2@0.1", BLUE_, "carpet#56606a@0.25", GRID_, None, BRASS); [stand(put(x, y, a), 2, 1.5, 0.8, desk, 1.45, OAK, WALNUT, q, back=False, must=False) for x, y, a, q in ((-55.6, -6.8, 0.0, "scholar"), (-52.6, -6.8, 0.0, "pc"))]; r.fill({"w": ["none"], "s": ["books2", "map", "files2"], "n": ["frames", "couch"], "e": ["books"]}); r.lamps(2, 1, "shade", C2, 1300, 8, lambda i, j: True, 0.9)
# Moot court.
r = Room(2, "court", -49.1, -23.2, -38.5, -1.2, "paint#c9c2ae@0.1", "planks#5f4129@0.15", "carpet#4a3a30@0.25", GRID_, WALNUT, BRASS, 1.6); xm = -43.8
block_("dais", xm - 4.0, -23.1, xm + 4.0, -20.6, 0, 0.3, 2, WALNUT, "carpet#6b2c30@0.2")
def judges(G, k): m = solid(G, "judges desk", 4.4, 0.8, 1.15, k, z=0.3, supports=STEP[-1]); m.box((-2.2, -0.4, 0), (2.2, 0.4, 1.1), WALNUT, "z-"); m.box((-2.25, -0.45, 1.1), (2.25, 0.45, 1.15), OAK); [m.box((-2.1 + i * 0.86, 0.4, 0.15), (-1.36 + i * 0.86, 0.42, 0.95), OAK, "y-") for i in range(5)]; m.lathe([(0.05, 0), (0.05, 0.03), (0, 0.03)], (0.5, 0.1, 1.15), OAK, 6); m.beam((0.5, 0.1, 1.2), (0.75, 0.0, 1.22), 0.02, 0.02, OAK); m.beam((0.44, 0.1, 1.22), (0.56, 0.1, 1.22), 0.06, 0.06, OAK); [sheet(m, x, 0, 1.15) for x in (-1.3, 0.1, 1.4)]; pile(m, -0.6, 0.05, 1.15, 4)
judges(put(xm, -21.3), 2); [chair(floor_(xm + dx, -22.4, 2), 0, 0, 0.3, math.pi, "canvas#3a1f1c@0.1", WALNUT, 1.25, True) for dx in (-1.3, 0, 1.3)]; poles(put(xm - 3.4, -22.3), 2, ((NAVY, RED), (RED, CREAM))); q = floor_(xm + 2.9, -20.0, 2)
def witness(G, k): m = solid(G, "witness desk", 1.1, 1.0, 1.0, k); m.box((-0.55, 0.44, 0), (0.55, 0.5, 1.0), WALNUT, "z-"); [m.box((x, -0.5, 0), (x + 0.06, 0.44, 1.0), WALNUT, "z-") for x in (-0.55, 0.49)]; chair(m, 0, -0.1, 0, math.pi, "canvas#3a1f1c@0.1", WALNUT); m.beam((0, 0.42, 1.0), (0, 0.3, 1.25), 0.015, 0.015, BLACK)
stand(put(xm + 3.2, -19.4, 0.3), 2, 1.1, 1.0, witness, back=False)
for i, y in enumerate((-18.7, -14.3)): pass
for i, x in enumerate((-48.5, -47.6)): block_("jury riser", x - 0.45, -18.8, x + 0.45, -13.4, 0, 0.36 - 0.18 * i, 2, WALNUT, "carpet#6b2c30@0.2"); [chair(floor_(x, -18.3 + j * 0.88, 2), 0, 0, 0.36 - 0.18 * i, R9, "canvas#7a2e30@0.15", WALNUT, 0.95, True) for j in range(6)]
def low_rail(x0, y0, x1, y1, k): c = ((x0 + x1) / 2, (y0 + y1) / 2); G = put(*c, math.atan2(y1 - y0, x1 - x0)); l = math.dist((x0, y0), (x1, y1)); m = solid(G, "bar", l, 0.1, 0.9, k, "woodPost", "rail"); m.box((-l / 2, -0.05, 0.84), (l / 2, 0.05, 0.9), WALNUT); m.box((-l / 2, -0.03, 0), (l / 2, 0.03, 0.12), WALNUT, "z-"); [m.box((-l / 2 + l * (i + 0.5) / n - 0.025, -0.025, 0.12), (-l / 2 + l * (i + 0.5) / n + 0.025, 0.025, 0.84), OAK, "z- z+") for n in (max(3, round(l / 0.28)),) for i in range(n)]
low_rail(-46.95, -18.8, -46.95, -13.4, 2)
for x in (xm - 1.4, xm + 1.9): stand(put(x, -16.4, math.pi), 2, 2.2, 0.9, table, 2.1, 0.85, 0.76, WALNUT, WALNUT, lambda m, w, d, z: (pile(m, -0.7, 0, z, 4), [sheet(m, x_, 0.1, z) for x_ in (-0.2, 0.2, 0.6)], mug(m, 0.9, -0.2, z)), back=False); [seat(x + dx, -15.5, 2, 0, "canvas#3a1f1c@0.1", arms=True) for dx in (-0.5, 0.5)]
low_rail(-46.6, -12.7, xm - 0.8, -12.7, 2); low_rail(xm + 0.8, -12.7, -38.8, -12.7, 2)
def pew(G, k, w=3.6, mat=WALNUT): m = solid(G, "pew bench", w, 0.55, 0.92, k, "woodPost"); m.box((-w / 2, -0.25, 0.4), (w / 2, 0.2, 0.45), mat); m.box((-w / 2, 0.2, 0.1), (w / 2, 0.26, 0.92), mat, "z-"); [m.box((x, -0.25, 0), (x + 0.05, 0.2, 0.62), mat, "z-") for x in (-w / 2, w / 2 - 0.05)]
for y in (-9.4, -8.2, -7.0, -5.8): [stand(put(x, y), 2, 3.4, 0.55, pew, 3.4, back=False, must=False) for x in (xm - 2.6, xm + 2.6)]
r.fill({"w": ["frames", "none"], "e": ["frames", "bigpicture", "books2"], "n": ["frames", "clock"], "s": [words("seal", 1.4, 0, lambda G, k: (lambda m: (m.face([(0.6 * math.cos(a), 0.03, 2.6 + 0.6 * math.sin(a)) for a in [i * 0.449 for i in range(14)]], BRASS, (0, 1, 0)), m.face([(0.48 * math.cos(a), 0.034, 2.6 + 0.48 * math.sin(a)) for a in [i * 0.449 for i in range(14)]], NAVY, (0, 1, 0)), [m.beam((-0.3 * math.cos(t), 0.04, 2.6 - 0.3 * math.sin(t)), (0.3 * math.cos(t), 0.04, 2.6 + 0.3 * math.sin(t)), 0.06, 0.01, CREAM, up=(0, 1, 0)) for t in (0, 1.05, 2.1)]))(loose(G, k))), "low:none"]}); r.lamps(2, 4, "globe", C2, 1300, 8, None, 0.8)
# The archive of elections.
r = Room(2, "ballots", -38.5, -23.2, -28.5, -1.2, "paint#cbbf9f@0.12", "paint#5b5f4a@0.15", SLAB_, GRID_)
def lever(G, k):
    """A voting machine with levers and a curtain, the size of a wardrobe."""
    m = solid(turn(G, 0, 0.42), "machine cabinet", 1.5, 0.8, 2.0, k, "metalSheet"); M_ = "paint#5f7a70@0.25"; m.box((-0.75, -0.4, 0.5), (0.75, -0.1, 1.9), M_, "z-"); [m.beam((x, -0.25, 0), (x, -0.25, 0.5), 0.06, 0.06, IRON) for x in (-0.65, 0.65)]; flat(m, -0.68, 0.68, 0.7, 1.75, CREAM, -0.098); [m.quad((-0.612 + i * 0.12, -0.09, 0.86 + j * 0.2), (-0.588 + i * 0.12, -0.09, 0.86 + j * 0.2), (-0.588 + i * 0.12, -0.04, 0.8 + j * 0.2 + (0.09 if rnd.random() < 0.2 else 0)), (-0.612 + i * 0.12, -0.04, 0.8 + j * 0.2), BLACK, (0, 0.6, 0.8)) for i in range(11) for j in range(4)]; [flat(m, -0.66, 0.66, 0.92 + j * 0.2, 0.935 + j * 0.2, RED if j % 2 else NAVY, -0.096) for j in range(4)]; m.beam((-0.75, 0.38, 1.95), (0.75, 0.38, 1.95), 0.03, 0.03, CHROME); [m.box((-0.74 + i * 0.09, 0.36 + 0.02 * (i % 2), 0.6), (-0.65 + i * 0.09, 0.38 + 0.02 * (i % 2), 1.94), "canvas#3f5a45@0.15", "z- z+ x- x+") for i in range(6)]
item("lever", 1.6, 0.88, lever); r.fill({"w": ["lever", "lever", "lever", "boxes", "frames"], "e": ["boxes", "buttons", "boxes", "county"], "n": ["placards", "none"], "s": ["low:lowbooks", "none"]})
for y in (-5.6, -17.4):
    for a in (0, math.pi): [stand(put(x, y, a), 2, 1.85, 0.5, rack, 1.85, 0.48, 2.0, boxes, "steel#7f8587@0.2", 3, back=True, gap=-0.03, must=False) for x in (-34.6, -32.6)]
def countingtable(m, w, d, z): [m.box((x - 0.12, y - 0.16, z), (x + 0.12, y + 0.16, z + h_), PAPER, "z-") for x, y, h_ in ((-1.0, 0, 0.3), (-0.6, 0.1, 0.22), (-0.2, 0, 0.12), (0.5, 0, 0.05))]; ballotbox(m, 1.0, 0, z, "planks#6b4a2e@0.2", "OPEN"); [sheet(m, rnd.uniform(0.1, 0.8), rnd.uniform(-0.3, 0.3), z) for _ in range(6)]
stand(put(-33.5, -9.0), 2, 2.9, 1.0, table, 2.8, 1.0, 0.76, OAK, IRON, countingtable, back=False); [seat(-33.5 + dx, -8.1, 2, 0, "planks#94683c@0.2") for dx in (-0.8, 0.8)]; r.lamps(2, 5, "tube", C2, 1300, 8, None, 0.8, w=0.2, d=1.4)
r = Room(2, "seminar", -28.5, -23.2, -18.4, -1.2, "paint#d6ded9@0.1", BLUE_, "carpet#46525e@0.25", GRID_, None, BRASS)
for i in range(12): a = 2 * math.pi * (i + 0.5) / 12; x, y = -23.4 + 2.6 * math.cos(a), -16.4 + 2.6 * math.sin(a); stand(put(x, y, a + R9), 2, 1.25, 0.6, table, 1.25, 0.6, 0.74, OAK, IRON, lambda m, w, d, z: (sheet(m, 0.1, 0, z), m.box((-0.45, 0.2, z), (-0.15, 0.23, z + 0.09), WHITE, "z-")), back=False, gap=-0.2, must=False); seat(-23.4 + 3.4 * math.cos(a), -16.4 + 3.4 * math.sin(a), 2, a - R9, "canvas#334a66@0.15")
item("motions", 3.2, 0, lambda G, k: board(G, k, 3.1, ("1 FOOD   2 WATER", "3 THE GATE", "4 WHO LEADS"))); globe(floor_(-23.4, -16.4, 2), 0, 0, 0, 0.42); r.fill({"w": ["motions", "books2", "world"], "e": ["map", "flag", "books2", "files2"], "n": ["couch", "none"], "s": ["low:radiator", "none"]}); [stand(put(x, -5.4), 2, 1.3, 0.8, table, 1.25, 0.75, 0.74, OAK, IRON, back=False, must=False) for x in (-26.4, -21.0)]; r.lamps(2, 5, "panel", C2, 1400, 9)
# ---- Parliament: two sides, a gangway, a table with the mace, and a vote that stopped at a tie.
r = Room(2, "parliament", -18.4, -25.6, -8.0, -1.2, "paint#cfc4a6@0.1", "planks#5f4129@0.12", "carpet#3f5a45@0.2", GRID_, WALNUT, BRASS, 2.3); LEATHER = ("canvas#7a2e30@0.08", "canvas#33506a@0.08"); xm = -13.2
def bench(x, y0, y1, z, face, mat):
    y0, y1 = min(y0, y1), max(y0, y1); l = y1 - y0; G = put(x, (y0 + y1) / 2, R9 if face < 0 else -R9); m = solid(G, "members bench", l - 0.02, 0.62, 0.95, 2, "woodPost", z=z, **({"supports": STEP[-1]} if z else {})); H = l / 2 - 0.01; m.box((-H, -0.1, 0.05), (H, 0.3, 0.42), mat, "z-"); m.box((-H, -0.26, 0.05), (H, -0.1, 0.9), mat, "z-"); m.box((-H, -0.31, 0), (H, -0.26, 0.95), WALNUT, "z-"); [m.box((o * H - (0.05 if o > 0 else 0), -0.31, 0), (o * H + (0 if o > 0 else 0.05), 0.31, 0.64), WALNUT, "z-") for o in (-1, 1)]
    for i in range(1, round(l / 0.62)): u = -H + 2 * H * i / round(l / 0.62); m.upright([(u - 0.006, 0.44), (u + 0.006, 0.44), (u + 0.006, 0.88), (u - 0.006, 0.88)], -0.097, "paint#2a1512@0.1")
    [sheet(m, rnd.uniform(-H + 0.2, H - 0.2), 0.12, 0.42) for _ in range(2)]
for o, mat in ((-1, LEATHER[0]), (1, LEATHER[1])):
    for y0, y1 in ((-10.2, -3.8), (-20.0, -12.3)):
        n = 2
        for i in range(n):
            a, c = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
            for t in range(3):
                x = xm + o * (1.75 + t * 1.18)
                if t: block_("tier", min(x - o * 0.55, x + o * 0.63), a, max(x - o * 0.55, x + o * 0.63), c, 0, 0.28 * t, 2, WALNUT, "carpet#3f5a45@0.2")
                bench(x + o * 0.12, a, c, 0.28 * t, -o, mat); take([(xm + o * 1.5, a), (xm + o * 5.1, a), (xm + o * 5.1, c), (xm + o * 1.5, c)], 2)
for o in (-1, 1): m = floor_(xm, -11.2, 2); [m.box((o * 1.02 - 0.03, y0, 0.002), (o * 1.02 + 0.03, y1, 0.006), RED, "z-") for y0, y1 in ((1.0, 7.4), (-8.8, -1.1))]
def mace(m, w, d, z):
    m.box((-0.4, -0.95, z), (0.4, 0.95, z + 0.01), "canvas#7a2e30@0.05", "z-"); [m.box((-0.12, y - 0.03, z + 0.01), (0.12, y + 0.03, z + 0.12), WALNUT) for y in (-0.55, 0.55)]; m.tube((0, -0.95, z + 0.15), (0, 0.7, z + 0.15), 0.028, BRASS, 7); m.tube((0, 0.66, z + 0.15), (0, 1.0, z + 0.15), 0.05, BRASS, 8, 0.12); [m.lathe([(0.045, 0), (0.045, 0.02)], (0, y, z + 0.13), BRASS, 7) for y in (-0.6, 0.0)]; [m.box((o * 0.52 - 0.1, y - 0.15, z), (o * 0.52 + 0.1, y + 0.15, z + 0.2), WALNUT, "z-") for o, y in ((-1, 0.6), (1, 0.6))]; [sheet(m, o * 0.45, y, z) for o in (-1, 1) for y in (-0.9, -0.3)]
stand(put(xm, -17.4, math.pi), 2, 1.3, 2.6, table, 1.3, 2.6, 0.8, WALNUT, WALNUT, mace, back=False)
block_("speaker dais", xm - 1.4, -22.9, xm + 1.4, -20.4, 0, 0.3, 2, WALNUT, "carpet#6b2c30@0.2")
def throne(G, k): m = solid(G, "speaker seat", 1.3, 1.0, 2.9, k, "woodPost", z=0.3, supports=STEP[-1]); m.box((-0.65, -0.5, 0), (0.65, -0.4, 2.6), WALNUT, "z-"); [m.box((x, -0.4, 0), (x + 0.1, 0.45, 1.0), WALNUT, "z-") for x in (-0.65, 0.55)]; [m.beam((x, 0.38, 1.0), (x, 0.38, 2.45), 0.07, 0.07, WALNUT) for x in (-0.6, 0.6)]; m.box((-0.72, -0.5, 2.45), (0.72, 0.5, 2.6), WALNUT); m.face([(-0.72, 0.5, 2.6), (0.72, 0.5, 2.6), (0, 0.5, 2.95)], WALNUT, (0, 1, 0)); [m.face([(o * 0.72, 0.5, 2.6), (o * 0.72, -0.5, 2.6), (0, -0.5, 2.95), (0, 0.5, 2.95)], WALNUT, (o, 0, 1)) for o in (-1, 1)]; m.box((-0.55, -0.4, 0.42), (0.55, 0.35, 0.55), "canvas#3f5a45@0.05"); m.box((-0.5, -0.4, 0.6), (0.5, -0.34, 1.7), "canvas#3f5a45@0.05", "y-"); m.text("ORDER", (0, 0.5, 2.48), 0.09, BRASS, 0.004, right=(-1, 0, 0), fit=1.2)
throne(put(xm, -22.0), 2)
def tally(G, k):
    m = loose(G, k); m.box((-1.9, 0, 1.35), (1.9, 0.07, 3.1), BLACK, "y-"); q = lambda t, x, z, h_, c, w: m.text(t, (x, 0.073, z), h_, c, 0.003, right=(-1, 0, 0), fit=w); q("MOTION 9 - OPEN THE GATE", 0, 2.75, 0.17, CREAM, 3.6); G_ = "paint#ffc24a@0!0.8"
    for x, t in ((0.95, "AYES"), (-0.95, "NOES")): q(t, x, 2.4, 0.16, CREAM, 1.5); q("31", x, 1.75, 0.5, G_, 1.5)
    q("CASTING VOTE", 0.45, 1.46, 0.13, CREAM, 2.0); m.box((-1.35, 0.073, 1.42), (-0.65, 0.08, 1.62), "paint#3a2a14@0!0.1", "y-")
item("tally", 4.0, 0, tally); r.fill({"n": ["tally", "none"], "w": ["none"], "e": ["none"], "s": ["low:none"]})
for o, t, c in ((-1, "STAY", RED), (1, "GO", NAVY)): [banner(put(xm + o * 5.08, y, -R9 if o < 0 else R9), 2, (t,) if i == 0 else (), 0.9, 1.4, 3.7, c, CREAM) for i, y in enumerate((-16.0, -7.0))]
for x in (xm - 2.6, xm + 2.6): [lamp(x, y, 2, "globe", C2, 1200, 8, True, 0.9) for y in (-4.6, -11.2, -17.8)]; 
lamp(xm, -23.8, 2, "globe", C2, 700, 6, True, 0.9)
# The press behind it: typewriters, cameras, a wall of front pages.
r = Room(2, "press", -8.0, -25.6, 1.4, -1.2, "paint#d9d3c0@0.1", BLUE_, "tileFloor#9a988c@0.25", GRID_, None, BRASS)
def typewriter(m, x, y, z): m.box((x - 0.17, y - 0.16, z), (x + 0.17, y + 0.14, z + 0.1), BLACK, "z-"); m.tube((x - 0.2, y + 0.1, z + 0.14), (x + 0.2, y + 0.1, z + 0.14), 0.03, BLACK, 6); m.face([(x - 0.11, y + 0.1, z + 0.15), (x + 0.11, y + 0.1, z + 0.15), (x + 0.11, y + 0.16, z + 0.36), (x - 0.11, y + 0.16, z + 0.36)], PAPER, (0, -1, 0.2)); [top_(m, x - 0.14, y - 0.15 + j * 0.05, x + 0.14, y - 0.12 + j * 0.05, z + 0.103 + j * 0.004, CREAM) for j in range(3)]
for y in (-4.6, -7.4, -16.0, -19.4):
    for x in (-5.8, -3.3, -0.8): stand(put(x, y), 2, 1.5, 0.75, table, 1.45, 0.75, 0.75, OAK, IRON, lambda m, w, d, z: (typewriter(m, 0, 0, z), pile(m, 0.55, 0.1, z, 2) if rnd.random() < 0.5 else phone(m, 0.52, 0.1, z), sheet(m, -0.5, 0, z)), back=False, must=False) and seat(x, y - 0.75, 2, math.pi, "canvas#4a4640@0.15")
def camera(G, k): m = loose(G, k, 0); [m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), 0), (0, 0, 1.4), 0.03, 0.03, BLACK) for a in (0.5, 2.6, 4.7)]; m.box((-0.12, -0.28, 1.42), (0.12, 0.2, 1.72), "paint#3a3f42@0.15"); m.tube((0, -0.45, 1.58), (0, -0.28, 1.58), 0.07, BLACK, 8, 0.05); m.box((0.12, 0.0, 1.55), (0.16, 0.15, 1.68), "paint#9fc4d6@0!0.2")
[camera(put(x, -10.0, a), 2) for x, a in ((-5.4, 1.2), (-1.6, 2.2))]
def front(G, k): m = loose(G, k); [(flat(m, x - 0.26, x + 0.26, z, z + 0.7, PAPER, 0.01 + 0.004 * (i % 2)), flat(m, x - 0.22, x + 0.22, z + 0.3, z + 0.48, "paint#5a5852@0.1", 0.018), m.text(t, (x, 0.018, z + 0.55), 0.085, BLACK, 0.002, right=(-1, 0, 0), fit=0.5), [flat(m, x - 0.22, x + 0.18, z + 0.06 + j * 0.05, z + 0.075 + j * 0.05, "paint#8a867c@0.1", 0.018) for j in range(4)]) for i, (x, z, t) in enumerate(((0.9, 1.75, "FLU"), (0.3, 1.8, "NO SCHOOL"), (-0.3, 1.72, "NO ROADS"), (-0.9, 1.8, "STAY IN"), (0.0, 0.95, "DARK")))]
item("front", 2.6, 0, front); r.fill({"w": ["front", "rack", "cork2", "coats"], "e": ["front", "files2", "frames", "files2"], "n": ["clock", "vending"], "s": ["low:radiator", "none"]}); r.lamps(2, 5, "tube", C2, 1300, 8, None, 0.8, w=1.4, d=0.2)
r = Room(2, "numbers", 1.4, -25.6, 10.0, -1.2, "paint#cdd8d8@0.1", "paint#56707a@0.15", "carpet#3f4a54@0.25", GRID_, None, CREAM)
for y in (-20.6, -17.4, -8.0, -4.8): stand(put(5.7, y), 2, 5.2, 0.8, table, 5.2, 0.8, 0.74, "paint#c9c9c0@0.1", IRON, lambda m, w, d, z: [(screen(In(m, Frame(x, 0.1, math.pi), z), 0, 0, 0, 0.5, rnd.random() < 0.12), keys(m, x, -0.2, z), m.box((x + 0.3, 0.0, z), (x + 0.46, 0.35, z + 0.36), "paint#33383a@0.1", "z-")) for x in (-2.0, -1.0, 0.0, 1.0, 2.0)], back=False); [seat(5.7 + dx, y - 0.75, 2, math.pi, "canvas#2f3438@0.15") for dx in (-2, -1, 0, 1, 2)]
r.fill({"w": ["county", "files2", "world"], "e": ["screen", "rack", "books"], "n": ["board2", "none"], "s": ["low:none", "none"]}); r.lamps(2, 5, "panel", C2, 1400, 9)
r = Room(2, "newspapers", 10.0, -25.6, 18.5, -1.2, "paint#c4b58f@0.1", "planks#5f4129@0.15", "carpet#7a2e30@0.2", GRID_, WALNUT, BRASS); rug(11.4, -20.6, 17.0, -15.0, 2, "carpet#26364f@0.15", "carpet#c9b483@0.15")
def sticks(G, k): m = solid(turn(G, 0, 0.3), "paper rack", 1.6, 0.5, 1.4, k, "woodPost"); [m.beam((x, 0, 0), (x, -0.15, 1.4), 0.05, 0.05, WALNUT) for x in (-0.78, 0.78)]; [(m.beam((-0.75, 0.18 - j * 0.1, 0.45 + j * 0.27), (0.75, 0.18 - j * 0.1, 0.45 + j * 0.27), 0.03, 0.03, OAK), m.face([(-0.68, 0.2 - j * 0.1, 0.44 + j * 0.27), (0.62, 0.2 - j * 0.1, 0.44 + j * 0.27), (0.62, 0.23 - j * 0.1, 0.12 + j * 0.27), (-0.68, 0.23 - j * 0.1, 0.12 + j * 0.27)], pick(PAPER, "paint#dcd6c4@0.1", "paint#e2cfa6@0.1"), (0, 1, 0))) for j in range(4)]
item("sticks", 1.7, 0.6, sticks); [stand(put(x, y, a), 2, 0.86, 0.86, armchair, c, back=False, must=False) for x, y, a, c in ((12.2, -18.9, -2.2, "canvas#6b3a2e@0.15"), (16.2, -18.9, 2.2, "canvas#3f5a45@0.15"), (12.2, -16.2, -0.9, "canvas#3f5a45@0.15"), (16.2, -16.2, 0.9, "canvas#6b3a2e@0.15"))]; stand(put(14.2, -17.6), 2, 1.1, 1.1, table, 1.1, 1.1, 0.45, WALNUT, WALNUT, lambda m, w, d, z: (pile(m, 0.2, 0.1, z, 2), mug(m, -0.3, 0.2, z), sheet(m, -0.1, -0.2, z, 0.4, 0.55)), back=False)
stand(put(14.2, -7.2), 2, 3.4, 1.1, table, 3.4, 1.1, 0.76, WALNUT, WALNUT, lambda m, w, d, z: ([desklamp(m, x, 0, z, True) for x in (-1.0, 1.0)], [sheet(m, x, y_, z, 0.4, 0.55) for x, y_ in ((-1.3, 0.25), (-0.4, -0.2), (0.5, 0.2), (1.35, -0.2))]), back=False); [seat(14.2 + dx, -7.2 + e * 0.9, 2, 0 if e > 0 else math.pi, "canvas#6b3a2e@0.15", arms=True) for dx in (-1.1, 0, 1.1) for e in (-1, 1)]; r.fill({"w": ["sticks", "tallbooks", "sticks", "frames"], "e": ["none"], "n": ["sideboard", "none"], "s": ["low:none", "none"]}); r.lamps(2, 5, "shade", C2, 1200, 8, None, 1.0)
item("flags", 1.3, 0, flag_); H2.fill({"n": ["frames", "buttons", "settle", "flag", "cork", "lockers", "fountain", "red", "frames2", "settle", "case", "cork", "bins"], "s": ["bigpicture", "settle", "case", "frames", "lockers", "cork2", "clock", "settle", "case", "bigpicture"]})
for k, c, n in ((1, C1, 13), (2, C2, 13)): [lamp(-55.0 + i * 5.9, 0.2, k, "panel" if k == 1 else "globe", c, 900, 7, i % 2 == 0, 0.45, w=1.5, d=0.35) for i in range(n)]
# Stairs: a lamp on every landing and something to look at on the way.
for q in stairs0: q.fill({"w": ["frames2"], "e": ["frames2"], "n": ["low:none"]}); x, y = q.mid; lamp(x, 9.9, q.k, "globe", (C0, C1, C2)[q.k], 1000, 8, True, 0.9)
# Names at the doors.
for k, side, rows in ((0, "s", ((-13.0, "THE DIG"), (-4.6, "POLITICS"), (4.2, "MAPS"))), (0, "n", ((-8.6, "FINDS"),)), (1, "n", ((-52.8, "OFFICE"), (-43.8, "LOOMS"), (-33.8, "CASTS"), (-24.8, "PLASTER"), (-8.3, "BONES"), (8.2, "DR. OCHRE"), (15.2, "LANGUAGES"))), (1, "s", ((-52.8, "GRADUATES"), (-42.8, "HEARTH"), (-33.8, "ORIGINS"), (-24.8, "STORE"), (-15.8, "FACES"), (9.2, "LIBRARY"))), (2, "n", ((-52.8, "THE CHAIR"), (-43.8, "POLLS"), (-33.8, "CRISIS"), (-24.8, "STUDENTS"), (-8.3, "DEBATE"), (8.2, "PHILOSOPHY"), (15.2, "RADIO"))), (2, "s", ((-52.8, "CARRELS"), (-42.8, "COURT"), (-33.8, "BALLOTS"), (-24.8, "SEMINAR"), (-15.8, "PARLIAMENT"), (9.2, "PAPERS")))):
    for x, t in rows: plate(x + 1.05, 1.52 if side == "n" else -1.12, k, "s" if side == "n" else "n", t, 0.8, (DADO0, TERRA, BLUE_)[k])
paint({WALL_}, {TILE_}, {GRID_}, {FOOT_}); OPEN.update((4, 5, 7, 8)); print(f"  {trim()} triangles nobody could have seen are left out")
if MISSED: print("  things that found no wall:", ", ".join(f"{k} {n}" for k, n in MISSED if n != "none") or "none")
for n, q, note in (("Pawn store behind the kiosk", (23.1, -15.8, L[0]), "the hall nobody expects; from the kiosk one step up"), ("Teaching dig", (-14.6, -13.4, L[0]), "trench frame, finds, buckets"), ("Store of casts", (-35.1, 9.2, L[1]), "nine skulls in a row and an empty stand"),
                   ("Painted rock shelter", (-23.5, -12.2, L[1]), "the surprise, behind a door marked STORE"), ("Mock parliament", (-13.2, -13.4, L[2]), "two sides, speaker, tally 31 to 31"), ("Green room", (50.2, 19.2, L[0]), "make-up tables; behind the lecture hall lobby")):
    kit.place("Evans, rooms", n, q, note)
