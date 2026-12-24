"""What every part of Pedernales shares: the model, its levels and its colours."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "north-kit"), str(HERE)]
from start import *  # noqa: E402,F401,F403
from inside import Looks  # noqa: E402

G, C, EAVE, PITCH = 0.15, 3.55, 4.2, 0.18                   # floor, flat ceilings, eaves, slope of the roof
W, E, S, N = -13.58, 14.67, -6.34, 10.99                 # the main block
WS, WE = -11.34, 2.42                                    # the wing to the south
X0, X1, Y0, Y1 = W + 0.4, E - 0.4, S + 0.4, N - 0.4
HX0, HX1, HY0, HY1 = -5.0, 6.0, -1.7, 6.36               # the hall of clocks under the ridge
CX, CY = 0.5, (S + N) / 2                                # its middle, the pendulum, the clock on the roof
BRICK, FOOT, TRIM, CONC = "brickTan#a58862@0.4", "brickRed#855844@0.5", "stucco#d2c9b6@0.4", "concrete#b1a999@0.5"
BRONZE_, GLASS = "paint#43382c@0.2", "glass#8fa3a0"
PLASTER, DADO, LINO, STONE_, ACOU = "paint#e0d9c6@0.12", "planks#7a5638@0.15", "tileFloor#8c8a78@0.3", "tileFloor#b9ae98@0.25", "ceilingTile#dad6c8@0.15"
WALNUT, OAKY, PINE = "planks#5a3a24@0.15", "planks#8a6642@0.15", "planks#a5835c@0.15"
DIAL, HAND = "paint#efe8d4@0.1", "paint#1f1c1a@0.1"
looks = Looks(PLASTER, DADO, "planks#5a3a24@0.15", "planks#5a3a24@0.15", "planks#6d4a2e@0.12", "planks#4a3020@0.2")
globals().update(start(HERE, looks, BRICK, FOOT, TRIM))
