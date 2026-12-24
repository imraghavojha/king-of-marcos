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
