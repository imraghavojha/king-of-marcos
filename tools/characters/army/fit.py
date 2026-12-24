"""Do clothes stay whole, and stay outside of what is worn below, when a man moves?
blender -b --factory-startup --python fit.py -- outer[,outer] inner[+inner...] [pose ...]
For every pose, over all vertices of the inner parts that the outer one covers at rest:
  out     share that has come through the outer part, in percent, and the deepest one in centimetres
  bare    share that is not covered any more
  spike   edges of the outer part longer than 3 cm and stretched to more than 2.2 times their length
`body` as an inner part is the skin of the reference man."""
import os
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib as K  # noqa: E402
import posing  # noqa: E402

POSES = ["rest", "walk@0", "walk@0.25", "walk@0.5", "walk@0.75", "run@0.1", "run@0.35", "run@0.6", "run@0.85", "walk@0.25+pole:slope", "walk@0.7+shield:guard", "run@0.35+spear:over", "stand_pole_a@0.4", "stand_free_a@0.1", "stand_free_b@0.1", "stand_aim_b@0.4", "stand_bow_d@0.1", "stand_onehand_d@0.5", "stand_great_b@0.4", "slash@0.4", "slash@0.7", "poleChop@0.3", "poleChop@0.7", "crouch@0.2", "life_pray@0.3"]
args = sys.argv[sys.argv.index("--") + 1:]
outer, inner = args[0].split(","), args[1].split("+"); poses = args[2:] or POSES


def load(name):
    if name == "body":
        v = K.REF; f = K.tris_of(K.body_faces()); o = np.argsort(-K.WEIGHTS, 1)[:, :4]; w = np.take_along_axis(K.WEIGHTS, o, 1); return dict(p=v, n=K.normals(v, f), tri=f, bi=o, bw=w / w.sum(1, keepdims=True))
    d = np.load(K.OUT / f"{name}.npz"); return {k: d[k] for k in ("p", "n", "tri", "bi", "bw")}


def layer_(name, inn):
    o = load(name); first = np.unique(np.round(inn["p"], 4), axis=0, return_index=True)[1]
    if len(first) > 4000:
        first = np.sort(first)[:: len(first) // 4000 + 1]
    q = {k: inn[k][first] for k in ("p", "n", "bi", "bw")}
    def cast(P, N, tree, far):
        out = np.full(len(P), np.inf)
        for i in range(len(P)):
            h = tree.ray_cast(Vector(P[i] + N[i] * 0.0005), Vector(N[i]), far)
            if h[0] is not None:
                out[i] = h[3]
        return out
    tree = K.make_bvh(o["p"], o["tri"]); over = cast(q["p"], q["n"], tree, 0.09) < 0.09; q = {k: v[over] for k, v in q.items()}
    if not over.any():
        return
    e = np.concatenate([o["tri"][:, [0, 1]], o["tri"][:, [1, 2]], o["tri"][:, [2, 0]]]); l0 = np.linalg.norm(o["p"][e[:, 0]] - o["p"][e[:, 1]], axis=1); total = []
    for name_ in poses:
        P, N = posing.bend(q["p"], q["bi"], q["bw"], name_, q["n"]); O = posing.bend(o["p"], o["bi"], o["bw"], name_); tree = K.make_bvh(O, o["tri"]); up = cast(P, N, tree, 0.14); down = cast(P, -N, tree, 0.05); l = np.linalg.norm(O[e[:, 0]] - O[e[:, 1]], axis=1)
        through = np.isinf(up) & np.isfinite(down); bare = np.isinf(up) & np.isinf(down); spike = int(((l > 0.03) & (l > 2.2 * l0)).sum()); total.append((through.mean() * 100, bare.mean() * 100, spike)); far = down[through].max() * 100 if through.any() else 0; at = P[through][down[through].argmax()] if through.any() else None
        print(f"  {name_:24s} out {through.mean() * 100:5.1f}% {far:4.1f} cm {'' if at is None else np.round(q['p'][through][down[through].argmax()], 2)}  bare {bare.mean() * 100:5.1f}%  spike {spike}")
    t = np.array(total); print(f"FIT {name} over {args[1]}: out mean {t[:, 0].mean():.2f}% worst {t[:, 0].max():.1f}%, bare mean {t[:, 1].mean():.2f}% worst {t[:, 1].max():.1f}%, spikes {int(t[:, 2].sum())}")


parts = [load(n) for n in inner]; inn = {k: np.concatenate([p[k] for p in parts]) for k in ("p", "n", "bi", "bw")}
for name in outer:
    layer_(name, inn)
