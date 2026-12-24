# The pipe cellar, the tunnels and their mouth at the foot of a ramp behind the house. Runs inside model.py.
WALLC, FLOORC = "concrete#a19c90@0.5", "concrete#87857c@0.6"
def low(name, F, u0, u1, doors=(), sides=(WALLC, WALLC), top=P0 - 0.3): return line(f"t.{name}", F, u0, u1, 0, doors, sides, build="concrete", thick=0.25, z0=T, z1=top, base="concrete#77756c@0.6", trim=WALLC)
for tag, (x0, y0, x1, y1) in CELLAR.items(): plate(h, f"t.floor.{tag}", [(x0, y0, x1, y1)], T, 0.3, "concrete", 0, FLOORC, None, step=6.2)
low("s0", UPY(14.875), -42.05, -15.9, (), (WALLC, None)); low("s1", UPY(17.725), -42.05, -15.9, (), (None, WALLC))
low("cs", ALONG(-15.775), 1.0, 18.36, [H(16.3, 2.4, 2.75)]); low("cn", ALONG(-6.125), 1.0, 18.36, [H(5.2, 2.4, 2.75)]); low("cw", UPY(1.125), -15.65, -6.25, (), (WALLC, None)); low("ce", UPY(18.235), -15.65, -6.25, (), (None, WALLC))
low("n0", UPY(3.725), -6.0, 30.0, (), (WALLC, None)); low("n1", UPY(6.675), -6.0, 30.0, (), (None, WALLC))
low("hs", ALONG(30.125), 0.0, 9.55, [H(5.2, 2.4, 2.75)]); low("hw", UPY(0.125), 30.25, 41.12, [H(34.5, 2.2, 2.5)], (WALLC, WALLC)); low("he", UPY(9.43), 30.25, 41.12, (), (None, WALLC), P0 - 0.02); low("hn", ALONG(41.0), 0.25, 6.19, (), (WALLC, None)); low("hn2", ALONG(41.0), 6.19, 9.3, (), (WALLC, None), P0 - 0.02)
low("u0", ALONG(33.125), -8.0, 0.0, (), (None, WALLC)); low("u1", ALONG(35.875), -8.0, 0.0, (), (WALLC, None)); low("u2", UPY(-7.875), 33.25, 35.75, (), ("paint#0d0d0d@0.2", None))
for i, (x, y) in enumerate(((5.6, -11.0), (9.6, -8.0), (13.6, -9.4))): column(h, f"t.col{i}", x, y, T, P0 - 0.3, 0, 0.2, WALLC, square=True)
for i, (x, y) in enumerate(((3.2, 35.6),)): column(h, f"t.colh{i}", x, y, T, P0 - 0.3, 0, 0.2, WALLC, square=True)
def bundle(m, w, d, t):
    """Four pipes on brackets along a tunnel's wall."""
    for z, r_, c_ in ((0.62, 0.17, LAG), (0.12, 0.13, LAG), (-0.36, 0.17, GREEN), (-0.82, 0.17, GREEN)): m.tube((-w / 2, 0, z), (w / 2, 0, z), r_, c_, 9, caps=False)
    m.tube((-w / 2, -0.02, 0.95), (w / 2, -0.02, 0.95), 0.045, BLUE, 6, caps=False)
    for x in (-w * 0.3, w * 0.3): m.box((x - 0.03, 0.17, -t / 2), (x + 0.03, 0.22, t / 2), GREY, "z- z+"); [m.box((x - 0.025, -0.2, z), (x + 0.025, 0.2, z + 0.04), GREY, "y+") for z in (0.4, -0.06, -0.57, -1.03)]
def pipes_along(tag, F, u0, u1, v):
    n = max(1, round((u1 - u0) / 5.2)); [solid(h, f"t.pipes.{tag}{i}", F, u0 + (u1 - u0) * (i + 0.5) / n, v, T + 0.25, (u1 - u0) / n, 0.42, 2.2, 0, build="metalSheet", draw=bundle) for i in range(n)]
pipes_along("s", Frame(17.6, 0, -math.pi / 2), 16.6, 41.6, -0.25); pipes_along("n", Frame(6.55, 0, -math.pi / 2), -29.4, 5.4, -0.25); pipes_along("c", ALONG(-6.25), 7.2, 17.6, -0.25); pipes_along("u", ALONG(35.75), -6.2, -0.4, -0.25)
# Vessels and pumps of the cellar: the condensate comes back here.
thing("t.cond", 3.6, -13.6, 3.4, 1.5, 1.9, lambda m, w, d, t: (m.tube((-w / 2 + 0.1, 0, 0.1), (w / 2 - 0.1, 0, 0.1), 0.72, "rust#8a6a52@0.5", 20), [m.box((x - 0.1, -0.6, -t / 2), (x + 0.1, 0.6, -0.3), CONCW, "z-") for x in (-1.0, 1.0)], m.box((-0.6, -0.75, 0.0), (0.6, -0.72, 0.28), CREAM, "y+"), small(m, "CONDENSATE", (0, -0.755, 0.08), 0.13, IRON, (1, 0, 0), fit=1.1)), z=T, build="metalSheet")
for i, x in enumerate((6.6, 8.1)): thing(f"t.pump{i}", x, -13.8, 1.7, 0.8, 1.2, pumpset(ORANGE, GREY), math.pi / 2, z=T)
thing("t.sump", 2.2, -8.0, 1.2, 1.2, 0.5, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), CONCW, "z-"), m.tube((0.2, 0.2, t / 2), (0.2, 0.2, t / 2 + 0.9), 0.05, BLUE, 8)), z=T, build="concrete")
F_ = wall("x-", 1.25, -11.0); f_on = lambda x, y: b.on(x, y, T); hazard(f_on(1.6, -11), F_, 0, T + 1.35, "DANGER", ("STEAM", "HOT WALLS")); cylinder(wall("y+", -6.25, 2.6), 0, T)
def plate_(F, z, words, sub, w=1.5, m=None):  # a blue enamel plate with the way on it
    F.box(m, (-w / 2, -0.02, z), (w / 2, 0, z + 0.42), BLUE, "y+"); small(m, words, F(0, -0.024, z + 0.22), 0.13, CREAM, F.way(1, 0), fit=w * 0.9); small(m, sub, F(0, -0.024, z + 0.07), 0.08, CREAM, F.way(1, 0), fit=w * 0.9)
