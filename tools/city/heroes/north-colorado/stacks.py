"""The rolling shelves and the four rooms round them. Every date, file and exhibit is made up."""
from base import *
import shell

GREYS, BLUEB, BUFF, INK, PAPERW, RED, GREEN = "paint#8b9296@0.25", "paint#41566b@0.2", "canvas#b9a37c@0.25", "paint#1f1c1a@0.1", "paint#ece7d8@0.08", "paint#9a3228@0.15", "paint#3f5f4a@0.2"
FILES = ("canvas#8d8674@0.25", "canvas#a3967a@0.25", "canvas#6f7b80@0.25", "canvas#7d6a52@0.25", "canvas#5f4a42@0.25")
def boxes(q, w, y, side, z0, hh, seed):
    """One shelf of archive boxes; `side` is the way they face."""
    r = Dice(seed); u = -w / 2 + 0.05; tone = r.pick(FILES); left = int(r(5, 14))
    while u < w / 2 - 0.17:
        left -= 1
        if left <= 0: tone = r.pick(FILES); left = int(r(5, 16)); u += r(0.0, 0.3) * (r() < 0.35); continue
        t = 0.125; z = hh * r(0.78, 0.86) if r() < 0.9 else hh * 0.6; f = y + side * 0.36; q.quad((u, f, z0), (u + t - 0.008, f, z0), (u + t - 0.008, f, z0 + z), (u, f, z0 + z), tone, (0, side, 0)); q.quad((u, f, z0 + z), (u + t - 0.008, f, z0 + z), (u + t - 0.008, f - side * 0.3, z0 + z), (u, f - side * 0.3, z0 + z), tone, (0, 0, 1)); q.quad((u + 0.025, f + side * 0.002, z0 + z * 0.55), (u + t - 0.033, f + side * 0.002, z0 + z * 0.55), (u + t - 0.033, f + side * 0.002, z0 + z * 0.85), (u + 0.025, f + side * 0.002, z0 + z * 0.85), PAPERW, (0, side, 0)); u += t
CL, CD, CH_ = 4.6, 0.8, 2.45
def carriage(q, front, back, wheel, label, seed, tone):
    q.box((-CL / 2, -CD / 2, 0.03), (CL / 2, CD / 2, 0.15), IRON); q.box((-CL / 2 + 0.02, -CD / 2 + 0.01, CH_ - 0.05), (CL / 2 - 0.02, CD / 2 - 0.01, CH_ - 0.01), GREYS); q.box((-CL / 2 + 0.02, -0.012, 0.15), (CL / 2 - 0.02, 0.012, CH_ - 0.02), GREYS)
    for s_ in (-1, 1): a, c = sorted((s_ * CL / 2, s_ * (CL / 2 - 0.03))); q.box((a, -CD / 2, 0.05), (c, CD / 2, CH_), tone, "z-")
    for side, show in ((-1, front), (1, back)):
        if not show: continue
        for k in range(6): z = 0.15 + 0.38 * k; q.box((-CL / 2 + 0.03, *sorted((0.012 * side, 0.39 * side))[:1], z), (CL / 2 - 0.03, sorted((0.012 * side, 0.39 * side))[1], z + 0.02), GREYS); boxes(q, CL - 0.06, 0, side, z + 0.02, 0.35, seed * 13 + k + (7 if side > 0 else 0))
        [q.box((u - 0.015, *sorted((0.36 * side, 0.395 * side))[:1], 0.15), (u + 0.015, sorted((0.36 * side, 0.395 * side))[1], CH_ - 0.04), GREYS) for u in (-CL / 6, CL / 6)]
    e = wheel * CL / 2  # the end that is turned: a wheel with three spokes, a card with the years
    c = (e + wheel * 0.07, 0, 1.12); q.tube((e, 0, 1.12), (e + wheel * 0.09, 0, 1.12), 0.045, IRON, 9); q.ring(c, 0.19, 0.016, IRON, (1, 0, 0), 16, 4)
    for k in range(3): a = seed * 1.3 + TAU * k / 3; p0 = (c[0], 0.19 * math.cos(a), 1.12 + 0.19 * math.sin(a)); q.tube(c, p0, 0.012, IRON, 5); q.tube(p0, (p0[0] + wheel * 0.09, p0[1], p0[2]), 0.02, INK, 7)
    for s_ in (-1, 1): R.sub(q, s_ * CL / 2, 0, 0, s_ * math.pi / 2).box((-0.2, -0.008, 1.62), (0.2, 0.0, 1.86), PAPERW); R.sub(q, s_ * CL / 2, 0, 0, s_ * math.pi / 2).text(label, (0, -0.01, 1.7), 0.085, INK, 0.001, fit=0.36)
