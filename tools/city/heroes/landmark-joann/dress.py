# The rooms, storey by storey. Runs inside model.py after things.py.
SWV = {"glow": "paint#ff7a24@0!1.4", "ember": "paint#c43a12@0!0.7"}
def along(n, a, e): return [a + (e - a) * (i + 0.5) / n for i in range(n)]

# ==== Level 1, ochre: dirt, heat and noise.
# Forge: two coal hearths under one hood, anvils on stumps, a power hammer, three welding booths behind red canvas.
def hearth(m, w, d, hh):
    t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t), "brickRed#7a4a3a@0.6", "z- z+"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, t - 0.06), (w / 2 + 0.04, d / 2 + 0.04, t), IRON)
    for i in range(16): a = rn.uniform(0, 6.28); r_ = rn.uniform(0, 0.42); x, y, q = r_ * math.cos(a), r_ * math.sin(a), rn.uniform(0.05, 0.11); loft(m, (x, y, t - 0.02), [(0, q, q), (q, q * 0.7, q * 0.7), (q * 1.3, 0.01, 0.01)], SWV["glow"] if r_ < 0.22 else SWV["ember"] if r_ < 0.32 else SOOT, 5)
for i, y in enumerate((-10.4, -17.6)):
    ob("hearth", E, 43.3, y, 0, 1.6, 1.4, 0.85, hearth, build="brick"); m = b.above(43.3, y, 0.2)
    lo, hi = 2.1, top(0); [m.face([(43.3 - 0.95, y + o * 0.85, lo), (43.3 + 0.95, y + o * 0.85, lo), (43.3 + 0.22, y + o * 0.22, lo + 0.95), (43.3 - 0.22, y + o * 0.22, lo + 0.95)], IRON, (0, o * f_, 0.3 * f_)) for o in (-1, 1) for f_ in (1, -1)]; [m.face([(43.3 + o * 0.95, y - 0.85, lo), (43.3 + o * 0.95, y + 0.85, lo), (43.3 + o * 0.22, y + 0.22, lo + 0.95), (43.3 + o * 0.22, y - 0.22, lo + 0.95)], IRON, (o * f_, 0, 0.3 * f_)) for o in (-1, 1) for f_ in (1, -1)]; m.box((43.08, y - 0.22, lo + 0.95), (43.52, y + 0.22, hi), IRON, "z- z+")
    kit.light((42.9, y, 1.35), "#ff7a2a", 900, 9, "forge")
def anvil(m, w, d, hh):
    loft(m, (0, 0, -hh / 2), [(0, 0.27, 0.27), (0.5, 0.25, 0.25)], "lumber#6b5136@0.5", 9); m.box((-0.12, -0.17, -hh / 2 + 0.5), (0.12, 0.17, -hh / 2 + 0.58), IRON, "z-"); m.box((-0.06, -0.1, -hh / 2 + 0.58), (0.06, 0.1, -hh / 2 + 0.7), IRON, "z- z+"); m.box((-0.085, -0.22, hh / 2 - 0.14), (0.085, 0.24, hh / 2), "steel#7c7e80@0.3"); m.tube((0, -0.22, hh / 2 - 0.06), (0, -0.46, hh / 2 - 0.03), 0.075, "steel#7c7e80@0.3", 6, 0.015)
for x, y in ((41.3, -10.2), (41.2, -17.4), (39.2, -12.2)): ob("anvil", E, x, y, 0, 0.6, 0.7, 0.86, anvil, rn.uniform(-0.6, 0.6), build="metalSheet")
def hammer(m, w, d, hh):
    b_ = -hh / 2; m.box((-0.45, -0.9, b_), (0.45, 0.9, b_ + 0.25), ENAMEL, "z-"); loft(m, (0, 0.45, b_ + 0.25), [(0, 0.35, 0.4), (0.8, 0.26, 0.3), (1.7, 0.3, 0.36), (1.95, 0.3, 0.36)], ENAMEL, 9); m.box((-0.25, -0.65, b_ + 1.45), (0.25, 0.5, b_ + 2.0), ENAMEL); m.box((-0.14, -0.6, b_ + 0.95), (0.14, -0.3, b_ + 1.45), ZINC, "z+"); m.box((-0.2, -0.68, b_ + 0.25), (0.2, -0.22, b_ + 0.8), IRON, "z-"); m.tube((-0.3, 0.45, b_ + 1.75), (-0.42, 0.45, b_ + 1.75), 0.42, IRON, 12)
ob("hammer", E, 38.6, -20.8, 0, 1.0, 1.9, 2.0, hammer, build="metalSheet"); ob("quench", E, 41.4, -14.0, 0, 0.7, 0.7, 0.75, lambda m, w, d, hh: (loft(m, (0, 0, -hh / 2), [(0, 0.33, 0.33), (hh, 0.33, 0.33)], IRON, 12), m.face([(0.31 * math.cos(i * 0.5236), 0.31 * math.sin(i * 0.5236), hh / 2 - 0.09) for i in range(12)], "paint#1a2226@0.02", (0, 0, 1))), build="metalSheet")
def booth(m, w, d, hh, r=0.02):
    for x in (-w / 2, w / 2): m.tube((x, d / 2, -hh / 2), (x, d / 2, hh / 2), r, IRON, 5); m.tube((x, -d / 2, -hh / 2), (x, -d / 2, hh / 2), r, IRON, 5)
    m.tube((-w / 2, d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2 - 0.05), r, IRON, 5)
def curtain(u, v, k, long, turn, F=E, mat="canvas#8e2f22@0.35", hh=1.9, low=0.25, name="curtain"):
    """A canvas curtain on a rail: it hides, it does not protect."""
    def draw(m, w, d, h_): m.grid([[(-w / 2 + w * i / 14, 0.04 * math.sin(i * 1.9), -h_ / 2 + h_ * j / 2) for i in range(15)] for j in range(3)], mat, (0, 1, 0)); m.grid([[(-w / 2 + w * i / 14, 0.04 * math.sin(i * 1.9) - 0.004, -h_ / 2 + h_ * j / 2) for i in range(15)] for j in range(3)], mat, (0, -1, 0)); m.tube((-w / 2, 0, h_ / 2), (w / 2, 0, h_ / 2), 0.015, IRON, 5); [m.tube((x, 0, -h_ / 2 - low), (x, 0, h_ / 2), 0.018, IRON, 5, caps=False) for x in (-w / 2, w / 2)]
    if fits(F, u, v, long, 0.12, k, turn): p = kit.panel(s.name("i." + name), "rail", "railing", (*F(u, v), L[k] + low + hh / 2), F.angle + turn, 0, (long, hh, 0.1), k, surface="cloth", health=40); draw(p.mesh(None, True), long, 0.1, hh)
for x in (33.0, 35.6): curtain(x, -19.8, 0, 2.2, 0); curtain(x + 1.25, -21.1, 0, 2.2, math.pi / 2); ob("weldtable", E, x - 0.1, -21.6, 0, 1.4, 0.8, 0.85, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), IRON), [m.box((a - 0.03, e - 0.03, -hh / 2), (a + 0.03, e + 0.03, hh / 2 - 0.05), IRON, "z- z+") for a in (-0.6, 0.6) for e in (-0.33, 0.33)], clutter(m, w, d, hh / 2, "tools")), build="metalSheet"); machine(h, f"gas.{x:.0f}", E, x + 0.9, -22.4, L[0], 0, "tank")
kit.light((33.0, -21.0, 1.5), "#bcd8ff", 1500, 9, "forge")  # an arc left burning: the white-blue of the workshops
bench(E, 35.0, -11.6, 0, 3.2, 1.3, "tools", vise=True, over="steel#6b6d6e@0.4", body=IRON); bench(E, 35.0, -15.6, 0, 3.2, 1.3, "tools", vise=True, over="steel#6b6d6e@0.4", body=IRON)
def bars(m, w, d, hh):
    for x in (-w / 2 + 0.1, w / 2 - 0.1): m.box((x - 0.04, -d / 2, -hh / 2), (x + 0.04, d / 2, hh / 2), "paint#c08f38@0.3", "z-")
    for r_ in range(4):
        for i in range(5): z = -hh / 2 + 0.25 + r_ * 0.42; y = -d / 2 + 0.08 + i * 0.09; q = rn.uniform(0.012, 0.03); m.box((-w / 2 - rn.uniform(0, 0.25), y - q, z), (w / 2 + rn.uniform(0, 0.25), y + q, z + 2 * q), rn.choice((IRON, ZINC, "rust#7a4a30@0.5")), "z-")
ob("bars", E, 38.8, -6.0, 0, 3.0, 0.55, 1.9, bars, build="metalSheet"); rack(E, 44.4, -21.0, 0, "u-", 2.2, 0.5, 2.0, 4, "boxes"); rack(E, 31.0, -13.6, 0, "u+", 2.0, 0.5, 2.0, 4, "boxes")
G = G_(E, 44.6, -14.0, "u-"); m = b.on(44, -14, L[0]); [G.box(m, (-1.6 + i * 0.22, 0.02, 1.3 + (i % 3) * 0.1), (-1.57 + i * 0.22, 0.05, 1.95), (IRON, ZINC, "rust#7a4a30@0.5")[i % 3]) for i in range(15)]; G.box(m, (-1.75, 0, 1.93), (1.75, 0.05, 1.98), MAPLE)
lines(E, 31.5, -22, 40.5, -6, 0, "level1", 2, 900, 9)

