"""16 ordinary heads and 10 commanders, each with fitted eyes, teeth, lashes, brows and hair, and six expressions.

python3 heads.py <mpfb data folder> <system assets folder> <cache folder>
"""
import numpy as np

import human as H
from skeleton import INDEX

A = {"young": 0.5}
years = lambda y: 0.5 + max(0, y - 25) / 130

# race is (caucasian, african, asian). Amounts follow MakeHuman's sliders, 0 to 1.
HEADS = [
    dict(name="young_lean", age=22, muscle=0.5, weight=0.4, race=(1, 0, 0), d={"head-oval": 0.5, "nose-scale-vert-incr": 0.3, "eye-scale-incr": 0.2, "chin-width-decr": 0.3, "mouth-scale-horiz-decr": 0.2, "ear-wing-incr": 0.5}),
    dict(name="young_jaw", age=28, muscle=0.75, weight=0.55, race=(1, 0, 0), d={"head-square": 0.6, "chin-bones-incr": 0.5, "nose-width2-incr": 0.4, "nose-hump-incr": 0.35, "forehead-scale-vert-decr": 0.4, "eye-trans-in": 0.2}),
    dict(name="mid_broad", age=39, muscle=0.6, weight=0.7, race=(1, 0.15, 0), d={"head-round": 0.5, "nose-width3-incr": 0.6, "nose-volume-incr": 0.5, "cheek-volume-incr": 0.4, "eye-bag-incr": 0.4, "mouth-lowerlip-volume-incr": 0.4, "neck-double-incr": 0.3}),
    dict(name="mid_gaunt", age=43, muscle=0.45, weight=0.25, race=(1, 0, 0), d={"head-rectangular": 0.5, "cheek-volume-decr": 0.7, "cheek-bones-incr": 0.6, "nose-scale-depth-incr": 0.4, "nose-hump-incr": 0.5, "eye-bag-incr": 0.5, "mouth-upperlip-volume-decr": 0.5, "chin-prominent-incr": 0.3}),
    dict(name="old_gaunt", age=67, muscle=0.4, weight=0.3, race=(1, 0, 0), d={"cheek-volume-decr": 0.5, "nose-scale-vert-incr": 0.5, "nose-point-down": 0.5, "ear-scale-incr": 0.5, "eye-eyefold-down": 0.3, "mouth-trans-backward": 0.3}),
    dict(name="old_heavy", age=59, muscle=0.6, weight=0.75, race=(1, 0, 0.05), d={"head-square": 0.4, "neck-double-incr": 0.5, "nose-volume-incr": 0.6, "nose-width3-incr": 0.4, "eye-bag-incr": 0.6, "forehead-temple-incr": 0.3}),
    dict(name="levant_young", age=25, muscle=0.6, weight=0.45, race=(0.8, 0.12, 0.08), d={"nose-hump-incr": 0.6, "nose-point-down": 0.3, "nose-scale-depth-incr": 0.35, "eye-scale-incr": 0.3, "head-oval": 0.4, "mouth-lowerlip-volume-incr": 0.35, "chin-cleft-incr": 0.3}),
    dict(name="levant_mid", age=42, muscle=0.6, weight=0.6, race=(0.75, 0.2, 0.05), d={"nose-hump-incr": 0.7, "nose-width2-incr": 0.4, "nose-scale-vert-incr": 0.4, "eye-eyefold-angle-down": 0.4, "head-rectangular": 0.4, "eye-bag-incr": 0.4, "cheek-bones-incr": 0.3}),
    dict(name="african_young", age=24, muscle=0.65, weight=0.45, race=(0, 1, 0), d={"head-oval": 0.4, "cheek-bones-incr": 0.4, "chin-width-decr": 0.2}),
    dict(name="african_mid", age=41, muscle=0.7, weight=0.6, race=(0.1, 0.9, 0), d={"head-square": 0.4, "chin-bones-incr": 0.4, "eye-bag-incr": 0.3, "nose-volume-incr": 0.2}),
    dict(name="african_old", age=63, muscle=0.5, weight=0.4, race=(0.15, 0.85, 0), d={"cheek-volume-decr": 0.5, "head-rectangular": 0.3, "eye-bag-incr": 0.4, "ear-scale-incr": 0.3}),
    dict(name="steppe_mid", age=36, muscle=0.6, weight=0.55, race=(0.25, 0, 0.75), d={"cheek-bones-incr": 0.5, "head-round": 0.3, "nose-width1-incr": 0.2, "eye-eyefold-convex": 0.2}),
    dict(name="boy", age=19, muscle=0.35, weight=0.4, race=(1, 0, 0), d={"head-round": 0.4, "eye-scale-incr": 0.4, "chin-height-decr": 0.4, "nose-point-up": 0.4, "ear-wing-incr": 0.7, "nose-scale-vert-decr": 0.2}),
    dict(name="woman_young", male=0.0, age=27, muscle=0.5, weight=0.45, race=(0.85, 0.1, 0.05), d={"chin-width-decr": 0.2, "nose-hump-incr": 0.3, "head-oval": 0.3}),
    dict(name="woman_mid", male=0.05, age=44, muscle=0.55, weight=0.55, race=(0.7, 0.25, 0.05), d={"head-square": 0.3, "nose-width2-incr": 0.3, "eye-bag-incr": 0.3, "mouth-laugh-lines-in": 0.3}),
    dict(name="woman_old", male=0.05, age=66, muscle=0.4, weight=0.45, race=(1, 0, 0), d={"cheek-volume-decr": 0.4, "nose-point-down": 0.4, "mouth-upperlip-volume-decr": 0.5, "eye-bag-incr": 0.4}),
    # Commanders, in the order of BOSSES in src/shared/look.ts.
    dict(name="quartermaster", age=52, muscle=0.6, weight=1.0, race=(1, 0.05, 0), d={"head-fat-incr": 0.8, "neck-double-incr": 0.9, "head-round": 0.4, "nose-volume-incr": 0.6, "nose-point-up": 0.2, "eye-height2-decr": 0.3, "mouth-scale-horiz-decr": 0.2, "eye-bag-incr": 0.5, "cheek-volume-incr": 0.6}),
    dict(name="champion", age=33, muscle=0.95, weight=0.55, race=(1, 0, 0), d={"head-square": 0.7, "chin-bones-incr": 0.8, "chin-prominent-incr": 0.5, "chin-cleft-incr": 0.6, "nose-width1-incr": 0.6, "nose-hump-incr": 0.6, "forehead-nubian-incr": 0.4, "neck-scale-horiz-incr": 0.5, "eye-trans-in": 0.2}),
    dict(name="herald", age=38, muscle=0.45, weight=0.35, race=(1, 0, 0.05), d={"head-invertedtriangular": 0.6, "nose-scale-vert-incr": 0.6, "nose-point-width-decr": 0.5, "nose-greek-incr": 0.5, "chin-width-decr": 0.5, "eye-eyefold-angle-up": 0.4, "cheek-bones-incr": 0.5, "mouth-scale-horiz-incr": 0.3}),
    dict(name="archivist", lids=0.6, age=82, muscle=0.25, weight=0.1, race=(1, 0, 0), d={"cheek-volume-decr": 0.9, "cheek-inner-decr": 0.6, "nose-scale-depth-incr": 0.5, "nose-point-down": 0.7, "eye-bag-incr": 0.8, "ear-scale-incr": 0.7, "forehead-scale-vert-incr": 0.6, "mouth-upperlip-volume-decr": 0.7, "eye-push1-in": 0.4}),
    dict(name="king", lids=0.66, age=59, muscle=0.6, weight=0.45, race=(1, 0, 0), d={"head-rectangular": 0.6, "nose-greek-incr": 0.5, "nose-scale-depth-incr": 0.3, "cheek-bones-incr": 0.5, "eye-bag-incr": 0.7, "eye-eyefold-down": 0.3, "chin-prominent-incr": 0.4, "forehead-scale-vert-incr": 0.3}),
    dict(name="pilgrim_captain", lids=0.68, male=0.0, age=68, muscle=0.45, weight=0.35, race=(0.8, 0.2, 0), d={"cheek-volume-decr": 0.6, "cheek-bones-incr": 0.5, "nose-hump-incr": 0.5, "eye-bag-incr": 0.6, "chin-prominent-incr": 0.5, "mouth-laugh-lines-in": 0.6}),
    dict(name="boar_captain", age=44, muscle=1.0, weight=0.8, race=(1, 0, 0.1), d={"head-square": 0.8, "neck-scale-horiz-incr": 0.8, "neck-scale-depth-incr": 0.5, "nose-width1-incr": 0.8, "nose-width3-incr": 0.7, "nose-trans-in": 0.4, "forehead-scale-vert-decr": 0.5, "forehead-nubian-incr": 0.6, "chin-width-incr": 0.6, "eye-scale-decr": 0.4}),
    dict(name="orsola_captain", lids=0.52, male=0.0, age=37, muscle=0.7, weight=0.35, race=(1, 0, 0), d={"cheek-bones-incr": 0.7, "cheek-volume-decr": 0.4, "chin-prominent-incr": 0.4, "nose-scale-vert-incr": 0.3, "nose-greek-incr": 0.4, "head-oval": 0.4, "eye-eyefold-angle-up": 0.3}),
    dict(name="guild_captain", age=53, muscle=0.8, weight=0.7, race=(0.1, 0.9, 0), d={"head-round": 0.4, "nose-volume-incr": 0.5, "eye-bag-incr": 0.5, "cheek-volume-incr": 0.3, "neck-scale-horiz-incr": 0.4, "forehead-nubian-incr": 0.3}),
    dict(name="lantern_captain", age=48, muscle=0.6, weight=0.3, race=(0.7, 0.25, 0.05), d={"head-rectangular": 0.6, "cheek-volume-decr": 0.7, "cheek-bones-incr": 0.6, "nose-hump-incr": 0.7, "nose-scale-depth-incr": 0.4, "eye-push1-in": 0.6, "forehead-nubian-incr": 0.4, "eye-bag-incr": 0.5}),
]

