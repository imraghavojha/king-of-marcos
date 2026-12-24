# Trinity: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Trinity, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Covered yard | -99.03 | -22.48 | -208.05 | in the notch at the north-west |
| Float door | -77.43 | -22.48 | -201.27 | apron on the east |
| Dock | -74.22 | -22.48 | -173.12 | truck height, steps at its west end |
| Side door | -93.13 | -22.48 | -180.51 |  |

## Trinity, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Parade hall | -83.16 | -22.48 | -191.9 | giants, a serpent of eighteen metres, twelve skylights |
| Float | -80.76 | -22.48 | -186.4 | half built, a sun behind the throne |
| Paint wall | -73.99 | -22.48 | -184.75 | ninety-six colours |
| Wood shop | -72.59 | -22.48 | -178.55 | saw, rack, bench |
| Lobby | -97.4 | -22.48 | -204.62 |  |
| Office | -99.94 | -22.48 | -202.97 |  |
| Costumes | -90.8 | -22.48 | -206.1 | four rails |
| Sewing room | -86.56 | -22.48 | -209.77 |  |
| Drawing room | -92.46 | -22.48 | -214.72 | floats as models |
| Masks | -88.17 | -22.48 | -214.54 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`fires` 1, `front` 5, `hall` 14, `room` 8, `walk` 4, `work` 10

## Confirmed and guessed

Documented: outline with the notch at the north-west, eave (3.7 m), ridge (5.8 m), year (1959), one storey. The aerial of 2024 shows a dark roof with two rows of pale skylights in the part south of a joint, one more at the north, and a grey lean-to in the notch. The model has twelve in two rows of six, as the brief says a dozen; the aerial could not settle the exact number.

Guessed: the hipped shape of the roof, every room, all windows and doors, and the use. The house is told as the workshop of the town's parade. All figures, names and dates are made up. The ground falls 1.6 m to the south, so there is a dock at truck height there.

## What is here

- The one thing nobody else has: a hall of 31 m where giants stand in a row and a paper serpent of eighteen metres hangs from the trusses, in and out of the stripes of light of the twelve skylights.
- In the hall: a float half built (ribs and wire at one end, a sun behind a throne at the other), eight giants with one still a cage of laths, a shelf with heads of years gone by, tables with paste and paper, a wall of ninety-six colours, wood shop, wire, boxes of paper flowers, drums, a rack of tin fish.
- North rooms: lobby, office, costumes on four rails, sewing room, drawing room with floats as models, a room of masks.
- Ways in: covered yard, drawing room, float door to the east, dock and its steps to the south, side door to the west. Ways through: yard to dock, float door to side door.
- Outside: a fish of tin on a post beside the float door, a trailer at the dock with two heads on it, bikes and benches under the lean-to.
- Set `occupied`: the float is a war wagon with a wall of shields, bedrolls and a table with candles in the hall, sandbags across the lane, banners, a standard.

## Numbers

About 37,000 triangles outside and 44,900 inside. The compiler leaves no note.

Walked with the game's own movement: `quad-kit/walk.ts` with the 5 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut.