# Print shop: the big press, an etching press, type in drawers, sheets on lines.
def bigpress(m, w, d, hh):
    """An iron cylinder press of the size of a car."""
    b_ = -hh / 2; GRN = "paint#33433e@0.3"; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, b_ + 0.75), GRN, "z-"); m.box((-w / 2 + 0.1, -d / 2 + 0.12, b_ + 0.75), (w / 2 - 0.1, d / 2 - 0.12, b_ + 0.86), ZINC, "z-")
    for o in (-1, 1): m.box((-0.75, o * d / 2 - 0.09, b_ + 0.75), (0.75, o * d / 2 + 0.09, hh / 2 - 0.35), GRN, "z-"); m.tube((0, o * (d / 2 + 0.06), b_ + 1.28), (0, o * (d / 2 + 0.16), b_ + 1.28), 0.52, IRON, 18)
    m.tube((0, -d / 2 + 0.1, b_ + 1.28), (0, d / 2 - 0.1, b_ + 1.28), 0.4, ZINC, 18); m.tube((0.62, -d / 2 + 0.1, b_ + 1.4), (0.62, d / 2 - 0.1, b_ + 1.4), 0.13, IRON, 10); m.tube((0.86, -d / 2 + 0.1, b_ + 1.25), (0.86, d / 2 - 0.1, b_ + 1.25), 0.1, HUES[0], 10); m.box((-0.5, -d / 2 - 0.02, hh / 2 - 0.35), (0.5, d / 2 + 0.02, hh / 2 - 0.25), GRN)
    m.box((-w / 2 + 0.05, -0.55, b_ + 0.86), (-0.75, 0.55, b_ + 0.885), PAPER, "z-"); m.box((w / 2 - 0.9, -0.5, b_ + 0.86), (w / 2 - 0.15, 0.5, b_ + 1.0), PAPER, "z-"); m.box((-w / 2 - 0.02, -0.35, b_ + 0.2), (-w / 2, 0.35, b_ + 0.4), GOLD, "x+"); f = (-1, 0, 0); m.text("MARCOS 1911", (-w / 2 - 0.022, 0, b_ + 0.25), 0.1, IRON, 0.004, right=(0, -1, 0), fit=0.66)
ob("press", E, 8.2, -10.0, 0, 3.8, 1.7, 1.9, bigpress, build="metalSheet")
def etching(m, w, d, hh):
    b_ = -hh / 2; [m.box((o * 0.5 - 0.06, -0.25, b_), (o * 0.5 + 0.06, 0.25, hh / 2 - 0.1), "paint#2f4a5c@0.3", "z-") for o in (-1, 1)]; m.box((-0.44, -d / 2, b_ + 0.82), (0.44, d / 2, b_ + 0.87), ZINC); [m.tube((-0.44, 0, z), (0.44, 0, z), r_, ZINC, 12, caps=False) for z, r_ in ((b_ + 1.0, 0.13), (b_ + 0.7, 0.11))]
    for i in range(12): a, e = i * 0.5236, (i + 1) * 0.5236; m.beam((0.64, 0.45 * math.cos(a), b_ + 0.95 + 0.45 * math.sin(a)), (0.64, 0.45 * math.cos(e), b_ + 0.95 + 0.45 * math.sin(e)), 0.035, 0.035, IRON, up=(1, 0, 0), caps=False)
    for i in range(3): a = i * 1.047; m.beam((0.64, -0.45 * math.cos(a), b_ + 0.95 - 0.45 * math.sin(a)), (0.64, 0.45 * math.cos(a), b_ + 0.95 + 0.45 * math.sin(a)), 0.03, 0.03, IRON, up=(1, 0, 0))
    m.box((-0.36, -0.5, b_ + 0.87), (0.36, 0.45, b_ + 0.9), "canvas#cfc4ac@0.2", "z-")
ob("etching", E, 2.2, -9.2, 0, 1.4, 2.4, 1.45, etching, build="metalSheet"); ob("etching", E, 2.2, -12.9, 0, 1.4, 2.2, 1.45, etching, build="metalSheet")
for x in along(6, 6.0, 15.4): cabinet(E, x, -14.3, 0, "v+", 1.3, 0.6, 1.1, "planks#6f4f33@0.4", 9)
for y in (-13.2, -7.6): cabinet(E, 17.35, y, 0, "u-", 1.4, 0.6, 1.1, "planks#6f4f33@0.4", 9)
bench(E, 13.4, -10.2, 0, 2.6, 1.2, "paper", over="granite#4a4a4a@0.2"); bench(E, 13.4, -7.6, 0, 2.2, 0.9, "cans"); rack(E, 0.0, -5.7, 0, "v-", 2.2, 0.5, 2.0, 7, "paper"); sink(E, -1.5, -11.2, 0, "u+", 2.4)
lines(E, 0, -14.6, 16, -5.4, 0, None, 2, 950, 9)
# Paper store: racks of sheets, screens, the cutter.
for x in (-0.6, 2.4, 12.6, 15.6): rack(E, x, -15.55, 0, "v-", 2.6, 0.6, 2.3, 6, "paper")
for x in (3.6, 7.6, 11.6): rack(E, x, -19.8, 0, "v-", 3.0, 0.7, 2.0, 6, "paper" if x != 7.6 else "canvases")
ob("cutter", E, 14.8, -19.6, 0, 1.5, 1.4, 1.35, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, 0.15), ENAMEL, "z-"), m.box((-w / 2, 0.0, 0.15), (w / 2, 0.3, hh / 2), ENAMEL), m.box((-w / 2 + 0.05, -0.03, 0.25), (w / 2 - 0.05, 0, 0.42), ZINC), m.box((-0.35, -d / 2 + 0.1, 0.15), (0.35, -0.05, 0.35), PAPER, "z-")), build="metalSheet")
for x in (0.4, 5.6, 14.0): bench(E, x, -23.0, 0, 2.4, 1.0, "paper")
lines(E, 0, -24, 16.4, -15.4, 0, None, 2, 800, 9)

# Wood shop: saws in a line, benches, the pipe that takes the dust away; wood store beside it.
for n_, x, y, kind, t in (("saw1", 21.4, 3.4, "saw", 0), ("saw2", 25.6, 3.4, "saw", 0), ("bandsaw", 30.0, 3.6, "mill", 0), ("drill1", 33.0, 1.0, "drill", 0), ("drill2", 34.4, 1.0, "drill", 0), ("lathe1", 37.4, 3.2, "lathe", 0), ("planer", 16.0, 3.4, "router", 0)): fits(E, x, y, 2.4 if kind != "drill" else 0.8, 1.9 if kind != "drill" else 1.0, 0) and machine(h, "wood." + n_, E, x, y, L[0], 0, kind, t)
for x in along(4, 17.0, 37.0): bench(E, x, 11.2, 0, 2.6, 1.1, "wood", vise=True); bench(E, x + 0.2, 13.8, 0, 2.4, 1.0, "tools")
m = b.above(26, 5.4, 1); [b.above(x, 5.6, 1).tube((x - 2.1, 5.6, 3.05), (x + 2.1, 5.6, 3.05), 0.2, ZINC, 9, caps=False) for x in (16.4, 20.6, 24.8, 29.0, 33.2, 37.4)]; [b.above(x, 5.6, 1).tube((x, 5.4, 3.0), (x, 3.9, 1.7), 0.09, ZINC, 6, caps=False) for x in (16.2, 21.6, 25.8, 30.0, 37.2)]
ob("collector", E, 39.6, 7.0, 0, 1.3, 1.3, 2.6, lambda m, w, d, hh: loft(m, (0, 0, -hh / 2), [(0, 0.3, 0.3), (0.7, 0.32, 0.32), (0.9, 0.08, 0.08), (1.6, 0.6, 0.6), (hh, 0.6, 0.6), (hh + 0.02, 0.1, 0.1)], ENAMEL, 11), build="metalSheet")
rack(E, 14.0, 16.4, 0, "v-", 2.6, 0.6, 2.0, 4, "boxes"); rack(E, 33.6, -1.4, 0, "v+", 2.4, 0.5, 2.0, 4, "jars"); cabinet(E, 20.0, -1.45, 0, "v+", 2.4, 0.5); cabinet(E, 23.2, -1.45, 0, "v+", 2.4, 0.5); splats(E, 14, 1, 39, 15, 0, 26, ("paint#c4a06c@0.2", "paint#b58e58@0.2"))
lines(E, 14, 0, 39.5, 8, 0, None, 1, 1100, 11); lines(E, 14, 8.6, 27, 16.6, 0, None, 1, 1100, 10); lines(E, 28, 8.6, 39.5, 16.6, 0, None, 1, 1100, 10)
def stack(m, w, d, hh, mats=("lumber#b08d5e@0.3", "lumber#a5835c@0.3", "lumber#bf9b6b@0.3")):
    n = max(1, int((hh - 0.09) / 0.12)); [m.box((u - 0.05, -d / 2, -hh / 2), (u + 0.05, d / 2, -hh / 2 + 0.09), "lumber#8b6f4e@0.4", "z- z+") for u in (-w * 0.35, w * 0.35)]
    for r_ in range(n): q = rn.uniform(-0.07, 0.07); m.box((-w / 2 + 0.07 + q, -d / 2, -hh / 2 + 0.09 + r_ * 0.12), (w / 2 - 0.07 + q, d / 2, -hh / 2 + 0.2 + r_ * 0.12), mats[r_ % 3], "z-")
for x, y, hh in ((-4.6, 1.6, 1.2), (-4.6, 4.0, 0.7), (0.4, 4.6, 1.3), (0.4, 7.4, 0.95), (5.6, 4.6, 0.6), (5.4, 11.2, 1.3), (-3.8, 13.6, 1.1)): ob("stack", E, x, y, 0, 3.2, 1.1, hh, stack)
def sheets(m, w, d, hh):  # boards on edge
    for x in (-w / 2, -w / 6, w / 6, w / 2): m.box((x - 0.04, -d / 2, -hh / 2), (x + 0.04, d / 2, hh / 2), "lumber#8b6f4e@0.4", "z-")
    x = -w / 2 + 0.08
    while x < w / 2 - 0.1: t = rn.uniform(0.02, 0.06); abs(abs(x) - w / 6) > 0.08 and m.box((x, -d / 2 + 0.05, -hh / 2 + 0.05), (x + t, d / 2 - rn.uniform(0.02, 0.2), hh / 2 - rn.uniform(0.02, 0.4)), rn.choice((PLY, MAPLE, "paint#d9d6cc@0.2")), "z-"); x += t + 0.05
