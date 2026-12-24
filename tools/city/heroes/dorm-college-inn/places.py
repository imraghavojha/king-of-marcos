# Ground to keep clear of trees, the places a mission can name, and the routes for quad-kit/walk.ts, written with the model so that they always fit it.
clear = [[[CX - 3.2, YF], [CX + 3.2, YF], [CX + 3.2, 18.4], [CX - 3.2, 18.4]], [list(F(M[2], FRONT + OUT)), list(F(M[4], FRONT + OUT)), list(F(M[4], FRONT + OUT + 4)), list(F(M[2], FRONT + OUT + 4))]]
for a, c, w in ((west, (-31.6, 1.4), 2.4), ((-27.0, -11.7), (9.4, -11.7), 6.2), ((9.4, -13.6), (15.4, -13.6), 2.2), ((-26.0, 12.0), (23.3, 12.0), 6.0), ((26.2, 15.0), (26.2, 2.2), 5.6), ((27.2, 2.2), (27.6, -12.0), 3.0), (bins, (bins[0], -13.4), 2.6), ((14.0, -13.6), (37.4, -13.6), 2.4)): clear.append(W.strip(a, c, w))
save_info(kit, cuts=[cut_ring(kit, [F(0.6, -OUT + 0.6), F(LONG - 0.6, -OUT + 0.6), F(LONG - 0.6, FRONT + OUT - 0.6), F(0.6, FRONT + OUT - 0.6)], B0 - 0.35)], clear=[[[round(q[0], 2), round(q[1], 2)] for q in ring] for ring in clear])
P_ = lambda g, n, p, z, note="": kit.place(g, n, (*p, z), note); at_ = lambda u, v: F(u, v)
P_("Outside", "Head of the entrance stair", foot, land(*foot) + 0.04, "a white box with the name hangs over it"); P_("Outside", "Foot of the entrance stair", (CX, 10.6), DW, "between brick walls, 2.6 m under the street"); P_("Outside", "West door", (-26.2, 0.04), TZ, "first floor, level with the ground"); P_("Outside", "Door by the bins", (bins[0], -9.7), B0 - 0.02, "basement, level with the lane"); P_("Outside", "Terrace", (-15.6, -13.6), TZ, "green tables, a brick grill; at its east end a wall of 2.4 m over the lane")
P_("Outside", "Foot of the front balcony stair", (esc0[0], F(0, FRONT + OUT)[1] + 0.6), F1 - 0.02, "nine flights, to the roof"); P_("Outside", "Foot of the rear balcony stair", (esc1[0], F(0, -OUT)[1] - 0.6), F1 - 0.02, "to the fifth floor")
P_("Lobby", "Lobby", at_(23.3, 11.6), B0, "two storeys: white columns, lime green sofas"); P_("Lobby", "Left luggage", at_(24.1, 14.0), B0); P_("Lobby", "Reception", at_(18.6, 4.4), B0); P_("Lobby", "Hall office", at_(18.0, 1.6), B0); P_("Lobby", "Lifts", at_(23.3, 7.2), B0); P_("Lobby", "Television corner", at_(29.0, 3.4), B0); P_("Lobby", "Gallery", at_(23.3, 7.2), F1, "sees the whole lobby and the street through tall glass")
for n, u, v, note in (("Laundry", 36.6, 9.6, "two rows of white washers"), ("Games room", 43.0, 11.4, "a pool table, table tennis"), ("Kitchen of those who stayed", 34.4, 4.6, ""), ("Bins", 44.0, 2.0, "the way out at the back"), ("Bicycles", 5.0, 10.4, ""), ("Trunks", 10.0, 11.6, "the soldiers' store when they hold the house"), ("Bedding", 10.5, 2.2, "mattresses of a hundred rooms")): P_("Basement", n, at_(u, v), B0, note)
P_("First floor", "Office", at_(MID(7) + 0.6, 3.2), F1)
for k in range(1, 10):
    P_("Floors", f"Floor {k}, by the lifts", at_(MID(6), 7.25), UP[k]); 
    if k > 1: P_("Floors", f"Floor {k}, lounge", at_(MID(6), 9.2), UP[k], "a balcony over the street")
