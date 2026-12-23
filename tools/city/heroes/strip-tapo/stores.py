"""Supper service and quartermaster inventory."""

from refine import *
import random

ink = "paint#343033"
wax = "paint#ead49f"
berry = "paint#823448"
iron = "steel#b6b7b2@0.01"
wheat = "canvas#bc935e"
cord = "lumber#79512e"


def emblem(g, p):
    # A ship's bell from a wooden yoke. Two swallows, waves and a rope pull.
    def line(x, z, u, h, r=0.036, m="paint#ffe69b!0.19"):
        g.rod(p, (x, -9.89, z), (u, -9.89, h), r, m, 7)

    line(-0.78, 6.69, 0.78, 6.69, 0.062)
    line(0, 6.71, 0, 6.42)
    for q in [-1, 1]:
        pts = [(0, 6.52), (0.33, 6.4), (0.43, 6.13), (0.46, 5.91), (0.58, 5.74), (0.72, 5.68), (0.72, 5.55), (0, 5.55)]
        for (a, b), (c, d) in zip(pts, pts[1:]):
            line(q * a, b, q * c, d)
        line(q * 0.46, 5.91, 0, 5.91, 0.028)
        for x, z in [(1.18, 6.18), (1.55, 6.47)]:
            line(q * (x - 0.17), z + 0.1, q * x, z, 0.026)
            line(q * x, z, q * (x + 0.19), z + 0.14, 0.026)
    line(0, 5.54, 0, 5.33, 0.06)
    for i in range(22):

        def pt(k):
            return (k * 0.124 - 1.36, 5.14 + 0.062 * sin(k * 0.93))

        line(*pt(i), *pt(i + 1), 0.031, "paint#eaaaff!0.25")


