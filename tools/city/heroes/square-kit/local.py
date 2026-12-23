"""Turns block coordinates into camera strings for the picture lists: local.py out.json folder slug name:x,y,z,tx,ty,tz,fov ..."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import survey
eye = (Path(__file__).parent / "eye.js").read_text(); out, info, pre = [], None, ""
for a in sys.argv[3:]:
    if a[0] == "@":             # @hour,weather for the pictures that follow
        h, w_ = a[1:].split(","); pre = f"await __render.jump({{hour:{h},weather:'{w_}'}});window.square.power({str(float(h) > 15.5).lower()});"; continue
    if ":" not in a:
        info = json.loads((survey.R / f"tools/city/heroes/{a}/hero.json").read_text()); continue
    n, v = a.split(":"); v = [float(q) for q in v.split(",")]
    w = lambda x, y, z: (*[round(q, 2) for q in (survey.world(info, x, y)[0],)], round(z + info["origin"][1], 2), round(survey.world(info, x, y)[1], 2))
    out.append({"out": f"refs/shots/square/{sys.argv[2]}/{n}.png", "eval": (eye if not out else "") + pre + f"eye({','.join(map(str, (*w(*v[:3]), *w(*v[3:6]), *(v[6:] or [70]))))})", "wait": 4500 if not out or pre else 1500}); pre = ""
Path(f"refs/shots/square/{sys.argv[2]}").mkdir(parents=True, exist_ok=True)
json.dump(out, open(sys.argv[1], "w"))
