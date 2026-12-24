# Stairs, the lobby's glass, the lecture hall and the walls between rooms. Runs inside model.py.
import re  # noqa: E402
parts.slim_doors(b)
TREAD = "granite#8f8a7f@0.15"
for k in range(5): switchback(h, f"west.{k}", Wf, 0, 0, LV[k], LV[k + 1], k, tread=TREAD)
Tf = lab.Frame(*E(-3.87, 7.9), E.angle + math.pi)
for k in (2, 3, 4): switchback(h, f"tower.{k}", Tf, 0, 0, LV[k], LV[k + 1], k, wide=1.3, landing=1.4, tread=TREAD)
SC = (SU0 + SU1) / 2
flight(h, "grand", E(SC, SV0 + 0.1, B_), E(SC, SV1 - 0.1, C_), 1.95, 2, tread="granite#cfc8b8@0.05")

# ---- The glass wall of the lobby behind the piers, and the stone wall with the name.
UG = 8.2; GH = C_ - 0.4 - B_
g = Facade(kit, "lobby", E(UL - 0.35, VG), E(UG, VG)); sh.facades.append(g); marks = [0, 2.4, 4.8, 6.9, 9.3, 11.7, 14.1, 16.2, 18.6, 20.7, g.length]; DR = (2, 6, 8)
for i, (s0, s1) in enumerate(zip(marks, marks[1:])):
    dr = i in DR; c, w = (s0 + s1) / 2, (s1 - s0) / 2; zt = B_ + 2.6
    p = g.panel(f"lobby.{i}", s0, s1, B_, zt, "metalDoor" if dr else "curtainWall", 0.12, 2, kind="door" if dr else "window"); lab.glaze(g.mesh(p), Arch(c, w, zt, "flat"), B_, 0, 2, 1, FRAME, "clear", dr)
    if dr: q = g.mesh(p); [q.upright([(c + o * 0.5 * w - 0.22, B_ + 1.45), (c + o * 0.5 * w + 0.22, B_ + 1.45), (c + o * 0.5 * w + 0.22, B_ + 1.55), (c + o * 0.5 * w - 0.22, B_ + 1.55)], 0.0, "paint#d9e2df@0.05") for o in (-1, 1)]
    p = g.panel(f"lobby.t{i}", s0, s1, zt, B_ + GH, "curtainWall", 0.12, 2, kind="window"); lab.glaze(g.mesh(p), Arch(c, w, B_ + GH, "flat"), zt, 0, 2, 1, FRAME, "clear")
under_ = [p for p in kit.panels if p.name.startswith("b1.")]
for p in kit.panels:
    if p.name.startswith("lobby."): p.props["supports"] = min(under_, key=lambda q: math.dist(q.center[:2], p.center[:2])).name if ".t" not in p.name else p.name.replace(".t", ".")
f = Facade(kit, "name", E(UG, VG - 0.3), E(0.4, VG - 0.3)); n = f.length
for i in range(3):
    s0, s1 = n * i / 3, n * (i + 1) / 3; p = f.panel(f"name.{i}", s0, s1, B_ - 0.4, B_ + GH, "limestone", 0.5, 2); m = f.mesh(p); m.upright([(s0, B_), (s1, B_), (s1, B_ + 3.0), (s0, B_ + 3.0)], 0, STONE); m.quad((s0, 0, B_ + 3.0), (s1, 0, B_ + 3.0), (s1, -0.42, B_ + 3.0), (s0, -0.42, B_ + 3.0), "gravelRoof#3d2e22@0.6", (0, 0, 1)); m.upright([(s0, B_ + 3.0), (s1, B_ + 3.0), (s1, B_ + GH), (s0, B_ + GH)], -0.42, "paint#5a5a55@0.2"); f.mesh(p, True).upright([(s0, B_), (s1, B_), (s1, B_ + GH), (s0, B_ + GH)], -0.5, WALL, -1)
    if i: m.box((s0 - 0.006, 0, B_), (s0 + 0.006, 0.003, B_ + 3.0), "paint#8f887a@0.2", "y- z- z+")
    if i == 0: m.quad((0, 0, B_), (0, -0.5, B_), (0, -0.5, B_ + GH), (0, 0, B_ + GH), STONE, (-1, 0, 0))
    if i == 1: m.text(NAME, (n / 2, 0, B_ + 1.55), 0.62, "paint#17181a@0.05", 0.03, right=(-1, 0, 0), fit=n, solid=0.028)
