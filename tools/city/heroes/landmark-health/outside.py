# The covered drive, beds along the walls, the ambulance bay, what stands on the roofs. Runs after dress.py (alphabetically it does not matter).
TOP = UP; FN = {f.name: f for f in sh.facades}; DUCT = "paint#d2d2ca@0.3"
quadslab("porch", rect(-15.1, -15.6, -5.5, -11.2), 0.1, WALK); quadslab("porch", rect(-5.5, -15.6, 4.6, -11.2), 0.1, WALK)
A_Y = -19.9
for x0, x1 in ((-11.2, -7.4), (-7.4, -3.6), (-3.6, 0.2)): x = (x0 + x1) / 2; s.ramp((x, A_Y, land(x, A_Y) + 0.02), (x, -15.6, 0.09), x1 - x0, WALK)
m = next(p for p in kit.panels if p.name.startswith("canopy.")).mesh((0, 0, 0))
for i, x in enumerate((-13.0, -9.2, -5.5, -1.8, 2.8)):
    host = min((p for p in kit.panels if p.name.startswith("canopy.")), key=lambda p: math.dist(p.center[:2], (x, -14.0))); m = host.mesh((0, 0, 0)); m.lathe([(0.0, -0.05), (0.2, -0.05), (0.22, 0.0)], (x, -14.0, UP - 0.35), "paint#fff1d8@0!0.8", 12); kit.light((x, -14.0, UP - 0.7), "#ffe2b4", 620, 8.5, "walk")
s.bench(-11.5, -13.1, 0.1, math.pi); s.bench(0.5, -13.1, 0.1, math.pi); s.bin(-9.3, -13.1, 0.1); s.bin(3.6, -11.8, 0.1); s.pot(-14.3, -11.95, 0.1, 0.5); s.pot(3.4, -14.6, 0.1, 0.5)
[s.bollard(x, -16.0 + 0.1, 0.05) for x in (-13.6, -10.7, -0.3, 2.9)] if False else None
def wc_out(x, y, t): m = fix(f"wheelchair.o{int(x * 10)}", x, y, 0, 0.62, 0.95, 0.92, t, "steelColumn", z=0.1); return m
s.lamp(-16.6, -20.6, land(-16.6, -20.6)); s.lamp(6.4, -20.0, land(6.4, -20.0)); s.totem(9.0, -19.2, land(9.0, -19.2), 0.0, "STUDENT HEARTH", ("CENTER", "PHARMACY", "EMERGENCY  RIGHT"))
s.lamp(33.4, -10.2, land(33.4, -10.2)); s.lamp(-8.6, 18.6, land(-8.6, 18.6))

# Beds and low hedges along the walls, with gaps at the doors.
def edge(f, wide, gaps=(), seed=0, step=1.5):
    e = 0.0
    for c, w in [*sorted(gaps), (f.length + 9, 9)]:
        z = min(f.length, c - w / 2)
        if z - e > 0.8:
            a, q = f.point(e)[:2], f.point(z)[:2]; beds(a, q, wide, 1); n = int((z - e) / step)
            for i in range(n): x, y, _ = f.point(e + (z - e) * (i + 0.5) / n, wide * 0.55); r = 0.42 + 0.14 * ((i * 7 + seed) % 3); shrub(x, y, land(x, y) + 0.03, r, i + seed)
        e = c + w / 2
edge(FN["n1"], 1.7, seed=1); edge(FN["n2"], 1.5, [(9.99 + AX, 3.4)], 2); edge(FN["n3"], 2.9, seed=3); quadslab("bed", rect(28.18, 12.8, 31.0, 15.7), 0.32, MULCH); shrub(29.4, 14.2, 0.34, 0.7, 3); edge(FN["e1"], 1.6, [(5.6, 2.2), (14.2, 6.6)], 4); edge(FN["e2"], 1.5, [(0.0, 7.0)], 5); edge(FN["s2"], 1.5, [(1.8, 2.4)], 6); edge(FN["s3"], 1.6, seed=7); edge(FN["s4"], 1.7, seed=8); edge(FN["w1"], 1.6, [(24.36, 2.2)], 9); edge(FN["pw"], 1.3, [(1.6, 7.0)], 2) if False else None
def pad(f, c, w=2.0, deep=1.6, top=0.1, reach=1.2):
    """A landing before a door, and a ramp or steps to the ground."""
    a, q, u, v = f.point(c - w / 2)[:2], f.point(c + w / 2)[:2], f.point(c + w / 2, deep)[:2], f.point(c - w / 2, deep)[:2]; quadslab("pad", [a, q, u, v], top, WALK); g = f.point(c, deep + reach)[:2]; h_ = f.point(c, deep)[:2]; gz = land(*g) + 0.02
    if abs(gz - top) > 0.12 and gz < top: s.ramp((*g, gz), (*h_, top - 0.01), w, WALK)
    walllamp(f, f"{f.name}.0", c + w / 2 + 0.35, 2.25)
