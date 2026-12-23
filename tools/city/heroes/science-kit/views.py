"""Cameras for the science buildings, given in each model's own axes. python3 views.py <pass> <slug> [ids] -> list for shot.mjs"""
import json, math, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
R = math.sqrt(0.5)
W = lambda a, b, z: ((a - b) * R, (a + b) * R, z)  # Ingram's west wing runs at 45 degrees
VIEWS = {
    "landmark-ingram": {  # id: from, to, vertical field of view, reference photo
        "front-high": ((-3, 90, 23), (-3, 24, 12.5), 45, "ra-TSU-125"),
        "front-eye": ((-3.5, 62, 1.9), (-4.5, 30, 8.2), 58, "ra-TSU-3"),
        "back-court": ((-7, -44, 12.6), (3.5, -8, 14.6), 62, "ra-TSU-42"),
        "back-arch": ((-6.3, -17, 11.4), (-6.3, -4, 16.2), 66, "ra-TSU-59"),
        "arcade": ((38, 41, 1.7), (26, 27, 5.0), 62, "ra-TSU-17"),
        "west-lawn": (W(-34, 56, 5.8), W(-27, 32, 13.5), 62, "ra-TSU-69"),
        "far": ((-48, 92, 4.6), (-4, 24, 11), 40, "ra-TSU-77"),
        "high-west": ((-40, 82, 36), (-4, 18, 10), 48, "ra-TSU-121"),
    },
}


def world(slug, p):
    info = json.loads((ROOT / f"tools/city/heroes/{slug}/hero.json").read_text())
    (ox, oy, oz), yaw = info["origin"], info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); x, z = p[0], -p[1]
    return [round(ox + x * c + z * s, 3), round(oy + p[2], 3), round(oz - x * s + z * c, 3)]


if __name__ == "__main__":
    name, slug, *ids = sys.argv[1:]; folder = ROOT / "refs/shots/science" / name; folder.mkdir(parents=True, exist_ok=True); shots = []
    env = {"hour": 14, "day": 5, "weather": "clear"}
    for i in ids or VIEWS[slug]:
        a, b, fov, _ = VIEWS[slug][i]
        shots.append({"out": f"refs/shots/science/{name}/{i}.png", "wait": 500, "eval": f"await window.aim({json.dumps({'id': i, **env, 'from': world(slug, a), 'to': world(slug, b), 'fov': fov})})"})
    (folder / "list.json").write_text(json.dumps(shots)); print(folder / "list.json")
