# The nine upper floors: corridors, rooms, lounges, the two stairs, the balcony stairs, and what stands on the roof.
rooms = Rooms(h, "rm"); BAND = rooms.BAND = 4.46; CONNECT = 3.82  # how far from its window a room is joined to the next
number_ = lambda k, sd, j: f"{k}{2 * j + (sd > 0) + 1:02d}"
frame_of = lambda sd, j: (X.at(MID(j), SW), M[j + 1] - M[j] - 0.12, C0 - 0.06 - SW, 1) if sd < 0 else (X.at(MID(j), FRONT - SW, math.pi), M[j + 1] - M[j] - 0.12, FRONT - SW - 0.06 - C1, -1)
TONES = (WHITE, "paint#dfe0cb@0.12", "paint#e2d9c8@0.12", "paint#d3dcd8@0.12")
tone_of = lambda k, sd, j: TONES[(k * 5 + j * 3 + (sd > 0)) % 4]
done = set()
def party(k, sd, i, full=False, tones=None):
    """The wall between bays i - 1 and i on one side of the corridor, with a door where two open rooms are joined."""
    if (k, sd, i) in done or i in (0, 13): return
    full = full or (sd < 0 and i in (1, 2, 6, 7, 11, 12)); done.add((k, sd, i)); a, c = (SW, C0 - 0.06) if sd < 0 else (C1 + 0.06, FRONT - SW); a = 0.02 if full and sd < 0 else a; t = tones or (tone_of(k, sd, i), tone_of(k, sd, i - 1)); at = SW + CONNECT if sd < 0 else FRONT - SW - CONNECT
    doors = [dict(at=at, wide=0.94, high=2.1, leaf="open", swing=1, hinge=1 if sd > 0 else -1)] if (k, sd, i) in JOIN else []
    lean_wall(h, X.tag("pw"), X.at(M[i], 0, math.pi / 2), a, c, UP[k], UP[k + 1] - (0 if full else 0.28), k, doors, t, None, step=3.4)

def shower(m, R, u0, u1, d, z, seed, s):
    white = "paint#e9e7e0@0.08"; v = d - 0.84; R.box(m, (u0, v, z), (u1, v + 0.06, z + 0.12), white, "z-"); tile_(m, R, u0, v + 0.06, u1, d, z + 0.03, "tileFloor#b9b7ac@0.2"); m.beam(R(u0, v + 0.03, z + 2.0), R(u1, v + 0.03, z + 2.0), 0.025, 0.025, STEEL2, caps=False); e = u1 if s < 0 else u0; q = 1 if s < 0 else -1
    x = e - q * 0.02; m.tube(R(x, d - 0.4, z + 2.0), R(x - q * 0.18, d - 0.4, z + 1.95), 0.012, STEEL2, 4, caps=False); m.lathe([(0.05, 0), (0.03, 0.05), (0, 0.05)], R(x - q * 0.18, d - 0.4, z + 1.9), STEEL2, 6)
    tone = ("canvas#d8d4c8@0.15", "canvas#9fb06a@0.15", "canvas#8fa9ab@0.15")[seed % 3]; k = u0 + (u1 - u0) * (0.3, 0.6, 0.95)[seed % 3]; pts = [(u0 + 0.02 + (k - u0) * i / 4, v + 0.03 + 0.03 * (-1) ** i) for i in range(5)]
    for p, r in zip(pts, pts[1:]): [m.face([R(*p, z + 0.13), R(*r, z + 0.13), R(*r, z + 1.98), R(*p, z + 1.98)], tone, R.way(0, o)) for o in (-1, 1)]

