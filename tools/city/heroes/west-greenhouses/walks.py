"""Routes for quad-kit/walk.ts and the places for PLACES.md, from the same numbers as the walls. Writes walks.json."""
import json

from plan import *

g = lambda x, y: (x, y, land(x, y)); a = lambda u, v: (*H1(u, v), F1); b = lambda u, v: (*H2(u, v), F2); h = lambda u, v, z=FH: (*HEAD(u, v), z); gb = lambda u, v: g(*H2(u, v)); gh = lambda u, v: g(*HEAD(u, v)); R = ROOM1
W = {
    "street, head house, House 1 from end to end": [g(-20.2, 18), g(-20.2, 7.2), gh(11.5, 13.4), h(11.5, 11.2), h(11.0, 8.4), h(12.0, 6.05), gh(14.3, 6.05), g(-15.6, 0.0), a(0.9, 4.83), a(6.3, 4.8), a(8.4, 4.8), a(13.6, 4.8), a(15.8, 4.8), a(20.9, 4.8), a(23.2, 4.8), a(28.0, 4.83), g(15.9, 0.0)],
    "yard, the four doors of House 1": [g(-16.4, -6.4), g(H1.x + DOORS1[0], -6.3), a(DOORS1[0], 1.0), a(DOORS1[0], 4.7), a(DOORS1[0], 1.0), g(H1.x + DOORS1[0], -6.3), g(H1.x + DOORS1[1], -6.3), a(DOORS1[1], 1.0), a(DOORS1[1], 4.7), a(DOORS1[1], 1.0), g(H1.x + DOORS1[1], -6.3), g(H1.x + DOORS1[2], -6.3), a(DOORS1[2], 1.0), a(DOORS1[2], 4.7), a(DOORS1[2], 1.0), g(H1.x + DOORS1[2], -6.3), g(H1.x + DOORS1[3], -6.3), a(DOORS1[3], 1.0), a(DOORS1[3], 4.4)],
    "behind the benches": [a(0.75, 4.8), a(0.75, 7.6), a(6.6, 7.6)],
    "House 2 from the lower yard to the street": [gb(-3.6, 6.5), b(1.0, 6.5), b(13.9, 6.5), b(15.8, 6.5), b(21.0, 6.5), b(28.9, 6.5), b(30.4, 6.3), b(32.9, 6.1), b(35.4, 6.2), b(36.0, 8.35), gb(39.6, 8.35)],
    "House 2, doors to the yard": [gb(5.57, 14.4), b(5.57, 12.0), b(5.57, 7.2), b(11.0, 6.5), b(15.8, 6.4), b(20.4, 6.0), b(20.4, 0.9), gb(20.4, -1.6)],
    "House 2, west door among the tomatoes": [g(15.9, 1.2), gb(24.1, 14.0), b(24.1, 12.0), b(24.1, 7.0)],
    "lab and pump room": [gb(31.3, 15.8), b(31.3, 13.6), b(33.0, 12.6), b(33.0, 6.4), b(33.3, 5.7), b(33.3, 4.0), b(35.6, 2.6), b(36.1, 1.65), gb(38.6, 1.65)],
    "yard, shed, pot loft": [gh(9.55, -1.6), h(9.55, 1.3), h(10.5, 1.6), h(10.5, 3.3), h(6.8, 3.0), h(5.6, 1.7), h(4.55, 0.85), h(4.55, 5.9, MEZ), h(3.0, 5.9, MEZ), h(1.8, 5.6, MEZ), h(1.8, 8.6, MEZ)],
    "boiler room, store, office": [h(6.8, 2.6), h(5.4, 1.2), h(4.6, 0.85), h(3.0, 0.85), h(1.5, 0.95), gh(1.55, -1.4), h(1.55, 0.95), h(3.0, 0.85), h(5.5, 0.85), h(5.9, 4.0), h(5.4, 6.4)],
    "office from the drive": [gh(-1.4, 10.6), h(1.0, 10.6), h(2.6, 8.35), h(4.6, 8.35), h(6.0, 9.0)],
    "shade house and hoops": [g(-20.0, -12.0), g(-23.8, -15.6), g(*SHADE(10.5, 7.2)), g(*SHADE(7.5, 6.8)), g(*SHADE(7.6, 3.4)), g(*SHADE(10.8, 3.4)), g(*SHADE(11.2, 4.4)), g(*SHADE(12.6, 4.4)), g(*HOOP(0.0, 3.05)), g(*HOOP(4.2, 3.05)), g(*HOOP(11.0, 3.05)), g(*HOOP(13.4, 3.05))],
    "street, forecourt, toll post, lane, east gap, yard": [g(-45.5, 21), g(-43.6, 13), g(-38.4, 9), g(-35.0, 5.4), g(-35.0, 3.6), g(-36.4, 1.6), g(-38.6, -2), g(-38.3, -7.2), g(-31, -10.4), g(-22.8, -11.2)],
    "round the shade house, steps, footpath to the south street": [g(-33, -11.5), g(-37.2, -16.4), g(-38.3, -23.0), g(-37.6, -25.6), g(-30, -26.3), g(-24.2, -26.6), g(-24.2, -31.2), g(-27.5, -33.6), g(-37.2, -38.4), g(-46.5, -46), g(-53.6, -56.5)],
    "up into the deer blind": [g(-40.4, -32.7), (-35.4, -32.7, land(-34.6, -33.0) + 2.05), (-34.5, -33.0, land(-34.6, -33.0) + 2.05)],
    "contractor's lot": [g(28, -34.5), g(18, -35), g(10.6, -37.6), g(10.4, -45.5), g(1.4, -44.2), g(-3.5, -44)],
}


