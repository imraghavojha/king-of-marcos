"""python3 west-kit/hung.py <slug>: does anything that hangs on a wall hang before a door or a window?

It builds the model without writing it, and holds every poster, cork board, sign, clock and bank of lockers against the doors and
windows of the walls it lies on. It prints one line for each that covers more than 4 cm of an opening. Run from tools/city/heroes.
"""
import inspect
import math
import os
import sys

here = os.path.dirname(os.path.abspath(__file__)); slug = sys.argv[1]; os.chdir(os.path.join(here, "..", slug)); sys.argv = ["model.py"]
sys.path[:0] = [os.getcwd(), here, os.path.join(here, "..", "quad-kit")]
import hill  # noqa: E402
import inside  # noqa: E402
hung, doors = [], []


def watch(name, reach):
    own = getattr(hill, name); sig = inspect.signature(own)
    def f(*a, **k):
        b = sig.bind(*a, **k); b.apply_defaults(); g = b.arguments; u0, u1, z0, z1 = reach(g); hung.append((name, g["F"](u0, g["v"]), g["F"](u1, g["v"]), g["z"] + z0, g["z"] + z1)); return own(*a, **k)
    setattr(hill, name, f)


watch("poster", lambda g: (g["u"] - g["w"] / 2, g["u"] + g["w"] / 2, g["low"], g["low"] + g["high"]))
watch("pins", lambda g: (g["u"] - g["w"] / 2, g["u"] + g["w"] / 2, g["low"], g["low"] + g["high"]))
watch("room_sign", lambda g: (g["u"] - 0.11, g["u"] + 0.11, 1.42, 1.62))
watch("clock", lambda g: (g["u"] - g["r"], g["u"] + g["r"], g["high"] - g["r"], g["high"] + g["r"]))
watch("lockers", lambda g: (g["u0"], g["u1"], 0.1, g["high"]))
if "dorm" in open("model.py").read():  # the student halls: what dorm.py hangs, and the shut doors it draws on corridor walls
    import dorm
    for name, sides, low, high in (("flyers", lambda g: g["w"] / 2, lambda g: g["low"], lambda g: g["low"] + g["high"]), ("telly", lambda g: g["w"] / 2, lambda g: g["low"], lambda g: g["low"] + g["w"] * 0.58), ("extinguisher", lambda g: 0.14, lambda g: 0.95, lambda g: 1.6), ("art", lambda g: g["w"] / 2, lambda g: 0, lambda g: g["high"])):
        def wrap(name=name, sides=sides, low=low, high=high):
            own = getattr(dorm, name); sig = inspect.signature(own)
            def f(*a, **k): b = sig.bind(*a, **k); b.apply_defaults(); g = b.arguments; F = g.get("F") or g["R"]; hung.append((name, F(g["u"] - sides(g), g.get("v", 0)), F(g["u"] + sides(g), g.get("v", 0)), g["z"] + low(g), g["z"] + high(g))); return own(*a, **k)
            setattr(dorm, name, f)
        wrap()
    bay = dorm.Wing.corridor_bay
    def corridor_bay(self, k, side, u0, u1, door=None, *a, **q):
        if door is not None: v = self.C0 if side < 0 else self.C1; doors.append((f"{self.name} door at {door:.1f}, floor {k}", self.F(door - 0.55, v), self.F(door + 0.55, v), self.L[k], self.L[k] + 2.17))
        return bay(self, k, side, u0, u1, door, *a, **q)
    dorm.Wing.corridor_bay = corridor_bay
own = inside.Inside._door


def door(self, p, m, q, z0, t, L, storey, name, i, centre):
    c, s = math.cos(p.yaw), math.sin(p.yaw); w = q["wide"] / 2; doors.append((name, (centre[0] - c * w, centre[1] - s * w), (centre[0] + c * w, centre[1] + s * w), z0, z0 + q["high"])); return own(self, p, m, q, z0, t, L, storey, name, i, centre)


inside.Inside._door = door


def write(self, *_):
    for p in self.panels:
        o = p.props.get("opening")
        if o: c, s = math.cos(p.yaw), math.sin(p.yaw); x, y, z = p.center; doors.append((p.name, (x + c * o[0], y + s * o[0]), (x + c * o[2], y + s * o[2]), z + o[1], z + o[3]))
    def covers(a, b, z0, z1):
        """The first opening behind a thing between two points of a wall, and how much of it is covered."""
        for name, p, q, d0, d1 in doors:
            l = math.dist(p, q); c, s = (q[0] - p[0]) / l, (q[1] - p[1]) / l; along = sorted((v[0] - p[0]) * c + (v[1] - p[1]) * s for v in (a, b)); off = [abs((v[1] - p[1]) * c - (v[0] - p[0]) * s) for v in (a, b)]
            wide, tall = min(l, along[1]) - max(0, along[0]), min(z1, d1) - max(z0, d0)
            if max(off) < 0.45 and wide > 0.04 and tall > 0.04: return f"{wide:.2f} x {tall:.2f} m of {name}"
    def other(a, b, z0, z1, own):
        """Does anything else hang there?"""
        l = math.dist(a, b); c, s = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        for k, (_, p, q, e0, e1) in enumerate(hung):
            t = sorted((v[0] - a[0]) * c + (v[1] - a[1]) * s for v in (p, q))
            if k != own and min(z1, e1) > max(z0, e0) and t[1] > -0.05 and t[0] < l + 0.05 and max(abs((v[1] - a[1]) * c - (v[0] - a[0]) * s) for v in (p, q)) < 0.4: return True
    bad = 0
    for k, (what, a, b, z0, z1) in enumerate(hung):
        found = covers(a, b, z0, z1)
        if not found: continue
        bad += 1; l = math.dist(a, b); c, s = (b[0] - a[0]) / l, (b[1] - a[1]) / l; free = []
        for way in (1, -1):  # the nearest free places on either side, 12 cm clear of the casing
            for n in range(1, 100):
                d = way * n * 0.05; at = lambda p, e: (p[0] + c * (d + e), p[1] + s * (d + e))
                if not covers(at(a, -0.12), at(b, 0.12), z0, z1) and not other(at(a, 0), at(b, 0), z0, z1, k): free.append(f"({(a[0] + b[0]) / 2 + c * d:.2f}, {(a[1] + b[1]) / 2 + s * d:.2f})"); break
        print(f"  {what} at ({(a[0] + b[0]) / 2:.2f}, {(a[1] + b[1]) / 2:.2f}, {z0:.2f}) covers {found}; free at {' or '.join(free)}")
    print(f"{os.path.basename(os.getcwd())}: {len(hung)} things on walls, {len(doors)} openings, {bad} covered"); sys.exit(bad > 0)


hill._kit.Kit.write = write
exec(compile(open("model.py").read(), "model.py", "exec"), {"__name__": "__main__", "__file__": os.path.abspath("model.py")})
