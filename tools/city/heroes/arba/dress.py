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

    def room(self, windows=True, near=1.0, flat=None, bounds=None, open=True, yard=False, court=False, behind=False, front=False):
        """Who can see this room. `flat` names the home it belongs to and `bounds` (x0, y0, x1, y1) is that home's outline.

        Inside a home only that home is drawn, and the corridor. From the corridor a home shows close by, if its door is `open`.
        From outdoors nothing indoors shows, because window glass has a painted room behind it, unless `windows` says one can look in.
        A broken panel opens everything around it. `near` scales how far away it shows."""
        r = dict(floor=round(self.b.info["origin"][1] + self.z, 2), near=near)
        if yard:
            r["yard"] = 1  # outdoors: seen from anywhere, also through an open door upstairs
        if windows:
            r["windows"] = 1
        if front:
            r["front"] = 1  # on the outside of the block: seen from the yards and from other blocks
        if behind:
            r["behind"] = 1  # further in than one can see through the flat's door
        if court:
            r["court"] = 1  # can be seen through the windows towards the court
        if flat:
            r["flat"] = flat
            r["open"] = int(open)
        if bounds:
            r["bounds"] = [round(min(bounds[0], bounds[2]), 2), round(min(bounds[1], bounds[3]), 2), round(max(bounds[0], bounds[2]), 2), round(max(bounds[1], bounds[3]), 2)]
        self.b.prop_rooms[self.cell] = r
        return self

    def block(self, name, x, y, turn, w, d, h, panel, back=0.0, z=0.0):
        """Collision without a panel of its own: a plain box inside the piece, which the compiler makes solid."""
        from lib import M
        m = M().place(x, y, self.z + z, turn)
        i = 0.035
        # Two specks in opposite corners: the compiler makes the box they span solid, and nothing of it can be seen.
        a, c = (-w / 2 + i, back + i, 0.02), (w / 2 - i, back + d - i, h - 0.03)
        for p, e in ((a, 0.002), (c, -0.002)):
            m.poly([p, (p[0] + e, p[1], p[2]), (p[0], p[1] + e, p[2])], "paint#3a3835@0")
            m.poly([p, (p[0], p[1] + e, p[2]), (p[0], p[1], p[2] + e)], "paint#3a3835@0")
        o = self.b.attach(name, m, panel)
        o["furniture"] = 1

    def raw(self, name, x, y, z, turn, panel, tint=None, scale=1.0, rx=0.0, ry=0.0, depth="home"):
        if name == "backpack_slump" and not tint:
            # Its cloth is white and waits for a tone. The place decides, so that a new build gives the same one.
            tint = ("#39506b", "#2f3a33", "#6b2f33", "#3a3a3f", "#7a6a48", "#4a3f5c")[int(abs(x) * 10 + abs(y) * 7 + z * 3) % 6]
        X, Y, Z = self.b.world(x, y, z)
        self.b.props.append([name, round(X, 3), round(Y, 3), round(Z, 3), round((self.b.info["yaw"] + turn) % math.tau, 4), round(math.radians(rx), 4), round(math.radians(ry), 4), scale,
                             tone(tint) if tint else 0, panel, self.cell, DEPTH[depth]] + ([self.set] if self.set else []))
        return Spot(self, x, y, z, turn, panel)

    def put(self, name, x, y, turn=0.0, z=0.0, solid=None, on=None, health=None, label=None, back=0.0, build="woodFloor", loose=False, shift=0.0, **kw):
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
            pts = [(x + a * c - e * q, y + a * q + e * c) for a in (shift - w / 2, shift + w / 2) for e in (back, back + d)]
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
        # Clear of the paint, which lies 5 mm in front of the wall
        return self.raw(name, x - math.sin(turn) * 0.0065, y + math.cos(turn) * 0.0065, self.z + z, turn, best, **kw)

    def ceiling(self, name, x, y, clear=2.85, turn=0.0, **kw):
        b = self.b
        over = next((r[5] for r in b.rects if r[0] == self.floor + 1 and r[1] <= x <= r[3] and r[2] <= y <= r[4]), None) or b.floor_at(x, y, self.floor)
        return self.raw(name, x, y, self.z + clear, turn, over, **kw)