ob("sheets", E, 10.8, 8.6, 0, 3.4, 1.3, 1.6, sheets, math.pi / 2); ob("sheets", E, 10.8, 13.4, 0, 2.4, 1.3, 1.6, sheets, math.pi / 2)
for x, y in ((1.2, 14.6), (3.0, 14.4), (0.2, 11.0)): ob("crate", E, x, y, 0, 1.2, 1.1, 1.1, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), PLY, "z-"), [m.box((-w / 2 - 0.02, -d / 2 - 0.02, z), (w / 2 + 0.02, d / 2 + 0.02, z + 0.09), "lumber#8b6f4e@0.4") for z in (-hh / 2 + 0.05, hh / 2 - 0.14)]), 0.05)
lines(E, -5, -1, 11, 16.6, 0, None, 2, 850, 10)

# Kiln room: three gas kilns under their flues, round electric ones, carts of pots.
def kiln(m, w, d, hh):
    b_ = -hh / 2; m.box((-w / 2, -d / 2, b_ + 0.2), (w / 2, d / 2, hh / 2 - 0.15), "steel#8f918e@0.4", "z-"); m.box((-w / 2 + 0.08, -d / 2 + 0.08, hh / 2 - 0.15), (w / 2 - 0.08, d / 2 - 0.08, hh / 2), BRICKK, "z-"); [m.box((x - 0.06, -d / 2, b_), (x + 0.06, d / 2, b_ + 0.2), IRON, "z- z+") for x in (-w / 2 + 0.15, w / 2 - 0.15)]; y = -d / 2
    m.box((-w / 2 + 0.12, y - 0.1, b_ + 0.28), (w / 2 - 0.12, y, hh / 2 - 0.25), "steel#75787a@0.4", "y+"); m.box((-w / 2 + 0.2, y - 0.14, -0.02), (w / 2 - 0.2, y - 0.1, 0.05), IRON); m.face([(0.05 * math.cos(i * 0.785), y - 0.102, 0.28 + 0.05 * math.sin(i * 0.785)) for i in range(8)], SWV["glow"], (0, -1, 0)); m.box((w / 2 - 0.4, y - 0.13, 0.35), (w / 2 - 0.18, y - 0.1, 0.6), "paint#1b1c1e@0.1"); [m.tube((x, y - 0.05, b_ + 0.12), (x, d / 2, b_ + 0.12), 0.04, HUES[1], 6) for x in (-0.35, 0.35)]
for x in (-0.4, 3.2, 6.6): ob("kiln", E, x, 28.4, 0, 1.7, 1.7, 2.2, kiln, build="metalSheet"); b.above(x, 27.8, 1).tube((x, 27.8 + 0.3, 2.3), (x, 27.8 + 0.3, top(0)), 0.2, ZINC, 9, caps=False)
kit.light((3.2, 26.6, 1.5), "#ff8a40", 420, 7, "kiln")
for i, (x, y) in enumerate(((-5.4, 23.8), (-5.4, 25.4), (-5.4, 30.4), (10.8, 28.6), (10.8, 30.2))): ob("ekiln", E, x, y, 0, 1.0, 1.0, 1.0, lambda m, w, d, hh: (loft(m, (0, 0, -hh / 2), [(0.12, 0.46, 0.46), (hh - 0.1, 0.46, 0.46), (hh, 0.4, 0.4), (hh + 0.01, 0.05, 0.05)], ZINC, 10), m.box((0.4, -0.14, -0.2), (0.56, 0.14, 0.15), "paint#1b1c1e@0.1")), build="metalSheet")
def cart(F, u, v, k, turn=0.0, kind=BISQUE):
    def draw(m, w, d, hh):
        for z in (-hh / 2 + 0.2, 0, hh / 2 - 0.4): m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.03), IRON); [loft(m, (x, rn.uniform(-0.08, 0.08), z + 0.03), [(0, 0.06, 0.06), (0.12, q, q), (0.26, q * 0.6, q * 0.6)], rn.choice((kind, kind, CLAYR, HUES[8])), 6) for x in along(4, -w / 2 + 0.05, w / 2 - 0.05) for q in (rn.uniform(0.08, 0.13),)]
        for x in (-w / 2, w / 2): [m.box((x - 0.015, y - 0.015, -hh / 2), (x + 0.015, y + 0.015, hh / 2), IRON, "z-") for y in (-d / 2, d / 2)]
    ob("cart", F, u, v, k, 1.3, 0.6, 1.5, draw, turn, build="metalSheet")
for x, y, t in ((1.4, 24.6, 0), (4.8, 24.4, 0.1), (8.4, 24.8, 0), (-2.8, 20.4, 0)): cart(E, x, y, 0, t)
rack(E, 0.6, 18.0, 0, "v+", 2.4, 0.5, 2.0, 5, "pots"); rack(E, 5.4, 18.0, 0, "v+", 2.4, 0.5, 2.0, 4, "pots"); bench(E, 6.6, 21.0, 0, 3.0, 1.2, "pots"); lines(E, -5, 18.4, 10.6, 27, 0, None, 1, 900, 10); lines(E, -5, 26.6, 10.6, 33, 0, None, 1, 700, 9, light=False)

# Clay studio: twelve wheels, wedging tables, shelves of pots; slip room and glaze behind.
def wheel(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2 + 0.12), (w / 2, d / 2, hh / 2 - 0.14), "paint#6b7f86@0.4", "z-"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, hh / 2 - 0.14), (w / 2 + 0.03, d / 2 + 0.03, hh / 2 - 0.08), "paint#c7c0b0@0.4", "z-"); m.lathe([(0.0, hh / 2 - 0.02), (0.17, hh / 2 - 0.02), (0.17, hh / 2 - 0.06)], (0, 0, 0), ZINC, 10); q = rn.uniform(0.06, 0.12); loft(m, (0, 0, hh / 2 - 0.02), [(0, q * 0.8, q * 0.8), (q, q, q), (q * rn.uniform(1.4, 2.6), q * 0.7, q * 0.7)], CLAYW, 8)
for x in along(4, -36.4, -27.6):
    for y in (1.6, 5.4, 9.2):
        if ob("wheel", E, x, y, 0, 0.75, 0.65, 0.58, wheel, build="metalSheet"): fits(E, x, y - 0.75, 0.35, 0.35, 0) and stool(E, x, y - 0.75, 0, 0.45)
bench(E, -25.0, 3.2, 0, 1.1, 3.0, "pots", over="concrete#b7b2a6@0.4"); bench(E, -25.0, 8.6, 0, 1.1, 3.0, "pots", over="concrete#b7b2a6@0.4")
for y in (12.6,): [rack(E, x, 14.6, 0, "v-", 2.5, 0.55, 2.2, 5, "pots") for x in (-35.6, -27.0)]
rack(E, -36.7, 7.4, 0, "u+", 2.0, 0.5, 1.0, 2, "pots"); sink(E, -34.4, -1.45, 0, "v+", 2.6); splats(E, -36, 0, -24, 13, 0, 24, (CLAYW, CLAYR, "paint#b7aea0@0.3")); lines(E, -36, -1, -23.4, 14, 0, None, 2, 900, 9)
for x, y in ((-35.6, 19.4), (-33.8, 19.4), (-32.0, 19.4), (-35.6, 24.2), (-33.8, 24.2)): ob("vat", E, x, y, 0, 1.0, 1.0, 1.05, lambda m, w, d, hh: (loft(m, (0, 0, -hh / 2), [(0, 0.42, 0.42), (hh, 0.47, 0.47)], rn.choice(("paint#7f8b8f@0.4", "paint#5b6f7c@0.4")), 11), m.face([(0.45 * math.cos(i * 0.571), 0.45 * math.sin(i * 0.571), hh / 2 - 0.08) for i in range(11)], rn.choice((CLAYW, CLAYR, "paint#d8cfbd@0.2")), (0, 0, 1))), build="metalSheet")
for x, y, hh in ((-29.0, 19.6, 1.0), (-27.4, 19.6, 0.7), (-29.0, 24.4, 0.85), (-26.8, 28.8, 1.0), (-30.6, 29.2, 0.7)): ob("sacks", E, x, y, 0, 1.2, 1.0, hh, lambda m, w, d, hh: [m.box((-w / 2 + i * w / 2 + 0.02 + rn.uniform(-0.03, 0.03), -d / 2 + j * d / 2 + 0.02, -hh / 2 + r_ * 0.15), (-w / 2 + (i + 1) * w / 2 - 0.02, -d / 2 + (j + 1) * d / 2 - 0.02, -hh / 2 + r_ * 0.15 + 0.14), rn.choice(("canvas#b9ab93@0.35", "canvas#a99a80@0.35", PAPER)), "z-") for r_ in range(int(hh / 0.15)) for i in range(2) for j in range(2)], build="concrete")
rack(E, -34.8, 31.4, 0, "v-", 2.6, 0.5, 2.0, 4, "boxes"); rack(E, -28.0, 15.5, 0, "v+", 2.4, 0.5, 2.0, 4, "jars"); lines(E, -36, 16, -23.4, 31, 0, None, 2, 800, 9)
for y in (20.4, 24.4, 28.2): rack(E, -12.6, y, 0, "v+", 3.4, 0.6, 2.2, 6, "jars")
rack(E, -7.2, 29.6, 0, "u-", 2.6, 0.5, 2.2, 6, "jars"); bench(E, -17.6, 24.0, 0, 1.0, 2.6, "cans"); lines(E, -18.6, 18, -7.4, 31, 0, None, 2, 700, 8)
for y in (2.6, 7.4, 12.2): bench(E, -13.2, y, 0, 3.4, 1.3, "pots", over="paint#cfc8b8@0.3")
for y in (0.6, 13.6): rack(E, -18.9, y, 0, "u+", 2.4, 0.5, 2.2, 5, "pots")
ob("spraybooth", E, -8.0, 12.6, 0, 1.6, 1.2, 2.2, lambda m, w, d, hh: (m.box((-w / 2, d / 2 - 0.05, -hh / 2), (w / 2, d / 2, hh / 2), ZINC, "z-"), [m.box((o * w / 2 - 0.02, -d / 2, -hh / 2), (o * w / 2 + 0.02, d / 2, hh / 2), ZINC, "z-") for o in (-1, 1)], m.box((-w / 2, -d / 2, hh / 2 - 0.04), (w / 2, d / 2, hh / 2), ZINC), m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.8), "steel#7c8080@0.4", "z-"), loft(m, (0, 0, -hh / 2 + 0.8), [(0, 0.1, 0.1), (0.2, 0.16, 0.16), (0.42, 0.08, 0.08)], HUES[2], 8)), -math.pi / 2, build="metalSheet")
sink(E, -8.6, -1.45, 0, "v+", 2.4); lines(E, -18.6, -1, -7.4, 16.6, 0, None, 2, 850, 9)

