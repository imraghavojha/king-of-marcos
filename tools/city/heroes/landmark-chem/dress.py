# Furniture, lamps, signs. Runs inside model.py after the walls between rooms.
INK, PAPER, BROWN_, BENCH, BLACK_, SS, BLUEB = "paint#23262a@0.05", "paint#ece8dc@0.08", "paint#5a3315@0.05", "paint#d5d1c4@0.1", "granite#26282a@0.1", "steel#9da1a3@0.1", "paint#2f5f86@0.15"
BOTTLES = (BROWN_, BROWN_, "paint#6b3d18@0.05", "paint#dfe6e4@0.05", BROWN_, "paint#3d6f8f@0.1")
q90 = math.pi / 2


def on(F, u, v, k): return b.on(*F(u, v), LV[k])
def bottle(F, m, u, v, z, r=0.045, hh=0.2, mat=BROWN_, label=True, n=6):
    """A reagent bottle: shoulders, a cap, a white label on the side it shows."""
    c = F(u, v, z); m.lathe([(r, 0), (r, hh * 0.62), (r * 0.42, hh * 0.8), (r * 0.42, hh)], c, mat, n); m.face([(c[0] + r * 0.46 * math.cos(2 * math.pi * i / n), c[1] + r * 0.46 * math.sin(2 * math.pi * i / n), z + hh) for i in range(n)], "paint#d8d5ca@0.1", (0, 0, 1))
    if label: F.box(m, (u - r * 0.72, v - r * 1.02, z + hh * 0.14), (u + r * 0.72, v + r * 1.02, z + hh * 0.5), PAPER, "z- z+ x- x+")
def blockbottle(F, m, u, v, z, w, hh, mat, out=-1, back=True):
    """The same from three metres: a round shouldered bottle of few sides. Without `back` only the half one can see."""
    n = 5 if back else 3; r = w * 0.54; t0 = -math.pi / 2 * -out if False else (math.pi / 2 if out > 0 else -math.pi / 2); step = 2 * math.pi / 5 if back else math.pi / 3; ang = [t0 + (i - n / 2) * step for i in range(n + 1)]; at_ = lambda a, q, h_: F(u + q * math.cos(a), v + q * math.sin(a), z + h_)
    for a, c in zip(ang, ang[1:]): nn = F.way(math.cos((a + c) / 2), math.sin((a + c) / 2), 0.3); m.face([at_(a, r, 0), at_(c, r, 0), at_(c, r, hh * 0.66), at_(a, r, hh * 0.66)], mat, nn); m.face([at_(a, r, hh * 0.66), at_(c, r, hh * 0.66), at_(c, r * 0.36, hh * 0.86), at_(a, r * 0.36, hh * 0.86)], mat, nn)
    q = r * math.cos(step / 2) + 0.002; m.face([F(u - w * 0.27, v + q * out, z + hh * 0.12), F(u + w * 0.27, v + q * out, z + hh * 0.12), F(u + w * 0.27, v + q * out, z + hh * 0.48), F(u - w * 0.27, v + q * out, z + hh * 0.48)], PAPER, F.way(0, out)); m.face([F(u - w * 0.21, v + w * 0.2 * out, z + hh * 0.84), F(u + w * 0.21, v + w * 0.2 * out, z + hh * 0.84), F(u + w * 0.21, v + w * 0.2 * out, z + hh), F(u - w * 0.21, v + w * 0.2 * out, z + hh)], "paint#cfcbbf@0.1", F.way(0, out))
def flask(F, m, u, v, z, r=0.06, fill="paint#4f8f7a@0.05", kind="cone"):
    """An Erlenmeyer or a round flask with a coloured liquid in it. The glass itself is only its rim and neck."""
    c = F(u, v, z)
    if kind == "cone": m.lathe([(r, 0), (r * 0.72, r * 0.75)], c, fill, 6); m.lathe([(r * 0.72, r * 0.75), (r * 0.26, r * 2.2)], c, "paint#d5e2df@0.03", 6)
    else: m.lathe([(r * 0.4, 0), (r, r)], c, fill, 7); m.lathe([(r, r), (r * 0.28, r * 1.9), (r * 0.25, r * 2.9)], c, "paint#d5e2df@0.03", 7)
