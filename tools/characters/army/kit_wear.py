"""Clothes and armour. blender -b --python run.py -- wear [names...]"""
import cloth as C
from kitlib import *
from kitlib import _bf

PARTS = {}


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


SKULL = A3(0, 1.672, -0.05)


def head_shell(rows, seg=40, start=0, stop=360, close=True, **k):
    """Helmet surface from rows of (y, half width, front, back): front and back are distances from the skull's centre line."""
    out = []
    n = seg if close else seg + 1
    a = np.radians(np.linspace(start, stop, n, endpoint=not close))
    for y, w, f, b in rows:
        c, s = np.cos(a), np.sin(a)
        # A slightly squared oval fits a head better than an ellipse.
        r = 1 / (np.abs(c) ** 2.3 + np.abs(s) ** 2.3) ** (1 / 2.3)
        out.append(np.stack([s * r * w, np.full(n, y), SKULL[2] - c * r * np.where(c > 0, f, b)], 1))
    ch = grid(np.array(out), close=close, **k)
    return outward(ch, SKULL)


def dome(y0, y1, w, f, b, power=2.0, rows=12, tip=0.0):
    """Rows for head_shell rising from a rim at y0 to a crown at y1. power 2 is round, 1 is a cone."""
    out = []
    for t in np.linspace(0, 1, rows):
        r = max((1 - t ** power) ** (1 / power), tip if t < 1 else 0.004)
        out.append((y0 + (y1 - y0) * t, w * r, f * r, b * r))
    return out


def rim_loop(y, w, f, b, seg=40, start=0, stop=360, drop=None):
    a = np.radians(np.linspace(start, stop, seg, endpoint=abs(stop - start) < 359))
    c, s = np.cos(a), np.sin(a); r = 1 / (np.abs(c) ** 2.3 + np.abs(s) ** 2.3) ** (1 / 2.3)
    yy = np.full(len(a), y) if drop is None else y + np.array([drop(np.degrees(t)) for t in a])
    return np.stack([s * r * w, yy, SKULL[2] - c * r * np.where(c > 0, f, b)], 1)


STEEL = dict(mat="steel", slot="metal")
IRON = dict(mat="iron", slot="metal")
LEATHER = dict(mat="leather", slot="leather")
BRASS = dict(mat="brass", slot="gold")


def bound(chunks, bone):
    return [c.bind(bone) for c in chunks]


def band_rivets(loop, every, r=0.0032, **k):
    n = unit(np.cross(np.roll(loop, -1, 0) - np.roll(loop, 1, 0), [0, 1, 0])); c = loop.mean(0)
    n = np.where((((loop - c) * n).sum(1) < 0)[:, None], -n, n)
    return rivets(loop[::every], n[::every], r, **k)


@part
def helmet_skullcap(p):
    s = thick(head_shell(dome(1.688, 1.795, 0.092, 0.122, 0.118, 2.1), **IRON), 0.003)
    loop = rim_loop(1.691, 0.0935, 0.1235, 0.1195)
    p.add(bound([s, tube(loop, 0.0032, 6, closed=True, **IRON)] + band_rivets(rim_loop(1.702, 0.0935, 0.1235, 0.1195), 5, **IRON), "head"))


@part
def helmet_nasal(p):
    rows = dome(1.683, 1.845, 0.094, 0.124, 0.12, 1.45, 14)
    shell = thick(head_shell(rows, **STEEL), 0.003)
    band = thick(head_shell([(1.681, 0.0965, 0.1265, 0.1225), (1.711, 0.0955, 0.1255, 0.1215)], **STEEL), 0.004)
    # Four ribs meet at the top: a spangenhelm made of riveted plates.
    ribs = []
    for a in (0, 90, 180, 270):
        pts = []
        for y, w, f, b in rows[1:-1]:
            c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
            pts.append((s * (w + 0.002), y, SKULL[2] - c * ((f if c > 0 else b) + 0.002)))
        ribs.append(tube(pts, 0.011, 8, squash=0.28, up=(np.sin(np.radians(a)), 0, -np.cos(np.radians(a))), **STEEL))
        for q in pts[1::3]:
            ribs.append(rivet(np.array(q) * [1.03, 1, 1] + [0, 0, 0], unit(np.array(q) - SKULL), 0.004, **STEEL))
    nose = []
    for y, hw in ((1.705, 0.017), (1.68, 0.012), (1.655, 0.011), (1.632, 0.0145), (1.618, 0.013)):
        z = -0.183 - (1.705 - y) * 0.16
        nose.append([(-hw, y, z + 0.004), (-hw * 0.4, y, z - 0.001), (hw * 0.4, y, z - 0.001), (hw, y, z + 0.004)])
    p.add(bound([shell, band, *ribs, thick(outward(grid(nose, **STEEL), (0, 1.66, 0)), 0.004)] + band_rivets(rim_loop(1.696, 0.097, 0.1275, 0.1235), 4, **STEEL), "head"))


@part
def helmet_kettle(p):
    crown = dome(1.7, 1.812, 0.096, 0.126, 0.122, 1.9, 12)
    shell = thick(head_shell(crown, **STEEL), 0.003)
    rows, a = [], np.linspace(0, 2 * np.pi, 44, endpoint=False)
    for t in np.linspace(0, 1, 6):
        c, s = np.cos(a), np.sin(a); r = 1 / (np.abs(c) ** 2.3 + np.abs(s) ** 2.3) ** (1 / 2.3)
        w = 0.0955 + 0.062 * t; f = np.where(c > 0, 0.1255 + 0.06 * t, 0.1215 + 0.06 * t)
        y = 1.703 - 0.02 * t ** 1.3 - 0.018 * t * np.abs(s) + 0.006 * np.sin(a * 3 + 1) * t
        rows.append(np.stack([s * r * w, y, SKULL[2] - c * r * f], 1))
    brim = outward(grid(rows, close=True, **STEEL), (0, 1.5, SKULL[2]))
    edge = tube(rows[-1], 0.0032, 6, closed=True, **STEEL)
    ridge = tube([(0, y, SKULL[2] - f - 0.001) for y, w, f, b in crown[:-1]] + [(0, y, SKULL[2] + b + 0.001) for y, w, f, b in crown[:-1][::-1]], 0.005, 6, squash=0.5, **STEEL)
    straps = both([tube([(0.09, 1.70, -0.065), (0.092, 1.65, -0.08), (0.075, 1.59, -0.105), (0.03, 1.552, -0.135), (0, 1.546, -0.142)], 0.006, 6, squash=0.3, up=(1, 0, 0), **LEATHER)])
    p.add(bound([shell, thick(brim, 0.0025), edge, ridge, *straps] + band_rivets(rim_loop(1.708, 0.0985, 0.1285, 0.1245), 4, **STEEL), "head"))


@part
def helmet_great(p):
    # Flat-topped barrel: lower plate, upper plate, crown, with a brass cross-ridge, sight slits and breaths.
    W, F, B = 0.106, 0.142, 0.128
    low = [(1.545, W * 0.99, F * 1.03, B * 0.96), (1.58, W * 1.0, F * 1.05, B), (1.62, W, F * 1.04, B), (1.664, W, F * 1.02, B)]
    up = [(1.676, W, F * 1.015, B), (1.72, W * 0.985, F * 0.99, B * 0.985), (1.765, W * 0.95, F * 0.95, B * 0.95), (1.792, W * 0.9, F * 0.9, B * 0.9)]
    top = [(1.792, W * 0.9, F * 0.9, B * 0.9), (1.804, W * 0.72, F * 0.72, B * 0.72), (1.81, W * 0.35, F * 0.35, B * 0.35), (1.812, 0.003, 0.003, 0.003)]
    chunks = [thick(head_shell(r, 48, **STEEL), 0.003) for r in (low, up, top)]
    # The gap between the plates is the sight; close it at the back and beside the nose.
    dark = head_shell([(1.655, W * 0.965, F * 0.98, B * 0.97), (1.685, W * 0.965, F * 0.98, B * 0.97)], 48, mat="iron", slot="dark")
    chunks += [dark, thick(head_shell([(1.656, W * 1.02, F, B * 1.025), (1.684, W * 1.02, F, B * 1.025)], 20, 75, 285, close=False, **STEEL), 0.004)]
    ridge = [(0, y, SKULL[2] - f - 0.002) for y, w, f, b in low + up]
    chunks.append(tube(ridge, 0.013, 8, squash=0.35, up=(0, 0, -1), **BRASS))
    for s in (1, -1):
        bar = [rim_loop(1.67, W * 1.012, F * 1.045, B, 9, 2 * s, 72 * s) + [0, dy, 0] for dy in (0.0115, -0.0115)]
        chunks += [tube(b, 0.0042, 6, **STEEL) for b in bar]
        for r in range(4):
            for c in range(5):
                if (r + c) % 2 == 0:
                    q = rim_loop(1.578 + r * 0.017, W * 1.003, F * 1.047, B, 2, s * (16 + c * 9), s * (17 + c * 9))[0]
                    n = unit(q * [1, 0, 1] - [0, 0, SKULL[2]]); d = revolve([(0.0032, 0), (0.0001, 0.0006)], 6, mat="iron", slot="dark").move(rot=frame(n)).move(q + n * 0.0008); chunks.append(d)
    chunks += band_rivets(rim_loop(1.688, W * 1.002, F * 1.017, B * 1.004), 4, 0.003, **STEEL) + band_rivets(rim_loop(1.652, W * 1.003, F * 1.027, B * 1.004), 4, 0.003, **STEEL)
    p.add(bound(chunks, "head"))


def bascinet(p, visor):
    # Tall egg with the point behind the centre, open face framed by a riveted strip.
    ys = np.linspace(0, 1, 15); W, F, B = 0.096, 0.126, 0.122; rows = []
    a = np.linspace(0, 360, 48, endpoint=False)
    for t in ys:
        r = max((1 - t ** 1.75) ** (1 / 1.75), 0.004); y = 1.70 + 0.158 * t; back = 0.03 * t ** 2
        q = rim_loop(y, W * r, F * r, B * r, 48); q[:, 2] += back; rows.append(q)
    top = grid(rows, close=True, **STEEL)
    sides = []
    for t in np.linspace(0, 1, 7):
        y = 1.70 - 0.115 * t
        q = rim_loop(y, W * (1 + 0.02 * t), F, B * (1 - 0.1 * t), 31, 58 + 6 * t, 302 - 6 * t); sides.append(q)
    side = grid(sides, **STEEL)
    chunks = [thick(outward(top, SKULL), 0.003), thick(outward(side, SKULL), 0.003)]
    face = np.concatenate([[s[0] for s in sides][::-1], rim_loop(1.70, W * 1.005, F * 1.005, B, 16, 58, -58), [s[-1] for s in sides]])
    chunks.append(tube(face, 0.0045, 6, **STEEL))
    low = sides[-1]
    chunks += [tube(low, 0.004, 6, **BRASS)] + band_rivets(low + [0, 0.014, 0], 2, 0.0035, **BRASS)
    if visor:
        # Pointed visor with sight and breaths, hinged at the temples.
        cols = np.linspace(-78, 78, 33); vis = []
        for t in np.linspace(0, 1, 13):
            y = 1.722 - 0.165 * t; out = 0.012 + 0.072 * np.exp(-((t - 0.6) / 0.24) ** 2); row = []
            for c in cols:
                k = np.cos(np.radians(c * 0.98)) ** 5
                q = rim_loop(y - 0.018 * k * smooth(0.2, 1, t), W * 1.05, F * 1.035, B, 2, c, c + 1)[0]; n = unit(q * [1, 0, 1] - [0, 0, SKULL[2]]); row.append(q + n * (0.004 + out * k))
            vis.append(row)
        vis = np.array(vis)
        chunks.append(thick(outward(grid(vis, sharp=50, **STEEL), SKULL), 0.003))
        for s in (1, -1):
            slot = [vis[3][16 + s * i] + [0, 0.002, 0] for i in range(2, 11)]
            chunks += [tube(slot, 0.0042, 6, squash=0.6, mat="iron", slot="dark"), tube(np.array(slot) + [0, 0.0085, -0.001], 0.0036, 6, **STEEL), tube(np.array(slot) - [0, 0.0085, 0.001], 0.0036, 6, **STEEL)]
            for i in range(4):
                for j in range(3):
                    q = vis[7 + i][16 + s * (2 + j * 2 + i % 2)]; n = unit(q - SKULL)
                    chunks.append(revolve([(0.0036, 0), (0.0001, 0.0008)], 6, mat="iron", slot="dark").move(rot=frame(n)).move(q + n * 0.001))
            piv = rim_loop(1.705, W * 1.06, F, B, 2, s * 80, s * 81)[0]
            chunks.append(revolve([(0.014, 0), (0.013, 0.004), (0.005, 0.007), (0.0005, 0.008)], 12, **BRASS).move(rot=frame((s, 0, 0))).move(piv))
    p.add(bound(chunks, "head"))


@part
def helmet_bascinet(p):
    bascinet(p, True)


@part
def helmet_openBascinet(p):
    bascinet(p, False)


@part
def helmet_sallet(p):
    # Swept tail, open face, a keel over the top.
    W, F, B = 0.098, 0.13, 0.124; rows = []
    for t in np.linspace(0, 1, 12):
        r = max((1 - t ** 2.1) ** (1 / 2.1), 0.004); rows.append(rim_loop(1.695 + 0.115 * t, W * r, F * r, B * r, 48))
    skirt = []
    for t in np.linspace(0, 1, 7):
        q = rim_loop(1.695 - 0.02 * t, W * (1 + 0.07 * t), F * (1 + 0.03 * t), B * (1 + 0.5 * t ** 1.4), 48)
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False); q[:, 1] -= t * 0.085 * (0.5 - 0.5 * np.cos(a)) ** 0.8; skirt.append(q)
    keel = [(0, y, SKULL[2] + s * (o + 0.001)) for s, seq in ((-1, range(12)), (1, range(10, -1, -1))) for i in seq for y, o in [(1.695 + 0.115 * np.linspace(0, 1, 12)[i], (F if s < 0 else B) * max((1 - np.linspace(0, 1, 12)[i] ** 2.1) ** (1 / 2.1), 0.004))]]
    chunks = [thick(outward(grid(rows, close=True, **STEEL), SKULL), 0.003), thick(outward(grid(skirt, close=True, **STEEL), (0, 1.75, SKULL[2])), 0.003), tube(skirt[-1], 0.0038, 6, closed=True, **STEEL), tube(keel, 0.006, 6, squash=0.6, **STEEL)]
    chunks += band_rivets(rim_loop(1.7, W * 1.003, F * 1.003, B * 1.003), 4, 0.0034, **BRASS)
    strap = both([tube([(0.095, 1.68, -0.055), (0.09, 1.63, -0.075), (0.066, 1.575, -0.11), (0.0, 1.548, -0.142)], 0.006, 6, squash=0.3, up=(1, 0, 0), **LEATHER)])
    p.add(bound(chunks + strap, "head"))


def soft_head(rows, noise=0.0, seg=40, **k):
    ch = head_shell(rows, seg, sharp=80, **k)
    n = weld_normals(ch); f = np.sin(ch.v[:, 0] * 90 + ch.v[:, 1] * 60) * np.sin(ch.v[:, 2] * 75 - ch.v[:, 1] * 110)
    ch.v = ch.v + n * (f * noise)[:, None]
    return ch


@part
def helmet_cap(p):
    # Felt cap with a turned-up brim, slumped to one side.
    rows = [(1.694, 0.092, 0.122, 0.118), (1.72, 0.096, 0.125, 0.123), (1.75, 0.093, 0.12, 0.122), (1.775, 0.08, 0.1, 0.11), (1.795, 0.055, 0.068, 0.085), (1.806, 0.025, 0.03, 0.045), (1.808, 0.002, 0.002, 0.002)]
    c = soft_head(rows, 0.0022, mat="wool", slot="field"); c.v[:, 0] += smooth(1.74, 1.81, c.v[:, 1]) * 0.018
    brim = soft_head([(1.692, 0.0935, 0.1235, 0.1195), (1.69, 0.1, 0.13, 0.126), (1.705, 0.104, 0.134, 0.131), (1.724, 0.103, 0.132, 0.131), (1.727, 0.098, 0.127, 0.126)], 0.0015, mat="wool", slot="field")
    p.add(bound([c, brim], "head"))


@part
def helmet_bandage(p):
    chunks = []
    for i, (y, tilt, r) in enumerate(((1.70, 9, 0), (1.715, -7, 0.0015), (1.69, 14, 0.003), (1.727, 3, 0.002))):
        loop = rim_loop(y, 0.0945 + r, 0.1255 + r, 0.1205 + r, 40, drop=lambda a, t=tilt: np.sin(np.radians(a + t * 9)) * t * 0.0011)
        chunks.append(tube(loop, 0.021, 8, squash=0.2, closed=True, mat="linen", slot="white", sharp=80))
    chunks.append(tube([(0.088, 1.715, -0.02), (0.1, 1.70, 0.0), (0.098, 1.66, 0.012), (0.103, 1.62, 0.016)], [0.011, 0.012, 0.01, 0.006], 6, squash=0.25, mat="linen", slot="white"))
    p.add(bound(chunks, "head"))


