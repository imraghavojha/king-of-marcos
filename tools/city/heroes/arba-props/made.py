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
# Triangles kept in the reduced version, where a sixth is too few
FAR = dict(leaves_line=200, weed_joint=46, drain=160, speed_bump=192, hoof_trail=40, glass_floor=300, glass_few=90, papers_floor=80, garland=420, garland_=0, logo_letters=500, reception_desk=700, slat_wall=252, hoof_stand=68, leaves_torn=260, hedge_a=700, hedge_b=700, hedge_eaten=600, dumpster=260, dryer_on=1000, dryer=600, washer=500, mattress=1100, sofa_long=3200, sofa_end=2400, fridge_open=1300, pillow_head=520, pillow_full=520, toilet=700, vanity=900, chair_gaming=2200)
for f in ("soft", "hard", "yard", "lot", "club", "ways", "escape", "fronts"):
    if (HERE / f"{f}.py").exists():
        mark = hashlib.sha1((HERE / f"{f}.py").read_bytes() + (HERE / "kit.py").read_bytes()).hexdigest()[:12]  # change FAR: delete the piece's stamp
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
        kit.save(name, k, FAR.get(name))
        stamp.write_text(mark)
    except Exception:  # noqa: BLE001
        print(f"MADE {name} FAILED")
        traceback.print_exc()
