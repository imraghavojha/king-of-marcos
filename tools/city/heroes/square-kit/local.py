"""Turns block coordinates into camera strings for the picture lists: local.py out.json folder slug name:x,y,z,tx,ty,tz,fov ..."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import survey
eye = open("/tmp/eye.txt").read(); out, info = [], None
for a in sys.argv[3:]:
    if ":" not in a:
        info = json.loads((survey.R / f"tools/city/heroes/{a}/hero.json").read_text()); continue
    n, v = a.split(":"); v = [float(q) for q in v.split(",")]
    w = lambda x, y, z: (*[round(q, 2) for q in (survey.world(info, x, y)[0],)], round(z + info["origin"][1], 2), round(survey.world(info, x, y)[1], 2))
    out.append({"out": f"refs/shots/square/{sys.argv[2]}/{n}.png", "eval": (eye if not out else "") + f"eye({','.join(map(str, (*w(*v[:3]), *w(*v[3:6]), *(v[6:] or [70]))))})", "wait": 4000 if not out else 1300})
Path(f"refs/shots/square/{sys.argv[2]}").mkdir(parents=True, exist_ok=True)
json.dump(out, open(sys.argv[1], "w"))