for k in (3, 6, 9): P_("Floors", f"Floor {k}, balcony stair", at_(M[2] + 0.9, FRONT + 0.8), UP[k])
taken = {}
for (k, sd, j), kind in sorted(OPEN.items()):
    if taken.get(kind, 0) < 4 and (kind, k) not in taken and k > 1: taken[kind] = taken.get(kind, 0) + 1; taken[kind, k] = 1; R, w, d, o = frame_of(sd, j); P_("Rooms", {"live": "Room of someone who stayed", "pack": "Room packed in a hurry", "army": "Soldiers' room", "strip": "Stripped room"}[kind] + f" {number_(k, sd, j)}", R(door_side(sd, j) * o * 0.6, 3.3), UP[k])
P_("Roof", "Roof", at_(23.0, 13.0), ROOF, "highest ground of the hill; a rail of white crenels 1.1 m high"); P_("Roof", "Roof, where the balcony stair ends", at_(M[2] + 6.0, 13.2), ROOF)

# ---- Routes.
RUN = 1.475 / math.tan(math.radians(34.5)) + 0.6; C7 = 7.25; WALKS = {}
def climb(j, a, c):
    T, out, o = X.at(MID(j), LAND, -math.pi / 2), [], 0.06 + 0.75
    for k in range(a, c): z0, z1 = UP[k], UP[k + 1]; out += [(*T(-0.6, -o), z0), (*T(RUN, -o), (z0 + z1) / 2), (*T(RUN, o), (z0 + z1) / 2), (*T(-0.6, o), z1)]
    return out
w_ = lambda k, *q: [(*F(u, v), UP[k]) for u, v in q]; g_ = lambda *q: [(x, y, land(x, y)) for x, y in q]
def balconies(sd, j, k0, k1):
    """Up from balcony to balcony: the flight, the second room's door, the door between the rooms, the first room's door, the next flight."""
    a, out = M[j], []; v = (lambda q: FRONT - q) if sd > 0 else (lambda q: q); b_ = FRONT + 0.76 if sd > 0 else -0.76
    for k in range(k0, k1):
        out += [(*F(a + 0.95, b_), UP[k]), (*F(a + 1.3, b_), UP[k]), (*F(a + 5.4, b_), UP[k + 1])]
        if k + 1 < 10: um = a + 1.75; ub = a + 5.25; out += w_(k + 1, (ub + 0.9, b_), (ub + 0.9, v(1.0)), (ub + 0.75, v(3.5)), (ub - 0.7, v(SW + CONNECT)), (um + 0.7, v(SW + CONNECT)), (um - 0.75, v(3.5)), (um - 0.9, v(1.0)), (um - 0.9, b_))
    return out