BANKS = ((-11.3, 3, 1), (-5.4, 9, 1), (0.5, 5, 1)); STEP = 0.825; AISLE = 1.25; YS = Y0 + 0.08; TONES = (BLUEB, GREEN, "paint#7a4a3a@0.2")
def spot_(k, open_): return YS + STEP * (k + 0.5) + (AISLE if k >= open_ else 0)
for j, (x, open_, wh) in enumerate(BANKS):
    n = 12
    for k in range(n):
        y = spot_(k, open_); front, back = k in (0, open_), k in (n - 1, open_ - 1)
        if k == 0: front = False
        solid(f"roll.{j}.{k}", x, y, G, CL, CD, CH_, lambda q, j=j, k=k, front=front, back=back, wh=wh: carriage(q, front, back, wh, f"{1899 + 40 * j + 3 * k}-{str(1901 + 40 * j + 3 * k)[2:]}", j * 12 + k + 1, TONES[j]), 0.0, build="metalSheet")
    m = b.on(x, YS + STEP * open_ + 0.6, G); [m.box((x + o - 0.03, Y0, G), (x + o + 0.03, HY - 0.02, G + 0.012), STEEL, "z-") for o in (-1.7, 0, 1.7)]; ya = YS + STEP * open_ + AISLE / 2; tube(x, ya, C, 2.4, "stack", 0, 0.06, 620, 6)
XC = (-14.1, -8.35, -2.45, 3.6)  # the cross aisles
[tube(x, y, C, 2.4, "stack", 1, 0.06, 560, 6) for x in XC for y in (-5.6, 0.9)]
for x, words in ((XC[1], "TURN THE WHEEL"), (XC[2], "LOOK BEFORE YOU ROLL"), (XC[3], "ONE AISLE AT A TIME")): b.on(x, Y0 + 0.6, G).text(words, (x, Y0 + 0.006, G + 2.45), 0.13, BLUEB, 0.008, right=(-1, 0, 0), fit=1.15)
q = prop(XC[1], -6.9, G, 0.0)  # a kick stool where somebody left it
q.lathe([(0.2, 0), (0.17, 0.2), (0.17, 0.22), (0.13, 0.4), (0, 0.41)], RED, sides=12); extinguisher(b, HX, -1.6, G, (-1, 0))
[(lambda q: (q.box((-0.4, -0.22, 0.12), (0.4, 0.22, 0.15), STEEL), q.box((-0.4, -0.22, 0.6), (0.4, 0.22, 0.63), STEEL), [q.beam((u, v, 0.05), (u, v, 0.95), 0.025, 0.025, IRON, up=(1, 0, 0)) for u in (-0.4, 0.4) for v in (-0.2, 0.2)], [q.box((-0.36 + 0.13 * i, -0.16, 0.15 + 0.48 * k), (-0.245 + 0.13 * i, 0.16, 0.44 + 0.48 * k), FILES[(i + k) % 5], "z-") for i in range(5) for k in range(2) if (i + k) % 4]))(prop(*p, G, t)) for p, t in (((XC[3] + 0.1, -7.0), math.pi / 2), ((XC[0] - 0.1, 2.6), math.pi / 2))]

# ---- The front hall: counter, a wall of card drawers, four cases with things nobody claimed.
def drawers(q, nx=16, nz=9):
    w = nx * 0.2; q.box((-w / 2 - 0.05, -0.02, 0), (w / 2 + 0.05, 0.5, 0.45), OAKY, "z-"); q.box((-w / 2 - 0.05, 0.0, 0.45), (w / 2 + 0.05, 0.5, 0.5 + nz * 0.155), OAKY, "z-"); r = Dice(5)
    for i in range(nx):
        for k in range(nz):
            u, z = -w / 2 + 0.2 * i, 0.47 + 0.155 * k; o = 0.32 if (i, k) == (5, 4) else 0.012; q.box((u + 0.007, -o, z + 0.006), (u + 0.193, 0.0, z + 0.149), PINE, "y+"); q.quad((u + 0.055, -o - 0.002, z + 0.075), (u + 0.145, -o - 0.002, z + 0.075), (u + 0.145, -o - 0.002, z + 0.12), (u + 0.055, -o - 0.002, z + 0.12), PAPERW, (0, -1, 0)); q.box((u + 0.085, -o - 0.02, z + 0.035), (u + 0.115, -o, z + 0.05), BRASS, "y+")
