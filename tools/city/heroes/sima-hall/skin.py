"""Step two: the outer walls as they are this December. Brick panels up, windows mostly holes, the base still in its sheathing."""
import math

from lab import Arch
from plan import *
from shell import carriers, rail, slab, wellhole  # noqa: F401
import shell

OUT, THICK = 0.14, 0.32
BACK = "concrete#b3b0a8@0.18"
COPE = "paint#57493b@0.15"
WALLS = {}  # name of a wall panel -> what else needs to know about it


def hem(m, o, y0, y1, mat, sides="lrtb", sill=None):
    """The inner faces of a hole."""
    s0, z0, s1, z1 = o
    if "l" in sides: m.quad((s0, y0, z0), (s0, y1, z0), (s0, y1, z1), (s0, y0, z1), mat, (1, 0, 0))
    if "r" in sides: m.quad((s1, y0, z0), (s1, y1, z0), (s1, y1, z1), (s1, y0, z1), mat, (-1, 0, 0))
    if "t" in sides: m.quad((s0, y0, z1), (s1, y0, z1), (s1, y1, z1), (s0, y1, z1), mat, (0, 0, -1))
    if "b" in sides: m.quad((s0, y0, z0), (s1, y0, z0), (s1, y1, z0), (s0, y1, z0), sill or mat, (0, 0, 1))


def frame(m, o, y, w, deep, mat, sides="lrtb", bars=()):
    """A window frame standing in a hole, and its bars at parts of the width."""
    s0, z0, s1, z1 = o
    if "l" in sides: m.box((s0, y - deep, z0), (s0 + w, y, z1), mat, "x- z- z+")
    if "r" in sides: m.box((s1 - w, y - deep, z0), (s1, y, z1), mat, "x+ z- z+")
    if "t" in sides: m.box((s0 + w, y - deep, z1 - w), (s1 - w, y, z1), mat, "x- x+ z+")
    if "b" in sides: m.box((s0 + w, y - deep, z0), (s1 - w, y, z0 + w), mat, "x- x+ z-")
    for t in bars: x = s0 + (s1 - s0) * t; m.box((x - w * 0.45, y - deep, z0 + ("b" in sides) * w), (x + w * 0.45, y, z1 - ("t" in sides) * w), mat, "z- z+")


def face(m, s0, s1, z0, z1, y, mat, o=None, out=1):
    if not o: m.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y, mat, out); return
    a, b, c, d = o
    if a - s0 > 1e-3: m.upright([(s0, z0), (a, z0), (a, z1), (s0, z1)], y, mat, out)
    if s1 - c > 1e-3: m.upright([(c, z0), (s1, z0), (s1, z1), (c, z1)], y, mat, out)
    if b - z0 > 1e-3: m.upright([(a, z0), (c, z0), (c, b), (a, b)], y, mat, out)
    if z1 - d > 1e-3: m.upright([(a, d), (c, d), (c, z1), (a, z1)], y, mat, out)


def panel(f, name, k, s0, s1, z0, z1, o, build, out=OUT, thick=THICK, storey=None, hole=None, **props):
    """One wall panel standing on the slab behind it. `o` is its hole, clipped to the panel for the collision."""
    if "supports" not in props and storey != 0: props["supports"] = carriers(k, [f.point(s, out - thick - 0.05)[:2] for s in (s0 + 0.2, (s0 + s1) / 2, s1 - 0.2)], 0.6); props["need"] = 0.4
    p = f.panel(name, s0, s1, z0, z1, build, thick, k if storey is None else storey, out=out, opening=(max(o[0], s0), z0 if o[1] <= Z[k] + 0.01 else o[1], min(o[2], s1), min(o[3], z1)) if o else None, **props); WALLS[name] = (f, k, o)
    return p, f.mesh(p)


