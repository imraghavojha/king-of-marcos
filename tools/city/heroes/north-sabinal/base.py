"""What every part of Sabinal shares: the model, its levels and its colours."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from start import *  # noqa: E402,F401,F403
from inside import Looks  # noqa: E402

G, CH, C, EAVE, PITCH = 0.1, 3.95, 3.9, 4.2, 0.08         # floor, ceiling of the hall, of the rooms, eaves, slope of the roof
W, E, S, N = -15.92, 16.74, -14.02, 10.0                 # the main block
SW, SE = -20.74, -3.51                                   # the wing to the south-west
NW_, NX = 16.29, -3.62                                   # the wing to the north-west
NN, NE = 22.46, 11.12                                    # the post office to the north
X0, X1, Y0, Y1 = W + 0.4, E - 0.4, S + 0.4, N - 0.4
HX, HY = -6.0, 0.0                                       # press hall: east of HX, south of HY; the mail lies north of it
BRICK, FOOT, TRIM, CONC = "brickRed#7f4a3b@0.4", "brickRed#6b4236@0.5", "stucco#c9bda6@0.4", "concrete#b1a999@0.5"
BRONZE_, GLASS, ROOFRED = "paint#43382c@0.2", "glass#8fa3a0", "membrane#8c4436@0.45"
PLASTER, DADO, LINO, QUARRY, SLAB, ACOU = "paint#dfd9c9@0.15", "paint#4f5f52@0.2", "tileFloor#8e8a7a@0.3", "tileFloor#7a5140@0.35", "concrete#958e80@0.45", "ceilingTile#dad6c8@0.15"
OAKY, PINE, IRON, PRESS, PAPERW = "planks#7d5b3b@0.2", "planks#a5835c@0.2", "paint#33302c@0.3", "paint#3f5449@0.25", "paint#ece7d8@0.08"
INKS = ("paint#1f1c1a@0.1", "paint#a8322a@0.1", "paint#2f5f8c@0.1", "paint#c8972f@0.1")
looks = Looks(PLASTER, DADO, "paint#39433b@0.15", "paint#39433b@0.15", "planks#7d5b3b@0.12", "paint#2f3638@0.25")
globals().update(start(HERE, looks, BRICK, FOOT, TRIM))
TAU = 2 * math.pi
