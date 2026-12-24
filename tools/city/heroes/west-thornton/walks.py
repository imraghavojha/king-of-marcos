"""Routes for quad-kit/walk.ts and the places for PLACES.md, from the same numbers as the walls. Writes walks.json."""
import json

from plan import *

A, C = ATTIC, CELLAR
g = lambda x, y: (x, y, land(x, y)); q = lambda u, v, z: (*GA(u, v), z); gq = lambda u, v: g(*GA(u, v))
W = {
    "front steps, hall, back door": [g(2.1, 20), g(2.1, 15.6), (2.1, 12.2, 0.02), (2.1, 8.3, PORCH), (1.72, 7.3, PORCH), (1.72, 5.7, G), (1.72, -0.5, G), (2.35, -1.6, G), (2.35, -6.7, G), g(2.35, -9.4)],
    "hall to the attic": [(1.7, 5.75, G), (STAIR_X, 5.75, G), (STAIR_X, 0.3, A), (1.6, -0.9, A), (-3.4, -0.9, A), (-3.4, 0.6, A), (-6.5, 0.6, A), (-9.0, -0.3, A), (-10.6, -0.3, A)],
    "attic, down the iron stair": [(-10.4, -0.3, A), (-11.9, -0.3, A), (-11.92, -6.3, land(-11.92, -6.3, False)), g(-12, -8.4)],
    "attic to the lookout": [(STAIR_X, 0.3, A), (4.7, 0.6, A), (4.7, 4.3, A), (2.9, 5.6, A), (2.9, 7.6, A)],
    "cellar, out under the porch": [(2.0, -0.4, G), (STAIR_X, -0.2, G), (STAIR_X, 5.2, C), (5.76, 5.4, C), (5.76, 7.6, land(5.76, 7.6)), g(9.4, 7.7), g(13.5, 8.6)],
    "meeting room, reading room, porch": [(-6.2, -0.55, G), (-7.4, -0.5, G), (-7.4, 1.1, G), (-5.6, 1.75, G), (-3.6, 1.8, G), (-1.9, 2.0, G), (-1.9, 4.6, G), (-1.35, 5.6, G), (-1.35, 7.2, PORCH), (1.6, 7.3, PORCH)],
    "staff room, kitchen, drive": [(3.0, -0.55, G), (4.8, -0.45, G), (5.6, 0.75, G), (9.6, 0.8, G), (9.6, -2.1, G), (10.1, -3.0, G), (10.1, -5.3, G), (11.65, -5.6, G - 0.12), (11.65, -8.6, land(11.65, -8.6))],
    "west office": [(-9.2, -0.3, G), (-9.2, -4.0, G)], "middle office": [(-4.0, -0.3, G), (-4.6, -3.2, G)], "records": [(-1.6, -0.3, G), (-1.2, -4.6, G)],
    "washroom and pantry": [(2.4, -4.6, G), (3.2, -5.55, G), (4.9, -5.7, G), (3.2, -5.55, G), (2.9, -2.4, G), (5.0, -2.6, G), (7.2, -3.0, G)],
    "garage, workshop, loft, outside stair": [gq(-3, 6.75), q(1.2, 6.75, GF), q(1.2, 8.6, GF), q(1.2, 10.3, GF), q(4.6, 10.6, GF), q(5.6, 12.6, GF), q(5.75, 13.65, GF), q(6.68, 13.7, GF), q(6.68, 9.1, GU), q(2.2, 8.6, GU), q(1.6, 7.6, GU), q(1.6, 5.2, GU), q(2.2, 1.6, GU), q(4.85, 1.4, GU), q(4.85, -0.6, GU - 0.04), q(4.0, -0.62, GU - 0.04), q(0.0, -0.63, land(*GA(0.0, -0.63), False)), gq(-1.6, -0.6)],
    "workshop door": [gq(-2.4, 10.6), q(1.0, 10.6, GF)],
    "street, over the lawn to the porch": [g(32.2, 13.1), g(28.6, 13.1), g(19.5, 14.3), g(11, 16.4), g(2.1, 18.6), g(2.1, 15.6), (2.1, 12.2, 0.02)],
    "shuttle stop, watch at the crossing": [g(32.2, 13.1), g(32.1, 18.4), g(32.2, 13.1), g(28.4, 13.1), g(26.2, 16.5), g(27.4, 21.8)],
}


def everything():
    (HERE / "walks.json").write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps([[round(v, 2) for v in p] for p in row])}" for k, row in W.items()) + "\n}\n"); P = KIT.place
    for name, p, note in (("Front steps", g(2.1, 16), "from West Woods Street up to the porch"), ("Front door", (1.72, 7.3, PORCH), "stands open"), ("Garden door of the reading room", (-1.35, 7.3, PORCH), "stands open"), ("Back door", g(2.35, -8.6), "toward the drive"), ("Kitchen door", (11.65, -5.6, G - 0.12), "over the small deck"), ("Cellar door", g(9.4, 7.7), "under the porch, past the loose lattice"), ("Iron stair, foot", g(-12, -7.6), "west side, up to the attic"), ("Garage, open bay", gq(-1.6, 6.75), ""), ("Garage, workshop door", gq(-1.4, 10.6), ""), ("Garage, outside stair", gq(-1.0, -0.6), "uphill end, to the loft")): P("Ways in", name, p, note)
    for name, p, note in (("Hall with the photographs", (1.7, 3.0, G), "about forty frames; every face is cut out in a neat oval"), ("Meeting room", (-7.4, 1.2, G), "the old front parlour, with the family's dining table"), ("Director's reading room", (-1.9, 2.0, G), "piano, fireplace, books"), ("Staff room", (7.0, 3.4, G), "four desks in the old dining room"), ("Records", (-1.2, -3.6, G), "steel racks on both sides"), ("Washroom", (4.9, -5.7, G), "the tub is full of tax files"), ("Kitchen", (9.4, -5.4, G), "children's heights on the frame of the pantry door"), ("Attic", (0.0, -0.9, A), ""), ("Table with the cut-out faces", (3.6, 7.0, A), "scissors, a jar of paper ovals, one photograph half done"), ("Cellar", (4.4, 4.6, C), "furnace, coal bin, stores"), ("Garage bays", q(2.2, 6.6, GF), "a car under a dust sheet, the grounds cart"), ("Workshop", q(3.8, 10.4, GF), "a sign with half a name on trestles"), ("Garage loft", q(2.2, 8.8, GU), "somebody lived here once")): P("Rooms", name, p, note)
