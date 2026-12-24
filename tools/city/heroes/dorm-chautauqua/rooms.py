# Everything between the outer walls of the four wings: corridors, student rooms, lounges, laundries, the corner rooms and the tower rooms.
rooms = Rooms(h, "rm"); K_OF = {X.name: len(X.L) - 1 for X in WINGS.values()}
def kind_of(X, k, sd, j):
    n = (k * 37 + j * 11 + (sd > 0) * 5 + ord(X.name) * 3) % 20
    return "army" if (X.name, k) in ARMY and n % 2 else "live" if n in (3, 9, 14) else "pack" if n in (1, 6, 12, 17) else "strip"
ARMY = {("n", 1), ("s", 5), ("w", 1)}  # floors where soldiers sleep
number_ = lambda X, k, sd, j: f"{k + 1}{X.no + 2 * j + (sd > 0):02d}"

def bay_side(X, sd, j):
    """The door's side in a bay: the two rooms of a pair turn their doors away from each other."""
    for sd_, a in pairs(X):
        if sd_ == sd and j in (a, a + 1): return -1 if j == a else 1
    return 1 if j < len(X.marks) - 2 else -1

def room_frame(X, sd, j):
    u0, u1 = X.marks[j], X.marks[j + 1]; um, w = (u0 + u1) / 2, u1 - u0; r = reach(X, um)
    return (X.at(um, 0.3), w, X.C0 - 0.36, 1) if sd < 0 else (X.at(um, r - 0.3, math.pi), w, r - 0.36 - X.C1, -1)

done = set()
def party(X, k, sd, j, whole=True, tones=(WHITE, WHITE), corner=False):
    """The wall between bays j - 1 and j. Where two rooms share a bath it ends at the bath."""
    if (X.name, k, sd, j) in done: return
    done.add((X.name, k, sd, j)); u = X.marks[j]; r = reach(X, u + (0.01 if j < len(X.marks) - 1 else -0.01)); r = min(r, reach(X, max(u - 0.01, 0))) if j else r; deep = 4.46
    a, c = (0.3, X.C0 - 0.06 if whole else 0.3 + deep) if sd < 0 else (X.C1 + 0.06 if whole else r - 0.3 - deep, r - 0.3); e_ = 0.12 if corner else 0  # beside a corner room it covers the end of the corridor's wall
    if sd < 0: c += e_
    else: a -= e_
    lean_wall(h, X.tag("pw"), X.at(u, 0, math.pi / 2), a, c, X.L[k], X.L[k + 1] - 0.28, k, (), tones, None, step=3.2, ends=((corner or not whole) and sd > 0, (corner or not whole) and sd < 0))

def label(X, k, sd, j, words):
    """A plate with a word beside a door that is not a bedroom's; upstairs only its number."""
    s_ = 1 if sd > 0 else -1; Y = X.at(0, X.C1 if sd > 0 else X.C0, 0 if sd > 0 else math.pi); x = s_ * (X.marks[j] + X.marks[j + 1]) / 2; m = X.on(k, x * s_, 7.25); z = X.L[k] + 1.45; Y.box(m, (x - 0.16, -0.075, z), (x + 0.16, -0.06, z + 0.13), MAROON, "y+"); small(m, words, Y(x, -0.076, z + 0.065 - 0.02), 0.045, CREAM, Y.way(1, 0), fit=0.28) if k == 0 else sheet(m, Y, x - 0.12, z + 0.05, x + 0.06, z + 0.08, -0.077, CREAM)