# Sculpture studio: big unfinished things on turntables, a frame with a chain hoist; plaster shop next door.
def turntable(m, w, d, hh, what=0):
    t = -hh / 2; m.lathe([(0.0, t + 0.4), (0.65, t + 0.4), (0.65, t + 0.3), (0.2, t + 0.26), (0.24, t)], (0, 0, 0), IRON, 12)
    if what == 0: figure(m, (0, 0, t + 0.4), 0.4, 2, CLAYR, 1.15)
    elif what == 1: bust(m, (0, 0, t + 0.4), 2.2, 0.3, "paint#9a8a78@0.4")
    else: [m.beam((x0, y0, t + 0.4), (x1, y1, t + 2.0), 0.06, 0.06, "lumber#8b6f4e@0.4") for x0, y0, x1, y1 in ((-0.3, -0.2, 0.1, 0.1), (0.35, -0.1, 0.0, 0.12), (0, 0.4, 0.05, 0.05))]; loft(m, (0.02, 0.05, t + 0.8), [(0, 0.3, 0.25), (0.4, 0.42, 0.3), (0.85, 0.25, 0.22), (1.1, 0.06, 0.06)], CLAYW, 9)
for x, y, w_ in ((-34.0, -20.6, 0), (-29.8, -13.4, 1), (-25.6, -20.4, 2), (-33.6, -9.4, 2), (-25.6, -9.0, 0)): ob("turntable", E, x, y, 0, 1.3, 1.3, 2.5 if w_ == 0 else 2.0, lambda m, w, d, hh, w_=w_: turntable(m, w, d, hh, w_), build="concrete")
def gantry(m, w, d, hh): [(m.beam((x, o * 0.8, -hh / 2), (x, 0, hh / 2 - 0.2), 0.09, 0.09, "paint#c08f38@0.3")) for x in (-w / 2 + 0.1, w / 2 - 0.1) for o in (-1, 1)]; m.box((-w / 2 - 0.1, -0.08, hh / 2 - 0.25), (w / 2 + 0.1, 0.08, hh / 2), "paint#c08f38@0.3"); m.box((-0.15, -0.14, hh / 2 - 0.5), (0.15, 0.14, hh / 2 - 0.25), IRON); m.tube((0, 0, hh / 2 - 1.5), (0, 0, hh / 2 - 0.5), 0.015, IRON, 4)
for o in (-1, 1): fits(E, -29.8 + o * 1.75, -18.8, 0.3, 1.7, 0) and kit.panel(f"gantry.{o}", "column", "steelColumn", (-29.8 + o * 1.75, -18.8, L[0] + 1.45), 0, 0, (0.14, 2.9, 1.6), 0)
g = [p for p in kit.panels if p.name.startswith("gantry.")]; g and gantry(g[0].mesh((-29.8, -18.8, L[0] + 1.45), True), 3.7, 1.6, 2.9)
ob("stone", E, -29.8, -18.8, 0, 1.3, 1.0, 1.0, lambda m, w, d, hh: loft(m, (0, 0, -hh / 2), [(0, 0.7, 0.5), (0.5, 0.72, 0.55), (0.9, 0.5, 0.45), (1.0, 0.2, 0.2)], "limestone#d3c8ad@0.3" if False else "fieldstone#d3c8ad@0.3", 9), build="limestone")
bench(E, -36.3, -8.6, 0, 1.0, 2.6, "tools", vise=False); bench(E, -29.0, -24.6, 0, 3.0, 1.0, "tools", vise=True); rack(E, -24.6, -24.9, 0, "v+", 2.4, 0.5, 2.0, 4, "boxes"); splats(E, -36, -24, -24, -6, 0, 30, (PLASTER, CLAYR, "paint#b7aea0@0.3")); lines(E, -36, -24, -23.4, -6, 0, None, 2, 950, 10)
for x, y in ((-15.6, -10.0), (-10.4, -10.0), (-10.4, -19.6)): bench(E, x, y, 0, 2.8, 1.3, "cans", over="paint#d6d1c4@0.3")
def moulds(m, w, d, hh):
    for i in range(6): x, y = -w / 2 + 0.3 + (i % 3) * w / 3.2, -d / 2 + 0.3 + (i // 3) * d / 2; q = rn.uniform(0.3, 0.7); m.box((x - 0.2, y - 0.18, -hh / 2), (x + 0.2, y + 0.18, -hh / 2 + q), rn.choice((PLASTER, "plaster#cfc8b6@0.3")), "z-"); m.box((x - 0.21, y - 0.19, -hh / 2 + q * 0.45), (x + 0.21, y + 0.19, -hh / 2 + q * 0.5), "canvas#7a6a50@0.3", "z- z+")
for x, y in ((-17.6, -20.4), (-17.6, -23.6), (-8.0, -23.6)): ob("moulds", E, x, y, 0, 1.6, 1.0, 0.8, moulds, build="concrete")
rack(E, -13.0, -24.9, 0, "v+", 2.8, 0.6, 2.0, 3, "casts"); rack(E, -16.0, -5.6, 0, "v-", 2.4, 0.5, 2.0, 4, "boxes"); sink(E, -7.1, -14.6, 0, "u-", 2.4); splats(E, -18, -24, -8, -6, 0, 30, (PLASTER,)); lines(E, -18.6, -24, -7.4, -6, 0, None, 2, 850, 9)
# South block below: small children's drawings, the students' room with its machines, tools on loan.
for u in (-8.2, -4.0):
    for v in (-13.2, -16.6, -20.0): table(S, u, v, 0, 2.2, 1.1, "paper" if v != -16.6 else "cans", chairs=2)
pins(S, -0.75, -17.6, "u-", 0, 5.0, seed=3); cabinet(S, -6.0, -23.6, 0, "v+", 2.4, 0.5, 1.1, HUES[1]); lines(S, -9.6, -23, -1.2, -11.4, 0, None, 2, 850, 9)
def vending(m, w, d, hh, mat="paint#26425c@0.2"): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), mat, "z-"); m.upright([(-w / 2 + 0.06, -0.55), (w / 2 - 0.3, -0.55), (w / 2 - 0.3, hh / 2 - 0.12), (-w / 2 + 0.06, hh / 2 - 0.12)], d / 2 + 0.004, "paint#0f1519@0.05", 1); [m.upright([(x - 0.05, z), (x + 0.05, z), (x + 0.05, z + 0.16), (x - 0.05, z + 0.16)], d / 2 + 0.008, rn.choice(HUES[:4]), 1) for z in (-0.45, -0.15, 0.15, 0.45) for x in along(4, -w / 2 + 0.08, w / 2 - 0.32) if rn.random() < 0.55]; m.box((w / 2 - 0.24, d / 2, 0.0), (w / 2 - 0.08, d / 2 + 0.02, 0.3), ZINC, "y-")
for i, v in enumerate((-16.4, -17.6)): ob("vending", S, -20.15, v, 0, 0.95, 0.85, 1.85, vending, -math.pi / 2, build="metalSheet")
for u, v in ((-17.6, -14.0), (-13.4, -14.4), (-17.0, -18.4), (-13.2, -19.0)): fits(S, u, v, 2.4, 2.4, 0) and round_table(S, on(S, u, v, 0), u, v, L[0], 0.6, MAPLE, 4)
def sofa(F, u, v, k, turn=0.0, mat="canvas#5b6468@0.35", w=1.9): return ob("sofa", F, u, v, k, w, 0.85, 0.8, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2 + 0.06), (w / 2, d / 2, 0.02), mat), m.box((-w / 2, -d / 2, 0.02), (w / 2, -d / 2 + 0.24, hh / 2), mat, "z-"), [m.box((o * w / 2, -d / 2, 0.02), (o * (w / 2 - 0.16), d / 2, 0.2), mat, "z-") for o in (-1, 1)]), turn)
sofa(S, -16.8, -23.4, 0); wall_art(S, -13.0, -24.05, "v+", 0, 2.2, 1.1, 77); lines(S, -20, -23, -11, -11.4, 0, None, 2, 850, 9)
rack(S, -11.2, -0.5, 0, "v-", 2.4, 0.5, 2.0, 4, "boxes"); rack(S, -13.8, -3.4, 0, "v+", 1.6, 0.5, 2.0, 4, "jars"); bench(S, -10.4, -4.6, 0, 2.4, 0.7, "tools"); lines(S, -14.6, -7.4, -7.8, -0.6, 0, None, 1, 700, 8)
cabinet(S, -18.0, -0.2, 0, "v-", 1.8, 0.5); table(S, -18.2, -4.2, 0, 1.8, 0.9, "paper"); lines(S, -21, -7, -16, -1, 0, None, 1, 600, 8)