def paint(b, only=("drywall#", "paint#dcd8ce", "paint#4f6f78", "paint#3f6d74")):
    """Smooth paint over every indoor wall. The shared plaster is made for old houses: from half a metre it looks like stone.

    Each painted face of a panel becomes a thin sheet of the same outline 5 mm in front of it, drawn with the prop library, and goes with the panel."""
    import hashlib
    import numpy as np
    from pathlib import Path
    kinds, made = set(), 0
    for name, p in list(b.panels.items()):
        if p["kind"] not in ("wall", "partition") or not p["obj"].faces or p["size"][1] < 1.4:
            continue
        groups = {}
        for pts, spec, _ in p["obj"].faces:
            if not spec.startswith(only) or max(q[1] for q in pts) - min(q[1] for q in pts) > 0.002:
                continue
            i = max(range(1, len(pts) - 1), key=lambda i: abs(_area(pts[0], pts[i], pts[i + 1])))
            up = _area(pts[0], pts[i], pts[i + 1])
            if abs(up) < 1e-6 or (p["kind"] == "wall" and up < 0) or (name, -1 if up > 0 else 1) in getattr(b, "lined", ()):
                continue  # the outside of an outer wall keeps its siding
            groups.setdefault((up > 0, "wallpaint#" + spec.split("#")[1][:6]), []).append(pts)
        for (front, spec), polys in groups.items():
            side = -1 if front else 1
            P = [(round(q[0], 3), round(q[1] + side * 0.005, 4), round(q[2], 3)) for pts in polys for j in range(1, len(pts) - 1) for q in (pts[0], pts[j], pts[j + 1])]
            key = "skin-" + hashlib.sha1(repr((P, spec)).encode()).hexdigest()[:12]
            if key not in kinds:
                kinds.add(key)
                n, data = len(P), {}
                for lod in (0, 1):
                    data.update({f"p{lod}": np.array(P, np.float32), f"n{lod}": np.tile(np.array([0, side, 0], np.float32), (n, 1)), f"u{lod}": np.array([(q[0], q[2]) for q in P], np.float32), f"m{lod}": np.zeros(n // 3, np.int32), f"a{lod}": np.ones(n, np.float32)})
                np.savez(Path("/tmp/arba/props") / f"{key}.npz", specs=json.dumps([spec]), size=np.array(P).max(0) - np.array(P).min(0), **data)
            c = p["centre"]
            d = Dress(b, f"walls {p['storey']}{'e' if c.x > 0 else 'w'}{'s' if c.y > 0 else 'n'}", p["storey"]).room(windows=False, near=0.8)
            d.raw(key, c.x, c.y, c.z, p["obj"].turn, name, depth="big")
            made += 1
    print(f"{made} painted faces of {len(kinds)} shapes")


def _area(a, b, c):
    return (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])


def _doors(b):
    """Tells the client where the ways are and through which door a flat is seen, see arba-props/see.mjs."""
    if not getattr(b, "hall_frames", None):
        return None
    from ways import spaces
    area, oy = {w: [round(v, 2) for v in box] for w, box in spaces(b).items()}, b.info["origin"][1]
    for cell, r in b.prop_rooms.items():
        name = cell.split()
        if name[0] == "corridor":
            r["way"] = name[2]
        elif name[0] == "stairs":
            r["way"] = "stairs" + name[1].split(".")[0]
        elif "flat" in r and "bounds" in r:
            x0, y0, x1, y1 = r["bounds"]
            for (s, side, _), (x, y) in b.doors.items():
                if abs(oy + s * 3.25 - r["floor"]) < 0.5 and x0 - 0.3 < x < x1 + 0.3 and y0 - 0.3 < y < y1 + 0.3 and min(abs(x - x0), abs(x - x1), abs(y - y0), abs(y - y1)) < 0.3:
                    r["door"], r["way"] = [round(x, 2), round(y, 2)], {-1: "n", 1: "s"}.get(side, side)
    # Each room's outline in the block's own axes, from what stands in it
    for row in b.props:
        r = b.prop_rooms.get(row[10])
        if r is not None and not r.get("yard") and not r.get("front"):
            x, y = b.local(row[1], row[3])
            o = r.setdefault("box", [x, y, x, y])
            r["box"] = [min(o[0], x), min(o[1], y), max(o[2], x), max(o[3], y)]
    for r in b.prop_rooms.values():
        if "box" in r:
            r["box"] = [round(v, 2) for v in r["box"]]
    return area


def write(b, ids):
    import json
    if not getattr(b, "props", None):
        return
    paint(b)
    ways = _doors(b)
    rows = [p[:9] + [ids[p[9]]] + p[10:] for p in b.props]
    (b.folder / "props.json").write_text(json.dumps(dict(slug=b.info["slug"], panels=len(ids), origin=b.info["origin"], yaw=b.info["yaw"], outline=[round(v, 2) for v in (min(p[0] for p in b.ring), min(p[1] for p in b.ring), max(p[0] for p in b.ring), max(p[1] for p in b.ring))], top=round(b.levels * 3.25, 2), **({} if getattr(b, "hall_frames", None) else {"court": False}), **({"ways": ways} if ways else {}), **({"shows": b.shows} if getattr(b, "shows", None) else {}), rooms=b.prop_rooms, props=rows), separators=(",", ":")) + "\n")
    print(f"{len(rows)} props of {len({p[0] for p in rows})} kinds")
