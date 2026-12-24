"""What soldiers do before anybody has seen them, and what the world does to them. Weapon and shield are laid aside.

Every scene is `life_<name>` with an optional letter for variants: `anim` idle, `mood` life, `cls` the name.
Numbers mean what they mean in motion.py: hands in metres from the middle of the shoulders, -z is forward, feet on the ground.
"""
from poses import B, WIPE

SIT = dict(root=(0, -0.86, 0.12), hips=(0, -8, 0), spine=(0, 24, 0), head=(0, 14, 0), lf=(-0.2, -0.42, 24, 0, -8), rf=(0.2, -0.36, -28, 0, -6))  # on the ground, knees up
SQUAT = {**B["squat"], "head": (0, 22, 0)}
KNEES = dict(root=(0, -0.45, 0.02), hips=(0, 2, 0), spine=(0, 10, 0), head=(0, 26, 0), lf=(-0.13, 0.42, 3, 0.03, 62), rf=(0.13, 0.43, -3, 0.03, 62))
KNEE = {**B["kneel"], "spine": (2, 18, 2), "head": (0, 24, 0)}
STOOP = dict(root=(0.01, -0.13, 0.1), hips=(-6, 26, 0), spine=(0, 24, 0), head=(0, 8, 0), lf=(-0.17, -0.1, 14, 0, 0), rf=(0.17, 0.06, -20, 0, 0))
HANG = dict(rp=(0.24, -0.47, -0.08), rd=(-0.2, 0.3, -0.9), rg=0.3, lp=(-0.24, -0.47, -0.08), ld=(0.2, 0.3, -0.9), lg=0.3)
ON_KNEE = dict(lp=(-0.2, -0.36, -0.3), ld=(0.5, 0.2, -0.8), lg=0.2, le=(-0.9, -0.3, 0.1))
PALMS = dict(rp=(0.045, -0.12, -0.31), rd=(-0.2, 0.97, -0.1), rg=0.05, re=(0.8, -0.7, 0), lp=(-0.045, -0.12, -0.31), ld=(0.2, 0.97, -0.1), lg=0.05, le=(-0.8, -0.7, 0))


