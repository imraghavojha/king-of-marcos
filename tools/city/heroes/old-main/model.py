"""Old Main. Writes model.glb: python3 tools/city/heroes/old-main/model.py [--shell]

shell.py has the walls and roofs, rooms.py the inside, site.py the steps, terraces and plaza that belong to it.
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "quad-kit")]
from kit import Kit  # noqa: E402
import shell  # noqa: E402

kit = Kit(HERE)
fronts = shell.shell(kit)
kit.far.append(shell.far)
if "--shell" not in sys.argv:
    import rooms  # noqa: E402
    import site_ as site  # noqa: E402

    rooms.rooms(kit, fronts)
    site.site(kit, fronts)
kit.write()
