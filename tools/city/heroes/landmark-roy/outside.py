"""The ground directly round the building: forecourt, courts, aprons, stairs, planted slopes. Runs inside model.py."""
WHITEPIPE, FLAG, DRYBED = "paint#e4e2da@0.15", "concrete#cdc5b3@0.4", "gravelRoof#8f7f52@0.65"


def white_rail(a, z, high=0.95, posts=1.7, st=0, supports=None, set_=None, foot=None):
    """The white pipe railing of the hill: two pipes on round posts. It may slope."""
    l = math.dist(a[:2], z[:2]); yaw = math.atan2(z[1] - a[1], z[0] - a[0]); mid = [(a[i] + z[i]) / 2 for i in range(3)]; g = min(mid[2], 0.4) if foot is None else foot
    p = kit.panel(s.name("whiterail"), "rail", "railing", (mid[0], mid[1], (g + mid[2] + high) / 2), yaw, 0.0, (l, mid[2] + high - g, 0.06), st, supports=supports, set=set_); m = p.mesh((mid[0], mid[1], mid[2])); zz = lambda u: a[2] + (z[2] - a[2]) * (u / l + 0.5) - mid[2]; n = max(1, round(l / posts))
    for i in range(n + 1): u = -l / 2 + 0.03 + (l - 0.06) * i / n; m.tube((u, 0, zz(u) - 0.1), (u, 0, zz(u) + high), 0.024, WHITEPIPE, 6, caps=False)
    for v in (high, high * 0.52): m.tube((-l / 2, 0, zz(-l / 2) + v), (l / 2, 0, zz(l / 2) + v), 0.024, WHITEPIPE, 6)
    return p


# ---- Forecourt: wide, pale and empty. It falls away gently from the glass.
for i in range(6):
    y = -32.7 + 3.6 * i; w = 3.6
    s.ramp((46.0, y, 2.13), (28.0, y, 2.49), w, FLAG, 0.6)
for i in range(3): x = 15.7 + 4.8 * i; s.ramp((x, -36.6, 2.05), (x, Y0 - 0.02, 2.49), 4.8, FLAG, 0.6)

# ---- South court, between the main block and the common room, open to the walk along the south side.
s.pad(LX, Y0, X0, LY0, 2.47, 2.2, FLAG, FLAG); s.steps((-23.4, -28.9, 1.98), (-23.4, Y0, 2.47), 5.8, 4, FLAG, deep=0.6)
s.sloped_wall((LX + 0.1, Y0 + 0.15), (-26.5, Y0 + 0.15), 0.3, 2.95, 2.95, 0.3, SOFTBRICK, COPE); white_rail((LX + 0.2, Y0 + 0.15, 2.95), (-26.6, Y0 + 0.15, 2.95), 0.6)

# ---- Sunken court and the open porch on the yard side of the link.
s.pad(LX, LY1, X0, 11.0, YARD, 0.5, CONC, CONC); s.pad(-22.0, 11.0, X0, 16.4, -2.95, 0.5, CONC, CONC); s.pad(OUT(12.5), 11.0, -22.0, 14.6, -2.8, 0.6, CONC, CONC)
posts = []
for i, x in enumerate((-40.6, -36.0, -31.4, -26.8, -22.2)):
    q = kit.panel(f"porch.p{i}", "column", "brick", (x, 14.2, -1.2), 0, 0, (0.45, 3.4, 0.45), 0, supports=None); q.mesh(None).box((-0.22, -0.22, -1.7), (0.22, 0.22, 1.7), BRICK, "z- z+"); posts.append(q.name)
for i, (x0, x1) in enumerate(((OUT(12.8), -36.0), (-36.0, -31.4), (-31.4, -26.8), (-26.8, -22.0))):
    q = kit.slab(f"porch.r{i}", x0, 11.0, x1, 14.5, 0.55, 0.3, "steelDeck", 1, RED, DECKING, kind="roof", inside=False, edge=COPE, supports=f"{posts[i]},{posts[i + 1]}"); b.floors.append((x0, 11.0, x1, 14.5, 0.55, q))

