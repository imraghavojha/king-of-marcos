"""blender -b --factory-startup --python build.py -- <id>...  Writes $PEOPLE_WORK/built/<id>.npz"""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shape  # noqa: E402
import base as B  # noqa: E402
from cast import CAST  # noqa: E402
from cloth import SOURCES, STRAPS, Kit  # noqa: E402

(B.WORK / "built").mkdir(parents=True, exist_ok=True)
for who in sys.argv[sys.argv.index("--") + 1:]:
    t = time.time(); p, make = CAST[who]; shape.set_body(p); k = Kit(); SOURCES.clear(); STRAPS.clear(); make(k, p); k.save(B.WORK / "built" / f"{who}.npz")
    json.dump(dict(id=who, sex=p["sex"], age=p["age"], sheet=p["sheet"], size=p["size"], about=(make.__doc__ or "").strip()), open(B.WORK / "built" / f"{who}.who.json", "w")); print(who, round(time.time() - t, 1), "s")
