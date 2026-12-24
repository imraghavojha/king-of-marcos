# Named places in the world, for the mission and for the walk test. Runs inside model.py.
pl = kit.place
for n, p, note in (("Porch", (0.1, -31.0, 0.17), "under the pyramid roof"), ("Front doors", (0, -25.6, L[0]), "three pairs, behind the arcade"), ("Arcade, left end", (-30, -26.4, L[0]), ""), ("Arcade, right end", (30, -26.4, L[0]), ""), ("North door", (0, 22.6, L[0]), "to the back street, 3 m down"), ("West door", (-41.5, 12.3, L[0]), ""), ("East door", (41.5, 12.3, L[0]), ""), *[(k, (*q, land(*q)), "foot") for k, q in FEET.items()],
                   ("Court, left half", (-14.0, 3.0, land(-14, 3)), "tables"), ("Court, right half", (14.0, 3.0, land(14, 3)), "dry fountain"), ("Covered way", (0, 6.2, L[0]), "between the hall and the north side")): pl("Outside and doors", n, p, note)
for n, p, note in (("Key board", (-6.9, -7.8, L[0]), "HERE and AWAY; nine tags still say HERE"), ("Tree", (-3.4, -5.6, L[0]), "with the luggage nobody could carry"), ("Desk", (-8.3, -20.8, L[0]), "in front of it"), ("Desk, behind", (-8.3, -22.9, L[0]), ""), ("Letter boxes", (10.6, -22.5, L[0]), ""), ("Laundry", (-15.0, -15.6, L[0]), "between the two rows of washers"), ("Game room", (15.4, -15.6, L[0]), ""), ("Parcel room", (-15.0, -21.4, L[0]), ""), ("Hall office", (15.0, -21.6, L[0]), ""), ("Study hall", (-30.6, 3.6, L[0]), ""), ("Long kitchen", (34.6, 3.4, L[0]), "")): pl("Ground floor", n, p, note)
pl("Gallery", "Gallery over the hall", (0, -12.0, L[1]), "with the best view of the tree")
pl("Stairs", "Grand stair: foot", (gx, ye + run * 2 + land_ + 0.6, L[0])); pl("Stairs", "Grand stair: head", (gx, ye - 0.9, L[1]))
for tag, F in CORES.items():
    for k in range(4): x, y = F(0, 0.75); pl("Stairs", f"Stair {tag}, level {k + 1}", (x, y, L[k]))
for k in range(4):
    for n, x, y in (("front, left", -20.0, -19.03), ("front, right", 20.0, -19.03), ("back, left", -20.0, 19.03), ("back, right", 20.0, 19.03), ("left", -37.33, 3.0), ("right", 37.33, 3.0)): pl("Corridors", f"Level {k + 1}, {n}", (x, y, L[k]))
    for n, gx_, gy_ in (("front left", -1, -1), ("front right", 1, -1), ("back right", 1, 1), ("back left", -1, 1)): pl("Lounges", f"Level {k + 1}, {n}", (gx_ * 39.6, gy_ * 23.7, L[k]))
names_ = {"b": "stripped", "h": "packed in a hurry", "l": "lived in", "s": "soldiers"}
for F, ub, um, v0, v1, k, st, i, row in ROOMS: x, y = F((ub + um) / 2 + 0.1 * (1 if um > ub else -1), v0 + 1.45); pl("Bedrooms", f"Level {k + 1}, bedroom {i} ({row})", (x, y, L[k]), names_[st])
for F, s_, hf, vb, k, ab, i, row, c in LIVING: x, y = F(s_ * 3.4, vb / 2 + 0.2); pl("Suites", f"Level {k + 1}, living room {i} ({row})", (x, y, L[k]), "")
for sg in (-1, 1): pl("Kept rooms", f"Common room {'left' if sg < 0 else 'right'}", (sg * 2.2, -21.0, L[1]), "the room that was here before")
