"""Commons from outside: stone and render, the arch and its red doors, the balcony, iron, lamps, steps, the yard."""
import math

from kit import Arch, clip
from lab import *  # noqa: F401,F403
from roofs import downpipes
import pieces as P

COPPER, RED, STEPS, CONC = "paint#6b4230@0.45", "paint#a51f1c@0.12", "tileFloor#6e2a22@0.3", "concrete#bdb4a3@0.45"
FRONTS = {"hn": 6.98, "hr": 6.98, "wn": 5.72, "en": 5.72, "ws": 5.72, "es": 5.72, "ee": 5.72, "ww": 5.72}


def rest(p, f, k, s0, s1):
    """An upper wall stands on the wall below it, not on the slab over the rock beside it: then the outer walls carry the roof."""
    p.span = (s0, s1); under = [q for q in f.kit.panels if q.kind == "wall" and q.name.startswith(f"{f.name}.{k - 1}.") and q.span[1] > s0 + 0.1 and q.span[0] < s1 - 0.1]
    if under: p.props["supports"] = ",".join(q.name for q in under)


def stones(f, s0, s1, lo, hi, o, m, upright=True, wide=0.0):
    """Joints on the stone of one bay, from the ground up."""
    c = (s0 + s1) / 2 if not o or "at" not in o else o["at"]; hole = o and (c - o["w"] / 2 - wide, lo + o.get("sill", 0), c + o["w"] / 2 + wide, lo + o.get("sill", 0) + o["h"] + wide); x, y, _ = f.point((s0 + s1) / 2, 0.3, 0); P.courses(m, f, s0, s1, max(lo, LAND(x, y) - 0.2), hi, hole, upright=upright)
    return hole


def bay(plain, f, k, i, s0, s1, lo, hi, o, *r):
    p = plain(f, k, i, s0, s1, lo, hi, o, *r); rest(p, f, k, s0, s1); m = f.mesh(p); stone, trim = "concrete#cfc4ab@0.4", "stucco#cdbf9f@0.45"
    if lo > 3 and f.name not in ("ce2", "bk2", "ge"): m.box((s0, 0, lo - 0.08), (s1, 0.07, lo + 0.1), trim, "y- x- x+")
    if lo > 3 and f.name in ("lw2", "hw", "he"): m.box((s0, 0, 7.02), (s1, 0.12, 7.2), trim, "y- x- x+")
    if lo > 3 and f.name in FRONTS: P.corbels(m, s0 + 0.02, s1 - 0.02, FRONTS[f.name], 0.62, trim, "stucco#eee5d0@0.4")
    if lo < 3 and f.name != "ge": stones(f, s0, s1, lo, min(hi, 3.22), o, m, f.name in FRONTS or f.name in ("hw", "he"))
    if o and o.get("grille"): c = (s0 + s1) / 2; P.grille(m, c, lo + o["sill"], o["w"], o["h"], bars=6)
    if o and f.name == "ge":  # the glass gallery: steel posts and a solid foot
        m.box((s0, 0, lo - 0.3), (s1, 0.08, lo + 0.14), "stucco#cdbf9f@0.45", "y- x- x+"); m.box((s0 - 0.05, 0, lo + 0.14), (s0 + 0.05, 0.07, hi), "paint#2f3432@0.15", "y- z-")
    return p


def pavilion(plain, f, k, i, s0, s1, lo, hi, o, *r):
    p = plain(f, k, i, s0, s1, lo, hi, o, *r); rest(p, f, k, s0, s1); m = f.mesh(p); trim = "stucco#cdbf9f@0.45"
    hole = stones(f, s0, s1, lo, min(hi, 6.72), o, m, wide=0.46 if o and o.get("round") else 0.0)
    if k == 1: P.drips(m, s0, s1, 6.72, f"{f.name}{s0:.1f}", 1.9 if f.name == "pn" else 1.0, hole=None if not o or o.get("round") is None else hole)
    if o and not o.get("round"): P.drips(m, hole[0], hole[2], hole[1] - 0.05, f"{f.name}{s0:.1f}s", 0.7)
    if o and o.get("grille"): P.grille(m, (s0 + s1) / 2, lo + o["sill"], o["w"], o["h"])
    if k == 1:
        m.box((s0, 0, 7.24), (s1, 0.12, 7.32), trim, "y- x- x+ z+"); m.box((s0, 0, 6.72), (s1, 0.1, 6.8), trim, "y- x- x+")
        m.upright([(s0, 6.8), (s1, 6.8), (s1, 7.24), (s0, 7.24)], 0.008, "clayTile#4a2019@0.4"); n = max(1, round((s1 - s0) / 0.44)); w = (s1 - s0) / n; t = 0.045
        for j in range(n):  # the red tile lattice
            a, c = s0 + w * j, s0 + w * (j + 1); z0, z1 = 6.8, 7.24; [m.upright(q, 0.05, "clayTile#b5583c@0.35") for q in ([(a, z0), (a + t, z0), (c, z1), (c - t, z1)], [(c - t, z0), (c, z0), (a + t, z1), (a, z1)], [(a + w / 2 - t / 2, z0), (a + w / 2 + t / 2, z0), (a + w / 2 + t / 2, z1), (a + w / 2 - t / 2, z1)])]
        m.box((s0, 0, lo - 0.06), (s1, 0.07, lo + 0.12), trim, "y- x- x+")
    return p