pad(FN["n2"], 9.99 + AX, 2.8, 1.5); pad(FN["e1"], 5.6); pad(FN["s2"], 1.8, reach=2.4); pad(FN["w1"], 24.36); walllamp(FN["pw"], "pw.0", 4.4, 2.25); walllamp(FN["pe"], "pe.0", 3.3, 2.25)
y1 = 23.2; s.ramp((AX, 17.0, 0.1), (AX, y1, land(AX, y1) + 0.03), 2.4, WALK); [quadslab("bank", [(AX + o * 1.2, 17.05), (AX + o * 1.55, 17.05), (AX + o * 1.55, 22.0), (AX + o * 1.2, 22.0)], land(AX, 19.8) + 0.45, STONE) for o in (-1, 1)]

# ---- The ambulance bay: paving, an L of thin roof on steel posts, the car with its doors open.
BZ = 0.1; quadslab("bay", rect(22.1, -8.2, 28.2, -4.6), BZ, "concrete#b3aea0@0.4"); quadslab("bay", rect(28.2, -8.2, 31.5, -4.6), BZ, "concrete#b3aea0@0.4"); quadslab("bay", rect(28.2, -4.6, 31.5, 1.1), BZ, "concrete#b3aea0@0.4")
for x0, x1 in ((22.6, 27.0), (27.0, 31.4)): x = (x0 + x1) / 2; s.ramp((x, -11.4, land(x, -11.4) + 0.02), (x, -8.2, BZ), x1 - x0, "concrete#b3aea0@0.4")
s.ramp((29.85, 3.4, land(29.85, 3.4) + 0.02), (29.85, 1.1, BZ), 3.0, "concrete#b3aea0@0.4")
for x, y in ((31.2, -7.8), (31.2, -3.4), (31.2, 0.8), (26.4, -7.95), (28.55, 0.8)): p = kit.panel(f"baypost.{x}.{y}", "column", "steelColumn", (x, y, (3.2 - 0.6) / 2), 0, 0, (0.16, 3.8, 0.16), 0); p.mesh((x, y, 0)).box((-0.08, -0.08, 0), (0.08, 0.08, 3.2), "paint#c9382c@0.15", "z- z+")
P_("bayroof", [(26.1, -8.2), (31.5, -8.2), (31.5, 1.1), (28.2, 1.1), (28.2, -4.6), (26.1, -4.6)], 3.45, 0.25, "steelDeck", 1, GRAVEL, WHITE, kind="roof", shown=True, edge=WHITE)
f = Facade(kit, "baysign", (31.5, -8.2), (26.1, -8.2)); p = f.panel("baysign", 0.2, 5.2, 3.2, 3.85, "metalSheet", 0.12, 1, kind="parapet"); m = f.mesh(p); m.box((0.2, -0.12, 3.2), (5.2, 0, 3.85), "paint#c9382c@0.12"); m.text("EMERGENCY", (2.7, 0, 3.36), 0.36, "paint#f2f0e6@0!0.7", 0.02, right=(-1, 0, 0), fit=4.6)
for x, y in ((29.8, -6.4), (29.8, -1.6)): m = next(p for p in kit.panels if p.name.startswith("bayroof.")).mesh((0, 0, 0)); m.box((x - 0.6, y - 0.1, 3.14), (x + 0.6, y + 0.1, 3.2), "paint#fff1d8@0!0.8", "z+"); kit.light((x, y, 2.9), "#fff0d6", 800, 8, "walk")
def ambulance(x, y, z):
    """Box, cab, stripes, a light bar; the back doors stand open to the east (+x)."""
    AW, AR, BK, GL = "paint#e9e8e0@0.15", "paint#c9382c@0.1", "paint#1f2123@0.2", "paint#2f3a40@0.05"; kit_ = lambda n, x0, x1, hh, w=2.1: kit.panel(n, "parapet", "metalSheet", (x + (x0 + x1) / 2, y, z + hh / 2 + 0.15), 0, 0, (x1 - x0, hh - 0.3, w), 0, health=400).mesh((x, y, z))
    m = kit_("amb.box", 0.0, 3.6, 2.75); L_, H_ = 3.6, 2.75; m.box((0, -1.05, 0.45), (L_, -1.0, H_), AW, "y+ x- x+"); m.box((0, 1.0, 0.45), (L_, 1.05, H_), AW, "y- x- x+"); m.box((0, -1.05, H_ - 0.06), (L_, 1.05, H_), AW); m.box((0, -1.0, 0.45), (L_, 1.0, 0.55), "tileFloor#8f9391@0.2"); m.box((0, -1.05, 0.45), (0.06, 1.05, H_), AW)
    for o in (-1, 1): m.box((0.05, o * 1.05, 1.15), (L_, o * 1.056, 1.4), AR, "y-" if o > 0 else "y+"); m.box((0.05, o * 1.05, 1.46), (L_, o * 1.056, 1.52), "paint#2f5f86@0.1"); [m.box((1.9 - a, o * 1.05, 2.02 - c), (1.9 + a, o * 1.057, 2.02 + c), AR) for a, c in ((0.3, 0.1), (0.1, 0.3))]; m.upright([(0.1, 0.46), (L_, 0.46), (L_, H_ - 0.07), (0.1, H_ - 0.07)], o * 0.998, "paint#dcdcd2@0.1", -o)
    [m.box((L_, o * 1.05 - 0.02, 0.5), (L_ + 0.95, o * 1.05 + 0.02, H_ - 0.1), AW) for o in (-1, 1)]; m.box((0.5, 0.45, 0.55), (2.9, 0.95, 1.0), "paint#3f8f84@0.1", "z- y+"); [m.box((0.3, -1.0, zz), (3.0, -0.72, zz + 0.4), ("paint#e2e3dc@0.1", "paint#d5d6cd@0.1")[i % 2], "y-") for i, zz in enumerate((0.95, 1.4, 1.85))]; [m.box((L_ - 0.03, o * 0.8 - 0.1, H_ - 0.03), (L_ + 0.04, o * 0.8 + 0.1, H_ + 0.08), AR.replace("@0.1", "@0!0.3")) for o in (-1, 1)]; m.text("AMBULANCE", (1.8, -1.056, 2.42), 0.2, AR, 0.004, fit=2.6)
    m = kit_("amb.cab", -2.3, 0.0, 2.15, 2.0); prof = [(0.0, 0.45), (0.0, 2.15), (-0.75, 2.15), (-1.35, 1.35), (-2.25, 1.15), (-2.3, 0.45)]
    for (x0, z0), (x1, z1) in zip(prof[1:], prof[2:]): m.quad((x0, -1, z0), (x1, -1, z1), (x1, 1, z1), (x0, 1, z0), GL if (x0, x1) == (-0.75, -1.35) else AW, (-(z0 - z1) - 0.01, 0, 1) if z0 != z1 else (0, 0, 1))
    for o in (-1, 1): m.face([(a, o, c) for a, c in prof], AW, (0, o, 0)); m.face([(-0.12, o * 1.004, 1.4), (-0.12, o * 1.004, 1.98), (-0.72, o * 1.004, 1.98), (-1.12, o * 1.004, 1.4)], GL, (0, o, 0)); m.box((-2.28, o * 1.0, 1.02), (0, o * 1.006, 1.12), AR); m.box((-2.32, o * 0.75 - 0.15, 0.8), (-2.28, o * 0.75 + 0.15, 1.0), "paint#f4f1e2@0!0.2"); m.box((-1.0, o * 1.0, 1.35), (-0.85, o * 1.25, 1.6), BK)
    m.box((-0.62, -0.75, 2.15), (-0.3, 0.75, 2.28), "paint#c9382c@0!0.35", "z-"); m.box((-2.38, -0.95, 0.4), (-2.28, 0.95, 0.65), BK)
    for wx, n in ((-1.55, "amb.cab"), (2.5, "amb.box")): q = next(p for p in kit.panels if p.name == n).mesh((x, y, z)); [q.tube((wx, o * 0.78, 0.38), (wx, o * 1.06, 0.38), 0.38, BK, 12) or q.tube((wx, o * 1.05, 0.38), (wx, o * 1.07, 0.38), 0.2, "steel#a9adb0@0.2", 10) for o in (-1, 1)]
    q = kit.panel("amb.under", "parapet", "steelColumn", (x + 0.6, y, z + 0.24), 0, 0, (5.4, 0.42, 1.5), 0).mesh((x, y, z)); q.box((-2.1, -0.75, 0.2), (3.5, 0.75, 0.45), BK, "z+")
    for n in ("amb.box", "amb.cab"): next(p for p in kit.panels if p.name == n).props["supports"] = "amb.under"
