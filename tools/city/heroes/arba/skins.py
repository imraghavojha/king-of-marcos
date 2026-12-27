"""Linings: paint, boards, skirting, floors and ceilings laid a few millimetres over the building, drawn with the prop library.

line_walls() works for any block: `find(storey, x, y)` says what the wall at that spot looks into, as a Look, or None.
"""
import hashlib
import json
import math
from collections import namedtuple
from pathlib import Path

import numpy as np

TRIM, DARKWOOD = "enamel#dcd7ca", "walnut#6b4a35"
# d: the Dress whose cell shows it. low: surface of the lower wall up to `high`. rail and skirt: surfaces or None.
Look = namedtuple("Look", "key d paint low high rail skirt cornice")


class Skin:
    """Flat things made here instead of in Blender: boards, skirting, floors. Equal shapes are stored once."""

    def __init__(self):
        self.P, self.N, self.U, self.A, self.M, self.specs = [], [], [], [], [], []

    def quad(self, pts, n, spec, uv, ao=(1, 1, 1, 1)):
        if spec not in self.specs:
            self.specs.append(spec)
        e1, e2 = np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])
        order = (0, 1, 2, 0, 2, 3) if np.dot(np.cross(e1, e2), n) > 0 else (0, 2, 1, 0, 3, 2)
        for i in order:
            self.P.append(pts[i]); self.N.append(n); self.U.append(uv[i]); self.A.append(ao[i])
        self.M += [self.specs.index(spec)] * 2

    def box(self, lo, hi, spec, skip=""):
        (a, b, c), (d, e, f) = lo, hi
        for key, n, pts, uv in (("s", (0, -1, 0), [(a, b, c), (d, b, c), (d, b, f), (a, b, f)], (0, 2)), ("n", (0, 1, 0), [(a, e, c), (d, e, c), (d, e, f), (a, e, f)], (0, 2)),
                                ("w", (-1, 0, 0), [(a, b, c), (a, e, c), (a, e, f), (a, b, f)], (1, 2)), ("e", (1, 0, 0), [(d, b, c), (d, e, c), (d, e, f), (d, b, f)], (1, 2)),
                                ("b", (0, 0, -1), [(a, b, c), (d, b, c), (d, e, c), (a, e, c)], (0, 1)), ("t", (0, 0, 1), [(a, b, f), (d, b, f), (d, e, f), (a, e, f)], (0, 1))):
            if key not in skip:
                self.quad(pts, n, spec, [(p[uv[0]], p[uv[1]]) for p in pts])

    def save(self):
        if not self.P:
            return None
        P, n = np.round(np.array(self.P, np.float32), 4), len(self.P)
        key = "skin-" + hashlib.sha1(P.tobytes() + np.round(np.array(self.U, np.float32), 3).tobytes() + repr((self.specs, self.M)).encode()).hexdigest()[:12]
        data = {}
        for lod in (0, 1):
            data.update({f"p{lod}": P, f"n{lod}": np.array(self.N, np.float32), f"u{lod}": np.array(self.U, np.float32), f"m{lod}": np.array(self.M, np.int32), f"a{lod}": np.array(self.A, np.float32)})
        np.savez(Path("/tmp/arba/props") / f"{key}.npz", specs=json.dumps(self.specs), size=P.max(0) - P.min(0), **data)
        return key


