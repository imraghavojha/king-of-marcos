# What everybody on a floor shares: the lounges in the middle of the long wings, the common rooms in the towers, the corner rooms, the laundries, and what hangs and lies in the corridors.
COMMON = {n: Commons(h, n, X.L[:-1], [z - 0.28 for z in X.L[1:]]) for n, X in WINGS.items()}
# The lounges: the outer side is where people sit, the court side where they cook and work.
OUTER = {"n": (None, "army", "tv", "read", "tv", "study"), "s": (None, "tv", "study", "read", "tv", "army", "tv")}; INNER = {"n": (None, "cook", "study", "cook", "mattress", "cook"), "s": (None, "cook", "mattress", "cook", "study", "cook", "read")}
for n in ("n", "s"):
    X, C_ = WINGS[n], COMMON[n]; j = MIDDLE[n]; u0, u1 = X.marks[j], X.marks[j + 1]; um, w = (u0 + u1) / 2, u1 - u0 - 0.12; v = reach(X, um)
    for k in range(1, K_OF[n]): C_.room(X.at(um, v - 0.3, math.pi), w, v - 0.36 - X.C1, k, OUTER[n][k], k * 5 + len(n) + (n == "s") * 3, lamp=True if k % 3 else "off"); C_.room(X.at(um, 0.3), w, X.C0 - 0.36, k, INNER[n][k], k * 7 + (n == "s") * 2, lamp=True if k % 2 else "off")
    # The passage through the ground floor: a board each side, a bench, mats, two lamps.
    F = X.at(um, 0.0); m0, m1 = X.on(0, um, 3), X.on(0, um, 10.5); A, B = C_.side(X.at(um, 0), w, -1), C_.side(X.at(um, 0), w, 1); flyers(m0, A, 3.2, G, 11, 1.7, 1.0, 1.05); flyers(m1, B, -10.2, G, 12, 1.4, 0.9, 1.1); poster(m1, A, 10.0, 0, G, ("CLOSED FOR", "THE BREAK"), ("TO JANUARY 16",) if n == "n" else ("KEEP YOUR KEY",), w=0.7, high=1.0, low=1.05)
    for y, d in ((1.35, 1.5), (v - 1.35, 1.5)): tile_(X.on(0, um, y), X.at(um, 0), -1.0, y - d / 2, 1.0, y + d / 2, G + 0.008, "carpet#3a3735@0.4")
    C_.f.bench(B, -3.2, -0.3, 0, 1.6); C_.lamp(X.at(um, 0), 0, 3.2, 0, 480); C_.lamp(X.at(um, 0), 0, 10.4, 0, 480)

# The common rooms in the towers, open to the corridor.
USES = {"n": ("read", "army", "tennis", "study", "mattress", "tennis"), "w": ("tennis", "army", "study", "tennis", "mattress", "tennis", "study")}
for n in ("n", "w"):
    X, C_ = WINGS[n], COMMON[n]; u0, u1, v1 = X.tower[:3]; a, c = u0 + 0.3, u1 - (0.0 if n == "n" else 0.3); um, w, d = (a + c) / 2, c - a - 0.1, v1 - 0.36 - X.C1; F = X.at(um, v1 - 0.3, math.pi)
    for k in range(K_OF[n]):
        z = X.L[k]; what = USES[n][k]; C_.room(F, w, d, k, what, k * 3 + 1 + (n == "w"), lamp=True); m = X.on(k, um, v1 - 1.5)
        if what in ("study", "army", "read") and w > 7: C_.f.sofa(Frame(*F(w / 2 - 1.3, 0.75), F.angle + math.pi), 0, 0, k, 1.8, CLOTHS[(k + 2) % 7]); sprig(m, F, -w / 2 + 0.4, 0.35, z + 0.0, k)
        if what == "tennis": flyers(m, C_.side(F, w, -1), d * 0.5, z, k + 3)

# The corner rooms, glass on three sides: one is for looking out, the next for work, the next is full of mattresses.
for I, X, n, turn in ((CE, N, "n", 0), (CW, S, "s", 1)):
    C_ = COMMON[n]; x, y = I.mid
    for k in range(K_OF[n]):
        z = X.L[k]; f = C_.f; m = f.on(k, x, y); q = (k + turn) % 3; r0 = 2.35; put = lambda a, r=r0: (x + r * math.cos(a), y + r * math.sin(a)); C_.lamp(Frame(x, y), 1.5, 0.0, k, 520, on=k % 4 != 3); base = math.atan2(I.ring[2][1] - y, I.ring[2][0] - x)
        rug(m, Frame(x, y, base), 0.9, 0, z, 3.4, 4.6, ("carpet#4a5b6b@0.2", "carpet#7a4a3a@0.2", "carpet#6b6a48@0.2")[k % 3])
        if q == 0:
            for i in range(3): a = base + (i - 1) * 0.75; g = Frame(*put(a, 2.1), a + math.pi / 2); f.thing("arm", g, 0, 0, k, 0.8, 0.78, 0.8, lambda m, a_, b_, t, i=i: armchair(m, a_, b_, t, CLOTHS[(k + i * 2) % 7]), turn=math.pi)
            g = Frame(*put(base, 0.95), base + math.pi / 2); f.thing("table", g, 0, 0, k, 1.0, 0.55, 0.42, low_table)
        elif q == 1:
            for i in (-1, 1): a = base + i * 0.6; g = Frame(*put(a, 2.0), a + math.pi / 2); f.thing("table", g, 0, 0, k, 1.5, 0.75, 0.75, plain_table("planks#b98d5c@0.1", BLACKW)); [side_chair(m, g, u, -0.65, z, math.pi + t) for u, t in ((-0.4, 0.2), (0.42, -0.35))]
        else:
            for i in (-1, 1): a = base + i * 0.55; g = Frame(*put(a, 1.75), a + (0.1 if i > 0 else -0.1)); nn = 6 if i > 0 else 4; f.thing("pile", g, 0, 0, k, 2.0, 0.94, 0.17 * nn, mattresses(nn, k * 2 + i), build="woodFloor")
            bin_bag(m, Frame(*put(base, 2.6)), 0, 0, z); bin_bag(m, Frame(*put(base + 0.2, 2.4)), 0, 0, z, 0.24)