def outdoors(p):
    """Stairs and rails of the kits are drawn as rooms. Out here they have to show from the street."""
    p.meshes = {(o, False, t): m for (o, _, t), m in p.meshes.items()}; return p


def front_arch(g):
    kit, MID, F, YF, HALF, SPRING = (g[k] for k in ("kit", "MID", "F", "YF", "HALF", "SPRING")); trim = "limestone" and "ledgestone#cfc3a6@0.35"; trim = "stucco#d3c6a8@0.4"
    p = next(q for q in kit.panels if q.name == "pn.1.1"); f = next(x for x in g["pv"].facades if x.name == "pn"); m = f.mesh(p); c = MID - g["PX0"]; A = lambda w, n=34: Arch(c, HALF + w, F + SPRING, "round", n=n).at(); ar = Arch(c, HALF, F + SPRING, "round", n=20); deep = 1.45
    m.band(A(0.1), A(0.0), 0, 0.1, trim); m.band(A(0.38), A(0.1), 0, 0.06, "concrete#c9bb9b@0.45", joints=17); m.band(A(0.45), A(0.38), 0, 0.12, trim)
    for i in range(17):  # carved leaves, one on each stone
        a = math.pi * (i + 0.5) / 17; q = HALF + 0.24; x, z = c - q * math.cos(a), F + SPRING + q * math.sin(a); ring = [(x + 0.1 * math.cos(t * math.pi / 3 + a), z + 0.1 * math.sin(t * math.pi / 3 + a)) for t in range(6)]
        for u, v in zip(ring, ring[1:] + ring[:1]): m.face([(u[0], 0.062, u[1]), (v[0], 0.062, v[1]), (x, 0.125, z)], trim, ((u[0] + v[0]) / 2 - x, 0.3, (u[1] + v[1]) / 2 - z))
    for s in (-1, 1):  # half columns with a cap under the arch
        x = c + s * (HALF + 0.24); m.box((x - 0.22, 0, F), (x + 0.22, 0.13, F + 0.3), trim, "y- z-"); m.tube((x, 0.03, F + 0.3), (x, 0.03, F + SPRING - 0.24), 0.13, "concrete#c9bb9b@0.45", 10, caps=False); m.box((x - 0.17, 0, F + SPRING - 0.24), (x + 0.17, 0.16, F + SPRING - 0.12), trim, "y-"); m.box((x - 0.23, 0, F + SPRING - 0.12), (x + 0.23, 0.2, F + SPRING), trim, "y-")
    m.reveal(ar, F, -deep, -0.44, "stucco#eee5d0@0.3", bottom="tileFloor#6e2a22@0.25")
    # The door wall deep in the arch, with a fan of glass over two red leaves.
    w, hh = 1.15, 2.52; q = f.panel("porch.door", c - 2.0, c + 2.0, F, 7.28, "block", 0.2, 2, out=-deep, opening=(c - w, F, c + w, F + hh)); n = f.mesh(q); full = ar.outline(F); wood = "planks#4a2f22@0.15"
    for part in (clip(clip(full, 0, 1, F + hh), 1, 0, c - w), clip(clip(full, 0, 1, F + hh), -1, 0, -(c + w))): n.upright(part, -deep, "stucco#eee5d0@0.3")
    fan = clip(full, 0, -1, -(F + hh)); n.upright(fan, -deep - 0.02, P.PANE); [n.beam((c, -deep + 0.01, F + hh), (c - 1.12 * math.cos(t), -deep + 0.01, F + hh + min(1.12 * math.sin(t), 0.52)), 0.05, 0.05, wood, up=(0, 1, 0)) for t in (0.45, 0.85, 1.2, 1.57, 1.94, 2.29, 2.69)]; n.box((c - 1.2, -deep, F + hh - 0.06), (c + 1.2, -deep + 0.07, F + hh + 0.07), wood)
    r = f.mesh(q, True); H = 7.28
    for u, v, a, z in ((c - 2.0, c - w, F, H), (c + w, c + 2.0, F, H), (c - w, c + w, F + hh, H)): r.upright([(u, a), (v, a), (v, z), (u, z)], -deep - 0.2, g["WALL"], -1)
    for s in (-1, 1): r.box((c + s * w - 0.06, -deep - 0.24, F), (c + s * w + 0.06, -deep - 0.19, F + hh + 0.1), wood, "z-")
    d = f.panel("porch.leaves", c - w, c + w, F, F + hh, "woodDoor", 0.08, 2, kind="door", out=-deep - 0.05); k = f.mesh(d); y = -deep - 0.05
    for s in (-1, 1):
        a, e = sorted((c + s * 0.012, c + s * (w - 0.02))); k.box((a, y - 0.07, F + 0.02), (e, y, F + hh - 0.02), RED); mid = (a + e) / 2
        for i, (z0, z1) in enumerate(((0.16, 0.72), (0.82, 1.38), (1.5, 2.32))):
            for u0, u1 in ((a + 0.1, mid - 0.04), (mid + 0.04, e - 0.1)):
                for yy, o in ((y, 1), (y - 0.07, -1)):
                    if i < 2: n0, n1 = (yy + 0.004 * o, yy + 0.02 * o); k.upright([(u0, F + z0), (u1, F + z0), (u1, F + z1), (u0, F + z1)], n0, "paint#7d1513@0.2", o); k.upright([(u0 + 0.05, F + z0 + 0.06), (u1 - 0.05, F + z0 + 0.06), (u1 - 0.05, F + z1 - 0.06), (u0 + 0.05, F + z1 - 0.06)], n1, RED, o)
                    else:
                        for j in range(2): zz = F + z0 + (z1 - z0) * j / 2; k.upright([(u0 + 0.03, zz + 0.04), (u1 - 0.03, zz + 0.04), (u1 - 0.03, zz + 0.38), (u0 + 0.03, zz + 0.38)], yy + 0.004 * o, "glass#c9a56a!1", o)
        k.box((c + s * 0.07 - 0.02, y, F + 0.95), (c + s * 0.07 + 0.02, y + 0.07, F + 1.3), "paint#b08a3c@0.2"); [k.box((min(c + s * 0.5, e if s > 0 else a), y, F + z), (max(c + s * 0.5, e if s > 0 else a), y + 0.015, F + z + 0.05), P.IRON) for z in (0.75, 1.42)]
    for s in (-1, 1): x0 = MID + s * (HALF + 0.12); z = 7.28; kit.panel(f"porch.side{s}", "wall", "block", (x0, YF - 0.95, (F + z) / 2), math.pi / 2, 0, (0.98, z - F, 0.2), 2)


