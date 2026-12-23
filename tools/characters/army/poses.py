"""Standing about: what soldiers do when nobody is fighting, and every way they carry what they carry.

Two kinds of clip come out of this. `arms_<stance>_carry` and `_ready` are long loops that wander through several grips, so men
who start at different points never hold the same thing the same way. `stand_<stance>_<letter>` drive the whole body: weight on
one leg, leaning on a pole, kneeling, tightening a strap, a word with the next man.

Numbers are metres from the middle of the shoulders. A weapon is fixed to the right fist, and poles are gripped 0.88 m above
their butt, so a fist at y -0.5 stands the pole on the ground.
"""
from rig import SHOULDER_Y  # noqa: F401  (documented there)

# ---------------------------------------------------------------- grips. Each is checked by clash.py against body and kit.
G = dict(
    pole=dict(  # yoke only belongs in a whole-body scene: getting there means lifting the pole over the head
        slope=dict(rp=(0.205, -0.15, -0.31), rd=(-0.03, 0.6, 0.79), re=(0.85, -0.65, 0.0), lp=(-0.27, -0.46, -0.06), lg=0.35),
        steep=dict(rp=(0.26, -0.24, -0.25), rd=(0.02, 0.84, 0.53), re=(0.9, -0.6, 0.0), lp=(-0.28, -0.44, -0.1), lg=0.3),
        port=dict(rp=(0.2, -0.42, -0.36), rd=(-0.6, 0.78, -0.1), slide=0.46, re=(0.9, -0.4, 0.2), le=(-0.8, -0.5, -0.1)),
        planted=dict(rp=(0.36, -0.46, -0.24), rd=(0.0, 1, 0.03), re=(0.8, -0.5, 0.3), lp=(-0.27, -0.46, -0.05), lg=0.3),
        planted_wide=dict(rp=(0.44, -0.46, -0.14), rd=(-0.1, 1, 0.0), re=(0.8, -0.4, 0.4), lp=(-0.2, -0.36, -0.2), ld=(0.9, 0.2, -0.2), lg=0.3),
        lean=dict(rp=(0.16, -0.45, -0.42), rd=(-0.03, 1, 0.05), slide=0.43, re=(0.8, -0.6, 0.0), le=(-0.7, -0.5, -0.2)),
        trail=dict(rp=(0.37, -0.54, -0.04), rd=(-0.05, 0.16, -0.98), re=(0.6, -0.5, 0.6), lp=(-0.27, -0.46, -0.05), lg=0.3),
        yoke=dict(rp=(0.45, 0.13, 0.12), rd=(-1, 0.03, 0.02), re=(0.5, -0.8, 0.3), lp=(-0.44, 0.17, 0.05), ld=(-0.3, 0.2, -0.9), lg=0.15, le=(-0.5, -0.8, 0.3)),
        low=dict(rp=(0.3, -0.42, -0.1), rd=(-0.36, 0.3, -0.88), slide=0.5, re=(0.8, -0.3, 0.5), le=(-0.8, -0.6, -0.2)),
        guard=dict(rp=(0.27, -0.3, -0.12), rd=(-0.32, 0.5, -0.8), slide=0.48, re=(0.9, -0.3, 0.4), le=(-0.8, -0.6, -0.2)),
        high=dict(rp=(0.27, -0.12, -0.2), rd=(-0.35, 0.86, -0.36), slide=0.4, re=(0.95, -0.2, 0.3), le=(-0.8, -0.4, -0.3)),
        kneeling=dict(rp=(0.33, -0.05, -0.3), rd=(0.0, 1, 0.02), re=(0.9, -0.5, 0.2), lp=(-0.13, -0.32, -0.3), ld=(0.7, 0.2, -0.6), lg=0.3),
        kneeling_two=dict(rp=(0.15, 0.17, -0.4), rd=(-0.02, 1, 0.03), slide=0.2, re=(0.9, -0.5, 0.1), le=(-0.8, -0.5, -0.1)),
        squatting=dict(rp=(0.14, 0.17, -0.4), rd=(-0.02, 1, 0.03), slide=0.2, re=(0.9, -0.5, 0.1), le=(-0.8, -0.5, -0.1)),
    ),
    shield=dict(
        shoulder=dict(rp=(0.245, -0.165, -0.28), rd=(0.0, 0.7, 0.71), re=(0.9, -0.6, 0.0), sc=(-0.34, -0.3, -0.12), sf=(-1, 0, -0.4)),
        down=dict(rp=(0.36, -0.5, -0.06), rd=(0.12, -0.9, -0.42), re=(0.6, -0.4, 0.6), sc=(-0.33, -0.36, -0.1), sf=(-1, 0.05, -0.3)),
        tip=dict(rp=(0.27, -0.47, -0.3), rd=(-0.03, -1, -0.1), re=(0.8, -0.4, 0.3), sc=(-0.32, -0.3, -0.16), sf=(-0.9, 0, -0.5)),
        level=dict(rp=(0.33, -0.36, -0.2), rd=(-0.05, 0.3, -0.95), re=(0.7, -0.6, 0.4), sc=(-0.26, -0.24, -0.33), sf=(-0.6, 0, -0.85)),
        guard=dict(rp=(0.3, -0.18, -0.24), rd=(-0.1, 0.92, -0.1), re=(0.9, -0.5, 0.2), sc=(-0.13, -0.17, -0.44), sf=(-0.2, 0, -1)),
        hanging=dict(rp=(0.33, -0.08, 0.0), rd=(-0.16, 0.72, 0.62), re=(1, -0.1, 0.2), sc=(-0.16, -0.12, -0.44), sf=(-0.3, 0, -1)),
        tail=dict(rp=(0.36, -0.42, 0.08), rd=(0.2, -0.45, 0.86), re=(0.8, 0.0, 0.6), sc=(-0.12, -0.2, -0.44), sf=(-0.15, 0.05, -1)),
        kneeling=dict(rp=(0.3, -0.07, -0.34), rd=(-0.02, -1, -0.08), re=(0.95, -0.2, 0.2), sc=(-0.24, -0.02, -0.42), sf=(-0.4, 0.05, -0.95)),
    ),
    spear=dict(
        planted=dict(rp=(0.38, -0.46, -0.22), rd=(0.0, 1, 0.02), re=(0.8, -0.5, 0.3), sc=(-0.33, -0.33, -0.1), sf=(-1, 0, -0.35)),
        slope=dict(rp=(0.205, -0.15, -0.31), rd=(-0.03, 0.6, 0.79), re=(0.85, -0.65, 0.0), sc=(-0.33, -0.3, -0.13), sf=(-1, 0, -0.4)),
        out=dict(rp=(0.46, -0.44, -0.18), rd=(0.2, 0.98, -0.05), re=(0.8, -0.3, 0.4), sc=(-0.3, -0.3, -0.2), sf=(-0.9, 0, -0.5)),
        trail=dict(rp=(0.38, -0.54, -0.04), rd=(-0.05, 0.16, -0.98), re=(0.6, -0.5, 0.6), sc=(-0.33, -0.34, -0.1), sf=(-1, 0, -0.3)),
        over=dict(rp=(0.3, 0.07, -0.02), rd=(-0.07, -0.06, -1), re=(1, 0.1, 0.3), sc=(-0.13, -0.16, -0.44), sf=(-0.15, 0, -1)),
        under=dict(rp=(0.34, -0.32, 0.04), rd=(-0.1, 0.1, -1), re=(0.8, -0.1, 0.7), sc=(-0.13, -0.17, -0.44), sf=(-0.2, 0, -1)),
        half=dict(rp=(0.33, -0.28, -0.2), rd=(-0.14, 0.72, -0.68), re=(0.9, -0.4, 0.3), sc=(-0.16, -0.18, -0.42), sf=(-0.3, 0, -1)),
        kneeling=dict(rp=(0.34, -0.05, -0.28), rd=(0.0, 1, 0.02), re=(0.9, -0.5, 0.2), sc=(-0.24, -0.02, -0.42), sf=(-0.4, 0.05, -0.95)),
    ),
    onehand=dict(
        shoulder=dict(rp=(0.245, -0.165, -0.28), rd=(0.0, 0.7, 0.71), re=(0.9, -0.6, 0.0), lp=(-0.27, -0.46, -0.06), lg=0.3),
        down=dict(rp=(0.36, -0.5, -0.06), rd=(0.12, -0.9, -0.42), re=(0.6, -0.4, 0.6), lp=(-0.16, -0.36, -0.24), ld=(0.9, 0.3, -0.2), lg=0.4),
        belt=dict(rp=(0.34, -0.44, -0.16), rd=(0.0, 0.3, -0.95), re=(0.7, -0.5, 0.5), lp=(-0.19, -0.37, -0.2), ld=(0.85, 0.4, -0.3), lg=0.5),
        guard=dict(rp=(0.3, -0.2, -0.24), rd=(-0.1, 0.92, -0.05), re=(0.9, -0.5, 0.2), lp=(-0.22, -0.2, -0.34), ld=(0.5, 0.7, -0.3), lg=0.5),
        wide=dict(rp=(0.45, -0.3, -0.12), rd=(0.25, 0.75, -0.6), re=(0.8, -0.3, 0.5), lp=(-0.36, -0.28, -0.22), ld=(0.4, 0.8, -0.3), lg=0.25),
        cocked=dict(rp=(0.35, -0.02, 0.04), rd=(0.05, 0.75, 0.65), re=(1, -0.1, 0.2), lp=(-0.18, -0.12, -0.4), ld=(0.5, 0.8, -0.2), lg=0.3),
    ),
    great=dict(
        slope=dict(rp=(0.215, -0.15, -0.29), rd=(-0.02, 0.62, 0.78), re=(0.9, -0.6, 0.0), lp=(-0.27, -0.46, -0.06), lg=0.3),
        planted=dict(rp=(0.05, -0.17, -0.4), rd=(-0.02, -1, -0.03), slide=-0.13, re=(0.8, -0.6, 0.0), le=(-0.8, -0.6, 0.0)),
        guard=dict(rp=(0.15, -0.32, -0.34), rd=(-0.1, 0.75, -0.62), slide=-0.13, re=(0.8, -0.7, 0.1), le=(-0.7, -0.7, 0.1)),
        low=dict(rp=(0.22, -0.42, -0.27), rd=(-0.2, -0.32, -0.92), slide=-0.13, re=(0.8, -0.5, 0.3), le=(-0.7, -0.6, 0.0)),
        roof=dict(rp=(0.24, 0.0, -0.18), rd=(0.05, 0.86, 0.5), slide=-0.13, re=(1, -0.2, 0.2), le=(-0.6, -0.8, -0.2)),
    ),
    aim=dict(  # rd is where the weapon points
        cradle=dict(rp=(0.21, -0.36, -0.3), rd=(-0.62, 0.34, -0.7), slide=0.27, re=(1, -0.45, 0.2), le=(-0.8, -0.6, 0.1)),
        shoulder=dict(rp=(0.37, -0.13, -0.2), rd=(0.16, 0.84, 0.52), slide=None, re=(0.9, -0.5, 0.0), lp=(-0.27, -0.46, -0.06), lg=0.3),
        down=dict(rp=(0.17, -0.34, -0.36), rd=(-0.28, -0.68, -0.68), slide=0.24, re=(1, -0.1, 0.1), le=(-0.9, -0.5, 0.0)),
        trail=dict(rp=(0.36, -0.5, -0.05), rd=(0.02, -0.2, -0.97), slide=None, re=(0.5, -0.4, 0.8), lp=(-0.27, -0.46, -0.06), lg=0.3),
        low=dict(rp=(0.17, -0.25, -0.31), rd=(-0.12, -0.14, -0.98), slide=0.28, re=(1, -0.35, 0.0), le=(-0.6, -0.9, 0.0)),
        level=dict(rp=(0.13, 0.045, -0.35), rd=(-0.03, -0.01, -1), slide=0.27, re=(1, -0.45, 0.0), le=(-0.45, -0.95, 0.0)),
    ),
    bow=dict(
        side=dict(rp=(0.27, -0.46, -0.07), rd=(0.1, 0.3, -0.9), rg=0.3, lp=(-0.34, -0.46, -0.16), ld=(0.04, 0.95, -0.3), lg=1),
        planted=dict(rp=(0.2, -0.38, -0.2), rd=(-0.8, 0.3, -0.4), rg=0.3, lp=(-0.38, -0.44, -0.22), ld=(0.0, 1, 0.0), lg=1),
        flat=dict(rp=(0.27, -0.46, -0.07), rd=(0.1, 0.3, -0.9), rg=0.3, lp=(-0.36, -0.52, -0.08), ld=(0.05, 0.15, -1), lg=1),
        nocked=dict(rp=(0.1, -0.26, -0.36), rd=(-0.3, 0.9, 0.1), rg=0.7, re=(0.9, -0.3, 0.3), lp=(-0.12, -0.28, -0.46), ld=(0.45, 0.88, 0.0), lg=1),
        ready=dict(rp=(0.13, -0.16, -0.36), rd=(-0.2, 0.95, 0.1), rg=0.75, re=(0.9, -0.2, 0.4), lp=(-0.13, -0.14, -0.52), ld=(0.2, 0.97, 0.05), lg=1),
    ),
    free=dict(
        loose=dict(rp=(0.27, -0.47, -0.04), rg=0.3, lp=(-0.27, -0.47, -0.05), lg=0.35),
        hips=dict(rp=(0.24, -0.36, -0.03), rd=(-0.6, 0.0, -0.8), rg=0.5, re=(1, -0.1, 0.4), lp=(-0.24, -0.36, -0.03), ld=(0.6, 0.0, -0.8), lg=0.5, le=(-1, -0.1, 0.4)),
        folded=dict(rp=(-0.05, -0.24, -0.27), rd=(-0.35, 0.9, 0.0), rg=0.4, re=(0.9, -0.5, -0.1), lp=(0.06, -0.29, -0.31), ld=(0.4, 0.9, 0.0), lg=0.4, le=(-0.9, -0.5, -0.1)),
        clasped=dict(rp=(0.05, -0.42, -0.25), rd=(-0.75, 0.5, -0.3), rg=0.6, lp=(-0.05, -0.42, -0.26), ld=(0.75, 0.5, -0.3), lg=0.6),
        rub=dict(rp=(0.04, -0.3, -0.36), rd=(-0.5, 0.8, 0.0), rg=0.3, lp=(-0.04, -0.3, -0.36), ld=(0.5, 0.8, 0.0), lg=0.3),
        guard=dict(rp=(0.23, -0.2, -0.36), rd=(-0.5, 0.75, -0.2), rg=0.7, lp=(-0.2, -0.17, -0.4), ld=(0.5, 0.75, -0.2), lg=0.7),
        open=dict(rp=(0.34, -0.3, -0.28), rd=(-0.3, 0.8, -0.4), rg=0.3, lp=(-0.32, -0.26, -0.3), ld=(0.3, 0.8, -0.4), lg=0.3),
    ),
)
# Things the left hand can do while the right one minds a weapon.
STRAP = dict(lp=(0.1, -0.1, -0.24), ld=(0.3, 0.9, 0.1), lg=0.6, le=(-0.8, -0.6, -0.2))
BUCKLE = dict(lp=(0.0, -0.36, -0.27), ld=(0.9, 0.3, 0.0), lg=0.6, le=(-0.9, -0.3, -0.1))
WIPE = dict(lp=(-0.04, 0.16, -0.25), ld=(0.8, 0.4, 0.1), lg=0.5, le=(-0.9, -0.2, -0.3))
SHADE = dict(lp=(-0.06, 0.3, -0.24), ld=(0.95, 0.1, 0.0), lg=0.05, le=(-1, 0.1, -0.1))
SCRATCH = dict(lp=(-0.1, 0.13, -0.02), ld=(0.3, 0.8, 0.5), lg=0.7, le=(-1, 0.2, -0.2))