def cell(k, sd, j, kind):
    """One room: the balcony door and the way in on one side, bed, desk and dresser on the other, a bath beside the way in."""
    R, w, d, o = frame_of(sd, j); s_ = door_side(sd, j) * o; seed = k * 13 + j * 5 + (sd > 0) * 2; r = random.Random(seed * 31 + 7); z, c = UP[k], X.ceiling(k); A = R.angle; tone = tone_of(k, sd, j)
    lean_wall(h, rooms.name("band"), Frame(*R(0, BAND), A), -w / 2, w / 2, z, c, k, [dict(at=s_ * (w / 2 - 0.62), wide=0.98, high=2.2, bare=True)], (tone, WHITE), None, step=9)
    shut_ = kind == "strip" and seed % 3 != 0; q = s_ * (w / 2 - 1.2); lean_wall(h, rooms.name("rib"), Frame(*R(q, 0), A + math.pi / 2), BAND + 0.06, d, z, c, k, [dict(at=5.16, wide=0.86, high=2.1, leaf="shut" if shut_ else None, hinge=1)], (WHITE, WHITE), None, step=9)
    m = b.on(*R(0, d - 0.7), z); lo, hi = sorted((q - s_ * 0.06, -s_ * w / 2))
    if not shut_:
        if s_ > 0: rooms.bath(R, m, lo + 0.9, hi, d, z, seed, False, kind == "live"); shower(m, R, lo, lo + 0.86, d, z, seed, s_)
        else: rooms.bath(R, m, lo, hi - 0.9, d, z, seed, False, kind == "live"); shower(m, R, hi - 0.86, hi, d, z, seed, s_)
        tile_(m, R, lo, BAND + 0.06, hi, d, z + 0.005, WET)
    # The room proper. t is the side of the furniture, away from the doors.
    t = -s_; e = w / 2 - 0.06; m = b.on(*R(0, 2.0), z); wood = BLACKW if seed % 3 == 0 else MAPLE; wide_door = (k, sd, j + (1 if t * o > 0 else 0)) in JOIN  # the next room's door is on the furniture's side
    dress = {"strip": ("bare", "slats", "bare", "shifted", "bare")[seed % 5], "pack": ("bare", "slept")[seed % 2], "live": "slept" if seed % 2 else "made", "army": "army"}[kind]
    bed(m, R, t * (e - 0.52), 0.14, z, seed, dress, wood=wood); study(m, R, t * (e - 0.02), 2.74, z, seed, {"strip": "bare", "pack": "books", "live": "made", "army": "books"}[kind], turn=t * math.pi / 2, wood=wood, chair_=not (kind == "strip" and seed % 4 == 1))
    if dress == "slats": R.box(m, (s_ * 0.1 - 0.45, BAND - 0.34, z), (s_ * 0.1 + 0.45, BAND - 0.08, z + 1.93), NAVY, "z-") if not wide_door else None
    side = -s_ * o  # where a joining door in the lane's wall would be
    dresser(m, R, s_ * (e - 0.02), 2.35, z, seed, s_ * math.pi / 2, (None, 2, None, 0)[seed % 4] if kind != "live" else None, wood)
    if not wide_door and dress != "slats":  # an open wardrobe against the bath
        g = Frame(*R(t * (e - 0.62), BAND - 0.07), A); solid(h, rooms.name("wardrobe"), g, 0, -0.29, z, 1.1, 0.56, 2.02, k, draw=lambda m_, a, e_, t_: wardrobe(m_, a, e_, t_, seed, kind, wood))
    wall_ = lambda o_: Frame(*R(o_ * (w / 2 - 0.003), 0), A - o_ * math.pi / 2)  # u runs o_ * -v, -v into the room
    def put(o_, v, zz, sd_, **q_): art(m, Frame(*R(o_ * (w / 2 - 0.004), v), A + o_ * math.pi / 2), 0, 0, zz, sd_, face_=1, **q_)
    ends = 0 if 0 < j < 12 else (-1 if j == 0 else 1) * o  # the side with a window in the end wall
    if ends != t and kind != "army": put(t, 1.25, z + 1.3, seed, askew=0.0 if kind == "live" else (0.06, -0.12, 0.0)[seed % 3]) if kind != "strip" or seed % 2 else None
    # Nothing is left blank: the dresser's top, the wall over it, the wall by the way out.
    clutter(m, R, s_ * (e - 0.02), 2.35, z + 0.78, s_ * math.pi / 2, kind, seed); leaving_list(m, R, s_ * 0.18, BAND - 0.06, z); m.lathe([(0.0, -0.09), (0.16, -0.07), (0.19, 0)], (*R(0, 2.6), c), "paint#f1ecdc@0.05", 10)
    if ends != s_ and not (k, sd, j + (1 if s_ * o > 0 else 0)) in JOIN or (ends != s_ and kind != "strip"):
        W_ = Frame(*R(s_ * (w / 2 - 0.004), 0), A + s_ * math.pi / 2); at_ = lambda v: v * s_  # along the wall
        if kind == "strip": ghosts(m, W_, at_(1.5), z + 1.25, seed)
        else: art(m, W_, at_(2.35), 0, z + 1.18, seed + 3, face_=1, w=0.5, high=0.66) if kind != "army" else chart(m, W_, at_(2.3), z + 1.15, 1.0, 0.7); hooks(m, W_, at_(0.62), z + 1.72, kind, seed)
    if kind in ("strip", "army") and ends != t: ghosts(m, Frame(*R(t * (w / 2 - 0.004), 0), A + t * math.pi / 2), t * 2.0, z + 1.3, seed + 5) if seed % 3 or kind == "army" else None
    if kind == "strip":
        if seed % 3 == 0: fairy_lights(m, Frame(*R(t * (w / 2 - 0.004), 0), A + t * math.pi / 2), *((0.3, 2.3) if t > 0 else (-2.3, -0.3)), 0, z + 2.35, seed, on=seed % 2 == 0)
        if seed % 4 == 2: bin_bag(m, R, s_ * 0.0, 3.5, z)
    elif kind == "pack":
        carton(m, R, s_ * 0.25, 1.1, z, 0.5, 0.4, 0.38, 0.3, open_=True); carton(m, R, t * 0.2, 1.62, z, 0.45, 0.45, 0.4, -0.2); carton(m, R, t * 0.2, 1.64, z + 0.4, 0.4, 0.34, 0.3, 0.15); suitcase(m, R, s_ * 0.55, 3.2, z, 0.5, seed); heap(m, R, s_ * 0.2, 2.5, z, seed, 0.3)
    elif kind == "live":
        rug(m, R, s_ * 0.35, 1.75, z, 1.25, 2.0, ("carpet#7a4a3a@0.2", "carpet#4a5b6b@0.2", "carpet#7c8440@0.2")[seed % 3])
        if ends != t: put(t, 2.1, z + 1.4, seed + 1, w=0.36, high=0.5)
        shoes(m, R, s_ * (e - 0.25), 3.6, z, seed); cube_fridge(m, R, s_ * (e - 0.28), 1.42, z, s_ * math.pi / 2)
        fairy_lights(m, Frame(*R(t * (w / 2 - 0.004), 0), A + t * math.pi / 2), *((0.3, 3.1) if t > 0 else (-3.1, -0.3)), 0, z + 2.32, seed, True); sprig(m, R, t * (e - 0.35), 2.28, z + 0.76, seed); kit.light((*R(0, 1.8), z + 1.9), "#ffcf96", 260, 5.5, f"c{k}")
    else:
        heap(m, R, s_ * 0.4, 2.9, z, seed, 0.26); G_ = Frame(*R(s_ * 0.05, 1.3), A); G_.box(m, (-0.3, -0.2, z), (0.3, 0.2, z + 0.36), CRATE, "z-"); m.lathe([(0.05, 0), (0.05, 0.12), (0, 0.12)], G_(0.1, 0, z + 0.36), "steel#8b8e90@0.3", 6); kit.light((*R(0, 2.0), z + 1.9), "#ffb765", 220, 5, "occupied")