def hood(F, name, u, v, k, turn=0.0, w=1.75, full=True):
    """A fume hood: cupboards, black worktop, a sash half up, a lit back with something left running, a duct to the ceiling."""
    G = lab.Frame(*F(u, v), F.angle + turn); z = LV[k]; top = CEILZ(k); hh = 2.45; p = kit.panel(name, "parapet", "metalSheet", (*G(0, 0), z + hh / 2), G.angle, 0, (w, hh, 0.86), k); m = p.mesh(None, True); a, lo = w / 2, -hh / 2; W_ = "paint#dcdad0@0.12"
    m.box((-a, -0.38, lo + 0.08), (a, 0.43, lo + 0.86), BENCH, "z- z+ y+"); m.box((-a, -0.43, lo + 0.86), (a, 0.43, lo + 0.92), BLACK_, "y+ z-"); m.box((-a, -0.4, lo + 2.02), (a, 0.43, lo + hh), W_, "y+ z-"); m.upright([(-a + 0.09, lo + 0.92), (a - 0.09, lo + 0.92), (a - 0.09, lo + 2.02), (-a + 0.09, lo + 2.02)], 0.38, "paint#dedcd2@0.1!0.05", -1)
    for o in (-1, 1): m.box((o * a, -0.4, lo + 0.92), (o * (a - 0.09), 0.43, lo + 2.02), W_, "z- z+ y+"); m.upright([(o * 0.02 + (0.0 if o > 0 else -a + 0.1), lo + 0.14), (o * 0.02 + (a - 0.1 if o > 0 else 0.0), lo + 0.14), (o * 0.02 + (a - 0.1 if o > 0 else 0.0), lo + 0.82), (o * 0.02 + (0.0 if o > 0 else -a + 0.1), lo + 0.82)], -0.385, "paint#c9c5b8@0.1", -1); m.box((o * 0.07 - 0.012, -0.41, lo + 0.55), (o * 0.07 + 0.012, -0.38, lo + 0.74), SS, "y+")
    sash = lo + 1.4 + (int(u * 7 + v * 3) % 3) * 0.12; m.box((-a + 0.09, -0.38, sash), (a - 0.09, -0.35, sash + 0.05), SS); m.upright([(-a + 0.09, sash + 0.05), (a - 0.09, sash + 0.05), (a - 0.09, lo + 2.02), (-a + 0.09, lo + 2.02)], -0.365, "paint#a9bcbc@0.03", -1); m.box((a - 0.3, -0.42, lo + 2.12), (a - 0.1, -0.4, lo + 2.26), "paint#6fd08a@0!0.4", "y+"); m.box((-a + 0.12, -0.42, lo + 2.1), (-a + 0.62, -0.4, lo + 2.28), "paint#c9a33a@0.1", "y+")
    if full and (int(u * 3) + int(v * 2)) % 2:
        L_ = lab.Frame(); t = lo + 0.92; n = int(u * 13 + v * 5) % 4
        if n == 0: m.tube((-0.25, 0.1, t), (-0.25, 0.1, t + 0.72), 0.008, SS, 4); flask(L_, m, -0.1, 0.08, t + 0.22, 0.075, "paint#8a3b2b@0.05", "round"); m.box((-0.2, -0.04, t), (0.02, 0.2, t + 0.12), "paint#e5e3da@0.1", "z-"); m.box((-0.26, 0.06, t + 0.44), (-0.09, 0.1, t + 0.46), SS)
        elif n == 1: [flask(L_, m, x, 0.05 + (i % 2) * 0.12, t, 0.055, ("paint#3f7f9a@0.05", "paint#b9892f@0.05", "paint#5d8a4a@0.05")[i]) for i, x in enumerate((-0.4, -0.15, 0.12))]
        elif n == 2: [bottle(L_, m, -0.5 + i * 0.16, 0.2, t, 0.05, 0.24, BOTTLES[i % 4]) for i in range(5)]; m.box((0.35, -0.05, t), (0.6, 0.2, t + 0.14), "paint#e5e3da@0.1", "z-")
        else: m.box((-0.45, 0.0, t), (0.1, 0.3, t + 0.05), "paint#8f3a30@0.1", "z-"); m.tube((0.3, 0.1, t), (0.3, 0.1, t + 0.6), 0.03, "paint#d5e2df@0.03", 6); m.box((0.24, 0.04, t), (0.36, 0.16, t + 0.02), SS)
    m.box((-0.3, -0.05, lo + hh), (0.3, 0.38, top - z + lo), "paint#d3d4ce@0.15", "z- z+"); return p


