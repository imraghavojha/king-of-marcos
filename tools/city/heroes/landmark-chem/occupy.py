# The army in the building: set `occupied`. An alchemist has found paradise. Runs after furnish.py; everything here hides with the set.
OC = "occupied"; EMBER, IRON, ASH, COPPER, WOOD = "paint#ff7a2a@0!1.0", "steel#3a3b3d@0.6", "charred#2a2624@0.6", "steel#a8623a@0.25", "lumber#6a5540@0.4"
def thing(name, F, u, v, k, w, d, hh, turn=0.0, kind="parapet", build="woodPost", z=None, **more):
    c = F(u, v); zz = LV[k] if z is None else z; p = kit.panel(f"oc.{name}", kind, build, (*c, zz + hh / 2), F.angle + turn, 0, (w, hh, d), k, set=OC, **more); return p.mesh((*c, zz), True)
def basket(name, F, u, v, k):
    m = thing(f"fire.{name}", F, u, v, k, 0.55, 0.55, 1.05, kind="column", build="steelColumn"); [m.beam((0.22 * math.cos(a), 0.22 * math.sin(a), 0), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.65), 0.03, 0.03, IRON, up=(0, 0, 1), caps=False) for a in (0.5, 2.6, 4.7)]; m.lathe([(0.12, 0.62), (0.29, 0.92)], (0, 0, 0), IRON, 8); m.lathe([(0.27, 0.86), (0.1, 1.02), (0.0, 1.05)], (0, 0, 0), EMBER, 7); kit.light((*F(u, v), LV[k] + 1.7), "#ff9a4a", 160, 8, "occupied", flicker=0.3)
def arms(name, F, u, v, k, turn=0.0, n=8):
    m = thing(f"arms.{name}", F, u, v, k, 2.2, 0.6, 1.6, turn); [m.beam((-1.05, y, z), (1.05, y, z), 0.07, 0.07, WOOD) for y, z in ((-0.2, 0.35), (0.1, 1.35))]; [m.beam((x, -0.25, 0), (x, 0.2, 1.6), 0.07, 0.07, WOOD, up=(1, 0, 0)) for x in (-1.0, 1.0)]
    for i in range(n): x = -0.85 + 1.7 * i / (n - 1); l = 2.0 if i % 3 else 2.5; m.beam((x, -0.32, 0.03), (x, 0.02 + l * 0.06, l), 0.035, 0.035, "lumber#75624c@0.3", up=(1, 0, 0), caps=False); [m.face([(x - 0.05, 0.02 + l * 0.06, l), (x + 0.05, 0.02 + l * 0.06, l), (x, 0.05 + l * 0.06, l + 0.28)], IRON, (0, o, 0)) for o in (-1, 1)]
def barrel(name, F, u, v, k, r=0.28, hh=0.8, powder=False):
    m = thing(f"barrel.{name}", F, u, v, k, 2 * r, 2 * r, hh, kind="column", build="woodPost"); m.lathe([(r * 0.86, 0), (r, hh * 0.35), (r, hh * 0.65), (r * 0.86, hh), (0, hh - 0.04)], (0, 0, 0), "planks#7a5a3a@0.35", 10); [m.lathe([(r * 1.0, hh * t), (r * 1.0, hh * t + 0.04)], (0, 0, 0), IRON, 10) for t in (0.14, 0.8)]
    if powder: m.face([(0.12, -r * 1.02, hh * 0.38), (0, -r * 1.02, hh * 0.24), (-0.12, -r * 1.02, hh * 0.38), (0, -r * 1.02, hh * 0.52)], "paint#b3302a@0.2", (0, -1, 0))
def cover(name, F, u, v, k, w=2.2, turn=0.0, hh=1.1):
    """A breastwork of lab furniture: a bench on its side, sacks, a door across."""
    m = thing(f"cover.{name}", F, u, v, k, w, 0.6, hh, turn, build="woodFloor"); m.box((-w / 2, -0.06, 0), (w / 2, 0.02, hh), BLACK_, "z-"); m.box((-w / 2, 0.02, 0.05), (w / 2, 0.07, hh - 0.05), "planks#a8835a@0.2", "z-"); n = int(w / 0.5)
    for i in range(n): x = -w / 2 + 0.25 + i * (w - 0.5) / (n - 1); m.box((x - 0.24, -0.34, 0), (x + 0.24, -0.06, 0.24 + (i % 2) * 0.2), "canvas#a08a62@0.3", "z- y+")
    m.beam((w / 2 - 0.2, 0.1, hh - 0.1), (w / 2 - 0.5, 0.5, 0.02), 0.07, 0.07, WOOD, up=(1, 0, 0))