@part
def helmet_pilgrimHat(p):
    a = np.linspace(0, 2 * np.pi, 44, endpoint=False); rows = []
    for t in np.linspace(0, 1, 8):
        c, s = np.cos(a), np.sin(a); w = 0.094 + 0.125 * t; f = np.where(c > 0, 0.124 + 0.1 * t, 0.12 + 0.14 * t)
        # Pushed back on the head: the brim turns up over the eyes, or nobody would ever see this man's face.
        y = 1.712 - 0.035 * t + 0.022 * np.sin(a * 2 + 0.7) * t ** 2 + 0.055 * t ** 1.5 * np.clip(c, 0, 1) ** 1.5 - 0.02 * t ** 2 * np.clip(-c, 0, 1) + 0.01 * np.sin(a * 5) * t ** 2
        rows.append(np.stack([s * w, y, SKULL[2] - c * f], 1))
    brim = thick(outward(grid(rows, close=True, mat="straw", slot="rope", sharp=70), (0, 1.4, SKULL[2])), 0.005)
    crown = soft_head(dome(1.7, 1.806, 0.095, 0.125, 0.121, 2.6, 10), 0.0015, mat="straw", slot="rope")
    band = tube(rim_loop(1.712, 0.097, 0.127, 0.123), 0.008, 6, squash=0.35, closed=True, mat="linen", slot="field")
    cord = both([tube([(0.09, 1.70, -0.05), (0.088, 1.63, -0.07), (0.06, 1.56, -0.11), (0.012, 1.5, -0.15)], 0.0025, 5, mat="rope", slot="rope")])
    p.add(bound([crown, brim, band, *cord], "head"))


def neck_cape(mat, slot, length, lift, stiff=6, grow=0.05, dag=0.0, heavy=0.3, seg=72, loose=0.03, folds=0.0):
    """The part of a hood or coif that falls over the neck and shoulders. Closed under the chin, then laid along the padded chest."""
    a = np.linspace(-180, 180, seg, endpoint=False); c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); rows = []
    # y and z at the front and the back, and the half width.
    for yf, zf, yb, zb, w in ((1.562, -0.186, 1.575, -0.004, 0.081), (1.538, -0.18, 1.55, 0.004, 0.082), (1.513, -0.16, 1.528, 0.022, 0.088), (1.487, -0.155, 1.508, 0.05, 0.106)):
        k = (1 + c) / 2; rows.append(np.stack([s * w, lerp(yb, yf, k), lerp(zb, zf, k)], 1))
    pv, pf = _padded(); tree = make_bvh(pv, pf); o = np.array([0, 1.30, -0.03]); prof = []
    for j in range(seg):
        path = []
        for e in np.radians(np.linspace(62, -45, 80)):
            d = np.array([s[j] * np.cos(e), np.sin(e), -c[j] * np.cos(e)]); h = tree.ray_cast(Vector(o + d * 0.7), Vector(-d), 0.7)
            if h[0] is not None:
                path.append(np.array(h[0]) + d * lift)
        path = np.array(path); start = rows[-1][j]
        path = path[path[:, 1] < start[1] + 0.004]; path = path[np.linalg.norm((path - o) * [1, 0, 1], axis=1) > np.linalg.norm((start - o) * [1, 0, 1]) * 0.98]
        path = np.concatenate([[start], path]); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); prof.append((l, path))
    for t in np.linspace(0, 1, 13)[1:]:
        L = t * (length - dag * (np.sin(np.radians(a) * 13) > 0) * t); rows.append(np.array([[np.interp(L[j], prof[j][0], prof[j][1][:, m]) for m in range(3)] for j in range(seg)]))
    P = np.array(rows)
    for _ in range(3):
        Q = P.copy(); Q[4:-1] = (P[3:-2] + 2 * P[4:-1] + P[5:]) / 4; P = (np.roll(Q, 1, 1) + 2 * Q + np.roll(Q, -1, 1)) / 4
    ch = outward(grid(P, close=True, mat=mat, slot=slot, sharp=80), (0, 1.42, -0.03))
    first, inv = welded(ch); order = np.sort(first); at = np.searchsorted(order, first[inv]); f = [[int(at[i]) for i in q] for q in ch.f]; base = ch.v[order]; n = normals(base, f)
    pin = smooth(1.475, 1.505, base[:, 1])
    out = drape(base, f, pin=pin, grow=grow, frames=22, gap=0.004, stiff=stiff, bend=0.4, mass=heavy, body=False, extra=[_padded()])
    out = clamp_normal(out, base, n, -0.002, loose)
    if folds:  # it bunches where neck meets shoulder and falls away in a few broad waves
        az = np.arctan2(base[:, 0], -(base[:, 2] + 0.03)); down = smooth(1.53, 1.36, base[:, 1]); roll = smooth(1.45, 1.49, base[:, 1]) * smooth(1.56, 1.52, base[:, 1])
        out = out + n * (folds * down * (np.abs(np.sin(az * 3.5 + 0.8 * np.sin(az * 2 + 1))) ** 0.8 - 0.15) + folds * 0.8 * roll * (0.5 + 0.5 * np.sin(base[:, 1] * 260 + az * 1.5)))[:, None]
    ch.v = out[at]
    ch.w = nearest_weights(ch.v, only=["neck", "chest", "clavL", "clavR", "upperarmL", "upperarmR", "spine2"])
    t = smooth(1.49, 1.555, ch.v[:, 1])[:, None]; ch.w = ch.w * (1 - t) + head_neck_weights(ch.v) * t
    return ch


_pad = None


def _padded():
    """Chest and shoulders thickened to the depth of a gambeson, so outer layers never sink into inner ones."""
    global _pad
    if _pad is None:
        v, f, w = cut_tights(lambda p, w: (p[:, 1] > 0.9) & (w[:, [INDEX["forearmL"], INDEX["forearmR"]]].sum(1) < 0.3) & (p[:, 1] < 1.5), 0)
        _pad = (v + normals(v, f) * 0.027, f)
    return _pad


def slack(q, amount, open_deg=50):
    """Folds of something worn rather than cast: creases that run from the brow back and down to the nape, deepest where the head
    turns, none along the face opening. Returns metres along the normal."""
    az = np.degrees(np.arctan2(np.abs(q[:, 0]), -(q[:, 2] - SKULL[2]))); side = np.sign(q[:, 0] + 1e-6); y = q[:, 1]
    free = smooth(open_deg + 4, open_deg + 34, az) * smooth(1.80, 1.74, y); low = smooth(1.70, 1.60, y)
    ridge = lambda u: np.abs(np.sin(u)) ** 0.7 - 0.6
    sweep = ridge((y - 1.6) * 62 + az * 0.034 + side * 0.9) * (0.45 + 0.55 * low); drop = ridge(np.radians(az) * 4.5 + y * 16 + side * 0.6) * smooth(1.72, 1.62, y); dent = np.sin(q[:, 2] * 34 + 1.2) * np.sin(q[:, 0] * 27 + y * 21)
    return amount * free * (0.62 * sweep + 0.5 * drop + 0.4 * dent)


def hood_top(mat, slot, open_deg, noise, thickness=0.004, back=0.0, w=0.092, f=0.118, b=0.116, folds=0.0, dense=1):
    """Cloth or mail round the head with a face opening."""
    rows = []; ys = np.linspace(0, 1, 16 * dense)
    for t in ys:
        ang = np.radians(90 * t); y = 1.70 + 0.105 * np.sin(ang); r = max(np.cos(ang), 0.004)
        rows.append(rim_loop(y, w * r, f * r, (b + back) * r, 48 * dense))
    crown = outward(grid(rows, close=True, mat=mat, slot=slot, sharp=80), SKULL)
    low = []
    for t in np.linspace(0, 1, 11 * dense):
        y = 1.70 - 0.165 * t; k = smooth(0.35, 1, t); gap = open_deg * (0.74 + 0.26 * smooth(0, 0.28, t)) * (1 - 0.45 * smooth(0.45, 1, t))
        low.append(rim_loop(y, w * (1 - 0.1 * k), f * (1.0 + 0.06 * smooth(0.2, 0.6, t) - 0.05 * k), (b + back) * (1 - 0.32 * k), 45 * dense, gap, 360 - gap))
    side = outward(grid(low, mat=mat, slot=slot, sharp=80), (0, 1.62, SKULL[2]))
    if folds:
        for c in (crown, side):
            n = weld_normals(c); c.v = c.v + n * slack(c.v, folds, open_deg)[:, None]
    out = [thick(crown, thickness), thick(side, thickness)]
    for c in out:
        n = weld_normals(c); q = c.v; g = np.sin(q[:, 0] * 70 + q[:, 1] * 95) * np.sin(q[:, 2] * 80 + q[:, 1] * 40); c.v = q + n * (g * noise)[:, None]
    edge = np.concatenate([[r[0] for r in low][::-1], rim_loop(1.70, w, f, b, 14, open_deg * 0.74, -open_deg * 0.74), [r[-1] for r in low]])
    chin = np.concatenate([[low[-1][-1]], rim_loop(low[-1][0][1], w * 0.9, f * 1.01, b, 7, -open_deg * 0.55, open_deg * 0.55), [low[-1][0]]])
    return out, edge, chin


def cowl(mat, slot, cape=0.25, wide=(0.1, 0.122, 0.11), face=(50, 1.728, 1.532), peak=0.05, neck=1.0, spare=0.05, stiff=9, bend_=1.2, mass=0.45, frames=44, sweep=0.005, under=0.029, waves=5, wave=0.014, thickness=0.006, seg=100, seed=0, crumple=1.0, soft=3, brow=0.0055):
    """A hood cut from one piece: over the skull, straight off the back of the head on to the shoulders, out over the arms.

    Seen from behind a worn hood has no neck. The cloth leaves the head at the ears, slopes to the shoulders like a tent and folds
    where the slope ends, because the piece is longer there than the way it has to go. Returns the cloth, the line of the face
    opening and a function that finds the surface, for whatever is sewn on.
    """
    ang = np.linspace(-180, 180, seg, endpoint=False); a = np.radians(ang); c, s_ = np.cos(a), np.sin(a); back = np.clip(-c, 0, 1); front = np.clip(c, 0, 1); w, f, b = wide; rows, ys = [], []; g = np.random.default_rng(seed); ph = g.uniform(0, 6.28, 6)
    for t in np.linspace(0.05, 1, 12):  # the skull, drawn out to a blunt point at the back
        q = np.pi / 2 * t; y = 1.708 + 0.1 * np.cos(q); r = np.sin(q)
        rows.append(np.stack([s_ * w * r, np.full(seg, y) + peak * 0.22 * back ** 3 * np.sin(np.pi * t), SKULL[2] - np.where(c > 0, c * f, c * b) * r + peak * back ** 6 * np.sin(np.pi * min(1, t * 1.15)) ** 2], 1)); ys.append(y)
    # From here down: height, then the distance from the axis of the head at the side, behind and in front.
    prof = np.array([(1.708, w, b, f), (1.66, w * 1.04, b * 1.02, f * 1.03), (1.61, w * 1.08 * neck, b * 1.05, f * 1.06), (1.56, w * 1.24 * neck, b * 1.16, f * 1.09), (1.525, w * 1.52, b * 1.36, f * 1.14), (1.495, w * 1.92, b * 1.6, f * 1.22), (1.468, w * 2.34, b * 1.86, f * 1.36), (1.43, w * 2.68, b * 2.06, f * 1.5), (1.38, w * 2.86, b * 2.16, f * 1.58), (1.31, w * 2.96, b * 2.22, f * 1.62), (1.22, w * 3.04, b * 2.28, f * 1.66)])
    way = np.concatenate([[0], np.cumsum(np.hypot(np.diff(prof[:, 0]), np.diff(prof[:, 1])))]); total = np.interp(1.495, prof[::-1, 0], way[::-1]) + cape
    for l in np.linspace(0, 1, 34)[1:]:
        L = total * l * (1 + 0.05 * smooth(0.55, 1, l) * np.sin(a * 2 + ph[0]) + 0.03 * smooth(0.55, 1, l) * c); y, W, B, F = (np.interp(L, way, prof[:, k]) for k in range(4)); m = np.interp(total * l, way, prof[:, 0]); r = np.where(c > 0, F, B)
        # Spare cloth is there before the fall: slack rolls round the neck, higher on one side, and broad waves in the cape.
        slack_ = np.exp(-((m - 1.55) / 0.045) ** 2) * 0.017 * crumple * np.sin(y * 105 + 1.5 * np.sin(a + ph[1]) + ph[2]) * (0.35 + 0.65 * smooth(20, 60, np.abs(ang))); out = 1 + (slack_ + wave * 1.6 * smooth(1.5, 1.4, m) * np.sin(a * waves + ph[3] + 0.6 * np.sin(a * 2 + ph[4]))) / 0.2
        rows.append(np.stack([s_ * W * out, y, SKULL[2] + 0.012 * smooth(1.6, 1.48, y) - c * r * out], 1)); ys.append(m)
    P = np.array(rows); ys = np.array(ys); R = len(P); half, top, low = face; mid, tall = (top + low) / 2, (top - low) / 2
    # The hole for the face. Its edge is moved on to a smooth egg, or the opening would be a staircase.
    arch = lambda y: half * np.sqrt(np.clip(1 - ((y - mid) / tall) ** 2, 0, 1)) ** 0.8; hole = np.abs(ang)[None] < arch(P[:, :, 1]) - 0.01; hole[~((P[:, :, 1] < top) & (P[:, :, 1] > low))] = False; cut = np.array([hole[i, j] or hole[i, (j + 1) % seg] or hole[i + 1, j] or hole[i + 1, (j + 1) % seg] for i in range(R - 1) for j in range(seg)])
    v, quads, dress = C.closed(P, mat=mat, slot=slot); kept = [q for q, x in zip(quads, cut) if not x]; count = {}
    for q in kept:
        for u, x in zip(q, q[1:] + q[:1]):
            k = (min(u, x), max(u, x)); count[k] = count.get(k, 0) + 1
    nxt = {}
    for (u, x), k in count.items():
        if k == 1 and u // seg > 0 and x // seg < R - 1 and u // seg < R - 1:
            nxt.setdefault(u, []).append(x); nxt.setdefault(x, []).append(u)
    loop = [min(nxt, key=lambda i: v[i, 1])]
    while True:
        go = [i for i in nxt[loop[-1]] if i not in loop[-2:]]
        if not go or go[0] == loop[0] or len(loop) > 300:
            break
        loop.append(go[0])
    line = v[loop]
    for _ in range(14):
        line = (np.roll(line, 1, 0) + 2 * line + np.roll(line, -1, 0)) / 4
    move = np.zeros_like(v); move[loop] = line - v[loop]; near = np.zeros(len(v)); near[loop] = 1
    for _ in range(3):  # neighbours come along
        move = np.where((near > 0)[:, None], move, C.even(move, kept, 2, 0.8)); near = np.maximum(near, 0)
    v = v + move; used = np.zeros(len(v), bool); used[np.unique(kept)] = True
    solids = [(C.body(), _bf[(REF[_bf][:, :, 1] > 1.5).all(1)]), C.padded(under, low=1.05)]; row = np.arange(len(v)) // seg; edge = np.zeros(len(v)); edge[loop] = 1
    pin = np.maximum(smooth(1.755, 1.80, v[:, 1]), edge * 0.55 * smooth(1.60, 1.70, v[:, 1])); ids = np.flatnonzero(used); to = np.full(len(v), -1); to[ids] = np.arange(len(ids)); fs = [[int(to[i]) for i in q] for q in kept]
    out = C.fall(v[ids], fs, solids, pin=pin[ids], frames=frames, mass=mass, stiff=stiff, bend_=bend_, spare=spare, quality=6); rim_ = np.maximum(edge[ids], (row[ids] == R - 1) * 1.0)
    # Round the skull the cloth lies on hair and lining and loses its pleats; the rest is only evened a little. Then the few long
    # folds a worn hood really has there: from the temples down and round to the nape, where the weight of the cape pulls.
    out = C.even(out, fs, 14, 0.7, pin=np.maximum(rim_, 1 - smooth(1.58, 1.67, out[:, 1]))); out = C.even(out, fs, soft, 0.5, pin=rim_ * 0.7)
    # Behind the armpit the arm pinches the cape to a navel no wool would make: deep narrow pits are pulled flat.
    out = C.flat(out, fs, pin=rim_, where=smooth(1.5, 1.47, out[:, 1]))
    th = ang[ids % seg]; y = out[:, 1]; way_ = y + 0.13 * smooth(45, 180, np.abs(th)) + 0.012 * np.sin(np.radians(th) + ph[5]); fold = np.abs(np.cos(np.pi * way_ / 0.052)) ** 3 - 0.3; out = out + normals(out, fs) * (sweep * fold * smooth(48, 80, np.abs(th)) * smooth(1.785, 1.74, y) * smooth(1.53, 1.6, y) * (0.75 + 0.25 * np.sin(np.radians(th) * 2 + ph[2])))[:, None]
    out = C.clear(out, fs, solids, 0.006); out = C.even(out, fs, 1, 0.5, pin=rim_)
    ws = C.weights_at(out, ["chest", "clavL", "clavR", "upperarmL", "upperarmR"]); ws = C.even(ws, fs, 34, 0.8); t = smooth(1.485, 1.56, out[:, 1])[:, None]; up = smooth(1.545, 1.6, out[:, 1])[:, None]; ws = C.four(C.even(C.four(C.even(ws * (1 - t) + (rigid(len(out), "neck") * (1 - up) + rigid(len(out), "head") * up) * t, fs, 20, 0.6)), fs, 4, 0.5)); top_ = row[ids] == 0; out[top_] = out[top_].mean(0) + [0, 0.0035, 0]; ws[top_] = ws[top_].mean(0); still = C.unbend(out, ws)
    full, W = v.copy(), np.zeros((len(v), len(NAMES))); full[ids] = still; W[ids] = ws; W[~used, INDEX["head"]] = 1; ch = outward(dress(full, W, cut), (0, 1.5, -0.04)); at = np.unique([i for q in ch.f for i in q]); back_ = np.full(len(ch.v), -1); back_[at] = np.arange(len(at)); ch = Chunk(ch.v[at], [[int(back_[i]) for i in q] for q in ch.f], ch.uv[at], mat, slot, "none", ch.w[at], 80)
    line, lw = full[loop], W[loop]
    for _ in range(8):  # the line itself is as smooth as the band sewn over it, and the cloth goes to meet it
        line = (np.roll(line, 1, 0) + 2 * line + np.roll(line, -1, 0)) / 4; lw = (np.roll(lw, 1, 0) + 2 * lw + np.roll(lw, -1, 0)) / 4
    kd = C.KDTree(len(loop))
    for k, i in enumerate(loop):
        kd.insert(full[i], k)
    kd.balance()
    for i, q in enumerate(ch.v):
        _, k, d = kd.find(q)
        if d < 0.02:
            ch.v[i] = q + (line[k] - full[loop[k]]) * (1 - d / 0.02)
    band = tube(line, brow, 7, closed=True, squash=0.75, mat=mat, slot=slot, sharp=80); band.w = np.repeat(np.concatenate([lw, lw[:1]]), 8, 0) if band.v.shape[0] == (len(line) + 1) * 8 else None
    return [C.hem(ch, thickness, 0.034, 0.0018, 0.013), band], (line, ch), make_bvh(still, fs)


