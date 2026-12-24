"""More things for rooms, for the houses round the Quad, and `dress`, which puts Old Main's cheap `Rooms` into a finished shell without moving it.

`q` is a Pen (props.py): u along, v out toward the person looking, h up. Every thing stands on h = 0 of the pen it is given.
"""

import json
import math

from halls import WHITEWALL
from inside import DARK, STEEL, Looks
from kit import Arch
from props import BRASS, CARD, DARKWOOD, FLAME, GOLD, INK, IRON, LINEN, LUMBER, MUGS, PAPER, RED, T3, WOOD, WOOLS, Pen, Rooms, dice

N, S, E, W = (0, -1), (0, 1), (-1, 0), (1, 0)  # the way a wall looks, in the building's axes. E and W are its -x and +x
OAK, IVORY, GLOW, BLACK = "planks#8a6238@0.2", "paint#e2dac6@0.12", "paint#fff0d2@0!0.55", "paint#19191b@0.15"
BRIGHTS = ("canvas#8c3b32@0.3", "canvas#c08a3a@0.3", "canvas#3f6272@0.3", "canvas#5c7048@0.3", "canvas#d3c7a8@0.3", "canvas#6b4866@0.3", "canvas#2f3b4c@0.3", "canvas#b0654a@0.3")


class House(Rooms):
    """Rooms in a shell that is finished. Its own walls never carry anything of the shell, so the shell falls as it always did."""

    def wall_(self, name, a, b, z0, z1, storey, doors=(), gap=0.0, **kw):
        """A partition. It ends below the ceiling and a cornice hides the joint: a wall that touches the slab would count as its support."""
        made = self.partition(name, a, b, z0, z1, storey + 6, doors, **kw)
        if gap:
            L = kw.get("looks") or self.looks; l = math.dist(a, b); t = kw.get("thick", 0.16) / 2 + 0.05
            for p in made:
                m = p.mesh((a[0], a[1], 0.0), True); c, s = p.center[0] - a[0], p.center[1] - a[1]; mid = math.hypot(c, s); w = p.props["size"][0] / 2
                m.box((max(0, mid - w), -t, z1 - 0.12), (min(l, mid + w), t, z1 + gap), L.trim or L.wall, "x- x+ z+")
        return made


def dress(h, looks):
    """The kit's Inside of a hall, changed for a House that knows the same floors."""
    b = House(h.kit, looks); b.floors = h.inside.floors; h.inside = b; return b


def allowed(folder):
    """What cut.json lets this house cut: name of a floor piece or wall to its hole or door."""
    return json.loads((folder / "cut.json").read_text())["panels"]


def carve(b, name, hole):
    """Takes `hole` (x0, y0, x1, y1) out of one floor piece. The largest rest keeps the name and the number; further rests are called a, b, c
    and go behind all other panels (see `last`), so that nobody else's number changes. Before the floors are dressed."""
    kit = b.kit; f = next(f for f in b.floors if f[5].name == name); x0, y0, x1, y1, z, old = f; a, c, d, e = hole; at = kit.panels.index(old); at_floor = b.floors.index(f)
    over, under = list(old.mesh((0, 0, 0), True).parts)[:2]; rests = [(x0, y0, x1, min(y1, c)), (x0, max(y0, e), x1, y1), (x0, max(y0, c), min(x1, a), min(y1, e)), (max(x0, d), max(y0, c), x1, min(y1, e))]
    rests = sorted((r for r in rests if r[2] - r[0] > 0.03 and r[3] - r[1] > 0.03), key=lambda r: -(r[2] - r[0]) * (r[3] - r[1])); b.floors.remove(f); kit.panels.remove(old); kit.names.discard(name)
    for k, r in enumerate(rests):
        p = kit.slab(name + ("" if k == 0 else "abc"[k - 1]), *r, z, old.props["size"][2], old.props["build"], old.props["storey"], over, under, edge="planks#6b4a30@0.3")
        if k == 0: kit.panels.remove(p); kit.panels.insert(at, p)
        else: LATE.append(p)
        b.floors.insert(at_floor + k, (*r, z, p))


LATE = []


def last(kit, newest=()):
    """`newest` (starts of names) came after the others were in the game and stands behind all of them, so no number moves. The rests of cut pieces and walls, behind everything else. Neighbours of a cut lean on what they leaned on before (cut.json, `carried`)."""
    cut = json.loads((kit.folder / "cut.json").read_text()); pins = {**cut.get("carried", {}), **{n: v for c in cut["panels"].values() for n, v in c.get("carried", {}).items()}}
    for p in kit.panels:
        if p.name in pins: p.props["supports"], p.props["need"] = pins[p.name]["on"], pins[p.name]["need"]
    kit.panels[:] = [p for p in kit.panels if p not in LATE] + LATE; LATE.clear(); new = lambda p: p.name.startswith(tuple(newest)); kit.panels.sort(key=new)


def door_in(b, name, door, looks):
    """A door in the middle of one finished partition. The panel keeps number, name, size and place and gets an opening. `door` as in Inside.partition, without `at`."""
    kit = b.kit; p = next(q for q in kit.panels if q.name == name); w, tall, t = p.props["size"]; d = (math.cos(p.yaw), math.sin(p.yaw)); x, y, zc = p.center; n = len(kit.panels)
    b.partition("made", (x - d[0] * w / 2, y - d[1] * w / 2), (x + d[0] * w / 2, y + d[1] * w / 2), zc - tall / 2, zc + tall / 2, p.props["storey"], [{"at": w / 2, **door}], thick=t, looks=looks, plain=True)
    made = kit.panels[n:]; del kit.panels[n:]; p.meshes = {(o, inside, str(i)): m for i, q in enumerate(made) for (o, inside, _), m in q.meshes.items()}  # drawn as three pieces, worn by the one
    for q in made: kit.names.discard(q.name)
    p.props["opening"] = [round(v, 4) for v in (-door["wide"] / 2, -tall / 2, door["wide"] / 2, door["high"] - tall / 2)]; return p