# ==== Level 2, brick red: looking and drawing.
# Gallery: white, a few large works on free walls, two on plinths, quiet.
def screenwall(x, y, turn, seeds, long=4.6, k=1, sizes=((2.4, 1.7), (2.4, 1.7))):
    c, s_ = abs(math.cos(turn)), abs(math.sin(turn)); G = lab.Frame(x, y, turn)
    if not fits(E, x, y, long, 0.3, k, turn): return
    p = kit.panel(s.name("i.screen"), "partition", "drywall", (x, y, L[k] + 1.5), turn, 0, (long, 3.0, 0.3), k); m = p.mesh(None, True); m.box((-long / 2, -0.15, -1.5), (long / 2, 0.15, 1.5), "paint#ece8de@0.05", "z-"); f = lab.Frame()
    for o, sd, (w, hh) in zip((1, -1), seeds, sizes): art(lab.Frame(0, 0.15 * o, 0 if o > 0 else math.pi), m, 0, -1.5 + 1.55 - hh / 2, w, hh, sd, frame="paint#d9d4c8@0.05")
screenwall(35.0, -10.2, 0.0, (9, 23)); screenwall(41.4, -11.0, math.pi / 2, (31, 44)); screenwall(35.4, -18.2, 0.0, (52, 67))
for v, sd, w, hh in ((-7.6, 71, 1.4, 1.8), (-11.4, 80, 2.6, 1.7), (-16.0, 12, 1.2, 1.2), (-19.2, 95, 2.0, 1.5)): wall_art(E, 44.9, v, "u-", 1, w, hh, sd, frame="paint#d9d4c8@0.05")
for u, sd, w, hh in ((33.6, 101, 1.6, 1.2), (39.0, 114, 3.0, 1.8)): wall_art(E, u, -22.75, "v+", 1, w, hh, sd, frame="paint#d9d4c8@0.05")
for v, sd in ((-10.6, 120), (-13.0, 131), (-15.2, 140)): wall_art(E, 30.4, v, "u+", 1, 0.9, 1.15, sd, frame="paint#d9d4c8@0.05")
def plinthed(m, w, d, hh, what):
    m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#ece8de@0.08", "z-"); z = hh / 2
    if what == 0: [m.beam((0.24 * math.cos(i * 0.7), 0.24 * math.sin(i * 0.7), z + i * 0.09), (0.24 * math.cos(i * 0.7 + 1.9), 0.24 * math.sin(i * 0.7 + 1.9), z + 0.12 + i * 0.09), 0.05, 0.02, GOLD) for i in range(9)]
    elif what == 1: loft(m, (0, 0, z), [(0, 0.1, 0.1), (0.2, 0.24, 0.22), (0.4, 0.12, 0.2), (0.62, 0.22, 0.1), (0.8, 0.03, 0.03)], HUES[2], 11)
    else: bust(m, (0, 0, z), 0.9, math.pi, "paint#5a4632@0.3")
for x, y, w_ in ((38.0, -7.9, 0), (33.0, -14.2, 1), (38.2, -18.0, 2), (43.0, -13.4, 1)): ob("plinth", E, x, y, 1, 0.6, 0.6, 1.0, lambda m, w, d, hh, w_=w_: plinthed(m, w, d, hh, w_)); kit.light((x, y - 0.4, L[1] + 3.4), "#fff0d8", 420, 6, "gallery")
ob("seat", E, 37.8, -12.4, 1, 1.8, 0.6, 0.45, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, 0.02), (w / 2, d / 2, hh / 2), "canvas#3a3c3e@0.2"), [m.box((x - 0.05, -d / 2 + 0.05, -hh / 2), (x + 0.05, d / 2 - 0.05, 0.02), MAPLE, "z- z+") for x in (-0.7, 0.7)]))
for y in (-9, -16.6, -21): strip(kit, b, E, 31.4, 44, y, top(1), "gallery", 850, 10, 0.4)
# Reading room: the art library.
for x in (1.4, 4.4, 11.0): fits(E, x, -19.8, 0.5, 4.0, 1) and b.shelf(s.name("i.books"), x - 0.22, -21.8, x + 0.22, -17.8, L[1], 2.1, 1, face=(1, 0), seed=int(x * 10))
for x in (2.6,): fits(E, x, -15.5, 2.4, 0.4, 1) and b.shelf(s.name("i.books"), x - 1.2, -15.7, x + 1.2, -15.3, L[1], 2.2, 1, face=(0, -1), seed=int(x * 7) + 40)
for y in (-18.2, -21.4): table(E, 7.7, y, 1, 2.6, 1.2, "paper", MAPLE, 4)
sofa(E, 16.6, -20.4, 1, math.pi / 2, "canvas#6e2f30@0.3"); sofa(E, 0.0, -20.0, 1, -math.pi / 2, "canvas#6e2f30@0.3"); lines(E, 0, -24, 16.6, -15.4, 1, None, 2, 800, 9)
# Critique room, drawing office, design studio.
pins(E, -6.2, 5.0, "u+", 1, 8.0, seed=11); pins(E, 2.9, 4.6, "u-", 1, 9.0, seed=12); pins(E, -4.4, 17.1, "v-", 1, 3.4, seed=13)
for i in range(3):
    for j in range(4): t = -0.5 + j * 0.33; u, v = -1.7 + (3.0 + i * 0.95) * math.sin(t) * 0.8 - i * 0.2, 2.0 + (3.0 + i * 0.95) * math.cos(t); fits(E, u, v, 0.5, 0.5, 1) and chair(E, on(E, u, v, 1), u, v, L[1], -t)
easel(E, -1.6, 1.8, 1, 0.1, 501, (1.1, 1.3), seat=False); lines(E, -5.6, -1, 2.4, 16.6, 1, None, 2, 900, 10)
def drafting(F, u, v, k, turn=0.0):
    def draw(m, w, d, hh): t = hh / 2; m.face([(-w / 2, -d / 2, t - 0.28), (w / 2, -d / 2, t - 0.28), (w / 2, d / 2, t), (-w / 2, d / 2, t)], "paint#dfe3da@0.1", (0, -0.3, 1)); m.face([(-w / 2, -d / 2, t - 0.31), (w / 2, -d / 2, t - 0.31), (w / 2, d / 2, t - 0.03), (-w / 2, d / 2, t - 0.03)], PLY, (0, 0.3, -1)); [m.beam((x, o * 0.3, -t), (x, 0, t - 0.2), 0.04, 0.04, IRON, caps=False) for x in (-w / 2 + 0.15, w / 2 - 0.15) for o in (-1, 1)]; p_ = lambda x, y: (x, y, t - 0.14 + y * 0.28 / d + 0.006); a = rn.uniform(-0.1, 0.1); m.face([p_(-0.4, -0.28), p_(0.35, -0.28 + a), p_(0.35, 0.25 + a), p_(-0.4, 0.25)], PAPER, (0, -0.3, 1)); [m.beam(p_(-0.3, -0.18 + i * 0.12), p_(0.2 + rn.uniform(-0.2, 0.1), -0.18 + i * 0.12 + a), 0.008, 0.004, HUES[5]) for i in range(3)]
    if ob("drafting", F, u, v, k, 1.4, 0.85, 1.02, draw, turn): q = inv(F, lab.Frame(*F(u, v), F.angle + turn)(0, -0.75)); fits(F, *q, 0.35, 0.35, k) and stool(F, *q, k, 0.62)
