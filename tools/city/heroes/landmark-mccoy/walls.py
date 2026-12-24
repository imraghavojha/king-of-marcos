# What hangs on the inner walls that are still blank once the rooms are furnished. Runs inside model.py after outside.py.
# It looks at what is really there: a picture goes up only where nothing else stands or hangs within 25 cm of the wall.
CELL = 1.0; NEAR = {}
for p in kit.panels:
    c, s = math.cos(p.yaw), math.sin(p.yaw)
    if p.tilt or p.kind in ("roof", "stair"): continue
    for ((ox, oy, oz), i, tag), m in p.meshes.items():
        for mat, (pos, nor, idx) in m.parts.items():
            w_ = [(ox + x * c - y * s, oy + x * s + y * c, oz + z) for x, y, z in pos]
            for t in range(0, len(idx), 3):
                q = [w_[j] for j in idx[t:t + 3]]; lo, hi = [min(v[a] for v in q) for a in range(3)], [max(v[a] for v in q) for a in range(3)]
                if hi[0] - lo[0] > 12 or hi[1] - lo[1] > 12 or hi[2] - lo[2] < 0.02: continue
                for gx_ in range(math.floor(lo[0] / CELL), math.floor(hi[0] / CELL) + 1):
                    for gy_ in range(math.floor(lo[1] / CELL), math.floor(hi[1] / CELL) + 1): NEAR.setdefault((gx_, gy_), []).append((*lo, *hi))
def clear_(a, z):
    """Nothing in the box between the corners a and z."""
    lo, hi = [min(i, j) for i, j in zip(a, z)], [max(i, j) for i, j in zip(a, z)]
    return not any(t[0] < hi[0] and t[3] > lo[0] and t[1] < hi[1] and t[4] > lo[1] and t[2] < hi[2] and t[5] > lo[2] for gx_ in range(math.floor(lo[0] / CELL), math.floor(hi[0] / CELL) + 1) for gy_ in range(math.floor(lo[1] / CELL), math.floor(hi[1] / CELL) + 1) for t in NEAR.get((gx_, gy_), ()))
