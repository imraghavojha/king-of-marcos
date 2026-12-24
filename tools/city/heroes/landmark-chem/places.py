
# The silhouette from more than 300 m, and the places. Runs inside model.py, last.
def far(m):
    def side(a, z, lo, hi, mat):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n); return n
    ring = [Q[i] for i in (4, 3, 2, 1, 0, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 8, 7, 6, 5)]
    for i, (a, z) in enumerate(zip(ring, ring[1:] + ring[:1])):
        tower_ = 2 <= i <= 10; lo = B_ if a == Q[5] else -8.0; n = side(a, z, C_ - 0.4 if a == Q[5] else lo, TT if tower_ else TOP + PAR, BRICK); l = math.dist(a, z)
        if l > 7 and not tower_:
            k = max(1, round(l / 5.2)); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l)
            for j in range(k):
                c = l * (j + 0.5) / k; p, q = [(a[0] + d[0] * (c + o) + n[0] * 0.05, a[1] + d[1] * (c + o) + n[1] * 0.05) for o in (-1.6, 1.6)]
                for lo_, hi_, mat in ((C_ + 0.85, C_ + 3.35, "paint#4a5359@0.1"), (C_ + 3.35, D_ + 0.85, WHITE), (D_ + 0.85, D_ + 2.95, "paint#4a5359@0.1")): m.quad((*p, lo_), (*q, lo_), (*q, hi_), (*p, hi_), mat, (*n[:2], 0))
    side(E(UL, VG), E(0, VG), B_, C_ - 0.4, "paint#5d625f@0.1")
    for u in PU:
        c = [E(u + a, 0.52 + b_) for a, b_ in ((-0.5, -0.5), (-0.5, 0.5), (0.5, 0.5), (0.5, -0.5))]
        for a, z in zip(c, c[1:] + c[:1]): side(a, z, B_, C_ - 0.4, BRICK)
    for q in cells([Q[4], Q[5], Q[6], Q[7], Q[8], Q[12], Q[13], Q[14], Q[15], Q[16], Q[17], Q[18], Q[3]], 60): m.face([(*v, TOP) for v in q], RED, (0, 0, 1))
    m.face([(*Q[i], TT) for i in (1, 0, 25, 20, 19, 2)], RED, (0, 0, 1)); c = [E(*q) for q in SC1]; [side(a, z, TOP, SCR, GREYW) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, SCR - 0.6) for q in c], "paint#b9b6aa@0.4", (0, 0, 1))
h.far = far
G1, G2, G3 = "Exterior doors", "Stairs", "Rooms"
for name, p, note in (("Lobby, west door", E(17.8 + 7.85, 3.9, B_), "level 2 (the Quad's), under the deep walk; one of three"), ("Lobby, middle door", E(UL - 0.35 - 15.15, 3.9, B_), "level 2"), ("Lobby, door by the name wall", E(UL - 0.35 - 19.65, 3.9, B_), "level 2"),
    ("Passage door", E(-1.1, 10.2, B_), "level 2, under the link beside the name tower"), ("State Street door", O(14.8, 17.3, A_), "level 1, foyer below the lecture hall"), ("Court door", O(-12.0, -1.4, A_), "level 1, from the court behind the passage"), ("Dock, roll door", O(-19.8, 17.4, G_), "dock level, 4.4 wide"), ("Dock, side door", O(-15.9, 17.4, G_), "dock level")): kit.place(G1, name, p, note)
for k, (lo, hi) in enumerate(((G_, A_), (A_, B_), (B_, C_), (C_, D_), (D_, TOP))): kit.place(G2, f"West stair, level {k}", O(WX, 7.0, lo), "from the dock to the roof, solid" if k == 0 else "")
kit.place(G2, "West stair, roof", O(WX, 9.6, TOP), "stair head, door to the north")
for k in (2, 3, 4): kit.place(G2, f"Tower stair, level {k}", E(-3.9, 8.9 if k > 2 else 8.9, LV[k]), "inside the name tower; reached over the link" if k > 2 else "door to the passage")
kit.place(G2, "Lobby stair, foot", E(SC, SV0 - 1.0, B_), "glass sides, straight"); kit.place(G2, "Lobby stair, head", E(SC, SV1 + 0.6, C_), "comes up beside the organic lab")
for name, p, note in (("Lobby", E(16, 6.6, B_), "cafe, sofas, a molecule of caffeine under the ceiling"), ("Study commons", E(6, 14.8, B_), "table of the elements 5.5 m wide on the back wall"), ("Seminar room", E(6, 21.8, B_), ""), ("Lecture hall, top", E(18.2, 11.2, B_), "ten rows fall 4.4 m to the street level; two aisles"), ("Lecture hall, floor", E(24, 23.1, A_), "demonstration bench, sliding boards, two doors behind to the foyer and the prep room"), ("Foyer", O(13.6, 12.6, A_), "street level"), ("Glass shop", O(-18.0, 13.4, A_), ""), ("Magnet", O(-6.4, 11.4, A_), "red line round it"), ("Locker room", O(-19.0, 4.8, A_), ""), ("General chemistry lab, west", E(8.9, 8.2, C_), "hoods on both side walls, shower by the door"), ("General chemistry lab, east", E(19.6, 7.9, C_), ""), ("Balance room", E(28, 6.6, C_), "stone tables"), ("Organic lab, west", E(6.0, 12.5, C_), ""), ("Organic lab, east", E(22.0, 12.5, C_), ""), ("Physical lab", O(-15.6, 11.0, C_), "long room on State Street"), ("Lounge", E(5.0, 7.4, D_), "table of the elements, sofas over the Quad"), ("Research lab", E(6.6, 12.5, D_), ""), ("Instrument room", E(22, 23.9, D_), "four spectrometers and a laser table"), ("Students' desks", E(4.5, 25.0, D_), ""), ("Plant deck", E(16.6, 17.4, TOP), "between the ducts, screens on four sides")): kit.place(G3, name, p, note)
