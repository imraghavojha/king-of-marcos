"""One side of the square as a row of real lots that share party walls. Block axes: seen from the street, left is +x."""
import math

import furnish as F
import props as P
from square_kit import M, Matrix, Square

pi = math.pi
CEIL, TIN = "drywall#ece6d8@0.05", "paint#ded8c8@0.1"
IRON = "paint#20302a"
BRICK, OLD = "brickOld#8d5a44@0.4", "plaster#cfc4ae@0.2"


def rngpick(i):
    return ("paint#e6e0cc", "paint#d8b46a", "paint#c9dbe0")[i % 3]


class Lot:
    def __init__(self, key, x0, x1, yb, yf, z, h=(4.0,), roof=None, par=1.0, build="brick", skin=BRICK, side=None, wall="drywall#ddd4c0@0.05", floor="woodFloor#8a6240@0.2", ceil=CEIL, back="metalDoor", **more):
        self.key, self.x0, self.x1, self.yb, self.yf, self.z, self.h, self.par = key, x0, x1, yb, yf, z, h, par
        self.top = roof if roof is not None else z + sum(h)             # walking height of the roof
        self.build, self.skin, self.side, self.wall, self.floor, self.ceil = build, skin, side or skin, wall, floor, ceil
        self.w, self.d, self.cx, self.two = x1 - x0, yf - yb, (x0 + x1) / 2, len(h) > 1
        self.fronts, self.backs, self.holes, self.gaps = [], [], [], []
        clean = lambda q: q.split('@')[0] + '@0.02' if q.split('#')[0] in ('paint', 'drywall') else q      # rooms were decorated once
        self.wall = clean(self.wall)
        if 'walls' in self.__dict__ or 'walls' in more:
            self.__dict__['walls'] = {k: clean(v) for k, v in more['walls'].items()}; more = {k: v for k, v in more.items() if k != 'walls'}
        self.z1 = z + h[0]
        self.levels = [z] + [z + sum(h[:i + 1]) for i in range(len(h) - 1)] + [self.top]
        self.__dict__.update(more)

    def at(self, u, v):
        """u metres from the left wall as seen from the street, v metres in from the front."""
        return self.x1 - u, self.yf - v


