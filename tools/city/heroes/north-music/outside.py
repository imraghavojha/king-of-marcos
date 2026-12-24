"""Round the house: piers and brows on the walls, the bronze staff over the lobby, the roofs, the court with its oak, the yards, and what the army brings."""
from base import *
import shell
from heraldry import hang, standard
from north import Ground, airbox, rooftop, sandbags, sill, vent

ground = Ground(HERE); PAVE, OLD, GRASSY = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6", "gravelRoof#6b6a4a@0.5"
Y = G
WINGTOP, BLOCKTOP = WING + 0.3, ROOF + 0.3

# ---- Walls. White brick stands between buff piers; a thin slab shades each row of windows.
def pier(run, s0, w, tiers, out=0.2, mat=BUFF):
    for lo, hi, foot in tiers: m = walls.on(run, s0, (lo + hi) / 2); m.box((s0 - w / 2, 0, foot), (s0 + w / 2, out, hi), mat, "y- z-" + (" z+" if hi in (U, T) else ""))
def brow(run, a, c, z, out=0.5, thick=0.1, mat=TRIM):
    f = walls.facades[run]; n = max(1, round((c - a) / 3.8))
    for i in range(n): u, v = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; walls.on(run, (u + v) / 2, z).box((u, 0, z), (v, out, z + thick), mat, "y-" + (" x-" if i else "") + (" x+" if i < n - 1 else ""))
low2 = [(G, U, -0.2), (U, WINGTOP, U)]
for run in ("we", "ww", "ec", "wc"):
    f = walls.facades[run]; n = max(1, round(f.length / 3.75))
    for i in range(n + 1): pier(run, min(max(f.length * i / n, 0.2), f.length - 0.2), 0.4 if run in ("we", "ww") else 0.3, low2, 0.2 if run in ("we", "ww") else 0.26)
    for z in (G + 0.95 + 1.75 + 0.12, U + 0.95 + 1.55 + 0.12) if run in ("we", "ww") else (U - 0.16, U + 0.72 + 1.95 + 0.12): brow(run, 0.4, f.length - 0.4, z, 0.55 if run in ("we", "ww") else 0.8)
for run, spots_ in (("es", (0.2, 7.0, 12.4, 15.4)), ("ws", (0.2, 3.3, 8.8, 15.4))):
    for u in spots_: pier(run, u, 0.4, low2)
for i in range(11): f = walls.facades["lobby"]; pier("lobby", min(max(3.0 * i * f.length / 30, 0.16), f.length - 0.16), 0.22, [(G, U, 0.0), (U, WINGTOP, U)], 0.42, TRIM)
brow("lobby", 0, walls.facades["lobby"].length, U - 0.1, 0.42, 0.24)
for run, lo in (("w", G), ("n1", G), ("n2", L), ("e", L), ("st", WING)):  # tall ribs on the blank block, close together like the folds indoors
    f = walls.facades[run]; tiers = {"w": [(G, U, -0.4), (U, T, U), (T, BLOCKTOP, T)], "n1": [(G, U, -0.8), (U, T, U), (T, BLOCKTOP, T)], "st": [(WING, BLOCKTOP, WING)]}.get(run, [(L, G, -3.4), (G, U, G), (U, T, U), (T, BLOCKTOP, T)])
    for u in {"w": [3.5 + 2.9 * i for i in range(9)] + [31.6], "n1": [4.35, 8.8, 13.2], "n2": [4.4, 11.0, 17.6, 22.0, 26.3, 30.5, 34.7, 38.9], "e": [7.9, 15.5, 19.7, 23.9, 28.1, 31.9], "st": [4.2, 8.4, 12.6, 49.9, 54.1, 58.3]}[run] + [0.22, f.length - 0.22]: pier(run, u, 0.44, tiers, 0.16)
for run in ("w", "e", "n2", "n1", "st"): f = walls.facades[run]; brow(run, 0, f.length, BLOCKTOP - 0.5, 0.24, 0.16)

