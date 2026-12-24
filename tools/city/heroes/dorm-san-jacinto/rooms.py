"""What a student hall is made of indoors: lean walls, panel doors, beds with slats, desks, washrooms, boards, washers.
Shared by San Jacinto, Alamito and Cibolo. Everything is drawn in a Frame (science-kit/lab.py): u along the wall, v away from it.
A piece of furniture stands with its back on v = 0 of its own frame and looks toward +v.
"""
import math
import random

import lab
from kit import Arch, Facade

NAVY, NAVYEDGE = "canvas#26304c@0.15", "canvas#1a2136@0.15"
BLACKMETAL, MAPLE, MAPLEDARK, SLAT = "paint#201f20@0.1", "lumber#c59a63@0.05", "lumber#a87f4d@0.05", "lumber#cfae7c@0.1"
WHITE, CHROME, DARK, PAPER = "paint#eceae4@0.05", "steel#b9bdbf@0.05", "paint#26262a@0.1", "paint#eee9dc@0.05"
EXITRED, BULB = "paint#ff3a2a@0!0.9", ("paint#ffd9a0@0!0.9", "paint#ff8a5a@0!0.8", "paint#9fd0ff@0!0.8", "paint#a8e29a@0!0.8")
CLOTHS = ("canvas#7b2e3a@0.2", "canvas#3f5d75@0.2", "canvas#b98b3f@0.2", "canvas#5b6b52@0.2", "canvas#cfc8ba@0.2", "canvas#6a4a6b@0.2")
CARD = "paint#a98256@0.15"


