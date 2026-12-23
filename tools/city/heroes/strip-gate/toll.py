"""The toll line shares the strip tile. Use its two panel lists to clear it."""

from kit import *


def gate(g):
    a = -0.667 - g.info["yaw"]

    def pos(x, y, h=0):
        return g.local(2575.7 + 0.786 * x + 0.619 * y, -424 + 0.619 * x - 0.786 * y, -25.61 + h)

    def piece(n, x, y, h, w, d, t, m, build="woodPost", **kw):
        o = g.block(n, *pos(x, y, h), w, d, t, m, build, a=a, **kw)
        o["set"] = "toll" if key == "Toll gate" else "camp"
        group.append(o.name)
        return o

    def add(p, x, y, h, w, d, t, m):
        g.add(p, *pos(x, y, h), w, d, t, m, a)

    for key in ["Toll gate", "Camp"]:
        group = g.groups[key] = []
        # The edge anchor descends into the highway embankment beyond the bridge.
        foot = piece(key + " anchor", -7.07, 19 if key == "Camp" else 17, -6.63, 0.22, 0.22, 7.8, steel, "steelColumn")

        def base(n, x, y, w, d, t, m):
            return piece(n, x, y, 0, w, d, t, m, supports=foot.name)

        if key == "Toll gate":
            for q in [-1, 1]:
                x = q * 3.45
                p = base("gate tower", x, 0, 0.54, 0.58, 5.12, wood)
                for dy in [-1.1, 1.1]:
                    add(p, x, dy, 3.61, 0.26, 0.24, 0.44, warm)
                    g.rod(p, pos(x, 0, 2.38), pos(x, dy, 3.44), 0.062, wood)
                    g.light(*pos(x, dy, 3.81), "ffb057", 175, 9, 0.34, p, False)
                for j in range(7):
                    for dx in [-0.34, 0.34]:
                        add(p, x + dx, 0, 0.39 + j * 0.59, 0.13, 0.92, 0.51, "lumber#91633f")
                    add(p, x, 0, 0.65 + j * 0.59, 0.92, 0.92, 0.095, black)
                for j in range(3):
                    v = x + q * (0.89 + j * 0.97)
                    t = base("pavise", v, -0.13, 0.92, 0.25, 1.68, "planks#7c4b34")
                    for h in [0.22, 1.46]:
                        add(t, v, -0.28, h, 0.91, 0.05, 0.085, steel)
                    add(t, v, -0.29, 0.88, 0.094, 0.05, 1.04, white)
                    add(t, v, -0.3, 1.1, 0.49, 0.044, 0.09, white)
                g.rod(p, pos(x, 0, 3.31), pos(x - q * 1.44, 0, 4.48), 0.16, wood)
                add(p, x, -0.46, 2.65, 0.81, 0.07, 2.18, "canvas#822932")
                add(p, x, -0.52, 2.74, 0.13, 0.05, 1.47, white)
                add(p, x, -0.52, 3.04, 0.65, 0.05, 0.14, white)
                for k in range(4):
                    cart = base("approach", q * (4.63 + k * 0.55), -17 + k * 2.35, 0.42, 2.22, 0.74, stone)
                    add(cart, q * (4.63 + k * 0.55), -17 + k * 2.35, 0.66, 0.44, 2.21, 0.103, brass)
            beam = piece("crossbeam", 0, 0, 4.49, 8.29, 0.42, 0.54, wood, supports=",".join(group[i] for i in (1, 9)))
            for j in range(15):
                add(beam, (j - 7) * 0.46, -0.25, 4.76, 0.33, 0.07, 0.35, black if j % 2 else brass)
            g.mark("Cart gap", *pos(0, 0, 0.1))
            g.route(pos(0, -19, 0.1), pos(0, 21, 0.1))
        else:
            for j, q in enumerate([-1, 1, -1, 1]):
                x = q * 5.42
                y = 5.5 + j * 4.65
                tent = base("tent end", x, y + 1.9, 0.15, 0.15, 2.39, wood)
                add(tent, x, y - 1.9, 1.18, 0.15, 0.15, 2.36, wood)
                for s in [-1, 1]:
                    side = g.rect(
                        "canvas",
                        *pos(x + s * 0.91, y, 1.32),
                        3.81,
                        2.74,
                        0.077,
                        "canvas#b49767",
                        "roof",
                        1,
                        "trussMetal",
                        a - s * pi / 2,
                        tilt=0.83,
                        supports=tent.name,
                    )
                    side["set"] = "camp"
                    group.append(side.name)
                for k in [-1, 1]:
                    add(tent, x + 0.92 * k, y, 0.16, 0.71, 2.69, 0.21, "canvas#694838")
                box = base("levy chest", q * 3.32, y - 1.24, 0.83, 1.36, 0.74, wood)
                for t in [-0.43, 0.43]:
                    add(box, q * 3.32, y - 1.24 + t, 0.39, 0.87, 0.07, 0.8, black)
                g.rod(box, pos(q * 3.32, y - 1.24, 0.76), pos(q * 3.32, y - 1.24, 1.15), 0.152, warm, 8, 0.083)
                g.light(*pos(q * 3.32, y - 1.24, 1.17), "ffad4f", 48, 5, 0.46, box, False)
            g.mark("Camp lane", *pos(0, 13, 0.1))
