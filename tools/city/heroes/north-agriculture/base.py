"""What every part of the Agriculture Building shares: the model, its levels, its lines and its colours."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from north import *  # noqa: E402,F401,F403
from north import Ground, Hall, Walls  # noqa: E402
from inside import Looks  # noqa: E402
import farm as F  # noqa: E402,F401
import rooms as R  # noqa: E402,F401

G, C = 0.45, 4.1                       # the floor of the wing and the top of the ceiling over it
G1, G2, G3 = -0.25, -1.6, -2.9         # the three glasshouses, a step down each
W, E, HW, HE, SS, YS = -12.0, 6.7, -14.5, 7.3, -51.4, -35.3      # wing and lecture block
N0, N1, NX = 14.8, 18.9, -20.2         # the link
X0, X1, Y0, Y1 = 12.4, 32.4, 17.8, 44.8                          # machine hall
RX, YE, LX = 7.5, 50.9, 16.2           # the potting walk and the lower lobby
YARD, PAV = 0.35, -4.9
BRICK, BUFF, TRIM, CONC = "brickRed#8f5f4b@0.4", "brickTan#a98a68@0.4", "stucco#cfc6b3@0.4", "concrete#b4ac9c@0.5"
ROOFS, FASCIA, BRONZE_, GLASS = "membrane#6f4139@0.5", "seamMetal#6b3d34@0.35", "paint#43382c@0.2", "glass#8fa3a0"
PLASTER, DADO, LINO, QUARRY, ACOU, SLABS = "paint#d9d3c0@0.15", "paint#7f8c72@0.15", "tileFloor#a8a184@0.3", "tileFloor#8a5a48@0.35", "ceilingTile#dad6c8@0.15", "concrete#a19a8c@0.55"
PINE, GALV, HAY = "planks#a07a4e@0.25", F.GALV, F.HAY

looks = Looks(PLASTER, DADO, "paint#5d5344@0.15", "paint#5d5344@0.15", "planks#8a6642@0.12", "paint#3b372f@0.25")
h = Hall(HERE, looks); kit, b, s = h.kit, h.inside, h.street
P = b.partition; light(h); ground = Ground(HERE)
walls = Walls(h, "O", BRICK, 0.4, "brick", BUFF, TRIM); h.kit.far.append(walls.far)


def D(at, leaf="open", wide=1.0, high=2.15, **k): return {"at": at, "wide": wide, "high": high, "leaf": leaf, "panels": "half", **k}
def gap(at, wide=1.8, high=2.5): return {"at": at, "wide": wide, "high": high, "leaf": None}


def spots(*list_):
    def style(k, i, n, s0, s1):
        here = [dict(o, at=at) for tier, at, o in list_ if tier == k and s0 <= at < s1]
        if len(here) > 1: raise ValueError(f"two openings in one bay at {here[0]['at']} and {here[1]['at']}")
        return here[0] if here else None
    return style


def prop(x, y, z, turn=0.0, tilt=0.0, dz=0.0): return Prop(b.on(x, y, z), x, y, z + dz, turn, tilt)
def solid(name, x, y, z, w, d, high, fill, turn=0.0, storey=0, build="woodDoor", kind="parapet"): return R.solid(h, name, x, y, z, w, d, high, storey, fill, turn, build, kind)
def lamp_light(x, y, z, circuit, candela=700, radius=8, color="#ffe0b4", **more): kit.light((x, y, z), color, candela, radius, circuit, **more)


def tube(x, y, z, long=1.5, circuit="room", along=0, hang=0.5, candela=620, radius=7.5, color="#fff0d2", on=True):
    """A bare fluorescent batten on two chains."""
    m = b.above(x, y, z - 2.5); a, c = (long / 2, 0.07) if not along else (0.07, long / 2); m.box((x - a, y - c, z - hang), (x + a, y + c, z - hang + 0.06), "paint#dcdacf@0.2")
    m.box((x - a + 0.03, y - c + 0.03, z - hang - 0.035), (x + a - 0.03, y + c - 0.03, z - hang), "paint#fff6df@0!0.6" if on else "paint#dfe0da@0.1", "z+")
    for o in (-0.8, 0.8): q = (x + a * o, y) if not along else (x, y + c * o); m.tube((*q, z - hang + 0.06), (*q, z), 0.008, STEEL, 3, caps=False)
    if on: lamp_light(x, y, z - hang - 0.25, circuit, candela, radius, color)


def occ(name, x, y, z, w, d, high, fill, turn=0.0, build="woodPost", kind="parapet", inside=True):
    """A solid piece that is only there when the army holds the building."""
    p = kit.panel(name, kind, build, (x, y, z + high / 2), turn, 0.0, (w, high, d), 0, set="occupied"); fill(Prop(p.mesh(None, inside), 0, 0, -high / 2)); return p


def fence(p, name, a, c, z, high=1.45, bars=5, tone=GALV, solid_=None, posts=2.4, set_=None, storey=0):
    """Pipe fence between two (u, v) of a plot, or boards when `solid_` names their material."""
    l = math.dist(a, c); (x0, y0, _), (x1, y1, _) = p.at(*a), p.at(*c); q_ = kit.panel(name, "rail", "railing" if not solid_ else "woodPost", ((x0 + x1) / 2, (y0 + y1) / 2, z + high / 2), math.atan2(y1 - y0, x1 - x0), 0.0, (l, high, 0.08), storey, set=set_); m = q_.mesh(None); n = max(1, round(l / posts)); b0 = -high / 2
    for i in range(n + 1): u = -l / 2 + l * i / n; m.tube((u, 0, b0 - 0.1), (u, 0, high / 2 + 0.03), 0.038, tone, 6) if not solid_ else m.box((u - 0.05, -0.05, b0 - 0.1), (u + 0.05, 0.05, high / 2 + 0.05), TIMBER, "z-")
    for i in range(bars):
        w = high / bars
        if solid_: m.box((-l / 2, 0.02, b0 + w * i + 0.03), (l / 2, 0.055, b0 + w * (i + 1) - 0.015), solid_, "x- x+")
        else: v = b0 + 0.25 + (high - 0.28) * i / (bars - 1); m.tube((-l / 2, 0, v), (l / 2, 0, v), 0.024, tone, 5, caps=False)
    return q_
TIMBER = F.TIMBER


def gateway(p, name, a, c, z, swing=0.0, high=1.35):
    """A tubular gate hung at a, reaching toward c, `swing` radians open."""
    l = math.dist(a, c); t = math.atan2(c[1] - a[1], c[0] - a[0]) + swing; mid = (a[0] + l / 2 * math.cos(t), a[1] + l / 2 * math.sin(t)); x, y, _ = p.at(*mid)
    q_ = kit.panel(name, "rail", "railing", (x, y, z + high / 2), p.yaw + t, 0.0, (l - 0.1, high, 0.07), 0); F.gate(Prop(q_.mesh(None), 0, 0, -high / 2), l - 0.1, high); return q_


def straw(q, w, d, n=30, seed=1):
    r = Dice(seed); q.quad((-w / 2, -d / 2, 0.012), (w / 2, -d / 2, 0.012), (w / 2, d / 2, 0.012), (-w / 2, d / 2, 0.012), "canvas#9a8149@0.55", (0, 0, 1))
    for _ in range(n): u, v, a, l = r(-w / 2 + 0.2, w / 2 - 0.2), r(-d / 2 + 0.2, d / 2 - 0.2), r(0, 6.28), r(0.15, 0.4); q.face([(u, v, 0.02), (u + 0.05 * math.sin(a), v - 0.05 * math.cos(a), 0.02), (u + l * math.cos(a), v + l * math.sin(a), 0.05)], r.pick((HAY, "canvas#c2a765@0.35", "canvas#a98c4c@0.5")), (0, 0, 1))


def goose(run, u, z, circuit="yard", candela=900, radius=9, color="#ffd9a0"):
    """A barn lamp on a bent arm over a door."""
    m = walls.on(run, u, z); m.tube((u, 0, z), (u, 0.25, z + 0.22), 0.018, DARK, 5, caps=False); m.tube((u, 0.25, z + 0.22), (u, 0.6, z + 0.12), 0.018, DARK, 5, caps=False); m.lathe([(0.24, z - 0.1), (0.16, z + 0.02), (0.05, z + 0.12), (0, z + 0.12)], (u, 0.6, 0), "paint#4f5d50@0.35", 11); m.lathe([(0, z - 0.06), (0.2, z - 0.07)], (u, 0.6, 0), "paint#ffe9c0@0!0.8", 9)
    kit.light(walls.facades[run].point(u, 0.6, z - 0.3), color, candela, radius, circuit)