def doorway(b, f, name, split, door, face, frame):
    """A door beside the window of an outer wall that another block has covered. The wall keeps name, number and window and ends at `split`;
    the rest up to its old end is `name`a, with the opening. Measures along the facade f, `door` is (from, to, floor, head)."""
    kit = b.kit; p = next(q for q in kit.panels if q.name == name); w, tall, t = p.props["size"]; mid = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; s0, s1, zc = mid - w / 2, mid + w / 2, p.center[2]
    hole = [v + o for v, o in zip(p.props["opening"], (mid, zc, mid, zc))]; right = hole[2]; d0, d1, low, high = door; arch = Arch((d0 + d1) / 2, (d1 - d0) / 2, high, "flat")
    q = f.panel(name + "a", split, s1, zc - tall / 2, zc + tall / 2, p.props["build"], t, p.props["storey"], opening=(d0, low, d1, high)); LATE.append(q); m2 = f.mesh(q, True)
    for (_, inside, _t), m in p.meshes.items():  # the plain strip beyond the window goes to the new piece, with a hole in it
        for mat, (pos, nor, idx) in list(m.parts.items()):
            keep = []; gone = []
            for i in range(0, len(idx), 3):
                tri = idx[i:i + 3]; (gone if all(pos[k][0] > right - 0.004 for k in tri) and len({round(pos[k][1], 3) for k in tri}) == 1 and min(pos[k][2] for k in tri) < high and max(pos[k][2] for k in tri) > low + 0.4 else keep).extend(tri)
            if not gone: continue
            idx[:] = keep; y, z0, z1, out = pos[gone[0]][1], min(pos[k][2] for k in gone), max(pos[k][2] for k in gone), 1 if nor[gone[0]][1] > 0 else -1
            m2.upright([(right, z0), (split, z0), (split, z1), (right, z1)], y, mat, out); m2.pierced(split, s1, z0, z1, y, mat if out < 0 else face, arch, low, out)
    p.center = f.point((s0 + split) / 2, -t / 2, zc); p.props["size"] = [round(split - s0, 4), tall, t]; c = (s0 + split) / 2; p.props["opening"] = [round(v - o, 4) for v, o in zip(hole, (c, zc, c, zc))]
    m2.reveal(arch, low, -t, 0, face, bottom=frame)
    for y in (0.0, -t - 0.05): m2.box((d0 - 0.10, y, low), (d0, y + 0.05, high + 0.10), frame); m2.box((d1, y, low), (d1 + 0.10, y + 0.05, high + 0.10), frame); m2.box((d0, y, high), (d1, y + 0.05, high + 0.10), frame)
    return q


def inner(kit, pick, material, dado=None):
    """Another face for the room side of outer walls. `pick(name)` chooses the panels. Nothing outdoors changes."""
    n = 0
    for p in kit.panels:
        if p.kind != "wall" or not pick(p): continue
        for (_, inside, _t), m in p.meshes.items():
            if inside and WHITEWALL in m.parts: m.parts[material] = m.parts.pop(WHITEWALL); n += 1
    if not n: raise ValueError("no wall was chosen")
    return n


def extrude(q, pts, d, tone, side=None):
    """A flat convex shape in (u, h), d thick toward the viewer."""
    q.face([(a, d, c) for a, c in pts], tone, (0, 1, 0)); q.face([(a, 0, c) for a, c in pts], tone, (0, -1, 0)); mu, mh = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    for (a, c), (e, f) in zip(pts, pts[1:] + pts[:1]): q.face([(a, 0, c), (e, 0, f), (e, d, f), (a, d, c)], side or tone, ((a + e) / 2 - mu, 0, (c + f) / 2 - mh))


def oval(u, h, a, b, n=10, turn=0.0): return [(u + a * math.cos(T3 * i / n + turn), h + b * math.sin(T3 * i / n + turn)) for i in range(n)]


# Lamps.

def pendant(b, x, y, z, hang, circuit, candela=700, radius=8, color="#ffd9a0", tone="paint#2f4a3c@0.15", r=0.24, light=True, lit=True):
    """An enamel shade on a wire under a ceiling at z."""
    q = Pen(b.above(x, y, z - 2.2), x, y, z - hang); q.rod((0, 0, 0.2), (0, 0, hang), 0.006, BLACK); q.cyl(0, 0, 0.0, 0.16, r, tone, 9, 0.05, top=tone); q.face(q.ring(0, 0, 0.012, r * 0.93, 9), GLOW if lit else IVORY, (0, 0, -1))
    if light: b.kit.light((x, y, z - hang - 0.12), color, candela, radius, circuit)


def globe(b, x, y, z, hang, circuit, candela=500, radius=8, color="#ffe0b4", light=True):
    """A milk-glass ball on a brass stem."""
    q = Pen(b.above(x, y, z - 2.2), x, y, z - hang); q.rod((0, 0, 0.12), (0, 0, hang), 0.012, BRASS, 4); q.m.lathe([(0.0, -0.17), (0.12, -0.12), (0.17, 0.0), (0.12, 0.12), (0.05, 0.16)], q.o, "paint#fff1d8@0!0.5", 8)
    if light: b.kit.light((x, y, z - hang - 0.25), color, candela, radius, circuit)


def sconce(q, b, u, h, circuit, candela=160, radius=4.5, light=True):
    """A bracket on a wall with a small shade."""
    q.box(u - 0.04, 0, h - 0.10, u + 0.04, 0.02, h + 0.10, BRASS, "v-"); q.bar((u, 0.02, h - 0.04), (u, 0.13, h), 0.014, 0.014, BRASS); q.cyl(u, 0.13, h, h + 0.15, 0.085, "paint#ffe6bd@0!0.4", 7, 0.055, open_=True)
    if light: b.kit.light(q.p(u, 0.3, h + 0.1), "#ffd6a0", candela, radius, circuit)


