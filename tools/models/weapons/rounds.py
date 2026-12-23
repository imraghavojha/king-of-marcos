"""Loose ammunition: live rounds and fired cases, each its own part with its base at the origin, nose along +y."""
from kit import *


def fired12():
    r = .01016
    tube_ = lathe([(.0150, .0094), (.0150, r), (.0600, r), (.0670, r + .0004), (.0692, r - .0004), (.0686, .0088), (.0160, .0088)], 'hull', loop=True)
    return [tube_, *shell12(0, 0, 0)[1:]]


def rounds():
    out = dict(shell12=shell12(0, 0, 0), case12=fired12())
    for k, tip in (('9mm', 'copper'), ('357', 'copper'), ('556', 'copper'), ('308', 'copper'), ('3030', 'lead'), ('50', 'copper')):
        rim = k in ('357', '3030')
        out['round' + k] = cartridge(k, 0, 0, 0, True, tip=tip, rim=rim)
        out['case' + k] = cartridge(k, 0, 0, 0, False, rim=rim)
    return out


NAMES = ('shell12', 'case12') + tuple(p + k for k in ('9mm', '357', '556', '308', '3030', '50') for p in ('round', 'case'))
META = dict(rounds=dict(build=rounds, err=.00008, alone=NAMES, density={k: .8 for k in NAMES}, sockets={}, moves={}))