solid("cards", 13.0, MY + 0.6, G, 3.3, 0.7, 1.9, drawers, math.pi, build="woodPost"); solid("counter", 6.6, 0.2, G, 3.0, 0.75, 1.05, lambda q: (q.box((-1.5, -0.3, 0), (1.5, 0.3, 1.0), BLUEB, "z-"), q.box((-1.55, -0.38, 1.0), (1.55, 0.38, 1.05), OAKY), R.papers(q, -0.8, 0, 1.05, 5, 3, 0.2, 0.28), q.lathe([(0.05, 1.05), (0.045, 1.09), (0, 1.11)], BRASS, (0.1, -0.1, 0), 9)), math.pi / 2, build="woodPost"); R.swivel(prop(5.4, 0.2, G, math.pi / 2)); b.shelf("hold", HX + 0.24, -1.6, HX + 0.6, -0.2, G, 1.9, 0, OAKY, face=(1, 0), seed=12)
def case(kind):
    def fill(q):
        q.box((-0.5, -0.32, 0), (0.5, 0.32, 0.85), OAKY, "z-"); q.quad((-0.46, -0.28, 0.852), (0.46, -0.28, 0.852), (0.46, 0.28, 0.852), (-0.46, 0.28, 0.852), "canvas#3a4a5c@0.15", (0, 0, 1)); [q.beam((u, v, 0.85), (u, v, 1.4), 0.02, 0.02, BRASS, up=(1, 0, 0)) for u in (-0.49, 0.49) for v in (-0.31, 0.31)]; [q.beam((-0.5, v, 1.4), (0.5, v, 1.4), 0.02, 0.02, BRASS) for v in (-0.31, 0.31)]; [q.beam((u, -0.31, 1.4), (u, 0.31, 1.4), 0.02, 0.02, BRASS) for u in (-0.49, 0.49)]; [q.quad((-0.49, v, 0.86), (0.49, v, 0.86), (0.49, v, 1.39), (-0.49, v, 1.39), GLASS, (0, v, 0)) for v in (-0.31, 0.31)]
        if kind == 0: q.lathe([(0.17, 0.86), (0.15, 0.9), (0.1, 1.02), (0.08, 1.12), (0, 1.16)], BRASS, sides=14); q.tube((0, 0, 1.16), (0, 0, 1.24), 0.02, BRASS, 6)
        if kind == 1: q.beam((-0.3, 0, 0.88), (0.12, 0, 0.88), 0.035, 0.015, BRASS); q.ring((0.2, 0, 0.88), 0.08, 0.016, BRASS, (0, 0, 1), 12, 4); q.box((-0.3, -0.09, 0.872), (-0.2, 0, 0.888), BRASS)
        if kind == 2: q.lathe([(0.24, 0.86), (0.24, 0.875), (0.12, 0.88), (0.1, 1.02), (0.08, 1.05), (0, 1.05)], INK, sides=14); q.lathe([(0.121, 0.885), (0.115, 0.92)], RED, sides=14)
        if kind == 3: q.lathe([(0.02, -0.17), (0.09, -0.11), (0.115, 0), (0.09, 0.11), (0.02, 0.17)], "canvas#8a4f2c@0.25", (0, 0, 0.98), 11); q.box((-0.06, -0.05, 0.86), (0.06, 0.05, 0.89), PINE)
        q.box((-0.18, -0.3, 0.86), (0.18, -0.22, 0.875), PAPERW); q.box((-0.4, -0.326, 0.6), (0.4, -0.32, 0.74), PAPERW); q.text(("A BELL WITHOUT A TOWER", "KEY TO A DOOR LOST IN 1931", "HAT. OWNER STILL ENROLLED", "BALL THAT NEVER CAME DOWN")[kind], (0, -0.328, 0.65), 0.045, INK, 0.001, fit=0.74)
    return fill
