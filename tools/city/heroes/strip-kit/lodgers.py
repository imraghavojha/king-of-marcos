from refine import *


def curtains(g, p, x, y, z, side, open_, accent):
    d = y - side * 0.24
    D = g.add
    for s in [-1, 1]:
        vs = []
        faces = []
        for i in range(7):
            u = x + s * (1.055 - i * (0.084 if open_ else 0.168))
            v = d + side * (i % 2) * 0.084
            vs.extend([(u, v, z + 0.69 + 0.025 * sin(i)), (u, v, z + 2.31)])
            if i:
                k = 2 * i
                faces.extend([(k - 2, k - 1, k + 1, k), (k, k + 1, k - 1, k - 2)])
        patch(g, p, vs, faces, "canvas#c5aa83" if open_ else "canvas#a98d75")
    D(p, x, d, z + 2.31, 2.37, 0.13, 0.094, accent)
    # Metal case and compressor grilles
    for u in [-0.52, 0.52]:
        D(p, x - 0.21 + u, y + 0.38 * side, z + 0.39, 0.052, 0.041, 0.57, steel)
    D(p, x + 1.46, y + 0.168 * side, z + 1.77, 0.18, 0.08, 0.17, brass)


def sleeper(g, p, x, y, z, side, accent):
    D = g.add
    # A sleeping sentry, cloak partly drawn up, leather boots still on.
    cloth = "canvas#973d34"
    linen = "canvas#e6d8b8"
    hide = "planks#4a342c"
    skin = "paint#ab7754"

    def body(u, v, h, w, d, t, m, a=0):
        oval(g, p, x + u, y + side * v, z + h, w, d, t, m, a, True, 9)

    body(0, 0.69, 0.827, 0.147, 0.186, 0.137, skin)
    body(0, 0.77, 0.847, 0.161, 0.133, 0.149, hide)
    body(0, 0.62, 0.958, 0.031, 0.051, 0.027, skin)
    for q in [-1, 1]:
        D(p, x + q * 0.059, y + 0.67 * side, z + 0.961, 0.055, 0.014, 0.015, hide, q * 0.123)
    body(0, 0.556, 0.875, 0.118, 0.085, 0.074, hide)
    D(p, x, y + 0.44 * side, z + 0.946, 0.26, 0.046, 0.016, hide)
    body(0, 0.31, 0.779, 0.286, 0.344, 0.155, cloth)
    for q in [-1, 1]:
        body(q * 0.145, -0.26, 0.745, 0.128, 0.41, 0.105, linen)
        body(q * 0.15, -0.719, 0.768, 0.117, 0.236, 0.123, hide)
        body(q * 0.15, -0.879, 0.84, 0.12, 0.12, 0.138, hide)
        body(q * 0.262, 0.214, 0.816, 0.087, 0.216, 0.095, cloth, q * 0.32 * side)
        body(q * 0.132, 0.229, 0.929, 0.143, 0.076, 0.054, skin, q * 0.19)
    D(p, x, y + 0.358 * side, z + 0.945, 0.082, 0.263, 0.014, linen)
    D(p, x, y + 0.391 * side, z + 0.948, 0.277, 0.073, 0.014, linen)
    # Bedside helmet, conical crown with nasal guard and an iron-rimmed shield.
    D(p, x + 1.19, y + 0.65 * side, z + 0.412, 0.61, 0.59, 0.82, wood, bevel=0.03)
    turn(
        g,
        p,
        x + 1.19,
        y + 0.65 * side,
        z + 0.82,
        [(0, 0.199, 0.189), (0.122, 0.185, 0.17), (0.29, 0.043, 0.048), (0.3, 0.02, 0.02)],
        steel,
    )
    D(p, x + 1.19, y + 0.85 * side, z + 0.82, 0.039, 0.037, 0.216, steel)
    g.rod(p, (x + 1.19, y + 0.31 * side, z + 0.46), (x + 1.19, y + 0.24 * side, z + 0.46), 0.44, steel, 16)
    g.rod(p, (x + 1.19, y + 0.24 * side, z + 0.46), (x + 1.19, y + 0.23 * side, z + 0.46), 0.397, cloth, 16)
    D(p, x + 1.19, y + 0.207 * side, z + 0.46, 0.11, 0.05, 0.673, cream)
    D(p, x + 1.19, y + 0.207 * side, z + 0.53, 0.6, 0.05, 0.105, cream)
    D(p, x + 0.45, y - 1.07 * side, z + 0.07, 2.36, 0.64, 0.036, "carpet#844532")
    # A pegged cloak, belt and a weathered oak headboard.
    D(p, x, y + side * 1.067, z + 0.65, 1.77, 0.083, 1.31, wood, bevel=0.04)
    for i in range(5):
        D(p, x - 0.68 + i * 0.34, y + side * 1.012, z + 0.95, 0.263, 0.058, 0.47, hide, bevel=0.022)
    D(p, x - 0.69, y - 0.27 * side, z + 0.73, 0.38, 1.27, 0.106, cloth, bevel=0.043)
    D(p, x - 0.831, y - 0.27 * side, z + 0.44, 0.095, 1.28, 0.62, cloth)
    D(p, x - 0.892, y - 0.27 * side, z + 0.49, 0.024, 0.91, 0.072, linen)
    D(p, x - 0.892, y - 0.18 * side, z + 0.49, 0.024, 0.08, 0.49, linen)
    D(p, x + 0.45, y - 0.14 * side, z + 0.684, 0.096, 0.73, 0.053, hide, 0.38)
    D(p, x + 0.55, y - 0.397 * side, z + 0.721, 0.131, 0.127, 0.025, brass, 0.38)
    g.light(x + 0.51, y - 0.68 * side, z + 2.35, "ffc485", 49, 4, 0.07, p)
    g.mark("Occupied bed " + str(len(g.places)), x, y, z + 0.62)


def ice(g, x, y, z):
    p = g.block("ice machine", x, y, z, 1.21, 0.94, 2.12, white, "metalSheet", "partition")
    D = g.add
    D(p, x, y + 0.49, z + 1.21, 1.14, 0.068, 0.94, black)
    D(p, x, y + 0.54, z + 1.935, 1.19, 0.08, 0.34, "paint#4f9ebc!0.038")
    g.label(p, "ICY", x, y + 0.596, z + 1.934, 0.711, 0.226, cool, pi)
    D(p, x, y + 0.623, z + 0.89, 1.06, 0.31, 0.11, steel, bevel=0.034)
    D(p, x, y + 0.54, z + 1.539, 0.38, 0.27, 0.289, steel, bevel=0.035)
    for i in range(8):
        D(p, x, y + 0.483, z + 0.16 + 0.061 * i, 0.99, 0.03, 0.029, black)
    g.light(x, y + 1, z + 1.7, "a2deff", 49, 4, 0.019, p)
    g.mark("Ice machine", x, y, z)