def head_neck_weights(v):
    t = smooth(1.50, 1.585, v[:, 1])[:, None]
    return rigid(len(v), "neck") * (1 - t) + rigid(len(v), "head") * t


@part
def helmet_coif(p):
    top, edge, chin = hood_top("mail", "metal", 47, 0.0012)
    band = tube(edge, 0.005, 6, mat="leather", slot="leather")
    for c in top + [band]:
        c.w = head_neck_weights(c.v); p.add(c)
    p.add(neck_cape("mail", "metal", 0.15, 0.007, stiff=10, grow=0.02, heavy=0.9))


@part
def helmet_hood(p):
    cloth, (_, plain), tree = cowl("wool", "under", 0.235, spare=0.03, bend_=2.0, wave=0.024)
    # The point is drawn out into a tail and hangs down the back of the head on to the cape, wherever that turns.
    def behind(x, y):
        h = tree.ray_cast(Vector((x, y, 0.6)), Vector((0, 0, -1)), 1.0)[0]; return h.z if h is not None else 0.05
    ys = np.linspace(1.735, 1.33, 15); xs = 0.004 + 0.018 * np.sin(np.arange(15) * 0.36); r = np.interp(np.arange(15), [0, 3, 14], [0.027, 0.02, 0.0135]); floor = np.array([max(behind(x, y + e) for e in (-0.012, 0, 0.012)) for x, y in zip(xs, ys)]) + r * 0.62; z = floor.copy()
    for _ in range(12):
        z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4; z = np.maximum(z, floor)
    for _ in range(3):
        z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4
    at = np.concatenate([[(0, 1.785, behind(0, 1.785) - 0.034), (0.001, 1.762, behind(0, 1.762) - 0.012)], np.stack([xs, ys, z], 1)]); at[1:7] = (at[:6] + 2 * at[1:7] + at[2:8]) / 4; r = np.concatenate([[0.026, 0.029], r])
    tail = tube(at, np.array(r), 10, squash=0.72, up=(0, 0, 1), mat="wool", slot="under", sharp=80); tail.v = tail.v + weld_normals(tail) * (0.002 * np.sin(tail.v[:, 1] * 90 + tail.v[:, 0] * 40))[:, None]
    still = plain.v; kd = C.KDTree(len(still))
    for i, q in enumerate(still):
        kd.insert(q, i)
    kd.balance(); tail.w = np.array([np.mean([plain.w[j] for _, j, _ in kd.find_n(q, 6)], 0) for q in tail.v])
    p.add(cloth, tail)


@part
def helmet_leatherHood(p):
    # The Guild's fire hood: heavy leather, riveted seam, glass eyepieces pushed up on the brow.
    hide, _, tree = cowl("leather", "leather", 0.2, wide=(0.1, 0.124, 0.112), face=(47, 1.722, 1.532), peak=0.0, neck=1.04, under=lambda q: lerp(0.031, 0.054, smooth(1.5, 1.42, q[:, 1])), spare=0.0, sweep=0.0025, soft=6, stiff=25, bend_=9, mass=0.9, waves=4, wave=0.01, thickness=0.007, seed=3, crumple=0.6)
    # Seam over the crown, strap and eyepieces lie on the hood as it fell.
    def on(d, off=0.0, o=A3(0, 1.70, -0.05)):
        d = unit(np.asarray(d, float)); h = tree.ray_cast(Vector(o + d * 0.4), Vector(-d), 0.36)[0]; return np.array(h if h is not None else tree.find_nearest(Vector(o + d * 0.12))[0]) + d * off
    chunks = []; seam = [on((0, np.sin(a), -np.cos(a)), 0.002) for a in np.linspace(0.4, np.pi - 0.1, 18)]
    seam = np.array(seam)
    for _ in range(3):
        seam[1:-1] = (seam[:-2] + 2 * seam[1:-1] + seam[2:]) / 4
    chunks.append(tube(seam, 0.0036, 6, squash=2.6, up=(1, 0, 0), **LEATHER)); chunks += [rivet(q + unit(q - [0, 1.70, -0.05]) * 0.003, unit(q - [0, 1.70, -0.05]), 0.0038, **BRASS) for q in seam[1::2]]
    strap = np.array([on((np.sin(a), 0.2 + 0.1 * np.cos(a), -np.cos(a)), 0.0035) for a in np.linspace(0, 2 * np.pi, 40, endpoint=False)])
    for _ in range(3):
        strap = (np.roll(strap, 1, 0) + 2 * strap + np.roll(strap, -1, 0)) / 4
    chunks.append(tube(strap, 0.0095, 6, squash=0.3, closed=True, mat="leather", slot="dark"))
    for s in (1, -1):
        d = unit(A3(s * 0.27, 0.32, -1)); q = on(d, 0.004); n = unit(d * [1, 0.8, 1])
        chunks += [revolve([(0.024, -0.01), (0.0265, 0.006), (0.024, 0.013), (0.0205, 0.013), (0.02, 0.006)], 16, **BRASS).move(rot=frame(n)).move(q), revolve([(0.0215, 0.007), (0.012, 0.0095), (0.0003, 0.0105)], 14, mat="glass", slot="dark").move(rot=frame(n)).move(q)]
    for c in chunks:
        c.w = head_neck_weights(c.v); p.add(c)
    p.add(hide)


@part
def crest_plume(p):
    chunks = []
    for i in range(9):
        a = i / 8 - 0.5; pts = [(a * 0.02, 1.85, 0.0), (a * 0.06, 1.95, 0.02 + abs(a) * 0.02), (a * 0.12, 2.02, 0.08), (a * 0.15, 2.0, 0.17), (a * 0.16, 1.92, 0.235 - abs(a) * 0.05)]
        chunks.append(tube(np.array(pts) + rng.normal(0, 0.006, (5, 3)), [0.006, 0.02, 0.026, 0.02, 0.004], 7, squash=0.4, mat="fur", slot="field" if i % 2 else "white", sharp=80))
    chunks.append(revolve([(0.012, 1.775), (0.012, 1.83), (0.01, 1.85), (0.013, 1.868), (0.006, 1.872)], 10, **BRASS).move((0, 0, 0.0)))
    p.add([c.bind("loose") if False else c.bind("head") for c in chunks])


@part
def crest_horsehair(p):
    chunks = [revolve([(0.012, 1.775), (0.014, 1.84), (0.011, 1.87), (0.015, 1.9), (0.007, 1.905)], 10, **BRASS)]
    for i in range(14):
        a = i / 13 * 2 * np.pi; o = np.array([np.sin(a), 0, np.cos(a)]) * 0.008; d = np.array([np.sin(a) * 0.03, 0, 0.02 + np.cos(a) * 0.02])
        chunks.append(tube([o + (0, 1.895, 0), o + d + (0, 1.935, 0.02), o + d * 1.6 + (0, 1.88, 0.09), o + d * 1.8 + (0, 1.72, 0.15), o + d * 1.7 + (0, 1.56 + rng.uniform(-0.05, 0.04), 0.165)], [0.005, 0.012, 0.014, 0.012, 0.003], 5, squash=0.5, mat="hair", slot="field" if i % 3 else "white", sharp=80))
    p.add(bound(chunks, "head"))


@part
def crest_horns(p):
    for s in (1, -1):
        path = [(s * x, y, z) for x, y, z in ((0.06, 1.765, -0.05), (0.115, 1.80, -0.055), (0.155, 1.86, -0.06), (0.16, 1.93, -0.07), (0.135, 1.99, -0.085), (0.1, 2.03, -0.1))]
        p.add(tube(path, [0.021, 0.02, 0.017, 0.013, 0.008, 0.002], 10, mat="bone", slot="white").bind("head"), revolve([(0.026, 0), (0.024, 0.012), (0.02, 0.014)], 12, **BRASS).move(rot=frame((s, 0.5, 0))).move((s * 0.066, 1.768, -0.05)).bind("head"))


@part
def crest_fan(p):
    a = np.radians(np.linspace(-82, 82, 19)); rows = [[(np.sin(t) * r * 0.9, 1.80 + np.cos(t) * r + (0.012 if i % 2 else 0) * (r > 0.15), -0.05 + 0.005 * (i % 2)) for i, t in enumerate(a)] for r in (0.02, 0.08, 0.14, 0.19)]
    p.add(thick(grid(rows, mat="paint", slot="field", sharp=20), 0.004).bind("head"), tube([(np.sin(t) * 0.172, 1.80 + np.cos(t) * 0.192, -0.05) for t in a], 0.004, 5, **BRASS).bind("head"))


@part
def crest_feather(p):
    for i, (l, lean) in enumerate(((0.3, 0.1), (0.24, 0.2))):
        q = np.array([(0.088, 1.71, -0.03), (0.105, 1.79, 0.0 + lean * 0.2), (0.11, 1.87, 0.05 + lean * 0.4), (0.105, 1.71 + l, 0.12 + lean * 0.6)])
        p.add(tube(q, [0.002, 0.016, 0.018, 0.002], 6, squash=0.18, up=(1, 0, 0), mat="fur", slot="white" if i else "field").bind("head"))


# ---------------------------------------------------------------- torso layers

ARM_W = [INDEX[b] for b in ("upperarmL", "forearmL", "handL", "upperarmR", "forearmR", "handR")]
FORE_W = [INDEX[b] for b in ("forearmL", "handL", "forearmR", "handR")]
HAND_W = [INDEX[b] for b in ("handL", "handR", "fingAL", "fingAR", "thumbL", "thumbR", "fingBL", "fingBR")]


CHEST = lambda v: 0.012 * np.exp(-((v[:, 1] - 1.21) / 0.14) ** 2) * smooth(0.0, -0.08, v[:, 2])


def neck_hole(v, neck=1.49):
    """Positive inside the neckline, in metres from its edge: a plane through the root of the neck, higher at the nape than in front."""
    return np.where(np.abs(v[:, 0]) < 0.16, v[:, 1] - neck - 0.006 - 0.2 * (v[:, 2] + 0.036), -1)


def torso_piece(offset, arm=0.62, neck=1.50, low=1.01, sub=1, ease=6, over=False, sleeve=0.02):
    """The trunk, moved out by `offset` and closing down to the sleeve at the armhole and to the neck at the collar. Returns points, faces, weights, unmoved points and normals."""
    v, f, w = cut_tights(lambda p, w: (w[:, ARM_W].sum(1) < 0.995) & (p[:, 1] > low) & (p[:, 1] < 1.56) & (w[:, INDEX["head"]] < 0.5), sub)
    smoothv = relax(v, f, ease, 0.5)
    v = np.where((np.linalg.norm(smoothv - v, axis=1) < 0.03)[:, None], smoothv, v)
    n = normals(v, f)
    off = offset + (CHEST(v) if over else 0)
    off = lerp(off, min(offset, sleeve + 0.004), smooth(arm - 0.4, arm - 0.05, w[:, ARM_W].sum(1)))
    # Armhole and neckline are cut through the faces, so their edges are lines and reach the sleeve everywhere, under the arm too.
    f, out, w, v, n = C.trim(f, np.maximum((C.even(w[:, ARM_W].sum(1), f, 6, 0.5) - arm) * 0.1, neck_hole(v, neck)), v + n * np.broadcast_to(off, len(v))[:, None], w, v, n)
    return out, f, w, v, n


def skirt(top, hem, lo, hi, seg=184, rows=24, grow=0.06, slits=(), frames=30, pleats=9, folds=13, stiff=5, mass=0.3, **k):
    """Cloth from the belt to the hem, simulated and then held between two layer offsets so nothing underneath can poke out."""
    angles = np.linspace(-180, 180, seg, endpoint=False); a = np.radians(angles); pts = []
    for t in np.linspace(0, 1, rows):
        y = np.full(seg, top + (hem - top) * t); m = 0.5 + 0.35 * np.sin(a * pleats + 1) + 0.25 * np.sin(a * (pleats * 1.7) + 2.2)
        r = envelope(y, angles) + layer(y, lo) + (layer(y, hi) - layer(y, lo)) * np.clip(m, 0, 1)
        pts.append(np.stack([np.sin(a) * r, y, -0.02 - np.cos(a) * r], 1))
    n = seg; idx = lambda i, j: i * n + j % n
    slit_cols = [int(round((s + 180) / 360 * n)) % n for s in slits]
    v = list(np.array(pts).reshape(-1, 3)); f = []; dup = {}; start = int(rows * 0.3)
    for i in range(rows - 1):
        for j in range(n):
            q = [idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)]
            if j in slit_cols and i + 1 > start:
                for m, qi in ((0, i), (3, i + 1)):
                    if qi > start:
                        if (qi, j) not in dup:
                            dup[(qi, j)] = len(v); v.append(v[idx(qi, j)] + 0)
                        q[m] = dup[(qi, j)]
            f.append(q)
    v = np.array(v); nn = normals(v, f)
    if ((v - [0, 0, -0.02]) * [1, 0, 1] * nn).sum() < 0:
        f = [q[::-1] for q in f]
    pin = smooth(top - 0.09, top - 0.03, v[:, 1])
    v = drape(v, f, pin=pin, grow=grow, frames=frames, gap=0.006, stiff=stiff, bend=0.25, mass=mass)
    v = relax(v, f, 1, 0.4, pin)
    v = fold_rows(v, rows, seg, lo, hi, folds, seed=int(abs(hem) * 1000) + folds, sim=0.25)
    for (qi, j), i in dup.items():
        gap = 0.012 * (qi - start) / (rows - start); s0 = v[idx(qi, j)].copy(); side = unit(np.cross([0, 1, 0], (s0 - [0, s0[1], -0.02]))); v[i] = s0 + side * gap * 0.5; v[idx(qi, j)] = s0 - side * gap * 0.5
    w = skirt_weights(v, top, hem)
    col = {m: c for (r, c), m in dup.items()}
    ang = np.array([angles[i % n] if i < rows * n else angles[col[i]] for i in range(len(v))])
    ch_v, ch_f, ch_uv, ch_w, seen = [], [], [], [], {}
    for q in f:
        cols = [ang[i] for i in q]; wrap = max(cols) - min(cols) > 180; face = []
        for i, b in zip(q, cols):
            u = np.radians(b + (360 if wrap and b < 0 else 0)) * 0.17; key = (i, round(float(u), 4))
            if key not in seen:
                seen[key] = len(ch_v); ch_v.append(v[i]); ch_uv.append((u, v[i][1])); ch_w.append(w[i])
            face.append(seen[key])
        ch_f.append(face)
    return Chunk(ch_v, ch_f, ch_uv, w=np.array(ch_w), sharp=80, **k)


