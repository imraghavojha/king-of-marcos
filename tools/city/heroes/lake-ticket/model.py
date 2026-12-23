from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'strip-kit'))
from kit import *
g=Site(here)
list(g.slab(-4.72,-7.9,4.62,7.9,.12))
list(g.slab(-4.98,-8.17,4.95,8.17,3.42,'clayTile#b96856',1,'roof'))
for q in [-1,1]:
    for j in range(5):
        a,b=-7.9+3.16*j,-7.9+3.16*(j+1)
        p=g.bay('Entrance' if j==2 else 'Exhibit', (4.62*q,a),(4.62*q,b),.12,3.11,cream,'door' if j==2 else 'window',frame='paint#705043',sill=.91,top=2.6)
        if j==2:
            g.rect('apron',5.42*q,0,.12,1.82,2.78,.63,stone)
            g.add(p,5.1*q,0,2.96,1.56,4.03,.22,'clayTile#ac5447')
            g.add(p,5.1*q,0,2.81,.26,1.39,.07,warm)
            g.light(5.1*q,0,2.67,'ffbb83',88,5,.04,p)
    for u,v in span(-4.62,4.62,3.4):
        g.bay('Return',(u,q*7.9),(v,q*7.9),.12,3.11,cream,'window',sill=1.96,top=2.54)
    p=g.block('counter',0,q*3.4,.12,5.08,.76,1,wood,'studSiding','partition',inside=1)
    g.add(p,0,q*3.4,1.13,5.22,.89,.09,oak,bevel=.035)
    g.add(p,0,q*3.4,1.33,.51,.44,.34,black)
g.mark('Exhibition ticket desk',0,2.8,.12)
g.route((-6,0,0),(0,0,.12),(6,0,.03))
g.notes=['The survey does not distinguish the two ticket/restroom buildings. This upper one is treated as the ticket counter.']
g.far=[((-4.7,-8,0),(4.7,8,3.44),cream)]
g.save()