import random  # noqa: E402
rnd = random.Random(9)
def ivy(f, name, s0, s1, top, y, drops, long_=(0.6, 1.9), colors=("canvas#4b5a34@0.2", "canvas#5f6a3a@0.2", "canvas#39482c@0.2", "canvas#7a5a34@0.2")):
    """Hanging ivy: thin stems with leaves of two triangles, each drop another length."""
    for i in range(drops):
        s_ = s0 + (s1 - s0) * (i + rnd.random()) / drops; host = next(p for p in kit.panels if p.name.startswith(name) and p.kind in ("wall", "parapet") and abs((p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1] - s_) <= p.props["size"][0] / 2 + 0.01); m = f.mesh(host, False, "ivy"); l = rnd.uniform(*long_); m.box((s_ - 0.006, y, top - l), (s_ + 0.006, y + 0.012, top + 0.04), "canvas#4a3d2a@0.2", "z- z+ y-")
        for j in range(int(l / 0.13)):
            z = top - j * 0.13 + rnd.uniform(-0.04, 0.04); x = s_ + rnd.uniform(-0.09, 0.09); r = rnd.uniform(0.045, 0.085); o = y + rnd.uniform(0.02, 0.09); c_ = colors[(i + j * 3) % (len(colors) if rnd.random() < 0.2 else 3)]; m.face([(x, o, z + r), (x - r, o + 0.02, z), (x, o + 0.035, z - r * 1.2), (x + r, o + 0.01, z)], c_, (0, 1, 0.2))
for p in kit.panels:
    if p.name.startswith("name."): footed(p)
ivy(f, "name.", 0.15, n - 0.15, B_ + 3.02, 0.0, 34)

# ---- The lecture hall falls from the lobby to the street level: ten rows, an aisle on both sides.
HA, HF = 12.3, 22.3; ROWS = 11; DZ = (B_ - A_) / ROWS; DV = (HF - HA) / ROWS; S0, S1 = 19.2, 28.85; HC = C_ - 0.4
HL = Looks("paint#d9d2c0@0.06", "planks#8b6944@0.08", "planks#5f452c@0.1", "paint#3c3e40@0.1", "planks#7a5a39@0.08", "paint#3e4143@0.1", 2.1)
HX = UL - 0.42
concrete("hall.w0", E(HU, HV0), E(HU, HV1), A_, B_, 0, looks=HL); concrete("hall.w1", E(HU, HV0), E(HU, HV1), B_, HC, 2, looks=HL)
concrete("hall.s", E(HU, HV0), E(HX, HV0), B_, HC, 2, [{"at": 1.55, "wide": 1.5, "high": 2.35, "leaf": "open", "panels": "slim", "casing": 0.08}, {"at": 11.6, "wide": 1.5, "high": 2.35, "leaf": "open", "panels": "slim", "casing": 0.08, "hinge": 1}], looks=HL)
concrete("hall.n0", E(HU, HV1), E(HX, HV1), A_, B_, 0, [{"at": 1.5, "wide": 1.5, "high": 2.35, "leaf": "open", "panels": "slim", "casing": 0.08}, {"at": 9.0, "wide": 1.2, "high": 2.3, "leaf": "open", "panels": "slim", "casing": 0.08, "swing": -1}], looks=HL); concrete("hall.n1", E(HU, HV1), E(HX, HV1), B_, HC, 2, looks=HL)
for p in kit.panels:
    if p.name.startswith("hall.s"): footed(p)
