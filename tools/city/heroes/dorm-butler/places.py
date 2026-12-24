# Named places of Butler Hall, and its walks. Runs near the end of model.py.
pl = kit.place
for n_, p, note in (("Under the portico", (*P_(0.9, 3.4), PZ), "level 1, between the fins"), ("Lobby doors, left leaf", P_(1.36, -0.8, L[0]), "level 1, stand open"), ("Lobby doors, right leaf", P_(-1.36, -0.8, L[0]), "level 1, stand open"), ("Courtyard door, by the stair", (-7.0, 24.85, L[0]), "level 1, stands open"), ("Courtyard door, south", (-13.65, 18.2, L[0]), "level 1, stands open, through the office"),
                    ("South end door", (CX, -41.2, L[0]), "level 1, stands open"), ("East end door", (35.2, CY, L[0]), "level 1, stands open"), ("Lawn door", south.sides[1](6.5 * PITCH, 5.6, L[0]), "level 1, stands open"), ("Court door of the east wing", east.sides[1](8.5 * PITCH, 5.6, L[0]), "level 1, stands open")): pl("Ways in", n_, p, note)
for k in range(3): pl("Stairs", f"Block stair, level {k + 1}: foot", (*MAIN(-0.6, -0.8), L[k])); pl("Stairs", f"Block stair, to level {k + 2}" if k < 2 else "Block stair, to the flat roof", (*MAIN(0.6, -0.8), LV[k + 1]))
for n_, p, note in (("Lobby floor", (-18.2, 28.4, L[0]), ""), ("Office behind the maroon wall", (-13.0, 20.2, L[0]), ""), ("Games, level 2", (-15.8, 28.0, L[1]), ""), ("Study room, level 2", (-14.9, 19.0, L[1]), ""), ("Television corner, level 2", (-8.6, 30.4, L[1]), ""), ("Sleeping hall, level 3", (-15.8, 30.0, L[2]), ""), ("Room over the study, level 3", (-11.2, 21.6, L[2]), "")): pl("Lobby and block", n_, p, note)
for n_, p, note in (("The king's barber", (-9.0, 29.8, L[0]), "three chairs in the teal alcove, all lamps on; nobody else has this"), ("The regulation moustache", (-8.4, 27.4, L[0]), "a board with sixty pegs, five sizes, one colour"), ("The barber's pole", (-10.9, 25.9, L[0]), "red, cream and gold, at the corner of the alcove"), ("Bench of helmets", (-13.0, 29.8, L[0]), "they keep the places in the line"), ("Camp beds", (-17.0, 26.95, L[2]), "level 3, a stove, washing on a line"), ("Sandbags before the stair", (*P_(1.4, VF + 2.6), land(*P_(1.4, VF + 2.6))), "")): pl("Set `occupied`", n_, p, note)
for n_, p, note in (("Balcony behind the clay screen, level 2", P_(-1.36, 1.3, L[1]), "you see out, nobody sees in"), ("Balcony behind the clay screen, level 3", P_(1.36, 1.3, L[2]), "the same"), ("Flat roof of the block", (-16, 28, TOP), "from the block stair"), ("Foot of the brick stair", (*P_(0, VF + 0.8), land(*P_(0, VF + 0.8))), ""), ("Courtyard", (4, 10, land(4, 10)), "")): pl("Outside", n_, p, note)
wing_places("south wing", south); wing_places("east wing", east)

FOOT_ = P_(0.9, VF + 0.9); lobby_in = [(*FOOT_, land(*FOOT_)), P_(0.9, VF - 2.4, zl), P_(0.9, 3.4, PZ), P_(1.36, 1.0, PZ), P_(1.36, -1.4, L[0])]
ss_, es_ = stairframe(south.sides[0], 16 * PITCH)[0], stairframe(east.sides[0], 11 * PITCH)[0]; U = lambda w, u, k, v=0: w.F(u, v, L[k]); q_, r_ = south.sides[1], east.sides[1]
walks({"brick stair, lobby, barber": [*lobby_in, (-18.2, 31.0, L[0]), (-14.0, 32.0, L[0]), (-11.6, 32.3, L[0]), (-9.3, 30.9, L[0]), (-9.1, 28.8, L[0])],
       "lobby, block stair to the roof": [*lobby_in, (-18.2, 28.0, L[0]), (-12.8, 24.95 + 1.2, L[0]), (-9.0, 24.6, L[0]), *climb(MAIN, 0, 3)],
       "court door, lobby": [(-3.6, 24.85, land(-3.6, 24.85)), (-7.2, 24.85, L[0]), (-12.6, 27.3, L[0])],
       "south wing, end to end": [(CX, -47.4, land(CX, -47.4)), (CX, -41.0, L[0]), (CX, 24.0, L[0])],
       "south end stair": [U(south, 57.0, 0), *climb(ss_, 0, 2), U(south, 57.0, 2), U(south, 2, 2)],
       "east wing, end to end": [(39.4, CY, land(39.4, CY)), (35.0, CY, L[0]), (-9.0, CY, L[0])],
       "east end stair": [U(east, 40.0, 0), *climb(es_, 0, 2), U(east, 40.0, 2), U(east, 2, 2)],
       "lawn door": [(*q_(6.5 * PITCH, 11.4), land(*q_(6.5 * PITCH, 11.4))), q_(6.5 * PITCH, 5.4, L[0]), q_(6.5 * PITCH, 0, L[0])], "court door of the east wing": [(*r_(8.5 * PITCH, 9.4), land(*r_(8.5 * PITCH, 9.4))), r_(8.5 * PITCH, 5.4, L[0]), r_(8.5 * PITCH, 0, L[0])]})
