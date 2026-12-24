# Named places of Lantana Hall. Runs near the end of model.py.
pl = kit.place
for n_, p, note in (("Top of the long stair, under the portico", (*P_(0.9, 3.4), PZ), "level 2, between the fins"), ("Lobby doors, left leaf", P_(1.36, -0.8, L[1]), "level 2, stand open"), ("Lobby doors, right leaf", P_(-1.36, -0.8, L[1]), "level 2, stand open"), ("Courtyard door", (21.6, -10.0, L[0]), "level 1, stands open"), ("West door of the block", (16.6, -16.4, L[0]), "level 1, stands open"),
                    ("North end door", (CX, 32.4, L[0]), "level 1, stands open"), ("West end door", (-43.2, CY, L[1]), "level 2, on the hill, stands open"), ("Path door, east side", east.sides[1](9.5 * PITCH, 5.6, L[0]), "level 1, stands open")): pl("Ways in", n_, p, note)
for k in range(4): pl("Stairs", f"Block stair, level {k + 1}: foot", (18.4, -13.6, L[k])); pl("Stairs", f"Block stair, to level {k + 2}: head" if k < 3 else "Block stair, to the flat roof", (16.8, -13.6, LV[k + 1]))
for n_, p, note in (("Lobby floor", (25.7, -21.0, L[1]), "two storeys high"), ("Gallery over the lobby", (20.6, -19.5, L[2]), ""), ("Gallery, desk side", (25.7, -13.4, L[2]), ""), ("Block, level 1", (25.7, -21.5, L[0]), ""), ("Block, level 4", (25.7, -21.5, L[3]), "")): pl("Lobby and block", n_, p, note)
for n_, p, note in (("Balcony behind the clay screen, level 3", P_(-1.36, 1.3, L[2]), "through the turquoise door; you see out, nobody sees in"), ("Balcony behind the clay screen, level 4", P_(1.36, 1.3, L[3]), "the same"), ("Flat roof of the block", (28, -20, TOP), "from the block stair")): pl("Outside", n_, p, note)
wing_places("east wing", east); wing_places("west wing", west)
for n_, p, note in (("Foot of the long stair", P_(0, 13.4, land(*P_(0, 13.4))), ""), ("Courtyard", (10, 0, land(10, 0)), "")): pl("Outside", n_, p, note)

# ---- Walks for quad-kit/walk.ts: the ways a player takes, checked with the game's own movement.
sw, wst, est = MAIN, stairframe(west.sides[0], 15 * PITCH)[0], stairframe(east.sides[0], 11 * PITCH)[0]
def climb(F, k0, k1):
    """Up a switchback from storey k0 to k1, and round its open edge on every storey."""
    out_ = []
    for k in range(k0, k1): r_ = (LV[k + 1] - L[k]) / 2 / math.tan(math.radians(34)); zm = (L[k] + LV[k + 1]) / 2; out_ += [(*F(-0.4, -0.95), L[k]), (*F(-0.76, -0.3), L[k]), (*F(-0.81, r_ + 0.8), zm), (*F(0.81, r_ + 0.8), zm), (*F(0.76, -0.3), LV[k + 1]), (*F(0.4, -0.95), LV[k + 1])]
    return out_
FOOT_ = P_(0.9, 13.6); lobby_in = [(*FOOT_, land(*FOOT_)), P_(0.9, 7.9, zl), P_(0.9, 3.4, PZ), P_(1.36, 1.0, PZ), P_(1.36, -1.2, L[1])]
U = lambda w, u, k, v=0: w.F(u, v, L[k])
WALKS = {"long stair, lobby, desk": [*lobby_in, (30.9, -22.0, L[1]), (28.3, -17.0, L[1]), (28.3, -16.0, L[1]), (22.9, -16.0, L[1]), (22.4, -13.6, L[1]), (21.9, -12.6, L[1])],
         "lobby, block stair to the roof": [*lobby_in, (30.0, -24.2, L[1]), (19.9, -24.2, L[1]), (18.4, -14.9, L[1]), *climb(sw, 1, 4)],
         "court door, up the block stair": [(21.6, -5.8, land(21.6, -5.8)), (21.6, -10.4, L[0]), (21.0, -11.25, L[0]), (19.72, -11.25, L[0]), (19.76, -14.4, L[0]), *climb(sw, 0, 1), (19.8, -17.0, L[1])],
         "west wing, end to end, level 2": [(-46.4, CY, land(-46.4, CY)), (-43.0, CY, L[1]), (12.0, CY, L[1]), (20.0, CY, L[1])],
         "west end stair": [U(west, 53.0, 1), *climb(wst, 1, 3), U(west, 53.0, 3), U(west, 2, 3)],
         "north end, level 1": [(CX, 36.4, land(CX, 36.4)), (CX, 32.2, L[0]), (CX, -10.0, L[0]), (30.0, -17.4, L[0])],
         "north end stair": [U(east, 41.0, 0), U(east, 40.2, 0), *climb(est, 0, 3), U(east, 40.2, 3), U(east, 2, 3)]}
q_ = east.sides[1]; WALKS["path door, east side"] = [(*q_(9.5 * PITCH, 9.6), land(*q_(9.5 * PITCH, 9.6))), q_(9.5 * PITCH, 5.4, L[0]), q_(9.5 * PITCH, 0, L[0])]
(HERE / "walks.json").write_text(json.dumps({n_: [[round(float(v), 2) for v in p] for p in ps] for n_, ps in WALKS.items()}, indent=1) + "\n")