# The staff: five bronze lines over the whole lobby and a tune nobody has written down yet.
f = walls.facades["st"]; mid = E; low, gap_ = 9.35, 0.52
for i in range(6): a, c = mid - 12.9 + 4.3 * i, mid - 12.9 + 4.3 * (i + 1); m = walls.on("st", (a + c) / 2, 10.6); [m.box((a, 0.09, low + gap_ * k - 0.03), (c, 0.15, low + gap_ * k + 0.03), "steel#8f6c34@0.3", "" if i in (0, 5) else "x- x+") for k in range(5)]; [m.box((u - 0.03, 0, low + gap_ * k - 0.03), (u + 0.03, 0.09, low + gap_ * k + 0.03), BRONZE_, "y-") for u in (a + 0.6, c - 0.6) for k in (0, 2, 4)]
def note(u, step, long=1.75, flag=0, open_=False):
    z = low + gap_ * step / 2; m = walls.on("st", u, 10.6); ring = [(u + 0.36 * math.cos(t) * math.cos(0.35) - 0.25 * math.sin(t) * math.sin(0.35), z - 0.36 * math.cos(t) * math.sin(0.35) + 0.25 * math.sin(t) * -math.cos(0.35)) for t in [2 * math.pi * k / 14 for k in range(14)]]
    c = "steel#a27b3a@0.2"; m.face([(x, 0.24, y) for x, y in ring], c if not open_ else "paint#3a3026@0.2", (0, 1, 0)); [m.quad((*p[:1], 0.13, p[1]), (q[0], 0.13, q[1]), (q[0], 0.24, q[1]), (p[0], 0.24, p[1]), c, (p[0] + q[0] - 2 * u, 0, p[1] + q[1] - 2 * z)) for p, q in zip(ring, ring[1:] + ring[:1])]
    up = 1 if step < 5 else -1; x = u - 0.33 * up; z1 = z + long * up; m.box((x - 0.035, 0.15, min(z, z1)), (x + 0.035, 0.22, max(z, z1)), c); return x, z1, m, c
tune = ((9.2, 2), (7.6, 4), (6.5, 5), (5.4, 6), (3.4, 3), (1.6, 1), (0.5, 3), (-0.6, 5), (-2.6, 7), (-4.4, 4), (-6.4, 6), (-7.5, 4), (-8.6, 2), (-10.8, 0)); ends = [note(mid + x, st_, open_=i in (4, 13)) for i, (x, st_) in enumerate(tune)]  # +along runs to the west
for i, j in ((1, 2), (5, 6), (10, 11)): (x0, z0, m, c), (x1, z1, _, _) = ends[i], ends[j]; m.beam((x0, 0.185, z0), (x1, 0.185, z1), 0.07, 0.18, c)
u = mid + 11.6; m = walls.on("st", u, 10.6); spiral = [(u + math.cos(t) * (0.08 + 0.075 * t), 0.19, low + 0.62 + math.sin(t) * (0.08 + 0.075 * t)) for t in [k * 0.55 for k in range(13)]]; spiral += [(u - 0.1, 0.19, low + 1.85), (u + 0.24, 0.19, low + 2.75), (u + 0.02, 0.19, low + 3.05), (u - 0.2, 0.19, low + 2.6), (u + 0.08, 0.19, low - 0.45), (u + 0.3, 0.19, low - 0.62)]
for p, q in zip(spiral, spiral[1:]): m.tube(p, q, 0.055, "steel#a27b3a@0.2", 6)
for x in (-8, 0, 8): walls.on("lobby", EI - x, WINGTOP).box((EI - x - 0.2, -0.5, WINGTOP), (EI - x + 0.2, -0.2, WINGTOP + 0.16), DARK); kit.light((x, LF + 0.9, WINGTOP + 0.4), "#ffd9a0", 900, 9, "front")

