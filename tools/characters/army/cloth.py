"""Cloth that is hung on a man who stands with his arms down, and only then carried back to the rest pose.

The rest pose spreads the arms. Cloth modelled over it juts out over the shoulders as soon as the arms come down, which is how
every soldier stands. So capes, hoods and cloaks fall on a standing body here, get their weights there, and `unbend` finds the
rest position from which the skinning in the game brings them back to exactly that fall.
"""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

import posing
from kitlib import *
from kitlib import _bf, _object, _tights

STANDING = "rest+free:loose"
_top = np.argsort(-WEIGHTS, 1)[:, :4]
_topw = np.take_along_axis(WEIGHTS, _top, 1); _topw = _topw / _topw.sum(1, keepdims=True)
_stood = {}


def bend(v, w, pose=STANDING):
    p = posing.pose(pose); P, G = p.positions(), p.G; out = np.zeros_like(v, dtype=float)
    for b in np.flatnonzero(w.max(0) > 0):
        out += w[:, b, None] * ((v - posing.REST[b]) @ G[b].T + P[b])
    return out


def four(w):
    """The four strongest bones, as Part.save keeps them, so that unbend answers for what is really drawn."""
    o = np.argsort(-w, 1)[:, 4:]; w = w.copy(); np.put_along_axis(w, o, 0, 1); return w / w.sum(1, keepdims=True)


def unbend(v, w, pose=STANDING):
    p = posing.pose(pose); P, G = p.positions(), p.G; M = np.einsum("vb,bij->vij", w, G); t = w @ (P - np.einsum("bij,bj->bi", G, posing.REST)); return np.linalg.solve(M, (v - t)[:, :, None])[:, :, 0]


def body(pose=STANDING):
    """The skin and the tights helper of the standing man: points, faces of the skin."""
    if pose not in _stood:
        _stood[pose] = posing.bend(REF, _top, _topw, pose)
    return _stood[pose]


def padded(lift, pose=STANDING, low=0.4):
    """Trunk, arms and thighs of the standing man thickened by what he wears below. lift is a number or f(rest points)."""
    v = body(pose); f = _tights[(REF[_tights][:, :, 1] > low).all(1)]; n = normals(v, tris_of(f)); return v + n * (np.asarray(lift(REF) if callable(lift) else np.full(len(v), lift))[:, None]), f


def weights_at(v, only=None, pose=STANDING, k=8, soft=0.004):
    """Weights of the nearest points of the standing man."""
    use = np.unique(_tights[_tights >= 0]); B = body(pose)
    if only is not None:
        use = use[WEIGHTS[use][:, [INDEX[b] for b in only]].sum(1) > 0.6]
    tree = KDTree(len(use))
    for i, u in enumerate(use):
        tree.insert(B[u], i)
    tree.balance(); out = np.zeros((len(v), len(NAMES)))
    for i, p in enumerate(v):
        for _, j, d in tree.find_n(p, k):
            out[i] += WEIGHTS[use[j]] / (d + soft)
    if only is not None:
        keep = np.zeros(len(NAMES)); keep[[INDEX[b] for b in only]] = 1; out *= keep
    return out / out.sum(1, keepdims=True)


def neighbours(n, faces):
    a = np.array([(q[i], q[(i + 1) % len(q)]) for q in faces for i in range(len(q))]); a = np.unique(np.sort(np.concatenate([a, a[:, ::-1]]), 1), axis=0); a = a[a[:, 0] != a[:, 1]]; return np.concatenate([a[:, 0], a[:, 1]]), np.concatenate([a[:, 1], a[:, 0]])


def even(x, faces, rounds=4, amount=0.5, pin=None):
    """Averages anything given per vertex over its neighbours: weights, lifts, points."""
    x = np.asarray(x, float); i, j = neighbours(len(x), faces); c = np.maximum(np.bincount(i, minlength=len(x)), 1); one = x.ndim == 1; x = x[:, None] if one else x.copy(); a = amount * (1 if pin is None else (1 - np.asarray(pin))[:, None])
    for _ in range(rounds):
        m = np.stack([np.bincount(i, x[j, k], len(x)) for k in range(x.shape[1])], 1) / c[:, None]; x = x + (m - x) * a
    return x[:, 0] if one else x


