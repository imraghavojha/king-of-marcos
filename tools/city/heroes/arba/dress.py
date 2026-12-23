"""Puts pieces of the prop library (tools/city/heroes/arba-props) into a block. The client draws them, the panels made here stop people.

    d = Dress(b, "home", floor=2)
    bed = d.put("bedframe", x, y, R["down"], solid=(1.05, 2.0, 0.6))
    bed.add("pillow_head", 0, 0.3, 0.57)       in the piece's own axes: right, forward, up
    d.wall("poster_space", x, y, R["right"], 1.2)
"""
import json
import math

DEPTH = {"big": 0, "home": 1, "small": 2}


def tone(hex_):
    """A colour as factors on the stored square root tint."""
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [round(math.sqrt(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92), 3) for v in c]


class Spot:
    """Where a piece stands, for the things on and around it."""

    def __init__(self, d, x, y, z, turn, panel):
        self.d, self.x, self.y, self.z, self.turn, self.panel = d, x, y, z, turn, panel

    def at(self, u, v):
        c, s = math.cos(self.turn), math.sin(self.turn)
        return self.x + u * c - v * s, self.y + u * s + v * c

    def add(self, name, u=0.0, v=0.0, h=0.0, turn=0.0, **kw):
        """turn, rx and ry in degrees."""
        x, y = self.at(u, v)
        return self.d.raw(name, x, y, self.z + h, self.turn + math.radians(turn), self.panel, **kw)


class Dress:
    def __init__(self, b, cell, floor=0, pitch=3.25, set=None):
        self.b, self.cell, self.floor, self.pitch, self.set = b, cell, floor, pitch, set
        self.z = floor * pitch
        if not hasattr(b, "props"):
            b.props, b.prop_rooms = [], {}

    def room(self, windows=True, near=1.0):
        """Drawn only from this storey, or from up to 14 m above and below when it has windows. `near` scales how far away it shows."""
        self.b.prop_rooms[self.cell] = dict(floor=round(self.b.info["origin"][1] + self.z, 2), windows=windows, near=near)
        return self

    def block(self, name, x, y, turn, w, d, h, panel, back=0.0, z=0.0):
        """Collision without a panel of its own: a plain box inside the piece, which the compiler makes solid."""
        from lib import M
        m = M().place(x, y, self.z + z, turn)
        i = 0.035
        m.box((-w / 2 + i, back + i, 0.02), (w / 2 - i, back + d - i, h - 0.03), "paint#3a3835@0")
        o = self.b.attach(name, m, panel)
        o["furniture"] = 1

    def raw(self, name, x, y, z, turn, panel, tint=None, scale=1.0, rx=0.0, ry=0.0, depth="home"):
        X, Y, Z = self.b.world(x, y, z)
        self.b.props.append([name, round(X, 3), round(Y, 3), round(Z, 3), round((self.b.info["yaw"] + turn) % math.tau, 4), round(math.radians(rx), 4), round(math.radians(ry), 4), scale,
                             tone(tint) if tint else 0, panel, self.cell, DEPTH[depth]] + ([self.set] if self.set else []))
        return Spot(self, x, y, z, turn, panel)

    def put(self, name, x, y, turn=0.0, z=0.0, solid=None, on=None, health=None, label=None, back=0.0, build="woodFloor", loose=False, **kw):
        """Stands on the floor. `solid` = (width, depth, height) from the back of the piece forwards, or None for what people walk over."""
        b = self.b
        base = self.z + z
        panel = on or b.floor_at(x, y, self.floor)
        kw.setdefault("depth", "big" if solid else "home")
        if solid and loose:
            self.block(f"{self.cell} {name} {len(b.props)}", x, y, turn, *solid, panel, back, z)
        elif solid:
            w, d, h = solid
            c, q = math.cos(turn), math.sin(turn)
            pts = [(x + a * c - e * q, y + a * q + e * c) for a in (-w / 2, w / 2) for e in (back, back + d)]
            lo, hi = (min(p[0] for p in pts), min(p[1] for p in pts)), (max(p[0] for p in pts), max(p[1] for p in pts))
            name_ = label or f"{self.cell} {name}"
            while name_ in b.panels:
                name_ += "+"
            b.low(name_, lo, hi, base, self.floor, h, supports=panel, health=health, build=build)
            panel = name_
        return self.raw(name, x, y, base, turn, panel, **kw)

    def wall(self, name, x, y, turn, z=0.0, **kw):
        """Hangs on the nearest wall. x, y is a point on its face."""
        from rooms import _gap
        b = self.b
        best = min((n for n, p in b.panels.items() if p["storey"] == self.floor and p["kind"] in ("wall", "partition") and p["size"][1] > 2), key=lambda n: _gap(b.panels[n], x, y))
        return self.raw(name, x, y, self.z + z, turn, best, **kw)

    def ceiling(self, name, x, y, clear=2.85, turn=0.0, **kw):
        b = self.b
        over = next((r[5] for r in b.rects if r[0] == self.floor + 1 and r[1] <= x <= r[3] and r[2] <= y <= r[4]), None) or b.floor_at(x, y, self.floor)
        return self.raw(name, x, y, self.z + clear, turn, over, **kw)


def skin(b, name, side, spec, off=0.004):
    """Paint on one side of an upright panel, as a piece of its own shape. side 1 is outdoors or +y, -1 the other."""
    import numpy as np
    p = b.panels[name]
    L, h, t = p["size"]
    w, h, y = L / 2, h / 2, side * (t / 2 + off)
    hole = p["obj"].get("opening")
    rects = [(-w, -h, w, h)]
    if hole:
        x0, z0, x1, z1 = max(hole[0], -w), max(hole[1], -h), min(hole[2], w), min(hole[3], h)
        rects = [(-w, -h, x0, h), (x1, -h, w, h), (x0, -h, x1, z0), (x0, z1, x1, h)]
    P, N, U = [], [], []
    for a, c, d, e in rects:
        if d - a < 0.004 or e - c < 0.004:
            continue
        q = [(a, y, c), (d, y, c), (d, y, e), (a, y, e)]
        if side > 0:
            q = q[::-1]
        for i in (0, 1, 2, 0, 2, 3):
            P.append(q[i]); N.append((0, side, 0)); U.append((q[i][0], q[i][2]))
    n = len(P)
    if not n:
        return
    key = f"skin-{b.info['slug']}-{name}-{side}"
    from pathlib import Path
    data = {}
    for lod in (0, 1):
        data.update({f"p{lod}": np.array(P, np.float32), f"n{lod}": np.array(N, np.float32), f"u{lod}": np.array(U, np.float32), f"m{lod}": np.zeros(n // 3, np.int32), f"a{lod}": np.ones(n, np.float32)})
    np.savez(Path("/tmp/arba/props") / f"{key}.npz", specs=json.dumps([spec]), size=np.array(P).max(0) - np.array(P).min(0), **data)
    return key


def paint(d, names, spec, sides=(1, -1)):
    for n in names:
        p = d.b.panels[n]
        for side in sides:
            key = skin(d.b, n, side, spec)
            if key:
                c = p["centre"]
                d.raw(key, c.x, c.y, c.z, p["obj"].turn, n, depth="big")


def write(b, ids):
    import json
    if not getattr(b, "props", None):
        return
    rows = [p[:9] + [ids[p[9]]] + p[10:] for p in b.props]
    (b.folder / "props.json").write_text(json.dumps(dict(slug=b.info["slug"], panels=len(ids), rooms=b.prop_rooms, props=rows), separators=(",", ":")) + "\n")
    print(f"{len(rows)} props of {len({p[0] for p in rows})} kinds")
