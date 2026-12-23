"""Commercial paving, planting, food-order lanes and c26068 wash bays."""

from refine import *


def garden(g, p, x, y, z, palm=False):
    D = g.add
    # Radiused concrete ends and a recessed mulch bed.
    D(p, x, y, z, 2.41, 1.83, 0.204, stone, bevel=0.074)
    D(p, x, y, z + 0.116, 2.41, 1.53, 0.071, "woodFloor#523b2e")
    for q in [-1, 1]:
        g.rod(p, (x + q * 1.16, y, z - 0.125), (x + q * 1.16, y, z + 0.103), 0.916, stone, 18)
        g.rod(p, (x + q * 1.16, y, z + 0.104), (x + q * 1.16, y, z + 0.148), 0.756, "woodFloor#573d2d", 18)
    rng = random.Random(int(x * 123 + y))
    # Tufts have broad, arched outer leaves and narrow upright centre shoots.
    for i in range(18):
        u = x + rng.uniform(-1.29, 1.29)
        v = y + rng.uniform(-0.534, 0.534)
        vs = []
        fs = []
        for j in range(15):
            angle = j * 2.39996 + rng.random() * 0.7
            length = rng.uniform(0.25, 0.828)
            radius = rng.uniform(0.16, 0.465)
            width = rng.uniform(0.015, 0.041)
            first = len(vs)
            for k in range(4):
                t = k / 3
                for q in [-1, 1]:
                    r = radius * t**1.27
                    w = width * (1 - 0.938 * t * t) * q
                    vs.append(
                        (
                            u + cos(angle) * r - sin(angle) * w,
                            v + sin(angle) * r + cos(angle) * w,
                            z + 0.14 + length * (t - 0.59 * t * t) + 0.13 * t,
                        )
                    )
                if k:
                    a = first + k * 2
                    fs.extend([(a - 2, a - 1, a + 1, a), (a, a + 1, a - 1, a - 2)])
        patch(g, p, vs, fs, ["canvas#43552c", "canvas#657939", "canvas#8c8646", "canvas#465f31"][i % 4])
    if not palm:
        return
    for q in [-1, 1]:
        for j in range(10):
            g.rod(
                p,
                (x + q * (-0.91 + j * 0.18), y + q * 0.24, z + j * 0.52),
                (x + q * (-0.73 + j * 0.18), y + q * 0.24, z + (j + 1) * 0.52),
                0.203,
                wood,
                8,
                0.148,
            )
        for j in range(15):
            a = j * 2.403
            length = 1.48 + rng.random() * 1.62
            vs = []
            for t in range(8):
                f = t / 7
                r = length * f
                for u in [-1, 0, 1]:
                    w = u * (0.025 + sin(pi * f) * 0.305)
                    vs.append(
                        (
                            x + q * 0.89 + r * cos(a) - w * sin(a),
                            y + 0.24 * q + r * sin(a) + w * cos(a),
                            z + 5.23 + r * (1.29 + 0.38 * sin(j) - 1.51 * f) - abs(w) * 0.72,
                        )
                    )
            fs = [(l, l + 1, l + 4, l + 3) for t in range(7) for l in (t * 3, t * 3 + 1)]
            patch(g, p, vs, fs + [face[::-1] for face in fs], ["canvas#506432", "canvas#355638", "canvas#71783b"][j % 3])


