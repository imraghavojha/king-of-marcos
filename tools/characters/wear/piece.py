"""A finished garment on its way from the kit to pack.mjs: which weave of the players' material it is, its colour, and its weights on
the players' 76 bones."""
import numpy as np

import dressed as D
from kitlib import J, Part, smooth, tris_of, unit, welded

# Same order as LAYERS in src/client/characters/players/material.ts.
LAYERS = ["denim", "canvas", "jersey", "nylon", "flannel", "leather", "rubber", "webbing", "metal", "plastic", "rib", "stitch", "fleece", "skin", "eye", "hair", "glass", "print", "indigo"]
# What the army's helpers call a cloth, as the players' weave and how freely it creases. Under 0.2 a hit does not tear it.
WEAVE = {"wool": ("fleece", 0.85), "linen": ("canvas", 0.9), "leather": ("leather", 0.3), "rope": ("webbing", 0.12), "brass": ("metal", 0.0), "iron": ("metal", 0.0), "steel": ("metal", 0.0), "nylon": ("nylon", 0.75), "foam": ("nylon", 0.30), "webbing": ("webbing", 0.05), "plastic": ("plastic", 0.0), "velvet": ("fleece", 0.7), "fur": ("fleece", 0.1), "silk": ("nylon", 0.8), "leaf": ("canvas", 0.1), "bark": ("leather", 0.15), "rib": ("rib", 0.4), "canvas": ("canvas", 0.8), "jersey": ("jersey", 0.8)}
NAMED = {"gold": 0xb98a34, "metal": 0x8a8a88, "dark": 0x1d1c1e}


AT = {n: i for i, n in enumerate(D.BONES)}


def weights76(c):
    """The soldiers' weights on the players' bones. Their forearm turns in two parts and the top of their upper arm does not turn at all,
    so a sleeve shares its weight out the way their own sleeves do: see `shoulder` and the twist bones in players/base.py."""
    w = np.zeros((len(c.v), len(D.BONES))); w[:, :c.w.shape[1]] = c.w
    for S in "LR":
        a, b, h = J["upperarm" + S], J["forearm" + S], J["hand" + S]; along = lambda p, q: (c.v - p) @ (q - p) / ((q - p) @ (q - p))
        f = w[:, AT["forearm" + S]].copy(); t = np.clip((along(b, h) - 0.25) / 0.6, 0, 1); w[:, AT["twist" + S]] += f * t; w[:, AT["forearm" + S]] = f * (1 - t)
        u = w[:, AT["upperarm" + S]].copy(); k = 1 - smooth(0.05, 0.75, along(a, b)); w[:, AT["rootarm" + S]] += u * k; w[:, AT["upperarm" + S]] = u * (1 - k)
    return w


class Piece(Part):
    """`hides`: gear that comes off while this is worn. `sways`: which cloth bones wear.ts swings for it. `cover`: heights between
    which the clothes below may be left out. `sleeves`: it has some.
    `margin`: how many steps of 25 mm from an edge the clothes below stay on, if not the usual.
    `head`: inner rim of what sits on the head, which the game widens to everybody's hair or hat."""
    def __init__(self, name):
        super().__init__(name); self.hides = ["pack", "rig", "extras"]; self.sways = []; self.cover = None; self.sleeves = False; self.margin = None; self.head = None

    def pack(self):
        P, N, UV, W, L, C, F, E, T = [], [], [], [], [], [], [], [], []; base = 0
        for c in self.chunks:
            assert c.w is not None, f"{self.name}: chunk without weights"
            tri = tris_of(c.f); fn = np.cross(c.v[tri[:, 1]] - c.v[tri[:, 0]], c.v[tri[:, 2]] - c.v[tri[:, 0]]); area = np.linalg.norm(fn, axis=1); tri, fn = tri[area > 1e-12], fn[area > 1e-12]; u = unit(fn); _, inv = welded(c); corners = {}
            for t, q in enumerate(tri):
                for k in range(3):
                    corners.setdefault(inv[q[k]], []).append((t, k))
            limit = np.cos(np.radians(c.sharp)); cn = np.zeros((len(tri), 3, 3))
            for lst in corners.values():
                ts = np.array([t for t, _ in lst]); acc = unit(((u[ts] @ u[ts].T) > limit) @ fn[ts])
                for (t, k), nn in zip(lst, acc):
                    cn[t, k] = nn
            weave, fold = WEAVE[c.mat]; colour = NAMED[c.slot] if isinstance(c.slot, str) else c.slot; rgb = np.array([colour >> 16 & 255, colour >> 8 & 255, colour & 255], float); shade = getattr(c, "shade", None); w = weights76(c); seen, idx = {}, np.zeros_like(tri)
            for t, q in enumerate(tri):
                for k in range(3):
                    key = (q[k], *np.round(cn[t, k], 2))
                    if key not in seen:
                        i = q[k]; seen[key] = len(seen); P.append(c.v[i]); N.append(cn[t, k]); UV.append(c.uv[i]); W.append(w[i]); E.append(c.wear[i]); L.append(LAYERS.index(weave)); F.append(fold); C.append(rgb if shade is None else np.clip(rgb * shade[i], 0, 255))
                    idx[t, k] = seen[key]
            T.append(idx + base); base += len(seen)
        W = np.array(W); order = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, order, 1); w4 /= w4.sum(1, keepdims=True)
        return dict(p=np.array(P, np.float32), n=np.array(N, np.float32), uv=np.array(UV, np.float32), joints=order.astype(np.uint8), weights=w4.astype(np.float32), layer=np.array(L, np.uint8), color=np.round(np.array(C)).astype(np.uint8), wear=np.array(E, np.float32), fold=np.array(F, np.float32), tri=np.concatenate(T).astype(np.uint32).reshape(-1))