def standard(q, b, u, v, circuit=None, candela=220, tone="canvas#c9a873@0.2"):
    """A standard lamp beside a chair."""
    q.cyl(u, v, 0, 0.03, 0.14, DARKWOOD, 8); q.rod((u, v, 0.03), (u, v, 1.42), 0.016, DARKWOOD, 4); q.cyl(u, v, 1.35, 1.62, 0.21, tone if not circuit else "paint#f2d49c@0!0.35", 9, 0.13, open_=True)
    if circuit: b.kit.light(q.p(u, v + 0.05, 1.5), "#ffcf94", candela, 5, circuit)


# Furniture.

def armchair(q, u, v, turn=0.0, tone="canvas#6b4a3a@0.35", rug=None):
    q = q.at(u, v, 0, turn); q.box(-0.30, -0.30, 0.10, 0.30, 0.36, 0.42, tone); q.face([(-0.30, -0.36, 0.42), (0.30, -0.36, 0.42), (0.27, -0.46, 0.98), (-0.27, -0.46, 0.98)], tone, (0, 1, 0.2)); q.box(-0.30, -0.52, 0.10, 0.30, -0.44, 0.98, tone)
    for k in (-1, 1): q.box(k * 0.30, -0.46, 0.08, k * 0.43, 0.36, 0.62, tone); [q.rod((k * 0.36, e, 0), (k * 0.36, e, 0.09), 0.022, DARKWOOD) for e in (-0.4, 0.3)]
    if rug: q.face([(-0.31, -0.2, 0.43), (0.12, -0.24, 0.43), (0.20, 0.37, 0.43), (-0.26, 0.37, 0.43)], rug, (0, 0, 1)); q.face([(-0.26, 0.372, 0.43), (0.20, 0.372, 0.43), (0.22, 0.38, 0.16), (-0.25, 0.38, 0.12)], rug, (0, 1, 0))


def cabinet(b, name, x0, y0, x1, y1, z, storey, face, drawers=4, columns=1, high=1.32, tone="steel#5d655c@0.3", set_=None, label=True):
    """Drawers with a card and a handle each. Returns a pen on its top."""
    m = b.part(name, x0, y0, x1, y1, z, z + high, storey, set_); along = abs(face[1]) > 0; w, d = (x1 - x0, y1 - y0) if along else (y1 - y0, x1 - x0); q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z, math.atan2(-face[0], face[1]))
    q.box(-w / 2, -d / 2, 0, w / 2, d / 2, high, tone); cw, ch = w / columns, (high - 0.08) / drawers
    for i in range(columns):
        for j in range(drawers):
            u, h = -w / 2 + cw * (i + 0.5), 0.05 + ch * (j + 0.5); q.pin(u - cw / 2 + 0.012, h - ch / 2 + 0.01, u + cw / 2 - 0.012, h - ch / 2 + 0.022, BLACK, d / 2 + 0.003)
            if i: q.pin(u - cw / 2 - 0.005, h - ch / 2, u - cw / 2 + 0.005, h + ch / 2, BLACK, d / 2 + 0.003)
            if label: q.pin(u - min(0.05, cw * 0.25), h + ch * 0.08, u + min(0.05, cw * 0.25), h + ch * 0.08 + min(0.04, ch * 0.3), PAPER, d / 2 + 0.004)
            q.box(u - min(0.05, cw * 0.2), d / 2, h - ch * 0.12, u + min(0.05, cw * 0.2), d / 2 + 0.02, h - ch * 0.12 + 0.015, BRASS, "v- h- u- u+")
    return Pen(m, q.o[0], q.o[1], z + high, q.turn)


def bedstead(q, u=0.0, v=0.0, turn=0.0, tone=0, made=True, iron=IRON):
    """An iron bed, head toward -u."""
    q = q.at(u, v, 0, turn); cloth = WOOLS[tone % len(WOOLS)]; q.box(-0.95, -0.42, 0.34, 0.95, 0.42, 0.50, LINEN, ""); q.box(-0.90, -0.22, 0.50, -0.58, 0.22, 0.58, "canvas#e2dcca@0.2")
    if made: q.box(-0.52, -0.44, 0.24, 0.97, 0.44, 0.525, cloth); q.flat(-0.52, -0.44, -0.30, 0.44, 0.528, "canvas#e2dcca@0.2")
    else: q.m.grid([[q.p(a, c, 0.52 + e) for c, e in ((-0.5, -0.2), (-0.2, 0.04 + 0.03 * i), (0.15, 0.10 - 0.03 * i), (0.36, 0.01))] for i, a in enumerate((-0.25, 0.1, 0.5, 0.96))], cloth, (0, 0, 1), smooth=False)
    for k, top in ((-1, 1.05), (1, 0.78)):
        for e in (-0.42, 0.42): q.rod((k * 0.97, e, 0), (k * 0.97, e, top), 0.018, iron, 4)
        q.rod((k * 0.97, -0.42, top - 0.02), (k * 0.97, 0.42, top - 0.02), 0.015, iron); [q.rod((k * 0.97, e, 0.4), (k * 0.97, e, top - 0.02), 0.008, iron) for e in (-0.21, 0, 0.21)]


def radiator(q, u, long=1.0, high=0.62, v=0.06):
    n = max(3, round(long / 0.11))
    for i in range(n): a = u - long / 2 + long * i / n; q.box(a, v, 0.08, a + long / n * 0.72, v + 0.13, high, "paint#cfc8b6@0.25", "v- h-")
    q.bar((u + long / 2 - 0.02, v + 0.06, 0), (u + long / 2 - 0.02, v + 0.06, 0.12), 0.03, 0.03, "paint#cfc8b6@0.25", up=(0, 1, 0))


