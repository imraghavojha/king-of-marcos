"""Quartermaster's court. Local x across, +y through the store."""

from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "strip-kit"))
from kit import *

sys.path.insert(0, str(here))
import stores

g = Site(here)
D = g.add
violet = "paint#7846af"
neon = "paint#be72ff!0.29"
letters = "paint#fff4e7!0.11"
vinyl = "paint#7a3039"
walnut = "woodFloor#614533"
paper = "paint#e3cc98"
F = 0.26
H = 3.63
g.notes = [
    "The short northwest face and lane use the mission approach. The plan, signs, fixtures and stock are fictional. The survey gives a flat 7.09 m cap without a measured facade. The blade reaches 7.1 m and the freestanding sign rises higher.",
    "The two pairs of doors stand open against the jambs. Mission 03 can remove the leaves without removing the lintels. Mission 03 registers the hatch ladder at the foot below.",
]
for j, (l, r) in enumerate([(-9.5, -6), (-6, -3), (-3, 0), (0, 3.2), (3.2, 6.6), (6.6, 9.5)]):
    for u, v in [(-6.4, -3.2), (-3.2, 0), (0, 3.2), (3.2, 6.4)]:
        x, y = (u + v) / 2, (l + r) / 2
        slab = g.rect("quarry", x, y, F, v - u, r - l, 0.62, "tileFloor#b09374" if j < 3 else "tileFloor#975a43")
        # Quantized 1/1024 m panel centres can otherwise leave a seam under the aisle.
        slab["size"] = [v - u + 0.005, r - l + 0.005, 0.62]
        if j == 5 and u == 0:
            for a, b, c, d in [(0, 3.2, l, 7.3), (0, 3.2, 8.9, r), (0, 0.7, 7.3, 8.9), (2.3, 3.2, 7.3, 8.9)]:
                hatch = g.rect(
                    "hatch curb", (a + b) / 2, (c + d) / 2, H + 0.22, b - a, d - c, 0.22, roof, "roof", 1, "steelDeck"
                )
            for xx in [0.8, 2.2]:
                D(hatch, xx, 8.1, 3.99, 0.1, 1.6, 0.28, steel)
            D(hatch, 1.5, 8.92, 4.63, 1.6, 0.14, 1.58, steel)
            g.block("hatch ladder", 1.5, 8.83, F, 0.08, 0.08, 3.93, steel, "steelColumn")
            for xx in [1.16, 1.84]:
                D(hatch, xx, 8.75, 2.23, 0.055, 0.05, 4, steel)
            for n in range(13):
                D(hatch, 1.5, 8.73, 0.51 + n * 0.29, 0.7, 0.05, 0.04, steel)
            g.mark("Roof hatch foot", 1.5, 8.45, F)
        else:
            cap = g.rect("deck", x, y, H + 0.22, v - u, r - l, 0.22, roof, "roof", 1, "steelDeck")
            if j in [0, 2, 3, 4] and u in [-3.2, 0]:
                D(cap, x, y, H - 0.035, 1.27, 0.4, 0.07, black)
                D(cap, x, y, H - 0.08, 1.2, 0.34, 0.04, cool)
                if u == 0:
                    g.light(x - 0.8, y, H - 0.27, "ffdbb2" if j < 3 else "e7f8ff", 72 if j < 3 else 123, 5.8, 0.025, cap)
            if j == 4 and u in [-6.4, 3.2]:
                D(cap, x, y, 4.31, 2.3, 1.74, 0.91, steel, bevel=0.035)
                for i in range(9):
                    D(cap, x, y - 0.89, 3.99 + i * 0.075, 1.99, 0.05, 0.033, black)
                g.rod(cap, (x, y, 4.76), (x, y, 4.82), 0.69, black, 20)