for x in along(3, 4.4, 17.6): [drafting(E, x, y, 1) for y in (2.4, 5.4, 11.0, 13.8)]
cabinet(E, 6.0, -1.4, 1, "v+", 1.4, 0.7, 1.0, "paint#8a8d8e@0.2", 8); cabinet(E, 14.4, -1.4, 1, "v+", 1.4, 0.7, 1.0, "paint#8a8d8e@0.2", 8); wall_art(E, 10.4, -1.65, "v+", 1, 2.0, 1.2, 511, style=3); lines(E, 4, -1, 18, 16.6, 1, None, 2, 900, 10)
for x in along(4, 21.0, 39.4): bench(E, x, 14.4, 1, 2.6, 1.1, "paper"); table(E, x, 2.4, 1, 2.4, 1.1, "paper", chairs=2)
pins(E, 32.0, -1.65, "v+", 1, 7.4, seed=21); lines(E, 20, -1, 40, 16.6, 1, None, 2, 1100, 12)
# Metal bench room: jewellers, each with a half-moon cut out of the bench and a lamp.
def jeweller(m, w, d, hh): t = hh / 2; m.box((-w / 2, 0.0, t - 0.06), (w / 2, d / 2, t), MAPLE); [m.box((o * w / 2, -d / 2, t - 0.06), (o * 0.28, 0.0, t), MAPLE) for o in (-1, 1)]; [m.box((x - 0.04, y - 0.04, -t), (x + 0.04, y + 0.04, t - 0.06), "planks#8a6d48@0.35", "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.tube((0.4, 0.22, t), (0.4, 0.18, t + 0.42), 0.012, ZINC, 4); m.beam((0.4, 0.18, t + 0.42), (0.12, -0.02, t + 0.36), 0.03, 0.03, ZINC); m.face([(0.02, -0.08, t + 0.33), (0.18, -0.08, t + 0.33), (0.18, 0.06, t + 0.33), (0.02, 0.06, t + 0.33)], "paint#fff1d0@0!0.6", (0, 0, -1)); clutter(m, w, 0.4, t, "tools", n=3)
for y in (21.4, 24.2, 27.8, 30.4):
    for x in along(4, -4.8, 10.8): ob("jeweller", E, x, y, 1, 1.4, 0.8, 0.98, jeweller, math.pi if y in (21.4, 27.8) else 0)
cabinet(E, -5.6, 31.4, 1, "v-", 1.2); rack(E, 1.0, 18.0, 1, "v+", 2.4, 0.5, 2.0, 5, "jars"); lines(E, -5, 19, 11, 32, 1, None, 2, 850, 10)
# Life drawing and the drawing studios: easels round a platform, under the skylights.
ring(E, -29.7, 8.3, 1, (2.6, 4.0), 3, 0.3, "chair", 7, 5); pins(E, -36.95, 8.6, "u+", 1, 0.1 + 3.0, seed=31, high=1.1, low=0.4) if False else None; rack(E, -24.6, 14.5, 1, "v-", 2.4, 0.5, 2.0, 2, "canvases"); cabinet(E, -35.4, 14.5, 1, "v-", 2.4, 0.5, 1.2, "planks#8a6d48@0.35", 6); lines(E, -36, -1, -23.4, 14, 1, None, 2, 600, 9)
ring(E, -29.6, 23.4, 1, (2.7,), 5, 0.3, "still", 7); rack(E, -36.6, 30.4, 1, "u+", 2.2, 0.5, 1.0, 1, "canvases"); lines(E, -36, 16, -23.4, 31, 1, None, 2, 600, 9)
ring(E, -29.6, -15.4, 1, (2.5, 4.1), 7, 0.4, "chair", 7, 5); lines(E, -36, -25, -23.4, -6, 1, None, 2, 600, 9)
for x, y in ((-29.7, -15.5), (-29.7, 6.6), (-29.7, 23.4)): kit.light((x, y, RW - 0.5), "#dfe9f4", 900, 9, "skylight")
ring(E, -13.0, -14.6, 1, (2.4,), 9, 0.25, "still", 9, 6); rack(E, -17.0, -5.6, 1, "v-", 2.2, 0.5, 2.0, 3, "pots"); lines(E, -18.6, -24, -7.4, -6, 1, None, 2, 600, 9)
for y in (1.4, 5.0, 9.6, 13.2): [table(E, x, y, 1, 2.2, 1.1, "cans", "paint#e4e0d4@0.1", 2) for x in (-15.8, -10.4)]
G = G_(E, -19.3, 8.6, "u+"); m = b.on(-18.8, 8.6, L[1]); [G.box(m, (-1.8 + i * 0.4, 0, L[1] + 1.0 + j * 0.4), (-1.44 + i * 0.4, 0.02, L[1] + 1.36 + j * 0.4), ("paint#%02x%02x%02x@0.05" % tuple(int(255 * (0.25 + 0.6 * (0.5 + 0.5 * math.cos(i * 0.698 - q * 2.094))) * (0.55 + 0.15 * j)) for q in range(3))), "y-") for i in range(9) for j in range(3)]; lines(E, -18.6, -1, -7.4, 16.6, 1, None, 2, 900, 9)  # a wall of colour samples
for y in (20.4, 24.0, 27.6): rack(E, -12.4, y, 1, "v+", 3.4, 0.7, 2.0, 4, "boxes")
lines(E, -18.6, 18, -7.4, 31, 1, None, 2, 650, 8)
# Darkroom: red light, a revolving door, trays in a long sink; the photographers beside it.
RR = "paint#ff2a18@0!0.9"
for v in (-15.4, -19.4): ob("wetbench", S, -4.9, v, 1, 3.4, 1.2, 0.95, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2 + 0.3), (w / 2, d / 2, hh / 2), "steel#6b6f70@0.3"), [m.box((x - 0.05, -d / 2 + 0.05, -hh / 2), (x + 0.05, d / 2 - 0.05, -hh / 2 + 0.3), IRON, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)], [m.box((x - 0.33, -0.42, hh / 2), (x + 0.33, 0.42, hh / 2 + 0.09), t, "z-") or m.face([(x - 0.3, -0.39, hh / 2 + 0.092), (x + 0.3, -0.39, hh / 2 + 0.092), (x + 0.3, 0.39, hh / 2 + 0.092), (x - 0.3, 0.39, hh / 2 + 0.092)], "paint#241412@0.02", (0, 0, 1)) for x, t in zip(along(4, -w / 2, w / 2), (HUES[0], PAPER, HUES[8], PAPER))]), build="metalSheet")
def enlarger(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, 0.0), "paint#3a3c3e@0.3", "z-"); m.box((-0.03, 0.22, 0), (0.03, 0.28, t), ZINC, "z-"); m.box((-0.1, -0.08, t - 0.32), (0.1, 0.24, t - 0.05), "paint#1b1c1e@0.2"); m.box((-0.2, -0.2, 0.0), (0.2, 0.14, 0.02), PAPER, "z-")
for v in (-12.4, -13.7, -15.0, -20.4, -21.7): ob("enlarger", S, -0.85, v, 1, 0.9, 0.7, 1.75, enlarger, math.pi / 2, build="metalSheet"); ob("enlarger", S, -9.95, v - 0.2, 1, 0.9, 0.7, 1.75, enlarger, -math.pi / 2, build="metalSheet")
for u, v in ((-7.6, -14.0), (-3.4, -20.6), (-7.6, -21.0)): c = S(u, v); m = b.above(*c, L[1]); z = top(1) - 0.7; m.tube((*c, z + 0.16), (*c, top(1)), 0.012, IRON, 4, caps=False); m.lathe([(0.0, z), (0.13, z + 0.02), (0.15, z + 0.12), (0.05, z + 0.18)], (*c, 0), RR, 9); kit.light((*c, z - 0.3), "#ff2412", 520, 8, "darkroom")
cy = S(-8.1, -11.55); [(lambda a, p: (p.mesh((*cy, L[1]), True).grid([[(0.78 * math.cos(a + i * 0.26 * o), 0.78 * math.sin(a + i * 0.26 * o), z) for i in range(5)] for z in (0, 2.25)], "paint#17181a@0.3", (math.cos(a + 0.5), math.sin(a + 0.5), 0)), p.mesh((*cy, L[1]), True).grid([[(0.74 * math.cos(a + i * 0.26 * o), 0.74 * math.sin(a + i * 0.26 * o), z) for i in range(5)] for z in (0, 2.25)], "paint#17181a@0.3", (-math.cos(a + 0.5), -math.sin(a + 0.5), 0))))(a, kit.panel(s.name("i.drum"), "parapet", "metalSheet", (cy[0] + 0.76 * math.cos(a + 0.52 * o), cy[1] + 0.76 * math.sin(a + 0.52 * o), L[1] + 1.12), a + 0.52 * o + math.pi / 2, 0, (0.72, 2.24, 0.06), 1)) for a, o in ((S.angle - 0.52, 1), (S.angle + math.pi - 0.52, 1))]
kit.light((*S(-15, -14.4), top(1) - 0.7), "#fff4e2", 1300, 10, "level2"); kit.light((*S(-15, -20.6), top(1) - 0.7), "#fff4e2", 700, 9, "level2")
def backdrop(m, w, d, hh): m.grid([[(x, y, z) for x in (-w / 2, w / 2)] for y, z in ((d / 2 - 0.05, hh / 2), (d / 2 - 0.05, -hh / 2 + 0.7), (d / 2 - 0.25, -hh / 2 + 0.2), (d / 2 - 0.7, -hh / 2 + 0.03), (-d / 2, -hh / 2 + 0.01))], "paint#c7c9c6@0.1", (0, -1, 0.5)); m.tube((-w / 2 - 0.1, d / 2 - 0.05, hh / 2), (w / 2 + 0.1, d / 2 - 0.05, hh / 2), 0.05, KRAFT, 7)
if fits(S, -15.6, -22.6, 3.0, 2.0, 1): p = kit.panel("i.backdrop", "rail", "railing", (*S(-15.6, -23.5), L[1] + 1.4), S.angle + math.pi, 0, (3.0, 2.8, 0.08), 1); backdrop(p.mesh((*S(-15.6, -22.6), L[1] + 1.4), True), 3.0, 2.0, 2.8)
def tripod(F, u, v, k, turn, head):
    if not fits(F, u, v, 0.8, 0.8, k): return
    G = lab.Frame(*F(u, v), F.angle + turn); m, z = on(F, u, v, k), L[k]; [m.beam(G(0.4 * math.cos(i * 2.094), 0.4 * math.sin(i * 2.094), z), G(0, 0, z + 1.3), 0.025, 0.025, IRON, caps=False) for i in range(3)]
    if head == "camera": G.box(m, (-0.12, -0.18, z + 1.3), (0.12, 0.1, z + 1.55), "paint#1b1c1e@0.2"); m.tube(G(0, -0.18, z + 1.43), G(0, -0.34, z + 1.43), 0.06, IRON, 8)
    else: m.beam(G(0, 0, z + 1.3), G(0, 0, z + 2.1), 0.03, 0.03, IRON); G.box(m, (-0.4, -0.12, z + 1.8), (0.4, 0.1, z + 2.4), "paint#1b1c1e@0.2", "y-"); m.face([G(-0.38, -0.121, z + 1.82), G(0.38, -0.121, z + 1.82), G(0.38, -0.121, z + 2.38), G(-0.38, -0.121, z + 2.38)], "paint#fbf8ef@0!0.5", G.way(0, -1))
tripod(S, -15.4, -17.6, 1, 0, "camera"); tripod(S, -17.6, -19.0, 1, -0.5, "lamp"); tripod(S, -13.0, -19.0, 1, 0.5, "lamp"); table(S, -18.4, -13.4, 1, 1.8, 0.9, "boxes"); cabinet(S, -12.6, -11.15, 1, "v-", 1.6); wall_art(S, -10.55, -19.0, "u-", 1, 1.1, 1.4, 601, style=2)
for i in range(3):  # strips of film drying
    a, e = S(-14.6, -2.4 - i * 1.3), S(-7.8, -2.4 - i * 1.3); m = b.above(*S(-11, -3), L[1]); z = L[1] + 2.35; m.beam((*a, z), (*e, z), 0.01, 0.01, ZINC); [m.face([(q[0] - 0.02 * S.c, q[1] - 0.02 * S.s, z), (q[0] + 0.02 * S.c, q[1] + 0.02 * S.s, z), (q[0] + 0.02 * S.c, q[1] + 0.02 * S.s, z - 0.55), (q[0] - 0.02 * S.c, q[1] - 0.02 * S.s, z - 0.55)], "paint#2a211c@0.02", S.way(0, o)) for j in range(9) for o in (1, -1) for q in (S(-14.2 + j * 0.75, -2.4 - i * 1.3),)]
