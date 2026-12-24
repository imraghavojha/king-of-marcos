# Sterry's lobby and what lies round it: walls of red brick, screens of pierced white blocks, the gallery. Runs in model.py before the outside.
borrow(HALLS / "lobby.py", "rails"); borrow(HALLS / "dress.py", "boiler")
BRICKW = Looks(REDBRICK, None, None, "paint#8c8f8c@0.1", ROOMDOOR, None); BRICKW.base = None
def P2(name, a, z, k, doors=(), look=None, **more): Pt(name, E, a, z, k, doors, look, **more)
XC = CW - 0.98  # the line of the corridor wall on the lawn side
P2("of.a", (XC, -7.0), (XC, -3.4), 1, [D_(0.9, swing=-1)], BRICKW); P2("of.b", (-19.65, -3.4), (XC, -3.4), 1, [D_(0.85, swing=-1)], BRICKW)  # the office beside the door
XB_ = EX0 + 0.25
P2("br.a", (XB_, -9.4), (XB_, -1.95), 1, (), BRICKW); P2("br.b", (XB_, 5.45), (XB_, 9.44), 1, (), BRICKW)  # the wall behind the hall; the stair climbs behind it
x0, y0, x1, y1 = VOID; GX = 0.75  # half the gap in the rail for the gangplank
rails("gal.a", (x0, y0), (x1, y0), L[2], 2); rails("gal.b", (x1, y0), (x1, -GX), L[2], 2); rails("gal.c", (x1, GX), (x1, y1), L[2], 2); rails("gal.d", (x1, y1), (x0, y1), L[2], 2); rails("gal.e", (x0, y1), (x0, y0), L[2], 2)
# The lowest storey: bicycles, trunks, boilers, and one long room for games.
P2("b0a", (WX1 - 0.25, -2.1), (XB_, -2.1), 0, [O_(4.9, 1.6), D_(9.9), D_(13.9, door=FIREDOOR)]); P2("b0b", (0.0, -9.4), (0.0, -2.1), 0, [O_(5.4, 1.3)]); P2("b0c", (4.6, -9.4), (4.6, -2.1), 0, [D_(1.6, door=FIREDOOR)]); P2("b0d", (WX1 - 0.25, -9.4), (WX1 - 0.25, -2.1), 0, [O_(3.05, 1.5)])