def flag(name, F, u, v, k, out, w=1.3, tall=2.6, z=None, seed=0):
    """A banner on a wall. It hangs from the wall it hides."""
    zz = LV[k] + 3.1 if z is None else z; host = min((q for q in kit.panels if q.kind in ("partition", "wall") and not q.props.get("set") and abs(q.center[2] - zz + tall / 2) < 2.4 and not q.props.get("opening")), key=lambda q: math.dist(q.center[:2], F(u, v))); c = F(u, v + 0.09 * out); turn = F.angle + (0 if out < 0 else math.pi)
    p = kit.panel(f"oc.flag.{name}", "rail", "railing", (*c, zz - tall / 2), turn, 0, (w, tall, 0.05), k, set=OC, supports=host.name, surface="cloth", health=50); banner(p.mesh((*c, zz), True), (0, 0, 0), w, tall, (-1, 0, 0) if False else (1, 0, 0), (0, -1, 0), rows=6, belly=0.03, seed=seed)


# The laboratory of the alchemist on the floor of the lecture hall: a brick furnace, a copper still as tall as a man, a circle on the floor, rows of candles.
m = thing("furnace", E, 21.4, 25.5, 1, 1.5, 1.0, 1.0, build="brick"); m.box((-0.75, -0.5, 0), (0.75, 0.5, 0.95), "brickOld#7c4b3a@0.7", "z-"); m.box((-0.3, -0.51, 0.12), (0.3, -0.5, 0.5), ASH, "y+"); m.box((-0.24, -0.515, 0.14), (0.24, -0.51, 0.34), EMBER, "y+")
m.lathe([(0.3, 0.95), (0.46, 1.15), (0.46, 1.45), (0.2, 1.8), (0.16, 1.95), (0.3, 2.15), (0.24, 2.35), (0.0, 2.42)], (-0.1, 0, 0), COPPER, 14); m.tube((0.1, 0, 2.25), (0.95, 0, 1.75), 0.06, COPPER, 7); m.tube((0.95, 0, 1.75), (1.35, 0, 1.0), 0.05, COPPER, 7); kit.light((*E(21.4, 24.8), A_ + 1.0), "#ff8a3c", 380, 9, "occupied", flicker=0.3)
m = thing("receiver", E, 22.75, 25.5, 1, 0.6, 0.6, 1.0); m.lathe([(0.26, 0), (0.29, 0.6), (0, 0.6)], (0, 0, 0), "planks#7a5a3a@0.35", 9); flask(lab.Frame(), m, 0.0, 0.0, 0.6, 0.2, "paint#c9a13d@0.05!0.2", "round")
m = on(E, 26.5, 23.0, 1); circle = thing("circle", E, 28.6, 23.3, 1, 1.9, 1.9, 0.04, kind="rail", build="railing")
for r0, r1 in ((0.9, 0.94), (0.68, 0.71)):
    for i in range(16): a, c = i * math.pi / 8, (i + 1) * math.pi / 8; circle.face([(r * math.cos(t), r * math.sin(t), 0.012) for r, t in ((r0, a), (r1, a), (r1, c), (r0, c))], "paint#e9e6da@0.2", (0, 0, 1))