lines(S, -14.6, -7.4, -7.8, -0.6, 1, None, 1, 600, 8); table(S, -18.2, -3.6, 1, 2.0, 1.1, "paper", chairs=0); cabinet(S, -18.4, -0.2, 1, "v-", 1.4, 0.7, 1.0, "paint#8a8d8e@0.2", 8); lines(S, -21, -7, -16, -1, 1, None, 1, 600, 8)

# ==== Level 3, blue-green: cloth, letters, lessons. The cast room stands at its end.
for x, y in ((33.0, -6.2),): rack(E, x + 6, -22.35, 2, "v+", 3.0, 0.6, 2.2, 3, "casts")
rack(E, 34.0, -22.35, 2, "v+", 3.0, 0.6, 2.2, 3, "casts"); kit.light((38, -9.0, top(2) - 0.8), "#c9d6e6", 260, 9, "casts"); kit.light((38, -18.0, top(2) - 0.8), "#c9d6e6", 260, 9, "casts")
RANK = [(x, y) for y in (-9.4, -12.2, -16.4, -19.2) for x in (32.6, 34.6, 36.6, 39.4, 41.4, 43.4)]  # they stand in ranks with a street down the middle
RANKED = [ob("cast", E, x, y, 2, 0.8, 0.8, 2.2, lambda m, w, d, hh, i=i: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.3), "paint#8b8578@0.3", "z-"), figure(m, (0, 0, -hh / 2 + 0.3), 0, (0, 3, 1, 2, 0, 1, 3)[i * 5 % 7])), build="concrete") for i, (x, y) in enumerate(RANK)]
def loom(m, w, d, hh):
    t = hh / 2; [m.box((x - 0.05, y - 0.05, -t), (x + 0.05, y + 0.05, t if y > -0.2 else 0.05), MAPLE, "z-") for x in (-w / 2 + 0.05, w / 2 - 0.05) for y in (-d / 2 + 0.05, 0.0, d / 2 - 0.05)]; [m.box((-w / 2, y - 0.05, z), (w / 2, y + 0.05, z + 0.1), MAPLE) for y, z in ((-d / 2 + 0.05, 0.05), (0.0, t - 0.1), (d / 2 - 0.05, 0.05))]; q = w / 2 - 0.12; r = rn.choice(HUES[:4])
    for i in range(6): y0, y1 = -d / 2 + 0.08 + i * 0.1, -d / 2 + 0.18 + i * 0.1; m.face([(-q, y0, 0.16), (q, y0, 0.16), (q, y1, 0.16), (-q, y1, 0.16)], (r, HUES[4], HUES[1])[i % 3], (0, 0, 1))
    m.face([(-q, -d / 2 + 0.68, 0.16), (q, -d / 2 + 0.68, 0.16), (q, d / 2 - 0.08, 0.16), (-q, d / 2 - 0.08, 0.16)], "canvas#ddd3bb@0.1", (0, 0, 1)); m.box((-q, -0.14, -0.1), (q, -0.08, 0.45), "planks#8a6d48@0.35")
for x in (1.8, 5.6): [ob("loom", E, x, y, 2, 1.8, 1.7, 1.6, loom) for y in (-8.0, -12.4)]
for x in (10.4, 14.2): table(E, x, -10.0, 2, 2.6, 1.4, "boxes", chairs=2, hh=0.9)
for i in range(5): rack(E, 9.0 + i * 1.7, -14.4, 2, "v+", 1.5, 0.5, 2.2, 5, "paper") if i != 2 else None
lines(E, 0, -14.6, 16.6, -5.6, 2, None, 2, 900, 9)
for i, x in enumerate((1.0, 3.0, 12.0, 14.0)): ob("vat", E, x, -16.2, 2, 1.2, 1.0, 0.95, lambda m, w, d, hh, i=i: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), ZINC, "z- z+"), m.face([(-w / 2 + 0.04, -d / 2 + 0.04, hh / 2 - 0.1), (w / 2 - 0.04, -d / 2 + 0.04, hh / 2 - 0.1), (w / 2 - 0.04, d / 2 - 0.04, hh / 2 - 0.1), (-w / 2 + 0.04, d / 2 - 0.04, hh / 2 - 0.1)], HUES[(0, 2, 6, 1)[i]], (0, 0, 1))), build="metalSheet")
table(E, 7.6, -19.6, 2, 3.6, 1.5, "cans", chairs=0, hh=0.9); sink(E, 0.6, -22.8, 2, "v+", 2.4); splats(E, 0, -23, 16, -16, 2, 22, (HUES[0], HUES[2], HUES[6])); lines(E, 0, -24, 16.6, -15.4, 2, None, 2, 800, 9)
def cloths(x0, x1, y, z, k, n):  # dyed lengths over a line
    m = b.above((x0 + x1) / 2, y, L[k]); m.beam((x0, y, z), (x1, y, z), 0.015, 0.015, ZINC)
    for x in along(n, x0, x1): w = 0.42; hh = rn.uniform(0.7, 1.3); mat = rn.choice(HUES[:4] + (HUES[6],)); [m.grid([[(x - w + i * w / 2, y + 0.03 * math.sin(i * 2 + x) + 0.012 * o, z - j * hh / 2) for i in range(5)] for j in range(3)], mat, (0, o, 0)) for o in (1, -1)]
cloths(2.0, 14.0, -21.6, L[2] + 3.3, 2, 9)
for x in along(3, -4.4, 7.0): [cabinet(E, x, y, 2, "v+", 1.6, 0.7, 1.05, "planks#6f4f33@0.4", 9) for y in (3.0, 7.0)]; bench(E, x, 12.0, 2, 2.2, 1.0, "tools", over="granite#4a4a4a@0.2")
G = G_(E, 8.3, 5.0, "u-"); m = b.on(7.8, 5, L[2]); [m.text(c, G(-2.4 + i * 1.2 if False else 2.0 - i * 1.0, 0.0, L[2] + 1.35), 0.8, HUES[(0, 5, 2, 1, 3)[i]], 0.02, right=G.way(-1, 0), fit=1.0, font="serif") for i, c in enumerate("ABCSG")]; lines(E, -5.6, -1, 7.8, 16.6, 2, None, 2, 900, 10)
for x in along(4, 9.6, 24.6):
    for y in (2.6, 6.0, 12.0): table(E, x, y, 2, 1.7, 0.8, "paper", "paint#dedcd6@0.1", 0) and (monitor(E, b.on(x, y, L[2]), x - 0.2, y + 0.15, L[2] + 0.75), chair(E, b.on(x, y, L[2]), x, y - 0.75, L[2], math.pi)) 
pins(E, 17.0, -1.65, "v+", 2, 2.4, seed=41); ob("plotter", E, 22.6, 15.6, 2, 1.8, 0.8, 1.1, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, 0.1), (w / 2, d / 2, hh / 2), "paint#3a3c3e@0.2"), [m.box((x - 0.04, -0.3, -hh / 2), (x + 0.04, 0.3, 0.1), IRON, "z- z+") for x in (-0.7, 0.7)], m.face([(-0.6, -d / 2 - 0.01, 0.2), (0.6, -d / 2 - 0.01, 0.2), (0.6, -d / 2 - 0.12, -0.35), (-0.6, -d / 2 - 0.12, -0.35)], PAPER, (0, -1, 0.2)))); lines(E, 9, -1, 25, 16.6, 2, None, 2, 950, 10)
for y in (3.2, 5.6, 8.0, 10.4): [table(E, x, y, 2, 2.6, 0.7, "paper", "paint#dedcd6@0.1", 0) and [chair(E, b.on(x, y, L[2]), x + o, y + 0.65, L[2]) for o in (-0.7, 0.7)] for x in (29.0, 32.6, 36.4)]
whiteboard(E, b.on(32, -1.4, L[2]), 29.6, 35.6, -1.66, L[2], 1); table(E, 32.6, 0.4, 2, 1.6, 0.8, "paper", chairs=0); lines(E, 26.4, -1, 40, 16.6, 2, None, 2, 950, 11)
for v in (-13.4, -15.6, -18.6, -20.8): [table(S, u, v, 2, 2.4, 0.6, "paper", "paint#dedcd6@0.1", 0) and [chair(S, on(S, u, v, 2), u + o, v - 0.6, L[2], math.pi) for o in (-0.6, 0.6)] for u in (-7.8, -4.0)]
if fits(S, -5.6, -11.2, 4.2, 0.2, 2): G = G_(S, -5.6, -10.8, "v-"); m = on(S, -5.6, -11.4, 2); G.box(m, (-2.1, 0, L[2] + 0.9), (2.1, 0.03, L[2] + 2.9), "paint#1b1c1e@0.1", "y-"); art(G, m, 0, L[2] + 1.0, 3.9, 1.8, 700, frame=None, style=1)
lines(S, -9.6, -23, -1.2, -11.4, 2, None, 2, 750, 9); table(S, -16.8, -17.4, 2, 2.8, 1.3, "paper", MAPLE, 4); sofa(S, -13.4, -23.6, 2); rack(S, -19.0, -23.7, 2, "v+", 2.0, 0.5, 2.0, 5, "paper"); lines(S, -20, -23, -11, -11.4, 2, None, 2, 750, 9)
for u in (-13.0, -9.4): table(S, u, -3.4, 2, 1.6, 0.8, "paper", chairs=1) and monitor(S, on(S, u, -3.4, 2), u - 0.2, -3.2, L[2] + 0.75)
rack(S, -11.2, -0.5, 2, "v-", 2.4, 0.4, 2.0, 5, "paper"); lines(S, -14.6, -7.4, -7.8, -0.6, 2, None, 1, 650, 8); table(S, -18.2, -4.0, 2, 1.8, 0.9, "paper", MAPLE, 1); cabinet(S, -18.4, -0.2, 2, "v-", 1.8, 0.5); lines(S, -21, -7, -16, -1, 2, None, 1, 600, 8)