def line_walls(b, find, ceiling, names, pitch=3.25):
    """Paint, skirting, lower wall with a rail, casings and a cornice on every wall face `find` has a look for. A wall that borders on two rooms changes between them."""
    made = set()
    b.lined = getattr(b, "lined", set())
    for name, p in list(b.panels.items()):
        if p["kind"] not in ("wall", "partition") or p["size"][1] < 1.55 or not name.startswith(names):
            continue
        full, ceiling = ceiling, min(ceiling, p["size"][1])  # a partition may end below the ceiling
        W, T = p["size"][0] / 2, p["size"][2] / 2
        c, turn, storey = p["centre"], p["obj"].turn, p["storey"]
        ux, uy = math.cos(turn), math.sin(turn)
        hole = p["obj"].get("opening")
        z0 = storey * pitch - c.z  # the floor in the panel's own axes
        for side in ((1, -1) if p["kind"] == "partition" else (-1,)):
            nx, ny = -uy * side, ux * side
            steps = max(2, round(2 * W / 0.04))
            at = [find(storey, c.x + ux * u + nx * (T + 0.12), c.y + uy * u + ny * (T + 0.12)) for u in (-W + 2 * W * (i + 0.5) / steps for i in range(steps))]
            key = [a and a.key for a in at]
            spans, k = [], 0
            while k < steps:
                q = k
                while q < steps and key[q] == key[k]:
                    q += 1
                if at[k]:
                    spans.append((-W + 2 * W * k / steps, -W + 2 * W * q / steps, at[k]))
                k = q
            for lo, hi, look in spans:
                s, n, f = Skin(), (0, side, 0), side * T

                def slab(x0, x1, za, zb, deep, spec, skip=""):
                    x0, x1 = max(x0, lo), min(x1, hi)
                    if spec and x1 - x0 > 0.01:
                        a, e = sorted((f, f + side * deep))
                        s.box((x0, a, z0 + za), (x1, e, z0 + zb), spec, skip + ("s" if side > 0 else "n") + "b" * (za == 0))

                def sheet(x0, x1, za, zb, off, spec, ao=None):
                    if ao is None:  # darker towards the ceiling, the same at one height on every piece of wall
                        cut = full - 1.0
                        if za < cut < zb:
                            sheet(x0, x1, za, cut, off, spec)
                            za = cut
                        ao = [1 - 0.25 * max(0, v - cut) for v in (za, za, zb, zb)]
                    x0, x1 = max(x0, lo), min(x1, hi)
                    if x1 - x0 > 0.01 and zb - za > 0.01:
                        y = f + side * off
                        pts = [(x0, y, z0 + za), (x1, y, z0 + za), (x1, y, z0 + zb), (x0, y, z0 + zb)]
                        s.quad(pts, n, spec, [(q[0] + W, q[2] - z0) for q in pts], ao)
                door = hole and hole[1] < z0 + 0.3
                runs = [(lo, hi, None)] if not hole else [(lo, hole[0], None), (hole[2], hi, None)] if door else [(lo, hole[0], None), (hole[0], hole[2], hole[1] - z0), (hole[2], hi, None)]
                for x0, x1, cap in runs:
                    top = min(look.high, cap - 0.06) if cap else look.high
                    if look.low:
                        sheet(x0, x1, 0.12, top, 0.010, look.low, (0.62, 0.62, 1, 1))
                    slab(x0, x1, 0, 0.13, 0.022, look.skirt, "we")
                    if not cap:
                        if look.low:
                            slab(x0, x1, top - 0.01, top + 0.045, 0.026, look.rail, "we")
                        sheet(x0, x1, top if look.low else 0.1, ceiling, 0.006, look.paint)
                if hole:
                    a, z, e, t = hole[0], max(0, hole[1] - z0), hole[2], hole[3] - z0
                    sheet(a, e, t, ceiling, 0.006, look.paint)
                    if e - a < 2.6:
                        for q in ((a - 0.075, a, z, t), (e, e + 0.075, z, t), (a - 0.075, e + 0.075, t, t + 0.075)):
                            slab(*q, 0.026, TRIM)
                    if not door:
                        slab(a - 0.1, e + 0.1, z - 0.035, z, 0.09, TRIM)
                if look.cornice and ceiling == full:
                    slab(lo, hi, ceiling - 0.09, ceiling, 0.035, look.cornice, "we")
                kept = s.save()
                if kept:
                    made.add(kept)
                    b.lined.add((name, side))
                    look.d.raw(kept, c.x, c.y, c.z, turn, name, depth="big")
        if ceiling < full and spans:
            # A board on top, worn by hands
            cap = Skin()
            cap.box((-W - 0.01, -T - 0.03, z0 + ceiling), (W + 0.01, T + 0.03, z0 + ceiling + 0.035), DARKWOOD)
            spans[0][2].d.raw(cap.save(), c.x, c.y, c.z, turn, name, depth="big")
        ceiling = full
    print(f"linings: {len(made)} shapes")


def lay(d, rects, slabs, z, spec, border=None, down=False):
    """A floor (or, with `down`, a ceiling) over rectangles, cut along the slabs [(x0, y0, x1, y1, panel)] under it. Darker along the walls.
    `border` = (surface, width) runs along the long walls."""
    for X0, Y0, X1, Y1, panel in slabs:
        s = Skin()
        for x0, y0, x1, y1 in rects:
            a, q, e, f = max(X0, x0), max(Y0, y0), min(X1, x1), min(Y1, y1)
            if e - a < 0.02 or f - q < 0.02:
                continue
            w = border[1] if border else 0.4
            xs = sorted({a, e, *(v for v in (x0 + w, x1 - w, x0 + 0.45, x1 - 0.45) if a < v < e)})
            ys = sorted({q, f, *(v for v in (y0 + w, y1 - w, y0 + 0.45, y1 - 0.45) if q < v < f)})
            shade = (lambda x, y: 0.85) if down else (lambda x, y: 0.55 + 0.45 * min(1, min(x - x0, x1 - x, y - y0, y1 - y) / 0.45))
            for i in range(len(xs) - 1):
                for j in range(len(ys) - 1):
                    pts = [(xs[i], ys[j]), (xs[i + 1], ys[j]), (xs[i + 1], ys[j + 1]), (xs[i], ys[j + 1])]
                    mx, my = (pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2
                    near = (min(my - y0, y1 - my) if x1 - x0 > y1 - y0 else min(mx - x0, x1 - mx)) < w
                    s.quad([(u - X0, v - Y0, 0) for u, v in pts], (0, 0, -1 if down else 1), border[0] if border and near else spec, pts, [shade(u, v) for u, v in pts])
        key = s.save()
        if key:
            d.raw(key, X0, Y0, z, 0.0, panel, depth="big")


class WallMarks:
    """Wear on walls: scuffs, shoe prints, dents, stains. One sheet a wall panel, so it goes with the panel."""

    def __init__(self, d):
        self.d, self.b, self.on = d, d.b, {}

    def add(self, panel, side, card, u, z, w, h, flip=False):
        """u along the panel from its middle, z above its floor: the middle of the mark."""
        self.on.setdefault((panel, side), []).append((card, u, z, w, h, flip))

    def done(self, pitch=3.25, depth="home"):
        for (name, side), marks in self.on.items():
            p = self.b.panels[name]
            c, T, z0 = p["centre"], p["size"][2] / 2, p["storey"] * pitch - p["centre"].z
            s = Skin()
            for i, (card, u, z, w, h, flip) in enumerate(marks):
                y = side * (T + 0.0125 + 0.0004 * i)
                pts = [(u - w / 2, y, z0 + z - h / 2), (u + w / 2, y, z0 + z - h / 2), (u + w / 2, y, z0 + z + h / 2), (u - w / 2, y, z0 + z + h / 2)]
                k = flip != (side > 0)
                s.quad(pts, (0, side, 0), f"card:{card}", [(1, 0), (0, 0), (0, 1), (1, 1)] if k else [(0, 0), (1, 0), (1, 1), (0, 1)])
            self.d.raw(s.save(), c.x, c.y, c.z, p["obj"].turn, name, depth=depth)