def stove(q, u=0.0, v=0.0, lit=True, pipe=2.6):
    """A pot-bellied stove."""
    q = q.at(u, v); q.m.lathe([(0.17, 0.0), (0.14, 0.14), (0.24, 0.30), (0.26, 0.52), (0.18, 0.78), (0.22, 0.82), (0.0, 0.84)], q.o, IRON, 9); q.rod((0, -0.02, 0.82), (0, -0.02, pipe), 0.06, IRON, 6)
    q.box(-0.10, 0.20, 0.34, 0.10, 0.275, 0.52, IRON, "v-"); q.pin(-0.075, 0.37, 0.075, 0.49, "paint#ff8a3a@0!0.8" if lit else BLACK, 0.278); q.m.lathe([(0.0, 0.84), (0.10, 0.845), (0.115, 0.92), (0.05, 1.0), (0.0, 1.01)], q.at(0.02, 0.06).o, "steel#7d8286@0.3", 7)


def bench(q, u, v, long=1.6, turn=0.0, tone=WOOD, back=True):
    q = q.at(u, v, 0, turn); q.box(-long / 2, -0.19, 0.41, long / 2, 0.19, 0.45, tone, "")
    if back: q.bar((-long / 2, -0.20, 0.68), (long / 2, -0.20, 0.68), 0.03, 0.12, tone); q.bar((-long / 2, -0.21, 0.84), (long / 2, -0.21, 0.84), 0.03, 0.10, tone)
    for k in (-1, 1): q.box(k * (long / 2 - 0.12) - 0.02, -0.18, 0, k * (long / 2 - 0.12) + 0.02, 0.17, 0.41, tone); back and q.bar((k * (long / 2 - 0.12), -0.19, 0.4), (k * (long / 2 - 0.12), -0.22, 0.9), 0.04, 0.03, tone, up=(0, 1, 0))


def monitor(q, u, v, turn=0.0, lit=None, tone=BLACK):
    q = q.at(u, v, 0, turn); q.box(-0.10, -0.08, 0, 0.10, 0.06, 0.015, tone); q.bar((0, -0.04, 0.015), (0, -0.04, 0.16), 0.04, 0.03, tone, up=(0, 1, 0)); q.box(-0.26, -0.03, 0.14, 0.26, 0.01, 0.47, tone, ""); q.pin(-0.245, 0.155, 0.245, 0.455, lit or "paint#23292d@0.05", 0.013); q.box(-0.21, 0.14, 0, 0.21, 0.27, 0.018, tone)


def typewriter(q, u, v, turn=0.0, tone="paint#2d3a38@0.15", sheet=True):
    q = q.at(u, v, 0, turn); q.box(-0.16, -0.14, 0, 0.16, 0.02, 0.13, tone); q.face([(-0.16, 0.02, 0.10), (0.16, 0.02, 0.10), (0.15, 0.17, 0.03), (-0.15, 0.17, 0.03)], "paint#5a5a56@0.4", (0, 0.4, 1)); q.bar((-0.20, -0.08, 0.15), (0.20, -0.08, 0.15), 0.045, 0.045, BLACK, caps=True)
    if sheet: q.both([(-0.10, -0.09, 0.16), (0.10, -0.09, 0.16), (0.10, -0.13, 0.36), (-0.10, -0.13, 0.36)], PAPER, (0, 1, 0.1)); [q.face([(-0.08, -0.088 - 0.2 * (h - 0.16), h), (0.02 + 0.02 * i, -0.088 - 0.2 * (h - 0.16), h), (0.02 + 0.02 * i, -0.090 - 0.2 * (h - 0.16), h + 0.01), (-0.08, -0.090 - 0.2 * (h - 0.16), h + 0.01)], INK, (0, 1, 0)) for i, h in enumerate((0.33, 0.305, 0.28))]


def radio(q, u, v, turn=0.0, tone=OAK, lit=True):
    q = q.at(u, v, 0, turn); q.box(-0.21, -0.10, 0, 0.21, 0.10, 0.27, tone); q.pin(-0.18, 0.04, 0.04, 0.24, "canvas#b79a62@0.5", 0.103); q.disc(0, 0, 0.271, 0.01, tone, 3); q.pin(0.07, 0.15, 0.18, 0.24, "paint#ffd28a@0!0.5" if lit else IVORY, 0.103); [q.box(0.085 + 0.06 * i, 0.10, 0.06, 0.115 + 0.06 * i, 0.12, 0.09, BLACK, "v- h-") for i in (0, 1)]


def telephone(q, u, v, turn=0.0, tone=BLACK):
    q = q.at(u, v, 0, turn); q.face([(-0.10, 0.10, 0.02), (0.10, 0.10, 0.02), (0.07, -0.04, 0.10), (-0.07, -0.04, 0.10)], tone, (0, 1, 1)); q.box(-0.10, -0.10, 0, 0.10, 0.10, 0.02, tone); q.box(-0.07, -0.09, 0.02, 0.07, -0.04, 0.10, tone); q.bar((-0.11, -0.05, 0.14), (0.11, -0.05, 0.14), 0.04, 0.03, tone, caps=True); [q.box(k * 0.11 - 0.025, -0.08, 0.10, k * 0.11 + 0.025, -0.02, 0.155, tone) for k in (-1, 1)]


def basket(q, u, v, r=0.22, high=0.28, full=None, tone="canvas#9a7a4a@0.5"): q.cyl(u, v, 0, high, r * 0.8, tone, 8, r, top=full or "paint#3a3026@0.3")