def collar(p, r=0.009, stand=0.0, turn=0.012, **k):
    """A band sewn along the neckline of the trunk that was added last; stand makes it a standing collar of that height."""
    base = next(c for c in reversed(p.chunks) if hasattr(c, 'neck')); line, w = base.neck; o = line.mean(0); out = unit((line - o) * [1, 0, 1])
    if stand:
        rows = [line - [0, 0.008, 0], line + [0, stand * 0.35, 0] - out * 0.004, line + [0, stand * 0.75, 0] - out * 0.006, line + [0, stand, 0] - out * 0.003]; c = thick(outward(grid(np.array(rows), close=True, sharp=80, **k), o + [0, stand / 2, 0]), r); W = np.stack([w] * 4); kd = C.KDTree(len(line))
        for i, q in enumerate(line):
            kd.insert(q * [1, 0, 1], i)
        kd.balance(); c.w = np.array([w[kd.find(q * [1, 0, 1])[1]] for q in c.v]); rim = tube(rows[-1] - out * r * 0.5, r * 0.75, 6, closed=True, sharp=80, **k); rim.w = np.array([w[kd.find(q * [1, 0, 1])[1]] for q in rim.v]); return [c, rim]
    c = tube(line, r, 8, closed=True, sharp=80, **k); c.w = np.repeat(np.concatenate([w, w[:1]]), len(c.v) // (len(line) + 1), 0); return c


def trunk_cloth(p, lo, hi, mat, slot, arms="none", grow=0.05, arm=0.62, neck=1.49, stiff=5, mass=0.3, sub=2, over=False, sharp=80, sim=True, sleeve=0.02):
    v, f, w, base, n = torso_piece((lo + hi) / 2, arm, neck, 1.01, sub, over=over, sleeve=sleeve)
    if sim:
        edge = np.maximum.reduce([smooth(1.05, 1.015, v[:, 1]), smooth(-0.03, -0.006, neck_hole(base, neck)), smooth(arm - 0.2, arm - 0.06, w[:, ARM_W].sum(1))])
        out = drape(v, f, pin=edge, grow=grow, frames=20, gap=max(lo - 0.004, 0.004), stiff=stiff, bend=0.3, mass=mass)
        d = ((v - base) * n).sum(1) - (lo + hi) / 2
        v = clamp_normal(out, base, n, lo + d, hi + d)
    if mat in ("linen", "wool", "mail"):
        # Cloth pulled up through the belt hangs over it, and the belt bites in below.
        a = np.arctan2(v[:, 0], -(v[:, 2] + 0.03)); soft_ = 0.75 + 0.25 * np.sin(a * 7 + 1) + 0.2 * np.sin(a * 13); v = v + n * ((0.017 if mat != "mail" else 0.01) * np.exp(-((v[:, 1] - 1.088) / 0.027) ** 2) * soft_)[:, None]
        v[:, 1] -= 0.012 * np.exp(-((v[:, 1] - 1.088) / 0.03) ** 2) * soft_
    sew(p, v, f, w, n, sleeve, mat=mat, slot=slot, arms=arms, sharp=sharp)


def sew(p, v, f, w, n, sleeve=0.02, **k):
    """Adds a trunk with its armholes turned down on to the sleeve, and remembers the neckline for a collar."""
    c = with_seams(v, f, w, **k); loops = C.rims(v, f, lambda q: q[:, 1] > 1.2); extra = []
    for l in loops:
        line, lw = v[l], w[l]
        if abs(line[:, 0].mean()) < 0.03:
            for _ in range(6):
                line = (np.roll(line, 1, 0) + 2 * line + np.roll(line, -1, 0)) / 4; lw = (np.roll(lw, 1, 0) + 2 * lw + np.roll(lw, -1, 0)) / 4
            keep = np.linspace(0, len(l), 48, endpoint=False).astype(int); c.neck = (line[keep], lw[keep])
        depth = 0.010; m = len(l); q = np.concatenate([v[l], v[l] - n[l] * depth]); uv = np.stack([np.tile(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(v[l], axis=0), axis=1))]), 2), np.repeat([0, depth], m)], 1)
        extra.append(Chunk(q, [[(i + 1) % m, i, i + m, (i + 1) % m + m] for i in range(m)], uv, w=np.concatenate([w[l], w[l]]), wear=np.repeat([1.0, 0.0], m), **k))
    p.add(c, extra)


def lap(ch, share=0.75, low=(0.40, 0.66)):
    """Below the belt a gown lies on the thighs and goes with them when he kneels or runs; further down it hangs free again."""
    first, inv = welded(ch); v = ch.v[first]; f = [[int(inv[i]) for i in q] for q in ch.f]; y = v[:, 1]; front = smooth(0.02, -0.08, v[:, 2]); k = share * smooth(1.02, 0.93, y) * smooth(*low, y) * front; w = nearest_weights(v, only=["pelvis", "thighL", "thighR"]); w = C.even(w, f, 12, 0.6); own = ch.w[first]; ch.w = C.four(own * (1 - k)[:, None] + w * k[:, None])[inv]


def off_ground(ch, floor=0.085, knee=0.5):
    """A long gown ends above the shoe. What the cloth has let down further is drawn up below the knee: a stride or a bent leg lowers a
    hem by 6 to 8 cm, and whatever is then under the road shows on it as a dark smear."""
    y = ch.v[:, 1]; k = min(1.0, (knee - floor) / (knee - y.min())); ch.v[:, 1] = np.where(y < knee, knee - (knee - y) * k, y)


def swing(ch, share=0.45):
    """The corners at the slit behind swing: a leg that goes back leaves them, it does not carry them into the cloak."""
    k = share * smooth(0.64, 0.48, ch.v[:, 1]) * smooth(0.17, 0.07, np.abs(ch.v[:, 0])) * smooth(0.0, 0.08, ch.v[:, 2]); legs = [INDEX["thighL"], INDEX["thighR"]]; give = ch.w[:, legs] * k[:, None]; ch.w[:, legs] -= give; ch.w[:, INDEX["skirtB"]] += give.sum(1)


def garment(p, trunk_lo, trunk_hi, lo, hi, mat, slot, hem, arms="none", grow=0.05, arm=0.62, neck=1.49, slits=(), pleats=9, folds=13, stiff=5, mass=0.3, frames=30, over=False, sleeve=0.02):
    trunk_cloth(p, trunk_lo, trunk_hi, mat, slot, arms, grow * 0.7, arm, neck, stiff, mass, over=over, sleeve=sleeve)
    p.add(skirt(HIP_Y, hem, lo, hi, slits=slits, grow=grow, pleats=pleats, folds=folds, stiff=stiff, mass=mass, frames=frames, mat=mat, slot=slot, arms=arms))


def sleeves(p, lo, hi, mat, slot, to=0.94, grow=0.12, cuff=None, start=0.05, stiff=5, sub=2):
    v, f, w = cut_tights(lambda q, w: (w[:, ARM_W].sum(1) > 0.004) & (w[:, HAND_W].sum(1) < 0.7), sub)
    d = {}
    for S in "LR":
        a, b = J["forearm" + S], J["hand" + S]; d[S] = (v - a) @ unit(b - a) / np.linalg.norm(b - a)
    t = np.where(v[:, 0] < 0, d["L"], d["R"]); aw = C.even(w[:, ARM_W].sum(1), f, 6, 0.5)
    f, v, w, t, aw = C.trim(f, np.maximum((start - aw) * 0.1, (t - to) * 0.2), v, w, t, aw)
    base = relax(v, f, 4, 0.5); n = normals(base, f)
    under = smooth(0.5, 0.12, aw); seam = smooth(0.8, 0.62, aw); low = lo * (1 - 0.6 * under); high = lerp(hi, lo + 0.002, np.maximum(seam, smooth(to - 0.08, to, t))) - 0.6 * lo * under
    v = base + n * ((low + high) / 2)[:, None]
    pin = np.maximum(under, smooth(to - 0.16, to - 0.04, t))
    out = drape(v, f, pin=pin, grow=grow, frames=20, gap=max(lo - 0.004, 0.003), stiff=stiff, bend=0.25, mass=0.2)
    p.add(with_seams(clamp_normal(out, base, n, low, high), f, w, mat=mat, slot=slot, sharp=80))
    for tt, off, r in cuff or ():
        for S in "LR":
            q = over_body(limb("forearm" + S, "hand" + S), [tt], np.linspace(0, 360, 20, endpoint=False), ["forearm" + S, "hand" + S], off, 1)[0]
            c = tube(q, r, 6, closed=True, squash=0.5, mat=mat, slot=slot, sharp=80); c.w = nearest_weights(c.v, only=["forearm" + S, "hand" + S]); p.add(c)


def belt(p, y=1.02, offset=0.045, width=0.022, tongue=True, slot="leather", buckle="brass"):
    q = over_body(trunk, [y], np.linspace(0, 360, 48, endpoint=False), TORSO + ["thighL", "thighR"], offset, 0)[0]
    q[:, 1] = y - 0.005 * np.cos(np.radians(np.linspace(0, 360, 48, endpoint=False)))
    c = tube(q, width, 8, squash=0.16, up=(0, 1, 0), closed=True, mat="leather", slot=slot, sharp=50); c.w = rigid(len(c.v), "pelvis"); p.add(c)
    z = q[0][2] - 0.006; yy = q[0][1]
    fr = [(-0.018, yy - width * 1.15, z), (0.018, yy - width * 1.15, z), (0.018, yy + width * 1.15, z), (-0.018, yy + width * 1.15, z)]
    p.add(tube(fr, 0.0036, 6, closed=True, mat=buckle, slot="gold" if buckle == "brass" else "metal").bind("pelvis"), tube([(-0.018, yy, z - 0.003), (0.02, yy, z - 0.004)], 0.0025, 5, mat=buckle, slot="gold" if buckle == "brass" else "metal").bind("pelvis"))
    if tongue:
        t = tube([(0.02, yy, z - 0.002), (0.05, yy - 0.004, z + 0.001), (0.062, yy - 0.05, z - 0.002), (0.06, yy - 0.14, z - 0.004), (0.063, yy - 0.24, z + 0.002)], width * 0.8, 6, squash=0.13, up=(1, 0, 0), mat="leather", slot=slot)
        t.w = skirt_weights(t.v, yy, yy - 0.3); p.add(t)


@part
def body_tunic(p):
    garment(p, 0.009, 0.02, (0.012, 0.006), (0.02, 0.044), "linen", "cloth", 0.60, grow=0.12, sleeve=0.011)
    p.add(collar(p, 0.0062, mat="linen", slot="cloth"))
    belt(p, 1.03, 0.022, 0.015, buckle="iron")


@part
def body_gambeson(p):
    garment(p, 0.022, 0.027, (0.022, 0.018), (0.028, 0.032), "quilt", "cloth", 0.66, grow=0.03, stiff=16, slits=(0,), pleats=7, mass=0.5)
    p.add(collar(p, 0.008, 0.026, mat="quilt", slot="cloth"))
    ys = np.linspace(1.42, 1.08, 7)
    for y in ys:
        q = over_body(trunk, [y], [0.5], TORSO, 0.032, 0)[0][0]
        p.add(rivet(q, (0, 0, -1), 0.007, mat="leather", slot="leather").bind("chest" if y > 1.2 else "spine2"))
    belt(p, 1.03, 0.032)


@part
def body_mail(p):
    garment(p, 0.026, 0.032, (0.026, 0.014), (0.032, 0.038), "mail", "metal", 0.57, grow=0.035, stiff=9, slits=(0, 180), mass=0.9)
    p.add(collar(p, 0.007, mat="mail", slot="metal"))
    belt(p, 1.03, 0.037)


@part
def body_robe(p):
    garment(p, 0.018, 0.028, (0.022, 0.006), (0.03, 0.068), "wool", "under", 0.13, grow=0.1, frames=36, pleats=8, sleeve=0.013)
    p.add(collar(p, 0.0085, mat="wool", slot="under"))
    q = over_body(trunk, [1.04], np.linspace(0, 360, 40, endpoint=False), TORSO, 0.036, 0)[0]
    c = tube(q, 0.009, 8, closed=True, mat="rope", slot="rope"); p.add(c.bind("pelvis"))
    for s in (0.0, 0.025):
        e = tube([(0.05 + s, 1.04, q[3][2]), (0.06 + s, 0.95, q[3][2] - 0.012), (0.058 + s, 0.82, q[3][2] - 0.02), (0.062 + s, 0.68 - s * 2, q[3][2] - 0.02)], [0.008, 0.007, 0.007, 0.01], 6, mat="rope", slot="rope"); e.w = skirt_weights(e.v, 1.04, 0.5); p.add(e)


@part
def body_coatOfPlates(p):
    # Cloth-faced coat with rows of rivets showing where the plates sit, over a mail skirt.
    v, f, w, *_ = torso_piece(0.04, 0.45, 1.47, 1.01, 2, ease=14)
    sew(p, v, f, w, normals(v, f), mat="leather", slot="field", sharp=60)
    rows = np.linspace(1.40, 1.04, 7); ang = np.arange(-172, 180, 16)
    P = over_body(trunk, rows, ang, TORSO, 0.0435, 6)
    for i, y in enumerate(rows):
        for j, a in enumerate(ang):
            if y > 1.33 and 48 < abs(a) < 128:
                continue
            for d in (-0.006, 0.006):
                c = rivet(P[i][j] + [0, d * 1.6, 0], unit((P[i][j] - trunk(y)[0]) * [1, 0, 1]), 0.0042, mat="brass", slot="gold"); c.w = nearest_weights(c.v, only=TORSO, k=3); p.add(c)
    p.add(skirt(HIP_Y, 0.80, (0.038, 0.055), (0.043, 0.066), grow=0.02, stiff=16, mass=0.6, slits=(0, 180), mat="leather", slot="field"), skirt(HIP_Y, 0.60, (0.026, 0.026), (0.032, 0.05), grow=0.03, stiff=9, mass=0.9, mat="mail", slot="metal"))
    p.add(collar(p, 0.008, mat="leather", slot="field"))
    belt(p, 1.035, 0.05)


def lames(count, top, height, axis, bones, angles, offset, flare, bone_weights, overlap=0.25, **k):
    out = []
    for i in range(count):
        a, b = top - i * height, top - (i + 1 + overlap) * height
        P = over_body(axis, np.linspace(a, b, 4), angles, bones, lambda t, _: offset + flare * i + (a - t) / max(a - b, 1e-6) * 0.006, 8)
        c = thick(outward(grid(P, **k), P.mean((0, 1)) + ([0, 0, 0.12] if abs(angles[0]) < 179 else [0, 0, 0])), 0.003); c.w = bone_weights(c.v, i); out.append(c)
    return out


@part
def body_plate(p):
    m = skirt(HIP_Y, 0.66, (0.022, 0.024), (0.028, 0.045), grow=0.03, stiff=9, mass=0.9, mat="mail", slot="metal")
    # Behind the lames of the fauld the mail stays with the hips and lies close, or every step pushes it through the steel.
    k = smooth(0.86, 0.93, m.v[:, 1])[:, None]; m.w = m.w * (1 - k) + rigid(len(m.v), "pelvis") * k; m.v[:, [0, 2]] = m.v[:, [0, 2]] * (1 - 0.09 * k) + np.array([0, -0.02]) * 0.09 * k; p.add(m)
    v, f, w, *_ = torso_piece(0.018, 0.5, 1.455, 1.01, 1); p.add(with_seams(v, f, w, mat="mail", slot="metal", sharp=80))
    # Breastplate with a keel and a globular belly, backplate, both with rolled edges.
    def bulge(t, a):
        k = np.cos(np.radians(np.clip(a, -90, 90)))
        return 0.029 + 0.016 * k ** 2 * np.exp(-((t - 1.21) / 0.13) ** 2) + 0.007 * np.exp(-(a / 6) ** 2) - 0.006 * smooth(1.12, 1.05, t)
    ang = np.linspace(-94, 94, 45); rows = np.linspace(1.425, 1.055, 24)
    P = over_body(trunk, rows, ang, TORSO, bulge, 10)
    P[:, :, 1] -= 0.0
    # Arm holes: pull the upper side columns in.
    lim = np.interp(rows, [1.055, 1.27, 1.34, 1.425], [94, 90, 62, 44])
    for i, l in enumerate(lim):
        q = over_body(trunk, [rows[i]], np.linspace(-l, l, 45), TORSO, bulge, 0)[0]; P[i] = q
    P[:, :, 2] = relax_grid(P[:, :, 2]); P[0, :, 1] += 0.012 * np.cos(np.linspace(-np.pi / 2, np.pi / 2, 45)) * -1
    front = thick(outward(grid(P, **STEEL), (0, 1.25, 0.05)), 0.003); front.bind("chest")
    front.w = plate_weights(front.v); p.add(front)
    for e in (P[0], P[:, 0], P[:, -1]):
        c = tube(e, 0.005, 6, **STEEL); c.w = plate_weights(c.v); p.add(c)
    ang2 = np.linspace(92, 268, 37); Q = []
    for y in rows:
        l = np.interp(y, [1.055, 1.27, 1.34, 1.425], [90, 86, 66, 52]); Q.append(over_body(trunk, [y], np.linspace(180 - l, 180 + l, 37), TORSO, 0.029 + 0.004 * np.exp(-((y - 1.33) / 0.08) ** 2), 0)[0])
    Q = np.array(Q); Q[:, :, 2] = relax_grid(Q[:, :, 2])
    back = thick(outward(grid(Q, **STEEL), (0, 1.25, -0.05)), 0.003); back.w = plate_weights(back.v); p.add(back)
    for s in (0, -1):
        c = tube(Q[0] if s == 0 else Q[-1], 0.004, 6, **STEEL); c.w = plate_weights(c.v); p.add(c)
    for s in (1, -1):
        st = tube([(s * 0.095, 1.425, -0.105), (s * 0.105, 1.462, -0.06), (s * 0.105, 1.468, 0.0), (s * 0.1, 1.43, 0.08)], 0.016, 6, squash=0.2, up=(1, 0, 0), mat="leather", slot="leather"); st.w = plate_weights(st.v); p.add(st)
        p.add(box((0.022, 0.026, 0.004), 0.001, mat="brass", slot="gold").move(rot=rot((1, 0, 0), 25)).move((s * 0.098, 1.433, -0.115)).bind("chest"))
    # Fauld and tassets.
    p.add(lames(4, 1.068, 0.037, trunk, TORSO + ["thighL", "thighR"], np.linspace(-180, 180, 49), 0.034, 0.0055, lambda v, i: rigid(len(v), "pelvis"), **STEEL))
    for s in (1, -1):
        P = over_body(trunk, np.linspace(0.925, 0.775, 7), np.linspace(10, 62, 9) * s, ["pelvis", "thighL", "thighR"], lambda t, a: 0.055 + (0.925 - t) * 0.1, 6)
        P[-1, :, 1] += 0.03 * np.abs(np.linspace(-1, 1, 9)) ** 2
        c = thick(outward(grid(P, **STEEL), (s * 0.05, 0.85, 0.1)), 0.003); S = "R" if s > 0 else "L"
        c.w = rigid(len(c.v), "pelvis") * 0.3 + rigid(len(c.v), "thigh" + S) * 0.7; p.add(c)
        p.add(rivet(P[0][4] + [0, 0.006, -0.002], (0, 0, -1), 0.006, mat="brass", slot="gold").bind("pelvis"))
    p.add(gorget())
    belt(p, 1.032, 0.048, 0.017, tongue=False)  # sits where a surcoat's own belt covers it