def fan_steps(g, x, y0, y1, z0, z1, n, wide0, wide1, name="frontsteps"):
    """Steps that spread toward the lawn: each tread a little wider than the one above."""
    s, kit = g["s"], g["kit"]; rise, run = z1 - z0, y1 - y0; long = math.hypot(rise, run); tilt = math.atan2(rise, run); cuts = 2; w = wide0 / cuts; gst = run / (n - 1); hh = rise / n
    for c in range(cuts):
        off = -wide0 / 2 + w * (c + 0.5); mid = (x + off, (y0 + y1) / 2, (z0 + z1) / 2); nrm = (0, rise / long, run / long)
        p = kit.panel(f"{name}.{c}", "stair", "concrete", tuple(mid[i] - nrm[i] * 0.15 for i in range(3)), 0, tilt, (w, long, 0.3), 0); m = P.Held(p)
        for i in range(n):
            k = wide0 + (wide1 - wide0) * i / (n - 1); a, e = max(-k / 2, off - w / 2), min(k / 2, off + w / 2); y = y1 - gst * i; z = z0 + hh * i; low = 0.5 if i == 0 else 0
            m.quad((x + a, y, z - low), (x + e, y, z - low), (x + e, y, z + hh), (x + a, y, z + hh), STEPS, (0, 1, 0)); m.box((x + a, y - 0.03, z + hh - 0.03), (x + e, y + 0.03, z + hh), "tileFloor#8d3a2e@0.25", "x- x+ y-")
            if i < n - 1: m.quad((x + a, y - gst, z + hh), (x + e, y - gst, z + hh), (x + e, y, z + hh), (x + a, y, z + hh), STEPS, (0, 0, 1))
            for o, u in ((-1, a), (1, e)):
                if abs(abs(u) - k / 2) < 0.01: m.quad((x + u, y - gst - 0.02, z0 - 0.6), (x + u, y, z0 - 0.6), (x + u, y, z + hh), (x + u, y - gst - 0.02, z + hh), STEPS, (o, 0, 0))


def concrete_bench(g, x, y, turn=0.0):
    z = g["land"](x, y)
    def draw(m, w, d, h):
        m.box((-w / 2, -d / 2, h / 2 - 0.11), (w / 2, d / 2, h / 2), CONC); [m.box((u - 0.12, -d / 2 + 0.06, -h / 2 - 0.2), (u + 0.12, d / 2 - 0.06, h / 2 - 0.11), CONC, "z- z+") for u in (-w / 2 + 0.3, w / 2 - 0.3)]
    g["s"].block(x - 0.95, y - 0.24, x + 0.95, y + 0.24, z, z + 0.46, CONC, turn=turn, draw=draw)