# ---- The way in: a canopy on six thin posts, letters along its edge.
CAN = 3.72
for i in range(3):
    x0, x1 = -4.9 + 3.6 * i, -4.9 + 3.6 * (i + 1); p = kit.slab(f"canopy.{i}", x0, LF - 3.3, x1, LF - 0.03, CAN, 0.24, "slab", 1, "membrane#d9d5ca@0.5", None, kind="roof", inside=False); m = p.mesh((0, 0, 0)); m.box((x0, LF - 3.36, CAN - 0.26), (x1, LF - 3.3, CAN + 0.04), BRONZE_, " ".join(q for q, no in (("x-", i > 0), ("x+", i < 2)) if no)); m.quad((x0, LF - 3.3, CAN - 0.24), (x1, LF - 3.3, CAN - 0.24), (x1, LF, CAN - 0.24), (x0, LF, CAN - 0.24), "planks#94683f@0.2", (0, 0, -1))
    if i in (0, 2): m.box((x0 - 0.05 if i == 0 else x1, LF - 3.36, CAN - 0.26), (x0 if i == 0 else x1 + 0.05, LF, CAN + 0.04), BRONZE_)
    x = (x0 + x1) / 2; m.lathe([(0.0, CAN - 0.262), (0.16, CAN - 0.262), (0.18, CAN - 0.24)], (x, LF - 1.6, 0), "paint#fff0d0@0!0.9", 12); kit.light((x, LF - 1.6, CAN - 0.5), "#ffdcae", 700, 7, "front")
for x in (-4.6, -1.2, 2.2, 5.6): s.block(x - 0.07, LF - 3.17, x + 0.07, LF - 3.03, Y - 0.1, CAN - 0.24, BRONZE_, kind="column", build="steelColumn", name=f"canopy.post{x}")
[next(p for p in kit.panels if p.name == f"canopy.{i}").mesh((0, 0, 0)).text(w, (x, LF - 3.33, CAN + 0.04), 0.62, "steel#b08a3e@0.15", 0.05, right=(1, 0, 0), up=(0, 0, 1), solid=0.07, fit=3.4) for i, w, x in ((1, "MUSIC", 0.5),)]

# ---- Roofs.
rooftop(kit, "plant.a", -24.4, 12.0, ROOF, 5.2, 2.4, 1.0, 5, lambda q: airbox(q, 5.2, 2.4, 1.0)); rooftop(kit, "plant.b", 21.5, 10.0, ROOF, 5.2, 2.4, 1.0, 5, lambda q: airbox(q, 5.2, 2.4, 1.0)); rooftop(kit, "plant.c", 22.0, 24.0, ROOF, 3.4, 2.0, 1.0, 5, lambda q: airbox(q, 3.4, 2.0, 1.0))
rooftop(kit, "duct.a", -17.0, 12.0, ROOF, 9.6, 0.8, 0.95, 5, lambda q: (q.box((-4.8, -0.4, 0.25), (4.8, 0.4, 0.95), "steel#a3a5a4@0.35"), [q.box((u - 0.05, -0.45, 0), (u + 0.05, 0.45, 0.25), DARK, "z- z+") for u in (-4, 0, 4)], [q.box((u - 0.03, -0.43, 0.22), (u + 0.03, 0.43, 0.98), "steel#8d9091@0.4") for u in (-3.2, -1.6, 0, 1.6, 3.2)]))
rooftop(kit, "house", -2.0, 26.0, ROOF, 3.0, 2.6, 1.2, 5, lambda q: (q.box((-1.5, -1.3, 0), (1.5, 1.3, 1.1), BUFF, "z-"), q.box((-1.6, -1.4, 1.1), (1.6, 1.4, 1.2), TRIM), q.box((-0.4, -1.33, 0.25), (0.4, -1.3, 0.9), "paint#4b4d4b@0.4", "y+")), build="brick")
for i, (x, y, z) in enumerate(((-26, 3, ROOF), (-18, 22, ROOF), (-6, 14, ROOF), (5, 19, ROOF), (16, 3, ROOF), (27, 17, ROOF), (-24, -9, WING), (-20, -22, WING), (22, -9, WING), (26, -24, WING), (20, -30, WING))): rooftop(kit, f"vent.{i}", x, y, z, 0.4, 0.4, 0.7, 5 if z == ROOF else 4, vent)
rooftop(kit, "plant.d", -22.6, -15.5, WING, 2.8, 1.8, 1.3, 4, lambda q: airbox(q, 2.8, 1.8, 1.3)); rooftop(kit, "plant.e", 23.6, -16.0, WING, 2.8, 1.8, 1.3, 4, lambda q: airbox(q, 2.8, 1.8, 1.3))