class Block(Square):
    def __init__(self, folder, lots):
        super().__init__(folder)
        self.lots, self.cuts = {l.key: l for l in lots}, []
        self.row = sorted(lots, key=lambda l: -l.x0)

    # ------------------------------------------------------------ the shell
    def shell(self, breaches=(), cuts=True):
        """Floors, party walls and roofs. breaches: {(left key, right key): [distances in from the front]}."""
        breaches = dict(breaches)
        for l in self.row:
            t = max(.35, l.z - .45)
            if getattr(l, "cut", None) is not None:       # the hill runs through this floor
                self.cuts.append({"outline": [[l.x0 + .1, l.yb + .1], [l.x1 - .1, l.yb + .1], [l.x1 - .1, l.yf - .1], [l.x0 + .1, l.yf - .1]], "top": round(self.oy + l.cut, 2)})
            self.floors(l.key + "_g", l.x0, l.yb - .18, l.x1, l.yf + .2, l.z, "slab", l.floor, thickness=t, edge="concrete#8f8a80")
            for s in range(1, len(l.h)):
                self.floors(f"{l.key}_f{s}", l.x0, l.yb - .18, l.x1, l.yf + .2, l.levels[s], "woodFloor", getattr(l, "upper", "woodFloor#7d5a3c@0.35"), l.holes, storey=s, under=l.ceil, thickness=.3)
            n = len(l.h)
            for f in self.floors(f"{l.key}_r", l.x0, l.yb - .18, l.x1, l.yf + .2, l.top, "steelDeck", getattr(l, "deck", "membrane#cfccc2@0.45"), getattr(l, "roofholes", []), storey=n, kind="roof", under=l.ceil, thickness=.26):
                pass
        for a, b in zip([None] + self.row, self.row + [None]):
            self.party(a, b, breaches.get((a.key, b.key), []) if a and b else [])
        for l in self.row:
            self.back(l)

    def skins(self, l, s):
        return getattr(l, "walls", {}).get(s, l.wall)

    def party(self, a, b, breaches):
        """The wall between the lot on the left (a, larger x) and the one on the right (b)."""
        lots = [q for q in (a, b) if q]
        x = (a.x0 if a else b.x1)
        ref = max(lots, key=lambda q: q.top)
        yb, yf = min(q.yb for q in lots), max(q.yf for q in lots)
        cuts = sorted({y for q in lots for y in (q.yb, q.yf)})
        low = min(self.ground(x, y) for y in (yb, (yb + yf) / 2, yf)) - .5; low = min(low, .5)
        for part, (y0, y1) in enumerate(zip(cuts, cuts[1:])):
            here = [q for q in lots if q.yb <= y0 + .01 and q.yf >= y1 - .01]
            if not here or y1 - y0 < .15:
                continue
            r = max(here, key=lambda q: q.top); A = a if a in here else None; B = b if b in here else None
            for s in range(len(r.h)):
                z0, z1 = r.levels[s], r.levels[s + 1] + (.15 if s == len(r.h) - 1 else 0)
                if s == len(r.h) - 1 and not (A and B):
                    z1 = r.top + min(.75, r.par)
                holes, marks = [], []
                if s == 0 and A and B:
                    for v in breaches:
                        y = min(a.yf, b.yf) - v
                        if y0 + 1 < y < y1 - 1:
                            zf = min(a.z, b.z); holes.append((y - .85 - y0, zf + .02, y + .85 - y0, max(a.z, b.z) + 2.3)); marks.append((v, y))
                else:
                    for w in getattr(here[0], "sidewin", []) if not (A and B) else []:
                        if w[0] == s and y0 + .8 < w[1] < y1 - .8:
                            holes.append((w[1] - w[2] / 2 - y0, z0 + w[3], w[1] + w[2] / 2 - y0, z0 + w[4]))
                # Walking +y keeps -x on the left hand, so 'outside' is the face towards the right-hand shop.
                inner = lambda q, other: self.skins(q, min(s, len(q.h) - 1)) if q and r.levels[s] < q.top - .4 else (other.side if other else BRICK)
                for w, hole, u, v in self.run(f"party_{ref.key}_{part}_{'L' if a is None else 'R' if b is None else a.key}_{s}", (x, y0), (x, y1), z0, z1, "brick", inner(B, r), inner(A, r), .32, s, holes, 4.2, low=low if s == 0 else None):
                    if hole < 0:
                        continue
                    if A and B:
                        self.breach(w, a, b, marks[hole][1])
                    else:
                        self.pane(w.name + "_glass", w, frame="paint#3a332c@0.4", bars=(0, 1)); self.lintel(w)

    def breach(self, w, a, b, y):
        """An old doorway filled in with boards and lath: a few shots or a shoulder opens the block."""
        o = w["opening"]; m = M(); W, H = (o[2] - o[0]) / 2, (o[3] - o[1]) / 2
        for face, sgn, mat in ((.05, 1, "plaster#c9bda6@0.2"), (-.05, -1, "plaster#c4b8a2@0.2")):
            q = [(-W, face, -H), (W, face, -H), (W, face, H), (-W, face, H)]; m.poly(q[::-1] if sgn > 0 else q, mat)
            for i in range(4):
                zc = -H + .28 + i * .55; k = F.rng.uniform(-.06, .06); y0, y1 = sorted((face, face + sgn * .03))
                m.box((-W + .02, y0, zc + k), (W - .02, y1, zc + .16 + k), "planks#9a7a52")
        obj = self.add(m, f"breach_{a.key}_{b.key}_{y:.0f}", loc=(0, 0, 0), panel="wall", build="drywall", storey=w["storey"], size=[2 * W, 2 * H, .16], health=70)
        t = self.matrix(w) @ Matrix.Translation(((o[0] + o[2]) / 2, 0, (o[1] + o[3]) / 2)); obj.location, obj.rotation_euler = t.to_translation(), w.rotation_euler
        lo, hi = sorted((a, b), key=lambda q: q.z); x = a.x0
        for q in (a, b):
            q.gaps.append(y); self.clear(x - 1.45, y - .8, x + 1.45, y + .8, q.z)
        self.place(f"{a.title} to {b.title}", x, y, hi.z, "breach"); self.places[-1]["panel"] = obj.name; self.places[-1]["middle"] = self.world(*obj.location)[1]
        d = hi.z - lo.z
        if d > .3:                       # a block to climb between different floors
            s = 1 if lo is a else -1; n = math.ceil((d + .02) / .34) - 1
            for i in range(n):
                X0, X1 = sorted((x + s * .55 * i, x + s * (.17 + .5 * (i + 1)))); self.floor(f"sill_{a.key}_{b.key}_{y:.0f}_{i}", X0, y - .85, X1, y + .85, hi.z - d * (i + 1) / (n + 1), "woodFloor", "planks#7a5a3c", "planks#6a4c32", max(.1, hi.z - d * (i + 1) / (n + 1) - lo.z), 0, inside=1)

    def lintel(self, w, mat="ashlar#cbbfa6@0.4", h=.2, sill=True):
        o = w["opening"]; t = w["size"][2] / 2; m = M(); m.at = self.matrix(w)
        m.box((o[0] - .12, t - .01, o[3]), (o[2] + .12, t + .05, o[3] + h), mat, "y")
        if sill:
            m.box((o[0] - .1, t - .01, o[1] - .12), (o[2] + .1, t + .09, o[1]), mat, "y")
        m.at = None
        return self.add(m, "lintel", w)

    def back(self, l):
        """Alley side: common brick, a metal door left ajar, a small window or two, pipes and a light."""
        doors = getattr(l, "backdoors", [l.w * .3]); low = min(self.ground(x, l.yb) for x in (l.x0, l.cx, l.x1)) - .5; low = min(low, .5)
        for s in range(len(l.h)):
            z0, z1 = l.levels[s], l.levels[s + 1] + (.3 if s == len(l.h) - 1 else 0)
            holes = [(t - .62, z0, t + .62, z0 + 2.2) for t in doors] if s == 0 else [(l.w * k - .5, z0 + .9, l.w * k + .5, z0 + 2.4) for k in ((.28, .72) if l.w > 5 else (.5,))]
            if s == 0 and l.w > 6:
                holes.append((l.w * .72 - .45, z0 + 1.5, l.w * .72 + .45, z0 + 2.4))
            if s and getattr(l, "escape", False):
                holes[0] = (l.w * .28 - .6, z0, l.w * .28 + .6, z0 + 2.15)
            for w, hole, u, v in self.run(f"{l.key}_back{s}", (l.x1, l.yb), (l.x0, l.yb), z0, z1, l.build, getattr(l, "rear", BRICK), self.skins(l, s), .32, s, holes, 4.0, low=low if s == 0 else None):
                if hole < 0:
                    continue
                if holes[hole][1] == z0:
                    self.leaf(w, mat="paint#5b6258@0.6", side=-1); self.lintel(w, sill=False)
                    xd = l.x1 - (holes[hole][0] + holes[hole][2]) / 2; self.clear(xd - .6, l.yb, xd + .6, l.yb + 1.5, z0)
                    if s == 0:
                        x = l.x1 - (holes[hole][0] + holes[hole][2]) / 2
                        self.approach(f"{l.key}_stoop{hole}", x, l.yb - .16, pi, 1.7, l.z, deck=1.1); self.place(f"{l.title}, back door", x, l.yb - .8, l.z, "door")
                        self.lamp(x + .9, l.yb - .35, l.z + 2.6, "bulb", "#ffd9a6", 260, 8, .07, "street", w)
                else:
                    self.pane(w.name + "_glass", w, frame="paint#4a453d@0.6", bars=(0, 1)); self.lintel(w)
        m = M(); x = l.x0 + .45
        m.tube([(x, l.yb - .22, l.z - .4), (x, l.yb - .22, l.top + .3)], .05, "seamMetal#8b8a82@0.6", 6); m.box((x + .3, l.yb - .32, l.z + 1.1), (x + .7, l.yb - .16, l.z + 1.75), "paint#8d9088@0.6", "Y")
        self.add(m, "pipes", self.objects[f"{l.key}_back0_{0}"])

    def escape(self, l, side=-1):
        """Iron stairs up the alley wall from the ground to the roof."""
        n = len(l.h); y = l.yb - .16; x = l.cx + side * 1.0
        for s in range(n):
            z0, z1 = (l.levels[s] if s else self.ground(l.cx - side * 2.6, y - .8)), l.levels[s + 1] + (.3 if s == n - 1 else 0)
            run = (z1 - z0) / math.tan(math.radians(36)); sg = side if s % 2 == 0 else -side
            foot = l.cx - sg * run / 2 if s == 0 else e; wall = ",".join(o for o in self.objects if o.startswith(f"{l.key}_back{s}_") and o.count("_") == 2 and "glass" not in o)
            self.stairs(f"{l.key}_escape{s}", foot, y - .75 - (.0 if s % 2 == 0 else 1.25), -sg * pi / 2, 1.1, z0, z1, s, run=run, build="steelDeck", tread="steel#4a4b48@0.6", side="steel#3a3b39@0.6", rail=("both", "steel#33342f"), supports=wall)
            e = foot + sg * run; a, b = sorted((e, e + sg * 1.5))
            self.floor(f"{l.key}_landing{s}", a, y - 2.6, b, y, z1, "steelDeck", "steel#4a4b48@0.6", "steel#3a3b39", .12, s + 1 if s == n - 1 else s, supports=wall)
            self.rail(f"{l.key}_landrail{s}", (a, y - 2.58), (b, y - 2.58), z1, s, wall); xx = b if sg > 0 else a; self.rail(f"{l.key}_landside{s}", (xx, y - 2.58), (xx, y - .1), z1, s, wall)
        self.place(f"{l.title}, alley stairs", l.cx - side * (l.levels[1] - self.ground(l.cx, y - .8)) / math.tan(math.radians(36)) / 2 - side * .8, y - .75, self.ground(l.cx, y - .8), "stair")

    def rail(self, name, a, b, z, s, holds=None, mat="steel#33342f", h=1.02, build="railing", step=.21, inside=False):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); m = M(); n = max(2, round(L / step))
        m.box((-L / 2, -.03, h / 2 - .05), (L / 2, .03, h / 2), mat).box((-L / 2, -.012, -h / 2 + .08), (L / 2, .012, -h / 2 + .11), mat)
        for i in range(n + 1):
            x = -L / 2 + L * i / n; r = .02 if i in (0, n) else .008; m.box((x - r, -r, -h / 2), (x + r, r, h / 2 - .05), mat, "zZ")
        return self.add(m, name, loc=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h / 2), rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])), panel="rail", build=build, storey=s, size=[L, h, .08], **({"supports": holds} if holds else {}), **({"inside": 1} if inside else {}))

    def stair(self, l, u, v, turn, levels=(0,), width=1.2, slope=35.0, **k):
        """A straight flight inside a lot, foot at (u, v). Call before shell() so the floors leave room."""
        x, y = l.at(u, v); todo = []
        for s in levels:
            z0, z1 = l.levels[s], l.levels[s + 1]; run = (z1 - z0) / math.tan(math.radians(slope)); c, sn = math.cos(turn), math.sin(turn)
            ex, ey = x - sn * run, y + c * run; w = width / 2
            rect = (min(x, ex) - (w if abs(c) > .5 else 0), min(y, ey) - (w if abs(c) < .5 else 0), max(x, ex) + (w if abs(c) > .5 else 0), max(y, ey) + (w if abs(c) < .5 else 0))
            (l.holes if s + 1 < len(l.h) else l.__dict__.setdefault("roofholes", [])).append(rect)
            todo.append((s, z0, z1, run, rect))
        l.__dict__.setdefault("flights", []).append((x, y, turn, width, todo, k))

    def climb(self, l):
        for x, y, turn, width, todo, k in getattr(l, "flights", []):
            for s, z0, z1, run, r in todo:
                self.stairs(f"{l.key}_stair{s}_{x:.0f}{y:.0f}", x, y, turn, width, z0, z1, s, run=run, rail=("both", "planks#5b3f29", "planks#7a5638"), tread=k.get("tread", "planks#7a5a3c@0.4"), side=k.get("side", "paint#cfc5af@0.4"), build="woodFloor")
                self.place(f"{l.title}, stairs", x + math.sin(turn) * .6, y - math.cos(turn) * .6, z0, "stair")
                inside = s + 1 < len(l.h); c = math.cos(turn); sn = math.sin(turn); k0 = width / 2 + .1
                self.clear(r[0], r[1], r[2], r[3], z0); ex, ey = x - sn * run, y + c * run
                self.clear(x + sn * 1.3 - k0 * abs(c), y - c * 1.3 - k0 * abs(sn), x + k0 * abs(c), y + k0 * abs(sn), z0); self.clear(ex - k0 * abs(c), ey - k0 * abs(sn), ex - sn * 1.4 + k0 * abs(c), ey + c * 1.4 + k0 * abs(sn), z1)
                if abs(c) > .5:                                # guard the long sides and the low end of the hole
                    for i, xx in enumerate((r[0], r[2])):
                        if l.x0 + .5 < xx < l.x1 - .5:
                            self.rail(f"{l.key}_well{s}{i}{x:.0f}", (xx, r[1]), (xx, r[3]), z1, s + 1, mat="planks#5b3f29", inside=inside)
                    low = r[1] if c > 0 else r[3]; self.rail(f"{l.key}_wellend{s}{x:.0f}", (r[0], low), (r[2], low), z1, s + 1, mat="planks#5b3f29", inside=inside)
                else:
                    for i, yy in enumerate((r[1], r[3])):
                        self.rail(f"{l.key}_well{s}{i}{x:.0f}", (r[0], yy), (r[2], yy), z1, s + 1, mat="planks#5b3f29", inside=inside)

    def partition(self, l, v, s=0, doors=(), u0=0.0, u1=None, mat=None, open_=True, build="drywall", h=2.2):
        """A cross wall v metres in from the front. doors: (distance from the left, width)."""
        if u0 < .2 and u1 is None:
            l.__dict__.setdefault("cross", {}).setdefault(s, []).append(v)
        u1 = u1 if u1 is not None else l.w; a, b = l.at(max(u0, .16), v), l.at(min(u1, l.w - .16), v); z0, z1 = l.levels[s], l.levels[s + 1] - (.3 if s + 1 < len(l.h) else .26); f = mat or self.skins(l, s); o = max(u0, .16)
        for w, hole, *_ in self.run(f"{l.key}_p{s}_{v:.0f}_{u0:.0f}", a, b, z0, z1, build, f, f, .14, s, [(t - wd / 2 - o, z0, t + wd / 2 - o, z0 + h) for t, wd in doors], kind="partition"):
            w["inside"] = 1
            if hole >= 0:
                xd = l.x1 - doors[hole][0]; yd = l.yf - v; self.clear(xd - .5, yd - 1.1, xd + .5, yd + 1.1, z0)
                self.casing(w, "paint#6b5a45" if s else "planks#6b4a31", w=.09)
                if open_ and doors[hole][1] < 1.4:
                    self.leaf(w, mat="paint#8a7d68", inside=True)

    def lengthwise(self, l, u, v0, v1, s=0, doors=(), mat=None, build="drywall"):
        """A wall running back from the front, u metres from the left."""
        a, b = l.at(u, v0), l.at(u, v1); z0, z1 = l.levels[s], l.levels[s + 1] - (.3 if s + 1 < len(l.h) else .26); f = mat or self.skins(l, s)
        for w, hole, *_ in self.run(f"{l.key}_q{s}_{u:.0f}_{v0:.0f}", a, b, z0, z1, build, f, f, .14, s, [(t - wd / 2 - v0, z0, t + wd / 2 - v0, z0 + 2.2) for t, wd in doors], kind="partition"):
            w["inside"] = 1
            if hole >= 0:
                xd = l.x1 - u; yd = l.yf - doors[hole][0]; self.clear(xd - 1.1, yd - .5, xd + 1.1, yd + .5, z0); self.casing(w, "planks#6b4a31", w=.09)

    # ------------------------------------------------------------ street fronts
    def front(self, l, bays, skin=None, z1=None, reveal=None, low=None, inner=None, build=None, thick=.36):
        """Ground storey. bays: (distance of the middle from the left, width, sill, head, what) with what 'door', 'pair', 'win' or 'gap'."""
        skin = skin or l.skin; z1 = z1 or l.z1 + (0 if l.two else l.par + .26); base = min(self.ground(x, l.yf + .3) for x in (l.x0, l.x1)) - .5; base = min(base, .5)
        holes = [(t - w / 2, l.z + lo, t + w / 2, l.z + hi) for t, w, lo, hi, _ in bays]
        out = {}
        for w, hole, u, v in self.run(f"{l.key}_front0", (l.x0, l.yf), (l.x1, l.yf), l.z, z1, build or l.build, skin, inner or self.skins(l, 0), thick, 0, [(l.w - h[2], h[1], l.w - h[0], h[3]) for h in holes], 4.2, low=base, reveal=reveal):
            l.fronts.append((w, l.w - v, l.w - u))
            if hole >= 0:
                out[hole] = w
        return [out.get(i) for i in range(len(bays))]

    def on(self, l, u, s=0):
        """The front panel behind a point u from the left."""
        rows = l.fronts if s == 0 else l.uppers
        return min(rows, key=lambda r: abs((r[1] + r[2]) / 2 - u) - (r[2] - r[1]) / 2)[0]

    def shopwindow(self, w, frame="paint#3b2f28@0.3", parts=2, transom=.62, lights=4, bulk=.0, bulkmat=None, sill=None, glass=None):
        """Plate glass under a row of small transom lights."""
        x0, z0, x1, z1 = w["opening"]; W, H = (x1 - x0) / 2, (z1 - z0) / 2; m = M(); f = .055
        m.box((-W, -.06, -H), (-W + f, .06, H), frame, "z").box((W - f, -.06, -H), (W, .06, H), frame, "z").box((-W + f, -.06, H - f), (W - f, .06, H), frame, "xX")
        zt = H - transom if transom else H - f; zb = -H + bulk
        m.box((-W + f, -.08, zb), (W - f, .1, zb + f), sill or frame, "xX")
        if bulk:
            m.box((-W + f, -.05, -H), (W - f, .04, zb), bulkmat or frame, "xXz")
            for i in range(parts):
                a, b = -W + f + (2 * W - 2 * f) * i / parts + .07, -W + f + (2 * W - 2 * f) * (i + 1) / parts - .07
                if bulk > .3:
                    m.box((a, .04, -H + .08), (b, .06, zb - .07), bulkmat or frame, "y")
        if transom:
            m.box((-W + f, -.07, zt), (W - f, .08, zt + .07), frame, "xX")
            for i in range(1, lights):
                x = -W + 2 * W * i / lights; m.box((x - .018, -.03, zt + .07), (x + .018, .03, H - f), frame, "zZ")
        for i in range(1, parts):
            x = -W + 2 * W * i / parts; m.box((x - .022, -.045, zb + f), (x + .022, .045, zt), frame, "zZ")
        if glass:
            m.poly([(W - f, 0, zb + f), (-W + f, 0, zb + f), (-W + f, 0, zt), (W - f, 0, zt)], glass)
        p = self.add(m, w.name + "_glass", loc=(0, 0, 0), panel="window", build="glass", storey=w["storey"], size=[2 * W, 2 * H, .1])
        t = self.matrix(w) @ Matrix.Translation(((x0 + x1) / 2, .02, (z0 + z1) / 2)); p.location, p.rotation_euler = t.to_translation(), w.rotation_euler
        if not glass:                    # square.mjs draws this one, clear enough to see the shop through
            for a, b in ((zb + f, zt), (zt + .07, H - f)) if transom else ((zb + f, zt),):
                self.panes.append({"panel": p.name, "position": self.world(*(t @ (0, 0, (a + b) / 2))), "turn": round(self.info["yaw"] + w.rotation_euler[2], 4), "size": [round(2 * (W - f), 3), round(b - a, 3)]})
            self.show(w, x0, x1, w.location[2] + z0 + bulk)
        return p

    def show(self, w, x0, x1, z):
        """What stands in a shop window. It belongs to the outside, so the street sees it from across the square."""
        l = min(self.row, key=lambda q: abs((q.x0 + q.x1) / 2 - w.location[0]) - q.w / 2); kind = getattr(l, "goods", None)
        if not kind or w["storey"]:
            return
        c = self.matrix(w) @ ((x0 + x1) / 2, 0, 0); W = (x1 - x0) - .25; y = l.yf - .62; top = max(.35, z - l.z - .04); m = M(); m.at = Matrix.Translation((c.x, y, l.z)) if False else None
        def draw(m):
            m.box((-W / 2, -.34, 0), (W / 2, .34, top), "planks#6b4c33@0.2", "zY"); r = F.rng
            if kind == "tables":
                for u in (-W * .28, W * .28):
                    m.lathe((u, 0, top), [(.1, 0), (.14, .2), (.15, .22), (0, .2)], "clayTile#a5654a", 7)
                    for i in range(7):
                        a = i * 2.4; q = [(u, 0, top + .18), (u + .1 * math.cos(a) - .05 * math.sin(a), .1 * math.sin(a) + .05 * math.cos(a), top + .42), (u + .24 * math.cos(a), .24 * math.sin(a), top + .5), (u + .1 * math.cos(a) + .05 * math.sin(a), .1 * math.sin(a) - .05 * math.cos(a), top + .42)]; m.poly(q, "paint#40603a").poly(q[::-1], "paint#40603a")
                m.box((-.2, -.05, top), (.2, .0, top + .5), "paint#26302b"); m.box((-.15, 0, top + .34), (.12, .004, top + .37), F.CREAM, "y"); m.box((-.15, 0, top + .24), (.05, .004, top + .27), F.CREAM, "y"); return
            for deep, h in ((-.3, .3), (.0, .0)):
                if h:
                    m.box((-W / 2, -.34, top), (W / 2, -.02, top + h), "canvas#5a2a2c", "zy")
                F.goods(m, kind if isinstance(kind, str) else kind[0 if h else -1], W, deep, deep + .28, top + h, .36)
        self.put(f"{l.key}_window", draw, c.x, y, l.z, 0, (W, .68, top + .3), 0, inside=False)

    def entrance(self, l, w, frame="paint#3b2f28@0.3", kind="pair", lights=2, swing=1.4, stoop=True, title=None):
        """The shop's own door, standing open under its transom."""
        self.leaf(w, mat=frame, glass=True, pair=kind == "pair", swing=swing)
        x0, z0, x1, z1 = w["opening"]; m = M(); m.at = self.matrix(w); zt = z0 + 2.38
        for x in (x0, x1 - .05):
            m.box((x, -.07, z0), (x + .05, .07, z1), frame, "z")
        if z1 - zt > .15:
            m.box((x0, -.06, zt), (x1, .06, zt + .06), frame, "xX").box((x0, -.06, z1 - .05), (x1, .06, z1), frame, "xX")
            for i in range(1, lights):
                x = x0 + (x1 - x0) * i / lights; m.box((x - .02, -.03, zt + .06), (x + .02, .03, z1 - .05), frame, "zZy")
        m.box((x0, -.2, z0 - .01), (x1, .22, z0 + .015), "steel#8d8a80", "z")
        m.at = None; self.add(m, "doorframe", w)
        c = self.matrix(w) @ ((x0 + x1) / 2, 0, 0); self.clear(c.x - .6, l.yf - 1.9, c.x + .6, l.yf, l.z)
        if stoop:
            self.approach(f"{l.key}_step{c.x:.0f}", c.x, l.yf + .18, 0, x1 - x0 + .7, l.z - .01, deck=1.15, top="concrete#aaa497@0.5", side="brickRed#8d5442@0.4", slope=28)
        self.place(f"{title or l.title}, street door", c.x, l.yf + .7, l.z, "door")
        return c.x

    def upstairs(self, l, wins, s=1, life=True, skin=None, top=None, style="flat", trim="ashlar#e3dcc9@0.35", frame="paint#e7e2d4@0.35", ajar=(), w=1.0, lo=.7, hi=2.55, fill="glass", bars=(0, 1), deep=.09, **k):
        """An upper storey with a window at each distance in wins (from the left)."""
        z0, z1 = l.levels[s], (l.top + l.par if s == len(l.h) - 1 else l.levels[s + 1]) if top is None else top
        holes = [(l.w - t - w / 2, z0 + lo, l.w - t + w / 2, z0 + hi) for t in wins]; l.uppers = []
        for p, hole, u, v in self.run(f"{l.key}_front{s}", (l.x0, l.yf), (l.x1, l.yf), z0, z1, l.build, skin or l.skin, self.skins(l, s), .36, s, holes, 4.2):
            l.uppers.append((p, l.w - v, l.w - u))
            if hole < 0:
                continue
            o = p["opening"]; c, r = (o[0] + o[2]) / 2, (o[2] - o[0]) / 2; m = M(); m.at = self.matrix(p); t = .18
            rise = {"arch": r, "segment": r * .38}.get(style, 0)
            m.box((o[0] - .13, t - .01, o[1] - .16), (o[2] + .13, t + deep + .05, o[1]), trim, "y")
            if rise:
                m.spandrel(o[0], o[2], o[3] - rise, o[3], -t, t, skin or l.skin, 7).arch(c, o[3] - rise, r, k.get("hood", .17), t, t + deep, trim, 7, rise=rise / r)
                m.box((c - .1, t, o[3] - .02), (c + .1, t + deep + .05, o[3] + .3), trim, "y")
                if k.get("ears"):
                    for sx in (-1, 1):
                        for zz in (o[3] - rise - .2, (o[1] + o[3] - rise) / 2 - .05, o[1] + .02):
                            a, b = sorted((c + sx * r, c + sx * (r + .2))); m.box((a, t, zz), (b, t + deep, zz + .26), trim, "y")
            elif style == "flat":
                m.box((o[0] - .14, t - .01, o[3]), (o[2] + .14, t + deep, o[3] + .24), trim, "y")
            m.at = None; self.add(m, "trim", p)
            if hole in ajar:
                self.leaf(p, mat=frame, glass=True); self.clear(self.matrix(p).t[0] + 0 - .6, l.yf - 1.5, self.matrix(p).t[0] + .6, l.yf, z0)
            elif fill == "glass":
                self.pane(p.name + "_glass", p, frame=frame, bars=bars, arch=rise, life=life)
            else:
                b = M(); W, H = r, (o[3] - o[1]) / 2; b.box((-W, -.03, -H), (W, .03, H), fill)
                q = self.add(b, p.name + "_board", loc=(0, 0, 0), panel="window", build="studSiding", storey=s, size=[2 * W, 2 * H, .06]); tt = self.matrix(p) @ Matrix.Translation((c, 0, (o[1] + o[3]) / 2)); q.location, q.rotation_euler = tt.to_translation(), p.rotation_euler
        return l.uppers

    def band(self, l, z, profile, mat, s=0, every=None, bracket=None, u0=0, u1=None):
        """A moulding across the whole front, cut at each panel so that it falls with its wall."""
        for p, a, b in (l.fronts if s == 0 else l.uppers):
            a, b = max(a, u0), min(b, u1 or l.w)
            if b - a < .05:
                continue
            q0, q1 = (l.x1 - b, l.yf), (l.x1 - a, l.yf)
            self.sweep(p, q0, q1, z, profile, mat, 0, 0, .18)
            if every:
                n = max(1, round((b - a) / every)); m = M(); h, d, w = bracket
                for i in range(n):
                    x = l.x1 - b + (b - a) * (i + .5) / n; m.box((x - w / 2, l.yf + .17, z - h), (x + w / 2, l.yf + .18 + d, z + .02), mat, "yZ")
                self.add(m, "brackets", p)

    def cornice(self, l, mat, z=None, big=1.0, s=None, brackets=True):
        s = s if s is not None else (1 if l.two else 0); z = z if z is not None else l.top + l.par - .55 * big
        self.band(l, z, [(0, 0), (.06 * big, .05), (.08 * big, .16 * big), (.3 * big, .24 * big), (.38 * big, .4 * big), (.42 * big, .5 * big), (0, .55 * big)], mat, s, .6 if brackets else None, (.22 * big, .24 * big, .1))

    def cap(self, l, mat="ashlar#cfc6b2@0.5", s=None):
        self.band(l, l.top + l.par - .04, [(0, 0), (.06, 0), (.06, .1), (-.42, .1)], mat, s if s is not None else (1 if l.two else 0))

    def sign(self, l, u, z, w, h, lines, board="paint#3a2a20@0.3", ink="paint#e9dfc6", font="serif", frame=None, s=0, out=.05, y=None, depth=.05):
        """A board on the wall. lines: text, or (text, share of the height, middle as a share from the bottom)."""
        x = l.x1 - u; m = M(); y0 = l.yf + .18 + out if y is None else y
        if board:
            m.box((x - w / 2, y0 - out, z - h / 2), (x + w / 2, y0 + depth, z + h / 2), board, "y")
        if frame:
            for lo, hi in (((-w / 2 - .05, -h / 2 - .05), (w / 2 + .05, -h / 2)), ((-w / 2 - .05, h / 2), (w / 2 + .05, h / 2 + .05)), ((-w / 2 - .05, -h / 2), (-w / 2, h / 2)), ((w / 2, -h / 2), (w / 2 + .05, h / 2))):
                m.box((x + lo[0], y0, z + lo[1]), (x + hi[0], y0 + depth + .03, z + hi[1]), frame, "y")
        for t in ([(lines, .56, .5)] if isinstance(lines, str) else lines):
            self.text(m, t[0], x, y0 + depth + .004, z - h / 2 + h * t[2], h * t[1], t[3] if len(t) > 3 else ink, t[4] if len(t) > 4 else font, extrude=.012 if h * t[1] > .6 else 0, width=w * .9, res=2 if h * t[1] > .8 else 1)
        return self.add(m, "sign", self.on(l, u, s))

    def lettering(self, p, words, z, h, ink="paint#d9b45a", font="serif", width=None, x=0.0):
        """Gold leaf on a window pane: p is the pane, z measured from its middle."""
        m = M(); m.at = self.matrix(p); W = p["size"][0]
        self.text(m, words, x, .012, z, h, ink, font, width=width or W * .8, res=1); m.at = None
        return self.add(m, "lettering", p)

    def blade(self, l, u, z, w, h, lines, board="paint#2d3b33@0.3", ink="paint#e9dfc6", font="west", s=0, out=.35):
        """A hanging sign square to the wall, lettered on both faces."""
        x, y = l.x1 - u, l.yf + .18 + out + w / 2; m = M()
        m.box((x - .03, y - w / 2, z - h / 2), (x + .03, y + w / 2, z + h / 2), board).box((x - .015, l.yf + .17, z + h / 2 + .06), (x + .015, y + w / 2, z + h / 2 + .09), "steel#26282a")
        for yy in (y - w * .35, y + w * .35):
            m.box((x - .006, yy - .006, z + h / 2), (x + .006, yy + .006, z + h / 2 + .06), "steel#26282a")
        for t in ([(lines, .5, .5)] if isinstance(lines, str) else lines):
            for f, sx in ((-pi / 2, 1), (pi / 2, -1)):
                self.text(m, t[0], x + sx * .034, y, z - h / 2 + h * t[2], h * t[1], ink, font, face=f, width=w * .88, res=1)
        return self.add(m, "blade", self.on(l, u, s))

    def awning(self, l, u0, u1, z=None, drop=.95, deep=1.5, cloth=("canvas#3f5d48", "canvas#e4dcc6"), valance=.26, words=None, ink="paint#e9e4d4", font="sans", strip=.24, ends=True):
        """A sloped canvas awning in stripes, on an iron frame."""
        z = z or l.z + 3.55; x0, x1 = l.x1 - u1, l.x1 - u0; y0, y1 = l.yf + .19, l.yf + .19 + deep; m = M()
        n = max(2, round((x1 - x0) / strip)); one = len(cloth) == 1; n = 4 if one else n
        for i in range(n):
            a, b, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, cloth[i % len(cloth)]; bow = .05
            rows = [(y0, z), ((y0 + y1) / 2, z - drop / 2 - bow), (y1, z - drop), (y1 + .01, z - drop - valance)]
            for (p, zp), (q, zq) in zip(rows, rows[1:]):
                f = [(a, p, zp), (b, p, zp), (b, q, zq), (a, q, zq)]; m.poly(f[::-1], c).poly(f, c)
        if ends:
            for x in (x0, x1):
                f = [(x, y0, z), (x, y1, z - drop), (x, y1, z - drop - valance), (x, y0, z - drop - valance * .2)]; m.poly(f, cloth[0]).poly(f[::-1], cloth[0])
        for x in (x0 + .03, x1 - .03):
            m.tube([(x, y0, z - drop - .05), (x, y1 - .03, z - drop - .02)], .016, "steel#2e2f31", 4)
        if words:
            self.text(m, words, (x0 + x1) / 2, y1 + .024, z - drop - valance * .52, valance * .55, ink, font, width=(x1 - x0) * .9, res=1)
        return self.add(m, "awning", self.on(l, (u0 + u1) / 2))

    def canopy(self, l, u0, u1, z=None, deep=2.2, mat="paint#4a4038@0.4", thick=.22, posts=0, rods=True, soffit="boardBatten#cfc8b6@0.3", post="steel#33372f", fall=0.0):
        """A flat sidewalk roof on tie rods or posts."""
        z = z or l.z + 3.3; x0, x1 = l.x1 - u1, l.x1 - u0; y0, y1 = l.yf + .18, l.yf + .18 + deep; m = M()
        m.poly([(x0, y0, z + thick), (x1, y0, z + thick), (x1, y1, z + thick - fall), (x0, y1, z + thick - fall)], "seamMetal#77766f@0.6").poly([(x0, y1, z - fall), (x1, y1, z - fall), (x1, y0, z), (x0, y0, z)], soffit)
        m.poly([(x1, y1, z - fall), (x0, y1, z - fall), (x0, y1, z + thick - fall), (x1, y1, z + thick - fall)], mat)
        for x, k in ((x0, 1), (x1, -1)):
            q = [(x, y0, z), (x, y0, z + thick), (x, y1, z + thick - fall), (x, y1, z - fall)]; m.poly(q if k > 0 else q[::-1], mat)
        own = self.on(l, (u0 + u1) / 2)
        if rods:
            k = max(2, round((x1 - x0) / 3))
            for i in range(k):
                x = x0 + .3 + (x1 - x0 - .6) * i / (k - 1); m.tube([(x, y1 - .25, z + thick), (x, y0, z + 1.35)], .013, "steel#2b2c2b", 4)
        self.add(m, "canopy", own)
        for i in range(posts):
            x = x0 + .15 + (x1 - x0 - .3) * i / max(1, posts - 1)
            self.stand("post", lambda m, h: m.lathe((0, 0, 0), [(.09, 0), (.09, .1), (.055, .16), (.05, h - .15), (.09, h - .05), (.09, h)], post, 8), x, y1 - .2, 0, (.14, .14, z - fall - self.ground(x, y1 - .2)), "steelColumn", "column", h=z - fall - self.ground(x, y1 - .2))

    def sconce(self, l, u, z, color="#ffcf98", candela=320, circuit="street"):
        """A gooseneck over a sign or a door."""
        x = l.x1 - u; y = l.yf + .18; m = M()
        m.tube([(x, y, z), (x, y + .28, z + .16), (x, y + .5, z + .05)], .014, "steel#232423", 5).lathe((x, y + .5, z - .1), [(.13, 0), (.05, .12), (.02, .15)], "steel#232423", 10); own = self.on(l, u); self.add(m, "sconce", own)
        self.lamp(x, y + .5, z - .08, "bulb", color, candela, 6, .045, circuit, own)

    # ------------------------------------------------------------ roofs
    def rooftop(self, l, things=2, seed=0):
        for i in range(things):
            x = l.x0 + l.w * (.3 + .42 * (i % 2)) ; y = max(l.yb + 1.4, l.yf - 2.6 - (l.d - 4.4) * (i + .5) / things)
            if any(r[0] - 1.6 < x < r[2] + 1.6 and r[1] - 1.6 < y < r[3] + 1.6 for r in getattr(l, "roofholes", [])):
                continue
            self.put("unit", F.ac, x, y, l.top, pi / 2 * (i % 2), (1.8, 1.2, 1.1), len(l.h) + 1, "metalSheet", inside=False)
        m = M(); x, y = l.x0 + l.w * .5, l.yf - l.d * .62
        m.lathe((x, y, l.top), [(.12, 0), (.12, .5), (.2, .55), (.2, .7), (0, .78)], "seamMetal#9a9a93", 8).tube([(x + .8, y - 2, l.top + .08), (x + .8, y + 3, l.top + .08)], .04, "seamMetal#9a9a93", 5); self.add(m, "vent", self.under(x, y, l.top))
        self.place(f"{l.title}, roof", l.cx, l.yf - 1.6, l.top, "roof")

    def roofstep(self, a, b, v):
        """Boards and crates that let anyone cross between roofs of different height."""
        lo, hi = sorted((self.lots[a], self.lots[b]), key=lambda q: q.top); x = max(lo.x0, hi.x0) if lo.x0 > hi.x0 else hi.x0; x = hi.x1 if hi.x1 < lo.x1 else hi.x0
        s = 1 if lo.cx > hi.cx else -1; y = min(lo.yf, hi.yf) - v; rise = hi.top + .15 - lo.top; n = len(lo.h) + 1
        if rise < .38:
            return
        run = rise / math.tan(math.radians(34)); self.stairs(f"cross_{a}_{b}", x + s * (.17 + run), y, s * pi / 2, 1.5, lo.top, hi.top + .15, n, run=run, tread="planks#8a6b48", side="planks#7a5a3c", build="woodFloor", solid=True)

    def save(self):
        """Adds the shape seen from across town: one box a lot, a dark band of glass, a parapet cap."""
        if "far" not in self.objects:
            m = M()
            for l in self.row:
                y = l.yf + .18; t = l.top + l.par; low = l.z - 1.6
                m.box((l.x0, l.yb - .16, low), (l.x1, y, l.top + .25), l.skin, "zZ").poly([(l.x0, l.yb - .16, l.top), (l.x1, l.yb - .16, l.top), (l.x1, y - .3, l.top), (l.x0, y - .3, l.top)], getattr(l, "deck", "membrane#cfccc2@0.45"))
                m.box((l.x0, y - .35, l.top - .2), (l.x1, y, t), l.skin, "z").box((l.x0 + .5, y, l.z + .5), (l.x1 - .5, y + .04, l.z + 3.2), "paint#2b2f33", "yz")
                if l.two:
                    n = max(2, round(l.w / 2))
                    for i in range(n):
                        x = l.x0 + l.w * (i + .5) / n; m.box((x - .5, y, l.z1 + .8), (x + .5, y + .04, l.z1 + 2.5), "paint#33383d", "yxXzZ")
            self.far(m)
        for l in self.row:
            for s, vs in getattr(l, "cross", {}).items():
                self.trim(l, min(vs), s, rail="planks#5b4230@0.1" if s == 0 and l.key in "AHLIKW" else None, tin=s == 0 and "ceilingTile" not in l.ceil and "planks" not in l.ceil)
            self.mess(l, 1.2, min(12.5, l.d - 3), n=max(5, round(l.w * .9)))
            if l.two:
                self.mess(l, 1.0, min(11, l.d - 3), 1, 5)
        if self.cuts:
            self.info["cuts"] = self.cuts; (self.folder / "hero.json").write_text(__import__("json").dumps(self.info, indent=1) + "\n")
        super().save()

    # ------------------------------------------------------------ the pavement in front
    def edge(self, fn, x, d, /, turn=0.0, size=(.5, .5, 1.0), build="metalSheet", front=None, **k):
        """Stands something d metres out from the shop fronts."""
        y = (front if front is not None else min(self.row, key=lambda l: abs(l.cx - x) - l.w / 2).yf) + d
        return self.stand(fn.__name__.rstrip("_"), fn, x, y, turn, size, build, **k)

    def beds(self, spots, d=.9, h=.42):
        for x, out, w in spots:
            self.edge(P.bed, x, out, 0, (w, d, h), "brick", w=w, d=d, h=h)

    def twinlamp(self, x, d):
        o = self.edge(P.gooseneck, x, d, 0, (.34, .34, 5.6), "steelColumn"); z = self.ground(x, o.location[1])
        for s in (-1, 1):
            self.lamp(x + s * 1.12, o.location[1], z + 5.02, "none", "#ffe2b8", 1500, 15, .1, "street", o, direction=[0, -1, 0], angle=1.2, softness=.6)

    def hanging(self, key, u, words, board="paint#2d3b33@0.3", ink="paint#e9dfc6", font="west", z=2.78, w=.95, h=.42):
        """A small board under the awning, square to the walk, so that it reads for people passing."""
        l = self.lots[key]; self.blade(l, u, l.z + z, w, h, words, board, ink, font, out=.28)

    def street_boards(self, spots):
        for key, u, words in spots:
            l = self.lots[key]; x = l.x1 - u; o = self.edge(P.sandwich, x, 1.75, F.rng.uniform(-.25, .25), (.66, .5, 1.05), "studSiding", front=l.yf); m = M(); m.at = o.world() @ Matrix.Translation((0, 0, -o["size"][1] / 2 + (o["size"][1] - 1.05)))
            tilt = Matrix.Translation((0, .265, .52)) @ Matrix.Rotation(.2, 4, "X"); m.at = m.at @ tilt
            for i, t in enumerate(words):
                self.text(m, t, 0, 0, .3 - .2 * i, .12 if i else .15, rngpick(i), "script" if i == 0 else "sans", width=.46, res=1)
            m.at = None; self.add(m, "chalk", o)

    # ------------------------------------------------------------ joinery
    def trim(self, l, v1, s=0, base="planks#5b4230@0.1", crown=None, rail=None, tin=False):
        """Skirting, cornice and sometimes a dado rail round the front room; a stamped-tin grid on the old ceilings."""
        z0, z1 = l.levels[s], l.levels[s + 1] - (.3 if s + 1 < len(l.h) else .26); crown = crown or "paint#e6dfcd@0.03"; m = M(); y0, y1 = l.yf - .2, l.yf - v1
        spans, at = [], y0
        for g in sorted((q for q in l.gaps if s == 0 and y1 < q < y0), reverse=True):
            spans.append((at, g + .9)); at = g - .9
        spans.append((at, y1))
        for x, k in ((l.x1 - .16, -1), (l.x0 + .16, 1)):
            for a, b in spans:
                if a - b > .2:
                    X = sorted((x, x + k * .025)); m.box((X[0], b, z0), (X[1], a, z0 + .15), base, "z")
                    if rail:
                        X = sorted((x, x + k * .035)); m.box((X[0], b, z0 + .95), (X[1], a, z0 + 1.03), rail, "")
            q = [(x, y0, z1 - .17), (x + k * .03, y0, z1 - .16), (x + k * .14, y0, z1 - .03), (x + k * .14, y0, z1)]; r = [(a, y1, c) for a, _, c in q]
            for i in range(3):
                f = [q[i], q[i + 1], r[i + 1], r[i]]; m.poly(f if k > 0 else f[::-1], crown)
        for y, k in ((y0 + .02, -1), (y1 + .07, 1)):
            q = [(l.x0 + .16, y, z1 - .17), (l.x0 + .16, y + k * .03, z1 - .16), (l.x0 + .16, y + k * .14, z1 - .03), (l.x0 + .16, y + k * .14, z1)]; r = [(l.x1 - .16, b, c) for _, b, c in q]
            for i in range(3):
                f = [q[i], q[i + 1], r[i + 1], r[i]]; m.poly(f[::-1] if k > 0 else f, crown)
        if tin:
            c = l.ceil; n = round(l.w / 1.75); k = round((y0 - y1) / 1.75)
            for i in range(1, n):
                x = l.x0 + l.w * i / n; m.box((x - .055, y1, z1 - .035), (x + .055, y0, z1 + .02), c, "yYZ")
            for j in range(1, k):
                y = y1 + (y0 - y1) * j / k; m.box((l.x0 + .16, y - .055, z1 - .03), (l.x1 - .16, y + .055, z1 + .02), c, "xXZ")
        self.add(m, "joinery", self.under(l.cx, (y0 + y1) / 2, z0), inside=1, furniture=0)
        if s == 0:
            self.fittings(l, v1)

    def fittings(self, l, v1):
        """The small honest things every shop wall has."""
        m = M(); z = l.z; y = l.yf - v1 + .075; r = F.rng
        def plate(x, yy, h, mat, w=.08, t=.12):
            m.box((x - w / 2, yy, z + h), (x + w / 2, yy + .012, z + h + t), mat, "y")
        u = l.x0 + l.w * r.uniform(.3, .42); plate(u, y, 1.15, F.WHITE); plate(u + .2, y, 1.35, "paint#c9c4b6", .12, .16); plate(l.x1 - 1.0, y, .3, F.WHITE)
        m.box((l.x1 - 1.6, y, z + 2.62), (l.x1 - .9, y + .02, z + 2.95), "paint#b9b6aa", "y")
        for i in range(5):
            m.box((l.x1 - 1.56, y + .02, z + 2.65 + i * .06), (l.x1 - .94, y + .026, z + 2.675 + i * .06), "paint#6d6b63", "y")
        x = l.x0 + .5; m.lathe((x, y + .1, z + .95), [(.0, 0), (.075, .0), (.075, .42), (.03, .48), (.03, .56), (0, .56)], "paint#a32620", 9).box((x - .1, y, z + 1.55), (x + .1, y + .01, z + 1.8), "paint#a32620", "y")
        m.box((l.x1 - .9 - .28, y, z + 1.3), (l.x1 - .9 + .02, y + .006, z + 1.7), F.WHITE, "y").box((l.x1 - 1.17, y + .006, z + 1.52), (l.x1 - .89, y + .008, z + 1.69), r.choice(["paint#7a9aa8", "paint#8a9a6a", "paint#b98a5a"]), "y")
        self.add(m, "fittings", self.under(l.cx, y + .4, z), inside=1, furniture=0)

    def glassmirror(self, l, side, v, w, h, z, room, frame=F.DARK, name="mirror", reach=13.0):
        """A mirror whose reflection square.mjs draws from a picture of the opposite wall."""
        o = self.onwall(l, name, F.mirror, side, v, w=w, h=h, z=z, frame=frame); u = .17 if side == "L" else l.w - .17; x, y = l.at(u, v); k = -1 if side == "L" else 1
        self.mirrors.append({"room": room, "position": self.world(x + k * .047, y, l.z + z + h / 2), "turn": round(self.info["yaw"] + (pi / 2 if side == "L" else -pi / 2), 4), "size": [round(w - .1, 3), round(h - .1, 3)], "depth": round(l.w - .34, 2), "panel": o.parent.name, "ends": [self.world(x, l.yf - .2, 0)[::2], self.world(x, l.yf - reach, 0)[::2]]})
        return o

    # ------------------------------------------------------------ rooms
    def mess(self, l, v0, v1, s=0, n=7, u0=.8, u1=None):
        """What looters leave: papers, a tipped chair, broken boxes, bottles, a dropped helmet. Nothing here blocks the way."""
        u1 = u1 or l.w - .8; r = F.rng
        for i in range(n):
            u, v = r.uniform(u0, u1), v0 + (v1 - v0) * (i + r.random()) / n; k = i % 5
            if k == 0:
                self.item(l, "papers", lambda m: F.papers(m, .008, .7, 9), u, v, r.random() * 3, s=s)
            elif k == 1:
                self.item(l, "tipped", F.fallen, u, v, r.random() * 6, s=s, mat=r.choice([F.WOOD, F.DARK, F.STEEL]))
            elif k == 2:
                self.item(l, "burst", lambda m: [m.poly([(-.32, -.22, .01), (.32, -.22, .01), (.32, .22, .01), (-.32, .22, .01)], "paint#a88a5c"), m.poly([(-.32, .22, .01), (.32, .22, .01), (.36, .42, .12), (-.3, .44, .1)], "paint#b89a6b"), m.poly([(-.3, .44, .1), (.36, .42, .12), (.32, .22, .01), (-.32, .22, .01)], "paint#b89a6b"), F.goods(m, "boxes", .7, -.3, .1, .012, .22)], u, v, r.random() * 6, s=s)
            elif k == 3:
                self.item(l, "bottles", lambda m: [m.lathe((r.uniform(-.4, .4), r.uniform(-.4, .4), 0), [(.036, 0), (.037, .17), (.013, .23), (.013, .29)], r.choice(["paint#1f3b22", "paint#3d2412"]), 5) for _ in range(4)] + [m.poly([(x, y, .006), (x + .05, y + .01, .006), (x + .02, y + .05, .006)], "steel#b9c4c2") for x, y in [(r.uniform(-.6, .6), r.uniform(-.5, .5)) for _ in range(12)]], u, v, s=s)
            else:
                self.item(l, "cloths", lambda m: [m.poly([(x + .3 * math.cos(a) * q, y + .22 * math.sin(a) * q, .01 + .03 * j) for a, q in ((0, 1), (1, .8), (2, 1.1), (3.1, .7), (4.2, 1), (5.2, .9))], r.choice(["canvas#6b5a48", "canvas#7d2b28", "canvas#5b6b7a"])) for j, (x, y) in enumerate(((0, 0), (.2, .1), (-.12, .16)))], u, v, r.random() * 6, s=s)

    def pend(self, x, y, z, drop=1.1, shape="globe", color="#ffcf98", c=850, r=8, size=.15, shade="steel#2b2c2b", s=None):
        """A hanging lamp below the ceiling at height z. Shape 'cone' is a metal shade with a bulb."""
        m = M(); m.tube([(x, y, z), (x, y, z - drop + .1)], .008, "steel#232423", 4); own = min(self.flats, key=lambda f: abs(f[4] - z - .28) * 2 + max(f[0] - x, x - f[2], 0) + max(f[1] - y, y - f[3], 0))[5]
        if shape == "cone":
            m.lathe((x, y, z - drop), [(size * 1.5, 0), (size * 1.45, .02), (size * .3, .2), (.03, .24)], shade, 8).lathe((x, y, z - drop), [(size * .3, .19), (size * 1.42, .01)][::-1], CEIL, 8)
        if shape in ("globe", "bulb"):            # opal glass that is there with the power off, too
            m.lathe((x, y, z - drop), [(0, -size * .97), (size * .7, -size * .68), (size * .97, 0), (size * .7, size * .68), (size * .3, size * .93)], "paint#ddd6c4@0.05", 10)
        elif shape == "spot":
            m.lathe((x, y, z - drop - .02), [(size * 1.15, .16), (size * 1.15, 0), (size * .9, 0)], "paint#d9d6cc@0.05", 10)
        spread = {"cone": 1.15, "spot": .95}.get(shape, 1.5)      # nothing lights the ceiling from a hand away
        self.add(m, "pendant", own, inside=1); self.lamp(x, y, z - drop + (.05 if shape == "cone" else -.03), "bulb" if shape == "cone" else shape, color, c, r, .05 if shape == "cone" else size * 1.03, None, own, direction=[0, -1, 0], angle=spread, softness=.7)

    def hang(self, l, v0, v1, n, s=0, shape="cone", c=850, drop=1.1, u=(.5,), **k):
        """Rows of lamps along a shop."""
        self.room = f"{l.key}{s}"
        z = l.levels[s + 1] - (.3 if s + 1 < len(l.h) else .26)
        for i in range(n):
            for q in u:
                x, y = l.at(l.w * q, v0 + (v1 - v0) * (i + .5) / n); self.pend(x, y, z, drop, shape, c=c, r=k.get("r", max(7.0, l.w * .9)), **{a: b for a, b in k.items() if a != "r"})

    def tubes(self, l, v0, v1, n, s=0, c=1150, u=(.5,), color="#f2f4ea"):
        """Fluorescent battens on the ceiling."""
        self.room = f"{l.key}{s}"
        z = l.levels[s + 1] - (.3 if s + 1 < len(l.h) else .26)
        for i in range(n):
            for q in u:
                x, y = l.at(l.w * q, v0 + (v1 - v0) * (i + .5) / n); m = M(); m.box((x - .62, y - .08, z - .09), (x + .62, y + .08, z), "paint#d9d9d2", "Z"); own = min(self.flats, key=lambda f: abs(f[4] - z - .28) * 2 + max(f[0] - x, x - f[2], 0) + max(f[1] - y, y - f[3], 0))[5]
                self.add(m, "batten", own, inside=1); self.lamp(x, y, z - .12, "tube", color, c, 9, 1.2, None, own, direction=[0, -1, 0], angle=1.25, softness=.7)

    def item(self, l, name, fn, u, v, turn=0.0, size=None, s=0, **k):
        """Furniture placed in shop measures. Turn 0 faces the street, and since u runs the other way to x, so do turns."""
        x, y = l.at(u, v); return self.put(f"{l.key}_{name}", fn, x, y, l.levels[s] + k.pop("up", 0), -turn, size, s if size else None, **k)

    def onwall(self, l, name, fn, side, v, s=0, up=0.0, **k):
        """Hangs something on the left ('L') or right ('R') party wall, or the back wall of the front room at v ('B')."""
        u, t = {"L": (.17, pi / 2), "R": (l.w - .17, -pi / 2)}[side]; x, y = l.at(u, v); return self.put(f"{l.key}_{name}", fn, x, y, l.levels[s] + up, t, **k)

    def tables(self, l, spots, kind="square", s=0, seat=F.WOOD, top=F.WOOD, chairs=2, n=.75):
        for u, v in spots:
            r = kind == "round"; self.item(l, "table", F.round_table if r else F.table, u, v, 0, (.8, .8, .75), s, build="studSiding", **({"r": .4} if r else {}), top=top)
            self.item(l, "setting", F.setting, u, v, F.rng.uniform(-.5, .5), s=s)
            for i in range(chairs):
                a = i * 2 * pi / chairs + F.rng.uniform(-.2, .2)
                if F.rng.random() < n:
                    self.item(l, "chair", F.chair, u - math.sin(a) * .72, v - math.cos(a) * .72, a + pi, s=s, mat=seat)
                elif F.rng.random() < .6:
                    self.item(l, "fallen", F.fallen, u - math.sin(a) * .95, v - math.cos(a) * .95, a, s=s, mat=seat)