# ---------------------------------------------------------------- how the weight is carried
B = dict(
    right=dict(root=(0.055, -0.022, 0.0), hips=(-7, 1, 5), spine=(4, 3, -7), head=(4, 4, 3), lf=(-0.17, -0.13, 26, 0, 0), rf=(0.09, 0.05, -10, 0, 0)),
    left=dict(root=(-0.055, -0.022, 0.01), hips=(8, 2, -5), spine=(-5, 4, 7), head=(-5, 5, -3), lf=(-0.09, 0.05, 8, 0, 0), rf=(0.18, -0.14, -30, 0, 0)),
    slump=dict(root=(0.02, -0.05, 0.03), hips=(4, 8, 2), spine=(2, 19, 1), head=(3, 6, 4), lf=(-0.16, -0.05, 18, 0, 0), rf=(0.17, 0.07, -22, 0, 0)),
    lean=dict(root=(0.06, -0.035, -0.035), hips=(-14, 6, 7), spine=(-6, 11, 8), head=(2, 4, -7), lf=(-0.1, 0.1, 30, 0, 0), rf=(0.12, -0.02, -18, 0, 0)),
    proud=dict(root=(0, -0.004, 0.0), hips=(-4, -2, 1), spine=(2, -5, 0), head=(-6, -2, 0), lf=(-0.12, -0.06, 16, 0, 0), rf=(0.12, 0.05, -20, 0, 0)),
    stride=dict(root=(0.02, -0.045, -0.03), hips=(-16, 3, 2), spine=(8, 5, -2), head=(10, 2, 0), lf=(-0.12, -0.25, 6, 0, 0), rf=(0.13, 0.17, -34, 0, 0)),
    aside=dict(root=(-0.03, -0.03, 0.01), hips=(18, 2, -3), spine=(14, 4, 4), head=(38, 5, 6), lf=(-0.14, 0.05, 34, 0, 0), rf=(0.14, -0.05, -4, 0, 0)),
    kneel=dict(root=(0.02, -0.45, 0.02), hips=(-8, 5, 2), spine=(3, 11, 2), head=(2, 6, 2), lf=(-0.15, -0.25, 8, 0, 0), rf=(0.12, 0.35, -6, 0.03, 62)),
    heels=dict(root=(0, -0.66, 0.1), hips=(2, 6, 0), spine=(-2, 17, 2), head=(4, 14, 3), lf=(-0.14, 0.3, 10, 0.035, 72), rf=(0.14, 0.3, -10, 0.035, 72)),
    squat=dict(root=(0, -0.56, 0.12), hips=(0, 24, 0), spine=(3, 26, 0), head=(8, -14, 0), lf=(-0.2, -0.06, 28, 0, 0), rf=(0.2, -0.02, -30, 0, 0)),
)