def facade(A, B, style, n, **kwargs):
    p = g.bay(n, A, B, F, H - F, cream, style, top=2.79, **kwargs)
    x, y, _ = p.location
    a = p.rotation_euler.z
    w = math.dist(A, B)
    for h, d, t, m in [(3.34, 0.31, 0.35, navy), (3.18, 0.37, 0.05, neon), (3.6, 0.34, 0.06, steel)]:
        D(p, x, y, h, w, d, t, m, a)
    if style == "window":
        for offset in [-0.11, 0.11]:
            D(p, x - sin(a) * offset, y + cos(a) * offset, 2.44, w - 0.36, 0.075, 0.073, black, a)
        for side in [-1, 1]:
            u = (w / 2 - 0.19) * side
            D(p, x + cos(a) * u, y + sin(a) * u, 1.78, 0.115, 0.39, 2.55, black, a)
        D(p, x, y, 0.74, w - 0.23, 0.44, 0.085, stone, a, 0.017)
    if style != "door":
        D(p, x, y, 0.45, w, 0.31, 0.37, "ledgestone#806c5c", a)
    parapet = g.wall("parapet", A, B, H, H + 1.04, "studStucco", cream, stone, 0.23, 1, kind="parapet")
    D(parapet, x, y, 4.7, w, 0.34, 0.08, black, a)
    return p


for q in [-1, 1]:
    for i, (u, v) in enumerate([(-6.4, -3.8), (-3.8, -1.55), (-1.55, 1.55), (1.55, 4.1), (4.1, 6.4)]):
        door = i == 2
        x = (u + v) / 2
        y = q * 9.48
        n = "Storefront" if q < 0 else "Loading door"
        p = facade(
            (u if q > 0 else v, y),
            (v if q > 0 else u, y),
            "door" if door else ("window" if q < 0 else ""),
            n if door else "store bay",
        )
        if door:
            leaves = []
            for sign in [-1, 1]:
                doorpanel = g.block(
                    n + " leaf",
                    sign * 1.04,
                    y + 0.54 * q,
                    F,
                    0.07,
                    1.06,
                    2.75,
                    black,
                    "metalDoor",
                    "door",
                    supports=p.name,
                )
                leaves.append(doorpanel.name)
                D(doorpanel, 1.04 * sign, y + q * 0.54, 1.62, 0.08, 0.98, 2.47, steel if q > 0 else "glass#809ba3")
                D(doorpanel, 0.95 * sign, y + 0.74 * q, 1.4, 0.06, 0.61, 0.05, steel)
            slot = 72 if q < 0 else 44
            g.slots.update({slot: leaves[0], slot + 1: leaves[1]})
            g.groups[n] = leaves
            D(p, 0, y + q * 0.76, 3.21, 4.35, 1.73, 0.2, navy, bevel=0.035)
            D(p, 0, y + q * 1.64, 3.2, 4.27, 0.04, 0.11, neon)
            g.light(0, y + q, 2.98, "bb74ff", 243, 9, 0.06, p)
            if q < 0:
                blade = g.block("blade", 0, -9.49, H, 4.36, 0.58, 3.39, violet, "studStucco", "wall", 1)
                D(blade, 0, -9.52, 7.06, 4.52, 0.74, 0.1, black)
                g.light(0, -10.46, 4, "b954ff", 182, 7, 0.07, blade)
                g.label(blade, g.info["name"], 0, -9.83, 4.46, 3.97, 0.54, letters)
                stores.emblem(g, blade)
        if q > 0 and i != 2:
            for z in range(9):
                D(p, x, y + 0.16, 1.97 + z * 0.09, 1.54, 0.1, 0.052, steel)
    for i, (l, r) in enumerate([(-9.48, -6.4), (-6.4, -3.2), (-3.2, 0.35), (0.35, 2.15), (2.15, 5.25), (5.25, 9.48)]):
        x = q * 6.37
        style = "window" if i < 2 or (q < 0 and i == 2) else ""
        if q < 0 and i == 4:
            style = "pass"
        if q > 0 and i == 2:
            style = "door"
        p = facade(
            (x, r if q > 0 else l),
            (x, l if q > 0 else r),
            style,
            "Side entrance" if style == "door" else "side",
            sill=0.32,
        )
        if style == "pass":
            g.mark("Drive-up window", x, 3.7, 0.58)
            D(p, -6.65, 3.7, 0.55, 0.69, 2.72, 0.08, steel)
            D(p, -6.99, 3.7, 3.42, 1.35, 3.45, 0.16, navy)
            for i in range(19):
                v = 2.32 + i * 0.15
                D(p, -6.58 + 0.042 * sin(i * 1.5), v, 2.8, 0.055, 0.165, 1.2 + 0.16 * cos(i / 3), "canvas#86303a")
            D(p, -6.68, 3.7, 2.84, 0.06, 0.14, 0.96, paper)
            D(p, -6.68, 3.7, 2.99, 0.06, 0.69, 0.15, paper)
            g.light(-7, 3.65, 2.5, "ffae65", 83, 5, 0.08, p)


