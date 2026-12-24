# Lantana's block: walls of its rooms, the gallery round the lobby. Runs in model.py before the outside.
def rails(name, a, z, zf, st, supports=None, mat=TURQ, top_="planks#a8743f@0.15", high=1.06, set_=None):
    """A balustrade of flat bars under a wooden rail, one panel for every 2.4 m."""
    n = math.dist(a, z); c = max(1, round(n / 2.4)); yaw = math.atan2(z[1] - a[1], z[0] - a[0])
    for i in range(c):
        t = (i + 0.5) / c; w = n / c; p = kit.panel(f"{name}.{i}", "rail", "railing", (a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, zf + high / 2), yaw, 0, (w, high, 0.06), st, supports=supports, set=set_); m = p.mesh(None, True); k = max(2, round(w / 0.16))
        m.box((-w / 2, -0.045, high / 2 - 0.05), (w / 2, 0.045, high / 2), top_); m.box((-w / 2, -0.02, -high / 2 + 0.07), (w / 2, 0.02, -high / 2 + 0.1), mat); [m.box((-w / 2 + w * (j + 0.5) / k - 0.006, -0.02, -high / 2), (-w / 2 + w * (j + 0.5) / k + 0.006, 0.02, high / 2 - 0.05), mat, "z- z+") for j in range(k)]
x0, y0, x1, y1 = VOID
rails("gal.a", (x0, y0), (x1, y0), L[2], 2); rails("gal.b", (x1, y0), (x1, y1), L[2], 2); rails("gal.c", (x1, y1), (x0, y1), L[2], 2); rails("gal.d", (x0, y1), (x0, y0), L[2], 2)
DARK = Looks("paint#4c1520@0.15", None, None, "paint#8c8f8c@0.1", TURQ, None); DARK.base = None
YW, XE = -11.75, 31.35  # the office behind the desk
def P2(name, a, z, k, doors=(), look=None, **more): Pt(name, E, a, z, k, doors, look, **more)
# Level 1: the mail room by the stair, games in the middle, the boiler room in the corner.
P2("b0a", (20.2, -9.18), (20.2, -13.4), 0, [O_(2.35, 2.6)]); P2("b0b", (20.2, -13.4), (XE, -13.4), 0, [D_(2.6), D_(9.2, door=FIREDOOR)]); P2("b0c", (26.6, -9.18), (26.6, -13.4), 0); P2("b0d", (XE, -13.4), (XE, -11.95), 0)
P2("b0e", (15.75, -22.6), (21.3, -22.6), 0, [O_(4.2, 1.6)])
# Level 2: the office, and the maroon wall behind the desk.
P2("b1a", (21.0, YW), (XE, YW), 1, [D_(0.8, swing=-1), D_(9.4, swing=-1)], DARK); P2("b1b", (XE, -9.05), (XE, YW), 1); P2("b1c", (21.0, -9.18), (21.0, YW), 1)
# Level 3: the study room over the office. Level 4: three rooms, two doors each.
P2("b2a", (21.0, YW), (XE, YW), 2, [O_(1.6, 1.4), O_(8.6, 1.4)]); P2("b2b", (XE, -9.05), (XE, YW), 2); P2("b2c", (21.0, -9.18), (21.0, YW), 2)
P2("b3a", (21.3, YW), (XE, YW), 3, [O_(1.6, 1.4), O_(8.4, 1.4)]); P2("b3b", (XE, -9.05), (XE, YW), 3); P2("b3c", (21.3, -28.1), (21.3, -9.18), 3, [O_(2.4, 1.6), O_(9.9, 1.6), O_(14.0, 1.4)]); P2("b3d", (21.3, -19.5), (30.2, -19.5), 3, [O_(2.2, 1.6), O_(6.8, 1.6)])