def island(F, name, u0, v0, u1, v1, k, seed=0, sink=True, stools=True, shelf_=True):
    """A bench along u for two rows of students: a shelf of bottles down the middle, gas taps, a sink at the end, stools."""
    z = LV[k]; r_ = random.Random(seed * 101 + int(u0 * 10) + k)
    def stuff(m, w, d, t):
        L_ = lab.Frame()
        if shelf_:
            for zz in (0.34, 0.66): m.box((-w / 2 + 0.7, -0.13, t + zz), (w / 2 - 0.35, 0.13, t + zz + 0.03), "paint#cfd2cd@0.05")
            n = max(2, round(w / 1.4)); [m.box((x - 0.02, -0.1, t), (x + 0.02, 0.1, t + 0.66), SS, "z- z+") for x in [-w / 2 + 0.72 + (w - 1.1) * i / (n - 1) for i in range(n)]]
            x = -w / 2 + 0.85
            while x < w / 2 - 0.5:
                if r_.random() < 0.44: blockbottle(L_, m, x, 0.05 * r_.choice((-1, 1)), t + (0.37 if r_.random() < 0.55 else 0.69), r_.uniform(0.07, 0.1), r_.uniform(0.15, 0.24), r_.choice(BOTTLES), r_.choice((-1, 1)))
                x += r_.uniform(0.16, 0.34)
        for i in range(max(1, int(w / 1.6))):
            for o in (-1, 1):
                x = -w / 2 + 1.1 + i * 1.6
                if x > w / 2 - 0.3: continue
                m.box((x - 0.03, o * 0.2 - 0.02, t), (x + 0.03, o * 0.2 + 0.02, t + 0.12), "paint#c2a13a@0.1", "z-")
                c_ = r_.random(); y = o * (d / 2 - 0.27)
                if c_ < 0.35: flask(L_, m, x + 0.3, y, t, 0.055, r_.choice(("paint#3f7f9a@0.05", "paint#b9892f@0.05", "paint#8a3b6b@0.05", "paint#5d8a4a@0.05")))
                elif c_ < 0.55: m.box((x + 0.15, y - 0.11, t), (x + 0.42, y + 0.11, t + 0.07), "paint#e5e3da@0.1", "z-"); m.box((x + 0.2, y - 0.08, t + 0.07), (x + 0.37, y + 0.08, t + 0.078), SS, "z-")
                elif c_ < 0.75: m.box((x + 0.05, y - 0.1, t), (x + 0.27, y + 0.18, t + 0.012), PAPER, "z-"); m.box((x + 0.1, y - 0.02, t + 0.012), (x + 0.24, y - 0.01, t + 0.02), "paint#2f4f86@0.1", "z-")
                elif c_ < 0.9: m.box((x + 0.1, y - 0.05, t + 0.07), (x + 0.4, y + 0.05, t + 0.08), "lumber#a8835a@0.1"); [m.tube((x + 0.13 + j * 0.06, y, t + 0.01), (x + 0.13 + j * 0.06, y, t + 0.15), 0.011, "paint#d5e2df@0.03" if j % 2 else "paint#b9892f@0.05", 3) for j in range(4)]
        if sink: m.box((-w / 2 + 0.12, -0.24, t + 0.001), (-w / 2 + 0.58, 0.24, t + 0.004), "steel#6f7476@0.1", "z-"); m.tube((-w / 2 + 0.35, 0.0, t), (-w / 2 + 0.35, 0.0, t + 0.36), 0.013, SS, 5); m.beam((-w / 2 + 0.35, 0, t + 0.36), (-w / 2 + 0.35, -0.17, t + 0.32), 0.02, 0.02, SS)
    p = workbench(h, name, F, u0, v0, u1, v1, z, k, top=BLACK_, h=0.92, body="planks#a8835a@0.1" if k == 3 else "paint#8d9a98@0.1", stuff=stuff); w = u1 - u0
    if stools:
        for i in range(max(1, int(w / 1.25))):
            for o in (-1, 1):
                if r_.random() < 0.5: continue
                stool(F, u0 + 0.8 + i * 1.25 + r_.uniform(-0.12, 0.12), (v0 if o < 0 else v1) + o * 0.32, k)
    return p
def stool(F, u, v, k, seat="lumber#9a764c@0.1"):
    c = F(u, v, LV[k]); m = b.on(*c); ring = [(c[0] + 0.17 * math.cos(i * math.pi / 3), c[1] + 0.17 * math.sin(i * math.pi / 3)) for i in range(6)]; m.face([(*p, c[2] + 0.64) for p in ring], seat, (0, 0, 1)); [m.quad((*p, c[2] + 0.6), (*q, c[2] + 0.6), (*q, c[2] + 0.64), (*p, c[2] + 0.64), seat, (p[0] + q[0] - 2 * c[0], p[1] + q[1] - 2 * c[1], 0)) for p, q in zip(ring, ring[1:] + ring[:1])]
    for i in range(3): m.beam((c[0] + 0.19 * math.cos(i * 2.094 + 0.4), c[1] + 0.19 * math.sin(i * 2.094 + 0.4), c[2]), (c[0] + 0.12 * math.cos(i * 2.094 + 0.4), c[1] + 0.12 * math.sin(i * 2.094 + 0.4), c[2] + 0.6), 0.022, 0.022, "paint#3b3e41@0.1", caps=False)


