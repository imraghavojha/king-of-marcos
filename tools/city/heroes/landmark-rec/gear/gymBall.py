from gym import *


def draw(t):
    """A ball to sit on, a little flat, with the rings and the plug. .65 across."""
    with floor(t):
        r = .32
        prof = [(r * math.sin(a), .315 - r * math.cos(a) * (.97 if a > .5 else .96)) for a in np.linspace(.0, PI, 25)]
        t.turned('vinyl', [(q, max(y, .002)) for q, y in prof], (.1, .16, .33), n=26, gloss=.75, sharp=.2)
        for a in (.8, 1.1, 1.4, 1.75, 2.05, 2.35) if t.level < 2 else ():
            t.turned('vinyl', [(r * math.sin(a - .012), .315 - r * math.cos(a - .012) * .97), (r * math.sin(a) + .003, .315 - r * math.cos(a) * .97), (r * math.sin(a + .012), .315 - r * math.cos(a + .012) * .97)], (.08, .13, .27), n=26, gloss=.8, sharp=.2)