egrid("hall.back", [(HU + 0.15, HV0, HX, HA)], B_, 4.3, "slab", 0, "carpet#5a4236@0.2", None)
CARPET_H = "carpet#5a4236@0.2"
for i in range(ROWS - 1):
    z = B_ - DZ * (i + 1); v0 = HA + DV * i; p = slab4(kit, b, f"tier.{i}", [E(S0, v0), E(S1, v0), E(S1, v0 + DV + 0.02), E(S0, v0 + DV + 0.02)], z, max(0.4, z + 1.4), "slab", 0, CARPET_H, None, "concrete#8f8a80@0.2")
for tag, u in (("l", (HU + 0.15 + S0) / 2), ("r", (S1 + HX) / 2)): b.stairs(f"aisle.{tag}", E(u, HF, A_), E(u, HA, B_), S0 - HU - 0.15 if tag == "l" else HX - S1, 0, CARPET_H, riser="paint#c9a24a@0.1", stringer="concrete#8f8a80@0.2", steps=ROWS * 2 + 2, build="slab")

# ---- Walls between rooms. Each level has its own colour round the walls.
LOOK = {0: Looks("block#b9b4a6@0.3", None, None, "paint#c2a13a@0.2", "paint#6b6f70@0.2", None), 1: Looks("block#cfcabb@0.2", "paint#7d8a86@0.15", "paint#59645f@0.1", "paint#4a5052@0.1", "paint#66706e@0.15", None, 1.25), 2: Looks("paint#e6e0d1@0.05", None, None, "planks#7a5a39@0.08", "planks#8a6a49@0.08", "planks#6d5033@0.1"), 3: Looks("paint#e8e8e2@0.06", "paint#5f8d8c@0.08", "paint#3f6a6a@0.1", "paint#4c5254@0.1", "planks#a58a68@0.08", None, 0.95), 4: Looks("paint#ebe4d2@0.06", "paint#b9893d@0.1", "paint#7c3a2c@0.1", "paint#4c4a46@0.1", "planks#a58a68@0.08", None, 0.45)}
def D_r(at, wide=1.15, leaf="open", **more): return {"at": at, "wide": wide, "high": 2.25, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **more}
def Op(at, wide=2.0, high=2.6): return {"at": at, "wide": wide, "high": high, "leaf": None, "casing": 0.06}
CEILZ = lambda k: LV[k + 1] - (0.4 if k < 4 else 0.35)
CORRIDOR = {"n": (False, True), "s": (True, False), "nx": (False, False), "sx": (False, False), "fw": (True, False), "fe": (True, False), "wl": (False, True), "el": (False, True), "fm": (False, False), "fn": (False, False), "cy": (False, False), "jw": (True, False), "je": (True, False), "j": (True, False), "jx": (False, False)}  # colour only where the corridor is
def P(name, a, z, k, doors=(), F=O, **more):
    key = re.sub(r"\d.*$", "", name) if name[0] in "ns" and name[1:2] not in "t" else name.split(".")[-1]; sides = more.setdefault("dado", CORRIDOR.get(key, (True, True))); doors = [{"swing": -1, **q} if sides == (True, False) else q for q in doors]; return b.partition(name, F(*a), F(*z), LV[k], CEILZ(k), k, doors, thick=0.16, looks=LOOK[k], **more)
