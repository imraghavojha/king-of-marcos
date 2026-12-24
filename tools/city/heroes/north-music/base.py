"""What every part of the music building shares: the model, its levels, its lines and its colours."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from north import *  # noqa: E402,F401,F403
from north import Hall, Walls  # noqa: E402
from inside import Looks  # noqa: E402

L, G, U, T, WING, ROOF, STAGE, PIT = -2.85, 0.55, 4.55, 8.6, 8.0, 13.05, -0.35, -1.35
W, E, NW, NE, S, WW, WI, EI, SS, LF = -31.65, 31.1, 30.7, 31.9, -3.0, -30.2, -14.5, 15.5, -32.9, -10.3
WHITE, BUFF, TRIM, CONC = "brickPainted#ded8c9@0.45", "brickTan#ab8a67@0.4", "stucco#d3cbb9@0.4", "concrete#b9b1a1@0.45"
BRONZE_, GLASS, SMOKE = "paint#4a3d2e@0.2", "glass#8fa3a6", "glass#6d7f84"
PLASTER, DADO, TERRAZZO, CORK, CARPET, BOARDS, ACOU = "paint#ded7c6@0.12", "paint#8c9a8c@0.15", "granite#bcb3a1@0.1", "woodFloor#7c5a3a@0.2", "carpet#5a3436@0.3", "woodFloor#a77a49@0.12", "ceilingTile#dcd7ca@0.1"
WALNUT, BIRCH, OAKW = "planks#6b452b@0.08", "planks#c39d6c@0.08", "planks#94683f@0.1"

looks = Looks(PLASTER, None, None, "paint#6d5a44@0.12", "planks#80573a@0.1", "paint#3b332b@0.2")
h = Hall(HERE, looks); kit, b, s = h.kit, h.inside, h.street
P = b.partition; light(h)
walls = Walls(h, "O", WHITE, 0.4, "brick", BUFF, TRIM); h.kit.far.append(walls.far)


def D(at, leaf="open", wide=1.0, high=2.15, **k): return {"at": at, "wide": wide, "high": high, "leaf": leaf, "panels": "slim", **k}
def gap(at, wide=1.8, high=2.5): return {"at": at, "wide": wide, "high": high, "leaf": None}


def spots(*list_):
    """A style that puts openings at fixed places of a run: (metres along, look)."""
    def style(k, i, n, s0, s1):
        here = [dict(o, at=at) for tier, at, o in list_ if tier == k and s0 <= at < s1]
        if len(here) > 1: raise ValueError(f"two openings in one bay at {here[0]['at']} and {here[1]['at']}")
        return here[0] if here else None
    return style


def carpetless(*_): return None


def prop(x, y, z, turn=0.0, tilt=0.0, dz=0.0): return Prop(b.on(x, y, z), x, y, z + dz, turn, tilt)


def solid(name, x, y, z, w, d, high, storey, fill, turn=0.0, build="woodDoor", kind="parapet"):
    """A piece of furniture that stops people, drawn by `fill(prop)` standing on the floor with its back at +y."""
    return b.solid(name, x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, z + high, storey, WALNUT, build=build, kind=kind, yaw=turn, fill=lambda m, a, c, e: fill(Prop(m, 0, 0, -e / 2)))


def wallmesh(prefix, s_, z, inside=True):
    """The mesh of the partition panel at a spot: (metres along from its first end, out to its left, height)."""
    found = [p for p in kit.panels if p.name.startswith(prefix + ".") and p.kind in ("wall", "partition")]; a = found[0]
    along = lambda p: p.meshes and next(o for (o, i, _) in p.meshes if i)
    o = along(a); d = (math.cos(a.yaw), math.sin(a.yaw)); at = lambda p: (p.center[0] - o[0]) * d[0] + (p.center[1] - o[1]) * d[1]
    p = min(found, key=lambda q: max(abs(at(q) - s_) - q.props["size"][0] / 2, 0) + max(abs(q.center[2] - z) - q.props["size"][1] / 2, 0)); return p.mesh(o, inside)


def lamp_light(x, y, z, circuit, candela=700, radius=8, color="#ffdcae", **more): kit.light((x, y, z), color, candela, radius, circuit, **more)


def frames(b_, spots_, seed=1, low=1.2):
    """Framed prints on walls: abstract bars and staves, no faces. `spots_` are (x, y, z, face)."""
    d = Dice(seed)
    for i, (x, y, z, face_) in enumerate(spots_):
        w, hh = ((0.9, 0.68), (0.66, 0.9), (1.15, 0.7))[(i + seed) % 3]; m, at, r = b_.hung(x, y, z + low, face_, w, hh, ("planks#3a2a1e@0.1", BRASS, DARK)[(i + seed) % 3], "paint#e2dccb@0.1"); a, c = w / 2 - 0.1, hh - 0.1; tone = d.pick(("paint#35566b@0.1", "paint#8a4a34@0.1", "paint#4f6b57@0.1", "paint#b08a3e@0.1", "paint#5a3a4e@0.1")); f = (*face_, 0)
        m.face([at(-a, 0.1, 0.034), at(a, 0.1, 0.034), at(a, c, 0.034), at(-a, c, 0.034)], tone, f)
        for k in range(5): v = 0.1 + (c - 0.1) * (k + 1) / 6; m.face([at(-a, v, 0.036), at(a, v, 0.036), at(a, v + 0.008, 0.036), at(-a, v + 0.008, 0.036)], "paint#e2dccb@0.1", f)
        for k in range(5): u, v = -a + 0.08 + (2 * a - 0.16) * k / 4, 0.12 + (c - 0.2) * d(); m.face([at(u + 0.036 * math.cos(q), v + 0.026 * math.sin(q), 0.038) for q in (0.3, 1.35, 2.4, 3.44, 4.5, 5.55)], "paint#e2dccb@0.1", f)