U = lambda **k: k
EXPR = {
    "blink": {"eye-left-closure": 1, "eye-right-closure": 1},
    "fear": {"eyebrows-left-inner-up": 1, "eyebrows-right-inner-up": 1, "eyebrows-left-up": 0.5, "eyebrows-right-up": 0.5, "eye-left-opened-up": 0.9, "eye-right-opened-up": 0.9, "mouth-open": 0.22, "mouth-retraction": 0.6, "neck-platysma": 0.5},
    "effort": {"eyebrows-left-down": 1, "eyebrows-right-down": 1, "nose-compression": 0.8, "eye-left-slit": 0.5, "eye-right-slit": 0.5, "mouth-retraction": 0.6, "mouth-upward-retraction": 0.5, "mouth-parling": 0.4, "nose-left-dilatation": 0.8, "nose-right-dilatation": 0.8},
    "pain": {"eyebrows-left-inner-up": 0.7, "eyebrows-right-inner-up": 0.7, "eyebrows-left-down": 0.5, "eyebrows-right-down": 0.5, "eye-left-slit": 0.9, "eye-right-slit": 0.9, "mouth-open": 0.4, "mouth-upward-retraction": 0.9, "mouth-corner-puller": 0.4, "nose-left-elevation": 0.7, "nose-right-elevation": 0.7},
    "shout": {"eyebrows-left-down": 0.7, "eyebrows-right-down": 0.7, "mouth-open": 1.0, "nose-left-elevation": 0.5, "nose-right-elevation": 0.5, "eye-left-opened-up": 0.4, "eye-right-opened-up": 0.4, "neck-platysma": 0.7, "mouth-depression": 0.4},
    "talk": {"mouth-open": 0.35, "mouth-protusion": 0.3, "eyebrows-left-up": 0.2, "eyebrows-right-up": 0.2},
}


