"""Agriculture Building with its yard shed and pavilion, 1972. python3 tools/city/heroes/north-agriculture/model.py

x falls to the street, +y runs down the hill to the pavilion. The parts: base (levels and colours), shell, then the rooms, the glasshouses,
the machine hall, the yard and the pavilion file by file."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib  # noqa: E402

import shell  # noqa: E402,F401
for part in ("wing", "glass", "machines", "yard", "pavilion", "outside"):
    if (Path(__file__).resolve().parent / f"{part}.py").exists(): importlib.import_module(part)
from base import HERE, finish, h  # noqa: E402

finish(h, HERE, [], [], 1)