ambulance(24.7, -6.9, BZ); kit.light((26.4, -6.9, 2.3), "#e9f2ff", 260, 5, "walk")
for i, (x, y) in enumerate(((31.0, 5.6), (31.0, 7.4 + 1.6))):  # bins of the clinic, on the north-east corner
    zz = land(x, y); m = fix(f"skip{i}", x, y + 0.6 * i, 0, 1.9, 1.2, 1.35, q90, "metalSheet", z=zz - 0.05); c = ("paint#3f6f4f@0.35", "paint#c9a13d@0.3")[i]; m.box((-0.92, -0.55, 0.12), (0.92, 0.55, 1.1), c, "z- z+"); m.quad((-0.95, -0.6, 1.1), (0.95, -0.6, 1.1), (0.95, 0.6, 1.35), (-0.95, 0.6, 1.35), "paint#2b2d2f@0.3", (0, -0.2, 1)); [m.box((sx * 0.8 - 0.05, sy * 0.4 - 0.08, 0), (sx * 0.8 + 0.05, sy * 0.4 + 0.08, 0.13), "paint#1f2123@0.2") for sx in (-1, 1) for sy in (-1, 1)]; m.box((-0.92, -0.56, 0.7), (0.92, -0.55, 0.78), "paint#e9e8e0@0.2")

