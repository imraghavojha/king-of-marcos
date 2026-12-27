from gym import *


def draw(t):
    """Three tiers of dumbbells, some missing, some put back askew. 2.6 x .62 x 1.12."""
    with floor(t):
        for s in (-1, 1):
            beam(t, (s * 1.2, .03, -.27), (s * 1.2, .03, .29), .08, .05, GUN); beam(t, (s * 1.2, .04, .2), (s * 1.2, 1.1, -.18), .08, .06, GUN)
        for j in range(3):
            y, z = .27 + j * .36, .16 - j * .13
            with t.at((0, y, z), turn(x=.28)):
                for k in (-.09, .09):
                    t.box('paint', (0, 0, k), (2.42, .045, .05), GUN, bevel=.005, gloss=.8); t.box('vinyl', (0, .026, k), (2.4, .008, .05), (.07, .07, .072), bevel=None)
                n, r = (9, 10, 12)[j], (.085, .073, .058)[j]
                for i in range(n):
                    if t.r.random() < .12:
                        t.r.random(); continue
                    x, a = (i - (n - 1) / 2) * 2.3 / n, t.r.uniform(-.09, .09) if t.r.random() < .8 else .3
                    with t.at((x, .03 + r * .95, 0), turn(y=a)):
                        for s in (-1, 1):
                            t.turned('vinyl', [(0, 0), (r * .86, 0), (r, .012), (r, .075), (r * .86, .088), (0, .088)], (.085, .085, .09), (0, 0, s * .068), along((0, 0, 0), (0, 0, s)), 6 if j < 2 else 10, gloss=1.1, sharp=.9)
                            t.turned('card', [(r * .5, 0), (0, .0008)], WHITE * .8, (0, 0, s * .1565), along((0, 0, 0), (0, 0, s)), 10)
                        t.rod('steel', (0, 0, -.07), (0, 0, .07), .034, CHROME * .75, 8, caps=False, gloss=1.2)
        feet(t, [(s * 1.2, z) for s in (-1, 1) for z in (-.24, .25)])