def relax_grid(z, rounds=2):
    for _ in range(rounds):
        q = np.pad(z, 1, "edge"); z = (q[1:-1, 1:-1] * 2 + q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 6
    return z


def plate_weights(v):
    t = smooth(1.12, 1.24, v[:, 1])[:, None]
    return rigid(len(v), "spine2") * (1 - t) + rigid(len(v), "chest") * t


def gorget():
    """A collar plate round the neck, and a lower one that lies on the shoulders: wider at the sides and long at the nape, over the mail."""
    a = np.radians(np.linspace(0, 360, 40, endpoint=False)); c, s_ = np.cos(a), np.sin(a); out = []; tree = make_bvh(*C.padded(0.033, "rest", 1.0))
    def ring(r, y, sink=0.0):
        return np.stack([s_ * r * 1.05, np.full(40, y) - 0.02 * np.maximum(0, c) * (1 + sink), np.full(40, -0.045 + 0.02 * sink) - c * r], 1)
    def lie(r):  # what lies on the shoulders at this distance from the neck
        q = ring(r, 1.0, 1.0); hit = [tree.ray_cast(Vector((x, 1.62, z)), Vector((0, -1, 0)), 0.5)[0] for x, _, z in q]; q[:, 1] = [h.y if h is not None and h.y > 1.33 else 1.40 for h in hit]; return q
    up = np.array([ring(lerp(0.076, 0.081, t ** 1.3), lerp(1.535, 1.498, t), t * 0.6) for t in np.linspace(0, 1, 4)]); foot = [lie(0.104), lie(0.118), lie(0.131)]; low = np.array([ring(0.083, 1.507, 0.3), ring(0.0875, 1.494, 0.5)] + foot)
    for _ in range(2):
        low[2:] = (np.roll(low[2:], 1, 1) + 2 * low[2:] + np.roll(low[2:], -1, 1)) / 4
    low[2, :, 1] = np.minimum(low[2, :, 1], 1.488); low[3, :, 1] = np.minimum(low[3, :, 1], low[2, :, 1] - 0.006); low[4, :, 1] = np.minimum(low[4, :, 1], low[3, :, 1] - 0.006)
    for i, rows in enumerate((up, low)):
        g = thick(outward(grid(rows, close=True, **STEEL), (0, 1.45, -0.03)), 0.003); g.w = rigid(len(g.v), "neck" if i == 0 else "chest"); e = tube(rows[-1 if i else 0], 0.0036, 6, closed=True, **STEEL); e.w = rigid(len(e.v), "neck" if i == 0 else "chest"); out += [g, e]
    return out


# ---------------------------------------------------------------- arms and hands

@part
def arms_cloth(p):
    sleeves(p, 0.006, 0.02, "linen", "cloth", 0.93, 0.18, cuff=((0.92, 0.009, 0.007),))


@part
def arms_padded(p):
    sleeves(p, 0.015, 0.021, "quilt", "cloth", 0.95, 0.05, stiff=16, cuff=((0.94, 0.017, 0.007),))


@part
def arms_mail(p):
    sleeves(p, 0.016, 0.023, "mail", "metal", 0.9, 0.06, stiff=8)


def limb_plate(S, a, b, rows, angles, offset, bone, side, ease=6, **k):
    P = over_body(limb(a + S, b + S), rows, angles, [a + S, b + S] + (["clav" + S] if a == "upperarm" else []), offset, ease, side=side)
    c = thick(outward(grid(P, **{**STEEL, **k}), P.mean((0, 1)) if abs(angles[-1] - angles[0]) > 300 else (J[a + S] + (J[b + S] - J[a + S]) * np.mean(rows))), 0.003)
    return c.bind(bone + S), P


@part
def arms_hoodie(p):
    sleeves(p, 0.02, 0.034, "linen", "cloth", 0.95, 0.12, cuff=((0.93, 0.019, 0.014),))


@part
def arms_plate(p):
    sleeves(p, 0.009, 0.012, "mail", "metal", 0.86, 0.03, stiff=10, sub=1)
    out = []
    S = "R"; outer = np.array([1, 0.15, 0.1])
    # Spaulder: a cap and lames that slide over each other down the upper arm.
    sh, el, wr = J["upperarmR"], J["forearmR"], J["handR"]; d = unit(el - sh)
    for i in range(6):
        rows = []
        for t in np.linspace(0, 1, 5 if i else 9):
            if i == 0:
                th = np.radians(lerp(8, 88, t)); r = 0.081; c = sh + [-0.012, 0.0, 0.004]; h = np.cos(th) * r * 1.0; rr = np.sin(th) * r
                centre = c - d * h * 0.62; row_r = rr
            else:
                centre = sh + d * (0.004 + (i - 1) * 0.024 + t * 0.034); row_r = 0.0815 - (i - 1) * 0.0055 + t * 0.003
            x = unit(np.cross(d, [0, 0, -1.0])); x = x if x[0] > 0 else -x; y = np.cross(d, x)
            aa = np.radians(np.linspace(-118, 118, 25)); rows.append(centre + (np.cos(aa)[:, None] * x + np.sin(aa)[:, None] * y) * row_r)
        c = thick(outward(grid(rows, **STEEL), sh + d * 0.02 - [0.03, 0, 0]), 0.0028); k = i / 5
        c.w = rigid(len(c.v), "clavR") * (0.55 * (1 - k)) + rigid(len(c.v), "upperarmR") * (1 - 0.55 * (1 - k)); out.append(c)
        out += [rivet(rows[-1][j], unit(rows[-1][j] - sh), 0.0035, mat="brass", slot="gold").bind("upperarmR") for j in (3, 21)]
    c, P = limb_plate(S, "upperarm", "forearm", np.linspace(0.5, 0.82, 6), np.linspace(-125, 125, 21), 0.015, "upperarm", outer); out.append(c)
    # Couter: elbow cap with a side wing.
    x = unit(np.cross(unit(wr - el), [0, 0, -1.0])); back = unit(unit(el - sh) - unit(wr - el)); rows = []
    ax = unit(np.cross(back, d)); 
    for t in np.linspace(0, 1, 7):
        th = np.radians(lerp(4, 84, t)); aa = np.linspace(0, 2 * np.pi, 22, endpoint=False); u = unit(np.cross(back, ax))
        rows.append(el + back * (0.012 + np.cos(th) * 0.044) + (np.cos(aa)[:, None] * ax * 0.052 + np.sin(aa)[:, None] * u * 0.06) * np.sin(th))
    c = thick(outward(grid(rows, close=True, **STEEL), el), 0.003); c.w = rigid(len(c.v), "upperarmR") * 0.5 + rigid(len(c.v), "forearmR") * 0.5; out.append(c)
    wing = slab([(np.cos(a) * 0.04 * (1.25 if abs(np.sin(a)) < 0.4 else 1), np.sin(a) * 0.048) for a in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0.004, 0.001, dome=lambda x, y: 0.012 * (1 - (x * x + y * y) / 0.0025), **STEEL)
    side = ax if ax[0] > 0 else -ax; wing.move(rot=np.stack([back, np.cross(side, back), side], 1)).move(el + side * 0.053); wing.w = rigid(len(wing.v), "upperarmR") * 0.5 + rigid(len(wing.v), "forearmR") * 0.5; out.append(wing)
    c, P = limb_plate(S, "forearm", "hand", np.linspace(0.17, 0.9, 11), np.linspace(-180, 180, 27), lambda t, a: 0.016 + 0.003 * np.exp(-((a - 0) / 9) ** 2), "forearm", outer); out.append(c)
    out += [tube(P[i], 0.0035, 6, **STEEL).bind("forearmR") for i in (0, -1)]
    p.add(both(out))


def hand_mesh(offset, sub=0, cuff=0.0, only="handfing", ease=0):
    """The bare hands as a chunk pair, optionally puffed out into gloves."""
    f = _bf; ids = [INDEX[b + S] for b in ("hand", "fingA", "fingB", "thumb", "forearm") for S in "LR"]
    v = REF; d = {S: (v - J["forearm" + S]) @ unit(J["hand" + S] - J["forearm" + S]) / np.linalg.norm(J["hand" + S] - J["forearm" + S]) for S in "LR"}
    t = np.where(v[:, 0] < 0, d["L"], d["R"]); m = (WEIGHTS[:, ids].sum(1) > 0.9) & (t > 0.84 - cuff)
    f = f[m[f].all(1)]; use = np.unique(f); back = np.full(len(v), -1); back[use] = np.arange(len(use))
    vv = v[use]; ff = [[int(back[i]) for i in q] for q in f]
    return vv, ff, WEIGHTS[use], use, f




@part
def hands_bare(p):
    v, f, w, use, orig = hand_mesh(0)
    p.add(skin_chunk(orig))


def skin_chunk(orig_faces, verts=None, **k):
    """Body surface with the skin texture's own coordinates."""
    v = REF if verts is None else verts
    ft = H["ftex"][FGROUPS == "body"]; key = {tuple(q): t for q, t in zip(_bf, ft)}
    seen, P, U, W, F2 = {}, [], [], [], []
    for q in orig_faces:
        t = key[tuple(q)]; face = []
        for a, b in zip(q, t):
            if a < 0:
                continue
            if (a, b) not in seen:
                seen[(a, b)] = len(P); P.append(v[a]); U.append(H["vt"][b]); W.append(WEIGHTS[a])
            face.append(seen[(a, b)])
        F2.append(face)
    return Chunk(P, F2, U, mat="skin", slot="skin", w=np.array(W), sharp=80, **k)


@part
def hands_leather(p):
    """Working gloves: each finger its own, seams down the sides, creases where they bend, three stitched ridges on the back."""
    v, f, w, use, _ = hand_mesh(0, cuff=0.2); n = normals(v, f); fing = H["finger"][use]; v0 = v.copy(); out = v + n * 0.0026
    for s, S in enumerate("LR"):
        side = (v0[:, 0] < 0) == (S == "L"); ax = unit(J["index" + S] - J["pinky" + S]); fwd = unit(J["fingA" + S] - J["hand" + S]); back = np.cross(fwd, ax); back = back if back[1] > 0 else -back
        for k in range(1, 5):
            for j in (0, 1):
                q = KNUCKLES[s, k - 1, j]; d = v0 - q; near = side & (fing == k) if j else side; along = d @ unit(KNUCKLES[s, k - 1, 1] - KNUCKLES[s, k - 1, 0]); r = np.linalg.norm(d, axis=1); under = d @ -back; m = near & (r < 0.022)
                out[m] += n[m] * (-0.0016 * np.exp(-(along[m] / 0.0026) ** 2) * (under[m] > -0.002) + 0.0011 * np.exp(-((along[m] - 0.0055) / 0.003) ** 2) + 0.0014 * np.exp(-(r[m] / 0.007) ** 2) * (under[m] < 0))[:, None]
        wr = v0 - J["hand" + S]; along = wr @ fwd; m = side & (np.abs(along) < 0.05); out[m] += n[m] * (0.0016 * np.sin(along[m] * 420 + 2 * np.sin((v0[m] @ ax) * 60)) * np.exp(-((along[m] + 0.004) / 0.024) ** 2))[:, None]
    c = with_seams(out, f, w, mat="leather", slot="leather", sharp=62); c.wear = 0.5 * np.exp(-(np.min([np.linalg.norm(c.v - KNUCKLES[s, k, 0], axis=1) for s in (0, 1) for k in range(4)], 0) / 0.011) ** 2); p.add(c)
    seams = []
    for S, s in (("R", 1),):
        ax = unit(J["indexR"] - J["pinkyR"]); fwd = unit(J["fingAR"] - J["handR"]); back = np.cross(fwd, ax); back = back if back[1] > 0 else -back; tree = make_bvh(out, f)
        for x in (-0.017, 0.0, 0.017):
            pts = []
            for t in np.linspace(0.18, 0.86, 9):
                o = lerp(J["handR"], J["fingAR"], t) + ax * x * (0.75 + 0.3 * t); h = tree.ray_cast(Vector(o + back * 0.08), Vector(-back), 0.12)
                if h[0] is not None:
                    pts.append(np.array(h[0]) + back * 0.0002)
            if len(pts) > 3:
                seams.append(tube(np.array(pts), 0.0013, 5, **LEATHER).bind("handR"))
    P = over_body(limb("forearmR", "handR"), np.linspace(0.98, 0.52, 9), np.linspace(0, 360, 26, endpoint=False), ["forearmR", "handR"], lambda t, a: 0.012 + 0.022 * smooth(0.95, 0.52, t) + 0.0035 * np.sin(np.radians(a) * 3 + t * 9) * smooth(0.9, 0.6, t), 2)
    c = thick(outward(grid(P, close=True, **LEATHER), P.mean((0, 1))), 0.003); c.w = nearest_weights(c.v, only=["forearmR", "handR"]); seams.append(c)
    e = tube(P[-1], 0.0032, 6, closed=True, **LEATHER).bind("forearmR"); seams.append(e); p.add(both(seams))


@part
def hands_mitten(p):
    # Mail mufflers with a leather palm.
    P = over_body(limb("handR", "tipR"), np.linspace(-0.22, 1.12, 13), np.linspace(0, 360, 26, endpoint=False), ["handR", "fingAR", "fingBR", "forearmR"], lambda t, a: 0.0085, 3, group="body")
    c = lerp(J["handR"], J["tipR"], 1.0); P[-1] = c + (P[-1] - P[-1].mean(0)) * 0.25 + unit(J["tipR"] - J["handR"]) * 0.018; P[-2] = P[-2].mean(0) + (P[-2] - P[-2].mean(0)) * 0.8
    m = outward(grid(P, close=True, mat="mail", slot="metal", sharp=80), P.mean((0, 1))); m.w = nearest_weights(m.v, faces=_bf, only=["handR", "fingAR", "fingBR", "forearmR"])
    far = THUMB_TIPS[1]
    t = tube([J["handR"] * 0.45 + J["thumbR"] * 0.55, J["thumbR"], H["thumbs"][1][2], far], [0.021, 0.0215, 0.0185, 0.011], 12, mat="mail", slot="metal", sharp=80); t.bind("thumbR"); p.add(both([m, t]))
    q = over_body(limb("forearmR", "handR"), [0.97], np.linspace(0, 360, 20, endpoint=False), ["forearmR", "handR"], 0.015, 0)[0]
    p.add(both([tube(q, 0.005, 6, squash=0.6, closed=True, **LEATHER).bind("handR")]))


@part
def hands_gauntlet(p):
    v, f, w, *_ = hand_mesh(0, cuff=0.05); n = normals(v, f)
    p.add(with_seams(v + n * 0.0025, f, w, mat="leather", slot="leather", sharp=80))
    out = []; h, k, kb, tip = J["handR"], J["fingAR"], J["fingBR"], J["tipR"]
    across = unit(J["pinkyR"] - J["indexR"]); fwd = unit(k - h); top = unit(np.cross(fwd, across)); top = top if top @ (J["handR"] - J["propR"] + [0.2, 0.2, 0]) > 0 else -top
    P = over_body(limb("forearmR", "handR"), np.linspace(1.03, 0.5, 9), np.linspace(-180, 180, 27), ["forearmR", "handR"], lambda t, a: 0.013 + 0.034 * smooth(0.95, 0.5, t), 3)
    c = thick(outward(grid(P, **STEEL), P.mean((0, 1))), 0.003); c.w = nearest_weights(c.v, only=["forearmR"]); out += [c, tube(P[-1], 0.004, 6, mat="brass", slot="gold").bind("forearmR")]
    def back_plate(a, b, wide, lift, bone, arch=0.012):
        rows = []
        for t in np.linspace(0, 1, 5):
            c0 = lerp(a, b, t)
            rows.append([c0 + across * wide * s * 0.5 + top * (lift - arch * s * s) for s in np.linspace(-1.05, 1.05, 11)])
        return thick(outward(grid(rows, **STEEL), lerp(a, b, 0.5) - top * 0.05), 0.0025).bind(bone)
    out.append(back_plate(h + fwd * 0.004, k + fwd * 0.004, 0.085, 0.023, "handR"))
    for i, off in enumerate((-0.029, -0.0095, 0.0095, 0.028)):
        A = k + across * off; B = kb + across * off * 0.95; C = lerp(kb, tip, 0.5) + across * off * 0.85
        out += [back_plate(A - fwd * 0.004, lerp(A, B, 0.95), 0.0185, 0.0165, "fingAR", 0.006), back_plate(B, lerp(B, C, 1.0), 0.0175, 0.0145, "fingBR", 0.006)]
        out.append(rivet(A + top * 0.02, top, 0.0048, h=1.1, mat="brass", slot="gold").bind("fingAR"))
    p.add(both(out))


# ---------------------------------------------------------------- legs and feet

LEG_W = [INDEX[b + S] for b in ("thigh", "calf", "foot") for S in "LR"]


def legs(p, lo, hi, mat, slot, low=0.075, grow=0.08, stiff=5, high=0.99, ease=3, sub=2, knee=0.0):
    v, f, w = cut_tights(lambda q, w: (q[:, 1] < high) & (q[:, 1] > low) & (w[:, ARM_W].sum(1) < 0.05), sub)
    base = relax(v, f, ease, 0.5); n = normals(base, f); high_ = hi + knee * np.exp(-((base[:, 1] - 0.47) / 0.1) ** 2) + knee * np.exp(-((base[:, 1] - 0.13) / 0.05) ** 2)
    v = base + n * ((lo + high_) / 2)[:, None]
    pin = np.maximum(smooth(high - 0.12, high - 0.04, v[:, 1]), smooth(low + 0.05, low + 0.02, v[:, 1]))
    out = drape(v, f, pin=pin, grow=grow, frames=20, gap=max(lo - 0.002, 0.0025), stiff=stiff, bend=0.25)
    p.add(with_seams(clamp_normal(out, base, n, lo, high_), f, w, mat=mat, slot=slot, sharp=80))


@part
def legs_hose(p):
    legs(p, 0.003, 0.008, "wool", "under", grow=0.1, knee=0.005)


@part
def legs_wrapped(p):
    legs(p, 0.003, 0.009, "wool", "under", grow=0.12, knee=0.002)
    out = []
    for i in range(13):
        t0 = 0.10 + i * 0.062
        a = np.linspace(0, 360, 26)
        P = [over_body(limb("calfR", "footR"), [min(t0 + 0.062 * aa / 360 + 0.004 * np.sin(i * 7.0), 1.02)], [aa], ["calfR", "footR", "thighR"], 0.0125 + 0.0012 * (i % 2) + 0.001 * np.sin(aa / 50 + i), 2)[0][0] for aa in a]
        c = tube(P, 0.0195, 6, squash=0.14, mat="linen", slot="cloth", sharp=70); c.w = nearest_weights(c.v, only=["calfR", "footR"]); out.append(c)
    for t, tt in ((0.06, 0.1), (0.5, 0.56)):
        P = over_body(limb("calfR", "footR"), [t, tt], np.linspace(0, 360, 20, endpoint=False), ["calfR", "footR", "thighR"], 0.0175, 0); c = tube(P[0], 0.0035, 5, closed=True, mat="rope", slot="rope"); c.bind("calfR"); out.append(c)
    p.add(both(out))


@part
def legs_mail(p):
    legs(p, 0.008, 0.013, "mail", "metal", grow=0.06, stiff=8, knee=0.004)
    P = over_body(limb("calfR", "footR"), [0.03], np.linspace(0, 360, 24, endpoint=False), ["calfR", "thighR"], 0.017, 0)[0]
    p.add(both([tube(P, 0.0085, 6, squash=0.35, closed=True, **LEATHER).bind("calfR")]))


@part
def legs_plate(p):
    legs(p, 0.004, 0.007, "mail", "metal", grow=0.02, stiff=10, sub=1)
    out = []; fwd = np.array([0.12, 0, -1.0])
    c, P = limb_plate("R", "thigh", "calf", np.linspace(0.22, 0.86, 9), np.linspace(-122, 122, 27), lambda t, a: 0.017 + 0.005 * np.exp(-(a / 7) ** 2), "thigh", fwd); out += [c, tube(P[0], 0.0045, 6, **STEEL).bind("thighR")]
    # Poleyn: knee cap, two small lames and a wing on the outside.
    kn = J["calfR"]; ax = unit(J["calfR"] - J["thighR"]); f = unit(fwd - ax * (fwd @ ax)); r = np.cross(f, ax); r = r if r[0] > 0 else -r; rows = []
    for t in np.linspace(0, 1, 8):
        th = np.radians(lerp(4, 92, t)); aa = np.linspace(0, 2 * np.pi, 26, endpoint=False)
        rows.append(kn + f * (0.018 + np.cos(th) * 0.063) + (np.cos(aa)[:, None] * r * 0.068 + np.sin(aa)[:, None] * ax * 0.069) * np.sin(th))
    w = lambda c, k: setattr(c, "w", rigid(len(c.v), "thighR") * k + rigid(len(c.v), "calfR") * (1 - k)) or c
    out.append(w(thick(outward(grid(rows, close=True, **STEEL), kn), 0.003), 0.5))
    wing = slab([(np.cos(a) * 0.045, np.sin(a) * 0.052 * (1.2 if abs(np.cos(a)) < 0.4 else 1)) for a in np.linspace(0, 2 * np.pi, 18, endpoint=False)], 0.004, 0.001, dome=lambda x, y: 0.014 * (1 - (x * x + y * y) / 0.003), **STEEL)
    out.append(w(wing.move(rot=np.stack([f, ax, np.cross(f, ax)], 1) if np.cross(f, ax)[0] > 0 else np.stack([-f, ax, np.cross(-f, ax)], 1)).move(kn + r * 0.068 + f * 0.012), 0.5))
    for t0, t1, k, a, b, off in ((0.84, 0.95, 0.8, "thigh", "calf", 0.021), (0.05, 0.16, 0.2, "calf", "foot", 0.02)):
        c, P = limb_plate("R", a, b, np.linspace(t0, t1, 4), np.linspace(-110, 110, 23), off, a, fwd); out.append(w(c, k))
    c, P = limb_plate("R", "calf", "foot", np.linspace(0.1, 0.97, 13), np.linspace(-180, 180, 31), lambda t, a: 0.013 + 0.005 * np.exp(-(a / 8) ** 2), "calf", fwd, ease=4); out += [c, tube(P[-1], 0.004, 6, **STEEL).bind("calfR")]
    for t in (0.3, 0.62):
        q = over_body(limb("thighR", "calfR"), [t], np.linspace(0, 360, 24, endpoint=False), ["thighR", "calfR"], 0.0195, 0, side=fwd)[0]; out.append(tube(q, 0.009, 6, squash=0.2, closed=True, **LEATHER).bind("thighR"))
    p.add(both(out))


def foot_faces(high):
    m = (REF[:, 1] < high) & (WEIGHTS[:, [INDEX[b + S] for b in ("calf", "foot", "toe") for S in "LR"]].sum(1) > 0.6)
    return _bf[m[_bf].all(1)]


@part
def feet_barefoot(p):
    p.add(skin_chunk(foot_faces(0.30)))


def shoe(p, high, puff, point=0.012, mat="leather", slot="leather"):
    """Upper lofted along the foot so no toes show, a shaft round the ankle up to `high`, and a stitched sole."""
    out = []; zs = np.concatenate([np.linspace(0.052, 0.03, 4), np.linspace(0.012, -0.2, 13), np.linspace(-0.212, -0.243 - point, 6)]); hull = region_bvh(["footR", "toeR", "calfR"], "body", 0.6)
    a = np.radians(np.linspace(0, 360, 28, endpoint=False)); R = []; X = lambda z: np.interp(z, [-0.25, -0.15, -0.02, 0.05], [0.2, 0.2045, 0.197, 0.194])
    for z in zs:
        zz = np.clip(z, -0.222, 0.036); o = np.array([X(zz), 0.034, zz]); r = [ray(hull, o, np.array([np.sin(t), np.cos(t), 0])) for t in a]; r = np.array([0.03 if np.isnan(q) else q for q in r])
        cap = 0.052 if z > -0.02 else np.interp(z, [-0.25, -0.13, -0.02], [0.012, 0.032, 0.056]); r = np.where(np.cos(a) > 0.05, np.minimum(r, cap / np.maximum(np.cos(a), 0.05)), r)
        end = np.sqrt(np.clip(min((0.056 - z) / 0.03, (z + 0.247 + point) / 0.045), 0, 1)); R.append((r + puff) * (0.004 + 0.996 * end ** 0.7))
    R = np.array(R)
    for _ in range(3):
        R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; Q = np.pad(R, ((1, 1), (0, 0)), "edge"); R = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    P = np.array([[(X(z) + np.sin(t) * R[i, j], max(0.034 + np.cos(t) * R[i, j], 0.007), z) for j, t in enumerate(a)] for i, z in enumerate(zs)])
    tip = lambda row, dz: np.repeat((row.mean(0) + [0, -0.004, dz])[None], len(row), 0); P = np.concatenate([[tip(P[0], 0.002)], P, [tip(P[-1], -0.003)]]); zs = np.concatenate([[zs[0] + 0.002], zs, [zs[-1] - 0.003]])
    up = outward(grid(P, close=True, mat=mat, slot=slot, sharp=70), (0.2, 0.03, -0.1)); out.append(up)
    k = np.linalg.norm(J["footR"] - J["calfR"]); t0 = (J["calfR"][1] - high) / (J["calfR"][1] - J["footR"][1])
    S = over_body(limb("calfR", "footR"), np.linspace(t0, 1.06, 5 if high < 0.15 else 11), np.linspace(0, 360, 26, endpoint=False), ["calfR", "footR"], lambda t, _: puff + 0.004 + 0.006 * smooth(t0 + 0.12, t0, t), 2, group="body")
    out.append(thick(outward(grid(S, close=True, mat=mat, slot=slot, sharp=70), S.mean((0, 1))), 0.003)); out.append(tube(S[0], 0.0035, 6, closed=True, mat=mat, slot=slot))
    o = []
    for t in np.linspace(0, 2 * np.pi, 30, endpoint=False):
        z0 = lerp(-0.246 - point, 0.057, (1 + np.cos(t)) / 2); i = int(np.argmin(np.abs(zs - z0))); half = P[i, :, 0]; o.append(((half.max() if np.sin(t) > 0 else half.min()) + 0.003 * np.sign(np.sin(t)), z0))
    o = np.array(o); s_ = slab(np.column_stack([o[:, 0], -o[:, 1]])[::-1], 0.012, 0.002, mat="leather", slot="dark"); s_.v = np.column_stack([s_.v[:, 0], s_.v[:, 2] + 0.006, -s_.v[:, 1]]); out.append(outward(s_, (0.2, 0.006, -0.1)))
    for c in out:
        c.w = nearest_weights(c.v, faces=foot_faces(0.4), only=["calfR", "footR", "toeR"])
    p.add(both(out))


@part
def feet_shoes(p):
    shoe(p, 0.112, 0.004)
    for S in (1, -1):
        c = tube(np.array([(0.157, 0.085, -0.06), (0.197, 0.099, -0.066), (0.237, 0.083, -0.055)]) * [S, 1, 1], 0.005, 5, squash=0.4, **LEATHER); c.w = nearest_weights(c.v, faces=foot_faces(0.2)); p.add(c)


@part
def feet_boots(p):
    shoe(p, 0.35, 0.0055)
    out = []
    P = over_body(limb("calfR", "footR"), [0.42, 0.47, 0.55], np.linspace(0, 360, 26, endpoint=False), ["calfR", "footR"], lambda t, a: 0.0215 - 0.004 * smooth(0.42, 0.55, t), 1); c = thick(outward(grid(P, close=True, **LEATHER), P.mean((0, 1))), 0.004); c.w = nearest_weights(c.v, only=["calfR", "footR"]); out.append(c)
    for t in (0.66, 0.86):
        q = over_body(limb("calfR", "footR"), [t], np.linspace(0, 360, 22, endpoint=False), ["calfR", "footR"], 0.0135, 0)[0]; c = tube(q, 0.008, 6, squash=0.3, closed=True, **LEATHER); c.w = nearest_weights(c.v, only=["calfR", "footR"]); out += [c, box((0.018, 0.018, 0.005), 0.001, mat="iron", slot="metal").move(rot=frame((0, 1, 0))).move(q[4] + unit(q[4] - q.mean(0)) * 0.004).bind("calfR")]
    p.add(both(out))


@part
def feet_sabatons(p):
    shoe(p, 0.13, 0.003, 0.02)
    out = []; a, b = J["footR"] + [0.0, 0.022, -0.012], J["toeR"] + [0.0, 0.026, -0.09]; d = unit(b - a); side = unit(np.cross([0, 1, 0], d)); up = np.cross(d, side); up = up if up[1] > 0 else -up
    for i in range(7):
        rows = []
        for t in np.linspace(0, 1, 4):
            k = (i + t * 1.3) / 7; c = lerp(a, b, k) + np.array([0, 0.004, 0]); wdt = np.interp(k, [0, 0.4, 0.8, 1.15], [0.046, 0.057, 0.052, 0.02]); h = np.interp(k, [0, 0.3, 0.8, 1.15], [0.05, 0.036, 0.022, 0.012])
            rows.append([c + side * np.sin(q) * wdt + up * (np.cos(q) * h - 0.006) for q in np.radians(np.linspace(-105, 105, 15))])
        c = thick(outward(grid(rows, **STEEL), lerp(a, b, (i + 0.5) / 7) - [0, 0.06, 0]), 0.0025); k = smooth(3.5, 5, i); c.w = rigid(len(c.v), "footR") * (1 - k) + rigid(len(c.v), "toeR") * k; out.append(c)
    p.add(both(out))


# ---------------------------------------------------------------- over layers

@part
def over_surcoat(p):
    garment(p, 0.041, 0.052, (0.046, 0.04), (0.054, 0.098), "linen", "field", 0.42, arms="chest", grow=0.11, arm=0.42, neck=1.47, slits=(0, 180), frames=36, folds=13, over=True); lap(p.chunks[-1], low=(0.28, 0.5))  # or a knee comes through when he kneels
    swing(p.chunks[-1])
    p.add(collar(p, 0.006, mat="linen", slot="field"))
    belt(p, 1.035, 0.057)


def panel(p, half, top, hem, offset, mat, slot, arms="none", back=True, grow=0.06, spread=0.02, rows=30, cols=15, belted=True, edge=None, sag=None):
    """Front and back hanging panels: tabard, scapular, apron."""
    for s, on in ((0, True), (180, back)):
        if not on:
            continue
        ys = np.linspace(top, hem, rows); xs = np.linspace(-1, 1, cols); pts = []
        for y in ys:
            w = half + spread * (top - y); row = []
            for x in xs:
                X = x * w; c = trunk(max(y, 0.95))[0]; sg = -1 if s == 0 else 1
                yy = max(y, 0.62); hit = bvh_for(TORSO + ["thighL", "thighR"]).ray_cast(Vector((X * min(1, 0.13 / max(abs(X), 1e-6)), yy, c[2] + sg * 0.6)), Vector((0, 0, -sg)), 1.2)
                z = (hit[0][2] if hit[0] is not None else c[2] + sg * 0.1) + sg * offset
                row.append((X, y, z - sg * 0.35 * max(0, abs(X) - 0.1) ** 1.2))
            pts.append(row)
        pts = np.array(pts); pts[:, :, 2] = relax_grid(pts[:, :, 2], 8)
        for i in range(1, rows):
            if ys[i] < 0.98:
                pts[i, :, 2] = np.minimum(pts[i, :, 2], pts[i - 1, :, 2] + 0.001) if s == 0 else np.maximum(pts[i, :, 2], pts[i - 1, :, 2] - 0.001)
        ch = outward(grid(pts, mat=mat, slot=slot, arms=arms, sharp=80), (0, 1.1, -0.02))
        pin = np.maximum(smooth(top - 0.05, top, ch.v[:, 1]), smooth(0.03, 0.01, np.abs(ch.v[:, 1] - 1.03)) if belted else 0)
        ch.v = drape(ch.v, ch.f, pin=pin, grow=grow, frames=26, gap=offset * 0.8, stiff=5 if mat != "leather" else 20, bend=0.4)
        below = smooth(1.06, 1.0, ch.v[:, 1])[:, None]; ch.v = clamp_radial(ch.v, (0.052, 0.05), (0.062, 0.085)) * below + ch.v * (1 - below)
        # A panel cut straight and pulled in by the belt falls in a few deep folds.
        u = ch.v[:, 0] / (half + spread * np.maximum(top - ch.v[:, 1], 0)); fall = np.clip((1.02 - ch.v[:, 1]) / 0.35, 0, 1); ch.v[:, 2] += (-1 if s == 0 else 1) * fall * (sag or (0.016 if mat == "leather" else 0.034)) * (np.abs(np.sin(u * 5.2 + 0.7 + s + 0.5 * np.sin(u * 3))) ** 0.8 - 0.25)
        if sag:  # hide is too heavy to follow a chest: it hangs from its highest point, and the belt only dents it
            Z = ch.v[:, 2].copy(); col = np.round(u * 14); level = np.round(ch.v[:, 1] * 60)
            for k in np.unique(col):
                m = np.flatnonzero(col == k); m = m[np.argsort(-ch.v[m, 1])]; z = np.minimum.accumulate(Z[m]) if s == 0 else np.maximum.accumulate(Z[m]); hold = smooth(1.33, 1.27, ch.v[m, 1]) * (1 - 0.55 * np.exp(-((ch.v[m, 1] - 1.03) / 0.045) ** 2)); hold *= smooth(0.55, 0.9, ch.v[m, 1]) * 0.85; Z[m] = lerp(Z[m], z, hold)
            ch.v[:, 2] = Z; ch.v = relax(ch.v, ch.f, 4, 0.5)
        if sag:  # creases of old hide: across the lap where he bends, a curl at the corners, a hem that is not a ruler
            y = ch.v[:, 1]; sg = -1 if s == 0 else 1; ch.v[:, 2] += sg * (0.0045 * np.sin(y * 34 + np.abs(u) * 7 + 0.6 * np.sin(u * 9)) * smooth(1.0, 0.94, y) * smooth(0.6, 0.85, y) + 0.004 * np.sin(u * 11 + y * 6) * smooth(0.95, 0.6, y) + 0.03 * np.abs(u) ** 4 * smooth(0.75, 0.42, y) + 0.006 * np.sin(y * 31 + u * 5) * smooth(1.05, 1.15, y))
            ch.v[:, 1] += smooth(hem + 0.12, hem, y) * (0.02 * np.sin(u * 6.1 + 1) + 0.012 * np.sin(u * 13) + 0.025 * np.abs(u) ** 3)
        ch = thick(ch, 0.003); lo = ch.v[:, 1] < 1.03
        ch.w = np.where(lo[:, None], skirt_weights(ch.v, 1.03, hem), nearest_weights(ch.v, only=TORSO)); p.add(ch)


def shoulder_straps(p, half, offset, mat, slot, y=1.46):
    out = []
    for s in (1, -1):
        rows = []
        for a in np.linspace(-0.2, np.pi + 0.2, 13):
            rows.append([(s * x, 0, 0) for x in np.linspace(0.088, half, 6)]); r = rows[-1]
            for i, q in enumerate(r):
                x = abs(q[0]); hit = bvh_for(['chest', 'clavL', 'clavR', 'spine2', 'upperarmL', 'upperarmR']).ray_cast(Vector((s * x, 1.35 + np.sin(a) * 0.6, -0.01 - np.cos(a) * 0.4)), Vector(unit(np.array([0, -np.sin(a) * 0.6, np.cos(a) * 0.4]))), 1)
                h = np.array(hit[0]) if hit[0] is not None else np.array([s * x, 1.45, 0]); r[i] = h + unit(np.array([0, np.sin(a) * 0.9 + 0.2, -np.cos(a)])) * offset
        c = grid(rows, mat=mat, slot=slot, sharp=80); c = thick(outward(c, (s * 0.12, 1.36, 0)), 0.003); c.w = nearest_weights(c.v, only=["chest", "clavL", "clavR", "upperarmL", "upperarmR"]); out.append(c)
    p.add(out)


@part
def over_tabard(p):
    panel(p, 0.19, 1.43, 0.63, 0.052, "linen", "field", "chest", grow=0.07)
    shoulder_straps(p, 0.17, 0.047, "linen", "field")
    belt(p, 1.03, 0.058)


@part
def over_scapular(p):
    panel(p, 0.145, 1.43, 0.24, 0.05, "wool", "field", "chest", grow=0.08, belted=True, spread=0.03)
    shoulder_straps(p, 0.14, 0.045, "wool", "field")


def hull(lift, top=1.04, low=0.42, cols=48, rows=12, spread=0.02):
    """The coats below as one closed bell round hips and legs, for cloth to fall over: points, faces."""
    a = np.linspace(-180, 180, cols, endpoint=False); r_ = np.radians(a); P = []
    for y in np.linspace(top, low, rows):
        R = envelope(np.full(cols, y), a) + lift * smooth(top + 0.02, top - 0.09, y) + spread * (top - y); P.append(np.stack([np.sin(r_) * R, np.full(cols, y), -0.02 - np.cos(r_) * R], 1))
    h = outward(grid(np.array(P), close=True), (0, 0.75, -0.02)); first, inv = welded(h); return h.v[first], np.array([[inv[i] for i in q] for q in h.f])


def strap(path, width, thick_, out, **k):
    """A flat strap along a path that keeps its broad side on what it lies on. out(points) gives the way off the body."""
    P = np.asarray(path, float); d = unit(np.gradient(P, axis=0)); n = unit(out(P)); n = unit(n - d * (n * d).sum(1)[:, None]); b = np.cross(d, n) * width / 2; n = n * thick_ / 2; ring = np.stack([P - b - n, P - b * 0.96 + n, P + b * 0.96 + n, P + b - n], 1)
    c = grid(ring, close=True, **k); m = len(P) - 1; base = len(c.v); caps = np.concatenate([ring[0][::-1], ring[m]]); c.v = np.concatenate([c.v, caps]); c.uv = np.concatenate([c.uv, np.zeros((8, 2))]); c.wear = np.concatenate([c.wear, np.ones(8)]); c.f += [[base, base + 1, base + 2, base + 3], [base + 4, base + 5, base + 6, base + 7]]; c.sharp = 40; q = n[:1]
    if ((c.v[1] - c.v[0]) @ normals(c.v[: len(P) * 5], c.f[: m * 4])[1]) < 0:
        c.f = [x[::-1] for x in c.f]
    return c


def bow(at, size=0.085, width=0.017, tails=(0.24, 0.3), seed=0, mat="leather", slot="leather", off=0.012):
    """A knot with two loops and two hanging ends on a man's back, big enough to be read from four metres."""
    g = np.random.default_rng(seed); o = np.asarray(at, float); away = lambda P: np.tile([0, 0.0, 1.0], (len(P), 1)); out = []
    for s in (1, -1):
        t = np.linspace(0, 1, 11); droop = g.uniform(0.25, 0.5); L = size * g.uniform(0.9, 1.15); x = L * np.sin(np.pi * t) ** 0.8 * s; up = 0.34 * L * np.sin(2 * np.pi * t); loop = np.stack([x, up - droop * np.abs(x), off + 0.02 * np.sin(np.pi * t)], 1) + o
        out.append((strap(loop, width * 1.0, 0.0035, lambda P: np.stack([np.zeros(len(P)), np.cos(2 * np.pi * t) * 0.3 + np.sin(np.pi * t) * 0 + 0.2, np.ones(len(P))], 1), mat=mat, slot=slot), "knot"))
        T = tails[0 if s > 0 else 1]; u = np.linspace(0, 1, 9); tail = np.stack([s * (0.012 + 0.05 * u ** 0.7 + 0.008 * np.sin(u * 7 + seed)), -T * u, off + 0.012 * np.sin(u * 5 + s)], 1) + o; out.append((strap(tail, width, 0.0035, away, mat=mat, slot=slot), "tail"))
    out.append((tube([o + [-0.017, 0.004, off + 0.012], o + [0, 0, off + 0.019], o + [0.017, -0.004, off + 0.012]], [0.012, 0.0165, 0.012], 7, mat=mat, slot=slot, sharp=80), "knot")); return out


@part
def over_apron(p):
    # A smith's apron: one hide, a bib on a strap round the neck, wings that reach round the hips, tied behind with a thong that has
    # gone round twice. Cut after aprons in the housebooks of the Nuremberg foundations (15th century), which show bib, thong and wings.
    rows, cols, top, waist, hem_ = 50, 45, 1.365, 1.045, 0.43; u = np.linspace(-1, 1, cols); solids = [C.padded(lambda q: 0.044 * smooth(1.0, 0.6, WEIGHTS[:, ARM_W].sum(1)), pose="rest", low=0.9), hull(0.082)]; trees = [make_bvh(*x) for x in solids]; P = []
    ys = np.concatenate([np.linspace(top, waist, 20)[:-1], np.linspace(waist, hem_, rows - 19)])
    for y in ys:
        half = lerp(lerp(37, 48, smooth(top, 1.16, y)), 118, smooth(1.13, waist - 0.02, y) ** 1.2) + 8 * smooth(waist, hem_, y); a = np.radians(u * half); d = np.stack([np.sin(a), np.zeros(cols), -np.cos(a)], 1); o = np.array([0, y, -0.03]); row = []
        for k in range(cols):
            far = 0.12
            for t in trees:
                h = t.ray_cast(Vector(o + d[k] * 0.7), Vector(-d[k]), 0.7)[0]
                if h is not None:
                    far = max(far, np.linalg.norm(np.array(h) - o))
            row.append(far)
        r = np.array(row); r = np.convolve(np.pad(r, 2, mode="edge"), np.ones(5) / 5, "valid") + 0.006; below = smooth(waist - 0.02, hem_, y); r = r + below * (0.035 + 0.03 * np.sin(a * 4.2 + 0.8) + 0.012 * np.sin(a * 7 + 2)); P.append(o + d * r[:, None])
    P = np.array(P); v = P.reshape(-1, 3); idx = np.arange(rows * cols).reshape(rows, cols); f = [[int(idx[i, j]), int(idx[i, j + 1]), int(idx[i + 1, j + 1]), int(idx[i + 1, j])] for i in range(rows - 1) for j in range(cols - 1)]; U = np.tile(u, rows); Y = np.repeat(ys, cols)
    pin = np.maximum(smooth(top - 0.03, top, Y) * smooth(0.7, 0.95, np.abs(U)), smooth(0.02, 0.006, np.abs(Y - waist)) * 0.9); out = C.fall(v, f, solids, pin=pin, frames=40, mass=1.1, stiff=18, bend_=8, spare=0.02, quality=6, apart=0, friction=20); rim = C.rims(v, f)[0]; edge = np.zeros(len(v)); edge[rim] = 1
    out = C.flat(out, f, 0.005, 0.012, pin=edge); out = C.even(out, f, 4, 0.5, pin=edge * 0.5); out = C.clear(out, f, solids, 0.004)
    # Below the thong it is one heavy hide: the front bone pushes it when a knee comes up, the thighs hardly pull it along.
    low = out[:, 1] < waist - 0.005; ang = np.degrees(np.abs(np.arctan2(out[:, 0], -(out[:, 2] + 0.02)))); t = smooth(waist, waist - 0.26, out[:, 1]); side = smooth(50, 100, ang); left = smooth(0.085, -0.085, out[:, 0]); pull = 0.66 - 0.2 * side; legs_ = np.zeros((len(out), len(NAMES)))
    for b, x in (("pelvis", 1 - t), ("skirtF", t * (1 - pull) * (1 - side)), ("skirtL", t * (1 - pull) * side * (out[:, 0] < 0)), ("skirtR", t * (1 - pull) * side * (out[:, 0] >= 0)), ("thighL", t * pull * left), ("thighR", t * pull * (1 - left))):
        legs_[:, INDEX[b]] = x
    w = np.where(low[:, None], legs_, C.weights_at(out, TORSO, "rest")); w = C.four(C.even(w, f, 5, 0.5)); uv = np.stack([np.cumsum(np.concatenate([np.zeros((rows, 1)), np.linalg.norm(np.diff(P, axis=1), axis=2)], 1), 1), np.repeat(np.concatenate([[0], np.cumsum(np.abs(np.diff(ys)))])[:, None], cols, 1)], 2); uv[..., 0] -= uv[:, cols // 2, None, 0]
    ch = outward(Chunk(out, f, uv.reshape(-1, 2), "leather", "leather", "none", w, 80), (0, 1.0, -0.02)); p.add(C.hem(ch, 0.0055, 0.035, 0.0016, 0.012)); q = out.reshape(rows, cols, 3); n = weld_normals(ch).reshape(rows, cols, 3)
    # The strap goes from the corners of the bib over the collar and round the nape; the thong twice round the waist, over the hide.
    skin = make_bvh(*C.padded(0.04, "rest", 0.9)); neck_ = [q[1, 2] + n[1, 2] * 0.004]
    for x, y, z in ((0.125, 1.43, -0.6), (0.112, 1.6, -0.09), (0.1, 1.6, -0.045), (0.09, 1.6, 0.0), (0.06, 1.485, 0.6), (0.0, 1.475, 0.6)):
        x = -x; d = Vector((0, 0, np.sign(-z))) if abs(z) > 0.5 else Vector((0, -1, 0)); h = skin.ray_cast(Vector((x, y, z)), d, 1.0)[0]; neck_.append(np.array(h) if h is not None else np.array([x, 1.5, np.clip(z, -0.1, 0.06)]))
    neck_ = np.array(neck_); neck_ = np.concatenate([neck_, (neck_[:-1] * [-1, 1, 1])[::-1]]); t = np.linspace(0, len(neck_) - 1, 41); path = np.stack([np.interp(t, np.arange(len(neck_)), neck_[:, k]) for k in range(3)], 1)
    for _ in range(5):
        path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
    for _ in range(4):
        for i in range(2, len(path) - 2):
            h, m_, _, _ = skin.find_nearest(Vector(path[i])); h, m_ = np.array(h), np.array(m_); gap = (path[i] - h) @ m_; path[i] += m_ * max(0, 0.006 - gap)
        path[2:-2] = (path[1:-3] + 4 * path[2:-2] + path[3:-1]) / 6
    c = strap(path, 0.024, 0.0045, lambda X: X - np.array([0, 1.36, -0.03]), **LEATHER); c.w = nearest_weights(c.v, only=["chest", "clavL", "clavR", "neck"]); p.add(c)
    for e in (1, -2):
        k = q[1, e if e < 0 else 2] + n[1, e if e < 0 else 2] * 0.007; p.add(rivet(k, n[1, cols // 2], 0.0062, **BRASS).bind("chest"))
    for lift, y0, tilt in ((0.0, waist + 0.006, 0.006), (0.004, waist - 0.012, -0.008)):
        aa = np.radians(np.linspace(-180, 180, 49)); path = []
        for a in aa:
            d = np.array([np.sin(a), 0, -np.cos(a)]); o = np.array([0, y0 + tilt * np.cos(a * 2), -0.03]); reach = [h for t in (make_bvh(out, f), trees[0]) if (h := t.ray_cast(Vector(o + d * 0.7), Vector(-d), 0.68)[0]) is not None]; path.append(o + d * (max(np.linalg.norm(np.array(h) - o) for h in reach) + 0.003 + lift))
        path = np.array(path); c = strap(path, 0.017, 0.005, lambda X: (X - [0, 0, -0.03]) * [1, 0, 1], **LEATHER); p.add(c.bind("pelvis"))
    for c, kind in bow(path[0] + [0, 0.004, 0.0], seed=2):
        c.w = rigid(len(c.v), "pelvis") if kind == "knot" else skirt_weights(c.v, waist, waist - 0.4, 0.2); p.add(c)
    k = q[21, 33] + n[21, 33] * 0.012
    for x, l in ((0.0, 0.11), (0.03, 0.15)):
        p.add(tube([k + [x, 0.03, 0], k + [x + 0.004, 0.03 - l, -0.006]], 0.0055, 6, mat="iron", slot="metal").bind("pelvis"))


@part
def over_hoodie(p):
    garment(p, 0.041, 0.054, (0.046, 0.055), (0.056, 0.075), "linen", "cloth", 0.86, grow=0.08, arm=0.62, neck=1.485, frames=20, over=True)
    # Ribbed hem, kangaroo pocket, hood lying down the back, drawstrings.
    P = over_body(trunk, [0.865, 0.835], np.linspace(0, 360, 60, endpoint=False), ["pelvis", "thighL", "thighR"], 0.07, 3); c = thick(outward(grid(P, close=True, mat="linen", slot="cloth"), P.mean((0, 1))), 0.005); c.w = skirt_weights(c.v, 1.02, 0.8); p.add(c)
    P = over_body(trunk, np.linspace(1.10, 0.93, 6), np.linspace(-48, 48, 13), TORSO + ["thighL", "thighR"], 0.068, 4); P[:3, [0, -1]] = P[:3, [1, -2]]; c = thick(outward(grid(P, mat="linen", slot="cloth"), (0, 1, 0.1)), 0.004); c.w = nearest_weights(c.v, only=["pelvis", "spine1", "spine2"]); p.add(c)
    rows = []
    for t in np.linspace(0, 1, 9):
        a = np.linspace(-150, 150, 25); r = 0.10 + 0.045 * np.sin(np.pi * t) + 0.012 * t; y = 1.50 + 0.035 * np.sin(np.pi * min(1, t * 1.4)) - 0.10 * t ** 2
        rows.append([(np.sin(np.radians(q)) * r * 1.05, y - 0.05 * smooth(100, 0, abs(q)) * 0 + 0.0 - 0.055 * smooth(120, 150, abs(q)), 0.0 + np.cos(np.radians(q)) * r * (0.9 + 0.55 * t)) for q in a])
    c = thick(outward(grid(rows, mat="linen", slot="cloth", sharp=80), (0, 1.46, 0)), 0.006); g = np.sin(c.v[:, 0] * 60) * np.sin(c.v[:, 2] * 70); c.v[:, 1] += g * 0.004; c.w = nearest_weights(c.v, only=["chest", "neck", "clavL", "clavR"]); p.add(c)
    for s in (1, -1):
        c = tube([(s * 0.035, 1.455, -0.128), (s * 0.04, 1.40, -0.178), (s * 0.043, 1.31, -0.208 - 0.01 * s)], 0.0028, 5, mat="rope", slot="white"); c.bind("chest"); p.add(c)


@part
def over_mattress(p):
    # A foam mattress folded round the body and tied with rope.
    P = over_body(trunk, np.linspace(1.42, 0.78, 15), np.linspace(-168, 168, 41), TORSO + ["thighL", "thighR"], lambda t, a: 0.075 + 0.012 * np.sin(np.radians(a) * 6) * np.sin((t - 0.8) * 24), 8)
    lim = np.interp(np.linspace(1.42, 0.78, 15), [0.78, 1.26, 1.34, 1.42], [1, 1, 0.7, 0.55])
    c = outward(grid(P, mat="quilt", slot="white", sharp=60), (0, 1.1, -0.02)); c = thick(c, 0.05); c.w = nearest_weights(c.v, only=["pelvis", "spine1", "spine2", "chest"]); p.add(c)
    for y in (1.3, 1.12, 0.94):
        q = over_body(trunk, [y], np.linspace(0, 360, 44, endpoint=False), TORSO + ["thighL", "thighR"], 0.088, 2)[0]; r = tube(q, 0.007, 6, closed=True, mat="rope", slot="rope"); r.w = nearest_weights(r.v, only=["pelvis", "spine1", "spine2", "chest"]); p.add(r)


@part
def pads(p):
    # Football shoulder pads: moulded shells with a lace-up front.
    out = []
    for i, (r, y, drop) in enumerate(((0.108, 1.455, 0.0), (0.09, 1.478, 0.0))):
        rows = []
        for t in np.linspace(0, 1, 9):
            th = np.radians(lerp(6, 86, t)); a = np.radians(np.linspace(-100, 100, 21)); c = np.array([0.185, y - 0.06, -0.005]); ax = unit(np.array([0.75, 0.65, 0]))
            u = np.array([0, 0, -1.0]); v = np.cross(ax, u)
            rows.append(c + ax * np.cos(th) * r * 0.75 + (np.sin(a)[:, None] * u * 1.05 - np.cos(a)[:, None] * v * 0.95) * r * np.sin(th))
        c = thick(outward(grid(rows, mat="sign", slot="white"), (0.17, 1.36, 0)), 0.006); c.w = rigid(len(c.v), "clavR") * 0.6 + rigid(len(c.v), "upperarmR") * 0.4; out.append(c)
    P = over_body(trunk, np.linspace(1.43, 1.24, 8), np.linspace(8, 74, 12), TORSO, 0.042, 4); c = thick(outward(grid(P, mat="sign", slot="white"), (0.05, 1.3, 0.1)), 0.006); c.w = rigid(len(c.v), "chest"); out.append(c)
    P = over_body(trunk, np.linspace(1.43, 1.26, 8), np.linspace(112, 172, 12), TORSO, 0.04, 4); c = thick(outward(grid(P, mat="sign", slot="white"), (0.05, 1.3, -0.1)), 0.006); c.w = rigid(len(c.v), "chest"); out.append(c)
    p.add(both(out))
    for y in (1.4, 1.35, 1.3):
        p.add(tube([(-0.03, y, -0.198), (0.03, y - 0.03, -0.198)], 0.003, 5, mat="rope", slot="white").bind("chest"), tube([(0.03, y, -0.198), (-0.03, y - 0.03, -0.198)], 0.003, 5, mat="rope", slot="white").bind("chest"))


@part
def scarf(p):
    # Two loose turns of wool round the neck, one end thrown forward over the chest. The one bright thing a poor man owns.
    g = np.random.default_rng(12); chunks = []
    for lift, wide, thick_, turn in ((1.492, 0.112, 0.027, 0.3), (1.522, 0.1, 0.024, 2.1)):
        a = np.linspace(0, 2 * np.pi, 56, endpoint=False); path = np.stack([np.sin(a) * wide * 1.06, lift - 0.026 * np.cos(a) + 0.007 * np.sin(a * 3 + turn), -0.035 - np.cos(a) * wide * 1.02], 1)
        c = tube(path, thick_ * (1 + 0.16 * np.sin(a * 5 + turn)), 14, squash=0.8, up=(0, 1, 0), closed=True, mat="wool", slot="field", sharp=80)
        r = np.arctan2(c.v[:, 1] - lift, np.linalg.norm(c.v[:, [0, 2]] - [0, -0.035], axis=1) - wide); z = np.arctan2(c.v[:, 0], c.v[:, 2]); c.v = c.v + weld_normals(c) * (0.0045 * np.sin(r * 5 + z * 4 + turn))[:, None]; chunks.append(c)
    rows = []
    for t in np.linspace(0, 1, 22):
        y = lerp(1.49, 1.12, t); w = lerp(0.03, 0.062, smooth(0, 0.35, t)); front = over_body(trunk, [max(y, 1.05)], [8], TORSO, 0.058, 0)[0][0]; z = min(front[2], -0.165 if t < 0.2 else 9)
        rows.append([(0.05 + x * w + 0.008 * np.sin(t * 5), y - 0.012 * abs(x), z - 0.008 * np.sin(x * 5 + t * 2) - 0.004) for x in np.linspace(-1, 1, 11)])
    e = thick(outward(grid(rows, mat="wool", slot="field", sharp=80), (0.05, 1.3, 0.1)), 0.006); chunks.append(e)
    for x in np.linspace(-0.055, 0.055, 9):  # fringe
        q = np.array(rows[-1][int(round((x / 0.062 + 1) * 5))]); chunks.append(tube([q, q + [g.normal(0, 0.003), -0.02, -0.001], q + [g.normal(0, 0.007), -0.045, 0]], [0.004, 0.0035, 0.0015], 4, mat="wool", slot="field"))
    for c in chunks:
        c.w = nearest_weights(c.v, only=["neck", "chest", "clavL", "clavR", "spine2"])
    p.add(chunks)


CLOSE = "rest+close"


def cape(length=1.27, wide=(142, 84), throw=0.36, flare=0.40, folds=6.5, wave=0.055, rows=46, cols=86, mass=0.9, stiff=8, bend_=6.0, frames=60, seed=0, lift=(0.060, 0.130), arm=0.062, thickness=0.007, mat="wool", slot="field", ragged=0.0, collar_=0.105, roll=0.017):
    """A cloak that hangs from the shoulders of a standing man. Returns its chunks and the two corners at the collar bones.

    wide: how far round the body it reaches at the neck and below the shoulders, in degrees from the spine: 92 is thrown back behind
    the arms, 125 closes over them. The weight hangs from the shoulder blades, so the folds start there and open towards the hem.
    """
    g = np.random.default_rng(seed); ph = g.uniform(0, 6.28, 6); s = np.linspace(-1, 1, cols); L = np.linspace(0, length, rows) ** 1.0; P = []
    for l in L:
        k = smooth(0.0, throw, l); a = np.radians(s * lerp(wide[0], wide[1], k)); over = min(l, 0.2); down = max(l - 0.2, 0); R = 0.1 + over * 0.86 + down * flare; y = 1.505 - 0.035 * np.maximum(-np.cos(a), 0) - 0.022 * smooth(0.6, 1.0, np.abs(s)) - over * 0.45 - down * np.sqrt(1 - flare ** 2)
        w = 1 + wave / 0.3 * smooth(0.16, 0.7, l) * (np.sin(a * folds + ph[0]) + 0.45 * np.sin(a * folds * 1.7 + ph[1])); P.append(np.stack([np.sin(a) * R * w * 1.06, np.broadcast_to(y, a.shape), -0.03 + np.cos(a) * R * w * 0.94], 1))
    P = np.array(P); v = P.reshape(-1, 3); idx = np.arange(rows * cols).reshape(rows, cols); f = [[int(idx[i, j]), int(idx[i, j + 1]), int(idx[i + 1, j + 1]), int(idx[i + 1, j])] for i in range(rows - 1) for j in range(cols - 1)]; aw = WEIGHTS[:, ARM_W].sum(1)
    stood = C.body(CLOSE)
    solids = [C.padded(lambda q: lerp(lerp(lift[0], lift[1], smooth(1.12, 0.9, q[:, 1])), lerp(arm, arm * 0.3, smooth(1.42, 1.15, stood[:, 1])), smooth(0.3, 0.8, aw)), pose=CLOSE, low=0.3)]
    # The arms taper away below the shoulder, or the cloak would lie on the elbows like washing.
    keep_ = ~((aw > 0.5) & (stood[:, 1] < 1.12)); solids = [(q, t[keep_[t].all(1)]) for q, t in solids]
    # The coat below closes the gap between the legs, so the cloak falls straight over it.
    ha = np.linspace(-180, 180, 48, endpoint=False); hy = np.linspace(1.04, 0.42, 12); hull = outward(grid(np.array([np.stack([np.sin(np.radians(ha)) * (R := envelope(np.full(48, t), ha) + lift[1] * smooth(1.06, 0.95, t) - 0.01 + 0.10 * (1.04 - t)), np.full(48, t), -0.02 - np.cos(np.radians(ha)) * R], 1) for t in hy]), close=True), (0, 0.75, -0.02)); first, inv = welded(hull); solids.append((hull.v[first], np.array([[inv[i] for i in q] for q in hull.f]))); row = np.repeat(np.arange(rows), cols); pin = np.where(row == 0, 1.0, np.where(row == 1, 0.5, 0.0))
    out = C.fall(v, f, solids, pin=pin, frames=frames, mass=mass, stiff=stiff, bend_=bend_, spare=0.0, quality=6, apart=0.008, friction=25); edge = np.zeros(len(v)); edge[np.unique([i for l in C.rims(v, f)[:1] for i in l])] = 1
    out = C.flat(out, f, 0.006, 0.012, where=smooth(0.95, 1.0, out[:, 1]) * smooth(1.35, 1.25, out[:, 1]), pin=np.maximum(edge, pin)); out = C.even(out, f, 3, 0.5, pin=np.maximum(edge * 0.6, pin)); out = C.clear(out, f, solids, 0.004); out = C.even(out, f, 1, 0.5, pin=np.maximum(edge, pin))
    # Beside the clasps the neck gathers more cloth than the collar can lie on: it is smoothed there and laid back on the shoulders.
    calm = smooth(9, 4, row) * smooth(0.35, 0.6, np.abs(np.tile(s, rows))); out = C.even(out, f, 24, 0.6, pin=np.maximum(1 - calm, row == 0)); out = C.clear(out, f, solids, 0.004); out = C.even(out, f, 3, 0.5, pin=np.maximum(1 - calm, row == 0))
    out = C.unfold(out, f, pin=np.maximum(edge, pin))
    if collar_:  # the line the collar folds over has no kinks
        line = out.reshape(rows, cols, 3)
        for k in range(5):
            for _ in range(60 - 12 * k):
                line[k, 1:-1] += 0.5 * ((line[k, :-2] + line[k, 2:]) / 2 - line[k, 1:-1])
    # Shoulders carry it, the back leads it as far as it lies on the back, and what hangs free belongs to the three cloak bones.
    y = out[:, 1]; top = C.even(C.weights_at(out, ["chest", "clavL", "clavR", "upperarmL", "upperarmR"], CLOSE), f, 30, 0.7); near = C.weights_at(out, ["chest", "spine2", "spine1", "pelvis"], CLOSE); near = C.even(near, f, 20, 0.7)
    side = smooth(0.12, 0.22, np.abs(out[:, 0])); free_ = 0.08 * smooth(1.46, 1.32, y)[:, None]; top = top * (1 - free_) + nearest_weights(np.array([[0, 1.36, 0.08]]), only=["chest"]) * free_; k0 = smooth(1.24 - 0.2 * side, 1.40 - 0.08 * side, y); k3 = smooth(0.85, 0.5, y); k2 = smooth(1.2, 0.92, y) * (1 - k3); k1 = 1 - k2 - k3; hang = np.zeros_like(top); hang[:, INDEX["cloak1"]], hang[:, INDEX["cloak2"]], hang[:, INDEX["cloak3"]] = k1, k2, k3; tail = 0.97 * smooth(1.04, 0.72, y); hang = hang * (1 - tail)[:, None]; hang += C.even(skirt_weights(out, 1.04, 0.42), f, 200, 0.7) * (tail * 0.55)[:, None]; hang[:, INDEX["skirtB"]] += tail * 0.45  # what the coat below does, the cloak over it does too
    lean = 0.75 * smooth(0.80, 1.05, y); w = top * k0[:, None] + (near * lean[:, None] + hang * (1 - lean)[:, None]) * (1 - k0)[:, None]; w[row <= 1] = nearest_weights(np.array([[0, 1.42, 0.06]]), only=["chest"])[0]; soft_ = C.even(w, f, 18, 0.7); k_ = smooth(0.13, 0.2, np.abs(out[:, 0]))[:, None] * smooth(0.85, 1.0, y)[:, None] * smooth(1.38, 1.28, y)[:, None]; w = C.even(w, f, 6, 0.5) * (1 - k_) + soft_ * k_  # at the elbow the arm hands over to the cloak slowly, or the cloth tucks there
    w = C.four(C.even(C.four(w), f, 4, 0.5)); q = out.reshape(rows, cols, 3)
    if ragged:
        q = q.copy(); q[-6:, :, 1] += ragged * np.linspace(0, 1, 6)[:, None] * (np.sin(s * 23 + ph[2]) * 0.5 + np.sin(s * 9 + ph[3]) * 0.5 + 0.4 * g.normal(0, 1, cols)); out = q.reshape(-1, 3)
    uv = np.stack([np.concatenate([np.zeros((rows, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1), np.repeat(L[:, None], cols, 1)], 2); uv[..., 0] -= uv[:, cols // 2, None, 0]; ch = outward(Chunk(C.unbend(out, w, CLOSE), f, uv.reshape(-1, 2), mat, slot, "none", w, 80), (0, 1.0, -0.2)); chunks = [C.hem(ch, thickness, 0.045, 0.002, 0.014)]
    # The collar lies on the cloak: up out of the neck in a thick roll, over, and down on the shoulders with an edge of its own.
    if collar_:
        n = normals(out, f); n = n if (n[cols // 2 + 6 * cols] @ [0, 0.5, 1]) > 0 else -n; n = unit(C.even(n, f, 10, 0.6)); n = n.reshape(rows, cols, 3); W = w.reshape(rows, cols, -1); m = max(3, int(round(collar_ / (length / (rows - 1))))); keep = np.arange(0, cols, 2); end = smooth(0.62, 1.0, np.abs(s)); cols_ = np.arange(cols); c0 = q[0].mean(0); R0 = unit((q[0] - c0) * [1, 0, 1]); A, B = [], []
        # Towards the clasps it gets narrow and flat, so that it ends in them and does not stand up in two corners.
        for t in (0.0, 0.5, 1.0):  # inside of the neck, up
            A.append(q[0] - R0 * 0.008 * np.sin(np.pi * t) + np.array([0, 1, 0]) * (-0.012 + (roll * (1 - 0.85 * end) + 0.012) * t)[:, None]); B.append(W[0])
        bulge = 1 + 0.25 * np.sin(s * 9 + ph[4]);
        for t in np.linspace(0, 1, m + 1)[0:]:
            i = t * m * (1 - 0.62 * end); lo = np.minimum(i, m - 1).astype(int); fr = (i - lo)[:, None]; base = lerp(q[lo, cols_], q[lo + 1, cols_], fr); nn = unit(lerp(n[lo, cols_], n[lo + 1, cols_], fr)); up_ = lerp(roll, 0.0, smooth(0, 0.35, t)) * (1 - 0.85 * end); A.append(base + nn * (0.013 * bulge * (0.6 + 0.7 * np.sin(np.pi * t)) * (1 - 0.45 * end))[:, None] + np.array([0, 1, 0]) * up_[:, None]); B.append(lerp(W[lo, cols_], W[lo + 1, cols_], fr))
        A, B = np.array(A)[:, keep], C.four(np.array(B)[:, keep].reshape(-1, len(NAMES)))
        for _ in range(3):
            D = A.copy(); D[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4; D[:, 1:-1] = (D[:, :-2] + 2 * D[:, 1:-1] + D[:, 2:]) / 4; A = D
        below = make_bvh(out, np.array([t for a, b, c, d in f for t in ((a, b, c), (a, c, d))])); nk = n.reshape(-1, 3)
        for i in range(4, len(A)):  # and it never sinks into the cloth it lies on
            for j in range(A.shape[1]):
                hit = below.find_nearest(Vector(A[i, j])); near_ = nk[np.argmin(((out - A[i, j]) ** 2).sum(1))]; gap = float((A[i, j] - np.array(hit[0])) @ near_); A[i, j] += near_ * max(0.010 - gap, 0)
        A[4:, 1:-1] = (A[4:, :-2] + 2 * A[4:, 1:-1] + A[4:, 2:]) / 4
        col = outward(grid(A, mat=mat, slot=slot, sharp=80), (0, 1.38, -0.03)); col.v = C.unbend(col.v, B, CLOSE); col.w = B; chunks.append(C.hem(col, 0.007, 0.03, 0.002, 0.012, only=lambda e: e[:, 1] < 1.505))
    return chunks, [(q[2, j] + q[1, j]) / 2 for j in (1, -2)], w


@part
def cloak(p):
    chunks, corners, _ = cape(); p.add(chunks)
    # Two bosses as large as a hand's hollow carry it, with a cord between them that hangs a little.
    ends = []
    for q in corners:
        o = np.array([np.sign(q[0]) * max(abs(q[0]), 0.07), q[1] - 0.012, q[2] - 0.02]); d = unit(np.array([np.sign(q[0]) * 0.35, 0.45, -1])); ends.append(o + d * 0.006)
        p.add([c.move(rot=frame(d)).move(o).bind("chest") for c in (revolve([(0.0245, 0), (0.0245, 0.004), (0.019, 0.0065), (0.0165, 0.005), (0.011, 0.0095), (0.0005, 0.0115)], 16, **BRASS),)])
    a, b = ends
    for k in (0, 0.012):
        p.add(tube([a, lerp(a, b, 0.25) - [0, 0.016 + k, 0.012], lerp(a, b, 0.5) - [0, 0.024 + k * 1.6, 0.016], lerp(a, b, 0.75) - [0, 0.016 + k, 0.012], b], 0.0045, 6, mat="rope", slot="rope").bind("chest"))
