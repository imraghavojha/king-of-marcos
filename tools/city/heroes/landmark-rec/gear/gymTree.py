from gym import *


def draw(t):
    """A tree for spare plates. .62 x .7 x 1.2."""
    with floor(t):
        beam(t, (0, .05, 0), (0, 1.18, 0), .08, .08, GUN)
        for s in (-1, 1):
            beam(t, (s * .28, .03, -.32), (s * .28, .03, .32), .06, .05, GUN); beam(t, (0, .06, 0), (s * .28, .04, 0), .06, .05, GUN)
            for y, r, n in ((.34, .225, 3), (.76, .18, 2), (1.1, .13, 3)):
                bright(t, (s * .04, y, 0), (s * .28, y + .02, 0), .046, 9)
                for i in range(n - (s < 0)):
                    disc(t, (s * (.075 + i * .037), y + .004, 0), r=r, n=22)
        feet(t, [(s * .28, z) for s in (-1, 1) for z in (-.3, .3)], (.07, .02, .07))