# ---- The court.
s.pad(EI - 29.9, LF - 3.5, EI - 0.1, LF, Y, 0.5, PAVE); s.pad(-14.4, -17.4, -4.6, -14.9, Y, 0.5, PAVE); s.pad(4.6, -17.4, 15.4, -14.9, Y, 0.5, PAVE); s.pad(-4.6, -25.4, 4.6, -13.8, Y, 0.5, PAVE); s.pad(-2.4, -36.0, 2.4, -25.4, Y - 0.08, 0.5, PAVE)
def bed(x0, y0, x1, y1, high, seed): s.planter(x0, y0, x1, y1, Y, high, CONC, TRIM, seed=seed)
[bed(*q, 0.46, k) for k, q in enumerate(((-2.4, -22.3, 2.4, -21.7), (-2.4, -17.9, 2.4, -17.3), (-2.4, -21.7, -1.8, -17.9), (1.8, -21.7, 2.4, -17.9)))]  # a seat round the oak
p = s.block(-1.8, -21.7, 1.8, -17.9, Y, Y + 0.3, GRASSY, name="oak.bed", draw=lambda m, w, d, hh: m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "gravelRoof#5a4634@0.6", "z- x- x+ y- y+")); oak = tree(s, 0.0, -19.8, Y + 0.28, 9.5, seed=11, leaves=0.4, depth=5, name="oak"); litter(p.mesh((0, 0, 0)), -1.7, -21.6, 1.7, -18.0, Y + 0.3, 40, 5)
for pd, box in (("a", (-4.4, -25.0, 4.4, -22.5)), ("b", (-4.4, -17.0, 4.4, -14.2)), ("c", (3, -17, 14, -15.2))): q = min((p for p in kit.panels if p.name.startswith("pad.")), key=lambda p: math.dist(p.center[:2], ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2))); w, _, _ = q.props["size"]; dd = q.props["size"][1]; litter(q.mesh((0, 0, 0)), q.center[0] - w / 2 + 0.1, q.center[1] - dd / 2 + 0.1, q.center[0] + w / 2 - 0.1, q.center[1] + dd / 2 - 0.1, q.center[2] + q.props["size"][2] / 2, 26, ord(pd))
for x, y, t in ((-4.0, -19.0, math.pi / 2), (4.0, -20.6, -math.pi / 2), (-9.4, -12.9, 0.0)): s.bench(x, y, Y, t)
s.patio(11.9, -12.3, Y, 0.9, 3); s.bin(6.6, -12.9, Y); s.bin(-6.8, -12.9, Y); s.bin(3.2, -34.4, Y - 0.08)
for x, y in ((-3.9, -14.4), (3.9, -14.4), (-3.4, -25.0), (3.4, -25.0), (-3.2, -34.6), (3.2, -35.4)): s.lamp(x, y, Y, 1, 1 if abs(y + 25) < 1 else 0, circuit="court")
bed(-13.9, -21.4, -12.4, -18.0, 0.4, 21); bed(-13.9, -26.2, -12.4, -22.6, 0.4, 22); bed(13.4, -21.4, 14.9, -18.0, 0.4, 23); bed(13.4, -26.2, 14.9, -22.6, 0.4, 24)
totem(s, -5.2, -36.6, ground(-5.2, -36.6), math.pi, "MUSIC", ("RECITAL HALL", "PRACTICE ROOMS")); notice(s, 7.6, -13.6, Y, math.pi, "THIS WEEK", 5); rack(s, 8.6, -34.6, ground(8.6, -34.6), 0.0, 6, (1, 2, 4), 7)
s.pad(6.0, -35.6, 11.2, -33.7, ground(8.6, -34.6) + 0.01, 0.4, OLD)

