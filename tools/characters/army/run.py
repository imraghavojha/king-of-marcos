"""blender -b --factory-startup --python run.py -- <module> [part names]. ARMY_CACHE points at the cache folder."""
import importlib
import sys
import time
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index("--") + 1:]
kit = importlib.import_module("kit_" + args[0])
from kitlib import Part  # noqa: E402

for name in args[1:] or list(kit.PARTS):
    t = time.time()
    try:
        p = Part(name); kit.PARTS[name](p)
        if p.chunks:
            p.save()
    except Exception:
        print("FAILED", name); traceback.print_exc()
    print(f"TIME {name} {time.time() - t:.1f}")
