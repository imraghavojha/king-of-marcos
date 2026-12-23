"""The art critic's cameras of the square as a picture list: critic.py out.json folder [bare]. `bare` leaves square.mjs out."""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parents[4]
cams = json.loads((R / "refs/review/art/CAMERAS.json").read_text())
eye = (R / "tools/city/heroes/square-kit/eye.js").read_text()
if len(sys.argv) > 3:
    eye = eye.split("if(!window.square)")[0]
ids = ["R59", "R60", "R61", "R62", "R63", "R64", "S15", "I42", "I43", "I44", "I45", "I46", "I47", "I48", "I49"]
(R / f"refs/shots/square/{sys.argv[2]}").mkdir(parents=True, exist_ok=True)
out = [{"out": f"refs/shots/square/{sys.argv[2]}/{i}.png", "eval": (eye if not n else "") + "eye(" + ",".join(map(str, (*cams[i]["from"], *cams[i]["to"], 60))) + ")", "wait": 7000 if not n else 3200} for n, i in enumerate(ids)]
json.dump(out, open(sys.argv[1], "w"))