stairway = [(*F(G0 + 0.79, v), z) for v, z in ((12.9, B0), (12.35, B0), (8.0, F1), (7.25, F1))]
WALKS["street, entrance stair, lobby, up to the gallery, west door"] = g_((CX, 19.5), foot) + [(CX, 11.0, DW)] + w_(0, (MID(6), 15.2), (MID(6), 12.6), (19.0, 11.6)) + stairway + w_(1, (10.0, C7), (1.0, C7), (-1.4, C7)) + [(-25.9, 0.04, TZ), (-27.0, 0.04, TZ)] + g_((-29.6, 0.4))
WALKS["the basement from end to end: bicycles, trunks, bedding, reception, office, lobby, television, kitchen, laundry, games, bins, lane"] = w_(0, (MID(6), 15.2), (MID(6), 12.6), (22.3, 9.0), (15.2, C7), (12.8, C7), (5.85, C7), (5.85, 9.4), (4.9, 11.4), (5.9, 12.0), (8.0, 12.0), (12.85, 9.4), (12.85, C7), (9.35, C7), (9.35, 5.0), (9.6, 2.1), (12.9, 2.05), (13.2, 1.2), (14.8, 1.2), (15.0, 2.4), (15.0, 4.6), (15.6, C7), (22.3, 9.0), (23.3, C7), (30.0, C7), (29.6, 3.6), (31.4, 2.6), (33.4, 2.6), (33.3, 3.9), (36.6, 4.2), (38.4, 4.6), (38.4, C7), (34.9, C7), (34.9, 9.4), (38.4, 9.4), (38.5, 12.0), (40.4, 12.0), (40.6, 8.9), (41.9, 8.8), (41.9, C7), (45.4, C7), (45.4, 5.4), (44.8, 4.0), (44.8, -0.6)) + [(bins[0], -9.6, B0 - 0.02)] + g_(bins, (bins[0], -13.4), (30.0, -14.2))
WALKS["balcony to balcony, up the front to the roof"] = [(esc0[0], 13.4, land(esc0[0], 13.4) + 0.05), (esc0[0], F(0, FRONT + OUT)[1] + 0.6, F1 - 0.02)] + balconies(1, 2, 1, 10) + w_(10, (M[2] + 6.0, 13.2), (20.0, 12.4))
WALKS["balcony to balcony, up the back to the fifth floor"] = [(esc1[0], F(0, -OUT)[1] - 2.0, TZ), (esc1[0], F(0, -OUT)[1] - 0.6, TZ)] + balconies(-1, 4, 1, 5) + w_(5, (M[4] + 0.86, 0.95), (M[4] + 0.66, 3.4), (M[4] + 0.66, 5.4), (M[4] + 0.66, C7))
WALKS["round the house: forecourt, west terrace, terrace, down to the lane, east walk"] = [(x, y, z) for x, y, z in ((-14.0, 13.2, land(-14.0, 13.2) + 0.05), (-22.0, 13.2, land(-22, 13.2) + 0.05), (-24.6, 12.6, land(-24.6, 12.6) + 0.05), (-25.4, 8.2, TZ), (-25.8, 5.0, TZ), (-26.2, 2.6, TZ), (-26.4, 0.0, TZ), (-26.4, -3.0, TZ), (-24.6, -11.6, TZ), (0.0, -11.6, TZ), (8.6, -13.6, TZ), (14.6, -13.6, land(14.6, -13.6)), (bins[0], -13.4, land(bins[0], -13.4)), (27.6, -11.0, land(27.6, -11.0)), (27.4, 0.0, land(27.4, 0.0)), (26.2, 12.0, land(26.2, 12.0)))]
for j, n in ((1, "west"), (11, "east")): WALKS[f"{n} stair from the basement to the roof"] = w_(0, (MID(j), C7), (MID(j), 5.4)) + climb(j, 0, 10) + w_(10, (MID(j), 5.4), (MID(j), 7.4), (MID(j) + (8 if j == 1 else -7), 11.4))
for k in (1, 4, 8, 9): WALKS[f"floor {k}, corridor from end to end"] = w_(k, (-1.0 if k == 1 else -0.5, C7), (M[4], C7), (MID(6), C7), (M[9], C7), (LONG + 0.5, C7))
for (k, sd, i) in sorted(JOIN):  # one way round through a pair of rooms on every other floor
    if k % 2 == 0 and not any(sd == a and i == j + 1 for a, j, *_ in STACKS) and f"r{k}" not in done:
        done.add(f"r{k}"); v = (lambda q: FRONT - q) if sd > 0 else (lambda q: q); ga, gb = M[i - 1] + 0.68, M[i] + 0.68; WALKS[f"floor {k}, room {number_(k, sd, i - 1)} and by the door between to {number_(k, sd, i)}"] = w_(k, (ga, C7), (ga, v(5.6)), (ga + 0.1, v(4.02)), (M[i] - 0.6, v(4.02)), (M[i] + 0.75, v(4.02)), (gb, v(5.6)), (gb, C7))
(HERE / "walks.json").write_text(json.dumps({n: [[round(float(e), 2) for e in q] for q in pts] for n, pts in WALKS.items()}, indent=1) + "\n")
