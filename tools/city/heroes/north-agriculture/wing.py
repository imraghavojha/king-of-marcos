"""The long wing: a corridor with laboratories to the street and work rooms to the yard, and the lecture block at its upper end."""
from base import *

ZC = C - 0.2
WX, EX = -3.1, -0.5
P("w.w", (WX, YS), (WX, N0), G, ZC, 0, [D(3.0, "shut"), D(12.0), D(16.4, "shut"), gap(19.7, 2.6), D(26.0), D(36.2), D(40.6, "shut"), D(45.2)], thick=0.18)
P("w.e", (EX, YS), (EX, N0), G, ZC, 0, [D(4.0), D(14.6), D(21.6, "shut"), D(25.6), D(28.6, "shut"), D(33.2), D(38.6, "shut"), D(43.6, None, 1.6, 2.4)], thick=0.18)
P("w.end", (-11.6, YS), (E - 0.4, YS), G, ZC, 0, [dict(D(9.8, wide=1.7), panels="slim")], thick=0.2, build="block", kind="wall"); P("w.end2", (HW + 0.4, YS), (HE - 0.4, YS), ZC, 4.8, 1, [], thick=0.2, build="block", kind="wall", looks=Looks(PLASTER))
P("w.link", (-11.6, N0), (E - 0.4, N0), G, ZC, 0, [gap(9.8, 2.1, 2.7)], thick=0.2, build="block", kind="wall")
for i, y in enumerate((-27.2, -17.7, -12.6, -2.0, 8.0)): P(f"w.x{i}", (W + 0.4, y), (WX - 0.09, y), G, ZC, 0, [], thick=0.16)
for i, y in enumerate((-24.0, -11.0, -5.0, 5.6)): P(f"e.x{i}", (EX + 0.09, y), (E - 0.4, y), G, ZC, 0, [], thick=0.16)
for y in [-33 + 4.3 * i for i in range(12)]: tube(-1.8, y, ZC, 1.4, "corridor", 1, 0.02, 420, 6.5)
for x, y, c in [(-7.4, y, "lab") for y in (-31.2, -24.8, -20.2, -9.8, -5.0, 0.6, 5.2, 11.3)] + [(3.0, y, "work") for y in (-31.6, -27.0, -20.6, -14.4, -1.8, 2.8, 8.2, 12.4)] + [(3.0, -9.6, "work"), (3.0, -6.4, "work"), (-7.4, -15.2, "corridor")]: tube(x, y, ZC, 2.4, c, 0, 0.55, 760, 8)

# ---- Small things this house has many of.
def jar(q, x, y, z, tone, r=0.05, high=0.17): q.lathe([(r, 0), (r, high * 0.8)], tone, (x, y, z), 6); q.lathe([(r * 0.8, high * 0.8), (r * 0.8, high), (0, high)], "steel#a9a48f@0.3", (x, y, z), 6)
SEEDS = ("paint#b98a3e@0.3", "paint#7a4a2c@0.3", "paint#d3c08d@0.3", "paint#4e3a2a@0.3", "paint#9a5b34@0.3", "paint#c9a765@0.3", "paint#6d6a48@0.3")
def scope(q, x, y, z, turn=0.0):
    p = R.sub(q, x, y, z, turn); p.box((-0.08, -0.12, 0), (0.08, 0.1, 0.03), DARK); p.beam((0, 0.07, 0.03), (0, 0.05, 0.3), 0.05, 0.06, "paint#d9d6c9@0.1", up=(0, 1, 0)); p.box((-0.07, -0.1, 0.12), (0.07, 0.04, 0.135), DARK); p.tube((0, -0.05, 0.16), (0, -0.02, 0.28), 0.022, "steel#a5a7a6@0.1", 6); p.tube((0, 0.0, 0.3), (0, -0.14, 0.4), 0.024, "paint#d9d6c9@0.1", 6)
def benchtop(q, w, d, high=0.9, tone="paint#3a3b38@0.15", body="planks#94734a@0.15", seed=1):
    """A laboratory bench with cupboards under a black top."""
    q.box((-w / 2, -d / 2, high - 0.04), (w / 2, d / 2, high), tone); q.box((-w / 2 + 0.03, -d / 2 + 0.06, 0.08), (w / 2 - 0.03, d / 2 - 0.04, high - 0.04), body, "z- z+"); n = max(1, round(w / 0.6))
    for i in range(n): u = -w / 2 + 0.05 + (w - 0.1) * i / n; a = (w - 0.1) / n; q.box((u + 0.02, -d / 2 + 0.045, 0.12), (u + a - 0.02, -d / 2 + 0.06, high - 0.24), "planks#a5835c@0.15", "y+ z-"); q.box((u + 0.02, -d / 2 + 0.045, high - 0.21), (u + a - 0.02, -d / 2 + 0.06, high - 0.07), "planks#a5835c@0.15", "y+ z-"); q.box((u + a / 2 - 0.05, -d / 2 + 0.02, high - 0.15), (u + a / 2 + 0.05, -d / 2 + 0.045, high - 0.13), STEEL)
def sink(q, x, y, z): q.quad((x - 0.22, y - 0.17, z + 0.002), (x + 0.22, y - 0.17, z + 0.002), (x + 0.22, y + 0.17, z + 0.002), (x - 0.22, y + 0.17, z + 0.002), "steel#6f7473@0.2", (0, 0, 1)); q.tube((x, y + 0.2, z), (x, y + 0.2, z + 0.28), 0.014, STEEL, 6); q.tube((x, y + 0.2, z + 0.28), (x, y + 0.04, z + 0.25), 0.014, STEEL, 6)