# Court and vinyl booths
def prop(n, x, y, w, d, t, m, b="woodPost", z=F, **kw):
    return g.block(n, x, y, z, w, d, t, m, b, "partition", inside=1, **kw)


for i in range(4):
    y = -7.09 + 1.3 * i
    p = prop("banquet pedestal", -1.55, y, 0.43, 0.62, 0.73, black)
    D(p, -1.55, y, 1.03, 1.36, 1.292, 0.09, oak, bevel=0.03)
    D(p, -1.55, y, 0.95, 1.3, 1.27, 0.07, brass)
    for side in [-1, 1]:
        x = -1.55 + side * 0.93
        if side == 1 and i in [1, 2]:
            continue
        seat = prop("booth", x, y, 0.53, 1.24, 0.43, walnut)
        D(seat, x, y, 0.74, 0.56, 1.23, 0.15, vinyl, bevel=0.057)
        D(seat, x + side * 0.23, y, 1.02, 0.13, 1.24, 0.65, vinyl, bevel=0.045)
        D(seat, x + side * 0.169, y, 1.298, 0.012, 1.174, 0.014, "paint#d29863")
        D(seat, x - side * 0.276, y, 0.768, 0.012, 1.146, 0.014, "paint#d29863")
        for k in range(5):
            D(seat, x + side * 0.167, y + (k - 2) * 0.23, 1.04, 0.014, 0.01, 0.408, "paint#50252c")
            D(
                seat,
                x - side * 0.28,
                y + 0.32 * sin(k * 7 + i),
                0.741 + 0.014 * cos(k),
                0.012,
                0.069,
                0.013,
                "paint#a05241",
            )
    for j in range(2):
        x = -1.87 + j * 0.64 + 0.057 * sin(i * 3 + j * 9)
        g.rod(p, (x, y - 0.29, 1.08), (x, y - 0.29, 1.112), 0.152, paper, 14)
        g.rod(p, (x, y - 0.29, 1.11), (x, y - 0.29, 1.16), 0.118, "paint#b6793b", 14, 0.112)
        g.rod(p, (x, y - 0.29, 1.16), (x, y - 0.29, 1.19), 0.112, "paint#d6964b", 14, 0.066)
        D(p, x + 0.206, y - 0.29, 1.094, 0.067, 0.24, 0.017, steel, 0.23)
    g.rod(p, (-1.56, y + 0.19, 1.075), (-1.56, y + 0.19, 1.24), 0.051, violet, 10, 0.071)
    g.rod(p, (-1.56, y + 0.19, 1.24), (-1.56, y + 0.19, 1.38), 0.036, paper)
    g.rod(p, (-1.56, y + 0.19, 1.38), (-1.54, y + 0.19, 1.48), 0.029, "paint#ff9f43!0.8", 6, 0.001)
    g.light(-1.56, y + 0.19, 1.5, "ff922e", 1.7, 2, 0.44, p, False)
    if i == 2:
        D(p, -1.32, y + 0.37, 1.11, 0.72, 0.41, 0.068, walnut, 0.18)
        for s in [-1, 1]:
            D(p, -1.32 + s * 0.17, y + 0.37 + s * 0.03, 1.15, 0.33, 0.37, 0.017, paper, 0.18)
throne = prop("high seat", -1.54, -2.14, 1.23, 0.81, 0.5, walnut)
D(throne, -1.54, -2.15, 0.83, 1.3, 0.8, 0.16, vinyl, bevel=0.055)
D(throne, -1.54, -1.79, 1.61, 1.25, 0.21, 2.1, vinyl, bevel=0.07)
for i in range(-4, 5):
    x = -1.54 + 0.15 * i
    D(throne, x, -1.92, 2.41, 0.11, 0.055, 0.89 - 0.11 * abs(i), brass, bevel=0.02)
