"""The second floor: the great room where the king holds court, and the rooms of people who write, teach and wait."""

from rooms import LOOSE
from shell import F2


def loose(kit, b):
    """Three short boards laid over a hole in the attic floor. Shot from either side they go, and the hole stays."""
    x0, y0, x1, y1 = LOOSE; p = kit.slab("loose.boards", *LOOSE, F2, 0.06, "woodFloor", 2, "planks#7a5f42@0.5", "planks#6a5138@0.5", edge="planks#6a5138@0.5", health=60); b.floors.append((*LOOSE, F2, p))