def fall(v, faces, solids, pin=None, frames=60, mass=0.4, stiff=12, bend_=1.5, spare=0.0, gap=0.006, apart=0.006, damp=2.0, quality=8, friction=15, gravity=1.0, shear=None, goal=None):
    """A real fall: gravity, friction on every solid, and the cloth does not pass through itself. `goal` moves pinned points there."""
    s = bpy.context.scene; s.gravity = (0, -9.81 * gravity, 0); s.frame_set(1); obs = []
    for q, qf in solids:
        ob = _object("solid", q, qf); ob.modifiers.new("c", "COLLISION"); ob.collision.thickness_outer = 0.004; ob.collision.cloth_friction = friction; ob.collision.damping = 0.6; obs.append(ob)
    ob = _object("cloth", v, faces); obs.append(ob)
    if pin is not None:
        g = ob.vertex_groups.new(name="pin")
        for i in np.flatnonzero(np.asarray(pin) > 0.001):
            g.add([int(i)], float(pin[i]), "REPLACE")
    if goal is not None:
        ob.shape_key_add(name="Basis"); k = ob.shape_key_add(name="to")
        for i, q in enumerate(goal):
            k.data[i].co = q
        k.value = 0; k.keyframe_insert("value", frame=1); k.value = 1; k.keyframe_insert("value", frame=max(2, frames // 2))
    m = ob.modifiers.new("cloth", "CLOTH"); st, cs = m.settings, m.collision_settings
    st.quality = quality; st.mass = mass; st.tension_stiffness = stiff; st.compression_stiffness = stiff; st.shear_stiffness = stiff * 0.4 if shear is None else shear; st.bending_stiffness = bend_; st.air_damping = damp; st.tension_damping = st.compression_damping = 8; st.shrink_min = -spare
    if pin is not None:
        st.vertex_group_mass = "pin"; st.pin_stiffness = 5
    cs.collision_quality = 3; cs.distance_min = gap; cs.use_self_collision = apart > 0; cs.self_distance_min = max(apart, 0.001); cs.self_friction = 5
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for fr in range(1, frames + 1):
        s.frame_set(fr)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); out = np.array([q.co for q in em.vertices]); ev.to_mesh_clear()
    for o in obs:
        bpy.data.objects.remove(o)
    assert np.isfinite(out).all(), "the cloth flew apart"
    return out


def clear(v, faces, solids, gap, rounds=3, reach=0.12):
    """Lifts whatever ended up inside a solid, or nearer than `gap`, and evens the step this makes."""
    trees = [make_bvh(q, f) for q, f in solids]
    for _ in range(rounds):
        add = np.zeros_like(v)
        for tree in trees:
            for i, p in enumerate(v):
                h, n, _, d = tree.find_nearest(Vector(p))
                if h is not None and d < reach:
                    n = np.array(n); s = (p - np.array(h)) @ n; g = gap if np.isscalar(gap) else gap[i]
                    if s < g and np.linalg.norm(p - np.array(h) - n * s) < 0.03:
                        a = n * (g - s); add[i] = a if np.linalg.norm(a) > np.linalg.norm(add[i]) else add[i]
        if np.abs(add).max() < 1e-4:
            break
        v = v + np.maximum(np.abs(add), np.abs(even(add, faces, 2, 0.5))) * np.sign(np.where(add == 0, even(add, faces, 2, 0.5), add))
    return v


def hem(ch, t=0.005, wide=0.03, roll=0.002, ridge=0.012, only=None):
    """The open edges of a sheet turned in: a rim as thick as two layers, a strip of the inside, and the bulge the turned layer makes
    on the outside. A whole second layer costs twice the triangles and nobody sees it. only(points) picks the edges."""
    n = weld_normals(ch); first, inv = welded(ch); edges = boundary(ch)
    if only is not None:
        edges = [e for e in edges if only(ch.v[list(e)]).all()]
    rim = np.unique([i for e in edges for i in e]); tree = KDTree(len(rim))
    for k, i in enumerate(rim):
        tree.insert(ch.v[i], k)
    tree.balance(); d = np.array([tree.find(p)[2] for p in ch.v]); near = d < wide
    v = ch.v + n * (roll * smooth(wide * 1.1, wide * 0.6, d) + roll * 0.8 * np.exp(-((d - 0.002) / (ridge * 0.5)) ** 2))[:, None]; k = len(v); at = np.full(k, -1); inner = [q for q in ch.f if near[q].all()]; use = np.unique([i for q in inner for i in q]) if inner else np.array([], int); at[use] = k + np.arange(len(use))
    back = v[use] - n[use] * (t * smooth(wide, wide * 0.7, d[use]).clip(0.45))[:, None]; V = [v, back]; UV = [ch.uv, ch.uv[use]]; wear = np.maximum(ch.wear, smooth(0.006, 0.0, d)); WR = [wear, np.zeros(len(use))]; W = [ch.w, ch.w[use]] if ch.w is not None else None; F = list(ch.f) + [[int(at[i]) for i in q[::-1]] for q in inner]; m = k + len(use); rv, ru, rw = [], [], []
    for a, b in edges:
        if at[a] < 0 or at[b] < 0:
            continue
        i = m + len(rv); q = [v[a], v[b], back[at[b] - k], back[at[a] - k]]; rv += q; ru += [ch.uv[a], ch.uv[b], ch.uv[b] + [0, t], ch.uv[a] + [0, t]]; F.append([i + 1, i, i + 3, i + 2])
        if W is not None:
            rw += [ch.w[a], ch.w[b], ch.w[b], ch.w[a]]
    V.append(np.array(rv).reshape(-1, 3)); UV.append(np.array(ru).reshape(-1, 2)); WR.append(np.ones(len(rv)))
    if W is not None:
        W.append(np.array(rw).reshape(-1, len(NAMES)))
    return Chunk(np.concatenate(V), F, np.concatenate(UV), ch.mat, ch.slot, ch.arms, None if W is None else np.concatenate(W), ch.sharp, np.concatenate(WR))


def closed(rows, **k):
    """A grid closed round the body, given as (rows, cols, 3), as a welded mesh for simulating and a chunk with a texture seam for drawing.
    Returns points, faces, and a function that dresses new points up as a chunk."""
    P = np.asarray(rows, float); r, c = P.shape[:2]; f = [[i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j] for i in range(r - 1) for j in range(c)]; du = np.concatenate([np.zeros((r, 1)), np.cumsum(np.linalg.norm(np.diff(np.concatenate([P, P[:, :1]], 1), axis=1), axis=2), 1)], 1); dv = np.concatenate([np.zeros((1, c)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)], 0).mean(1); keep = np.ones(len(f), bool)
    def dress(v, w=None, cut=None):
        q = v.reshape(r, c, 3); q = np.concatenate([q, q[:, :1]], 1); uv = np.stack([du - du[:, -1:] / 2, np.broadcast_to(dv[:, None], du.shape)], 2); g = c + 1; ff = [[i * g + j, i * g + j + 1, (i + 1) * g + j + 1, (i + 1) * g + j] for i in range(r - 1) for j in range(c)]
        ff = [x for n_, x in enumerate(ff) if cut is None or not cut[n_]]; ww = None if w is None else np.concatenate([w.reshape(r, c, -1), w.reshape(r, c, -1)[:, :1]], 1).reshape(r * g, -1); return Chunk(q.reshape(-1, 3), ff, uv.reshape(-1, 2), w=ww, sharp=80, **k)
    return P.reshape(-1, 3), f, dress


def trim(faces, field, *data):
    """Cuts a mesh along the line where `field` (one number per vertex) is 0 and keeps the side below it. A piece picked vertex by
    vertex ends in teeth; a cut through the faces is as smooth as the field. Everything in `data` is interpolated on the cut."""
    s = np.asarray(field, float); s = np.where(np.abs(s) < 1e-9, -1e-9, s); new, cut, out = {}, [], []
    def cross(a, b):
        k = (min(a, b), max(a, b))
        if k not in new:
            new[k] = len(s) + len(cut); cut.append((k[0], k[1], s[k[0]] / (s[k[0]] - s[k[1]])))
        return new[k]
    for q in faces:
        inside = [s[i] < 0 for i in q]
        if all(inside):
            out.append(list(map(int, q))); continue
        if not any(inside):
            continue
        r = []
        for i, a in enumerate(q):
            b = q[(i + 1) % len(q)]
            if s[a] < 0:
                r.append(int(a))
            if (s[a] < 0) != (s[b] < 0):
                r.append(cross(int(a), int(b)))
        if len(r) > 2:
            out.append(r)
    a, b, t = (np.array([c[k] for c in cut]) for k in range(3)); a, b = a.astype(int), b.astype(int); full = [np.concatenate([d, d[a] + (d[b] - d[a]) * (t if d.ndim == 1 else t[:, None])]) for d in data]
    use = np.unique([i for q in out for i in q]); back = np.full(len(full[0]), -1); back[use] = np.arange(len(use)); return [[int(back[i]) for i in q] for q in out], *[d[use] for d in full]


def unfold(v, faces, pin, rounds=24, sharp=0.35):
    """Where the cloth fell over itself in a tuck, one sees its inside as a dark slit. Only the faces that lean far away from the cloth
    around them are smoothed, together with their neighbours."""
    F = np.array([q[:3] for q in faces])
    for _ in range(rounds):
        fn = unit(np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]])); n = np.zeros_like(v)
        for q in (0, 1, 2):
            np.add.at(n, F[:, q], fn)
        n = unit(even(n, faces, 12, 0.7)); bad = (fn * n[F[:, 0]]).sum(1) < sharp
        if not bad.any():
            break
        m = np.zeros(len(v)); m[np.unique([i for k in np.flatnonzero(bad) for i in faces[k]])] = 1; m = np.maximum(m, (even(m, faces, 2, 0.6) > 0.05) * 0.7); v = even(v, faces, 3, 0.5, np.maximum(1 - m, pin))
    return v


