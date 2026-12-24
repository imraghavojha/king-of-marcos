"""The horse's clips as tools/characters/army/motion_beasts.py makes them, as JSON on the standard output: for bench/mounts.ts, which has no pack to read."""
import json, os, sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "data/army")  # rig.py wants to know it; nothing is read from there
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[5] / "tools/characters/army"))
from beasts import HORSE
from motion_beasts import clips

out = [{**{k: c.get(k) for k in ("name", "anim", "seconds", "loop", "stride", "mood", "way")}, "count": len(c["frames"]), "frames": [round(float(v), 6) for f in c["frames"] for r in f for v in r]} for c in clips() if c["name"].startswith("horse_")]
json.dump(dict(parents=[int(p) for p in HORSE["parents"]], rest=[round(float(v), 5) for r in HORSE["rest"] for v in r], clips=out), sys.stdout)
