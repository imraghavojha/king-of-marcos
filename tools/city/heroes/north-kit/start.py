"""What every small house of north-kit begins with. In a house's base.py:

    from start import start; globals().update(start(HERE, looks, brick=..., foot=..., trim=...))

gives kit, b (inside), s (street), walls, ground, P and the short helpers below, all bound to that house."""
import math

import farm as F
import rooms as R
from north import *  # noqa: F401,F403
from north import Ground, Hall, Walls
from north import sill as sill_


def start(here, looks, brick, foot, trim, build="brick", thick=0.4):
    h = Hall(here, looks); kit, b, s = h.kit, h.inside, h.street; light(h); ground = Ground(here); walls = Walls(h, "O", brick, thick, build, foot, trim); kit.far.append(walls.far); P = b.partition

    def D(at, leaf="open", wide=1.0, high=2.15, **k): return {"at": at, "wide": wide, "high": high, "leaf": leaf, "panels": "half", **k}
    def gap(at, wide=1.8, high=2.5): return {"at": at, "wide": wide, "high": high, "leaf": None}
    def spots(*list_):
        """Openings by (tier, metres along, opening)."""
        def style(k, i, n, s0, s1):
            here_ = [dict(o, at=at) for tier, at, o in list_ if tier == k and s0 <= at < s1]
            if len(here_) > 1: raise ValueError(f"two openings in one bay at {here_[0]['at']} and {here_[1]['at']}")
            return here_[0] if here_ else None
        return style
    def rhythm(*tiers, but=()):
        """The same opening in every bay of a tier, except where `but` lists (tier, metres along, opening or None)."""
        def style(k, i, n, s0, s1):
            for tier, at, o in but:
                if tier == k and s0 <= at < s1: return dict(o, at=at) if o else None
            return dict(tiers[k]) if tiers[k] else None
        return style
    def prop(x, y, z, turn=0.0, tilt=0.0, dz=0.0): return Prop(b.on(x, y, z), x, y, z + dz, turn, tilt)
    def solid(name, x, y, z, w, d, high, fill, turn=0.0, storey=0, build="woodDoor", kind="parapet"): return R.solid(h, name, x, y, z, w, d, high, storey, fill, turn, build, kind)
    def lamp_light(x, y, z, circuit, candela=700, radius=8, color="#ffe0b4", **more): kit.light((x, y, z), color, candela, radius, circuit, **more)
    def tube(x, y, z, long=1.5, circuit="room", along=0, hang=0.5, candela=620, radius=7.5, color="#fff0d2", on=True, level=None):
        """A fluorescent batten on two rods under the ceiling at z."""
        m = b.above(x, y, level if level is not None else z - 2.5); a, c = (long / 2, 0.07) if not along else (0.07, long / 2); m.box((x - a, y - c, z - hang), (x + a, y + c, z - hang + 0.06), "paint#dcdacf@0.2")
        m.box((x - a + 0.03, y - c + 0.03, z - hang - 0.035), (x + a - 0.03, y + c - 0.03, z - hang), "paint#fff6df@0!0.6" if on else "paint#dfe0da@0.1", "z+")
        if hang > 0.12:
            for o in (-0.8, 0.8): q = (x + a * o, y) if not along else (x, y + c * o); m.tube((*q, z - hang + 0.06), (*q, z), 0.008, STEEL, 3, caps=False)
        if on: lamp_light(x, y, z - hang - 0.25, circuit, candela, radius, color)
    def globe(x, y, z, hang=0.9, r=0.2, circuit="room", candela=600, radius=7, color="#ffe0b0", level=None):
        """An opal globe on a rod."""
        m = b.above(x, y, level if level is not None else z - 2.5); m.tube((x, y, z - hang + r), (x, y, z), 0.012, DARK, 4, caps=False); m.lathe([(0, z - hang - r), (r * 0.72, z - hang - r * 0.7), (r, z - hang), (r * 0.72, z - hang + r * 0.7), (0.04, z - hang + r)], (x, y, 0), "paint#fff0d2@0!0.7", 11); lamp_light(x, y, z - hang - r - 0.1, circuit, candela, radius, color)
    def chart(x, y, z, face, w=1.2, high=0.85, seed=1, low=1.2, frame=True, inks=("tileFloor#2f5f73@0.1", "tileFloor#3f7c8c@0.1")):
        """A drawing on a wall: a line that wanders, marks along it, a title box."""
        r = Dice(seed * 7 + 3); m, at = flat(b, x, y, z, face); q4 = lambda u0, v0, u1, v1, o, t: m.quad(at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o), t, (*face, 0)); lo, hi = low, low + high
        if frame: m.box(tuple(map(min, at(-w / 2 - 0.03, lo - 0.03), at(w / 2 + 0.03, hi + 0.03, 0.02))), tuple(map(max, at(-w / 2 - 0.03, lo - 0.03), at(w / 2 + 0.03, hi + 0.03, 0.02))), DARK)
        q4(-w / 2, lo, w / 2, hi, 0.022, r.pick((PAPER, "paint#e0d8c0@0.15", "paint#d3dbd9@0.1"))); n = 7; p = [(-w * 0.45 + w * 0.9 * i / n, lo + high * (0.58 + 0.22 * math.sin(i * r(0.7, 1.0) + seed))) for i in range(n + 1)]
        for (u0, v0), (u1, v1) in zip(p, p[1:]): m.quad(at(u0, v0 - 0.012, 0.024), at(u1, v1 - 0.012, 0.024), at(u1, v1 + 0.012, 0.024), at(u0, v0 + 0.012, 0.024), inks[seed % len(inks)], (*face, 0))
        for i in range(3): u = r(-w * 0.4, w * 0.4); v = lo + high * r(0.3, 0.9); q4(u - 0.03, v - 0.02, u + 0.03, v + 0.02, 0.025, "paint#8f3a2a@0.1")
        q4(w * 0.12, lo + 0.05, w * 0.45, lo + 0.17, 0.024, "paint#8f8d83@0.1")
    def occ(name, x, y, z, w, d, high, fill, turn=0.0, build="woodPost", kind="parapet", inside=True, storey=0):
        """A solid piece that is only there when the army holds the building."""
        p = kit.panel(name, kind, build, (x, y, z + high / 2), turn, 0.0, (w, high, d), storey, set="occupied"); fill(Prop(p.mesh(None, inside), 0, 0, -high / 2)); return p
    def goose(run, u, z, circuit="front", candela=800, radius=8, color="#ffd9a0", tone="paint#4f5d50@0.35"):
        """A lamp on a bent arm over a door."""
        m = walls.on(run, u, z); m.tube((u, 0, z), (u, 0.25, z + 0.22), 0.018, DARK, 5, caps=False); m.tube((u, 0.25, z + 0.22), (u, 0.6, z + 0.12), 0.018, DARK, 5, caps=False); m.lathe([(0.24, z - 0.1), (0.16, z + 0.02), (0.05, z + 0.12), (0, z + 0.12)], (u, 0.6, 0), tone, 11); m.lathe([(0, z - 0.06), (0.2, z - 0.07)], (u, 0.6, 0), "paint#ffe9c0@0!0.8", 9)
        kit.light(walls.facades[run].point(u, 0.6, z - 0.3), color, candela, radius, circuit)
    def pier(run, s0, w, lo, hi, out=0.15, tone=trim, top=False): m = walls.on(run, s0, (lo + hi) / 2); m.box((s0 - w / 2, 0, lo), (s0 + w / 2, out, hi), tone, "y- z-" + ("" if top else " z+"))
    def brow(run, a, c, z, out=0.5, thick_=0.1, tone=trim):
        """A thin slab along a wall, cut at the panels."""
        n = max(1, round((c - a) / 3.4))
        for i in range(n): u, v = a + (c - a) * i / n, a + (c - a) * (i + 1) / n; walls.on(run, (u + v) / 2, z).box((u, 0, z), (v, out, z + thick_), tone, "y-" + (" x-" if i else "") + (" x+" if i < n - 1 else ""))
    def sill(run, at, w, level): return sill_(walls, run, at, w, level, thick)
    def ban(run, at, top, w, t):
        """The army's banner on a wall, its upper edge at `top`."""
        from heraldry import hang
        f = walls.facades[run]; hang(kit, f"ban.{run}.{at:.0f}", f.point(at, 0.12, top - t / 2), w, t, f.yaw + math.pi, walls.nearest(run, at, top - t / 2).name, seed=int(at))
    def openstair(name, foot, head, width, storey, tread="planks#8a6642@0.2", iron="paint#33302c@0.3", sides=(-1, 1), steps=None, supports=None, rail_top="planks#8a6642@0.15", bars=True):
        """A flight of open steps: planks on two steel strings, nothing between them. Same foot and head as the kit's stairs."""
        rise = head[2] - foot[2]; run = math.dist(foot[:2], head[:2]); n = steps or round(rise / 0.175); slope = math.degrees(math.atan2(rise, run))
        if slope > 38.05: raise ValueError(f"{name} climbs at {slope:.1f} degrees")
        d = ((head[0] - foot[0]) / run, (head[1] - foot[1]) / run); side = (-d[1], d[0]); long = math.hypot(run, rise); mid = tuple((foot[i] + head[i]) / 2 for i in range(3)); nrm = (-d[0] * rise / long, -d[1] * rise / long, run / long)
        p = kit.panel(name, "stair", "steelDeck", add(mid, mul(nrm, -0.11)), math.atan2(-d[1], -d[0]) - math.pi / 2, math.atan2(rise, run), (width, long, 0.22), storey, supports=supports); m = p.mesh(None, True)
        at = lambda s_, o, z: p.local((foot[0] + d[0] * s_ + side[0] * o, foot[1] + d[1] * s_ + side[1] * o, z)); vec = lambda x, o, z: tuple(sum(v[i] * e[i] for i in range(3)) for v in ((d[0] * x + side[0] * o, d[1] * x + side[1] * o, z),) for e in b._axes(p)); hh, g, w = rise / n, run / max(n - 1, 1), width / 2
        for i in range(n - 1):
            z, s0, s1 = foot[2] + hh * (i + 1), g * i - 0.02, g * (i + 1) + 0.02; c = [(s0, -w), (s1, -w), (s1, w), (s0, w)]
            m.face([at(u, o, z) for u, o in c], tread, vec(0, 0, 1)); m.face([at(u, o, z - 0.05) for u, o in c], tread, vec(0, 0, -1))
            for (u0, o0), (u1, o1) in zip(c, c[1:] + c[:1]): m.face([at(u0, o0, z - 0.05), at(u1, o1, z - 0.05), at(u1, o1, z), at(u0, o0, z)], tread, vec((u0 + u1) / 2 - (s0 + s1) / 2, (o0 + o1) / 2, 0))
        for o in (-w * 0.62, w * 0.62):  # the strings, under the planks
            for k in (-0.03, 0.03): m.face([at(0.0, o + k, foot[2]), at(0.22, o + k, foot[2]), at(run, o + k, head[2] - 0.26), at(run, o + k, head[2] - 0.05), at(0.0, o + k, foot[2] + hh - 0.05)], iron, vec(0, k, 0))
            m.face([at(0.22, o - 0.03, foot[2]), at(0.22, o + 0.03, foot[2]), at(run, o + 0.03, head[2] - 0.26), at(run, o - 0.03, head[2] - 0.26)], iron, vec(rise, 0, -run))
        for o in sides:
            e = o * (w - 0.05); top = lambda i: foot[2] + hh * (i + 1) + 0.95
            for i in range(0, n - 1, 1 if bars else 3): m.beam(at(g * (i + 0.5), e, foot[2] + hh * (i + 1)), at(g * (i + 0.5), e, top(i) + hh * 0.5), 0.016, 0.016, iron, caps=False)
            m.beam(at(g * 0.2, e, top(0)), at(g * (n - 1.3), e, top(n - 2)), 0.055, 0.045, rail_top)
        return p
    return {k: v for k, v in locals().items() if k not in ("here", "looks", "thick", "build")}
