# University Physical Plant Garage: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| South gate | 74.88 | -23.72 | -256.56 | from the road |
| East gate | 143.79 | -22.35 | -325.99 | at the end of the lane |
| Upper gate | -6.93 | -18.16 | -346.33 |  |
| West gate | 22.17 | -20.46 | -301.29 | beside the gate house |
| Middle yard | 85.07 | -21.59 | -307.31 |  |
| Dock | 121.48 | -22.0 | -315.54 | between the lorries |
| Long lane | 100.22 | -23.62 | -283.01 | carts to the north, shops to the south |
| Upper lot | 8.75 | -17.9 | -336.45 | mulch heaps |
| Fuel island | 46.32 | -16.59 | -341.9 | on a terrace |
| Salt and mulch | 10.46 | -16.99 | -345.61 |  |
| Behind the garage | 42.93 | -20.85 | -324.99 | two north doors |
| Hill door | 120.91 | -18.79 | -353.1 | above the stores |

## Garage

| Place | x | y | z | Note |
|---|---|---|---|---|
| Garage, bays | 53.3 | -20.39 | -310.53 | five bays, pit, two lifts |
| Garage, office | 40.86 | -20.39 | -311.02 |  |
| Garage, tyres | 52.88 | -20.39 | -323.9 |  |
| Garage, parts counter | 62.91 | -20.39 | -327.06 | way to the stores |
| Garage, gallery | 47.61 | -17.09 | -317.27 | two stairs |

## Stores

| Place | x | y | z | Note |
|---|---|---|---|---|
| Locksmith | 66.08 | -20.39 | -330.68 | the safe is open |
| Painters | 68.9 | -20.39 | -338.98 |  |
| Electricians | 75.66 | -20.39 | -345.51 |  |
| Passage of the arm | 76.34 | -20.39 | -335.04 |  |
| High racks, north | 89.63 | -20.39 | -360.13 |  |
| High racks, middle | 100.36 | -20.39 | -342.41 |  |
| High racks, walkway | 105.48 | -17.09 | -343.74 | grating over the aisles |
| Dock, inside | 115.78 | -20.39 | -325.33 |  |
| Over the dock | 115.86 | -17.09 | -330.13 | two stairs |
| Spray room | 101.95 | -20.39 | -327.25 |  |
| Receiving | 90.23 | -20.39 | -337.07 |  |
| Returned chairs | 131.16 | -20.39 | -331.58 |  |

## Shops

| Place | x | y | z | Note |
|---|---|---|---|---|
| Carpenters | 115.96 | -23.34 | -268.75 |  |
| Carpenters, sleigh | 126.59 | -23.34 | -286.81 |  |
| Glue room | 126.56 | -23.34 | -276.21 | under the loft |
| Loft of good wood | 133.38 | -20.64 | -278.07 | two stairs |
| Fitters | 143.85 | -22.74 | -295.44 |  |
| Copper cage | 141.69 | -22.74 | -284.72 |  |
| Fourteen lavatories | 152.91 | -22.74 | -304.2 |  |
| Shop kitchen | 95.38 | -23.34 | -264.42 |  |

## Barn

| Place | x | y | z | Note |
|---|---|---|---|---|
| Barn | 50.91 | -22.24 | -260.64 | mowers, carts, seed |
| Hay loft | 42.85 | -19.74 | -252.57 | two stairs |
| Red flowers | 33.65 | -22.24 | -260.36 |  |

## Office

| Place | x | y | z | Note |
|---|---|---|---|---|
| Office, lobby | 79.94 | -23.59 | -252.73 |  |
| Dispatch | 85.71 | -23.59 | -244.72 | map of the whole campus |
| Crossing | 84.07 | -23.59 | -237.46 | under the red roof |
| Farewell to the boiler | 89.15 | -23.59 | -230.28 | cake |
| Drawing office | 95.15 | -23.59 | -238.33 | model of the hill |
| Head of the plant | 101.97 | -23.59 | -227.72 | door to the deck |
| West offices | 70.02 | -23.59 | -235.4 | round the stair |
| Cellar | 70.26 | -27.09 | -234.01 | door to the west |
| Archive | 70.99 | -27.09 | -229.2 |  |
| Boiler no 2 | 72.52 | -27.09 | -240.0 |  |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof of the garage | 55.49 | -14.39 | -314.88 | from the stores |
| Roof of the stores | 86.83 | -15.49 | -345.19 | from the hill in the north |

## Sheds

