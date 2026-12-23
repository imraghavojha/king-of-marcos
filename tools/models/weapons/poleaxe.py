"""Foot knight's poleaxe: crescent blade, toothed hammer, long top spike, riveted steel strips down an ash haft."""
from kit import *


def poleaxe():
    haft = prism([(-.0150, -.0130, .006), (.0150, -.0130, .006), (.0150, .0130, .006), (-.0150, .0130, .006)], 1.6500, 'ash', .2930, 'y', .003)
    B = [haft, prism([(-.0162, -.0142, .006), (.0162, -.0142, .006), (.0162, .0142, .006), (-.0162, .0142, .006)], .0500, 'forged', -.5080, 'y', .002), lathe([(0, 0), (0, .0130), (-.0060, .0120), (-.0420, .0020), (-.0440, 0)], 'forged', (0, -.5320, 0), 'y')]
    # Steel strips and their rivets
    for s in (-1, 1):
        B.append(prism([(.6600, -.0080, .006), (1.1400, -.0110), (1.1400, .0110), (.6600, .0080, .006)], .0030, 'forged', s * .0160, b=.0008))
        B += [lathe([(-.001, 0), (-.001, .0052), (.0010, .0048), (.0026, .0030), (.0030, 0)], 'brass' if i % 2 else 'forged', (s * .0174, .6850 + i * .0720, 0), (s, 0, 0)) for i in range(6)]
    # Socket block, cross bolt
    B += [prism([(-.0205, -.0190, .004), (.0205, -.0190, .004), (.0205, .0190, .004), (-.0205, .0190, .004)], .1040, 'forged', 1.1700, 'y', .0030), lathe([(-.0300, 0), (-.0300, .0060), (-.0260, .0090), (.0260, .0090), (.0300, .0060), (.0300, 0)], 'forged', (0, 1.1700, 0), 'x', n=4, phase=pi / 4)]
    # Top spike, four sided
    B += [lathe([(1.2180, 0), (1.2180, .0210), (1.2260, .0150), (1.2340, .0145), (1.2440, .0215), (1.3000, .0165), (1.4330, .0008), (1.4350, 0)], 'forged', (0, 0, 0), n=4, phase=pi / 4 if False else 0)]
    # Blade: thick at the neck, thin at the crescent
    edge = [(1.0620, .1360), (1.0950, .1710), (1.1360, .1930), (1.1800, .2000), (1.2240, .1920), (1.2640, .1690), (1.2950, .1330)]
    back = [(1.2700, .1180), (1.2350, .0850), (1.2130, .0500), (1.2080, .0150)]
    front = [(1.1320, .0150), (1.1260, .0500), (1.1100, .0850), (1.0860, .1150)]
    out = curve(edge, back, front)
    c = Vector((1.1700, .0100))
    def thick(p, d):
        """Half thickness by height above the haft."""
        return max(.0007, .0085 - .0066 * min(1, max(0, (p[1] - .015) / .110)) if d == 0 else .0009)
    inner = [(c.x + (y - c.x) * .915, .015 + (z - .015) * .915) for y, z in out]
    rs = []
    for s, ring, d in ((-1, inner, 0), (0, out, 1), (1, inner, 0)):
        rs.append([(s * thick(p, d), p[0], p[1]) for p in ring])
    B.append(paint(rings(rs, 'forged'), 'edge', lambda q, n: abs(q[0]) < .0016 and q[2] > .115))
    # Hammer with a crown of teeth
    ham = prism([(1.1400, -.0150), (1.2000, -.0150), (1.1920, -.0420, .012), (1.2080, -.0760, .002), (1.2080, -.0920), (1.1320, -.0920), (1.1320, -.0760, .002), (1.1480, -.0420, .012)], .0360, 'forged', b=.0040)
    ham = cut(ham, *[prism([(1.1330 + i * .0149, -.0930), (1.1404 + i * .0149, -.0800), (1.1478 + i * .0149, -.0930)], .06, 'forged', b=0) for i in range(5)], *[prism([(x - .0072, -.0930), (x, -.0800), (x + .0072, -.0930)], .12, 'forged', 1.17, 'y', 0) for x in (-.0090, .0090)])
    B.append(ham)
    # Leather wrap for the rear hand, hand guard disc ahead of the front one
    n = 17
    B += [turn(prism([(-.0172, -.0152, .007), (.0172, -.0152, .007), (.0172, .0152, .007), (-.0172, .0152, .007)], .0156, 'leather', -.1200 + i * .0150, 'y', .0014), 5, 'x', (0, -.12 + i * .015, 0)) for i in range(n)]
    B += [lathe([(.7000 - .0015, .0130), (.6985, .0420), (.7000, .0440), (.7015, .0420), (.7015, .0130)], 'forged', (0, 0, 0), loop=True)]
    return dict(body=B)


META = dict(poleaxe=dict(build=poleaxe, err=.0002, unit=1.7, cage=.0006, sockets=dict(right=(0, 0, 0), left=(0, .536, 0), muzzle=(0, 1.435, 0), port=(0, 1.17, .1), magazine=(0, 0, 0), sight=(0, 1.0, .02)), moves={}))
