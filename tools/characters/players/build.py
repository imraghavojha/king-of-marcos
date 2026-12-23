"""blender -b --factory-startup --python build.py -- <id>...  Writes <work>/<id>.npz"""
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from people import PEOPLE  # noqa: E402
from cloth import SOURCES, STRAPS, Kit, B  # noqa: E402

(B.WORK / "built").mkdir(parents=True, exist_ok=True)
for who in sys.argv[sys.argv.index("--") + 1:]:
    t = time.time(); k = Kit(); SOURCES.clear(); STRAPS.clear(); PEOPLE[who](k); k.save(B.WORK / "built" / f"{who}.npz"); print(who, round(time.time() - t, 1), "s")
