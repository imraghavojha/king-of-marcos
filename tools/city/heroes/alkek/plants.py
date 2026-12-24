"""The trees by the library's steps. They used to be balls of twenty-sided dice drawn by decor.mjs. python3 tools/city/heroes/alkek/plants.py"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "models/vegetation"))
from planting import Bed  # noqa: E402

info = json.loads((HERE / "hero.json").read_text())
bed = Bed(info["origin"], info["yaw"], 41)
for x, y, z, size in ((39, -18, -1.17, 1.0), (48, -19, -2.01, 0.95), (34, 16, -0.85, 0.7), (54, 16, -2.56, 0.62)):
    bed.put("liveoak", x, y, z - info["origin"][1], size=size)
    for i in range(3):
        bed.put(("border", "yaupon", "border")[i], x + (0.9, -0.7, 0.2)[i], y + (0.2, 0.5, -0.9)[i], z - info["origin"][1], size=(1.1, 0.5, 1.2)[i])
print(bed.save(HERE), "plants")