| Place | x | y | z | Note |
|---|---|---|---|---|
| Carts, charging | 76.15 | -22.14 | -281.43 |  |
| Gate house | 34.72 | -22.09 | -273.92 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`arm` 9, `barn` 7, `carpenters` 10, `cellar` 6, `fires` 1, `fitters` 7, `garage` 9, `gate` 1, `kitchen` 3, `office` 18, `stores` 15, `yard` 22

# The physical plant (`c61294` and nine neighbours)

The yard where the town of the university is kept alive: ten houses behind a fence, between Sessom Drive and the hill. Axes: x along the
long sheds, y up the hill. Each house has a shape, a roof and a smell of its own:

| house | outline | what it is |
|---|---|---|
| Garage | `c61294` | five numbered bays, two lifts (a van hangs on one), a pit, tyres, parts counter, office, a gallery on posts |
| Stores | `c25894` | arm with locksmith (safe open), painters, electricians; hall of high racks under a raised roof with a band of light, a walkway of grating over the aisles, deck over the dock, spray room, a room of returned chairs |
| Shops | `c26294` | three teeth of a saw-tooth roof: carpenters (saws, a sleigh for the winter fair, a loft of good wood) and fitters (sheet metal, fourteen lavatories nobody ordered, a copper cage); low kitchen at the west end |
| Grounds | `c61299` | gabled barn: mowers, tractor, carts on the stand, seed, four hundred red flowers, a hay loft |
| Office | `c61300` | red roofs askew to the yard: lobby, dispatch with the map of all buildings, drawing office with a model of the hill, cellar with archive and the old boiler |
| Storage | `c29567` | open shed on the upper lot: salt, sand, mulch, pipes, gravel |
| Carts | `c20972`, `c61298` | one long open shed, half dark, half pale: eight golf carts charging, four cages |
| Fuel | `c31796` | two pumps and a tank under a canopy on a terrace above the lower lot |
| Gate house | `c28057` | one room full of keys |

`model.py` holds the shells, floors and roofs; `garage.py stores.py shops.py barn.py office.py sheds.py` what is inside each;
`yards.py` thresholds, fence, vehicles, heaps, lamps and the cuts; `army.py` the occupation and the places. Vehicles, racks, container,
fence and glazed inner walls come from `river-kit/yard.py`.

## Documented
- All ten outlines, eaves, ridges and roof colours, the lie of the ground (`data/geo`). `c31796` has no measured height.
- The aerial picture shows the dark canopy north of the cart shed, vehicles in rows in the middle yard, the upper lot with pale and brown
  heaps, red roofs only on the office, and the bank of 3.5 m between the lots.
- Carpentry, paint, locksmith, vehicle bays with lifts, fuel island, salt shed, mulch and golf carts in a row are the brief's.

## Guessed
- Which house holds which trade, all doors and rooms, the raised roof of the stores, the saw teeth, the hay loft, the office cellar.
- The line of the fence and its gates. Names on houses are plain words; the plate on the vans reads PLANK.

## Ways through
- Into the yard: south gate, east gate, upper gate, west gate by the gate house, three holes in the fence, and down from the hill over the
  roof of the stores, which lies only half a metre above the slabs behind it.
- Garage 5 bays and 5 doors; stores 11; carpenters 9; fitters 7; barn 7; office 5 on two levels. From the garage one reaches the dock
  without stepping outdoors, from the west kitchen the last door of the fitters.
- Up: two stairs each to the garage gallery, the walkway of the stores, the loft of the carpenters and the hay loft; steel steps lead from
  the roof of the stores to the roof of the garage.
- `walks.json` holds eighteen routes.

## Standing and falling
- One lost panel changes nothing indoors; each of the four pads of the fuel terrace takes a corner of the canopy. Rows that must bring
  something down are in `falls.json`: posts of the gallery, garage, nave, both workshops, barn, sheds, canopies and cellar.

## Sets and lamps
- `occupied`: the plant is the army's armoury. Shields from the carpenters, pikes from the fitters, a hearth and an anvil in the middle yard,
  beds on the garage gallery, a map in the lobby, crates, a pen and troughs, breastworks at the gates, five watch posts on roofs, banners.
- Circuits: `garage arm stores carpenters fitters kitchen barn office cellar gate yard fires`.

## Checks
- Eighteen routes walked. Every place reached with and without the army; the flood test does not climb, so the garage roof is proved by walk
  b4. The garage office and dispatch have one door and a pane one can break.
- 23 rays of 98,000 find the sky, single slits where roofs meet over the crossing and the carpenters.
- The survey gives 6.6 m for the height of the garage; the whole yard spans 10.4 m because of the slope.