def build(g):
    kit, b, s, h, land, C, M, crew = (g[k] for k in ("kit", "b", "s", "h", "land", "C", "M", "CREW")); F, U, PX0, PX1, MID, YF, YB, YR, STONE, RENDER, TRIM, XE, YS = (g[k] for k in ("F", "U", "PX0", "PX1", "MID", "YF", "YB", "YR", "STONE", "RENDER", "TRIM", "XE", "YS")); IR = {"top": P.IRON, "bars": P.IRON, "steel": True}
    # Upper storey of the pavilion: piers, a lintel, a wall behind the balcony.
    w = 0.62; bay_ = (PX1 - PX0 - w) / 3; f = Facade(kit, "bf", (PX0, YF), (PX1, YF), 1, 1); L = f.length
    for i in range(4):
        c = w / 2 + bay_ * i; p = f.panel(f"pier.{i}", c - w / 2, c + w / 2, U - 0.04, 10.15, "limestone", w, 3, kind="column"); m = f.mesh(p); m.box((c - w / 2, -w, U - 0.04), (c + w / 2, 0, 10.15), STONE, "z- z+")
        for z0, z1, e in ((U - 0.04, U + 0.2, 0.06), (9.72, 9.86, 0.05), (9.86, 10.15, 0.1)): m.box((c - w / 2 - e, -w - e, z0), (c + w / 2 + e, e, z1), TRIM)
    for i in range(3): a, c = w / 2 + bay_ * i, w / 2 + bay_ * (i + 1); a, c = (0 if i == 0 else a), (L if i == 2 else c); p = f.panel(f"lintel.{i}", a, c, 10.15, 10.55, "limestone", 0.55, 4); f.mesh(p).box((a, -0.55, 10.15), (c, 0, 10.55), TRIM, "x- x+ z+")
    for i in range(3): a, c = f.point(w + bay_ * i, -0.3), f.point(bay_ * (i + 1), -0.3); outdoors(b.rail(f"balrail.{i}", a[:2], c[:2], U, 3, 1.05, IR))
    fr = dict(w=1.5, h=2.45, door=True, cols=2, rows=1, frame="paint#4a2f22@0.2", deep=0.1, reveal=TRIM)
    up = Shell(h, [U], 10.55, RENDER, 0.35, "limestone", first=3); n = PX1 - PX0; win = dict(w=1.2, h=1.5, sill=0.9, cols=2, rows=2, frame="paint#4a2f22@0.2", deep=0.2, reveal=TRIM, shelf=TRIM)
    kit.upper = up
    up.run("ub", (PX0, YB), (PX1, YB), (0,), lambda k, L_: [(0, n / 3 + 0.02, dict(fr, at=2.1)), (n / 3 + 0.02, 2 * n / 3, fr), (2 * n / 3, n, dict(win, deep=0.1))])
    up.run("uw", (PX0, YR), (PX0, YB), (0,), lambda k, L_: [(0, L_, win)], (0, 1)); up.run("ue", (PX1, YB), (PX1, YR), (0,), lambda k, L_: [(0, L_, win)], (1, 0))
    for tag, x, o in (("w", PX0, 1), ("e", PX1, -1)):
        a, c = ((x, YB), (x, YF - w)) if o > 0 else ((x, YF - w), (x, YB)); outdoors(b.rail(f"balside.{tag}", (x + o * 0.3, YB), (x + o * 0.3, YF - w), U, 3, 1.05, IR))
        q = Facade(kit, f"side{tag}", a, c); p = q.panel(f"sidelintel.{tag}", 0, q.length, 10.15, 10.55, "limestone", 0.4, 4); q.mesh(p).box((0, -0.4, 10.15), (q.length, 0, 10.55), TRIM, "x- x+ z+")
        y0 = g["cut"](PX0) + 0.1; a, c = ((x, y0), (x, YR)) if o > 0 else ((x, YR), (x, y0)); q = Facade(kit, f"tri{tag}", a, c); zs = [g["roofz"](y0) - 0.12, g["roofz"](YR) - 0.12][::o]; pts = [(0, zs[0]), (q.length, zs[1]), (q.length, 10.65), (0, 10.65)]; lo = min(zs); mid = (lo + 10.65) / 2
        p = q.panel(f"cheek.{tag}", 0, q.length, lo, 10.65, "limestone", 0.35, 3, supports="u1.0" if o > 0 else "u1.6", outline=[round(v, 4) for u, z in pts for v in (u - q.length / 2, z - mid)]); [q.mesh(p).upright(pts, y_, RENDER, n_) for y_, n_ in ((0, 1), (-0.35, -1))]
    for p in kit.panels:
        if p.name.startswith("bal."): x0, x1 = p.center[0] - p.props["size"][0] / 2, p.center[0] + p.props["size"][0] / 2; m = p.mesh((0, 0, 0)); m.box((x0, YF, U - 0.3), (x1, YF + 0.16, U - 0.01), TRIM, "y- x- x+"); m.box((x0, YF, U - 0.36), (x1, YF + 0.1, U - 0.3), TRIM, "y- x- x+")
    front_arch(g)
    # The cloakroom's own little front, one grilled window.
    p = next(q for q in kit.panels if q.name == "cloak.n"); m = P.Held(p); c = p.center; z0, z1 = F, 5.6; x0, x1 = -5.26, PX0
    q = Facade(kit, "cloakn", (x0, 23.84), (x1, 23.84)); mm = q.mesh(p); a = Arch(1.65, 0.55, 5.35, "flat"); mm.pierced(0, x1 - x0, F, 5.75, 0, RENDER, a, 4.25); mm.reveal(a, 4.25, -0.4, 0, TRIM); P.grille(mm, 1.65, 4.25, 1.1, 1.1); mm.box((0, 0, F - 0.08), (x1 - x0, 0.07, F + 0.1), TRIM, "y-"); mm.upright([(0, F), (x1 - x0, F), (x1 - x0, 5.75), (0, 5.75)], -0.41, g["WALL"], -1)
    p.props["opening"] = [1.65 - (x1 - x0) / 2 - 0.55, 4.25 - (F + 5.6) / 2, 1.65 - (x1 - x0) / 2 + 0.55, 5.35 - (F + 5.6) / 2]; p.center = ((x0 + x1) / 2, 23.64, (F + 5.6) / 2); p.yaw = 0.0
    pw = next(q for q in kit.panels if q.name == "cloak.w"); q = Facade(kit, "cloakw", (x0, 20.9), (x0, 23.84)); pw.center, pw.yaw = (x0 + 0.2, 22.37, (F + 6.1) / 2), math.pi / 2; mm = q.mesh(pw); mm.face([(0, 0, F), (2.94, 0, F), (2.94, 0, 5.75), (0, 0, 7.6)], RENDER, (0, 1, 0)); mm.box((0, 0, F - 0.08), (2.94, 0.07, F + 0.1), TRIM, "y-"); q.mesh(pw, True).face([(0.4, -0.4, F), (2.54, -0.4, F), (2.54, -0.4, 5.9), (0.4, -0.4, 7.3)], g["WALL"], (0, -1, 0))
    # Copper pipes, lanterns.
    find = lambda name: next(f_ for sh_ in (g["sh"], g["pv"], g["lw"]) for f_ in sh_.facades if f_.name == name)
    for name, at, top in (("hn", [0.35], 7.0), ("hr", [0.3, 8.45], 7.0), ("wn", [0.4, 9.1], 5.7), ("en", [9.1], 5.7), ("lw2", [0.4, 15.0, 29.4], 7.0), ("hw", [6.8], 7.0), ("he", [12.4], 7.0), ("bk2", [4.6, 14.0, 20.4, 31.6], 6.9), ("pn", [0.35, 11.4], 6.7)):
        f = find(name)
        for a in at: x, y, _ = f.point(a, 0.5); downpipes(f, [a], max(land(x, y) - 0.1, -5), top, kit, COPPER)
    face = lambda name, a: (find(name).point(a, 0.0), (-find(name).dir[1], find(name).dir[0]))
    for name, a, z, cand in (("pn", 3.1, 5.35, 500), ("pn", 8.65, 5.35, 500), ("wn", 3.35, 5.2, 300), ("en", 3.0, 5.2, 300), ("hn", 4.1, 5.5, 0), ("hr", 4.4, 5.5, 0)):
        (x, y, _), out = face(name, a); p = min((q for q in kit.panels if q.kind == "wall" and q.name.startswith(name + ".") and q.center[2] > 4), key=lambda q: math.dist(q.center[:2], (x, y))); P.lantern(P.Held(p), (x, y, z), out, "outside" if cand else None, crew if cand else None, candela=cand)
    # Steps and landings at the doors.
    z0 = land(MID, 27.4); s.pad(MID - 1.9, YF, MID + 1.9, YF + 0.5, F, 0.9, STEPS, STEPS); s.pad(MID - 3.1, YF, MID - 1.9, YF + 0.5, F, 0.9, STEPS, STEPS); s.pad(MID + 1.9, YF, MID + 3.1, YF + 0.5, F, 0.9, STEPS, STEPS)
    fan_steps(g, MID, YF + 0.5, YF + 2.35, z0, F, 6, 8.2, 6.2)
    for o in (-1, 1): s.pipe_rail((MID + o * 1.5, YF + 0.5, F), (MID + o * 1.75, YF + 2.35, z0 + 0.12), posts=1.2)
    zw = land(-18.3, 22.4); s.pad(-19.5, 20.03, -17.1, 21.2, F, 0.8, STEPS, STONE); s.steps((-18.3, 22.1, zw), (-18.3, 21.2, F), 2.4, 4, STEPS, deep=0.4); s.pipe_rail((-19.4, 20.2, F), (-19.4, 21.2, F)); s.pipe_rail((-19.4, 21.2, F), (-19.4, 22.1, zw))
    ze = land(20.2, 23.4); s.pad(19.0, 19.55, 21.4, 20.8, F, 1.9, STEPS, STONE); s.steps((20.2, 23.3, ze), (20.2, 20.8, F), 2.2, 9, STEPS, deep=0.5); [s.pipe_rail((20.2 + o * 1.05, 20.8, F), (20.2 + o * 1.05, 23.3, ze)) for o in (-1, 1)]; s.pipe_rail((19.1, 19.7, F), (19.1, 20.8, F)); s.pipe_rail((21.3, 19.7, F), (21.3, 20.8, F))
    s.pad(-15.0, -13.9, -13.6, -11.4, M + 0.02, 0.5, CONC)
    # Fire stair from the gallery to the yard: two steep flights and a landing.
    IS, tread = {"top": "steel#5a5d5e@0.45", "bars": "steel#4a4c4d@0.45", "steel": True}, "corrugated#6d7070@0.5"; sx = 19.45; yd = g["Y5"] - g["pitch"] * 3.5; zf = land(sx, yd - 13.4); run = 5.55; zm = (F + zf) / 2; ps = []
    for i, (x, y, top) in enumerate(((18.75, yd + 0.7, F), (20.2, yd + 0.7, F), (18.75, yd - 0.75, F), (20.2, yd - 0.75, F), (18.75, yd - 0.9 - run, zm), (20.2, yd - 0.9 - run, zm), (18.75, yd - 2.1 - run, zm), (20.2, yd - 2.1 - run, zm))): zz = land(x, y) - 0.4; q = kit.panel(f"fire.p{i}", "column", "steelColumn", (x, y, (zz + top - 0.16) / 2), 0, 0, (0.14, top - 0.16 - zz, 0.14), 0); q.mesh((x, y, 0)).box((-0.06, -0.06, zz), (0.06, 0.06, top - 0.16), "steel#54585a@0.45", "z- z+"); ps.append(q.name)
    land_ = lambda name, y0, y1, z, sup: kit.slab(name, 18.6, y0, 20.3, y1, z, 0.16, "steelDeck", 1, tread, "steel#3f4244@0.4", edge="steel#54585a@0.45", inside=False, supports=",".join(sup))
    top = land_("fire.top", yd - 0.85, yd + 0.8, F, ps[:4]); mid = land_("fire.mid", yd - 0.85 - run - 1.35, yd - 0.85 - run, zm, ps[4:]); look = dict(tread=tread, riser="steel#4a4d4f@0.45", under="steel#3f4244@0.4", open_sides=(1, -1), build="steelDeck", rail=IS)
    outdoors(b.stairs("fire.a", (sx, yd - 0.85 - run, zm), (sx, yd - 0.85, F), 1.35, 1, supports=mid.name, **look)); outdoors(b.stairs("fire.b", (sx, yd - 2.2 - 2 * run, zf), (sx, yd - 2.2 - run, zm), 1.35, 0, **look))
    for name, a, c, z, sup in (("n", (18.65, yd + 0.74), (20.24, yd + 0.74), F, top), ("e", (20.24, yd + 0.74), (20.24, yd - 0.8), F, top), ("m", (20.24, yd - 0.85 - run), (20.24, yd - 2.2 - run), zm, mid)): outdoors(b.rail(f"fire.r{name}", a, c, z, 1, 1.05, IS, supports=sup.name))
    # The dock: a platform a truck can back up to, steps at one end, a ramp at the other, a steel canopy over it.
    y0, y1 = -27.3, YS; s.pad(-2.4, y0, 7.2, y1, C, 2.2, CONC, CONC); zs = land(9.6, -26.2); s.steps((9.35, -26.1, zs), (7.2, -26.1, C), 2.2, 8, CONC); s.pipe_rail((7.2, -27.25, C), (9.35, -27.25, zs)); zr = land(-9.4, -26.2) + 0.02; s.ramp((-9.4, -26.2, zr), (-2.4, -26.2, C), 2.0, CONC); s.pipe_rail((-9.4, -27.25, zr), (-2.4, -27.25, C)); s.pipe_rail((4.2, -27.22, C), (7.1, -27.22, C))
    pad = next(q for q in reversed(kit.panels) if q.name.startswith("pad.")); m = P.Held(pad)
    for x in (-1.8, 0.5, 1.5, 3.8): m.box((x - 0.12, y0 - 0.14, C - 0.55), (x + 0.12, y0, C - 0.1), "paint#1c1c1c@0.4")
    m.box((-2.4, y0 - 0.02, C - 0.12), (4.2, y0 + 0.12, C + 0.006), "paint#c9a02a@0.45", "z-")
    cs = []
    for x in (-2.2, 2.4, 7.0): q = kit.panel(f"canopy.p{x:.0f}", "column", "steelColumn", (x, -27.05, (C + 0.35) / 2), 0, 0, (0.14, 0.35 - C, 0.14), 1); q.mesh((x, -27.05, 0)).tube((0, 0, C), (0, 0, 0.35), 0.065, "paint#4c4f50@0.4", 8, caps=False); cs.append(q.name)
    for i, (a, c) in enumerate(((-2.5, 2.4), (2.4, 7.3))): kit.slab(f"canopy.{i}", a, -27.6, c, YS, 0.5, 0.15, "steelDeck", 2, "corrugated#77706a@0.55", "corrugated#8a857c@0.4", kind="roof", edge="paint#4c4f50@0.4", inside=False, supports=",".join(cs[i:i + 2]) + ",bk.0.4")
    [crew.lamp(x, -26.2, 0.1, "#ffd9a0", 700, 10, "outside") for x in (0.2, 5.6)]
    # The roof of the kitchen: silver ducts, fans and cooling units to hide behind, skylights over the gallery.
    top = lambda what, x, y, z, w_, d_, h_, build="metalSheet": crew.thing(what, x, y, z, w_, d_, h_, 3, kind="parapet", build=build, inside=False); Z = 6.95; silver, dull = "steel#c6c8c6@0.2", "steel#8f9493@0.35"
    for i, (x, y, w_, d_, h_) in enumerate(((1.4, -8, 0.8, 9.5, 0.75), (-1.0, -12.3, 4.0, 0.8, 0.75), (4.2, -4.0, 5.0 - 0.6, 0.8, 0.75))):
        m = top("duct", x, y, Z + 0.25, w_, d_, h_); m.box((-w_ / 2, -d_ / 2, 0), (w_ / 2, d_ / 2, h_), silver); n = round(max(w_, d_) / 1.2)
        for j in range(n + 1): t = -max(w_, d_) / 2 + max(w_, d_) * j / n; (m.box((-w_ / 2 - 0.03, t - 0.03, -0.03), (w_ / 2 + 0.03, t + 0.03, h_ + 0.03), dull) if d_ > w_ else m.box((t - 0.03, -d_ / 2 - 0.03, -0.03), (t + 0.03, d_ / 2 + 0.03, h_ + 0.03), dull)); (m.box((-0.05, t - 0.05, -0.25), (0.05, t + 0.05, 0), dull, "z- z+") if d_ > w_ else None)
    for x, y in ((-1.8, -5.5), (4.2, -9.5), (4.2, -14.5), (-1.6, -16.5)): m = top("fan", x, y, Z, 1.0, 1.0, 1.15); m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.45), dull, "z-"); m.lathe([(0.3, 0.45), (0.3, 0.7), (0.56, 0.78), (0.52, 1.0), (0.25, 1.15), (0.0, 1.16)], (0, 0, 0), silver, 14)
    for x, y in ((-0.6, -21), (3.6, -20.4)):
        m = top("cooler", x, y, Z, 2.4, 1.7, 1.5); m.box((-1.2, -0.85, 0.12), (1.2, 0.85, 1.5), "paint#b7b5aa@0.4", "z-"); [m.box((-1.1, o * 0.85 - 0.012, 0.3 + i * 0.15), (1.1, o * 0.85 + 0.012, 0.38 + i * 0.15), "paint#5c5f5c@0.3", "x- x+") for o in (-1, 1) for i in range(7)]; [m.lathe([(0.46, 1.5), (0.46, 1.6), (0.4, 1.6), (0.4, 1.52), (0.0, 1.52)], (u, 0, 0), "paint#3a3d3c@0.3", 14) for u in (-0.58, 0.58)]
    for i in range(6): m = crew.thing("skylight", 17.1, 2.2 - i * 4.6, 6.6, 1.5, 1.9, 0.42, 3, kind="parapet", build="glass", inside=False); m.box((-0.75, -0.95, 0), (0.75, 0.95, 0.2), "paint#cfcdc4@0.3", "z-"); [m.face(q, P.SHEEN, n) for q, n in (([(-0.68, -0.88, 0.2), (0.0, -0.88, 0.42), (0.0, 0.88, 0.42), (-0.68, 0.88, 0.2)], (-1, 0, 2)), ([(0.68, -0.88, 0.2), (0.0, -0.88, 0.42), (0.0, 0.88, 0.42), (0.68, 0.88, 0.2)], (1, 0, 2)))]; [m.face([(-0.68, v, 0.2), (0.68, v, 0.2), (0, v, 0.42)], "paint#cfcdc4@0.3", (0, v, 0)) for v in (-0.88, 0.88)]
    # The chimney of the hall's fireplace stands outside its east wall.
    for name, z0, z1, wd, st in (("chim.0", -2.4, F, 2.2, 0), ("chim.1", F, 7.0, 2.0, 2), ("chim.2", 7.0, 11.0, 1.4, 3)):
        x1 = XE + (0.95 if st < 3 else 0.85); x0 = XE if st < 3 else XE - 0.05; p = kit.panel(name, "wall", "limestone", ((x0 + x1) / 2, 13.5, (z0 + z1) / 2), math.pi / 2, 0, (wd, z1 - z0, x1 - x0), st, supports={0: None, 2: "chim.0", 3: "chim.1"}[st]); m = P.Held(p); m.box((x0, 13.5 - wd / 2, z0), (x1, 13.5 + wd / 2, z1), STONE, "z-" + (" x-" if st < 3 else ""))
        if st == 3: m.box((x0 - 0.1, 13.5 - wd / 2 - 0.1, z1 - 0.5), (x1 + 0.1, 13.5 + wd / 2 + 0.1, z1 - 0.35), TRIM); m.box((x0 + 0.05, 13.0, z1), (x1 - 0.05, 14.0, z1 + 0.35), "brickOld#6c4334@0.6"); m.box((x0 - 0.08, 12.85, z1 + 0.35), (x1 + 0.08, 14.15, z1 + 0.45), "clayTile#a9593b@0.45")
    grounds(g)