def turned(b, **more):
    """A body with a few numbers added to it."""
    out = {k: list(v) for k, v in b.items()}
    for k, v in more.items():
        out[k] = [a + d for a, d in zip(out[k], v)]
    return {k: tuple(v) for k, v in out.items()}


def clips(keyed):
    """keyed is motion.keyed. Order matters to nobody, names do."""
    # Arms that wander between grips, half as long to change as to hold.
    def wander(cls, mood, left, names, hold=7.0, body={}):
        n = len(names); keys = []
        for i, name in enumerate(names):
            here, there = G[cls][name], G[cls][names[(i + 1) % n]]
            keys += [(i / n, {**body, **here}), ((i + 0.72) / n, {}, "lin")]
            # Between two grips the weapon swings clear of the body, not through it.
            out = {k: tuple((a + b) / 2 for a, b in zip(here[k], there[k])) for k in ("rp", "rd") if k in here and k in there}; out["rp"] = (out["rp"][0] + 0.07, out["rp"][1], out["rp"][2] - 0.11)
            if "rd" in out and sum(v * v for v in out["rd"]) < 0.3:
                out["rd"] = (0.25, 0.2, -1)
            if here.get("slide") is not None and there.get("slide") is not None:
                out["slide"] = (here["slide"] + there["slide"]) / 2
            keys.append(((i + 0.86) / n, out))
        keys.append((1, {**body, **G[cls][names[0]]})); s = hold * n
        # A change between one-handed and two-handed grips cannot be blended by its targets, so each hand has its own rule.
        keyed(f"arms_{cls}_{mood}", s, keys, left, True, 0.8, frames=int(s * 6), beats=max(1, round(s / 2.6)), layer="arms", cls=cls, mood=mood)
    wander("pole", "carry", "auto", ["slope", "planted", "steep", "trail", "low", "port"]); wander("pole", "ready", "auto", ["guard", "low", "high", "port"])
    wander("shield", "carry", "shield", ["shoulder", "down", "level", "tip"]); wander("shield", "ready", "shield", ["guard", "level", "hanging", "tail"])
    wander("spear", "carry", "shield", ["planted", "slope", "out", "trail", "half"]); wander("spear", "ready", "shield", ["over", "half", "under"])
    wander("onehand", "carry", "free", ["shoulder", "down", "belt", "wide"]); wander("onehand", "ready", "free", ["guard", "wide", "cocked"])
    wander("great", "carry", "auto", ["slope", "planted", "low"]); wander("great", "ready", "auto", ["guard", "roof", "low"])
    wander("aim", "carry", "gun", ["cradle", "shoulder", "down", "trail"]); wander("aim", "ready", "gun", ["low", "level", "down"])
    wander("bow", "carry", "free", ["side", "planted", "flat"]); wander("bow", "ready", "free", ["nocked", "ready"])
    wander("free", "carry", "free", ["loose", "hips", "folded", "clasped"]); wander("free", "ready", "free", ["guard", "open", "guard"])

    # Whole-body standing. Each is a small scene: settle, something happens, settle again.
    def stand(cls, letter, left, seconds, body, grip, *events):
        base = {**B[body], **G[cls][grip]}; keys = [(0, base)]
        for a, b, change in events:
            keys += [(a, {}, "lin"), (min(0.98, a + 1.1 / seconds), change), (b, {}, "lin")]
        keys.append((1, base)); keyed(f"stand_{cls}_{letter}", seconds, keys, left, True, 1.0, frames=int(seconds * 10), beats=max(1, round(seconds / 3.4)), anim="idle", layer="full", cls=cls, mood="rest")
    look = lambda yaw, pitch=2, roll=0, **k: dict(head=(yaw, pitch, roll), **k)
    P, S = B, STRAP
    # Poles
    stand("pole", "a", "auto", 13, "right", "planted", (0.2, 0.42, look(32, 3, 5)), (0.6, 0.78, {**look(-14, 14), **P["left"], **G["pole"]["planted"]}))
    stand("pole", "b", "auto", 15, "lean", "lean", (0.3, 0.5, look(-28, 5, -8)), (0.68, 0.84, look(12, 24, -6, spine=(-4, 16, 7))))
    stand("pole", "c", "auto", 14, "slump", "yoke", (0.25, 0.5, look(-34, 4, -6)), (0.65, 0.85, {**P["left"], **G["pole"]["yoke"]}))
    stand("pole", "d", "auto", 12, "kneel", "kneeling", (0.3, 0.55, look(26, 4, 4)), (0.7, 0.86, look(-8, 30)))
    stand("pole", "e", "free", 14, "left", "planted", (0.18, 0.5, {**S, **look(6, 30, 6)}), (0.7, 0.84, look(-30, 2, -4)))
    stand("pole", "f", "auto", 13, "aside", "steep", (0.35, 0.6, look(46, 4, 9, spine=(17, 5, 6))), (0.75, 0.9, look(-6, 2)))
    stand("pole", "g", "free", 12, "proud", "planted_wide", (0.3, 0.52, {**SHADE, **look(-4, -4)}), (0.7, 0.85, look(18, 4)))
    stand("pole", "h", "auto", 14, "squat", "squatting", (0.3, 0.55, look(-26, -8, -4)), (0.7, 0.9, look(20, 6, 3)))
    stand("pole", "j", "auto", 13, "heels", "kneeling_two", (0.3, 0.55, look(24, 6, 4)), (0.7, 0.88, look(-8, 32)))
    stand("pole", "i", "free", 12, "slump", "planted", (0.25, 0.45, {**WIPE, **look(0, 14, 2)}), (0.65, 0.85, look(-22, 4, -5)))
    # Sword and shield
    stand("shield", "a", "shield", 13, "right", "shoulder", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, {**P["left"], **G["shield"]["shoulder"], **look(-18, 6)}))
    stand("shield", "b", "shield", 14, "slump", "tip", (0.3, 0.55, look(-30, 6, -6)), (0.72, 0.88, look(4, 26)))
    stand("shield", "c", "shield", 12, "stride", "down", (0.3, 0.5, look(-26, 2)), (0.68, 0.84, look(30, 4, 4)))
    stand("shield", "d", "shield", 13, "kneel", "kneeling", (0.3, 0.55, look(20, 2, 3)), (0.7, 0.88, look(-12, 26)))
    stand("shield", "e", "shield", 14, "aside", "level", (0.35, 0.62, look(48, 5, 8, spine=(18, 6, 6))), (0.78, 0.92, look(0, 4)))
    stand("shield", "f", "shield", 12, "left", "down", (0.2, 0.42, {**look(-6, 28, -5), "sc": (-0.2, -0.26, -0.36), "sf": (-0.5, 0.45, -0.8)}), (0.65, 0.85, look(26, 0)))
    stand("shield", "g", "shield", 12, "proud", "level", (0.4, 0.6, look(-38, -2)), (0.75, 0.9, look(22, 0)))
    # Spear and shield
    stand("spear", "a", "shield", 13, "right", "planted", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, {**P["left"], **G["spear"]["planted"], **look(-20, 6)}))
    stand("spear", "b", "shield", 14, "lean", "out", (0.3, 0.55, look(-30, 5, -7)), (0.72, 0.88, look(10, 24)))
    stand("spear", "c", "shield", 12, "slump", "slope", (0.3, 0.5, look(-26, 6, -4)), (0.68, 0.84, look(30, 6, 4)))
    stand("spear", "d", "shield", 13, "kneel", "kneeling", (0.3, 0.55, look(22, 2, 3)), (0.7, 0.88, look(-10, 28)))
    stand("spear", "e", "shield", 14, "aside", "planted", (0.35, 0.62, look(46, 5, 8, spine=(17, 6, 6))), (0.78, 0.92, look(0, 4)))
    stand("spear", "f", "shield", 12, "stride", "half", (0.35, 0.6, look(-34, 0)), (0.75, 0.9, look(26, 2)))
    # One hand
    stand("onehand", "a", "free", 13, "right", "belt", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, {**P["left"], **G["onehand"]["belt"], **look(-18, 6)}))
    stand("onehand", "b", "free", 14, "slump", "down", (0.25, 0.48, {**WIPE, **look(0, 14)}), (0.7, 0.86, look(-28, 6, -5)))
    stand("onehand", "c", "free", 13, "left", "shoulder", (0.2, 0.5, {**BUCKLE, **look(-2, 34)}), (0.7, 0.86, look(30, 2, 4)))
    stand("onehand", "d", "free", 12, "squat", "belt", (0.3, 0.6, look(-24, -10, -4)), (0.75, 0.9, look(22, 0)))
    stand("onehand", "e", "free", 14, "aside", "shoulder", (0.35, 0.62, look(48, 5, 8, spine=(18, 6, 6))), (0.78, 0.92, {**SCRATCH, **look(6, 8, 8)}))
    # Two-handed sword
    stand("great", "a", "auto", 13, "proud", "planted", (0.3, 0.52, look(-32, 0)), (0.7, 0.86, look(26, 6)))
    stand("great", "b", "auto", 14, "right", "slope", (0.3, 0.52, look(36, 3, 5)), (0.7, 0.86, look(-18, 6)))
    stand("great", "c", "auto", 12, "lean", "planted", (0.3, 0.52, look(8, 26, -6)), (0.7, 0.86, look(-26, 4, -8)))
    # Crossbows, guns, siphons
    stand("aim", "a", "gun", 13, "right", "cradle", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, look(-12, 28)))
    stand("aim", "b", "gun", 14, "slump", "down", (0.3, 0.52, look(-28, 6, -6)), (0.7, 0.86, look(16, 8)))
    stand("aim", "c", "gun", 12, "left", "shoulder", (0.3, 0.52, look(-34, 2, -5)), (0.7, 0.86, look(24, 4)))
    stand("aim", "d", "gun", 13, "kneel", "low", (0.3, 0.55, look(18, 0)), (0.72, 0.88, look(-14, 22)))
    stand("aim", "e", "gun", 13, "aside", "cradle", (0.35, 0.62, look(46, 5, 8, spine=(17, 6, 6))), (0.78, 0.92, look(0, 6)))
    # Longbows
    stand("bow", "a", "free", 13, "right", "side", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, look(-20, 6)))
    stand("bow", "b", "free", 14, "lean", "planted", (0.3, 0.55, look(-30, -4, -6)), (0.72, 0.88, look(12, 22)))
    stand("bow", "c", "free", 12, "left", "flat", (0.3, 0.55, {**look(4, 26), "rp": (0.1, -0.3, -0.3), "rd": (-0.7, 0.6, 0)}), (0.72, 0.88, look(-28, 2)))
    stand("bow", "d", "free", 12, "kneel", "nocked", (0.3, 0.55, look(-22, 0)), (0.72, 0.88, look(20, 4)))
    # Empty hands
    stand("free", "a", "free", 13, "right", "folded", (0.25, 0.48, look(34, 3, 5)), (0.66, 0.84, look(-24, 4, -4)))
    stand("free", "b", "free", 14, "left", "hips", (0.3, 0.52, look(-30, 0)), (0.7, 0.86, look(10, 22)))
    stand("free", "c", "free", 12, "slump", "clasped", (0.3, 0.55, {**G["free"]["rub"], **look(0, 24)}), (0.72, 0.88, look(-26, 6, -5)))
    stand("free", "d", "free", 13, "heels", "clasped", (0.3, 0.55, look(24, 6, 4)), (0.7, 0.88, look(-10, 30)))
    stand("free", "e", "free", 14, "aside", "open", (0.3, 0.6, {**look(46, 3, 7, spine=(18, 6, 6)), "rp": (0.3, -0.16, -0.36)}), (0.76, 0.92, look(6, 6)))
