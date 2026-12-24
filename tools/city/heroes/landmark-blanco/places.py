# Named places. Step 1: one per hall, corridor and end room of every floor, so that the walks have something to reach.
FLOORS = ("cellar", "garden floor", "lawn floor", "third floor", "top floor")
def pl(group, name, p, z, note=""): kit.place(group, name, (*p, z), note)
for k, z in enumerate(LV[:5]):
    g_ = FLOORS[k]
    pl(g_, f"west stair {k}", S1(0, -1.2), z); pl(g_, f"east stair {k}", S2(0, -1.2), z)
    pl(g_, f"west corridor {k}", W.F(28, 11.0), z); pl(g_, f"middle corridor west {k}", M.F(16, 12.2), z); pl(g_, f"middle corridor east {k}", M.F(46, 9.6), z); pl(g_, f"east corridor {k}", E.F(9, 12.0), z); pl(g_, f"east corridor far {k}", E.F(32, 9.4), z)
    pl(g_, f"west end back {k}", W.F(10, 5), z); pl(g_, f"west end {k}", W.F(10, 11), z); pl(g_, f"east end back {k}", E.F(44, 4), z); pl(g_, f"east end {k}", E.F(48, 9.4), z)
    pl(g_, f"knee middle {k}", M.F(31, 11), z); pl(g_, f"knee east {k}", E.F(22.5, 11), z)
    pl(g_, f"kitchen {k}", J1(-9, 6), z); pl(g_, f"joint east left {k}", J2(-10, 7), z); pl(g_, f"joint east right {k}", J2(11, 8), z); pl(g_, f"repair shaft {k}", SF(0.55, -0.6), z)
    if k > 1: pl(g_, f"balcony west {k}", W.F(10.5, 17), z); pl(g_, f"balcony middle {k}", M.F(31.2, 17), z); pl(g_, f"balcony east {k}", E.F(42, 17), z); pl(g_, f"lawn side of the west joint {k}", (-10, -5), z); pl(g_, f"lawn side of the east joint {k}", H2.line(0.5) if k == 2 else J2(-2, 20), z)
pl("roof", "west hut", S1(0, -1.2), TOP); pl("roof", "east hut", S2(0, -1.2), TOP); pl("roof", "over the portals", (0, -3), TOP); pl("roof", "west end roof", W.F(4, 4), TOP); pl("roof", "east end roof", E.F(48, 4), TOP); pl("roof", "repair hole", SF(0.55, -0.6), TOP)
pl("outside", "portals", (0, 2.5), land(0, 2.5)); pl("outside", "garage door", (5.46, -28), -1.19); pl("outside", "east back door", J2(-6, -2), land(*J2(-6, -2))); pl("outside", "bike room door", M.F(31.2, -1.8), -1.19)
