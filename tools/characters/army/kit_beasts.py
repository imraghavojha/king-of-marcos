"""Horses with tack and barding, and war dogs. blender -b --python run.py -- beasts [names...]

HORSE_BLEND and DOG_GLB point at the CC0 source files.
"""
import kitlib
from beasts import DOG, HORSE
from kitlib import *

PARTS = {}


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


STEEL, IRON, LEATHER, BRASS = dict(mat="steel", slot="metal"), dict(mat="iron", slot="metal"), dict(mat="leather", slot="leather"), dict(mat="brass", slot="gold")
# The hide atlas holds four squares: horse, mane, dog, spare. See textures.py.
CELL = {"horse": (0, 0), "mane": 1, "dog": 2}


def hide_uv(uv, cell):
    uv = np.asarray(uv, float); x, y = (0, 0) if cell == 0 else (0.5, 0) if cell == 1 else (0, 0.5)
    return np.stack([x + np.clip(uv[:, 0], 0.002, 0.998) * 0.5, y + np.clip(1 - uv[:, 1], 0.002, 0.998) * 0.5], 1)


def bone_segments(sk):
    """Where each bone's flesh runs, for soft weights."""
    kids = {i: [j for j in range(40) if sk["parents"][j] == i and not sk["names"][j].startswith(("spare", "saddle", "bit", "eye", "ear", "jaw", "tail"))] for i in range(40)}; out = {}
    for i, n in enumerate(sk["names"]):
        if n.startswith(("spare", "saddle", "bit", "eye")):
            continue
        a = sk["rest"][i]; b = sk["rest"][kids[i][0]] if kids[i] else a + {"head": A3(0, -0.34, -0.36), "jaw": A3(0, -0.2, -0.2), "ear": A3(0, 0.12, 0), "tail": A3(0, -0.4, 0)}.get(n.rstrip("LR123"), A3(0, -0.17, -0.05)) * (sk["rest"][2][1] / 1.36)
        out[i] = (a, b)
    return out