def suitcase(q, u, v, h=0.0, w=0.62, d=0.2, high=0.42, tone=0, turn=0.0, flat=False, tag=True):
    q = q.at(u, v, h, turn); c = ("canvas#6a4a32@0.35", "canvas#3a4a44@0.3", "canvas#7a5a4a@0.35", "canvas#49505a@0.3", "canvas#8a7a58@0.35", "canvas#5a2c2c@0.3")[tone % 6]
    if flat: high, d = d, high
    q.box(-w / 2, -d / 2, 0, w / 2, d / 2, high, c)
    for k in (-0.3, 0.3): q.pin(k * w - 0.02, 0.0, k * w + 0.02, high, "canvas#2e2018@0.3", d / 2 + 0.004); q.flat(k * w - 0.02, -d / 2, k * w + 0.02, d / 2, high + 0.004, "canvas#2e2018@0.3")
    if not flat: q.bar((-0.07, 0, high + 0.03), (0.07, 0, high + 0.03), 0.025, 0.02, "canvas#2e2018@0.3", caps=True)
    if tag: q.pin(-0.05, high * 0.35, 0.05, high * 0.35 + min(0.07, high * 0.4), PAPER, d / 2 + 0.006, 0.1)


def globeofearth(q, u, v, r=0.17):
    q = q.at(u, v); q.cyl(0, 0, 0, 0.03, 0.10, DARKWOOD, 7); q.rod((0, 0, 0.03), (0, 0, 0.10), 0.015, DARKWOOD); q.m.lathe([(0.0, 0.0), (r * 0.7, r * 0.29), (r, r), (r * 0.7, r * 1.71), (0.0, r * 2)], q.p(0, 0, 0.09), "paint#5d7f86@0.15", 9)
    for i in range(4): a = T3 * i / 4 + 0.4; q.face([(r * 1.02 * math.cos(a + t), r * 1.02 * math.sin(a + t), 0.09 + r * (1 + s)) for t, s in ((-0.25, 0.3), (0.3, 0.22), (0.2, -0.28), (-0.1, -0.35))], "paint#b59a62@0.15", (math.cos(a), math.sin(a), 0))


# Lost things, and things with wheels or strings.

def umbrella(q, u, v, h, tone=0, long=0.82, lean=(0.0, 0.0), hook=True):
    """Closed, hanging or standing with its point down at h."""
    c = BRIGHTS[tone % 8] if tone % 3 == 0 else "canvas#1e1f23@0.3"; a, b = (u, v, h), (u + lean[0], v + lean[1], h + long); p = lambda t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
    q.rod(p(0.05), p(0.70), 0.018, c, 4, 0.040); q.rod(p(0.70), p(0.98), 0.007, IRON)
    if hook: q.bar(p(0.97), (b[0] + 0.05, b[1], b[2] + 0.02), 0.02, 0.02, WOOD); q.bar((b[0] + 0.05, b[1], b[2] + 0.02), (b[0] + 0.075, b[1], b[2] - 0.05), 0.02, 0.02, WOOD)


def parasol(q, u, v, h, tone=0, r=0.52, tip=(0.0, 0.0), turn=0.0):
    """An open umbrella; h is its rim."""
    c, n = BRIGHTS[tone % 8], 8; top = (u + tip[0], v + tip[1], h + 0.22); ring = [(u + r * math.cos(T3 * i / n + turn), v + r * math.sin(T3 * i / n + turn), h - tip[0] * math.cos(T3 * i / n + turn) - tip[1] * math.sin(T3 * i / n + turn)) for i in range(n)]
    for i in range(n): q.both([ring[i], ring[(i + 1) % n], top], c if i % 2 or tone % 2 else "canvas#d8d0bc@0.3", (0, 0, 1))
    q.rod((top[0], top[1], top[2] + 0.05), (u - tip[0] * 1.6, v - tip[1] * 1.6, h - 0.55), 0.009, IRON)


def bicycle(q, u=0.0, v=0.0, h=0.0, turn=0.0, tone=0, flip=False, wheels=(1, 1)):
    """In the plane of u and h. `flip` stands it on its saddle, for mending; `wheels` leaves one out."""
    q = q.at(u, v, h, turn); y = (lambda t: 1.02 - t) if flip else (lambda t: t); r = 0.33; c = ("paint#7a2a2a@0.2", "paint#2f5563@0.2", "paint#3f5a3a@0.2", "paint#b08a3a@0.2", "paint#2a2a2c@0.2", "paint#8a8d8f@0.2")[tone % 6]
    for k, on in zip((-0.52, 0.52), wheels):
        if not on: continue
        n = 12; ring = lambda s: [(k + s * math.cos(T3 * i / n), y(r + s * math.sin(T3 * i / n))) for i in range(n)]; a, b = ring(r), ring(r - 0.032)
        for i in range(n): j = (i + 1) % n; q.both([(a[i][0], 0, a[i][1]), (a[j][0], 0, a[j][1]), (b[j][0], 0, b[j][1]), (b[i][0], 0, b[i][1])], BLACK, (0, 1, 0))
        for i in range(3): t = T3 * i / 6 + 0.2; s = r - 0.03; q.bar((k - s * math.cos(t), 0, y(r - s * math.sin(t))), (k + s * math.cos(t), 0, y(r + s * math.sin(t))), 0.004, 0.004, STEEL)
    bar = lambda a, b, w=0.028, m=c: q.bar((a[0], a[2] if len(a) > 2 else 0, y(a[1])), (b[0], b[2] if len(b) > 2 else 0, y(b[1])), w, w, m)
    bar((-0.52, r), (-0.12, 0.30)); bar((-0.12, 0.30), (-0.22, 0.80)); bar((-0.52, r), (-0.20, 0.74), 0.018); bar((-0.21, 0.74), (0.36, 0.78)); bar((-0.12, 0.30), (0.37, 0.70)); bar((0.36, 0.86), (0.52, r)); bar((0.33, 0.96), (0.37, 0.80), 0.022, STEEL); bar((0.33, 0.96, -0.24), (0.33, 0.96, 0.24), 0.022, BLACK)
    q.box(-0.36, -0.06, min(y(0.80), y(0.86)), -0.12, 0.06, max(y(0.80), y(0.86)), "canvas#33241c@0.3", ""); bar((-0.12, 0.22, 0.07), (-0.12, 0.38, -0.07), 0.02, STEEL)


