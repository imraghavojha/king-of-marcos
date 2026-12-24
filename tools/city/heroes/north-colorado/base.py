"""What every part of Colorado shares: the model, its levels and its colours."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from start import *  # noqa: E402,F401,F403
from inside import Looks  # noqa: E402

G, C, EAVE, PITCH = 0.3, 3.8, 4.12, 0.16                 # floor, ceilings, eaves, slope of the roof
W, E, S, N = -15.06, 16.06, -8.3, 4.12                   # the long block
NW_, XA, XB, NN = 10.55, -7.31, 3.91, 12.36              # north front of the west part; the reading room between XA and XB
X0, X1, Y0, Y1 = W + 0.4, E - 0.4, S + 0.4, N - 0.4
HX, HY, MY = 4.4, 3.72, -1.9                             # shelves: west of HX, south of HY; receiving: south of MY
BRICK, FOOT, TRIM, CONC = "brickRed#8a4c3c@0.4", "brickRed#704237@0.5", "stucco#cbbfa6@0.4", "concrete#b1a999@0.5"
BRONZE_, GLASS, ROOFRED = "paint#43382c@0.2", "glass#8fa3a0", "seamMetal#963f30@0.4"
PLASTER, DADO, LINO, SLAB, PARK, ACOU = "paint#dcd6c6@0.15", "paint#41566b@0.2", "tileFloor#86887e@0.3", "concrete#8f897d@0.4", "woodFloor#8a6540@0.25", "ceilingTile#dad6c8@0.15"
OAKY, PINE, IRON, CREAM_, BRASS = "planks#7d5b3b@0.2", "planks#a5835c@0.2", "paint#33302c@0.3", "paint#cfc7ae@0.2", "steel#b08d45@0.25"
looks = Looks(PLASTER, DADO, "paint#2f3b47@0.15", "paint#2f3b47@0.15", "planks#7d5b3b@0.12", "paint#2f3638@0.25")
globals().update(start(HERE, looks, BRICK, FOOT, TRIM))
TAU = 2 * math.pi