# ---- Side doors.
gw = ground(-36, -1.2); s.pad(-33.7, -2.55, W, 0.15, Y, 0.5, PAVE); s.steps((-33.7, -1.2, Y), (-35.35, -1.2, gw + 0.02), 2.3, 6, PAVE)
for y in (-2.7, 0.3): s.wall([(-35.5, y), (-31.75, y)], -0.2, gw + 0.35, 0.28, CONC, TRIM, build="concrete"); s.pipe_rail((-35.4, y, gw + 0.35), (-31.9, y, gw + 0.35), 1.7, 0.6)
s.pad(-37.6, -2.6, -35.35, 0.2, gw + 0.02, 0.4, PAVE); s.lamp(-36.2, 1.2, ground(-36.2, 1.2), circuit="court")
s.pad(-17.6, SS - 2.6, -14.6, SS, Y, 0.5, PAVE); ge = ground(16.9, -36.2); s.pad(15.6, SS - 1.7, 18.4, SS, Y, 0.7, PAVE); s.steps((16.9, SS - 2.65, ge + 0.02), (16.9, SS - 1.7, Y), 2.4, 3 if Y - ge < 0.5 else 4, PAVE)
for x in (15.65, 18.3): s.pipe_rail((x, SS - 2.6, ge + 0.02), (x, SS - 1.65, Y), 1.2)
g2 = ground(32.2, -5.2); s.pad(E, -2.75, E + 1.9, -0.15, Y, 1.4, PAVE); s.steps((E + 0.98, -4.75, g2 + 0.02), (E + 0.98, -2.75, Y), 1.7, 7, PAVE); s.pipe_rail((E + 1.82, -2.7, Y), (E + 1.82, -0.2, Y), 1.3); s.pipe_rail((E + 0.1, -0.2, Y), (E + 1.8, -0.2, Y), 1.3); s.pipe_rail((E + 1.86, -4.7, g2 + 0.02), (E + 1.86, -2.75, Y), 1.2)
turn = math.atan2(0.697, 0.717); s.pad(-18.8 - 1.3, 41.65 - 0.85, -18.8 + 1.3, 41.65 + 0.85, STAGE, 0.6, PAVE, turn=turn); s.pad(-19.7 - 1.7, 42.57 - 0.45, -19.7 + 1.7, 42.57 + 0.45, STAGE - 0.3, 0.6, PAVE, turn=turn)

for run, u, w, z in (("w", 1.8, 1.9, G), ("e", 33.35, 1.9, G), ("e", 4.9, 3.2, L), ("e", 11.4, 1.05, L), ("es", 14.2, 1.8, G), ("ws", 1.5, 1.8, G), ("lobby", 13.5, 1.95, G), ("lobby", 16.5, 1.95, G), ("ec", 22.6 * 4.5 / 6, 1.9, G), ("wc", 22.6 * 1.5 / 6, 1.9, G)): sill(walls, run, u, w, z)
from west import annex; sill(annex, "nw", 3.4, 1.8, STAGE, 0.35)  # noqa: E402