def window(f, name, k, o, y, look, key):
    """What stands in a hole: nothing, studs, a frame, a sheet of plastic or, here and there, the finished glass."""
    p = None; s0, z0, s1, z1 = o; c, h = (s0 + s1) / 2, (z0 + z1) / 2
    if look in ("glass", "plastic"):
        p = KIT.panel(f"{name}.w", "window", "glass", f.point(c, y - 0.05, h), f.yaw, 0, (s1 - s0, z1 - z0, 0.06), k); m = f.mesh(p)
        if look == "glass":  # new and clear, so the pane is its frame, a cross of tape and the maker's label. The game's glass would hang curtains behind it.
            frame(m, o, y, 0.06, 0.12, BRONZE, bars=(0.5,) if s1 - s0 > 1.3 else ()); a, b, l, t = s0 + 0.1, s1 - 0.1, max(z0 + 0.1, h - 0.8), min(z1 - 0.1, h + 0.8)
            for g, d in ((m, 1), (f.mesh(p, tag="in", inside=True), -1)):
                for u, v in ((a, b), (b, a)): e = 0.035 if u < v else -0.035; g.upright([(u, l), (u + e, l), (v, t), (v - e, t)], y - 0.05, "canvas#d8d2bd@0.1", d)
                g.upright([(c + 0.08, l + 0.1), (c + 0.34, l + 0.1), (c + 0.34, l + 0.32), (c + 0.08, l + 0.32)], y - 0.048 if d > 0 else y - 0.052, "paint#e9ecef@0.05", d)
        else:
            for d in (1, -1): m.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y - 0.05 + 0.004 * d, "canvas#c6d2d4@0.15", d)
            for x in (s0 + 0.02, c, s1 - 0.02): m.box((x - 0.025, y - 0.05, z0), (x + 0.025, y - 0.02, z1), LUMBER, "z- z+ y-")
    return p