for i in range(3): a, c = math.pi / 2 + i * 2.0944, math.pi / 2 + (i + 1) * 2.0944; circle.beam((0.68 * math.cos(a), 0.68 * math.sin(a), 0.012), (0.68 * math.cos(c), 0.68 * math.sin(c), 0.012), 0.03, 0.004, "paint#e9e6da@0.2", caps=False)
for i in range(6): a = i * math.pi / 3; circle.lathe([(0.03, 0), (0.028, 0.16)], (0.92 * math.cos(a), 0.92 * math.sin(a), 0.0), "paint#e6dcc0@0.1", 5); circle.lathe([(0.012, 0.16), (0, 0.22)], (0.92 * math.cos(a), 0.92 * math.sin(a), 0.0), EMBER, 4)
kit.light((*E(28.6, 23.3), A_ + 0.6), "#ffb060", 90, 5, "occupied", flicker=0.3)
m = thing("chair", E, 24.0, 25.3, 1, 0.8, 0.8, 1.7); m.box((-0.34, -0.32, 0.42), (0.34, 0.32, 0.5), "canvas#7a2b2b@0.2"); m.box((-0.34, 0.26, 0.5), (0.34, 0.34, 1.65), WOOD, "z-"); [m.box((x - 0.04, y - 0.04, 0), (x + 0.04, y + 0.04, 0.42), WOOD, "z- z+") for x in (-0.3, 0.3) for y in (-0.28, 0.3)]
m = thing("books", E, 26.9, 25.6, 1, 0.9, 0.6, 0.9); [m.box((-0.4 + (i % 2) * 0.42, -0.22 + (i % 3) * 0.02, 0.09 * (i // 2)), (-0.04 + (i % 2) * 0.42, 0.24, 0.09 * (i // 2) + 0.085), ("canvas#7a2b2b@0.2", "canvas#33506a@0.2", "canvas#8a7340@0.2", "canvas#4f6a4a@0.2")[(i * 3) % 4], "z-") for i in range(13)]
kit.place("Occupation: set `occupied`", "Alchemist", E(24.0, 23.0, A_), "between furnace and demonstration bench, facing the rows; lights on circuit `occupied`"); kit.place("Occupation: set `occupied`", "Copper still", E(21.4, 24.6, A_), "over a fire; a gas row stands ten metres away in the solvent store")
# Quad side: a breastwork behind the glass, banners in the walk and in the lobby, spears, fires.
cover("a", E, 13.4, 6.9, 2, 2.6, math.pi); cover("b", E, 19.2, 7.0, 2, 2.6, math.pi); cover("c", E, 3.8, 7.6, 2, 2.2, math.pi)
arms("a", E, 16.6, 9.5, 2); arms("b", E, 10.6, 8.2, 2, q90) if False else None; arms("c", O, 14.6, 15.5, 1); arms("d", O, -14.6 + 3.4, 9.95, 0) if False else None
flag("a", E, 15.4, 10.0, 2, -1, 1.4, 2.7, seed=1); flag("b", E, 4.6, 10.2, 2, -1, 1.4, 2.6, seed=2); flag("d", E, 20.6, HV1 - 0.1, 2, -1, 1.8, 4.2, z=HC - 0.4, seed=4); flag("e", E, 28.9, HV1 - 0.1, 2, -1, 1.8, 4.2, z=HC - 0.4, seed=5)
for i, (F, u, v, k) in enumerate(((E, 1.6, 2.4, 2), (E, 30.0, 2.4, 2), (E, 14.4, 8.3, 2), (O, 14.0, 11.4, 1), (E, 13.2, 10.4, 3), (O, -18.4, 8.0, 1))): basket(i, F, u, v, k)
# Kegs of powder on the dock, watchers' posts at the windows above, a table with a map.
[barrel(i, O, -20.6 + (i % 3) * 0.62, 14.9 - (i // 3) * 0.62, 0, powder=True) for i in range(5)]; kit.place("Occupation: set `occupied`", "Powder", (-20.0, 13.6, G_), "five kegs beside the pallets on the dock")
for i, u in enumerate((3.4, 9.6)): cover(f"w{i}", E, u, 0.95 + 2.0 * 0, 4, 1.8, 0, 0.8) if False else barrel(f"w{i}", E, u + 1.2, 0.9, 4, 0.24, 0.6)
m = thing("mapdesk", E, 9.6, 5.6, 4, 2.0, 1.1, 0.95); m.box((-1.0, -0.55, 0.72), (1.0, 0.55, 0.78), WOOD); [m.box((x - 0.05, y - 0.05, 0), (x + 0.05, y + 0.05, 0.72), WOOD, "z- z+") for x in (-0.85, 0.85) for y in (-0.4, 0.4)]; m.face([(-0.8, -0.42, 0.785), (0.75, -0.45, 0.785), (0.8, 0.4, 0.785), (-0.78, 0.44, 0.785)], "canvas#d9c79c@0.3", (0, 0, 1)); [m.box((-0.5 + i * 0.3, -0.2 + (i * 3 % 4) * 0.13, 0.785), (-0.44 + i * 0.3, -0.14 + (i * 3 % 4) * 0.13, 0.86), ("paint#b3302a@0.1", "paint#2f5f9a@0.1")[i % 2], "z-") for i in range(5)]
kit.place("Occupation: set `occupied`", "Map table", E(9.6, 4.4, D_), "in the lounge on the top level, over the Quad")