# ---- The loading yard under the north-east corner, the plant along the north wall.
D_ = L; s.pad(E, 18.6, 36.2, 29.8, D_ - 0.02, 0.5, OLD); s.wall([(E + 0.05, 18.45), (36.3, 18.45), (36.3, 23.2)], D_ - 0.4, [ground(31.4, 18) + 0.3, ground(36.3, 18.4) + 0.3, ground(36.3, 23) + 0.25], 0.26, CONC, TRIM, build="concrete")
m = walls.on("e", 4.9, -1.5); m.box((2.9, 0, 0.12), (6.9, 1.5, 0.24), TRIM); [m.box((u - 0.05, 0, -0.35), (u + 0.05, 1.3, 0.12), CONC) for u in (3.1, 6.7)]  # roof over the roll door
p = kit.panel("dock.door", "door", "rollDoor", (E - 0.25, NE - 4.9, L + 2.85 - 0.2), -math.pi / 2, 0, (3.2, 0.4, 0.12), 0); m = p.mesh(None); m.box((-1.6, -0.06, -0.2), (1.6, 0.06, 0.2), "steel#8d9088@0.45"); [m.box((-1.6, 0.06, -0.18 + 0.1 * k), (1.6, 0.075, -0.13 + 0.1 * k), "steel#767970@0.5", "y-") for k in range(4)]
s.block(E + 0.02, 25.0, E + 0.3, 25.3, D_, D_ + 0.95, "paint#b8943a@0.45", name="dock.guard1", build="steelColumn"); s.block(E + 0.02, 28.7, E + 0.3, 29.0, D_, D_ + 0.95, "paint#b8943a@0.45", name="dock.guard2", build="steelColumn")
skip(s, 34.8, 20.2, D_, -math.pi / 2, seed=4); s.bin(E + 0.6, 22.6, D_)
for i, (x, y, w, t) in enumerate(((32.2, 23.7, 1.2, 0.1), (32.3, 23.65, 0.9, -0.15))): s.block(x - w / 2, y - 0.4, x + w / 2, y + 0.4, D_ + i * 0.62, D_ + i * 0.62 + 0.6, WOOD, turn=t, build="woodPost", name=f"dock.crate{i}", draw=lambda m, a, c, hh: crate(Prop(m, 0, 0, -hh / 2), a, c, hh))
walls.on("e", 8.4, -1.0).text("MUSIC DELIVERIES", (8.4, 0.17, -0.1), 0.2, "paint#4a3d2e@0.2", 0.01, right=(-1, 0, 0), fit=3.2); walls.on("e", 11.4, -0.5).text("STORE", (11.4, 0.02, -0.4), 0.13, "paint#4a3d2e@0.2", 0.01, right=(-1, 0, 0), fit=3.2)
for run, u, z, kind in (("n2", 5.4, ground(-7, 33), "power"), ("n2", 14.0, ground(1.5, 33), "gas")): meters(walls.on(run, u, z + 1.2), u, z, kind)
for i, x in enumerate((6.0, 8.2, 10.4)): condenser(s, x, 34.2, ground(x, 34.2), size=(1.3, 1.3, 1.5))
s.pad(4.8, 33.1, 11.6, 35.4, ground(8.2, 34.2), 0.5, OLD); s.pipe_rail((4.8, 35.5, ground(5, 35.5)), (11.7, 35.5, ground(11.7, 35.5)), 1.7, 1.2, picket=True)
s.lamp(33.0, 30.8, ground(33, 30.8), circuit="yard"); s.lamp(-22.6, 41.8, ground(-22.6, 41.8), circuit="yard"); s.lamp(-9.0, 34.6, ground(-9, 34.6), circuit="yard"); rack(s, -22.4, 36.2, ground(-22.4, 36.2), 0.0, 4, (1,), 9)
for run, u, z in (("w", 1.8, 3.4), ("e", 33.35, 3.4), ("ws", 1.5, 3.4), ("es", 14.2, 3.4), ("e", 11.4, -0.2)): m = walls.on(run, u, z); m.box((u - 0.12, 0, z), (u + 0.12, 0.2, z + 0.28), BRONZE_); m.quad((u - 0.1, 0.02, z - 0.002), (u + 0.1, 0.02, z - 0.002), (u + 0.1, 0.18, z - 0.002), (u - 0.1, 0.18, z - 0.002), "paint#fff0d0@0!0.9", (0, 0, -1)); q = walls.facades[run].point(u, 0.6, z - 0.2); kit.light(q, "#ffdcae", 420, 6, "front")

