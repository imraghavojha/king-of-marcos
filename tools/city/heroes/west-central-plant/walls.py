# The inner walls of the plant. `line(...)`: a wall along x or y with its doors; sides are (toward -v, toward +v). Runs inside frame.py.
ALONG = lambda y: Frame(0, y, 0.0)          # u = x; the first side looks toward -y
UPY = lambda x: Frame(x, 0, math.pi / 2)    # u = y; the first side looks toward +x
D = lambda at, leaf="open", wide=1.0, swing=1, **k: dict(at=at, wide=wide, high=2.15, leaf=leaf, swing=swing, wood=k.pop("wood", "paint#5e7a72@0.2"), **k)
H = lambda at, wide=1.6, high=2.4: dict(at=at, wide=wide, high=high, leaf=None)
def line(name, F, u0, u1, k, doors=(), sides=(HALLW, HALLW), thick=0.16, build="drywall", z1=None, z0=None, dado=None, base=None, **m):
    a = UP[k] if z0 is None else z0; c = z1 or (UP[k + 1] - (0.25 if k == 2 else 0.0 if name[:2] in ("wa", "wb", "wc", "wd", "we") else 0.3)); return lean_wall(h, name, F, u0, u1, a, c, k, doors, sides, thick=thick, build=build, dado=dado, base=base or "paint#6b6f68@0.2", step=4.8, trim=m.pop("trim", "paint#6d7a70@0.2"), **m)