for s in [-1, 1]:
    D(throne, -1.54 + 0.59 * s, -2.15, 1.04, 0.14, 0.9, 0.51, oak, bevel=0.034)
for y in [-7.7, -5.2, -2.7]:
    p = prop("window table", -5.42, y, 0.2, 0.22, 0.75, steel)
    D(p, -5.42, y, 1.04, 1.26, 1.02, 0.08, oak, bevel=0.03)
    for s in [-1, 1]:
        seat = prop("window bench", -5.44, y + 0.9 * s, 1.33, 0.54, 0.44, walnut)
        D(seat, -5.44, y + 0.95 * s, 0.75, 1.34, 0.56, 0.15, vinyl, bevel=0.04)
        D(seat, -5.44, y + 1.16 * s, 1.03, 1.34, 0.13, 0.82, vinyl, bevel=0.04)


# Restrooms face the clear aisle. Office and cold storage have independent openings.
def room(n, x0, y0, x1, y1, facing, m="paint#ded3bc@0.02"):
    for i, (a, b) in enumerate([((x0, y1), (x1, y1)), ((x1, y1), (x1, y0)), ((x1, y0), (x0, y0)), ((x0, y0), (x0, y1))]):
        if abs(a[0]) > 6.18 and a[0] == b[0] or abs(a[1]) > 9.26 and a[1] == b[1]:
            continue
        p = g.bay(
            n if i == facing else n + " divider",
            a,
            b,
            F,
            H - F,
            m,
            "door" if i == facing else "",
            width=1.73,
            top=2.39,
            b="drywall",
            th=0.13,
            back=m,
        )
        p["inside"] = 1
        p["panel"] = "partition"
    g.mark(n + " room", (x0 + x1) / 2, (y0 + y1) / 2, F)


for i in range(2):
    y = -8.87 + i * 2.69
    room("Lavatory " + str(i + 1), 3.44, y, 6.23, y + 2.65, 3, tile)
    p = prop("cistern", 5.93, y + 0.6, 0.37, 0.52, 0.88, white)
    g.rod(p, (5.5, y + 0.59, F), (5.5, y + 0.59, 0.69), 0.14, white, 12, 0.3)
    D(p, 5.67, y + 2.22, 1.08, 1.04, 0.54, 0.15, white, bevel=0.045)
    D(p, 5.73, y + 2.55, 1.81, 0.91, 0.04, 0.95, steel)
room("Office", 3.33, 6.69, 6.23, 9.34, 2)
p = prop("desk", 5.76, 8.15, 0.64, 1.86, 0.76, oak)
D(p, 5.67, 8.11, 1.31, 0.14, 0.7, 0.47, black)
D(p, 5.58, 8.11, 1.31, 0.02, 0.63, 0.4, "paint#689899!0.015")
for i, n in enumerate(["Walk-in cooler", "Freezer"]):
    x = -6.26 + 2.64 * i
    room(n, x, 6.58, x + 2.61, 9.34, 2, steel)
    p = prop("cold rack", x + 1.32, 8.98, 2.21, 0.49, 0.21, steel)
    for j in range(4):
        D(p, x + 1.32, 8.98, 0.56 + 0.5 * j, 2.2, 0.53, 0.06, steel)
        for k in range(4):
            D(p, x + 0.55 + k * 0.51, 8.98, 0.78 + 0.5 * j, 0.48, 0.4, 0.35, paper if i else white, bevel=0.016)
