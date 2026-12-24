"""Things to read: a map of the campus from the survey, bus timetables, notice cases. Used by quad-info, quad-stops, quad-stop-woods and others."""
import json
import math
from pathlib import Path

CAMPUS = json.loads((Path(__file__).resolve().parent.parent / "quad-hill" / "campus.json").read_text()); CORNER = (-330.0, -240.0)  # world x, z of the map's north-west corner
PAPER, INK, MAROON, GOLD, LAWN, HOUSE = "paint#e9e4d4@0.08", "paint#2e2a28@0.1", "paint#5a1a20@0.1", "paint#b8975a@0.15", "paint#cfd6b4@0.08", "paint#b5653f@0.1"
ROADS = (((-226, -240), (-238, -100), (-262, 0), (-300, 140)), ((-262, 0), (-120, -20), (60, -70), (290, -110)), ((-300, 60), (-150, 95), (30, 140), (290, 110)), ((100, -240), (130, -90), (120, 140)))  # drawn by hand, roughly


def frame(m, x, y, z, face, w, h, border="paint#4b3f33@0.3", field=PAPER, deep=0.05, edge=0.045):
    """A flat board on any mesh, its foot in the middle at (x, y, z). Returns the point function (right, up, out), the outward normal and the reading direction."""
    r = (-face[1], face[0]); at = lambda u, v, o=0.0: (x + r[0] * u + face[0] * o, y + r[1] * u + face[1] * o, z + v); n = (*face, 0)
    m.beam(at(0, 0, deep / 2), at(0, h, deep / 2), w, deep, border, up=n); m.face([at(-w / 2 + edge, edge, deep + 0.002), at(w / 2 - edge, edge, deep + 0.002), at(w / 2 - edge, h - edge, deep + 0.002), at(-w / 2 + edge, h - edge, deep + 0.002)], field, n)
    return (lambda u, v, o=0.0: at(u, v, o + deep)), n, (*r, 0)


def rect(m, at, n, u0, v0, u1, v1, o, tone): m.face([at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o)], tone, n)


def campus_map(m, at, n, r, w, h, here=None, title="CAMPUS MAP"):
    """The buildings of 620 by 380 m of campus as they stand in the survey, north up. `w` and `h` are the size of the board; `here` is a world (x, z)."""
    k = min((w - 0.14) / CAMPUS["wide"], (h - 0.28) / CAMPUS["deep"]); mw, mh = CAMPUS["wide"] * k, CAMPUS["deep"] * k; v0 = 0.08; at2 = lambda x, z, o: at(-mw / 2 + x * k, v0 + mh - z * k, o)
    rect(m, at, n, -w / 2 + 0.05, h - 0.17, w / 2 - 0.05, h - 0.05, 0.004, MAROON); m.text(title, at(0, h - 0.14, 0.004), 0.07, PAPER, 0.002, right=r, fit=w - 0.2); rect(m, at, n, -mw / 2, v0, mw / 2, v0 + mh, 0.004, LAWN)
    for road in ROADS:
        for (ax, az), (bx, bz) in zip(road, road[1:]): m.beam(at2(ax - CORNER[0], az - CORNER[1], 0.005), at2(bx - CORNER[0], bz - CORNER[1], 0.005), 0.016 * w / 1.3, 0.001, "paint#f2eee2@0.05", up=n, caps=False)
    for i, (x, z, bw, bd, t, *_) in enumerate(CAMPUS["blocks"]):
        c, s = math.cos(t), math.sin(t); ring = [(x + a * bw / 2 * c - b * bd / 2 * s, z + a * bw / 2 * s + b * bd / 2 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; ring = [(min(max(p, 2), CAMPUS["wide"] - 2), min(max(q, 2), CAMPUS["deep"] - 2)) for p, q in ring]
        m.face([at2(*p, 0.0065) for p in ring], (HOUSE, "paint#a5583a@0.1", "paint#c07a4c@0.1")[i % 3], n); bw * k > 0.05 and m.text(str(i + 1), at2(x, z + 4, 0.0065), 0.02, PAPER, 0.001, right=r, fit=0.05)
    if here: x, z = min(max(here[0] - CORNER[0], 14), CAMPUS["wide"] - 14), min(max(here[1] - CORNER[1], 14), CAMPUS["deep"] - 14); p = at2(x, z, 0.009); q = [tuple(p[i] + 0.02 * (math.cos(a) * r[i] + math.sin(a) * (0, 0, 1)[i]) for i in range(3)) for a in [j * math.pi / 6 for j in range(12)]]; m.face(q, "paint#d23a2a@0.05", n); side = -1 if x > CAMPUS["wide"] / 2 else 1; m.text("YOU ARE HERE", at2(x + side * 0.13 / k, z + 0.01 / k, 0.009), 0.026, "paint#a02418@0.05", 0.001, right=r, fit=0.24)


def timetable(m, at, n, r, w, h, route="BOBCAD SHUTTLE", stop="NORTH LBJ", rows=9, seed=3, note="NO SERVICE 24 DEC TO 3 JAN"):
    """Columns of times under the name of the stop, with a strip of paper taped across."""
    rect(m, at, n, -w / 2 + 0.05, h - 0.21, w / 2 - 0.05, h - 0.05, 0.004, MAROON); m.text(route, at(0, h - 0.12, 0.004), 0.055, PAPER, 0.002, right=r, fit=w - 0.14); m.text(stop, at(0, h - 0.19, 0.004), 0.04, GOLD, 0.002, right=r, fit=w - 0.14)
    cols = max(3, int((w - 0.12) / 0.11)); top = h - 0.27; step = (top - 0.08) / rows
    for j in range(rows):
        if j % 2: rect(m, at, n, -w / 2 + 0.06, top - (j + 1) * step + 0.01, w / 2 - 0.06, top - j * step + 0.01, 0.003, "paint#d9d3bf@0.08")
        for i in range(cols): t = 6 * 60 + 40 + j * 75 + i * 13 + seed; m.text(f"{t // 60}.{t % 60:02d}", at(-w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / cols, top - (j + 1) * step + step * 0.35, 0.004), min(0.036, step * 0.5), INK, 0.001, right=r, fit=(w - 0.12) / cols)
    if note: v = h * 0.42; m.face([at(-w / 2 + 0.03, v - 0.05, 0.008), at(w / 2 - 0.04, v - 0.02, 0.008), at(w / 2 - 0.04, v + 0.09, 0.008), at(-w / 2 + 0.03, v + 0.06, 0.008)], "paint#e3c84a@0.1", n); m.text(note, at(0, v + 0.005, 0.009), 0.045, INK, 0.001, right=r, fit=w - 0.12)