# ---- On the flat roofs: units, ducts, hatches, vents.
unit("ahu0", O, 17.2, 2.6, 5.0, 2.2, 1.7, 0, 1); unit("ahu1", O, 23.6, 7.6, 3.6, 2.0, 1.5, 0, 0); unit("ahu2", O, 17.4, -9.6, 3.4, 2.0, 1.4, 0, 1); unit("ahu3", O, -19.2, -14.4, 3.0, 1.8, 1.2, 0, 1)
duct("duct.a", O, [(20.6, 2.6, UP + 0.5), (24.0, 2.6, UP + 0.5), (24.0, 5.8, UP + 0.5)]); duct("duct.b", O, [(17.2, 4.6, UP + 0.5), (17.2, 9.4, UP + 0.5)])
for i, (x, y) in enumerate(((14.2, 7.6), (26.0, -1.6), (13.6, -4.2), (8.4, -13.4), (-23.9, -4.0))): p = kit.panel(f"hatch.{i}", "parapet", "metalSheet", (x, y, UP + 0.3), 0, 0, (1.3, 0.6, 1.3), 2); m = p.mesh(None); m.box((-0.65, -0.65, -0.3), (0.65, 0.65, 0.18), "paint#e3e2dc@0.3", "z-"); m.box((-0.7, -0.7, 0.18), (0.7, 0.7, 0.28), "paint#a9c4cc@0.1!0.1", "z-")
for i, (x, y) in enumerate(((20.8, 10.6), (13.0, 10.6), (24.6, -3.0), (19.6, -12.6), (6.2, -12.8), (-17.0, -12.8))): p = kit.panel(f"vent.{i}", "column", "steelColumn", (x, y, UP + 0.45), 0, 0, (0.24, 0.9, 0.24), 2); p.mesh(None).lathe([(0.09, -0.45), (0.09, 0.3), (0.16, 0.32), (0.13, 0.45), (0.0, 0.45)], (0, 0, 0), "steel#9b9ea0@0.3", 9)
kit.light((20.5, -1.0, UP + 2.2), "#dfe8ff", 420, 9, "roof")
# A flag pole and a plate with the street number on the drive side; conduit and a tap on the back.
f = FN["s3"]; m = f.mesh(next(p for p in kit.panels if p.name == "s3.0.1")) ; m.text("298 STUDENT HEARTH DRIVE", (5.0, 0, 2.95), 0.16, "paint#3a3d3c@0.1", 0.02, right=(-1, 0, 0), fit=3.0)
f = FN["n3"]; m = f.mesh(next(p for p in kit.panels if p.name == "n3.0.5")); m.box((21.9 + 1.0, 0, 0.7), (21.9 + 1.7, 0.14, 1.7), "paint#8b9088@0.3", "y-"); m.box((23.2, 0, 1.7), (23.25, 0.05, 3.4), "paint#8b9088@0.3", "y-")

# The outer strip of the covered drive lies on its columns and nothing else.
for p in kit.panels:
    if p.name.startswith("canopy.o"): p.props["supports"] = ",".join(sorted((q.name for q in kit.panels if q.name.startswith("porch.") and q.kind == "column"), key=lambda n: abs(float(n.split(".", 1)[1]) - p.center[0]))[:2])
# A way up: the chest by the cab (0.95), the cab (2.25), the box of the ambulance (2.85), the bay roof (3.45), over the parapet.
m = fix("o2chest", 23.5, -8.42, 0, 1.3, 0.75, 0.95, 0, "metalSheet", z=0.05); m.box((-0.65, -0.36, 0), (0.65, 0.36, 0.9), "paint#c9a13d@0.2", "z-"); m.box((-0.67, -0.38, 0.9), (0.67, 0.38, 0.95), "paint#8a8f86@0.2"); m.text("OXYGEN", (0, -0.36, 0.42), 0.2, INK, 0.004, fit=1.1); [m.box((x, -0.38, 0.66), (x + 0.1, -0.36, 0.84), STEEL_, "y+") for x in (-0.45, 0.35)]