def wallbench(F, name, u0, v0, u1, v1, k, turn=0.0, uppers=True, seed=1, stuff_=None, glassy=True, top="paint#2d3032@0.05"):
    """Cupboards along a wall (the wall is at +v of its own frame) with glazed cupboards above."""
    c = F((u0 + u1) / 2, (v0 + v1) / 2); G = lab.Frame(*c, F.angle + turn); w, d = (u1 - u0, v1 - v0) if abs(math.sin(turn)) < 0.5 else (v1 - v0, u1 - u0); r_ = random.Random(seed)
    def stuff(m, w, d, t):
        L_ = lab.Frame(); m.box((-w / 2, d / 2 - 0.02, t), (w / 2, d / 2, t + 0.12), top, "z- y+")
        if stuff_: stuff_(m, w, d, t)
        else:
            x = -w / 2 + 0.3
            while x < w / 2 - 0.3:
                c_ = r_.random()
                if c_ < 0.3: m.box((x - 0.16, -0.05, t), (x + 0.16, 0.2, t + r_.uniform(0.2, 0.38)), r_.choice(("paint#d9dad4@0.1", "paint#7f929c@0.1", "paint#e5e3da@0.1")), "z-"); m.box((x - 0.12, -0.055, t + 0.05), (x + 0.02, -0.05, t + 0.12), "paint#5f9f76@0!0.3", "y+")
                elif c_ < 0.55: [blockbottle(L_, m, x + j * 0.1 - 0.1, 0.12, t, 0.08, r_.uniform(0.16, 0.24), r_.choice(BOTTLES)) for j in range(3)]
                elif c_ < 0.75: flask(L_, m, x, 0.05, t, 0.065, r_.choice(("paint#3f7f9a@0.05", "paint#b9892f@0.05", "paint#5d8a4a@0.05")))
                x += r_.uniform(0.45, 0.8)
        if uppers:
            m.box((-w / 2 + 0.05, d / 2 - 0.34, t + 0.62), (w / 2 - 0.05, d / 2, t + 1.42), "planks#a8835a@0.1" if k == 3 else "paint#d9dad4@0.1", "y+"); n = max(1, round(w / 0.9)); wd = (w - 0.1) / n
            for i in range(n):
                a = -w / 2 + 0.05 + wd * i; m.upright([(a + 0.05, t + 0.67), (a + wd - 0.05, t + 0.67), (a + wd - 0.05, t + 1.37), (a + 0.05, t + 1.37)], d / 2 - 0.342, "paint#2c3335@0.05", -1)
                for j, zz in enumerate((0.69, 1.03)):
                    x = a + 0.1
                    while x < a + wd - 0.12: g_ = r_.uniform(0.06, 0.1); m.upright([(x, t + zz), (x + g_, t + zz), (x + g_, t + zz + r_.uniform(0.12, 0.28)), (x, t + zz + r_.uniform(0.12, 0.28))], d / 2 - 0.345, r_.choice(BOTTLES + (PAPER, "paint#cfe0dc@0.05")), -1); x += g_ + r_.uniform(0.04, 0.14)
    return workbench(h, name, G, -w / 2, -d / 2, w / 2, d / 2, LV[k], k, top=top, h=0.92, body="planks#a8835a@0.1" if k == 3 else BENCH, stuff=stuff)


def shower(F, u, v, k, turn=0.0):
    """The emergency shower: yellow pipe, wide head, a triangle on a chain, an eye wash, a drain and a green sign. Pull it and it runs."""
    G = lab.Frame(*F(u, v), F.angle + turn); z = LV[k]; m = b.on(*G(0, -0.4), z); Y = "paint#e2b62c@0.15"; G_g = "paint#1f7a4a@0.08"
    m.tube(G(0, 0, z), G(0, 0, z + 2.35), 0.025, Y, 8); m.beam(G(0, 0, z + 2.33), G(0, -0.55, z + 2.33), 0.05, 0.05, Y); m.lathe([(0.03, 0.12), (0.14, 0.03), (0.15, 0.0), (0.0, 0.01)], G(0, -0.55, z + 2.2), Y, 12); m.beam(G(0.18, -0.42, z + 2.3), G(0.18, -0.42, z + 1.72), 0.008, 0.008, SS, up=(1, 0, 0), caps=False)
    for a, c in (((0.18, 1.72), (0.08, 1.56)), ((0.18, 1.72), (0.28, 1.56)), ((0.08, 1.56), (0.28, 1.56))): m.beam(G(a[0], -0.42, z + a[1]), G(c[0], -0.42, z + c[1]), 0.018, 0.018, "paint#c5392c@0.1", up=G.way(0, 1))
    m.lathe([(0.02, 0.0), (0.17, 0.07), (0.18, 0.1), (0.0, 0.05)], G(0, -0.22, z + 0.92), SS, 12); m.beam(G(0, 0, z + 0.92), G(0, -0.22, z + 0.94), 0.04, 0.04, Y)
    m.lathe([(0.14, 0.006), (0.0, 0.006)], G(0, -0.6, z), "steel#6f7476@0.2", 12); G.box(m, (-0.55, -1.15, z + 0.002), (0.55, -0.05, z + 0.005), "paint#c9b84a@0.4", "z- x- x+ y- y+")
    G.box(m, (-0.2, 0.0, z + 2.4), (0.2, 0.02, z + 2.75), G_g); G.box(m, (-0.03, -0.004, z + 2.47), (0.03, 0.0, z + 2.68), PAPER, "y+"); G.box(m, (-0.1, -0.004, z + 2.545), (0.1, 0.0, z + 2.605), PAPER, "y+")
    kit.place("Safety showers", f"Level {k}, under the head", G(0, -0.55, z), "pull the triangle: water puts out a burning player"); return G


def cylinder(m, x, y, z, color, hh=1.45, r=0.115, n=8, cap=True):
    """A gas bottle, chest high, with a valve and a coloured shoulder."""
    m.lathe([(r, 0), (r, hh * 0.8)], (x, y, z), "paint#6e7478@0.25" if color != "paint#b3201c@0.15" else color, n); m.lathe([(r, hh * 0.8), (r * 0.8, hh * 0.89), (r * 0.36, hh * 0.94)], (x, y, z), color, n); m.lathe([(r * 0.36, hh * 0.94), (r * 0.36, hh)] if not cap else [(r * 0.5, hh * 0.93), (r * 0.5, hh), (0, hh + 0.02)], (x, y, z), "steel#8a7a4a@0.2", 5)
