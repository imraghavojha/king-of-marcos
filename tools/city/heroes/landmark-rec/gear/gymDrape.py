from gym import *


def draw(t):
    """A horse blanket thrown over a bench .3 m wide and .46 m high: both sides hang, bound edge, two stripes. Lies across +z."""
    red, wool, edge = np.array((.12, .15, .2)), np.array((.52, .45, .34)), np.array((.75, .68, .5))
    way = [(-.205, .13), (-.195, .24), (-.18, .36), (-.165, .465), (-.09, .492), (0, .484), (.09, .49), (.165, .468), (.18, .35), (.2, .24), (.205, .17)]
    Z = [-.38, -.35, -.24, -.2, -.05, .1, .2, .24, .35, .38]
    with floor(t):
        for i in range(len(Z) - 1):
            tint = edge if i in (0, len(Z) - 2) else red if i in (2, 6) else wool; rows = []
            for z in Z[i:i + 2]:
                rows.append([(x * (1 + .1 * math.sin(z * 9 + y * 6)) + .012 * math.sin(z * 14), y + (.018 * math.sin(z * 11 + x * 9) if y < .4 else .006 * math.sin(z * 17)), z + .03 * math.sin(y * 7) * (x > 0)) for x, y in way])
            t.sheet('cloth', rows, tint, both=True, gloss=1.3, thick=.006)