# ==== Level 4, moss green: painters under tall north light.
for x in (33.0, 36.2, 39.4, 42.6): [rack(E, x, y, 3, "v+", 2.4, 1.2, 3.0, 2, "canvases", frame_=MAPLE, build="woodDoor") for y in (-9.4, -13.0, -17.0, -20.4)]
lines(E, 31.4, -22, 44, -6, 3, None, 2, 700, 10)
for i, (x, y) in enumerate((q, w) for w in (-7.6, -11.8) for q in along(4, 0.0, 16.4)):  # each finishing student has a bay between two boards
    fits(E, x - 1.95, y, 0.12, 2.6, 3) and ob("bay", E, x - 1.95, y, 3, 0.12, 2.6, 2.4, lambda m, w, d, hh: m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#e6e2d8@0.2", "z-"), force=True, build="drywall"); easel(E, x + 0.5, y + (0.6 if y > -9 else -0.6), 3, math.pi if y > -9 else 0, 800 + i, (1.0, 1.2), i % 3 == 0); table(E, x - 0.9, y, 3, 1.3, 0.6, "cans", chairs=0, turn=math.pi / 2)
splats(E, 0, -14, 17, -6, 3, 40); lines(E, 0, -14.6, 16.6, -5.6, 3, None, 2, 950, 9)
for x in along(4, 0, 16.4): easel(E, x, -18.4, 3, 0.2, 830 + int(x), (1.1, 1.1)); bench(E, x, -21.8, 3, 1.6, 0.8, "cans") if x > 3 else None
splats(E, 0, -23, 17, -16, 3, 40); lines(E, 0, -23, 16.6, -15.4, 3, None, 2, 850, 9)
for x in (11.0, 17.6, 31.4, 37.2): [easel(E, x + o, y, 3, t, int(850 + x * 3 + o * 7 + y), rn.choice(((0.8, 1.0), (1.1, 1.3), (1.0, 0.8))), rn.random() < 0.3) for y, t in ((2.6, 0.2), (6.4, -0.15), (11.6, 0.1)) for o in (-1.4, 1.2)]
ring(E, 24.4, 6.0, 3, (2.5,), 15, 0.1, "still", 8, 6); sink(E, 14.4, -1.45, 3, "v+", 2.6); sink(E, 34.4, -1.45, 3, "v+", 2.6); splats(E, 8, 0, 40, 15, 3, 90)
for u, sd in ((18.4, 901), (28.8, 912)): wall_art(E, u, -1.68, "v+", 3, 2.4, 1.7, sd)
lines(E, 7.4, -1, 24, 16.6, 3, None, 2, 900, 11, light=True); lines(E, 25, -1, 40, 16.6, 3, None, 2, 900, 11)
for x, y, t in ((-4.0, 3.0, 0.2), (-1.0, 3.4, 0), (2.4, 3.0, -0.2), (-4.0, 8.4, 0.1), (2.6, 9.0, 0), (-1.0, 12.8, 0.1)): easel(E, x, y, 3, t, int(930 + x * 5 + y), (1.0, 1.2))
rack(E, -5.9, 14.2, 3, "u+", 2.0, 0.6, 2.2, 2, "canvases", frame_=MAPLE); splats(E, -5, 0, 5, 15, 3, 40); lines(E, -5.6, -1, 5.6, 16.6, 3, None, 2, 900, 10)

# ==== Corridors: numbers, light, lockers, boards, glass cases.
for i, (a, z, k, doors, side) in enumerate(NUMBERED):
    n = math.dist(a, z); F = lab.Frame(*a, math.atan2(z[1] - a[1], z[0] - a[0]))
    for j, q in enumerate(doors):
        if q["wide"] > 1.5 or q["leaf"] is None: continue
        u = q["at"] + 0.92 * (1 if q["at"] + 1.4 < n else -1); G = G_(F, u, 0.09 * side, "v+" if side > 0 else "v-"); m = b.on(*G(0, 0.5), L[k]); G.box(m, (-0.17, 0, L[k] + 1.5), (0.17, 0.015, L[k] + 1.74), BANDS[k], "y-"); (j + i) % 2 == 0 and m.text(f"{(i % 9) + 1}{j + 1}", G(0, 0.0, L[k] + 1.56), 0.12, "paint#eee8da@0.05", 0.018, right=G.way(-1, 0), fit=0.34)
for k in range(4):
    for x0, x1 in ((-5.6, 4.0), (5.0, 15.0), (31.2, 40)): strip(kit, b, E, x0, x1, -3.5, top(k), f"hall{k + 1}", 700, 9, 0.35)
    kit.light((42.8, 3.0, top(k) - 0.6), "#fff1dc", 500, 9, "stairs"); kit.light((43.0, 11.0, top(k) - 0.6), "#fff1dc", 420, 8, "stairs"); kit.light((-4.2, -9.0, top(k) - 0.6), "#fff1dc", 420, 8, "stairs"); [F_.box(b.above(*F_(u, v), L[k]), (u - 0.5, v - 0.08, top(k) - 0.06), (u + 0.5, v + 0.08, top(k)), "paint#fbf7ee@0!0.45", "z+") for F_, u, v in ((E, 42.8, 3.0), (E, 43.0, 10.8), (E, -4.2, -5.8))]
    if k < 2: [strip(kit, b, E, x0, x1, -3.5, top(k), f"hall{k + 1}", 700, 9, 0.35) for x0, x1 in ((-36, -24), (-18, -8))]; G = lab.Frame(0, 0, math.pi / 2); [strip(kit, b, G, y0, y1, 20.8, top(k), f"hall{k + 1}", 700, 9, 0.35) for y0, y1 in ((-24, -14), (2, 13), (17, 29))]
    if k < 3: strip(kit, b, S, -22, -2, -9.3, top(k), f"hall{k + 1}", 700, 10, 0.35); kit.light((*S(-23.4, -13.4), top(k) - 0.7), "#fff1dc", 420, 8, "stairs")
    for x, y, F in ((44.65, 7.4, E),): G = G_(F, x, y, "u-"); m = b.on(44, y, L[k]); m.text(str(k + 1), G(0, 0, L[k] + 1.3), 1.3, BANDS[k], 0.02, right=G.way(-1, 0), fit=1.4)  # the storey, large, where you come out of the stair
    G = G_(E, 30.15, -7.2, "u-"); m = b.on(29.6, -7.2, L[k]); m.text(str(k + 1), G(0, 0, L[k] + 1.4), 1.1, BANDS[k], 0.025, right=G.way(-1, 0), fit=1.4)
    def lockers(m, w, d, hh, k=k):
        m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), BANDS[k], "z-"); n = round(w / 0.32); [m.upright([(-w / 2 + w * i / n - 0.006, -hh / 2), (-w / 2 + w * i / n + 0.006, -hh / 2), (-w / 2 + w * i / n + 0.006, hh / 2), (-w / 2 + w * i / n - 0.006, hh / 2)], d / 2 + 0.003, "paint#222326@0.2", 1) for i in range(1, n)]; m.box((-w / 2, d / 2, -0.01), (w / 2, d / 2 + 0.004, 0.01), "paint#222326@0.2", "y-")
    for x in ((7.2, 11.6) if k % 2 == 0 else (6.4, 9.0)): ob("lockers", E, x, -4.83, k, 2.24, 0.42, 1.85, lockers, build="metalSheet")
    if k < 2:
        for y in (-13.8, 9.6, 21.0): ob("lockers", E, -21.8, y, k, 2.24, 0.42, 1.85, lockers, -math.pi / 2, build="metalSheet")
        for x, sd in ((-33.6, 5), (-12.2, 6)): b.cork(x, CN - 0.09 - 0.03, L[k], (0, -1), 2.2, 1.2, seed=sd + k)
    [b.cork(x, CN - 0.12, L[k], (0, -1), 1.8, 1.1, seed=int(x) + k * 9) for x in ((12.0, 34.6) if k != 2 else (11.0, 35.0))]
    wall_art(E, 0.6 + k * 0.4, CN - 0.12, "v-", k, 1.5, 1.0, 1000 + k); b.clock(20.6, -2.0 + 0.09, L[k], (0, -1), 2.9) if False else None
    def case(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.45), MAPLE, "z-"); m.box((-w / 2, -d / 2, hh / 2 - 0.06), (w / 2, d / 2, hh / 2), MAPLE); m.box((-w / 2, -d / 2, -hh / 2 + 0.45), (w / 2, -d / 2 + 0.03, hh / 2 - 0.06), MAPLE); [m.box((x - 0.02, d / 2 - 0.04, -hh / 2 + 0.45), (x + 0.02, d / 2, hh / 2 - 0.06), BLACK, "z- z+") for x in (-w / 2 + 0.02, 0, w / 2 - 0.02)]; m.box((-w / 2, -d / 2 + 0.03, 0.15), (w / 2, d / 2 - 0.05, 0.17), "paint#cfd6d6@0.05"); [loft(m, (x, 0, z), [(0, 0.07, 0.07), (0.12, 0.12, 0.12), (0.3, 0.05, 0.05), (0.34, 0.07, 0.07)], rn.choice((HUES[2], HUES[0], BISQUE, HUES[8])), 8) for z in (-hh / 2 + 0.45, 0.17) for x in along(3, -w / 2, w / 2)]
    ob("case", E, 18.1, -8.0 if k != 0 else -8.4, k, 1.8, 0.4, 1.95, case, -math.pi / 2)
if "--count" in sys.argv: print("left out for want of room:", len(dropped), dropped)