def auto_weights(sk, v, faces, only=None, soft=2.6):
    """Bone heat from Blender, falling back to distance where it fails."""
    arm = bpy.data.armatures.new("a"); ao = bpy.data.objects.new("a", arm); bpy.context.scene.collection.objects.link(ao); me = kitlib._object("m", v, faces); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode="EDIT"); segs = bone_segments(sk)
    if only is not None:
        segs = {i: s for i, s in segs.items() if i in only}
    for i, (a, b) in segs.items():
        e = arm.edit_bones.new(str(i)); e.head, e.tail = a, b
    bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.select_all(action="DESELECT"); me.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type="ARMATURE_AUTO"); w = np.zeros((len(v), 40)); names = [int(g.name) for g in me.vertex_groups]
    for i, p in enumerate(me.data.vertices):
        for g in p.groups:
            w[i, names[g.group]] = g.weight
    bpy.data.objects.remove(me); bpy.data.objects.remove(ao); bad = w.sum(1) < 0.05
    if bad.any():
        d = []
        for i, (a, b) in segs.items():
            t = np.clip(((v[bad] - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1)[:, None]; d.append(np.linalg.norm(v[bad] - a - (b - a) * t, axis=1))
        d = np.array(d).T; k = (1 / (d + 0.01)) ** (soft * 2); sub = np.zeros((bad.sum(), 40)); sub[:, list(segs)] = k; w[bad] = sub
    print("fallback weights", int(bad.sum()), "of", len(v)); return w / w.sum(1, keepdims=True)


_horse = None


def horse_source():
    global _horse
    if _horse is None:
        with bpy.data.libraries.load(os.environ["HORSE_BLEND"]) as (src, dst):
            dst.objects = ["Plane", "BezierCurve", "BezierCurve.005"]
        out = {}
        for o, name in zip(dst.objects, ("body", "mane", "tail")):
            m = np.array(o.matrix_basis) if o.parent is None else None; v = np.array([p.co for p in o.data.vertices]); s = 1.6 / 7.7
            if name == "body":
                lo = v[:, 2].min(); k = 9.59 / np.ptp(v[:, 2]); g = v * k; g[:, 2] += -5.01 - g[:, 2].min(); g[:, 1] += -8.25 - g[:, 1].min(); g[:, 0] -= (g[:, 0].max() + g[:, 0].min()) / 2; v = g
            else:
                v = v @ m[:3, :3].T + m[:3, 3]
            g = np.stack([-v[:, 0] * s, (v[:, 2] + 5.01) * s, v[:, 1] * s], 1); uv = o.data.uv_layers[0].data; f = [list(p.vertices) for p in o.data.polygons]; fu = [[tuple(uv[l].uv) for l in p.loop_indices] for p in o.data.polygons]; out[name] = (g, f, fu)
        _horse = out
    return _horse


def textured(v, f, fu, w, cell, **k):
    seen, P, U, W, F = {}, [], [], [], []
    for q, t in zip(f, fu):
        face = []
        for i, u in zip(q, t):
            key = (i, round(u[0], 4), round(u[1], 4))
            if key not in seen:
                seen[key] = len(P); P.append(v[i]); U.append(u); W.append(w[i])
            face.append(seen[key])
        F.append(face)
    c = Chunk(P, F, hide_uv(U, cell), mat="hide", slot="coat", sharp=180, w=np.array(W), **k); return c


def pick(sk, *names):
    return [sk["names"].index(n) for n in names]


@part
def horse_body(p):
    v, f, fu = horse_source()["body"]; w = auto_weights(HORSE, v, f, [i for i, n in enumerate(HORSE["names"]) if not n.startswith("tail")]); p.add(textured(v, f, fu, w, 0))
    np.savez(CACHE / "horse_mesh.npz", v=v, f=np.array([q if len(q) == 4 else q + [q[-1]] for q in f]), w=w)
    for s, b in ((-1, 28), (1, 29)):
        e = tube([(0, 0, 0), (0, 0, 0.0001)], 0.001, 4); c = revolve([(0.001, 0.036), (0.02, 0.031), (0.033, 0.015), (0.036, 0)], 14, mat="glass", slot="dark").move(rot=frame((s * 0.95, 0.1, -0.35))).move((s * 0.0905, 1.708, -1.462)); c.w = one(5, len(c.v)); p.add(c)


def one(i, n):
    w = np.zeros((n, 40)); w[:, i] = 1; return w


@part
def horse_mane(p):
    # Mane and tail together. Under barding, use horse_tail alone.
    hair_piece(p, "mane", "neckLow", "neckHigh", "head", "withers"); horse_tail(p)


@part
def horse_tail(p):
    hair_piece(p, "tail", "tail1", "tail2", "tail3")


def hair_piece(p, name, *bones):
    v, f, fu = horse_source()[name]; p.add(textured(v, f, fu, near_segments(HORSE, v, pick(HORSE, *bones)), 1))


def near_segments(sk, v, only, power=4):
    segs = bone_segments(sk); d = []
    for i in only:
        a, b = segs[i]; t = np.clip(((v - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1)[:, None]; d.append(np.linalg.norm(v - a - (b - a) * t, axis=1))
    k = (1 / (np.array(d).T + 0.02)) ** power; w = np.zeros((len(v), 40)); w[:, only] = k; return w / w.sum(1, keepdims=True)


class HorseSkin:
    def __init__(self):
        d = np.load(CACHE / "horse_mesh.npz"); self.v, self.f, self.w = d["v"], d["f"], d["w"]; self.bvh = make_bvh(self.v, [list(q[:3]) if q[2] == q[3] else list(q) for q in self.f])
        from mathutils.kdtree import KDTree
        self.tree = KDTree(len(self.v)); [self.tree.insert(x, i) for i, x in enumerate(self.v)]; self.tree.balance()

        m = horse_source()["mane"]; self.maned = make_bvh(np.concatenate([self.v, m[0]]), [list(q[:3]) if q[2] == q[3] else list(q) for q in self.f] + [[i + len(self.v) for i in q] for q in m[1]])

    def weights(self, pts, drop=(), k=5):
        out = np.zeros((len(pts), 40))
        for i, q in enumerate(pts):
            for _, j, d in self.tree.find_n(q, k):
                out[i] += self.w[j] / (d + 0.02)
        if len(drop):
            out[:, list(drop)] *= 0.35
        return out / out.sum(1, keepdims=True)

    def ring(self, z, n=41, lo=-100, hi=100, off=0.02, centre=None, ease=2):
        """Points over the barrel at z, from the left side over the spine to the right. Angles from straight up."""
        c = np.array([0, 1.28 if centre is None else centre, z]); r = []
        a = np.radians(np.linspace(lo, hi, n))
        for t in a:
            d = np.array([np.sin(t), np.cos(t), 0]); h = self.bvh.ray_cast(Vector(c + d * 1.2), Vector(-d), 1.2); r.append(np.nan if h[0] is None else 1.2 - h[3])
        r = np.array(r); ok = ~np.isnan(r); r = np.interp(np.arange(n), np.flatnonzero(ok), r[ok])
        for _ in range(ease):
            r = np.convolve(np.pad(r, 1, "edge"), [0.25, 0.5, 0.25], "valid")
        return np.array([c + np.array([np.sin(t), np.cos(t), 0]) * (q + off) for t, q in zip(a, r)])

    def neck(self, t, n=20, off=0.015, spread=(0, 360)):
        a, b = np.array([0, 1.27, -0.62]), np.array([0, 1.70, -1.24]); c = lerp(a, b, t); d = unit(b - a); up = unit(np.array([0, 1, 0]) - d * d[1]); s = np.cross(d, up); pts = []
        for q in np.radians(np.linspace(*spread, n, endpoint=spread[1] - spread[0] < 359)):
            k = up * np.cos(q) + s * np.sin(q); h = self.maned.ray_cast(Vector(c + k * 0.7), Vector(-k), 0.7); pts.append(c + k * ((0.7 - h[3] if h[0] is not None else 0.15) + off))
        return np.array(pts)


_skin = None


def skin():
    global _skin
    if _skin is None:
        _skin = HorseSkin()
    return _skin


def laid(rows, off=0.0, drop=(), closed=False, t=0.004, centre=(0, 1.2, 0), **k):
    c = outward(grid(rows, close=closed, **k), centre); c = thick(c, t) if t else c; c.w = skin().weights(c.v, drop); return c


def strap(p, pts, r=0.014, closed=True, **k):
    c = tube(pts, r, 6, squash=0.2, closed=closed, **{**LEATHER, **k}); c.w = skin().weights(c.v); p.add(c)


@part
def horse_tack(p):
    H = skin(); legs = range(7, 28)
    # Blanket, then a war saddle: high pommel and cantle that hold a rider through a charge.
    p.add(laid([H.ring(z, 31, -62, 62, 0.012) for z in np.linspace(0.26, -0.36, 12)], drop=legs, mat="wool", slot="field"))
    rows = []
    for z in np.linspace(0.2, -0.28, 14):
        e = smooth(0.08, 0.2, z) * 0.15 + smooth(-0.14, -0.28, z) * 0.12; q = H.ring(z, 25, -40, 40, 0.028); a = np.cos(np.radians(np.linspace(-78, 78, 25))); q[:, 1] += e * a ** 1.4; rows.append(q)
    p.add(laid(rows, t=0.03, drop=legs, **LEATHER)); [strap(p, r_, 0.009, False, mat="brass", slot="gold") for r_ in (rows[0], rows[-1])]
    strap(p, np.concatenate([H.ring(-0.2, 40, -179, 179, 0.014, 1.2)]), 0.026)
    chest = [(x, 1.16 + 0.05 * abs(x) / 0.3, z) for x, z in ((-0.32, -0.36), (-0.3, -0.6), (-0.2, -0.82), (0, -0.92), (0.2, -0.82), (0.3, -0.6), (0.32, -0.36))]; pts = []
    for q in chest:
        c = np.array([0, q[1], -0.35]); d = unit(np.array(q) - c); h = H.bvh.ray_cast(Vector(c + d * 1.2), Vector(-d), 1.2); pts.append(c + d * (1.2 - h[3] + 0.014) if h[0] is not None else np.array(q))
    strap(p, pts, 0.022, False)
    for s in (-1, 1):
        q = H.ring(-0.08, 3, s * 52, s * 60, 0.03)[0]; st = tube([q, q + [s * 0.03, -0.2, 0], (s * 0.42, 0.93, -0.1)], 0.013, 6, squash=0.25, up=(1, 0, 0), **LEATHER); st.w = one(1, len(st.v)); p.add(st)
        ir = tube([(s * 0.42, 0.95, -0.1), (s * 0.42, 0.9, -0.165), (s * 0.42, 0.81, -0.17), (s * 0.42, 0.81, -0.03), (s * 0.42, 0.9, -0.035)], 0.007, 6, closed=True, **IRON); ir.w = one(1, len(ir.v)); p.add(ir)
    # Bridle and reins.
    def round_head(y, z, tilt, off=0.01, n=20):
        c = np.array([0, y, z]); d = unit(np.array([0, -0.62, -0.78])); up = unit(np.cross(d, [1, 0, 0])); up = np.cos(tilt) * up + np.sin(tilt) * d; out = []
        for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
            k = np.array([1.0, 0, 0]) * np.sin(a) + up * np.cos(a); h = H.bvh.ray_cast(Vector(c + k * 0.5), Vector(-k), 0.5); out.append(c + k * ((0.5 - h[3] if h[0] is not None else 0.08) + off))
        return np.array(out)
    for q in (round_head(1.50, -1.60, 0.0), round_head(1.70, -1.42, 0.35), round_head(1.74, -1.36, -0.75)):
        c = tube(q, 0.011, 6, squash=0.25, closed=True, **LEATHER); c.w = one(5, len(c.v)); p.add(c)
    for s in (-1, 1):
        c = revolve([(0.026, -0.004), (0.026, 0.004), (0.018, 0.006)], 12, **IRON).move(rot=frame((s, 0, 0))).move((s * 0.075, 1.5, -1.585)); c.w = one(5, len(c.v)); p.add(c)
        r = tube([(s * 0.078, 1.5, -1.58), (s * 0.13, 1.44, -1.2), (s * 0.15, 1.5, -0.85), (s * 0.06, 1.72, -0.45), (-0.05, 1.78, -0.34)], 0.0065, 5, **LEATHER); t = smooth(-1.4, -0.5, r.v[:, 2])[:, None]; r.w = one(5, len(r.v)) * (1 - t) + one(2, len(r.v)) * t; p.add(r)


def caparison(p, mat, slot, arms, hem, grow, stiff):
    """Two cloths, as in the real thing: one over neck, chest and shoulders, one over the quarters. They part under the rider's leg
    and in front, with rounded corners, and hang in a few deep folds. One grid makes both; the cut is in the line of the hem."""
    H = skin(); n = 168; u = np.linspace(0, 2 * np.pi, n, endpoint=False); mid = 0.02
    # The outline of the horse from above, pushed out so legs have room.
    hull = []
    for a in u:
        d = np.array([np.sin(a), 0, -np.cos(a)]); best = 0
        for y in np.linspace(0.85, 1.35, 6):
            c = np.array([0, y, mid]); h = H.bvh.ray_cast(Vector(c + d * 1.6), Vector(-d), 1.6)
            if h[0] is not None and not (y > 1.27 and abs(np.degrees(np.arctan2(np.sin(a), np.cos(a)))) < 24):
                best = max(best, 1.6 - h[3])
        hull.append(best)
    hull = np.array(hull)
    for _ in range(4):
        hull = (np.roll(hull, 1) + hull * 2 + np.roll(hull, -1)) / 4
    ex, rows = np.sin(u), []
    top = []
    for a, r in zip(u, hull):
        x, z = np.sin(a) * r, mid - np.cos(a) * r; zz = np.clip(z, -0.66, 0.86); path = []
        for t in np.linspace(0, 1, 9):
            px, pz = x * t, lerp(zz, z, t ** 2); h = H.bvh.ray_cast(Vector((px, 1.75 if pz > -0.6 else 1.5, pz)), Vector((0, -1, 0)), 1.2); y = h[0][1] + 0.02 if h[0] is not None else np.nan; path.append([px, y, pz])
        path = np.array(path); ok = ~np.isnan(path[:, 1]); path[:, 1] = np.interp(np.arange(9), np.flatnonzero(ok), path[ok, 1]) if ok.any() else 1.3; front = np.cos(a) > 0.86
        if front:
            path[:, 1] = np.minimum(path[:, 1], 1.36)
        path[:, 1] = np.minimum.accumulate(path[:, 1]); path[-1, 1] = min(path[-1, 1], path[-2, 1] - 0.03); top.append(path)
    top = np.array(top).transpose(1, 0, 2); rows = list(top); edge = top[-1]
    zu = mid - np.cos(u) * hull; part_ = np.exp(-(np.abs(zu - 0.02) / 0.15) ** 2.6) * (np.abs(np.sin(u)) > 0.4); fore = np.exp(-(np.sin(u) / 0.16) ** 2) * (np.cos(u) > 0); aft = np.exp(-(np.sin(u) / 0.22) ** 2) * (np.cos(u) < 0)
    low = hem + (edge[:, 1] - hem) * np.clip(0.78 * part_ + 0.42 * fore + 0.2 * aft, 0, 1) + 0.02 * np.sin(u * 5 + 1)
    ripple = np.interp(u, u, np.abs(np.sin(u * 6.5 + 0.5 * np.sin(u * 3))) ** 0.8) * 0.7 + 0.3 * np.abs(np.sin(u * 13 + 1))
    for t in np.linspace(0, 1, 17)[1:]:
        y = lerp(edge[:, 1], low, t); down = np.clip((edge[:, 1] - y) / 0.75, 0, 1); r = hull * (1 + 0.035 * down) + 0.012 + down ** 0.8 * (0.075 * ripple - 0.012); a = u + 0.05 * down * np.sin(u * 2); rows.append(np.stack([np.sin(a) * r, y, mid - np.cos(a) * r], 1))
    P = np.array(rows); ch = outward(grid(P, close=True, mat=mat, slot=slot, arms=arms, sharp=80), (0, 1.1, 0)); first, inv = welded(ch); order = np.sort(first); at = np.searchsorted(order, first[inv]); f = [[int(at[i]) for i in q] for q in ch.f]; f = [q for q in f if len(set(q)) > 2]; base = ch.v[order]
    lvl = np.repeat(np.arange(len(P)), n + 1)[order]; pin = smooth(9.5, 7, lvl); out = drape(base, f, pin=pin, grow=grow, frames=22, gap=0.012, stiff=stiff, bend=0.3, mass=0.4, body=False, extra=[(H.v, [list(q[:3]) if q[2] == q[3] else list(q) for q in H.f])])
    out = relax(out, f, 2, 0.4)
    for _ in range(2):  # whatever still touches hide, blanket or girth is lifted clear
        for k_, x in enumerate(out):
            hit, hn, _i, dist = H.bvh.find_nearest(Vector(x))
            if hit is not None and dist < 0.3:
                hn = np.array(hn); want = 0.034 if x[1] > 1.12 and abs(x[2]) < 0.46 else 0.02; h_ = (x - np.array(hit)) @ hn
                if h_ < want:
                    out[k_] = x + hn * (want - h_)
        out = relax(out, f, 1, 0.3)
    ch.v = out[at]
    s = np.sign(ch.v[:, 0]); ch.uv = np.stack([(ch.v[:, 2] - 0.42) * s, ch.v[:, 1] - 1.05], 1)
    w = H.weights(ch.v, range(7, 28)); low = smooth(1.05, 0.5, ch.v[:, 1])[:, None]; body = np.zeros_like(w); t = smooth(-0.35, 0.45, ch.v[:, 2]); body[:, 2] = 1 - t; body[:, 0] = t; swing = np.zeros_like(w); L = ch.v[:, 0] < 0; fr = ch.v[:, 2] < -0.05
    for b, m in ((8, L & fr), (15, ~L & fr), (21, L & ~fr), (25, ~L & ~fr)):
        swing[m, b] = 1
    end = smooth(0.12, 0.3, np.abs(ch.v[:, 2] - 0.05))[:, None]; ch.w = w * (1 - low) + (body * (1 - 0.3 * end) + swing * 0.3 * end) * low; ch.w /= ch.w.sum(1, keepdims=True); p.add(ch)
    if mat != "mail":
        line = np.arange((len(P) - 1) * (n + 1), len(P) * (n + 1) - 1); trim = tube(ch.v[line] - [0, 0.004, 0], 0.011, 4, squash=0.3, closed=True, mat=mat, slot="gold", sharp=80); trim.w = np.repeat(np.concatenate([ch.w[line], ch.w[line[:1]]]), 1, 0)[np.repeat(np.arange(n + 1), 5)][: len(trim.v)]; p.add(trim)
    # The neck cloth falls over the chest and lies on top of the body cloth, open at the sides, so no hide shows between the two.
    under = BVHTree.FromPolygons([Vector(x) for x in ch.v], [list(map(int, q)) for q in ch.f]); rows_ = 14
    ys, an = np.linspace(1.44, max(hem + 0.3, 0.8), rows_), np.radians(np.linspace(-74, 74, 41)); R = []
    for y in ys:
        r = []
        for t in an:
            d = np.array([np.sin(t), 0, -np.cos(t)]); best = np.nan
            for tree, yy in ((H.bvh, max(y, 0.95)), (under, y)):
                h = tree.ray_cast(Vector(np.array([0, yy, -0.42]) + d * 1.2), Vector(-d), 1.2)
                if h[0] is not None:
                    best = np.nanmax([best, 1.2 - h[3]])
            r.append(best)
        r = np.array(r); ok = ~np.isnan(r); r = np.interp(np.arange(41), np.flatnonzero(ok), r[ok]); peak = r.copy()
        for _ in range(3):
            r = np.convolve(np.pad(r, 1, "edge"), [0.25, 0.5, 0.25], "valid")
        R.append(np.maximum(r, peak - 0.004))
    fall = np.linspace(0, 1, rows_)[:, None]; R = np.maximum.accumulate(np.array(R), 0) + 0.02 + 0.014 * fall + 0.012 * fall * np.abs(np.sin(an * 5))[None]
    drop = 0.10 * np.cos(an)[None] * fall ** 2; bib = np.array([[(np.sin(t) * r, y - e, -0.42 - np.cos(t) * r) for t, r, e in zip(an, row, dr)] for y, row, dr in zip(ys, R, np.broadcast_to(drop, R.shape))])
    c = outward(grid(bib, mat=mat, slot=slot, sharp=80), (0, 1.2, -0.3)); k = smooth(1.1, 0.55, c.v[:, 1])[:, None]; sw = np.zeros((len(c.v), 40)); lf = smooth(0.08, -0.08, c.v[:, 0]); sw[:, 8] = lf * 0.4; sw[:, 15] = (1 - lf) * 0.4; sw[:, 2] = 0.6; c.w = H.weights(c.v, range(7, 28)) * (1 - k) + sw * k; p.add(c)
    def even(q):
        for _ in range(3):
            q = (np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4
        return q
    neck = [H.neck(t, 30, 0.03 + 0.02 * smooth(0.35, 0, t)) for t in np.linspace(0.06, 0.96, 12)]
    neck = [even(q) for q in neck]
    for i, q in enumerate(neck):
        k = 0.5 - 0.5 * np.cos(np.linspace(0, 2 * np.pi, 30, endpoint=False)); q[:, 1] -= k ** 3 * 0.1 * (1 - abs(i / 11 - 0.4)); 
    c = outward(grid(neck, close=True, mat=mat, slot=slot, sharp=80), (0, 1.5, -0.95)); c.w = near_segments(HORSE, c.v, pick(HORSE, "withers", "neckLow", "neckHigh", "head"), 5); p.add(c)


@part
def horse_barding_cloth(p):
    caparison(p, "linen", "field", "horse", 0.5, 0.07, 4)


@part
def horse_barding_mail(p):
    caparison(p, "mail", "metal", "none", 0.72, 0.03, 9)


@part
def horse_barding_plate(p):
    H = skin(); K = pick(HORSE, "withers", "neckLow", "neckHigh", "head")
    def plate(rows, t=0.004, w=None, centre=None, **k):
        rows = np.array(rows); c = thick(outward(grid(rows, **{**STEEL, **k}), rows.mean((0, 1)) * [0, 1, 1] if centre is None else centre), t); c.w = H.weights(c.v, range(7, 28)) if w is None else w(c.v); p.add(c)
    nw = lambda v: near_segments(HORSE, v, K, 5)
    # Crinet: overlapping lames down the crest of the neck.
    for i in range(9):
        a = 0.02 + i * 0.104; plate([H.neck(t, 17, 0.02 + 0.006 * j, (-84, 84)) for j, t in enumerate(np.linspace(a, a + 0.13, 3))], w=nw)
    # Chanfron: the face plate, with a spike and flanges round the eyes.
    rows = []
    for t in np.linspace(0, 1, 13):
        c = lerp(np.array([0, 1.86, -1.36]), np.array([0, 1.47, -1.66]), t); half = np.interp(t, [0, 0.25, 0.4, 0.7, 1], [0.075, 0.115, 0.1, 0.075, 0.07]); up = unit(np.array([0, 0.62, -0.78])); row = []
        for x in np.linspace(-1, 1, 13):
            o = np.array([x * half, c[1], c[2]]); h = H.bvh.ray_cast(Vector(o + up * 0.4), Vector(-up), 0.6); q = np.array(h[0]) if h[0] is not None else o; row.append(q + up * (0.014 + 0.008 * (1 - abs(x)) ** 2))
        rows.append(row)
    rows = np.array(rows); rows[:, :, 1:] = np.stack([np.apply_along_axis(lambda q: np.convolve(np.pad(q, 1, "edge"), [0.25, 0.5, 0.25], "valid"), 1, rows[:, :, k]) for k in (1, 2)], 2); plate(rows, w=lambda v: one(5, len(v)), centre=(0, 1.55, -1.3))
    up = unit(np.array([0, 0.62, -0.78])); sp = tube([rows[3][6], rows[3][6] + up * 0.16], [0.02, 0.001], 8, **STEEL); sp.w = one(5, len(sp.v)); ro = revolve([(0.001, 0.012), (0.03, 0.01), (0.045, 0.0)], 14, **BRASS).move(rot=frame(up)).move(rows[3][6]); ro.w = one(5, len(ro.v)); p.add(sp, ro)
    # Peytral over the chest and crupper over the hindquarters, in riveted panels.
    def shell(a0, a1, ys, mid, off, n=25):
        out = []
        for y in ys:
            row = []
            for a in np.radians(np.linspace(a0, a1, n)):
                d = np.array([np.sin(a), 0, -np.cos(a)]); c = np.array([0, y, mid]); h = H.bvh.ray_cast(Vector(c + d * 1.4), Vector(-d), 1.4); row.append(1.4 - h[3] if h[0] is not None else np.nan)
            row = np.array(row); ok = ~np.isnan(row); row = np.interp(np.arange(n), np.flatnonzero(ok), row[ok]) if ok.any() else np.full(n, 0.5)
            for _ in range(3):
                row = np.convolve(np.pad(row, 1, "edge"), [0.25, 0.5, 0.25], "valid")
            out.append(row)
        out = np.maximum.accumulate(np.array(out), 0) + off + np.linspace(0, 0.05, len(ys))[:, None]; a = np.radians(np.linspace(a0, a1, n)); return np.array([[(np.sin(t) * r, y, mid - np.cos(t) * r) for t, r in zip(a, row)] for y, row in zip(ys, out)])
    body = lambda b: (lambda v: one(b, len(v)))
    for i, (hi, lo) in enumerate(((1.30, 1.08), (1.11, 0.9), (0.93, 0.76))):
        S = shell(-88, 88, np.linspace(hi, lo, 5), -0.25, 0.03 + 0.007 * i, 33); plate(S, w=body(2), centre=(0, 1.1, -0.1)); e = tube(S[-1], 0.006, 5, **BRASS); e.w = one(2, len(e.v)); p.add(e)
        S = shell(98, 262, np.linspace(hi + 0.06, lo + 0.04, 5), 0.3, 0.03 + 0.007 * i, 33); plate(S, w=body(0), centre=(0, 1.1, 0.2)); e = tube(S[-1], 0.006, 5, **BRASS); e.w = one(0, len(e.v)); p.add(e)
    plate([H.ring(z, 25, -64, 64, 0.022) for z in np.linspace(0.3, 0.86, 7)], w=body(0)); plate([H.ring(z, 21, -50, 50, 0.022) for z in np.linspace(-0.36, -0.6, 5)], w=body(2))
    for a in np.linspace(-80, 80, 9):
        q = shell(a, a + 0.5, [1.2, 1.19], -0.25, 0.036, 3)[0][1]; c = rivet(q, unit(q * [1, 0, 1] - [0, 0, -0.25]), 0.008, **BRASS); c.w = one(2, len(c.v)); p.add(c)


# ---------------------------------------------------------------- dogs

def dog_source():
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.environ["DOG_GLB"]); o = next(x for x in bpy.data.objects if x not in before and x.type == "MESH"); v = np.array([o.matrix_world @ p.co for p in o.data.vertices]); uv = o.data.uv_layers[0].data; f = [list(p.vertices) for p in o.data.polygons]; fu = [[tuple(uv[l].uv) for l in p.loop_indices] for p in o.data.polygons]
    _, first, inv = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); return v[first], [[int(inv[i]) for i in q] for q in f], fu


@part
def dog_body(p):
    v, f, fu = dog_source(); lo, hi = v.min(0), v.max(0); long = 0 if hi[0] - lo[0] > hi[1] - lo[1] else 1; s = 0.98 / (hi[2] - lo[2]); g = np.stack([v[:, 1 - long], v[:, 2] - lo[2], v[:, long]], 1) * s; g[:, 0] = (g[:, 0] - (g[:, 0].max() + g[:, 0].min()) / 2) * 1.22  # a heavier hound than the lean source
    # The head is the tall end. Turn it to -z.
    high = g[g[:, 1] > 0.8]; flip_z = high[:, 2].mean() > (g[:, 2].min() + g[:, 2].max()) / 2
    if flip_z:
        g = g * [-1, 1, -1]
    if np.linalg.det(np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]]) if long == 0 else np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]])) < 0:
        g[:, 0] *= -1
    g[:, 2] -= (g[:, 2].min() + g[:, 2].max()) / 2 - 0.05; print("dog bounds", g.min(0).round(3), g.max(0).round(3))
    for y in np.arange(0.05, 1.0, 0.08):
        q = g[np.abs(g[:, 1] - y) < 0.02]; print("dog slice", round(y, 2), [(round(float(a), 2), round(float(b), 2)) for a, b in zip(q.min(0), q.max(0))])
    w = auto_weights(DOG, g, f); n = normals(g, f)
    if ((g - g.mean(0)) * n).sum() < 0:
        f = [q[::-1] for q in f]; fu = [q[::-1] for q in fu]
    p.add(textured(g, f, fu, w, 2)); np.savez(CACHE / "dog_mesh.npz", v=g, f=np.array([list(q[:3]) for q in f]), w=w)