def clips(keyed):
    def life(name, seconds, keys, letter="", breathe=1.0, loop=True, **info):
        if loop:
            keys = [*keys, (1, keys[0][1])]
        keyed(f"life_{name}{'_' + letter if letter else ''}", seconds, keys, "free", loop, breathe, frames=int(seconds * 10), beats=max(1, round(seconds / 3.4)), **{**dict(anim="idle", layer="full", cls=name, mood="life"), **info})

    # ------------------------------------------------------------ the camp
    stir = lambda x, z: dict(rp=(0.06 + x, -0.3, -0.42 + z), rd=(-0.35 + x, 0.75, -0.5))
    round_ = [(0.0, stir(0.07, 0.0)), (0.06, stir(0, -0.07)), (0.12, stir(-0.07, 0)), (0.18, stir(0, 0.07))]
    pot = {**SQUAT, **ON_KNEE, "rg": 1.0, "re": (0.95, -0.3, 0.1)}
    life("cook", 11, [(t + k * 0.24, {**pot, **s}) for k in range(3) for t, s in round_] + [
        (0.76, dict(rp=(0.05, 0.08, -0.24), rd=(-0.6, 0.6, -0.3), head=(4, 6, 6), spine=(2, 18, 0)), "s"), (0.84, dict(head=(4, -4, 8)), "s"), (0.9, dict(rp=(0.1, -0.24, -0.4), head=(-24, 4, 0)), "s")])
    life("cook", 12, [(0, {**KNEE, **ON_KNEE, "rp": (0.2, -0.42, -0.4), "rd": (-0.4, 0.2, -0.9)}), (0.2, dict(rp=(0.1, -0.5, -0.52), spine=(4, 34, 0), head=(0, 30, 0))), (0.32, dict(rp=(0.14, -0.46, -0.46))), (0.44, dict(rp=(0.1, -0.5, -0.52))),
        (0.6, {**WIPE, "rp": (0.22, -0.4, -0.3), "spine": (0, 12, 0), "head": (18, 10, 4)}), (0.74, {}, "lin"), (0.86, {**ON_KNEE, "head": (-20, 6, 0)})], "b")
    # Asleep: sitting with his chin on his chest, and curled on his side.
    life("nap", 9, [(0, {**SIT, "spine": (4, 34, 6), "head": (6, 46, 10), "rp": (0.13, -0.3, -0.26), "rd": (-0.8, 0.3, -0.3), "rg": 0.4, "lp": (-0.1, -0.33, -0.28), "ld": (0.85, 0.3, -0.3), "lg": 0.4}), (0.45, dict(spine=(4, 37, 8), head=(6, 54, 14))), (0.6, {}, "lin"), (0.64, dict(head=(4, 36, 6)), "snap"), (0.8, dict(head=(5, 44, 9)))], breathe=1.8)
    life("pray", 10, [(0, {**KNEES, **PALMS}), (0.3, dict(spine=(0, 24, 0), head=(0, 42, 0))), (0.55, {}, "lin"), (0.66, dict(spine=(0, 6, 0), head=(0, -10, 0))), (0.78, {}, "lin"), (0.84, dict(rp=(0.02, 0.14, -0.22), rd=(-0.7, 0.6, 0), head=(0, 12, 0))), (0.88, dict(rp=(0.0, -0.2, -0.24))), (0.92, dict(rp=(-0.12, -0.08, -0.22))), (0.96, dict(rp=(0.13, -0.08, -0.22)))])
    life("pray", 9, [(0, {**KNEES, "root": (0, -0.5, 0.12), "hips": (0, 46, 0), "spine": (0, 30, 0), "head": (0, 60, 0), "rp": (0.12, -0.36, -0.4), "rd": (-0.2, 0, -1), "lp": (-0.12, -0.36, -0.4), "ld": (0.2, 0, -1), "rg": 0.05, "lg": 0.05}), (0.42, {}, "lin"), (0.6, {**KNEES, **PALMS}), (0.82, {}, "lin")], "b")
    # Talk: one tells it with his hands, one listens and doubts it.
    say = {**B["right"], "rp": (0.22, -0.2, -0.36), "rd": (-0.3, 0.7, -0.5), "rg": 0.25, "lp": (-0.24, -0.36, -0.03), "ld": (0.6, 0, -0.8), "lg": 0.5, "le": (-1, -0.1, 0.4)}
    life("chat", 10, [(0, say), (0.1, dict(rp=(0.32, -0.1, -0.4), head=(10, 0, 4))), (0.18, dict(rp=(0.2, -0.24, -0.38))), (0.26, dict(rp=(0.3, -0.06, -0.36), head=(6, -4, 6))), (0.4, dict(rp=(0.4, 0.02, -0.38), rd=(0.5, 0.7, -0.5), spine=(-12, 2, -4), head=(-24, 0, 0))), (0.52, {}, "lin"),
        (0.64, {**say, "rp": (0.12, -0.14, -0.46), "lp": (-0.12, -0.14, -0.46), "ld": (0.3, 0.7, -0.5), "le": (-0.8, -0.6, 0.3), "lg": 0.2, "head": (4, 6, 0)}), (0.72, dict(rp=(0.24, -0.12, -0.44), lp=(-0.24, -0.12, -0.44))), (0.82, dict(head=(4, -8, 8), rp=(0.3, -0.18, -0.36), lp=(-0.3, -0.18, -0.36)))])
    fold = dict(rp=(-0.05, -0.24, -0.27), rd=(-0.35, 0.9, 0), rg=0.4, re=(0.9, -0.5, -0.1), lp=(0.06, -0.29, -0.31), ld=(0.4, 0.9, 0), lg=0.4, le=(-0.9, -0.5, -0.1))
    life("chat", 11, [(0, {**B["left"], **fold}), (0.12, dict(head=(-6, 14, -3))), (0.18, dict(head=(-6, 2, -3))), (0.24, dict(head=(-6, 13, -3))), (0.45, dict(head=(-22, 4, -8))), (0.6, dict(rp=(0.05, 0.08, -0.2), rd=(-0.3, 0.9, 0), re=(0.9, -0.6, 0), head=(-4, 8, 5))), (0.78, {}, "lin")], "b")
    # A load: down for it, up with it on the shoulder, stand, and down again.
    sack = dict(rp=(0.2, 0.12, -0.04), rd=(-0.3, 0.6, 0.7), rg=0.6, re=(0.9, 0.3, -0.4), lp=(-0.02, 0.05, -0.26), ld=(0.8, 0.5, 0.2), lg=0.4, le=(-0.8, -0.3, -0.5))
    life("load", 12, [(0, {**B["slump"], **sack, "spine": (0, 14, -8), "head": (-8, 8, -10)}), (0.3, dict(root=(-0.03, -0.06, 0.02))), (0.42, {**STOOP, **HANG, "rp": (0.16, -0.5, -0.36), "lp": (-0.16, -0.5, -0.36)}), (0.56, dict(root=(0.01, -0.2, 0.12))), (0.62, dict(root=(0, -0.24, 0.13))), (0.78, {**B["slump"], **sack, "spine": (0, 14, -8), "head": (-8, 8, -10)}), (0.9, {}, "lin")])
    # A horse on his left: long strokes along the flank, a word in its ear.
    flank = {**B["left"], "lp": (-0.3, 0.0, -0.4), "ld": (0.2, 0.6, -0.8), "lg": 0.05, "rg": 0.7, "re": (0.9, -0.3, 0.3)}
    stroke = [(0.0, dict(rp=(-0.12, 0.1, -0.44), rd=(-0.6, 0.4, -0.5))), (0.08, dict(rp=(0.36, -0.12, -0.42), rd=(-0.6, 0.4, -0.5), root=(-0.02, -0.05, 0))), (0.12, dict(rp=(0.2, 0.06, -0.34)))]
    life("groom", 12, [(t + k * 0.16, {**flank, **s}) for k in range(4) for t, s in stroke] + [(0.72, {**flank, "rp": (0.1, 0.06, -0.42), "rg": 0.05, "head": (-22, 4, -10), "spine": (-8, 10, 4)}), (0.9, {}, "lin")])
    # Dice: shake, throw, lean in, and either pay or crow.
    d0 = {**SQUAT, **ON_KNEE, "rg": 0.9, "rp": (0.14, -0.1, -0.3), "rd": (-0.4, 0.8, -0.3)}
    life("dice", 10, [(0, d0)] + [(0.04 * (k + 1), dict(rp=(0.14 + 0.03 * (-1) ** k, -0.1 + 0.04 * (k % 2), -0.3))) for k in range(6)] + [(0.31, dict(rp=(0.02, -0.4, -0.52), rd=(-0.2, 0.1, -1), rg=0.05, spine=(0, 34, 0)), "in"), (0.42, dict(head=(0, 36, 0), rp=(0.18, -0.36, -0.3))), (0.52, {}, "lin"), (0.58, dict(rp=(0.26, 0.2, -0.2), rd=(0, 1, 0), rg=1.0, spine=(0, 10, 0), head=(14, -8, 0)), "snap"), (0.74, {}, "lin"), (0.88, dict(rp=(0.08, -0.46, -0.44), rd=(-0.2, 0, -1), rg=0.6, spine=(0, 32, 0), head=(0, 30, 0)))])
    life("dice", 11, [(0, {**KNEE, **ON_KNEE, "rp": (0.18, -0.36, -0.28), "rd": (-0.5, 0.3, -0.8)}), (0.3, dict(spine=(4, 32, 0), head=(0, 34, 0))), (0.52, {}, "lin"), (0.58, dict(spine=(0, 4, 0), head=(0, -16, 10), rp=(0.32, -0.16, -0.3), rd=(0.3, 0.8, -0.4), rg=0.05), "snap"), (0.7, dict(head=(-20, 20, 0))), (0.86, dict(rp=(0.14, -0.4, -0.3), rg=0.5))], "b")
    # The clerk: board on his knee, small quick strokes, dips, reads it over.
    desk = {**SIT, "spine": (0, 26, 0), "head": (2, 38, 4), "lp": (-0.1, -0.34, -0.3), "ld": (0.8, 0.2, -0.5), "lg": 0.5, "rg": 0.8}
    line_ = [(k * 0.05, {**desk, "rp": (-0.02 + 0.035 * (k % 6), -0.29 + 0.006 * (k % 2), -0.31), "rd": (-0.5, 0.75, 0.1)}) for k in range(12)]
    life("write", 12, line_ + [(0.64, dict(rp=(0.3, -0.42, -0.26), head=(14, 34, 0))), (0.7, dict(rp=(0.1, -0.24, -0.28))), (0.78, dict(lp=(-0.08, -0.16, -0.36), head=(0, 16, 6))), (0.92, {}, "lin")])
    # Mail on his lap: one ring after another, then up to the light.
    lap = {**SIT, "head": (0, 42, 0), "spine": (0, 32, 0), "rg": 0.9, "lg": 0.8}
    twist = [(k * 0.07, {**lap, "rp": (0.05, -0.27 + 0.01 * (k % 2), -0.3), "rd": (-0.7, 0.5 - 0.5 * (k % 2), -0.3), "lp": (-0.05, -0.28, -0.3), "ld": (0.7, 0.4, -0.3)}) for k in range(9)]
    life("mend", 12, twist + [(0.68, dict(rp=(0.1, 0.06, -0.34), lp=(-0.1, 0.06, -0.34), spine=(0, 14, 0), head=(4, 4, 6))), (0.84, {}, "lin")])
    # A lit machine full of food. He leans to the glass, knocks, listens, looks round whether anybody saw.
    look = {**B["right"], **HANG, "root": (0.03, -0.03, -0.03)}
    life("stare", 14, [(0, look), (0.12, dict(spine=(0, 14, 0), head=(6, 4, 12), hips=(-4, 8, 2))), (0.24, dict(rp=(0.12, 0.02, -0.46), rd=(-0.1, 0.95, -0.3), rg=0.05)), (0.38, dict(head=(-6, 10, -10))), (0.44, dict(rp=(0.12, 0.0, -0.4), rg=1.0)), (0.46, dict(rp=(0.12, 0.0, -0.46)), "in"), (0.49, dict(rp=(0.12, 0.0, -0.4))), (0.51, dict(rp=(0.12, 0.0, -0.46)), "in"),
        (0.6, dict(head=(38, 4, 14), rp=(0.2, -0.24, -0.34))), (0.7, {}, "lin"), (0.78, {**look, "head": (-58, 2, 0), "spine": (-10, 4, 0)}), (0.86, dict(head=(52, 2, 0), spine=(10, 4, 0)))])

    # ------------------------------------------------------------ what happens to them
    # Hand over hand on a rope that runs away in front of him.
    pull = {**B["stride"], "root": (0, -0.16, 0.16), "hips": (-20, -10, 0), "spine": (-6, -6, 0), "head": (14, 10, 0), "lf": (-0.14, -0.44, 6, 0, 0), "rf": (0.18, 0.2, -40, 0, 0), "rg": 1.0, "lg": 1.0}
    far, near = (-0.18, -0.56), (-0.26, -0.14)
    R = lambda q: dict(rp=(0.05, q[0], q[1]), rd=(-0.3, 0.1, -1), re=(0.8, -0.5, 0.4)); L = lambda q: dict(lp=(-0.03, q[0], q[1]), ld=(0.3, 0.1, -1), le=(-0.8, -0.5, 0.4))
    life("haul", 2.4, [(0, {**pull, **R(far), **L(near)}), (0.36, {**R(near), **L(near), "root": (0, -0.22, 0.3), "hips": (-26, -20, 0)}, "in"), (0.5, {**L(far), "root": (0, -0.16, 0.18), "hips": (-20, -10, 0)}, "out"), (0.86, {**R(near), **L(near), "root": (0, -0.22, 0.3), "hips": (-12, -20, 0)}, "in")], breathe=0.3, anim="operate")
    # Deaf and dizzy: a hand to the ear, the ground will not keep still.
    life("dazed", 7, [(0, {**KNEES, "hips": (0, 14, 6), "spine": (6, 26, 10), "head": (10, 34, 14), "rp": (0.2, -0.52, -0.3), "rd": (0.1, 0, -1), "rg": 0.05, "lp": (-0.12, 0.17, -0.1), "ld": (0.4, 0.9, 0), "lg": 0.1, "le": (-1, 0.1, -0.2)}), (0.2, dict(spine=(-8, 20, -12), head=(-20, 20, -16))), (0.42, dict(spine=(8, 32, 8), head=(16, 40, 10), rp=(0.24, -0.5, -0.34))), (0.54, dict(head=(-14, 16, -10)), "snap"), (0.6, dict(head=(14, 18, 10)), "snap"), (0.78, dict(spine=(-4, 14, -6), head=(0, 4, -12)))])
    # On his feet again, but only just.
    life("dazed", 6, [(0, {**B["slump"], **HANG, "head": (0, 24, 10), "rp": (0.13, 0.17, -0.08), "rd": (-0.4, 0.9, 0), "re": (1, 0.1, -0.2), "rg": 0.1}), (0.25, dict(root=(-0.07, -0.08, 0.02), spine=(0, 22, 12), head=(-16, 20, 16), lp=(-0.42, -0.3, -0.14))), (0.55, dict(root=(0.08, -0.1, -0.02), spine=(6, 28, -10), head=(12, 28, -12), lp=(-0.34, -0.36, -0.3))), (0.8, dict(root=(0.0, -0.05, 0.05), spine=(0, 8, 0), head=(0, -4, 4)))], "b")
    # A telephone rings on the ground. Nobody owns up to it.
    life("phone", 8, [(0, {**STOOP, "rp": (0.2, -0.42, -0.22), "rd": (-0.4, -0.2, -0.9), "lp": (-0.2, -0.42, -0.22), "ld": (0.4, -0.2, -0.9), "rg": 0.2, "lg": 0.2, "head": (0, 26, 0)}), (0.3, dict(head=(8, 30, 14))), (0.5, dict(head=(-34, 6, 0))), (0.66, {}, "lin"), (0.78, dict(head=(0, 28, -10)))])
    life("phone", 8, [(0, {**SQUAT, **ON_KNEE, "rp": (0.12, -0.3, -0.34), "rd": (-0.1, 0.1, -1), "rg": 0.5}), (0.22, dict(rp=(0.05, -0.42, -0.58), spine=(-6, 36, 0))), (0.3, {}, "lin"), (0.34, dict(rp=(0.26, -0.1, -0.16), rg=0.05, spine=(0, 4, 0), head=(0, 4, 0), root=(0, -0.52, 0.2)), "snap"), (0.52, {}, "lin"), (0.72, dict(rp=(0.12, -0.3, -0.34), rg=0.5, spine=(3, 24, 0), head=(6, 30, 8), root=(0, -0.56, 0.12)))], "b")
    life("phone", 9, [(0, {**B["aside"], **HANG, "head": (0, 26, 0), "spine": (4, 10, 0)}), (0.2, dict(rp=(0.02, 0.14, -0.22), rd=(-0.7, 0.6, 0), rg=0.3)), (0.26, dict(rp=(0.0, -0.2, -0.24))), (0.32, dict(rp=(-0.12, -0.08, -0.22))), (0.38, dict(rp=(0.13, -0.08, -0.22))), (0.52, HANG), (0.66, dict(head=(42, 4, 0))), (0.8, {}, "lin")], "c")
    # The floor tips. On his back, heels digging, hands tearing at anything.
    slide = dict(root=(0, -0.84, 0.1), hips=(0, -58, 0), spine=(0, 14, 0), head=(0, 34, 0), lf=(-0.2, -0.62, 14, 0.06, -20), rf=(0.18, -0.4, -20, 0.02, -10), rg=0.2, lg=0.2)
    life("slide", 1.2, [(0, {**slide, "rp": (0.52, -0.3, 0.1), "rd": (0.8, 0, 0.5), "lp": (-0.4, 0.16, -0.16), "ld": (-0.6, 0.7, 0), "re": (0.6, 0, 0.8), "le": (-0.8, -0.3, 0.3)}), (0.25, dict(lf=(-0.2, -0.42, 14, 0.02, -10), rf=(0.2, -0.64, -20, 0.08, -20), hips=(8, -56, 6))), (0.5, dict(rp=(0.4, 0.18, -0.16), rd=(0.6, 0.7, 0), lp=(-0.52, -0.3, 0.1), ld=(-0.8, 0, 0.5), le=(-0.6, 0, 0.8), re=(0.8, -0.3, 0.3))), (0.75, dict(hips=(-8, -56, -6), lf=(-0.2, -0.64, 14, 0.08, -20), rf=(0.2, -0.42, -20, 0.02, -10)))], breathe=0.0, anim="stagger")
    # Got hold of something: face down at arm's length, legs looking for a foothold.
    cling = dict(root=(0, -0.8, 0.1), hips=(0, 82, 0), spine=(0, -8, 0), head=(0, 30, 0), lf=(-0.14, 0.96, 8, 0.03, 78), rf=(0.17, 0.9, -14, 0.05, 74), rp=(0.13, 0.12, -0.58), rd=(-0.9, 0, -0.3), rg=1.0, lp=(-0.13, 0.12, -0.58), ld=(0.9, 0, -0.3), lg=1.0, re=(0.8, -0.2, 0.3), le=(-0.8, -0.2, 0.3))
    life("cling", 3, [(0, cling), (0.2, dict(rf=(0.26, 0.78, -34, 0.07, 70), hips=(4, 82, 5), head=(10, 14, 0))), (0.36, dict(rf=(0.16, 0.97, -10, 0.03, 78)), "in"), (0.55, dict(lf=(-0.26, 0.78, 34, 0.07, 70), hips=(-4, 82, -5), head=(-12, 20, 0))), (0.72, dict(lf=(-0.14, 0.96, 8, 0.03, 78)), "in"), (0.86, dict(lp=(-0.1, 0.1, -0.5), lg=0.3)), (0.92, dict(lp=(-0.13, 0.12, -0.58), lg=1.0), "snap")], breathe=0.5, anim="stagger")
