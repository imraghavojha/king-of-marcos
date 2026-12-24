"""What every part of Pecos shares: the model, its levels and its colours."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from start import *  # noqa: E402,F401,F403
from inside import Looks  # noqa: E402

G, U, T, TOP = 0.2, 4.1, 8.0, 8.5                      # ground floor, upper floor, roof, parapet
W, E, S, N = -13.68, 13.9, -8.7, 9.52
X0, X1, Y0, Y1 = W + 0.4, E - 0.4, S + 0.4, N - 0.4    # inside faces
HX, HS, HN = 5.2, -4.3, 4.45                           # the stair hall
WELL = (-2.1, -1.95, 2.1, 4.37)
BRICK, FOOT, TRIM, CONC = "brickOld#7d4c3c@0.4", "brickOld#6b4134@0.5", "stucco#cbc0aa@0.4", "concrete#b1a999@0.5"
BRONZE_, GLASS = "paint#43382c@0.2", "glass#8fa3a0"
PLASTER, DADO, LINO, QUARRY, ACOU = "paint#dcd8c9@0.12", "paint#6f8a90@0.15", "tileFloor#9da39b@0.3", "tileFloor#8a5a48@0.35", "ceilingTile#dad6c8@0.15"
OAKY, IRON = "planks#8a6642@0.15", "paint#33302c@0.3"
RIVER = ("tileFloor#2f5f73@0.1", "tileFloor#3f7c8c@0.1", "tileFloor#27485f@0.1", "tileFloor#5f9aa3@0.1", "tileFloor#7fb3b0@0.1")
looks = Looks(PLASTER, DADO, "paint#4f5b5e@0.15", "paint#4f5b5e@0.15", "planks#8a6642@0.12", "paint#2f3638@0.25")
globals().update(start(HERE, looks, BRICK, FOOT, TRIM))