def brick(name, a, b, turn, tops=False, blank=(), doors={}, wide=3.8, ks=range(3, 8), low=False, plain=False):
    """A side of the tower. Floors 3 to 5 have one hole in each panel, 6 and 7 share tall slots that do not line up."""
    f = Facade(KIT, name, a, b); L = f.length; e0, e1 = -OUT * turn[0], L + OUT * turn[1]; n = max(1, round(L / wide))
    end = lambda i, m_: e0 if i == 0 else e1 if i == m_ else L * i / m_
    for k in ks:
        z0, z1 = Z[k] - 0.3, (LOW if low and k == 7 else Z[k + 1]) - 0.3; many = n * 2 if k > 5 and not plain else n
        for i in range(many):
            s0, s1 = end(i, many), end(i + 1, many); key = (name, k, i); o = doors.get((k, i)); slot = None; r = roll(*key); tone = TAN if roll(name, "tone", i * n // many, k // 6) < 0.6 else TAN2
            if o: o = (o[0], Z[k], o[1], Z[k] + 2.25)
            elif not plain and i not in blank and k < 6: c = L * (i + 0.5) / n; o = (c - 0.8, Z[k] + 1.0, c + 0.8, Z[k] + 3.0)
            elif not plain and k > 5:
                q = roll(name, "slot", i)
                if q < 0.72 and L > 3:
                    w = (0.92, 1.06, 1.24)[int(roll(name, "wide", i) * 3)]; c = L * (i + 0.5) / many + (roll(name, "off", i) - 0.5) * max(0, L / many - w - 0.44)
                    foot, head = (0.45, 3.3) if q < 0.4 else (1.7, 3.3) if q < 0.52 else (0.45, 2.3) if not low else (0.45, 3.3)
                    slot = (c - w / 2, Z[6] + foot, c + w / 2, (Z[7] + head) if not low else Z[7] + 2.0); o = slot
            p, m = panel(f, f"{name}.{k}.{i}", k, s0, s1, z0, z1, o, "tiltUp"); y0, y1 = OUT - THICK, OUT
            if o: o = (o[0], max(o[1], z0), o[2], min(o[3], z1))
            lo = Z[k] + 0.4 if k in (4, 5) else z0; hi = z1 - 0.3 if k in (3, 4) else z1  # the pale bands hang half on each storey's panel
            face(m, s0, s1, lo, hi, y1, tone, o); face(m, s0, s1, z0, z1, y0, BACK, o, -1)
            for u, v in ((z0, lo), (hi, z1)):
                if v - u > 0.01: m.upright([(s0, u), (s1, u), (s1, v), (s0, v)], y1 + 0.05, BAND); [m.quad((s0, y1, w), (s1, y1, w), (s1, y1 + 0.05, w), (s0, y1 + 0.05, w), BAND, (0, 0, d)) for w, d in ((u, -1), (v, 1)) if (w, d) not in ((z0, -1), (z1, 1))]
            for s, d, t in ((s0, -1, turn[0]), (s1, 1, turn[1])):  # ends that nothing covers, and the recessed joint between two panels
                if (s == e0 or s == e1):
                    if t <= 0: m.quad((s, y0, z0), (s, y1, z0), (s, y1, z1), (s, y0, z1), LIME if name[0] == "r" else BACK, (d, 0, 0))
            if s1 != e1:
                for u, v, y in ((z0, lo, y1 + 0.052), (lo, hi, y1 + 0.003), (hi, z1, y1 + 0.052)):
                    if v - u > 0.01: m.upright([(s1 - 0.014, u), (s1 + 0.014, u), (s1 + 0.014, v), (s1 - 0.014, v)], y, DARK)
            if k in (3, 6): m.upright([(s0, z0), (s1, z0), (s1, z0 + 0.024), (s0, z0 + 0.024)], y1 + 0.003, DARK)
            if k in (5, 6, 7) and not (o and k > 5): m.upright([(s0, lo + 2.0), (s1, lo + 2.0), (s1, lo + 2.016), (s0, lo + 2.016)], y1 + 0.003, DARK) if not o else None
            if not o: continue
            if slot:
                sides = "lr" + ("b" if slot[1] > z0 else "") + ("t" if slot[3] < z1 else ""); hem(m, o, y0, y1, tone, sides, BAND); look = roll(name, "glass", i)
                frame(m, o, y1 - 0.06, 0.07, 0.14, BRONZE, sides, (0.5,) if o[2] - o[0] > 1.2 and look < 0.5 else ())
                if look > 0.9: window(f, f"{name}.{k}.{i}", k, o, y1 - 0.08, "glass", key)
                elif slot[1] < Z[k] + 0.8 and L > 4: rail(f"{name}.{k}.{i}.bar", f.point(o[0] + 0.01, y0 - 0.05)[:2], f.point(o[2] - 0.01, y0 - 0.05)[:2], Z[k], k, carriers(k, [f.point((o[0] + o[2]) / 2, y0 - 0.2)[:2]], 0.6), posts=1.2)
                continue
            door = (k, i) in doors; hem(m, o, y0, y1, tone, "lrt" if door else "lrtb", BAND); look = "hole" if door or r < 0.6 else "studs" if r < 0.74 else "frame" if r < 0.82 else "plastic" if r < 0.9 else "glass"
            if not door: m.box((o[0] - 0.08, y1, o[1] - 0.14), (o[2] + 0.08, y1 + 0.05, o[1]), BAND, "y-")
            if look == "studs": frame(m, o, y0 + 0.12, 0.045, 0.1, STUD, bars=(0.5,)); m.box((o[0], y0 + 0.02, o[1] + 0.95), (o[2], y0 + 0.06, o[1] + 0.99), STUD, "x- x+")
            elif look == "frame": frame(m, o, y1 - 0.08, 0.06, 0.12, BRONZE, bars=(0.5,))
            elif look != "hole": window(f, f"{name}.{k}.{i}", k, o, y1 - 0.1, look, key)
    if tops:
        z = LOW if low else Z[8]
        for i in range(n):
            s0, s1 = end(i, n), end(i + 1, n)
            if tops is not True and i in tops: continue
            p = f.panel(f"{name}.p{i}", s0, s1, z - 0.3, z + 1.1, "tiltUp", 0.3, 8, kind="parapet", out=OUT, supports=carriers(8, [f.point(s, -0.3)[:2] for s in (s0 + 0.3, s1 - 0.3)], 0.6), need=0.4); m = f.mesh(p); tone = TAN if roll(name, "tone", i, 1) < 0.6 else TAN2; y0 = OUT - 0.3
            face(m, s0, s1, z - 0.3, z + 1.0, OUT, tone); face(m, s0, s1, z, z + 1.0, y0, "membrane#cfcabd@0.3", None, -1); m.box((s0, y0 - 0.04, z + 1.0), (s1, OUT + 0.05, z + 1.1), COPE, "x- x+")
            m.upright([(s0, z - 0.3), (s1, z - 0.3), (s1, z - 0.276), (s0, z - 0.276)], OUT + 0.003, DARK)
            for s, d in ((s0, -1), (s1, 1)): m.quad((s, y0, z - 0.3), (s, OUT, z - 0.3), (s, OUT, z + 1.1), (s, y0, z + 1.1), COPE, (d, 0, 0))
            if s1 != e1: m.upright([(s1 - 0.014, z - 0.3), (s1 + 0.014, z - 0.3), (s1 + 0.014, z + 1.0), (s1 - 0.014, z + 1.0)], OUT + 0.003, DARK)
    return f


def tape(m, s0, s1, z0, z1, y, o):
    """Pale blue tape over the joints of the boards: every 1.22 m along, one course up, and round the hole."""
    e = 0.05; quad = lambda a, b, c, d: m.upright([(a, b), (c, b), (c, d), (a, d)], y + 0.004, TAPE)
    marks = [s0 + 1.22 * i for i in range(1, int((s1 - s0) / 1.22) + 1) if s0 + 1.22 * i < s1 - 0.3] + [s0 + e]
    for s in marks:
        if o and o[0] - 0.12 < s < o[2] + 0.12:
            if o[1] - z0 > 0.3: quad(s - e, z0, s + e, o[1] - e)
            if z1 - o[3] > 0.3: quad(s - e, o[3] + e, s + e, z1)
        else: quad(s - e, z0, s + e, z1)
    for z in (z0 + 2.1,):
        if o and o[1] < z < o[3]: quad(s0, z - e, o[0] - e, z + e); quad(o[2] + e, z - e, s1, z + e)
        else: quad(s0, z - e, s1, z + e)
    if o: quad(o[0] - 2 * e, o[1] - 2 * e, o[0], o[3] + 2 * e); quad(o[2], o[1] - 2 * e, o[2] + 2 * e, o[3] + 2 * e); quad(o[0], o[3], o[2], o[3] + 2 * e); quad(o[0], o[1] - 2 * e, o[2], o[1])


def sheathing(name, a, b, ks, turn, look=SHEATH, doors={}, wide=2.6, tall=(0.5, 3.7), hole=1.15, blank=(), out=0.1, bars=True, z=None):
    """The base without its stone: boards on studs, taped, round tall narrow holes. `doors` maps (storey, panel) to (width, height)."""
    f = Facade(KIT, name, a, b); L = f.length; e0, e1 = -out * turn[0], L + out * turn[1]; n = max(1, round(L / wide)); thick = 0.24
    for k in ks:
        z0, z1 = Z[k] - 0.3, Z[k + 1] - 0.3
        for i in range(n):
            s0, s1 = (e0 if i == 0 else L * i / n), (e1 if i == n - 1 else L * (i + 1) / n); c = L * (i + 0.5) / n; d = doors.get((k, i)); r = roll(name, k, i)
            o = (c - d[0] / 2, Z[k], c + d[0] / 2, Z[k] + d[1]) if d else None if i in blank or (k, i) in blank else (c - hole / 2, Z[k] + tall[0], c + hole / 2, Z[k] + tall[1])
            p, m = panel(f, f"{name}.{k}.{i}", k, s0, s1, z0, z1, o, "studStucco", out, thick, 0 if k == 1 else None); y0 = out - thick
            face(m, s0, s1, z0, z1, out, look, o); face(m, s0, s1, z0, z1, y0, BOARD if roll(name, "in", k, i) < 0.6 else "insulation#d8b9a8@0.1", o, -1); tape(m, s0, s1, z0, z1, out, o)
            for s, w, t in ((s0, -1, turn[0]), (s1, 1, turn[1])):
                if s in (e0, e1) and t <= 0: m.quad((s, y0, z0), (s, out, z0), (s, out, z1), (s, y0, z1), look, (w, 0, 0))
            if not o: continue
            hem(m, o, y0, out, STUD if not d else LUMBER, "lrt" if d else "lrtb")
            if d: continue
            if r < 0.3: frame(m, o, out - 0.05, 0.05, 0.1, BRONZE)
            elif r < 0.42: window(f, p.name, k, o, out - 0.05, "glass", 0); continue
            elif r < 0.5: window(f, p.name, k, o, out - 0.05, "plastic", 0); continue
            if bars and hole > 0.7 and (k == 2 or name[0] != "d"): rail(f"{p.name}.bar", f.point(o[0] + 0.01, y0 - 0.05)[:2], f.point(o[2] - 0.01, y0 - 0.05)[:2], Z[k], k, carriers(k, [f.point(c, y0 - 0.3)[:2]], 0.6), posts=1.4)
    return f


def footing(name, a, b, z0, z1, back=True, front=False, step=6.4, thick=0.3, out=0.0, doors={}):
    """Poured concrete: the walls in the ground. `front` is the side toward the earth."""
    f = Facade(KIT, name, a, b); n = max(1, round(f.length / step))
    for i in range(n):
        s0, s1 = f.length * i / n, f.length * (i + 1) / n; d = doors.get(i); c = (s0 + s1) / 2; o = (c - d[0] / 2, z0 + d[2], c + d[0] / 2, z0 + d[2] + d[1]) if d else None
        p = f.panel(f"{name}.{i}", s0, s1, z0, z1, "concrete", thick, 0, out=out, opening=o); m = f.mesh(p)
        if back: face(m, s0, s1, z0, z1, out - thick, CONC, o, -1)
        if front: face(m, s0, s1, z0, z1, out, CONC, o)
        if o: hem(m, o, out - thick, out, CONC, "lrt")
        for y, s in ((out - thick - 0.003, back), (out + 0.003, front)):  # tie holes and the line between two pours
            if not s: continue
            w = -1 if y < 0 else 1; m.upright([(s0 - 0.012, z0), (s0 + 0.012, z0), (s0 + 0.012, z1), (s0 - 0.012, z1)], y, WET, w)
            for u in (0.25, 0.75):
                for v in (1.0, 2.3, 3.6):
                    x, z = s0 + (s1 - s0) * u, z0 + 0.3 + v
                    if z < z1 - 0.2 and not (o and o[0] - 0.1 < x < o[2] + 0.1): m.upright([(x - 0.035, z - 0.035), (x + 0.035, z - 0.035), (x + 0.035, z + 0.035), (x - 0.035, z + 0.035)], y, DARK, w)
    return f


def lime(name, a, b, ks, turn, doors):
    """The set-back wall of the open hall and the returns: lime green boards round wide holes."""
    return sheathing(name, a, b, ks, turn, LIME, doors, wide=3.4, tall=(1.0, 3.2), hole=1.9)


def tower():
    brick("ts", (27.1, 8.9), (27.1, -13.3), (1, 1), True, doors={(3, 4): (15.6, 17.0)})
    brick("tw", (27.1, -13.3), (23.5, -13.3), (1, -1), True, doors={(3, 0): (1.0, 2.6)})
    brick("bs", (23.5, -13.3), (23.5, -26.5), (-1, 1), True, blank=(1, 2, 3), wide=4.4)
    brick("bw", (23.5, -26.5), (3.6, -26.5), (1, 1), True, doors={(4, 1): (6.05, 7.65)})
    brick("bn", (3.6, -26.5), (3.6, -14.85), (1, 0), True)
    brick("rw", (-3.6, -14.85), (-3.6, -16.05), (0, 1), False, plain=True)
    brick("nw", (-3.6, -16.05), (-19.2, -16.05), (1, 0), True)
    brick("lw", (-19.2, -16.05), (-28.0, -16.05), (0, 1), (0,), low=True, plain=True, wide=4.4, doors={(k, 0): (1.95, 3.25) for k in range(3, 8)})
    brick("ln", (-28.0, -16.05), (-28.0, -12.8), (1, -1), True, low=True, plain=True)
    brick("cw", (-28.0, -12.8), (-33.3, -12.8), (-1, 1), True, low=True, plain=True)
    brick("cn", (-33.3, -12.8), (-33.3, -0.8), (1, 1), True, low=True, plain=True, wide=4.0)
    brick("ce", (-33.3, -0.8), (-28.0, -0.8), (1, -1), True, low=True, plain=True)
    brick("le", (-28.0, -0.8), (-28.0, 8.9), (-1, 1), True, low=True, doors={(3, 1): (4.2, 5.5)}, wide=3.3)
    brick("lx", (-28.0, 8.9), (-19.2, 8.9), (1, 0), True, low=True, wide=4.4)
    brick("ne", (-19.2, 8.9), (-3.6, 8.9), (0, 1), True, doors={(3, 2): (9.0, 10.4)})
    brick("rn", (-3.6, 8.9), (-3.6, 4.6), (1, 0), True, plain=True, doors={(3, 0): (1.4, 3.0)})
    brick("rs", (3.6, 4.6), (3.6, 8.9), (0, 1), True, plain=True, doors={(3, 0): (1.4, 3.0)})
    brick("se", (3.6, 8.9), (27.1, 8.9), (1, 1), True, doors={(3, 1): (5.1, 6.5), (3, 4): (16.8, 18.2)})
    # The step up from the lower roof to the main one, with a gap in the parapet and a short stair.
    f = Facade(KIT, "up", (-19.2, -16.05), (-19.2, 8.9)); L = f.length; n = 6
    for i in range(n):
        s0, s1 = L * i / n, L * (i + 1) / n; top = Z[8] if i == 1 else Z[8] + 1.1
        p = f.panel(f"up.{i}", s0, s1, LOW - 0.28, top, "tiltUp", 0.25, 8, supports=carriers(7, [f.point(s, -0.6)[:2] for s in (s0 + 0.4, s1 - 0.4)], 0.8), need=0.4); m = f.mesh(p); face(m, s0, s1, LOW - 0.28, top, 0, TAN if i % 3 else TAN2); face(m, s0, s1, LOW - 0.28, top, -0.25, BACK, None, -1)
        m.box((s0, -0.28, top - 0.02), (s1, 0.03, top + 0.02), COPE if i != 1 else GALV, "x- x+ z-")
        for s, d in ((s0, -1), (s1, 1)): m.quad((s, -0.25, Z[8]), (s, 0, Z[8]), (s, 0, top), (s, -0.25, top), COPE, (d, 0, 0)) if top > Z[8] + 0.1 else None
    y = -16.05 + L * 1.5 / n; ROOM.stairs("roofstep", (-21.8, y, LOW), (-19.25, y, Z[8]), 1.4, 9, "steel#8e9396@0.25", build="steelDeck", open_sides=(1, -1), rail={"top": YELLOW, "bars": YELLOW, "steel": True}, stringer=DARK, supports=carriers(8, [(-21.5, y), (-20.3, y)]))


def returns():
    """Lime green boards on the sides of the slot, over the brick, on every floor that is open."""
    for name, a, b in (("rn", (-3.6, 8.9), (-3.6, 4.6)), ("rs", (3.6, 4.6), (3.6, 8.9)), ("rw", (-3.6, -14.85), (-3.6, -16.05))):
        for k in range(3, 8):
            p = next(q for q in KIT.panels if q.name == f"{name}.{k}.0"); f, _, o = WALLS[p.name]; m = f.mesh(p, tag="lime"); L = f.length; e0, e1 = (0.16 if name == "rn" else 0.02), L - (0.16 if name != "rn" else 0.02); z0, z1 = Z[k] - 0.29, Z[k + 1] - 0.31
            face(m, e0, e1, z0, z1, OUT + 0.055, LIME, o); tape(m, e0, e1, z0, z1, OUT + 0.055, o)


def base():
    """Floors 1 and 2."""
    # In the ground on the west and north: poured walls, seen from indoors only.
    ring = [((27.1, -13.3), (23.5, -13.3)), ((23.5, -13.3), (23.5, -26.5)), ((23.5, -26.5), (3.6, -26.5)), ((3.6, -26.5), (3.6, -14.85)), ((3.6, -14.85), (-3.6, -14.85)), ((-3.6, -14.85), (-3.6, -16.05)), ((-3.6, -16.05), (-28.0, -16.05)), ((-28.0, -16.05), (-28.0, -12.8)),
            ((-28.0, -12.8), (-33.3, -12.8)), ((-33.3, -12.8), (-33.3, -0.8)), ((-33.3, -0.8), (-28.0, -0.8)), ((-28.0, -0.8), (-28.0, 4.6)), ((-28.0, 4.6), (-19.2, 4.6)), ((-19.2, 4.6), (-19.2, 8.9)), ((-19.2, 8.9), (-7.5, 8.9)), ((-7.5, 8.9), (-7.5, 20.9))]
    for i, (a, b) in enumerate(ring): footing(f"r1.{i}", a, b, Z[1] - 0.28, Z[2] - 0.3)
    for i, (a, b) in enumerate(zip(PLANT[::-1], PLANT[::-1][1:] + PLANT[::-1][:1])): footing(f"r0.{i}", a, b, Z[0] - 0.5, Z[1] - SLAB)
    # Under the north-east wing the street sees the footing.
    q = (-7.5, 16.1 + 11.0 * 7.0 / 16.07)
    for name, a, b in (("u0", (-28.0, 10.3), (-16.7, 18.3)), ("u1", (-16.7, 18.3), (-14.5, 16.1)), ("u2", (-14.5, 16.1), q)): footing(name, a, b, -4.6, Z[2] - 0.3, back=False, front=True, out=0.02)
    footing("u3", (-28.0, 4.6), (-28.0, 10.3), -4.6, Z[2] - 0.3, back=False, front=True, out=0.02)
    # Boards and tape.
    S = sheathing
    S("bws", (27.1, -13.3), (23.5, -13.3), [2], (0, -1), doors={(2, 0): (1.6, 2.5)}, wide=3.6)
    S("bbs", (23.5, -13.3), (23.5, -26.5), [2], (-1, 1), blank=(1, 2, 3, 4), wide=2.7)
    S("bbw", (23.5, -26.5), (3.6, -26.5), [2], (1, 1), blank=(0, 1)); S("bbn", (3.6, -26.5), (3.6, -14.85), [2], (1, -1), blank=(3,))
    S("bsl", (3.6, -14.85), (-3.6, -14.85), [2], (-1, -1), wide=2.4); S("brw", (-3.6, -14.85), (-3.6, -16.05), [2], (-1, 1), blank=(0,))
    S("bnw", (-3.6, -16.05), (-28.0, -16.05), [2], (1, 1), doors={(2, 2): (2.2, 2.7)}, blank=(7, 8)); S("bln", (-28.0, -16.05), (-28.0, -12.8), [2], (1, -1), blank=(0,))
    S("bcw", (-28.0, -12.8), (-33.3, -12.8), [2], (-1, 1), blank=(0, 1)); S("bcn", (-33.3, -12.8), (-33.3, -0.8), [2], (1, 1), blank=range(9)); S("bce", (-33.3, -0.8), (-28.0, -0.8), [2], (1, -1), blank=(0,))
    S("ble", (-28.0, -0.8), (-28.0, 10.3), [2], (-1, 1), blank=(0,))
    S("d0", (-28.0, 10.3), (-16.7, 18.3), [2], (1, 1), doors={(2, 0): (1.6, 2.4)}); S("d1", (-16.7, 18.3), (-14.5, 16.1), [2], (1, -1)); S("d2", (-14.5, 16.1), (1.57, 27.1), [2], (-1, 1))
    S("d2l", q, (1.57, 27.1), [1], (0, 1), doors={(1, 1): (1.8, 2.6)}); S("d3", (1.57, 27.1), (8.6, 17.4), [1, 2], (1, 0), doors={(1, 2): (2.0, 2.7)}, wide=3.0)
    S("bse", (33.0, 2.0), (33.4, -13.3), [1, 2], (1, 1), LIME, doors={(1, 1): (1.8, 2.6), (1, 4): (1.8, 2.6)}); S("bsw", (33.4, -13.3), (27.1, -13.3), [2], (1, 0), LIME, wide=3.1); footing("r1.s", (33.4, -13.3), (27.1, -13.3), Z[1] - 0.28, Z[2] - 0.3)
    lime("h0", (8.6, 17.4), (8.6, 8.9), [1, 2], (0, -1), {(1, 0): (2.4, 2.8), (2, 1): (1.8, 2.5)})
    lime("h1", (8.6, 8.9), (27.1, 8.9), [1, 2], (-1, 1), {(1, 0): (1.6, 2.6), (1, 2): (2.6, 2.9), (1, 4): (2.2, 2.8), (2, 0): (1.6, 2.5)})
    lime("h2", (27.1, 8.9), (27.1, 2.0), [1, 2], (1, -1), {(1, 1): (2.4, 2.8)}); lime("h3", (27.1, 2.0), (33.0, 2.0), [1, 2], (-1, 0), {(1, 0): (1.8, 2.6)})


def everything():
    base(); tower(); returns()