for i, (x, y, t) in enumerate(((10.2, 2.9, math.pi), (11.8, 2.9, math.pi), (13.4, 2.9, math.pi), (X1 - 0.45, -1.0, -math.pi / 2))): solid(f"case.{i}", x, 2.95 if i < 3 else y, G, 1.0, 0.64, 1.4, case(i), 0.0 if i < 3 else t, build="woodPost")
[globe(x, 0.9, C, 0.6, 0.18, "hall", 640, 7) for x in (6.6, 10.4, 14.0)]; b.clock(8.0, MY + 0.08, G, (0, 1), 2.8, 0.2); m = b.on(10.0, -1.2, G); m.text("NOTHING IS LOST. SOME OF IT IS MISFILED", (12.8, MY + 0.085, G + 2.72), 0.17, BLUEB, 0.01, right=(-1, 0, 0), fit=5.0)
# ---- Receiving: the loading door, pallets, a long bench, three readers for film.
def pallet(q, rows, seed): [q.box((-0.6, v - 0.05, 0), (0.6, v + 0.05, 0.1), PINE) for v in (-0.4, 0, 0.4)]; q.box((-0.6, -0.5, 0.1), (0.6, 0.5, 0.13), PINE); r = Dice(seed); [(q.box((-0.57 + 0.38 * i, -0.46 + 0.31 * j, 0.13 + 0.3 * k), (-0.2 + 0.38 * i, -0.17 + 0.31 * j, 0.42 + 0.3 * k), r.pick((BUFF, "canvas#a88a60@0.3", "canvas#c2ae88@0.25")), "z-"), q.quad((-0.5 + 0.38 * i, -0.463 + 0.31 * j, 0.24 + 0.3 * k), (-0.3 + 0.38 * i, -0.463 + 0.31 * j, 0.24 + 0.3 * k), (-0.3 + 0.38 * i, -0.463 + 0.31 * j, 0.34 + 0.3 * k), (-0.5 + 0.38 * i, -0.463 + 0.31 * j, 0.34 + 0.3 * k), PAPERW, (0, -1, 0)) if j == 0 else None) for i in range(3) for j in range(3) for k in range(rows) if k < rows - 1 or r() < 0.6]
for i, (x, y, n, t) in enumerate(((14.6, -7.1, 4, 0.05), (13.0, -7.2, 3, -0.06), (14.7, -2.75, 3, 1.6))): solid(f"pal.{i}", x, y, G, 1.2, 1.0, 0.13 + 0.3 * n, lambda q, n=n, i=i: pallet(q, n, i + 3), t)
def sorting(q): q.box((-1.8, -0.45, 0.84), (1.8, 0.45, 0.9), OAKY); R.legs(q, 3.6, 0.9, 0.84, 0.08, OAKY); r = Dice(6); [q.box((-1.7 + 0.42 * i, -0.2, 0.9), (-1.34 + 0.42 * i, 0.25, 0.9 + r(0.12, 0.3)), FILES[i % 5], "z-") for i in range(5)]; R.papers(q, 1.0, -0.1, 0.9, 9, 4, 0.22, 0.3); [q.box((-1.5 + 0.7 * i, -0.3, 0.12), (-0.95 + 0.7 * i, 0.3, 0.42), BUFF, "z-") for i in range(4)]
solid("sort", 9.6, -7.35, G, 3.6, 0.9, 1.2, sorting, math.pi); [R.stool(prop(x, -6.5, G), 0.6) for x in (8.6, 10.2)]
def reader(q): q.box((-0.5, -0.4, 0.72), (0.5, 0.4, 0.76), OAKY); R.legs(q, 1.0, 0.8, 0.72, 0.05, IRON); q.box((-0.36, -0.1, 0.76), (0.36, 0.38, 1.5), CREAM_, "z-"); q.quad((-0.3, -0.103, 0.98), (0.3, -0.103, 0.98), (0.3, -0.103, 1.44), (-0.3, -0.103, 1.44), "paint#cfe0e2@0!0.6", (0, -1, 0)); [q.quad((-0.25, -0.105, 1.36 - 0.05 * i), (-0.02 + 0.2 * (i % 3) / 2, -0.105, 1.36 - 0.05 * i), (-0.02 + 0.2 * (i % 3) / 2, -0.105, 1.38 - 0.05 * i), (-0.25, -0.105, 1.38 - 0.05 * i), "paint#5a6a6e@0", (0, -1, 0)) for i in range(7)]; [q.tube((u, -0.12, 0.86), (u, -0.1, 0.86), 0.07, INK, 10) for u in (-0.22, 0.22)]
for i, y in enumerate((-6.9, -5.6, -3.0)): solid(f"film.{i}", HX + 0.66, y, G, 1.0, 0.8, 1.5, reader, math.pi / 2, build="metalSheet"); R.swivel(prop(HX + 1.6, y, G, -math.pi / 2))
solid("film.cab", 7.2, MY - 0.38, G, 2.0, 0.55, 1.4, lambda q: (q.box((-1.0, -0.25, 0), (1.0, 0.25, 1.4), GREYS, "z-"), [(q.box((-0.98 + 0.5 * i, -0.262, 0.05 + 0.135 * k), (-0.5 + 0.5 * i, -0.25, 0.17 + 0.135 * k), CREAM_, "y+"), q.box((-0.8 + 0.5 * i, -0.28, 0.1 + 0.135 * k), (-0.68 + 0.5 * i, -0.262, 0.115 + 0.135 * k), IRON)) for i in range(4) for k in range(10)]), 0.0, build="metalSheet"); [tube(x, -4.9, C, 2.4, "work", 0, 0.06, 660, 8) for x in (6.4, 10.2, 14.0)]; extinguisher(b, X1, -7.4, G, (-1, 0)); b.cork(12.4, MY - 0.08, G, (0, -1), 1.6, 1.0, 13)
