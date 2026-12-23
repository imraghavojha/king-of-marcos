"""The one skeleton every soldier shares. Bone order is part of the packed format; src/client/characters/army/skeleton.ts mirrors it."""

BONES = [
    ("pelvis", None), ("spine1", "pelvis"), ("spine2", "spine1"), ("chest", "spine2"), ("neck", "chest"), ("head", "neck"),
    ("clavL", "chest"), ("upperarmL", "clavL"), ("forearmL", "upperarmL"), ("handL", "forearmL"), ("fingAL", "handL"), ("fingBL", "fingAL"), ("thumbL", "handL"),
    ("clavR", "chest"), ("upperarmR", "clavR"), ("forearmR", "upperarmR"), ("handR", "forearmR"), ("fingAR", "handR"), ("fingBR", "fingAR"), ("thumbR", "handR"),
    ("thighL", "pelvis"), ("calfL", "thighL"), ("footL", "calfL"), ("toeL", "footL"),
    ("thighR", "pelvis"), ("calfR", "thighR"), ("footR", "calfR"), ("toeR", "footR"),
    ("eyeL", "head"), ("eyeR", "head"), ("propR", "handR"), ("propL", "forearmL"),
    ("skirtF", "pelvis"), ("skirtB", "pelvis"), ("skirtL", "pelvis"), ("skirtR", "pelvis"),
    ("cloak1", "chest"), ("cloak2", "cloak1"), ("cloak3", "cloak2"), ("loose", "chest"),
]
NAMES = [b[0] for b in BONES]
INDEX = {n: i for i, n in enumerate(NAMES)}
PARENT = [-1 if p is None else INDEX[p] for _, p in BONES]

# MakeHuman's game engine rig, merged down to the bones above.
FROM_RIG = {
    "Root": "pelvis", "pelvis": "pelvis", "spine_01": "spine1", "spine_02": "spine2", "spine_03": "chest", "neck_01": "neck", "head": "head",
}
for s, S in (("l", "L"), ("r", "R")):
    FROM_RIG |= {
        f"clavicle_{s}": f"clav{S}", f"upperarm_{s}": f"upperarm{S}", f"lowerarm_{s}": f"forearm{S}", f"hand_{s}": f"hand{S}",
        f"thigh_{s}": f"thigh{S}", f"calf_{s}": f"calf{S}", f"foot_{s}": f"foot{S}", f"ball_{s}": f"toe{S}",
    }
    for f in ("index", "middle", "ring", "pinky"):
        FROM_RIG |= {f"{f}_01_{s}": f"fingA{S}", f"{f}_02_{s}": f"fingB{S}", f"{f}_03_{s}": f"fingB{S}"}
    for n in ("01", "02", "03"):
        FROM_RIG[f"thumb_{n}_{s}"] = f"thumb{S}"