# L counter, pass and suspended tally boards
for x, w in [(-4.06, 4.38), (3.1, 2.5)]:
    p = prop("counter", x, 0.59, w, 0.8, 1, walnut, "studSiding")
    D(p, x, 0.56, 1.3, w + 0.09, 1, 0.095, "granite#524853", bevel=0.03)
    for k in range(int(w / 0.108)):
        D(p, x - w / 2 + 0.067 + k * 0.108, 0.181, 0.85, 0.055, 0.046, 0.81, oak)
    D(p, x, 0.166, 0.53, w, 0.04, 0.1, brass)
    D(p, x, 0.12, 1.17, w, 0.04, 0.047, neon)
    for j in [-0.48, 0.48]:
        D(p, x + j, 0.52, 1.54, 0.44, 0.19, 0.38, black, bevel=0.024)
        D(p, x + j, 0.41, 1.57, 0.39, 0.04, 0.23, "paint#8bc6ce!0.026")
    for j in range(2):
        X = x + (j - 0.5) * w / 2
        board = prop("rations", X, 0.63, w / 2 - 0.04, 0.14, 0.91, black, "metalSheet", z=2.51, supports=p.name)
        chalk = j == 0
        D(board, X, 0.54, 2.97, w / 2 - 0.12, 0.04, 0.82, "paint#314441" if chalk else "paint#ebd6a6!0.008")
        for t in range(3):
            D(board, X, 0.517, 2.597 + t * 0.249, w / 2 - 0.146, 0.01, 0.009, brass)
        for t in [-1, 1]:
            D(board, X + t * (w / 4 - 0.055), 0.501, 2.97, 0.031, 0.059, 0.841, oak)
        D(board, X, 0.49, 3.404, w / 2 - 0.09, 0.105, 0.041, warm)
        g.light(X, 0.272, 3.16, "ffdeaf", 23, 2.4, 0, board)
        for t in range(3):
            for r in range(2 + j):
                for k in range(4):
                    u = X - w * 0.19 + 0.32 * r + 0.056 * k
                    v = 2.72 + t * 0.25
                    g.rod(
                        board,
                        (u, 0.506, v - 0.074 + 0.01 * sin(t + k)),
                        (u + 0.019 * cos(t + r + k), 0.506, v + 0.087 + 0.013 * cos(k)),
                        0.011,
                        paper if chalk else vinyl,
                        5,
                    )
                g.rod(board, (u - 0.21, 0.49, v - 0.07), (u + 0.05, 0.49, v + 0.07), 0.012, paper if chalk else vinyl, 5)
        for s in [-1, 1]:
            D(board, X + s * w * 0.17, 0.61, 3.46, 0.035, 0.035, 0.33, steel)
prop("return", -5.83, 1.56, 0.81, 1.18, 1.04, steel)
for i, (x, y, col) in enumerate([(-3.61, -1.27, paper), (5.72, 1.13, "paint#80854c"), (5.74, 2.46, "paint#cb7141")]):
    p = prop("stock " + str(i), x, y, 1.08, 1.01, 0.16, wood)
    for j in range(5 if i == 0 else 4):
        for k in [-1, 1]:
            u = x + 0.27 * k
            h = 0.64 + j * 0.438
            D(p, u, y, h, 0.525, 0.97, 0.426, col, bevel=0.014)
            D(p, u, y - 0.49, h, 0.28, 0.022, 0.17, white)
            for r in range(5):
                D(p, u - 0.09 + r * 0.04, y - 0.503, h, 0.012, 0.01, 0.09, black)
    for s in [-1, 1]:
        D(p, x + s * 0.32, y - 0.51, 1.46, 0.066, 0.055, 2.11, vinyl)
    if i == 0:
        g.groups["Cases"] = [p.name, "high seat", "banquet pedestal.003", "booth.005"]
