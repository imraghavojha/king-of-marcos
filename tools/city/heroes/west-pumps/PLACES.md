# Jackson Fire Pump House: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| North gate | -610.18 | 11.63 | -102.04 | wide enough for a truck |
| West gate | -612.84 | 12.23 | -81.07 | for people |
| Yard | -603.07 | 12.39 | -94.72 | under the pipe bridge |
| Lane to the tank | -595.91 | 12.81 | -98.21 | under the blue main |
| Chlorine door | -590.05 | 12.42 | -108.84 | by the wind sock |

## Outside, roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof of the plant | -595.45 | 17.16 | -85.92 | stair at the south wall, knee-high edge |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Plant | -596.84 | 13.31 | -84.76 | boilers, pumps, hot and cold pipes |
| Between the boilers | -596.07 | 13.31 | -77.81 |  |
| Control room | -593.37 | 13.31 | -88.92 | wall plan of the works |
| Switch room | -589.21 | 13.31 | -84.88 | way out to the tank |
| Fire pump | -602.8 | 12.92 | -85.53 | the red engine |
| Well room | -598.03 | 12.44 | -107.8 | two well heads |
| Dosing room | -595.29 | 12.44 | -104.45 |  |
| Chlorine store | -592.36 | 12.44 | -107.18 | eleven yellow bottles, one door |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`chlorine` 1, `firehouse` 2, `occupied` 2, `plant` 6, `pumps0` 2, `walk` 3, `well` 4, `yard` 10

# Pump house, water well and plant (`c61292`, `c21935`, `c30679`)

Three small houses of the university's works below the water tank, with one paved yard between them.

- `model.py`: walls and roofs of the three. M is the plant, F the fire pump house, W the wells.
- `plant.py`: the machines and rooms. `yard.py`: paving, cooling towers, pipe bridge, fence, stair to the roof, signs, occupation.

## Documented
- Outlines, ground, eaves and ridges of all three houses, and their roofs: the plant flat and red-brown (#b56e60), the pump house steep and pale
  with its ridge along the plant, the wells pale with low gables (`data/geo/buildings.json`).
- Their names, and by them their use: fire pump house, water well, mechanical building.
- Two pale boxes with blue-grey tops north of the pump house, about 6 x 3 and 4.5 x 4.5 m. They show on the aerial picture and have no outline in the
  survey. The size and place are read from the picture; that they are cooling towers is a guess.
- The pump house's surveyed ridge of 4.4 m stands above an eave of 1.9 m. The model has the brick ridge at 3.75 m and a louvred lantern up to 4.4 m.

## Guessed
- Every wall material, door and window, everything inside, the fence, the pipe bridge, the blue main to the tank, the stair and the two flues. No photos.

## What nobody else has
- Pipes in the open, each colour with a meaning: green chilled water, orange hot water, blue well water, red fire water, yellow gas and chlorine.
  They can be followed from the yard through the wall to the machine.
- The red fire engine in its own small house, and the chlorine store with its yellow door, its boards and the wind sock beside it.

## Ways in and through
- Plant: roll door from the yard, steel door on the west, steel door of the switch room up a cutting toward the tank. The control room has one door: a corner to hold.
- Fire pump house: a door in each gable. Wells: the wide door from the yard and the dosing room's door on the lane to the tank.
- Chlorine store: one door, on the far side. That is on purpose, a gas store has no way through.
- Yard: north gate for trucks, west gate for people, and open toward the tank between the plant and the wells.
- Roof of the plant: stair on its south wall, a step at the edge. The edge is knee-high; it covers only who lies down.
- `walks.json` holds seven routes; all walked with the game's movement.

## Sets and lamps
- `occupied`: sandbags at both gates, on the roof and before the chlorine door, a generator, a cot between the warm boilers, map and radio in the
  control room, boxes, a standard on the roof.
- Circuits: `yard` (lamps over the doors), `plant`, `pumps0` (control and switch room), `firehouse`, `well`, `chlorine`, `walk` (lamp posts), `occupied`.

## For whoever changes it
- Seven of the eleven chlorine bottles are the panel `chlorine0`, four are `chlorine1`. They do nothing when hit. See STATUS.md.
- Floors: plant 0.45, pump house 0.06, wells -0.42, all against the origin. The yard falls from 0.42 at the plant to -1.0 at the north gate.
- The pads before the doors lie one to three centimetres below the floors, or the sill stops the players.
- The stage says 7.8 m high: those are the flues.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
