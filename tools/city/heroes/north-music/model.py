"""Music Building, 1956. python3 tools/city/heroes/north-music/model.py

x points east, y north, the court opens to -y. Outline, heights and roof shapes are surveyed; every room is invented. The parts:
base (levels and colours), shell, band (instruments), then the rooms file by file."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import hall  # noqa: E402,F401
import front  # noqa: E402,F401
import west  # noqa: E402,F401
import east  # noqa: E402,F401
import wings  # noqa: E402,F401
from base import h, kit, prune  # noqa: E402

prune(kit, ("choir", "balcony", "seats", "hall")); h.finish()