# Stainless cook line, hood and pass. A separate, destructible rack carries the weight.
for i in range(3):
    y = 2.12 + i * 1.59
    p = prop("prep line", -3.5, y, 0.93, 1.54, 0.9, steel, "metalSheet")

    # Brushed steel appliance skins face +X. The controller removes them with the owner.
    def front(x, y, z, w, h):
        g.metal.append((p.name, g.xyz(x, y, z), g.info["yaw"] + pi / 2, w, h))

    front(-2.771, y, 3.152, 1.48, 0.616)
    front(-3.777, y, 1.72, 1.416, 0.488)
    D(p, -3.5, y, 1.21, 1, 1.58, 0.08, steel, bevel=0.025)
    for j in range(4):
        pull = 0.03 if i == 1 and j == 2 else 0.002
        D(p, -3.012 + pull, y, 0.44 + 0.19 * j, 0.05 + pull, 1.42, 0.17, steel, bevel=0.013)
        front(-2.982 + pull * 1.5, y, 0.44 + 0.19 * j, 1.383, 0.14)
        D(p, -2.964 + pull * 1.5, y, 0.47 + 0.19 * j, 0.05, 0.86, 0.031, black, bevel=0.012)
    for j in range(3):
        D(p, -3.51, y - 0.47 + j * 0.47, 1.29, 0.71, 0.4, 0.08, black, bevel=0.02)
        for t in range(5):
            D(p, -3.75 + 0.12 * t, y - 0.47 + j * 0.47, 1.35, 0.04, 0.4, 0.032, steel)
    D(p, -3.48, y, 3.15, 1.41, 1.58, 0.74, steel, bevel=0.05)
    for j in range(10):
        D(p, -3.48, y - 0.72 + j * 0.156, 2.77, 1.22, 0.067, 0.04, black)
    D(p, -2.86, y, 2.74, 0.09, 1.49, 0.04, warm)
p = prop("wash station", 5.75, 4.48, 0.92, 2.44, 0.98, steel, "metalSheet")
for i in [-1, 1]:
    D(p, 5.73, 4.48 + 0.56 * i, 1.26, 0.79, 1.02, 0.066, black, bevel=0.032)
    g.rod(p, (6.1, 4.48 + 0.55 * i, 1.27), (6.1, 4.48 + 0.55 * i, 1.76), 0.036, steel)
    D(p, 5.91, 4.48 + 0.55 * i, 1.75, 0.42, 0.05, 0.05, steel)
rack = prop("hoard", 0.95, 5.25, 4.51, 1.48, 0.13, steel, "steelDeck", 2.73, supports=p.name)
for i in range(7):
    for j in [-1, 1]:
        D(rack, -0.96 + 0.63 * i, 5.25 + j * 0.34, 3.11, 0.6, 0.62, 0.48, paper if i % 2 else wood, bevel=0.02)
for i in [-1, 1]:
    for j in [-1, 1]:
        D(rack, 0.95 + i * 2.15, 5.25 + j * 0.68, 3.18, 0.04, 0.04, 0.9, black)
g.rod(rack, (-1.26, 5.83, 2.79), (-2, 6, 2.17), 0.047, brass)
for i in range(22):
    g.rod(rack, (4, 6.3, 1.36 + 0.095 * i), (4 + 0.037 * (-1) ** i, 6.3, 1.46 + 0.095 * i), 0.028, brass, 6)
D(rack, 4, 6.3, 1.35, 0.3, 0.08, 0.06, red)
g.groups["Overhead rack"] = [rack.name]
for n, x, y in [
    ("Dining aisle", 0, -4.8),
    ("Booth throne", -1.55, -2.14),
    ("Ledger", -1.35, -4.12),
    ("Porter", 4.6, -1.5),
    ("Stack", -3.5, -1.4),
    ("Service pass", 0, 2),
    ("Prep", 1, 5),
    ("Chain", 4, 6.3),
    ("Latch", -2, 6),
]:
    g.mark(n, x, y, F)
# Paved loop, curb noses and parking stripes
for u, v, l, r in [(-16, 16, -21, -9.5), (-16, -6.4, -9.5, 9.5), (6.4, 16, -9.5, 9.5), (-16, 16, 9.5, 15)]:
    for a, b in span(u, v, 5):
        for c, d in span(l, r, 5):
            slab = g.rect(
                "lot", (a + b) / 2, (c + d) / 2, 0.17 if d <= -9 else 0.13, b - a, d - c, 0.41, "concreteWorn#646365"
            )
for i in range(8):
    x = -10.85 + 3.12 * i
    D(slab, x, -17.77, 0.185, 0.102, 5.44, 0.025, white)
    if i != 3:
        D(slab, x + 1.56, -15.76, 0.24, 1.71, 0.19, 0.14, stone, bevel=0.046)
