"""Pictures for reflections: four across the square, one from each mirror wall. captures.py list out.json | captures.py keep"""
import json, math, sys
from pathlib import Path
R = Path(__file__).resolve().parents[4]; here = Path(__file__).parent; temp = R / "refs/shots/square/captures"
ends = {}
views = {"north": ((-184, -19.5, 672), (-179.5, -20.2, 712), 62), "east": ((-103, -22.5, 729), (-150, -21.6, 723), 62), "south": ((-164, -23.5, 788), (-172, -20.6, 745), 62), "west": ((-249, -20.5, 726), (-205, -20.4, 722), 62)}
for f in sorted(R.glob("tools/city/heroes/square-*/fixtures.json")):
    rooms = {}
    for m in json.loads(f.read_text()).get("mirrors", []):
        rooms.setdefault(m["room"], []).append(m)
    for room, ms in rooms.items():
        n = len(ms); p = [sum(m["position"][k] for m in ms) / n for k in range(3)]; t = ms[0]["turn"]; d = (-math.sin(t), 0, -math.cos(t)); p = [p[0] + d[0] * .12, p[1], p[2] + d[2] * .12]
        views[room] = (tuple(p), tuple(p[k] + d[k] * 5 for k in range(3)), 112); ends[room] = ms[0].get("ends")
if sys.argv[1] == "list":
    temp.mkdir(parents=True, exist_ok=True); eye = (here / "eye.js").read_text().replace("window.square=await mountSquare", "window.square=await mountSquare"); out = []
    for i, (n, (a, b, f)) in enumerate(views.items()):
        out.append({"out": f"refs/shots/square/captures/{n}.png", "eval": (eye if not i else "") + f"eye({','.join(f'{v:.3f}' for v in (*a, *b, f))})", "wait": 6500 if not i else 3000})
    json.dump(out, open(sys.argv[2], "w"))
else:
    from PIL import Image
    (here / "captures").mkdir(exist_ok=True); about = {}
    for n, (a, b, f) in views.items():
        im = Image.open(temp / f"{n}.png").convert("RGB"); im.resize((1024, 576), Image.LANCZOS).save(here / f"captures/{n}.jpg", quality=80)
        d = [q - p for p, q in zip(a, b)]; l = math.sqrt(sum(v * v for v in d)); d = [v / l for v in d]; k = math.hypot(d[0], d[2]); ty = math.tan(math.radians(f / 2))
        about[n] = {"position": [round(v, 3) for v in a], "forward": [round(v, 5) for v in d], "right": [round(-d[2] / k, 5), 0, round(d[0] / k, 5)], "tan": [round(ty * 16 / 9, 4), round(ty, 4)]}
        if ends.get(n):
            r = about[n]["right"]; about[n]["span"] = sorted(round((e[0] - a[0]) * r[0] + (e[1] - a[2]) * r[2], 2) for e in ends[n])
    (here / "captures/captures.json").write_text(json.dumps(about, indent=1)); print("kept", ", ".join(about))
