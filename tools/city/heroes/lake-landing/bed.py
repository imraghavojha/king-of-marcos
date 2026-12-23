"""Low limestone shelves, ribbonweed and the objects at the sand vents."""

from kit import *


def build(g):
    rng = random.Random(1191)
    sites = [
        (794, -477, -42.30),
        (706, -432, -42.51),
        (652, -379, -42.52),
        (636, -367, -42.37),
        (624, -353, -42.15),
        (590, -286, -42.13),
        (538, -260, -42.72),
        (542, -185, -42.16),
    ]
    for i, (x, z, y) in enumerate(sites):
        loc = lambda u, v, h: g.local(x + u, z + v, y + h)
        p = g.rect("spring shelf", *loc(0, 0, -0.15), 4, 3, 0.34, "ashlar#a9a591")
        verts = []
        faces = []
        slots = []

        def face(points, slot):
            ids = list(range(len(verts), len(verts) + len(points)))
            verts.extend([p.matrix_basis.inverted() @ Vector(loc(*v)) for v in points])
            faces.append(ids)
            slots.append(slot)

        def oval(u, v, h, w, d, t, mat, n=13):
            rim = [
                (
                    u + w * cos(2 * pi * j / n) * rng.uniform(0.87, 1.15),
                    v + d * sin(2 * pi * j / n) * rng.uniform(0.87, 1.15),
                    h + rng.uniform(-0.045, 0.045),
                )
                for j in range(n)
            ]
            for a, b in zip(rim, rim[1:] + rim[:1]):
                face([b, a, (u, v, h + t)], mat)
                face([a, b, (*b[:2], h - 0.61), (*a[:2], h - 0.61)], min(mat + 1, 3))

        oval(0, 0, 0.074, 3.6, 2.12, 0.21, 0, 23)
        # The detailed rounded rocks and current-following leaves are drawn once
        # around the active boat. Keep only the permanent vent scars here.
        for j in range(3):
            u, v = j * 0.82 - 0.82, cos(j * 4) * 0.41
            oval(u, v, 0.245, 0.42, 0.31, 0.024, 1, 21)
            oval(u, v, 0.289, 0.237, 0.146, 0.018, 3, 19)
        mesh = bpy.data.meshes.new("spring")
        mesh.from_pydata(verts, [], faces)
        for m in (
            "concreteWorn#dedbc4",
            "concrete#f1e7ce",
            "fieldstone#aca282",
            "ledgestone#615d4a",
            "canvas#485626",
            "canvas#74843e",
        ):
            mesh.materials.append(g.material(m))
        for f, j in zip(mesh.polygons, slots):
            f.material_index = j
        g._object("boil", mesh, p)

        def rod(a, b, r, m):
            g.rod(p, loc(*a), loc(*b), r, m, 6)

        if i == 0:
            # An abandoned bicycle, half silted.
            rod((0.39, 1.05, 0.52), (0.69, 0.79, 0.48), 0.029, steel)
            rod((0.38, 1.04, 0.45), (0.34, 1.13, 0.71), 0.027, steel)
            rod((0.33, 1.13, 0.71), (0.62, 1.32, 0.76), 0.029, black)
            rod((-0.28, 0.32, 0.51), (0.03, 0.67, 0.48), 0.026, steel)
            g.add(p, *loc(-0.28, 0.32, 0.53), 0.27, 0.174, 0.097, black, 0.38, 0.041)
            for u in [-0.67, 0.67]:
                for j in range(14):

                    def wheel(k):
                        return (u + 0.36 * cos(k * pi / 7), 0.79 + 0.35 * sin(k * pi / 7), 0.48 + 0.065 * sin(k * pi / 7))

                    rod(wheel(j), wheel(j + 1), 0.032, black)
                    rod(wheel(j), (u, 0.79, 0.48), 0.009, steel)
                rod((u, 0.79, 0.48), (0, 0.55, 0.53), 0.039, red)
                rod((u, 0.79, 0.48), (0.22, 1.12, 0.48), 0.033, red)
            rod((0, 0.55, 0.53), (0.22, 1.12, 0.48), 0.04, red)
        elif i == 1:
            # The theatre was removed. Only cut-off, oxidized footings are suggested.
            for j in range(5):
                u = j * 1.34 - 2.6
                g.add(p, *loc(u, 1.12, 0.17), 0.65, 0.64, 0.55, stone, -g.info["yaw"])
                for q in [-1, 1]:
                    rod((u + q * 0.16, 1.12, 0.39), (u + q * 0.14, 1.12, 0.59), 0.055, "rust#805338")
        elif i in [2, 3, 4]:
            # Matching ranks of stirrups. Nothing remains of the horses.
            for j in range(4):
                u = -2.16 + j * 1.44
                for q in [-1, 1]:
                    v = q * 0.71
                    rod((u - 0.18, v, 0.53), (u + 0.18, v, 0.53), 0.034, "rust#9d7443")
                    for a in [-0.18, 0.18]:
                        rod((u + a, v, 0.53), (u + a, v, 0.75), 0.029, brass)
                        rod((u + a, v, 0.75), (u, v, 0.92), 0.028, brass)
                    rod((u, v, 0.92), (u, v, 1.33 + j * 0.13), 0.024, wood)
                    for link in range(3):
                        rod((u - 0.034, v, 1.11 + 0.065 * link), (u + 0.034, v, 1.11 + 0.065 * link), 0.014, brass)
        else:
            g.add(p, *loc(0.4, 0.38, 0.42), 1.26, 0.43, 0.09, "paint#c18d30", 0.42, 0.04)
            for j in range(4):
                rod((-0.9 + j * 0.36, -0.6, 0.41), (-0.95 + j * 0.37, -0.55, 0.55), 0.055, steel)
        g.mark("Vent " + str(i + 1), *loc(0, 0, 0.39))
    g.notes += [
        "Theatre removal is documented. The cut fasteners are a conjectural trace at vent 2. Bathymetry, spring vents, bicycle, litter and the descending rows of empty stirrups are visual staging along the mission route."
    ]