def wardrobe(m, w, d, t, seed, kind, wood):
    """An open wardrobe: two sides, a shelf, a rail and what still hangs on it. It looks to -y."""
    r = random.Random(seed); f = -d / 2
    for x in (-w / 2, w / 2 - 0.03): m.box((x, f, -t / 2), (x + 0.03, d / 2, t / 2), wood, "z- y+")
    m.box((-w / 2 + 0.03, f, t / 2 - 0.03), (w / 2 - 0.03, d / 2, t / 2), wood, "x- x+ y+"); m.box((-w / 2 + 0.03, f, t / 2 - 0.36), (w / 2 - 0.03, d / 2, t / 2 - 0.33), wood, "x- x+ y+"); m.box((-w / 2 + 0.03, f, -t / 2), (w / 2 - 0.03, d / 2, -t / 2 + 0.12), wood, "x- x+ y+ z-"); m.upright([(-w / 2 + 0.03, -t / 2 + 0.12), (w / 2 - 0.03, -t / 2 + 0.12), (w / 2 - 0.03, t / 2 - 0.03), (-w / 2 + 0.03, t / 2 - 0.03)], d / 2 - 0.02, "planks#a98a63@0.12", -1)
    top = t / 2 - 0.42; m.beam((-w / 2 + 0.03, 0, top), (w / 2 - 0.03, 0, top), 0.025, 0.025, STEEL2, caps=False); x = -w / 2 + 0.12
    for i in range({"live": 6, "pack": 3, "army": 3}.get(kind, 1)):
        x += r.uniform(0.07, 0.16)
        if x > w / 2 - 0.1: break
        c = CLOTHS[r.randrange(7)] if kind != "army" else ARMYGREEN; long = r.uniform(0.6, 0.95); [m.face([(x + 0.012 * o, -0.2, top - 0.08), (x + 0.012 * o, 0.2, top - 0.08), (x + 0.012 * o, 0.2, top - long), (x + 0.012 * o, -0.2, top - long)], c, (o, 0, 0)) for o in (-1, 1)]
    if kind in ("live", "pack"): m.box((-0.3, f + 0.05, t / 2 - 0.33), (0.1, d / 2 - 0.05, t / 2 - 0.1), CLOTHS[seed % 7], "z-")
    if kind != "live": m.box((w / 2 - 0.3, f + 0.08, -t / 2 + 0.12), (w / 2 - 0.08, f + 0.3, -t / 2 + 0.3), "canvas#a9875c@0.25", "z-")