def bear(q, u, v, h=0.0, turn=0.0, tone=0, size=1.0):
    """A toy bear that sits."""
    q = q.at(u, v, h, turn); c = ("canvas#9a7348@0.45", "canvas#6f5038@0.45", "canvas#c0a27a@0.45", "canvas#7d7f86@0.45", "canvas#b98d92@0.4")[tone % 5]; k = size
    ball = lambda a, d, e, r, t, n=6, w=1.0: q.m.lathe([(0.0, -r), (r * 0.8 * w, -r * 0.55), (r * w, 0.0), (r * 0.75 * w, r * 0.6), (0.0, r)], q.p(a * k, d * k, e * k), t, n) if False else q.m.lathe([(0.0, -r * k), (r * 0.9 * k, -r * 0.35 * k), (r * 0.85 * k, r * 0.4 * k), (0.0, r * k)], q.p(a * k, d * k, e * k), t, n)
    ball(0, 0, 0.12, 0.125, c, 7); ball(0, 0.02, 0.29, 0.095, c, 7); [ball(s * 0.075, 0.0, 0.37, 0.032, c, 4) for s in (-1, 1)]; ball(0, 0.10, 0.27, 0.036, "canvas#d8c39c@0.3", 5)
    for s in (-1, 1): q.rod((s * 0.07 * k, 0.05 * k, 0.05 * k), (s * 0.12 * k, 0.21 * k, 0.045 * k), 0.045 * k, c, 5); q.disc(0, 0, 0, 0.001, c, 3); q.rod((s * 0.10 * k, 0.02 * k, 0.20 * k), (s * 0.16 * k, 0.11 * k, 0.09 * k), 0.034 * k, c, 4); q.box((s * 0.034 - 0.009) * k, 0.10 * k, 0.305 * k, (s * 0.034 + 0.009) * k, 0.116 * k, 0.325 * k, BLACK, "v- h-")


def glove(q, u, h, tone=0, v=0.012, k=1.0, left=False, askew=0.0):
    """One glove, flat on a wall."""
    c, s = math.cos(askew), math.sin(askew); f = -1 if left else 1; m = BRIGHTS[tone % 8] if tone < 100 else "canvas#25262b@0.3"
    pos = lambda a, b: (u + (a * f * c - b * s) * k, h + (a * f * s + b * c) * k)
    for pts in (((-0.045, 0.0), (0.045, 0.0), (0.05, 0.10), (-0.05, 0.10)), ((0.04, 0.03), (0.095, 0.075), (0.085, 0.10), (0.045, 0.085))) + tuple(((a, 0.10), (a + 0.021, 0.10), (a + 0.018 + e, t), (a + 0.003 + e, t)) for a, t, e in ((-0.05, 0.155, -0.006), (-0.024, 0.18, -0.001), (0.002, 0.178, 0.002), (0.028, 0.16, 0.006))): q.shape([pos(*p) for p in pts], m, v)
    q.shape([pos(*p) for p in ((-0.05, -0.02), (0.05, -0.02), (0.05, 0.005), (-0.05, 0.005))], "canvas#d3c7a8@0.3", v + 0.001)


def fiddle(q, u=0.0, v=0.0, h=0.0, size=1.0, turn=0.0, tone="planks#7a3f1e@0.1", lean=0.0):
    """Violin to double bass: standing on its foot, front toward the viewer. size 1 is a cello, 1.2 m high."""
    q = q.at(u, v, h, turn); k = size; d = 0.12 * k; p = lambda a, b, c: (a * k, b * k - lean * c, c * k)
    low, high = oval(0, 0.26, 0.215, 0.20, 9, math.pi / 2), oval(0, 0.60, 0.165, 0.165, 9, math.pi / 2)
    for ring in (low, high, [(-0.12, 0.30), (0.12, 0.30), (0.11, 0.58), (-0.11, 0.58)]):
        q.face([p(a, 0.12, c) for a, c in ring], tone, (0, 1, 0)); q.face([p(a, 0, c) for a, c in ring], tone, (0, -1, 0)); mu, mh = sum(a for a, _ in ring) / len(ring), sum(c for _, c in ring) / len(ring)
        for (a, c), (e, f) in zip(ring, ring[1:] + ring[:1]): q.face([p(a, 0, c), p(e, 0, f), p(e, 0.12, f), p(a, 0.12, c)], "planks#5a2c16@0.15", ((a + e) / 2 - mu, 0, (c + f) / 2 - mh))
    q.bar(p(0, 0.135, 0.42), p(0, 0.10, 1.12), 0.045 * k, 0.03 * k, "planks#1d1512@0.1", up=(0, 1, 0)); q.bar(p(0, 0.10, 1.10), p(0, 0.05, 1.22), 0.035 * k, 0.05 * k, tone, up=(0, 1, 0), caps=True); q.bar(p(-0.05, 0.135, 0.36), p(0.05, 0.135, 0.36), 0.012 * k, 0.05 * k, LUMBER)
    for s in (-1, 1): q.shape([(s * 0.075 * k - 0.006, 0.33 * k), (s * 0.075 * k + 0.006, 0.33 * k), (s * 0.06 * k + 0.006, 0.45 * k), (s * 0.06 * k - 0.006, 0.45 * k)], BLACK, 0.122 * k) if not lean else None
    q.rod(p(0, 0.06, -0.12), p(0, 0.06, 0.08), 0.008, STEEL)


