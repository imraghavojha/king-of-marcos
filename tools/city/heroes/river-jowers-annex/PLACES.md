# Jowers Annex: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Car park | 560.28 | -38.05 | 286.34 |  |
| Street side | 535.06 | -38.17 | 283.35 | stair to the terrace |
| Under the trees | 522.68 | -37.45 | 244.13 | in front of the boiler house |
| Behind the boiler house | 508.94 | -37.85 | 228.76 | tank and shed |
| Tower roof | 548.58 | -25.75 | 288.37 | sees river and stadium |
| Terrace | 537.07 | -31.01 | 276.67 | three ways up |
| Red roof | 517.11 | -33.46 | 233.97 | stair, shed or tank |

## Tower

| Place | x | y | z | Note |
|---|---|---|---|---|
| Climbing hall | 549.74 | -37.88 | 290.05 | open to the roof |
| Foot of the stairs | 544.25 | -37.88 | 283.35 | four ways |
| Gallery 1 | 545.04 | -34.43 | 284.11 |  |
| Gallery 2 | 543.25 | -31.01 | 282.37 | door to the terrace |
| Gallery 3 | 545.04 | -28.38 | 283.83 |  |

## Annex

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall | 538.21 | -37.88 | 276.94 |  |
| Room for knees | 533.33 | -37.88 | 272.63 | couches, ice |
| Ball store | 530.74 | -37.88 | 269.99 |  |
| Corridor | 538.06 | -34.43 | 276.8 |  |
| Laboratory | 533.61 | -34.43 | 272.77 | belts |
| Coaches | 530.11 | -34.43 | 270.63 | door to the outside stair |

## Boiler house

| Place | x | y | z | Note |
|---|---|---|---|---|
| Boiler fronts | 517.11 | -37.1 | 238.77 | the forge |
| Between the boilers | 514.37 | -37.1 | 234.95 |  |
| Pumps | 512.39 | -37.1 | 232.19 |  |
| Bench | 511.66 | -37.1 | 238.38 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`boiler` 4, `climb` 2, `doors` 8, `fires` 2, `hall` 1, `lab` 1, `rooms` 4, `stairs` 6

# The Jowers annexes and the boiler house (`c64511 c64512 c23814`)

x points to the street, y north. `model.py` the shells of the two annexes and the link; `tower.py` the climbing hall (`c64511`); `annex.py` the
rooms for health and movement (`c64512`) with the outside stair; `boiler.py` the boiler house (`c23814`), 50 m south, with a frame of its own
(`KB`, turned by -10 degrees); `army.py` the occupation and the places.

## Documented
- The outlines: two strips of 4.3 by 15.3 m, end to end with 0.8 m between them, and a house of 10.7 by 12 m under trees.
- Boiler house: eave 3.84 m, ridge 4.98 m, roof colour #b38279. City name "Strahan/Jowers Boiler".
- Annex: eave 7.07 m, two storeys, roof #ad8879 (height given by the city). Aerial picture: street in the east, car park north, cooling units
  and a red-roofed house close by in the west, trees round the boiler house.

## Guessed
- The tower's 12.33 m. The survey marks its own figure as assumed from three storeys and is not sure of it (0.28). Nothing else on the plot
  says what the strip is, and the aerial picture shows grass and parked cars there. So its use is invented: a hall for climbing, thin and high.
- Health and movement in the annex (couches, an ice bath, belts to run on), the coaches' office, the terrace on the roof.
- The whole inside of the boiler house: two fire-tube boilers, one cold and open, a feed tank, softeners, a bench; the lantern and the stack.
- `CLIMB`, `TOWERS`, `HEALTH AND MOVEMENT`, `BOILER HOUSE` are plain words. No real name is used.

## Ways through
- Tower: doors north, west and to the street; the link on two floors and a door to the terrace on the third. Up: four flights, or the four big
  shapes on the climbing wall, each one jump above the last, which end near gallery 2.
- Annex: doors south, west and to the street, and one upstairs from the outside stair. Up: inner stair, outside stair (to the terrace too).
- Boiler house: gate and door in the north, doors west, south and east. On the roof: steel stair in the east; box, then shed in the south.
- `walks.json` holds eight routes. They only walk. The jumps (climbing wall, box to shed to roof) are reckoned from heights of 1.1 to 1.9 m
  against the 1.94 m a player can climb; nobody has tried them in the game.

## Standing and falling
- The tower's long walls carry galleries and roof; without them on the ground floor the tower goes. The same holds for the annex.
- The boiler house rests on its walls and four columns. The stack stands alone.

## Sets and lamps
- `occupied`: boiler no 1 is the smith's fire, with anvil, tub, swords and armour; a beacon, wood and shields on the tower; a map and a radio.
- Circuits: `climb stairs hall rooms lab boiler doors fires`.

## To know
- The flood test calls galleries 2 and 3 and the tower roof "one way". It closes every opening with a circle of 0.95 m, and the landing at the
  open way to the terrace is narrower than that. That way has no leaf to shut, and `a1` climbs past it from the ground.
- The staging check says 16.3 m: that is the standard on the tower roof.
