"""What every part of Trinity shares: the model, its levels and its colours."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from start import *  # noqa: E402,F401,F403
from inside import Looks  # noqa: E402

G, C, EAVE, PITCH = 0.35, 3.15, 3.6, 0.19                 # floor, flat ceilings, eaves, slope of the roof
W, E, S, N, NN, NX = -11.91, 9.51, -22.08, 17.06, 23.23, -2.0  # the long block, its north front, the part beyond the notch
X0, X1, Y0, Y1, Y2 = W + 0.4, E - 0.4, S + 0.4, N - 0.4, NN - 0.4
HN = 9.6                                                 # the hall ends here
MX = (W + E) / 2                                         # the ridge
LIGHTS_Y = (-17.6, -12.6, -7.6, -2.6, 2.4, 7.4); LIGHTS_X = (MX - 4.6, MX + 4.6); LW, LD = 3.6, 1.5
BRICK, FOOT, TRIM, CONC = "brickRed#855043@0.4", "brickRed#6f4338@0.5", "stucco#c9bda6@0.4", "concrete#b1a999@0.5"
BRONZE_, GLASS = "paint#43382c@0.2", "glass#8fa3a0"
PLASTER, DADO, LINO, SLAB, ACOU = "paint#e2dccb@0.15", "paint#8a4f3f@0.2", "tileFloor#8f8a7c@0.3", "concrete#9c9484@0.4", "ceilingTile#dad6c8@0.15"
OAKY, PINE, IRON, STEELB = "planks#8a6642@0.2", "planks#a5835c@0.2", "paint#33302c@0.3", "paint#5c6a6d@0.35"
PASTE = "canvas#d6c9a8@0.35"
looks = Looks(PLASTER, DADO, "paint#4a3c34@0.15", "paint#4a3c34@0.15", "planks#a87b4c@0.15", "paint#33302c@0.25")
globals().update(start(HERE, looks, BRICK, FOOT, TRIM))
TAU = 2 * math.pi