UTIL = ("LINEN", "TRASH", "POWER", "STORE", "MOPS")
def corridor(X, k):
    n = len(X.marks) - 1; mid = MIDDLE.get(X.name); z, c = X.L[k], X.L[k + 1] - 0.28
    for sd in (-1, 1):
        for j in range(n):
            u0, u1 = X.marks[j], X.marks[j + 1]; um, w = (u0 + u1) / 2, u1 - u0; s_ = bay_side(X, sd, j); key = (X.name, k, sd, j); door = um + s_ * (w / 2 - 0.66)
            if j == mid:  # the floor's lounge, or the passage from court to street
                t = ("paint#c3cdbd@0.12", "paint#d8b98f@0.12", "paint#b9c6cc@0.12")[k % 3] if k else WARM; Y = X.at(0, X.C1 if sd > 0 else X.C0); lean_wall(h, X.tag("lw"), Y, u0, u1, z, c, k, [dict(at=um, wide=3.1, high=2.4)], (WARM, t) if sd > 0 else (t, WARM), step=9)
                for i, jj in ((0, j), (1, j + 1)): party(X, k, sd, jj, tones=(t, WHITE) if i == 0 else (WHITE, t))
                continue
            if key in USE:
                X.corridor_bay(k, sd, u0, u1, door, None, open_=True, opening=1 if sd * s_ > 0 else -1); label(X, k, sd, j, "LAUNDRY"); party(X, k, sd, j); party(X, k, sd, j + 1); continue
            if sd > 0 and reach(X, um) < 14: X.corridor_bay(k, sd, u0, u1, um + 0.9 if w > 4 else um + 0.7, None); label(X, k, sd, j, UTIL[(j + k) % 5]); continue
            if key not in OPEN: X.corridor_bay(k, sd, u0, u1, door, number_(X, k, sd, j) if (j + 2 * k + (sd > 0)) % 4 == 0 else "card"); continue
            s_, joined = OPEN[key]; door = um + s_ * (w / 2 - 0.66); X.corridor_bay(k, sd, u0, u1, door, number_(X, k, sd, j), open_=True, opening=(1 if s_ > 0 else -1) * (1 if sd > 0 else -1)); R, w, d, o = room_frame(X, sd, j); seed = (k * 53 + j * 17 + (sd > 0) * 7 + ord(X.name)) % 97; kind = kind_of(X, k, sd, j)
            m, a, e, v = rooms.shell(R, k, z, c, w, d, s_ * o, joined, shut_=kind == "strip" and seed % 4 != 1); rooms.closet(R, m, a, e, v, z, seed, kind) if a is not None else None; party(X, k, sd, j, not (joined and s_ > 0)); party(X, k, sd, j + 1, not (joined and s_ < 0))
            if joined and s_ < 0: B_ = X.at(u1, 0.3) if sd < 0 else X.at(u1, reach(X, um) - 0.3, math.pi); half_ = w / 2 - 0.38; rooms.bath(B_, X.on(k, u1 - 0.1, 5.4 if sd < 0 else 9), -half_, half_, d, z, seed, used=kind != "strip")
            elif not joined: q = sorted((-s_ * o * 0.38, -s_ * o * (w / 2 - 0.06))); rooms.bath(R, X.on(k, um, 5.4 if sd < 0 else 9), *q, d, z, seed, False)
            rooms.fill(R, k, z, w, s_ * o, kind, seed, circuit=f"{X.name}{k}")
    for j in range(0, n, 2): X.lamp_row(k, (X.marks[j] + X.marks[j + 1]) / 2 + 0.6, f"{X.name}{k}", on=(j // 2 + k) % 4 != 3)
for X, j, tone in ((N, 0, (WHITE, "paint#d9d3c4@0.15")), (W, len(W.marks) - 1, ("paint#d9d3c4@0.15", WHITE))):  # beside the towers: the stair's shaft is closed from floor to floor, whether the room there opens or not
    for k in range(K_OF[X.name]):
        done.add((X.name, k, -1, j)); lean_wall(h, X.tag("pw"), X.at(X.marks[j] + (0.26 if j else -0.26), 0, math.pi / 2), 0.28, X.C0 - 0.05, X.L[k], X.L[k + 1], k, (), tone, None, step=3.2); party(X, k, 1, j, tones=(WARM, WARM))
for X in WINGS.values():
    for k in range(K_OF[X.name]): corridor(X, k)
    end = len(X.marks) - 1
    for k in range(K_OF[X.name]):  # the walls that close the rooms toward the corner, and the fire doors
        for j in {"n": (end,), "e": (0,), "s": (end,), "w": (0,)}[X.name]:
            for sd in (-1, 1): party(X, k, sd, j, tones=(WARM, WARM), corner=True)
        for u in {"n": (19.89, 52.78), "e": (24.0,), "s": (24.62, 57.75), "w": (4.3,)}[X.name]: X.fire_doors(k, u, False)