GASES = ("paint#b3201c@0.15", "paint#2f7a48@0.15", "paint#2b2d30@0.15", "paint#d8d9d3@0.15", "paint#c9a13d@0.15")
def gasrow(F, name, u, v, k, n, turn=0.0, z=None, set_=None, chain=True):
    """Bottles in a row, chained. One panel, so a shot can set the row off."""
    z = LV[k] if z is None else z; G = lab.Frame(*F(u, v), F.angle + turn); w = n * 0.29; p = kit.panel(name, "parapet", "steelColumn", (*G(0, 0), z + 0.75), G.angle, 0, (w, 1.5, 0.3), k, set=set_, health=60); m = p.mesh((*G(0, 0), z), True)
    for i in range(n): cylinder(m, -w / 2 + 0.145 + i * 0.29, 0.02 * (i % 2), 0, GASES[(i * 7 + int(u) + k) % 5], 1.45 if i % 4 else 1.3)
    if chain: m.box((-w / 2, -0.145, 0.95), (w / 2, -0.13, 0.97), SS, "y+"); m.box((-w / 2, -0.145, 0.5), (w / 2, -0.13, 0.52), SS, "y+")
    kit.place("Gas bottles", name, G(0, -0.9, z), f"{n} bottles, red ones burn"); return p


