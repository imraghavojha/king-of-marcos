"""Every door leaf that stands open, in world metres, for the lens and whoever else must not stand in one:
python3 tools/city/heroes/arba/leaves.py [props.json]   writes leaves.json and prints it.

Reads the published prop lists (props.live.json) for the leaves of the prop library, and works out the glazed garden doors, which are part of the
building mesh (block.py, garden_door). `angle` is the direction from the hinge to the lock: world x = cos(angle), world z = -sin(angle)."""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIZE = {"door_flat": (1.13, 2.14), "door_room": (0.99, 2.08)}
KIND = sys.argv[1] if len(sys.argv) > 1 else "props.live.json"
out = []


def leaf(where, x, y, z, angle, w, h):
    out.append(dict(where=where, middle=[round(x + math.cos(angle) * w / 2, 2), round(y + h / 2, 2), round(z - math.sin(angle) * w / 2, 2)], width=w, height=h, thick=0.05,
                    angle=round(angle % math.tau, 3), hinge=[round(x, 2), round(y, 2), round(z, 2)]))


for slug in ("arba", "arba-one", "arba-three", "arba-four"):
    P = json.loads((HERE.parent / slug / KIND).read_text())
    o, yaw = P["origin"], P["yaw"]
    c, q = math.cos(yaw), math.sin(yaw)
    for name, x, y, z, turn, *_rest in P["props"]:
        if name in SIZE:
            leaf(f"{slug}: {_rest[5]}, {name}", x, y, z, turn, *SIZE[name])
    # The garden doors: walls y0.0.2 and y2.0.2 at x = -9.55 and 9.55, two leaves each, folded back on the court side
    for side, sx in (("west", -1), ("east", 1)):
        nx, along = -sx, 1
        for s in (-1, 1):
            hx, hy = sx * 9.55 + nx * 0.13, s * 1.04
            a = math.atan2(s, 0) + (-1 if (s > 0) == (nx > 0) else 1) * math.radians(14 if (s > 0) == (sx > 0) else 20)
            leaf(f"{slug}: garden door {side}, glazed", o[0] + hx * c - hy * q, o[1] + 0.02, o[2] - hx * q - hy * c, a + yaw, 0.96, 2.28)
(HERE / "leaves.json").write_text(json.dumps(out, indent=0) + "\n")
for r in out:
    print(r["where"], "middle", r["middle"], "w", r["width"], "h", r["height"], "angle", r["angle"])