# A steel stair out of the sunken court to the terrace over the switch room: the second way up there.
YSTEEL = "steel#8d8f90@0.3"; posts = []
for i, (x, y) in enumerate(((-31.8, 0.3), (-30.7, 0.3), (-31.8, 1.8), (-30.7, 1.8))): q = kit.panel(f"cs.p{i}", "column", "steelColumn", (x, y, -0.4), 0, 0, (0.1, 5.4, 0.1), 0); q.mesh(None).box((-0.05, -0.05, -2.7), (0.05, 0.05, 2.7), YSTEEL, "z- z+"); posts.append(q.name)
q = kit.slab("cs.land", -32.0, 0.2, -30.55, 1.95, L[1], 0.12, "steelDeck", 1, YSTEEL, YSTEEL, edge=YSTEEL, inside=False, supports=",".join(posts)); b.floors.append((-32.0, 0.2, -30.55, 1.95, L[1], q))
b.stairs("cs.stair", (-31.25, 10.3, YARD), (-31.25, 1.95, L[1]), 1.3, 1, YSTEEL, under="steel#6c6e70@0.3", build="steelDeck", open_sides=(-1, 1), rail=PIPE, supports="cs.land"); b.rail("cs.r1", (-31.9, 0.25), (-30.6, 0.25), L[1], 1, rail=PIPE, supports="cs.land"); b.rail("cs.r2", (-30.6, 0.25), (-30.6, 1.9), L[1], 1, rail=PIPE, supports="cs.land")

# ---- Aprons in the yard, level with the floor of the works.
s.pad(X0, Y1, NX0, 18.6, L[0] - 0.02, 0.5, CONC, CONC); s.pad(-9.6, 18.6, NX0, NY1, L[0] - 0.02, 0.5, CONC, CONC)

# ---- Comanche Street: steps down to the forge door, a planted slope under the strip of windows, a stair up to the machine hall.
s.pad(NX0, NY1, -1.6, 46.2, L[0] - 0.02, 0.5, CONC, CONC); s.steps((-3.85, 46.2, L[0] - 0.02), (-3.85, 48.3, -2.0), 3.0, 9, FLAG, deep=0.5)
for x, o in ((-5.75, -1), (-1.8, 1)): s.sloped_wall((x, NY1), (x, 48.3), -4.2, 0.1 if o > 0 else -1.6, -1.55, 0.3, SOFTBRICK, COPE)
white_rail((-1.8, 43.8, 0.1), (-1.8, 48.2, -1.55), 0.7)
for i in range(7): x = 0.42 + 4.1 * i; s.ramp((x, 48.2, -2.0), (x, NY1, -0.38), 4.1, DRYBED, 1.6)
land1 = s.pad(19.6, NY1, 22.8, 45.5, 2.47, 0.3, FLAG, FLAG, kind="floor")
for p in land1: p.props["storey"] = 1; p.props["supports"] = "sd.wall0,sd.wall1"
for i, x in enumerate((19.9, 22.3)): q = kit.panel(f"sd.wall{i}", "wall", "brick", (x, 44.6, -0.1), math.pi / 2, 0, (1.8, 4.5, 0.4), 0); q.mesh(None).box((-0.9, -0.2, -2.2), (0.9, 0.2, 2.25), SOFTBRICK, "z-")
zf = land(27.6, 44.5); n_ = math.ceil((2.47 - zf) / 0.155); run_ = (n_ - 1) * 0.29; s.steps((22.8 + run_, 44.55, zf), (22.8, 44.55, 2.47), 1.7, n_, FLAG, deep=0.7)
white_rail((19.65, 45.4, 2.47), (22.8, 45.4, 2.47), foot=2.3, st=1, supports=land1[0].name); white_rail((22.8, 45.4, 2.47), (22.8 + run_, 45.4, zf)); white_rail((19.65, 43.7, 2.47), (19.65, 45.4, 2.47), foot=2.3, st=1, supports=land1[0].name)

# ---- Garden door of the machine hall.
s.pad(NX1, 18.9, NX1 + 1.8, 22.1, 2.47, 2.2, FLAG, FLAG); zg = land(31.3, 20.5); n_ = math.ceil((2.47 - zg) / 0.155); run_ = (n_ - 1) * 0.3
s.steps((NX1 + 1.8 + run_, 20.5, zg), (NX1 + 1.8, 20.5, 2.47), 2.4, n_, FLAG, deep=0.6)
for y in (19.2, 21.8): white_rail((NX1 + 1.8, y, 2.47), (NX1 + 1.8 + run_, y, zg))