# ---- Planning room: a table with the farm in relief.
def relief(q):
    q.box((-1.6, -0.9, 0.66), (1.6, 0.9, 0.78), "planks#7d5b3b@0.15"); R.legs(q, 3.2, 1.8, 0.66, 0.08, "planks#6b4b30@0.15"); n, k = 9, 6; H = lambda i, j: 0.79 + 0.12 * (0.5 + 0.5 * math.sin(i * 0.8 + j * 0.5)) * (i / n)
    tones = ("canvas#7f8f55@0.2", "canvas#a08f4e@0.2", "canvas#5f7a48@0.2", "canvas#b39a60@0.2", "canvas#6b5a3c@0.2")
    for i in range(n):
        for j in range(k): p_ = lambda a, c: (-1.5 + 3.0 * a / n, -0.8 + 1.6 * c / k, H(a, c)); q.quad(p_(i, j), p_(i + 1, j), p_(i + 1, j + 1), p_(i, j + 1), tones[(i // 2 * 3 + j // 2 * 2) % 5], (0, 0, 1))
    for u, v in ((-1.1, 0.4), (-0.9, 0.5), (0.5, -0.3)): q.box((u - 0.08, v - 0.05, 0.8), (u + 0.08, v + 0.05, 0.92), "paint#a5483a@0.1", "z-")
    q.sheet([(-1.5, -0.35, 0.83), (0.2, -0.1, 0.86), (1.5, 0.1, 0.94), (1.5, 0.2, 0.94), (0.2, 0.0, 0.86), (-1.5, -0.22, 0.83)], "paint#5f7f8c@0.05", (0, 0, 1))
solid("plan.table", -7.4, -31.0, G, 3.2, 1.8, 0.95, relief); [b.chair(x, y, G, t, seat="canvas#4c5a48@0.25") for x, y, t in ((-8.4, -32.5, math.pi), (-6.6, -32.6, math.pi), (-6.2, -29.4, 0.1), (-9.6, -30.7, math.pi / 2 + 3.1))]
b.shelf("plan.books", -11.4, -27.7, -8.0, -27.32, G, 2.0, 0, PINE, face=(0, -1), seed=5); R.board(prop(-7.4, -35.15, G, math.pi), 3.2, 1.2, 0.95, False, ("BURN PLAN - WEST PASTURE", "WIND UNDER 12", "TWO WATER TANKS", "CALL THE NEIGHBOURS"), 3); b.poster(-3.2, -29.0, G, (-1, 0), ("RANGE WALK",), ("SATURDAY AT 7", "BRING WATER")); R.coats(prop(-3.2, -33.8, G, -math.pi / 2), 1.6, 5, 8)
solid("plan.maps", -11.2, -33.6, G, 0.9, 1.3, 0.95, lambda q: (q.box((-0.45, -0.65, 0.05), (0.45, 0.65, 0.95), "planks#8a6642@0.15", "z-"), [q.box((-0.42 + 0.0, -0.665, 0.1 + i * 0.12), (0.42, -0.65, 0.2 + i * 0.12), PINE) for i in range(7)], R.papers(q, 0, 0, 0.95, 3, 4, 0.7, 0.5)), math.pi / 2)

# ---- Classroom 104.
b.classroom("c104", -11.5, -27.0, WX - 0.1, -17.9, G, 0, front="y-", rows=4, wide=5, seat="canvas#5b4a3c@0.25")
b.cork(-3.2, -24.4, G, (-1, 0), 2.0, 1.1, 12); b.clock(-7.4, -17.8, G, (0, -1), 2.6)

# ---- Entrance: the plough on the wall, prizes, the notice board.
def plough(m_at):
    m, at = m_at; tone = "steel#6b5142@0.7"; m.beam(at(-1.2, 1.9, 0.1), at(0.9, 1.75, 0.1), 0.1, 0.09, "planks#5b4128@0.5"); m.beam(at(0.9, 1.75, 0.1), at(1.6, 2.3, 0.1), 0.07, 0.07, "planks#5b4128@0.5"); m.beam(at(0.5, 1.75, 0.1), at(1.5, 1.95, 0.1), 0.06, 0.06, "planks#5b4128@0.5")
    f = (0, 1, 0); m.face([at(-0.4, 1.2, 0.16), at(0.35, 1.2, 0.1), at(0.6, 1.7, 0.2), at(-0.05, 1.72, 0.1)], tone); m.face([at(-0.75, 1.12, 0.13), at(-0.35, 1.12, 0.17), at(-0.35, 1.3, 0.17)], "steel#8d8a80@0.4"); m.tube(at(-1.15, 1.9, 0.1), at(-1.15, 1.45, 0.1), 0.02, tone, 5); m.tube(at(-1.15, 1.42, 0.06), at(-1.15, 1.42, 0.16), 0.13, tone, 10)
plough(flat(b, -7.4, -12.7, G, (0, -1))); m = b.on(-7.4, -13.2, G); m.text("AGRICULTURE", (-7.4, -12.7, G + 2.65), 0.3, "paint#5d5344@0.1", 0.03, right=(1, 0, 0), fit=3.4); m.text("SINCE 1972", (-7.4, -12.7, G + 0.85), 0.11, "paint#5d5344@0.1", 0.02, right=(1, 0, 0), fit=1.2)
def prizes(q, w=2.6):
    q.box((-w / 2, -0.22, 0), (w / 2, 0.22, 0.45), PINE, "z-"); q.box((-w / 2, 0.18, 0.45), (w / 2, 0.22, 2.0), PINE, "z-"); r = Dice(4)
    for z in (0.95, 1.45, 1.97): q.box((-w / 2, -0.2, z), (w / 2, 0.2, z + 0.025), "glass#c4d3cc" if z < 1.9 else PINE)
    q.quad((-w / 2, -0.21, 0.45), (w / 2, -0.21, 0.45), (w / 2, -0.21, 1.97), (-w / 2, -0.21, 1.97), "glass#c4d3cc", (0, -1, 0)); [q.box((u - 0.02, -0.22, 0.45), (u + 0.02, -0.18, 2.0), PINE, "z-") for u in (-w / 2 + 0.02, 0, w / 2 - 0.02)]
    for z in (0.45, 0.975, 1.475):
        for i in range(6): u = -w / 2 + 0.25 + i * (w - 0.5) / 5; t = r(0.16, 0.34); k = r(); (q.lathe([(0.05, 0), (0.015, t * 0.3), (0.015, t * 0.4), (0.06, t * 0.75), (0.07, t)], BRASS, (u, 0, z), 7) if k < 0.6 else q.box((u - 0.09, 0.0, z), (u + 0.09, 0.03, z + 0.24), "planks#5b3d28@0.1", "z-"))
solid("prizes", -10.0, -17.35, G, 2.6, 0.45, 2.0, prizes, math.pi); b.cork(-6.4, -17.61, G, (0, 1), 2.4, 1.2, 9); R.solid(h, "hall.bench", -5.6, -13.1, G, 1.8, 0.42, 0.45, 0, lambda q: (q.box((-0.9, -0.2, 0.39), (0.9, 0.2, 0.45), PINE), [q.box((u - 0.03, -0.17, 0), (u + 0.03, 0.17, 0.39), DARK, "z- z+") for u in (-0.7, 0.7)])); R.flowerpot(prop(-10.9, -13.2, G), 0.24, 1.0, 5); lamp_light(-7.4, -15.2, 2.9, "corridor", 700, 8)

# ---- Soils laboratory: ten profiles lifted out of the county, one for every road.
def profile(q, k):
    r = Dice(k * 5 + 2); q.box((-0.17, -0.06, 0.7), (0.17, 0, 2.3), "planks#6b4b30@0.15", "y+"); z = 2.26; names = ("BLANCO", "RIVER ROAD", "WIMBERLY", "POST OAK", "KYLE", "HUNTER", "CREEK", "STAPLES", "MARTINDALE", "QUARRY")
    for i, c in enumerate(r.pick((("#3f3226", "#5b4530", "#8a6a45", "#b39a70"), ("#4a3424", "#7d4a2c", "#9a5c34", "#c0a27a"), ("#2f2a26", "#3b352f", "#6b6455", "#b8b09a")))): d = r(0.28, 0.46) if i < 3 else z - 0.78; q.face([(-0.14, -0.075 - 0.02 * r(), z), (0.14, -0.075, z), (0.14, -0.085, z - d), (-0.14, -0.07, z - d)], f"gravelRoof{c}@0.4", (0, -1, 0)); z -= d
    q.text(names[k % 10], (0, -0.062, 0.735), 0.035, CREAMY, fit=0.26)
for i in range(9): profile(prop(-10.9 + 0.86 * i, -2.08, G), i)
for i, y in enumerate((-10.0, -7.4)):
    solid(f"soil.b{i}", -7.6, y, G, 4.6, 0.9, 0.9, lambda q, i=i: (benchtop(q, 4.6, 0.9, seed=i), sink(q, 1.6, 0.0, 0.9), [(q.lathe([(0.11, 0), (0.11, 0.05)], BRASS, (-1.9 + k * 0.32, 0.1, 0.9 + j * 0.05), 10) if (k + j) % 4 else None) for k in range(4) for j in range(3 + (k * 3 + i) % 4)], [q.box((-0.3 + k * 0.28, -0.3, 0.9), (-0.08 + k * 0.28, -0.05, 0.97), ("gravelRoof#5b4530@0.4", "gravelRoof#8a6a45@0.4", "gravelRoof#3f3226@0.4")[k % 3], "z-") for k in range(5)], R.papers(q, -0.9, -0.25, 0.9, 2, i + 3)))
    [R.stool(prop(x, y - 0.85, G), 0.66) for x in (-9.2, -8.0, -6.4)]
solid("soil.oven", -11.2, -12.1, G, 0.8, 0.7, 1.7, lambda q: (q.box((-0.4, -0.35, 0.1), (0.4, 0.35, 1.7), "steel#b3b6b3@0.25", "z-"), q.box((-0.34, -0.37, 0.75), (0.34, -0.35, 1.55), "steel#9a9d9b@0.25", "y+"), q.box((-0.2, -0.375, 1.0), (0.2, -0.37, 1.35), "paint#4a2c18@0!0.25", "y+"), q.beam((0.28, -0.4, 0.9), (0.28, -0.4, 1.35), 0.025, 0.025, DARK), q.text("105 C", (-0.12, -0.355, 1.62), 0.05, DARK, fit=0.3)), math.pi, build="metalSheet")
solid("soil.cores", -4.0, -4.2, G, 0.6, 2.2, 1.9, lambda q: R.rack(q, 2.2, 0.6, 1.9, 5, 3, lambda s_, w, d, room, k: [s_.tube((-w / 2 + 0.05 + 0.0, -d / 2 + 0.08 + j * 0.11, 0.05), (w / 2 - 0.05, -d / 2 + 0.08 + j * 0.11, 0.05), 0.045, ("lumber#a98b5f@0.3", "gravelRoof#6b5236@0.4", "paint#d6d2c4@0.2")[(j + k) % 3], 6) for j in range(5)]), -math.pi / 2, build="metalSheet"); b.poster(-3.2, -11.3, G, (-1, 0), ("TEXTURE",), ("SAND - SILT - CLAY", "FEEL IT FIRST")); R.board(prop(-7.6, -12.5, G, math.pi), 2.6, 1.1, 0.95, True, ("PH 7.8  LIME", "PROFILE 6 IS UPSIDE DOWN"), 5)
solid("soil.augers", -3.7, -9.8, G, 0.4, 1.4, 1.5, lambda q: ([q.beam((-0.55 + k * 0.27, 0.1, 0.0), (-0.55 + k * 0.27, 0.16, 1.45), 0.025, 0.025, STEEL, up=(0, 1, 0)) for k in range(5)], [q.tube((-0.55 + k * 0.27, 0.1, 0.0), (-0.55 + k * 0.27, 0.11, 0.3), 0.045, "steel#6b5142@0.6", 7) for k in range(5)], [q.beam((-0.68 + k * 0.27, 0.16, 1.45), (-0.42 + k * 0.27, 0.16, 1.45), 0.03, 0.03, WOOD) for k in range(5)], q.box((-0.7, 0.14, 1.1), (0.7, 0.2, 1.16), PINE)), -math.pi / 2)

# ---- Seed laboratory: the wall of jars, and germination cabinets that glow.
def jarwall(q, w=6.4):
    r = Dice(8); q.box((-w / 2, 0.18, 0.9), (w / 2, 0.21, 2.75), PINE, "y+")
    for k in range(6):
        z = 0.95 + k * 0.3; q.box((-w / 2, -0.0, z), (w / 2, 0.19, z + 0.025), PINE); u = -w / 2 + 0.12
        while u < w / 2 - 0.1: a = r(0.045, 0.07); (jar(q, u, 0.09, z + 0.025, r.pick(SEEDS), a, r(0.15, 0.22)) if r() < 0.92 else None); u += 2 * a + r(0.035, 0.07)
    [q.box((u - 0.02, 0, 0.9), (u + 0.02, 0.2, 2.78), PINE, "z-") for u in (-w / 2, 0, w / 2)]; q.text("SEED BANK", (0, 0.17, 2.86), 0.16, "paint#5d5344@0.1", 0.02, fit=1.8)
jarwall(prop(-7.4, 7.7, G)); solid("seed.under", -7.4, 7.55, G, 6.4, 0.65, 0.9, lambda q: (benchtop(q, 6.4, 0.65, seed=3), scope(q, -2.2, -0.05, 0.9, 0.2), scope(q, 1.4, -0.05, 0.9, -0.3), q.box((-0.4, -0.2, 0.9), (0.1, 0.1, 0.98), "steel#b3b6b3@0.2", "z-"), q.box((-0.32, -0.15, 0.98), (0.02, 0.05, 1.0), STEEL), R.papers(q, 0.7, -0.1, 0.9, 3, 9)))
def cabinet(q, k):
    q.box((-0.45, -0.32, 0.08), (0.45, 0.34, 2.0), "steel#c3c5bf@0.2", "z- y-"); [q.box((u0, -0.34, 0.08), (u1, -0.32, 2.0), "steel#c3c5bf@0.2", "z-") for u0, u1 in ((-0.45, -0.38), (0.38, 0.45))]; q.box((-0.38, -0.34, 1.78), (0.38, -0.3, 2.0), "steel#8d918c@0.2"); q.quad((-0.38, -0.33, 0.2), (0.38, -0.33, 0.2), (0.38, -0.33, 1.78), (-0.38, -0.33, 1.78), "glass#c9d6cd", (0, -1, 0)); q.quad((-0.38, 0.28, 0.2), (0.38, 0.28, 0.2), (0.38, 0.28, 1.78), (-0.38, 0.28, 1.78), "paint#e8efe0@0.05", (0, -1, 0))
    for i in range(5): z = 0.28 + i * 0.3; q.box((-0.38, -0.28, z), (0.38, 0.28, z + 0.02), STEEL); q.box((-0.36, -0.02, z + 0.26), (0.36, 0.02, z + 0.28), "paint#f6fff0@0!0.9"); F.tray(R.sub(q, -0.0, 0, z + 0.02), 0.7, 0.42, k * 7 + i, 0.05 + 0.03 * i)
    q.text(f"{18 + 4 * k} C", (0, -0.342, 1.89), 0.07, "paint#d9e6c0@0!0.5", fit=0.4)
for i in range(4): solid(f"seed.cab{i}", -10.6 + i * 1.0, -1.5, G, 0.9, 0.7, 2.0, lambda q, i=i: cabinet(q, i), math.pi, build="metalSheet")
lamp_light(-9.1, -0.6, 1.8, "lab", 260, 3.5, "#e9ffd8")
for i, y in enumerate((1.5, 4.0)): solid(f"seed.b{i}", -8.0, y, G, 4.2, 0.9, 0.9, lambda q, i=i: (benchtop(q, 4.2, 0.9, seed=i + 5), [F.tray(R.sub(q, -1.75 + k * 0.6, (0.18 if k % 2 else -0.15), 0.9), 0.54, 0.28, k + i * 8, 0.05 + 0.02 * k) for k in range(4)], [jar(q, 0.9 + k * 0.14, 0.25, 0.9, SEEDS[(k + i) % 7]) for k in range(6)], scope(q, 1.3, -0.15, 0.9, 0.2), R.papers(q, 0.75, -0.2, 0.9, 2, i + 21)))
[R.stool(prop(x, y, G), 0.66) for x, y in ((-9.4, 0.8), (-7.0, 0.75), (-8.3, 3.25), (-6.6, 4.85))]; solid("seed.drawers", -3.65, 3.1, G, 0.5, 2.4, 1.5, lambda q: (q.box((-1.2, -0.22, 0.0), (1.2, 0.25, 1.5), "planks#8a6642@0.15", "z-"), [q.box((-1.17 + c * 0.295, -0.235, 0.06 + k * 0.158), (-0.9 + c * 0.295, -0.22, 0.2 + k * 0.158), PINE) for c in range(8) for k in range(9)], [q.box((-1.06 + c * 0.295, -0.25, 0.115 + k * 0.158), (-1.01 + c * 0.295, -0.235, 0.145 + k * 0.158), BRASS) for c in range(8) for k in range(9)]), -math.pi / 2)

# ---- The office by the link.
R.office(h, "off.a", -9.4, 11.4, G, 0.0, 0, 6); R.office(h, "off.b", -5.7, 11.2, G, math.pi, 0, 9, cabinet=False); b.shelf("off.books", -11.4, 14.2, -8.6, 14.6, G, 2.0, 0, PINE, face=(0, -1), seed=17); R.flowerpot(prop(-3.7, 14.1, G), 0.2, 0.9, 8); b.poster(-3.2, 9.0, G, (-1, 0), ("FIELD DAY",), ("BARN AT 8", "BOOTS NOT SANDALS")); b.clock(-7.4, 8.1, G, (0, 1), 2.6)

# ---- Boot room, straight from the yard: benches, muddy boots, long basins.
def boots(q, x, y, tone, turn=0.0):
    p = R.sub(q, x, y, 0, turn)
    for s_ in (-0.07, 0.07): p.box((s_ - 0.045, -0.2, 0), (s_ + 0.045, 0.08, 0.09), tone, "z-"); p.tube((s_, 0.03, 0.08), (s_, 0.04, 0.4), 0.055, tone, 6, 0.07)
RUB = ("paint#39472f@0.5", "paint#2a2a2b@0.5", "paint#6b4a2c@0.5", "paint#5b5a3a@0.5")
solid("boot.lock", 5.9, 12.9, G, 3.2, 0.45, 1.85, lambda q: R.lockers(q, 10, 0.32, 0.45, 1.85, "paint#7d8a6a@0.4", 2, 3), -math.pi / 2, build="metalSheet"); solid("boot.bench", 2.4, 13.9, G, 4.2, 0.4, 0.45, lambda q: (q.box((-2.1, -0.2, 0.39), (2.1, 0.2, 0.45), PINE), [q.box((u - 0.03, -0.17, 0), (u + 0.03, 0.17, 0.39), DARK, "z- z+") for u in (-1.9, 0, 1.9)])); [boots(prop(0.6 + i * 0.42, 13.85, G), 0, 0, RUB[i % 4], 0.12 * ((i * 5) % 3 - 1)) for i in (0, 1, 2, 4, 5, 7, 8)]
R.coats(prop(2.4, 14.68, G), 4.2, 11, 6); solid("boot.wash", 2.9, 6.1, G, 3.4, 0.7, 0.85, lambda q: (F.trough(q, 3.4, 0.6, 0.75), [(q.tube((u, 0.3, 0.75), (u, 0.3, 1.15), 0.016, STEEL, 6), q.tube((u, 0.3, 1.15), (u, 0.08, 1.1), 0.016, STEEL, 6)) for u in (-1.2, -0.4, 0.4, 1.2)]), math.pi, build="metalSheet"); q = prop(4.6, 9.4, G); q.box((-0.8, -0.95, 0), (0.8, 0.95, 0.02), RUBBER, "z-"); b.poster(0.6, 5.7, G, (0, 1), ("WASH THEM",), ("THEN COME IN",)); solid("boot.cooler", 0.0, 6.6, G, 0.4, 0.4, 1.1, lambda q: (q.box((-0.18, -0.18, 0), (0.18, 0.18, 1.0), "steel#b3b6b3@0.2", "z-"), q.lathe([(0.12, 1.0), (0.14, 1.1), (0.14, 1.35), (0.0, 1.42)], "glass#9fbccb", sides=9)), -math.pi / 2)

# ---- Food laboratory: steel tables, milk cans, wheels of cheese.
SS_ = "steel#bfc3c0@0.15"
def steeltable(q, w, d=0.8): q.box((-w / 2, -d / 2, 0.86), (w / 2, d / 2, 0.9), SS_); R.legs(q, w, d, 0.86, 0.04, SS_); q.box((-w / 2 + 0.05, -d / 2 + 0.05, 0.25), (w / 2 - 0.05, d / 2 - 0.05, 0.28), SS_)
def can(q, x, y, z=0.0): q.lathe([(0.17, 0), (0.17, 0.42), (0.1, 0.52), (0.1, 0.6), (0.13, 0.62), (0.13, 0.66), (0, 0.68)], SS_, (x, y, z), 10)
def cheeses(s_, w, d, room, k): [s_.lathe([(0.17, 0), (0.18, 0.06), (0.17, 0.12), (0, 0.12)], ("paint#d3a54a@0.2", "paint#c98f3a@0.2", "paint#e0cfa0@0.2")[(j + k) % 3], (-w / 2 + 0.24 + j * 0.42, 0, 0), 10) for j in range(int(w / 0.42)) if (j * 5 + k * 3) % 7]
solid("food.t0", 3.2, 1.6, G, 3.6, 0.9, 0.9, lambda q: (steeltable(q, 3.6, 0.9), can(q, -1.2, 0.0, 0.28), can(q, -0.7, 0.05, 0.28), q.box((0.3, -0.25, 0.9), (0.95, 0.15, 0.94), "planks#b08a5c@0.2", "z-"), q.lathe([(0.17, 0), (0.18, 0.06), (0.17, 0.12), (0, 0.12)], "paint#d3a54a@0.2", (0.6, -0.05, 0.94), 10), q.lathe([(0.2, 0), (0.23, 0.2), (0.21, 0.2), (0.19, 0.02)], SS_, (-0.6, 0, 0.9), 10), R.papers(q, 1.4, -0.1, 0.9, 2, 4)), 0.0, build="metalSheet")
solid("food.t1", 3.2, -1.4, G, 3.6, 0.9, 0.9, lambda q: (steeltable(q, 3.6, 0.9), [q.lathe([(0.09, 0), (0.1, 0.14), (0.085, 0.14), (0.08, 0.02)], SS_, (-1.4 + k * 0.26, 0.12, 0.9), 8) for k in range(5)], q.box((0.6, -0.25, 0.9), (1.05, 0.2, 1.3), SS_, "z-"), q.tube((0.82, -0.02, 1.3), (0.82, -0.02, 1.55), 0.09, SS_, 8), q.tube((0.6, -0.02, 1.1), (0.42, -0.02, 1.1), 0.02, STEEL, 5), q.tube((0.42, -0.02, 1.1), (0.42, -0.02, 1.3), 0.02, STEEL, 5)), 0.0, build="metalSheet")
def vat(q): q.lathe([(0.55, 0.35), (0.6, 0.45), (0.6, 1.15), (0.56, 1.15), (0.54, 0.95)], SS_, sides=14); q.lathe([(0.0, 0.95), (0.55, 0.95)], "paint#ece6cf@0.05", sides=14); [q.tube((0.45 * math.cos(a), 0.45 * math.sin(a), 0), (0.5 * math.cos(a), 0.5 * math.sin(a), 0.4), 0.03, SS_, 5) for a in (0.8, 2.4, 3.9, 5.5)]; q.beam((-0.6, 0, 1.2), (0.6, 0, 1.2), 0.06, 0.05, SS_); q.tube((0, 0, 0.9), (0, 0, 1.45), 0.02, STEEL, 6); q.box((-0.12, -0.12, 1.25), (0.12, 0.12, 1.5), "paint#4f6a72@0.2"); q.tube((0, -0.55, 0.42), (0, -0.75, 0.42), 0.035, SS_, 6)
[solid(f"food.vat{i}", 1.2 + i * 1.6, 4.7, G, 1.2, 1.2, 1.5, vat, build="metalSheet") for i in range(3)]; solid("food.rack", 0.05, -2.6, G, 2.4, 0.5, 2.0, lambda q: R.rack(q, 2.4, 0.5, 2.0, 5, 3, cheeses, SS_, "planks#b08a5c@0.2"), math.pi / 2 + math.pi, build="metalSheet")
solid("food.fridge", 1.4, -4.5, G, 2.0, 0.75, 2.1, lambda q: (q.box((-1.0, -0.36, 0.1), (1.0, 0.36, 2.1), SS_, "z-"), [q.box((u - 0.48, -0.38, 0.15), (u + 0.48, -0.36, 2.0), "steel#cfd2cf@0.12", "y+") for u in (-0.5, 0.5)], [q.beam((u, -0.41, 0.9), (u, -0.41, 1.4), 0.03, 0.03, DARK) for u in (-0.08, 0.08)], q.text("NOT LUNCH", (-0.5, -0.382, 1.72), 0.08, "paint#7a2a24@0.1", fit=0.7)), math.pi, build="metalSheet"); solid("food.sink", 4.8, -4.6, G, 2.4, 0.65, 0.9, lambda q: (steeltable(q, 2.4, 0.65), sink(q, -0.5, 0, 0.9), sink(q, 0.4, 0, 0.9)), math.pi, build="metalSheet"); [can(prop(5.7, 4.2 - i * 0.42, G), 0, 0) for i in range(3)]

# ---- Two washrooms.
P("wc.m", (EX + 0.09, -8.0), (E - 0.4, -8.0), G, ZC, 0, [], thick=0.14, looks=Looks("tileFloor#c9cbbb@0.2", None, None, "paint#5d5344@0.15"))
for k, y in enumerate((-9.5, -6.5)):
    solid(f"wc.basin{k}", 1.4, y - 1.15 if k == 0 else y + 1.15, G, 1.8, 0.5, 0.85, lambda q: R.basin(q, 2, 0.9), math.pi if k == 0 else 0.0, build="metalSheet")
    for i in range(2): x = 4.2 + i * 1.15; back = -8.1 if k == 0 else -7.9; R.toilet(prop(x + 0.5, back - 0.5 if k == 0 else back + 0.5, G, 0.0 if k == 0 else math.pi)); P(f"wc.s{k}{i}", (x - 0.05, back), (x - 0.05, back - 1.4 if k == 0 else back + 1.4), G, G + 2.0, 0, [], thick=0.05, build="metalSheet", looks=Looks("paint#7f8c72@0.25"))
    plaque(b, EX - 0.1, y + 0.9, G, (-1, 0), "WOMEN" if k else "MEN")

# ---- Club room: saddles, ribbons, a stove nobody admits to.
def saddle(q):
    q.box((-0.06, -0.35, 0.0), (0.06, 0.35, 0.72), PINE, "z-"); q.beam((0, -0.4, 0.78), (0, 0.4, 0.78), 0.16, 0.14, PINE); lea = "canvas#6b3f24@0.3"; dark = "canvas#4a2b1a@0.3"
    for s_ in (-1, 1): q.face([(0, -0.3, 0.9), (0, 0.25, 0.92), (s_ * 0.24, 0.2, 0.72), (s_ * 0.24, -0.22, 0.72)], lea, (s_, 0, 0.8)); q.face([(s_ * 0.24, -0.22, 0.72), (s_ * 0.24, 0.2, 0.72), (s_ * 0.27, 0.12, 0.4), (s_ * 0.27, -0.12, 0.4)], dark, (s_, 0, 0.1)); q.beam((s_ * 0.28, 0, 0.42), (s_ * 0.28, 0.0, 0.2), 0.05, 0.02, dark, up=(0, 1, 0)); q.ring((s_ * 0.29, 0, 0.13), 0.07, 0.014, WOOD, (0, 1, 0), 8)
    q.tube((0, -0.28, 0.9), (0, -0.32, 1.05), 0.03, dark, 6); q.lathe([(0.055, 0), (0.06, 0.03), (0, 0.045)], lea, (0, -0.32, 1.04), 8); q.sheet([(-0.17, 0.24, 0.86), (0.17, 0.24, 0.86), (0.12, 0.33, 1.05), (-0.12, 0.33, 1.05)], lea, (0, -1, 0.3))
[solid(f"club.saddle{i}", 5.5, -12.2 - i * 0.95, G, 0.55, 0.85, 1.05, saddle, -math.pi / 2 + 0.05 * i) for i in range(5)]
def ribbons(m_at, n, seed):
    m, at = m_at; r = Dice(seed)
    for i in range(n):
        u, v = -n * 0.16 + i * 0.32, 1.95 + 0.14 * (i % 2); t = r.pick(("canvas#2f4a7a@0.1", "canvas#8a2f2c@0.1", "canvas#d8cfae@0.1", "canvas#7a5a2c@0.1")); f = tuple(a - c for a, c in zip(at(0, 0, 1), at(0, 0, 0))); m.face([at(u + 0.075 * math.cos(math.pi * j / 4), v + 0.075 * math.sin(math.pi * j / 4), 0.02) for j in range(8)], t, f); m.face([at(u + 0.035 * math.cos(math.pi * j / 3), v + 0.035 * math.sin(math.pi * j / 3), 0.024) for j in range(6)], BRASS, f)
        for s_ in (-1, 1): m.face([at(u + s_ * 0.01, v - 0.05, 0.014), at(u + s_ * 0.055, v - 0.05, 0.014), at(u + s_ * 0.08, v - 0.34, 0.014), at(u + s_ * 0.03, v - 0.38, 0.014)], t, f)
ribbons(flat(b, 3.0, -11.1, G, (0, -1)), 14, 5); ribbons(flat(b, 3.4, -23.9, G, (0, 1)), 9, 8)
solid("club.sofa", 2.6, -14.8, G, 2.0, 0.85, 0.85, lambda q: R.sofa(q, 2.0, "canvas#6d4a30@0.35"), 0.0); solid("club.sofa2", 0.5, -16.8, G, 2.0, 0.85, 0.85, lambda q: R.sofa(q, 2.0, "canvas#4c5a48@0.3"), math.pi / 2); R.low_table(prop(2.5, -16.6, G), 1.1, 0.7); q = prop(2.5, -16.6, G); R.mug(q, 0.2, 0.1, 0.4); R.mug(q, -0.3, -0.12, 0.4, "paint#7a2b2a@0.1"); R.papers(q, 0, -0.1, 0.4, 3, 12)
q = prop(2.6, -16.5, G); q.box((-1.7, -1.4, 0), (1.7, 1.4, 0.012), "carpet#7a3b2e@0.35", "z-"); q.box((-1.5, -1.2, 0.012), (1.5, 1.2, 0.016), "carpet#c0a46c@0.3", "z-"); q.box((-1.35, -1.05, 0.016), (1.35, 1.05, 0.02), "carpet#7a3b2e@0.35", "z-")
b.table(3.6, -21.6, G, 2.2, 0.95, 0.74, PINE); [b.chair(x, y, G, t, seat="canvas#5b4a3c@0.3") for x, y, t in ((2.9, -22.6, math.pi), (4.2, -22.5, math.pi - 0.2), (3.0, -20.6, 0.1), (4.4, -20.7, -0.1))]; q = prop(3.6, -21.6, G); R.papers(q, 0.3, 0, 0.74, 2, 5); [q.lathe([(0.07, 0), (0.02, 0.1), (0.02, 0.14), (0.09, 0.32)], BRASS, (-0.6 + 0.3 * i, 0.15, 0.74), 8) for i in range(2)]; q.sheet([(-0.8, -0.3, 0.745), (-0.2, -0.35, 0.745), (-0.25, 0.0, 0.745), (-0.75, 0.05, 0.745)], "canvas#8a2f2c@0.2", (0, 0, 1))
solid("club.counter", -0.1, -13.4, G, 1.9, 0.6, 0.9, lambda q: (benchtop(q, 1.9, 0.6, tone="planks#a5835c@0.2"), q.box((-0.7, -0.1, 0.9), (-0.4, 0.2, 1.25), DARK, "z-"), q.lathe([(0.07, 0), (0.08, 0.13), (0, 0.13)], "glass#5a4030", (-0.55, -0.15, 0.92), 8), q.box((0.2, -0.15, 0.9), (0.7, 0.2, 1.2), "steel#b9bcb6@0.2", "z-")), math.pi / 2); solid("club.lamp", 5.8, -17.6, G, 0.4, 0.4, 1.5, lambda q: (q.lathe([(0.16, 0), (0.02, 0.04), (0.02, 1.2)], BRASS, sides=8), q.lathe([(0.2, 1.15), (0.12, 1.45)], "canvas#e4cf9a@0!0.35", sides=9))); lamp_light(5.8, -17.6, 1.9, "work", 260, 4, "#ffc888")

# ---- Herbarium: steel cabinets in two rows and the presses.
def presscab(q, k): q.box((-0.5, -0.3, 0.05), (0.5, 0.3, 2.1), "paint#8c9482@0.3", "z-"); [q.box((s_ * 0.25 - 0.24, -0.315, 0.1), (s_ * 0.25 + 0.24, -0.3, 2.05), "paint#97a08c@0.3", "y+") for s_ in (-1, 1)]; [q.beam((s_ * 0.04, -0.33, 0.95), (s_ * 0.04, -0.33, 1.15), 0.02, 0.02, STEEL) for s_ in (-1, 1)]; q.box((-0.35, -0.32, 1.6), (-0.12, -0.315, 1.72), PAPER, "y+"); q.text(("ACANTH", "ASTER", "CACT", "CYPER", "FAB", "FAG", "LAMI", "MALV", "POA", "ROS")[k % 10], (-0.235, -0.3205, 1.66), 0.04, DARK, fit=0.19)
for i in range(4): solid(f"herb.a{i}", 5.95, -33.9 + i * 1.02, G, 1.0, 0.6, 2.1, lambda q, i=i: presscab(q, i), -math.pi / 2, build="metalSheet"); solid(f"herb.b{i}", 2.9, -33.9 + i * 1.02, G, 1.0, 0.6, 2.1, lambda q, i=i: presscab(q, i + 5), math.pi / 2, build="metalSheet")
def pressed(q, x, y, z, seed):
    r = Dice(seed); p = R.sub(q, x, y, z, r(-0.15, 0.15)); p.box((-0.15, -0.21, 0), (0.15, 0.21, 0.004), "paint#e6dfc8@0.15", "z-"); p.beam((-0.01, -0.16, 0.006), (0.02, 0.14, 0.006), 0.008, 0.003, "paint#6b6a3c@0.2")
    for i in range(6): s_ = 1 if i % 2 else -1; v = -0.1 + i * 0.045; p.face([(0.0, v, 0.007), (s_ * 0.05, v + 0.015, 0.007), (s_ * 0.1, v + 0.06, 0.007), (s_ * 0.04, v + 0.05, 0.007)], r.pick(("paint#6f7548@0.2", "paint#7d6b42@0.2")), (0, 0, 1))
solid("herb.table", 2.9, -26.6, G, 3.4, 1.1, 0.9, lambda q: (q.box((-1.7, -0.55, 0.84), (1.7, 0.55, 0.9), PINE), R.legs(q, 3.4, 1.1, 0.84, 0.07, WOOD), [pressed(q, -1.35 + i * 0.42, 0.18 * (1 if i % 2 else -1), 0.9, i + 3) for i in range(6)], q.box((1.05, -0.2, 0.9), (1.5, 0.25, 1.12), "planks#8a6642@0.2", "z-"), [q.box((1.03, v, 0.9), (1.52, v + 0.04, 1.135), "canvas#a88a52@0.3", "z-") for v in (-0.1, 0.12)], scope(q, 0.8, 0.1, 0.9, 0.4))); [R.stool(prop(x, -25.7, G), 0.66) for x in (2.0, 3.6)]; b.shelf("herb.books", -0.35, -33.4, 0.0, -30.6, G, 2.1, 0, PINE, face=(1, 0), seed=31); m, at = flat(b, 3.0, -24.1, G, (0, -1))
for i in range(5): u = -2.0 + i * 1.0; m.box(tuple(map(min, at(u - 0.3, 1.2, 0), at(u + 0.3, 2.0, 0.03))), tuple(map(max, at(u - 0.3, 1.2, 0), at(u + 0.3, 2.0, 0.03))), "paint#e3dcc4@0.12"); F.rosette(Prop(m, *at(u, 1.55, 0.035), 0.0, math.pi / 2), 0.28, 6, ("paint#6f7548@0.2", "paint#7d6b42@0.2", "paint#8a4a3c@0.2"), i + 40, 0.05, 0.4)

# ---- Lecture room, with the brands of the county burned into the wall.
ZH = 4.8
for x in (-10.6, -3.6, 3.4):
    for y in (-49.0, -45.0, -41.0, -37.6): tube(x, y, ZH, 2.4, "lecture", 0, 0.6, 820, 8.5)
m = b.on(0, -50, G)
def brandwall(x):
    r = Dice(77)
    for k in range(5):
        y0, y1 = -50.6 + k * 2.95, -50.6 + (k + 1) * 2.95; m = b.on(x + 0.5, (y0 + y1) / 2, G); [m.box((x, y0 + 0.02, G + 0.35 + j * 0.3), (x + 0.03, y1 - 0.02, G + 0.63 + j * 0.3), ("planks#8a6642@0.3", "planks#9a7450@0.3", "planks#7d5b3b@0.3")[(j + k) % 3], "x-") for j in range(5)]
        for i in range(4):
            y, z, t = y0 + 0.42 + i * 0.7, G + 0.8 + 0.62 * ((i + k) % 2), int(r(0, 6)); burn = "paint#2a1c14@0.3"; o = x + 0.036; f = (1, 0, 0); ln = lambda a, c: m.beam((o, y + a[0], z + a[1]), (o, y + c[0], z + c[1]), 0.03, 0.012, burn, up=f, caps=False)
            if t == 0: ln((-0.15, 0), (0.15, 0)), ln((0, -0.17), (0, 0.17)), ln((-0.15, -0.17), (0.15, -0.17))
            elif t == 1: ln((-0.15, -0.15), (0, 0.16)), ln((0, 0.16), (0.15, -0.15)), ln((-0.18, 0.2), (0.18, 0.2))
            elif t == 2: [ln((0.14 * math.cos(a), 0.14 * math.sin(a)), (0.14 * math.cos(a + 0.79), 0.14 * math.sin(a + 0.79))) for a in [0.785 * j for j in range(8)]], ln((-0.05, -0.05), (0.05, 0.05))
            elif t == 3: ln((-0.15, -0.16), (0.15, 0.16)), ln((-0.15, 0.16), (0.15, -0.16)), ln((-0.18, -0.2), (0.18, -0.2))
            elif t == 4: ln((-0.14, 0.14), (0.14, 0.14)), ln((0.14, 0.14), (0.14, -0.14)), ln((0.14, -0.14), (-0.14, -0.14)), ln((-0.14, -0.14), (-0.14, 0.14))
            else: ln((-0.16, 0.1), (0, -0.12)), ln((0, -0.12), (0.16, 0.1)), ln((0, -0.12), (0, 0.16))
brandwall(HW + 0.42)
b.tiled("lec.stage", [(-9.0, -50.6, 1.8, -47.8)], G + 0.35, 0.35, "woodFloor", 0, "planks#8a6642@0.2"); [b.on(-3.6, -47.0, G).box((x, -47.83, G), (x + 3.6, -47.8, G + 0.35), "planks#6b4b30@0.2", "y-") for x in (-9.0, -5.4, -1.8)]
R.board(prop(-3.6, -50.95, G + 0.35, math.pi), 5.6, 1.5, 0.85, True, ("GRASS FIRST - THEN CATTLE", "STOCKING RATE, ACRES / HEAD", "EXAM, GATES ARE GRADED"), 7); solid("lec.desk", -6.6, -48.7, G + 0.35, 1.0, 0.55, 1.15, lambda q: (q.box((-0.5, -0.27, 0), (0.5, 0.27, 1.05), WOOD, "z-"), q.face([(-0.52, -0.3, 1.08), (0.52, -0.3, 1.08), (0.52, 0.3, 1.2), (-0.52, 0.3, 1.2)], PINE, (0, -0.2, 1)), R.papers(q, 0, 0.02, 1.13, 1, 3)), math.pi)
b.table(-1.4, -48.9, G + 0.35, 2.0, 0.8, 0.76, PINE); q = prop(-1.4, -48.9, G + 0.35); q.lathe([(0.03, 0), (0.09, 0.14), (0.1, 0.3), (0.03, 0.42), (0, 0.44)], "fieldstone#d5ccb4@0.2", (0.5, 0, 0.76), 8); q.box((-0.7, -0.2, 0.76), (-0.2, 0.15, 0.98), BOX_ if (BOX_ := "lumber#ab8d63@0.25") else "", "z-")
def pew(q, w):
    q.box((-w / 2, -0.24, 0.4), (w / 2, 0.2, 0.45), PINE); q.box((-w / 2, 0.2, 0.55), (w / 2, 0.24, 0.92), PINE); q.box((-w / 2, 0.25, 0.68), (w / 2, 0.55, 0.71), "planks#8a6642@0.2"); [(q.box((u - 0.03, -0.2, 0), (u + 0.03, 0.24, 0.4), DARK, "z- z+"), q.box((u - 0.03, 0.2, 0.4), (u + 0.03, 0.26, 0.9), DARK, "z-")) for u in [-w / 2 + 0.2 + (w - 0.4) * i / 3 for i in range(4)]]; r = Dice(int(w * 100)); [R.papers(q, r(-w * 0.45, w * 0.45), 0.4, 0.71, 1, i) for i in range(1)]
for i in range(6):
    for k, (x, w) in enumerate(((-9.7, 5.4), (0.9, 7.4))): solid(f"lec.pew{i}{k}", x, -45.6 + i * 1.35, G, w, 0.5, 0.92, lambda q, w=w: pew(q, w), 0.0)
b.poster(6.9, -45, G, (-1, 0), ("JUDGING TEAM",), ("THURSDAY", "PAVILION")); extinguisher(b, 6.9, -38.6, G, (-1, 0)); exit_sign(b, -1.8, YS - 0.2, ZH, (1, 0)); b.clock(-6.0, YS - 0.1, G, (0, -1), 2.9, 0.2)

# ---- Corridor.
for y, words in ((-32.3, "PLANNING"), (-23.3, "104"), (-9.3, "SOILS 108"), (0.9, "SEED 110"), (9.9, "OFFICE")): plaque(b, WX + 0.1, y - 0.9, G, (1, 0), words)
for y, words in ((-31.3, "HERBARIUM"), (-20.7, "CLUB ROOM"), (-2.1, "FOOD 109"), (8.3, "BOOT ROOM")): plaque(b, EX - 0.1, y - 1.1 if y < 5 else y - 1.5, G, (-1, 0), words)
b.cork(WX + 0.1, -5.6, G, (1, 0), 2.6, 1.2, 21); b.cork(EX - 0.1, -27.0, G, (-1, 0), 2.2, 1.1, 22); extinguisher(b, WX + 0.1, 3.6, G, (1, 0)); exit_sign(b, -1.8, N0 - 0.5, ZC, (1, 0)); b.waste(-2.8, -11.0, G); b.waste(-0.8, 4.6, G)
for i, y in enumerate((-20.6, -21.5, -22.4)):  # framed pictures of prize leaves
    m, at = flat(b, WX + 0.1, y, G, (1, 0)); m.box(tuple(map(min, at(-0.3, 1.3, 0), at(0.3, 2.1, 0.03))), tuple(map(max, at(-0.3, 1.3, 0), at(0.3, 2.1, 0.03))), "planks#3a2a1e@0.1"); m.face([at(-0.25, 1.35, 0.034), at(0.25, 1.35, 0.034), at(0.25, 2.05, 0.034), at(-0.25, 2.05, 0.034)], "paint#e2dccb@0.1", (1, 0, 0)); F.rosette(Prop(m, *at(0, 1.66, 0.04), math.pi / 2, math.pi / 2), 0.22, 5, F.LEAF, i + 60, 0.04, 0.5)
