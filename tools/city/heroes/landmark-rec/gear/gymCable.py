from gym import *


def draw(t):
    """The long cable station: two towers with a beam between them, stacks behind dark plates, pulleys that slide, handles that hang. 2.6 x 1.2 x 2.3."""
    with floor(t):
        for s in (-1, 1):
            with t.at((s * 1.02, 0, 0), None if s > 0 else turn(y=PI)):
                for z in (-.19, .19):
                    oval(t, [(0, .05, z), (0, 1.1, z), (0, 1.9, z), (-.03, 2.13, z * .8), (-.12, 2.24, z * .4)], .08)
                    stack(t, .02, z * .02 + (.0 if z > 0 else 0), .24, 14, 3 + int(s > 0) * 4, tall=2., deep=.12) if z > 0 else None
                beam(t, (0, .04, -.5), (0, .04, .5), .1, .06); beam(t, (0, 2.05, -.2), (0, 2.05, .2), .09, .05)
                # The post the pulley runs on, with its holes, and the carriage.
                for z in (-.42, .42):
                    beam(t, (0, .05, z), (0, 2.1, z), .06, .06, CHROME * .5, .5); y = 1.72 if z * s > 0 else .42
                    if t.level == 0:
                        for i in range(16):
                            t.box('vinyl', (.031, .3 + i * .105, z), (.002, .02, .02), (.02, .02, .02), bevel=None, skip='-x')
                    t.box('paint', (0, y, z), (.1, .15, .1), GUN, bevel=.008); pulley(t, (.0, y, z + math.copysign(.1, z)), (1, 0, 0), .05); pulley(t, (0, 2.06, z), (1, 0, 0), .055)
                    wire(t, [(.03, 2.05, z), (.03, y + .05, z)]); e = z + math.copysign(.14, z); wire(t, [(0, y, e), (0, y - .1, e + math.copysign(.01, z))])
                    t.tube('webbing', [(0, y - .1, e), (-.055, y - .2, e), (-.06, y - .24, e)], .022, (.1, .1, .1), 4, steps=1, flat=.15); t.tube('webbing', [(0, y - .1, e), (.055, y - .2, e), (.06, y - .24, e)], .022, (.1, .1, .1), 4, steps=1, flat=.15); grip(t, (-.065, y - .245, e), (.065, y - .245, e), .032)
                    beam(t, (0, 2.1, z), (0, 2.1, math.copysign(.19, z)), .06, .05)
                t.box('steel', (-.13, .8, 0), (.008, 1.3, .3), GUN * 1.1, bevel=.002, gloss=1.1); number(t, (-.136, 1.3, 0), '31' if s > 0 else '32', R=turn(y=-PI / 2)); feet(t, [(0, -.47), (0, .47)], (.16, .016, .09))
        oval(t, [(-.95, 2.22, 0), (-.7, 2.27, 0), (0, 2.28, 0), (.7, 2.27, 0), (.95, 2.22, 0)], .1)
        for s in (-1, 1):
            oval(t, [(s * .2, 2.24, 0), (s * .24, 2.16, .04), (s * .3, 2.08, .1), (s * .42, 2.05, .1)], .036, GUN, 8, flat=1.); grip(t, (s * .42, 2.05, .1), (s * .56, 2.06, .1), .036)