def rims(v, faces, pick=lambda p: np.ones(len(p), bool)):
    """The open edges of a welded mesh as ordered closed loops of vertices, longest first."""
    seen = {}
    for q in faces:
        for a, b in zip(q, q[1:] + q[:1]):
            seen.setdefault((min(a, b), max(a, b)), []).append((a, b))
    nxt = {e[0][0]: e[0][1] for e in seen.values() if len(e) == 1}; ok = pick(v); loops = []
    while nxt:
        a, b = nxt.popitem(); loop = [a]
        while b in nxt:
            loop.append(b); b = nxt.pop(b)
        if ok[loop].all():
            loops.append(loop)
    return sorted(loops, key=len, reverse=True)


def flat(v, faces, small=0.003, deep=0.009, pin=None, where=1.0, times=3):
    """Pulls narrow deep pits flat, the navels a solver leaves where cloth was pinched. Broad folds stay."""
    for _ in range(times):
        broad = even(v, faces, 24, 0.6, pin=pin); d = np.abs(((v - broad) * normals(broad, faces)).sum(1)) if where is None else -((v - broad) * normals(broad, faces)).sum(1); pit = even(smooth(small, deep, d) * (1.0 if where is None else where), faces, 5, 0.6); v = v + (broad - v) * np.clip(pit * 2.5, 0, 1)[:, None]
    return v