def horn(q, u, v, h=0.0, turn=0.0, long=0.5, r=0.07, tone="steel#b8903e@0.25"):
    """A trumpet or a trombone lying along u."""
    q = q.at(u, v, h, turn); q.rod((-long / 2, 0, r), (long * 0.25, 0, r), 0.009, tone, 4); q.rod((long * 0.25, 0, r), (long / 2, 0, r), 0.012, tone, 7, r); q.rod((-long * 0.3, 0.05, r * 0.5), (long * 0.2, 0.05, r * 0.5), 0.009, tone); [q.rod((a, 0.02, r * 0.3), (a, 0.02, r * 1.9), 0.012, tone, 4) for a in (-0.05, 0.0, 0.05)]


def tuba(q, u, v, h=0.0, turn=0.0, tone="steel#b8903e@0.25", k=1.0):
    q = q.at(u, v, h, turn); q.m.lathe([(0.06 * k, 0.0), (0.10 * k, 0.12 * k), (0.09 * k, 0.5 * k), (0.13 * k, 0.78 * k), (0.24 * k, 0.95 * k)], q.o, tone, 9); q.m.lathe([(0.05 * k, 0.6 * k), (0.11 * k, 0.78 * k), (0.235 * k, 0.945 * k)][::-1], q.o, "steel#6a5224@0.3", 9)
    ring = [(0.17 * k * math.cos(T3 * i / 8) + 0.12 * k, 0.03 * k, 0.32 * k + 0.24 * k * math.sin(T3 * i / 8)) for i in range(8)]; [q.rod(a, b, 0.022 * k, tone, 4) for a, b in zip(ring, ring[1:] + ring[:1])]


def drum(q, u, v, r=0.3, high=0.34, h=0.0, tone="paint#7a2a2a@0.2", n=10): q.cyl(u, v, h, h + high, r, tone, n, top="canvas#dfd6c0@0.2"); [q.cyl(u, v, h + a, h + a + 0.03, r + 0.012, STEEL if tone != STEEL else BRASS, n, open_=True) for a in (0.02, high - 0.05)]


def timpani(q, u, v, r=0.36): q.m.lathe([(0.05, 0.28), (0.24, 0.40), (r, 0.66), (r, 0.80)], q.p(u, v, 0), "steel#a8663a@0.25", 10); q.disc(u, v, 0.80, r, "canvas#dfd6c0@0.2", 10); [q.rod((u + 0.30 * math.cos(T3 * i / 3), v + 0.30 * math.sin(T3 * i / 3), 0), (u + 0.12 * math.cos(T3 * i / 3), v + 0.12 * math.sin(T3 * i / 3), 0.40), 0.018, IRON) for i in range(3)]


def harp(q, u, v, turn=0.0, tone="planks#b08a4a@0.15"):
    q = q.at(u, v, 0, turn); q.bar((-0.36, 0, 0.12), (0.30, 0, 1.40), 0.16, 0.09, tone); q.bar((-0.36, 0, 0.08), (-0.44, 0, 1.72), 0.06, 0.06, tone); q.bar((-0.44, 0, 1.70), (-0.05, 0, 1.48), 0.05, 0.09, tone, caps=True); q.bar((-0.05, 0, 1.48), (0.31, 0, 1.42), 0.05, 0.09, tone); q.box(-0.5, -0.14, 0, -0.2, 0.14, 0.10, tone)
    for i in range(9): t = i / 8; a = (-0.38 + 0.62 * t, 0.0, 0.18 + 1.12 * t); b = (-0.40 + 0.66 * t, 0.0, 1.66 - 0.24 * t); q.bar(a, b, 0.004, 0.004, "paint#d9cfae@0.1", up=(0, 1, 0))


def stand(q, u, v, turn=0.0, sheet=True, high=1.05):
    """A music stand."""
    q = q.at(u, v, 0, turn); q.rod((0, 0, 0.12), (0, 0, high), 0.010, IRON); [q.rod((0, 0, 0.14), (0.22 * math.cos(T3 * i / 3), 0.22 * math.sin(T3 * i / 3), 0), 0.008, IRON) for i in range(3)]; q.both([(-0.24, 0.05, high - 0.06), (0.24, 0.05, high - 0.06), (0.24, -0.08, high + 0.24), (-0.24, -0.08, high + 0.24)], IRON, (0, 1, 0.4))
    if sheet:
        q.face([(-0.21, 0.056, high - 0.04), (0.21, 0.056, high - 0.04), (0.21, -0.052, high + 0.21), (-0.21, -0.052, high + 0.21)], PAPER, (0, 1, 0.4))
        for i in range(4): a = 0.02 + 0.055 * i; f = lambda t: (0.058 - 0.432 * t, high - 0.04 + t); y0, y1 = f(a), f(a + 0.012); [q.face([(s * 0.105 - 0.085, y0[0], y0[1]), (s * 0.105 + 0.085, y0[0], y0[1]), (s * 0.105 + 0.085, y1[0], y1[1]), (s * 0.105 - 0.085, y1[0], y1[1])], INK, (0, 1, 0.4)) for s in (-1, 1)]


def telescope(q, u, v, aim=0.0, up=0.12, high=1.35, tone="steel#a8874a@0.3"):
    """On a wooden tripod; `aim` turns it, and it looks along -v of its own frame."""
    q = q.at(u, v, 0, aim); [q.bar((0.46 * math.cos(T3 * i / 3 + math.pi / 2), 0.46 * math.sin(T3 * i / 3 + math.pi / 2), 0), (0, 0, high - 0.05), 0.04, 0.03, OAK) for i in range(3)]; q.cyl(0, 0, high - 0.07, high + 0.02, 0.05, IRON, 6)
    f = lambda t: (0.0, -t, high + 0.06 + t * up); q.rod(f(-0.45), f(0.1), 0.035, tone, 8); q.rod(f(0.1), f(0.75), 0.055, tone, 8); q.rod(f(0.75), f(0.82), 0.066, BLACK, 8); q.rod(f(-0.52), f(-0.45), 0.022, BLACK, 6)


