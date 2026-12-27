from gym import *


def draw(t):
    """A box to jump on: black tube, green rubber on top. .52 x .52 x .6."""
    with floor(t):
        for s in (-1, 1):
            for z in (-1, 1):
                beam(t, (s * .24, .02, z * .24), (s * .2, .55, z * .2), .035, .035, GUN)
            beam(t, (s * .235, .08, -.235), (s * .235, .08, .235), .03, .03, GUN); beam(t, (-.235, .08, s * .235), (.235, .08, s * .235), .03, .03, GUN)
        t.box('pine', (0, .565, 0), (.47, .02, .47), WOOD * .5, bevel=.003); t.box('vinyl', (0, .584, 0), (.46, .014, .46), (.05, .15, .08), bevel=.004, gloss=1.3); feet(t, [(s * .24, z * .24) for s in (-1, 1) for z in (-1, 1)], (.045, .02, .045))
