from gym import *


def draw(t):
    """Leg press at 45 degrees: a sled on two rails, plates on its horns, a deep seat. 1.3 x 2.1 x 1.45."""
    with floor(t):
        for s in (-1, 1):
            beam(t, (s * .3, .1, .62), (s * .3, 1.3, -.78), .07, .09); bright(t, (s * .3, .21, .62), (s * .3, 1.38, -.75), .035, 8)
            beam(t, (s * .3, .04, -.95), (s * .3, .04, .95), .07, .07); beam(t, (s * .3, 1.28, -.76), (s * .3, .06, -.86), .06, .06); beam(t, (s * .3, .62, -.02), (s * .3, .06, .3), .05, .05)
            # The horns with their plates.
            bright(t, (s * .33, .98, -.29), (s * .62, .98, -.29), .048, 10)
            for i in range(3 if s > 0 else 2):
                disc(t, (s * (.4 + i * .038), .98, -.29))
            grip(t, (s * .36, .36, .62), (s * .36, .5, .56)); beam(t, (s * .3, .2, .6), (s * .36, .36, .62), .03, .03)
        for z in (-.93, .93, .3):
            beam(t, (-.3, .04, z), (.3, .04, z), .06, .05)
        with t.at((0, .92, -.32), turn(x=.86)):
            t.box('paint', (0, .02, 0), (.62, .07, .5), GUN, bevel=.01); t.box('zinc', (0, .062, 0), (.6, .012, .62), (.55, .55, .56), bevel=.004)
            for i in range(9 if t.level == 0 else 0):
                t.box('zinc', (0, .07, -.26 + i * .065), (.56, .005, .012), (.8, .8, .8), bevel=None, skip='-y')
        pad(t, (0, .86, .84), (.42, .86, .09), turn(x=.62), bow=.02); pad(t, (0, .33, .52), (.44, .09, .36), turn(x=-.22)); pad(t, (0, 1.17, 1.02), (.26, .16, .07), turn(x=.62), seam=False)
        beam(t, (0, .1, .93), (0, .72, .92), .08, .06); number(t, (.0, .1, .965), '18'); feet(t, [(s * .3, z) for s in (-1, 1) for z in (-.9, .9)])
