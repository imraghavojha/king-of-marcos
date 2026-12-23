"""Drape only the gaps in the ground owner's surveyed pavement.
The drive and pump surfaces remain on the terrain collision field."""

from refine import *
from collections import defaultdict


def build(g):
    slug = g.folder.name[6:]
    source = ROOT / "refs/shots/strip/critic" / (slug + ".json")
    if not source.exists():
        raise FileNotFoundError("Run strip-kit/make.sh to sample the ground first")
    plan = json.loads(source.read_text())
    surfaces = [
        p
        for p in bpy.context.scene.objects
        if p.name.startswith(("lot", "island post", "wash pad", "stoop")) and p.get("panel")
    ]

    def owner(u, v):
        return min(surfaces, key=lambda o: (o.location.x - u) ** 2 + (o.location.y - v) ** 2)

    def at(x, z, y):
        return g.local(x, z, y)

    patches = defaultdict(lambda: ([], []))
    # SW-NE split matches height.ts. Base, finish and contact marks sit in
    # distinct depth planes. Never lift concrete up to a horizontal store slab.
    for x, z, h0, h1, h2, h3, pump in plan["cells"]:
        u, v, h = at(x + 0.5, z + 0.5, h0)
        p = owner(u, v)
        material = "concrete#aaa699@0.08" if pump else "concreteWorn#605f5c@0.08"
        vs, fs = patches[p, material]
        idx = len(vs)
        for a, b, y in [(x, z, h0), (x, z + 1, h1), (x + 1, z + 1, h2), (x + 1, z, h3)]:
            vs.append(at(a, b, y + 0.035))
        fs.extend([(idx, idx + 1, idx + 3), (idx + 1, idx + 2, idx + 3)])
    for (p, m), (vs, fs) in patches.items():
        patch(g, p, vs, fs, m)
    for curve in plan["curve"]:
        for a, b in zip(curve, curve[1:]):
            x, y, z = at(*a)
            u, v, h = at(*b)
            p = owner(x, y)
            L = hypot(x - u, y - v)
            g.add(
                p,
                (x + u) / 2,
                (y + v) / 2,
                (z + h) / 2 + 0.071,
                L + 0.014,
                0.246,
                0.213,
                stone,
                atan2(v - y, u - x),
                0.033,
            )
        for end in (curve[0], curve[-1]):
            u, v, h = at(*end)
            g.rod(p, (u, v, h - 0.03), (u, v, h + 0.164), 0.13, stone, 10)
    if slug == "tapo":
        for j, (x, z, h) in enumerate(plan["curve"][-1]):
            if j % 4 != 1:
                continue
            u, v, e = at(x, z, h)
            p = owner(u, v)
            g.rod(p, (u, v, e + 0.12), (u, v, e + 0.86), 0.054, brass, 8)
            g.rod(p, (u, v, e + 0.58), (u, v, e + 0.72), 0.057, white, 8)
    for j, road in enumerate(plan["roads"]):
        g.mark(f"Access {j + 1}", *at(*road[0], plan["heights"][j][0]))
        for i, (a, b) in enumerate(zip(road, road[1:])):
            x, y, z = at(*a, plan["heights"][j][i])
            u, v, h = at(*b, plan["heights"][j][i + 1])
            L = hypot(x - u, y - v)
            if L < 6 or i % 2:
                continue
            p = owner(x, y)

            # White directional arrows with a split centre seam, short shoulder stripes.
            def point(t, q, rise=0.058):
                a = 0.5 + t / L
                return (x + (u - x) * a + q * (y - v) / L, y + (v - y) * a + q * (u - x) / L, z + (h - z) * a + rise)

            vs = [
                point(t, q)
                for t, q in [
                    (-1.35, -0.11),
                    (0.36, -0.11),
                    (0.36, -0.61),
                    (1.4, 0),
                    (0.36, 0.61),
                    (0.36, 0.11),
                    (-1.35, 0.11),
                ]
            ]
            patch(g, p, vs, [(0, 1, 5, 6), (2, 3, 4)], "paint#d5cfa8@0.12")
    # Cast-iron grates, tyre marks and small, irregular fuel spots at the serving edge.
    rng = random.Random(117)
    for p in surfaces:
        if not p.name.startswith("lot"):
            continue
        x, y, _ = p.location
        w, d, t = p["size"]
        h = p.location.z + t * 0.5
        if w < 1.8 or d < 1.9 or rng.random() < 0.36:
            continue
        for j in range(6):
            u = x + rng.uniform(-w * 0.34, w * 0.34)
            v = y + rng.uniform(-d * 0.34, d * 0.34)
            r = rng.uniform(0.039, 0.274)
            vs = [
                (
                    u + r * cos(k * 0.6283) * rng.uniform(0.73, 1.3),
                    v + r * sin(k * 0.6283) * rng.uniform(0.47, 0.98),
                    h + 0.0055,
                )
                for k in range(10)
            ]
            patch(
                g, p, vs, [tuple(range(10))], rng.choice(["paint#4a4945@0.05", "paint#555351@0.06", "paint#41423f@0.04"])
            )
        if rng.random() < 0.42:
            u = x + 0.24 * w
            g.add(p, u, y, h + 0.01, 0.38, 0.75, 0.023, "paint#303032")
            for j in range(9):
                g.add(p, u, y - 0.335 + 0.083 * j, h + 0.025, 0.36, 0.022, 0.013, steel)
