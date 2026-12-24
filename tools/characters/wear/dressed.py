"""The army's sewing kit, on a body that already has the players' own clothes on.

What a player puts on goes over a jacket. So before anything is cut, the body under all helpers of kitlib is padded out to the
outermost of the four: `lift` is the way from the skin to the cloth of whoever wears most there. Every offset in kit.py then counts
from the clothes, not from the skin. Only cloth between knees and neck is read. No head, no face, no hair.
"""
import gzip
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/characters/army"))

import numpy as np  # noqa: E402

import kitlib as K  # noqa: E402

PEOPLE = ("raghav", "aadin", "dhruv", "mohit")
AT = ROOT / "assets/built/characters/players"
BONES = json.loads((AT / "motion.json").read_text())["names"]
assert BONES[:40] == list(K.NAMES[:40]), "the players' first forty bones are no longer the army's"


def cloth(who, groups=("body",), level=1, low=0.55, high=1.53, without=("hood",)):
    """Clothes of one person at rest: points and triangles. A hood that hangs down the back is left out: it lies over a collar."""
    info = json.loads((AT / f"{who}.json").read_text()); blob = gzip.decompress((AT / f"{who}.bin.gz").read_bytes()); k = next(k for k in info["kinds"] if k["name"] == "cloth"); n = k["vertices"]
    v = np.frombuffer(blob, "<f4", n * 3, k["position"]).reshape(-1, 3); j = np.frombuffer(blob, "u1", n * 4, k["skinIndex"]).reshape(-1, 4)[:, 0]; tri = np.concatenate([np.frombuffer(blob, "<u4", k["levels"][info["groups"].index(g)][level][1], k["levels"][info["groups"].index(g)][level][0]).reshape(-1, 3) for g in groups if g in info["groups"]])
    ok = (v[:, 1] > low) & (v[:, 1] < high) & ~np.isin(j, [BONES.index(b) for b in without]); return v.astype(float), tri[ok[tri].all(1)]


def _lift():
    """Metres from the skin to the outermost cloth, along the normal, for every point of the body below the neck."""
    v = K.REF; use = np.zeros(len(v), bool); use[np.unique(K._bf[K._bf >= 0])] = True; use[np.unique(K._tights[K._tights >= 0])] = True; out = np.zeros(len(v)); n = np.zeros_like(v)
    for f in (K._bf, K._tights):
        q = K.normals(v, f); at = np.unique(f[f >= 0]); n[at] = q[at]
    where = np.flatnonzero(use & (v[:, 1] > 0.5) & (v[:, 1] < 1.52) & (K.WEIGHTS[:, K.INDEX["head"]] < 0.2)); hands = [K.INDEX[b + s] for s in "LR" for b in ("hand", "fingA", "fingB", "thumb")]; where = where[K.WEIGHTS[where][:, hands].sum(1) < 0.4]
    for who in PEOPLE:
        p, t = cloth(who); tree = K.BVHTree.FromPolygons([tuple(q) for q in p], [tuple(map(int, q)) for q in t])
        for i in where:
            if v[i, 1] < 0.86 and n[i, 0] * v[i, 0] < 0:
                continue  # between the legs the ray would meet the other leg
            # From outside in, so that a pocket or a fold counts and the lining does not.
            o = v[i] + n[i] * 0.085; h = tree.ray_cast(K.Vector(o), K.Vector(-n[i]), 0.085)
            if h[0] is not None:
                out[i] = max(out[i], 0.085 - h[3])
    return out, n


def _put_on():
    lift, n = _lift(); f = [[int(i) for i in q if i >= 0] for q in np.concatenate([K._bf, K._tights])]
    import cloth as C
    # The highest point rules its neighbourhood, then the steps are evened out. Under the arm there is no room for more than a jacket.
    i, j = C.neighbours(len(lift), f); top = lift.copy(); np.maximum.at(top, i, lift[j]); top = np.maximum(lift, C.even(top, f, 6, 0.6)); v = K.REF; top = np.minimum(top, np.interp(v[:, 1], [0.6, 0.86, 0.95], [0.035, 0.045, 0.075]))
    K.REF[:] = v + n * top[:, None]; K._bvhs.clear(); K._env = None; K.BODY_BVH = K.make_bvh(K.REF, K._bf); C._stood.clear(); return top


LIFT = _put_on()
