"""Cameras for the science buildings, given in each model's own axes. python3 views.py <pass> <slug> [ids] -> list for shot.mjs"""
import json, math, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
R = math.sqrt(0.5)
W = lambda a, b, z: ((a - b) * R, (a + b) * R, z)  # Ingram's west wing runs at 45 degrees
VIEWS = {
    "landmark-ingram": {  # id: from, to, vertical field of view, reference photo
        "front-high": ((1, 92, 23), (1.5, 24, 12.2), 46, "ra-TSU-125"),
        "front-eye": ((-3.5, 62, 1.9), (-4.5, 30, 8.2), 58, "ra-TSU-3"),
        "back-court": ((-7, -44, 12.6), (3.5, -8, 14.6), 62, "ra-TSU-42"),
        "back-arch": ((-6.3, -17, 11.4), (-6.3, -4, 16.2), 66, "ra-TSU-59"),
        "arcade": ((36.2, 34.5, 1.5), (22, 27.4, 4.6), 66, "ra-TSU-17"),
        "west-lawn": (W(-37.5, 50, 6.6), W(-29, 32, 13.0), 66, "ra-TSU-69"),
        "far": ((-40, 78, 4.4), (-4, 24, 10), 46, "ra-TSU-77"),
        "high-west": ((-40, 82, 36), (-4, 18, 10), 48, "ra-TSU-121"),
        "in-lobby": ((-1.0, 27.6, 1.8), (-7.5, 17, 5.2), 70, "fac-clc"),
        "in-gallery": ((-12.2, 27.8, 11.7), (0, 18, 3.0), 70, None),
        "in-tables": ((-11.6, 19.2, 1.7), (3, 26, 2.2), 62, "fac-p19"),
        "in-maker": ((8.2, 14.6, 1.7), (32, 15.6, 1.9), 62, "maker2"),
        "in-corridor": ((14, 7.8, 1.7), (30, 9.6, 1.6), 64, None),
        "in-class": ((16.6, 12.4, 6.9), (6.2, 21.5, 6.2), 66, "rm2103"),
        "in-upper": ((0.8, 6.6, 11.7), (-7, 22, 10.6), 70, None),
        "in-wet": ((28.2, 11.9, 20.9), (18, 21, 20.0), 66, None),
        "in-roof": ((-8.6, 5.2, 29.1), (26, 4, 28.2), 62, None),
        "in-stair": ((42.8, 6.6, 6.9), (43, 15, 6.4), 74, None),
        "ws-maker": ((14.5, 15.8, 1.7), (25.5, 17.2, 1.4), 60, None),
    },
}


def world(slug, p):
    info = json.loads((ROOT / f"tools/city/heroes/{slug}/hero.json").read_text())
    (ox, oy, oz), yaw = info["origin"], info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); x, z = p[0], -p[1]
    return [round(ox + x * c + z * s, 3), round(oy + p[2], 3), round(oz - x * s + z * c, 3)]


if __name__ == "__main__":
    name, slug, *ids = sys.argv[1:]; folder = ROOT / "refs/shots/science" / name; folder.mkdir(parents=True, exist_ok=True); shots = []
    env = {"hour": 10.5, "day": 5, "weather": "clear"}; lamps = json.loads((ROOT / f"tools/city/heroes/{slug}/lights.json").read_text())["lights"]
    for i in ids or VIEWS[slug]:
        a, b, fov, _ = VIEWS[slug][i]
        shots.append({"out": f"refs/shots/science/{name}/{i}.png", "wait": 500, "eval": f"window.lamps({json.dumps([l for l in lamps if (l['circuit'] != 'workshop') or i.startswith('ws-')] if i.startswith(('in-', 'ws-')) else [])}); window.sets({json.dumps(slug)}, {json.dumps(i.startswith('ws-'))}); await window.aim({json.dumps({'id': i, **env, 'from': world(slug, a), 'to': world(slug, b), 'fov': fov})})"})
    (folder / "list.json").write_text(json.dumps(shots)); print(folder / "list.json")