def grounds(g):
    s, kit, land, crew = g["s"], g["kit"], g["land"], g["CREW"]
    # The lawn in front: benches, black lanterns with red banners, the sign on two posts, beds along the wall.
    for x, y, t in ((-1.6, 28.6, 0.12), (9.6, 28.4, -0.12), (-9.5, 24.0, 0.0), (13.6, 26.2, 0.0)): concrete_bench(g, x, y, t)
    for x, y, t in ((-0.6, 31.2, 0), (8.6, 31.0, 0), (-12.4, 27.4, 0.1), (17.0, 27.0, -0.1)): s.lamp(x, y, land(x, y), 1, 2 if x == 8.6 else 0, turn=t, circuit="walk")
    x, y = -7.2, 29.4; z = land(x, y)
    def sign(m, w, d, h):
        b = -h / 2
        for u in (-w / 2 + 0.09, w / 2 - 0.09): m.box((u - 0.07, -0.07, b - 0.3), (u + 0.07, 0.07, h / 2), "planks#4a3526@0.3", "z-"); m.lathe([(0.1, h / 2), (0.1, h / 2 + 0.04), (0.0, h / 2 + 0.14)], (u, 0, 0), P.IRON, 6)
        m.box((-w / 2 + 0.16, -0.04, b + 0.72), (w / 2 - 0.16, 0.04, h / 2 - 0.08), "paint#501214@0.15")
        for o in (1, -1): r = (-o, 0, 0); m.text("COMMONS HALL", (0, 0.041 * o, h / 2 - 0.42), 0.21, "paint#e9e2d0@0.1", 0.004, right=r, fit=w - 0.4, font="serif"); m.box((-w / 2 + 0.3, 0.041 * o, h / 2 - 0.53), (w / 2 - 0.3, 0.046 * o, h / 2 - 0.515), "paint#c9a45a@0.1"); m.text("DINING   KITCHEN   MEETING ROOMS", (0, 0.041 * o, h / 2 - 0.68), 0.075, "paint#e9e2d0@0.1", 0.003, right=r, fit=w - 0.4); m.text(NAMES_(g), (0, 0.041 * o, h / 2 - 0.84), 0.06, "paint#c9a45a@0.1", 0.003, right=r, fit=w - 0.4)
    s.block(x - 1.15, y - 0.08, x + 1.15, y + 0.08, z, z + 1.75, CONC, turn=0.06, build="woodDoor", draw=sign)
    for i, (x0, x1, y0) in enumerate(((-12.9, -9.9, 21.1), (-9.4, -6.0, 21.1), (10.4, 13.6, 21.1), (14.2, 18.2, 21.1), (-1.6, 0.2, 25.65), (7.6, 9.4, 25.65))): z = land((x0 + x1) / 2, y0 + 0.5); s.planter(x0, y0, x1, y0 + 0.95, z, 0.42, "concrete#c4b594@0.5", "stucco#cdbf9f@0.45", seed=i + 2)
    # The yard behind: bins, pallets, gas bottles, a grease tank, all pushed out of the trucks' way.
    for i, (x, y, t, col) in enumerate(((11.6, -27.4, 0.05, "paint#37503f@0.5"), (13.9, -27.2, -0.04, "paint#37503f@0.5"), (16.3, -27.9, 0.1, "paint#4a5a6a@0.5"))):
        z = land(x, y)
        def dumpster(m, w, d, h, col=col):
            b = -h / 2; m.box((-w / 2, -d / 2, b + 0.15), (w / 2, d / 2, h / 2 - 0.25), col); [m.box((u - 0.04, -d / 2 - 0.05, b + 0.15), (u + 0.04, d / 2 + 0.05, h / 2 - 0.25), col, "z-") for u in (-w / 2 + 0.15, 0, w / 2 - 0.15)]; m.face([(-w / 2, -d / 2, h / 2 - 0.25), (w / 2, -d / 2, h / 2 - 0.25), (w / 2, d / 2, h / 2), (-w / 2, d / 2, h / 2)], "paint#1d1f20@0.3", (0, -0.2, 1)); [m.face([(u, -d / 2, h / 2 - 0.25), (u, d / 2, h / 2 - 0.25), (u, d / 2, h / 2)], col, (u, 0, 0)) for u in (-w / 2, w / 2)]; m.upright([(-w / 2, h / 2 - 0.25), (w / 2, h / 2 - 0.25), (w / 2, h / 2), (-w / 2, h / 2)], d / 2, col); [m.tube((u, v, b), (u, v, b + 0.16), 0.08, "paint#1d1f20@0.3", 7) for u in (-w / 2 + 0.2, w / 2 - 0.2) for v in (-d / 2 + 0.2, d / 2 - 0.2)]
        s.block(x - 0.95, y - 0.65, x + 0.95, y + 0.65, z, z + 1.45, col, turn=t, build="metalSheet", draw=dumpster)
    z = land(-6.8, -28.6)
    def stack(m, w, d, h): [P.pallet(m, 0, 0, -h / 2 + i * 0.135, 0.03 * (i % 3 - 1)) for i in range(int(h / 0.135))]
    s.block(-7.4, -29.1, -6.2, -28.1, z, z + 0.95, CONC, build="woodPost", draw=stack); z = land(-8.4, -28.9); s.block(-9.0, -29.4, -7.8, -28.4, z, z + 0.55, CONC, turn=0.3, build="woodPost", draw=stack)
    def milk(m, w, d, h): [m.box((-w / 2 + 0.34 * i, -d / 2 + 0.02 * k, -h / 2 + 0.29 * k), (-w / 2 + 0.34 * i + 0.32, d / 2 - 0.02 * k, -h / 2 + 0.29 * k + 0.27), ("paint#2f4d7a@0.3", "paint#7a2a26@0.3", "paint#8d8f8a@0.3")[(i + k) % 3]) for i in range(3) for k in range(4 - i)]
    s.block(6.0, -25.35, 7.05, -25.0, C_(g), C_(g) + 1.18, CONC, build="woodPost", draw=milk)
    z = land(-14.5, -4.6)
    def meters(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2), "paint#56624f@0.4", "z-"); m.box((-w / 2 - 0.05, -d / 2 - 0.05, h / 2 - 0.06), (w / 2 + 0.05, d / 2 + 0.05, h / 2), "paint#475241@0.4"); m.upright([(-0.25, -0.1), (0.25, -0.1), (0.25, 0.25), (-0.25, 0.25)], d / 2 + 0.005, "paint#d8b52e@0.2"); m.text("DANGER", (0, d / 2 + 0.006, 0.04), 0.08, "paint#1d1d1d@0.1", 0.003, right=(-1, 0, 0), fit=0.48)
    s.block(-15.7, -5.5, -14.5, -4.0, z, z + 1.35, CONC, build="metalSheet", turn=math.pi / 2, draw=meters)
    # Under the arcade: where the kitchen staff sit.
    for x, y, t in ((17.0, -13.2, math.pi / 2), (17.0, -17.4, math.pi / 2)): concrete_bench(g, x, y, t)
    z = land(16.2, -20.6); s.block(15.95, -21.2, 16.5, -20.0, z, z + 0.95, CONC, build="woodPost", turn=0, draw=lambda m, w, d, h: [m.lathe([(0.2, -h / 2), (0.27, h / 2 - 0.1), (0.28, h / 2)], (0, v, 0), "steel#8e9294@0.4", 12) or m.lathe([(0.0, h / 2 + 0.06), (0.29, h / 2)], (0, v, 0), "steel#8e9294@0.4", 12) for v in (-0.3, 0.32)])


def C_(g): return g["C"]


def NAMES_(g):
    from kit import NAMES
    return NAMES["TEXAS STATE UNIVERSITY"]