def lounge_walls(k, F_, w, d, what):
    """The side walls of a floor's lounge, by what the floor uses it for."""
    z = UP[k]; m = b.on(*F_(0, d * 0.5), z); L_, R_ = (Frame(*F_(o * (w / 2 - 0.004), 0), F_.angle + o * math.pi / 2) for o in (-1, 1)); u = lambda o, v: o * v  # L_ is the wall at -w / 2
    if what == "army": chart(m, L_, u(-1, d * 0.5), z + 1.1); hooks(m, R_, u(1, d * 0.42), z + 1.75, "army", k); hooks(m, R_, u(1, d * 0.42 + 0.9), z + 1.75, "army", k + 2); sheet(m, R_, u(1, d - 1.0) - 0.4, z + 1.2, u(1, d - 1.0) + 0.4, z + 1.75, 0.005, "paint#e8e2cf@0.1", 1); [small(m, t_, R_(u(1, d - 1.0), 0.008, z + 1.62 - i * 0.12), 0.055, "paint#33312c@0.05", R_.way(-1, 0), fit=0.7) for i, t_ in enumerate(("WATCH", "22 TO 02 ROOF", "02 TO 06 LANE", "LIGHTS OUT"))]
    elif what == "tennis":
        art(m, L_, u(-1, 1.5), 0, z + 1.2, k, face_=1); sheet(m, L_, u(-1, d * 0.5) - 0.55, z + 1.15, u(-1, d * 0.5) + 0.55, z + 1.95, 0.006, "paint#25382f@0.15", 1); [m.beam(L_(u(-1, d * 0.5) - 0.42 + i * 0.06 + (i // 5) * 0.08, 0.012, z + 1.25 + q * 0.32), L_(u(-1, d * 0.5) - 0.42 + i * 0.06 + (i // 5) * 0.08, 0.012, z + 1.45 + q * 0.32), 0.012, 0.004, "paint#e8e4d8@0.05", caps=False) for q in (0, 1) for i in range(7 + k % 4 + q * 3)]; art(m, L_, u(-1, d - 1.1), 0, z + 1.2, k + 4, face_=1, w=0.5, high=0.7); art(m, R_, u(1, 1.1), 0, z + 1.25, k + 2, face_=1, w=0.5, high=0.7)
    elif what == "read": art(m, R_, u(1, d * 0.5 - 0.5), 0, z + 1.25, k + 1, face_=1, w=0.55, high=0.75); art(m, R_, u(1, d * 0.5 + 0.6), 0, z + 1.25, k + 5, face_=1, w=0.55, high=0.75); art(m, R_, u(1, d - 0.8), 0, z + 1.3, k + 8, face_=1, w=0.45, high=0.6)
    elif what == "cook": art(m, R_, u(1, 1.1), 0, z + 1.25, k + 3, face_=1); leaving_list(m, Frame(*L_(0, 0), L_.angle + math.pi), u(1, d - 0.7), 0.0, z, ("KITCHEN", "WASH YOUR CUP", "NAME YOUR FOOD", "OPEN TILL 11", "FLOOR FIVE"))
    elif what == "study": art(m, R_, u(1, d * 0.5 - 0.7), 0, z + 1.25, k + 6, face_=1); art(m, R_, u(1, d * 0.5 + 0.7), 0, z + 1.25, k + 9, face_=1, askew=0.05)

def plate(k, sd, j, words, u=None):
    """A sign beside a door that is not a bedroom's."""
    o = 1 if sd > 0 else -1; Y = X.at(0, C1 if sd > 0 else C0, 0 if sd > 0 else math.pi); x = o * (u if u is not None else MID(j)); m = X.on(k, x * o, 7.25); z = UP[k] + 1.45; Y.box(m, (x - 0.17, -0.075, z), (x + 0.17, -0.06, z + 0.13), "paint#6f7a2c@0.12", "y+"); small(m, words, Y(x, -0.076, z + 0.045), 0.05, CREAM, Y.way(1, 0), fit=0.3)

COMMON = Commons(h, "c", UP[:-1], [z - 0.28 for z in UP[1:]]); USES = (None, None, "read", "study", "tennis", "cook", "army", "read", "study", "tennis"); EXITS = {4, 9}
FIRE = dict(wide=1.5, high=2.12, leaf="open", two=True, swing=-1, pane=True, wood="paint#6f7a2c@0.12")
def corridor(k):
    z, c = UP[k], X.ceiling(k)
    for sd in (-1, 1):
        o = 1 if sd > 0 else -1; Y = X.at(0, C1 if sd > 0 else C0, 0 if sd > 0 else math.pi)
        for j in range(N):
            if k == 1 and sd > 0 and j in LOBBY: continue
            u0, u1, um = M[j], M[j + 1], MID(j); key = (k, sd, j); g = door_side(sd, j); door = um + g * (3.38 / 2 - 0.62)
            if sd < 0 and j in STAIRS:
                X.corridor_bay(k, sd, u0, u1, extra=[dict(at=-um, **FIRE)]); [party(k, sd, i, True, (WARM, tone_of(k, sd, i - 1)) if i == j else (tone_of(k, sd, i), WARM)) for i in (j, j + 1)]; X.exit(k, um, C0 - 0.35, along=False, sides=(1,)); X.exit(k, um + 1.2, 7.25); continue
            if sd < 0 and j == LIFTS:
                lean_wall(h, X.tag("cw"), Y, -u1, -u0, z, c, k, (), (WARM, None), step=5.2); [lift(h, Y, -um + e, 0.0, z, k if e < 0 else (k * 3) % 9 + 1, going=e < 0) for e in (-1.0, 1.0)]; party(k, sd, j, True); party(k, sd, j + 1, True); continue
            if sd > 0 and j == 6:  # the floor's lounge
                t = TONES[1 + k % 3]; lean_wall(h, X.tag("lw"), Y, u0, u1, z, c, k, [dict(at=um, wide=2.8, high=2.35)], (WARM, t), step=9); party(k, sd, j, tones=(t, tone_of(k, sd, j - 1))); party(k, sd, j + 1, tones=(tone_of(k, sd, j + 1), t)); COMMON.room(frame_of(sd, j)[0], u1 - u0 - 0.12, FRONT - SW - 0.06 - C1, k, USES[k], k * 5 + 2, lamp=True if k % 4 != 3 else "off"); lounge_walls(k, frame_of(sd, j)[0], u1 - u0 - 0.12, FRONT - SW - 0.06 - C1, USES[k]); continue
            if sd < 0 and j == UTIL: 
                if k > 1: X.corridor_bay(k, sd, u0, u1, um + 0.9, None); plate(k, sd, j, ("LINEN", "TRASH", "POWER")[k % 3], um + 0.1); continue
                X.corridor_bay(k, sd, u0, u1, um + 0.9, None, open_=True, opening=1); plate(k, sd, j, "OFFICE", um + 0.1); party(k, sd, j, True); party(k, sd, j + 1); continue
            if key not in OPEN: X.corridor_bay(k, sd, u0, u1, door, number_(k, sd, j) if (j + 2 * k + (sd > 0)) % 4 == 0 else "card"); continue
            X.corridor_bay(k, sd, u0, u1, door, number_(k, sd, j), open_=True, opening=g * o); party(k, sd, j); party(k, sd, j + 1); cell(k, sd, j, OPEN[key])
    for j in range(0, N, 2): X.lamp_row(k, MID(j) + (0.0 if j != 6 else 0.4), f"c{k}", on=(j // 2 + k) % 4 != 3)
    for u in (M[4], M[9]): X.fire_doors(k, u, False)
    # The glazed bays where the corridor ends: a bench, a plant, the view.
    for u, o in ((0.0, -1), (LONG, 1)):
        if k == 1 and o < 0: tile_(X.on(k, 0.5, 7.25), F, -1.5, 6.5, 0.3, 8.0, z + 0.008, "carpet#3a3735@0.4"); X.exit(k, 0.4, 7.25, sides=(1,)); continue
        g = Frame(*F(u + o * 1.28, 7.25), o * math.pi / 2); COMMON.f.bench(g, 0, 0, k, 2.2, "canvas#8e9a3c@0.15"); sprig(X.on(k, u - o * 0.5, 7.25), F, u + o * 0.35, 8.35, z, k) if (k + (o > 0)) % 2 else None
for k in UPPER: corridor(k)

# ---- The two stairs, from the basement to the roof.
LAND = 3.0; FAR = 4.27; STEPS = {}
for j in STAIRS:
    um = MID(j); S = X.at(um, LAND, -math.pi / 2)
    for k in range(0, 10): X.switch(f"st{j}_", um, LAND, -math.pi / 2, k, FAR, 1.5); q = F(um, 4.6); m = X.over(k, um, 4.6); zc = X.ceiling(k); F.box(m, (um - 0.5, 4.5, zc - 0.07), (um + 0.5, 4.74, zc), "paint#eef0e6@0.05!0.8", "z+"); kit.light((*q, zc - 0.3), "#f1f0dc", 420, 7, "stairs"); m = X.on(k, um, 4.6); Y = X.at(M[j] + 0.06, 0, math.pi / 2); sheet(m, Y, 3.5, UP[k] + 1.3, 4.1, UP[k] + 1.9, -0.012, "paint#6f7a2c@0.12"); number(m, Y, 3.8, -0.016, UP[k] + 1.4, str(k), 0.4)
    X.guard(10, S, -1.56, -0.04)
    # The head of the stair: brick, a door on to the roof.
    for u, sides in ((M[j], (WHITE, BRICK)), (M[j + 1], (BRICK, WHITE))): lean_wall(h, X.tag("hd"), X.at(u, 0, math.pi / 2), 0.02, C0 + 0.06, ROOF, HEAD, 10, (), sides, None, step=3.4, build="brick", kind="wall")
    lean_wall(h, X.tag("hd"), X.at(0, C0), M[j] + 0.06, M[j + 1] - 0.06, ROOF, HEAD, 10, [dict(at=um, wide=1.05, high=2.12, leaf="open", swing=1, wood="paint#6d6a60@0.35")], (WHITE, BRICK), None, step=9, build="brick", kind="wall")

def lid(name, u0, v0, u1, v1, z, k, supports, over=ROOFW, thick=0.24, nu=1):
    """A flat roof over something on the roof, with a white edge."""
    for i in range(nu):
        a, c = u0 + (u1 - u0) * i / nu, u0 + (u1 - u0) * (i + 1) / nu; p = kit.panel(f"c.{name}{i}", "roof", "slab", (*F((a + c) / 2, (v0 + v1) / 2), z + thick / 2), F.angle, 0, (c - a, v1 - v0, thick), k, supports=supports); m = p.mesh((0, 0, 0)); F.box(m, (a, v0, z), (c, v1, z + thick), WHITES, "z- z+" + ("" if i == 0 else " x-") + ("" if i == nu - 1 else " x+")); tile_(m, F, a, v0, c, v1, z + thick, over); tile_(m, F, a, v0, c, v1, z, WHITES, -1)
for q, j in enumerate(STAIRS): lid(f"lid{q}", M[j] - 0.12, -OUT - 0.1, M[j + 1] + 0.12, C0 + 0.25, HEAD, 11, None)
# The machine room of the lifts, the highest thing on the hill's brow. Its door is locked.
PU0, PU1, PV0, PV1, PT = 19.0, 31.0, 1.2, 10.0, ROOF + 4.5
for tag, at, a, c, sides in (("p1", X.at(0, PV0), PU0, PU1, (BRICK, None)), ("p2", X.at(0, PV1), PU0, PU1, (None, BRICK)), ("p3", X.at(PU0, 0, math.pi / 2), PV0, PV1, (None, BRICK)), ("p4", X.at(PU1, 0, math.pi / 2), PV0, PV1, (BRICK, None))):
    made = lean_wall(h, f"c.{tag}", at, a, c, ROOF, PT, 10, (), sides, None, step=4.4, build="brick", kind="wall"); o = 1 if sides[1] else -1
    for i, p in enumerate(made):
        u = a + (c - a) * (i + 0.5) / len(made); m = p.mesh((0, 0, 0)); e = 0.066 * o
        if (tag, i) == ("p2", 1): sheet(m, at, u - 0.55, ROOF, u + 0.55, ROOF + 2.2, e, "paint#6d6a60@0.35", o); sheet(m, at, u + 0.36, ROOF + 1.0, u + 0.44, ROOF + 1.05, e + 0.03 * o, KICK, o); continue
        sheet(m, at, u - 0.95, ROOF + 2.3, u + 0.95, ROOF + 3.7, e, "paint#4a4a48@0.3", o); [at.box(m, *((lambda v0, v1: ((u - 0.95, v0, ROOF + 2.36 + n * 0.19), (u + 0.95, v1, ROOF + 2.45 + n * 0.19)))(*sorted((e, e + 0.05 * o)))), "paint#8d8a80@0.35", "x- x+ " + ("y-" if o > 0 else "y+")) for n in range(7)]
lid("plid", PU0 - 0.2, PV0 - 0.2, PU1 + 0.2, PV1 + 0.2, PT, 11, None, nu=3)
for i, (u, v) in enumerate(((16.6, 4.4), (16.6, 9.8), (34.4, 3.4), (34.6, 9.6), (8.8, 11.4), (41.8, 11.2))):
    p = solid(h, f"c.unit{i}", X.at(0, 0), u, v, ROOF + 0.12, 1.7, 1.3, 1.1, 10, "metalSheet", draw=lambda m_, a, e_, t_: vent_unit(Raised(m_, -t_ / 2), a, e_, t_)); m = p.mesh((0, 0, 0)); [F.box(m, (u + x - 0.06, v - 0.6, ROOF), (u + x + 0.06, v + 0.6, ROOF + 0.13), "lumber#8a7a62@0.4", "z-") for x in (-0.6, 0.6)]
for i, (u, v) in enumerate(((3.4, 12.2), (12.0, 2.2), (27.0, 12.6), (37.2, 5.0), (44.4, 4.0))): m = b.on(*F(u, v), ROOF); m.lathe([(0.11, 0), (0.11, 0.75), (0.2, 0.75), (0.2, 0.85), (0, 0.95)], (*F(u, v), ROOF), "seamMetal#9a9c9a@0.35", 8)

# ---- Balcony to balcony: the steel stairs. On every floor one comes up at the second room's door, and goes on from the first room's.
SGREEN = "steel#5d6b45@0.3"
def stack(n, sd, j, k0, k1):
    v0, v1 = (FRONT + 0.03, FRONT + OUT - 0.14) if sd > 0 else (-OUT + 0.14, -0.03); vm = (v0 + v1) / 2; S = X.at(0, vm); w = (v1 - v0) / 2; a = M[j]
    for k in range(k0, k1): X.flight(f"c.esc{n}.{k}", S, -w, w, UP[k], UP[k + 1], a + 1.42, a + 5.22, k, 1 if sd > 0 else -1, "steel#8d9187@0.35", SGREEN)
    if k1 == 10:  # on the roof the opening has a rail
        for i, (p, q) in enumerate((((a + 2.3, FRONT - 0.03), (a + 5.22, FRONT - 0.03)), ((a + 2.27, FRONT), (a + 2.27, FRONT + OUT - 0.2)))):
            l = math.dist(p, q); A = Frame(*F(*p), F.angle + math.atan2(q[1] - p[1], q[0] - p[0])); g = kit.panel(f"c.escr{n}.{i}", "rail", "railing", (*A(l / 2, 0), ROOF + 0.52), A.angle, 0, (l, 1.04, 0.05), 10); m = g.mesh((0, 0, 0)); [A.box(m, (0, -0.02, ROOF + e - 0.02), (l, 0.02, ROOF + e + 0.02), SGREEN) for e in (0.35, 0.68, 1.02)]; [A.box(m, (u, -0.02, ROOF), (u + 0.04, 0.02, ROOF + 1.0), SGREEN, "z- z+") for u in ((0, l / 2, l - 0.04))]
for n, q in enumerate(STACKS): stack(n, *q)

# ---- What was left in the corridors.
def dress_hall(k):
    z = UP[k]
    for sd in (-1, 1):
        Y = X.at(0, C1 if sd > 0 else C0, 0 if sd > 0 else math.pi); f_ = 1 if sd > 0 else -1; g = Frame(*Y(0, -0.06), Y.angle)
        for j in range(N):
            if (sd < 0 and j in FLUSH) or common(k, sd, j): continue
            um = MID(j); u = um - door_side(sd, j) * 0.72; m = X.on(k, um, 7.25); q = (j * 5 + k * 3 + (sd > 0) * 2) % 12
            if q in (0, 5): flyers(m, g, f_ * u, z, j * 7 + k, 1.3)
            elif q == 1: extinguisher(m, g, f_ * u, z)
            elif q == 2: g.box(m, (f_ * u - 0.95, -0.24, z + 0.01), (f_ * u + 0.98, -0.05, z + 0.95), NAVY, "z-")
            elif q == 7: carton(m, g, f_ * u, -0.27, z, 0.6, 0.4, 0.55, 0.06)
            elif q == 9: bin_bag(m, g, f_ * u, -0.32, z)
            if (j + k * 2 + (sd > 0)) % 5 == 1 and (k, sd, j) not in OPEN: d_ = f_ * (um + door_side(sd, j) * 1.07); [m.face([Y(d_ + x - 0.09, -0.083, z + e), Y(d_ + x + 0.09, -0.083, z + e + t), Y(d_ + x + 0.09, -0.083, z + e + 0.13 + t), Y(d_ + x - 0.09, -0.083, z + e + 0.13)], c, Y.way(0, -1)) for x, e, t, c in ((-0.12, 1.55, 0.02, CLOTHS[(j + k) % 7].replace("canvas", "paint")), (0.13, 1.45, -0.02, "paint#ece6d6@0.1"))]
for k in UPPER: dress_hall(k)