@part
def dog_collar(p):
    d = np.load(CACHE / "dog_mesh.npz"); b = make_bvh(d["v"], d["f"]); a0, a1 = A3(0, 0.66, -0.2), A3(0, 0.82, -0.27); c = lerp(a0, a1, 0.42); ax = unit(a1 - a0); u = unit(np.cross(ax, [1, 0, 0])); pts = []
    for a in np.linspace(0, 2 * np.pi, 20, endpoint=False):
        k = np.array([1.0, 0, 0]) * np.sin(a) + u * np.cos(a); h = b.ray_cast(Vector(c + k * 0.4), Vector(-k), 0.4); pts.append(c + k * (min(0.4 - h[3], 0.105) if h[0] is not None else 0.08) + k * 0.007)
    pts = np.array(pts); q = tube(pts, 0.024, 6, squash=0.2, closed=True, **LEATHER); q.w = one(4, len(q.v)); p.add(q)
    for x in pts[::2]:
        s = tube([x, x + unit(x - c) * 0.045], [0.008, 0.0006], 6, **IRON); s.w = one(4, len(s.v)); p.add(s)


@part
def dog_coat(p):
    # A quilted coat for the hunt, laced under the belly.
    d = np.load(CACHE / "dog_mesh.npz"); b = make_bvh(d["v"], d["f"]); rows = []; from mathutils.kdtree import KDTree; tree = KDTree(len(d["v"])); [tree.insert(x, i) for i, x in enumerate(d["v"])]; tree.balance()
    for z in np.linspace(-0.17, 0.3, 13):
        c = np.array([0, 0.52, z]); r = []
        for a in np.radians(np.linspace(-118, 118, 27)):
            k = np.array([np.sin(a), np.cos(a), 0]); h = b.ray_cast(Vector(c + k * 0.6), Vector(-k), 0.6); r.append(0.6 - h[3] if h[0] is not None else np.nan)
        r = np.array(r); r[r > 0.2] = np.nan; ok = ~np.isnan(r); r = np.interp(np.arange(27), np.flatnonzero(ok), r[ok])
        for _ in range(4):
            r = np.convolve(np.pad(r, 1, "edge"), [0.25, 0.5, 0.25], "valid")
        rows.append([c + np.array([np.sin(a), np.cos(a), 0]) * (q + 0.014) for a, q in zip(np.radians(np.linspace(-118, 118, 27)), r)])
    c = thick(outward(grid(rows, mat="quilt", slot="field", arms="none", sharp=80), (0, 0.55, 0)), 0.008); w = np.zeros((len(c.v), 40))
    for i, x in enumerate(c.v):
        for _, j, e in tree.find_n(x, 5):
            w[i] += d["w"][j] / (e + 0.01)
    w[:, 7:28] *= 0.2; c.w = w / w.sum(1, keepdims=True); p.add(c)
