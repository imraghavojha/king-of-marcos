# The ways through the hall, written to walks.json (quad-kit/walk.ts) and moves.json (moves.ts) with the model, so that they follow it.
walks, moves, sights, bare = {}, {}, {}, {}  # `bare`: ways that the officers have barred, walked with the set hidden
at = lambda F, u, v, z, *how: [round(q, 2) for q in (*F(u, v), z)] + list(how)
run_ = (L[1] - L[0]) / 2 / math.tan(math.radians(ST["slope"])); o_ = (ST["wide"] + ST["gap"]) / 2; tall_ = run_ + 1.0
for J_, n in ((H1, "west"), (H2, "east")):
    S = J_.S; up = [at(S, -o_, -1.0, L[0])]
    for k in range(5): up += [at(S, -o_, 0.2, LV[k]), at(S, -o_, tall_, (LV[k] + LV[k + 1]) / 2), at(S, o_, tall_, (LV[k] + LV[k + 1]) / 2), at(S, o_, -0.9, LV[k + 1]), at(S, -o_, -0.9, LV[k + 1])]
    walks[f"{n} stair, cellar to roof"] = up; walks[f"{n} stair, roof to cellar"] = [[*p[:2], p[2]] for p in up[::-1]]
r1 = (L[1] - L[0]) / 2 / math.tan(math.radians(SSLOPE)); q_ = SWIDE / 2 + 0.06; up = [at(SF, -q_, -0.8, L[0])]
for k in range(5): m__ = (LV[k] + LV[k + 1]) / 2; up += [at(SF, -q_, 0.1, LV[k]), at(SF, -q_, r1 + 0.6, m__), at(SF, q_, r1 + 0.6, m__), at(SF, q_, -0.8, LV[k + 1]), at(SF, -q_, -0.8, LV[k + 1])]
walks["repair stair, cellar to roof"] = up; walks["repair stair, roof to cellar"] = up[::-1]
for k in range(5):
    z = L[k]; W_, M_, E_ = W.F, M.F, E.F
    bare[f"corridor {k}, end to end"] = [at(W_, 11.8, 11, z), at(W_, 15, 11, z), at(W_, 45, 11, z), at(W_, 48.2, 11.4, z), at(W_, 50.0, 12.75, z), at(W_, 52.4, 12.8, z), at(J1, 1.0, 13.2, z), at(M_, -2.4, 14.0, z), at(M_, 1.0, 13.9, z), at(M_, 3.6, 12.4, z), at(M_, 6.5, 12.2, z), at(M_, 26.5, 12.2, z), at(M_, 31, 11, z), at(M_, 36, 9.6, z), at(M_, 56, 9.6, z), at(M_, 59.4, 10.4, z), at(M_, 60.6, 11.8, z), at(J2, 0, 14.5, z), at(E_, -4.0, 14.2, z), at(E_, -2.6, 13.6, z), at(E_, -1.0, 12.3, z), at(E_, 1.2, 12, z), at(E_, 18, 12, z), at(E_, 22.5, 11, z), at(E_, 27.5, 9.4, z), at(E_, 37.5, 9.4, z), at(E_, 41, 9.4, z)]
    sights[f"west {k}"] = [at(W_, 14, 11, z), at(W_, 45, 11, z)]; sights[f"middle west {k}"] = [at(M_, 6, 12.2, z), at(M_, 27, 12.2, z)]; sights[f"middle east {k}"] = [at(M_, 35, 9.6, z), at(M_, 57, 9.6, z)]; sights[f"east {k}"] = [at(E_, 0.2, 12, z), at(E_, 19, 12, z)]; sights[f"east far {k}"] = [at(E_, 26.5, 9.4, z), at(E_, 38.5, 9.4, z)]
for g, n in ((W, "west"), (M, "middle"), (E, "east")):
    u0, u1, v = NICHE[g]; u = u0 + 0.8; F = g.F; moves[f"balconies {n}, from the lawn to the top floor"] = [at(F, u, v + 5.9, L[2]), at(F, u, v + 5.2, L[2]), at(F, u, v + 3.95, L[2] + 1.1, "jump"), at(F, u, v + 2.75, L[3], "jump"), at(F, u + 0.4, v + 1.2, L[3]), at(F, u1 - 2.4, v + 1.2, L[3]), at(F, u1 - 2.4, v + 2.72, L[3]), at(F, u1 - 0.95, v + 2.75, L[3] + 1.05, "jump"), at(F, u1 - 0.85, v + 1.3, L[4], "jump")]
cx, cy = (CHUTE[0] + CHUTE[2]) / 2, (CHUTE[1] + CHUTE[3]) / 2; moves["laundry chute, top floor to laundry"] = [at(J2, cx + 2.0, cy, L[4]), at(J2, cx + 1.2, cy, L[4]), at(J2, cx, cy, L[0], "fall")]
(HERE / "walks.json").write_text(json.dumps(walks) + "\n"); (HERE / "moves.json").write_text(json.dumps({"moves": moves, "bare": bare, "sights": sights}) + "\n")