def glassfront(name, a, z, k, doors=(), F=O, sill=0.0, top=2.5, pitch=2.5):
    """A storefront between a corridor and a room. `doors` are the numbers of the panes that open."""
    g = Facade(kit, name, F(*a), F(*z)); n = max(1, round(g.length / pitch)); hi = CEILZ(k); W_ = LOOK[k].wall
    for j in range(n):
        s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; dr = j in doors; w = (s1 - s0) / 2 - 0.05; lo = LV[k] + (0 if dr else sill); ar = Arch(c, w, LV[k] + top, "flat")
        p = g.panel(f"{name}.{j}", s0, s1, LV[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, lo, c + w, LV[k] + top)); m = g.mesh(p, True); [m.pierced(s0, s1, LV[k], hi, 0.08 * o, W_, ar, lo, o) for o in (1, -1)]; m.reveal(ar, lo, -0.08, 0.08, FRAME)
        q = g.panel(f"{name}.{j}{'d' if dr else 'w'}", c - w, c + w, lo, LV[k] + top, "metalDoor" if dr else "glass", 0.08, k, kind="door" if dr else "window", out=0.04); lab.glaze(g.mesh(q, True), ar, lo, 0.04, 2, 1, FRAME, "clear", dr)
CS, CN = 6.6, 9.4; UW, UE = 14.2, 16.6  # corridors: the bar's between y CS and CN, the block's between u UW and UE
JW, JE = E(UW, (CS + 24.639 - E.s * UW) / E.c), E(UE, (CN + 24.639 - E.s * UE) / E.c)  # where the two meet
YN, YS = 16.0, 0.1; XW = -22.3
def bar(k, north, south, nd, sd, west=((1.4,),)):
    """The rooms along the street and the court: walls at `north` and `south`, doors at x."""
    P(f"n{k}", (XW, CN), (JE[0], CN), k, [D_r(x - XW) for x in nd]); 
    for i, x in enumerate(north): P(f"nx{k}.{i}", (x, CN), (x, YN), k, [D_r(5.4, leaf=None)] if (i + k) % 2 == 0 else [])
    P(f"s{k}a", (XW, CS), (WX - 1.75, CS), k, [D_r(2.6)]); P(f"s{k}b", (WX + 1.75, CS), (JW[0], CS), k, [D_r(x - WX - 1.75) for x in sd]); P(f"stw{k}a", (WX - 1.75, YS), (WX - 1.75, CS), k); P(f"stw{k}b", (WX + 1.75, YS), (WX + 1.75, CS), k)
    for i, x in enumerate(south): P(f"sx{k}.{i}", (x, YS), (x, CS), k, [D_r(1.0, leaf=None)] if (i + k) % 2 else [])
    P(f"we{k}", (XW, 0.0), (XW, YN), k, [D_r(8.0, 1.5)])