def wash(g):
    # Open conveyor house, two wet tunnels with hanging strips and coiled hose.
    a = -0.78
    D = g.add

    def at(u, v):
        return -21.5 + u * cos(a) - v * sin(a), 22.16 + u * sin(a) + v * cos(a)

    for j in [-1, 1]:
        p = g.rect("wash pad", *at(j * 3.58, 0), -0.09, 7.16, 10.7, 0.66, stone, a=a)
        for u in [-1, 1]:
            D(p, *at(j * 3.58 + u * 1.14, 0), -0.056, 0.16, 10.51, 0.084, steel, a)
        for u in [-1, 1]:
            a1, b1 = at(j * 3.58 + u * 2.39, 2.91)
            for k in range(11):

                def hose(t):
                    return a1 + 0.37 * cos(t * 0.51), b1 + 0.37 * sin(t * 0.51), 2.09 + 0.55 * cos(t * 0.51)

                g.rod(p, hose(k), hose(k + 1), 0.043, black, 6)
            g.rod(p, (a1, b1, 4.25), hose(0), 0.041, red, 6)
        for k in range(12):
            D(
                p,
                *at(3.58 * j + (k - 5.5) * 0.35, 0.23),
                2.91,
                0.367,
                0.08,
                2.65 - 0.23 * cos(k * 1.17),
                [red, navy][k % 2],
                a,
            )
        for q in [-1, 1]:
            x, y = at(j * 3.58 + q * 2.06, -2.42)
            for t in range(8):
                g.rod(p, (x, y, 0.11 + t * 0.42), (x, y, 0.53 + t * 0.42), 0.57, red if t % 3 else navy, 12, 0.61)
    for j in [-1, 0, 1]:
        for q in [-1, 1]:
            x, y = at(j * 6.94, q * 4.93)
            p = g.block("wash post", x, y, g.base, 0.48, 0.51, 4.83 - g.base, white, "steelColumn", a=a)
            D(p, x, y, 0.46, 0.72, 0.8, 1.33, red, a, 0.06)
    for j in [-1, 1]:
        p = g.rect("car wash", *at(3.55 * j, 0), 4.71, 7.1, 11.21, 0.48, white, "roof", 1, "trussMetal", a)
        for q in [-1, 1]:
            D(p, *at(3.55 * j, 5.65 * q), 4.46, 7.12, 0.11, 0.41, "paint#c82a2e!0.045", a)
            D(p, *at(3.55 * j, 4 * q), 4.18, 3.85, 0.26, 0.11, cool, a)
            g.light(*at(3.55 * j, 4 * q), 3.91, "caedff", 340, 8, 0.024, p)
        if j == 1:
            D(p, *at(6.99, 0), 4.79, 0.31, 6.1, 1.37, navy, a)
            g.label(p, "CAR WESH", *at(7.17, 0), 4.83, 5.47, 0.82, "paint#e9faff!0.13", a + pi / 2)
    g.mark("Wash tunnel", *at(3.55, 0), -0.09)
    g.far.append(((-28, 18, 4.1), (-15, 26, 4.72), white))