# The table of the elements: number, column (1 to 18), row, kind.
ELS = ("H 1 1 0;He 18 1 7;Li 1 2 1;Be 2 2 2;B 13 2 5;C 14 2 6;N 15 2 6;O 16 2 6;F 17 2 8;Ne 18 2 7;Na 1 3 1;Mg 2 3 2;Al 13 3 4;Si 14 3 5;P 15 3 6;S 16 3 6;Cl 17 3 8;Ar 18 3 7;" + ";".join(f"{e} {i + 1} 4 {(1, 2)[i] if i < 2 else 3 if i < 12 else (4, 5, 5, 6, 8, 7)[i - 12]}" for i, e in enumerate("K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr".split())) + ";" + ";".join(f"{e} {i + 1} 5 {(1, 2)[i] if i < 2 else 3 if i < 12 else (4, 4, 5, 5, 8, 7)[i - 12]}" for i, e in enumerate("Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe".split())) + ";" + ";".join(f"{e} {i + 1} 6 {(1, 2, 9)[i] if i < 3 else 3 if i < 12 else (4, 4, 4, 5, 8, 7)[i - 12]}" for i, e in enumerate("Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn".split())) + ";" + ";".join(f"{e} {i + 1} 7 {(1, 2, 9)[i] if i < 3 else 3 if i < 12 else 4}" for i, e in enumerate("Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split())) + ";" + ";".join(f"{e} {i + 4} 8 9" for i, e in enumerate("Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu".split())) + ";" + ";".join(f"{e} {i + 4} 9 9" for i, e in enumerate("Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr".split()))).split(";")
ELC = ("paint#e8e2d0@0.05", "paint#c9584a@0.05", "paint#d98f3e@0.05", "paint#d8bf5a@0.05", "paint#7fa06a@0.05", "paint#5f9f98@0.05", "paint#5f8fb8@0.05", "paint#8f78b0@0.05", "paint#b06f95@0.05", "paint#b59a78@0.05")
def periodic(m, at, w, n, letters=True, title=True, backing="paint#f1eee4@0.05"):
    """`at(u, up, out)` gives points on the wall, u from the middle. Cells in colours; symbols where one can stand close."""
    c = w / 18.6; hh = c * 9.9; r = tuple(at(1, 0, 0)[i] - at(0, 0, 0)[i] for i in range(3))
    q = lambda a, lo, z0, z1, d, mat: m.face([at(a, z0, d), at(lo, z0, d), at(lo, z1, d), at(a, z1, d)], mat, n); q(-w / 2, w / 2, 0, hh, 0.012, backing)
    for e in ELS:
        s_, col, row, kd = e.split(); col, row = int(col), int(row); u = -w / 2 + 0.3 * c + (col - 1) * c; top = hh - 0.35 * c - (row - 1) * c - (0.35 * c if row > 7 else 0); q(u + 0.04 * c, u + 0.96 * c, top - 0.96 * c, top - 0.04 * c, 0.016, ELC[int(kd)])
        if letters: m.text(s_, at(u + c / 2, top - 0.68 * c, 0.016), 0.4 * c, INK, 0.003, right=r, fit=c * 0.95)
    if title and letters: m.text("PERIODIC TABLE OF THE ELEMENTS", at(-0.5 * c, hh - 0.95 * c, 0.013), 0.42 * c, INK, 0.003, right=r, fit=8.5 * c)
    return hh
def plate(F, u, v, k, out, text, name=None, w=0.34):
    """Room number and name beside a door."""
    m = on(F, u, v + 0.4 * out, k); z = LV[k] + 1.5; q = lambda a, c, d: F(u + a, v + d * out, z + c); m.face([q(-w / 2, -0.12, 0.012), q(w / 2, -0.12, 0.012), q(w / 2, 0.14, 0.012), q(-w / 2, 0.14, 0.012)], "paint#501214@0.05", F.way(0, out)); m.text(text, q(0, 0.01, 0.0), 0.085, "paint#eee8da@0.05", 0.015, right=F.way(-out, 0), fit=w)
    if name: m.text(name, q(0, -0.075, 0.0), 0.034, "paint#eee8da@0.05", 0.015, right=F.way(-out, 0), fit=w)
def lines(F, m, u, v, z, out, words, size=0.1, ink="paint#2f4f86@0.1", gap=0.17, fit=2.0): [m.text(t, F(u, v + 0.022 * out, z - i * gap), size, ink, 0.003, right=F.way(-out, 0), fit=fit) for i, t in enumerate(words)]
def bulbs(F, u0, u1, v, k, circuit, candela=1100, radius=9, light=True, hang=0.0): strip(kit, b, F, u0, u1, v, CEILZ(k), circuit, candela, radius, hang, light)
LEVEL = {0: "dock", 1: "level1", 2: "level2", 3: "level3", 4: "level4"}


# ---- Teaching labs on the third level: hoods along both side walls, wooden benches with black tops between them.
def teaching(name, F, u0, v0, u1, v1, k, islands, hoods0, hoods1, number, seed, board=None, along="u"):
    """Islands run along v; hoods stand on the walls u0 and u1 at the given places."""
    H = lab.Frame(F.x, F.y, F.angle + q90)  # its u is F's v, its v is minus F's u
    for i, v in enumerate(hoods0): hood(F, f"{name}.h{i}", u0 + 0.46, v, k, q90)
    for i, v in enumerate(hoods1): hood(F, f"{name}.g{i}", u1 - 0.46, v, k, -q90)
    for i, (u, a, c) in enumerate(islands): island(H, f"{name}.i{i}", a, -u - 0.68, c, -u + 0.68, k, seed + i)
    n = max(1, round((u1 - u0) / 4.4))
    for i in range(n): u = u0 + (u1 - u0) * (i + 0.5) / n; bulbs(lab.Frame(*F(u, 0), F.angle + q90), v0 + 0.8, v1 - 0.8, 0, k, LEVEL[k], 1300, 9.5)


teaching("t1", E, 0.62, 0.62, 14.1, 8.8, 3, [(4.1, 1.7, 7.2), (7.35, 1.7, 7.2), (10.6, 1.7, 7.2)], (4.8, 6.6), (2.0, 7.6), "301", 1)
teaching("t2", E, 14.3, 0.62, 25.3, 8.8, 3, [(17.9, 1.7, 7.2), (21.4, 1.7, 7.2)], (1.6, 7.4), (1.6, 3.4, 5.2, 7.0), "303", 5)
teaching("t3", E, 0.5, 11.8, 11.5, 20.5, 3, [(4.1, 13.0, 18.4), (7.7, 13.0, 18.4)], (13.6, 17.2), (13.4, 15.2, 17.0, 18.8), "302", 9)
teaching("t4", E, 16.7, 11.8, 30.4, 20.5, 3, [(20.4, 13.2, 18.8), (23.7, 13.2, 18.8), (27.0, 13.2, 18.8)], (15.9, 16.0 + 1.75) if False else (16.6, ), (13.2, 18.2), "304", 13)
V_ = lab.Frame(0, 0, q90)
for tag, x0, x1, sd in (("t5", -22.2, -9.1, 17), ("t6", -8.9, 4.1, 21)):  # long rooms on the street: hoods on the side walls and between the doors
    for i, y in enumerate((11.0, 12.8, 14.6)): hood(O, f"{tag}.h{i}", x0 + 0.46, y, 3, q90); hood(O, f"{tag}.g{i}", x1 - 0.46, y, 3, -q90)
    for i, y in enumerate((13.6,)): island(O, f"{tag}.i{i}", x0 + 2.6, y - 0.68, x1 - 2.6, y + 0.68, 3, sd + i)
    c = (x0 + x1) / 2; wallbench(O, f"{tag}.w", c - 1.7, CN + 0.1, c + 1.7, CN + 0.72, 3, math.pi, seed=sd); [bulbs(O, x0 + 0.8, x1 - 0.8, y, 3, "level3", 1300, 9.5) for y in (11.2, 14.4)]; [kit.light((x, 12.6, CEILZ(3) - 0.5), "#fff1dc", 900, 8, "level3") for x in (x0 + 3, x1 - 3)]
for F, u, v, turn in ((E, 9.2, 8.8, 0.0), (E, 20.2, 8.8, 0.0), (E, 5.3, 11.82, math.pi), (E, 23.9, 11.82, math.pi), (O, -18.0, CN + 0.1, math.pi), (O, -0.2, CN + 0.1, math.pi)): shower(F, u, v, 3, turn)
m = on(E, 7, 8.4, 3); whiteboard(E, m, 4.4, 8.2, 8.82, LV[3], -1); lines(E, m, 6.3, 8.82, LV[3] + 1.9, -1, ("TITRATION 7", "HCL AND NAOH GIVE NACL", "REPORT DUE JAN 19"), 0.1)
m = on(E, 23, 8.4, 3); whiteboard(E, m, 17.6, 19.6, 8.82, LV[3], -1); lines(E, m, 18.6, 8.82, LV[3] + 1.9, -1, ("COPPER AND BACK", "GOGGLES ON", "NO FOOD"), 0.12, "paint#a33a2a@0.1", fit=1.8)
m = on(E, 8, 12.2, 3); periodic(m, lambda u, z, o: E(7.6 - u, 11.8 + o, LV[3] + 1.05 + z), 3.2, E.way(0, 1), letters=False)
m = on(E, 27, 20.2, 3); periodic(m, lambda u, z, o: E(24.5 + u, 20.5 - o, LV[3] + 1.05 + z), 3.2, E.way(0, -1), letters=False)
wallbench(E, "t3.w", 5.2, 19.88, 9.6, 20.5, 3, 0.0, seed=33); wallbench(E, "t4.w", 17.8, 19.88, 21.6, 20.5, 3, 0.0, seed=35)

# The balance room: heavy stone tables, every balance in its own glass box, nobody else in the room to shake the floor.
for i, v in enumerate((1.6, 4.2)):
    def stuff(m, w, d, t):
        for j in range(4): x = -w / 2 + 0.55 + j * (w - 1.1) / 3; m.box((x - 0.12, -0.16, t), (x + 0.12, 0.2, t + 0.08), "paint#dddcd4@0.08", "z-"); m.lathe([(0.055, 0.08), (0.055, 0.095), (0, 0.095)], (x, 0.04, t), SS, 10); [m.box((x + a - 0.006, y - 0.006, t + 0.08), (x + a + 0.006, y + 0.006, t + 0.34), SS, "z-") for a in (-0.11, 0.11) for y in (-0.05, 0.18)]; m.box((x - 0.116, -0.056, t + 0.34), (x + 0.116, 0.186, t + 0.35), "paint#c9d6d4@0.03"); m.upright([(x - 0.07, t + 0.02), (x + 0.07, t + 0.02), (x + 0.07, t + 0.06), (x - 0.07, t + 0.06)], -0.162, "paint#7fd0a0@0!0.5", -1); m.box((x + 0.18, -0.1, t), (x + 0.24, 0.02, t + 0.1), "paint#5a7f9a@0.1", "z-")
    workbench(h, f"balance.{i}", E, 26.0, v, 29.9, v + 0.75, LV[3], 3, top="granite#77736b@0.05", h=0.86, body="concrete#a9a499@0.15", stuff=stuff); [stool(E, 26.6 + j * 1.1, v + 1.1, 3) for j in range(3)]
wallbench(E, "balance.w", 26.0, 8.18, 26.95, 8.8, 3, 0.0, seed=41); bulbs(E, 26.2, 29.8, 3.4, 3, "level3", 900, 8); m = on(E, 28.6, 8.4, 3); lines(E, m, 29.0, 8.82, LV[3] + 1.9, -1, ("SHUT THE DOOR", "SOFTLY"), 0.11, "paint#a33a2a@0.1", fit=1.6)

# The stockroom: steel shelves full of brown bottles, seen through a grille in the corridor.
def bottlerack(F, name, u, v, k, w=2.4, turn=0.0, seed=0, z=None, set_=None, high=2.1, both=False):
    G = lab.Frame(*F(u, v), F.angle + turn); z = LV[k] if z is None else z; p = kit.panel(name, "parapet", "metalSheet", (*G(0, 0), z + high / 2), G.angle, 0, (w, high, 0.5), k, set=set_); m = p.mesh((*G(0, 0), z), True); r_ = random.Random(seed); L_ = lab.Frame()
    for x in (-w / 2 + 0.02, w / 2 - 0.02): [m.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, high), "steel#7d8284@0.2", "z-") for y in (-0.23, 0.23)]
    for i in range(4):
        zz = 0.12 + i * 0.52; m.box((-w / 2, -0.25, zz), (w / 2, 0.25, zz + 0.03), "steel#8d9294@0.2", "x- x+"); m.box((-w / 2, -0.25, zz + 0.09), (w / 2, -0.24, zz + 0.11), "steel#7d8284@0.2", "y+ x- x+"); x = -w / 2 + 0.12
        while x < w / 2 - 0.1:
            big = i < 2; g_ = r_.uniform(0.14, 0.18) if big else r_.uniform(0.1, 0.14)
            if r_.random() < 0.58: blockbottle(L_, m, x, (0.0 if both else -0.1) + r_.uniform(-0.03, 0.03), zz + 0.03, g_ * 0.92, r_.uniform(0.28, 0.33) if big else r_.uniform(0.15, 0.25), r_.choice(BOTTLES[:3] + (BROWN_, "paint#dfe6e4@0.05")), -1 if i % 2 or not both else 1, both)
            x += g_ * 1.2 + 0.03
    return p
JF = lab.Frame(*E(UE, 0), E.angle)
for i in range(4): bottlerack(E, f"stock.{i}", 19.0 + i * 2.6, 21.1, 3, 2.4, math.pi, 50 + i)
for i, (u, v) in enumerate(((20.6, 24.0), (23.4, 24.0))): bottlerack(E, f"stock.a{i}", u, v, 3, 2.4, 0, 60 + i, both=True)
p = kit.panel("grille", "rail", "railing", (*E(UE, 23.6), LV[3] + 1.55), E.angle + q90, 0, (2.36, 1.22, 0.05), 3, supports="grille.counter"); m = p.mesh(None, True); [m.box((x - 0.006, -0.01, -0.6), (x + 0.006, 0.01, 0.6), "steel#6f7476@0.2", "z- z+") for x in [-1.15 + i * 0.1 for i in range(24)]]; [m.box((-1.18, -0.012, zz - 0.012), (1.18, 0.012, zz + 0.012), "steel#6f7476@0.2") for zz in (-0.25, 0.1, 0.45)]
workbench(h, "grille.counter", lab.Frame(*E(UE, 23.6), E.angle + q90), -1.17, -0.36, 1.17, 0.36, LV[3], 3, top="planks#8a6a49@0.1", h=0.93, body="planks#a58a68@0.1"); m = on(E, UE - 1, 23.6, 3); lines(lab.Frame(*E(UE, 23.6), E.angle + q90), m, 0, 0.09, LV[3] + 2.45, 1, ("STOCKROOM",), 0.17, INK)
bulbs(E, 18.2, 26.0, 22.6, 3, "level3", 1100, 9); bulbs(E, 18.2, 26.0, 25.4, 3, "level3", 1100, 9, True)
# Glass washing, the instructors' corner, analytical instruments, and the west room.
def sinks(m, w, d, t): [(m.box((x - 0.35, -0.26, t + 0.001), (x + 0.35, 0.16, t + 0.004), "steel#6f7476@0.1", "z-"), m.tube((x, 0.22, t), (x, 0.22, t + 0.4), 0.014, SS, 5), m.beam((x, 0.22, t + 0.4), (x, 0.0, t + 0.36), 0.02, 0.02, SS)) for x in (-w / 4, w / 4)]; [m.tube((-w / 2 + 0.2 + i * 0.12, 0.25, t + 0.3 + (i % 3) * 0.18), (-w / 2 + 0.2 + i * 0.12, 0.05, t + 0.38 + (i % 3) * 0.18), 0.035, "paint#d5e2df@0.03", 6) for i in range(int(w / 0.12) - 3) if i % 5]
wallbench(O, "wash.0", -11.4, 0.55, -7.2, 1.2, 3, math.pi, uppers=False, stuff_=sinks, top=SS); wallbench(O, "wash.1", -12.75, 1.6, -12.1, 5.6, 3, q90, seed=44); bulbs(O, -11.6, -6.8, 3.4, 3, "level3", 1100, 9)
def device(F, m, u, v, z, w, d, hh, color="paint#d9dad4@0.1", screen_=True):
    F.box(m, (u - w / 2, v - d / 2, z), (u + w / 2, v + d / 2, z + hh), color, "z-"); F.box(m, (u - w / 2 + 0.04, v - d / 2 - 0.004, z + 0.05), (u + w * 0.1, v - d / 2, z + hh * 0.5), "paint#4d565b@0.1", "y+")
    if screen_: F.box(m, (u + w * 0.18, v - d / 2 - 0.006, z + hh * 0.55), (u + w * 0.42, v - d / 2, z + hh * 0.85), "paint#6fb0a0@0!0.5", "y+")
def instruments(m, w, d, t): L_ = lab.Frame(); [device(L_, m, -w / 2 + 0.5 + i * 1.05, 0.05, t, 0.6, 0.5, (0.55, 0.38, 0.72)[i % 3], ("paint#d9dad4@0.1", "paint#c5cdd0@0.1")[i % 2]) for i in range(int(w / 1.05))]
wallbench(E, "ana.0", 0.62, 21.4, 1.35, 29.4, 3, q90, uppers=False, stuff_=instruments, top="paint#cfd2cd@0.05"); island(lab.Frame(E.x, E.y, E.angle + q90), "ana.1", 23.0, -5.6, 28.4, -4.4, 3, 71, sink=False, shelf_=False); island(lab.Frame(E.x, E.y, E.angle + q90), "ana.2", 23.0, -10.2, 28.4, -8.9, 3, 73)
for v in (23.0, 27.5): bulbs(E, 2.2, 12.8, v, 3, "level3", 1200, 9.5)
wallbench(O, "poly.0", -21.8, 0.7, -17.0, 1.4, 3, math.pi, uppers=False, seed=47); island(O, "poly.1", -21.0, 3.0, -17.4, 4.3, 3, 75); bulbs(O, -21.6, -16.8, 3.0, 3, "level3", 1000, 9)
KW = lab.Frame(*Q[8], math.atan2(Q[7][1] - Q[8][1], Q[7][0] - Q[8][0]))  # along the north-west wall
for k in (3, 4): island(KW, f"west{k}.0", 2.0, -4.4, 8.6, -3.1, k, 77 + k); [hood(O, f"west{k}.h{i}", XW - 0.6, y, k, -q90) for i, y in enumerate((10.4, 12.2, 14.0)[: 6 - k])]; bulbs(KW, 1.0, 9.0, -2.2, k, LEVEL[k], 1200, 9.5); bulbs(KW, 0.6, 6.0, -6.6, k, LEVEL[k], 1000, 9)