def units(spec):
    return sum(a * H.target(f"expression/units/caucasian/{n}") for n, a in spec.items())


class Clo:
    """A MakeHuman accessory: every vertex rides on three base vertices plus a scaled offset."""

    def __init__(self, folder, name):
        path = H.ASSETS / folder / name
        clo = next(path.glob("*.mhclo"))
        self.scale, self.idx, self.w, self.off = {}, [], [], []
        obj, mode = None, ""
        for line in open(clo, errors="replace"):
            p = line.split()
            if not p or p[0][0] == "#":
                continue
            if p[0] in ("x_scale", "y_scale", "z_scale"):
                self.scale["xyz".index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == "obj_file":
                obj = p[1]
            elif p[0] == "verts":
                mode = "v"
            elif p[0] in ("weights", "delete_verts", "material", "z_depth", "max_pole"):
                mode = "" if p[0] != "material" else mode
            elif mode == "v" and p[0].isdigit():
                if len(p) >= 9:
                    self.idx.append([int(x) for x in p[:3]]); self.w.append([float(x) for x in p[3:6]]); self.off.append([float(x) for x in p[6:9]])
                else:
                    self.idx.append([int(p[0])] * 3); self.w.append([1, 0, 0]); self.off.append([0, 0, 0])
        self.idx, self.w, self.off = np.array(self.idx), np.array(self.w), np.array(self.off)
        v, self.vt, f, ft, _ = H.read_obj(path / obj)
        self.f = np.array([q if len(q) == 4 else q + [-1] for q in f]); self.ft = np.array([q if len(q) == 4 else q + [-1] for q in ft])
        assert len(v) == len(self.idx), (name, len(v), len(self.idx))

    def fit(self, base):
        s = np.array([abs(base[self.scale[k][0], k] - base[self.scale[k][1], k]) / self.scale[k][2] if k in self.scale else 1 for k in range(3)])
        return (base[self.idx] * self.w[:, :, None]).sum(1) + self.off * s


def main():
    acc = {
        "eyes": Clo("eyes", "high-poly"), "eyesLow": Clo("eyes", "low-poly"), "teeth": Clo("teeth", "teeth_base"), "tongue": Clo("tongue", "tongue01"),
        "lashes": Clo("eyelashes", "eyelashes01"), "brow1": Clo("eyebrows", "eyebrow001"), "brow2": Clo("eyebrows", "eyebrow006"), "brow3": Clo("eyebrows", "eyebrow010"),
        "short01": Clo("hair", "short01"), "short02": Clo("hair", "short02"), "short03": Clo("hair", "short03"), "short04": Clo("hair", "short04"), "long01": Clo("hair", "long01"), "bob02": Clo("hair", "bob02"),
    }
    ref, fl, sc = H.ref, H.floor, H.scale
    head_joint = H.cube(ref, "joint-head")
    top, chin = ref[H.ids("body")][:, 1].max(), H.cube(ref, "joint-jaw")[1]
    ref_size = top - H.cube(ref, "joint-neck")[1]
    neck_w = H.weights[:, [INDEX["neck"], INDEX["head"]]].sum(1)
    out = {}
    deltas = {k: units(v) for k, v in EXPR.items()}
    lo, hi = H.cube(ref, "joint-neck")[1] - 0.25, H.cube(ref, "joint-neck")[1] + 0.45
    for h in HEADS:
        full = H.base + H.macro(male=h.get("male", 1.0), age=years(h["age"]), muscle=h["muscle"], weight=h["weight"], race=h["race"]) + H.details(h["d"])
        # Keep the skull close to one size so every helmet fits every head; faces still differ.
        size = full[H.ids("body")][:, 1].max() - H.cube(full, "joint-neck")[1]
        k = ref_size / size * (1 + (h["weight"] - 0.5) * 0.03)
        moved = (full - H.cube(full, "joint-head")) * k + head_joint
        t = np.clip((ref[:, 1] - lo) / (hi - lo), 0, 1)
        t = (t * t * (3 - 2 * t))[:, None]
        moved = moved + deltas["blink"] * h.get("lids", 0.47 + 0.06 * (h["age"] > 50))  # MakeHuman's neutral stare, relaxed
        t = np.where((neck_w > 0.02)[:, None] | (np.arange(len(ref)) >= 13380)[:, None], t, 0)
        final = ref * (1 - t) + moved * t
        # MakeHuman's neck is a dancer's. Soldiers carry shields: wider at the sides and nape, with the muscle that runs from ear to collar.
        axis = np.array([0, 0, H.cube(ref, "joint-neck")[2] * 0.4 + head_joint[2] * 0.6]); y = (final[:, 1] - H.cube(ref, "joint-neck")[1]) * sc
        band = np.clip((y + 0.075) / 0.05, 0, 1) * np.clip((0.082 - y) / 0.05, 0, 1) * np.clip(neck_w * 1.4, 0, 1) * (np.arange(len(ref)) < 13380); a_ = np.arctan2(np.abs(final[:, 0]), final[:, 2] - axis[2])
        grow = (0.085 if h.get("male", 1) > 0.5 else 0.035) * (0.6 + h["muscle"] * 0.6) * (0.55 + 0.45 * np.sin(a_)) + 0.03 * np.exp(-((a_ - 0.75) / 0.22) ** 2)
        final = final + (final - axis) * [1, 0, 1] * (band * grow)[:, None]
        out[f"{h['name']}/base"] = H.to_world(final, sc, fl).astype(np.float32)
        for n, a in acc.items():
            out[f"{h['name']}/{n}"] = H.to_world(a.fit(final), sc, fl).astype(np.float32)
        for e, d in deltas.items():
            m = final + d * k * t
            out[f"{h['name']}/base/{e}"] = (H.to_world(m, sc, fl) - out[f"{h['name']}/base"]).astype(np.float32)
            for n in ("teeth", "tongue", "lashes", "brow1", "brow2", "brow3"):
                out[f"{h['name']}/{n}/{e}"] = (H.to_world(acc[n].fit(m), sc, fl) - out[f"{h['name']}/{n}"]).astype(np.float32)
    for n, a in acc.items():
        out[f"acc/{n}/vt"], out[f"acc/{n}/f"], out[f"acc/{n}/ft"] = a.vt.astype(np.float32), a.f, a.ft
        idx = np.argmax(a.w, 1)
        w = np.zeros((len(a.idx), H.weights.shape[1]), np.float32)
        for j in range(3):
            w += H.weights[a.idx[:, j]] * a.w[:, j, None]
        out[f"acc/{n}/w"] = np.clip(w, 0, None)
    out["names"] = np.array([h["name"] for h in HEADS])
    np.savez(H.CACHE / "heads.npz", **out)
    print(len(HEADS), "heads")


main()