# ---- When the army holds it: the choir sings on the stage, and the court feeds it.
occ = "occupied"
def bench_(m, w, d, hh): q = Prop(m, 0, 0, -hh / 2); q.box((-w / 2, -d / 2, hh - 0.06), (w / 2, d / 2, hh), "planks#6a4c30@0.35"); [q.box((u - 0.04, -d / 2 + 0.03, 0), (u + 0.04, d / 2 - 0.03, hh - 0.06), "planks#5b4128@0.4", "z- z+") for u in (-w / 2 + 0.2, w / 2 - 0.2)]
for i, (x, y, t) in enumerate(((-3.3, 18.5, 0.0), (-6.8, 18.45, 0.08), (3.3, 18.5, 0.0), (6.8, 18.45, -0.08))): s.block(x - 1.5, y - 0.17, x + 1.5, y + 0.17, PIT, PIT + 0.46, WOOD, turn=t, set_=occ, name=f"choir.bench{i}", build="woodPost", draw=bench_)
def lectern(m, w, d, hh):
    q = Prop(m, 0, 0, -hh / 2); q.lathe([(0.3, 0), (0.28, 0.06), (0.07, 0.14), (0.06, 1.05), (0.12, 1.12)], "planks#4a3020@0.2", sides=10); up = (0, 0.5, 0.866); at = lambda u, v, o=0.0: (u, -0.18 + v * 0.62 - o * 0.6, 1.1 + v * 0.42 + o * 0.8)
    q.face([at(-0.44, 0), at(0.44, 0), at(0.44, 0.8), at(-0.44, 0.8)], "planks#4a3020@0.2", (0, -0.55, 0.8)); q.face([at(-0.44, 0, -0.04), at(0.44, 0, -0.04), at(0.44, 0.8, -0.04), at(-0.44, 0.8, -0.04)], "planks#4a3020@0.2", (0, 0.55, -0.8))
    for o in (-1, 1): q.face([at(0, 0.05, 0.07), at(o * 0.4, 0.05, 0.05), at(o * 0.4, 0.74, 0.05), at(0, 0.74, 0.07)], "paint#e3d6b4@0.15", (0, -0.55, 0.8)); [q.face([at(o * 0.05, 0.1 + 0.15 * k, 0.075), at(o * 0.36, 0.1 + 0.15 * k, 0.062), at(o * 0.36, 0.125 + 0.15 * k, 0.062), at(o * 0.05, 0.125 + 0.15 * k, 0.075)], "paint#6d2a22@0.1", (0, -0.55, 0.8)) for k in range(4)]; q.face([at(o * 0.2 - 0.06, 0.6, 0.07), at(o * 0.2 + 0.06, 0.6, 0.07), at(o * 0.2 + 0.06, 0.7, 0.07), at(o * 0.2 - 0.06, 0.7, 0.07)], "paint#b08a3e@0.05", (0, -0.55, 0.8))
