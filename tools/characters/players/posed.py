"""Folds that belong to a pose. A garment is simulated a second time while the body moves from its rest pose into a bent one, and the
result is carried back to the rest pose. The game blends towards it as elbows and knees bend. Runs inside Blender."""
import hashlib
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(Path(__file__).resolve().parents[1] / "army")]
import base as B  # noqa: E402
import kitlib as K  # noqa: E402
import motion as M  # noqa: E402

# Both hands on a rifle in front of the chest.
HOLD = {**M.STAND, "hips": (0, 4, 0), "spine": (0, 6, 0), "lf": (-0.13, 0.0, 6, 0, 0), "rf": (0.13, 0.0, -6, 0, 0), "rp": (0.10, -0.12, -0.26), "rd": (-0.1, 0.9, -0.35), "lp": (-0.03, -0.12, -0.44), "ld": (0.5, 0.3, -0.8), "re": (0.75, -0.75, 0.2), "le": (-0.75, -0.8, 0.1)}
# Deep in the knees, as in the middle of a stride or behind cover.
BENT = {**M.STAND, "root": (0, -0.34, 0.10), "hips": (0, 16, 0), "lf": (-0.13, 0.02, 4, 0, 0), "rf": (0.13, 0.02, -4, 0, 0)}
STEPS, MOVE, REST = 7, 26, 12


def matrices(pose):
    P, G = pose.positions(), pose.G; out = np.zeros((len(G), 4, 4)); out[:, :3, :3] = G; out[:, :3, 3] = P - np.einsum("nij,nj->ni", G, M.REST); out[:, 3, 3] = 1; return out


def around(R, axis):
    """Angle of the turn about an axis contained in a rotation."""
    q = M.quat(R); return 2 * np.arctan2(q[:3] @ axis, q[3])


def full(m, G):
    """Matrices for our own bones as well: forearm twist and the top of the upper arm, moved as the game moves them."""
    out = np.repeat(np.eye(4)[None], len(B.NAMES), 0); out[: len(m)] = m
    for i in range(len(m), len(B.NAMES)):
        out[i] = out[B.PARENT[i]]
    I = B.INDEX
    for S in "LR":
        fore, up = M.unit(B.J["hand" + S] - B.J["forearm" + S]), M.unit(B.J["forearm" + S] - B.J["upperarm" + S]); g = G[I["forearm" + S]]; T = g @ M.axis_angle(fore, np.degrees(around(g.T @ G[I["hand" + S]], fore)) * 0.75); c = G[I["clav" + S]]; rel = c.T @ G[I["upperarm" + S]]; R = c @ rel @ M.axis_angle(up, -np.degrees(around(rel, up)))
        for bone, rot in (("twist" + S, T), ("rootarm" + S, R)):
            j = B.J[bone]; at = (out[B.PARENT[I[bone]]] @ np.append(j, 1))[:3]; out[I[bone], :3, :3] = rot; out[I[bone], :3, 3] = at - rot @ j
    return out


def path(target):
    """The way from the rest pose to the target, as skinning matrices."""
    a, b = M.Pose(), M.build(target); A, C = a.local(), b.local(); out = []
    for t in np.linspace(0, 1, STEPS):
        t = t * t * (3 - 2 * t); L = np.array([M.mat(M.slerp(M.quat(A[i]), M.quat(C[i]), t)) for i in range(M.NB)]); p = M.Pose.from_local(L, a.root + (b.root - a.root) * t); out.append(full(matrices(p), p.G))
    return out


def skin(v, w, m, back=False):
    S = np.einsum("vb,bij->vij", w[:, : len(m)], m); S = np.linalg.inv(S) if back else S; return np.einsum("vij,vj->vi", S[:, :3, :3], v) + S[:, :3, 3]


def _keyed(name, faces, shapes):
    ob = K._object(name, shapes[0], faces); ob.shape_key_add(name="Basis", from_mix=False); bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for i, s in enumerate(shapes[1:], 1):
        k = ob.shape_key_add(name=f"k{i}", from_mix=False); k.data.foreach_set("co", np.asarray(s, "f4").ravel()); k.slider_max = 1
        for j in (i - 1, i, i + 1):
            if j < len(shapes):
                k.value = 1.0 if j == i else 0.0; k.keyframe_insert("value", frame=1 + round(j * MOVE / (STEPS - 1)))
    return ob


# Cheek on the stock, elbows out: the pose that opens the shoulder most.
AIM = {**HOLD, "spine": (-14, 4, 0), "rp": (0.09, 0.07, -0.28), "rd": (-0.05, 0.93, -0.38), "lp": (0.0, 0.09, -0.52), "ld": (0.6, 0.2, -0.8), "re": (0.95, -0.35, 0.2), "le": (-0.55, -0.85, 0.05)}


def folds(v, faces, w, target, pin, grow=0.06, stiff=7, bend=0.4, mass=0.3, limit=0.045):
    """Offsets from the rest garment to its folds in the pose, in the rest frame, with the change of normals."""
    from cloth import twist, widen
    w = twist(v, widen(w)); h = hashlib.sha1(np.round(v, 6).tobytes()); h.update(repr((len(faces), sorted(target.items()), grow, stiff, bend, mass, limit, STEPS, MOVE, REST, 5)).encode()); h.update(np.round(pin, 5).tobytes()); at = B.WORK / "cloth" / f"p{h.hexdigest()[:20]}.npy"
    if at.exists():
        d = np.load(at)
    else:
        ways = path(target); s = bpy.context.scene; s.gravity = (0, -9.81, 0); body = K.body_faces(); solid = _keyed("body", body, [skin(K.REF, B.WEIGHTS, m) for m in ways]); solid.modifiers.new("c", "COLLISION"); solid.collision.thickness_outer = 0.003; solid.collision.cloth_friction = 14
        ob = _keyed("cloth", faces, [skin(v, w, m) for m in ways]); m = ob.modifiers.new("cloth", "CLOTH"); st, cs = m.settings, m.collision_settings; st.quality = 7; st.mass = mass; st.tension_stiffness = st.compression_stiffness = stiff; st.shear_stiffness = stiff * 0.5; st.bending_stiffness = bend; st.air_damping = 2; st.shrink_min = -grow; g = ob.vertex_groups.new(name="pin"); [g.add([int(i)], float(pin[i]), "REPLACE") for i in np.flatnonzero(pin > 0.001)]; st.vertex_group_mass = "pin"; st.pin_stiffness = 1.0; cs.distance_min = 0.005; cs.collision_quality = 3; cs.use_self_collision = False; m.point_cache.frame_start, m.point_cache.frame_end = 1, MOVE + REST
        for f in range(1, MOVE + REST + 1):
            s.frame_set(f)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); out = np.array([p.co for p in em.vertices]); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.objects.remove(solid); rest = skin(out, w, ways[-1], back=True); d = rest - v; bad = ~np.isfinite(d).all(1); d[bad] = 0
        r = np.linalg.norm(d, axis=1); d = d * (np.minimum(r, limit) / np.maximum(r, 1e-6))[:, None]; at.parent.mkdir(parents=True, exist_ok=True); np.save(at, d)
    d = K.relax(d, faces, 1, 0.35); return d, K.normals(v + d, faces) - K.normals(v, faces)