# The two laundries: a row of white washers on one side, a row of dryers on the other, a table to fold on.
for (n, k, sd, j) in USE:
    X, C_ = WINGS[n], COMMON[n]; f = C_.f; u0, u1 = X.marks[j], X.marks[j + 1]; um, w = (u0 + u1) / 2, u1 - u0 - 0.12; F = X.at(um, 0.3); z = X.L[k]; A, B = C_.side(F, w, -1), C_.side(F, w, 1); m = X.on(k, um, 3)
    for i in range(6):
        f.thing("washer", A, 0.55 + i * 0.7, -0.37, k, 0.68, 0.7, 0.98, lambda m, a, b_, t: washer(m, a, b_, t, end=i == 5), build="metalSheet"); f.thing("dryer", B, -(0.55 + i * 0.7), -0.37, k, 0.68, 0.7, 0.98, lambda m, a, b_, t: washer(m, a, b_, t, True, i == 5), build="metalSheet")
    f.thing("folding", F, 0, 2.3, k, 0.8, 1.7, 0.85, plain_table("paint#d5d2c8@0.1", IRON)); heap(m, F, 0.05, 2.0, z + 0.85, 5, 0.26); [F.box(m, (-0.3 + i * 0.02, 2.75, z + 0.85 + i * 0.05), (0.05, 3.05, z + 0.9 + i * 0.05), CLOTHS[i], "z-") for i in range(3)]; heap(m, F, 1.15, 4.65, z, 9, 0.22)
    poster(m, A, 2.4, 0, z, ("LAUNDRY",), ("ONE LOAD A DAY",), w=0.7, high=0.6, low=1.35); C_.lamp(F, 0, 1.6, k, 520); C_.lamp(F, 0, 4.2, k, 520)

# The corridors: boards and what was left outside the doors.
def dress(X, k):
    z = X.L[k]; n = len(X.marks) - 1
    for sd in (-1, 1):
        Y = X.at(0, X.C1 if sd > 0 else X.C0, 0 if sd > 0 else math.pi); f = 1 if sd > 0 else -1
        for j in range(n):
            um, w = (X.marks[j] + X.marks[j + 1]) / 2, X.marks[j + 1] - X.marks[j]
            if j == MIDDLE.get(X.name) or w < 4.2 or (sd > 0 and reach(X, um) < 14): continue
            q = (j * 5 + k * 3 + (sd > 0) * 2 + ord(X.name)) % 11; s_ = bay_side(X, sd, j); u = um - s_ * 0.75; g = Frame(*Y(0, -0.06), Y.angle); m = X.on(k, um, 7.25); lie = lambda a, d: (f * a, -d)
            if q in (0, 5): flyers(m, g, f * u, z, j * 7 + k, 1.3)
            elif q == 1: extinguisher(m, g, f * u, z)
            elif q == 2: g.box(m, (f * u - 0.95, -0.24, z + 0.01), (f * u + 0.98, -0.05, z + 0.95), NAVY, "z-")  # a mattress on its side
            elif q == 7: carton(m, g, f * u, -0.27, z, 0.6, 0.4, 0.55, 0.06)
            elif q == 9: bin_bag(m, g, f * u, -0.32, z)
            if (j + k * 2 + (sd > 0)) % 4 == 1: d_ = f * (um + s_ * (w / 2 - 0.66)); [m.face([Y(d_ + x - 0.09, -0.083, z + e), Y(d_ + x + 0.09, -0.083, z + e + t), Y(d_ + x + 0.09, -0.083, z + e + 0.13 + t), Y(d_ + x - 0.09, -0.083, z + e + 0.13)], c, Y.way(0, -1)) for x, e, t, c in ((-0.12, 1.55, 0.02, CLOTHS[(j + k) % 7].replace("canvas", "paint")), (0.13, 1.45, -0.02, "paint#ece6d6@0.1"))] if (X.name, k, sd, j) not in OPEN else None
for X in WINGS.values():
    for k in range(K_OF[X.name]): dress(X, k)
