# Blanco Hall

`python3 tools/city/heroes/landmark-blanco/model.py` writes `model.glb`, `lights.json`, `walks.json`, `moves.json` and the places in about two seconds. No network, no packages. `--count` lists triangles by kind of part.

| File | What it makes |
|---|---|
| `frame.py` | finishes, levels, the three wings and two joints, outer walls, slabs, columns, the stair with the open well |
| `plan.py` | every outer wall with its openings, the hill wall, corridors, doors, joints, knees, ends, chute, balconies, roof huts |
| `suites.py` | which pairs of rooms open, how they were left, where walls were broken through |
| `outside.py` | ledges, piers, portals, paving, path, bicycles, roof |
| `lobby.py`, `dress.py` | lounge and gallery; corridors, doors that stay shut, beds, baths, kitchens, laundry, switch room |
| `occupied.py` | the set `occupied`: the officers of the king's horse |
| `places.py`, `routes.py`, `moves.ts` | named places; the ways that are tested; the test for jumps, falls and long views |

`ground.json` is the land around the hall, written by `science-kit/ground.ts`.

## Plan

Three wings in a chain round a round lawn: west, middle, east. Five floors, called cellar, garden floor, lawn floor, third floor and top floor. The lawn floor is level with the portals. The hill covers the two lower floors on the lawn side, so they have rooms toward the garage only.

One corridor per floor, 2 m wide. It bends at the two joints and steps aside in the middle of the middle and the east wing. Behind every fire door at a joint a piece of wall stands across the way, so no view is longer than 37 m.

| Way | From, to | Where |
|---|---|---|
| west stair, east stair | cellar to roof | at the two joints, 1.7 m wide round an open well of 1.5 m |
| builders' stair | cellar to roof | west wing: a stack of baths was opened after a pipe burst |
| balconies | lawn to top floor | three stacks; the railing has a gap and a chest stands in it |
| laundry chute | top floor to cellar | beside the east stair, down only |
| three holes | top floor | from the builders' stair through three walls in a row |

Ways in: three portals, the court door at the east joint, the west end door, the doors to the balconies, and at the back the garage door, the bicycle room and two east doors. On the roof two huts and the builders' hole.

## Set and circuits

- `occupied` holds everything the army has brought, about 240 panels. Without it the hall is empty over the holidays, and only two students are still there: their room is part of the hall.
- With the set shown, the west corridor of the third floor and the middle corridor of the top floor are barred by a fire door with a beam (`bar.west3`, `bar.mid4`, panels of kind door, 420 health). Every floor keeps a way past them.
- `mast` carries `warbanner`. Break the mast and the cloth falls with it.
- Circuits `floor-1` (cellar) to `floor-5` (top floor), `lobby`, `outside`, `walk`, `own` (the students' room, not on the floor's switch) and `occupied` (candles and fires). The switch room is in the cellar at the west end.
- Doors that stay shut have nothing behind them. The hall sealed them with orange tape; the officers added chairs under handles, wax seals, numbers under paint and boots.

## Measured, seen, guessed

- **Measured**: the outline (survey c31604), roof height, the ground.
- **From the brief** (its author saw photos and an aerial, I did not): portals, hoods, openwork brick, cream wings with ledges and piers, lounge, room furniture, baths, laundry.
- **Guessed**: every inner wall, the stairs' exact place in the joints, the knees in the corridors, what is in the end rooms, all of the back.
- **Changed on purpose**: the portals stand 1.35 m in front of the survey's line so that the lounge keeps its depth. The corridor steps aside where the real one is likely straight. The model check says the hall is 5 m too tall: that is the war banner's mast.

## What was taken from where

Written from memory of the films and games, no text or picture was copied.

- **The Raid**: one stair and one corridor as the whole world of a floor; a hole hacked through a floor or a wall when the door is held; the door nobody looks at, after which somebody steps out behind you; a wounded man who stops the pace. Here: the bars, the three holes, "behind the third door", "the clean window".
- **Die Hard**: a building in repair with shafts that are ways. Here: the builders' stair and the chute.
- **Left 4 Dead**: light leads. Here: thirteen lanterns stand in the corridors. They are spread for light and cover, they do not yet mark the open way past a bar; whoever writes the fight should move them.

Nobody has played this fight yet. It was walked by the tests only.

## Checks

    tools/city/heroes/science-kit/try.sh landmark-blanco
    tools/city/heroes/science-kit/walk.sh landmark-blanco 0,12,4.5              also --shut from 1.3,-4,4.6, and --without occupied
    node --experimental-strip-types tools/city/heroes/quad-kit/walk.ts landmark-blanco          in the stage
    node --experimental-strip-types tools/city/heroes/landmark-blanco/moves.ts landmark-blanco  in the stage
    node --experimental-strip-types tools/city/heroes/dorm-san-jacinto/supports.ts landmark-blanco 1.6

With doors shut the balconies and the outside cannot be reached from the lobby: all of them lie behind glass doors, which break. `supports.ts` finds the lawn side still up when the lowest storey is gone, because it stands on the hill.