def dress(g):
    D = g.add
    rng = random.Random(31)
    panel = lambda n: bpy.data.objects[n]

    def packet(p, x, y, h, a, m):
        D(p, x, y, h, 0.145, 0.071, 0.018, m, a, 0.006)
        ribbon(g, p, x, y, h + 0.0097, 0.059, 0.038, wax, a)

    def tray(p, x, y, h):
        D(p, x, y, h, 0.47, 0.342, 0.034, berry, 0.02, 0.012)
        D(p, x, y, h + 0.022, 0.419, 0.306, 0.02, cream, 0.02)
        for j in range(3):
            packet(p, x - 0.08, y - 0.107 + j * 0.096, h + 0.042, j * 0.47, [red, brass, black][j])
        D(p, x + 0.076, y, h + 0.079, 0.136, 0.22, 0.09, wax, -0.26, 0.034)
        D(p, x + 0.077, y, h + 0.126, 0.141, 0.075, 0.01, berry, -0.26)

    for i, p in enumerate(list(bpy.context.scene.objects)):
        if p.get("panel") == "floor" and p.name.startswith("quarry"):
            x, y, _ = p.location
            w, d, _ = p["size"]
            if y < 0:
                for k in [-1, 1]:
                    ribbon(g, p, x + k * (w / 2 - 0.055), y, 0.264, 0.068, d, "tileFloor#775348")
                for j in range(4):
                    ribbon(g, p, x - 1.21 + j * 0.8, y, 0.265, 0.17, 0.17, "tileFloor#6e4855", pi / 4)
            else:
                if abs(x) < 2:
                    D(p, x, y, 0.265, 0.72, 0.28, 0.011, black)
                    for j in range(10):
                        D(p, x - 0.31 + j * 0.069, y, 0.273, 0.029, 0.269, 0.008, iron)
        if p.name.startswith("deck") and p.get("panel") == "roof":
            x, y, _ = p.location
            w, d, _ = p["size"]
            for j in range(4):
                D(p, x - w / 2 + j * w / 4, y, 3.617, 0.022, d, 0.024, "paint#989590", inside=True)
            for j in range(3):
                D(p, x, y - d / 2 + j * d / 3, 3.615, w, 0.022, 0.021, "paint#918e83", inside=True)
            if abs(x) > 3 and y < 0:
                u = x + (0.42 if x > 0 else -0.42)
                D(p, u, y, 3.56, 0.63, 0.61, 0.11, black, inside=True)
                for j in range(4):
                    t = 0.52 - j * 0.11
                    D(p, u, y, 3.52 - 0.021 * j, t, t, 0.04, white, inside=True)
        if p.name.startswith("window table") and p.get("panel"):
            tray(p, p.location.x, p.location.y, 1.097)
    # Inlaid entry mat and overhead return grille.
    for q in [-1, 1]:
        p = panel("quarry.00" + str(1 if q < 0 else 2))
        ribbon(g, p, q * 0.65, -8.873, 0.269, 1.29, 0.921, black)
        for k in range(7):
            ribbon(g, p, q * 0.65, -9.22 + 0.111 * k, 0.271, 1.22, 0.017, "paint#716758")
    # Central island outside the guarded walk from the front doors.
    for j, y in enumerate([-7.59, -4.51]):
        p = panel("quarry.002" if j == 0 else "quarry.006")
        x = 1.87
        D(p, x, y, 0.315, 0.56, 0.45, 0.1, black, bevel=0.023, inside=True)
        g.rod(p, (x, y, 0.35), (x, y, 1.02), 0.083, iron, inside=True)
        D(p, x, y, 1.047, 0.93, 1.15, 0.071, oak, bevel=0.024, inside=True)
        tray(p, x, y, 1.104)
        for s in [-1, 1]:
            Y = y + s * 0.82
            D(p, x, Y, 0.716, 0.53, 0.47, 0.102, berry, bevel=0.041, inside=True)
            D(p, x, Y + s * 0.22, 0.96, 0.53, 0.068, 0.35, wood, bevel=0.025, inside=True)
            for q in [-1, 1]:
                for t in [-1, 1]:
                    g.rod(
                        p,
                        (x + 0.193 * q, Y + t * 0.155, 0.27),
                        (x + 0.17 * q, Y + t * 0.16, 0.728),
                        0.023,
                        iron,
                        6,
                        inside=True,
                    )
        g.rod(p, (x, y, 3.63), (x, y, 2.77), 0.013, black, inside=True)
        turn(g, p, x, y, 2.58, [(0, 0.22, 0.22), (0.03, 0.22, 0.22), (0.22, 0.08, 0.08), (0.25, 0.04, 0.04)], berry)
        g.rod(p, (x, y, 2.549), (x, y, 2.592), 0.19, warm, 12, inside=True)
        g.light(x, y, 2.41, "ffba76", 32, 3.5, 0, p)
    # Suspended brass baffle and the counting cord over the pass.
    b = panel("counter.001")
    for i in range(9):
        D(b, 2.268 + i * 0.195, 0.076, 1.14, 0.036, 0.052, 0.105, "paint#e0b466")
    # Six-valve fountain with drip grate, cup tubes and colour-coded syrup boxes.
    p = panel("return")
    x, y = -5.77, 1.67
    D(p, x, y, 1.45, 0.78, 0.94, 0.27, iron, bevel=0.037)
    D(p, x - 0.29, y, 1.97, 0.19, 0.91, 1.21, black)
    D(p, x, y, 2.42, 0.79, 1.12, 0.49, black, bevel=0.042)
    for j in range(6):
        v = y - 0.437 + 0.175 * j
        D(p, x + 0.405, v, 2.42, 0.03, 0.143, 0.32, [red, brass, berry, "paint#458459", navy, cream][j], bevel=0.012)
        D(p, x + 0.428, v, 2.42, 0.021, 0.115, 0.06, white)
        D(p, x + 0.19, v, 2.1, 0.125, 0.126, 0.22, black, bevel=0.021)
        D(p, x + 0.158, v, 1.944, 0.033, 0.055, 0.25, iron)
        for t in range(2):
            D(p, x + 0.103, v + 0.059 * t, 1.6, 0.468, 0.037, 0.03, black)
    for j in range(3):
        g.rod(p, (-6, 1.33 + 0.23 * j, 2.68), (-6, 1.33 + 0.23 * j, 3.12), 0.093, cream, 10, 0.068)
    tray(panel("counter.001"), 3.95, 0.43, 1.37)
    for j in range(13):
        packet(
            panel("counter"),
            -2.87 + rng.uniform(-0.26, 0.17),
            0.32 + rng.uniform(-0.12, 0.39),
            1.358 + j * 0.002,
            rng.random() * 3,
            [red, brass, berry][j % 3],
        )
    for i in range(4):
        x = -5.798
        y = 1.31 + i * 0.237
        g.rod(p, (x, y, 2.72), (x, y, 2.864), 0.068, berry, 9, 0.083)
        g.rod(p, (x, y, 2.861), (x, y, 2.881), 0.084, white, 9)
    for n in range(4):
        b = panel("rations" if n == 0 else "rations.%03d" % n)
        x, y, z = b.location
        for k in range(3):
            u = x + 0.28 if n < 2 else x + 0.37
            h = 2.73 + 0.251 * k
            D(b, u, 0.489, h, 0.096, 0.019, 0.088, brass if n % 2 == 0 else berry)
            D(b, u, 0.475, h, 0.053, 0.017, 0.042, ink if n % 2 == 0 else wax)
    # Flour, tied at the neck. Oil tins on the opposite wall.
    p = panel("stock 0")
    for j in range(6):
        x = -3.87 + j % 2 * 0.56
        y = -1.49 + (j // 2 % 2) * 0.46
        z = 2.604 if j < 4 else 3.015
        turn(
            g,
            p,
            x,
            y,
            z,
            [
                (0, 0.19, 0.15),
                (0.06, 0.26, 0.21),
                (0.24, 0.234, 0.205, 0.02),
                (0.34, 0.172, 0.147),
                (0.42, 0.049, 0.039),
                (0.47, 0.093, 0.08),
            ],
            wheat,
            12,
            j * 0.22,
        )
        g.rod(p, (x, y, z + 0.393), (x, y, z + 0.421), 0.068, cord)
    for i in [1, 2]:
        p = panel("stock " + str(i))
        for j in range(4):
            for k in range(3):
                x = 5.36 + j * 0.25
                y = p.location.y - 0.28 + 0.27 * k
                g.rod(p, (x, y, 2.19), (x, y, 2.52), 0.113, iron, 12)
                g.rod(p, (x, y, 2.24), (x, y, 2.47), 0.115, berry if i == 1 else "paint#608354", 12)
    # Clamshell griddle, twin deep fryer baskets, heated ingredient pans, rail for order slips.
    for j in range(3):
        p = panel("prep line" + ("" if not j else ".%03d" % j))
        y = 2.12 + j * 1.59
        D(p, -3.86, y, 1.62, 0.152, 1.51, 0.79, iron, bevel=0.035)
        D(p, -3.45, y, 1.4, 0.91, 1.52, 0.1, iron, bevel=0.026)
        D(p, -3.44, y, 2.38, 0.069, 1.43, 0.069, black)
        for k in range(5):
            v = y - 0.54 + k * 0.27 + 0.021 * sin(k * 1.41 + j * 7)
            ticketHeight = 2.222 + 0.024 * sin(j + k * 7)
            D(p, -3.41, v, ticketHeight, 0.012, 0.162, 0.28 + (2.24 - ticketHeight) * 2, cream)
            D(p, -3.41, v, 2.376, 0.045, 0.034, 0.082, brass)
            D(p, -3.401, v, 2.192, 0.006, 0.097, 0.015, berry)
            for t in range(4):
                D(p, -3.4, v, 2.24 + t * 0.028, 0.014, 0.096 + 0.027 * sin(t + k), 0.009, black)
            g.rod(p, (-3.032, v, 1.09), (-2.93, v, 1.09), 0.052, black, 10)
            D(p, -2.922, v + 0.024 * cos(k + j), 1.103 + 0.011 * sin(j), 0.018, 0.014, 0.04, brass)
            g.rod(p, (-2.955, v, 1.09), (-2.936, v, 1.09), 0.056, iron, 14)
            D(p, -2.975, v, 1.167, 0.015, 0.08, 0.014, berry if j != 1 or k else "paint#f7aa33!0.01")
        if not j:
            for k in range(3):
                v = y - 0.48 + k * 0.48
                D(p, -3.44, v, 1.71, 0.68, 0.44, 0.09, black, bevel=0.031)
                D(p, -3.44, v, 1.78, 0.68, 0.44, 0.083, iron, bevel=0.032)
                D(p, -3.09, v, 1.78, 0.14, 0.34, 0.063, black)
                D(p, -3.44, v, 1.47, 0.69, 0.43, 0.033, "paint#473534")
        elif j == 1:
            for k in [-1, 1]:
                v = y + k * 0.351
                D(p, -3.45, v, 1.465, 0.68, 0.63, 0.05, "paint#714823")
                for t in range(8):
                    D(p, -3.12, v, 1.493 + 0.021 * t, 0.018, 0.59, 0.011, iron)
                for t in range(10):
                    D(p, -3.12, v - 0.27 + 0.06 * t, 1.57, 0.019, 0.012, 0.167, iron)
                D(p, -2.96, v, 1.67, 0.4, 0.07, 0.081, red, bevel=0.021)
        else:
            for k in range(8):
                v = y - 0.53 + 0.35 * (k % 4)
                u = -3.67 + 0.375 * (k // 4)
                D(p, u, v, 1.49, 0.34, 0.33, 0.14, iron, bevel=0.027)
                D(p, u, v, 1.564, 0.292, 0.28, 0.026, [berry, "paint#638441", wheat, cream][k % 4])
    # A mail coif and articulated shoulder over a warming station.
    p = panel("wash station")
    for j in [-1, 1]:
        y = 4.39 + j * 0.48
        g.rod(p, (5.41, y, 3.61), (5.41, y, 2.49), 0.03, iron)
        turn(g, p, 5.41, y, 2.36, [(0, 0.25, 0.25), (0.05, 0.25, 0.25), (0.27, 0.08, 0.08)], "paint#a14634")
        g.rod(p, (5.41, y, 2.33), (5.41, y, 2.37), 0.197, "paint#ff812d!0.32")
        g.light(5.41, y, 2.28, "ff7c31", 41, 2.6, 0.035, p)
        for k in range(4):
            turn(
                g,
                p,
                5.38,
                y,
                1.47 + 0.09 * k,
                [(0, 0.294 - 0.027 * k, 0.31 - 0.03 * k), (0.12, 0.258 - 0.03 * k, 0.287 - 0.03 * k)],
                iron,
            )
        oval(g, p, 5.38, y, 1.811, 0.207, 0.226, 0.161, iron)
        D(p, 5.137, y, 1.72, 0.04, 0.058, 0.46, cord)
        for t in range(4):
            g.rod(p, (5.099, y, 1.56 + t * 0.09), (5.13, y, 1.56 + t * 0.09), 0.018, brass)
    # Stainless splashback tiles and pass tickets under the canopy.
    for k in range(9):
        D(p, 6.224, 4.39 + (k - 4) * 0.286, 1.821, 0.027, 0.279, 1.526, iron)
    for t in range(5):
        D(p, 6.203, 4.39, 1.18 + t * 0.332, 0.042, 2.58, 0.013, black)
    for q in [-1, 1]:
        D(p, 5.7, 4.36 + q * 0.56, 1.32, 0.701, 0.96, 0.035, "paint#323538")
    # Visor, riveted collar and chain sleeve draped over the edge.
    for side in [-1, 1]:
        y = 4.39 + 0.48 * side
        for k in range(8):
            D(p, 5.19, y - 0.112 + k * 0.032, 1.86, 0.044, 0.013, 0.113, black)
        D(p, 5.168, y, 1.79, 0.04, 0.34, 0.037, brass)
        D(p, 5.14, y, 1.729, 0.045, 0.31, 0.059, black)
        D(p, 5.104, y, 1.69, 0.04, 0.039, 0.194, iron)
        for i in range(3):
            for k in range(8):
                D(
                    p,
                    5.201 + 0.013 * i,
                    y - 0.175 + 0.051 * k,
                    1.509 + 0.049 * i,
                    0.034,
                    0.035,
                    0.04,
                    iron if (i + k) % 2 else black,
                )
    for k in range(5):
        y = 4.41 + k * 0.156
        D(p, 5.235, y, 1.15, 0.191, 0.14, 0.544, iron, bevel=0.041)
        for i in range(9):
            D(p, 5.127, y, 0.91 + i * 0.058, 0.026, 0.117, 0.019, black)
    # Drying rack legs and drip tray beneath the helmets.
    for y in [3.91, 4.87]:
        D(p, 5.43, y, 1.405, 0.73, 0.72, 0.079, black, bevel=0.024)
        for side in [-1, 1]:
            D(p, 5.43 + 0.229 * side, y, 1.454, 0.046, 0.66, 0.073, iron)
        for side in [-1, 1]:
            D(p, 5.127, y + side * 0.091, 1.731, 0.029, 0.126, 0.038, "paint#271f20")
        for k in range(4):
            g.rod(p, (5.097, y - 0.159 + k * 0.103, 1.8), (5.17, y - 0.159 + k * 0.103, 1.8), 0.013, brass, 6)
    # Split slat crate hung off the drive-up ledge.
    p = next(
        o
        for o in bpy.context.scene.objects
        if o.name.startswith("side") and o.get("opening") and o.location.x < 0 and 2 < o.location.y < 5
    )
    D(p, -6.53, 3.75, 0.684, 0.74, 2.43, 0.185, oak, bevel=0.022)
    for i in range(4):
        D(p, -6.515, 2.56 + i * 0.789, 0.909, 0.73, 0.063, 0.47, wood)
    for q in [-1, 1]:
        for h in [0.81, 1.045]:
            D(p, -6.53 + q * 0.337, 3.75, h, 0.071, 2.4, 0.088, wood)
    g.actors.append((p.name, "hens", g.xyz(-6.51, 3.755, 0.771), g.info["yaw"]))
    g.mark("Poultry", -6.51, 3.755, 0.771)
    g.mark("Fountain", -5.77, 1.67, 1.44)
    g.mark("Warming lamps", 5.41, 4.39, 2.28)
