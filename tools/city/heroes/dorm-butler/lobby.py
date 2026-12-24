# Butler's block: the office with the maroon wall, the teal alcove, rooms above. Runs in model.py before the outside.
DARK = Looks("paint#5a1a26@0.15", None, None, "paint#8c8f8c@0.1", ROOMDOOR, None); DARK.base = None
TEALW = Looks("tileFloor#1f8a89@0.05", None, None, "paint#8c8f8c@0.1", ROOMDOOR, None); TEALW.base = None
def P2(name, a, z, k, doors=(), look=None, **more): Pt(name, E, a, z, k, doors, look, **more)
YW, XW, XA = 23.4, -15.6, -10.2
for k in range(3):  # the office on the lowest storey, a study room above it, a store above that: a door to the north, another to the east
    P2(f"b{k}a", (XW, YW), (XA, YW), k, [D_(4.5, swing=-1)], DARK if k == 0 else None); P2(f"b{k}b", (XW, 17.71), (XW, YW), k, [O_(2.2, 1.4)] if k else ()); P2(f"b{k}c", (XA, 17.71), (XA, YW), k, [D_(5.15, swing=-1)] if k == 0 else ())
AY0, AY1, AX = 26.6, 33.0, -6.4  # the alcove, open to the lobby on its long side
P2("al.s", (XA, AY0), (AX, AY0), 0, (), TEALW); P2("al.n", (XA, AY1), (AX, AY1), 0, (), TEALW)
p = kit.panel("al.head", "wall", "concrete", (XA, (AY0 + AY1) / 2, 3.02), math.pi / 2, 0, (AY1 - AY0, 0.56, 0.36), 0, supports="al.s.0,al.n.0,col.0.-10.2.26.6,col.0.-10.2.33.0"); p.mesh(None, True).box((-3.2, -0.18, -0.28), (3.2, 0.18, 0.28), "tileFloor#1f8a89@0.05", "z+ x- x+")  # a deep teal lintel
P2("b1n", (XA, 26.6), (AX, 26.6), 1, [O_(1.9, 1.5)]); P2("b2n", (XA, 26.6), (AX, 26.6), 2, [O_(1.9, 1.5)])
P2("b1w", (-25.1, 26.6), (-21.0, 26.6), 1, [O_(2.8, 1.5)]); P2("b2w", (-21.0, 17.71), (-21.0, 26.6), 2, [O_(1.6, 1.4), O_(7.2, 1.5)]); P2("b2x", (-21.0, 26.6), (XA, 26.6), 2, [O_(2.6, 1.6), O_(8.6, 1.6)])