plate_(wall("x-", 15.0, -22.0), T + 1.5, "YARD", "RAMP 20 M", 1.2, f_on(16, -22)); plate_(wall("x-", 3.85, 2.0), T + 1.5, "TUNNEL 1", "NORTH TO FRONT STAIR", 1.5, f_on(5, 2)); plate_(wall("x-", 3.85, 24.0), T + 1.5, "TUNNEL 1", "SOUTH TO CELLAR", 1.5, f_on(5, 24)); plate_(wall("y+", 40.88, 2.6), T + 1.5, "TUNNEL 2", "OLD MAIN 900 M", 1.5, f_on(2.6, 40))
# The old tunnel to the campus: a barred gate, chained, and the dark.
p = kit.panel("t.gate", "partition", "railing", (-5.6, 34.5, T + 1.4), math.pi / 2, 0, (2.5, 2.8, 0.08), 0); m = p.mesh((-5.6, 34.5, T), True); L_ = Frame(0, 0, 0)
[m.tube((-1.22 + j * 0.1525, 0, 0.05), (-1.22 + j * 0.1525, 0, 2.75), 0.016, "rust#5e4436@0.6", 6, caps=False) for j in range(17)]; [m.box((-1.25, -0.03, z), (1.25, 0.03, z + 0.07), "rust#5e4436@0.6") for z in (0.05, 1.3, 2.68)]; m.box((0.1, -0.07, 1.22), (0.26, 0.07, 1.42), "steel#c6a75a@0.2"); [m.box((-0.4, o * 0.04 - 0.01, 1.7), (0.4, o * 0.04 + 0.01, 2.1), YELLOW) for o in (-1,)]; small(m, "NO WAY OUT", (0, -0.055, 1.86), 0.1, IRON, (1, 0, 0), fit=0.7)
thing("t.bench", 1.0, 37.6, 2.0, 0.62, 0.92, bench, math.pi / 2, z=T); thing("t.valves", 2.2, 32.0, 2.6, 0.5, 1.7, lambda m, w, d, t: ([m.tube((-w / 2, 0, z), (w / 2, 0, z), 0.12, c_, 10) for z, c_ in ((-0.3, LAG), (0.35, GREEN))], [wheel(m, (x, -0.3, z), (0, 1, 0), 0.17) for x in (-0.6, 0.5) for z in (-0.3, 0.35)], [m.box((x - 0.15, -0.16, z - 0.16), (x + 0.15, 0.16, z + 0.16), RED) for x in (-0.6, 0.5) for z in (-0.3, 0.35)], [m.box((x - 0.05, 0.05, -t / 2), (x + 0.05, 0.12, t / 2), GREY, "z-") for x in (-1.1, 1.1)]), z=T, build="metalSheet")
# ---- The mouth. A concrete face with its number, a ramp up to the yard between two walls.
MX0, MX1, MY = 14.99, 17.61, -56.4; MZ = land(16.3, MY) + 0.04
line("t.mouth", ALONG(YS + 0.15), 14.0, 18.66, 0, [H(16.3, 2.4, 2.75)], (CONCW, WALLC), build="concrete", thick=0.3, z0=T - 0.3, z1=P0 - 0.31, base=CONCW, trim=CONCW); n0 = len(kit.panels)
outdoors([p for p in kit.panels if p.name.startswith("t.mouth")])
q0 = [(MX0 - 0.02, -43.9), (MX1 + 0.02, -43.9), (MX1 + 0.02, YS + 0.0), (MX0 - 0.02, YS + 0.0)]; level_slab(h, "mouth.floor", q0, T, FLOORC, land); W.cut([(14.7, -43.9), (17.9, -43.9), (17.9, YS), (14.7, YS)], T - 0.35); s.ramp((16.3, MY, MZ), (16.3, -43.9, T), MX1 - MX0 + 0.04, "concrete#a59f92@0.5")
for i in range(4): y0, y1 = -43.9 + (MY + 43.9) * i / 4, -43.9 + (MY + 43.9) * (i + 1) / 4; W.cut([(14.7, y1), (17.9, y1), (17.9, y0), (14.7, y0)], T + (MZ - T) * i / 4 - 0.4)
for x in (MX0 - 0.16, MX1 + 0.16): s.wall([(x, YS - 0.02), (x, -43.9), (x, MY)], [T - 0.4, T - 0.4, T - 0.4], [-0.62, -0.62, MZ + 0.95], 0.3, CONCW, "concrete#c9c2b1@0.4", build="concrete", step=3.2)
m = next(p for p in kit.panels if p.name.startswith("t.mouth") and p.props.get("opening")).mesh((0, 0, 0)); FM_ = Frame(16.3, YS, 0.0); FM_.box(m, (-0.75, -0.03, T + 2.8), (0.75, 0, T + 3.12), BLUE, "y+"); small(m, "TUNNEL 1", FM_(0, -0.034, T + 2.87), 0.17, CREAM, (1, 0, 0), fit=1.3)