INKS = [("#c08a2e", "#8b8f91", "#3a3c40"), ("#6a1a22", "#c9a45a", "#3b2b22"), ("#4e6b4a", "#c9b27a", "#2f4a3a"), ("#2f5673", "#c7d0d2", "#d08a3a"), ("#5d3c28", "#b08a3e", "#6a1a22")]
def hangs(k, x, y, face, n):
    """One of six things, each a frame and a handful of flat shapes."""
    r = (-face[1], face[0]); m = on(x + face[0] * 0.4, y + face[1] * 0.4, k); q = lambda u, z, o: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, L[k] + z); ink = [f"paint{c_}@0.1" for c_ in INKS[k]]
    def flat(u0, u1, z0, z1, mat, o): m.face([q(u0, z0, o), q(u1, z0, o), q(u1, z1, o), q(u0, z1, o)], mat, (*face, 0))
    def frame(w, z0, z1, mat, field):
        a = [q(-w / 2, z0, 0), q(w / 2, z0, 0), q(w / 2, z1, 0), q(-w / 2, z1, 0)]; e = [q(-w / 2, z0, 0.04), q(w / 2, z0, 0.04), q(w / 2, z1, 0.04), q(-w / 2, z1, 0.04)]; mid = q(0, (z0 + z1) / 2, 0.02)
        for i in range(4): j = (i + 1) % 4; m.quad(a[i], a[j], e[j], e[i], mat, tuple((a[i][t] + a[j][t]) / 2 - mid[t] for t in range(3)))
        m.face(e, mat, (*face, 0)); flat(-w / 2 + 0.04, w / 2 - 0.04, z0 + 0.04, z1 - 0.04, field, 0.044)
    kind = n % 6
    if k == 0 and kind in (0, 3): kind = 2
    elif k == 0 and kind == 5 and n % 4: kind = 1
    if k and kind == 5: kind = n // 6 % 5
    if kind == 0: frame(1.3, 1.15, 2.15, "paint#2a2624@0.1", "paint#ebe5d6@0.05"); [flat(-0.52 + i * 0.21, -0.38 + i * 0.21, 1.28, 1.42 + ((i * 7 + n) % 6) * 0.11, ink[i % 3], 0.048) for i in range(5)]  # bars
    elif kind == 1:  # hills and river
        frame(1.5, 1.1, 2.1, "paint#2a2624@0.1", "paint#d9d3c0@0.05"); [m.face([q(u0, 1.14, 0.048), q(u1, 1.14, 0.048), q(u1, z1, 0.048), q(u0, z0, 0.048)], ink[0], (*face, 0)) for u0, u1, z0, z1 in ((-0.71, -0.25, 1.62, 1.5), (-0.25, 0.25, 1.5, 1.74), (0.25, 0.71, 1.74, 1.55))]; flat(-0.71, 0.71, 1.14, 1.27, ink[1], 0.052)
    elif kind == 2: frame(1.2, 1.1, 2.0, "planks#7a5a3c@0.15", "paint#a98557@0.3"); [flat(u, u + w_, z, z + v_, c_, 0.048) for u, z, w_, v_, c_ in ((-0.5, 1.5, 0.22, 0.3, WHITE_), (-0.2, 1.6, 0.2, 0.26, ink[1]), (0.08, 1.45, 0.24, 0.32, "paint#dcd6c4@0.12"), (-0.42, 1.18, 0.26, 0.2, ink[0]), (0.1, 1.17, 0.3, 0.2, WHITE_))]  # pin board
    elif kind == 3: [flat(u - 0.3, u + 0.3, 0.9, 2.5, ink[i % 2], 0.03) for i, u in enumerate((-0.7, 0.0, 0.7))]  # felt panels against the echo
    elif kind == 4:  # three small frames: old class years
        for u in (-0.6, 0.0, 0.6): flat(u - 0.24, u + 0.24, 1.3, 1.95, "paint#2a2624@0.1", 0.02); flat(u - 0.2, u + 0.2, 1.34, 1.91, "paint#ebe5d6@0.05", 0.024); flat(u - 0.13, u + 0.13, 1.5, 1.8, ink[(int(u * 10) + n) % 3], 0.028)
    else:  # fire point: hose box and plan
        m.box(tuple(min(a, b_) for a, b_ in zip(q(-0.35, 0.95, 0), q(0.35, 1.75, 0.14))), tuple(max(a, b_) for a, b_ in zip(q(-0.35, 0.95, 0), q(0.35, 1.75, 0.14))), "paint#a5291f@0.1") if abs(face[0]) > 0.99 or abs(face[1]) > 0.99 else None; flat(-0.27, 0.27, 1.03, 1.67, "paint#c23a2c@0.05", 0.144); flat(-0.14, 0.14, 1.3, 1.44, WHITE_, 0.147); flat(0.5, 0.85, 1.3, 1.75, WHITE_, 0.012); flat(0.55, 0.8, 1.42, 1.62, ink[0], 0.016)
last = []; count = 0
for n, (p, k, face, (x, y), w, z0) in enumerate(SIDES):
    if k > 4 or abs(z0 - L[k]) > 0.05 or any(j == k and math.dist(a, (x, y)) < 5.0 and f_ == face for j, a, f_ in last): continue
    r = (-face[1], face[0]); e = min(w / 2, 1.0)
    if not clear_((x - r[0] * e + face[0] * 0.004, y - r[1] * e + face[1] * 0.004, z0 + 0.95), (x + r[0] * e + face[0] * 0.25, y + r[1] * e + face[1] * 0.25, z0 + 2.4)): continue
    hangs(k, x, y, face, (n * 7 + k) % 11 + (n // 5)); last.append((k, (x, y), face)); count += 1
print("walls: hung", count)
