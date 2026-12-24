# Jackson Water Tank: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Foot of the winding stair | -579.59 | 13.65 | -96.15 | east side, on the pad |
| Ladder | -580.01 | 13.65 | -95.8 | caged, needs a ladder declared by the mission |
| Front door | -581.98 | 13.65 | -91.45 |  |
| Back door | -593.39 | 13.65 | -96.25 | steps down to the yard of the pumps |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Valve room | -585.72 | 13.67 | -93.53 | eight legs carry the tank |
| Gauges | -589.63 | 13.67 | -93.52 |  |
| Foot of the dry shaft | -587.66 | 13.67 | -94.34 | 96 steps |

## Outside, stair

| Place | x | y | z | Note |
|---|---|---|---|---|
| Half way, north-west | -593.1 | 22.92 | -97.97 | no cover but the shell |

## Outside, roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Landing | -580.96 | 32.19 | -93.88 | stair and ladder arrive here |
| Lookout | -582.28 | 32.35 | -98.24 | sees the whole campus |
| Hatch | -586.88 | 32.82 | -94.0 | the dry shaft arrives here |
| Beacon | -589.97 | 32.68 | -96.68 | with `occupied` |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`occupied` 1, `shaft` 6, `stair` 6, `tank0` 6, `walk` 3, `warning` 1, `water` 1

# The water tank of Jackson Hall (`c28036`)

A pale steel standpipe on a concrete foot, 11.5 m across and 18.8 m high to the edge of its roof. A yellow-railed stair winds round it
once, a caged ladder runs straight up it, and a dry shaft with 96 steps goes up through the water inside it.

`model.py` holds the shell, the foot with its eight legs, the shaft and the roof; `outside.py` the outer stair, the ladder, the gear, the
valve room, the ground and the occupation. Angles in both are degrees from +x towards +y.

## Documented
- The round outline, 11.5 m across, straight from the ground up; edge of the roof 18.8 m, highest point 19.9 m; the pale colour
  #d7d7cd (`data/geo/buildings.json`). On the aerial picture the tank leans over the yard as one plain cylinder, so it stands on
  the ground like a chimney and not on open legs. No year is given.
- That there is a ladder with a cage and a railing on top: the brief.

## Guessed
- The valve room in the foot, the legs inside it, the shaft, the winding stair, the level board, every pipe. No photos.
- The name on the shell and its two maroon bands. The name follows the rule of one changed letter.
- The aerials of the phone companies on the rail.

## What nobody else has
- The round shape, the name 12 m above the ground and the winding stair: from the campus it cannot be taken for anything else.
- Round windows in the dry shaft. The two lower ones look into lit green water and say WATER, the four upper ones look into the dark and
  say EMPTY. The board outside tells the same: the pointer stands a little above 3.

## Ways up and through
- Two doors into the valve room: the front one level with the pad on the south-east, the back one down steps to the yard of the pumps.
- Winding stair: from the pad once round the shell to the landing. No cover except the shell itself, and always one side safe from it.
- Dry shaft: from the valve room to the hatch in the middle of the roof, six turns.
- Caged ladder: foot at world (-580.66, 13.65, -96.06), 18.56 m high, on the shell's outside at 335 degrees. It is drawn and has a gap in the
  rail at its top, but only a mission can make it climbable: `ladders: [{ foot: [-580.66, 13.65, -96.06], height: 18.56 }]`.
- `walks.json` holds five routes, all walked with the game's movement. None of them uses the ladder.

## The water
- The surface stands at 7.1 m, 3.25 m above the tank's floor: about 296 cubic metres round the shaft. That is the 300 tonnes of the brief.
- The surface is drawn as part of the twelve sheets `deck.*` (the tank's floor). It does nothing. When a sheet of the shell below 7.1 m goes,
  the water still stands there. What the engine would need is in STATUS.md under "Needs from others".
- Sheets that hold water back: `shell0.*` (3.85 to 7.6 m) and `shaft0.*` (3.4 to 6.6 m), `shaft1.*` up to 7.1 m. Below them `leg0` to `leg7` and
  `base.*` carry everything.

## Sets and lamps
- `occupied`: the beacon in an iron basket with its woodpile, a canvas watch with a cot, a spyglass towards the road, four breastworks of
  sandbags at the rail, two long banners on the shell, a standard; below a radio, crates and a breastwork before the front door.
- Circuits: `tank0` (valve room and doors), `shaft`, `stair`, `water` (green, inside the tank), `warning` (red, on the pole at the top), `occupied`.

## For whoever changes it
- The stage says 23.3 m: that is the standard and the whip aerial on the roof, not the tank.
- The sheets of the shell are made far stronger than sheet metal (health 2400): they stand for a centimetre of steel.
- The steps of the shaft hang on the pole, the stair outside on the shell. If the shell goes at one side, the stair goes with it there.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