def everything():
    (HERE / "walks.json").write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps([[round(v, 2) for v in p] for p in row])}" for k, row in W.items()) + "\n}\n"); P = KIT.place
    for name, p, note in (("Head house, street door", gh(11.5, 13.6), "stands open"), ("Head house, yard door", gh(9.55, -1.6), "a wide opening, 2.8 m"), ("House 1, first yard door", g(H1.x + DOORS1[0], -6.3), "one door for each of the four rooms"), ("House 2, lower door", gb(-3.0, 6.5), "wide enough for a cart"), ("Lab, street door", gb(39.6, 8.35), "steps"), ("Yard", g(-3.0, -11.0), "gravel, compost bays, rain cistern"), ("Shade house, open side", g(*SHADE(7.5, 7.4)), "cloth rolled up")): P("Outside", name, p, note)
    for name, p, note in (("Propagation", a(6.3, 4.8), "Room 1: seed trays, a mist line"), ("Violet room", a(12.6, 4.8), "Room 2: grow lamps, circuit `grow`; whoever stands here at night is seen from everywhere"), ("Drought trial", a(20.6, 4.8), "Room 3: the plants dry out by design, sign \"do not water\""), ("Warm house", a(26.4, 4.7), "Room 4: bananas and a lily pond; the leaves hide a person"), ("Wild rice tanks", b(9.0, 6.5), "Texas wild rice in moving water, six tanks to crouch behind"), ("Tomato rows", b(22.2, 6.5), "green walls on strings: they hide people and stop nothing"), ("Teaching lab", b(33.0, 12.6), "microscopes, a window onto the tomatoes"), ("Pump room", b(33.3, 3.6), "nutrient tanks A, B and acid"),
                         ("Potting shed", h(7.0, 5.2), "benches, soil, tools"), ("Boiler room", h(1.6, 1.0), "fire, circuit `heat`"), ("Store", h(3.0, 5.3), "yellow shelves with canisters"), ("Greenhouse office", h(1.6, 9.6), "desk, files"), ("Pot loft", h(1.8, 5.6, MEZ), "over the small rooms, a louvre toward Sima Hall and one toward House 1")): P("Inside", name, p, note)