def lot(g, code, color):
    D = g.add
    x0, x1, y0, y1 = {
        "burger": (-13, 13, -9.4, 7.5),
        "coffee": (-15.55, 16.8, -3.55, 10.96),
        "chicken": (-11.82, 16.15, -15.78, 18.74),
        "drive": (-7.84, 7.91, -17.68, 17.58),
        "exxen": (-14.82, 14.82, -6.41, 6.42),
        "stripes": (-7.72, 6.97, -13.1, 13.07),
    }[code]
    z = 0.058 if code not in ["drive", "stripes"] else 0.116

    def asphalt(x, y, w, d, mat="concreteWorn#57575b"):
        return g.rect("lot", x, y, z, w, d, 0.76, mat)

    X = (x0 + x1) / 2
    # Keep the lane along the outside wall, away from the queue canopy.
    sign = -1 if code == "chicken" else 1
    edge = x1 if sign > 0 else x0
    for l, r in span(y0, y1 + 3, 5.8):
        p = asphalt(edge + sign * 2.95, (l + r) / 2, 5.86, r - l)
        for u in [1.07, 5.4]:
            ribbon(g, p, edge + sign * u, (l + r) / 2, z + 0.012, 0.087, r - l, white, 0, False)
        for q in [-1, 1]:
            ribbon(g, p, edge + sign * 3.19 + 0.32 * q, (l + r) / 2, z + 0.015, 0.18, 1.28, white, -0.56 * q, False)
        D(p, edge + sign * 5.72, (l + r) / 2, z + 0.049, 0.23, r - l - 0.05, 0.18, stone, bevel=0.035)
    for l, r in span(x0, x1, 5.8):
        p = asphalt((l + r) / 2, y1 + 4.47, r - l, 8.91)
        if abs((l + r) / 2 - X) > 3:
            for j in range(2):
                x = l + (r - l) * j / 2
                ribbon(g, p, x, y1 + 5.71, z + 0.011, 0.096, 5.53, white, 0, False)
                D(p, x + (r - l) / 4, y1 + 3.78, z + 0.069, 1.58, 0.23, 0.15, stone, bevel=0.04)
    for q in [-1, 1]:
        x = X + q * (x1 - x0) * 0.366
        garden(g, p, x, y1 + 2.09, z + 0.079, code == "burger" and q < 0)
        if q == 1:
            post = g.block("island lamp", x, y1 + 2.09, z, 0.172, 0.172, 5.69, steel, "steelColumn")
            D(post, x, y1 + 2.09, 5.69, 0.84, 0.37, 0.132, cool)
            g.light(x, y1 + 2, 5.43, "ffe4bf", 955, 14, 0.02, post)
    # Order screen, stands and speaker grille.
    x = edge + sign * 0.69
    y = y0 + 3.53
    post = g.block("order box", x, y, z, 0.34, 0.61, 2.5, black, "steelColumn")
    D(post, x, y, 1.69, 0.33, 2.56, 1.83, black, bevel=0.047)
    D(post, x, y, 2.66, 0.76, 2.74, 0.093, color)
    for k in [-1, 0, 1]:
        Y = y + k * 0.817
        D(post, x + 0.176 * sign, Y, 1.69, 0.041, 0.79, 1.67, "paint#ffe5a4!0.004")
        for t in range(4):
            h = 1.15 + t * 0.372
            D(post, x + 0.21 * sign, Y - 0.19, h, 0.04, 0.28, 0.218, [red, brass, navy, wood][t])
            for i in range(3):
                D(post, x + 0.21 * sign, Y + 0.15, h + 0.056 * (i - 1), 0.026, 0.32 - i * 0.071, 0.018, black)
    D(post, x, y + 1.56, 1.27, 0.53, 0.47, 0.95, black, bevel=0.042)
    for i in range(8):
        D(post, x + 0.28 * sign, y + 1.56, 1.21 + 0.048 * i, 0.031, 0.31, 0.014, steel)
    g.light(x + sign * 0.57, y, 1.85, "ffecd6", 36, 4, 0, post)
    g.mark("Order here", x + sign * 2.4, y, z)
    # Ribbed roll-off bin and timber enclosure at the blind end.
    x = x0 + 2.35
    y = y0 - 2.01
    if code == "stripes":
        x, y = 10, 9
    p = asphalt(x, y, 4.33, 3.76, stone)
    bin = g.block("refuse", x, y, z, 2.26, 1.34, 1.36, "paint#39574b", "metalSheet")
    for q in [-1, 1]:
        D(bin, x + 0.57 * q, y, z + 1.4, 1.1, 1.46, 0.13, black, bevel=0.034)
        D(bin, x + 1.79 * q, y, z + 0.95, 0.13, 2.86, 1.91, wood)
        for k in range(5):
            D(bin, x + q * (0.14 + 0.22 * k), y, z + 1.49, 0.038, 1.39, 0.067, black)
            D(bin, x + q * (0.14 + 0.22 * k), y - 0.694, z + 0.71, 0.054, 0.065, 1.29, "paint#587969")
    D(bin, x, y + 1.37, z + 0.95, 3.54, 0.12, 1.91, wood)
    D(bin, x, y - 0.728, z + 0.86, 0.75, 0.04, 0.34, white)
    # Keep the bin enclosure legible outside the reach of the dining lights.
    D(bin, x - 1.74, y - 1.29, z + 1.26, 0.121, 0.12, 2.59, steel)
    D(bin, x - 1.31, y - 1.29, z + 2.58, 0.95, 0.127, 0.126, steel)
    D(bin, x - 0.83, y - 1.29, z + 2.5, 0.427, 0.357, 0.129, black, bevel=0.023)
    D(bin, x - 0.83, y - 1.29, z + 2.419, 0.354, 0.283, 0.045, warm)
    g.light(x - 0.77, y - 1.49, z + 2.347, "ffcf91", 88, 6, 0.024, bin)
    for q in [-1, 1]:
        D(bin, x + 0.826 * q, y - 0.711, z + 1.218, 0.51, 0.037, 0.13, brass)
        D(bin, x + 0.826 * q, y - 0.738, z + 1.218, 0.336, 0.042, 0.052, black)
    for k in range(3):
        D(bin, x, y - 0.755, z + 0.94 - 0.074 * k, 0.64 - 0.068 * k, 0.018, 0.025, black)
    g.mark("Bins", x, y, z)
    if code == "burger":
        wash(g)
        # A clipped lawn and crossed palms frame the order lane.
        for i in range(2):
            px = 8.1 + 3.24 * i
            garden(g, p, px, 15.38, z + 0.079, i == 0)
        g.light(9, 15, 1.87, "f9cba2", 147, 7, 0.03, p)