# Dock.
concrete("cut.wall", E(0.4, 20.05), E(UW + 0.1, 20.05), A_, B_ - 0.3, 0, looks=LOOK[1])
concrete("dock.cut", (XG - 0.12, 16.3), (XG - 0.12, GS), G_, A_ - 0.35, 0, looks=LOOK[0])
concrete("dock.back", (-23.9, GS), (XG, GS), G_, A_ - 0.35, 0, looks=LOOK[0]); concrete("solv.back", E(US, 20.0), E(US, 33.6), A_, B_ - 0.4, 0, looks=LOOK[1])
b.partition("dock.w", (-23.9, GS), (-23.9, 16.2), G_, A_ - 0.35, 0, thick=0.3, build="block", looks=LOOK[0], dado=(False, False))
b.partition("dock.s", (-23.8, 7.4), (WX + 1.8, 7.4), G_, A_ - 0.35, 0, [{"at": 2.0, "wide": 1.3, "high": 2.3, "leaf": "open", "panels": "slim"}, {"at": 9.2, "wide": 1.6, "high": 2.4, "leaf": None}], thick=0.2, build="block", looks=LOOK[0], dado=(False, False))
b.partition("dock.e", (WX + 1.8, GS), (WX + 1.8, 7.4), G_, A_ - 0.35, 0, [{"at": 2.0, "wide": 1.3, "high": 2.3, "leaf": "open", "panels": "slim"}], thick=0.2, build="block", looks=LOOK[0], dado=(False, False)); b.partition("dock.x", (WX - 1.8, GS), (WX - 1.8, 7.4), G_, A_ - 0.35, 0, [{"at": 3.55, "wide": 1.15, "high": 2.3, "leaf": None, "casing": 0.06}], thick=0.2, build="block", looks=LOOK[0], dado=(False, False))
# Level A, to the street and the court.
bar(1, (-9.0, 2.0), (-9.2, -1.6), (-17.2, -12.0, -3.4, 4.6), (-11.8, -4.2, 3.0)); P("a.f", (JE[0], CN), (JE[0], YN), 1, [D_r(3.0, 1.5, None)])
P("a.j", JW, E(UW, 20.2), 1, [D_r(3.2)]); P("a.k", E(UW, 20.15), E(HU - 0.15, 20.15), 1); P("a.p", (17.5, 9.9), (17.5, YN), 1, [D_r(4.2)])
# Level B, the lobby's.
bar(2, (-15.6, -9.0, -2.4, 4.2), (-6.8, -1.0), (-20.2, -12.2, -7.4, 1.4, 7.4), (-9.0, -4.2, 2.4)); P("b.x", (JE[0], CN), (JE[0], YN), 2, [D_r(4.6)])
P("b.jw", JW, E(UW, 20.0), 2, [D_r(3.0)]); P("b.je", E(UE + 0.6, HV1), JE, 2, [D_r(1.4, 1.5)]); P("b.sb", (0.45, 20.0), (UW, 20.0), 2, [D_r(2.4)], E)
glassfront("study", (11.55, 10.2), (11.55, 20.0), 2, (0, 2), E); P("study.s", (0.45, 10.2), (11.55, 10.2), 2, [Op(8.0, 3.2, 2.7)], E)
# Levels C and D.
for k in (3, 4):
    P(f"u{k}.fw", (0.6, 8.9), (UW, 8.9), k, [D_r(2.4), D_r(11.6)], E); P(f"u{k}.fe", (UW, 8.9), (30.5, 8.9), k, [D_r(2.0), D_r(9.4), D_r(13.6)], E); P(f"u{k}.fm", (UW, 0.55), (UW, 8.9), k, [D_r(4.4)] if k == 3 else [], E); P(f"u{k}.fn", (25.4, 0.55), (25.4, 8.9), k, [], E)
    P(f"u{k}.wl", (0.4, 11.7), (SU0 - 0.1 if k == 3 else UW, 11.7), k, [D_r(2.2), D_r(9.6)], E); P(f"u{k}.el", (UE, 11.7), (30.5, 11.7), k, [D_r(2.4), D_r(11.6)], E)
    P(f"u{k}.cw", (SU0 - 0.1, 11.7), (SU0 - 0.1, 20.6), k, [], E) if k == 3 else P("u4.cw", (UW, 11.7), (UW, 20.6), k, [D_r(4.6)], E)
    P(f"u{k}.cx", (0.4, 20.6), (UW, 20.6), k, [D_r(3.0, leaf=None)], E); P(f"u{k}.cy", (UE, 20.6), (30.5, 20.6), k, [D_r(12.2, leaf=None)], E); P(f"u{k}.jw", JW, E(UW, 20.6), k, [D_r(3.4)])
    P(f"u{k}.je", E(UE, 11.7), JE, k, [D_r(2.6), D_r(7.0), D_r(13.4)] if k == 4 else [D_r(2.6), D_r(7.0), Op(11.9, 2.4, 2.2), D_r(15.4)]); P(f"u{k}.jx", (JE[0], CN), (JE[0], YN), k)
bar(3, (-9.0, 4.2), (-6.0,), (-20.2, -12.2, -7.0, 2.2, 7.4), (-9.4, 1.4)); bar(4, (-15.6, -9.0, -2.4, 4.2), (-6.0,), (-20.2, -12.2, -4.2, 1.4, 7.4), (-9.4, 1.4))