s.block(1.5, 19.55, 2.3, 20.25, STAGE, STAGE + 1.5, WOOD, set_=occ, name="choir.lectern", build="woodPost", draw=lectern)
for i, (x, y) in enumerate(((0.9, 19.75), (2.9, 19.75), (-8.3, 19.75), (8.3, 19.75))): s.block(x - 0.15, y - 0.15, x + 0.15, y + 0.15, STAGE, STAGE + 1.7, DARK, set_=occ, name=f"choir.light{i}", build="steelColumn", draw=lambda m, w, d, hh: stand_light(Prop(m, 0, 0, -hh / 2), 1.6, 5))
standard(kit, s, (-10.6, 23.2, STAGE), 4.2, occ, ground=True); standard(kit, s, (10.6, 23.2, STAGE), 4.2, occ, ground=True)
for i, (x, y, t) in enumerate(((-12.9, -5.0, 0.0), (-11.5, -5.1, 0.1), (-10.1, -4.9, -0.1), (12.6, -8.8, 1.5))): s.block(x - 0.45, y - 1.0, x + 0.45, y + 1.0, G, G + 0.22, WOOD, turn=t, set_=occ, name=f"bed.{i}", build="woodPost", draw=lambda m, w, d, hh, i=i: bedroll(Prop(m, 0, 0, -hh / 2), ("canvas#6b5a45@0.4", "canvas#4f5a4a@0.4", "canvas#6a3a30@0.4", "canvas#4b4a52@0.4")[i], seed=i + 3))
def fire(m, w, d, hh):
    q = Prop(m, 0, 0, -hh / 2); r = Dice(4)
    for i in range(11): a = 2 * math.pi * i / 11; z = r(0.13, 0.2); q.lathe([(z * 0.9, -0.05), (z, 0.08), (z * 0.6, 0.18), (0, 0.2)], r.pick(("fieldstone#8f8674@0.5", "fieldstone#7a7263@0.6")), (0.62 * math.cos(a), 0.62 * math.sin(a), 0), 6)
    q.lathe([(0.55, 0.015), (0.0, 0.05)], "paint#2a2420@0.8", sides=10); [q.beam((0.45 * math.cos(a), 0.45 * math.sin(a), 0.05), (-0.1 * math.cos(a), -0.1 * math.sin(a), 0.28), 0.1, 0.1, "charred#2a2019@0.7") for a in (0.2, 1.5, 2.7, 3.9, 5.2)]; [q.lathe([(0.09, 0.08), (0.12, 0.2), (0.0, 0.42 + 0.1 * (i % 2))], ("paint#ff8a2a@0!2.2", "paint#ffc04a@0!2.6")[i % 2], (0.13 * math.cos(i * 1.7), 0.13 * math.sin(i * 1.7), 0), 5) for i in range(5)]
    [q.tube((1.0 * math.cos(a), 1.0 * math.sin(a), -0.05), (0, 0, 1.95), 0.03, "planks#5b4128@0.5", 5) for a in (0.5, 2.6, 4.7)]; q.tube((0, 0, 1.9), (0, 0, 1.0), 0.008, DARK, 3); q.lathe([(0.0, 0.58), (0.2, 0.6), (0.27, 0.76), (0.24, 0.94), (0.27, 1.0), (0.22, 1.0), (0.2, 0.9), (0.0, 0.88)], "paint#2a2826@0.5", sides=12)
s.block(6.6, -21.6, 8.2, -20.0, ground(7.4, -20.8), ground(7.4, -20.8) + 1.0, DARK, set_=occ, name="cook.fire", build="block", draw=fire)
for i, (x, y, t) in enumerate(((5.6, -20.4, 1.4), (7.6, -23.0, 0.1), (9.6, -20.6, 1.7))): z = ground(x, y); s.block(x - 1.0, y - 0.2, x + 1.0, y + 0.2, z, z + 0.42, WOOD, turn=t, set_=occ, name=f"cook.log{i}", build="woodPost", draw=lambda m, w, d, hh: m.tube((-w / 2, 0, 0), (w / 2, 0, 0), hh / 2, "planks#6a573f@0.5", 9))
for i, (x, y) in enumerate(((10.9, -22.6), (11.6, -22.0), (10.9, -21.7))): z = ground(x, y); s.block(x - 0.29, y - 0.29, x + 0.29, y + 0.29, z, z + 0.86, WOOD, set_=occ, name=f"cook.barrel{i}", build="woodPost", draw=lambda m, w, d, hh: barrel(Prop(m, 0, 0, -hh / 2)))
for x, t in ((-5.0, 0.12), (4.9, -0.1), (-9.0, 0.0), (9.2, 0.05)): sandbags(s, x, -30.4, max(ground(x, -30.4) - 0.05, 0.2), t, 3.4, 4)
for k, u in enumerate((E - 14.9, E + 14.9)): q = walls.nearest("st", u, 11.0); w_ = walls.facades["st"].point(u, 0.26); hang(kit, f"banner.{k}", (w_[0], w_[1], 12.4), 2.0, 3.6, math.pi, q.name, 4, seed=k)
sandbags(s, 33.6, 30.2, ground(33.6, 30.2), 0.0, 3.4, 4); sandbags(s, 36.9, 26.5, ground(36.9, 26.5), math.pi / 2, 3.4, 4)