class Rooms:
    def __init__(self, hall, wall, skirt, trim, door, inset, doorbuild="woodDoor"):
        self.h, self.kit, self.b = hall, hall.kit, hall.inside
        self.WALL, self.SKIRT, self.TRIM, self.DOOR, self.INSET, self.doorbuild = wall, skirt, trim, door, inset, doorbuild
        self.n = 0; self.bands = []

    def tag(self, what): self.n += 1; return f"{what}.{self.n}"
    def floor(self, x, y, z): return self.b.on(x, y, z)

    # ---- Walls. A wall runs from a to b with its left side on the left hand.
    def wall(self, name, a, b, z0, z1, k, doors=(), thick=0.14, left=1, right=1, step=4.6, build="drywall", trim=True, supports=None, ends=(0, 0)):
        """`doors`: dicts with at, wide, high, leaf ('shut', 'open' or None), swing (1 opens to the left side), hinge (0 or 1), look.
        `left` and `right` are a material, 1 for the common wall colour, or 0 for a side nobody can see."""
        L = math.dist(a, b); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); yaw = math.atan2(d[1], d[0]); t = thick / 2; cells_, s = [], 0.0
        for q in sorted(doors, key=lambda q: q["at"]):
            lo, hi = max(q["at"] - q["wide"] / 2 - 0.25, s), min(q["at"] + q["wide"] / 2 + 0.25, L)
            if lo - s > 0.02: cells_.append((s, lo, None))
            cells_.append((lo, hi, q)); s = hi
        if L - s > 0.02: cells_.append((s, L, None))
        i = 0; made = []
        for lo, hi, q in cells_:
            n = 1 if q else max(1, math.ceil((hi - lo) / step - 0.05))
            for j in range(n):
                u0, u1 = lo + (hi - lo) * j / n, lo + (hi - lo) * (j + 1) / n; mid, h = (u0 + u1) / 2, (z0 + z1) / 2
                hole = q and [q["at"] - q["wide"] / 2 - mid, z0 - h, q["at"] + q["wide"] / 2 - mid, z0 + q["high"] - h]
                p = self.kit.panel(f"{name}.{i}", "partition", build, (a[0] + d[0] * mid, a[1] + d[1] * mid, h), yaw, 0.0, (u1 - u0, z1 - z0, thick), k, opening=hole, supports=supports); i += 1; made.append(p)
                m = p.mesh((a[0], a[1], 0.0), True)
                for out, mat in ((1, left), (-1, right)):
                    mat = mat(a[0] + d[0] * mid, a[1] + d[1] * mid) if callable(mat) else mat
                    if not mat: continue
                    mat = self.WALL if mat == 1 else mat; y = t * out
                    if q:
                        s0, s1, top = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]
                        m.upright([(u0, z0), (s0, z0), (s0, z1), (u0, z1)], y, mat, out); m.upright([(s1, z0), (u1, z0), (u1, z1), (s1, z1)], y, mat, out); m.upright([(s0, top), (s1, top), (s1, z1), (s0, z1)], y, mat, out)
                        if trim:
                            w = q.get("casing", 0.07); e = y + 0.012 * out
                            m.upright([(s0 - w, z0), (s0, z0), (s0, top + w), (s0 - w, top + w)], e, self.TRIM, out); m.upright([(s1, z0), (s1 + w, z0), (s1 + w, top + w), (s1, top + w)], e, self.TRIM, out); m.upright([(s0, top), (s1, top), (s1, top + w), (s0, top + w)], e, self.TRIM, out)
                    else:
                        m.upright([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], y, mat, out)
                        if self.SKIRT and trim: m.upright([(u0, z0), (u1, z0), (u1, z0 + 0.12), (u0, z0 + 0.12)], y + 0.008 * out, self.SKIRT, out)
                        self.bands.append((p, k, (a[0] + d[0] * mid - d[1] * y, a[1] + d[1] * mid + d[0] * y), (-d[1] * out, d[0] * out), u1 - u0, z0))
                if q:
                    s0, s1, top = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]; e = t + 0.012
                    for s_, n_ in ((s0, 1), (s1, -1)): m.quad((s_, -e, z0), (s_, e, z0), (s_, e, top), (s_, -e, top), self.TRIM, (n_, 0, 0))
                    m.quad((s0, -e, top), (s1, -e, top), (s1, e, top), (s0, e, top), self.TRIM, (0, 0, -1))
                    self.leaf(p, m, q, a, d, yaw, z0, t, k, f"{name}.{i}")
                if (lo, j) == (0.0, 0) and ends[0]: m.quad((0, -t, z0), (0, t, z0), (0, t, z1), (0, -t, z1), self.WALL, (-1, 0, 0))
                if abs(hi - L) < 1e-6 and j == n - 1 and ends[1]: m.quad((L, -t, z0), (L, t, z0), (L, t, z1), (L, -t, z1), self.WALL, (1, 0, 0))
        return made

    def leaf(self, p, m, q, a, d, yaw, z0, t, k, name):
        kind = q.get("leaf")
        if not kind: return
        w, hh, two = q["wide"], q["high"], q.get("two"); mat = q.get("look", self.DOOR)
        if kind == "shut":
            c = (a[0] + d[0] * q["at"], a[1] + d[1] * q["at"]); g = self.kit.panel(name + "d", "door", q.get("build", self.doorbuild), (*c, z0 + hh / 2), yaw, 0.0, (w, hh, 0.05), k).mesh((c[0], c[1], z0), True); F = lab.Frame()
            for o in q.get("faces", (1, -1)): self._face(g, lab.Frame(-w / 2 * o, 0.022 * o, 0 if o > 0 else math.pi), w, hh, mat, q)
            return
        for part in ((0, 1) if two else (q.get("hinge", 0),)):  # it stands open, a little short of a right angle
            wide = w / 2 if two else w; s = q["at"] + (w / 2 if part else -w / 2); side = q.get("swing", 1); turn = math.radians(q.get("angle", 86)); dx = math.cos(turn) * (-1 if part else 1); G = lab.Frame(s, t * side, math.atan2(math.sin(turn) * side, dx))
            for o in (1, -1): self._face(m, lab.Frame(*G(0 if o > 0 else wide, 0.02 * o), G.angle + (0 if o > 0 else math.pi)), wide, hh - 0.02, mat, q, z0 + 0.01)
            m.face([G(wide, -0.02, z0 + 0.01), G(wide, 0.02, z0 + 0.01), G(wide, 0.02, z0 + hh - 0.01), G(wide, -0.02, z0 + hh - 0.01)], mat, G.way(1, 0))

    def _face(self, m, F, w, hh, mat, q, z=0.0):
        """One side of a leaf, looking toward +v of F: four raised panels, or a wired glass slot, and a steel handle."""
        up = lambda u0, z0, u1, z1, v, mt: m.face([F(u0, v, z + z0), F(u1, v, z + z0), F(u1, v, z + z1), F(u0, v, z + z1)], mt, F.way(0, 1))
        up(0, 0, w, hh, 0, mat); style = q.get("panels", "four")
        if style == "four":
            up(0.13 * w, 0.2, 0.87 * w, 0.93 * hh, 0.004, self.INSET); up(0.46 * w, 0.2, 0.54 * w, 0.93 * hh, 0.007, mat); up(0.13 * w, 0.42 * hh, 0.87 * w, 0.5 * hh, 0.0071, mat)
        elif style == "slot": up(w - 0.26, 0.95, w - 0.12, 1.75, 0.006, "paint#6f8288@0.05"); up(0.1, 0.12, w - 0.1, 0.4, 0.006, CHROME)
        elif style == "half": up(0.14, 1.0, w - 0.14, hh - 0.16, 0.006, "paint#7d9096@0.05")
        if q.get("knob", True): up(w - 0.1, 0.98, w - 0.05, 1.1, 0.03, CHROME)

    def quadon(self, m, F, u0, z0, u1, z1, v, mat): m.face([F(u0, v, z0), F(u1, v, z0), F(u1, v, z1), F(u0, v, z1)], mat, F.way(0, 1))
    def flat(self, m, F, u0, v0, u1, v1, z, mat): m.face([F(u0, v0, z), F(u1, v0, z), F(u1, v1, z), F(u0, v1, z)], mat, (0, 0, 1))

    # ---- Bedroom furniture.
    def bed(self, m, F, z, state="bare", metal=True, seed=0, blanket=None):
        """Back (long side) on v = 0, 2.03 long, 0.97 deep. bare, slats, made, messy."""
        r = random.Random(seed); L, D = 2.03, 0.97; mat = BLACKMETAL if metal else MAPLE; box = lambda a, b, mt, skip="": F.box(m, a, b, mt, skip)
        for s in (-1, 1):
            x0, x1 = s * L / 2, s * (L / 2 - 0.045)
            for v in (0.0, D - 0.05): box((x0, v, z), (x1, v + 0.05, z + 0.92), mat, "z-" if v else "z- y-")
            for zz, hh in ((0.36, 0.1), (0.8, 0.09)) if metal else ((0.3, 0.55),): box((x0, 0.05, z + zz), (x1, D - 0.05, z + zz + hh), mat, "y- y+ z-")
        box((-L / 2 + 0.045, D - 0.05, z + 0.36), (L / 2 - 0.045, D - 0.02, z + 0.44), mat, "x- x+ z- y-")
        gone = state == "slats"
        n = 11 if gone else 4
        for i in range(n):  # the slats show where the mattress is gone, and at its foot
            u = -L / 2 + 0.12 + (L - 0.24) * i / 10 if gone else L / 2 - 0.12 - 0.09 * i; self.flat(m, F, u - 0.035, 0.05, u + 0.035, D - 0.05, z + 0.43, SLAT)
        if gone: return
        top, sh = z + 0.6, 0.0 if state in ("made", "messy") else r.choice((0.0, 0.0, 0.16)); u0, u1 = -L / 2 + 0.05, L / 2 - 0.05 - sh
        box((u0, 0.04, z + 0.44), (u1, D - 0.02, top), NAVY, "z- y-")
        if state == "bare": self.quadon(m, F, u0, top - 0.09, u1, top - 0.075, D - 0.014, NAVYEDGE); return
        cloth = blanket or CLOTHS[seed % len(CLOTHS)]; sheet = "canvas#dcd8cd@0.1"
        box((u0 + 0.06, 0.16, top), (u0 + 0.5, D - 0.2, top + 0.11), "canvas#e6e2d8@0.1", "z-")
        if state == "made":
            a = u0 + 0.62; self.flat(m, F, a - 0.16, 0.03, a, D, top + 0.012, sheet); box((a, 0.03, top - 0.2), (u1 + 0.02, D + 0.01, top + 0.03), cloth, "z- y-"); self.quadon(m, F, u0, z + 0.44, a, top, D - 0.01, sheet)
        else:  # thrown back, one corner on the floor
            self.flat(m, F, u0 + 0.5, 0.04, u1, D - 0.02, top + 0.008, sheet); e = u0 + 0.95
            pts = [[F(e + (u1 - e) * i / 4, v + 0.05 * math.sin(i * 2.1 + seed), z + zz + 0.03 * math.sin(i * 1.7 + j)) for i in range(5)] for j, (v, zz) in enumerate(((0.12, 0.66), (0.4, 0.74), (0.75, 0.69), (D + 0.03, 0.6), (D + 0.12, 0.3), (D + 0.3, 0.03)))]
            m.grid(pts, cloth, (0, 0, 1))

    def desk(self, m, F, z, stuff="", maple=True, seed=0):
        """1.07 x 0.61."""
        w, d, hh = 1.07, 0.61, 0.76; t, s = (MAPLE, MAPLEDARK) if maple else ("paint#8b8378@0.1", BLACKMETAL)
        F.box(m, (-w / 2, 0.0, z + hh - 0.035), (w / 2, d, z + hh), t, "y-"); m.face([F(-w / 2, 0, z + hh - 0.035), F(w / 2, 0, z + hh - 0.035), F(w / 2, d, z + hh - 0.035), F(-w / 2, d, z + hh - 0.035)], s, (0, 0, -1))
        for u in (-w / 2 + 0.02, w / 2 - 0.05): F.box(m, (u, 0.03, z), (u + 0.03, d - 0.03, z + hh - 0.035), s, "z- z+ y-")
        F.box(m, (-w / 2 + 0.05, 0.1, z + hh - 0.15), (w / 2 - 0.05, d - 0.05, z + hh - 0.035), t, "x- x+ z+ y-"); self.quadon(m, F, -0.07, z + hh - 0.1, 0.07, z + hh - 0.085, d - 0.035, CHROME)
        top = z + hh; r = random.Random(seed + 5)
        if "books" in stuff:
            u = -0.45
            for i in range(5): w_ = r.uniform(0.03, 0.055); F.box(m, (u, 0.05, top), (u + w_, 0.24, top + r.uniform(0.2, 0.27)), CLOTHS[(seed + i) % 6], "z- y-"); u += w_ + 0.004
        if "paper" in stuff: self.flat(m, F, 0.05, 0.2, 0.26, 0.49, top + 0.004, PAPER); self.flat(m, F, 0.16, 0.12, 0.37, 0.41, top + 0.007, PAPER)
        if "laptop" in stuff: F.box(m, (-0.17, 0.2, top), (0.17, 0.43, top + 0.02), "paint#4a4c50@0.05", "z-"); m.face([F(-0.17, 0.2, top + 0.02), F(0.17, 0.2, top + 0.02), F(0.17, 0.12, top + 0.24), F(-0.17, 0.12, top + 0.24)], "paint#1c2733@0.05", F.way(0, 1)); m.face([F(-0.17, 0.195, top + 0.02), F(0.17, 0.195, top + 0.02), F(0.17, 0.115, top + 0.24), F(-0.17, 0.115, top + 0.24)], "paint#4a4c50@0.05", F.way(0, -1))
        if "lamp" in stuff: m.tube(F(0.4, 0.14, top), F(0.4, 0.14, top + 0.34), 0.012, BLACKMETAL, 4, caps=False); m.lathe([(0.075, 0.0), (0.04, 0.12)], F(0.4, 0.14, top + 0.3), "paint#e4c48c@0!0.35", 6)
        if "mug" in stuff: m.lathe([(0.035, 0.0), (0.038, 0.09), (0.0, 0.085)], F(-0.3, 0.4, top), CLOTHS[seed % 6], 6)

    def dresser(self, m, F, z, out=0, maple=True, seed=0):
        """Three drawers, 0.76 wide. `out` pulls one of them open."""
        w, d, hh = 0.76, 0.5, 0.76; t, s = (MAPLE, MAPLEDARK) if maple else ("paint#8b8378@0.1", "paint#6f685e@0.1")
        F.box(m, (-w / 2, 0, z), (w / 2, d, z + hh), t, "z- y-")
        for i in range(3):
            z0 = z + 0.06 + 0.23 * i; e = 0.012
            if out and i == out - 1: e = 0.24; F.box(m, (-w / 2 + 0.04, d, z0), (w / 2 - 0.04, d + e, z0 + 0.19), t, "y- z+"); self.flat(m, F, -w / 2 + 0.05, d, w / 2 - 0.05, d + e - 0.01, z0 + 0.12, CLOTHS[seed % 6])
            else: self.quadon(m, F, -w / 2 + 0.03, z0, w / 2 - 0.03, z0 + 0.21, d + e, s)
            self.quadon(m, F, -0.08, z0 + 0.11, 0.08, z0 + 0.13, d + e + 0.02, CHROME)

    def chair(self, m, F, z, mat=MAPLE, seat=None):
        """Wooden desk chair. It looks toward +v; the back is at v = 0."""
        F.box(m, (-0.21, 0.03, z + 0.42), (0.21, 0.45, z + 0.46), seat or mat, "z-"); F.box(m, (-0.21, 0.0, z + 0.62), (0.21, 0.03, z + 0.88), mat, "z-")
        for s in (-1, 1):
            F.box(m, (s * 0.21, 0.0, z), (s * 0.175, 0.035, z + 0.62), mat, "z- z+"); F.box(m, (s * 0.21, 0.41, z), (s * 0.175, 0.445, z + 0.42), mat, "z- z+")

    def poster(self, m, F, z, w=0.6, hh=0.84, seed=0, title=None):
        """Flat on the wall at v = 0. A few shapes instead of words, or one line of letters."""
        r = random.Random(seed); field = ("paint#1f3347@0.1", "paint#7b2e34@0.1", "paint#d9b36a@0.1", "paint#33504a@0.1", "paint#e4dccb@0.1", "paint#4c3a5c@0.1")[seed % 6]; ink = ("paint#d9b36a@0.1", "paint#ead9bf@0.1", "paint#5b2430@0.1", "paint#d7a35a@0.1", "paint#2f4a5c@0.1", "paint#c9d3d6@0.1")[seed % 6]
        self.quadon(m, F, -w / 2, z, w / 2, z + hh, 0.006, field); kind = r.randrange(4)
        if kind == 0:  # hills under a sun
            m.face([F(-w / 2, 0.009, z + 0.1), F(w / 2, 0.009, z + 0.1), F(w * 0.2, 0.009, z + hh * 0.45), F(-w * 0.15, 0.009, z + hh * 0.3)], ink, F.way(0, 1)); m.face([F(w * 0.12 + 0.09 * math.cos(i * 1.047), 0.009, z + hh * 0.7 + 0.09 * math.sin(i * 1.047)) for i in range(6)], ink, F.way(0, 1))
        elif kind == 1: [self.quadon(m, F, -w / 2 + 0.07, z + hh * (0.2 + 0.13 * i), w / 2 - 0.07 - 0.06 * (i % 3), z + hh * (0.26 + 0.13 * i), 0.009, ink) for i in range(5)]
        elif kind == 2: m.face([F(0.2 * math.cos(i * 0.785), 0.009, z + hh * 0.55 + 0.2 * math.sin(i * 0.785)) for i in range(8)], ink, F.way(0, 1)); self.quadon(m, F, -0.2, z + 0.08, 0.2, z + 0.12, 0.009, ink)
        else: m.face([F(0, 0.009, z + hh * 0.85), F(-w * 0.33, 0.009, z + hh * 0.3), F(0, 0.009, z + hh * 0.42), F(w * 0.33, 0.009, z + hh * 0.3)], ink, F.way(0, 1)); self.quadon(m, F, -0.18, z + 0.08, 0.18, z + 0.13, 0.009, ink)
        if title: m.text(title, F(0, 0.01, z + 0.05), 0.09, ink, 0.002, right=F.way(-1, 0), fit=w)

    def lightstring(self, m, a, b, n=9, lit=True, sag=0.12, seed=0, fallen=False, out=None):
        """Coloured bulbs on a wire between two points near a wall."""
        pts = []
        for i in range(n + 1):
            t = i / n; drop = sag * math.sin(math.pi * (t * 2 % 1)) + (1.1 * t * t if fallen else 0); pts.append(tuple(a[j] + (b[j] - a[j]) * t - (drop if j == 2 else 0) for j in range(3)))
        for i, (p, q) in enumerate(zip(pts, pts[1:])):
            looks = [out] if out else [((a[1] - b[1]) * o, (b[0] - a[0]) * o, 0) for o in (1, -1)]
            for o in looks: m.face([p, q, (q[0], q[1], q[2] - 0.012), (p[0], p[1], p[2] - 0.012)], "paint#2f3a30@0.1", o)
            c = BULB[(i + seed) % 4] if lit else "paint#8d8a84@0.05"; u = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*u) or 1; u = (u[0] / l * 0.022, u[1] / l * 0.022)
            for o in looks: m.face([(q[0], q[1], q[2]), (q[0] - u[0], q[1] - u[1], q[2] - 0.045), (q[0], q[1], q[2] - 0.09), (q[0] + u[0], q[1] + u[1], q[2] - 0.045)], c, o)

    def carton(self, m, F, z, w=0.45, d=0.36, hh=0.34, open_=False, fill=None):
        F.box(m, (-w / 2, 0, z), (w / 2, d, z + hh), CARD, "z- z+")
        if not open_: self.flat(m, F, -w / 2, 0, w / 2, d, z + hh, CARD); self.flat(m, F, -0.03, 0, 0.03, d, z + hh + 0.003, "paint#c9a878@0.1"); return
        self.flat(m, F, -w / 2, 0, w / 2, d, z + hh - 0.07, fill or CLOTHS[0])
        for s in (-1, 1):
            for o in (1, -1): m.face([F(s * w / 2, 0, z + hh), F(s * w / 2, d, z + hh), F(s * (w / 2 + 0.13), d, z + hh - 0.06), F(s * (w / 2 + 0.13), 0, z + hh - 0.06)], CARD, (0, 0, o))

    def suitcase(self, m, F, z, open_=True, seed=0):
        c = ("paint#31424e@0.15", "canvas#6c2f33@0.2", "paint#4a4d43@0.15")[seed % 3]
        F.box(m, (-0.36, 0, z), (0.36, 0.48, z + (0.13 if open_ else 0.26)), c, "z- z+" if open_ else "z-")
        if not open_: F.box(m, (-0.1, 0.48, z + 0.1), (0.1, 0.51, z + 0.14), DARK); return
        F.box(m, (-0.36, -0.1, z + 0.05), (0.36, 0.0, z + 0.52), c, "z-")
        for i, (u, v, w, d) in enumerate(((-0.33, 0.03, 0.3, 0.2), (0.0, 0.03, 0.32, 0.24), (-0.33, 0.25, 0.34, 0.2), (0.04, 0.29, 0.28, 0.16))): F.box(m, (u, v, z + 0.05), (u + w, v + d, z + 0.13 + 0.03 * (i % 2)), CLOTHS[(seed + i) % 6], "z-")
        m.grid([[F(-0.3 + 0.2 * i, 0.4 + 0.12 * j, z + max(0.01, 0.17 - 0.08 * j)) for i in range(3)] for j in range(3)], CLOTHS[(seed + 4) % 6], (0, 0, 1))

    def heap(self, m, F, z, seed=0, n=2):
        """Clothes left on the floor."""
        r = random.Random(seed)
        for i in range(n):
            u, v = r.uniform(-0.3, 0.3), r.uniform(0, 0.4); s = r.uniform(0.2, 0.3); a = r.uniform(0, 3); ring = [(u + s * math.cos(a + t * 1.257) * (0.7 + 0.3 * (t % 2)), v + s * math.sin(a + t * 1.257) * 0.8) for t in range(5)]
            for p, q in zip(ring, ring[1:] + ring[:1]): m.face([F(*p, z + 0.004), F(*q, z + 0.004), F(u, v, z + 0.09)], CLOTHS[(seed + i) % 6], (0, 0, 1))

    def bag(self, m, F, z, seed=0): m.lathe([(0.22, 0.0), (0.26, 0.18), (0.05, 0.5), (0.08, 0.58)], F(0, 0.26, z), ("paint#1f2022@0.05", "paint#dcdad2@0.1")[seed % 2], 5)

    def fridge(self, m, F, z, open_=False):
        F.box(m, (-0.24, 0, z), (0.24, 0.46, z + 0.84), "paint#2a2b2e@0.05", "z- y-" + (" y+" if open_ else ""))
        if open_:
            for zz in (0.06, 0.4, 0.8): self.flat(m, F, -0.21, 0.05, 0.21, 0.44, z + zz, WHITE)
            self.quadon(m, F, -0.22, z + 0.05, 0.22, z + 0.8, 0.06, WHITE); F.box(m, (0.24, 0.46, z + 0.03), (0.28, 0.92, z + 0.82), "paint#2a2b2e@0.05", "z-")
        else: self.quadon(m, F, -0.22, z + 0.56, 0.22, z + 0.57, 0.465, CHROME)

    # ---- Living room.
    def sofa(self, name, F, z, k, w=1.9, mat="canvas#40587a@0.2", mark="canvas#8fa3b8@0.2", set_=None, pattern=True, inside=True):
        """The blue sofa with small diamonds. A panel of its own, so you can hide behind it."""
        c = F(0, 0.42); p = self.kit.panel(name, "parapet", "woodFloor", (*c, z + 0.41), F.angle, 0, (w, 0.82, 0.84), k, set=set_, surface="cloth", health=70); m = p.mesh((c[0], c[1], z), inside); G = lab.Frame(0, -0.42)
        box = lambda a, b, mt, s="": G.box(m, a, b, mt, s); wood = MAPLEDARK
        box((-w / 2 + 0.14, 0.0, 0.1), (w / 2 - 0.14, 0.78, 0.28), mat, "z- x- x+")
        for s in (-1, 1): box((s * w / 2, 0.0, 0.06), (s * (w / 2 - 0.14), 0.84, 0.6), mat, "z-")
        box((-w / 2 + 0.14, 0.0, 0.28), (w / 2 - 0.14, 0.24, 0.82), mat, "z- x- x+")
        n = max(1, round((w - 0.28) / 0.8)); e = (w - 0.28) / n
        for i in range(n):
            u = -w / 2 + 0.14 + e * i; box((u + 0.01, 0.2, 0.28), (u + e - 0.01, 0.83, 0.44), mat, "z- y-"); m.face([G(u + 0.02, 0.36, 0.44), G(u + e - 0.02, 0.36, 0.44), G(u + e - 0.02, 0.22, 0.86), G(u + 0.02, 0.22, 0.86)], mat, (0, 1, 0.3))
            if pattern:
                for a in range(3):
                    for q in (0, 1): x = u + e * (a + 0.5) / 3; y0, z0 = (0.5 + 0.09 * (a % 2), 0.443) if q else (0.31 - 0.03 * (a % 2), 0.6 + 0.09 * (a % 2)); g = 0.055; m.face([G(x - g, y0, z0), G(x, y0 - (g if q else -0.018), z0 - (0 if q else g)), G(x + g, y0, z0), G(x, y0 + (g if q else -0.018), z0 + (0 if q else g))] if q else [G(x - g, y0 + 0.004, z0), G(x, y0 + 0.022, z0 - g), G(x + g, y0 + 0.004, z0), G(x, y0 - 0.014, z0 + g)], mark, (0, 0, 1) if q else (0, 1, 0.3))
        return p

    def lowtable(self, m, F, z, w=0.9, d=0.5, hh=0.42, mat=MAPLE, stuff=0):
        F.box(m, (-w / 2, -d / 2, z + hh - 0.04), (w / 2, d / 2, z + hh), mat);
        for u in (-w / 2 + 0.03, w / 2 - 0.08): F.box(m, (u, -d / 2 + 0.03, z), (u + 0.05, d / 2 - 0.03, z + hh - 0.04), MAPLEDARK, "z- z+")
        if stuff: self.flat(m, F, -0.3, -0.15, -0.09, 0.12, z + hh + 0.004, PAPER); F.box(m, (0.06, -0.12, z + hh), (0.26, 0.14, z + hh + 0.05), CLOTHS[stuff % 6], "z-"); m.lathe([(0.035, 0.0), (0.038, 0.1), (0.0, 0.09)], F(0.34, 0.1, z + hh), CLOTHS[(stuff + 2) % 6], 6)

    def screen(self, m, F, z, w=0.95):
        """A low stand with a television on it, or without."""
        F.box(m, (-0.6, 0, z), (0.6, 0.4, z + 0.5), MAPLEDARK, "z- y-"); self.flat(m, F, -0.6, 0, 0.6, 0.4, z + 0.501, MAPLE)
        if w: F.box(m, (-w / 2, 0.12, z + 0.56), (w / 2, 0.16, z + 0.56 + w * 0.56), DARK); self.quadon(m, F, -w / 2 + 0.02, z + 0.58, w / 2 - 0.02, z + 0.54 + w * 0.56, 0.163, "paint#11161c@0.02"); F.box(m, (-0.12, 0.08, z + 0.5), (0.12, 0.22, z + 0.56), DARK, "z- z+")

    # ---- Washroom.
    def checker(self, m, F, u0, v0, u1, v1, z, one="tileFloor#d9cfbc@0.1", two="tileFloor#692f36@0.1", t=0.42):
        """Tiles in dark red and cream, laid over the floor."""
        self.flat(m, F, u0, v0, u1, v1, z + 0.004, one); nu, nv = max(1, round((u1 - u0) / t)), max(1, round((v1 - v0) / t)); a, b = (u1 - u0) / nu, (v1 - v0) / nv
        for i in range(nu):
            for j in range(nv):
                if (i + j) % 2: self.flat(m, F, u0 + a * i, v0 + b * j, u0 + a * (i + 1), v0 + b * (j + 1), z + 0.008, two)

    def vanity(self, m, F, z, w=1.35, body="planks#4a3226@0.1", top="granite#cfc6b8@0.05", stuff=0):
        d = 0.52; F.box(m, (-w / 2, 0, z + 0.1), (w / 2, d - 0.03, z + 0.82), body, "z- z+ y-"); F.box(m, (-w / 2, 0, z + 0.82), (w / 2, d, z + 0.86), top, "z- y-"); self.quadon(m, F, -w / 2, z, w / 2, z + 0.1, d - 0.09, DARK)
        for i in (-1, 0, 1): self.quadon(m, F, i * w / 3 - w / 6 + 0.02, z + 0.14, i * w / 3 + w / 6 - 0.02, z + 0.78, d - 0.022, "planks#5a3e2f@0.1")
        ring = [(0.21 * math.cos(i * 0.785), 0.27 + 0.15 * math.sin(i * 0.785)) for i in range(8)]; m.face([F(*q, z + 0.864) for q in ring], WHITE, (0, 0, 1)); m.face([F(q[0] * 0.75, 0.27 + (q[1] - 0.27) * 0.75, z + 0.867) for q in ring], "paint#b9bdbb@0.05", (0, 0, 1)); F.box(m, (-0.015, 0.06, z + 0.86), (0.015, 0.2, z + 1.02), CHROME, "z- y-")
        self.quadon(m, F, -w / 2 + 0.05, z + 1.05, w / 2 - 0.05, z + 1.95, 0.012, "paint#9fb0b4@0"); self.quadon(m, F, -w / 2 + 0.02, z + 1.02, w / 2 - 0.02, z + 1.98, 0.006, CHROME); F.box(m, (-0.45, 0, z + 2.03), (0.45, 0.07, z + 2.11), "paint#fff3dc@0!0.45", "y-")
        if stuff: F.box(m, (0.34, 0.1, z + 0.86), (0.4, 0.16, z + 1.04), CLOTHS[stuff % 6], "z-"); m.lathe([(0.035, 0.0), (0.04, 0.1), (0.0, 0.09)], F(-0.42, 0.14, z + 0.86), CLOTHS[(stuff + 1) % 6], 5)

    def toilet(self, m, F, z):
        F.box(m, (-0.2, 0, z + 0.4), (0.2, 0.18, z + 0.8), WHITE, "z- y-"); ring = [(0.18 * math.cos(i * 0.785), 0.42 + 0.24 * math.sin(i * 0.785)) for i in range(8)]
        m.face([F(*q, z + 0.42) for q in ring], WHITE, (0, 0, 1))
        for p, q in zip(ring, ring[1:] + ring[:1]): m.face([F(p[0] * 0.55, 0.36 + (p[1] - 0.42) * 0.6, z), F(q[0] * 0.55, 0.36 + (q[1] - 0.42) * 0.6, z), F(*q, z + 0.42), F(*p, z + 0.42)], WHITE, F.way(p[0] + q[0], p[1] + q[1] - 0.84))

    def tub(self, m, F, z, L=1.78, curtain=0, seed=0):
        """Long side on v = 0; the curtain hangs along v = 0.76."""
        d = 0.76; F.box(m, (-L / 2, 0, z), (L / 2, d, z + 0.42), WHITE, "z- z+ y-"); g = 0.07; a, b = (-L / 2, 0), (L / 2, d); c, e = (-L / 2 + g, g), (L / 2 - g, d - g)
        for q in (((a[0], a[1]), (b[0], a[1]), (e[0], c[1]), (c[0], c[1])), ((b[0], a[1]), (b[0], b[1]), (e[0], e[1]), (e[0], c[1])), ((b[0], b[1]), (a[0], b[1]), (c[0], e[1]), (e[0], e[1])), ((a[0], b[1]), (a[0], a[1]), (c[0], c[1]), (c[0], e[1]))): m.face([F(*w, z + 0.42) for w in q], WHITE, (0, 0, 1))
        self.flat(m, F, *c, *e, z + 0.12, "paint#d5d3cc@0.1"); self.quadon(m, F, -0.05, z + 2.0, 0.05, z + 2.08, 0.1, CHROME)
        m.beam(F(-L / 2, d, z + 2.0), F(L / 2, d, z + 2.0), 0.02, 0.02, CHROME, caps=False)
        if curtain:
            w = L * curtain; u = -L / 2; n = 6
            for o in (1, -1): m.grid([[F(u + w * i / n, d + 0.05 * (1 if i % 2 else -1) * 0.7 + 0.002 * o, zz) for i in range(n + 1)] for zz in (z + 0.15, z + 1.98)], ("canvas#d8d3c4@0.1", "canvas#a9bcc4@0.1", "canvas#b98f8a@0.1")[seed % 3], F.way(0, o))

    # ---- Corridor.
    def exit(self, m, F, z, two=True, right=True):
        """The red sign under the ceiling, across the corridor: it hangs in the middle of F, seen from both sides."""
        F.box(m, (-0.19, -0.03, z - 0.22), (0.19, 0.03, z), DARK, "z+");
        for o in (1, -1) if two else (1,):
            G = lab.Frame(*F(0, 0.032 * o), F.angle + (0 if o > 0 else math.pi)); self.quadon(m, G, -0.175, z - 0.205, 0.175, z - 0.015, 0.0, "paint#2a0f0d@0.05"); m.text("EXIT", G(0, 0.003, z - 0.17), 0.12, EXITRED, 0.002, right=G.way(-1, 0), fit=0.36)

    def firedoor(self, name, F, half, z, z1, k, shut=False):
        """A double fire door across a corridor whose middle line is u of F, held open against the walls. half: from the middle line to the corridor wall."""
        w = 1.5; q = {"at": half, "wide": w, "high": 2.2, "leaf": "shut" if shut else "open", "two": True, "panels": "slot", "look": "paint#7a5a42@0.1", "angle": 88, "swing": 1, "build": "metalDoor", "knob": False}
        return self.wall(name, F(0, half), F(0, -half), z, z1, k, [q], thick=0.14)

    def cork(self, m, F, z, w=1.7, hh=1.05, seed=0, title=None, fit=1.4):
        """A notice board with a wooden frame. Papers, a bare patch where the rest was taken down."""
        r = random.Random(seed); F.box(m, (-w / 2, 0, z), (w / 2, 0.035, z + hh), MAPLEDARK, "y-"); self.quadon(m, F, -w / 2 + 0.05, z + 0.05, w / 2 - 0.05, z + hh - 0.05, 0.037, "paint#a5835a@0.2"); n = r.randrange(4, 8)
        for i in range(n):
            u = -w / 2 + 0.12 + (w - 0.36) * (i + r.random() * 0.5) / n; zz = z + r.uniform(0.12, hh - 0.52 - (0.16 if title else 0)); a, b = r.choice(((0.21, 0.29), (0.21, 0.29), (0.15, 0.2), (0.3, 0.22))); self.quadon(m, F, u, zz, u + a, zz + b, 0.041, (PAPER, PAPER, "paint#d9c25f@0.05", "paint#a9c3cf@0.05", "paint#d79a86@0.05")[r.randrange(5)]); self.quadon(m, F, u + 0.03, zz + b * 0.62, u + a - 0.04, zz + b * 0.8, 0.044, ("paint#5b2430@0.1", "paint#33424e@0.1")[i % 2]);
        if title: m.text(title, F(0, 0.04, z + hh - 0.19), 0.1, WHITE, 0.003, right=F.way(-1, 0), fit=fit)

    def wreath(self, m, F, z, r=0.17):
        pts = lambda q: [(q * math.cos(i * 0.785), q * math.sin(i * 0.785)) for i in range(8)]; o, n = pts(r), pts(r * 0.55)
        for i in range(8): j = (i + 1) % 8; m.face([F(o[i][0], 0.012, z + o[i][1]), F(o[j][0], 0.012, z + o[j][1]), F(n[j][0], 0.03, z + n[j][1]), F(n[i][0], 0.03, z + n[i][1])], ("paint#3f5b3a@0.2", "paint#4a6842@0.2")[i % 2], F.way(0, 1))
        m.face([F(-0.07, 0.035, z - r * 0.9), F(0.07, 0.035, z - r * 0.9), F(0.0, 0.035, z - r * 0.55)], "paint#a02c2c@0.05", F.way(0, 1))

    def bin(self, m, F, z, mat="paint#3c4a55@0.1"): m.lathe([(0.13, 0.0), (0.16, 0.36), (0.13, 0.34), (0.0, 0.05)], F(0, 0.18, z), mat, 6)

    # ---- Laundry.
    def washer(self, m, F, z, dryer=False, open_=False, dark=False):
        """White front-loader, 0.69 wide; a dryer stands on top of another."""
        w, d = 0.69, 0.76; W_ = WHITE if not dark else "paint#c9c7c0@0.1"
        for lift in ((0.0, 0.98) if dryer else (0.0,)):
            zz = z + lift; F.box(m, (-w / 2, 0, zz + 0.02), (w / 2, d, zz + 0.96), W_, "z-" + (" y-" if dryer else "")); self.quadon(m, F, -w / 2 + 0.03, zz + 0.8, w / 2 - 0.03, zz + 0.92, d + 0.004, "paint#4b5358@0.05"); self.quadon(m, F, 0.1, zz + 0.83, 0.26, zz + 0.89, d + 0.007, "paint#9fc4cf@0!0.12")
            for r, v, mt in ((0.25, 0.006, CHROME), (0.19, 0.01, "paint#1d2429@0.02")): m.face([F(r * math.cos(i * 0.628), d + v, zz + 0.44 + r * math.sin(i * 0.628)) for i in range(10)], mt, F.way(0, 1))
            if open_: m.face([F(-0.25 - 0.36 * math.sin(0.4) * (1 - math.cos(i * 0.628)) / 2 * 1.0, d + 0.02 + 0.24 * (1 - math.cos(i * 0.628)), zz + 0.44 + 0.24 * math.sin(i * 0.628)) for i in range(10)], CHROME, F.way(1, 0.4)); m.face([F(-0.255 - 0.36 * math.sin(0.4) * (1 - math.cos(i * 0.628)) / 2 * 1.0, d + 0.02 + 0.24 * (1 - math.cos(i * 0.628)), zz + 0.44 + 0.24 * math.sin(i * 0.628)) for i in range(10)], CHROME, F.way(-1, -0.4))

    # ---- The army: what stands in the set `occupied`.
    def oc(self, name, F, z, k, w, d, hh, draw, build="woodPost", kind="parapet", **more):
        c = F(0, d / 2); p = self.kit.panel(name, kind, build, (*c, z + hh / 2), F.angle, 0, (w, hh, d), k, set="occupied", **more); m = p.mesh((c[0], c[1], z), True); draw(m, lab.Frame(0, -d / 2)); return p

    def cot(self, name, F, z, k, seed=0):
        """A soldier's kit on the bare mattress and beside the bed: rolled blanket, helmet, pack, a crate for a table."""
        def draw(m, G):
            G.box(m, (-0.3, 0, 0), (0.3, 0.42, 0.42), "lumber#7c6440@0.35", "z-")
            for u in (-0.2, 0.2): G.box(m, (u - 0.03, -0.012, 0), (u + 0.03, 0.432, 0.432), "lumber#5d4a2e@0.35", "z-")
            m.lathe([(0.14, 0.0), (0.13, 0.08), (0.08, 0.14), (0.0, 0.16)], G(-0.1, 0.2, 0.43), "steel#5a5f55@0.3", 7)
            m.tube(G(0.16, 0.12, 0.43), G(0.16, 0.12, 0.62), 0.045, "steel#8f8a78@0.3", 6); m.lathe([(0.03, 0.62), (0.05, 0.7), (0.02, 0.78)], G(0.16, 0.12, 0.0), "paint#ffcf8a@0!0.8", 6)
        p = self.oc(name, F, z, k, 0.6, 0.42, 0.43, draw); self.kit.light((*F(0.16, 0.3), z + 0.9), "#ffbf7a", 160, 4.5, "occupied", flicker=0.3); return p

    def pack(self, m, G, z):
        """Rucksack with a rolled blanket on top, leaning on the wall."""
        c = ("canvas#5c5a41@0.4", "canvas#6e6a4c@0.4"); G.box(m, (-0.19, 0.02, z), (0.19, 0.26, z + 0.5), c[0], "z- y-"); G.box(m, (-0.13, 0.26, z + 0.06), (0.13, 0.34, z + 0.3), c[1], "z- y-"); m.tube(G(-0.26, 0.14, z + 0.58), G(0.26, 0.14, z + 0.58), 0.085, "canvas#7a5b3c@0.4", 6)

    def musket(self, m, a, b):
        """A long gun leaning from a (butt) to b (muzzle)."""
        t = lambda s: tuple(a[i] + (b[i] - a[i]) * s for i in range(3)); m.beam(a, t(0.28), 0.05, 0.1, "planks#5a3d28@0.3"); m.beam(t(0.26), t(0.72), 0.04, 0.045, "planks#5a3d28@0.3"); m.beam(t(0.3), b, 0.022, 0.022, "steel#6b6d6f@0.3")