for s in [-1, 1]:
    walk = g.rect("sidewalk", s * 7.12, 0, 0.265, 1.44, 19, 0.47, stone)
    for j in range(9):
        D(walk, s * 7.12, -8 + j * 2, 0.27, 1.41, 0.027, 0.012, black)
    for y in [-8, 7]:
        p = g.block("bollard", s * 7.53, y, 0.22, 0.15, 0.15, 0.91, brass, "steelColumn")
        D(p, s * 7.53, y, 1, 0.17, 0.17, 0.1, black)
g.rect("loading apron", 0, 10.32, F, 4.1, 1.69, 0.48, stone)
g.rect("front apron", 0, -10.35, F, 15.65, 1.7, 0.45, stone)
p = g.sign(-12.9, -18, g.info["name"], letters, 10.1, 0, violet, "b163ff")
D(p, -12.9, -18, 8.36, 4.35, 0.52, 0.69, neon)
g.label(p, "DRIVE THRO", -12.9, -18.3, 8.36, 3.94, 0.44, black)
for x in [-14.9, 14.9]:
    p = g.block("street light", x, -12, 0, 0.18, 0.18, 7.21, steel, "steelColumn")
    D(p, x, -12.61, 7.2, 0.28, 1.4, 0.17, steel)
    D(p, x, -13.08, 7.08, 0.44, 0.85, 0.09, cool)
    g.light(x, -13, 6.96, "ffe3c1", 1150, 18, 0, p)
p = g.block("order speaker", -11.61, 9.16, 0.11, 0.85, 0.53, 1.58, navy, "metalSheet")
D(p, -11.6, 9.16, 2.1, 2.12, 0.35, 1.69, violet)
for i in range(3):
    D(p, -12.27 + 0.67 * i, 9.355, 2.11, 0.58, 0.05, 1.47, letters)
    for j in range(6):
        D(p, -12.27 + 0.67 * i, 9.394, 1.62 + 0.18 * j, 0.47, 0.022, 0.058, walnut)
g.route((0.6, -2.78, F), (2.88, -2.78, F), (2.88, -4.85, F), (4.64, -4.85, F))
g.route((0.6, -2.78, F), (2.88, -2.78, F), (2.88, -7.56, F), (4.64, -7.56, F))
g.route((0.8, 5.69, F), (4.62, 5.69, F), (4.62, 8.12, F))
g.route((-0.15, 5.71, F), (-2.29, 5.71, F), (-2.29, 7.78, F))
g.route((-4.92, 3.61, F), (-4.92, 7.78, F))
g.route((0, -21, 0.17), (0, -9.5, F), (0, -4.8, F), (0, 2, F), (0, 5, F), (0, 10, 0.13))
g.route((9, -1.42, 0.19), (4.6, -1.42, F), (1.05, -1.42, F), (1.05, 5, F), (4, 6.2, F))
g.far = [
    ((-6.4, -9.5, 0), (6.4, 9.5, 4.7), cream),
    ((-2.18, -9.8, 3.6), (2.18, -9, 7.1), violet),
    ((-13.12, -18.2, 0), (-12.68, -17.8, 10), white),
    ((-15.7, -18.3, 9), (-10.1, -17.7, 11.2), violet),
]
sys.path.insert(0, str(here.parent / "strip-gate"))
from toll import gate

gate(g)
# Missions 02 and 03 address these numeric ids in the packed tile.
g.slots.update({174: "prep line.002", 249: "Walk-in cooler", 75: "hoard", 224: "stock 0"})
g.groups["Cooler release"] = ["prep line.002", "Walk-in cooler"]
stores.dress(g)
from lot import garden

for q in [-1, 1]:
    garden(g, slab, q * 13.64, -19.66, 0.21)
    for k in range(4):
        D(slab, q * 15.71, -17.8 + k * 3.82, 0.173, 0.25, 3.79, 0.209, stone, bevel=0.043)
for k in range(4):
    v = 8.73 - k * 4.64
    D(slab, -10.25, v, 0.139, 0.142, 1.33, 0.016, white)
    for q in [-1, 1]:
        D(slab, -10.25 + q * 0.253, v - 0.424, 0.142, 0.127, 0.72, 0.016, white, -q * 0.81)

g.save()
