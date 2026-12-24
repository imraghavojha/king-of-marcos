"""The research greenhouses on paper: five buildings in one yard below Sima Hall.

Axes are the model's: y runs down the hill toward West Woods Street, x toward North Street, z up. World y is z - 3.78.
House 1 is c64502, the head house c64503, House 2 with the teaching lab c23273, the shade house c30460, the unfinished house c36008.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.append(str(HERE.parent / "west-thornton"))  # for common.py alone; this folder's own files come first
from common import *  # noqa: E402,F401,F403
from common import Frame, Ground, Hall, House, grow  # noqa: E402

HALL = Hall(HERE); KIT, ROOM, STREET = HALL.kit, HALL.inside, HALL.street
LOW = -1.35                              # how deep things out of doors reach, so that they stand on the slope

# The game's glass is opaque: it shows a painted room. Panes here carry only what clings to glass, and one looks through between it.
# When the game has a clear pane, put its material name here and every pane gets its sheet.
CLEAR = None

# House 1: four rooms in a row, u along the ridge toward North Street, v up from the yard.
H1 = Frame(-14.66, -4.833, 0.0); L1, W1, F1, E1, R1 = 29.32, 9.666, 0.08, 3.92, 6.38; BAY1 = L1 / 8; ROOM1 = L1 / 4
DOORS1 = (5.13, 12.13, 19.66, 26.6)      # in the yard wall, where the survey's paths end
# House 2: u from the lower yard toward the street, v from the east wall westward. Beyond L2 follows the teaching lab.
LONG = Frame(16.556, -22.968, -0.08306); W2 = 12.95; L2 = 29.7; F2, E2, R2 = 0.0, 4.15, 7.27; BAY2 = L2 / 8
_o = LONG(W2, 0); H2 = Frame(_o[0], _o[1], LONG.angle + math.pi / 2)
LAB = (-0.84, 14.25, L2, 37.0)           # v0, v1, u0, u1 in House 2's frame
# The head house: u from the drive toward House 1, v from the yard toward the street.
HEAD = Frame(-31.559, -6.062, 0.00722); LH, WH, FH, EH, RH = 13.15, 12.09, 0.45, 3.66, 6.86
WX, WB, WS = 3.9, 4.0, 6.6               # the strip of small rooms: its wall, then boiler | store | office
MEZ = 3.2                                # the pot loft over that strip
SHADE = Frame(-36.4, -24.62, 0.0); SL, SW = 12.12, 5.88
HOOP = Frame(-23.4, -24.05, 0.0); HL, HW_, HR = 12.24, 6.1, 4.45

ALU, OLD, GALV, IRON = "steel#c2c8c8@0.25", "paint#dfe2dc@0.45", "steel#9aa1a2@0.4", "steel#3a3d3f@0.35"
BLOCK, SLAB, GRAVEL, DIRT = "block#b9b3a5@0.45", "concreteWorn#aaa598@0.5", "gravelRoof#a59d8c@0.5", "concreteWorn#8c7355@0.8"
REDROOF, METALWALL, TRIM = "seamMetal#b4654c@0.4", "corrugated#d9d6ca@0.4", "paint#e6e2d6@0.35"
CHALK, MIST, ALGAE = "paint#e9ece6@0.25", "paint#cfd8d6@0.1", "paint#7f8f6a@0.6"
SOIL, POT, BLACKPOT, WHITEPOT = "carpet#3d2d21@0.6", "clayTile#a8603f@0.4", "paint#26272a@0.35", "paint#d9d9d2@0.3"
PLYWOOD, PINEWOOD, RAW = "osb#b3905f@0.4", "lumber#b08c5c@0.35", "planks#a08157@0.45"
VIOLET = "#a24dff"

rect = lambda F, u0, v0, u1, v1: [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]
CUTS = [(rect(H1, 0.1, 0.1, L1 - 0.1, W1 - 0.1), F1 - 0.15), (rect(HEAD, 0.1, 0.1, LH - 0.1, WH - 0.1), FH - 0.2), (rect(H2, 0.1, 0.1, L2, W2 - 0.1), F2 - 0.2), (rect(H2, L2, LAB[0] + 0.1, LAB[3] - 0.1, LAB[1] - 0.1), F2 - 0.2)]
land = Ground(HERE, KIT.info, CUTS)
KIT.info["cuts"] = land.hero()


def planted(name, at, z, size, build="woodDoor", turn=0.0, set_=None, kind="parapet", low=LOW, inside=False, **more):
    """A solid thing out of doors. Its panel reaches down into the slope, because only what touches the lowest ground counts as standing."""
    top, foot = z + size[2], min(z, low); p = KIT.panel(name, kind, build, (*at, (top + foot) / 2), turn, 0.0, (size[0], top - foot, size[1]), 0, set=set_, **more)
    return p, p.mesh((*at, z), inside)


def thing(name, F, u, v, z, size, build="woodDoor", turn=0.0, set_=None, kind="parapet", inside=False, **more):
    """A solid thing on a floor, in a house's frame. The mesh's origin is the middle of its foot."""
    p = KIT.panel(name, kind, build, F(u, v, z + size[2] / 2), F.angle + turn, 0.0, (size[0], size[2], size[1]), 1, set=set_, **more)
    return p, p.mesh(F(u, v, z), inside)


def blade(m, o, d, l, w, material, droop=0.25):
    """One leaf seen from both sides: from `o` along the direction `d`, `l` long, `w` wide, bending down at its end."""
    n = math.hypot(d[0], d[1]) or 1.0; s = (-d[1] / n * w / 2, d[0] / n * w / 2, 0); c = (o[0] + d[0] * l * 0.5, o[1] + d[1] * l * 0.5, o[2] + d[2] * l * 0.5); t = (o[0] + d[0] * l, o[1] + d[1] * l, o[2] + d[2] * l - droop * l)
    q = [o, (c[0] + s[0], c[1] + s[1], c[2]), t, (c[0] - s[0], c[1] - s[1], c[2])]; m.face(q, material); m.face(q[::-1], material)
