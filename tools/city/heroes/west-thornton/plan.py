"""Thornton House on paper: levels, rooms, the slope it stands on.

Axes are the model's: y runs down the hill toward West Woods Street, x toward North Street, z up. World y is z + 1.81.
"""
import math
from pathlib import Path

from common import *  # noqa: F401,F403
from common import Frame, Ground, Hall, House, grow
from inside import Looks

HERE = Path(__file__).resolve().parent
HALL = Hall(HERE); KIT, ROOM, STREET = HALL.kit, HALL.inside, HALL.street

CELLAR, G, PORCH, CEIL, ATTIC = -1.0, 1.85, 1.7, 4.85, 5.1
X0, X1, X2, XB = -11.24, 10.77, 11.5, 8.26          # west wall, east wall behind, east wall in front, the porch's east end
Y0, Y1, Y2, YB, YP = -7.385, 6.48, 6.86, -4.07, 8.93  # back wall, front wall, front wall east of the porch, the step in the east wall, porch front
XP = -2.8                                           # the porch's west end
YR, RIDGE, FALL = -0.45, 10.52, 0.746               # main ridge, and how much the roof drops per metre
XC, HALF = 2.73, 5.53; RC = RIDGE - FALL * (Y1 - YR) + FALL * HALF  # the gable over the porch
OVER, BARGE = 0.6, 0.5

HW, HE, FRONT, BACK = 0.9, 3.8, 0.2, -1.3           # the walls of the stair hall and of the corridor
STAIR = (2.5, 0.9, 3.73, 5.2)                       # the flight to the attic; the cellar stairs run underneath
STAIR_X = (STAIR[0] + STAIR[2]) / 2

main = lambda y: RIDGE - FALL * abs(y - YR)
gable = lambda x: RC - FALL * abs(x - XC)

# Pale paint going chalky, light metal roof as in the aerial, a floor of old pine.
SIDING, SIDING2, TRIM, FISH = "lapSiding#e0ddd0@0.42", "lapSiding#d6d2c3@0.5", "paint#efece2@0.3", "shake#8fa19a@0.35"
ROOFING, LATTICE, STONE, BRICK = "seamMetal#c3cac8@0.3", "paint#d9d5c8@0.45", "ledgestone#b3a68d@0.45", "brickOld#8d5341@0.5"
PORCHFLOOR, HAINT, IRON, DARK = "planks#6f777a@0.5", "paint#a9c5c6@0.2", "steel#2b2d2f@0.3", "paint#1e1c1a@0.2"
PINE, PINE2, OAK, WALNUT, RAW = "woodFloor#a5743f@0.25", "woodFloor#92643a@0.45", "planks#8c6038@0.12", "planks#4f3423@0.15", "lumber#a07e55@0.3"
PLASTER, GREEN, ROSE, OCHRE, BLUE = "plaster#ded6c2@0.2", "plaster#a9b39a@0.2", "plaster#c9a99a@0.2", "plaster#cfb98a@0.2", "plaster#a7b4bb@0.2"
CEILING, BEAD, LINO, RUG = "plaster#e8e3d6@0.12", "planks#d8d1bf@0.2", "tileFloor#a9a18c@0.35", "carpet#6c2b2b@0.3"
DOORRED = "paint#5a2a26@0.18"
MEET, READ, STUDY, WEST, MIDDLE, RECORDS, WASH, KITCHEN, ENTRY = GREEN, OCHRE, BLUE, ROSE, "plaster#d3cfae@0.2", "plaster#cfc8b6@0.3", "plaster#c3d0c6@0.2", "plaster#ddcb94@0.25", "plaster#d9c9a4@0.2"
WM, WE, XM = -7.1, -3.1, -4.6                       # walls between the back offices, and between the two front rooms
XK, YW = 6.1, -4.0                                  # the kitchen's west wall; the wall between the washroom and the pantry


def tone(x, y):
    """The wall colour of the room a point lies in."""
    if y > FRONT: return MEET if x < XM else READ if x < HW else ENTRY if x < HE else STUDY
    if y > BACK: return ENTRY if x < HE else STUDY
    return WEST if x < WM else MIDDLE if x < WE else RECORDS if x < HW else ENTRY if x < HE else KITCHEN if x > XK or y > YW else WASH


HOME = Looks(PLASTER, None, None, TRIM, WALNUT, TRIM)
WOOD = House(KIT, SIDING, TRIM, PLASTER, "paint#e9e5d8@0.3", DOORRED)

# The garage up the drive, a second frame: u from the drive to North Street, v down the hill.
GA = Frame(20.486, -22.211, math.atan2(0.079, 7.453)); GW, GL = 7.45, 14.16
GF, GU, GP, GR = 1.25, 4.15, 6.95, 9.0              # floor, upper floor, wall plate, ridge
GARAGE = House(KIT, SIDING2, "paint#e3dfd2@0.4", "planks#a8906c@0.4", "paint#ddd8c9@0.4", "paint#41574c@0.3")

HOUSE = [(X0, Y0), (X1, Y0), (X1, YB), (X2, YB), (X2, Y2), (XB, Y2), (XB, Y1), (X0, Y1)]
CROOM = (-2.2, 0.6, 9.6, 6.3)                     # the cellar's inner walls
CUTS = [(grow(HOUSE, -0.12), 1.1), ([(-4.4, -1.9), (11.2, -1.9), (11.2, 6.7), (8.1, 6.7), (8.1, 9.1), (-2.65, 9.1), (-2.65, 6.3), (-4.4, 6.3)], CELLAR - 0.2), ([GA(u, v) for u, v in ((0.15, 0.15), (GW - 0.15, 0.15), (GW - 0.15, GL - 0.15), (0.15, GL - 0.15))], GF - 0.35)]
land = Ground(HERE, KIT.info, CUTS)
KIT.info["cuts"] = land.hero()