BLOCK, OFFICE, GLAZED = "brickPainted#d9d6c9@0.3", "paint#ddd6c4@0.12", "tileFloor#d5d3c4@0.15"
hall_ = dict(build="block", thick=0.24, dado=(GREENW, 1.3))
# A: between the hall and the front block. Its first side looks into the hall.
line("wa0", ALONG(28.42), -19.2, 9.43, 0, [D(-13.5, wide=1.5, two=True, pane=True), D(1.6), ], (HALLW, GLAZED), **hall_)
line("wa1w", ALONG(28.42), -19.2, -7.0, 1, [D(-17.5), D(-9.0, pane=True)], (HALLW, OFFICE), **hall_); line("wa1e", ALONG(28.42), 3.5, 9.43, 1, [D(8.6, pane=True)], (HALLW, OFFICE), **hall_)
line("wa2w", ALONG(28.42), -19.2, -12.2, 2, (), (HALLW, OFFICE), **hall_); line("wa2e", ALONG(28.42), 3.55, 9.43, 2, (), (HALLW, OFFICE), **hall_)
# B, C: toward the cooling towers. D: between the halls. E: the rooms of the rear block.
conc = dict(build="concrete", thick=0.24); CW = "concrete#a9a59a@0.4"
line("wb0", UPY(9.55), -4.58, 38.72, 0, [D(1.0, wide=1.5, two=True), D(27.2, wide=1.5, two=True)], (CW, HALLW), build="concrete", thick=0.24)
line("wb1", UPY(9.55), -4.58, 38.72, 1, [D(5.15, wood=RED)], (CW, HALLW), build="concrete", thick=0.24); line("wb2", UPY(9.55), -4.58, 38.72, 2, (), (CW, HALLW), build="concrete", thick=0.24)
for k in (0, 1, 2): line(f"wc{k}", ALONG(-4.46), 9.67, 18.6, k, (), (HALLW, CW), build="concrete", thick=0.24)
line("wd0", ALONG(-18.0), -18.36, 18.36, 0, [D(-10.4, wide=1.5, two=True, pane=True), H(3.6, 3.6, 3.2), D(16.6)], (HALLW, HALLW), build="block", thick=0.24, dado=(GREENW, 1.3))
line("wd1", ALONG(-18.0), -18.36, 18.36, 1, [D(-17.5, pane=True), H(1.5, 1.6, 2.3)], (HALLW, HALLW), build="block", thick=0.24); line("wd2", ALONG(-18.0), -18.36, 18.36, 2, (), (HALLW, HALLW), build="block", thick=0.24)
line("we0", UPY(-8.0), -41.9, -18.12, 0, [D(-33.4), D(-27.6, wide=1.5, two=True), D(-20.0)], (HALLW, BLOCK), build="block", thick=0.2, dado=(GREENW, 1.3)); line("we1", UPY(-8.0), -41.9, -18.12, 1, [D(-37.6), D(-26.0, pane=True)], (HALLW, OFFICE), build="block", thick=0.2); line("we2", UPY(-8.0), -41.9, -18.12, 2, [D(-20.4, "shut")], (HALLW, BLOCK), build="block", thick=0.2)
# The rooms of the rear block.
line("r0a", ALONG(-31.0), -18.36, -8.1, 0, [D(-15.8)], (BLOCK, BLOCK), build="block"); line("r0b", ALONG(-24.6), -18.36, -8.1, 0, [D(-12.2)], (BLOCK, BLOCK), build="block")
line("r1a", ALONG(-33.4), -18.36, -8.1, 1, [D(-9.6)], (GLAZED, OFFICE)); line("r1b", ALONG(-23.6), -18.36, -8.1, 1, [D(-17.5), D(-9.6)], (OFFICE, OFFICE)); line("r1c", UPY(-13.4), -41.9, -33.48, 1, [D(-35.0)], (GLAZED, GLAZED)); line("r2a", ALONG(-30.6), -18.36, -8.1, 2, [H(-10.0, 1.8, 2.5)], (BLOCK, BLOCK))
# The front block. On the plant floor one wide room; upstairs offices round the lobby.
line("q0s", UPY(6.08), 33.3, 41.12, 0, (), (GLAZED, GLAZED), build="block"); line("q0t", ALONG(33.3), 6.0, 9.43, 0, [D(8.4)], (GLAZED, GLAZED), build="block")
LOB = "brickTan#c4a27c@0.25"
line("q1w", UPY(-7.12), 28.54, 41.12, 1, [D(31.0, pane=True), D(39.3, pane=True)], (LOB, OFFICE), build="brick", thick=0.2); line("q1e", UPY(3.55), 28.54, 41.12, 1, [D(30.4, pane=True), H(34.3, 1.5, 2.4)], (OFFICE, LOB), build="brick", thick=0.2)
line("q1o", ALONG(35.9), -19.27, -7.22, 1, [D(-13.0)], (OFFICE, OFFICE)); line("q1m", ALONG(33.4), 3.65, 9.43, 1, [D(8.6)], (OFFICE, WARM)); line("q1s", UPY(6.08), 35.2, 41.12, 1, (), (WARM, GLAZED)); line("q1t", ALONG(35.2), 3.65, 6.16, 1, [D(4.7)], (WARM, GLAZED)); line("q1p", ALONG(38.2), 3.65, 6.0, 1, [D(4.7)], (GLAZED, GLAZED))
line("q2d", ALONG(33.3), -12.2, 3.55, 2, [D(-11.4, pane=True), D(2.7, pane=True)], (OFFICE, LOB), thick=0.2); line("q2w", UPY(-12.2), 26.9, 33.3, 2, [D(31.2)], (OFFICE, OFFICE)); line("q2x", UPY(3.55), 26.9, 33.3, 2, [D(31.8)], (OFFICE, OFFICE)); line("q2v", UPY(-7.12), 33.4, 41.12, 2, [H(34.15, 1.3, 2.3)], (LOB, OFFICE), thick=0.2)
line("q2y", UPY(3.55), 33.4, 41.12, 2, [H(34.15, 1.3, 2.3)], (WARM, LOB), thick=0.2); line("q2a", ALONG(33.3), -19.27, -12.28, 2, [D(-14.6)], (OFFICE, OFFICE)); line("q2o", ALONG(35.9), -19.27, -7.22, 2, [D(-9.2, pane=True), D(-15.4)], (OFFICE, GLAZED)); line("q2m", ALONG(33.4), 3.65, 9.43, 2, [D(8.6)], (OFFICE, WARM)); line("q2s", UPY(6.08), 35.2, 41.12, 2, (), (WARM, OFFICE)); line("q2t", ALONG(35.2), 3.65, 6.16, 2, [D(4.7)], (WARM, OFFICE))