def ladder(q, a, b, wide=0.42, rungs=7, tone=LUMBER):
    """Leaning from a to b, both in the pen's frame."""
    for k in (-1, 1): q.bar((a[0] + k * wide / 2, a[1], a[2]), (b[0] + k * wide / 2, b[1], b[2]), 0.035, 0.06, tone)
    for i in range(rungs): t = (i + 0.7) / (rungs + 0.4); q.bar((a[0] - wide / 2, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), (a[0] + wide / 2, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), 0.03, 0.03, tone)


def frame(q, u, h, w, high, draw=None, field="paint#cfc4a6@0.1", tone=DARKWOOD, mount=True):
    """A framed picture. `draw(q, u, h, w, high, v)` paints it inside."""
    q.box(u - w / 2, 0, h, u + w / 2, 0.03, h + high, tone, "v-"); q.pin(u - w / 2 + 0.03, h + 0.03, u + w / 2 - 0.03, h + high - 0.03, PAPER if mount else field, 0.032); e = 0.08 if mount else 0.03
    if mount: q.pin(u - w / 2 + e, h + e, u + w / 2 - e, h + high - e, field, 0.034)
    if draw: draw(q, u, h + e, w - 2 * e, high - 2 * e, 0.037)


def portrait(q, u, h, w=0.6, high=0.78, seed=1, tone=DARKWOOD):
    """A person nobody can name, in dark oil."""
    r = dice(seed * 13); c = [("paint#3b352c@0.1", "paint#4a3c30@0.1", "paint#2f3a38@0.1", "paint#54483a@0.1")[int(next(r) * 3.99)], ("paint#1f1d1c@0.1", "paint#3a2424@0.1", "paint#24303a@0.1")[int(next(r) * 2.99)], ("paint#c49a78@0.1", "paint#8a6248@0.1", "paint#d8b698@0.1", "paint#6a4a38@0.1")[int(next(r) * 3.99)], ("paint#2a1f18@0.1", "paint#b8b2a6@0.1", "paint#5a3a24@0.1")[int(next(r) * 2.99)]]
    def draw(q, u, h, w, high, v):
        x = u + (next(r) - 0.5) * 0.1 * w; q.shape([(x - 0.40 * w, h), (x + 0.40 * w, h), (x + 0.36 * w, h + 0.30 * high), (x + 0.12 * w, h + 0.42 * high), (x - 0.12 * w, h + 0.42 * high), (x - 0.36 * w, h + 0.30 * high)], c[1], v)
        q.shape([(x - 0.08 * w, h + 0.42 * high), (x + 0.08 * w, h + 0.42 * high), (x, h + 0.20 * high)], IVORY, v + 0.001); q.shape(oval(x, h + 0.66 * high, 0.17 * w, 0.18 * high, 9), c[3], v + 0.001); q.shape(oval(x, h + 0.60 * high, 0.14 * w, 0.165 * high, 9), c[2], v + 0.002)
    frame(q, u, h, w, high, draw, c[0], tone, mount=False)


def bags(b, name, x0, y0, x1, y1, z, high, storey, set_=None, tone="canvas#a08f68@0.45", seed=1):
    """A wall of sandbags that stops bullets. Returns a pen on its top."""
    m = b.part(name, x0, y0, x1, y1, z, z + high, storey, set_, build="concrete"); w, d = x1 - x0, y1 - y0; q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z, 0.0 if w >= d else math.pi / 2); w, d = max(w, d), min(w, d); r = dice(seed); rows = max(1, round(high / 0.17)); step = high / rows
    for j in range(rows):
        n = max(1, round(w / 0.52)); off = 0.25 if j % 2 else 0.0; edges = [-w / 2] + [min(w / 2, -w / 2 + w * (i + off) / n) for i in range(1, n + 1)]
        if edges[-1] < w / 2 - 0.05: edges.append(w / 2)
        for a, c in zip(edges, edges[1:]):
            if c - a < 0.08: continue
            h0, h1, t = j * step, (j + 1) * step + 0.015, (tone, "canvas#94835e@0.45", "canvas#aa9a74@0.45")[int(next(r) * 2.99)]; e = 0.05
            for s in (-1, 1): q.face([(a + 0.01, s * (d / 2 - e), h0), (c - 0.01, s * (d / 2 - e), h0), (c - 0.03, s * d / 2, (h0 + h1) / 2), (a + 0.03, s * d / 2, (h0 + h1) / 2)], t, (0, s, -0.3)); q.face([(a + 0.03, s * d / 2, (h0 + h1) / 2), (c - 0.03, s * d / 2, (h0 + h1) / 2), (c - 0.01, s * (d / 2 - e), h1), (a + 0.01, s * (d / 2 - e), h1)], t, (0, s, 0.4))
            if j == rows - 1: q.face([(a, -d / 2 + e, h1), (c, -d / 2 + e, h1), (c, d / 2 - e, h1), (a, d / 2 - e, h1)], t, (0, 0, 1))
            for s, k in ((-1, a), (1, c)):
                if abs(abs(k) - w / 2) < 0.02: q.face([(k, -d / 2, h0), (k, d / 2, h0), (k, d / 2, h1), (k, -d / 2, h1)], t, (s, 0, 0))
    return Pen(m, q.o[0], q.o[1], z + high, q.turn)


def rifle(q, a, b, tone="planks#5a3a22@0.2"):
    """From butt a to muzzle b."""
    at = lambda t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3)); q.bar(at(0), at(0.34), 0.035, 0.09, tone, caps=True); q.bar(at(0.30), at(0.72), 0.035, 0.05, tone); q.rod(at(0.32), at(1.0), 0.011, "steel#3a3c40@0.3", 4)
