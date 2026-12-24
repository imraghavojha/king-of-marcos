# Outside things both halls share, and the named places. Runs inside model.py after bars.py.
WALKC = "brickTan#a87465@0.3"
def path(F, us, w, mat=WALK, name="path"):
    """A walk that follows the land: `us` is a list of (v, height) along the axis v of F."""
    for (v0, z0), (v1, z1) in zip(us, us[1:]): s.ramp((*F(0, v0), z0), (*F(0, v1), z1), w, mat, deep=0.9) if z1 >= z0 else s.ramp((*F(0, v1), z1), (*F(0, v0), z0), w, mat, deep=0.9)
def pad(F, u0, v0, u1, v1, top, mat=WALK, cut=5.0, deep=0.5): c = F((u0 + u1) / 2, (v0 + v1) / 2); w, d = abs(u1 - u0) / 2, abs(v1 - v0) / 2; return s.pad(c[0] - w, c[1] - d, c[0] + w, c[1] + d, top, deep, mat, KERB, turn=F.angle, cut=cut)
def rack(x, y, z, n, turn, seed):
    rr = random.Random(seed); p = kit.panel(s.name("rack"), "rail", "railing", (x, y, sunk(z, 0.9)[0]), turn, 0, (0.7 * n, sunk(z, 0.9)[1], 1.6), 0); m = p.mesh((x, y, z))
    for i in range(n):
        u = (i - (n - 1) / 2) * 0.7; m.tube((u, -0.3, 0), (u, -0.3, 0.8), 0.024, "steel#6c7174@0.2", 5, caps=False); m.tube((u, 0.3, 0), (u, 0.3, 0.8), 0.024, "steel#6c7174@0.2", 5, caps=False); m.tube((u, -0.3, 0.8), (u, 0.3, 0.8), 0.024, "steel#6c7174@0.2", 5)
        if rr.random() < 0.45:
            col = ("paint#7a2f33@0.3", "paint#2f4f63@0.3", "paint#37423a@0.3")[i % 3]; w = u + 0.12
            for v in (-0.5, 0.5):
                q = [(w, v + 0.33 * math.cos(j * math.pi / 5), 0.34 + 0.33 * math.sin(j * math.pi / 5)) for j in range(10)]
                for a, c in zip(q, q[1:] + q[:1]): m.beam(a, c, 0.03, 0.03, "paint#1d1d1f@0.2", up=(1, 0, 0), caps=False)
            for a, c in (((w, -0.5, 0.34), (w, -0.2, 0.8)), ((w, -0.2, 0.75), (w, 0.38, 0.78)), ((w, 0.5, 0.34), (w, 0.36, 0.92)), ((w, -0.2, 0.7), (w, 0.0, 0.32)), ((w, 0.0, 0.32), (w, 0.38, 0.74)), ((w, -0.5, 0.34), (w, 0.0, 0.32))): m.beam(a, c, 0.035, 0.035, col, up=(1, 0, 0), caps=False)
            m.box((w - 0.07, -0.34, 0.86), (w + 0.07, -0.1, 0.92), "paint#1d1d1f@0.2"); m.beam((w - 0.24, 0.36, 0.95), (w + 0.24, 0.36, 0.95), 0.03, 0.03, "paint#1d1d1f@0.2")
def named(title, legs):
    """Every room that opens, every stair, corridor and door gets a name."""
    pl = kit.place; words = {"b": "stripped", "h": "packed in a hurry", "l": "lived in", "s": "soldiers"}; long_ = dict(legs)
    for G, P, deep, k, st, i, leg in ROOMS: pl("Bedrooms", f"Level {k + 1}, {long_[leg]}, room {i}", (*G(P / 2, deep - 2.0), L[k]), words[st])
    for G, P, k, i, st in BATHS: pl("Baths", f"Level {k + 1}, bath {i}", (*G(2.0, 1.45), L[k]), "")
    for g in LEGS:
        S = stairframe(g)
        for k in range(7): pl("Stairs", f"Stair at the end of the {long_[g.name]}, level {k + 1}", (*S(0, -0.45), L[k])); [pl("Corridors", f"Level {k + 1}, {long_[g.name]}, {w}", (*g.F(u, 0), L[k])) for w, u in (("near the bend", 12.0), ("middle", 22.5), ("far end", g.long - 2.4))]
        pl("Doors", f"End door, {long_[g.name]}", (*g.F(g.long - 1.0, 0), L[0]))
    S = turned(T_, (CORE["stair"][0] + CORE["stair"][1]) / 2, CORE["back"] + 0.95)
    for k in range(7): pl("Stairs", f"Main stair, level {k + 1}", (*S(0, -0.45), L[k])); pl("Tower", f"Behind the glass, level {k + 1}", (*T_(0, -1.6), L[k]))
    pl("Roof", "Roof, at the tower", (*T_(0, CORE["back"] - 1.7), TOP), "the main stair comes out here"); [pl("Roof", f"Roof, {long_[g.name]}", (*g.F(g.long - 6, 0), TOP), "") for g in LEGS]
