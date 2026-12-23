"""Builds the pieces in soft.py, hard.py and yard.py. build.sh runs: Blender -b --python made.py -- <part> <parts> [names]. Unchanged pieces stay as they are."""
import hashlib
import sys
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import bpy  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
import kit  # noqa: E402
import importlib  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
part, parts, only = int(args[0]), int(args[1]), args[2].split(",") if len(args) > 2 else None
todo = []
for f in ("soft", "hard", "yard"):
    if (HERE / f"{f}.py").exists():
        mark = hashlib.sha1((HERE / f"{f}.py").read_bytes() + (HERE / "kit.py").read_bytes()).hexdigest()[:12]
        todo += [(n, p, mark) for n, p in importlib.import_module(f).PIECES.items()]
for i, (name, make, mark) in enumerate(todo):
    if i % parts != part or (only and name not in only):
        continue
    stamp = kit.CACHE / f"made-{name}.stamp"
    if not only and stamp.exists() and stamp.read_text() == mark:
        continue
    try:
        k = kit.K()
        make(k)
        kit.save(name, k)
        stamp.write_text(mark)
    except Exception:  # noqa: BLE001
        print(f"MADE {name} FAILED")
        traceback.print_exc()
